import re, sys, json
"""메리빌리지 빌드 스크립트.

original/merry-village-original.html(원본 사이트)에 멀티플레이·말풍선·언어 선택 패치를 적용해
index.html을 만든다.  사용법:  python3 tools/build.py  [출력 파일, 기본값 index.html]
"""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'index.html')
html = open(os.path.join(ROOT, 'original', 'merry-village-original.html'), encoding='utf8').read()
# 원본 페이지에서 가장 큰 <script> 블록이 three.js + 게임 코드 번들이다
_blocks = [(m.start(), html.find('</script>', m.end())) for m in re.finditer(r'<script>', html)]
_s0, _s1 = max(_blocks, key=lambda b: b[1] - b[0])
js = html[_s0 + len('<script>'):_s1]

KEEP = set(range(0xAC00, 0xD7A4)) | set(range(0x3131, 0x318F)) | {0x3000, 0x2726, 0x2192, 0x25BE, 0x2665, 0x266A, 0x266B, 0x2744, 0x2615, 0x2713}
def dec(s):
    return re.sub(r'\\u([a-fA-F0-9]{4})', lambda m: chr(int(m.group(1), 16)) if int(m.group(1), 16) in KEEP else m.group(0), s)

CUT = js.find('function fs(i,e="0 0 36 36")')
prefix, app = js[:CUT], dec(js[CUT:]).rstrip()
TAIL = 'lA();th();requestAnimationFrame(bf);})();'
assert app.endswith(TAIL), app[-80:]
app = app[:-len('})();')]

def sub(src, old, new, count=1):
    n = src.count(old)
    assert n == count, (old, n)
    return src.replace(old, new)

# ---------- multiplayer core (inserted into app scope) ----------
MP = r'''
var MP={room:null,me:null,slots:new Map,used:new Set,seen:new Map,evN:0,sayN:0,last:"",lastT:0,dj:null,sent:new Set,got:new Set,lastAct:0,lastSay:0,log:[]},
MPQ=["안녕!","메리 크리스마스","춤추러 가자","초 고마워요"];
$c.say=fs('<path d="M5 5h26q3 0 3 3v14q0 3-3 3H17l-8 6v-6H5q-3 0-3-3V8q0-3 3-3Z" fill="#fff9ea" stroke="#a76237" stroke-width="1.4" stroke-linejoin="round"/><circle cx="11" cy="15" r="2.1" fill="#b63039"/><circle cx="18" cy="15" r="2.1" fill="#b63039"/><circle cx="25" cy="15" r="2.1" fill="#b63039"/>');
function mpSlot(p){let s=MP.slots.get(p);if(s)return s;let h=0;for(let c of p)h=h*31+c.charCodeAt(0)>>>0;s=100+h%900;while(MP.used.has(s))s=s>=999?100:s+1;MP.used.add(s);MP.slots.set(p,s);return s}
function mpNum(v,a,b){return typeof v=="number"&&isFinite(v)?Math.min(b,Math.max(a,v)):0}
function mpPush(p){MP.room&&MP.room.presence(p).catch(()=>{})}
function mpPeople(){if(!MP.room)return[];let out=[];for(let p of MP.room.peers()){if(p.sameTab||p.kind!=="viewer")continue;let r=p.presence||{},q=r.p;if(!r.on||!Array.isArray(q)||q.length<6)continue;let x=mpNum(q[0],-9.4,9.4),y=mpNum(q[1],-24.4,9.4),look=[4,4,8,4].map((n,i)=>{let v=Array.isArray(r.look)?r.look[i]:0;return Number.isInteger(v)&&v>=0&&v<n?v:0});out.push({slot:mpSlot(p.peer),peer:p.peer,x,y,yaw:mpNum(q[2],-99,99),floor:House.floor(x,y),dance:q[4]>0&&q[4]<7?q[4]|0:0,seat:!!q[5],look,lit:!!r.lit})}return out}
function mpDJ(){let b=MP.dj;if(MP.room)for(let p of MP.room.peers()){if(p.sameTab)continue;let d=p.presence&&p.presence.dj;d&&["house","techno","cercle"].includes(d.g)&&typeof d.s=="number"&&(!b||d.s>b.s)&&(b={g:d.g,s:d.s,peer:p.peer})}return b}
function mpWrap(s){if(!s||s.error)return s;let d=mpDJ();d&&(s.genre=d.g,s.since=d.s,s.now=Date.now());s.people=[...s.people,...mpPeople()];return s}
function mpEv(k,to){MP.evN++;mpPush({ev:{n:MP.evN,k,to}})}
function mpAct(o,slot){let t=mpPeople().find(p=>p.slot===slot),now=Date.now();if(!t||!K.floor||t.floor!==K.floor||House.dist(K,t)>2.88)return{error:"moved"};if(now-MP.lastAct<400)return{error:"slow"};MP.lastAct=now;mpEv(o,t.peer);ul({kind:o,from:K.slot,to:slot});if(o==="slice"){MP.sent.add(t.peer);MP.got.has(t.peer)&&(MP.got.delete(t.peer),MP.sent.delete(t.peer),ul({kind:"photo",from:K.slot,to:slot}))}return null}
function mpClean(t){t=String(t||"").replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g,"").trim().slice(0,40);return t.replace(/(\d[\s.\-]?){8,}/g,"***").replace(/https?:\/\/\S+|open\.kakao\S*|kakao\s*id|카톡\s*아이디/gi,"***").replace(/씨발|시발|병신|좆|fuck|shit|bitch/gi,"***").replace(/[^]*/,x=>window.mvFilter?window.mvFilter(x):x)}
function mpLog(slot,t){let who=slot===K.slot?ir(K):ir([K,...gs()].find(p=>p.slot===slot));MP.log.push([who,t,slot===K.slot]);MP.log.length>30&&MP.log.shift();mpRenderLog()}
function mpRenderLog(){let el=Mt("chatlog");if(!el)return;el.textContent="";if(!MP.log.length){let e=document.createElement("p");e.className="empty";e.textContent="아직 대화가 없어. 먼저 인사해 봐!";el.append(e);return}for(let[w,t,me]of MP.log.slice(-6)){let p=document.createElement("p"),b=document.createElement("b");me&&(p.className="mine");b.textContent=w;p.append(b,document.createTextNode(" "+t));el.append(p)}el.scrollTop=el.scrollHeight}
function mpSay(t){if(!K)return;t=mpClean(t);if(!t)return;let now=Date.now();if(now-MP.lastSay<2e3)return wt("2초에 한 번씩 말할 수 있어."),!1;MP.lastSay=now;MP.sayN++;Mn(K.slot,t,5200);mpLog(K.slot,t);mpPush({say:{n:MP.sayN,t}});Ni(88,0,.12,.02);return!0}
function mpChatHTML(){return'<form id="chat" hidden><div id="chatlog" aria-live="polite"></div><div class="quick">'+MPQ.map((q,i)=>bt("q"+i,q)).join("")+'</div><div class="say"><input id="sayIn" maxlength="40" autocomplete="off" enterkeyhint="send" placeholder="한 줄로 말해 봐 (40자)" aria-label="말풍선 메시지"><button type="submit" class="sendSay">보내기</button>'+bt("sayClose","✕","x","닫기")+"</div></form>"}
function mpClick(t){if(t==="say"||t==="sayClose"){let c=Mt("chat");if(!c)return;c.hidden=t==="sayClose"||!c.hidden;pn.clear();c.hidden||(mpRenderLog(),Mt("sayIn").focus());return}/^q\d$/.test(t)&&mpSay(MPQ[+t[1]])}
document.addEventListener("submit",e=>{if(e.target.id!=="chat")return;e.preventDefault();let i=Mt("sayIn");mpSay(i.value)&&(i.value="")});
document.addEventListener("keydown",e=>{e.target.id==="sayIn"&&e.key==="Escape"&&mpClick("sayClose")});
function mpTick(){if(!MP.room)return;if(!(ps&&K)){MP.last!=="off"&&(MP.last="off",mpPush({on:!1}));return}let now=performance.now();if(now-MP.lastT<90)return;MP.lastT=now;let r=v=>Math.round(v*100)/100,p=[r(K.x),r(K.y),r(K.yaw||0),K.floor,K.dance|0,K.seat?1:0],key=JSON.stringify([p,K.look,!!K.lit]);if(key===MP.last)return;MP.last=key;mpPush({on:!0,p,look:[...K.look],lit:!!K.lit})}
async function mpPeers(){if(!MP.room)return;let peers=MP.room.peers(),mine=peers.find(p=>p.sameTab);mine&&(MP.me=mine.peer);if(ps&&K)await xl("poll");for(let p of peers){if(p.sameTab||p.kind!=="viewer")continue;let r=p.presence||{},slot=mpSlot(p.peer),s=MP.seen.get(p.peer),ev=r.ev,say=r.say,dj=r.dj,cur={ev:ev&&ev.n,say:say&&say.n,dj:dj&&dj.s};MP.seen.set(p.peer,cur);if(!s||!r.on||!ps||!K)continue;
if(say&&cur.say!==s.say&&typeof say.t=="string"){let t=mpClean(say.t);t&&(Mn(slot,t,5200),mpLog(slot,t),Ni(88,0,.12,.02))}
if(ev&&cur.ev!==s.ev){let k=ev.k;if(k==="spark")ul({kind:"spark",from:slot,to:slot});else if(["candle","heart","slice"].includes(k)){let me=ev.to===MP.me,to=me?K.slot:MP.slots.get(ev.to);if(to!=null){me&&k==="candle"&&(K.lit=!0);ul({kind:k,from:slot,to});me&&k==="slice"&&(MP.got.add(p.peer),MP.sent.has(p.peer)&&(MP.sent.delete(p.peer),MP.got.delete(p.peer),ul({kind:"photo",from:slot,to:K.slot})))}}}
if(dj&&cur.dj!==s.dj){let d=mpDJ();d&&d.peer===p.peer&&ul({kind:"dj",from:slot,to:slot})}}}
(async()=>{try{for(let n=0;n<100&&!(window.claude&&window.claude.use);n++)await new Promise(r=>setTimeout(r,100));if(!window.claude)return;let r=await window.claude.use("room");if(!r)return;MP.room=r;r.onPeers(()=>{mpPeers()},()=>{MP.room=null})}catch(e){}})();
'''

app = sub(app, 'var K;', 'var K;' + MP)
app = sub(app, 'async function ml(i){return oA.change(rA,i,Date.now())}',
  'async function ml(i){let o=i.op;if(o==="dj"&&K&&K.floor===2&&["house","techno","cercle"].includes(i.genre)){MP.dj={g:i.genre,s:Date.now()};mpPush({dj:{g:i.genre,s:MP.dj.s}});setTimeout(()=>ul({kind:"dj",from:K.slot,to:K.slot}),0);i={...i,op:"poll"}}else if(o==="spark")mpEv("spark",null);else if(["candle","heart","slice"].includes(o)&&i.target>=100){let r=mpAct(o,i.target);if(r)return r;i={...i,op:"poll"}}return mpWrap(oA.change(rA,i,Date.now()))}')
app = sub(app, 'if(hf=i,!ps||ui!=="room"||document.hidden)return;', 'if(hf=i,mpTick(),!ps||ui!=="room"||document.hidden)return;')
app = sub(app, '\'<div id="topbar"></div><div id="dj"></div><div id="tip"></div><div id="dock"></div>\'',
  '\'<div id="topbar"></div><div id="dj"></div><div id="tip"></div><div id="dock"></div>\'+mpChatHTML()')
app = sub(app, '["slice","한 조각"]]', '["slice","한 조각"],["say","말하기"]]')
app = sub(app, '["heart","candle","slice"].includes(t)&&Kc(xf(),t)});', '["heart","candle","slice"].includes(t)&&Kc(xf(),t),mpClick(t)});')
app = sub(app, 'addEventListener("keydown",i=>{ui!=="room"',
  'addEventListener("keydown",i=>{if(i.target&&i.target.closest&&i.target.closest("input,textarea"))return;if(ui==="room"&&!Dt.open&&i.key==="Enter"&&!i.isComposing){mpClick("say"),i.preventDefault();return}ui!=="room"')
# the artifact's own URL cannot be read from inside its frame: share through Claude instead of a QR code
app = sub(app, 'to=location.protocol==="https:"||location.protocol==="http:"?new URL("/",location.href).href:"";', 'to="";')
app = sub(app, '친구에게 이 HTML 파일을 보내 줘.', 'Claude의 공유 버튼으로 이 페이지 링크를 보내 줘.')
app = sub(app, '각자 케이크를 꾸미고 김생크림과', '같은 링크로 들어온 친구들과')
app = sub(app, '둘이서 노는 1인용 게임이야.', '한 집에서 함께 놀 수 있어.')
app = sub(app, '김생크림이 자동으로 답해 주는 1인용 게임이야.', '이장님은 늘 집에 있고, 친구가 오면 다 같이 놀 수 있어.')
app = sub(app, '김생크림에게 초를 꽂거나', '김생크림이나 친구에게 초를 꽂거나')
# 기본 NPC(이장님)는 친구가 와도 집에 남는다: 목록에 늘 넣고, 친구가 들고 날 때 1층 제자리로 돌려보낸다.
# 이장님과의 초·하트·한 조각은 내 화면에서만 주고받는다 (다른 사람 화면의 이장님은 각자 따로).
app = sub(app, 'gs=()=>Qn()?[At]:_t.people.filter(i=>i.slot!==K.slot)', 'gs=()=>Qn()?[At]:[At,..._t.people.filter(i=>i.slot!==K.slot)]')
app = sub(app, 'Qn()&&vf(),uo&&Vn()', 'vf(),Qn()||Object.assign(At,{x:-1.91,y:-2.68,floor:1,dance:!1}),uo&&Vn()')
app = sub(app, 'r!==Ui||!ps||!Qn()||o!==At', 'r!==Ui||!ps||o!==At')
# 이장님 움직임: 혼자일 때 2층 클럽에만 따라오고, 그 밖에는 1층 거실을 혼자 돌아다닌다 (window.mvChiefWalk, tools/shop.html)
app = sub(app, 'if(Qn()){if(K.floor&&At.floor!==K.floor&&!uo&&!At.path.length&&!K.path.length){let r=K.floor===2?{x:-1.94,y:-16.58}:{x:-1.91,y:-2.68};As(At),At.path=oo.journey(At,r)}At.path.length&&(cf(At,5.78,e),At.path.length||(At.dance=At.floor===2,At.yaw=.45))}',
  '{window.mvChiefWalk&&window.mvChiefWalk(At,K,uo,Qn(),oo,As),At.path.length&&(cf(At,At.slow?1.3:4.6,e),At.path.length||(At.dance=At.floor===2,At.slow||(At.yaw=.45)))}')
app = sub(app, 'function jc(i){As(At);', 'function jc(i){As(At),At.slow=0;')
# 한 방 인원: 원래 기본 코드의 4명 → 15명 (친구는 따로 더해지므로 실제로는 내 화면 목록에만 쓰인다)
app = sub(app, '지금은 방이 꽉 찼어. 최대 4명이야.', '지금은 방이 꽉 찼어. 최대 15명이야.')
# 2D 그림(기념사진, 친구 목록, 초대장)의 이장님: window.mvChiefSVG (tools/shop.html)
app = sub(app, 'ai=[t,n].map(a=>({look:[...a.look],lit:a.lit,floor:a.floor}))', 'ai=[t,n].map(a=>({look:[...a.look],lit:a.lit,floor:a.floor,chief:a.slot===0}))')
app = sub(app, 'let u=co(l.look,l.lit)', 'let u=(l.chief&&window.mvChiefSVG?window.mvChiefSVG(l.lit):co(l.look,l.lit))')
app = sub(app, 'co(i.look,i.lit)+ir(i)', '(i.slot===0&&window.mvChiefSVG?window.mvChiefSVG(i.lit):co(i.look,i.lit))+ir(i)')
app = sub(app, 'co([0,0,7,1])', '(window.mvChiefSVG?window.mvChiefSVG():co([0,0,7,1]))')
app = sub(app, '나가기 전에 저장해 둬.</p>', '나가기 전에 저장해 둬.</p><p><b>05　말풍선으로 수다</b><br>말하기 버튼이나 Enter를 누르고 한 줄을 보내면 내 케이크 머리 위에 5초 동안 떠.</p>')

# DJ 안내 바 (이재춘): 방 화면을 그릴 때마다 window.mvDJ(2층인지, 한국어인지, 장르, BPM)를 부른다.
# 실제 코드는 tools/djbar.html. 한국어판은 1, 영어판은 0을 넘긴다(아래 EN 부분에서 바꾼다).
app = sub(app, '"groove"):"";', '"groove"):"";window.mvDJ&&window.mvDJ(e,1,gL(),0);')

# 2층 세 번째 음악: Peggy Gou Cercle 하이라이트(mp3). 하우스 → 테크노 → 페기 구 → 하우스 순서로 바뀐다.
# 합성 음악 대신 audio/cercle.mp3를 틀고, 장르를 바꾼 시각(ih)부터 흐른 시간만큼 건너뛰어 모두 같은 구간을 듣게 한다.
CERCLE = ('var mvAu,mvAuOn=0;function mvCercle(on,t){mvAuOn=on;if(!on){mvAu&&mvAu.pause();return}'
 'if(!mvAu){mvAu=new Audio("audio/cercle.mp3");mvAu.loop=!0;mvAu.preload="auto";mvAu.volume=.85}'
 'let t0=performance.now(),go=()=>{if(!mvAuOn)return;let d=mvAu.duration;d&&isFinite(d)&&(mvAu.currentTime=Math.max(0,t+(performance.now()-t0)/1e3)%d);mvAu.play().catch(()=>{})};'
 'mvAu.play().catch(()=>{});mvAu.readyState>=1?go():mvAu.addEventListener("loadedmetadata",go,{once:!0})}'
 'var gL=()=>Un==="cercle"?"PEGGY GOU \\xB7 CERCLE":Un.toUpperCase()+" \\xB7 "+ho()+" BPM";')
app = sub(app, 'ho=()=>Un==="house"?122:136', 'ho=()=>Un==="house"?122:Un==="cercle"?124:136')
app = sub(app, 'genre:Un==="house"?"techno":"house"', 'genre:{house:"techno",techno:"cercle"}[Un]||"house"')
app = sub(app, 'of=i,clearInterval(Xc),us)', 'of=i,clearInterval(Xc),mvCercle(0),us)')
app = sub(app, 'Xc=setInterval(s,288);return}', 'Xc=setInterval(s,288);return}if(Un==="cercle"){mvCercle(1,(Date.now()+gf-ih)/1e3);return}')
app = sub(app, 'Un.toUpperCase()+" \\xB7 "+ho()+" BPM', 'gL()+"', 2)
app = sub(app, '"<em>♫</em> "+Un.toUpperCase()+"　"+ho()+" BPM \\xB7 변경"', '"<em>♫</em> "+gL()+" \\xB7 변경"')
app = sub(app, '(Un==="house"?"테크노 136":"하우스 122")+" BPM 틀기"', '(Un==="house"?"테크노 136 BPM":Un==="techno"?"페기 구 Cercle":"하우스 122 BPM")+" 틀기"')
app = sub(app, 'var rr=!1,Un="house"', CERCLE + 'var rr=!1,Un="house"')

# 윙크: 감은 오른쪽 눈을 > 에서 < 로 (메뉴 그림과 3D 케이크 둘 다)
app = sub(app, '"l2.4 -.8 -2.1 -.97"', '"m2.84 0l-2.4 -.8 2.1 -.97"')
app = sub(app, 'else for(let ze=0;ze<6;ze++)Le(I,ne,[.26*Ae-.068+ze*.022',
  'else if(c[3]===2){let q=.26*Ae;Le(I,ne,[q+.06,.952,.676],[q-.058,.91,.676],.019,!1),Le(I,ne,[q-.058,.91,.676],[q+.06,.868,.676],.019,!1)}else for(let ze=0;ze<6;ze++)Le(I,ne,[.26*Ae-.068+ze*.022')

# 춤 6가지 (tools/dance.html): K.dance는 0(안 춤) 또는 1~6(춤 번호)
app = sub(app, 'xo=s(I*t),Vf=af?0:Jt?.325*xo*xo:',
  'xo=s(I*t),dz=Jt&&window.mvDancePose?window.mvDancePose(c.dance,I,af):{y:af?0:.325*xo*xo,ry:.61*xo,rz:xo*.241,rx:.16*s(I*n),s:1},Vf=af?0:Jt?dz.y:')
app = sub(app, 'M.player.rotation.y=M.yaw+(Jt?.61*xo:0),M.cakeBody.position.y=Vf+.017*s(v*3),M.bun.rotation.z=Jt?xo*.241:',
  'M.player.rotation.y=M.yaw+(Jt?dz.ry:0),M.cakeBody.position.y=Vf+.017*s(v*3),M.cakeBody.scale.set(.94/Math.sqrt(Jt?dz.s:1),.94*(Jt?dz.s:1),.94/Math.sqrt(Jt?dz.s:1)),M.bun.rotation.z=Jt?dz.rz:')
app = sub(app, 'M.bun.rotation.x=Jt?.16*s(I*n):', 'M.bun.rotation.x=Jt?dz.rx:')
app = sub(app, 'function Ef(){if(K.floor!==2){ds("dance");return}Vn(),K.seat=!1,K.dance=!K.dance,',
  'window.mvDanceSet=d=>{K&&Ef(d)};function Ef(d){if(d===void 0)d=K.dance?0:window.mvDancePend||1;else if(d===K.dance)d=0;if(K.floor!==2){window.mvDancePend=d||1;ds("dance");return}Vn(),K.seat=!1,K.dance=d,')
app = sub(app, '+bt("dance",K.dance?"춤 멈추기":"춤추기","groove"):"";', ':"";window.mvDance&&window.mvDance(e,1,K.dance);window.mvTrain&&window.mvTrain(e,1);')
# 케이크 꾸미기 다섯 번째 탭 '스페셜': 잠긴 프리미엄 스킨 (tools/shop.html의 mvSpecial)
app = sub(app, 'Mt("tabs").innerHTML=["시트","크림","토핑","표정"].map(', 'Mt("tabs").innerHTML=["시트","크림","토핑","표정","✦ 스페셜"].map(')
app = sub(app, 'Mt("choices").innerHTML=mf[$s].map(', 'Mt("choices").innerHTML=$s>3?(window.mvSpecial?window.mvSpecial():""):mf[$s].map(')
# 1층 트리 기차와 방명록 (tools/train.html): 3D 장면을 다 만든 뒤 장면·카메라·그리기 도구를 넘겨준다
app = sub(app, 'let Cl=0;function Qf(){Cl=performance.now()+2500}return{twinkle:Qf,', 'let Cl=0;function Qf(){Cl=performance.now()+2500}window.mvTrainKit&&window.mvTrainKit({b,D,En,pe,P,ie,be,Le,oe,Je,Re,gl:()=>gl,K:()=>K,sh,Vn,wt,Mn,gs:()=>gs()});return{twinkle:Qf,')

# 휴대폰 (tools/mobile.html): 탭으로 인정하는 손가락 흔들림을 8px에서 14px로
app = sub(app, 'Math.hypot(t-e.a,n-e.b)>=8&&(e.moved=!0)', 'Math.hypot(t-e.a,n-e.b)>=(window.mvTapPx||8)&&(e.moved=!0)')
app = sub(app, '<8&&TA(', '<(window.mvTapPx||8)&&TA(')

KO = app

# ---------- English copy ----------
T = {
 '파티 나가기':'Leave party','"뒤로"':'"Back"','"공유"':'"Share"','음악 끄기':'Music off','음악 켜기':'Music on','놀이 방법':'How to play','"닫기"':'"Close"',
 '<h1>메리빌리지</h1>':'<h1>Merry Village</h1>','나가긴 귀찮은데 너는 보고 싶어서. 우리 메리빌리지에서 만날래?':'Too lazy to go out, but I still want to see you. Meet me at Merry Village?',
 '나가긴 귀찮은데 너는 보고 싶어서.':'Too lazy to go out, but I still want to see you.','초대장 열기':'Open the invitation','2조 치킨맛케터':'Team 2 Chicken Marketers','수업용 가상 서비스':'A mock service for class',
 '12.24　초대장':'12.24　Invitation','케이크 사 오지 마.<br>네가 케이크야.':'Don\'t bring a cake.<br>You\'re the cake.',
 '1층에 코코아 끓여 놨고<br>2층엔 디제이 부스까지 차렸어.':'Cocoa is brewing on 1F,<br>and there\'s a DJ booth on 2F.','집주인 김생크림 드림':'From your host, Fresh Cream Kim',
 '내 케이크 꾸미기':'Decorate my cake','오늘의 나는?':'Who am I today?','무작위 꾸미기':'Random cake','내 케이크 사진 저장':'Save my cake photo','파티로 돌아가기':'Back to the party','파티 입장하기':'Enter the party',
 '["시트","크림","토핑","표정","✦ 스페셜"]':'["Base","Cream","Topping","Face","✦ Special"]','게임 링크 복사':'Copy game link','"게임 링크"':'"Game link"',
 'Claude의 공유 버튼으로 이 페이지 링크를 보내 줘.':'Send this page\'s link with Claude\'s Share button.','친구에게도 초대장 보내기':'Invite your friends too','같은 링크로 들어온 친구들과':'Friends who open the same link','한 집에서 함께 놀 수 있어.':'can play together in one house.',
 '초대장 이미지 저장':'Save invitation image','복사했어! 친구한테 보내 줘.':'Copied! Send it to a friend.','길게 눌러서 직접 복사해 줘.':'Press and hold to copy it.',
 '우리, 한 조각씩 나눠 가진 사이':'We shared a slice each','우리 여기서 만날래?':'Shall we meet here?','"오늘의 나, "':'"Today I\'m a "','+" 케이크"':'+" cake"',
 '이브에 집에서 만난 우리 둘':'The two of us, at home on Christmas Eve','케이크 사 오지 마. 네가 케이크야.':'Don\'t bring a cake. You\'re the cake.',
 '한 조각씩 교환 완료':'Slices swapped','사진 인화 중...':'Printing photo...','메리빌리지 기념 카드':'Merry Village keepsake card','"메리빌리지  ':'"Merry Village  ',
 '사진을 길게 눌러도 저장할 수 있어.':'You can also press and hold the photo to save it.','사진을 만들지 못했어. 화면을 캡처해 줘.':'Couldn\'t make the photo. Take a screenshot instead.','" 사진 저장"':'" Save photo"',
 '이 브라우저에서는 소리를 켤 수 없어.':'Sound isn\'t available in this browser.','클럽 음악을 켰어':'Club music on','거실에 캐럴을 틀었어':'Carols on in the living room','음악을 껐어':'Music off',
 '"계단"':'"Stairs"','2층 클럽이야. 같이 춤출래?':'This is the 2F club. Dance with me?','1층 거실로 돌아왔어.':'Back in the 1F living room.','"1층 거실"':'"1F living room"','"2층 클럽"':'"2F club"',
 '"김생크림"':'"Fresh Cream Kim"','"나"':'"Me"','" "+i.slot+"호"':'" #"+i.slot','"친구"':'"Friend"',
 '방이 꽉 찼어. 다음에 다시 만나자.':'The room is full. See you next time.','친구가 자리를 옮겼어. 다시 다가가 볼까?':'Your friend moved. Try walking over again?','잠시만 기다렸다 보내 줘.':'Wait a moment before sending.',
 '파티에 다시 연결됐어.':'Reconnected to the party.','친구가 놀러 왔어!':'A friend dropped by!','친구가 집에 돌아갔어.':'A friend went home.','네트워크를 확인하고 있어.':'Checking the network.','"내가"':'"You:"',
 '✦ 메리 크리스마스 ✦':'✦ Merry Christmas ✦','둘만의 기념사진이 생겼어!':'You got a photo together!','소원 빌자! ✦':'Make a wish! ✦','내 한 조각 줄게!':'Have a slice of me!',
 '초를 꽂아 줬어!':'You gave a candle!','하트를 보냈어!':'You sent a heart!','한 조각 줬어. 서로 나누면 사진이 생겨!':'You gave a slice. Swap slices to get a photo!',
 '한테 초를 받았어. 하트로 답해 볼까?':' gave you a candle. Send a heart back?','한테 하트가 왔어!':' sent you a heart!','한테 한 조각 받았어. 너도 나눠 줘!':' gave you a slice. Share yours too!',
 '조금 옆을 눌러 봐.':'Try tapping a bit to the side.','친구를 다시 눌러 줘.':'Tap your friend again.','계단에서 내려오면 다가갈게.':'I\'ll come over once they\'re off the stairs.',
 ' 옆에 왔어. 초를 꽂아 볼까?':' is right here. Give a candle?','친구가 설 자리가 좁아. 한 걸음 옆에서 만나자.':'Not enough room there. Let\'s meet a step aside.','잠깐 쉬자!':'Taking a break!',
 '계단을 따라 클럽으로 가는 중이야.':'Heading up the stairs to the club.','앗, 크림 녹는다!':'Oops, my cream is melting!','☕  후후':'☕  Sip','마시멜로 두 개. 하나는 네 거야.':'Two marshmallows. One is yours.',
 '"폭신해':'"So comfy','바닥을 누르면 다시 일어나.':'Tap the floor to get up.','눈이 와! ❄':'It\'s snowing! ❄','✦ 명예 집주인 ✦':'✦ Honorary host ✦','집에 들어가는 중':'Going inside',
 '3D 공간을 열 수 없어. 하드웨어 가속이 켜진 Chrome이나 Edge로 열어 줘.':'Can\'t open the 3D space. Try Chrome or Edge with hardware acceleration on.',
 '지금은 방이 꽉 찼어. 최대 15명이야.':'The room is full right now (max 15).','집을 여는 중 문제가 생겼어. 새로고침하고 다시 시도해 줘.':'Something went wrong opening the house. Refresh and try again.',
 '정면으로 시점을 맞췄어.':'View reset to the front.','우리 집에서 놀자':'Come hang out at my place','바닥을 콕 눌러 걸어가':'Tap the floor to walk',
 '화면을 밀면 시선이 돌아가. 두 손가락이나 휠로 가까이 볼 수 있어. PC는 방향키와 WASD도 돼.':'Drag to look around. Pinch or scroll to zoom. On a PC you can also use the arrow keys or WASD.',
 '1층엔 코코아, 2층엔 클럽':'Cocoa on 1F, club on 2F','아래층과 위층은 계단으로 이어져. 층 이동 버튼이나 집 구경에서 목적지를 골라 봐.':'The floors are joined by stairs. Use the floor button or the house tour to pick where to go.',
 '지금부터 네가 디제이야.':'You\'re the DJ now.','지금부터 네가 디제이':'You\'re the DJ now',
 '2층에서 장르를 누르면 방 전체의 음악이 바뀌어. 소리 크기는 각자 기기에서 조절해. 처음 계단을 오르면 음악이 켜져.':'On 2F, tap the genre to change the music for the whole room. Each device sets its own volume. Music starts the first time you climb the stairs.',
 '친구에게 한 조각':'A slice for a friend','김생크림이나 친구에게 초를 꽂거나 하트를 보내 봐. 서로 한 조각을 주면 사진이 생겨. 나가기 전에 저장해 둬.':'Give Fresh Cream Kim or a friend a candle or a heart. Swap slices to get a photo. Save it before you leave.',
 '05　말풍선으로 수다':'05　Chat with bubbles','말하기 버튼이나 Enter를 누르고 한 줄을 보내면 내 케이크 머리 위에 5초 동안 떠.':'Press Talk or Enter and send a line. It floats above your cake for 5 seconds.',
 '이장님은 늘 집에 있고, 친구가 오면 다 같이 놀 수 있어.':'When you\'re alone or with friends, the Village Chief is always home to play.',
 '"알겠어"':'"Got it"','누구랑 놀까?':'Who do you want to hang out with?','어디로 갈까?':'Where to?','모두 들르면 명예 집주인!':'Visit them all to become an honorary host!','"명예 집주인"':'"Honorary host"',
 '장르를 바꾸면 조명도 달라져.':'Change the genre and the lights change too.','"테크노 136 BPM"':'"Techno 136 BPM"','"하우스 122 BPM"':'"House 122 BPM"','"페기 구 Cercle"':'"Peggy Gou Cercle"','" 틀기"':'" · play"','댄스 플로어로 가기':'Go to the dance floor',
 '바닥을 눌러 걷고, 화면을 밀어 둘러봐.':'Tap the floor to walk, drag to look around.','"혼자"':'"Just you"','+"명"':'+" here"','"연결 중"':'"Connecting"',
 '집 구경 ':'House tour ','"시점 복귀"':'"Reset view"',' 변경"':' change"','음악 장르 바꾸기':'Change music genre',
 '"친구 선택"':'"Choose friend"','"자동 응답"':'"Auto reply"','"초 꽂기"':'"Candle"','"하트"':'"Heart"','"한 조각"':'"Slice"','"말하기"':'"Talk"',
 '"케이크 꾸미기"':'"Decorate cake"','"기념사진"':'"Keepsake photo"','"내 사진"':'"My photo"','나 여기 있어!':'I\'m right here!','집을 나갈까?':'Leave the house?',
 '파티 사진은 나가기 전에 저장해 줘.':'Save your party photos before you go.','"처음으로"':'"Back to start"','"조금 더 놀래"':'"Stay a bit longer"',
 '"안녕!"':'"Hi!"','"메리 크리스마스"':'"Merry Christmas"','"춤추러 가자"':'"Let\'s go dance"','"초 고마워요"':'"Thanks for the candle"',
 '아직 대화가 없어. 먼저 인사해 봐!':'No messages yet. Say hi first!','2초에 한 번씩 말할 수 있어.':'You can talk once every 2 seconds.',
 '한 줄로 말해 봐 (40자)':'Say something (40 chars)','말풍선 메시지':'Speech bubble message','>보내기<':'>Send<',
}
EN = KO
for k in sorted(T, key=len, reverse=True):
    if k not in EN:
        print('MISSING KEY', repr(k)); continue
    # 아포스트로피는 JS 문자열 안이므로 \u0027 이스케이프로 넣는다.
    # (’ 로 바꾸면 제목 글꼴에서 전각 문자로 그려져 Don’ t 처럼 간격이 벌어진다)
    EN = EN.replace(k, T[k].replace("'", '\\u0027'))
EN = sub(EN, 'window.mvDJ(e,1,', 'window.mvDJ(e,0,')
EN = sub(EN, 'window.mvDance(e,1,', 'window.mvDance(e,0,')
EN = sub(EN, 'window.mvTrain(e,1)', 'window.mvTrain(e,0)')
left = sorted(set(re.findall(r'[가-힣][^"\'`<>{}$\\\n]*', EN)))
print('Korean left in EN:', left)

EN_DATA = ('df=df.map((d,i)=>[["Vanilla","Cocoa","Matcha","Red velvet"][i],...d.slice(1)]);'
 'eA=eA.map((d,i)=>[["Milk","Strawberry","Mint","Lavender"][i],...d.slice(1)]);'
 'gl=["Strawberry","Ribbon","Tangerine","Star","Cherry","Tree","Snowman","Santa hat"];tA=["Smile","Shy","Wink","Sleepy"];'
 'Object.entries({tree:"Light the tree",fire:"Warm up by the fire",sofa:"Sit on the sofa",cocoa:"A cup of cocoa",deck:"DJ booth",dance:"Dance floor",lounge:"Sit in the lounge",window:"Watch the snow"}).forEach(([k,v])=>House.items[k][0]=v);')

newjs = prefix + 'window.__MV=L=>L==="en"?MV_EN():MV_KO();function MV_KO(){' + KO + '}function MV_EN(){' + EN_DATA + EN + '}})();'

# ---------- page shell ----------
head_body = html[:_s0]
CSS = '''
#chat{position:fixed;z-index:60;left:50%;transform:translateX(-50%);bottom:calc(max(14px,env(safe-area-inset-bottom)) + 92px);width:min(439px,calc(100% - 20px));background:#171830f0;border:1px solid #fce7c4;border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:8px;box-shadow:0 8px 30px #0a0d2399;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif}
#chat[hidden]{display:none}
#chatlog{max-height:132px;overflow-y:auto;display:flex;flex-direction:column;gap:3px;font-size:13px;color:#fff1d8}
#chatlog p{margin:0;line-height:1.45;overflow-wrap:anywhere}#chatlog b{color:#ffdc9b;font-weight:700}#chatlog .mine b{color:#ffb3bd}#chatlog .empty{color:#c9bfd8}
#chat .quick{display:flex;gap:6px;flex-wrap:wrap}
#chat .quick button{min-height:32px;padding:0 11px;border-radius:16px;background:#fff6e7;color:#752638;font-size:13px;font-weight:600;border:0}
#chat .say{display:flex;gap:6px}
#sayIn{flex:1;min-width:0;font:16px/1.3 inherit;font-family:inherit;padding:10px 12px;border-radius:10px;border:1px solid #e7cdb1;background:#fffaf1;color:#452839}
#chat .sendSay{background:linear-gradient(155deg,#a8333b,#85212f);color:#fff4d6;border:1px solid #eccba1;border-radius:10px;padding:0 16px;min-height:44px;font-weight:700;font-size:15px}
#chat .x{min-width:44px;min-height:44px;border-radius:10px;background:#ffffff14;color:#fff1d8;border:0;justify-content:center}
#langpick{position:fixed;inset:0;z-index:500;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:24px;text-shadow:0 3px 0 #0f132c}
#langpick h1{margin:0;font-size:clamp(34px,7vw,64px);line-height:1.05;font-weight:700;color:#fffceb}
#langpick p{margin:0 0 18px;color:#ffe7b3;font-size:15px;letter-spacing:-.01em}
#langpick .row{display:flex;gap:14px;flex-wrap:wrap;justify-content:center}
#langpick button{min-width:150px}
'''
head_body = head_body.replace('</style></head>', CSS + '</style></head>', 1)
assert CSS in head_body
LANG = ('<div id="langpick" role="dialog" aria-labelledby="lp-t"><h1 id="lp-t">메리빌리지<br>Merry Village</h1>'
        '<p>언어를 선택해 주세요 · Choose your language</p><div class="row">'
        '<button type="button" class="open" data-lang="ko">한국어</button><button type="button" class="open" data-lang="en">English</button></div></div>')
head_body = head_body.replace('<dialog id="dialog"></dialog>', '<dialog id="dialog"></dialog>' + LANG, 1)
assert LANG in head_body
head_body = head_body.replace('<title>메리빌리지 · 크리스마스 하우스 & 클럽</title>',
  '<title>메리빌리지 · 크리스마스 하우스 & 클럽</title><meta name="claude:search" content="A cozy 3D Christmas party game where each visitor decorates a cake character and walks around a two-floor house with a living room and a club. Several people can join at once, see each other move, dance, give candles and chat with speech bubbles above their cakes. Pixel-art night village style, Korean and English.">', 1)
PICK = ('<script>{const lp=document.getElementById("langpick");lp.addEventListener("click",e=>{const b=e.target.closest("[data-lang]");if(!b)return;'
        'const L=b.dataset.lang;document.documentElement.lang=L;lp.remove();window.__MV(L)})}</script>')
DJBAR = open(os.path.join(ROOT, 'tools', 'djbar.html'), encoding='utf8').read()
DANCE = open(os.path.join(ROOT, 'tools', 'dance.html'), encoding='utf8').read()
MOBILE = open(os.path.join(ROOT, 'tools', 'mobile.html'), encoding='utf8').read()
TRAIN = open(os.path.join(ROOT, 'tools', 'train.html'), encoding='utf8').read()
# 게임(아티팩트)에는 트리 기차를 따로 된 파일(train.css, train.js)로 올린다
_tc = TRAIN.split('<style>',1)[1].split('</style>',1)[0]
_tj = TRAIN.split('<script>',1)[1].split('</script>',1)[0]
os.makedirs(os.path.join(ROOT, 'live'), exist_ok=True)
open(os.path.join(ROOT, 'live', 'train.css'), 'w', encoding='utf8').write(_tc.strip() + '\n')
open(os.path.join(ROOT, 'live', 'train.js'), 'w', encoding='utf8').write(_tj.strip() + '\n')
# 프리미엄 스킨과 촛대리 상점 (tools/shop.html): 그림은 live/skins/에 있다
SHOP = open(os.path.join(ROOT, 'tools', 'shop.html'), encoding='utf8').read()
open(os.path.join(ROOT, 'live', 'shop.css'), 'w', encoding='utf8').write(SHOP.split('<style>',1)[1].split('</style>',1)[0].strip() + '\n')
open(os.path.join(ROOT, 'live', 'shop.js'), 'w', encoding='utf8').write(SHOP.split('<script>',1)[1].split('</script>',1)[0].strip() + '\n')
out = head_body + '<script>' + newjs + '</script>' + DJBAR + DANCE + MOBILE + TRAIN + SHOP + PICK + '</body></html>'
# 기본 NPC 이름: 김생크림 → 이장님 (모습은 tools/shop.html의 mvChief)
for _a, _b in [('Give Fresh Cream Kim', 'Give the Village Chief'), ('host, Fresh Cream Kim', 'host, the Village Chief'),
               ('alone, Fresh Cream Kim', 'alone, the Village Chief'), ('Fresh Cream Kim', 'Village Chief'), ('김생크림', '이장님'), ("if(people.size>=4)return {error:'full'};", "if(people.size>=15)return {error:'full'};")]:
    out = out.replace(_a, _b)
# 왁뿌 타워(팀원 작업, cloudflare/extra/tower.js) 연결. 자세한 설명은 docs/tower-index-changes.md
HOOK = ('try{window.mvHook&&window.mvHook({R:R,scene:b,cam:D,room:L,House:House,me:()=>K,mp:()=>MP,who:(pe,lk)=>{try{return ir({slot:mpSlot(pe),look:lk})}catch(_w){return""}},'
        'cake:Tf,walk:sh,T:{Mesh:Ht,Box:Ci,Mat:Qs,Basic:Ii,Group:kn,Scene:Fr,Cam:zt,Color:et,V3:Q,Cyl:Hs,Sph:ts,Dir:Yr,Hemi:Qr,Point:Vr,Plane:es,Tex:Or,Ray:Wr,Fog:Ur,SRGB:tn}})}catch(_e){console.warn(_e)}')
for _a, _b, _n in [
    ('function Qf(){Cl=performance.now()+2500}window.mvTrainKit', 'function Qf(){Cl=performance.now()+2500}' + HOOK + 'window.mvTrainKit', 2),
    ('return{twinkle:Qf,draw:zf,', 'return{twinkle:Qf,draw:(c,v,w)=>{window.mvTowerOn||zf(c,v,w)},', 2),
    ('i.slot===K.slot?"나":gl[i.look[2]]+" "+i.slot+"호":"친구"', 'i.slot===K.slot?"나":(window.mvNick&&window.mvNick(i.slot)||gl[i.look[2]]+" "+i.slot+"호"):"친구"', 1),
    ('i.slot===K.slot?"Me":gl[i.look[2]]+" #"+i.slot:"Friend"', 'i.slot===K.slot?"Me":(window.mvNick&&window.mvNick(i.slot)||gl[i.look[2]]+" #"+i.slot):"Friend"', 1),
    ('<script>{const lp=document.getElementById("langpick");', '<script src="tower.js?v=9"></script><script src="title.js?v=3"></script><script>{const lp=document.getElementById("langpick");', 1)]:
    assert out.count(_a) == _n, (_a[:50], out.count(_a))
    out = out.replace(_a, _b)
# 위쪽 "집 구경 0/8" 버튼은 왼쪽 아래 지도 아이콘과 겹쳐서 뺀다
for _a, _b in [('+bt("quest","집 구경 <small>"+Oi.size+"/8</small>")', ''),
               ('+bt("quest","House tour <small>"+Oi.size+"/8</small>")', ''),
               ('층 이동 버튼이나 집 구경에서 목적지를 골라 봐.', '층 이동 버튼이나 지도에서 목적지를 골라 봐.'),
               ('Use the floor button or the house tour to pick where to go.', 'Use the floor button or the map to pick where to go.')]:
    assert out.count(_a) == 1, (_a, out.count(_a))
    out = out.replace(_a, _b)
open(OUT, 'w', encoding='utf8').write(out)
print('written', len(out))
