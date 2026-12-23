// 접속 통계: 동시 접속자(시간별 최대)와 게임을 떠난 장소를 센다. 닉네임·채팅·IP는 저장하지 않는다.
// Room 클래스의 "stats"라는 이름의 저장소 하나가 모든 방의 숫자를 모은다.
const HOUR = 3600e3, KST = 9 * HOUR;
const STALE = 11 * 60e3;   // 방은 5분마다 다시 알려 준다: 이보다 오래된 숫자는 버린다
const KEEP_DAYS = 90;      // 떠난 장소는 90일 동안 보관
export const SPOTS = { start: "첫 화면", make: "케이크 꾸미기", living: "1층 거실", club: "2층 클럽", train: "트리 기차", shop: "촛대리 상점", tower: "왁뿌 타워" };
const hourOf = t => Math.floor((t + KST) / HOUR);

export function statsReport(sql, r, now = Date.now()) {
  sql.exec("CREATE TABLE IF NOT EXISTS live (room TEXT PRIMARY KEY, online INTEGER NOT NULL, party INTEGER NOT NULL, ts INTEGER NOT NULL)");
  sql.exec("CREATE TABLE IF NOT EXISTS peaks (h INTEGER PRIMARY KEY, online INTEGER NOT NULL, party INTEGER NOT NULL)");
  sql.exec("CREATE TABLE IF NOT EXISTS exits (peer TEXT PRIMARY KEY, day INTEGER NOT NULL, spot TEXT NOT NULL)");
  const total = () => sql.exec("SELECT COALESCE(SUM(online),0) o, COALESCE(SUM(party),0) p FROM live WHERE ts > ?", now - STALE).one();
  const a = total();
  if (r.online > 0) sql.exec("INSERT OR REPLACE INTO live (room, online, party, ts) VALUES (?, ?, ?, ?)", r.room, r.online, r.party, now);
  else sql.exec("DELETE FROM live WHERE room = ?", r.room);
  const b = total(), h = hourOf(now), o = Math.max(a.o, b.o), p = Math.max(a.p, b.p);
  const old = sql.exec("SELECT online, party FROM peaks WHERE h = ?", h).toArray()[0];
  if (!old || o > old.online || p > old.party)
    sql.exec("INSERT OR REPLACE INTO peaks (h, online, party) VALUES (?, ?, ?)", h, Math.max(o, old ? old.online : 0), Math.max(p, old ? old.party : 0));
  // 떠난 사람이 다시 붙으면(인터넷이 잠깐 끊겼거나 다른 앱을 보고 온 경우) 떠난 기록을 지운다
  if (r.back) sql.exec("DELETE FROM exits WHERE peer = ?", r.back);
  if (r.left) {
    const day = Math.floor(h / 24);
    sql.exec("INSERT OR REPLACE INTO exits (peer, day, spot) VALUES (?, ?, ?)", r.left.peer, day, SPOTS[r.left.spot] ? r.left.spot : "start");
    if (Math.random() < .01) sql.exec("DELETE FROM exits WHERE day < ?", day - KEEP_DAYS);
  }
}

export function statsRead(sql, days = 30, now = Date.now()) {
  statsReport(sql, { room: "-", online: 0, party: 0 }, now);
  const today = Math.floor(hourOf(now) / 24), from = today - days + 1;
  const date = d => new Date(d * 24 * HOUR).toISOString().slice(0, 10);
  return {
    now: sql.exec("SELECT COALESCE(SUM(online),0) online, COALESCE(SUM(party),0) party FROM live WHERE ts > ?", now - STALE).one(),
    today: date(today),
    hours: sql.exec("SELECT h, online, party FROM peaks WHERE h >= ? ORDER BY h", from * 24).toArray()
      .map(x => ({ date: date(Math.floor(x.h / 24)), hour: x.h % 24, online: x.online, party: x.party })),
    exits: sql.exec("SELECT day, spot, COUNT(*) n FROM exits WHERE day >= ? GROUP BY day, spot ORDER BY day", from).toArray()
      .map(x => ({ date: date(x.day), spot: SPOTS[x.spot] || x.spot, n: x.n })),
  };
}

export function statsCsv(d) {
  const rows = [["날짜", "시", "최대 동시 접속자", "그중 파티 안"], ...d.hours.map(x => [x.date, x.hour, x.online, x.party]), [], ["날짜", "떠난 장소", "횟수"], ...d.exits.map(x => [x.date, x.spot, x.n])];
  return "\ufeff" + rows.map(r => r.join(",")).join("\r\n");
}

export const statsPage = d => `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>메리빌리지 접속 통계</title>
<style>
body{margin:0;background:#fffaf1;color:#452839;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}
main{max-width:760px;margin:0 auto;padding:28px 18px 60px}h1{font-size:24px;margin:0 0 4px}h2{font-size:18px;margin:36px 0 8px}p{margin:4px 0;color:#7a5a63}
.now{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:20px 0}.now div{background:#fff;border:1px solid #ecd9c4;border-radius:10px;padding:12px 14px}.now b{display:block;font-size:28px;color:#922535}
table{width:100%;border-collapse:collapse;background:#fff;font-variant-numeric:tabular-nums}th,td{padding:8px 10px;border-bottom:1px solid #f0e2d2;text-align:right}th:first-child,td:first-child{text-align:left;white-space:nowrap}th{font-weight:600;color:#7a5a63;font-size:14px}
select{font:inherit;padding:6px 10px;border-radius:8px;border:1px solid #d9bfa6;background:#fff;color:inherit}a{color:#922535}
</style></head><body><main>
<h1>메리빌리지 접속 통계</h1><p>한국 시간 기준, 최근 30일. 새로고침하면 최신 숫자가 나와요. <a href="/stats.csv">엑셀용 파일(CSV) 받기</a></p>
<div class="now" id="now"></div>
<h2>날짜별 최대 동시 접속자</h2><table id="days"></table>
<h2>시간별 최대 동시 접속자</h2><p><label>날짜 <select id="pick"></select></label></p><table id="hours"></table>
<h2>게임을 떠난 장소</h2><p id="exnote"></p><table id="exits"></table>
</main><script>{
const D=${JSON.stringify(d).replace(/</g, "\\u003c")},$=i=>document.getElementById(i);
function table(el,head,rows){el.textContent="";[head,...rows].forEach((r,i)=>{const tr=el.insertRow();r.forEach(v=>{const c=document.createElement(i?"td":"th");c.textContent=v;tr.append(c)})});if(!rows.length)el.insertRow().insertCell().textContent="아직 기록이 없어요."}
const top=(a,k)=>a.reduce((m,x)=>Math.max(m,x[k]),0),dates=[...new Set(D.hours.map(x=>x.date))].reverse(),of=d=>D.hours.filter(x=>x.date===d);
[["지금 접속자",D.now.online],["지금 파티 안",D.now.party],["오늘 최대",top(of(D.today),"online")],["30일 최대",top(D.hours,"online")]].forEach(([t,n])=>{const e=document.createElement("div"),b=document.createElement("b");b.textContent=n+"명";e.append(t,b);$("now").append(e)});
table($("days"),["날짜","최대 동시 접속자","그중 파티 안 최대","가장 붐빈 시간"],dates.map(d=>{const a=of(d),m=top(a,"online");return[d,m+"명",top(a,"party")+"명",m?a.find(x=>x.online===m).hour+"시":"-"]}));
dates.forEach(d=>$("pick").append(new Option(d,d)));
const show=()=>table($("hours"),["시간","최대 동시 접속자","그중 파티 안 최대"],of($("pick").value).map(x=>[x.hour+"시",x.online+"명",x.party+"명"]));$("pick").onchange=show;show();
const ex={};let all=0;D.exits.forEach(x=>{ex[x.spot]=(ex[x.spot]||0)+x.n;all+=x.n});
$("exnote").textContent="최근 30일 동안 게임을 떠난 "+all+"번을 마지막으로 있던 곳별로 나눴어요.";
table($("exits"),["마지막 장소","횟수","비율"],Object.entries(ex).sort((a,b)=>b[1]-a[1]).map(([k,n])=>[k,n+"번",Math.round(n/all*100)+"%"]));
}</script></body></html>`;
