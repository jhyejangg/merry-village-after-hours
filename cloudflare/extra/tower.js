/* Merry Village · 왁뿌 타워 (Wax ASMR Tower) — door in the 1F living room + 5-floor floating block tower.
   Uses the page's own Three.js classes, handed over through window.mvHook() when the 3D house is built.
   Step sounds: set window.MVTOWER_SFX = {1:"audio/step1.mp3", ..., 5:"..."} (per floor) to replace the placeholder tap. */
(function(){
"use strict";
var H=null,T=null,G={},MC={};
var DOOR={x:-9.84,z:6.45,wx:-8.3};            // door on the 1F left wall, and where the cake stands to open it
var TILT=2,GR=24,JV=9.4,SPEED=4.6,PR=.36,PRF=.2,PH=1.4,RAD=7;
var on=false,busy=false,S=null,houseDoor=null,raf=0,last=0;
var P={x:0,y:0,z:0,vy:0,ex:0,ez:0,ground:null,coyote:0,yaw:0,walk:0,pace:0,air:0};
var keys=new Set(),joy={id:null,x:0,y:0,cx:0,cy:0},drag={},actx=null;

function ko(){return !/^en/i.test(document.documentElement.lang||"")}
function tx(k,e){return ko()?k:e}
function $(id){return document.getElementById(id)}
function mat(c){return MC[c]||(MC[c]=new T.Mat({color:c}))}
function bmat(c,o){var m=new T.Basic({color:c});if(o!=null){m.transparent=true;m.opacity=o;m.depthWrite=false}return m}
function box(p,m,x,y,z,sx,sy,sz){var b=new T.Mesh(G.box,m);b.scale.set(sx,sy,sz);b.position.set(x,y,z);p.add(b);return b}
function sph(p,m,x,y,z,r,ry){var b=new T.Mesh(G.sph,m);b.scale.set(r,ry==null?r:ry,r);b.position.set(x,y,z);p.add(b);return b}
function cyl(p,m,x,y,z,r,h){var b=new T.Mesh(G.cyl,m);b.scale.set(r,h,r);b.position.set(x,y,z);p.add(b);return b}
function ctex(w,h,draw){var c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);var t=new T.Tex(c);if(T.SRGB)t.colorSpace=T.SRGB;t.needsUpdate=true;return t}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
var FONT='"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
function label(text,sub,bg,w,h){
  return ctex(w||512,h||160,function(c,W,Hh){rr(c,8,8,W-16,Hh-16,(Hh-16)/2.4);c.fillStyle=bg||"#ff7fa3";c.fill();c.lineWidth=7;c.strokeStyle="#fff4dc";c.stroke();
    c.fillStyle="#fff";c.textAlign="center";c.textBaseline="middle";c.font="800 "+Math.round(Hh*.36)+"px "+FONT;c.fillText(text,W/2,sub?Hh*.42:Hh/2,W-40);
    if(sub){c.font="700 "+Math.round(Hh*.17)+"px "+FONT;c.fillStyle="#fff4dc";c.fillText(sub,W/2,Hh*.74,W-40)}});
}

/* ---------- the door (used in the house and at the tower start) ---------- */
var WAX=[0xffb3c7,0xbff0dc,0xfff0b3,0xd9c8ff,0xffc9a8];
function makeDoor(){
  var g=new T.Group();
  var portal=ctex(256,448,function(c,w,h){var gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,"#2a2a6e");gr.addColorStop(.6,"#7d63c9");gr.addColorStop(1,"#ffc6e0");c.fillStyle=gr;c.fillRect(0,0,w,h);
    for(var i=0;i<46;i++){c.fillStyle="rgba(255,255,255,"+(.35+Math.random()*.6)+")";c.fillRect(Math.random()*w,Math.random()*h*.7,2,2)}
    var cols=["#ffb3c7","#bff0dc","#fff0b3","#d9c8ff","#ffc9a8"];for(i=0;i<8;i++){c.fillStyle=cols[i%5];c.fillRect(24+(i*67)%(w-80),h-46-i*46,40-(i%3)*6,13)}});
  box(g,new T.Basic({map:portal}),0,1.42,.03,1.64,2.82,.02);
  var cream=mat(0xfff1d6),pink=mat(0xff9fb8);
  box(g,cream,-.96,1.5,.14,.22,3.0,.3);box(g,cream,.96,1.5,.14,.22,3.0,.3);box(g,cream,0,2.96,.15,2.14,.26,.34);
  box(g,pink,0,3.13,.15,2.2,.1,.36);box(g,pink,-.55,2.78,.31,.16,.2,.05);box(g,pink,.12,2.74,.31,.14,.28,.05);box(g,pink,.62,2.8,.31,.15,.16,.05);
  box(g,cream,0,.04,.3,2.1,.08,.55);
  var hinge=new T.Group();hinge.position.set(-.84,0,.12);g.add(hinge);
  for(var i=0;i<5;i++)box(hinge,mat(WAX[i]),.84,.3+i*.56,0,1.68,.54,.12);
  for(i=0;i<4;i++)box(hinge,mat(WAX[i]),.3+i*.4,.3+(i+1)*.56-.3,.065,.1,.15,.02);
  sph(hinge,mat(0xffd24a),1.5,1.36,.1,.085);
  var plq=new T.Mesh(G.plane,new T.Basic({map:label(tx("왁뿌 타워","WAX TOWER"),"ASMR",null,512,170),transparent:true}));
  plq.scale.set(1.3,.43,1);plq.position.set(.84,2.12,.075);hinge.add(plq);
  return {g:g,hinge:hinge};
}
function swing(d,to,ms,cb){var from=d.hinge.rotation.y,t0=performance.now();(function a(){var k=Math.min(1,(performance.now()-t0)/ms),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;d.hinge.rotation.y=from+(to-from)*e;if(k<1)requestAnimationFrame(a);else cb&&cb()})()}

/* ---------- hook from the page ---------- */
window.mvHook=function(h){try{dlInit()}catch(_d){}
  H=h;T=h.T;
  try{
    G.box=new T.Box();G.sph=new T.Sph(1,16,12);G.cyl=new T.Cyl(1,1,1,28);G.plane=new T.Plane(1,1);
    css();ui();
    houseDoor=makeDoor();houseDoor.g.position.set(DOOR.x,0,DOOR.z);houseDoor.g.rotation.y=Math.PI/2;H.scene.add(houseDoor.g);
    var w=$("world");if(w){var pd=null;
      w.addEventListener("pointerdown",function(e){pd={x:e.clientX,y:e.clientY,t:performance.now()}});
      w.addEventListener("pointerup",function(e){if(!pd||on||busy)return;var ok=Math.hypot(e.clientX-pd.x,e.clientY-pd.y)<8&&performance.now()-pd.t<500;pd=null;if(ok&&hitDoor(e.clientX,e.clientY))goDoor()});}
    setInterval(function(){chip();hopUI()},300);hopInit();setTimeout(pushNick,800);setTimeout(pushNick,3000);
  }catch(e){console.warn("[tower] door",e)}
};
function hitDoor(x,y){if(!houseDoor||!H.cam)return false;var r=new T.Ray();r.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},H.cam);return r.intersectObject(houseDoor.g,true).length>0}
function me(){try{return H&&H.me&&H.me()}catch(e){return null}}
function inRoom(){return document.body.dataset.view==="room"}
function chip(){var c=$("mvt-chip"),k=me();if(!c)return;var show=!on&&!busy&&inRoom()&&k&&k.floor===1&&Math.hypot(k.x-DOOR.wx,k.y-DOOR.z)<3.4;c.hidden=!show}
function goDoor(){
  var k=me();if(!k||!inRoom())return;
  if(k.floor!==1){note(tx("왁뿌 타워 문은 1층 거실 벽에 있어.","The Wax Tower door is on the 1F living room wall."));return}
  var fin=function(){k.yaw=-Math.PI/2;openAndEnter()};
  if(Math.hypot(k.x-DOOR.wx,k.y-DOOR.z)<.7||!H.walk){fin();return}
  busy=true;setTimeout(function(){busy=false},9000);
  try{H.walk({x:DOOR.wx,y:DOOR.z},function(){busy=false;fin()},true);if(!k.path||!k.path.length){busy=false;fin()}}catch(e){busy=false;fin()}
}
function openAndEnter(){if(on)return;busy=true;audio();chime();swing(houseDoor,-1.75,650,function(){fade(1,function(){busy=false;enter()})})}

/* ---------- tower layout ---------- */
var FLOORS=[
  {ko:"말랑 버터",en:"Butter Soft",c:0xffe08f,t:0xfff6d6,sx:2.2,sz:2.2,gap:.9,rise:.5,n:6,zig:.5},
  {ko:"민트 젤리",en:"Mint Jelly",c:0x8fe3c2,t:0xe3fbf1,sx:1.85,sz:1.85,gap:1.4,rise:.6,n:6,zig:.8},
  {ko:"라벤더 왁스",en:"Lavender Wax",c:0xb9a2ff,t:0xefe8ff,sx:1.6,sz:.9,gap:1.75,rise:.7,n:6,zig:1.1},
  {ko:"딸기 크림",en:"Strawberry Cream",c:0xff8fae,t:0xffe0e8,sx:1.3,sz:1.3,gap:1.9,rise:.75,n:6,zig:.8,move:true},
  {ko:"초코 골드",en:"Choco Gold",c:0xa8714a,t:0xffd98a,sx:1.05,sz:1.05,gap:2.2,rise:.8,n:6,zig:.9,tilt:true,move:true}
];
function layout(){
  var out=[],th=0,r=RAD,y=0;
  function push(o){o.i=out.length;o.th=th;o.r=r;o.cx=Math.cos(th)*r;o.cz=Math.sin(th)*r;o.top=y;var ps=-th-Math.PI/2;o.ps=ps;o.c=Math.cos(ps);o.s=Math.sin(ps);o.solid=true;o.stand=0;o.state=0;o.t=0;o.sq=0;out.push(o);return o}
  var prev=push({kind:"start",idx:0,fl:0,sx:6,sz:6,h:1.4});
  FLOORS.forEach(function(F,fi){
    for(var j=0;j<F.n;j++){
      var nr=RAD+(j%2?F.zig:-F.zig),arc=prev.sx/2+F.gap+F.sx/2;
      th+=arc/((nr+prev.r)/2);r=nr;y+=F.rise;
      prev=push({kind:"block",fl:fi,j:j,sx:F.sx,sz:F.sz,h:.7,move:F.move&&j%2===1,tilt:!!F.tilt});
    }
    var last=fi===FLOORS.length-1,nr2=RAD,arc2=prev.sx/2+1.1+(last?3.6:3)/2;
    th+=arc2/((nr2+prev.r)/2);r=nr2;y+=.6;
    prev=push({kind:last?"goal":"landing",idx:fi+1,fl:fi,sx:last?3.6:3,sz:last?3.6:3,h:1});
  });
  return out;
}

/* ---------- build the tower scene (once) ---------- */
function build(){
  var sc=new T.Scene();
  sc.background=ctex(8,512,function(c,w,h){var g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,"#0e1236");g.addColorStop(.45,"#27235e");g.addColorStop(.8,"#5d4a93");g.addColorStop(1,"#c89ad0");c.fillStyle=g;c.fillRect(0,0,w,h)});
  sc.fog=new T.Fog(0x2c2763,.011);
  var cam=new T.Cam(60,innerWidth/innerHeight,.1,260);
  sc.add(new T.Hemi(0xfff6ec,0x8f82c4,1.6));var dl=new T.Dir(0xfff1dc,1.25);dl.position.set(12,30,14);sc.add(dl);
  var blocks=layout(),movers=[],tilters=[],signs=[];
  blocks.forEach(function(b){
    var F=FLOORS[b.fl]||FLOORS[0],g=new T.Group(),inner=new T.Group();g.position.set(b.cx,b.top,b.cz);g.rotation.y=b.ps;g.add(inner);sc.add(g);b.g=g;b.inner=inner;
    if(b.kind==="block"){
      box(inner,mat(F.c),0,-b.h/2-.06,0,b.sx,b.h-.12,b.sz);
      box(inner,mat(F.t),0,-.08,0,b.sx+.06,.16,b.sz+.06);
      box(inner,mat(F.t),-b.sx*.22,-.27,b.sz/2+.02,.16,.3,.06);box(inner,mat(F.t),b.sx*.25,-.22,-b.sz/2-.02,.14,.2,.06);
      if(b.tilt)box(inner,mat(0xffd24a),0,.005,0,b.sx*.5,.01,b.sz*.5);
      if(b.move){b.bx=b.cx;b.bz=b.cz;b.tx=-Math.sin(b.th);b.tz=Math.cos(b.th);b.A=.8;b.w=2.2;b.ph=b.j*1.7;b.dx=0;b.dz=0;movers.push(b)}
      if(b.tilt)tilters.push(b);
    }else{
      var col=b.kind==="start"?0xf3f6ff:b.kind==="goal"?0xffd24a:0xfff1d6;
      box(inner,mat(col),0,-b.h/2-.08,0,b.sx,b.h-.16,b.sz);
      box(inner,mat(b.kind==="start"?0xffffff:F.c),0,-.09,0,b.sx+.08,.18,b.sz+.08);
      for(var q=0;q<6;q++)box(inner,mat(WAX[q%5]),(q/5-.5)*b.sx*.9,-.3,b.sz/2+.03,.18,.26+.12*(q%2),.06);
    }
  });
  /* the door you came through, standing open on the start island */
  var st=blocks[0],ed=makeDoor();ed.g.position.set(0,0,-st.sz/2+.35);ed.hinge.rotation.y=-1.75;st.inner.add(ed.g);
  /* floor signs */
  blocks.forEach(function(b){
    if(b.kind==="block")return;
    var nf=b.kind==="start"?0:b.idx,txt=b.kind==="goal"?tx("정상 · TOP","TOP"):(nf+1)+"F",F=FLOORS[Math.min(nf,4)],sub=b.kind==="goal"?tx("왁뿌 타워 정복!","You made it!"):tx(F.ko,F.en);
    var bg=["#e0a92e","#36b98a","#8a6ae6","#ef5d86","#8a5432","#e0a92e"][b.kind==="goal"?5:nf];
    var s=new T.Mesh(G.plane,new T.Basic({map:label(txt,sub,bg,512,200),transparent:true,depthWrite:false}));s.scale.set(2.6,1.02,1);
    s.position.set(b.cx+Math.cos(b.th)*(b.sz/2+.6),b.top+2.1,b.cz+Math.sin(b.th)*(b.sz/2+.6));sc.add(s);signs.push(s);
  });
  /* goal decoration */
  var gb=blocks[blocks.length-1],gg=new T.Group();gg.position.set(gb.cx+Math.cos(gb.th)*1.25,gb.top,gb.cz+Math.sin(gb.th)*1.25);sc.add(gg);
  cyl(gg,mat(0xfff1d6),0,.25,0,.55,.5);cyl(gg,mat(0xffb3c7),0,.62,0,.42,.3);sph(gg,mat(0xd8323f),0,1.05,0,.32);sph(gg,bmat(0xfff1a8,.35),0,1.05,0,.7);
  /* central wax pillar */
  var topY=gb.top;
  for(var i=0;i*2.2<topY+6;i++){cyl(sc,mat(WAX[i%5]),0,i*2.2-3,0,1.75,2.2);cyl(sc,mat(0xfff6e6),0,i*2.2-1.95,0,1.82,.12)}
  sph(sc,mat(0xd8323f),0,Math.ceil((topY+6)/2.2)*2.2-2.4,0,1.05);
  /* clouds below + sparkles */
  var cm=bmat(0xf2eeff,.5);
  for(i=0;i<14;i++){var a=i/14*6.283,rd=5+(i*37%9);sph(sc,cm,Math.cos(a)*rd,-5-(i%3)*1.6,Math.sin(a)*rd,2.2+(i%4)*.5,.7)}
  var sea=new T.Mesh(G.plane,bmat(0xb7a9f0,.35));sea.rotation.x=-Math.PI/2;sea.scale.set(400,400,1);sea.position.y=-10;sc.add(sea);
  var flakes=[],fm=bmat(0xffffff,.85);
  for(i=0;i<70;i++){var f=sph(sc,fm,(Math.random()-.5)*30,Math.random()*30,(Math.random()-.5)*30,.05+Math.random()*.04);f.userData.v=.6+Math.random()*.8;flakes.push(f)}
  /* player */
  var pl=new T.Group();sc.add(pl);
  S={sc:sc,cam:cam,blocks:blocks,movers:movers,tilters:tilters,signs:signs,flakes:flakes,pl:pl,model:null,look:"",
     cp:blocks[0],topY:topY,time:0,yaw:0,pitch:.38,dist:8,tgt:{x:0,y:1,z:0},lastDrag:0,mv:{x:0,z:0},jumpBuf:0,
     clock:0,started:false,done:false,falls:0,best:null,cntEl:null};
}
function ensureModel(){
  var k=me()||{look:[0,0,0,0],lit:false},key=(k.look||[0,0,0,0]).join();
  if(S.model&&S.look===key)return;
  if(S.model)S.pl.remove(S.model.player);
  var m=null;
  try{if(H.cake){m=H.cake(k.look||[0,0,0,0]);if(m&&m.player)S.pl.add(m.player)}}catch(e){m=null}
  if(!m||!m.player){var g=new T.Group(),body=new T.Group();g.add(body);cyl(body,mat(0xf6d98a),0,.45,0,.62,.6);cyl(body,mat(0xfffaf0),0,.85,0,.66,.22);sph(body,mat(0xe2333a),0,1.1,0,.13);S.pl.add(g);m={player:g,cakeBody:body,feet:[],bun:body}}
  m.player.position.set(0,0,0);m.player.rotation.set(0,0,0);S.model=m;S.look=key;S.bumpD=Math.min(1.5,Math.max(1.05,2*cakeRad(m)*.95));
}

/* ---------- enter / exit ---------- */
function cakeRad(m){
  var r=0,v=new T.V3(),root=m.player,body=m.cakeBody||root;
  try{body.traverse(function(o){if(!o.isMesh||!o.geometry||!o.visible)return;var g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();var b=g.boundingBox;if(!b)return;
      for(var i=0;i<8;i++){v.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z);var q=o;while(q&&q!==root){q.updateMatrix();v.applyMatrix4(q.matrix);q=q.parent}r=Math.max(r,Math.abs(v.x),Math.abs(v.z))}})}catch(e){}
  return r>.2&&r<1.2?r:.55;
}
function enter(){
  if(!S)build();ensureModel();
  var k=me();if(S.model.candleG)S.model.candleG.visible=!!(k&&k.lit);
  respawn(S.blocks[0],true);S.cp=S.blocks[0];S.clock=0;S.started=false;S.done=false;S.falls=0;S.reached=false;S.titleOn=false;S.holder=null;S.warm=performance.now()+1200;RK.key="";
  S.blocks.forEach(resetBlock);
  var st=S.blocks[0],b1=S.blocks[1],ddx=b1.cx-st.cx,ddz=b1.cz-st.cz;S.yaw=Math.atan2(-ddx,-ddz);P.yaw=Math.atan2(ddx,ddz);S.tgt={x:P.x,y:P.y+1.1,z:P.z};
  S.cam.aspect=innerWidth/innerHeight;S.cam.updateProjectionMatrix();
  on=true;window.mvTowerOn=true;document.body.classList.add("mvtower");$("mvt").hidden=false;$("mvt-card").hidden=true;
  $("mvt-hint").classList.add("show");setTimeout(function(){$("mvt-hint").classList.remove("show")},6000);
  keys.clear();joy.id=null;NET.last="";pushNick();netPush(true);last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);
  fade(0);
}
function exit(){
  if(!on||busy)return;busy=true;
  fade(1,function(){
    on=false;window.mvTowerOn=false;cancelAnimationFrame(raf);netPush(true);clearRemotes();$("mvt-crown").style.display="none";document.body.classList.remove("mvtower");$("mvt").hidden=true;keys.clear();
    try{H.R.shadowMap.needsUpdate=true}catch(e){}
    var k=me();if(k)k.yaw=Math.PI/2;
    fade(0);busy=false;if(houseDoor)setTimeout(function(){swing(houseDoor,0,600)},250);
  });
}
function resetBlock(b){b.solid=true;b.state=0;b.t=0;b.stand=0;if(b.g){b.g.visible=true;b.inner.rotation.set(0,0,0);b.inner.position.set(0,0,0);b.inner.scale.set(1,1,1)}}
function respawn(b,quiet){P.stun=0;P.bi=b.i;P.bt=Date.now();P.x=b.cx;P.z=b.cz;P.y=b.top;P.vy=0;P.ex=P.ez=0;P.ground=b;P.coyote=0;P.yaw=Math.atan2(-Math.sin(b.th),Math.cos(b.th));if(!quiet){S.falls++;flash()}}

/* ---------- physics ---------- */
function local(b,x,z){var dx=x-b.cx,dz=z-b.cz;return[dx*b.c-dz*b.s,dx*b.s+dz*b.c]}
function over(b,r){var l=local(b,P.x,P.z);return Math.abs(l[0])<=b.sx/2+r&&Math.abs(l[1])<=b.sz/2+r}
function leave(){if(P.ground)P.ground.stand=0;P.ground=null}
function side(){
  for(var i=0;i<S.blocks.length;i++){var b=S.blocks[i];if(!b.solid)continue;
    if(!(P.y<b.top-.06&&P.y+PH>b.top-b.h))continue;
    var l=local(b,P.x,P.z),px=b.sx/2+PR-Math.abs(l[0]),pz=b.sz/2+PR-Math.abs(l[1]);
    if(px>0&&pz>0){if(px<pz)l[0]+=(l[0]<0?-1:1)*px;else l[1]+=(l[1]<0?-1:1)*pz;
      P.x=b.cx+l[0]*b.c+l[1]*b.s;P.z=b.cz-l[0]*b.s+l[1]*b.c}}
}
function phys(h){
  S.time+=h;
  for(var i=0;i<S.movers.length;i++){var m=S.movers[i],o=m.A*Math.sin(S.time*m.w+m.ph),nx=m.bx+m.tx*o,nz=m.bz+m.tz*o;m.dx=nx-m.cx;m.dz=nz-m.cz;m.cx=nx;m.cz=nz;m.g.position.x=nx;m.g.position.z=nz}
  if(P.ground&&P.ground.move){P.x+=P.ground.dx;P.z+=P.ground.dz}
  var e=Math.exp(-h*(P.ground?6:1.4));P.ex*=e;P.ez*=e;
  var ctl=1;if(P.stun>0){ctl=1-P.stun/STUN;P.stun-=h}
  P.x+=(S.mv.x*SPEED*ctl+P.ex)*h;P.z+=(S.mv.z*SPEED*ctl+P.ez)*h;side();
  if(S.jumpBuf>0){S.jumpBuf-=h;if(P.ground||P.coyote>0){leave();P.vy=JV;P.coyote=0;S.jumpBuf=0;P.air=0;S.started=true}}
  if(P.ground){
    if(!P.ground.solid||!over(P.ground,PRF)){leave();P.coyote=.1}else{P.y=P.ground.top;P.vy=0}
  }
  if(!P.ground){
    var py=P.y;P.vy-=GR*h;P.y+=P.vy*h;P.air+=h;if(P.coyote>0)P.coyote-=h;
    if(P.vy<=0){var hit=null;for(i=0;i<S.blocks.length;i++){var b=S.blocks[i];if(b.solid&&py>=b.top-.08&&P.y<=b.top&&over(b,PRF)&&(!hit||b.top>hit.top))hit=b}
      if(hit){P.y=hit.top;P.vy=0;P.ground=hit;land(hit)}}
    else for(i=0;i<S.blocks.length;i++){b=S.blocks[i];var bot=b.top-b.h;if(b.solid&&py+PH<=bot+.01&&P.y+PH>bot&&over(b,0)){P.y=bot-PH;P.vy=0}}
  }
}
function land(b){
  if(b.i!==P.bi){P.bi=b.i;P.bt=Date.now()}
  b.sq=.24;step(b);
  if((b.kind==="landing"||b.kind==="goal")&&b.idx>(S.cp.idx||0)){S.cp=b;if(b.kind==="landing")toast((b.idx+1)+"F · "+tx(FLOORS[b.idx].ko,FLOORS[b.idx].en))}
  if(b.kind==="goal"){S.reached=true;if(!S.done)finish()}
}
function tiltStart(b){
  b.state=1;b.t=0;b.solid=false;crack();
  if(P.ground===b){leave();P.ex=Math.cos(b.th)*3.4;P.ez=Math.sin(b.th)*3.4;P.vy=1.2}
}
function blocksFrame(dt){
  for(var i=0;i<S.blocks.length;i++){var b=S.blocks[i];
    if(b.sq>0){b.sq=Math.max(0,b.sq-dt);var k=Math.sin(b.sq/.24*Math.PI);if(b.state===0)b.inner.scale.set(1+.05*k,1-.11*k,1+.05*k)}
  }
  for(i=0;i<S.tilters.length;i++){b=S.tilters[i];
    if(b.state===0){
      if(P.ground===b){b.stand+=dt;var w=b.stand>TILT*.45?(b.stand-TILT*.45)*.07:0;b.inner.rotation.z=Math.sin(b.stand*36)*w;if(b.stand>=TILT)tiltStart(b)}
      else b.inner.rotation.z=0;
    }else if(b.state===1){b.t+=dt;var q=Math.min(1,b.t/.45);b.inner.rotation.x=-1.05*q*q;b.inner.rotation.z=0;if(b.t>.45)b.inner.position.y-=dt*(b.t-.3)*16;if(b.t>.8){b.state=2;b.t=0;b.g.visible=false}}
    else if(b.state===2){b.t+=dt;if(b.t>.35){resetBlock(b);b.pop=.28}}
    if(b.pop>0){b.pop=Math.max(0,b.pop-dt);var pk=1-b.pop/.28,ps=.25+.75*(1-Math.pow(1-pk,3))+Math.sin(pk*Math.PI)*.08;b.inner.scale.set(ps,ps,ps)}
  }
}

/* ---------- loop ---------- */
function loop(t){
  if(!on)return;raf=requestAnimationFrame(loop);
  var dt=Math.min(.05,(t-last)/1000||.016);last=t;
  input();
  if(!S.done&&(S.started||S.mv.x||S.mv.z)){S.started=true;S.clock+=dt}
  var n=Math.max(1,Math.ceil(dt*120)),h=dt/n;for(var i=0;i<n;i++)phys(h);
  blocksFrame(dt);
  if(P.y<S.cp.top-11){respawn(S.cp);fall()}
  netPull(dt);bumps();netPush(false);
  model(dt);camera(dt);fx(dt);hud();remoteTags();rankFrame();
  H.R.render(S.sc,S.cam);
}
function input(){
  var ix=0,iz=0;
  if(keys.has("KeyA")||keys.has("ArrowLeft"))ix-=1;if(keys.has("KeyD")||keys.has("ArrowRight"))ix+=1;
  if(keys.has("KeyW")||keys.has("ArrowUp"))iz+=1;if(keys.has("KeyS")||keys.has("ArrowDown"))iz-=1;
  if(joy.id!=null){ix+=joy.x;iz+=-joy.y}
  var l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l}
  var sy=Math.sin(S.yaw),cy=Math.cos(S.yaw);
  S.mv.x=cy*ix-sy*iz;S.mv.z=-sy*ix-cy*iz;
}
function model(dt){
  var m=S.model,mv=Math.hypot(S.mv.x,S.mv.z);
  if(mv>.05)P.yaw=Math.atan2(S.mv.x,S.mv.z);
  P.pace+=((P.ground&&mv>.05?1:0)-P.pace)*Math.min(1,dt*12);P.walk+=mv*SPEED*dt*3.9*(P.ground?1:0);
  S.pl.position.set(P.x,P.y,P.z);
  var d=P.yaw-S.pl.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));S.pl.rotation.y+=d*Math.min(1,dt*14);
  var s=Math.sin(P.walk);
  if(m.cakeBody){m.cakeBody.position.y=.12*Math.abs(s)*P.pace;var st=P.ground?1:1+Math.max(-.1,Math.min(.12,P.vy*.015));m.cakeBody.scale.set(2-st,st,2-st)}
  if(m.bun&&m.bun!==m.cakeBody){m.bun.rotation.z=s*P.pace*.076;m.bun.rotation.x=.085*P.pace}
  (m.feet||[]).forEach(function(f,i){f.position.z=s*(i?1:-1)*.199*P.pace;f.position.y=.145+Math.max(0,Math.cos(P.walk)*(i?1:-1))*P.pace*.142});
  if(m.shadeObj)m.shadeObj.visible=!!P.ground;
  if(m.topFire)m.topFire.scale.y=.154+.024*Math.sin(performance.now()*.011);
}
function camera(dt){
  var mv=Math.hypot(S.mv.x,S.mv.z);
  if(mv>.1&&performance.now()-S.lastDrag>1400){var want=Math.atan2(-S.mv.x,-S.mv.z),d=Math.atan2(Math.sin(want-S.yaw),Math.cos(want-S.yaw));if(Math.abs(d)<2.6)S.yaw+=d*Math.min(1,dt*.9)}
  var k=Math.min(1,dt*8);S.tgt.x+=(P.x-S.tgt.x)*k;S.tgt.y+=(P.y+1.1-S.tgt.y)*k;S.tgt.z+=(P.z-S.tgt.z)*k;
  var cp=Math.cos(S.pitch),c=S.cam;
  c.position.set(S.tgt.x+Math.sin(S.yaw)*cp*S.dist,S.tgt.y+Math.sin(S.pitch)*S.dist,S.tgt.z+Math.cos(S.yaw)*cp*S.dist);
  c.lookAt(S.tgt.x,S.tgt.y,S.tgt.z);
}
function fx(dt){
  for(var i=0;i<S.signs.length;i++)S.signs[i].rotation.y=Math.atan2(S.cam.position.x-S.signs[i].position.x,S.cam.position.z-S.signs[i].position.z);
  for(i=0;i<S.flakes.length;i++){var f=S.flakes[i];f.position.y-=f.userData.v*dt;if(f.position.y<P.y-12||Math.abs(f.position.x-P.x)>16||Math.abs(f.position.z-P.z)>16){f.position.set(P.x+(Math.random()-.5)*30,P.y+10+Math.random()*8,P.z+(Math.random()-.5)*30)}}
}
var V=null;
function hud(){
  var fl=Math.min(5,(S.cp.idx||0)+1);if(S.cp.kind==="goal")fl=5;
  $("mvt-fl").textContent=fl+"F";$("mvt-nm").textContent=S.cp.kind==="goal"?tx("정상","Top"):tx(FLOORS[fl-1].ko,FLOORS[fl-1].en);
  $("mvt-bar").firstChild.style.width=Math.max(0,Math.min(100,P.y/S.topY*100)).toFixed(1)+"%";
  var sec=Math.floor(S.clock);$("mvt-time").textContent=String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");
  $("mvt-fall").textContent=tx("낙하 ","Falls ")+S.falls;$("mvt-ppl").textContent=NET.rem.size?"\ud83d\udc65 "+(NET.rem.size+1):"";
  var c=$("mvt-count"),b=P.ground;
  if(b&&b.tilt&&b.state===0){
    if(!V)V=new T.V3();V.set(b.cx,b.top+1.9,b.cz).project(S.cam);
    var n=Math.max(1,Math.ceil(TILT-b.stand));c.textContent=n;c.className="show n"+n;
    c.style.transform="translate("+Math.round((V.x*.5+.5)*innerWidth)+"px,"+Math.round((.5-V.y*.5)*innerHeight)+"px) translate(-50%,-50%)";
  }else c.className="";
}
function finish(){
  window.dispatchEvent(new Event("mv-tower-top")); // 방문 통계(ga4-snippet.html)
  S.done=true;var sec=Math.floor(S.clock),t=Math.floor(sec/60)+tx("분 ","m ")+(sec%60)+tx("초","s");
  if(!window.__mvTowerPhoto){window.__mvTowerPhoto=1;chime();setTimeout(function(){try{photo(t)}catch(e){console.warn("[tower] photo",e)}},350)}
  else{chime();toast(tx("정상 도착! ","Summit! ")+t)}
}
function toast(t){var e=$("mvt-toast");e.textContent=t;e.className="show";clearTimeout(e._t);e._t=setTimeout(function(){e.className=""},1800)}
function flash(){var e=$("mvt-fade");e.style.transition="none";e.style.opacity=.55;requestAnimationFrame(function(){e.style.transition="opacity .45s";e.style.opacity=0})}
function fade(to,cb){var e=$("mvt-fade");e.style.transition="opacity .35s";e.style.opacity=to;if(cb)setTimeout(cb,370)}
function note(t){var n=$("notice");if(n){n.textContent=t;n.className="show";setTimeout(function(){n.className=""},2400)}}

/* ---------- other players in the tower (shared room presence) ---------- */
var NET={t:0,last:"",bn:0,bump:null,seen:{},cool:{},rem:new Map()};
function mpx(){try{var m=H&&H.mp&&H.mp();return m&&m.room?m:null}catch(e){return null}}
function rnd(v){return Math.round(v*100)/100}
function num(v,a,b,d){return typeof v=="number"&&isFinite(v)?Math.min(b,Math.max(a,v)):d}
function netPush(force){
  var m=mpx();if(!m)return;var now=performance.now();if(!force&&now-NET.t<100)return;
  var tw=on?{on:1,x:rnd(P.x),y:rnd(P.y),z:rnd(P.z),yaw:rnd(P.yaw),g:P.ground?1:0,b:NET.bump,bi:P.bi|0,bt:P.bt||0,top:S.reached?1:0,ti:S.titleOn?1:0}:{on:0};
  var key=JSON.stringify(tw);if(!force&&key===NET.last)return;NET.t=now;NET.last=key;
  try{var p=m.room.presence({tw:tw});p&&p.catch&&p.catch(function(){})}catch(e){}
}
function shove(nx,nz){if(P.ground)leave();var into=P.ex*nx+P.ez*nz;if(into<0){P.ex-=nx*into;P.ez-=nz*into}P.ex+=nx*4.2;P.ez+=nz*4.2;P.vy=Math.max(P.vy,3.4);P.stun=STUN;bumpSound()}
var STUN=.3;
/* show the friend being knocked back on my screen right away, before their own update arrives */
function kick(o,nx,nz){o.kick={t:0,nx:nx,nz:nz,bx:o.x,bz:o.z}}
function kickOff(o,dt){
  var k=o.kick;o.ox=o.oz=o.oy=0;if(!k)return;k.t+=dt;var t=k.t;
  var pr=t<.283?3*(1-Math.exp(-1.4*t)):.97+.473*(1-Math.exp(-6*(t-.283)));
  var real=Math.max(0,(o.x-k.bx)*k.nx+(o.z-k.bz)*k.nz),off=Math.max(0,pr-real);
  if(t>.9)off*=Math.max(0,1-(t-.9)/.3);
  o.ox=k.nx*off;o.oz=k.nz*off;o.oy=t<.283&&pr>0?(3.4*t-12*t*t)*Math.min(1,off/pr):0;
  if(t>1.2)o.kick=null;
}
function netPull(dt){
  var m=mpx(),seen={},list=[];
  if(m){try{list=m.room.peers()||[]}catch(e){list=[]}}
  for(var i=0;i<list.length;i++){var p=list[i];if(!p||p.sameTab||p.kind!=="viewer")continue;
    var r=p.presence||{},tw=r.tw;if(!r.on||!tw||tw.on!==1)continue;
    var look=[4,4,8,4].map(function(n,k){var v=Array.isArray(r.look)?r.look[k]:0;return Number.isInteger(v)&&v>=0&&v<n?v:0}),lk=look.join();
    var x=num(tw.x,-60,60,0),y=num(tw.y,-80,80,0),z=num(tw.z,-60,60,0),o=NET.rem.get(p.peer);
    if(!o){o={peer:p.peer,x:x,y:y,z:z,yaw:0,walk:0,pace:0,lk:"",model:null,tag:null};NET.rem.set(p.peer,o);if(tw.b)NET.seen[p.peer]=tw.b.n}
    if(o.lk!==lk){if(o.model)S.sc.remove(o.model.player);o.model=remoteModel(look);o.lk=lk;
      if(!o.tag){o.tag=document.createElement("div");o.tag.className="mvt-tag";$("mvt").appendChild(o.tag)}
      var nm=cleanNick(r.nick);if(!nm)try{nm=H.who?H.who(p.peer,look):""}catch(e){}o.tag.textContent=nm||tx("친구","Friend");o.name=nm}
    o.tx=x;o.ty=y;o.tz=z;o.tyaw=num(tw.yaw,-99,99,0);o.g=!!tw.g;o.lit=!!r.lit;seen[p.peer]=1;
    o.bi=Number.isInteger(tw.bi)?Math.max(0,Math.min(S.blocks.length-1,tw.bi)):0;o.bt=num(tw.bt,0,1e14,0);o.top=!!tw.top;o.ti=!!tw.ti;var nk=cleanNick(r.nick);o.nick=nk;
    if(o.tag&&nk&&o.tag.textContent!==nk)o.tag.textContent=nk;
    var b=tw.b;
    if(b&&typeof b.n=="number"&&b.n!==NET.seen[p.peer]){NET.seen[p.peer]=b.n;
      if(b.to===m.me&&(NET.cool[p.peer]||0)<performance.now()){NET.cool[p.peer]=performance.now()+300;
        var dx=num(b.dx,-1,1,0),dz=num(b.dz,-1,1,0),l=Math.hypot(dx,dz)||1;shove(dx/l,dz/l);kick(o,-dx/l,-dz/l);netPush(true)}}
  }
  NET.rem.forEach(function(o,k){if(!seen[k]){dropRemote(o);NET.rem.delete(k)}});
  var kk=1-Math.exp(-dt*18);
  NET.rem.forEach(function(o){
    var px=o.x,pz=o.z;o.x+=(o.tx-o.x)*kk;o.y+=(o.ty-o.y)*kk;o.z+=(o.tz-o.z)*kk;
    var sp=Math.hypot(o.x-px,o.z-pz)/Math.max(dt,1e-4);o.pace+=((o.g&&sp>.6?1:0)-o.pace)*Math.min(1,dt*10);o.walk+=sp*dt*3.9;
    var d=o.tyaw-o.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));o.yaw+=d*Math.min(1,dt*12);
    kickOff(o,dt);var md=o.model;if(!md)return;md.player.position.set(o.x+o.ox,o.y+o.oy,o.z+o.oz);md.player.rotation.y=o.yaw;
    var s=Math.sin(o.walk);if(md.cakeBody){md.cakeBody.position.y=.12*Math.abs(s)*o.pace;var st=o.g?1:1.06;md.cakeBody.scale.set(2-st,st,2-st)}
    (md.feet||[]).forEach(function(f,i){f.position.z=s*(i?1:-1)*.199*o.pace});
    if(md.candleG)md.candleG.visible=o.lit;if(md.shadeObj)md.shadeObj.visible=o.g;
  });
}
function remoteModel(look){
  var m=null;try{if(H.cake)m=H.cake(look)}catch(e){m=null}
  if(!m||!m.player){var g=new T.Group(),body=new T.Group();g.add(body);cyl(body,mat(0xf6d98a),0,.45,0,.62,.6);cyl(body,mat(0xfffaf0),0,.85,0,.66,.22);m={player:g,cakeBody:body,feet:[]}}
  S.sc.add(m.player);return m;
}
function dropRemote(o){if(o.model)S.sc.remove(o.model.player);if(o.tag)o.tag.remove()}
function clearRemotes(){NET.rem.forEach(dropRemote);NET.rem.clear();NET.bump=null}
function bumps(){
  var now=performance.now(),m=mpx();
  NET.rem.forEach(function(o){
    var dx=P.x-(o.x+(o.ox||0)),dz=P.z-(o.z+(o.oz||0)),dy=P.y-o.y,d=Math.hypot(dx,dz);
    if(d>=(S.bumpD||1.05)||Math.abs(dy)>=1.25||(NET.cool[o.peer]||0)>now)return;
    NET.cool[o.peer]=now+300;if(d<1e-3){dx=Math.random()-.5;dz=Math.random()-.5;d=Math.hypot(dx,dz)}
    var nx=dx/d,nz=dz/d;shove(nx,nz);kick(o,-nx,-nz);
    NET.bump={to:o.peer,n:++NET.bn,dx:rnd(-nx),dz:rnd(-nz)};netPush(true);
  });
}
var TV=null;
function remoteTags(){
  if(!NET.rem.size)return;if(!TV)TV=new T.V3();
  NET.rem.forEach(function(o){if(!o.tag)return;TV.set(o.x,o.y+2.05,o.z).project(S.cam);
    if(TV.z>1||Math.abs(TV.x)>1.1||Math.abs(TV.y)>1.1){o.tag.style.display="none";return}
    o.tag.style.display="";o.tag.style.transform="translate("+Math.round((TV.x*.5+.5)*innerWidth)+"px,"+Math.round((.5-TV.y*.5)*innerHeight)+"px) translate(-50%,-100%)"});
}

/* ---------- nicknames ---------- */
function cleanNick(v){return String(v||"").replace(/[\u0000-\u001f\u007f<>&"'`\\]/g,"").replace(/\s+/g," ").trim().replace(/씨발|시발|병신|좆|fuck|shit|bitch/gi,"***").slice(0,10)}
function myNick(){return cleanNick(window.MVNICK)}
function pushNick(){var m=mpx(),n=myNick();if(!m||!n)return;try{var p=m.room.presence({nick:n});p&&p.catch&&p.catch(function(){})}catch(e){}}
window.mvNick=function(slot){
  var m=mpx();if(!m||!m.slots)return"";var peer=null;m.slots.forEach(function(s,p){if(s===slot)peer=p});if(!peer)return"";
  var list=[];try{list=m.room.peers()||[]}catch(e){}
  for(var i=0;i<list.length;i++)if(list[i]&&list[i].peer===peer)return cleanNick(list[i].presence&&list[i].presence.nick);
  return"";
};

var NICK_CSS=
  ".mvnick{display:flex;align-items:center;width:98%;min-height:52px;margin:-8px auto 14px;padding:0 14px 0 0;background:#fffaf1;border:1.5px solid #e7cdb1;border-radius:7px;text-align:left;cursor:text;transition:background-color .16s,box-shadow .16s,border-color .16s}"+
  ".mvnick b{display:flex;align-items:center;gap:6px;align-self:stretch;padding:0 13px 0 15px;margin-right:12px;border-right:1px dashed #e4cdb4;font-family:Georgia,'Malgun Gothic',serif;font-weight:600;font-size:14px;letter-spacing:.06em;color:#a43745;white-space:nowrap}"+
  ".mvnick b:before{content:'\\2726';font-size:10px;color:#c98a6c}"+
  ".mvnick input{flex:1;min-width:0;height:44px;border:0;background:transparent;font:inherit;font-size:16px;font-weight:600;letter-spacing:-.02em;color:#472527;padding:0;outline:none;box-shadow:none}"+
  ".mvnick input:focus-visible{outline:none}.mvnick input::placeholder{color:#b59a8c;font-weight:400;opacity:1}"+
  ".mvnick i{font-style:normal;font-size:12px;color:#b59a8c;font-variant-numeric:tabular-nums;white-space:nowrap;margin-left:8px}"+
  ".mvnick.full i{color:#a43745}"+
  ".mvnick:hover{border-color:#dcb995}"+
  ".mvnick:focus-within{background:#f9e7df;border-color:transparent;box-shadow:inset 0 0 0 1.5px #922535}"+
  ".mvnick:focus-within b:before{color:#a43745}"+
  ".mvnick small{display:none;font-size:12px;font-weight:600;color:#a43745;white-space:nowrap;margin-left:8px}"+
  ".mvnick.bad{background:#fbe4e0;border-color:transparent;box-shadow:inset 0 0 0 1.5px #a43745;animation:mvtshake .32s}"+
  ".mvnick.bad small{display:block}.mvnick.bad i{display:none}"+
  "@keyframes mvtshake{25%{translate:-4px 0}75%{translate:4px 0}}"+
  "@media(max-width:760px){.mvnick{min-height:46px;margin:-6px auto 12px}.mvnick b{font-size:12.5px;padding:0 10px 0 12px;margin-right:10px}.mvnick input{height:40px}}"+
  "@media (prefers-reduced-motion:reduce){.mvnick,.mvnick.bad{animation:none;transition:none}}";
function nickSetup(){
  if(!$("mvnick-css")){var st=document.createElement("style");st.id="mvnick-css";st.textContent=NICK_CSS;document.head.appendChild(st)}
  try{window.MVNICK=cleanNick(localStorage.getItem("mv.nick"))}catch(e){}
  var app=$("app");if(!app)return;
  function inject(){
    var opt=app.querySelector(".maker .options");if(!opt||opt.querySelector(".mvnick"))return;
    var enter=opt.querySelector('[data-do="enter"]');if(!enter)return;
    var l=document.createElement("label");l.className="mvnick";
    l.innerHTML='<b>'+tx("닉네임","Nickname")+'</b><input maxlength="10" autocomplete="off" autocapitalize="off" enterkeyhint="done" spellcheck="false"><i aria-hidden="true"></i><small role="alert"></small>';
    var inp=l.querySelector("input");inp.placeholder=tx("파티에서 불릴 이름","Your party name");inp.value=myNick();
    function cnt(){var n=Array.from(inp.value).length;l.querySelector("i").textContent=n+"/10";l.classList.toggle("full",n>=10)}cnt();
    inp.addEventListener("input",function(){l.classList.remove("bad");l.querySelector("small").textContent="";cnt()});
    inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();inp.blur()}});
    opt.insertBefore(l,enter);
  }
  new MutationObserver(inject).observe(app,{childList:true,subtree:true});inject();
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest('[data-do="enter"]');if(!b)return;
    var l=document.querySelector(".mvnick");if(!l)return;var inp=l.querySelector("input"),v=cleanNick(inp.value);
    if(!v){e.stopImmediatePropagation();e.preventDefault();l.classList.remove("bad");void l.offsetWidth;l.classList.add("bad");l.querySelector("small").textContent=tx("닉네임을 입력해 줘!","Enter a nickname!");inp.focus();return}
    inp.value=v;window.MVNICK=v;try{localStorage.setItem("mv.nick",v)}catch(_){}pushNick();
  },true);
  /* house name tags drawn before a friend's nickname arrived */
  setInterval(function(){if(!inRoom())return;var t=document.querySelectorAll("#tags .guest b");
    for(var i=0;i<t.length;i++){var t0=t[i].textContent,mm=t0.match(/(\d{3})호$/)||t0.match(/#(\d{3})$/);if(!mm)continue;var n=window.mvNick(+mm[1]);if(n&&n!==t0)t[i].textContent=n}},800);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",nickSetup);else nickSetup();

/* ---------- live ranking + "faster than Rudolph" title ---------- */
var RK={key:"",t:0};
function blockLabel(i){var b=S.blocks[i]||S.blocks[0];if(b.kind==="goal")return tx("정상","TOP");if(b.kind==="start")return"1F";if(b.kind==="landing")return(b.idx+1)+"F";return(b.fl+1)+"F"}
function standings(){
  var list=[{id:"me",me:true,nick:myNick()||tx("나","Me"),bi:P.bi|0,bt:P.bt||0,top:!!S.reached,ti:!!S.titleOn,x:P.x,y:P.y,z:P.z}];
  NET.rem.forEach(function(o){list.push({id:o.peer,nick:o.nick||o.name||tx("친구","Friend"),bi:o.bi|0,bt:o.bt||0,top:o.top,ti:o.ti,x:o.x,y:o.y,z:o.z})});
  list.sort(function(a,b){return b.bi-a.bi||a.bt-b.bt||(a.id<b.id?-1:1)});return list;
}
var CV=null;
function rankFrame(){
  var L=standings(),now=performance.now();
  /* the title switches on the moment anyone in the tower reaches the top; from then on it always belongs to rank 1 */
  if(!S.titleOn&&L.some(function(e){return e.top||e.ti})){S.titleOn=true;netPush(true);
    if(now>S.warm){fanfare();toast("🦌 "+L[0].nick+tx(" · 루돌프보다 빠른 케이크!"," · Faster than Rudolph!"))}}
  var holder=S.titleOn?L[0]:null,hid=holder?holder.id:null;
  if(S.titleOn&&S.holder&&hid!==S.holder&&now>S.warm){
    if(hid==="me"){fanfare();toast(tx("🦌 칭호가 나에게 왔어!","🦌 The title is yours!"))}
    else{chime();toast(tx("🦌 칭호가 "+holder.nick+"에게 넘어갔어","🦌 Title passed to "+holder.nick))}}
  S.holder=hid;
  var cr=$("mvt-crown");
  if(holder){if(!CV)CV=new T.V3();CV.set(holder.x,holder.y+(holder.me?2.8:2.65),holder.z).project(S.cam);
    if(CV.z>1||Math.abs(CV.x)>1.15||Math.abs(CV.y)>1.15)cr.style.display="none";
    else{cr.style.display="block";cr.style.transform="translate("+Math.round((CV.x*.5+.5)*innerWidth)+"px,"+Math.round((.5-CV.y*.5)*innerHeight)+"px) translate(-50%,-100%)"}}
  else cr.style.display="none";
  if(now-RK.t<150)return;RK.t=now;
  var meIdx=-1;L.forEach(function(e,i){if(e.me)meIdx=i});
  var key=L.map(function(e){return e.id+":"+e.bi+":"+e.nick}).join("|")+"|"+hid;if(key===RK.key)return;RK.key=key;
  var ol=$("mvt-rank").querySelector("ol");ol.textContent="";
  function row(e,i,cls){var li=document.createElement("li");li.className=(e.me?"me ":"")+(cls||"");
    var a=document.createElement("i");a.textContent=i+1;var n=document.createElement("span");n.textContent=(e.id===hid?"🦌 ":"")+e.nick;var f=document.createElement("em");f.textContent=blockLabel(e.bi);
    li.append(a,n,f);ol.appendChild(li)}
  L.slice(0,5).forEach(function(e,i){row(e,i)});if(meIdx>4)row(L[meIdx],meIdx,"more");
}

/* ---------- summit photo (first time per visit); stays until its X is pressed ---------- */
function photo(rec){
  dlInit();
  var R=H.R,pr=R.getPixelRatio(),W=720,yaw=S.pl.rotation.y,fx=Math.sin(yaw),fz=Math.cos(yaw);
  var cam=new T.Cam(38,1,.1,240);cam.position.set(P.x+fx*4.4,P.y+1.95,P.z+fz*4.4);cam.lookAt(P.x,P.y+.85,P.z);
  R.setSize(W/pr,W/pr,false);R.render(S.sc,cam);
  var c=document.createElement("canvas");c.width=900;c.height=1130;var g=c.getContext("2d");
  g.fillStyle="#ffefd3";g.fillRect(0,0,900,1130);g.fillStyle="#8f293b";g.fillRect(24,24,852,1082);g.fillStyle="#fff1d8";g.fillRect(31,31,838,1068);
  g.drawImage(R.domElement,0,0,R.domElement.width,R.domElement.height,60,60,780,780);
  R.setSize(innerWidth,innerHeight,false);
  var grd=g.createLinearGradient(0,60,0,260);grd.addColorStop(0,"#100e29cc");grd.addColorStop(1,"#100e2900");g.fillStyle=grd;g.fillRect(60,60,780,200);
  g.textAlign="center";g.fillStyle="#fffceb";g.font="900 54px "+FONT;g.fillText("MERRY VILLAGE",450,140,740);
  g.fillStyle="#ffe7b3";g.font="700 28px "+FONT;g.fillText(tx("왁뿌 타워 정복  ·  12.24","WAX TOWER CLEARED  ·  12.24"),450,190,740);
  g.fillStyle="#8f293b";g.font="900 52px "+FONT;g.fillText(myNick()||tx("나","Me"),450,930,780);
  g.fillStyle="#522b38";g.font="700 30px "+FONT;g.fillText(tx("기록 ","Time ")+rec+"  ·  "+tx("낙하 ","Falls ")+S.falls+tx("번",""),450,990,780);
  g.fillStyle="#83635b";g.font="600 20px "+FONT;g.fillText(tx("메리빌리지  ·  수업용 가상 서비스","Merry Village  ·  a mock service for class"),450,1060,780);
  var url=c.toDataURL("image/png");
  var box=$("mvt-photo");if(!box){box=document.createElement("div");box.id="mvt-photo";document.body.appendChild(box);
    ["pointerdown","pointerup","click","wheel","touchstart"].forEach(function(t){box.addEventListener(t,function(e){e.stopPropagation()})})}
  box.innerHTML='<div class="hd"><span>📸 '+tx("정상 기념사진","Summit photo")+'</span><button type="button" class="x" aria-label="'+tx("닫기","Close")+'">✕</button></div><img alt=""><button type="button" class="dl">'+tx("기념사진 다운로드","Download photo")+'</button><p class="msg" hidden></p>';
  box.querySelector("img").src=url;box.hidden=false;
  box.querySelector(".x").onclick=function(){box.hidden=true};
  var bin=atob(url.split(",")[1]),bytes=new Uint8Array(bin.length);for(var bi=0;bi<bin.length;bi++)bytes[bi]=bin.charCodeAt(bi);
  var msg=box.querySelector(".msg"),btn=box.querySelector(".dl");
  function say(t){msg.textContent=t;msg.hidden=!t}
  function hint(){say(tx("사진을 길게 누르거나 우클릭해서 '이미지 저장'으로 받아 줘","Long-press or right-click the photo and choose Save image"))}
  function save(d){
    if(!d){hint();return}
    btn.disabled=true;say("");
    d.save({filename:"MerryVillage-WaxTower.png",data:bytes}).then(function(r){btn.disabled=false;say(r&&r.status==="delivered"?"":tx("저장했어! 다운로드 폴더를 확인해 줘","Saved! Check your downloads"))},function(e){btn.disabled=false;var c=e&&e.code;
      if(c==="declined")say(tx("저장을 취소했어","Save cancelled"));
      else if(c==="rate_limited")say(tx("잠깐 뒤에 다시 눌러 줘","Try again in a moment"));
      else if(c==="host_unavailable")say(tx("이 앱에선 저장이 안 돼. 브라우저나 컴퓨터에서 열어 줘","This app can't save files. Open it in a browser or on a computer"));
      else hint()});
  }
  btn.onclick=function(){dlInit();if(DL!==undefined)save(DL);else if(DLP)DLP.then(save,function(){hint()});else hint()};
}
var DLP=null,DL;function dlInit(){if(DLP)return;try{if(window.claude&&window.claude.use){DLP=Promise.resolve(window.claude.use("downloads"));DLP.then(function(d){DL=d||null},function(){DL=null})}}catch(e){DLP=null}}

/* ---------- sound (placeholder until the real ASMR files arrive) ---------- */
function audio(){try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();actx.state==="suspended"&&actx.resume()}catch(e){}}
var sfxCache={};
function step(b){
  var fl=(b.fl||0)+1,src=window.MVTOWER_SFX&&(window.MVTOWER_SFX[fl]||window.MVTOWER_SFX.step);
  if(src){try{var list=[].concat(src),u=list[Math.floor(Math.random()*list.length)],a=sfxCache[u]||(sfxCache[u]=new Audio(u)),p=a.cloneNode();p.volume=.9;p.play().catch(function(){})}catch(e){}return}
  if(!actx)return;var t=actx.currentTime,len=.07,buf=actx.createBuffer(1,Math.floor(actx.sampleRate*len),actx.sampleRate),d=buf.getChannelData(0);
  for(var i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);
  var s=actx.createBufferSource(),f=actx.createBiquadFilter(),g=actx.createGain();s.buffer=buf;f.type="bandpass";f.frequency.value=1500+fl*420+Math.random()*300;f.Q.value=1.4;
  g.gain.value=.5;s.connect(f);f.connect(g);g.connect(actx.destination);s.start(t);
  var o=actx.createOscillator(),og=actx.createGain();o.frequency.setValueAtTime(260-fl*18,t);o.frequency.exponentialRampToValueAtTime(90,t+.09);og.gain.setValueAtTime(.18,t);og.gain.exponentialRampToValueAtTime(.001,t+.1);o.connect(og);og.connect(actx.destination);o.start(t);o.stop(t+.12);
}
function tone(m,w,dur,v,dl){if(!actx)return;var t=actx.currentTime+(dl||0),o=actx.createOscillator(),g=actx.createGain();o.type=w;o.frequency.value=440*Math.pow(2,(m-69)/12);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+dur+.05)}
function chime(){[76,79,84].forEach(function(m,i){tone(m,"triangle",.5,.06,i*.08)})}
function crack(){tone(52,"square",.18,.04);tone(45,"sawtooth",.3,.03,.05)}
function bumpSound(){tone(67,"sine",.16,.06);tone(60,"triangle",.2,.04,.04)}
function fall(){tone(64,"sine",.25,.05);tone(57,"sine",.35,.05,.12)}
function fanfare(){[72,76,79,84,88].forEach(function(m,i){tone(m,"triangle",.45,.07,i*.1)})}

/* ---------- UI ---------- */
function css(){
  if($("mvt-css"))return;var s=document.createElement("style");s.id="mvt-css";s.textContent=
  "body.mvtower #app,body.mvtower #head,body.mvtower #tags,body.mvtower #djbar,body.mvtower #notice,body.mvtower #mvt-chip,body.mvtower #mvt-hop,body.mvtower #joy{display:none!important}"+
  "#mvt-hop{position:fixed;z-index:6;left:16px;bottom:18px;width:66px;height:66px;border-radius:50%;border:0;background:var(--cherry,#c0334b);color:#fff6df;font:inherit;font-size:15px;font-weight:800;line-height:1.05;cursor:pointer;box-shadow:inset 0 0 0 3px #edaf89,inset 0 -5px #702138,0 5px 0 #371931;touch-action:manipulation;user-select:none;-webkit-user-select:none;display:flex;flex-direction:column;align-items:center;justify-content:center}"+
  "#mvt-hop[hidden]{display:none}#mvt-hop small{font-size:10px;font-weight:600;opacity:.8}#mvt-hop:active{transform:translateY(3px)}"+
  "#mvt{position:fixed;inset:0;z-index:40;touch-action:none;user-select:none;-webkit-user-select:none;color:#fff6df}"+
  "#mvt .bar{position:absolute;left:0;right:0;top:max(14px,env(safe-area-inset-top));display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 3vw;pointer-events:none}"+
  "#mvt .bar>*{pointer-events:auto}"+
  "#mvt .pill{display:flex;align-items:center;gap:8px;min-height:40px;padding:6px 14px;background:#111a38cc;border:1px solid #f5e9d38a;border-radius:24px;backdrop-filter:blur(4px);font-size:14px}"+
  "#mvt button{font:inherit;color:inherit;cursor:pointer;border:0}"+
  "#mvt .back{background:#111a38cc;border:1px solid #f5e9d38a;border-radius:24px;min-height:40px;padding:6px 15px;font-size:14px}"+
  "#mvt-fl{font-size:16px;color:#ffd98a}#mvt-bar{display:block;width:84px;height:6px;border-radius:3px;background:#ffffff30;overflow:hidden}#mvt-bar s{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffe08f,#8fe3c2,#b9a2ff,#ff8fae,#ffd24a)}"+
  "#mvt .stat{gap:12px;font-variant-numeric:tabular-nums}"+
  "#mvt-count{position:absolute;left:0;top:0;font:900 54px/1 sans-serif;color:#fff;text-shadow:0 3px 0 #8f293b,0 0 18px #ff4d6d;opacity:0;pointer-events:none;transition:opacity .15s}"+
  "#mvt-count.show{opacity:1}#mvt-count.n2,#mvt-count.n1{color:#ffd0d6;animation:mvtpulse .5s infinite}"+
  "@keyframes mvtpulse{50%{scale:1.18}}"+
  "#mvt-toast{position:absolute;left:50%;top:22%;transform:translate(-50%,8px);padding:10px 20px;border-radius:24px;background:#111a38dd;border:1px solid #ffd98a;font-size:18px;font-weight:800;opacity:0;transition:.3s;pointer-events:none}#mvt-toast.show{opacity:1;transform:translate(-50%,0)}"+
  "#mvt-joy{position:absolute;left:0;top:0;width:118px;height:118px;margin:-59px 0 0 -59px;border-radius:50%;background:#ffffff22;border:2px solid #ffffff66;display:none;pointer-events:none}#mvt-joy i{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px;border-radius:50%;background:#fff6dfdd}"+
  "#mvt-jump{position:absolute;left:max(22px,4vw);bottom:max(26px,env(safe-area-inset-bottom));width:86px;height:86px;border-radius:50%!important;background:var(--cherry,#c0334b)!important;box-shadow:inset 0 0 0 3px #edaf89,inset 0 -6px #702138,0 6px 0 #371931;font-size:17px;font-weight:800}"+
  "#mvt-jump:active{transform:translateY(3px)}"+
  "#mvt-hint{position:absolute;left:50%;bottom:max(30px,env(safe-area-inset-bottom));transform:translateX(-50%);padding:8px 16px;border-radius:20px;background:#111a38cc;font-size:13px;opacity:0;transition:.4s;pointer-events:none;white-space:nowrap}#mvt-hint.show{opacity:1}"+
  "body.touch #mvt-hint{bottom:calc(max(26px,env(safe-area-inset-bottom)) + 104px)}"+
  "#mvt-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(340px,88vw);padding:26px 22px 20px;border-radius:14px;background:var(--cream,#fff4dc);color:#4a2a2e;text-align:center;border:2px solid #50293a;box-shadow:inset 0 0 0 4px #ffe8c8,0 18px 60px #0d102f88}"+
  "#mvt-card h3{margin:4px 0 6px;font-size:24px}#mvt-card p{margin:0 0 16px;font-size:14px}#mvt-card .row2{display:flex;gap:8px}#mvt-card .row2 button{flex:1;min-height:46px;border-radius:8px;font-weight:800}"+
  "#mvt-card .again{background:#c0334b;color:#fff4d6}#mvt-card .home{background:#fffaf1;border:1.5px solid #e7cdb1!important;color:#4a2a2e!important}"+
  "#mvt-rank{position:absolute;left:3vw;top:calc(max(14px,env(safe-area-inset-top)) + 52px);width:min(190px,42vw);padding:8px 10px 6px;border-radius:12px;background:#111a38a6;border:1px solid #f5e9d355;font-size:12px;pointer-events:none;backdrop-filter:blur(3px)}"+
  "#mvt-rank>b{display:block;font-size:11px;letter-spacing:.06em;color:#ffd98a;margin-bottom:4px}"+
  "#mvt-rank ol{list-style:none;margin:0;padding:0}#mvt-rank li{display:flex;align-items:center;gap:6px;height:21px;white-space:nowrap}"+
  "#mvt-rank li i{font-style:normal;width:14px;text-align:right;color:#ffffffaa;font-variant-numeric:tabular-nums}#mvt-rank li span{flex:1;overflow:hidden;text-overflow:ellipsis}#mvt-rank li em{font-style:normal;color:#ffffffaa;font-size:11px}"+
  "#mvt-rank li.me span{color:#ffd98a;font-weight:800}#mvt-rank li.more{opacity:.75}"+
  "#mvt-crown{position:absolute;left:0;top:0;display:none;padding:4px 11px;border-radius:14px;background:linear-gradient(#ffe7a0,#ffc94a);color:#5a3200;font-size:12px;font-weight:900;white-space:nowrap;box-shadow:0 0 0 2px #fff6d6,0 4px 14px #ffb30088;pointer-events:none;will-change:transform}"+
  "#mvt-crown span{display:inline-block;animation:mvtbob 1.6s ease-in-out infinite}@keyframes mvtbob{50%{transform:translateY(-5px)}}"+
  "#mvt-photo{position:fixed;z-index:41;right:3vw;top:calc(max(14px,env(safe-area-inset-top)) + 112px);width:min(206px,42vw);padding:9px;border-radius:12px;background:var(--cream,#fff4dc);color:#4a2a2e;border:2px solid #50293a;box-shadow:inset 0 0 0 3px #ffe8c8,0 12px 40px #0d102f88;text-align:center}"+
  "#mvt-photo .hd{display:flex;align-items:center;justify-content:space-between;font-weight:900;font-size:13px;margin:0 0 6px}#mvt-photo .x{width:30px;height:30px;border-radius:50%;border:0;background:#4a2a2e;color:#fff4dc;font-size:14px;cursor:pointer}"+
  "#mvt-photo img{display:block;width:100%;border-radius:6px}#mvt-photo .msg{margin:6px 0 0;font-size:12px;line-height:1.35;color:#6b4a45}#mvt-photo .dl:disabled{opacity:.6}#mvt-photo .dl{margin-top:8px;width:100%;min-height:40px;border:0;border-radius:8px;background:#c0334b;color:#fff4d6;font:inherit;font-weight:800;cursor:pointer;box-shadow:inset 0 -4px #702138}"+
  "#mvt .mvt-tag{position:absolute;left:0;top:0;padding:3px 10px;border-radius:12px;background:#111a38cc;border:1px solid #f5e9d38a;font-size:12px;white-space:nowrap;pointer-events:none;will-change:transform}"+
  "#mvt-fade{position:fixed;inset:0;z-index:45;background:#ffeaf3;opacity:0;pointer-events:none}"+
  "#mvt-chip{position:fixed;z-index:6;left:50%;bottom:calc(max(18px,env(safe-area-inset-bottom)) + 150px);transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:6px 6px 6px 16px;background:#111a38e6;border:1px solid #ffb3c7;border-radius:26px;color:#fff6df;font-size:14px;box-shadow:0 6px 22px #0b0d2a66}"+
  "#mvt-chip button{background:#ff7fa3;color:#fff;border:0;border-radius:18px;padding:8px 14px;font:inherit;font-weight:800;cursor:pointer}";
  document.head.appendChild(s);
}
function ui(){
  if($("mvt"))return;
  var d=document.createElement("div");d.id="mvt";d.hidden=true;
  d.innerHTML='<div class="bar"><button type="button" class="back" data-act="exit">← '+tx("거실로","Back home")+'</button>'+
    '<div class="pill"><b id="mvt-fl">1F</b><span id="mvt-nm"></span><i id="mvt-bar"><s></s></i></div>'+
    '<div class="pill stat"><span id="mvt-ppl"></span><span id="mvt-time">00:00</span><span id="mvt-fall"></span></div></div>'+
    '<div id="mvt-rank"><b>'+tx("실시간 순위","Live ranking")+'</b><ol></ol></div><div id="mvt-crown"><span>\ud83e\udd8c '+tx("루돌프보다 빠른 케이크","Faster than Rudolph")+'</span></div>'+
    '<div id="mvt-count"></div><div id="mvt-toast"></div><div id="mvt-joy"><i></i></div>'+
    '<button type="button" id="mvt-jump">'+tx("점프","Jump")+'</button>'+
    '<div id="mvt-hint">'+(document.body.classList.contains("touch")?tx("오른쪽 아래를 끌어 이동 · 왼쪽을 밀어 시점 · 점프 버튼","Drag bottom-right to move · swipe left side to look · Jump"):tx("WASD·방향키 이동 · Space 점프 · 드래그로 시점 · Esc 나가기","WASD/arrows move · Space jump · drag to look · Esc to leave"))+'</div>'+
    '<div id="mvt-card" hidden><div style="font-size:42px">🏆</div><h3>'+tx("왁뿌 타워 정복!","Wax Tower cleared!")+'</h3><p id="mvt-res"></p>'+
    '<div class="row2"><button type="button" class="again" data-act="again">'+tx("다시 도전","Try again")+'</button><button type="button" class="home" data-act="exit">'+tx("거실로","Back home")+'</button></div></div>';
  document.body.appendChild(d);
  var f=document.createElement("div");f.id="mvt-fade";document.body.appendChild(f);
  var c=document.createElement("div");c.id="mvt-chip";c.hidden=true;c.innerHTML='<span>🚪 '+tx("왁뿌 타워","Wax Tower")+'</span><button type="button">'+tx("문 열기","Open door")+'</button>';document.body.appendChild(c);
  c.querySelector("button").addEventListener("click",function(){goDoor()});
  d.addEventListener("click",function(e){var a=e.target.closest("[data-act]");if(!a)return;var v=a.dataset.act;
    if(v==="exit")exit();if(v==="again"){$("mvt-card").hidden=true;S.blocks.forEach(resetBlock);respawn(S.blocks[0],true);S.cp=S.blocks[0];S.clock=0;S.started=false;S.done=false;S.falls=0}});
  var jb=$("mvt-jump");jb.addEventListener("pointerdown",function(e){e.stopPropagation();e.preventDefault();S&&(S.jumpBuf=.15);audio()});
  d.addEventListener("pointerdown",function(e){
    if(!on||e.target.closest("button")||e.target.closest("#mvt-card"))return;audio();
    try{d.setPointerCapture(e.pointerId)}catch(_){}
    var touch=e.pointerType!=="mouse";
    if(touch&&joy.id==null&&e.clientX>innerWidth*.55&&e.clientY>innerHeight*.3){joy.id=e.pointerId;joy.cx=e.clientX;joy.cy=e.clientY;joy.x=joy.y=0;var j=$("mvt-joy");j.style.display="block";j.style.left=e.clientX+"px";j.style.top=e.clientY+"px";j.firstChild.style.transform="";return}
    drag[e.pointerId]={x:e.clientX,y:e.clientY};
  });
  d.addEventListener("pointermove",function(e){
    if(e.pointerId===joy.id){var dx=e.clientX-joy.cx,dy=e.clientY-joy.cy,l=Math.hypot(dx,dy),m=46;if(l>m){dx*=m/l;dy*=m/l}joy.x=dx/m;joy.y=dy/m;$("mvt-joy").firstChild.style.transform="translate("+dx+"px,"+dy+"px)";return}
    var p=drag[e.pointerId];if(!p||!S)return;S.yaw-=(e.clientX-p.x)*.006;S.pitch=Math.max(.05,Math.min(1.2,S.pitch+(e.clientY-p.y)*.004));p.x=e.clientX;p.y=e.clientY;S.lastDrag=performance.now();
  });
  function up(e){if(e.pointerId===joy.id){joy.id=null;joy.x=joy.y=0;$("mvt-joy").style.display="none"}delete drag[e.pointerId]}
  d.addEventListener("pointerup",up);d.addEventListener("pointercancel",up);
  d.addEventListener("wheel",function(e){e.preventDefault();if(S)S.dist=Math.max(4,Math.min(14,S.dist*Math.exp(e.deltaY*.0012)))},{passive:false});
  addEventListener("keydown",function(e){if(!on)return;if(e.target&&e.target.closest&&e.target.closest("input,textarea"))return;
    e.stopImmediatePropagation();
    if(e.code==="Space"){e.preventDefault();if(!e.repeat&&S)S.jumpBuf=.15;audio();return}
    if(e.code==="Escape"){exit();return}
    if(/^(Key[WASD]|Arrow)/.test(e.code)){e.preventDefault();keys.add(e.code)}},true);
  addEventListener("keyup",function(e){if(!on)return;e.stopImmediatePropagation();keys.delete(e.code)},true);
  addEventListener("blur",function(){keys.clear()});
  addEventListener("resize",function(){if(S){S.cam.aspect=innerWidth/innerHeight;S.cam.updateProjectionMatrix()}});
}
/* ---------- jumping inside the house (no collisions here: those live in the tower only) ---------- */
var HJ={t0:-1,n:0,mine:null,mkey:"",find:0,refs:{},seen:{},rem:{},sh:0,pos:0};
var HDUR=2*JV/GR;
function hjY(t){return Math.max(0,JV*t-GR*t*t/2)}
function lkKey(l){return(Array.isArray(l)?l:[0,0,0,0]).join()}
function osig(o,d){return o.type+(d>0?"["+o.children.map(function(c){return osig(c,d-1)}).join(",")+"]":"#"+o.children.length)}
function opath(root,t){if(!t)return null;var p=[];while(t&&t!==root){var q=t.parent;if(!q)return null;p.unshift(q.children.indexOf(t));t=q}return t===root?p:null}
function oat(root,p){var o=root;for(var i=0;p&&i<p.length;i++){o=o&&o.children[p[i]]}return p?o:null}
function cref(look){
  var k=lkKey(look);if(HJ.refs[k]!==undefined)return HJ.refs[k];var r=null;
  try{var m=H.cake&&H.cake(look);if(m&&m.player){var c=m.player.children;r={type:m.player.type,n:c.length,sigs:c.map(function(x){return osig(x,1)}),shade:opath(m.player,m.shadeObj)}}}catch(e){r=null}
  HJ.refs[k]=r;return r;
}
function isCake(o,r){if(!r||o.type!==r.type||o.children.length<r.n)return false;for(var i=0;i<r.n;i++)if(osig(o.children[i],1)!==r.sigs[i])return false;return true}
function wd(o,x,z){var e=o.matrixWorld.elements;return Math.hypot(e[12]-x,e[14]-z)}
function findCake(r,x,z,max,skip){
  if(!r||!H.scene)return null;var best=null,bd=max;
  H.scene.traverse(function(o){if(o===skip||o.children.length<r.n||!isCake(o,r))return;var d=wd(o,x,z);if(d<bd){bd=d;best=o}});
  return best;
}
function myCake(){
  var k=me();if(!k)return null;var key=lkKey(k.look),now=performance.now();
  if(HJ.mine&&HJ.mkey===key&&HJ.mine.parent&&wd(HJ.mine,k.x,k.y)<1.2)return HJ.mine;
  if(now-HJ.find<300)return null;HJ.find=now;HJ.mkey=key;HJ.mine=findCake(cref(k.look),k.x,k.y,.9,null);return HJ.mine;
}
function hopSound(){tone(67,"sine",.1,.05);tone(74,"sine",.14,.04,.05)}
function houseJump(){
  if(on||busy||!H||!inRoom())return;var now=performance.now();
  if(HJ.t0>=0&&now-HJ.t0<HDUR*1000)return;
  audio();if(!myCake())return;
  HJ.t0=now;HJ.n++;hopSound();
  var m=mpx();if(m)try{var p=m.room.presence({hop:HJ.n});p&&p.catch&&p.catch(function(){})}catch(e){}
}
function hopPeers(now){
  var m=mpx(),list=[];if(!m)return;try{list=m.room.peers()||[]}catch(e){list=[]}
  for(var i=0;i<list.length;i++){var p=list[i];if(!p||p.sameTab||p.kind!=="viewer")continue;var r=p.presence||{};
    if(typeof r.hop!=="number")continue;
    if(HJ.seen[p.peer]===undefined){HJ.seen[p.peer]=r.hop;continue}
    if(r.hop===HJ.seen[p.peer])continue;HJ.seen[p.peer]=r.hop;
    if(r.tw&&r.tw.on===1||!Array.isArray(r.p))continue;
    HJ.rem[p.peer]={t0:now,look:r.look,x:num(r.p[0],-80,80,0),z:num(r.p[1],-80,80,0),obj:null,tries:0};
  }
}
function lift(o,y,look,undo){
  var r=cref(look),py=o.position.y;o.position.y=py+y;var sh=r&&r.shade?oat(o,r.shade):null,sy,sx,ss,sz;
  if(sh&&sh!==o){sy=sh.position.y;sx=sh.scale.x;ss=sh.scale.y;sz=sh.scale.z;var f=Math.max(.45,1-y/2.6);sh.position.y=sy-y;sh.scale.set(sx*f,ss*f,sz*f)}
  undo.push(function(){o.position.y=py;if(sh&&sh!==o){sh.position.y=sy;sh.scale.set(sx,ss,sz)}});
}
function houseHops(){
  if(on)return null;var now=performance.now(),undo=[];
  try{
    hopPeers(now);
    if(HJ.t0>=0){var t=(now-HJ.t0)/1000;if(t>=HDUR)HJ.t0=-1;else{var mc=myCake(),k=me();if(mc&&k)lift(mc,hjY(t),k.look,undo)}}
    for(var id in HJ.rem){var e=HJ.rem[id],u=(now-e.t0)/1000;if(u>=HDUR){delete HJ.rem[id];continue}
      if(!e.obj&&e.tries<3){e.tries++;e.obj=findCake(cref(e.look),e.x,e.z,1.6,HJ.mine)}
      if(e.obj&&e.obj.parent)lift(e.obj,hjY(u),e.look,undo)}
    var R=H.R;if(R&&R.shadowMap&&R.shadowMap.enabled&&R.shadowMap.autoUpdate===false){if(undo.length){R.shadowMap.needsUpdate=true;HJ.sh=2}else if(HJ.sh>0){HJ.sh--;R.shadowMap.needsUpdate=true}}
  }catch(err){console.warn("[tower] hop",err)}
  return undo.length?function(){for(var i=undo.length-1;i>=0;i--)undo[i]()}:null;
}
function hopInit(){
  var R=H.R;if(!R||R.__mvHop)return;var orig=R.render;R.__mvHop=1;
  R.render=function(sc){if(sc!==H.scene||on)return orig.apply(this,arguments);var u=houseHops();try{return orig.apply(this,arguments)}finally{if(u)u()}};
  var b=document.createElement("button");b.type="button";b.id="mvt-hop";b.hidden=true;
  b.innerHTML=tx("점프","Jump")+(document.body.classList.contains("touch")?"":"<small>Space</small>");document.body.appendChild(b);
  ["pointerdown","pointerup","click","touchstart"].forEach(function(t){b.addEventListener(t,function(e){e.stopPropagation()})});
  b.addEventListener("pointerdown",function(e){e.preventDefault();houseJump()});
  addEventListener("keydown",function(e){
    if(on||e.code!=="Space"||!inRoom())return;var t=e.target;
    if(t&&t.closest&&t.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"],dialog,[role="dialog"],#dialog'))return;
    e.preventDefault();if(!e.repeat)houseJump();
  });
  addEventListener("resize",function(){HJ.pos=0});
}
/* the house's own buttons come first: put the jump button in a free spot near the bottom-left */
function hopUI(){
  var b=$("mvt-hop");if(!b)return;var show=!on&&!busy&&inRoom()&&!!me();if(b.hidden===show)b.hidden=!show;if(!show)return;
  var now=performance.now();if(now-HJ.pos<1500)return;HJ.pos=now;
  var W=innerWidth,Hh=innerHeight,sz=b.offsetWidth||64,rt=Math.max(16,W*.03),zone=[],all=document.body.querySelectorAll("body *");
  for(var i=0;i<all.length;i++){var el=all[i];if(el===b||el.id==="world"||el.tagName==="SCRIPT"||el.tagName==="STYLE"||el.closest("#tags,#mvt,#mvt-fade,#notice,#mvt-photo"))continue;
    var r=el.getBoundingClientRect();if(r.width<2||r.height<2||r.left>rt+sz+40||r.bottom<Hh*.35||r.width*r.height>W*Hh*.45)continue;
    var cs=getComputedStyle(el);if(cs.visibility==="hidden"||+cs.opacity===0)continue;zone.push(r)}
  var bot=Math.max(18,Hh*.03),lim=Hh*.6,ok=false;
  for(;bot<lim;bot+=8){var l=rt-8,rr=rt+sz+8,tp=Hh-bot-sz-8,bt=Hh-bot+8,hit=false;
    for(var j=0;j<zone.length;j++){var z=zone[j];if(z.left<rr&&z.right>l&&z.top<bt&&z.bottom>tp){hit=true;break}}
    if(!hit){ok=true;break}}
  b.style.left=rt+"px";b.style.right="auto";b.style.bottom=(ok?bot:Math.max(18,Hh*.03))+"px";
}
window.mvTower={enter:function(){if(H)enter()},exit:exit,open:goDoor,state:function(){return{P:P,S:S,NET:NET}},layout:layout,FLOORS:FLOORS,hop:function(){var k=me();return{mine:!!myCake(),ref:k?cref(k.look):null,jumping:HJ.t0>=0,n:HJ.n,rem:Object.keys(HJ.rem)}},consts:{GR:GR,JV:JV,SPEED:SPEED,PRF:PRF}};
})();
