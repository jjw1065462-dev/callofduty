# index.html → ipad.html (아이패드판: 절단·장기 없이 래그돌·출혈만). index.html 을 고친 뒤 다시 실행
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / 'index.html').read_text(encoding='utf-8')
s = s.replace('<title>CITY FRONT</title>', '<title>CITY FRONT · iPad</title>', 1)
s = s.replace('href="manifest.webmanifest"', 'href="ipad.webmanifest"', 1)
s = s.replace('<!doctype html>', '<!doctype html>\n<!-- 자동 생성: tools/make_ipad.py (직접 고치지 말고 index.html 을 고친 뒤 다시 실행) -->', 1)
(root / 'ipad.html').write_text(s, encoding='utf-8')
print('ipad.html 생성')
