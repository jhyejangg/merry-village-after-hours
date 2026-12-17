// 1층 트리 기차와 방명록: 트리를 감은 레일을 타고 꼭대기까지 올라간 뒤 뛰어내린다.
// 모두 같은 시계(26초 한 바퀴)를 써서, 접속한 사람 모두에게 같은 기차가 보인다.
(function(){
 var TX=-5.83,TZ=-5.7,CYC=10,TURNS=2.25,Y0=.42,Y1=6.3,A0=1.11,GAP=.62,PI=Math.PI;
 var STATION={x:-3.0,y:-4.15},LAND=[[-2.25,-3.3],[-3.35,-2.55],[-1.75,-4.85],[-2.55,-2.05]];
 var CARS=[0x2f6fd8,0xffd166,0x2f9e64,0xf08fb0];
 var PH=[["메리 크리스마스! 🎄","Merry Christmas! 🎄"],["같이 춤춰서 즐거웠어 🎵","Loved dancing with you 🎵"],["초 꽂아줘서 고마워 🕯️","Thanks for the candle 🕯️"],["내년 이브에도 여기서 만나","See you here next Eve"],["잠옷 파티 최고 😴","Best pajama party ever 😴"],["케이크 꾸미기 장인 등장","A cake-decorating master!"],["트리 기차 또 탈래 🚂","Tree train again, please 🚂"],["여기 너무 따뜻해 ☕","So cozy in here ☕"]];
 var GBW={x:-9.78,z:-6.6,y:5.4,w:3,h:2.4};
 var kit=null,trk=null,veh=[],conf=[],gb={mat:null,ctx:null},G={db:null,uid:null,notes:[],mine:null,lastPost:0,ro:false};
 var S={code:0,walk:false,riding:false,lastT:-1,frame:-1,label:"",cam:null},room=null,rides={},me="";
 function ko(){return document.documentElement.lang!=="en"}
 function eio(k){return k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2}
 function eo(k){return 1-Math.pow(1-k,3)}
 function cl(v,a,b){return Math.max(a,Math.min(b,v))}
 // 나선 레일: 길이로 위치를 찾을 수 있게 미리 재 둔다
 var N=360,pts=[],cum=[0],LEN=0;
 (function(){for(var i=0;i<=N;i++){var u=i/N,a=A0+u*PI*2*TURNS,y=Y0+u*(Y1-Y0),r=2.26*(1-.74*y/6.9)+.4;pts.push([TX+Math.sin(a)*r,y,TZ+Math.cos(a)*r]);if(i){var p=pts[i-1],q=pts[i];cum.push(cum[i-1]+Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]))}}LEN=cum[N]})();
 function at(s,off){s=cl(s,0,LEN);var lo=0,hi=N;while(hi-lo>1){var m=(lo+hi)>>1;cum[m]<=s?lo=m:hi=m}var f=(s-cum[lo])/((cum[hi]-cum[lo])||1),p=pts[lo],q=pts[hi],x=p[0]+(q[0]-p[0])*f,y=p[1]+(q[1]-p[1])*f,z=p[2]+(q[2]-p[2])*f;if(off){var dx=x-TX,dz=z-TZ,l=Math.hypot(dx,dz)||1;x+=dx/l*off;z+=dz/l*off}return[x,y,z]}
 var S0=4*GAP+.4,TOP=LEN-.15;
 // 한 바퀴 10초: 역에서 출발(DEP) → 꼭대기(UP) → 잠깐 멈춤 → 내려오기 시작(DOWN) → 역 도착(BACK)
 var DEP=2,UP=6.5,DOWN=8.3,BACK=9.8;
 function head(t){return t<DEP?S0:t<UP?S0+(TOP-S0)*eio((t-DEP)/(UP-DEP)):t<DOWN?TOP:t<BACK?TOP+(S0-TOP)*eio((t-DOWN)/(BACK-DOWN)):S0}
 function jumpAt(car){return UP+.6+.35*car}
 function clock(){var tc=Date.now()/1000,c=Math.floor(tc/CYC);return{c:c,t:tc-c*CYC,tc:tc}}
 // 탄 사람의 위치: 기차 칸 안, 뛰어내리는 중, 아니면 null
 function view(code,ck){if(!(code>0))return null;var rc=Math.floor(code/8),car=code%8-1;if(car<0||car>3)return null;
  if(rc===ck.c+1&&ck.t>=BACK)return{car:car,t:-1};
  if(rc!==ck.c)return null;var js=jumpAt(car);if(ck.t>=js+2)return null;return{car:car,t:ck.t}}
 function carPos(car,t){var s=head(t<0?0:t)-(car+1)*GAP,p=at(s),q=at(s+.08);return{p:p,yaw:Math.atan2(q[0]-p[0],q[2]-p[2])}}

 window.mvTrainKit=function(k){
  kit=k;veh=[];conf=[];
  var b=k.b,g=k.pe(b),i,j;trk=g;
  // 레일 두 줄과 침목
  var M=110;for(var o of[-.085,.085])for(i=0;i<M;i++)k.Le(g,0x34343c,at(LEN*i/M,o),at(LEN*(i+1)/M,o),.024,!1,6);
  var T=Math.floor(LEN/.27);for(i=0;i<T;i++){var p=at(i*.27+.1),dx=p[0]-TX,dz=p[2]-TZ,l=Math.hypot(dx,dz);var tie=k.ie(g,0x6b4426,p[0],p[1]-.035,p[2],.3,.03,.075,!1);tie.rotation.y=Math.atan2(-dz/l,dx/l)}
  // 출발역 표지
  var sp=at(S0-2.2*GAP,.55);k.P(g,0x5a3420,sp[0],.45,sp[2],.035,.035,.9,8,!1);k.ie(g,0xc8323a,sp[0],.95,sp[2],.42,.2,.04,!1);
  k.Re(g);
  // 기관차와 객차 네 칸
  var loco=k.pe(b);
  k.ie(loco,0xc8323a,0,.13,.03,.28,.13,.44,!1);
  k.P(loco,0xc8323a,0,.25,.09,.11,.11,.28,14,!1).rotation.x=PI/2;
  k.ie(loco,0x2f7d46,0,.28,-.12,.29,.2,.16,!1);k.ie(loco,0xffd166,0,.4,-.12,.33,.035,.2,!1);
  k.P(loco,0x333333,0,.39,.18,.035,.05,.14,10,!1);k.be(loco,k.Je(0xfff6c8),0,.25,.24,.04);
  for(var s of[-1,1])for(var z of[-.12,.12])k.P(loco,0xffd166,s*.15,.07,z,.06,.06,.04,12,!1).rotation.z=PI/2;
  var puff=[k.be(loco,k.Je(0xfffaf2),0,.55,.2,.05),k.be(loco,k.Je(0xfffaf2),0,.66,.16,.04)];loco.userData.puff=puff;veh.push(loco);
  CARS.forEach(function(c){var v=k.pe(b);k.ie(v,c,0,.12,0,.3,.11,.36,!1);k.ie(v,0x3a2a20,0,.18,0,.24,.02,.3,!1);for(var s of[-1,1])for(var z of[-.11,.11])k.P(v,0x333333,s*.16,.06,z,.05,.05,.04,12,!1).rotation.z=PI/2;veh.push(v)});
  // 꼭대기 도착 꽃가루
  var cc=[0xffd166,0xe2455a,0x7fe3a8,0x7fb2ff,0xfffaf2,0xc9a8f0];
  for(i=0;i<42;i++){var m=k.ie(b,k.Je(cc[i%6]),TX,7,TZ,.09,.05,.01,!1);m.visible=!1;var a=i*2.39,sp2=.9+(i*37%10)/10;conf.push({m:m,vx:Math.cos(a)*sp2,vz:Math.sin(a)*sp2,vy:1.6+(i*53%10)/6,r:i})}
  // 방명록 게시판: 트리 뒤 왼쪽 벽, 초·화분 선반 위에 걸어 둔다 (소파·트리에 가리지 않게)
  var e=k.pe(b,GBW.x,0,GBW.z,PI/2);
  gb.mat=k.oe(640,512,function(c){gb.ctx=c},!0);
  k.ie(e,0x5a3420,0,GBW.y,-.03,GBW.w+.2,GBW.h+.18,.06,!1);k.ie(e,gb.mat,0,GBW.y,.01,GBW.w,GBW.h,.02,!1);
  // 게시판 위 작은 전구 줄
  for(var li=0;li<7;li++)k.be(e,k.Je([0xffd166,0xe2455a,0x7fe3a8][li%3]),-GBW.w/2+li*GBW.w/6,GBW.y+GBW.h/2+.16,.06,.045);
  drawBoard();
  place(clock());
  try{window.mvShopKit&&window.mvShopKit(k)}catch(e){console.warn(e)}
  // 게임이 케이크를 다 그린 뒤, 화면에 그리기 직전에 탄 사람을 기차 위로 옮긴다
  var before=b.onBeforeRender;
  b.onBeforeRender=function(r,sc,cam){try{frame(cam)}catch(e){}return before.apply(this,arguments)};
 };

 function place(ck){var h=head(ck.t);for(var i=0;i<veh.length;i++){var s=h-i*GAP,p=at(s),q=at(s+.08),v=veh[i];v.position.set(p[0],p[1]+.02,p[2]);v.lookAt(q[0],q[1]+.02,q[2])}
  var pf=veh[0]&&veh[0].userData.puff;if(pf){var mv=ck.t>=DEP&&ck.t<BACK&&!(ck.t>=UP&&ck.t<DOWN);pf.forEach(function(m,i){var k=(ck.t*2.2+i*.5)%1;m.visible=mv;m.position.y=.5+k*.3;m.scale.setScalar(.03+k*.05)})}
  var busy=S.code>0||people().some(function(p){return Math.floor(rideOf(p)/8)===ck.c});
  conf.forEach(function(o){var k=ck.t-UP-.05;var on=busy&&k>0&&k<2.6;o.m.visible=on;if(!on)return;o.m.position.set(TX+o.vx*k,6.9+o.vy*k-2.2*k*k,TZ+o.vz*k);o.m.rotation.set(o.r+k*5,o.r*2+k*3,k*4)})}
 function people(){try{return kit?kit.gs()||[]:[]}catch(e){return[]}}
 function rideOf(p){return p&&p.peer?rides[p.peer]||0:0}
 function setCode(c){S.code=c;room&&room.presence({ride:c}).catch(function(){})}
 // 다른 사람의 탑승 정보는 방(room)의 presence로 주고받는다
 function readRides(){rides={};if(!room)return;try{for(var p of room.peers()){if(p.sameTab){me=p.peer;continue}var v=p.presence&&p.presence.ride;if(typeof v==="number"&&v>0&&v<1e12)rides[p.peer]=v}}catch(e){}}

 function frame(cam){
  if(!kit)return;var ck=clock(),K=kit.K(),f=Math.floor(performance.now()/8);
  if(f!==S.frame){S.frame=f;readRides();place(ck);tick(ck)}
  if(!K)return;var bySlot={};people().forEach(function(p){bySlot[p.slot]=p});
  for(var [slot,M] of kit.En){var self=slot===K.slot,code=self?S.code:slot?rideOf(bySlot[slot]):0;apply(M,code,self,ck)}
  // 타는 동안 카메라는 내 케이크를 방 쪽에서 따라간다
  if(cam===kit.D){var mine=kit.En.get(K.slot);
   if(S.riding&&mine){var P=mine.player.position,dx=-1.2-P.x,dz=1.5-P.z,l=Math.hypot(dx,dz)||1,tg=P.clone().set(P.x+dx/l*4.6,P.y+2.1,P.z+dz/l*4.6);
    if(!S.cam)S.cam=cam.position.clone();S.cam.lerp(tg,.07);cam.position.copy(S.cam);cam.lookAt(P.x,P.y+.3,P.z);cam.updateMatrixWorld();
    // 게임은 카메라를 돌리기 전에 이름표 자리를 정해 둔다: 돌린 카메라로 이장님·친구 이름표를 다시 놓는다
    retag(cam,K)}
   else S.cam=null;
   window.mvRiding=!!(S.riding&&mine);
   // 카메라가 트리 가까이 오면 레일이 화면을 가리지 않게 잠시 숨긴다
   var c=cam.position,hr=Math.hypot(c.x-TX,c.z-TZ);trk&&(trk.visible=!(c.y<7.2&&hr<2.26*(1-.74*cl(c.y,0,6.9)/6.9)+.9))}
 }
 var RV=null;
 function retag(cam,K){
  for(var [slot,M] of kit.En){if(!M.tag||M._ride||slot===K.slot)continue;
   RV=RV||M.player.position.clone();RV.copy(M.player.position);RV.y+=2.09;RV.project(cam);
   var off=RV.z>=1||RV.z<=-1||Math.abs(RV.x)>1||Math.abs(RV.y)>1;M.tag.hidden=off;
   if(!off)M.tag.style.transform="translate("+Math.round((RV.x*.5+.5)*innerWidth)+"px,"+Math.round((.5-RV.y*.5)*innerHeight)+"px) translate(-50%,-100%)"}
 }
 function apply(M,code,self,ck){
  var P=M.player,r=view(code,ck);if(!P)return;
  if(!r){if(M._ride){M._ride=0;P.scale.setScalar(1);P.rotation.x=0;P.rotation.z=0;P.updateMatrixWorld(!0)}return}
  M._ride=1;M.tag&&(M.tag.hidden=!0);var L=LAND[r.car],t=r.t,js=jumpAt(r.car);
  if(!self){M.x=L[0];M.y=L[1]}
  if(t<js){var cp=carPos(r.car,t),w=t>=4&&t<12?Math.sin(t*9+r.car)*.08:0;P.position.set(cp.p[0],cp.p[1]+.19+Math.abs(w)*.4,cp.p[2]);P.rotation.set(0,cp.yaw,w);P.scale.setScalar(.3)}
  else{var top=carPos(r.car,js),k=t-js,F=1.1,x,y,z,sc,rx=0,sx=1,sy=1,yaw=Math.atan2(L[0]-TX,L[1]-TZ);
   if(k<F){var u=k/F;x=top.p[0]+(L[0]-top.p[0])*eo(u);z=top.p[2]+(L[1]-top.p[2])*eo(u);y=(top.p[1]+.19)*(1-u*u)+1.3*4*u*(1-u);sc=.3+.7*eo(u);rx=PI*2*eio(u)}
   else{var bq=k-F;x=L[0];z=L[1];y=Math.abs(Math.sin(bq*7.5))*.55*Math.exp(-bq*3.2);sc=1;var q=Math.exp(-bq*9)*.4;sx=1+q;sy=1-q}
   P.position.set(x,y,z);P.rotation.set(rx,yaw,0);P.scale.set(sc*sx,sc*sy,sc*sx)}
  P.updateMatrixWorld(!0);
 }

 function tick(ck){
  var K=kit.K();if(!K){if(S.code||S.walk){setCode(0);S.walk=!1;S.riding=!1}return}
  var prev=S.lastT;S.lastT=ck.t;
  if(S.code){var r=view(S.code,ck),rc=Math.floor(S.code/8),car=S.code%8-1;
   if(r){if(!S.riding){S.riding=!0;Mn(ko()?"🚂 기차에 탔어!":"🚂 All aboard!")}if(K.path&&K.path.length)kit.Vn();K.seat=!1;
    if(r.t>=0&&prev<DEP&&ck.t>=DEP)Mn(ko()?"출발! 꽉 잡아":"Off we go! Hold on");
    if(r.t>=0&&prev<UP&&ck.t>=UP)Mn(ko()?"🎉 꼭대기 도착!":"🎉 Made it to the top!");
    if(r.t>=0&&prev<jumpAt(car)&&ck.t>=jumpAt(car))Mn(ko()?"뛰어내린다!":"Jump!")}
   else if(rc<ck.c||(rc===ck.c&&ck.t>=jumpAt(car)+2)){var L=LAND[car];kit.Vn();K.x=L[0];K.y=L[1];K.yaw=Math.atan2(L[0]-TX,L[1]-TZ);setCode(0);S.riding=!1;Mn(ko()?"착지 성공! 🎉":"Nailed the landing! 🎉");setTimeout(function(){openGB(!0)},1100)}
   else{if(Math.hypot(K.x-STATION.x,K.y-STATION.y)>1.9){setCode(0);kit.wt(ko()?"기차 타기를 그만뒀어.":"You left the train line.")}}}
  label(ck);
 }
 function Mn(t){var K=kit&&kit.K();K&&kit.Mn(K.slot,t,2600)}
 function board(){var K=kit.K();if(!K)return;
  var ck=clock(),target=ck.t<DEP-.4?ck.c:ck.c+1,used;
  for(var n=0;n<4;n++,target++){used={};people().forEach(function(p){var c=rideOf(p);if(Math.floor(c/8)===target)used[c%8-1]=1});for(var car=0;car<4;car++)if(!used[car])break;if(car<4)break}
  setCode(target*8+car+1);K.yaw=Math.atan2(TX-K.x,TZ-K.y);
  var wait=Math.round(target*CYC+DEP-ck.tc);
  if(wait>1)kit.wt(ko()?wait+"초 뒤에 출발해. 여기서 기다려 줘!":"Leaving in "+wait+"s. Wait here!");
 }
 function go(){var K=kit&&kit.K();if(!K)return;
  if(S.code){var ck=clock(),rc=Math.floor(S.code/8);if(S.riding&&!(rc===ck.c+1&&ck.t>=BACK)&&!(rc===ck.c&&ck.t<DEP))return;setCode(0);S.riding=!1;kit.wt(ko()?"기차에서 내렸어.":"You got off the train.");label(ck);return}
  if(S.walk)return;
  if(Math.hypot(K.x-STATION.x,K.y-STATION.y)<1.2){board();return}
  S.walk=!0;kit.sh(STATION,function(){S.walk=!1;board()});
  if(!(K.path&&K.path.length))S.walk=!1;else kit.wt(ko()?"트리 기차역으로 가는 중이야.":"Heading to the tree train.");
 }

 // 1층 버튼: 기차 타기, 방명록
 window.mvTrain=function(club,k2){
  var el=document.getElementById("trainbox");
  if(club){el&&el.remove();closeGB();closeView();return}
  var app=document.getElementById("app");if(!app)return;
  if(!el){el=document.createElement("div");el.id="trainbox";el.innerHTML='<div class="grp"></div>';app.appendChild(el);S.label=""}
  label(clock());
 };
 function label(ck){var el=document.getElementById("trainbox");if(!el)return;el.hidden=!!window.mvTowerOn;var K=ko(),txt,on=!1;
  if(S.code){var rc=Math.floor(S.code/8),w=Math.ceil(rc*CYC+DEP-ck.tc);on=!0;
   if(w>0)txt=K?w+"초 뒤 출발 · 내리기":"Leaves in "+w+"s · Get off";else txt=K?"기차 타는 중":"Riding"}
  else txt=S.walk?(K?"기차역으로 가는 중":"Walking over"):(K?"트리 기차 타기":"Ride the tree train");
  var h='<button type="button" class="tr'+(on?" on":"")+'" data-tr="go"><span class="e" aria-hidden="true">🚂</span>'+txt+'</button><button type="button" data-tr="gb"><span class="e" aria-hidden="true">📝</span>'+(K?"방명록":"Guestbook")+"</button>";
  if(h!==S.label){S.label=h;el.firstChild.innerHTML=h}}

 // 방명록: 정해진 문구만 남길 수 있다. 한 사람당 가장 최근 한 줄
 function clean(id,d){if(!d)return null;var p=d.p,n=typeof d.n==="string"?d.n.replace(/[^ -~가-힣ㄱ-ㅎ#]/g,"").trim().slice(0,16):"";if(!(Number.isInteger(p)&&p>=0&&p<PH.length)||!n)return null;return{id:id,p:p,n:n,at:+d.at||0}}
 function list(){var a=G.notes.slice();if(G.mine){a=a.filter(function(x){return x.id!==G.mine.id});a.unshift(G.mine)}a.sort(function(x,y){return y.at-x.at});return a.slice(0,12)}
 function myName(){var K=kit&&kit.K(),gl=kit?kit.gl():null,n=K?K.slot:0;if(me){var h=0;for(var i=0;i<me.length;i++)h=h*31+me.charCodeAt(i)>>>0;n=100+h%900}var t=gl&&K?gl[K.look[2]]:"";return ko()?(t+" "+n+"호").trim():(t+" #"+n).trim()}
 function drawBoard(){var x=gb.ctx;if(!x)return;var W=640,H=512,en=!ko();
  x.fillStyle="#c79a63";x.fillRect(0,0,W,H);x.fillStyle="rgba(90,50,20,.16)";for(var i=0;i<380;i++)x.fillRect((i*97)%W,(i*61)%H,3,3);
  x.fillStyle="#3a1d22";x.fillRect(0,0,W,74);x.fillStyle="#ffe9a8";x.font="bold 36px sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(en?"🎄 Merry Village Guestbook":"🎄 메리빌리지 방명록",W/2,39);
  var a=list().slice(0,6),cols=["#fff3a8","#ffd0dc","#c9f2e0","#d5e3ff","#ffe2bf","#f0d9ff"];
  if(!a.length){x.fillStyle="#3a1d22";x.font="bold 26px sans-serif";x.fillText(en?"Be the first to sign!":"첫 방명록을 남겨 줘!",W/2,290)}
  a.forEach(function(o,i){var cx=20+(i%2)*310+145,cy=92+Math.floor(i/2)*140+60;x.save();x.translate(cx,cy);x.rotate(((i%3)-1)*.04);x.fillStyle="rgba(0,0,0,.18)";x.fillRect(-139,-54,290,120);x.fillStyle=cols[i];x.fillRect(-145,-60,290,120);x.fillStyle="#e2455a";x.beginPath();x.arc(0,-50,8,0,7);x.fill();
   x.fillStyle="#3a1d22";x.font="bold 22px sans-serif";x.fillText(PH[o.p][en?1:0],0,-6,272);x.fillStyle="#7a5a5f";x.font="18px sans-serif";x.fillText("- "+o.n,0,32,260);x.restore()});
  x.fillStyle="rgba(58,29,34,.82)";x.fillRect(W/2-150,H-34,300,28);x.fillStyle="#ffe9a8";x.font="bold 17px sans-serif";x.fillText(en?"🔍 Tap to read":"🔍 눌러서 크게 보기",W/2,H-20);
  if(gb.mat&&gb.mat.map)gb.mat.map.needsUpdate=!0;renderView()}
 function renderGB(){var el=document.getElementById("mvgb");if(!el||el.hidden)return;var ul=el.querySelector("ul");ul.textContent="";var a=list(),en=!ko();
  if(!a.length){var li=document.createElement("li");li.className="none";li.textContent=en?"No notes yet.":"아직 남긴 글이 없어.";ul.append(li)}
  a.slice(0,8).forEach(function(o){var li=document.createElement("li"),b=document.createElement("b");b.textContent=o.n;li.append(b,document.createTextNode(PH[o.p][en?1:0]));ul.append(li)})}
 function openGB(after){var app=document.getElementById("app"),K=kit&&kit.K();if(!app||!K)return;var en=!ko(),el=document.getElementById("mvgb");
  if(!el){el=document.createElement("div");el.id="mvgb";el.setAttribute("role","dialog");document.body.appendChild(el)}
  var h='<button type="button" class="x" data-gb="close" aria-label="'+(en?"Close":"닫기")+'">✕</button><h3>'+(after?(en?"🎉 How was the ride?":"🎉 기차 여행 어땠어?"):(en?"📝 Guestbook":"📝 방명록"))+'</h3><p class="sub">'+(en?"Pick a line to pin on the board behind the tree.":"한 줄 골라 트리 뒤 게시판에 붙여 줘.")+'</p><div class="ph">';
  PH.forEach(function(p,i){h+='<button type="button" data-gb="'+i+'">'+p[en?1:0]+"</button>"});
  el.innerHTML=h+"</div><ul></ul>";el.hidden=!1;renderGB();
 }
 function closeGB(){var el=document.getElementById("mvgb");el&&(el.hidden=!0)}
 // 게시판을 누르면 크게 펼쳐서 읽는 창
 var NOTE=["#fff3a8","#ffd0dc","#c9f2e0","#d5e3ff","#ffe2bf","#f0d9ff"];
 function openView(){var K=kit&&kit.K();if(!K)return;closeGB();var en=!ko(),el=document.getElementById("mvgbv");
  if(!el){el=document.createElement("div");el.id="mvgbv";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");document.body.appendChild(el)}
  el.innerHTML='<div class="bd"><div class="hd"><h3>'+(en?"🎄 Merry Village Guestbook":"🎄 메리빌리지 방명록")+'</h3><button type="button" class="x" data-gb="vclose" aria-label="'+(en?"Close":"닫기")+'">✕</button></div><div class="notes"></div><div class="ft"><span class="cnt"></span><button type="button" class="wr" data-gb="write">'+(en?"✏️ Leave a note":"✏️ 나도 남기기")+"</button></div></div>";
  el.hidden=!1;renderView();var x=el.querySelector(".x");x&&x.focus({preventScroll:!0})}
 function closeView(){var el=document.getElementById("mvgbv");el&&(el.hidden=!0)}
 function renderView(){var el=document.getElementById("mvgbv");if(!el||el.hidden)return;var box=el.querySelector(".notes");if(!box)return;var a=list(),en=!ko();box.textContent="";
  if(!a.length){var p=document.createElement("p");p.className="none";p.textContent=en?"No notes yet. Be the first!":"아직 남긴 글이 없어. 첫 방명록을 남겨 줘!";box.append(p)}
  a.forEach(function(o,i){var d=document.createElement("div"),t=document.createElement("p"),n=document.createElement("small");d.className="note";d.style.background=NOTE[i%6];d.style.setProperty("--r",((i%3)-1)*1.5+"deg");t.textContent=PH[o.p][en?1:0];n.textContent="- "+o.n;d.append(t,n);box.append(d)});
  el.querySelector(".cnt").textContent=a.length?(en?a.length+" notes":a.length+"개의 방명록"):""}
 // 게시판을 눌렀는지: 네 모서리를 화면에 비춰 본 사각형 안이면 연다
 var GV=null;
 function onBoard(cx,cy){var K=kit&&kit.K(),cam=kit&&kit.D;if(!K||!cam||K.floor===2||window.mvRiding||window.mvTowerOn)return!1;
  var c=document.getElementById("world");if(!c)return!1;var r=c.getBoundingClientRect(),q=[];GV=GV||cam.position.clone();
  // 카메라가 게시판 앞쪽에 있어야 한다
  if(cam.position.x<GBW.x+.3)return!1;
  for(var k2=0;k2<4;k2++){GV.set(GBW.x+.04,GBW.y+(k2<2?1:-1)*GBW.h/2,GBW.z+((k2===1||k2===2)?1:-1)*GBW.w/2);GV.project(cam);if(GV.z>1||GV.z<-1)return!1;q.push([r.left+(GV.x*.5+.5)*r.width,r.top+(.5-GV.y*.5)*r.height])}
  var ins=!1;for(var i=0,j=3;i<4;j=i++){var xi=q[i][0],yi=q[i][1],xj=q[j][0],yj=q[j][1];if((yi>cy)!==(yj>cy)&&cx<(xj-xi)*(cy-yi)/(yj-yi)+xi)ins=!ins}
  return ins}
 var gdown=null;
 document.addEventListener("pointerdown",function(e){gdown=e.target&&e.target.id==="world"?{x:e.clientX,y:e.clientY}:null},!0);
 document.addEventListener("pointerup",function(e){var d=gdown;gdown=null;if(!d||!kit||Math.hypot(e.clientX-d.x,e.clientY-d.y)>10)return;if(onBoard(e.clientX,e.clientY))setTimeout(openView,0)},!0);
 document.addEventListener("pointermove",function(e){if(e.pointerType!=="mouse"||!e.target||e.target.id!=="world"||e.buttons)return;var on=onBoard(e.clientX,e.clientY);if(on!==!!e.target._gbh){e.target._gbh=on;e.target.style.cursor=on?"pointer":""}},{passive:!0});
 async function post(i){var now=Date.now(),en=!ko();if(now-G.lastPost<5000){kit.wt(en?"Wait a moment before posting again.":"잠깐 있다가 다시 남겨 줘.");return}G.lastPost=now;
  var note={p:i,n:myName(),at:now};G.mine={id:G.uid||"me",p:note.p,n:note.n,at:now};closeGB();drawBoard();Mn(PH[i][en?1:0]);kit.wt(en?"Pinned on the guestbook!":"방명록에 붙였어!");
  if(G.db&&G.uid&&!G.ro){try{await G.db.doc("guestbook/"+G.uid).set(note)}catch(e){G.ro=!0;kit.wt(en?"Couldn't save it. Only you can see it for now.":"저장할 수 없어서 지금은 나만 볼 수 있어.",3200)}}}
 document.addEventListener("click",function(ev){var b=ev.target.closest&&ev.target.closest("[data-tr],[data-gb]");if(!b||!kit)return;
  var t=b.dataset.tr,g=b.dataset.gb;if(t==="go")go();else if(t==="gb")openView();else if(g==="close")closeGB();else if(g==="vclose")closeView();else if(g==="write"){closeView();openGB(!1)}else if(g!=null)post(+g)});
 document.addEventListener("click",function(e){var v=document.getElementById("mvgbv");if(v&&!v.hidden&&e.target===v)closeView()});
 document.addEventListener("keydown",function(e){if(e.key==="Escape"){closeGB();closeView()}});
 (async function(){try{for(var n=0;n<100&&!(window.claude&&window.claude.use);n++)await new Promise(function(r){setTimeout(r,100)});if(!window.claude)return;
  window.claude.use("room").then(function(r){room=r;r&&S.code&&setCode(S.code)}).catch(function(){});
  var db=await window.claude.use("db");if(!db)return;var u=await window.claude.use("user");G.uid=u?await u.id():null;G.db=db;
  db.collection("guestbook").orderBy("at","desc").limit(12).onSnapshot(function(s){G.notes=s.docs.map(function(d){return clean(d.id,d.data())}).filter(Boolean);if(G.mine&&G.notes.some(function(x){return x.id===G.mine.id&&x.at>=G.mine.at}))G.mine=null;drawBoard();renderGB()},function(){})}catch(e){}})();
})();
