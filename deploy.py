"""site/ → docs/ 배포 폴더 생성 (GitHub Pages: main 브랜치 /docs).

python deploy.py
  SITE_URL  사이트 주소 (기본 https://amurmuse.github.io/lunarcalendar)
  PUB_ID    애드센스 게시자 ID ca-pub-숫자16자리 (없으면 광고 스크립트·ads.txt를 빼고 만든다)
"""
import os, re, shutil, sys
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC, DST = os.path.join(ROOT, "site"), os.path.join(ROOT, "docs")
SITE = os.environ.get("SITE_URL", "https://amurmuse.github.io/lunarcalendar").strip().rstrip("/")
PUB = os.environ.get("PUB_ID", "").strip()
BASE = urlparse(SITE).path  # 예: /lunarcalendar (자체 도메인이면 빈 문자열)
SKIP = {"contact.html", "_headers"}  # 문의는 메뉴에서 뺐고 이메일도 없음, _headers는 Cloudflare 전용

if not re.fullmatch(r"https://[^/\s]+(/[\w.-]+)*", SITE) or "example.com" in SITE:
    sys.exit("SITE_URL 형식이 맞지 않음: " + SITE)
if PUB and not re.fullmatch(r"ca-pub-\d{16}", PUB):
    sys.exit("PUB_ID 형식이 맞지 않음: " + PUB)
ADS = re.compile(r'<script async src="https://pagead2\.googlesyndication\.com[^>]*></script>\n?')

shutil.rmtree(DST, ignore_errors=True)
shutil.copytree(SRC, DST, ignore=lambda d, names: [n for n in names if n in SKIP])
if not PUB:
    os.remove(os.path.join(DST, "ads.txt"))
open(os.path.join(DST, ".nojekyll"), "w").close()  # 밑줄 파일·폴더를 Jekyll이 숨기지 않게

left = []
for d, _, files in os.walk(DST):
    for f in files:
        if not f.endswith((".html", ".xml", ".txt")):
            continue
        p = os.path.join(d, f)
        s = open(p, encoding="utf-8").read()
        s = s.replace("https://example.com", SITE)
        s = re.sub(r'((?:href|src)=")/(?!/)', r"\1" + BASE + "/", s)  # /style.css → /lunarcalendar/style.css
        if PUB:
            s = s.replace("ca-pub-0000000000000000", PUB).replace("pub-0000000000000000", PUB[3:])
        else:
            s = ADS.sub("", s)
        open(p, "w", encoding="utf-8", newline="\n").write(s)
        if "example.com" in s or "0" * 16 in s:
            left.append(os.path.relpath(p, DST))
if left:
    sys.exit("임시값이 남은 파일: " + ", ".join(left))
print("docs/ 준비 완료 →", SITE + "/")
