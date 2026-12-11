// 메인 강제 투표 팝업. 닫기 없음, 끝까지 답하면 이 브라우저에는 다시 안 뜸.
// 달력의 ←→ 키 처리보다 먼저 받아야 해서 다른 스크립트보다 먼저 불러온다.
// 답은 구글 설문지 "일진록 투표"로 보낸다. 설문지의 질문·보기를 고치면 아래 Q도 똑같이 고쳐야 한다(글자가 다르면 거절됨).
(() => {
  const KEY = "ilJinVote";
  try { if (localStorage.getItem(KEY)) return; } catch (e) {}

  const FORM = "https://docs.google.com/forms/d/e/1FAIpQLScLt4M2ZcoPjiKAPziR_PG7r5-TsSVRs_yNDY1RADAb7OBI0w/formResponse";
  const OPINION = 702335800, PHOTO_NO = 1422780554;  // 설문지의 주관식·사진 번호 질문
  const UPLOAD = "https://script.google.com/macros/s/AKfycbw8r7xwUVIwiBjfnxI8sscqdtFcGRe3v7XYx6VdkXBuC60BdeOsaOHxC5bEIaPuC2bz/exec";  // 사진을 구글 드라이브에 저장하는 Apps Script
  const MAX = 3;
  const Q = [
    { id: 916383533, t: "일진록을 얼마나 자주 보시나요?", a: ["거의 매일", "일주일에 한두 번", "가끔 생각날 때", "오늘 처음 왔어요"] },
    { id: 1426231782, t: "일진록이 앱으로 나오면 쓰시겠어요?", a: ["꼭 써볼거예요", "웹사이트로 충분해요", "관심없어요"] },
    { id: 1352948394, t: "가장 필요한 기능 하나를 골라 주세요. <span class=\"name\">(앱 사용 시)</span>", a: ["매일 아침 일진 알림", "좋은 날 미리 알림", "홈 화면(잠금화면)에 주간 위젯 만들기", "내 사주 저장", "날짜별 메모·일정", "지금도 충분해요"] },
  ];

  // 설문지에는 예전 이름으로 남아 있어, 보낼 때만 그 이름으로 바꾼다(설문지에 없는 보기는 응답째 거절됨)
  const SENT = { "홈 화면(잠금화면)에 주간 위젯 만들기": "홈 화면(잠금화면)에 주간 바로보기 만들기" };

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
.vote .opts { display: grid; gap: 8px; margin-top: 24px; }
.vote .opts button { min-height: 46px; padding: 8px 10px; word-break: keep-all; border: 1px solid var(--line); border-radius: 11px; background: var(--bg); color: var(--fg); }
.vote .opts button.on { border-color: var(--accent); color: var(--accent); font-weight: 700; }
@media (hover: hover) { .vote .opts button:hover { border-color: var(--accent); } }
.vote textarea { display: block; width: 100%; height: 130px; margin-top: 20px; padding: 12px; border: 1px solid var(--line); border-radius: 11px; background: var(--bg); color: var(--fg); font: inherit; line-height: 1.5; resize: none; }
.vote textarea:focus { outline: none; border-color: var(--accent); }
.vote .pics { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
.vote .pic { position: relative; width: 72px; height: 72px; }
.vote .pic img { width: 100%; height: 100%; object-fit: cover; border-radius: 11px; display: block; }
.vote .pic button { position: absolute; top: -8px; right: -8px; width: 32px; height: 32px; padding: 0; border: 1px solid var(--line); border-radius: 50%; background: var(--bg); color: var(--fg); line-height: 1; }
.vote .add { display: grid; place-items: center; flex: 1 1 72px; min-height: 48px; border: 1px solid var(--line); border-radius: 11px; color: var(--muted); font-size: 15px; cursor: pointer; }
.vote .add:focus-within { outline: 2px solid var(--accent); outline-offset: 2px; }
.vote .add input { position: absolute; width: 1px; height: 1px; opacity: 0; }
.vote .msg { margin: 8px 0 0; font-size: 14px; line-height: 1.4; color: var(--muted); }
.vote .msg:empty { display: none; }
.vote .form .go { margin-top: 20px; }
.vote .go:disabled { opacity: .5; cursor: default; }
.vote .back { min-height: 44px; margin: 12px 0 -14px; padding: 0 16px; border: 0; background: none; color: var(--muted); font-size: 14px; }
`;
  document.head.append(css);

  const d = document.createElement("dialog");
  d.className = "vote";
  d.setAttribute("aria-labelledby", "voteT");
  document.body.append(d);

  const ans = [];
  let done = false, busy = false, sent = false, opinion = "", no = "";
  const pics = [];  // 줄인 JPEG data URL

  const draw = (html) => { d.innerHTML = html; d.scrollTop = 0; d.querySelector("h2").focus(); };
  const title = (t) => '<h2 id="voteT" tabindex="-1">' + t + "</h2>";

  function ask(q) {
    draw('<p class="n">' + (q + 1) + " / " + (Q.length + 1) + "</p>" + title(Q[q].t) +
      '<div class="opts">' + Q[q].a.map((t, i) => '<button type="button"' + (ans[q] === i ? ' class="on" aria-pressed="true"' : "") + ">" + t + "</button>").join("") + "</div>" +
      (q ? '<button type="button" class="back">이전</button>' : ""));
    const opts = [...d.querySelectorAll(".opts button")];
    opts.forEach((b, i) => b.addEventListener("click", () => {
      if (busy) return;
      busy = true;
      ans[q] = i;
      ans.length = q + 1;  // 앞 답을 바꾸면 뒤 답은 버림
      opts.forEach((o) => o.classList.toggle("on", o === b));
      setTimeout(() => { busy = false; if (q === Q.length - 1) askMore(); else ask(q + 1); }, 220);  // 고른 답이 보이게 잠깐 멈춤
    }));
    if (q) d.querySelector(".back").addEventListener("click", () => { if (!busy) ask(q - 1); });
  }

  // 긴 변 1600px JPEG로 줄인다. 다시 그리면서 사진 속 위치 정보도 지워진다
  async function shrink(file) {
    const b = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(b.width, b.height));
    const c = document.createElement("canvas");
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);  // 투명한 PNG가 검게 되지 않게
    x.drawImage(b, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.8);
  }

  function askMore() {
    draw('<p class="n">' + (Q.length + 1) + " / " + (Q.length + 1) + "</p>" + title("더 필요한 기능이 있나요?") +
      '<p class="sub">없으면 비워 두고 완료를 눌러 주세요.</p><div class="form">' +
      '<textarea maxlength="1000" aria-labelledby="voteT" placeholder="자유롭게 적어 주세요."></textarea>' +
      '<div class="pics"></div><p class="msg" role="status"></p>' +
      '<button type="button" class="go">완료</button></div><button type="button" class="back">이전</button>');
    const text = d.querySelector("textarea"), box = d.querySelector(".pics"), msg = d.querySelector(".msg"), go = d.querySelector(".go");
    text.value = opinion;
    text.addEventListener("input", () => { opinion = text.value; });
    const drawPics = () => {
      box.innerHTML = pics.map((u, i) => '<div class="pic"><img src="' + u + '" alt="첨부한 사진 ' + (i + 1) + '"><button type="button" aria-label="사진 ' + (i + 1) + ' 빼기">×</button></div>').join("") +
        (pics.length < MAX ? '<label class="add">사진 첨부 ' + pics.length + " / " + MAX + '<input type="file" accept="image/*" multiple></label>' : "");
      box.querySelectorAll(".pic button").forEach((b, i) => b.addEventListener("click", () => { if (busy) return; pics.splice(i, 1); drawPics(); }));
      box.querySelector("input")?.addEventListener("change", async (e) => {
        if (busy) return;
        const files = [...e.target.files];
        busy = go.disabled = true;
        msg.textContent = files.length > MAX - pics.length ? "사진은 " + MAX + "장까지 첨부할 수 있어요." : "";
        for (const f of files.slice(0, MAX - pics.length)) {
          try { pics.push(await shrink(f)); } catch (err) { msg.textContent = "열 수 없는 사진은 빼고 첨부했어요."; }
        }
        busy = go.disabled = false;
        drawPics();
      });
    };
    drawPics();
    d.querySelector(".back").addEventListener("click", () => { if (!busy) ask(Q.length - 1); });
    go.addEventListener("click", async () => {
      if (busy) return;
      busy = go.disabled = text.disabled = true;
      if (pics.length) { no = Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, "0"); msg.textContent = "사진을 보내는 중이에요."; }
      send();
      const ok = !pics.length || await upload();
      busy = false;
      finish(ok);
    });
  }

  const test = location.hostname === "localhost";  // PC 미리보기의 답은 집계에 섞이지 않게 보내지 않음
  function send() {
    if (sent) return;
    sent = true;
    try { localStorage.setItem(KEY, "1"); } catch (e) {}
    if (test) return;
    const body = new URLSearchParams(Q.map((x, q) => ["entry." + x.id, SENT[x.a[ans[q]]] || x.a[ans[q]]]));
    if (opinion.trim()) body.set("entry." + OPINION, opinion.trim());
    if (no) body.set("entry." + PHOTO_NO, no);
    // 전송에 실패해도 달력은 열어 준다
    fetch(FORM, { method: "POST", mode: "no-cors", keepalive: true, body }).catch(() => {});
  }
  async function upload() {
    if (test) return true;
    try {
      const r = await Promise.all(pics.map((u, i) => fetch(UPLOAD, {
        method: "POST", signal: AbortSignal.timeout(30000), body: JSON.stringify({ id: no, n: i + 1, data: u.split(",")[1] }),
      }).then((x) => x.json())));
      return r.every((x) => x.ok);
    } catch (e) { return false; }
  }
  // 마지막 화면에서 창을 닫아도 앞에서 고른 답은 보낸다
  window.addEventListener("pagehide", () => { if (ans.length === Q.length) send(); });

  function finish(ok) {
    done = true;
    draw(title("소중한 의견 감사합니다.") + (ok ? "" : '<p class="sub">투표는 전송했지만 사진은 보내지 못했어요.</p>') + '<button type="button" class="go">달력 보러 가기</button>');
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
  d.addEventListener("touchmove", (e) => { if (e.target.tagName !== "TEXTAREA" && d.scrollHeight <= d.clientHeight) e.preventDefault(); }, { passive: false });
  // 팝업이 떠 있는 동안 ←→ 키가 뒤의 달력을 넘기지 않게
  window.addEventListener("keydown", (e) => { if (d.isConnected && (e.key === "ArrowLeft" || e.key === "ArrowRight")) e.stopImmediatePropagation(); }, true);

  document.documentElement.classList.add("voting");
  d.showModal();
  draw(title('<span class="name">일진록,</span> 잘 사용하고 계신가요?') + '<p class="sub">편의성 개선을 위해<br>투표 한 번 부탁드려요.</p><button type="button" class="go">투표 바로가기</button>');
  d.querySelector(".go").addEventListener("click", () => ask(0));
})();
