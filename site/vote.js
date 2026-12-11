// 메인 강제 투표 팝업. 닫기 없음, 끝까지 답하면 이 브라우저에는 다시 안 뜸.
// 달력의 ←→ 키 처리보다 먼저 받아야 해서 다른 스크립트보다 먼저 불러온다.
// 답은 구글 설문지 "일진록 투표"로 보낸다. 설문지의 질문·보기를 고치면 아래 Q도 똑같이 고쳐야 한다(글자가 다르면 거절됨).
(() => {
  const KEY = "ilJinVote";
  try { if (localStorage.getItem(KEY)) return; } catch (e) {}

  const FORM = "https://docs.google.com/forms/d/e/1FAIpQLScLt4M2ZcoPjiKAPziR_PG7r5-TsSVRs_yNDY1RADAb7OBI0w/formResponse";
  const Q = [
    { id: 916383533, t: "일진록을 얼마나 자주 보시나요?", a: ["거의 매일", "일주일에 한두 번", "가끔 생각날 때", "오늘 처음 왔어요"] },
    { id: 1426231782, t: "일진록이 앱으로 나오면 쓰시겠어요?", a: ["꼭 써볼거예요", "웹사이트로 충분해요", "관심없어요"] },
    { id: 1352948394, t: "가장 필요한 기능 하나를 골라 주세요. <span class=\"name\">(앱 사용 시)</span>", a: ["매일 아침 일진 알림", "좋은 날 미리 알림", "홈 화면에서 바로 보기", "내 사주 저장", "날짜별 메모·일정", "지금도 충분해요"] },
  ];

  const css = document.createElement("style");
  css.textContent = `
html.voting { overflow: hidden; }
.vote { width: min(360px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); padding: 32px 24px 28px; border: 0; border-radius: 16px; background: var(--bg); color: var(--fg); text-align: center; overscroll-behavior: contain; }
.vote::backdrop { background: rgb(30 33 36 / .68); -webkit-backdrop-filter: grayscale(1); backdrop-filter: grayscale(1); }
.vote h2 { margin: 0; font-size: 20px; line-height: 1.45; font-weight: 700; word-break: keep-all; text-wrap: balance; outline: none; }
.vote .name { display: block; }
.vote button { font: inherit; cursor: pointer; }
.vote .go { width: 100%; min-height: 52px; margin-top: 28px; border: 0; border-radius: 11px; background: var(--accent); color: var(--bg); font-weight: 700; }
.vote .sub { margin: 12px 0 0; line-height: 1.6; color: var(--muted); }
.vote .n { margin: 0 0 8px; font-size: 14px; line-height: 1.4; color: var(--muted); }
.vote .opts { display: grid; gap: 10px; margin-top: 24px; }
.vote .opts button { min-height: 50px; padding: 8px 12px; border: 1px solid var(--line); border-radius: 11px; background: var(--bg); color: var(--fg); }
.vote .opts button.on { border-color: var(--accent); color: var(--accent); font-weight: 700; }
@media (hover: hover) { .vote .opts button:hover { border-color: var(--accent); } }
.vote .back { min-height: 44px; margin: 12px 0 -14px; padding: 0 16px; border: 0; background: none; color: var(--muted); font-size: 14px; }
`;
  document.head.append(css);

  const d = document.createElement("dialog");
  d.className = "vote";
  d.setAttribute("aria-labelledby", "voteT");
  document.body.append(d);

  const ans = [];
  let done = false, busy = false;

  const draw = (html) => { d.innerHTML = html; d.scrollTop = 0; d.querySelector("h2").focus(); };
  const title = (t) => '<h2 id="voteT" tabindex="-1">' + t + "</h2>";

  function ask(q) {
    draw('<p class="n">' + (q + 1) + " / " + Q.length + "</p>" + title(Q[q].t) +
      '<div class="opts">' + Q[q].a.map((t, i) => '<button type="button"' + (ans[q] === i ? ' class="on" aria-pressed="true"' : "") + ">" + t + "</button>").join("") + "</div>" +
      (q ? '<button type="button" class="back">이전</button>' : ""));
    const opts = [...d.querySelectorAll(".opts button")];
    opts.forEach((b, i) => b.addEventListener("click", () => {
      if (busy) return;
      busy = true;
      ans[q] = i;
      ans.length = q + 1;  // 앞 답을 바꾸면 뒤 답은 버림
      opts.forEach((o) => o.classList.toggle("on", o === b));
      setTimeout(() => { busy = false; if (q === Q.length - 1) finish(); else ask(q + 1); }, 220);  // 고른 답이 보이게 잠깐 멈춤
    }));
    if (q) d.querySelector(".back").addEventListener("click", () => { if (!busy) ask(q - 1); });
  }

  function finish() {
    done = true;
    const body = new URLSearchParams(Q.map((x, q) => ["entry." + x.id, x.a[ans[q]]]));
    // 전송에 실패해도 달력은 열어 준다. PC 미리보기(localhost)의 답은 집계에 섞이지 않게 보내지 않음
    if (location.hostname !== "localhost") fetch(FORM, { method: "POST", mode: "no-cors", keepalive: true, body }).catch(() => {});
    try { localStorage.setItem(KEY, "1"); } catch (e) {}
    draw(title("소중한 의견 감사합니다.") + '<button type="button" class="go">달력 보러 가기</button>');
    d.querySelector(".go").addEventListener("click", () => d.close());
  }

  // ESC·안드로이드 뒤로 가기로 닫혀도 투표 전이면 다시 띄운다
  d.addEventListener("cancel", (e) => { if (!done) e.preventDefault(); });
  d.addEventListener("close", () => {
    if (!done) return d.showModal();
    document.documentElement.classList.remove("voting");
    d.remove(); css.remove();
  });
  // 어두운 바탕을 밀어도 뒤 페이지가 움직이지 않게
  d.addEventListener("touchmove", (e) => { if (d.scrollHeight <= d.clientHeight) e.preventDefault(); }, { passive: false });
  // 팝업이 떠 있는 동안 ←→ 키가 뒤의 달력을 넘기지 않게
  window.addEventListener("keydown", (e) => { if (d.isConnected && (e.key === "ArrowLeft" || e.key === "ArrowRight")) e.stopImmediatePropagation(); }, true);

  document.documentElement.classList.add("voting");
  d.showModal();
  draw(title('<span class="name">일진록,</span> 잘 사용하고 계신가요?') + '<p class="sub">편의성 개선을 위해<br>투표 한 번 부탁드려요.</p><button type="button" class="go">투표 바로가기</button>');
  d.querySelector(".go").addEventListener("click", () => ask(0));
})();
