# 대원 선택 화면용 레이어: 캐릭터 시트의 정면 그림을 오려서 4장으로 나눔 (몸통·다리 / 머리 / 왼팔 / 오른팔)
#   python3 tools/op_layers.py <시트 폴더>
#   시트 폴더: base_on.jpg base_off.jpg heavy_on.jpg heavy_off.jpg colossal_on.jpg colossal_off.jpg
#   결과: assets/ops/<캐릭터>_<레이어>.webp + assets/ops/ops.json (레이어 위치 · 회전 중심 · 1m 당 픽셀)
#         assets/ops/tat_<대원>.jpg : 1인칭 팔뚝용 문신 무늬 (정면 그림의 맨 팔뚝을 잘라 그늘을 지운 배율 그림)
# 레이어는 서로 겹치는 부분(어깨 · 목)을 남겨 두고 가장자리를 부드럽게 흐려서, 조금 돌려도 틈이 보이지 않음.
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'ops')
os.makedirs(OUT, exist_ok=True)
HEIGHT = {'base': 1.80, 'heavy': 1.90, 'colossal': 2.05}

def figure(a):
    """가장 왼쪽의 서 있는 큰 덩어리 (= 정면 그림): 마스크 · 범위"""
    L = a.mean(-1); C = a.max(-1) - a.min(-1); bg = np.median(L)
    m = (L < bg - 38) | ((C > 22) & (L < bg - 8))
    m = ndi.binary_opening(m, iterations=2)
    H, W = m.shape
    lab, n = ndi.label(m); sl = ndi.find_objects(lab); ar = ndi.sum(m, lab, range(1, n + 1))
    figs = [(s, i + 1) for i, s in enumerate(sl) if ar[i] > 0.002 * H * W and (s[0].stop - s[0].start) > 0.45 * H]
    figs.sort(key=lambda t: t[0][1].start)
    s, li = figs[0]
    c = lab == li
    # 발밑 바닥 그림자: 아래쪽 5% 안의 무채색 · 밝은 회색은 대원이 아님 (군화 밑창 아래 회색 얼룩)
    ys = np.nonzero(c.any(1))[0]; y0, y1 = ys.min(), ys.max() + 1; Hf = y1 - y0
    Y = np.arange(H)[:, None]
    shadow = c & (Y > y1 - 0.05 * Hf) & (C < 16) & (L > bg - 80)
    c = ndi.binary_opening(c & ~shadow, iterations=2)
    lab2, n2 = ndi.label(c); sz = ndi.sum(c, lab2, range(1, n2 + 1)); c = lab2 == (int(np.argmax(sz)) + 1) if n2 > 1 else c
    filled = ndi.binary_fill_holes(ndi.binary_closing(c, iterations=2) | c)
    # 머리 · 헬멧 윗부분: 밝게 빛나는 헬멧 꼭대기가 배경으로 빠져 생긴 홈을 메움 (위쪽 18% 만, 팔 사이 틈은 그대로)
    top = Y < y0 + 0.18 * Hf
    disk = np.hypot(*np.mgrid[-7:8, -7:8]) <= 7
    filled |= ndi.binary_fill_holes(ndi.binary_closing(np.pad(filled, 8), structure=disk)[8:-8, 8:-8]) & top
    for y in range(y0, int(y0 + 0.13 * Hf)):   # 머리는 볼록한 모양: 줄마다 왼쪽 끝 ~ 오른쪽 끝을 채움 (헬멧 꼭대기 홈)
        xs = np.nonzero(filled[y])[0]
        if len(xs): filled[y, xs.min():xs.max() + 1] = True
    hole = filled & ~c; hl, hn = ndi.label(hole)          # 막힌 틈 (팔과 몸 사이 등) 이 배경색이면 비움
    if hn:
        ha = ndi.sum(hole, hl, range(1, hn + 1)); hm = np.asarray(ndi.median(L, hl, range(1, hn + 1)))
        keep = np.zeros(hn + 1, bool); keep[1:] = (ha > 60) & (hm > bg - 30); filled &= ~keep[hl]
    ys, xs = np.nonzero(filled)
    return filled, (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1), bg

def soft_alpha(a, m, bg):
    """가장자리를 3~4px 에 걸쳐 부드럽게 투명하게 (딱딱한 윤곽선 없이 배경에 녹아듦).
       가장자리 색은 가장 가까운 안쪽 픽셀 색 (배경 회색이 섞인 밝은 테두리 제거)"""
    inner = ndi.binary_erosion(m, iterations=3)
    al = ndi.gaussian_filter(ndi.binary_erosion(m, iterations=1).astype(np.float32), 1.4)
    al = np.clip((al - 0.08) / 0.84, 0, 1) * m
    _, (iy, ix) = ndi.distance_transform_edt(~inner, return_indices=True)
    col = np.where((m & ~inner)[..., None], a[iy, ix], a)
    return al, col

def runs(row):
    lab, n = ndi.label(row); out = []
    for i in range(1, n + 1):
        idx = np.nonzero(lab == i)[0]; out.append((int(idx[0]), int(idx[-1])))
    return out

def ramp(x, a, b):
    return np.clip((x - a) / (b - a), 0, 1)

def split(m, box, ppm):
    x0, y0, x1, y1 = box; H, W = m.shape
    cx = (x0 + x1) / 2
    Y = np.arange(H)[:, None] * np.ones((1, W)); X = np.ones((H, 1)) * np.arange(W)[None, :]
    # 목: 머리 꼭대기 0.14~0.32m 아래에서 가장 좁은 줄
    best = None
    for y in range(int(y0 + 0.14 * ppm), int(y0 + 0.32 * ppm)):
        rr = [r for r in runs(m[y]) if r[0] <= cx <= r[1]]
        if rr:
            w = rr[0][1] - rr[0][0]
            if best is None or w < best[0]: best = (w, y, rr[0])
    neckY = best[1]; neck = best[2]
    arms = {}
    for side in (-1, 1):   # -1: 그림 왼쪽 팔
        region = np.zeros_like(m)
        yA = None
        for y in range(neckY + int(0.15 * ppm), int(y0 + 0.65 * (y1 - y0))):
            rr = runs(m[y]); ctr = [r for r in rr if r[0] <= cx <= r[1]]
            if not ctr: continue
            out = [r for r in rr if (r[1] < ctr[0][0] if side < 0 else r[0] > ctr[0][1])]
            ok = len(out) > 0
            if ok:
                ok2 = True
                for yy in range(y, y + 15):
                    rr2 = runs(m[yy]); c2 = [r for r in rr2 if r[0] <= cx <= r[1]]
                    if not c2 or not [r for r in rr2 if (r[1] < c2[0][0] if side < 0 else r[0] > c2[0][1])]: ok2 = False; break
                if ok2: yA = y; break
        rr = runs(m[yA]); ctr = [r for r in rr if r[0] <= cx <= r[1]][0]
        arm = max([r for r in rr if r[1] < ctr[0]], key=lambda r: r[1]) if side < 0 else min([r for r in rr if r[0] > ctr[1]], key=lambda r: r[0])
        cut = (arm[1] + ctr[0]) / 2 if side < 0 else (arm[0] + ctr[1]) / 2
        prev = arm; inner = arm[1] if side < 0 else arm[0]
        for y in range(yA, y1):
            rr = runs(m[y]); cand = [r for r in rr if r[0] <= prev[1] and r[1] >= prev[0]]
            if not cand: break
            r = min(cand, key=lambda r: abs((r[0] + r[1]) / 2 - (prev[0] + prev[1]) / 2))
            if side < 0:
                if r[1] > inner + 6: r = (r[0], inner)        # 손이 허벅지에 닿음: 위 줄의 안쪽 경계에서 자름
                else: inner = r[1]
            else:
                if r[0] < inner - 6: r = (inner, r[1])
                else: inner = r[0]
            pc = (prev[0] + prev[1]) / 2
            if not (r[0] - 4 <= pc <= r[1] + 4) and y > yA + 0.3 * ppm: break
            region[y, r[0]:r[1] + 1] = True; prev = r
        region = ndi.binary_dilation(region, iterations=2) & m
        capTop = yA - 0.17 * ppm
        side_ok = (X < cut) if side < 0 else (X > cut)
        cap = m & side_ok & (Y >= capTop) & (Y < yA)
        hard = region | cap
        # 팔 레이어 투명도: 어깨 윗부분은 0.06m 에 걸쳐 흐려짐, 몸 쪽 자른 선도 6px 흐림
        fx = ramp(X, cut - 1, cut - 9) if side < 0 else ramp(X, cut + 1, cut + 9)
        fa = ramp(Y, capTop, capTop + 0.06 * ppm) * np.where(Y < yA, fx, 1.0)
        pivot = (cut + side * 0.06 * ppm, yA - 0.07 * ppm)
        arms[side] = dict(hard=hard, fade=fa, below=region & (Y >= yA - 2), pivot=pivot, yA=yA)
    neckP = ((neck[0] + neck[1]) / 2, neckY)
    return neckY, neckP, arms

def crop_save(name, col, al):
    ys, xs = np.nonzero(al > 0.01)
    bx = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    rgba = np.dstack([col, al * 255]).astype(np.uint8)[bx[1]:bx[3], bx[0]:bx[2]]
    Image.fromarray(rgba, 'RGBA').save(os.path.join(OUT, name + '.webp'), quality=88, method=6)
    return bx

CUFF_Y = {'heavy': 581, 'colossal': 574}   # 정면 그림(헬멧 버전, 2000px 시트)에서 왼팔 장갑 끝단 줄

def tattoo(a, al, who, ppm):
    """맨 팔뚝(장갑 끝단에서 팔꿈치 쪽 0.25m)을 펼쳐 그늘을 지운 배율 그림 (1 = 피부 그대로, 어두울수록 문신)
       세로: 위 = 팔꿈치, 아래 = 손목 · 가로: 팔뚝 앞면 가운데 80%"""
    y1 = CUFF_Y[who]; y0 = int(y1 - 0.25 * ppm); NV, NU = y1 - y0, 96
    out = np.zeros((NV, NU, 3), np.float32)
    for i, y in enumerate(range(y0, y1)):
        xi = np.nonzero(al[y] > 0.6)[0]
        l, r = xi.min(), xi.max(); w = r - l
        xx = np.linspace(l + 0.1 * w, r - 0.1 * w, NU)
        out[i] = np.array([np.interp(xx, np.arange(a.shape[1]), a[y, :, c]) for c in range(3)]).T
    lum = out.mean(-1)
    bu = ndi.gaussian_filter1d(np.percentile(lum, 85, axis=0), 4)           # 가로 그늘 (원통 명암)
    bv = ndi.gaussian_filter1d(np.percentile(lum, 85, axis=1), 6)           # 세로 그늘
    base = bu[None, :] * bv[:, None] / np.percentile(lum, 85)
    skin = out[lum > np.percentile(lum, 70)].mean(0)                       # 피부색: 밝은 30%
    mult = np.clip(out / base[..., None] / (skin / skin.mean())[None, None, :] , 0.12, 1.0)
    return (mult * 255).astype(np.uint8), skin / 255

def main():
    meta = {}
    tats = {}
    for who in ('base', 'heavy', 'colossal'):
        for helm in ('on', 'off'):
            key = f'{who}_{helm}'
            a = np.asarray(Image.open(os.path.join(SRC, key + '.jpg')).convert('RGB')).astype(np.float32)
            m, box, bg = figure(a)
            ppm = (box[3] - box[1]) / (HEIGHT[who] + (0.03 if helm == 'on' else 0))
            neckY, neckP, arms = split(m, box, ppm)
            al, col = soft_alpha(a, m, bg)
            if helm == 'on':   # 헬멧 버전: 레이어는 만들지 않고 문신 무늬만
                if who != 'base':
                    img, sk = tattoo(a, al * arms[-1]['hard'], who, ppm)
                    Image.fromarray(img).resize((128, 256), Image.LANCZOS).save(os.path.join(OUT, f'tat_{who}.jpg'), quality=90)
                    tats[who] = [round(float(v), 4) for v in sk]
                continue
            H, W = m.shape; Y = np.arange(H)[:, None] * np.ones((1, W))
            ov = 0.025 * ppm
            headA = al * ramp(Y, neckY + ov, neckY - ov)            # 머리: 목 아래로 흐려짐
            bodyA = al * ramp(Y, neckY - ov, neckY + ov)            # 몸: 목 위는 없음 (머리를 돌려도 겹쳐 보이지 않게)
            for s in arms.values(): bodyA = bodyA * (1 - s['below'])
            L = {}
            L['body'] = crop_save(key + '_body', col, bodyA)
            L['head'] = crop_save(key + '_head', col, headA)
            for s, nm in ((-1, 'armL'), (1, 'armR')):
                L[nm] = crop_save(f'{key}_{nm}', col, al * arms[s]['hard'] * arms[s]['fade'])
            meta[key] = dict(box=[int(v) for v in box], ppm=float(ppm), height=HEIGHT[who], layers=L,
                             neck=[float(v) for v in neckP], shoulderL=[float(v) for v in arms[-1]['pivot']], shoulderR=[float(v) for v in arms[1]['pivot']],
                             armpit=float((arms[-1]['yA'] + arms[1]['yA']) / 2))
            print(key, 'ppm %.0f' % ppm, 'neck', neckY, 'armpits', arms[-1]['yA'], arms[1]['yA'])
    meta['_skin'] = tats
    json.dump(meta, open(os.path.join(OUT, 'ops.json'), 'w'), indent=1)

if __name__ == '__main__':
    main()
