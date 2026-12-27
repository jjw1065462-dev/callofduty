#!/usr/bin/env python3
"""격납고 사진 묶기: shoot.cjs 가 찍은 PNG 폴더 → assets/ui/hangar/*.webp + js/ui/hangarPhotos.js
   기본 사진(기체만)과 강화 단계 사진의 차이만 잘라 투명 조각으로 저장 → 화면에서 기본 사진 위에 겹침
   쓰기: python3 tools/hangar/pack.py <PNG 폴더>"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

SRC, ROOT = Path(sys.argv[1]), Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/ui/hangar'; OUT.mkdir(parents=True, exist_ok=True)
W, H = 1920, 1080
LINES = {'cargo': ['veh', 'mag', 'sen'], 'jet': ['boom', 'fast', 'air', 'bomb']}   # 뒤 → 앞 (겹치는 순서)
load = lambda p: Image.open(p).convert('RGB').resize((W, H), Image.LANCZOS)
A = lambda im: np.asarray(im, dtype=np.float32)
spots, total = {}, 0
for craft, lines in LINES.items():
    base = load(SRC / f'{craft}_0.png'); base.save(OUT / f'{craft}.webp', quality=84, method=6); total += (OUT / f'{craft}.webp').stat().st_size
    comp = base.copy(); spots[craft] = {}
    for k in lines:
        spots[craft][k] = []
        for n in (1, 2, 3, 4):   # 4 = 희귀 샘플로 여는 정예 도장
            im = load(SRC / f'{craft}_{k}{n}.png'); d = np.abs(A(im) - A(base)).max(axis=2)
            m = Image.fromarray(((d > 5) * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(2.2))
            x0, y0, x1, y1 = m.getbbox(); x0, y0, x1, y1 = max(0, x0 - 2), max(0, y0 - 2), min(W, x1 + 2), min(H, y1 + 2)
            piece = im.crop((x0, y0, x1, y1)); piece.putalpha(m.crop((x0, y0, x1, y1))); f = OUT / f'{craft}_{k}{n}.webp'; piece.save(f, quality=82, method=6); total += f.stat().st_size
            spots[craft][k].append([round(v, 3) for v in (x0 / W * 100, y0 / H * 100, (x1 - x0) / W * 100, (y1 - y0) / H * 100)])
        comp.paste(piece, (x0, y0), piece)
    real = SRC / f'{craft}_all.png'
    if real.exists(): d = np.abs(A(comp) - A(load(real))).max(axis=2); comp.save(SRC / f'{craft}_comp.png'); print(craft, '겹친 것과 한 번에 찍은 것의 차이: 평균 %.2f · 크게 다른 점 %.3f%%' % (d.mean(), (d > 24).mean() * 100))
(ROOT / 'js/ui/hangarPhotos.js').write_text('// tools/hangar/pack.py 가 만든 파일 (고치지 말 것): 장비 조각의 자리 [왼쪽, 위, 너비, 높이] % · 순서 = 겹치는 순서\nexport const PHOTOS = ' + json.dumps(spots, separators=(',', ':')) + ';\n', encoding='utf-8')
print('파일 %d개 · %.0f KB' % (len(list(OUT.glob('*.webp'))), total / 1024))
