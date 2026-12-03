/* 좋은 날 달력 화면. 일진 달력 코드는 건드리지 않고, 모드에 따라 #app 에 .good 를 붙여 보이기만 바꾼다. */
(() => {
  const $ = (id) => document.getElementById(id);
  const app = $("app"), box = $("good"), btnI = $("modeIlj"), btnG = $("modeGood");
  const EL_B = [4,2,0,0,2,1,1,2,3,3,2,4];
  const ICONS = ['M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 11a2.5 2.5 0 1 0 0-5M18 20c0-2.6-1.2-4.6-3-5.5',
    'M9 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM15 19a5 5 0 1 0 0-10 5 5 0 0 0 0 10z', 'M4 11l8-6 8 6M6 10v9h12v-9M10 19v-5h4v5', 'M4 9l1.5-5h13L20 9M4 9h16v2a3 3 0 0 1-5.3 1.9A3 3 0 0 1 12 14a3 3 0 0 1-2.7-1.1A3 3 0 0 1 4 11zM5 13v7h14v-7',
    'M4 8h13l-3-3M20 16H7l3 3', 'M3 13l8-2 4-7 2 1-2 6 5 1 1 2-6 1-3 6-2-1 1-5-7 1z', 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10zM9 11h6M12 8v6'];
  const pad = (x) => String(x).padStart(2, "0");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let G = null, loading = null;
  const S = { y: 0, m: 0, sel: 0, today: -1, use: -1, lun: true, clamped: false };

  const hanja = () => { try { return !!JSON.parse(localStorage.getItem("ilJinCalendar") || "{}").hanja; } catch (e) { return false; } };
  const kstToday = () => { const k = new Date(Date.now() + 9 * 3600e3); return G.nOf(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()); };
  const inRange = (n) => n >= 0 && n < G.N;

  function setYM(y, m, keepDay) {
    if (y < G.y0 || y > G.y1) return;
    const f = G.nOf(y, m, 1), l = G.nOf(y, m + 1, 0);
    S.y = y; S.m = m;
    S.sel = S.today >= f && S.today <= l ? S.today : Math.min(f + (keepDay || 1) - 1, l);
    render();
  }
  const step = (d) => { const t = S.m + d; setYM(S.y + Math.floor(t / 12), (t % 12 + 12) % 12, G.dateOf(S.sel).getUTCDate()); };

  function render() {
    const { DATA, H, Hk, B, Bk, W, USES, HDN, TERMS, SIGN, ECL, PLN, SAL, SALK, LUN, MP, YP, TERM, MOON, EC, HOL, RXME, judge, dateOf, nOf, fmt, gzs } = G;
    const y0 = S.y, mo0 = S.m, U = S.use, han = hanja();
    const days = new Date(Date.UTC(y0, mo0 + 1, 0)).getUTCDate(), first = new Date(Date.UTC(y0, mo0, 1)).getUTCDay(), nF = nOf(y0, mo0, 1), nL = nF + days - 1;
    const total = Math.ceil((first + days) / 7) * 7, sn = S.sel;
    const KO = (i) => Hk[i % 10] + Bk[i % 12] + "(" + H[i % 10] + B[i % 12] + ")";
    const chip = (i, cls) => '<span class="chip ' + cls + " e" + ((i % 10) >> 1) + '">' + (han ? H[i % 10] : Hk[i % 10]) + '</span><span class="chip ' + cls + " e" + EL_B[i % 12] + '">' + (han ? B[i % 12] : Bk[i % 12]) + "</span>";
    const gradeOf = (r) => U < 0 ? r.grade : (r.uses[U] === "g" ? "G" : r.uses[U] === "b" ? "B" : "N");

    // 용도
    $("gUseHint").textContent = U < 0 ? "하루 전체 기준으로 길한 날과 주의할 날을 보여 줍니다" : USES[U] + "에 좋은 날은 초록, 피하면 좋은 날은 분홍으로 표시합니다";
    $("gUses").innerHTML = ["전체"].concat(USES).map((t, k) =>
      '<button type="button" class="gd-use" data-use="' + (k - 1) + '" aria-pressed="' + (U === k - 1) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICONS[k] + '"/></svg><span>' + t + "</span></button>").join("");

    // 월 이동
    $("gSelY").value = String(y0); $("gSelM").value = String(mo0);
    $("gPrevLbl").textContent = (mo0 === 0 ? 12 : mo0) + "월"; $("gNextLbl").textContent = (mo0 === 11 ? 1 : mo0 + 2) + "월";
    $("gPrev").disabled = y0 === G.y0 && mo0 === 0; $("gNext").disabled = y0 === G.y1 && mo0 === 11;

    // 날짜 칸
    const sum = { g: 0, n: 0, b: 0, moons: [], sky: [] }, marks = [], cells = [];
    for (let i = 0; i < total; i++) {
      const d = i - first + 1;
      if (d < 1 || d > days) { cells.push('<span class="cell" aria-hidden="true"></span>'); continue; }
      const n = nF + d - 1, r = judge(n), g = gradeOf(r), lu = LUN[n], wd = (first + d - 1) % 7, hol = HOL[n], tm = TERM[n], mn = MOON[n], ec = EC[n];
      if (g === "G") sum.g++; else if (g === "B") sum.b++; else sum.n++;
      // 칸 우측 하단: 손 없는 날(윗줄) + 공휴일. 신살·일식은 아래 패널. 공휴일은 좁은 칸에서 낱말 단위로 줄바꿈되게 띄어 씀
      const son = lu[1] % 10 % 9 === 0;  // 음력 9·10·19·20·29·30일
      const ht = hol ? hol.replace("부처님오신날", "부처님 오신날").replace("대체공휴일", "대체 공휴일").replace("지방선거", "지방 선거").replace("·", "· ") : "";
      if (mn) sum.moons.push((mn[1] === 0 ? "● 신월 " : "○ 만월 ") + fmt(n) + " " + mn[3] + " · " + SIGN[mn[2]]);
      if (ec) { sum.sky.push(ECL[ec[1]] + " " + fmt(n) + " " + ec[2] + (ec[1] === "LN" && ec[3] < 0.2 ? " (거의 안 보임)" : "")); marks.push(ECL[ec[1]] + " " + (mo0 + 1) + "/" + d); }
      const mo = ec ? (ec[1][0] === "S" ? "●" : "○") : mn ? (mn[1] === 0 ? "●" : "○") : "";
      const cls = "gd-day" + (g === "N" ? "" : " gd-" + g) + (sn === n ? " gd-sel" : "") + (S.today === n ? " gd-today" : "") + ((wd === 0 || hol) ? " gd-sun" : "");
      const label = (mo0 + 1) + "월 " + d + "일 " + gzs(r.g, false) + "일 " + (g === "G" ? "길한 날" : g === "B" ? "주의할 날" : "평범한 날") + (hol ? ", " + hol : "");
      cells.push('<button type="button" class="' + cls + '" data-n="' + n + '" aria-pressed="' + (sn === n) + '" aria-label="' + esc(label) + '"><span class="gd-in"><span class="gd-l"><span class="gd-t2"><span class="gd-dn">' + d + "</span>" +
        (tm ? '<i class="tm ' + (tm[1] % 2 ? "gi" : "") + '" aria-hidden="true"></i>' : "") + "</span>" +
        (S.lun ? '<span class="gd-lu"><span>' + (lu[2] ? "윤" : "음") + "</span><span>" + lu[0] + "</span><span>" + lu[1] + "</span></span>" : "") + "</span>" +
        '<span class="gd-r">' + (g === "N" ? "" : '<span class="gd-gb gd-gb' + g + '">' + (g === "G" ? "길" : "주의") + "</span>") +
        (mo ? '<span class="gd-mo' + (ec && ec[1] === "LN" ? " faint" : "") + '" aria-hidden="true">' + mo + "</span>" : "") + "</span></span>" +
        ((son || ht) ? '<span class="gd-nt">' + (son ? '<span class="gd-son">손없는날</span>' : "") + (ht ? '<span class="gd-hol">' + esc(ht) + "</span>" : "") + "</span>" : "") + (RXME[n] ? '<span class="gd-rx"></span>' : "") + "</button>");
    }
    $("gGrid").innerHTML = cells.join("");
    Object.keys(PLN).forEach((k) => DATA.R[k].forEach((x) => { if (x[1] >= nF && x[0] <= nL) { sum.sky.unshift(PLN[k] + " 역행 " + fmt(x[0]) + " ~ " + fmt(x[1]) + " (" + SIGN[x[2]] + (x[2] !== x[3] ? "→" + SIGN[x[3]] : "") + ")"); if (k === "me") marks.push("수성 역행"); } }));
    if (!sum.sky.length) sum.sky.push("이달에는 없습니다.");

    // 월 정보 줄
    const mid = nF + 14;
    $("gInfo").innerHTML = (S.clamped ? '<span class="gd-warn">좋은 날 달력은 ' + G.y0 + "~" + G.y1 + "년만 제공합니다.</span>" : "") +
      "<span>" + KO(MP[mid]) + "월 · " + KO(YP[mid]) + "년 · 길 " + sum.g + " · 주의 " + sum.b + "</span>" + marks.slice(0, 3).map((t) => "<mark>" + esc(t) + "</mark>").join("");

    // 선택 날짜
    const r = judge(sn), g = gradeOf(r), lu = LUN[sn], sd = dateOf(sn);
    // 달력 아래 범례: 선택한 날에 해당하는 항목만 굵게·밑줄
    const ecS = EC[sn], mnS = MOON[sn], phase = ecS ? (ecS[1][0] === "S" ? 0 : 1) : mnS ? mnS[1] : -1;
    const keyOn = { G: g === "G", B: g === "B", N: g === "N", new: phase === 0, full: phase === 1, rx: !!RXME[sn], son: lu[1] % 10 % 9 === 0 };
    document.querySelectorAll("#good .gd-keys li[data-k]").forEach((li) => li.classList.toggle("on", !!keyOn[li.dataset.k]));
    let reason = "12건제 " + r.jc + " · " + (r.isHd ? "황도 " : "흑도 ") + HDN[r.hd];
    if (r.f.wolpa || r.f.bokdan) reason += " · " + [r.f.wolpa ? "월파일" : "", r.f.bokdan ? "복단일" : ""].filter(Boolean).join("·");
    else if (r.grade === "G") reason += " · 강한 흉살 없음";
    else if (r.f.daegongmang) reason += " · 대공망(중립)";
    else if ((r.f.cheongang || r.f.wolgi) && !r.isHd) reason += " · 약한 흉살";
    const notes = SALK.filter((k) => r.f[k]).map((k) => [SAL[k][0] + ((k === "cheongang" || k === "wolgi") && r.isHd ? "(황도로 제화)" : ""), SAL[k][1]]);
    if (TERM[sn]) notes.push([TERMS[TERM[sn][1]] + " " + TERM[sn][2], TERM[sn][1] % 2 === 0 ? "이 시각부터 월주가 바뀝니다." : "중기(태양 별자리가 바뀌는 시각)"]);
    if (EC[sn]) notes.push([ECL[EC[sn][1]] + " " + EC[sn][2], EC[sn][1] === "LN" ? "반영 식분 " + EC[sn][3] + (EC[sn][3] < 0.2 ? ", 맨눈으로 거의 안 보임" : "") : "최대식 시각(한국 시간)"]);
    else if (MOON[sn]) notes.push([(MOON[sn][1] === 0 ? "신월 " : "만월 ") + MOON[sn][3], SIGN[MOON[sn][2]]]);
    Object.keys(PLN).forEach((k) => DATA.R[k].forEach((x) => { if (sn >= x[0] && sn <= x[1]) notes.push([PLN[k] + " 역행 중", fmt(x[0]) + " " + x[4] + " ~ " + fmt(x[1]) + " " + x[5]]); }));
    const sub = KO(r.g) + "일 · 음력 " + (lu[2] ? "윤" : "") + lu[0] + "월 " + lu[1] + "일" + (lu[1] % 10 % 9 === 0 ? " · 손 없는 날" : "") + (HOL[sn] ? " · " + HOL[sn] : "");
    const status = (U >= 0 ? USES[U] + " " : "") + (g === "G" ? "길한 날" : g === "B" ? "주의할 날" : "평범한 날");
    const tiles = USES.map((u, k) => { const v = r.uses[k]; return '<div class="gd-tile ' + (v === "g" ? "gd-tG" : v === "b" ? "gd-tB" : "gd-tN") + (k === U ? " cur" : "") + '"><span>' + u + "</span><small>" + (v === "g" ? "길" : v === "b" ? "주의" : "보통") + "</small></div>"; }).join("");
    const pill = (k, i) => '<div class="gd-pg"><span class="lab">' + k + "</span>" + chip(i, "gd-chip") + "</div>";
    $("gPanel").innerHTML =
      '<div class="selrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 12l3 3 5-6"/></svg><span>선택 날짜</span><mark>' +
      sd.getUTCFullYear() + "/" + pad(sd.getUTCMonth() + 1) + "/" + pad(sd.getUTCDate()) + " " + W[sd.getUTCDay()] + "</mark></div>" +
      '<p class="sub">' + esc(sub) + "</p>" +
      '<div class="gd-judge"><span class="gd-status gd-s' + g + '">' + esc(status) + '</span><span class="gd-reason">' + esc(reason) + "</span></div>" +
      '<div class="gd-u7">' + tiles + "</div>" +
      '<div class="gd-pills">' + pill("일주", r.g) + pill("월주", MP[sn]) + pill("연주", YP[sn]) + "</div>" +
      (notes.length ? '<ul class="notes">' + notes.map((x) => "<li><b>" + esc(x[0]) + "</b> · " + esc(x[1]) + "</li>").join("") + "</ul>" : "");

    // 월 요약
    const zq = DATA.T.filter((t) => t[1] % 2 === 1), prevZ = zq.filter((t) => t[0] < nF).pop(), inZ = zq.filter((t) => t[0] >= nF && t[0] <= nL);
    const zSign = (t) => SIGN[(Math.floor((t[1] - 1) / 2) + 10) % 12];
    const sun = (prevZ ? zSign(prevZ) : "") + inZ.map((t) => " → " + fmt(t[0]) + " " + zSign(t)).join("");
    const bx = (t, rows) => '<div class="gd-box"><b>' + t + "</b>" + rows.map((x) => "<div>" + esc(x) + "</div>").join("") + "</div>";
    $("gSum").innerHTML = "<h2>" + (mo0 + 1) + "월 요약" + (U >= 0 ? " · " + USES[U] + " 기준" : "") + '</h2><div class="gd-boxes">' +
      bx("날짜 구분", ["길 " + sum.g + "일 · 평범 " + sum.n + "일 · 주의 " + sum.b + "일"]) + bx("태양 별자리", [sun]) +
      bx("달", sum.moons.length ? sum.moons : ["이달에는 없습니다."]) + bx("행성 역행 · 일식 · 월식", sum.sky) + "</div>";

    // 이어지는 날
    const ev = [];
    for (let n = sn; n < Math.min(sn + 400, G.N) && ev.length < 6; n++) {
      if (HOL[n] && !(n > sn && HOL[n - 1] === HOL[n])) ev.push({ n, t: HOL[n], ic: "icH" });
      if (TERM[n]) ev.push({ n, t: TERMS[TERM[n][1]], ic: "tm " + (TERM[n][1] % 2 ? "gi" : ""), x: TERM[n][2] });
      if (EC[n]) ev.push({ n, t: ECL[EC[n][1]], ic: "icE", x: EC[n][2] });
      else if (MOON[n]) ev.push({ n, t: (MOON[n][1] === 0 ? "신월 · " : "만월 · ") + SIGN[MOON[n][2]], ic: MOON[n][1] === 0 ? "icM" : "icF", x: MOON[n][3] });
      Object.keys(PLN).forEach((k) => DATA.R[k].forEach((x) => { if (x[0] === n) ev.push({ n, t: PLN[k] + " 역행 시작", ic: "icR", x: x[4] }); if (x[1] === n) ev.push({ n, t: PLN[k] + " 순행 전환", ic: "icR", x: x[5] }); }));
    }
    $("gUp").innerHTML = '<h2>이어지는 날</h2><ul class="gd-ev">' + ev.slice(0, 6).map((e) =>
      '<li><i class="ic ' + e.ic + '" aria-hidden="true"></i><b>' + esc(e.t) + "</b><time>" + dateOf(e.n).getUTCFullYear() + ". " + fmt(e.n) + (e.x ? " " + e.x : "") + "</time></li>").join("") + "</ul>";

    $("gLun").setAttribute("aria-pressed", String(S.lun));
  }

  // 처음 열 때: 일진 달력에서 보던 날짜(범위 밖이면 오늘 → 가장 가까운 끝)로 시작
  function start() {
    S.today = kstToday();
    const v = ($("datePick").value || "").split("-").map(Number);
    let n = v[0] ? G.nOf(v[0], v[1] - 1, v[2]) : S.today;
    S.clamped = !inRange(n);
    if (S.clamped) n = inRange(S.today) ? S.today : n < 0 ? 0 : G.N - 1;
    const d = G.dateOf(n);
    S.y = d.getUTCFullYear(); S.m = d.getUTCMonth(); S.sel = n;
    render();
    S.clamped = false;
  }

  function load() {
    if (G) return Promise.resolve();
    if (!loading) loading = fetch("good-days.json", { cache: "no-cache" }).then((r) => r.ok ? r.json() : Promise.reject(r.status)).then((d) => {
      G = makeGood(d);
      $("gSelY").innerHTML = Array.from({ length: G.y1 - G.y0 + 1 }, (_, i) => '<option value="' + (G.y0 + i) + '">' + (G.y0 + i) + "년</option>").join("");
      $("gSelM").innerHTML = Array.from({ length: 12 }, (_, i) => '<option value="' + i + '">' + (i + 1) + "월</option>").join("");
    });
    return loading;
  }

  function setMode(good) {
    btnI.setAttribute("aria-pressed", String(!good)); btnG.setAttribute("aria-pressed", String(good));
    history.replaceState(null, "", location.pathname + location.search + (good ? "#good" : ""));
    if (!good) { app.classList.remove("good"); box.hidden = true; return; }
    load().then(() => { app.classList.add("good"); box.hidden = false; start(); })
      .catch(() => { setMode(false); alert("좋은 날 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."); });
  }

  btnI.addEventListener("click", () => setMode(false));
  btnG.addEventListener("click", () => setMode(true));
  $("gUses").addEventListener("click", (e) => { const b = e.target.closest("button[data-use]"); if (b) { S.use = +b.dataset.use; render(); } });
  $("gGrid").addEventListener("click", (e) => { const b = e.target.closest("button[data-n]"); if (b) { S.sel = +b.dataset.n; render(); } });
  $("gPrev").addEventListener("click", () => step(-1));
  $("gNext").addEventListener("click", () => step(1));
  $("gSelY").addEventListener("change", (e) => setYM(+e.target.value, S.m, G.dateOf(S.sel).getUTCDate()));
  $("gSelM").addEventListener("change", (e) => setYM(S.y, +e.target.value, G.dateOf(S.sel).getUTCDate()));
  $("gLun").addEventListener("click", () => { S.lun = !S.lun; render(); });
  // 좋은 날 모드에서는 ←→ 가 숨은 일진 달력을 넘기지 않게 먼저 받는다
  window.addEventListener("keydown", (e) => {
    if (!app.classList.contains("good")) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.stopImmediatePropagation();
    if (e.target.closest && e.target.closest("select, .ymp")) return;
    step(e.key === "ArrowLeft" ? -1 : 1);
  }, true);
  let tx = 0, ty = 0;
  $("gGrid").addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  $("gGrid").addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  if (location.hash === "#good") setMode(true);
})();
