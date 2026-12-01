/* 다가오는 날 화면 (core.js, days-core.js 다음) */
(function () {
  const $ = id => document.getElementById(id);
  const WD = ["일", "월", "화", "수", "목", "금", "토"];
  const pad = n => String(n).padStart(2, "0");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  let hanja = false;                          // 달력에서 고른 한자 표시를 그대로 따른다
  try { hanja = JSON.parse(localStorage.getItem("ilJinCalendar") || "{}").hanja === true; } catch (e) {}
  const st = s => (hanja ? STEM_HJ : STEM_KO)[s], br = b => (hanja ? BR_HJ : BR_KO)[b];
  const chips = (i, cls) => '<span class="chip ' + cls + " e" + stemEl(i % 10) + '">' + st(i % 10) + '</span><span class="chip ' + cls + " e" + BR_EL[i % 12] + '">' + br(i % 12) + "</span>";
  const pName = i => STEM_KO[i % 10] + BR_KO[i % 12];

  const now = new Date();
  const todayDn = dayNum(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const nowK = Date.now() + 9 * 3600e3;       // KST 벽시계를 UTC 필드에 (core.js 규칙)
  const dday = dn => (dn === todayDn ? '<span class="dd now">오늘</span>' : '<span class="dd">D-' + (dn - todayDn) + "</span>");
  const tp = dayPillar(todayDn);
  $("todayLine").textContent = "오늘 " + now.getFullYear() + "/" + pad(now.getMonth() + 1) + "/" + pad(now.getDate()) + " " + WD[now.getDay()] + "요일 · " + pName(tp) + "일";

  /* ---------- 다음 절기 ---------- */
  const TERM_DESC = [
    "작은 추위라는 이름과 달리 한 해 중 가장 추운 무렵인 경우가 많습니다. 이날부터 축(丑)월이 시작됩니다.",
    "큰 추위라는 뜻이지만 소한보다 덜 추운 해가 많습니다. 겨울의 마지막 중기입니다.",
    "봄이 시작되는 날로, 사주에서는 이 시각부터 새해(연주)가 바뀝니다. 대문에 입춘첩을 붙이는 풍습이 있습니다.",
    "눈이 비로 바뀌고 얼음이 녹기 시작한다는 무렵입니다.",
    "겨울잠을 자던 벌레와 개구리가 깨어난다는 날입니다. 묘(卯)월이 시작됩니다.",
    "낮과 밤의 길이가 거의 같아지는 날입니다. 이후로 낮이 더 길어집니다.",
    "하늘이 맑고 밝아진다는 뜻으로, 본격적으로 농사를 준비하는 때입니다. 진(辰)월이 시작됩니다.",
    "곡식을 기름지게 하는 봄비가 내린다는 무렵입니다.",
    "여름이 시작되는 날입니다. 사(巳)월이 시작됩니다.",
    "햇볕이 풍부해 만물이 자라 가득 찬다는 무렵입니다.",
    "보리를 거두고 모를 심는 바쁜 때입니다. 오(午)월이 시작됩니다.",
    "낮이 가장 긴 날입니다. 하지 뒤 세 번째 경(庚)일이 초복입니다.",
    "작은 더위라는 뜻으로 장마와 더위가 본격화됩니다. 미(未)월이 시작됩니다.",
    "큰 더위라는 뜻으로, 한 해 중 가장 무더운 때입니다.",
    "가을이 시작되는 날입니다. 입추 뒤 첫 경(庚)일이 말복입니다. 신(申)월이 시작됩니다.",
    "더위가 그친다는 뜻으로 아침저녁 공기가 선선해집니다.",
    "풀잎에 흰 이슬이 맺히기 시작한다는 무렵입니다. 유(酉)월이 시작됩니다.",
    "낮과 밤의 길이가 다시 같아지는 날입니다. 이후로 밤이 더 길어집니다.",
    "찬 이슬이 맺히는 무렵으로 단풍이 짙어집니다. 술(戌)월이 시작됩니다.",
    "서리가 내리기 시작한다는 무렵입니다.",
    "겨울이 시작되는 날로, 김장을 준비하는 때입니다. 해(亥)월이 시작됩니다.",
    "첫눈이 내린다는 무렵입니다.",
    "큰 눈이 내린다는 뜻입니다. 자(子)월이 시작됩니다.",
    "밤이 가장 긴 날로, 팥죽을 쑤어 먹는 풍습이 있습니다. 음력 11월은 동지가 든 달로 정해집니다.",
  ];
  (function () {
    let k = Math.max(0, (new Date(nowK).getUTCFullYear() - SOLAR_Y0) * 24 - 1);
    const ms = k2 => termMs(SOLAR_Y0 + Math.floor(k2 / 24), k2 % 24);
    while (ms(k) <= nowK) k++;
    const i = k % 24, t = ms(k), dn = Math.floor(t / 864e5);
    let chg = "";
    if (i % 2 === 0) {
      chg = '<div class="chg">월주 <span class="pr">' + chips(monthPillarAt(t - 60000), "s") + '</span> → <span class="pr">' + chips(monthPillarAt(t), "s") + "</span>";
      if (i === 2) chg += ' · 연주 <span class="pr">' + chips(yearPillarAt(t - 60000), "s") + '</span> → <span class="pr">' + chips(yearPillarAt(t), "s") + "</span>";
      chg += "</div>";
    }
    $("nextTerm").innerHTML = '<div class="nm"><i class="tm ' + (i % 2 ? "gi" : "") + '" aria-hidden="true"></i><b>' + TERM_KO[i] + "</b></div>" + dday(dn) +
      "<time>" + fmtTerm(t) + " (한국 표준시)</time><p>" + TERM_DESC[i] + "</p>" + chg;
    let h = "";
    for (let n = 1; n <= 5; n++) {
      const kk = k + n, ii = kk % 24, tt = ms(kk);
      h += '<li class="off"><i class="tm ' + (ii % 2 ? "gi " : "") + 'off" aria-hidden="true"></i><b>' + TERM_KO[ii] + "</b><time>" + fmtTerm(tt) + " · D-" + (Math.floor(tt / 864e5) - todayDn) + "</time></li>";
    }
    $("laterTerms").innerHTML = h;
  })();

  /* ---------- 챙기는 날 ---------- */
  const DESC = {
    "신정": "양력 새해 첫날입니다.",
    "설날": "음력 1월 1일. 차례를 지내고 세배를 드리며 떡국을 먹습니다. 앞뒤 하루씩 사흘이 연휴입니다.",
    "설날 연휴": "설날 앞뒤로 쉬는 날입니다. 귀성길 교통이 가장 붐비는 때입니다.",
    "삼일절": "1919년 3·1 독립선언을 기념하는 국경일입니다.",
    "어린이날": "어린이의 인격을 존중하고 행복을 바라는 날입니다.",
    "부처님오신날": "음력 4월 8일, 석가모니의 탄생을 기리는 날입니다. 연등 행렬이 열립니다.",
    "현충일": "나라를 위해 목숨을 바친 이들을 추모하는 날입니다. 오전 10시에 추모 사이렌이 울립니다.",
    "광복절": "1945년 해방과 1948년 정부 수립을 함께 기념하는 국경일입니다.",
    "추석": "음력 8월 15일. 한 해 농사에 감사하며 차례와 성묘를 하고 송편을 빚습니다.",
    "추석 연휴": "추석 앞뒤로 쉬는 날입니다.",
    "개천절": "단군이 고조선을 세운 것을 기념하는 국경일입니다.",
    "한글날": "훈민정음 반포를 기념하고 한글의 우수성을 기리는 국경일입니다.",
    "크리스마스": "예수의 탄생을 기념하는 날로, 법정 공휴일입니다.",
    "정월대보름": "음력 1월 15일, 새해 첫 보름달이 뜨는 날. 부럼을 깨고 오곡밥과 나물을 먹습니다.",
    "한식": "동지에서 105일째 되는 날. 불을 피우지 않고 찬 음식을 먹으며 성묘하는 풍습이 있습니다.",
    "단오": "음력 5월 5일. 창포물에 머리를 감고 그네뛰기·씨름을 즐기던 여름 명절입니다.",
    "칠석": "음력 7월 7일. 견우와 직녀가 오작교에서 만난다는 날입니다.",
    "백중": "음력 7월 15일. 여름 농사를 마치고 일꾼들이 쉬던 날로, 불가에서는 우란분절이라 합니다.",
    "초복": "삼복의 첫날로, 하지 뒤 세 번째 경(庚)일입니다. 일진으로 정해지는 날이라 해마다 날짜가 바뀝니다.",
    "중복": "하지 뒤 네 번째 경(庚)일입니다. 초복과 열흘 간격입니다.",
    "말복": "입추 뒤 첫 경(庚)일입니다. 중복과 20일 차이가 나는 해를 월복(越伏)이라 합니다.",
    "동지": "밤이 가장 긴 날로, 팥죽을 쑤어 나쁜 기운을 쫓는 풍습이 있습니다.",
    "밸런타인데이": "연인이나 가까운 사람에게 초콜릿을 주며 마음을 전하는 날입니다.",
    "화이트데이": "밸런타인데이에 받은 마음에 사탕으로 답하는 날입니다.",
    "블랙데이": "연인이 없는 사람들이 짜장면을 먹으며 서로 위로한다는 날입니다.",
    "어버이날": "부모님께 카네이션을 드리며 감사를 전하는 날입니다.",
    "스승의날": "선생님의 은혜에 감사하는 날로, 세종대왕 탄신일에서 날짜를 따왔습니다.",
    "제헌절": "1948년 헌법 공포를 기념하는 국경일입니다. 2008년부터 공휴일은 아닙니다.",
    "국군의 날": "국군의 창설을 기념하는 날입니다.",
    "빼빼로데이": "숫자 1이 네 번 겹치는 날, 막대 과자를 주고받는 날입니다.",
    "크리스마스이브": "크리스마스 전날 밤입니다.",
  };
  const KIND = { holiday: "공휴일", season: "명절·세시", anniv: "기념일" };
  const on = { holiday: true, season: true, anniv: true };
  const y0 = now.getFullYear();
  const list = [...koreanDays(y0), ...koreanDays(y0 + 1)].filter(e => e.dn >= todayDn && e.dn < todayDn + 366);
  const holDns = new Set(list.filter(e => e.kind === "holiday").map(e => e.dn));

  function renderDays() {
    let h = "", cur = "";
    for (const e of list) {
      const t = new Date(e.dn * 864e5), ym = t.getUTCFullYear() + "년 " + (t.getUTCMonth() + 1) + "월", wd = t.getUTCDay();
      if (ym !== cur) { h += (cur ? "</ul>" : "") + '<h3 class="mh">' + ym + '</h3><ul class="evs">'; cur = ym; }
      const desc = e.sub ? "공휴일이 일요일(일부는 토요일)이나 다른 공휴일과 겹쳐 대신 쉬는 날입니다." : DESC[e.name] || "";
      const red = wd === 0 || holDns.has(e.dn);
      h += '<li class="' + e.kind + (on[e.kind] ? "" : " hide") + '"><details><summary>' +
        '<span class="dt' + (red ? " red" : "") + '"><b>' + t.getUTCDate() + "</b><small>" + WD[wd] + "</small></span>" +
        '<span class="gz" aria-hidden="true">' + chips(dayPillar(e.dn), "") + "</span>" +
        '<span class="en">' + esc(e.name) + ' <em class="tag ' + e.kind + '">' + KIND[e.kind] + "</em></span>" + dday(e.dn) +
        "</summary><p>" + pName(dayPillar(e.dn)) + "일. " + desc + "</p></details></li>";
    }
    $("dayList").innerHTML = h + (cur ? "</ul>" : "");
  }
  $("kinds").innerHTML = Object.keys(KIND).map(k =>
    '<button class="pill" type="button" data-k="' + k + '" aria-pressed="true"><svg class="ck" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg>' + KIND[k] + "</button>").join("");
  $("kinds").addEventListener("click", ev => {
    const b = ev.target.closest("button[data-k]");
    if (!b) return;
    on[b.dataset.k] = !on[b.dataset.k];
    b.setAttribute("aria-pressed", String(on[b.dataset.k]));
    document.querySelectorAll("#dayList li." + b.dataset.k).forEach(li => li.classList.toggle("hide", !on[b.dataset.k]));
    document.querySelectorAll("#dayList ul.evs").forEach(ul => {   // 다 숨긴 달은 제목도 숨김
      const empty = !ul.querySelector("li:not(.hide)");
      ul.hidden = empty; ul.previousElementSibling.hidden = empty;
    });
  });
  renderDays();

  /* ---------- 축제 ---------- */
  const PAGE = 20;
  let fes = [], shown = PAGE;
  const ymd = s => s.slice(0, 4) + "/" + s.slice(4, 6) + "/" + s.slice(6, 8);
  const todayStr = new Date(todayDn * 864e5).toISOString().slice(0, 10).replace(/-/g, "");
  function renderFes() {
    const m = $("fMonth").value, a = $("fArea").value;
    const rows = fes.filter(f => (!a || f.region === a) && (!m || (f.start.slice(0, 6) <= m && f.end.slice(0, 6) >= m)));
    $("fesList").innerHTML = rows.length ? rows.slice(0, shown).map(f =>
      "<li><b>" + esc(f.title) + (f.start <= todayStr ? "<mark>진행 중</mark>" : "") + '</b><span class="meta">' + ymd(f.start) + " ~ " + ymd(f.end) + " · " + esc(f.addr || f.region) + "</span>" +
      '<a href="https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=' + encodeURIComponent(f.id) + '" target="_blank" rel="noopener">자세히 →</a></li>').join("")
      : '<li><p class="empty">조건에 맞는 축제가 없습니다.</p></li>';
    $("fMore").hidden = rows.length <= shown;
  }
  fetch("/festivals.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => {
    fes = (d.items || []).filter(f => f.end >= todayStr).sort((p, q) => p.start.localeCompare(q.start));
    if (!fes.length) throw "empty";
    const months = [...new Set(fes.flatMap(f => { const out = []; for (let y = +f.start.slice(0, 4), mo = +f.start.slice(4, 6); y * 100 + mo <= +f.end.slice(0, 6) && out.length < 13; mo === 12 ? (y++, mo = 1) : mo++) out.push(y + pad(mo)); return out; }))].filter(v => v >= todayStr.slice(0, 6)).sort().slice(0, 12);
    $("fMonth").innerHTML = '<option value="">전체 기간</option>' + months.map(v => '<option value="' + v + '">' + v.slice(0, 4) + "년 " + +v.slice(4) + "월</option>").join("");
    const areas = [...new Set(fes.map(f => f.region).filter(Boolean))].sort();
    $("fArea").innerHTML = '<option value="">전국</option>' + areas.map(v => '<option>' + esc(v) + "</option>").join("");
    if (d.updated) $("fSrc").textContent += " (" + d.updated + " 갱신)";
    renderFes();
  }).catch(err => {
    document.querySelector(".fhead").hidden = true;
    $("fesList").innerHTML = '<li><p class="empty">' + (err === "empty" ? "축제 일정을 준비하고 있습니다." : "축제 일정을 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.") + "</p></li>";
  });
  $("fMonth").addEventListener("change", () => { shown = PAGE; renderFes(); });
  $("fArea").addEventListener("change", () => { shown = PAGE; renderFes(); });
  $("fMore").addEventListener("click", () => { shown += PAGE; renderFes(); });
})();
