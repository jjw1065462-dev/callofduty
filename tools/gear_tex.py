# 입힌 장비용 텍스처 줄이기: 사진 시트에서 실제로 투영에 쓰는 보기 칸(+ 바지 안쪽 천 칸)만 잘라 한 장에 모음,
#   재질 팔레트도 쓰는 견본 칸만 → assets/gear/worn/<항목>.jpg · pal.jpg · tex.json (보기마다 옮긴 위치·배율)
#   사진 그대로 (잘라 옮기기만, 다시 그리지 않음)
#   python3 tools/gear_tex.py [최대 폭 px]
import sys, os, json
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); GEAR = os.path.join(HERE, '..', 'assets', 'gear'); OUT = os.path.join(GEAR, 'worn')
sys.argv = [sys.argv[0], '-'] + sys.argv[1:]
sys.path.insert(0, HERE)
import gear_build as gb
MAXW = int(sys.argv[2]) if len(sys.argv) > 2 else 2048
INNER = {'pants': (395, 190, 75, 90)}   # js/gear-worn.js INNER 와 같음 (2720x1530 기준 px)
os.makedirs(OUT, exist_ok=True)

def pack(rects, W):   # 선반 쌓기: rects = [(이름, w, h)] → {이름: (x, y)}, 높이
    pos, x, y, rh = {}, 0, 0, 0
    for n, w, h in sorted(rects, key=lambda r: -r[2]):
        if x + w > W: x, y, rh = 0, y + rh + 4, 0
        pos[n] = (x, y); x += w + 4; rh = max(rh, h)
    return pos, y + rh

tex, pal_parts = {}, []
for key in ['bala', 'glass', 'shirt', 'vest', 'glove', 'pants', 'boot']:
    meta = json.load(open(os.path.join(GEAR, key + '.json')))
    img = Image.open(os.path.join(GEAR, key + '.jpg')).convert('RGB'); Ws, Hs = img.size
    boxes = {k: v['box'] for k, v in gb.ITEMS[key]['views'].items() if any(m['name'] == k for m in meta['views'])}
    if key in INNER:
        x, y, w, h = INNER[key]; boxes['_in'] = (x * Ws // 2720, y * Hs // 1530, (x + w) * Ws // 2720, (y + h) * Hs // 1530)
    area = sum((b[2] - b[0]) * (b[3] - b[1]) for b in boxes.values())
    k = min(1.0, (MAXW * MAXW * 0.62 / area) ** 0.5)
    while True:
        rects = [(n, int((b[2] - b[0]) * k) + 1, int((b[3] - b[1]) * k) + 1) for n, b in boxes.items()]
        pos, H = pack(rects, MAXW)
        if H <= MAXW: break
        k *= 0.95
    W = max(pos[n][0] + w for n, w, h in rects)
    at = Image.new('RGB', (W, H), (200, 200, 200))
    v = {}
    for n, w, h in rects:
        b = boxes[n]; nx, ny = pos[n]
        at.paste(img.crop(b).resize((w, h), Image.LANCZOS), (nx, ny))
        # 원래 uv(0~1, 원본 크기 기준) → 새 uv: u' = u*sx + ox
        sx, sy = Ws * (w / (b[2] - b[0])) / W, Hs * (h / (b[3] - b[1])) / H
        v[n] = [sx, (nx - b[0] * w / (b[2] - b[0])) / W, sy, (ny - b[1] * h / (b[3] - b[1])) / H]
    at.save(os.path.join(OUT, key + '.jpg'), quality=84, optimize=True, progressive=True)
    ent = dict(size=[W, H], v=v)
    if '_in' in v:
        s = v.pop('_in'); x, y, w, h = INNER[key]; ent['inner'] = [x / 2720 * s[0] + s[1], y / 1530 * s[2] + s[3], w / 2720 * s[0], h / 1530 * s[2]]
    tex[key] = ent; pal_parts.append((key, meta['swatch']))
    print(key, '배율 %.2f' % k, (W, H), '%.0f KB' % (os.path.getsize(os.path.join(OUT, key + '.jpg')) / 1024), '(원본 %.0f KB)' % (os.path.getsize(os.path.join(GEAR, key + '.jpg')) / 1024))
# 재질 견본
pal = Image.open(os.path.join(GEAR, 'pal.jpg')).convert('RGB'); Pw, Ph = pal.size
crops = {k: (int(s[0] * Pw), int(s[1] * Ph), int((s[0] + s[2]) * Pw), int((s[1] + s[3]) * Ph)) for k, s in pal_parts}
rects = [(k, b[2] - b[0], b[3] - b[1]) for k, b in crops.items()]
pos, H = pack(rects, 1024); W = max(pos[n][0] + w for n, w, h in rects)
at = Image.new('RGB', (W, H), (128, 128, 128))
for k, w, h in rects:
    at.paste(pal.crop(crops[k]), pos[k]); tex[k]['sw'] = [pos[k][0] / W, pos[k][1] / H, w / W, h / H]
at.save(os.path.join(OUT, 'pal.jpg'), quality=86, optimize=True)
print('pal', (W, H), '%.0f KB' % (os.path.getsize(os.path.join(OUT, 'pal.jpg')) / 1024))
json.dump(tex, open(os.path.join(OUT, 'tex.json'), 'w'))
