// 트리 옆 '트리 밝히기' 버튼과 왁뿌 타워 버튼 모양. 아래쪽은 이장님과 채팅 욕설 필터.
(function(){
 "use strict";
 var TREE={x:-5.83,z:-5.7},kit=null,V=null;
 function ko(){return document.documentElement.lang!=="en"}
 // 3D 장면이 만들어지면 tools/train.html이 부른다
 window.mvNpcKit=function(k){kit=k;var b=k.b;V=k.D.position.clone();
  try{window.mvChief&&window.mvChief(k)}catch(e){console.warn(e)}
  var before=b.onBeforeRender;b.onBeforeRender=function(r,sc,cam){try{frame(cam)}catch(e){}return before.apply(this,arguments)};
 };
 // 3D 위치를 화면 좌표로
 function scr(x,y,z,strict){if(!kit||!V)return null;var c=kit.D;V.set(x,y,z).project(c);if(V.z>1||V.z<-1)return null;if(strict&&(Math.abs(V.x)>1||Math.abs(V.y)>1))return null;return{x:(V.x+1)/2*innerWidth,y:(1-V.y)/2*innerHeight}}
 function el(id,cls){var e=document.getElementById(id);if(!e){e=document.createElement(cls==="btn"?"button":"div");e.id=id;if(cls==="btn"){e.type="button";e.className="mvfloat mvworldbtn"}else e.className="mvfloat";e.hidden=!0;document.body.appendChild(e)}return e}
 function put(e,p,ax,ay){if(!p){e.hidden=!0;return}e.hidden=!1;var w=e.offsetWidth,h=e.offsetHeight,x=Math.max(8,Math.min(innerWidth-w-8,p.x-w*ax)),y=Math.max(60,Math.min(innerHeight-h-150,p.y-h*ay));e.style.transform="translate("+x+"px,"+y+"px)"}

 function frame(cam){
  if(!kit||cam!==kit.D)return;var K=kit.K();
  var on=K&&K.floor===1&&!window.mvTowerOn&&!window.mvRiding&&document.getElementById("dock");
  var ch=document.getElementById("mvt-chip"),cs=ch&&ch.querySelector("span");if(cs&&!cs.dataset.mv){cs.dataset.mv=1;var tx=cs.textContent.replace(/^\s*\S+\s*/,"");cs.innerHTML='<i class="d" aria-hidden="true">🚪</i>'+tx}
  // '트리 밝히기' 버튼은 트리 오른쪽에
  treeBtn(on,cam);
 }
 function treeBtn(on,cam){
  var nb=document.querySelector("#dock .nearby"),tb=el("mvtreebtn","btn"),H=typeof House!=="undefined"?House:null,label=H&&H.items&&H.items.tree?H.items.tree[0]:"";
  var show=on&&nb&&label&&nb.textContent.indexOf(label)>=0;
  if(!tb.dataset.on){tb.dataset.on=1;tb.addEventListener("click",function(){var n=document.querySelector("#dock .nearby");n&&n.click()})}
  var p=null;if(show){var e=cam.matrixWorld.elements,rx=e[0],rz=e[2],l=Math.hypot(rx,rz)||1;p=scr(TREE.x+rx/l*2.5,2.4,TREE.z+rz/l*2.5)}
  if(p){tb.textContent="✦ "+label;put(tb,p,0,.5);document.body.classList.add("mv-treebtn")}else{tb.hidden=!0;document.body.classList.remove("mv-treebtn")}
 }
})();
// 기본 NPC(혼자일 때 놀아 주는 케이크)를 대머리 이장님으로: 원래 케이크 몸통(bun)은 숨기고,
// 발과 '초 꽂기' 초는 그대로 둔 채 그 자리에 이장님을 세운다. 이름표는 '이장님'.
(function(){
 var ko=function(){return (document.documentElement.lang||"ko").indexOf("en")!==0};
 // 채팅 욕설 필터: 글자 사이에 숫자·기호를 끼워도 잡는다 (예: 씨1발, f.u.c.k)
 // 앞에 +가 붙은 낱말은 띄어 써도 잡는다 (예: 씨 발). 짧은 낱말은 띄어쓰기를 허용하면 '할 시 발생' 같은 문장까지 잡혀서 뺐다.
 var BAD=["+씨발","+씨빨","+씨팔","+씨바","시발","시팔","시밸","+씨이발","+시이발","+씨부랄","+시부랄","ㅅㅂ","ㅆㅂ","ㅅ발","+병신","븅신","빙신","ㅂㅅ","ㅄ","+좆","존나","졸라","ㅈㄴ","+지랄","ㅈㄹ","+개새끼","+개새기","+개색기","+개색끼","+개쌔끼","+새끼야","+미친놈","+미친년","+미친새끼","+엠창","+느금","+니애미","+니어미","애미없","애비없","썅","+쌍놈","+쌍년","+등신","+또라이","닥쳐","+한남충","+김치녀","+섹스","+fuck","fuk","shit","bitch","asshole","pussy","cunt","motherf","nigg","faggot","retard","whore","slut"];
 var SEP="[\\d._\\-~!@#$%^&*()+=|/\\\\,'\"`:;?<>]{0,3}",SEPS="[\\s\\d._\\-~!@#$%^&*()+=|/\\\\,'\"`:;?<>]{0,3}";
 var BADRE=new RegExp(BAD.map(function(w){var sp=w[0]==="+";if(sp)w=w.slice(1);return Array.from(w).map(function(c){return c.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}).join(sp?SEPS:SEP)}).join("|"),"gi");
 window.mvFilter=function(t){return String(t||"").replace(BADRE,function(m){return "*".repeat(Math.min(5,Math.max(2,Array.from(m.replace(/[^\p{L}]/gu,"")).length)))})};
 // 2D 그림(기념사진, 친구 목록, 초대장)에 쓰는 이장님: 게임의 케이크 그림과 같은 36x36 크기
 window.mvChiefSVG=function(lit){
  var h='<ellipse cx="18" cy="33" rx="15" ry="2.4" fill="#27110d" opacity=".1"/><ellipse cx="18" cy="31.7" rx="15.6" ry="2.3" fill="#fff6f0"/>'
   +'<ellipse cx="12.4" cy="31.6" rx="2.1" ry="1.9" fill="#643423"/><ellipse cx="23.6" cy="31.6" rx="2.1" ry="1.9" fill="#643423"/>'
   +'<path d="M6 15V28.6Q6 30.6 18 30.6Q30 30.6 30 28.6V15Z" fill="#f7b6c8"/>'
   +'<path d="M6 15H11.2L12.2 26H6Z" fill="#6b7a3a"/><path d="M30 15H24.8L23.8 26H30Z" fill="#6b7a3a"/>'
   +'<rect x="6" y="26" width="24" height="2.3" fill="#fffaf2"/>';
  for(var i=0;i<14;i++)h+='<circle cx="'+(7+i*1.7).toFixed(1)+'" cy="27.15" r=".55" fill="'+(i%2?"#e2455a":"#2f9e64")+'"/>';
  h+='<path d="M12.4 20.4q1.7-1.9 3.4 0M20.2 20.4q1.7-1.9 3.4 0" stroke="#3a1d22" stroke-width=".8" fill="none" stroke-linecap="round"/>'
   +'<ellipse cx="10.9" cy="21.9" rx="1.4" ry=".8" fill="#ff7896" opacity=".55"/><ellipse cx="25.1" cy="21.9" rx="1.4" ry=".8" fill="#ff7896" opacity=".55"/>'
   +'<path d="M18 22.7C16.5 21.7 13.5 21.8 12 23.7C11.3 23 10.4 23.1 10.2 23.9C10.6 25.5 13.8 25.7 16.4 24.7C17.2 24.4 17.7 24 18 23.7C18.3 24 18.8 24.4 19.6 24.7C22.2 25.7 25.4 25.5 25.8 23.9C25.6 23.1 24.7 23 24 23.7C22.5 21.8 19.5 21.7 18 22.7Z" fill="#0a0608"/>';
  if(lit)h+='<rect x="24.45" y="4.2" width="1.85" height="9.1" rx=".6" fill="#f3d6ae"/><path stroke="#b12527" stroke-width="1.04" d="M24.47 6l1.8 -1m-1.8 3.4 1.8 -1m-1.8 3.4 1.8 -1"/><path d="M25.4 4.6v-1.1" stroke="#311c1c" stroke-width=".4"/><g class="flame"><path fill="#ff9d2c" d="M25.6 0c-1.4 1.5-2.9 4.1-.2 4.1 2.6 0 .5-3.2.2-4.1"/><ellipse fill="#fff1ad" cx="25.4" cy="2.7" rx=".72" ry="1.3"/></g>';
  h+='<path d="M5.6 15.2A12.4 7.4 0 0 1 30.4 15.2Z" fill="#f4b3c4"/>'
   +'<ellipse cx="13.4" cy="10.4" rx="2.3" ry=".8" fill="#fff" opacity=".9"/><path d="M9.3 11.3q.9 1.2 0 1.9q-.9-.7 0-1.9Z" fill="#bfe6ff"/>';
  [[7.3,3.6],[12.9,2.6],[17.4,4.2],[22.8,3],[28.6,2.4]].forEach(function(d){h+='<path d="M'+(d[0]-.85)+' 15.4v'+d[1]+'a.85 .85 0 0 0 1.7 0v-'+d[1]+'Z" fill="#fff6f0"/>'});
  for(i=0;i<16;i++)h+='<circle cx="'+(6+i*1.6).toFixed(1)+'" cy="15.3" r=".95" fill="#fff6f0" stroke="#e8d3c6" stroke-width=".2"/>';
  h+='<path d="M21.7 7.4q.9-2.4 2.5-3.4" stroke="#3d8a33" stroke-width=".6" fill="none" stroke-linecap="round"/><circle cx="21.4" cy="8.5" r="1.9" fill="#d81b3c"/><circle cx="20.8" cy="7.9" r=".5" fill="#fff" opacity=".6"/>';
  [1.6,3.2,4.8].forEach(function(r){var x=(r*.707).toFixed(2),d='M'+(16.6-x)+' '+(7.6-x)+'A'+r+' '+r+' 0 0 1 '+(16.6+ +x)+' '+(7.6-x);h+='<path d="'+d+'" stroke="#4a2626" stroke-opacity=".45" stroke-width="1.35" fill="none" stroke-linecap="round"/><path d="'+d+'" stroke="#fbecc0" stroke-width=".85" fill="none" stroke-linecap="round"/>'});
  return '<svg xmlns="http://www.w3.org/2000/svg" class="art" aria-hidden="true" viewBox="0 0 36 36">'+h+'</svg>';
 };
 // 이장님 걸음: 혼자 2층 클럽에 있을 때만 따라 올라오고, 그 밖에는 1층 거실을 천천히 혼자 돌아다닌다.
 // 돌아다니는 목적지는 시계로 정해서(9초마다) 여러 명이 접속해도 모두의 화면에서 같은 곳으로 간다.
 // 내가 말을 걸러 가면(초·하트·한 조각) 멈춰서 15초 동안 기다려 준다.
 var WANDER=[[-1.91,-2.68],[0.4,-2.2],[1.6,-3.8],[0.2,-5],[2.2,-5.6],[3.2,-2],[1,-.8],[2.8,1.2],[-.6,1.6],[4.6,4.4],[1.2,5.2],[-2.2,4.6],[3.6,-4.2],[-.4,-1.4]];
 window.mvChiefWalk=function(A,K,uo,solo,oo,As){
  if(!A||!K)return;var now=Date.now(),want=solo&&K.floor===2?2:1;
  if(uo&&uo.slot===0){A.hold=now+15000;if(A.slow&&A.path.length&&A.floor===K.floor)A.path=[]}
  if(A.path.length)return;
  if(A.floor!==want){if(want===2&&K.path&&K.path.length)return;As(A);A.slow=0;A.path=oo.journey(A,want===2?{x:-1.94,y:-16.58}:{x:-1.91,y:-2.68});return}
  if(want!==1||now<(A.hold||0))return;
  var slot=Math.floor(now/9000);if(slot===A.ws)return;A.ws=slot;
  var p=WANDER[(Math.imul(slot,2654435761)>>>0)%WANDER.length];
  if(Math.hypot(p[0]-A.x,p[1]-A.y)<.4)return;
  As(A);A.slow=1;A.path=oo.journey(A,{x:p[0],y:p[1]});
 };
 window.mvChief=function(k){
  var cur=null,C=null,mu=null,waves=[],cherry=null,faceMat=null,arcMats=null,WP=null;
  function tex(){if(faceMat)return faceMat;faceMat=k.oe(512,256,function(x,W,H){
   x.fillStyle="#f7b6c8";x.fillRect(0,0,512,256);
   x.fillStyle="#fffaf2";x.fillRect(0,190,512,40);
   for(var i=0;i<32;i++){x.fillStyle=i%2?"#e2455a":"#2f9e64";x.beginPath();x.arc(8+i*16,210,6,0,7);x.fill()}
   x.fillStyle="rgba(0,0,0,.08)";x.fillRect(0,230,512,26);
   // 올리브색 조끼
   x.fillStyle="#6b7a3a";x.beginPath();x.moveTo(60,0);x.lineTo(196,0);x.lineTo(214,188);x.lineTo(60,188);x.closePath();x.fill();x.beginPath();x.moveTo(452,0);x.lineTo(316,0);x.lineTo(298,188);x.lineTo(452,188);x.closePath();x.fill();
   x.strokeStyle="#4e5a28";x.lineWidth=4;x.strokeRect(332,120,60,44);
   x.fillStyle="#c9a14a";for(var yy=8;yy<186;yy+=14){x.fillRect(196+yy*.09,yy,5,7);x.fillRect(311-yy*.09,yy,5,7)}
   // 볼 (웃는 눈은 3D 선으로 따로 그린다)
   var fx=256,fy=104;
   x.fillStyle="rgba(255,120,150,.55)";x.beginPath();x.ellipse(fx-62,fy+20,16,9,0,0,7);x.ellipse(fx+62,fy+20,16,9,0,0,7);x.fill();
  });return faceMat}
  function arcs(){if(arcMats)return arcMats;// 와이파이 모양: 같은 중심에서 커지는 곡선 세 개 (한 장에 하나씩, 따로 깜빡이게)
   arcMats=[30,68,106].map(function(r){return k.oe(256,256,function(x){x.lineCap="round";[["rgba(70,30,30,.45)",29],["#fbecc0",21]].forEach(function(s){x.strokeStyle=s[0];x.lineWidth=s[1];x.beginPath();x.arc(128,214,r,-Math.PI*.76,-Math.PI*.24);x.stroke()})},!0,!0)});return arcMats}
  function build(E){
   var w=E.cakeBody;E.bun.visible=!1;E.candleG.position.y=1.43;
   C=k.pe(w,0,.053,0);C.scale.set(.7,.95,.7);
   var cream=0xfff6f0;
   var body=k.P(C,tex(),0,.6775,0,1,1,1.05,48,!1);body.rotation.y=Math.PI;
   k.P(C,0xe8c08a,0,.16,0,1,.95,.08,48,!1);
   k.P(C,cream,0,1.2,0,1,1,.02,48,!1);
   for(var i=0;i<26;i++){var a=i/26*Math.PI*2;k.be(C,cream,Math.sin(a)*.97,1.2,Math.cos(a)*.97,.11,.085,.11,!1)}
   // 녹아내리는 크림
   [[.75,.55],[1.15,.85],[1.6,.4],[2.1,.7],[2.6,.95],[3.14,.6],[3.7,.8],[4.2,.5],[4.7,.9],[5.2,.65],[5.6,.45]].forEach(function(d){var l=d[1]*.6,x0=Math.sin(d[0])*.985,z0=Math.cos(d[0])*.985;k.P(C,cream,x0,1.2-l/2,z0,.075,.05,l,10,!1);k.be(C,cream,x0,1.2-l,z0,.075,.1,.075,!1)});
   var pd=k.P(C,cream,0,-.04,0,1.18,1.22,.04,40,!1);pd.scale.z*=.9;k.be(C,cream,1.1,-.03,.5,.14,.04,.14,!1);
   // 웃는 눈: 게임 케이크처럼 3D 선으로
   [-1,1].forEach(function(sd){var ex=sd*.3,pts=[];for(var j=0;j<=6;j++){var a=Math.PI*(1.15+.7*j/6),x=ex+Math.cos(a)*.11,y=.79-Math.sin(a)*.08;pts.push([x,y,Math.sqrt(1-x*x)+.015])}
    for(j=0;j<6;j++)k.Le(C,0x3a1d22,pts[j],pts[j+1],.028,!1)});
   // 까만 팔자 콧수염
   mu=k.pe(C,0,.705,1.0);var mm=0x030203;
   k.be(mu,mm,0,.01,0,.12,.06,.06,!1);
   [-1,1].forEach(function(s){k.be(mu,mm,s*.2,-.01,-.02,.17,.065,.06,!1).rotation.z=s*.18;k.be(mu,mm,s*.37,.03,-.09,.075,.055,.05,!1);k.be(mu,mm,s*.43,.085,-.12,.045,.045,.04,!1)});
   // 반짝이는 대머리, 체리, 땀방울
   var hd=k.pe(C,0,1.2,0);hd.scale.set(1,.7/.95,1);
   k.be(hd,0xf4b3c4,0,0,0,.98,.54,.98,!1);
   k.be(hd,k.Je(0xffffff),-.3,.49,.3,.18,.05,.11,!1);
   cherry=k.pe(hd,.42,.5,.2);k.be(cherry,0xd81b3c,0,0,0,.2,.2,.2,!1);k.Le(cherry,0x3d8a33,[.03,.15,0],[.16,.36,0],.025,!1);
   k.be(hd,0xbfe6ff,-.62,.3,.55,.07,.1,.07,!1);
   // 머리 위로 퍼지는 방송 신호
   waves=arcs().map(function(m){return k.ie(hd,m,0,1.25,0,1.9,1.9,.001,!1)});
   E.tag&&E.tag.lastChild&&(E.tag.lastChild.textContent=ko()?"이장님":"Village Chief");
  }
  var before=k.b.onBeforeRender;k.b.onBeforeRender=function(r,sc,cam){try{tick(cam)}catch(e){}return before.apply(this,arguments)};
  function tick(cam){
   if(cam!==k.D)return;var E=k.En.get(0);
   if(!WP)WP=cam.position.clone();
   if(E!==cur){cur=E;C=null;if(E)build(E)}
   if(!E||!C)return;
   var t=performance.now()/1000,talk=t%4<2.6;
   C.rotation.x=E.bun.rotation.x;C.rotation.z=E.bun.rotation.z;
   mu.rotation.z=talk?Math.sin(t*16)*.12:0;mu.scale.y=talk?1+Math.abs(Math.sin(t*12))*.25:1;
   cherry.rotation.z=Math.sin(t*5)*.25;
   // 말할 때는 안쪽부터 차례로 밝아지고, 쉴 때도 흐리게 남아 있다
   var lit=talk?Math.floor(t*3)%4:3;
   waves.forEach(function(w,i){w.material.opacity=talk?(i<lit?1:.55):.9;w.getWorldPosition(WP);w.lookAt(cam.position.x,WP.y,cam.position.z)});
   C.updateMatrixWorld(!0);
  }
 };
})();
