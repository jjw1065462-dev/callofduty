# index.html → ipad.html (아이패드판: 절단·장기 없이 래그돌·출혈만)
#            → phone.html (휴대폰판, 테스트용 임시: 아이패드판 + 작은 가로 화면 배치·낮은 화질)
# index.html 을 고친 뒤 다시 실행
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'index.html').read_text(encoding='utf-8')

def make(name, title, manifest, body_cls=None):
    s = src.replace('<title>CITY FRONT</title>', f'<title>CITY FRONT · {title}</title>', 1)
    s = s.replace('href="manifest.webmanifest"', f'href="{manifest}"', 1)
    s = s.replace('<!doctype html>', '<!doctype html>\n<!-- 자동 생성: tools/make_ipad.py (직접 고치지 말고 index.html 을 고친 뒤 다시 실행) -->', 1)
    if body_cls: s = s.replace('<body>', f'<body class="{body_cls}">', 1)
    (root / name).write_text(s, encoding='utf-8')
    print(name, '생성')

make('ipad.html', 'iPad', 'ipad.webmanifest')
make('phone.html', 'Phone', 'phone.webmanifest', 'phone')
