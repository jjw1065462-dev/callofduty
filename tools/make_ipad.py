# index.html → ipad.html (아이패드판: 절단·장기 없이 래그돌·출혈만)
#            → phone.html (휴대폰판, 테스트용 임시: 아이패드판 + 작은 가로 화면 배치·낮은 화질)
#            + index.html 의 코드 미리 받기 목록(modulepreload) · sw-manifest.json(파일마다 내용 지문, sw.js 가 씀)
# index.html · js · css · assets 를 고친 뒤 다시 실행
import hashlib, json, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'index.html').read_text(encoding='utf-8')

# 코드 미리 받기: main.js 가 부르는 파일을 가까운 순으로 → 불러온 뒤에야 다음 파일을 아는 계단식 기다림이 없어짐
IMAP = {'three': 'lib/three.module.min.js', 'rapier': 'lib/rapier.es.js'}
def imports(p):
    s = re.sub(r'/\*.*?\*/', '', (root / p).read_text(encoding='utf-8'), flags=re.S) if not p.startswith('lib/three') and not p.startswith('lib/rapier') else ''
    for m in re.finditer(r'''^\s*(?:import|export)\s(?:[^'"();]*?\sfrom\s*)?['"]([^'"]+)['"]''', s, re.M):
        u = m.group(1)
        if u in IMAP: yield IMAP[u]
        elif u.startswith('.'): yield (root / p).parent.joinpath(u).resolve().relative_to(root).as_posix()
seen, line = ['js/main.js'], ['js/main.js']
while line:
    nxt = []
    for p in line:
        for q in imports(p):
            if q not in seen: seen.append(q); nxt.append(q)
    line = nxt
for p in seen: assert (root / p).exists(), p
block = '<!-- preload -->\n' + '\n'.join(f'<link rel="modulepreload" href="{p}">' for p in seen) + '\n<!-- /preload -->'
new = re.sub(r'<!-- preload -->.*?<!-- /preload -->', lambda m: block, src, count=1, flags=re.S)
if new != src: (root / 'index.html').write_text(new, encoding='utf-8'); src = new
print('코드 미리 받기', len(seen), '개')

def make(name, title, manifest, body_cls=None):
    s = src.replace('<title>CITY FRONT</title>', f'<title>CITY FRONT · {title}</title>', 1)
    s = s.replace('href="manifest.webmanifest"', f'href="{manifest}"', 1)
    s = s.replace('<!doctype html>', '<!doctype html>\n<!-- 자동 생성: tools/make_ipad.py (직접 고치지 말고 index.html 을 고친 뒤 다시 실행) -->', 1)
    if body_cls: s = s.replace('<body>', f'<body class="{body_cls}">', 1)
    (root / name).write_text(s, encoding='utf-8')
    print(name, '생성')

make('ipad.html', 'iPad', 'ipad.webmanifest')
make('phone.html', 'Phone', 'phone.webmanifest', 'phone')

# 파일 지문
f = {}
for d in ('js', 'lib', 'assets'):
    for p in sorted((root / d).rglob('*')):
        if p.is_file() and not p.name.startswith('.') and p.suffix != '.md': f[p.relative_to(root).as_posix()] = hashlib.sha256(p.read_bytes()).hexdigest()[:12]
for n in ('style.css', 'manifest.webmanifest', 'ipad.webmanifest', 'phone.webmanifest'): f[n] = hashlib.sha256((root / n).read_bytes()).hexdigest()[:12]
ver = re.search(r"VERSION = '([^']+)'", (root / 'js/main.js').read_text(encoding='utf-8')).group(1)
(root / 'sw-manifest.json').write_text(json.dumps({'v': ver, 'f': f}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print('파일 지문', len(f), '개')
