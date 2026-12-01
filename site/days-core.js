/* 다가오는 날 계산 (core.js 다음에 불러온다. 화면 코드 없음) */
const LY_START = {};                         // "연도-월" → 음력 그 달 1일의 dn (평달만)
(function () {
  let y = LUNAR_Y0 - 1;
  for (const e of LM) {
    if (e.end) break;
    if (e.m === 1 && !e.l) y++;
    if (!e.l) LY_START[y + "-" + e.m] = e.s;
  }
})();
const lunarToDn = (y, m, d) => (LY_START[y + "-" + m] === undefined ? null : LY_START[y + "-" + m] + d - 1);
const isoOf = dn => new Date(dn * 864e5).toISOString().slice(0, 10);
const wdOfDn = dn => new Date(dn * 864e5).getUTCDay();
const termDn = (y, i) => Math.floor(termMs(y, i) / 864e5);
function nthGyeong(fromDn, n) {              // fromDn 당일 포함 n번째 경(庚)일
  let dn = fromDn;
  while (dayPillar(dn) % 10 !== 6) dn++;
  return dn + (n - 1) * 10;
}

/* y년(양력)에 든 날 목록: {date, dn, name, kind: holiday|season|anniv, sub} */
function koreanDays(y) {
  const out = [], add = (dn, name, kind, sub) => { if (dn !== null) out.push({ dn, date: isoOf(dn), name, kind, sub: !!sub }); };
  const D = (m, d) => dayNum(y, m, d);

  // 공휴일. alt: 대체공휴일 종류 (wk=토·일·겹침, sun=일요일·겹침(설·추석), 없음=대체 없음)
  // shortcut: 대체공휴일은 2023년 이후 현행 규칙만 적용, 과거 연도를 보여 줄 일이 생기면 연도별 규칙 추가
  // shortcut: 임시공휴일·선거일은 계산 불가, 정부 발표 후 수동 반영
  const hol = [];
  const H = (dn, name, alt, group) => { if (dn !== null) hol.push({ dn, name, alt, group: group || name }); };
  H(D(1, 1), "신정");
  const seol = lunarToDn(y, 1, 1);
  if (seol !== null) { H(seol - 1, "설날 연휴", "sun", "설날"); H(seol, "설날", "sun", "설날"); H(seol + 1, "설날 연휴", "sun", "설날"); }
  H(D(3, 1), "삼일절", "wk");
  H(D(5, 5), "어린이날", "wk");
  H(lunarToDn(y, 4, 8), "부처님오신날", "wk");
  H(D(6, 6), "현충일");
  H(D(8, 15), "광복절", "wk");
  const chu = lunarToDn(y, 8, 15);
  if (chu !== null) { H(chu - 1, "추석 연휴", "sun", "추석"); H(chu, "추석", "sun", "추석"); H(chu + 1, "추석 연휴", "sun", "추석"); }
  H(D(10, 3), "개천절", "wk");
  H(D(10, 9), "한글날", "wk");
  H(D(12, 25), "크리스마스", "wk");
  hol.sort((a, b) => a.dn - b.dn);

  const taken = new Set(hol.map(h => h.dn));
  const overlap = h => hol.some(o => o !== h && o.dn === h.dn);
  const need = new Map();                    // 그룹 → 대체 필요 여부(그룹당 하루)
  const doneDn = new Set();                  // 같은 날 겹친 두 공휴일은 대체 하루
  for (const h of hol) {
    if (!h.alt) continue;
    const wd = wdOfDn(h.dn);
    const hit = overlap(h) || wd === 0 || (h.alt === "wk" && wd === 6);
    if (hit && !doneDn.has(h.dn)) { need.set(h.group, h); if (overlap(h)) doneDn.add(h.dn); }
  }
  const subs = [];
  for (const group of need.keys()) {
    const last = Math.max(...hol.filter(o => o.group === group).map(o => o.dn));
    let dn = last + 1;
    while (taken.has(dn) || wdOfDn(dn) === 0 || wdOfDn(dn) === 6) dn++;
    taken.add(dn);
    subs.push([dn, group + " 대체공휴일"]);
  }
  hol.forEach(h => add(h.dn, h.name, "holiday"));
  subs.forEach(([dn, name]) => add(dn, name, "holiday", true));

  // 세시·명절
  add(lunarToDn(y, 1, 15), "정월대보름", "season");
  add(termDn(y - 1, 23) + 105, "한식", "season");
  add(lunarToDn(y, 5, 5), "단오", "season");
  add(lunarToDn(y, 7, 7), "칠석", "season");
  add(lunarToDn(y, 7, 15), "백중", "season");
  const haji = termDn(y, 11);
  add(nthGyeong(haji, 3), "초복", "season");
  add(nthGyeong(haji, 4), "중복", "season");
  add(nthGyeong(termDn(y, 14), 1), "말복", "season");
  add(termDn(y, 23), "동지", "season");

  // 기념일
  [[2, 14, "밸런타인데이"], [3, 14, "화이트데이"], [4, 14, "블랙데이"], [5, 8, "어버이날"], [5, 15, "스승의날"],
   [7, 17, "제헌절"], [10, 1, "국군의 날"], [11, 11, "빼빼로데이"], [12, 24, "크리스마스이브"]]
    .forEach(([m, d, name]) => add(D(m, d), name, "anniv"));

  return out.filter(e => isoOf(e.dn).startsWith(y + "-")).sort((a, b) => a.dn - b.dn || (a.kind === "holiday" ? -1 : 1));
}
