// 메리빌리지 Cloudflare 서버
// - /audio/*      : 음악 파일 (곡 중간부터 듣도록 Range 요청 지원)
// - 그 밖의 주소: public/ 폴더의 게임 파일을 그대로 보낸다
// - /ws/room:<이름> : 같은 방에 있는 사람들의 위치·상태(presence)를 실시간으로 주고받는다
// - /stats, /stats.csv : 동시 접속자와 떠난 장소 통계 (stats.js)
// - /ws/db         : 방명록처럼 모두가 함께 보는 저장소 (하나뿐인 저장소)
import { DurableObject } from "cloudflare:workers";
import { SPOTS, statsReport, statsRead, statsCsv, statsPage } from "./stats.js";

const NAME_OK = /^(room:[a-z0-9_-]{1,32}|db)$/i;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/ws/")) {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("websocket only", { status: 426 });
      const name = decodeURIComponent(url.pathname.slice(4));
      if (!NAME_OK.test(name)) return new Response("bad room", { status: 400 });
      return env.ROOMS.get(env.ROOMS.idFromName(name.toLowerCase())).fetch(req);
    }
    if (url.pathname.startsWith("/audio/")) return audio(req, env);
    if (url.pathname === "/stats" || url.pathname === "/stats.csv") {
      const d = JSON.parse(await env.ROOMS.get(env.ROOMS.idFromName("stats")).statsRead());
      const csv = url.pathname === "/stats.csv";
      const headers = { "Cache-Control": "no-store", "Content-Type": csv ? "text/csv; charset=utf-8" : "text/html; charset=utf-8" };
      if (csv) headers["Content-Disposition"] = 'attachment; filename="merry-village-stats.csv"';
      return new Response(csv ? statsCsv(d) : statsPage(d), { headers });
    }
    return env.ASSETS.fetch(req);
  },
};

// 음악 파일은 Range 요청(파일의 일부만 달라는 요청)에 206으로 답한다.
// 그래야 곡 중간으로 건너뛸 수 있고, 아이폰 사파리도 소리를 재생한다.
async function audio(req, env) {
  const res = await env.ASSETS.fetch(req.url);
  if (!res.ok || (req.method !== "GET" && req.method !== "HEAD")) return res;
  const head = new Headers(res.headers);
  head.set("Accept-Ranges", "bytes");
  head.set("Cache-Control", "public, max-age=86400");
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("Range") || "");
  if (!m) return new Response(req.method === "HEAD" ? null : res.body, { status: 200, headers: head });
  const buf = await res.arrayBuffer(), size = buf.byteLength;
  let a = m[1] === "" ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  let b = m[1] !== "" && m[2] !== "" ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (a >= size || a > b) {
    head.set("Content-Range", "bytes */" + size);
    return new Response(null, { status: 416, headers: head });
  }
  head.set("Content-Range", "bytes " + a + "-" + b + "/" + size);
  head.set("Content-Length", String(b - a + 1));
  return new Response(req.method === "HEAD" ? null : buf.slice(a, b + 1), { status: 206, headers: head });
}

const MAX_PLAYERS = 15;          // 한 방에 함께 있을 수 있는 사람 수 (넘치면 다음 방으로 안내)
const MAX_SOCKETS = 200;         // 저장소에 동시에 붙을 수 있는 창 수
const MAX_MSG = 8192;            // 메시지 하나의 최대 길이
const MAX_PRESENCE = 1500;       // 한 사람 상태의 최대 길이 (연결마다 붙여 두는 정보는 2KB까지)
const MAX_DOC = 2048;            // 저장 문서 하나의 최대 길이
// 도배 방지: 창 하나가 보낼 수 있는 메시지 수 (게임은 많아야 초당 13개쯤 보낸다)
const RATE = 20;                 // 1초에 채워지는 개수
const BURST = 40;                // 한꺼번에 몰아 보낼 수 있는 개수
const KICK_DROPS = 100;          // 10초 안에 이만큼 넘치면 연결을 끊는다
const SAY_GAP = 1500;            // 말풍선(채팅)은 1.5초에 하나 (게임은 2초에 하나만 보낸다)
const REPORT_EVERY = 5 * 60e3;   // 사람이 있는 방은 5분마다 접속자 수를 다시 알린다
const NO_STATS = /^room:gatest/;  // 시험용 방은 통계에서 뺀다
const SEG = /^[A-Za-z0-9_-]{1,64}$/;
const FIELD = /^[A-Za-z0-9_]{1,32}$/;

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.flow = new WeakMap();   // 창마다 남은 메시지 수 (서버가 잠들었다 깨면 처음부터 다시 센다)
    this.sql.exec("CREATE TABLE IF NOT EXISTS docs (col TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (col, id))");
  }

  async fetch(req) {
    const url = new URL(req.url);
    const peer = (url.searchParams.get("peer") || "").replace(/[^a-z0-9]/gi, "").slice(0, 20);
    const uid = (url.searchParams.get("uid") || "").replace(/[^a-z0-9]/gi, "").slice(0, 40);
    if (!peer || !uid) return new Response("bad", { status: 400 });
    const isRoom = decodeURIComponent(url.pathname.slice(4)).toLowerCase().startsWith("room:");
    const count = this.ctx.getWebSockets().length;
    if (!isRoom && count >= MAX_SOCKETS) return new Response("full", { status: 503 });
    const [client, server] = Object.values(new WebSocketPair());
    if (isRoom && count >= MAX_PLAYERS) {
      // 방이 꽉 찼으면 알려 주고 끊는다: 연결층이 다음 방(main-2, main-3...)으로 옮겨 간다
      server.accept();
      server.send(JSON.stringify({ t: "full" }));
      server.close(4000, "full");
      return new Response(null, { status: 101, webSocket: client });
    }
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ peer, uid, p: {}, at: Date.now(), subs: {}, lastWrite: 0, room: isRoom });
    if (isRoom) this.ctx.waitUntil(this.joined(decodeURIComponent(url.pathname.slice(4)).toLowerCase(), peer));
    server.send(JSON.stringify({ t: "peers", peers: this.peers(server) }));
    return new Response(null, { status: 101, webSocket: client });
  }

  // ---- 접속 통계: 어떤 오류가 나도 게임에는 영향이 없게 한다 ----
  async joined(name, peer) {
    try {
      if (await this.ctx.storage.get("room") !== name) await this.ctx.storage.put("room", name);
      if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + REPORT_EVERY);
    } catch {}
    await this.report({ back: peer });
  }
  async report(extra, except) {
    try {
      const room = await this.ctx.storage.get("room");
      if (!room || NO_STATS.test(room)) return;
      // 같은 사람이 창을 여러 개 열어도 한 명으로 센다
      const online = new Set(), party = new Set();
      for (const ws of this.ctx.getWebSockets()) {
        const a = this.att(ws);
        if (ws === except || a.left || !a.uid) continue;
        online.add(a.uid);
        if (a.spot && a.spot !== "start" && a.spot !== "make") party.add(a.uid);
      }
      await this.env.ROOMS.get(this.env.ROOMS.idFromName("stats")).statsReport({ room, online: online.size, party: party.size, ...extra });
      return online.size;
    } catch (e) { console.warn("stats", e); }
  }
  async alarm() {
    await this.report();
    if (this.ctx.getWebSockets().length) await this.ctx.storage.setAlarm(Date.now() + REPORT_EVERY);
  }
  statsReport(r) { statsReport(this.sql, r); }
  statsRead() { return JSON.stringify(statsRead(this.sql)); }

  att(ws) { return ws.deserializeAttachment() || {}; }

  peers(except) {
    const out = [];
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      const a = this.att(ws);
      if (a.peer) out.push({ peer: a.peer, presence: a.p || {}, at: a.at || 0 });
    }
    return out;
  }

  send(ws, obj) { try { ws.send(JSON.stringify(obj)); } catch {} }

  broadcast(obj, except) {
    const msg = JSON.stringify(obj);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      try { ws.send(msg); } catch {}
    }
  }

  // 창마다 토큰을 채워 두고 메시지 하나에 하나씩 쓴다. 다 쓰면 버리고, 계속 넘치면 끊는다.
  allow(ws) {
    const now = Date.now();
    let f = this.flow.get(ws);
    if (!f) { f = { tokens: BURST, t: now, drops: 0, since: now }; this.flow.set(ws, f); }
    f.tokens = Math.min(BURST, f.tokens + (now - f.t) / 1000 * RATE); f.t = now;
    if (f.tokens >= 1) { f.tokens -= 1; return true; }
    if (now - f.since > 10000) { f.drops = 0; f.since = now; }
    if (++f.drops >= KICK_DROPS) { try { ws.close(4008, "too fast"); } catch {} }
    return false;
  }

  async webSocketMessage(ws, raw) {
    if (!this.allow(ws)) return;
    if (typeof raw !== "string" || raw.length > MAX_MSG) return;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    const a = this.att(ws);

    // 실시간 상태
    if (m.t === "presence") {
      if (!m.p || typeof m.p !== "object" || Array.isArray(m.p) || JSON.stringify(m.p).length > MAX_PRESENCE) return;
      const now = Date.now(), old = a.p || {};
      // 새 말풍선이 너무 잦으면 말풍선만 지난 것으로 되돌린다 (위치는 그대로 받는다)
      const n = v => v && typeof v === "object" ? v.n : undefined;
      if (n(m.p.say) !== undefined && n(m.p.say) !== n(old.say)) {
        if (now - (a.sayAt || 0) < SAY_GAP) { if (old.say) m.p.say = old.say; else delete m.p.say; } else a.sayAt = now;
      }
      a.p = m.p; a.at = now;
      ws.serializeAttachment(a);
      this.broadcast({ t: "p", peer: a.peer, presence: a.p, at: a.at }, ws);
      return;
    }

    // 지금 있는 장소 (통계용: 다른 사람에게 보내지 않는다)
    if (m.t === "spot") {
      if (!a.room || typeof m.s !== "string" || !Object.hasOwn(SPOTS, m.s) || m.s === a.spot) return;
      const inside = s => !!s && s !== "start" && s !== "make", moved = inside(a.spot) !== inside(m.s);
      a.spot = m.s; ws.serializeAttachment(a);
      if (moved) await this.report();
      return;
    }

    // 저장소
    const ack = (ok, data, err) => m.rid != null && this.send(ws, { t: "ack", rid: m.rid, ok, data, err });
    if (m.t === "set" || m.t === "del") {
      const p = this.path(m.path);
      if (!p) return ack(false, null, "bad path");
      // 규칙: 자기 문서(col/<내 아이디>)만 쓰고 지울 수 있다
      if (p.id !== a.uid) return ack(false, null, "denied");
      const now = Date.now();
      if (now - (a.lastWrite || 0) < 1500) return ack(false, null, "slow");
      a.lastWrite = now; ws.serializeAttachment(a);
      if (m.t === "del") {
        this.sql.exec("DELETE FROM docs WHERE col = ? AND id = ?", p.col, p.id);
      } else {
        if (!m.data || typeof m.data !== "object" || Array.isArray(m.data)) return ack(false, null, "bad data");
        let data = m.data;
        if (m.merge) {
          const old = this.sql.exec("SELECT data FROM docs WHERE col = ? AND id = ?", p.col, p.id).toArray()[0];
          if (old) data = { ...JSON.parse(old.data), ...data };
        }
        const text = JSON.stringify(data);
        if (text.length > MAX_DOC) return ack(false, null, "too big");
        this.sql.exec("INSERT OR REPLACE INTO docs (col, id, data) VALUES (?, ?, ?)", p.col, p.id, text);
      }
      ack(true, null);
      this.notify(p.col);
      return;
    }
    if (m.t === "get") {
      const p = this.path(m.path);
      if (!p) return ack(false, null, "bad path");
      const row = this.sql.exec("SELECT data FROM docs WHERE col = ? AND id = ?", p.col, p.id).toArray()[0];
      return ack(true, row ? JSON.parse(row.data) : null);
    }
    if (m.t === "query") {
      const q = this.q(m);
      if (!q) return ack(false, null, "bad query");
      return ack(true, this.run(q));
    }
    if (m.t === "sub") {
      const q = this.q(m);
      if (!q || typeof m.sid !== "string" || m.sid.length > 20) return;
      a.subs = a.subs || {};
      if (!a.subs[m.sid] && Object.keys(a.subs).length >= 8) return;
      a.subs[m.sid] = q;
      ws.serializeAttachment(a);
      this.send(ws, { t: "snap", sid: m.sid, docs: this.run(q) });
      return;
    }
    if (m.t === "unsub") {
      if (a.subs && a.subs[m.sid]) { delete a.subs[m.sid]; ws.serializeAttachment(a); }
    }
  }

  path(s) {
    if (typeof s !== "string") return null;
    const parts = s.split("/");
    if (parts.length !== 2 || !SEG.test(parts[0]) || !SEG.test(parts[1])) return null;
    return { col: parts[0], id: parts[1] };
  }

  q(m) {
    if (typeof m.col !== "string" || !SEG.test(m.col)) return null;
    const q = { col: m.col, limit: Math.max(1, Math.min(100, m.limit | 0 || 50)) };
    if (m.order) {
      if (!FIELD.test(m.order.f || "")) return null;
      q.f = m.order.f; q.dir = m.order.dir === "desc" ? "DESC" : "ASC";
    }
    return q;
  }

  run(q) {
    const order = q.f ? ` ORDER BY json_extract(data, '$.${q.f}') ${q.dir}` : "";
    return this.sql.exec(`SELECT id, data FROM docs WHERE col = ?${order} LIMIT ?`, q.col, q.limit)
      .toArray().map(r => ({ id: r.id, data: JSON.parse(r.data) }));
  }

  notify(col) {
    for (const ws of this.ctx.getWebSockets()) {
      const subs = this.att(ws).subs || {};
      for (const sid in subs) if (subs[sid].col === col) this.send(ws, { t: "snap", sid, docs: this.run(subs[sid]) });
    }
  }

  async webSocketClose(ws) { await this.leave(ws); }
  async webSocketError(ws) { await this.leave(ws); }
  async leave(ws) {
    const a = this.att(ws);
    if (a.left) return;
    if (a.peer) this.broadcast({ t: "bye", peer: a.peer }, ws);
    try { ws.serializeAttachment({ ...a, left: true }); } catch {}
    try { ws.close(1000, "bye"); } catch {}
    if (!a.room) return;
    // 같은 창이 이미 다시 붙어 있으면 떠난 것이 아니다
    const again = this.ctx.getWebSockets().some(o => o !== ws && !this.att(o).left && this.att(o).peer === a.peer);
    await this.report(again ? {} : { left: { peer: a.peer, spot: a.spot || "start" } }, ws);
  }
}
