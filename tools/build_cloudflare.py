# Cloudflare 버전 만들기: index.html(+ 팀원 파일)을 cloudflare/public/에 모으고,
# Claude 전용 기능 대신 cloudflare/claude-shim.js를 쓰게 한다.
# 실행: cd cloudflare && npm run build   (또는 python3 tools/build_cloudflare.py)
import os, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CF = os.path.join(ROOT, 'cloudflare')
OUT = os.path.join(CF, 'public')

def sub(s, a, b, n=None):
    c = s.count(a)
    assert c and (n is None or c == n), (a[:60], c)
    return s.replace(a, b)

if os.path.isdir(OUT):
    shutil.rmtree(OUT)
os.makedirs(OUT)

page = open(os.path.join(ROOT, 'index.html'), encoding='utf8').read()
# 연결층을 게임보다 먼저 읽는다
page = sub(page, '<head>', '<head>\n<script src="/claude-shim.js"></script>', 1)
# 공유: Claude 공유 버튼 대신 이 사이트 주소를 복사하게 한다
page = sub(page, 'ps=!1;to="";', 'ps=!1;to=location.origin+location.pathname+location.search;', 2)
page = sub(page, 'Claude의 공유 버튼으로 이 페이지 링크를 보내 줘.', '아래 주소를 친구에게 보내 줘.', 1)
page = sub(page, "Send this page\\u0027s link with Claude\\u0027s Share button.", 'Send the link below to your friends.', 1)
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf8').write(page)

shutil.copy(os.path.join(CF, 'claude-shim.js'), OUT)
shutil.copytree(os.path.join(ROOT, 'skins'), os.path.join(OUT, 'skins'))
extra = os.path.join(CF, 'extra')
for name in os.listdir(extra):
    if name == 'README.md' or name.startswith('.'):
        continue
    src = os.path.join(extra, name)
    (shutil.copytree if os.path.isdir(src) else shutil.copy)(src, os.path.join(OUT, name))
print('cloudflare/public ready:', sorted(os.listdir(OUT)))
