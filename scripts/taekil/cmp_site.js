// 사이트 core.js 계산과 새 화면 데이터 비교 (일진·음력·절기 분)
const fs = require('fs'); const vm = require('vm'); const path = require('path');
const CORE = process.env.SITE_CORE || path.join(__dirname, '..', '..', 'site', 'core.js');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(CORE, 'utf8') + ';this.api={dayNum,dayPillar,lunarOf,termMs,SOLAR_Y0};', ctx);
const api = ctx.api, full = require(path.join(__dirname, 'days_full.json')).days;
const HJ = '甲乙丙丁戊己庚辛壬癸', BJ = '子丑寅卯辰巳午未申酉戌亥';
let gzBad = 0, luBad = 0;
full.forEach((x) => {
  const [y, m, d] = x.date.split('-').map(Number), dn = api.dayNum(y, m, d), i = api.dayPillar(dn);
  if (HJ[i % 10] + BJ[i % 12] !== x.gz) gzBad++;
  const lu = api.lunarOf(dn); const s = (lu.l ? '윤' : '') + lu.m + '.' + lu.d;
  if (s !== x.lunar) { if (luBad < 3) console.log('lunar diff', x.date, s, x.lunar); luBad++; }
});
console.log('일진 불일치', gzBad, '/ 음력 불일치', luBad, '/', full.length);
const art = require(path.join(__dirname, 'art_data.json')); let tBad = 0, tMax = 0;
art.T.forEach(([n, i, hm]) => {
  const dt = new Date(Date.UTC(2026, 0, 1) + n * 864e5), y = dt.getUTCFullYear(); if (y < 2026 || y > 2045) return;
  let ms = api.termMs(y, i); if (new Date(ms).getUTCFullYear() !== y) return;
  const t = new Date(ms), site = String(t.getUTCHours()).padStart(2, '0') + ':' + String(t.getUTCMinutes()).padStart(2, '0');
  const dDay = Math.round((Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - Date.UTC(2026, 0, 1)) / 864e5);
  const diff = Math.abs((dDay * 1440 + (+site.slice(0, 2)) * 60 + (+site.slice(3))) - (n * 1440 + (+hm.slice(0, 2)) * 60 + (+hm.slice(3))));
  if (diff > 0) tBad++; if (diff > tMax) tMax = diff;
});
console.log('절기 시각(분) 다른 건수', tBad, '최대 차이(분)', tMax);
