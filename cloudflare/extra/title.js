/* 메리빌리지 칭호 배지
   초대장의 '메리빌리지 입장하기' 버튼은 게임 주소 끝에 뽑은 칭호를 붙여서 열어요.
     예) https://merry-village.merry-village.workers.dev#mvtitle=[레어] 디스코볼 아래서 토핑 흔든 치즈맛 케이크
   이 파일은 그 칭호를 읽어서 게임 화면 위쪽에 배지로 띄워요.
   - 한 번 받은 칭호는 이 브라우저에 저장돼서, 다음에 그냥 들어와도 계속 보여요.
   - 칭호 없이 들어오면 배지를 띄우지 않아요(게임에는 아무 영향 없음).
   - 게임 코드에서 칭호가 필요하면 window.MV_TITLE 로 읽을 수 있어요. */
(function () {
  var KEY = "mv_title";
  var title = null;

  try {
    var m = location.hash.match(/mvtitle=([^&]+)/);
    if (m) {
      title = decodeURIComponent(m[1]).replace(/[\u0000-\u001f<>]/g, "").slice(0, 60);
      localStorage.setItem(KEY, title);
      /* 주소창을 깔끔하게: 칭호 부분만 지우고 나머지 주소는 그대로 */
      var rest = location.hash.replace(/&?mvtitle=[^&]*/, "").replace(/^#&?/, "#");
      history.replaceState(null, "", location.pathname + location.search + (rest === "#" ? "" : rest));
    } else {
      title = localStorage.getItem(KEY);
    }
  } catch (e) {}

  window.MV_TITLE = title || null;
  if (!title) return;

  var css =
    "#mvTitle{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:99999;display:flex;align-items:center;gap:6px;max-width:92vw;padding:6px 10px;border-radius:16px;background:rgba(20,26,68,.9);color:#ffe7a8;border:2px solid #f2c14e;font:700 13px/1.3 sans-serif;box-shadow:0 4px 10px rgba(0,0,0,.35);transition:opacity .2s;animation:mvPop .45s}" +
    "#mvTitle .t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}" +
    "#mvTitle button{border:0;background:transparent;color:#cfd3f0;font:700 13px sans-serif;cursor:pointer;padding:2px 4px}" +
    "@keyframes mvPop{50%{transform:translateX(-50%) scale(1.12)}}" +
    /* 게임 안에서는 위쪽 버튼(방 이름·공유 등)을 가리지 않도록 아래 버튼 줄 바로 위로 내려요.
       z-index도 낮춰서 채팅·상점·왁뿌 타워 같은 창이 열리면 그 아래로 들어가요. */
    "#mvTitle.ingame{top:auto;z-index:9;max-width:calc(100vw - 140px);font-size:12px;padding:4px 8px}";

  function mount() {
    if (document.getElementById("mvTitle")) return;
    var st = document.createElement("style");
    st.textContent = css;
    document.head.appendChild(st);

    var box = document.createElement("div");
    box.id = "mvTitle";
    var t = document.createElement("span");
    t.className = "t";
    t.textContent = "🎖️ " + title;            /* textContent: 칭호 글자를 그대로 표시(코드로 실행 안 됨) */
    t.title = "눌러서 흐리게";
    t.onclick = function () { box.style.opacity = box.style.opacity === "0.35" ? "" : "0.35"; };
    var x = document.createElement("button");
    x.textContent = "✕";
    x.setAttribute("aria-label", "칭호 배지 숨기기");
    x.onclick = function () { box.remove(); };
    box.appendChild(t);
    box.appendChild(x);
    document.body.appendChild(box);
    place();
    setInterval(place, 400);
  }

  /* 게임 화면 아래쪽 버튼 줄(#dock)이 보이면 게임 중으로 보고 배지 위치를 옮겨요. */
  function place() {
    var box = document.getElementById("mvTitle");
    if (!box) return;
    var dock = document.getElementById("dock");
    var r = dock && dock.getBoundingClientRect();
    var on = !!(r && r.height > 0 && r.top < innerHeight && dock.offsetParent);
    box.classList.toggle("ingame", on);
    box.style.bottom = on ? Math.round(innerHeight - r.top + 8) + "px" : "";
    /* 말하기 창이 열려 있으면 그 바로 아래에 겹치니 잠깐 숨겨요. */
    var chat = document.getElementById("chat");
    box.style.visibility = on && chat && getComputedStyle(chat).display !== "none" ? "hidden" : "";
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
