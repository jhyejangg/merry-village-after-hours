# index.html 변경 내역 — 왁뿌 타워(`tower.js`) 연결

게임 `index.html`에 `tower.js`(왁뿌 타워)를 연결하려고 고친 부분을 모았어요.

- **기준 파일:** 아티팩트 "메리빌리지 · 크리스마스 하우스 & 클럽"의 `index.html`(2026-12-17 기준, 3,698,444 bytes)
- **줄 번호:** 위 기준 파일의 줄 번호예요. 다른 사람이 파일을 고치면 달라질 수 있어서, 찾을 때는 아래 코드 조각으로 검색하는 게 정확해요.
- **두 번 고친 이유:** `index.html` 안에는 같은 게임 코드가 한국어판(KO)과 영어판(EN)으로 두 벌 들어 있어요. 그래서 2번과 3번은 두 곳에 똑같이 들어가 있어요.
  - 한국어판: 6593번 줄
  - 영어판: 6622번 줄
- **변수 이름:** 코드가 압축(minify)되어 있어서 `b`, `D`, `zf` 같은 짧은 이름이 원래 변수 이름이에요.

| # | 무엇 | 위치 |
|---|---|---|
| 1 | `tower.js` 불러오기 | 6822번 줄 |
| 2 | 3D 장면을 `tower.js`에 넘겨주기 + 타워에 있을 때 집 그리기 멈추기 | 6593번 줄(KO), 6622번 줄(EN) |
| 3 | 이름표에 직접 입력한 닉네임 보여 주기 | 6593번 줄(KO), 6622번 줄(EN) |
| 4 | (`index.html` 밖) 아티팩트의 파일 다운로드 기능 켜기 | 아티팩트 설정 |

---

## 1. `tower.js` 불러오기

**위치:** 6822번 줄. 언어 선택 스크립트(`<script>{const lp=document.getElementById("langpick");`) 앞이에요.

**바꾸기 전**

```html
<script>{const lp=document.getElementById("langpick");
```

**바꾼 뒤**

```html
<script src="tower.js?v=9"></script>
<script>{const lp=document.getElementById("langpick");
```

**지금 파일(6822~6823번 줄)**

```html
<script src="tower.js?v=9"></script>
<link rel="stylesheet" href="train.css"><link rel="stylesheet" href="shop.css"><script src="train.js"></script><script src="shop.js"></script><script>{const lp=document.getElementById("langpick");
```

- `?v=9`는 브라우저가 예전 `tower.js`를 캐시에서 꺼내 쓰지 않게 하려고 붙인 번호예요. `tower.js`를 고칠 때마다 1씩 올렸어요(v=1 → v=9).
- 지금 파일에서는 이 줄과 언어 선택 스크립트 사이에 다른 팀원이 넣은 코드가 있어요(`train.css`, `shop.css`, `train.js`, `shop.js`). 제가 넣은 건 `tower.js` 한 줄뿐이에요.

---

## 2. 3D 장면 연결(`window.mvHook`)과 타워에 있을 때 집 그리기 멈추기

**위치:** 집 3D 장면을 만드는 함수의 끝부분이에요. `function Qf(){Cl=performance.now()+2500}` 바로 뒤, 그리고 `return{twinkle:Qf,...}` 바로 앞이에요. 한국어판(6593번 줄)과 영어판(6622번 줄)에 똑같이 들어가 있어요.

**바꾸기 전**

```js
function Qf(){Cl=performance.now()+2500}return{twinkle:Qf,draw:zf,pickAt:Gf,reset:Ff,turn:Nf,zoomBy:Of,mark:kf,clearActors:Bf,backdrop:Hf,get angle(){return Sn}}}
```

**바꾼 뒤** (제가 넣은 부분만)

```js
function Qf(){Cl=performance.now()+2500}try{window.mvHook&&window.mvHook({R:R,scene:b,cam:D,room:L,House:House,me:()=>K,mp:()=>MP,who:(pe,lk)=>{try{return ir({slot:mpSlot(pe),look:lk})}catch(_w){return""}},cake:Tf,walk:sh,T:{Mesh:Ht,Box:Ci,Mat:Qs,Basic:Ii,Group:kn,Scene:Fr,Cam:zt,Color:et,V3:Q,Cyl:Hs,Sph:ts,Dir:Yr,Hemi:Qr,Point:Vr,Plane:es,Tex:Or,Ray:Wr,Fog:Ur,SRGB:tn}})}catch(_e){console.warn(_e)}return{twinkle:Qf,draw:(c,v,w)=>{window.mvTowerOn||zf(c,v,w)},pickAt:Gf,reset:Ff,turn:Nf,zoomBy:Of,mark:kf,clearActors:Bf,backdrop:Hf,get angle(){return Sn}}}
```

바뀐 곳은 두 군데예요.

1. **`try{window.mvHook&&window.mvHook({...})}catch(_e){console.warn(_e)}`를 새로 넣었어요.** 집 장면이 만들어질 때 `tower.js`에 필요한 재료를 넘겨줘요. `tower.js`가 없으면 아무 일도 하지 않고, 오류가 나도 게임은 멈추지 않아요.

   | 이름 | 넘겨주는 것 | `tower.js`에서 쓰는 곳 |
   |---|---|---|
   | `R` | 3D 렌더러 | 타워 화면 그리기, 정상 기념사진 찍기 |
   | `scene:b`, `cam:D`, `room:L`, `House` | 집 장면, 카메라, 방, 집 정보 | 거실에 타워 문 세우기, 집 안 점프 |
   | `me:()=>K` | 내 캐릭터 상태(위치, 층, 모양) | 문 앞까지 걷기, 내 케이크 모양 |
   | `mp:()=>MP` | 멀티플레이 방 | 타워 안 다른 사람 보이기, 충돌, 실시간 순위 |
   | `who` | 이름표 함수(`ir`) | 타워 안 이름표 |
   | `cake:Tf` | 케이크 모델 만드는 함수 | 타워 안 내 케이크와 친구 케이크 |
   | `walk:sh` | 캐릭터를 특정 위치로 걷게 하는 함수 | 문을 누르면 문 앞까지 걸어가기 |
   | `T:{...}` | three.js 도구(Mesh, Group 등)의 압축된 이름 | 타워 블록·구름·바다 등 만들기 |

2. **`draw:zf`를 `draw:(c,v,w)=>{window.mvTowerOn||zf(c,v,w)}`로 바꿨어요.** 타워에 들어가 있는 동안(`window.mvTowerOn`이 `true`)에는 집 화면을 그리지 않아요. 같은 화면에 집과 타워를 동시에 그리지 않게 하려는 거예요.

- 처음 연결할 때는 `mp`와 `who` 없이 넣었고, 타워 멀티플레이를 만들 때 `me:()=>K,` 뒤에 `mp:()=>MP,who:(...)=>{...},`를 추가했어요. 위 코드는 최종 모습이에요.
- 지금 파일에서는 제가 넣은 `try{window.mvHook...}` 와 `return{...}` 사이에 다른 팀원이 넣은 `try{window.mvTrainKit&&window.mvTrainKit({...})}catch(_t){console.warn(_t)}`가 있어요. 그 부분은 제가 고친 게 아니에요.

---

## 3. 이름표에 직접 입력한 닉네임 보여 주기(`ir` 함수)

`tower.js`는 케이크 꾸미기 화면에 닉네임 칸을 붙이고, `window.mvNick(slot)`으로 각 사람의 닉네임을 알려 줘요. 게임의 이름표 함수 `ir`이 닉네임을 먼저 쓰고, 닉네임이 없으면 원래처럼 "딸기 123호"를 쓰게 바꿨어요.

### 한국어판 — 6593번 줄

**바꾸기 전**

```js
ir=i=>i?i.slot===0?"이장님":i.slot===K.slot?"나":gl[i.look[2]]+" "+i.slot+"호":"친구"
```

**바꾼 뒤**

```js
ir=i=>i?i.slot===0?"이장님":i.slot===K.slot?"나":(window.mvNick&&window.mvNick(i.slot)||gl[i.look[2]]+" "+i.slot+"호"):"친구"
```

### 영어판 — 6622번 줄

**바꾸기 전**

```js
ir=i=>i?i.slot===0?"Village Chief":i.slot===K.slot?"Me":gl[i.look[2]]+" #"+i.slot:"Friend"
```

**바꾼 뒤**

```js
ir=i=>i?i.slot===0?"Village Chief":i.slot===K.slot?"Me":(window.mvNick&&window.mvNick(i.slot)||gl[i.look[2]]+" #"+i.slot):"Friend"
```

- 내 이름표는 지금처럼 "나"("Me")로 보여요.
- `tower.js`가 없으면 `window.mvNick`이 없어서 원래 이름표 그대로 나와요.

---

## 4. (`index.html` 밖) 아티팩트의 파일 다운로드 기능 켜기

`index.html` 코드는 아니지만 같이 알아 두면 좋은 설정이에요.

- 왁뿌 타워 정상 기념사진의 [기념사진 다운로드] 버튼이 claude.ai 아티팩트 안에서 동작하도록, 아티팩트 설정에서 `downloads` 기능을 켰어요.
- `tower.js`는 `window.claude.use("downloads")`로 저장 기능을 불러와요. 이 기능이 없는 곳(예: Cloudflare에 올린 일반 웹페이지)에서는 버튼을 누르면 "사진을 길게 누르거나 우클릭해서 '이미지 저장'으로 받아 줘"라는 안내가 나와요.

---

## 참고: 여기 넣지 않은 다른 수정

같은 `index.html`에서 `tower.js`와 상관없이 고친 부분도 있어요. 이번 정리에는 넣지 않았어요.

- 2층 DJ 부스 안내 배너
- 2층 음악 목록에 Peggy Gou 곡(`audio/cercle.mp3`) 추가
