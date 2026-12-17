// 프리미엄 스킨(잠금)과 1층 벽난로 오른쪽의 초 상점 NPC '촛대리'.
// 실제 결제는 없다: 구매하기를 누르면 베타 안내만 보여 준다.
(function(){
 "use strict";
 var SK=[{id:"dubai",ko:"두바이 초콜릿",en:"Dubai Chocolate",p:3300},{id:"cucumber",ko:"오이",en:"Cucumber",p:1900},{id:"oyster",ko:"굴",en:"Oyster",p:2500}];
 var NPC={x:2.8,z:-8.62},STAND={x:1.85,y:-6.85},SC=1.3,TREE={x:-5.83,z:-5.7};
 var kit=null,npc=null,flame=null,glow=null,sel=0,walk=!1,greeted=0,down=null,V=null;
 function ko(){return document.documentElement.lang!=="en"}
 function img(i){return "skins/"+SK[i].id+".jpg"}
 function nm(i){return ko()?SK[i].ko:SK[i].en}
 function price(i){var n=SK[i].p.toLocaleString("ko-KR");return ko()?n+"원":"₩"+n}
 function stars(n){var a=[[8,10,14,0],[78,18,11,.6],[18,62,10,1.1],[70,70,13,.35],[46,6,9,1.4]],h="";for(var i=0;i<n;i++){var s=a[i];h+='<i class="st" style="left:'+s[0]+'%;top:'+s[1]+'%;font-size:'+s[2]+'px;animation-delay:'+s[3]+'s">✦</i>'}return h}

 // 케이크 꾸미기의 '스페셜' 탭 내용 (잠긴 스킨 3개)
 window.mvSpecial=function(){
  var h=SK.map(function(s,i){return '<button type="button" class="mvsp mvglow" data-sp="'+i+'"><img src="'+img(i)+'" alt=""><span>'+nm(i)+'</span><i class="lk" aria-hidden="true">🔒</i>'+stars(3)+'</button>'}).join("");
  return h+'<p class="mvnote">'+(ko()?'✦ <b>프리미엄 스킨</b>이에요. 1층 벽난로 옆 <b>촛대리 상점</b>에서 만나 볼 수 있어요.':'✦ <b>Premium skins</b>. Find them at <b>Candle Clerk\'s shop</b> by the fireplace on 1F.')+'</p>';
 };

 // 상점 창
 function shopEl(){var el=document.getElementById("mvshop");if(el)return el;el=document.createElement("div");el.id="mvshop";el.hidden=!0;el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");document.body.appendChild(el);
  el.addEventListener("click",function(e){if(e.target===el||e.target.closest(".x")){closeShop();return}var c=e.target.closest(".sk");if(c){sel=+c.dataset.i;render();return}if(e.target.closest(".buy")){var m=el.querySelector(".msg");m.textContent=ko()?"베타 버전이라 구매 준비 중입니다.":"We're in beta, so purchases are coming soon.";m.classList.remove("on");void m.offsetWidth;m.classList.add("on")}});
  return el}
 function render(){var el=shopEl(),K=ko();
  el.innerHTML='<div class="card"><button type="button" class="x" aria-label="'+(K?"닫기":"Close")+'">✕</button><span class="tag">PREMIUM SKIN</span><h3>🕯️ '+(K?"촛대리 상점":"Candle Clerk's Shop")+'</h3><p class="say">'+(K?"어서 와! 반짝반짝 프리미엄 스킨으로 나만의 케이크를 꾸며 봐.":"Welcome! Dress up your cake with sparkly premium skins.")+'</p><div class="grid">'+
   SK.map(function(s,i){return '<button type="button" class="sk mvglow'+(i===sel?" sel":"")+'" data-i="'+i+'"><img src="'+img(i)+'" alt=""><i class="pm">PREMIUM</i><i class="lk" aria-hidden="true">🔒</i><b>'+nm(i)+(K?" 스킨":"")+'</b><em>'+price(i)+'</em>'+stars(3)+'</button>'}).join("")+
   '</div><button type="button" class="buy">'+(K?"구매하기 · ":"Buy · ")+price(sel)+'</button><p class="msg" role="status"></p></div>'}
 function openShop(i){if(typeof i==="number")sel=i;render();shopEl().hidden=!1;walk=!1;var b=shopEl().querySelector(".buy");b&&b.focus({preventScroll:!0})}
 function closeShop(){var el=document.getElementById("mvshop");el&&(el.hidden=!0)}
 window.mvShop=openShop;
 document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-sp]");if(b){e.stopPropagation();openShop(+b.dataset.sp)}},!0);
 addEventListener("keydown",function(e){var el=document.getElementById("mvshop");if(!el||el.hidden)return;if(e.key==="Escape")closeShop();e.stopImmediatePropagation()},!0);

 // 촛대리에게 걸어가서 상점 열기
 function goShop(){var K=kit&&kit.K();if(!K)return;if(dist(K)<1.7){face(K);openShop();return}if(walk)return;walk=!0;kit.sh(STAND,function(){walk=!1;var k=kit.K();k&&face(k);openShop()});if(!(K.path&&K.path.length))walk=!1;else kit.wt(ko()?"촛대리 상점으로 가는 중이야.":"Heading to the candle shop.")}
 function dist(K){return K.floor===1?Math.hypot(K.x-STAND.x,K.y-STAND.y):99}
 function face(K){K.yaw=Math.atan2(NPC.x-K.x,NPC.z-K.y)}

 // 1층 왼쪽 메뉴에 '촛대리 상점' 버튼 넣기 (트리 기차 메뉴 아래)
 function menu(){var box=document.getElementById("trainbox");if(!box)return;var b=box.querySelector('[data-shop]');if(b)return;b=document.createElement("button");b.type="button";b.dataset.shop="1";b.className="shopbtn";b.innerHTML='<span class="e" aria-hidden="true">🕯️</span>'+(ko()?"촛대리 상점":"Candle shop");box.appendChild(b)}
 document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest("[data-shop]"))goShop()});

 // 3D: 벽난로 오른쪽에 케이크 위의 초 캐릭터
 window.mvShopKit=function(k){kit=k;var b=k.b;
  npc=k.pe(b,NPC.x,0,NPC.z,-.32);npc.scale.setScalar(SC);
  var shadow=k.oe(128,128,function(c){var g=c.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,"rgba(40,12,6,.55)");g.addColorStop(1,"rgba(40,12,6,0)");c.fillStyle=g;c.fillRect(0,0,128,128)},!0,!0);
  k.ie(npc,shadow,0,.012,0,1.5,.002,1.5,!1);
  // 받침 케이크
  k.P(npc,0xfbe2b0,0,.18,0,.5,.52,.36,28,!1);
  k.P(npc,0xff9fb8,0,.21,0,.525,.535,.07,28,!1);
  k.P(npc,0xfffaf0,0,.37,0,.5,.5,.03,28,!1);
  for(var i=0;i<10;i++){var a=i/10*Math.PI*2;k.be(npc,0xfffaf0,Math.sin(a)*.43,.39,Math.cos(a)*.43,.075,.06,.075,!1)}
  for(var s of[-1,1]){k.be(npc,0xe0393e,s*.3,.47,.2,.085,.1,.085,!1);k.be(npc,0x3f9b4f,s*.3,.56,.2,.05,.025,.05,!1)}
  // 초 몸통: 파란 줄무늬와 얼굴
  var body=k.pe(npc,0,.4,0);npc.userData.body=body;
  var tex=k.oe(512,320,function(c,W,H){c.fillStyle="#f6f4ff";c.fillRect(0,0,W,H);c.fillStyle="#5584e3";for(var x=-H;x<W+H;x+=64){c.beginPath();c.moveTo(x,H);c.lineTo(x+22,H);c.lineTo(x+22+H*.55,0);c.lineTo(x+H*.55,0);c.fill()}
   c.fillStyle="#f6f4ff";c.fillRect(W*.5-92,64,184,170);
   c.fillStyle="#211b2e";c.fillRect(W*.5-58,96,22,24);c.fillRect(W*.5+36,96,22,24);
   c.fillStyle="#ff9fb3";c.fillRect(W*.5-88,136,28,16);c.fillRect(W*.5+60,136,28,16);
   c.fillStyle="#211b2e";c.fillRect(W*.5-26,138,14,14);c.fillRect(W*.5+12,138,14,14);c.fillRect(W*.5-14,150,28,14)});
  var cyl=k.P(body,tex,0,.6,0,.27,.27,1.2,32,!1);cyl.rotation.y=Math.PI;
  k.P(body,0xfffaf0,0,1.2,0,.27,.27,.03,32,!1);
  k.P(body,0x2a2233,0,1.28,0,.02,.02,.14,8,!1);
  flame=k.pe(body,0,1.43,0);
  k.be(flame,k.Je(0xff9a2e),0,0,0,.12,.2,.12,!1);
  k.be(flame,k.Je(0xffe066),0,-.03,.02,.075,.12,.075,!1);
  k.be(flame,k.Je(0xffffff),0,-.06,.04,.035,.05,.035,!1);
  var halo=k.oe(128,128,function(c){var g=c.createRadialGradient(64,64,2,64,64,62);g.addColorStop(0,"rgba(255,214,120,.75)");g.addColorStop(.4,"rgba(255,170,60,.25)");g.addColorStop(1,"rgba(255,150,40,0)");c.fillStyle=g;c.fillRect(0,0,128,128)},!0,!0);
  glow=k.ie(body,halo,0,1.43,0,1.1,1.1,.001,!1);
  V=cyl.position.clone();
  var before=b.onBeforeRender;b.onBeforeRender=function(r,sc,cam){try{frame(cam)}catch(e){}return before.apply(this,arguments)};
  var w=document.getElementById("world");
  w&&w.addEventListener("pointerdown",function(e){down={x:e.clientX,y:e.clientY,t:performance.now()}});
  w&&w.addEventListener("pointerup",function(e){if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>10){down=null;return}down=null;var p=scr(NPC.x,1.1*SC,NPC.z);if(p&&Math.hypot(p.x-e.clientX,p.y-e.clientY)<Math.max(46,innerHeight*.07))setTimeout(goShop,0)});
 };
 // 3D 위치를 화면 좌표로
 function scr(x,y,z){if(!kit||!V)return null;var c=kit.D;V.set(x,y,z).project(c);if(V.z>1||V.z<-1)return null;return{x:(V.x+1)/2*innerWidth,y:(1-V.y)/2*innerHeight}}
 function el(id,cls){var e=document.getElementById(id);if(!e){e=document.createElement(cls==="btn"?"button":"div");e.id=id;if(cls==="btn"){e.type="button";e.className="mvfloat mvworldbtn"}else e.className="mvfloat";e.hidden=!0;document.body.appendChild(e)}return e}
 function put(e,p,ax,ay){if(!p){e.hidden=!0;return}e.hidden=!1;var w=e.offsetWidth,h=e.offsetHeight,x=Math.max(8,Math.min(innerWidth-w-8,p.x-w*ax)),y=Math.max(60,Math.min(innerHeight-h-150,p.y-h*ay));e.style.transform="translate("+x+"px,"+y+"px)"}

 function frame(cam){
  if(!kit||cam!==kit.D)return;var K=kit.K(),t=performance.now()/1000;
  // 촛대리 살랑살랑, 불꽃 일렁
  var bd=npc.userData.body;bd.rotation.z=Math.sin(t*1.6)*.05;bd.position.y=.4+Math.abs(Math.sin(t*1.6))*.03;
  flame.scale.set(1+Math.sin(t*13)*.07,1+Math.sin(t*9.3)*.12,1+Math.cos(t*11)*.07);glow.lookAt(cam.position);npc.updateMatrixWorld(!0);
  var on=K&&K.floor===1&&!window.mvTowerOn&&document.getElementById("dock");
  menu();
  // 이름표와 말풍선
  var tag=el("mvnpctag");tag.textContent=ko()?"촛대리":"Candle Clerk";put(tag,on?scr(NPC.x,2.3*SC,NPC.z):null,.5,1);
  var d=on?dist(K):99,say=el("mvnpcsay");
  if(d<2.4){if(!greeted)greeted=t;say.textContent=ko()?"반짝이는 프리미엄 스킨 구경할래? ✦":"Want to see sparkly premium skins? ✦";put(say,t-greeted<6?scr(NPC.x,2.3*SC+.45,NPC.z):null,.5,1)}else{greeted=0;say.hidden=!0}
  // 가까이 오면 촛대리 옆에 상점 버튼
  var sb=el("mvshopnear","btn");if(!sb.dataset.on){sb.dataset.on=1;sb.classList.add("shop");sb.addEventListener("click",function(){openShop()})}
  sb.innerHTML='🕯️ '+(ko()?"촛대리 상점 열기":"Open the shop");put(sb,on&&d<1.8?scr(NPC.x+.85,1.2*SC,NPC.z):null,0,.5);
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
