"""site/ → dist/ 복사하며 임시값을 실제 값으로 치환 (Cloudflare Pages 빌드 명령).

SITE_URL=https://내도메인.com PUB_ID=ca-pub-1234567890123456 CONTACT=문의@주소 COPYRIGHT=copyright@주소 python deploy.py
"""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC, DST = os.path.join(ROOT, "site"), os.path.join(ROOT, "dist")
env = {k: os.environ.get(k, "").strip() for k in ("SITE_URL", "PUB_ID", "CONTACT", "COPYRIGHT")}
env["SITE_URL"] = env["SITE_URL"].rstrip("/")

bad = [k for k, ok in [
    ("SITE_URL", re.fullmatch(r"https://[^/\s]+", env["SITE_URL"]) and "example.com" not in env["SITE_URL"]),
    ("PUB_ID", re.fullmatch(r"ca-pub-\d{16}", env["PUB_ID"]) and "0" * 16 not in env["PUB_ID"]),
    ("CONTACT", "@" in env["CONTACT"] and "example.com" not in env["CONTACT"]),
    ("COPYRIGHT", "@" in env["COPYRIGHT"] and "example.com" not in env["COPYRIGHT"]),
] if not ok]
if bad:
    sys.exit("값이 없거나 형식이 맞지 않음: " + ", ".join(bad))

REPL = [  # 순서 중요: 메일 주소를 도메인보다 먼저
    ("copyright@example.com", env["COPYRIGHT"]),
    ("contact@example.com", env["CONTACT"]),
    ("https://example.com", env["SITE_URL"]),
    ("ca-pub-0000000000000000", env["PUB_ID"]),
    ("pub-0000000000000000", env["PUB_ID"][3:]),  # ads.txt
]
TEXT = (".html", ".xml", ".txt", ".css", ".js", ".json", ".svg", "_headers")

shutil.rmtree(DST, ignore_errors=True)
shutil.copytree(SRC, DST)
left = []
for d, _, files in os.walk(DST):
    for f in files:
        if not f.endswith(TEXT):
            continue
        p = os.path.join(d, f)
        s = open(p, encoding="utf-8").read()
        for a, b in REPL:
            s = s.replace(a, b)
        open(p, "w", encoding="utf-8", newline="\n").write(s)
        if "example.com" in s or "0" * 16 in s:
            left.append(os.path.relpath(p, DST))
if left:
    sys.exit("임시값이 남은 파일: " + ", ".join(left))
print("dist/ 준비 완료")
