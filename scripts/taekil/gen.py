"""2026-01-01 ~ 2045-12-31 (20년) 데이터 생성.
출력: art_data.json (화면용 압축 데이터), days_full.json (일별 전체 판정, 사이트·검증용)"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
SITE_CORE = os.environ.get('SITE_CORE', os.path.join(HERE, '..', '..', 'site', 'core.js'))
OUT_DIR = os.environ.get('OUT_DIR', os.path.join(HERE, 'out'))

import datetime as dt, json, sys
from korean_lunar_calendar import KoreanLunarCalendar
from astro import solar_terms, lunations, eclipses, retrogrades, TERM_NAMES
from rules import judge, BRANCHES, STEMS

START, END = dt.date(2026, 1, 1), dt.date(2045, 12, 31)
EV_END = dt.date(2046, 3, 31)          # 다가오는 날 목록용 여유분
D0 = START

def di(d):
    return (d - D0).days

def lunar(d):
    c = KoreanLunarCalendar(); c.setSolarDate(d.year, d.month, d.day)
    return c.lunarYear, c.lunarMonth, c.lunarDay, bool(c.isIntercalation)

def solar_of_lunar(y, m, d, leap=False):
    c = KoreanLunarCalendar()
    if not c.setLunarDate(y, m, d, leap): return None
    return dt.date(c.solarYear, c.solarMonth, c.solarDay)

# ---------------- 공휴일 ----------------
# 기준: 공휴일에 관한 법률·관공서의 공휴일에 관한 규정(2026 개정: 노동절·제헌절 추가, 대체공휴일 적용)
# 선거일·임시공휴일은 확정된 2026-06-03 지방선거만 넣음
WEEKEND_SUB = {'삼일절', '노동절', '부처님오신날', '제헌절', '광복절', '개천절', '한글날', '성탄절'}

def holidays(y):
    h = {}
    def add(d, n):
        if d: h.setdefault(d, []).append(n)
    for (m, d), n in {(1, 1): '신정', (3, 1): '삼일절', (5, 1): '노동절', (5, 5): '어린이날', (6, 6): '현충일',
                      (7, 17): '제헌절', (8, 15): '광복절', (10, 3): '개천절', (10, 9): '한글날', (12, 25): '성탄절'}.items():
        add(dt.date(y, m, d), n)
    seol = solar_of_lunar(y, 1, 1)
    chu = solar_of_lunar(y, 8, 15)
    for k in (-1, 0, 1):
        add(seol + dt.timedelta(k), '설날'); add(chu + dt.timedelta(k), '추석')
    add(solar_of_lunar(y, 4, 8), '부처님오신날')
    if y == 2026: add(dt.date(2026, 6, 3), '지방선거')
    # 대체공휴일
    subs = []
    def next_free(d):
        while d.weekday() >= 5 or d in h or d in subs: d += dt.timedelta(1)
        return d
    for name, days in (('설날', [seol + dt.timedelta(k) for k in (-1, 0, 1)]), ('추석', [chu + dt.timedelta(k) for k in (-1, 0, 1)])):
        n = sum(1 for d in days if d.weekday() == 6 or len(h[d]) > 1)
        d = days[-1] + dt.timedelta(1)
        for _ in range(n):
            while d.weekday() == 6 or d in h or d in subs: d += dt.timedelta(1)
            subs.append(d); d += dt.timedelta(1)
    for d, names in sorted(h.items()):
        for n in names:
            if n == '어린이날' and (d.weekday() >= 5 or len(names) > 1):
                subs.append(next_free(d + dt.timedelta(1)))
            elif n in WEEKEND_SUB and d.weekday() >= 5:
                subs.append(next_free(d + dt.timedelta(1)))
    for d in subs: add(d, '대체공휴일')
    return h

def main():
    # 천문 이벤트
    terms = solar_terms(dt.date(2025, 11, 1), EV_END)
    moons = lunations(dt.date(2025, 12, 1), EV_END)
    ecl = eclipses(dt.date(2025, 12, 1), EV_END)
    rx = retrogrades(dt.date(2025, 12, 1), EV_END)
    hol = {}
    for y in range(2026, 2047): hol.update(holidays(y))

    jie = [(t.date(), i) for i, t in terms if i % 2 == 0]       # 절(節)
    JIE_BRANCH = {0: 1, 2: 2, 4: 3, 6: 4, 8: 5, 10: 6, 12: 7, 14: 8, 16: 9, 18: 10, 20: 11, 22: 0}
    ipchun = sorted(t.date() for i, t in terms if i == 2)

    def month_branch(d):
        last = max((x for x in jie if x[0] <= d), key=lambda x: x[0])
        return JIE_BRANCH[last[1]]

    def pillars(d, mb):
        y = d.year if d >= next(p for p in ipchun if p.year == d.year) else d.year - 1
        ys = (y - 4) % 10
        ms = ([2, 4, 6, 8, 0][ys % 5] + (mb - 2) % 12) % 10
        yidx = (y - 4) % 60
        midx = next(i for i in range(60) if i % 10 == ms and i % 12 == mb)
        return yidx, midx

    gz0 = (16 - (dt.date(2027, 1, 1) - D0).days) % 60     # 2027-01-01 = 庚辰(16)
    n = di(END) + 1
    lunar_starts, days_full = [], []
    prev_lm = None
    d = D0 - dt.timedelta(days=40)
    while d <= END:
        ly, lm, ld, leap = lunar(d)
        if ld == 1 or prev_lm is None:
            if ld == 1: lunar_starts.append([di(d), lm, int(leap), ly])
        prev_lm = lm
        if d >= D0:
            mb = month_branch(d)
            g = (gz0 + di(d)) % 60
            r = judge(g, (d.weekday() + 1) % 7, mb, ld)
            yp, mp = pillars(d, mb)
            days_full.append({'date': d.isoformat(), 'lunar': f"{'윤' if leap else ''}{lm}.{ld}", 'gz': r['gz'],
                              'year': STEMS[yp % 10] + BRANCHES[yp % 12], 'month': STEMS[mp % 10] + BRANCHES[mp % 12],
                              'jc': r['jc'], 'hd': r['hd'], 'hwangdo': r['is_hd'],
                              'flags': [k for k, v in r['flags'].items() if v], 'grade': r['grade'], 'uses': r['uses'],
                              'son_eomneun': ld % 10 in (9, 0), 'holiday': hol.get(d, [])})
        d += dt.timedelta(1)

    hm = lambda t: (t + dt.timedelta(seconds=30)).strftime('%H:%M')   # 분 단위 반올림 (사이트와 동일)
    art = {
        's': D0.isoformat(), 'n': n, 'gz0': gz0,
        'L': lunar_starts,
        'T': [[di((t + dt.timedelta(seconds=30)).date()), i, hm(t)] for i, t in terms],
        'M': [[di(t.date()), k, s, hm(t)] for k, t, s in moons],
        'E': [[di(t.date()), c, hm(t), m] for c, t, m in ecl],
        'R': {k: [[di(a.date()), di(b.date()), sa, sb, hm(a), hm(b)] for a, b, sa, sb in v] for k, v in rx.items()},
        'H': [[di(d), '·'.join(dict.fromkeys(v))] for d, v in sorted(hol.items()) if D0 <= d <= EV_END],
    }
    json.dump(art, open('art_data.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump({'range': [D0.isoformat(), END.isoformat()], 'days': days_full,
               'events': {'terms': [[t.isoformat(), TERM_NAMES[i]] for i, t in terms],
                          'moons': [[t.isoformat(), '신월' if k == 0 else '만월', s] for k, t, s in moons],
                          'eclipses': [[t.isoformat(), c, m] for c, t, m in ecl],
                          'retrogrades': {k: [[a.isoformat(), b.isoformat(), sa, sb] for a, b, sa, sb in v] for k, v in rx.items()}}},
              open('days_full.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    from collections import Counter
    c = Counter(x['grade'] for x in days_full)
    print('days', len(days_full), dict(c), {k: f"{v/len(days_full)*100:.1f}%" for k, v in c.items()})
    print('terms', len(art['T']), 'moons', len(art['M']), 'eclipses', len(art['E']), 'rx', {k: len(v) for k, v in art['R'].items()}, 'holidays', len(art['H']))

if __name__ == '__main__':
    main()
