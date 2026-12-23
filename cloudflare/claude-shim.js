// Claude 밖(Cloudflare)에서 게임이 쓰는 window.claude를 대신해 주는 작은 연결층.
// 게임 코드가 쓰는 세 가지만 똑같은 모양으로 제공한다:
//   use("room") : presence(), peers(), onPeers(), connected()  ← 같은 방 사람들의 실시간 상태
//   use("db")   : collection().orderBy().limit().onSnapshot()/get(), doc().set()/get()/update()/delete()
//   use("user") : id()  ← 이 브라우저에 저장해 두는 익명 아이디
//   use("downloads") : save({filename, data})  ← 브라우저 다운로드로 파일 저장
// 방 이름은 주소의 ?room=이름 (없으면 main).
(() => {
  const KEY = "mv-uid";
  let uid = null;
  try { uid = localStorage.getItem(KEY); } catch {}
  if (!uid || !/^[a-z0-9]{8,40}$/i.test(uid)) {
    uid = "u" + Array.from(crypto.getRandomValues(new Uint8Array(10)), b => b.toString(16).padStart(2, "0")).join("");
    try { localStorage.setItem(KEY, uid); } catch {}
  }
  const peerId = "p" + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, "0")).join("");
  const roomBase = (new URLSearchParams(location.search).get("room") || "main").replace(/[^a-z0-9_-]/gi, "").slice(0, 28) || "main";
  let roomNo = 1;  // 방이 꽉 차면(15명) 2, 3... 으로 넘어간다
  const roomName = () => roomNo === 1 ? roomBase : roomBase + "-" + roomNo;

  // 끊기면 다시 붙는 웹소켓
  function sock(name, onMsg, onOpen) {  // name: 문자열이나, 붙을 때마다 이름을 돌려주는 함수
    let ws = null, tries = 0;
    const q = [];
    function open() {
      ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/ws/" + encodeURIComponent(typeof name === "function" ? name() : name) + "?peer=" + peerId + "&uid=" + uid);
      ws.onopen = () => { tries = 0; onOpen && onOpen(send); q.splice(0).forEach(m => ws.send(m)); };
      ws.onmessage = e => { try { onMsg(JSON.parse(e.data)); } catch {} };
      ws.onclose = e => setTimeout(open, e.code === 4000 ? 0 : Math.min(8000, 500 * 2 ** tries++));
    }
    function send(o, drop) {
      const m = JSON.stringify(o);
      if (ws && ws.readyState === 1) ws.send(m);
      else if (!drop && q.length < 50) q.push(m);
    }
    open();
    return { send, ready: () => !!ws && ws.readyState === 1 };
  }

  function makeRoom() {
    let mine = {}, others = new Map(), subs = [], lastSent = 0, timer = null;
    const snap = () => Object.freeze([
      { peer: peerId, by: null, isMe: true, sameTab: true, kind: "viewer", guest: false, presence: mine, updatedAt: Date.now() },
      ...others.values(),
    ]);
    let cur = snap();
    const fire = () => { cur = snap(); subs.forEach(f => { try { f({ peers: cur, joined: [], left: [], updated: [] }); } catch {} }); };
    const peer = p => ({ peer: p.peer, by: null, isMe: false, sameTab: false, kind: "viewer", guest: false, presence: p.presence || {}, updatedAt: p.at || Date.now() });
    const s = sock(() => "room:" + roomName(), m => {
      if (m.t === "full") { if (roomNo < 99) roomNo++; return; }
      if (m.t === "peers") { others = new Map(m.peers.filter(p => p.peer !== peerId).map(p => [p.peer, peer(p)])); fire(); }
      else if (m.t === "p" && m.peer !== peerId) { others.set(m.peer, peer(m)); fire(); }
      else if (m.t === "bye") { if (others.delete(m.peer)) fire(); }
    }, send => { send({ t: "presence", p: mine }); spot && send({ t: "spot", s: spot }); });
    // 통계용: 지금 있는 장소가 바뀌면 서버에만 알린다 (게임을 떠난 장소 집계, src/stats.js)
    let spot = "";
    const where = () => {
      const b = document.body, v = b.dataset.view, shop = document.getElementById("mvshop");
      if (v !== "room") return v === "make" ? "make" : "start";
      return b.classList.contains("mvtower") ? "tower" : shop && !shop.hidden ? "shop" : window.mvRiding ? "train" : b.dataset.club === "1" ? "club" : "living";
    };
    setInterval(() => { const w = where(); if (w !== spot) { spot = w; s.send({ t: "spot", s: w }, true); } }, 1000);
    // 너무 자주 보내지 않게 0.08초에 한 번으로 묶는다 (마지막 상태는 꼭 보낸다)
    function push() {
      const wait = 80 - (Date.now() - lastSent);
      if (wait > 0) { timer = timer || setTimeout(() => { timer = null; push(); }, wait); return; }
      lastSent = Date.now();
      s.send({ t: "presence", p: mine }, true);
    }
    return {
      // 게임은 말풍선을 새로 보낼 때만 say를 넘긴다: 연결돼 있으면 통계(ga4-snippet.html)에 횟수만 알린다 (내용은 넘기지 않는다)
      presence: async p => { if (p.say && s.ready()) window.dispatchEvent(new Event("mv-chat-send")); mine = { ...mine, ...p }; for (const k in p) if (p[k] === null) delete mine[k]; push(); fire(); },
      peers: () => cur,
      onPeers: f => { subs.push(f); setTimeout(() => f({ peers: cur, joined: cur, left: [], updated: [] })); return () => { subs = subs.filter(x => x !== f); }; },
      connected: () => s.ready(),
    };
  }

  function makeDb() {
    const subs = new Map(), pend = new Map();
    let n = 0;
    const doc = d => ({ id: d.id, exists: true, data: () => d.data });
    const s = sock("db", m => {
      if (m.t === "snap") {
        const f = subs.get(m.sid);
        if (f) { const docs = m.docs.map(doc); try { f.cb({ docs, size: docs.length, empty: !docs.length }); } catch {} }
      } else if (m.t === "ack") {
        const p = pend.get(m.rid);
        if (p) { pend.delete(m.rid); m.ok ? p.res(m.data) : p.rej(new Error(m.err || "denied")); }
      }
    }, send => { for (const [sid, f] of subs) send({ t: "sub", sid, col: f.col, order: f.order, limit: f.limit }); });
    const req = o => new Promise((res, rej) => {
      o.rid = ++n; pend.set(o.rid, { res, rej }); s.send(o);
      setTimeout(() => { if (pend.has(o.rid)) { pend.delete(o.rid); rej(new Error("timeout")); } }, 10000);
    });
    const query = (col, order, limit) => ({
      orderBy: (f, dir) => query(col, { f, dir: dir === "desc" ? "desc" : "asc" }, limit),
      limit: k => query(col, order, k),
      onSnapshot: (cb, err) => {
        const sid = "s" + (++n);
        subs.set(sid, { cb, err, col, order, limit });
        if (s.ready()) s.send({ t: "sub", sid, col, order, limit });
        return () => { subs.delete(sid); s.send({ t: "unsub", sid }, true); };
      },
      get: () => req({ t: "query", col, order, limit }).then(rows => { const docs = rows.map(doc); return { docs, size: docs.length, empty: !docs.length }; }),
    });
    return {
      collection: c => query(c, null, 50),
      doc: path => ({
        set: (data, opt) => req({ t: "set", path, data, merge: !!(opt && opt.merge) }),
        update: data => req({ t: "set", path, data, merge: true }),
        delete: () => req({ t: "del", path }),
        get: () => req({ t: "get", path }).then(d => ({ id: path.split("/").pop(), exists: !!d, data: () => d })),
      }),
    };
  }

  let room = null, db = null;
  const user = { id: async () => uid };
  // 파일 저장 (왁뿌 타워 정상 기념사진): 브라우저의 일반 다운로드로 받는다
  const downloads = {
    save: async ({ filename, data, mimeType }) => {
      const url = URL.createObjectURL(new Blob([data], { type: mimeType || "application/octet-stream" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: String(filename || "download").replace(/[\\/:*?"<>|]/g, "_") });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return { status: "saved" };
    },
  };
  window.claude = {
    use: async name => name === "room" ? (room = room || makeRoom())
      : name === "db" ? (db = db || makeDb())
      : name === "user" ? user
      : name === "downloads" ? downloads
      : null,
  };
})();
