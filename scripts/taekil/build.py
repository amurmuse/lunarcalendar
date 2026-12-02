"""template.html + art_data.json → Main.dc.html, 그리고 Node로 화면 로직과 Python 결과를 전수 대조"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
SITE_CORE = os.environ.get('SITE_CORE', os.path.join(HERE, '..', '..', 'site', 'core.js'))
OUT_DIR = os.environ.get('OUT_DIR', os.path.join(HERE, 'out'))

import json, subprocess, os
t = open('template.html', encoding='utf-8').read()
out = t.replace('/*DATA*/', open('art_data.json', encoding='utf-8').read())
os.makedirs(OUT_DIR, exist_ok=True)
open(os.path.join(OUT_DIR, 'Main.dc.html'), 'w', encoding='utf-8').write(out)
print('Main.dc.html', len(out.encode()), 'bytes')
script = out.split('data-dc-script')[1].split('>', 1)[1].split('</script>')[0]
harness = "class DCLogic{constructor(p){this.props=p||{};}setState(o){Object.assign(this.state,o);}}\n" + script + r"""
const full = require('./days_full.json').days;
let bad = 0;
for (let n = 0; n < N; n++) {
  const r = judge(n), x = full[n], lu = LUN[n];
  const flags = SALK.filter((k) => r.f[k]).map((k) => ({wolpa:'wolpa',bokdan:'bokdan',cheongang:'cheongang',wolgi:'wolgi',daegongmang:'daegongmang'})[k]);
  const pf = ['wolpa','bokdan','cheongang','daegongmang','wolgi'].filter((k) => x.flags.includes(k));
  const js = [gzs(r.g, true), r.jc, HDN[r.hd], r.grade, r.uses, (lu[2] ? '윤' : '') + lu[0] + '.' + lu[1], gzs(YP[n], true), gzs(MP[n], true), flags.sort().join()].join('|');
  const py = [x.gz, x.jc, x.hd, x.grade, x.uses, x.lunar, x.year, x.month, pf.sort().join()].join('|');
  if (js !== py) { if (bad < 5) console.log('DIFF', x.date, js, py); bad++; }
}
console.log('JS vs Python mismatches:', bad, '/', N);
// 화면 렌더 스모크 테스트: 240개월 전부
const c = new Component({}); let err = 0;
for (let y = 2026; y <= 2045; y++) for (let m = 0; m < 12; m++) {
  try { c.state.y = y; c.state.m = m; c.state.sel = nOf(y, m, 1); c.state.more = true; const v = c.renderVals(); if (!v.cells.length || v.sum.g + v.sum.n + v.sum.b < 28) err++; } catch (e) { err++; if (err < 3) console.log(y, m, e.message); }
}
console.log('render errors:', err, '/ 240');
c.state.y = 2027; c.state.m = 0; c.state.sel = nOf(2027, 0, 8); c.state.more = false; const v = c.renderVals();
console.log(v.banner.title, '|', v.banner.sub);
console.log(v.cells.filter((x) => !x.empty).slice(0, 10).map((x) => [x.day, x.gCls, x.meta, x.tag, x.hard, x.soft, x.ug, x.ub, x.moT, x.rxCls].join(' ¦ ')).join('\n'));
console.log('sel:', v.sel.title, v.sel.status, '|', v.sel.reason, '|', v.sel.sub, '|', v.sel.ten);
console.log('sum:', JSON.stringify(v.sum.sun), JSON.stringify(v.sum.moons), JSON.stringify(v.sum.rx), JSON.stringify(v.sum.days));
console.log('up:', JSON.stringify(v.upcoming));
c.state.m = 1; c.state.sel = nOf(2027, 1, 10); const v2 = c.renderVals();
console.log('Feb:', v2.banner.sub, JSON.stringify(v2.sum.ecl), JSON.stringify(v2.sel.astro), v2.cells.filter(x=>x.rxCls==='rx').length, 'rx cells');
"""
open('harness.js', 'w', encoding='utf-8').write(harness)
print(subprocess.run(['node', 'harness.js'], capture_output=True, text=True, encoding='utf-8', timeout=300).stdout[-6000:])
