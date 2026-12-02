"""화면에 보이는 절기 시각을 사이트 core.js 값(분)으로 맞춘다. gen.py 다음에 실행.
날짜가 다른 절기가 있으면 중단한다(그 경우 12건제 월 경계가 달라지므로 규칙 재검토 필요)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
SITE_CORE = os.environ.get('SITE_CORE', os.path.join(HERE, '..', '..', 'site', 'core.js'))
OUT_DIR = os.environ.get('OUT_DIR', os.path.join(HERE, 'out'))

import json, subprocess, datetime as dt
CORE = SITE_CORE
js = ("const fs=require('fs'),vm=require('vm');const c={};vm.createContext(c);"
      f"vm.runInContext(fs.readFileSync({json.dumps(CORE)},'utf8')+';this.f=termMs;',c);"
      "const o=[];for(let y=2025;y<=2046;y++)for(let i=0;i<24;i++)o.push(c.f(y,i));console.log(JSON.stringify(o));")
site = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
by = {}
for ms in site:
    t = dt.datetime(1970, 1, 1) + dt.timedelta(milliseconds=ms)
    by[t.date()] = t.strftime('%H:%M')
art = json.load(open('art_data.json', encoding='utf-8'))
D0 = dt.date(2026, 1, 1); changed = 0
for e in art['T']:
    d = D0 + dt.timedelta(days=e[0])
    if d not in by: raise SystemExit(f'절기 날짜 불일치: {d}')
    if by[d] != e[2]: changed += 1; e[2] = by[d]
json.dump(art, open('art_data.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('절기 시각 사이트 값으로 교체', changed, '/', len(art['T']))
# 사이트가 읽는 데이터 파일(좋은 날 달력)
SITE_JSON = os.path.join(os.path.dirname(SITE_CORE), 'good-days.json')
json.dump(art, open(SITE_JSON, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('사이트 데이터 저장', SITE_JSON)
