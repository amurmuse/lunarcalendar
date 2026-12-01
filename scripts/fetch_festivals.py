"""한국관광공사 TourAPI에서 축제 일정을 받아 site/festivals.json으로 저장.

사용: TOURAPI_KEY=<공공데이터포털 인증키> python scripts/fetch_festivals.py
오류가 나거나 0건이면 기존 파일을 건드리지 않고 실패로 끝난다.
"""
import datetime, json, os, sys, urllib.parse, urllib.request

URL = "https://apis.data.go.kr/B551011/KorService2/searchFestival2"
OUT = os.path.join(os.path.dirname(__file__), "..", "site", "festivals.json")
KST = datetime.timezone(datetime.timedelta(hours=9))
REGION = [("서울", "서울"), ("부산", "부산"), ("대구", "대구"), ("인천", "인천"), ("광주", "광주"), ("대전", "대전"),
          ("울산", "울산"), ("세종", "세종"), ("경기", "경기"), ("강원", "강원"), ("충청북", "충북"), ("충북", "충북"),
          ("충청남", "충남"), ("충남", "충남"), ("전라북", "전북"), ("전북", "전북"), ("전라남", "전남"), ("전남", "전남"),
          ("경상북", "경북"), ("경북", "경북"), ("경상남", "경남"), ("경남", "경남"), ("제주", "제주")]


def region(addr):
    return next((short for pre, short in REGION if addr.startswith(pre)), "")


def fetch(key, start, page):
    q = urllib.parse.urlencode({
        "serviceKey": urllib.parse.unquote(key),  # 인코딩/디코딩 키 어느 쪽을 넣어도 되게
        "MobileOS": "ETC", "MobileApp": "iljin", "_type": "json",
        "eventStartDate": start, "arrange": "A", "numOfRows": 500, "pageNo": page,
    })
    with urllib.request.urlopen(URL + "?" + q, timeout=30) as r:
        body = r.read().decode("utf-8")
    try:
        data = json.loads(body)
    except ValueError:
        sys.exit("JSON이 아닌 응답(인증키 오류 가능): " + body[:300])
    b = data["response"]["body"]
    items = b.get("items") or {}
    items = items.get("item", []) if isinstance(items, dict) else []
    return (items if isinstance(items, list) else [items]), int(b.get("totalCount", 0))


def main():
    key = os.environ.get("TOURAPI_KEY", "").strip()
    if not key:
        sys.exit("TOURAPI_KEY 환경변수가 필요합니다.")
    today = datetime.datetime.now(KST).date()
    start = (today - datetime.timedelta(days=90)).strftime("%Y%m%d")  # 이미 시작한 축제도 포함
    limit = (today + datetime.timedelta(days=183)).strftime("%Y%m%d")
    raw, page = [], 1
    while True:
        items, total = fetch(key, start, page)
        raw += items
        if not items or len(raw) >= total:
            break
        page += 1
    out, seen = [], set()
    for it in raw:
        s, e = str(it.get("eventstartdate", "")), str(it.get("eventenddate", ""))
        cid = str(it.get("contentid", ""))
        if len(s) != 8 or len(e) != 8 or e < today.strftime("%Y%m%d") or s > limit or cid in seen:
            continue
        seen.add(cid)
        addr = (it.get("addr1") or "").strip()
        out.append({"id": cid, "title": (it.get("title") or "").strip(), "start": s, "end": e,
                    "addr": " ".join(addr.split()[:2]), "region": region(addr)})
    if not out:
        sys.exit("받은 축제가 0건이라 기존 파일을 유지합니다. (원본 %d건)" % len(raw))
    out.sort(key=lambda f: (f["start"], f["title"]))
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        json.dump({"updated": today.isoformat(), "items": out}, f, ensure_ascii=False, separators=(",", ":"))
    print("축제 %d건 저장 → %s" % (len(out), os.path.normpath(OUT)))


if __name__ == "__main__":
    main()
