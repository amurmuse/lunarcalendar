"""명리·택일 규칙 (두 AI 검토 후 합의안). 화면(Main.dc.html)의 JS 규칙과 1:1로 같아야 한다."""

STEMS = '甲乙丙丁戊己庚辛壬癸'
BRANCHES = '子丑寅卯辰巳午未申酉戌亥'
USES = ['모임', '결혼', '이사', '개업', '거래', '여행', '수술']
JIANCHU = '建除滿平定執破危成收開閉'
HD_NAMES = ['청룡', '명당', '천형', '주작', '금궤', '천덕', '백호', '옥당', '천뢰', '현무', '사명', '구진']
HD_GOOD = {0, 1, 4, 5, 7, 10}                      # 황도 6길신
# 월지 → 청룡이 시작하는 일지 (寅申子, 卯酉寅, 辰戌辰, 巳亥午, 子午申, 丑未戌)
HD_START = {0: 8, 6: 8, 1: 10, 7: 10, 2: 0, 8: 0, 3: 2, 9: 2, 4: 4, 10: 4, 5: 6, 11: 6}
# 천강: 월지 → 일지 (절기 월 기준)
TIANGANG = {2: 5, 3: 0, 4: 7, 5: 2, 6: 9, 7: 4, 8: 11, 9: 6, 10: 1, 11: 8, 0: 3, 1: 10}
# 복단일: 요일(일=0) → 일지. 지지별 28수 표(子虛 丑斗 寅室 卯女 辰箕 巳房 午角 未張 申鬼 酉觜 戌胃 亥壁)와 동치
FUDUAN = {0: {0, 5}, 1: {7}, 2: {2, 9}, 3: {4, 11}, 4: {6, 1}, 5: {8}, 6: {10, 3}}
DAEGONGMANG = {'甲午', '甲申', '甲戌', '乙丑', '乙酉', '乙亥', '壬子', '壬寅', '壬辰', '癸卯', '癸巳', '癸未'}
WOLGI_DAYS = {5, 14, 23}                           # 음력 날짜

# 12건제 기본 宜忌 (용도 7종으로 단순화한 자체 매핑. 원전의 단일 표가 아님)
JC_GOOD = {'建': ['여행'], '除': ['모임', '이사', '여행', '수술'], '滿': ['모임', '결혼', '개업', '거래'],
           '平': [], '定': ['모임', '결혼', '이사', '개업', '거래'], '執': ['거래'], '破': [], '危': [],
           '成': USES[:], '收': ['모임', '거래'], '開': USES[:], '閉': []}
JC_BAD = {'建': ['결혼', '이사', '수술'], '除': [], '滿': ['수술'], '平': ['결혼', '개업'], '定': [],
          '執': ['이사', '여행'], '破': USES[:], '危': ['결혼', '여행', '수술'], '成': [], '收': ['개업', '수술'],
          '開': [], '閉': ['결혼', '이사', '개업', '거래', '여행', '수술']}


def judge(gz_idx, weekday_sun0, month_branch, lunar_day):
    """반환: dict(jc, hd, flags, grade, uses)"""
    b = gz_idx % 12
    gz = STEMS[gz_idx % 10] + BRANCHES[b]
    jc = JIANCHU[(b - month_branch) % 12]
    hd = (b - HD_START[month_branch]) % 12
    is_hd = hd in HD_GOOD
    f = {
        'wolpa': jc == '破',
        'bokdan': b in FUDUAN[weekday_sun0],
        'cheongang': b == TIANGANG[month_branch],
        'daegongmang': gz in DAEGONGMANG,
        'wolgi': lunar_day in WOLGI_DAYS,
    }
    good, bad = set(JC_GOOD[jc]), set(JC_BAD[jc])
    def caution(items):
        nonlocal good, bad
        good -= set(items); bad |= set(items)
    if f['wolpa']:
        good, bad = set(), set(USES)
    elif f['bokdan']:
        caution(['결혼', '이사', '개업', '거래', '수술'])
    if f['cheongang'] and not is_hd:     # 황도가 천강을 제화(궁합닷컴 정리 『천기대요』 기준)
        caution(['결혼', '개업'])
    if f['wolgi']:
        caution(['결혼'])
    if f['daegongmang']:
        caution(['개업', '거래'])
    weak_unresolved = (f['cheongang'] or f['wolgi']) and not is_hd
    if f['wolpa'] or f['bokdan']:
        grade = 'B'
    elif (not f['daegongmang']) and (not weak_unresolved) and \
            ((jc in '除定滿成開' and is_hd) or jc in '成開'):
        grade = 'G'
    else:
        grade = 'N'
    uses = ''.join('b' if u in bad else ('g' if u in good else '-') for u in USES)
    return {'gz': gz, 'jc': jc, 'hd': HD_NAMES[hd], 'is_hd': is_hd, 'flags': f, 'grade': grade, 'uses': uses}
