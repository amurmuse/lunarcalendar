"""천문 계산 (pyswisseph, 데이터 파일 없이 Moshier 모드). 모든 시각은 KST로 반환."""
import datetime as dt
import swisseph as swe

KST = dt.timezone(dt.timedelta(hours=9))
FL = swe.FLG_MOSEPH

def jd(d: dt.datetime):
    d = d.astimezone(dt.timezone.utc)
    return swe.julday(d.year, d.month, d.day, d.hour + d.minute / 60 + d.second / 3600)

def kst(j):
    y, m, d, h = swe.revjul(j)
    base = dt.datetime(y, m, d, tzinfo=dt.timezone.utc) + dt.timedelta(hours=h)
    return base.astimezone(KST)

def lon(j, body):
    return swe.calc_ut(j, body, FL)[0][0]

def speed(j, body):
    return swe.calc_ut(j, body, FL | swe.FLG_SPEED)[0][3]

def _bisect(f, a, b, n=50):
    fa = f(a)
    for _ in range(n):
        c = (a + b) / 2
        fc = f(c)
        if (fc < 0) == (fa < 0):
            a, fa = c, fc
        else:
            b = c
    return (a + b) / 2

def wrap(x):
    return (x + 540) % 360 - 180

# ---------- 24절기 ----------
# index 0 = 소한(285°), 1 = 대한(300°), ... 짝수 = 절(節), 홀수 = 중기
TERM_NAMES = ['소한','대한','입춘','우수','경칩','춘분','청명','곡우','입하','소만','망종','하지',
              '소서','대서','입추','처서','백로','추분','한로','상강','입동','소설','대설','동지']

def solar_terms(start: dt.date, end: dt.date):
    out = []
    j = jd(dt.datetime(start.year, start.month, start.day, tzinfo=KST)) - 20
    jend = jd(dt.datetime(end.year, end.month, end.day, tzinfo=KST)) + 1
    while j < jend:
        L = lon(j, swe.SUN)
        k = int(((L - 285) % 360) // 15)          # 현재 구간
        target = (285 + 15 * (k + 1)) % 360
        a = j
        b = j + 17
        t = _bisect(lambda x: wrap(lon(x, swe.SUN) - target), a, b)
        out.append(((k + 1) % 24, kst(t)))
        j = t + 0.5
    return [(i, t) for i, t in out if start <= t.date() <= end]

# ---------- 신월 / 만월 ----------
def lunations(start: dt.date, end: dt.date):
    out = []
    j = jd(dt.datetime(start.year, start.month, start.day, tzinfo=KST))
    jend = jd(dt.datetime(end.year, end.month, end.day, tzinfo=KST)) + 1
    el = lambda x, off: wrap(lon(x, swe.MOON) - lon(x, swe.SUN) - off)
    while j < jend:
        for off, kind in ((0, 0), (180, 1)):
            if el(j, off) < 0 <= el(j + 1, off):
                t = _bisect(lambda x: el(x, off), j, j + 1)
                out.append((kind, kst(t), int(lon(t, swe.MOON) // 30)))
        j += 1
    return [(k, t, s) for k, t, s in out if start <= t.date() <= end]

# ---------- 일식 / 월식 ----------
def eclipses(start: dt.date, end: dt.date):
    out = []
    j0 = jd(dt.datetime(start.year, start.month, start.day, tzinfo=KST))
    jend = jd(dt.datetime(end.year, end.month, end.day, tzinfo=KST)) + 1
    j = j0
    while True:
        r, tret = swe.sol_eclipse_when_glob(j, FL)
        t = tret[0]
        if t > jend: break
        if r & swe.ECL_TOTAL: c = 'ST'
        elif r & swe.ECL_ANNULAR_TOTAL: c = 'SH'
        elif r & swe.ECL_ANNULAR: c = 'SA'
        else: c = 'SP'
        out.append((c, kst(t), None))
        j = t + 20
    j = j0
    while True:
        r, tret = swe.lun_eclipse_when(j, FL)
        t = tret[0]
        if t > jend: break
        if r & swe.ECL_TOTAL: c = 'LT'
        elif r & swe.ECL_PARTIAL: c = 'LP'
        else: c = 'LN'
        attr = swe.lun_eclipse_how(t, (0, 0, 0), FL)[1]
        mag = attr[0] if c != 'LN' else attr[1]   # 본영 식분 / 반영 식분
        out.append((c, kst(t), round(mag, 4)))
        j = t + 20
    return sorted([e for e in out if start <= e[1].date() <= end], key=lambda e: e[1])

# ---------- 역행 ----------
PLANETS = {'me': swe.MERCURY, 've': swe.VENUS, 'ma': swe.MARS}

def retrogrades(start: dt.date, end: dt.date):
    res = {}
    j0 = jd(dt.datetime(start.year, start.month, start.day, tzinfo=KST)) - 120
    jend = jd(dt.datetime(end.year, end.month, end.day, tzinfo=KST)) + 120
    for key, body in PLANETS.items():
        stations = []
        j = j0
        prev = speed(j, body)
        while j < jend:
            s = speed(j + 1, body)
            if (prev < 0) != (s < 0):
                t = _bisect(lambda x: speed(x, body), j, j + 1)
                stations.append(('R' if s < 0 else 'D', t))
            prev = s
            j += 1
        periods = []
        for i, (kind, t) in enumerate(stations):
            if kind == 'R' and i + 1 < len(stations):
                t2 = stations[i + 1][1]
                periods.append((kst(t), kst(t2), int(lon(t, body) // 30), int(lon(t2, body) // 30)))
        res[key] = [p for p in periods if p[1].date() >= start and p[0].date() <= end]
    return res
