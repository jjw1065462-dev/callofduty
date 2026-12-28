#!/usr/bin/env python3
"""폰 · 아이패드용 절반 크기 질감 (<이름>_s.jpg) 굽기.
  게임이 터치 기기에서 질감을 절반으로 줄여 올리는데, 큰 파일을 받아 기기에서 줄이면 받는 양 · 푸는 시간이 4배라 미리 구워 둠.
  쓰는 곳: js/assets/texLoad.js (작은 판이 없는 것은 js/assets/smallTex.js 의 목록 → 원본을 받음)
  실행: python3 tools/small_tex.py   (바뀐 원본만 다시 구움 · --all 이면 전부)"""
import glob, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

SETS = [('assets/tex/*/*.jpg', 512), ('assets/props/*.jpg', 0), ('assets/guns/*.jpg', 0), ('assets/arms/glove_*.jpg', 0)]   # (파일, 최대 크기 · 0 = 절반)


def job(a):
    f, mx = a
    im = Image.open(f); w, h = im.size
    if mx and max(w, h) <= mx: return f, 0
    k = mx / max(w, h) if mx else 0.5
    out = f[:-4] + '_s.jpg'
    if '--all' not in sys.argv and os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(f): return f, os.path.getsize(out)
    color = f.endswith(('diff.jpg', '_d.jpg'))
    im.convert('RGB').resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS).save(out, quality=84 if color else 86, subsampling=2 if color else 0, optimize=True, progressive=False)
    return f, os.path.getsize(out)


if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    L = [(f, m) for g, m in SETS for f in sorted(glob.glob(g)) if not f.endswith('_s.jpg')]
    with ProcessPoolExecutor(3) as ex: R = list(ex.map(job, L, chunksize=8))
    no = sorted(f for f, s in R if not s)
    open('js/assets/smallTex.js', 'w').write('// 자동 생성 (tools/small_tex.py): 절반 크기 판(_s.jpg)이 없는 질감 = 원본이 이미 작은 것\nexport const NO_SMALL = new Set(' + repr([f[len('assets/'):-4] for f in no]).replace(', ', ',') + ');\n')
    print(f'원본 {len(L)}개 {sum(os.path.getsize(f) for f, _ in L) / 1e6:.1f}MB → 작은 판 {len(L) - len(no)}개 {sum(s for _, s in R) / 1e6:.1f}MB · 원본 그대로 {len(no)}개')
