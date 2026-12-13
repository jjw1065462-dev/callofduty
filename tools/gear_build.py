# 장비 3D 시트용 모델 만들기: 제공된 장비 사진(정면·뒷면·옆·위·아래)의 윤곽으로 모양을 깎고(시각 외피),
# 텍스처는 같은 사진을 그대로 투영해서 씀 (사진은 그대로, 사진마다 어느 쪽에서 본 것인지만 정해 줌)
#   python3 tools/gear_build.py <사진 폴더> [항목...]
#   사진 폴더: glove.png bala.png pants.png vest.png pal.png shirt.png glass.png (원본 2720x1530)
#   결과: assets/gear/<항목>.json · <항목>.bin · <항목>.jpg (원본 사진을 그대로 JPG로)
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage import measure
import fast_simplification as fsimp

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'gear')
os.makedirs(OUT, exist_ok=True)
X, Y, Z = np.eye(3)

# 보기 정의: box = 사진에서 그 보기가 있는 칸 (px), right/down = 사진의 오른쪽 · 아래가 가리키는 물체 축, cam = 사진기 쪽 방향
#   hull: 모양 깎기에 씀, tex: 텍스처 투영에 씀, open: 사진 속 검은 구멍(입구)을 이 깊이(m)만큼 파냄
#   above: 이 꺾은선(칸 안 px) 위쪽은 지움 — 옆 사진에 원근으로 함께 찍힌 건너편 선글라스 다리
def V(box, right, down, cam, hull=True, tex=True, open=0.0, thr=None, lens=None, above=None):
    return dict(box=box, right=right, down=down, cam=cam, hull=hull, tex=tex, open=open, thr=thr, lens=lens, above=above)

ITEMS = {
    'bala': dict(tris=24000, hollow=(0.12, 0.007), title='복면 (발라클라바)', height=0.37, res=0.0022, p=2.4, swatch=0, views=dict(
        F=V((360, 100, 740, 720), X, -Y, Z, open=0.05),
        B=V((1170, 100, 1550, 680), -X, -Y, -Z),
        L=V((1920, 100, 2380, 720), -Z, -Y, X),
        R=V((340, 820, 800, 1440), Z, -Y, -X),
        T=V((1160, 880, 1560, 1410), X, Z, Y),
        U=V((1980, 840, 2360, 1380), X, -Z, -Y, hull=False))),   # 아래 사진은 원근이 커서 모양엔 안 씀
    'glass': dict(tris=16000, title='선글라스', width=0.148, res=0.0007, p=0, swatch=1, thru='T', views=dict(
        F=V((130, 270, 850, 530), X, -Y, Z),
        L=V((1850, 250, 2640, 530), -Z, -Y, X, above=[(245, 95), (375, 110), (450, 115), (525, 128), (600, 150), (625, 160), (650, 170), (675, 180), (700, 190), (790, 215)]),   # 위쪽 다리 = 건너편 다리
        R=V((90, 930, 870, 1210), Z, -Y, -X, above=[(0, 205), (60, 190), (85, 186), (110, 180), (135, 170), (160, 160), (185, 150), (260, 128), (335, 115), (410, 110), (540, 95)]),
        T=V((1010, 710, 1710, 1440), -X, -Z, Y, lens=80),     # 위·아래 사진에서 테 안쪽으로 비쳐 보이는 렌즈는 빈 곳
        U=V((1880, 710, 2580, 1440), X, -Z, -Y, lens=80))),
    'shirt': dict(tris=36000, title='전술 셔츠', height=0.74, res=0.0035, p=2.6, swatch=3, views=dict(
        F=V((110, 130, 910, 700), X, -Y, Z),
        B=V((965, 125, 1755, 695), -X, -Y, -Z),
        L=V((2080, 125, 2350, 690), -Z, -Y, X),
        R=V((375, 830, 640, 1380), Z, -Y, -X),
        T=V((960, 980, 1760, 1290), X, Z, Y, hull=True),
        U=V((1815, 985, 2605, 1275), X, -Z, -Y, hull=False))),
    'vest': dict(tris=36000, title='돌격 조끼 (플레이트 캐리어)', height=0.52, res=0.003, p=2.2, swatch=4, views=dict(
        F=V((205, 105, 815, 715), X, -Y, Z),
        B=V((1060, 110, 1660, 700), -X, -Y, -Z),
        L=V((1955, 110, 2450, 705), -Z, -Y, X),
        R=V((270, 825, 770, 1400), Z, -Y, -X),
        T=V((1050, 875, 1670, 1405), X, Z, Y),
        U=V((1905, 875, 2525, 1385), X, -Z, -Y))),
    'glove': dict(tris=20000, model=dict(kind='hand', side='L', glove=0.0028), hollow=(0.045, 0.0028), title='전술 장갑', height=0.27, res=0.0012, p=2.4, swatch=10, views=dict(
        F=V((280, 100, 780, 840), X, -Y, Z),
        B=V((1130, 100, 1650, 860), X, -Y, -Z, hull=False),   # 손바닥 사진은 손등 사진과 좌우가 같은 방향 (엄지가 오른쪽). 손가락 자세가 달라 모양엔 안 씀
        S=V((2000, 100, 2385, 855), Z, -Y, X))),     # 엄지 쪽 옆모습 (손등이 오른쪽)
    # 군화 (왼발): +Z = 발끝. 안쪽(내측) 옆 사진은 좌우가 뒤집혀 찍혀 있어 바깥쪽 사진과 같은 방향(발끝 오른쪽)으로 씀
    #   크기: 지금 병사 모델 군화 길이 33.5cm 에 맞춤 (높이 = 33.5 × 사진 높이/길이)
    'boot': dict(tris=20000, title='전술 군화', height=0.259, res=0.0016, p=2.6, swatch=11, views=dict(
        F=V((230, 80, 475, 510), X, -Y, Z),
        B=V((880, 80, 1120, 510), -X, -Y, -Z),
        R=V((1360, 80, 1925, 510), Z, -Y, -X),      # 바깥쪽 (외측)
        L=V((85, 590, 645, 1020), Z, -Y, X),        # 안쪽 (내측, 뒤집힌 사진)
        T=V((715, 700, 1305, 960), -Z, X, Y, open=0.2),
        U=V((1360, 700, 1930, 960), -Z, -X, -Y))),
    'pants': dict(tris=36000, title='전술 바지', height=1.04, res=0.004, p=2.5, swatch=8, views=dict(
        F=V((320, 85, 645, 725), X, -Y, Z),
        B=V((1200, 80, 1520, 730), -X, -Y, -Z),
        L=V((2120, 85, 2350, 725), -Z, -Y, X),
        R=V((375, 805, 595, 1445), Z, -Y, -X))),
}
SWATCH = [(143, 332, 520, 718), (562, 336, 923, 712), (974, 338, 1330, 708), (1392, 333, 1758, 716), (1803, 333, 2171, 716), (2210, 334, 2578, 717),
          (145, 931, 556, 1343), (657, 935, 1053, 1337), (1159, 932, 1564, 1343), (1668, 935, 2069, 1340), (2176, 935, 2573, 1341)]
SWATCH_ID = {0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 8: 6, 9: 7, 10: 8, 11: 9, 12: 10}

def lum(a): return a[..., :3].mean(-1)

def view_masks(L, box, thr, lens=None, above=None):
    x0, y0, x1, y1 = box
    c = L[y0:y1, x0:x1]
    m = c < (thr or 172)
    m = ndi.binary_opening(m, iterations=2)
    lab, n = ndi.label(m)
    if n == 0: raise RuntimeError('빈 칸 %s' % (box,))
    ar = ndi.sum(m, lab, range(1, n + 1)); keep = np.zeros(n + 1, bool); keep[1:] = ar > 0.04 * ar.max()
    m = keep[lab]
    m = ndi.binary_closing(m, iterations=2) | m
    filled = ndi.binary_fill_holes(m)
    hole = filled & ~m
    hl, hn = ndi.label(hole)
    if hn:
        ha = ndi.sum(hole, hl, range(1, hn + 1)); hm = ndi.median(c, hl, range(1, hn + 1)); k2 = np.zeros(hn + 1, bool); k2[1:] = (ha > 600) | (np.asarray(hm) > 215); hole = k2[hl]   # 작은 구멍도 배경색이면 뚫린 곳 (빛 반사는 아님)
    if lens:   # 테 안쪽의 밝은 렌즈 면 (바깥 윤곽에 닿지 않는 덩어리) = 구멍
        lm = ndi.binary_opening(filled & (c > lens), iterations=2)
        rim = filled & ~ndi.binary_erosion(filled, iterations=5)
        ll, ln = ndi.label(lm)
        for i in range(1, ln + 1):
            cc = ll == i
            if cc.sum() > 2000 and not (cc & rim).any(): hole |= cc
    if above:   # 꺾은선 위쪽 지움 (꺾은선이 걸친 x 범위만)
        xs_ = np.arange(c.shape[1]); px, py = np.array(above, float).T
        lim = np.interp(xs_, px, py); lim[(xs_ < px.min()) | (xs_ > px.max())] = -1
        cut = np.arange(c.shape[0])[:, None] < lim[None, :]
        filled &= ~cut; hole &= ~cut; m &= ~cut
        lab2, n2 = ndi.label(filled)   # 잘려 떨어진 작은 조각 버림
        if n2 > 1: a2 = ndi.sum(filled, lab2, range(1, n2 + 1)); filled = lab2 == 1 + int(np.argmax(a2)); hole &= filled; m &= filled
    dark = filled & (c < 16)   # 입구 속은 거의 검정 (L≈9~13), 검은 천은 20~35
    dark = ndi.binary_opening(dark, iterations=3)
    dark = ndi.binary_fill_holes(ndi.binary_closing(dark, iterations=6))   # 입구 안에 남는 가는 줄 메움
    dl, dn = ndi.label(dark)
    if dn:
        da = ndi.sum(dark, dl, range(1, dn + 1)); k3 = np.zeros(dn + 1, bool); k3[1 + int(np.argmax(da))] = da.max() > 1500; dark = k3[dl]   # 가장 큰 입구 하나만
    ys, xs = np.nonzero(filled)
    bb = (xs.min() + x0, ys.min() + y0, xs.max() + 1 + x0, ys.max() + 1 + y0)
    inner = ndi.distance_transform_edt(filled & ~hole)   # 윤곽에서 안쪽으로 떨어진 거리 (px): 가장자리의 배경색이 묻지 않게 (반짝이는 작은 빛 반사는 안쪽으로 침)
    return dict(filled=filled, hole=hole, dark=dark, raw=m, inner=inner, bb=bb, off=(x0, y0))

def sample(img2d, off, px, py):
    x = np.clip(np.round(px).astype(int) - off[0], 0, img2d.shape[1] - 1)
    y = np.clip(np.round(py).astype(int) - off[1], 0, img2d.shape[0] - 1)
    ok = (px - off[0] >= 0) & (px - off[0] < img2d.shape[1]) & (py - off[1] >= 0) & (py - off[1] < img2d.shape[0])
    v = img2d[y, x]
    return np.where(ok, v, 0) if v.dtype != bool else (v & ok)

def disk(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]; return x * x + y * y <= r * r

def hand_labels(v, r, thumb_side):
    """손 사진 나누기: 0 바깥, 1 손바닥(굵은 몸통), 2 손가락, 3 엄지. 굵은 몸통 = 반지름 r 원으로 열기(opening)"""
    m = v['filled']; core = ndi.binary_opening(m, structure=disk(r))
    rest = m & ~ndi.binary_dilation(core, iterations=3)
    lab, n = ndi.label(rest); comps = []
    for i in range(1, n + 1):
        cc = lab == i
        if cc.sum() > 3000: comps.append((np.nonzero(cc)[1].mean(), cc))
    out = np.where(m, 1, 0).astype(np.uint8)
    if not comps: return out
    th = max(comps, key=lambda c: c[0] * thumb_side)[1]   # 엄지 = 엄지 쪽 끝 덩어리
    for _, cc in comps: out[cc] = 2
    out[th] = 3
    return out

def build(key):
    cfg = ITEMS[key]
    img = np.asarray(Image.open(os.path.join(SRC, key + '.png')).convert('RGB'))
    L = lum(img.astype(np.float32))
    views = cfg['views']
    for k, v in views.items(): v.update(view_masks(L, v['box'], v['thr'], v['lens'], v['above']))
    if cfg.get('model'):   # 모양을 다른 모델에서 가져옴 (장갑 = 병사 손): 사진은 텍스처 투영 · 자세 재기에만
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from gear_hand import hand_model
        gx, gy, gz, occ, ctr, ev = hand_model(cfg, views, hand_labels, sample)
        nx, ny, nz = len(gx), len(gy), len(gz); res = cfg['res']; F = views['F']; gr = [gx, gy, gz]
        ext = {0: ev[0], 1: ev[1], 2: ev[2]}
        print(key, 'grid', nx, ny, nz, 'ext', [round(float(e), 3) for e in ev])
        def proj(v, P):
            r = (P - ctr) @ v['right']; d = (P - ctr) @ v['down']
            return v['c'][0] + v['s'] * r, v['c'][1] + v['s'] * d
    else:
        # 물체 크기: 정면 칸의 윤곽 상자 (x · y), 옆에서 z
        F = views['F']; fbx0, fby0, fbx1, fby1 = F['bb']
        sF = cfg['height'] / (fby1 - fby0) if 'height' in cfg else cfg['width'] / (fbx1 - fbx0)
        ext = {0: (fbx1 - fbx0) * sF, 1: (fby1 - fby0) * sF, 2: None}
        # 각 보기의 사진 → 물체 대응: px = cx + s * (p·right - rc), py = cy + s * (p·down - dc)
        for k, v in views.items():
            bx0, by0, bx1, by1 = v['bb']; ai = [int(np.argmax(np.abs(v['right']))), int(np.argmax(np.abs(v['down'])))]
            wpx = [bx1 - bx0, by1 - by0]
            known = [i for i in (0, 1) if ext[ai[i]] is not None]
            if not known: raise RuntimeError('보기 %s: 크기 기준 축이 없음' % k)
            pick = 1 if 1 in known and ai[1] == 1 else known[0]
            if ai[0] == 1: pick = 0
            s = wpx[pick] / ext[ai[pick]]
            for i in (0, 1):
                if ext[ai[i]] is None: ext[ai[i]] = wpx[i] / s
            v['s'] = s; v['c'] = ((bx0 + bx1) / 2, (by0 + by1) / 2)
        lo = np.array([-ext[0] / 2, 0.0, -ext[2] / 2]); hi = np.array([ext[0] / 2, ext[1], ext[2] / 2])
        # 물체 좌표 중심 (각 축 0 = 가운데, y는 바닥 0)
        ctr = np.array([0.0, ext[1] / 2, 0.0])
        def proj(v, P):
            r = (P - ctr) @ v['right']; d = (P - ctr) @ v['down']
            return v['c'][0] + v['s'] * r, v['c'][1] + v['s'] * d
        res = cfg['res']; pad = 3 * res
        gx = np.arange(lo[0] - pad, hi[0] + pad, res); gy = np.arange(lo[1] - pad, hi[1] + pad, res); gz = np.arange(lo[2] - pad, hi[2] + pad, res)
        nx, ny, nz = len(gx), len(gy), len(gz)
        print(key, 'grid', nx, ny, nz, 'ext', [round(e, 3) for e in ext.values()])
        P = np.stack(np.meshgrid(gx, gy, gz, indexing='ij'), -1).reshape(-1, 3)
        occ = np.ones(len(P), bool)
        for k, v in views.items():
            if not v['hull']: continue
            px, py = proj(v, P); occ &= sample(v['filled'], v['off'], px, py)
        occ = occ.reshape(nx, ny, nz)
        # 둥근 단면: 정면 폭 × 옆 깊이 상자 안을 초타원으로 (윤곽은 그대로, 모서리만 둥글게)
        side = next((views[k] for k in ('L', 'S', 'R') if k in views and views[k]['hull']), None)
        if cfg['p'] and side is not None:
            Pxy = np.stack(np.meshgrid(gx, gy, indexing='ij'), -1).reshape(-1, 2)
            fo = sample(F['filled'], F['off'], *proj(F, np.c_[Pxy[:, 0], Pxy[:, 1], np.zeros(len(Pxy))])).reshape(nx, ny)
            Pzy = np.stack(np.meshgrid(gz, gy, indexing='ij'), -1).reshape(-1, 2)
            so = sample(side['filled'], side['off'], *proj(side, np.c_[np.zeros(len(Pzy)), Pzy[:, 1], Pzy[:, 0]])).reshape(nz, ny)
            pe = cfg['p']
            def runs(col):
                u = np.full(len(col), 9.0); lab, n = ndi.label(col)
                for i in range(1, n + 1):
                    idx = np.nonzero(lab == i)[0]; a, b = idx[0] - 0.5, idx[-1] + 0.5
                    u[idx] = (idx - (a + b) / 2) / ((b - a) / 2)
                return u
            for j in range(ny):
                ux = runs(fo[:, j]); vz = runs(so[:, j])
                occ[:, j, :] &= (np.abs(ux)[:, None] ** pe + np.abs(vz)[None, :] ** pe) <= 1.0
        # 마주 보는 두 사진 (위·아래, 왼·오른, 앞·뒤) 둘 다에서 뚫려 보이는 곳 (조끼 몸통·겨드랑이 구멍 등): 그 방향으로 관통
        gr = [gx, gy, gz]
        for a, b, ax in (('T', 'U', 1), ('L', 'R', 0), ('F', 'B', 2)):
            if a not in views or b not in views: continue
            o2 = [i for i in range(3) if i != ax]
            A2, B2 = np.meshgrid(gr[o2[0]], gr[o2[1]], indexing='ij')
            Q = np.zeros(A2.shape + (3,)); Q[..., o2[0]] = A2; Q[..., o2[1]] = B2; Q[..., ax] = ctr[ax]; Q = Q.reshape(-1, 3)
            hA = sample(views[a]['hole'], views[a]['off'], *proj(views[a], Q)); hB = sample(views[b]['hole'], views[b]['off'], *proj(views[b], Q))
            th = hA if (cfg.get('thru') == a) else (hA & hB)   # 선글라스: 아래 사진엔 렌즈가 어둡게 비쳐 구멍이 안 잡힘 → 위 사진만
            th = th.reshape(A2.shape)
            if th.any(): occ &= np.expand_dims(~th, ax); print('  관통 구멍', a + b, int(th.sum()))
        # 사진 속 검은 입구 (눈구멍 · 목 구멍): 사진기 쪽 첫 겉면부터 open 깊이만큼 파냄
        for k, v in views.items():
            if not v['open'] or not v['dark'].any(): continue
            ax = int(np.argmax(np.abs(v['cam']))); sgn = np.sign(v['cam'][ax])
            o = np.moveaxis(occ, ax, -1); o = o[..., ::-1] if sgn > 0 else o   # 마지막 축 = 사진기에서 멀어지는 방향
            gr = [gx, gy, gz]; others = [i for i in range(3) if i != ax]
            A, Bc = np.meshgrid(gr[others[0]], gr[others[1]], indexing='ij')
            Q = np.zeros(A.shape + (3,)); Q[..., others[0]] = A; Q[..., others[1]] = Bc; Q[..., ax] = ctr[ax]
            dk = sample(v['dark'], v['off'], *proj(v, Q.reshape(-1, 3))).reshape(A.shape)
            first = np.where(o.any(-1), o.argmax(-1), -1)
            nd = int(round(v['open'] / res)); kk = np.arange(o.shape[-1])
            cut = dk[..., None] & (first[..., None] >= 0) & (kk >= first[..., None]) & (kk < first[..., None] + nd)
            nw = max(1, int(round(0.004 / res)))   # 벽은 최소 4mm 남김 (사진 입구가 원근으로 넓게 보여 옆벽을 뚫지 않게)
            for q in (np.nonzero(cut.any(tuple(range(cut.ndim - 1))))[0] if ax == 1 else []):   # 위·아래로 파는 입구(군화 목)만: 앞 사진 눈구멍은 그대로
                cut[..., q] &= ndi.binary_erosion(o[..., q], iterations=nw)
            o &= ~cut
            o = o[..., ::-1] if sgn > 0 else o
            occ = np.moveaxis(o, -1, ax); print('  입구', k, int(dk.sum()))
    if cfg.get('hollow'):   # 목 구멍: 아래에서 깊이 d까지 안쪽을 벽 두께 w만 남기고 비움 (아래 사진은 원근이라 윤곽으로 못 씀)
        d, w = cfg['hollow']; nw = max(1, int(round(w / res)))
        ys = np.nonzero(occ.any((0, 2)))[0]; y0 = ys.min()
        for j in range(y0, min(occ.shape[1], y0 + int(round(d / res)))):
            occ[:, j, :] &= ~ndi.binary_erosion(occ[:, j, :], iterations=nw)
    lab, n = ndi.label(occ)   # 떨어져 나온 부스러기 제거
    if n > 1:
        sz = ndi.sum(occ, lab, range(1, n + 1)); kp = np.zeros(n + 1, bool); kp[1:] = sz > 0.01 * sz.max(); occ = kp[lab]
    if os.environ.get('GDBG'):   # 확인용
        np.save(os.path.join(os.environ['GDBG'], 'occ_' + key + '.npy'), occ)
    # 겉면 그물
    f = ndi.gaussian_filter(occ.astype(np.float32), 0.9)
    vs, fc, _, _ = measure.marching_cubes(f, 0.5)
    vs = np.c_[np.interp(vs[:, 0], np.arange(nx), gx), np.interp(vs[:, 1], np.arange(ny), gy), np.interp(vs[:, 2], np.arange(nz), gz)]
    fc = fc[:, ::-1].copy()   # 바깥 향하게
    target = cfg.get('tris', 60000)
    if len(fc) > target:
        vs, fc = fsimp.simplify(vs.astype(np.float32), fc.astype(np.int32), 1 - target / len(fc))
    vs = vs.astype(np.float64); fc = fc.astype(np.int64)
    # 줄인 그물의 톱니(뾰족 삼각형)를 부피 그대로 고르게 (Taubin): 입혔을 때 그늘이 지그재그로 구겨져 보이던 것
    nm = cfg.get('msmooth', 6)
    if nm:
        import scipy.sparse as sp
        ii = np.r_[fc[:, 0], fc[:, 1], fc[:, 2], fc[:, 1], fc[:, 2], fc[:, 0]]; jj = np.r_[fc[:, 1], fc[:, 2], fc[:, 0], fc[:, 0], fc[:, 1], fc[:, 2]]
        Adj = sp.coo_matrix((np.ones(len(ii)), (ii, jj)), shape=(len(vs), len(vs))).tocsr(); Adj.data[:] = 1
        dg = np.asarray(Adj.sum(1)).ravel(); dg[dg == 0] = 1
        for it in range(nm * 2):
            lam = 0.5 if it % 2 == 0 else -0.53
            vs = vs + lam * ((Adj @ vs) / dg[:, None] - vs)
    # 정점 법선
    fn = np.cross(vs[fc[:, 1]] - vs[fc[:, 0]], vs[fc[:, 2]] - vs[fc[:, 0]])
    nrm = np.zeros_like(vs)
    for i in range(3): np.add.at(nrm, fc[:, i], fn)
    nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-12
    # 보기마다 가중치: 보임(깊이) × 겉면이 사진기를 향하는 정도 × 윤곽 가장자리에서 떨어진 정도
    # 가중치용 법선은 흐린 부피장의 기울기로: 줄인 그물의 톱니 삼각형 법선이 들쭉날쭉해 보기 선택이 지그재그로 바뀌던 것 방지
    if cfg.get('fieldn', True):
        fb = ndi.gaussian_filter(occ.astype(np.float32), 2.0); gd = np.gradient(fb)
        ci = [np.interp(vs[:, i], [gx, gy, gz][i], np.arange(len([gx, gy, gz][i]))) for i in range(3)]
        gn = -np.stack([ndi.map_coordinates(gd[i], ci, order=1) for i in range(3)], 1)
        ln = np.linalg.norm(gn, axis=1, keepdims=True); ok = ln[:, 0] > 1e-4
        nrm = np.where(ok[:, None], gn / (ln + 1e-12), nrm)
    tv = [k for k in views if views[k]['tex']]
    Wt = np.zeros((len(vs), 6), np.float32); meta = []
    for vi, k in enumerate(tv):
        v = views[k]; ax = int(np.argmax(np.abs(v['cam']))); sgn = np.sign(v['cam'][ax])
        o = np.moveaxis(occ, ax, -1); gr = [gx, gy, gz]; others = [i for i in range(3) if i != ax]
        # 사진기 쪽 첫 겉면 깊이 (사진기 방향 좌표)
        has = o.any(-1)
        if sgn > 0: firstc = np.where(has, gr[ax][o.shape[-1] - 1 - o[..., ::-1].argmax(-1)], -9)
        else: firstc = np.where(has, gr[ax][o.argmax(-1)], 9)
        i0 = np.clip(np.round((vs[:, others[0]] - gr[others[0]][0]) / res).astype(int), 0, len(gr[others[0]]) - 1)
        i1 = np.clip(np.round((vs[:, others[1]] - gr[others[1]][0]) / res).astype(int), 0, len(gr[others[1]]) - 1)
        # 이웃 칸 중 가장 사진기 쪽 (모서리에서 깜빡이지 않게)
        fc3 = ndi.maximum_filter(firstc, 3) if sgn > 0 else ndi.minimum_filter(firstc, 3)
        dep = (vs[:, ax] - fc3[i0, i1]) * sgn          # 0 = 첫 겉면, 음수 = 안쪽
        vis = np.clip((dep + 4 * res) / (2 * res), 0, 1)
        px, py = proj(v, vs)
        inner = sample(v['inner'], v['off'], px, py)
        edge = np.clip((inner - 3) / 9, 0, 1)
        facing = np.clip(nrm @ v['cam'], 0, 1) ** 2
        Wt[:, vi] = vis * edge * facing
        if os.environ.get('GPROBE'):
            q = np.array(json.loads(os.environ['GPROBE'])); ii = np.argmin(((vs - q) ** 2).sum(1)); print('   probe', k, np.round(vs[ii], 3), 'vis %.2f edge %.2f facing %.2f inner %.1f dep %.4f' % (vis[ii], edge[ii], facing[ii], inner[ii], dep[ii]), 'n', np.round(nrm[ii], 2))
        W_, H_ = img.shape[1], img.shape[0]
        # 셰이더: uv = (A·p + a, B·p + b) / (그림 크기)
        A = v['s'] * v['right'] / W_; a = (v['c'][0] - v['s'] * (ctr @ v['right'])) / W_
        B = v['s'] * v['down'] / H_; b = (v['c'][1] - v['s'] * (ctr @ v['down'])) / H_
        meta.append(dict(name=k, A=[*map(float, A), float(a)], B=[*map(float, B), float(b)]))
    print('  정점', len(vs), '면', len(fc), '사진 가중치 없는 정점', int((Wt.sum(1) < 0.05).sum()))
    # 저장
    pos = vs.astype(np.float32); idx = fc.astype(np.uint32 if len(vs) > 65535 else np.uint16)
    # 사진 가중치를 면 이웃끼리 몇 번 고르게: 보기가 바뀌는 경계(가려짐·윤곽 칸 단위)가 톱니처럼 끊겨 옷이 찢긴 듯 보이던 것 → 부드럽게 섞임
    ns = cfg.get('wsmooth', 3)
    if ns:
        import scipy.sparse as sp
        F_ = fc.astype(np.int64); ii = np.r_[F_[:, 0], F_[:, 1], F_[:, 2], F_[:, 1], F_[:, 2], F_[:, 0]]; jj = np.r_[F_[:, 1], F_[:, 2], F_[:, 0], F_[:, 0], F_[:, 1], F_[:, 2]]
        Adj = sp.coo_matrix((np.ones(len(ii)), (ii, jj)), shape=(len(vs), len(vs))).tocsr(); Adj.data[:] = 1
        dg = np.asarray(Adj.sum(1)).ravel(); dg[dg == 0] = 1
        for _ in range(ns): Wt = 0.5 * Wt + 0.5 * (Adj @ Wt) / dg[:, None]
    w8 = np.clip(Wt * 255, 0, 255).astype(np.uint8)
    with open(os.path.join(OUT, key + '.bin'), 'wb') as fo:
        fo.write(pos.tobytes()); fo.write(w8.tobytes()); fo.write(idx.tobytes())
    sw = SWATCH[SWATCH_ID[cfg['swatch']]]; pw, ph = 2720, 1530
    swr = [(sw[0] + 0.2 * (sw[2] - sw[0])) / pw, (sw[1] + 0.2 * (sw[3] - sw[1])) / ph, 0.6 * (sw[2] - sw[0]) / pw, 0.6 * (sw[3] - sw[1]) / ph]
    js = dict(key=key, title=cfg['title'], image=key + '.jpg', nv=len(vs), nf=len(fc), idx16=bool(len(vs) <= 65535),
              views=meta, size=[float(ext[0]), float(ext[1]), float(ext[2])], swatch=swr, swatchSize=0.06)
    for k in ('origin', 'hand'):
        if cfg.get(k): js[k] = cfg[k]
    json.dump(js, open(os.path.join(OUT, key + '.json'), 'w'), ensure_ascii=False)
    Image.fromarray(img).save(os.path.join(OUT, key + '.jpg'), quality=93)

if __name__ == '__main__':
    keys = sys.argv[2:] or list(ITEMS)
    for k in keys: build(k)
    if not sys.argv[2:] or 'pal' in keys:
        Image.open(os.path.join(SRC, 'pal.png')).convert('RGB').save(os.path.join(OUT, 'pal.jpg'), quality=93)
