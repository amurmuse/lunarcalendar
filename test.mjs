// 계산 검증: node test.mjs  (인수인계 문서 6장 값 + 다가오는 날 계산)
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const src = f => readFileSync(new URL("./site/" + f, import.meta.url), "utf8");
const C = new Function(src("core.js") + src("days-core.js") +
  "return {hourPillar,dayNum,dayPillar,tenGod,BR_MAIN,STEM_KO,BR_KO,lunarOf,monthPillarAt,yearPillarAt,termMs,fmtTerm,koreanDays};")();
const pn = i => C.STEM_KO[i % 10] + C.BR_KO[i % 12];
let n = 0;
const eq = (a, b, msg) => { assert.equal(a, b, msg); n++; };

// 6-1: 2026년 10월, 일간 정(3)
const T = `1 무신 - 정재 8/21|2 기유 - 편재 8/22|3 경술 - 상관 8/23|4 신해 편재 정관 8/24|5 임자 정관 편관 8/25|6 계축 편관 식신 8/26|
7 갑인 정인 정인 8/27|8 을묘 편인 편인 8/28|9 병진 겁재 상관 8/29|10 정사 비견 겁재 8/30|11 무오 상관 비견 9/1|12 기미 식신 식신 9/2|
13 경신 정재 정재 9/3|14 신유 편재 편재 9/4|15 임술 정관 상관 9/5|16 계해 편관 정관 9/6|17 갑자 정인 편관 9/7|18 을축 편인 식신 9/8|
19 병인 겁재 정인 9/9|20 정묘 비견 편인 9/10|21 무진 상관 상관 9/11|22 기사 식신 겁재 9/12|23 경오 정재 비견 9/13|24 신미 편재 식신 9/14|
25 임신 정관 정재 9/15|26 계유 편관 편재 9/16|27 갑술 정인 상관 9/17|28 을해 편인 정관 9/18|29 병자 겁재 편관 9/19|30 정축 비견 식신 9/20|31 무인 상관 정인 9/21`;
for (const row of T.split("|")) {
  const [d, gz, tgS, tgB, lu] = row.trim().split(" ");
  const dn = C.dayNum(2026, 10, +d), i = C.dayPillar(dn), L = C.lunarOf(dn);
  eq(pn(i), gz, "일진 10/" + d);
  if (tgS !== "-") eq(C.tenGod(3, i % 10), tgS, "천간십성 10/" + d);
  eq(C.tenGod(3, C.BR_MAIN[i % 12]), tgB, "지지십성 10/" + d);
  eq(L.m + "/" + L.d, lu, "음력 10/" + d);
}
const pillars = (y, m, d, h) => { const ms = Date.UTC(y, m - 1, d, h); return [pn(C.dayPillar(C.dayNum(y, m, d))), pn(C.monthPillarAt(ms)), pn(C.yearPillarAt(ms))].join("/"); };
eq(pillars(2026, 10, 12, 12), "기미/무술/병오");
eq(pillars(2000, 1, 1, 12), "무오/병자/기묘");
eq(pillars(2024, 2, 10, 12), "갑진/병인/갑진");
eq(pillars(2024, 2, 4, 9).slice(3), "을축/계묘");
eq(pillars(2024, 2, 4, 20).slice(3), "병인/갑진");
for (const [y, m, d] of [[2026, 2, 17], [2025, 1, 29], [2024, 2, 10], [1900, 1, 31]]) {
  const L = C.lunarOf(C.dayNum(y, m, d)); eq(`${L.l}${L.m}/${L.d}`, "false1/1", `설날 ${y}`);
}
let L = C.lunarOf(C.dayNum(2012, 4, 21)); eq(`${L.l}${L.m}/${L.d}`, "true3/1");
L = C.lunarOf(C.dayNum(2025, 7, 25)); eq(`${L.l}${L.m}/${L.d}`, "true6/1");
eq(C.fmtTerm(C.termMs(2026, 18)), "2026/10/08 15:29");
eq(C.fmtTerm(C.termMs(2026, 19)), "2026/10/23 18:38");
eq(C.fmtTerm(C.termMs(2026, 20)), "2026/11/07 18:52");
eq(C.fmtTerm(C.termMs(2026, 21)), "2026/11/22 16:23");
eq(C.fmtTerm(C.termMs(2024, 2)), "2024/02/04 17:27");
eq(C.fmtTerm(C.termMs(2024, 23)), "2024/12/21 18:20");

// 다가오는 날: 공식 발표 값과 대조
const has = (y, name, date) => {
  const hit = C.koreanDays(y).some(e => e.name === name && e.date === date);
  assert.ok(hit, `${y} ${name} ${date} 없음: ` + JSON.stringify(C.koreanDays(y).filter(e => e.name === name))); n++;
};
// 2026 (공휴일 대체 포함)
has(2026, "설날", "2026-02-17"); has(2026, "설날 연휴", "2026-02-16"); has(2026, "설날 연휴", "2026-02-18");
has(2026, "삼일절 대체공휴일", "2026-03-02");
has(2026, "부처님오신날", "2026-05-24"); has(2026, "부처님오신날 대체공휴일", "2026-05-25");
has(2026, "광복절 대체공휴일", "2026-08-17");
has(2026, "추석", "2026-09-25");
has(2026, "개천절 대체공휴일", "2026-10-05");
// 2027
has(2027, "설날", "2027-02-07"); has(2027, "설날 대체공휴일", "2027-02-09");
has(2027, "추석", "2027-09-15"); has(2027, "부처님오신날", "2027-05-13");
has(2027, "광복절 대체공휴일", "2027-08-16"); has(2027, "개천절 대체공휴일", "2027-10-04"); has(2027, "한글날 대체공휴일", "2027-10-11");
// 2025 (잘 알려진 값)
has(2025, "어린이날", "2025-05-05"); has(2025, "부처님오신날", "2025-05-05"); has(2025, "어린이날 대체공휴일", "2025-05-06");
has(2025, "추석", "2025-10-06"); has(2025, "추석 대체공휴일", "2025-10-08");
// 삼복·한식
has(2025, "초복", "2025-07-20"); has(2025, "중복", "2025-07-30"); has(2025, "말복", "2025-08-09");
has(2026, "초복", "2026-07-15"); has(2026, "중복", "2026-07-25"); has(2026, "말복", "2026-08-14");
has(2026, "한식", "2026-04-06"); has(2023, "한식", "2023-04-06"); has(2025, "한식", "2025-04-05");
// 시주 (오서둔)
eq(pn(C.hourPillar(0, 0)), "갑자"); eq(pn(C.hourPillar(0, 2)), "을축"); eq(pn(C.hourPillar(3, 23)), "신해"); eq(pn(C.hourPillar(3, 23, 29)), "신해"); eq(pn(C.hourPillar(3, 23, 30)), "경자");
eq(pn(C.hourPillar(0, 1, 29)), "갑자"); eq(pn(C.hourPillar(0, 1, 30)), "을축");
eq(pn(C.hourPillar(4, 12)), "무오"); eq(pn(C.hourPillar(5, 10)), "기사"); eq(pn(C.hourPillar(9, 22)), "계해");

// 좋은 날 달력 (good.js + good-days.json, 인수인계 검증 기준값)
const G = new Function(src("good.js") + "return makeGood;")()(JSON.parse(src("good-days.json")));
const gn = (y, m, d) => G.nOf(y, m - 1, d);
const monthDays = (y, m, grade) => { const out = []; for (let d = 1; d <= new Date(Date.UTC(y, m, 0)).getUTCDate(); d++) if (G.judge(gn(y, m, d)).grade === grade) out.push(d); return out.join(","); };
eq(monthDays(2027, 1, "G"), "8,11,12,18,26", "2027-01 길");
eq(monthDays(2027, 1, "B"), "3,4,13,16,20,28,29", "2027-01 주의");
for (const [d, gz, jc, hd, grade, uses] of [[7, "丙戌", "收", "청룡", "N", "g--bg-b"], [8, "丁亥", "開", "명당", "G", "ggggggg"], [13, "壬辰", "平", "백호", "B", "-bbbb-b"], [30, "己酉", "成", "구진", "N", "gbggggg"]]) {
  const r = G.judge(gn(2027, 1, d));
  eq(G.gzs(r.g, true), gz, "일진 1/" + d); eq(r.jc, jc, "12건제 1/" + d); eq(G.HDN[r.hd], hd, "황흑도 1/" + d); eq(r.grade, grade, "등급 1/" + d); eq(r.uses, uses, "용도 1/" + d);
}
eq(G.judge(gn(2027, 1, 7)).f.cheongang, true); eq(G.judge(gn(2027, 1, 13)).f.bokdan, true); eq(G.judge(gn(2027, 1, 13)).f.daegongmang, true); eq(G.judge(gn(2027, 1, 30)).f.wolgi, true);
const dist = y => { const c = { G: 0, N: 0, B: 0 }; for (let k = gn(y, 1, 1); k <= gn(y, 12, 31); k++) c[G.judge(k).grade]++; return "G" + c.G + "/N" + c.N + "/B" + c.B; };
eq(dist(2026), "G77/N218/B70"); eq(dist(2027), "G66/N217/B82"); eq(dist(2045), "G67/N216/B82");
const all = { G: 0, N: 0, B: 0 }; for (let k = 0; k < G.N; k++) all[G.judge(k).grade]++;
eq([all.G, all.N, all.B].map(v => (v / G.N * 100).toFixed(1)).join("/"), "19.5/59.1/21.4", "20년 분포");
const iso = k => G.dateOf(k).toISOString().slice(0, 10);
eq(G.DATA.H.filter(h => iso(h[0]).startsWith("2026")).map(h => iso(h[0]).slice(5)).join(" "),
  "01-01 02-16 02-17 02-18 03-01 03-02 05-01 05-05 05-24 05-25 06-03 06-06 07-17 08-15 08-17 09-24 09-25 09-26 10-03 10-05 10-09 12-25", "2026 공휴일 22일");
eq(G.DATA.E.filter(e => iso(e[0]).startsWith("2027")).map(e => iso(e[0]).slice(5) + " " + e[2] + " " + G.ECL[e[1]] + (e[3] != null ? " " + e[3] : "")).join(" | "),
  "02-07 01:00 금환일식 | 02-21 08:13 반영월식 0.9258 | 07-19 01:03 반영월식 0.0014 | 08-02 19:07 개기일식 | 08-17 16:14 반영월식 0.5457", "2027 일식·월식");  // 데이터는 분 반올림(인수인계 표는 버림이라 1분 이른 값)
const rx = k => G.DATA.R[k].filter(x => iso(x[0]).startsWith("2027")).map(x => iso(x[0]).slice(5) + " " + x[4] + "~" + iso(x[1]).slice(5) + " " + x[5]).join(" | ");
eq(rx("me"), "02-10 02:36~03-03 21:32 | 06-11 03:15~07-05 04:39 | 10-07 23:37~10-28 23:11", "2027 수성 역행");  // 10-28은 데이터 반올림 23:11(인수인계 표 23:10)
eq(rx("ma"), "01-10 21:59~04-01 23:08", "2027 화성 역행"); eq(rx("ve"), "", "2027 금성 역행 없음");
const moon = (y, m, d) => { const x = G.MOON[gn(y, m, d)]; return x && (x[1] ? "만월 " : "신월 ") + x[3] + " " + G.SIGN[x[2]]; };
eq(moon(2027, 1, 8), "신월 05:24 염소자리"); eq(moon(2027, 1, 22), "만월 21:17 사자자리");
// 일진·절기는 사이트 core.js와 같아야 함 (표본)
for (const k of [0, 1000, 4000, G.N - 1]) { const d = G.dateOf(k); eq((G.DATA.gz0 + k) % 60, C.dayPillar(C.dayNum(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())), "일진 core.js " + iso(k)); }
console.log("통과", n, "건");
