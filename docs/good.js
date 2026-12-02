/* 좋은 날 달력: 택일 판정 규칙과 일별 기본값 (scripts/taekil/rules.py 와 1:1로 같아야 함)
   makeGood(good-days.json 데이터) → 화면·테스트가 쓰는 값과 judge(n).  n = 2026-01-01부터 센 날 수 */
function makeGood(DATA) {
  const H = '甲乙丙丁戊己庚辛壬癸', Hk = '갑을병정무기경신임계', B = '子丑寅卯辰巳午未申酉戌亥', Bk = '자축인묘진사오미신유술해';
  const W = '일월화수목금토', USES = ['모임','결혼','이사','개업','거래','여행','수술'], JC = '建除滿平定執破危成收開閉';
  const HDN = ['청룡','명당','천형','주작','금궤','천덕','백호','옥당','천뢰','현무','사명','구진'], HDG = [0,1,4,5,7,10];
  const HDS = {0:8,6:8,1:10,7:10,2:0,8:0,3:2,9:2,4:4,10:4,5:6,11:6}, TG = {2:5,3:0,4:7,5:2,6:9,7:4,8:11,9:6,10:1,11:8,0:3,1:10};
  const FD = {0:[0,5],1:[7],2:[2,9],3:[4,11],4:[6,1],5:[8],6:[10,3]};
  const DGM = ['甲午','甲申','甲戌','乙丑','乙酉','乙亥','壬子','壬寅','壬辰','癸卯','癸巳','癸未'];
  const JG = {'建':['여행'],'除':['모임','이사','여행','수술'],'滿':['모임','결혼','개업','거래'],'平':[],'定':['모임','결혼','이사','개업','거래'],'執':['거래'],'破':[],'危':[],'成':USES,'收':['모임','거래'],'開':USES,'閉':[]};
  const JB = {'建':['결혼','이사','수술'],'除':[],'滿':['수술'],'平':['결혼','개업'],'定':[],'執':['이사','여행'],'破':USES,'危':['결혼','여행','수술'],'成':[],'收':['개업','수술'],'開':[],'閉':['결혼','이사','개업','거래','여행','수술']};
  const TERMS = ['소한','대한','입춘','우수','경칩','춘분','청명','곡우','입하','소만','망종','하지','소서','대서','입추','처서','백로','추분','한로','상강','입동','소설','대설','동지'];
  const SIGN = ['양자리','황소자리','쌍둥이자리','게자리','사자자리','처녀자리','천칭자리','전갈자리','사수자리','염소자리','물병자리','물고기자리'];
  const ECL = {ST:'개기일식',SA:'금환일식',SH:'금환개기일식',SP:'부분일식',LT:'개기월식',LP:'부분월식',LN:'반영월식'};
  const PLN = {me:'수성',ve:'금성',ma:'화성'};
  const D0 = Date.UTC(2026, 0, 1), N = DATA.n;
  const dateOf = (n) => new Date(D0 + n * 86400000);
  const nOf = (y, m, d) => Math.round((Date.UTC(y, m, d) - D0) / 86400000);   // m: 0~11

  // ---- 일별 기본값 미리 계산 ----
  const LUN = [], MB = [], YP = [], MP = [], TERM = {}, MOON = {}, EC = {}, HOL = {}, RXME = {};
  let li = 0;
  for (let n = 0; n < N; n++) { while (li + 1 < DATA.L.length && DATA.L[li + 1][0] <= n) li++; const L = DATA.L[li]; LUN.push([L[1], n - L[0] + 1, L[2]]); }
  const JB2 = {0:1,2:2,4:3,6:4,8:5,10:6,12:7,14:8,16:9,18:10,20:11,22:0};
  const jie = DATA.T.filter((t) => t[1] % 2 === 0);
  let ji = 0;
  for (let n = 0; n < N; n++) { while (ji + 1 < jie.length && jie[ji + 1][0] <= n) ji++; MB.push(JB2[jie[ji][1]]); }
  const ip = DATA.T.filter((t) => t[1] === 2);
  for (let n = 0; n < N; n++) {
    const yy = dateOf(n).getUTCFullYear(), p = ip.find((t) => dateOf(t[0]).getUTCFullYear() === yy);
    const y = n >= p[0] ? yy : yy - 1, ys = ((y - 4) % 10 + 10) % 10;
    const ms = ([2,4,6,8,0][ys % 5] + ((MB[n] - 2) % 12 + 12) % 12) % 10;
    YP.push(((y - 4) % 60 + 60) % 60); let mi = 0; while (!(mi % 10 === ms && mi % 12 === MB[n])) mi++; MP.push(mi);
  }
  DATA.T.forEach((t) => { TERM[t[0]] = t; }); DATA.M.forEach((m) => { MOON[m[0]] = m; }); DATA.E.forEach((e) => { EC[e[0]] = e; }); DATA.H.forEach((h) => { HOL[h[0]] = h[1]; });
  DATA.R.me.forEach((r) => { for (let n = r[0]; n <= r[1]; n++) RXME[n] = r; });

  // ---- 판정 규칙 (rules.py와 동일) ----
  function judge(n) {
    const g = (DATA.gz0 + n) % 60, b = g % 12, mb = MB[n], wd = dateOf(n).getUTCDay(), ld = LUN[n][1], gz = H[g % 10] + B[b];
    const jc = JC[((b - mb) % 12 + 12) % 12], hd = ((b - HDS[mb]) % 12 + 12) % 12, isHd = HDG.includes(hd);
    const f = { wolpa: jc === '破', bokdan: FD[wd].includes(b), cheongang: b === TG[mb], daegongmang: DGM.includes(gz), wolgi: [5,14,23].includes(ld) };
    let good = new Set(JG[jc]), bad = new Set(JB[jc]);
    const caution = (xs) => xs.forEach((x) => { good.delete(x); bad.add(x); });
    if (f.wolpa) { good = new Set(); bad = new Set(USES); } else if (f.bokdan) caution(['결혼','이사','개업','거래','수술']);
    if (f.cheongang && !isHd) caution(['결혼','개업']);
    if (f.wolgi) caution(['결혼']);
    if (f.daegongmang) caution(['개업','거래']);
    const weak = (f.cheongang || f.wolgi) && !isHd;
    let grade = 'N';
    if (f.wolpa || f.bokdan) grade = 'B';
    else if (!f.daegongmang && !weak && (('除定滿成開'.includes(jc) && isHd) || '成開'.includes(jc))) grade = 'G';
    const uses = USES.map((u) => bad.has(u) ? 'b' : (good.has(u) ? 'g' : '-')).join('');
    return { g, jc, hd, isHd, f, grade, uses, ld };
  }
  const SAL = { wolpa: ['월파일', '그 달의 기운과 정면으로 부딪치는 날. 대부분의 일을 피합니다.'], bokdan: ['복단일', '끊고 막히는 날. 혼인·이사·개업·계약·수술 같은 시작을 피합니다.'],
    cheongang: ['천강일', '약한 흉신. 황도와 겹치면 흉이 풀리는 것으로 봅니다.'], wolgi: ['월기일', '음력 5·14·23일. 약한 흉신으로 혼인을 피합니다.'],
    daegongmang: ['대공망', '신이 자리를 비우는 날. 이장·수리에는 무방하고 개업·매매·투자는 피한다는 자료가 있습니다(자료마다 다름).'] };
  const SALK = ['wolpa','bokdan','cheongang','wolgi','daegongmang'];
  const gzs = (i, han) => han ? H[i % 10] + B[i % 12] : Hk[i % 10] + Bk[i % 12];
  const fmt = (n) => { const d = dateOf(n); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' (' + W[d.getUTCDay()] + ')'; };
  const y0 = dateOf(0).getUTCFullYear(), y1 = dateOf(N - 1).getUTCFullYear();
  return { DATA, H, Hk, B, Bk, W, USES, HDN, TERMS, SIGN, ECL, PLN, SAL, SALK, N, y0, y1, dateOf, nOf, gzs, fmt,
    LUN, MP, YP, TERM, MOON, EC, HOL, RXME, judge };
}
