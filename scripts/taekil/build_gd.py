"""gooddays_template.html + 공통 규칙(template.html) + art_data.json → GoodDays.dc.html, Node 검증"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
SITE_CORE = os.environ.get('SITE_CORE', os.path.join(HERE, '..', '..', 'site', 'core.js'))
OUT_DIR = os.environ.get('OUT_DIR', os.path.join(HERE, 'out'))

import subprocess, re
base = open('template.html', encoding='utf-8').read()
logic = base.split('const DATA = /*DATA*/;', 1)[1].split('class Component extends DCLogic', 1)[0]
t = open('combined2_template.html', encoding='utf-8').read()
nohref = lambda s: re.sub(r'href="[^"]*"', 'href="#"', s)
t = t.replace('/*SITECSS*/', open('site_css.txt', encoding='utf-8').read()).replace('/*BELOW*/', nohref(open('site_below.txt', encoding='utf-8').read())).replace('/*FOOT*/', nohref(open('site_foot.txt', encoding='utf-8').read()))
out = t.replace('/*LOGIC*/', logic.strip()).replace('/*DATA*/', open('art_data.json', encoding='utf-8').read())
os.makedirs(OUT_DIR, exist_ok=True)
open(os.path.join(OUT_DIR, 'GoodDays.dc.html'), 'w', encoding='utf-8').write(out)
print('GoodDays.dc.html', len(out.encode()), 'bytes')
script = out.split('data-dc-script')[1].split('>', 1)[1].split('</script>')[0]
h = "class DCLogic{constructor(p){this.props=p||{};}setState(o){Object.assign(this.state,o);}}\n" + script + r"""
const full = require('./days_full.json').days; let bad = 0;
for (let n = 0; n < N; n++) { const r = judge(n), x = full[n]; if (r.grade !== x.grade || r.uses !== x.uses) bad++; }
console.log('judge vs python mismatches', bad);
const c = new Component({}); let err = 0;
for (let y = 2026; y <= 2045; y++) for (let m = 0; m < 12; m++) for (let u = -1; u < 7; u++) {
  try { Object.assign(c.state, { y, m, use: u, sel: nOf(y, m, 1), son: u === 2, mode: u === -1 ? 'ilj' : 'good', han: u % 2 === 0 }); const v = c.renderVals(); if (v.sum.g + v.sum.n + v.sum.b < 28 || v.sel.tiles.length !== 7 || v.ocells.filter(x => !x.empty).length < 28 || v.opillars.length !== 4 || !v.oterms.length || v.useBtns.length !== 8 || v.dms.length !== 10) err++; } catch (e) { err++; if (err < 3) console.log(y, m, u, e.stack); }
}
console.log('render errors', err, '/', 240 * 8);
Object.assign(c.state, { y: 2027, m: 0, use: -1, sel: nOf(2027, 0, 8), son: false }); let v = c.renderVals();
console.log(v.mInfo, JSON.stringify(v.mMarks));
console.log(v.cells.filter(x => !x.empty).slice(0, 9).map(x => [x.day, x.cls, x.lu1 + x.lu2 + '.' + x.lu3, x.gb, x.mo, x.nt, x.tmCls, x.rxCls].join(' ¦ ')).join('\n'));
console.log(v.sel.date, '|', v.sel.sub, '|', v.sel.status, '|', v.sel.reason, '|', JSON.stringify(v.sel.notes));
Object.assign(c.state, { use: 1 }); v = c.renderVals();
console.log('결혼 mode:', v.sumTitle, v.sum.g, v.sum.n, v.sum.b, v.sel.status, v.useHint);
Object.assign(c.state, { y: 2027, m: 1, use: -1, sel: nOf(2027, 1, 7) }); v = c.renderVals();
Object.assign(c.state, { mode: 'ilj', y: 2027, m: 0, sel: nOf(2027, 0, 5), dm: 3, han: false }); v = c.renderVals();
console.log('ILJ', v.isIlj, v.dmName, JSON.stringify(v.dms.slice(0,3)));
console.log(v.ocells.filter(x => !x.empty).slice(0, 6).map(x => [x.day, x.cls, x.lu1 + x.lu2 + '.' + x.lu3, x.tgS, x.s + '/' + x.sCls, x.b + '/' + x.bCls, x.tgB, x.tmCls].join(' ¦ ')).join('\n'));
console.log(JSON.stringify(v.oterms)); console.log(JSON.stringify(v.os)); console.log(v.appCls, JSON.stringify(v.useBtns.map(u=>u.t+(u.on?'*':'')))); console.log(JSON.stringify(v.opillars.map(p => p.k + p.s + p.b))); console.log(JSON.stringify(v.onotes));
console.log('Feb:', v.mInfo, JSON.stringify(v.mMarks), JSON.stringify(v.sum.sky), JSON.stringify(v.upcoming));
"""
open('harness_gd.js', 'w', encoding='utf-8').write(h)
r = subprocess.run(['node', 'harness_gd.js'], capture_output=True, text=True, encoding='utf-8', timeout=600)
print(r.stdout[-5000:], r.stderr[-2000:])
