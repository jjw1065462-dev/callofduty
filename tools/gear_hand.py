# 장갑 = 병사 모델의 손 (js/enemies/skinLayer.js 의 손: 손바닥 타원 + 손가락 마디 원뿔대, 기본 자세 관절 위치)
#   tools/soldier_hand.json: 인체 뷰어(anatomy.html)에서 피부를 켜고 skinLayer 의 HAND 를 그대로 뽑은 값 (월드 좌표, 운동형 체형)
# 사진(손등·엄지 쪽 옆)에서 손가락·엄지 각도만 재서 병사 손을 그 자세로 굽히고, 장갑 두께 + 손목 커프를 더함
import json, os
import numpy as np
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))

def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)

def rot(axis, ang):
    a = np.asarray(axis, float); a = a / np.linalg.norm(a); c, s = np.cos(ang), np.sin(ang); x, y, z = a
    return np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s],
                     [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s],
                     [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]])

def rot_to(u, v):   # u → v 로 돌리는 최소 회전
    u = u / np.linalg.norm(u); v = v / np.linalg.norm(v); ax = np.cross(u, v); s = np.linalg.norm(ax)
    return np.eye(3) if s < 1e-9 else rot(ax, np.arctan2(s, u @ v))

def load_hand(side='L'):
    d = json.load(open(os.path.join(HERE, 'soldier_hand.json')))[side]
    h = np.array(d['h']); E = np.array([d['T0'], d['F'], d['Dd']])   # 손 좌표: x = 엄지 쪽, y = 손가락 쪽, z = 손등 쪽
    loc = lambda p: E @ (np.array(p) - h)
    return dict(pa=loc(d['pa']), pb=loc(d['pb']), fingers=[dict(J=np.array([loc(j) for j in f['J']]), rs=np.array(f['rs'])) for f in d['fingers']])

def comp_angle(mask_xy):
    """덩어리 주축 방향: 사진 (x 오른쪽, y 아래) → 위쪽(+) 기준 기울기 각 (오른쪽으로 기울면 +)"""
    ys, xs = np.nonzero(mask_xy); P = np.c_[xs - xs.mean(), -(ys - ys.mean())]
    w, V = np.linalg.eigh(P.T @ P); d = V[:, -1]
    if d[1] < 0: d = -d
    return np.arctan2(d[0], d[1]), (xs.mean(), ys.mean())

def centerline(mask, rows):
    return np.array([np.nonzero(mask[r])[0].mean() if mask[r].any() else np.nan for r in rows])

def measure(views, hand_labels):
    F, S = views['F'], views['S']
    lf = hand_labels(F, 58, 1); ls = hand_labels(S, 50, -1)
    # 손등: 손가락 4개 (x 순서: 새끼 → 검지) · 엄지
    lab, n = ndi.label(lf == 2); comps = [lab == i for i in range(1, n + 1) if (lab == i).sum() > 3000]
    comps.sort(key=lambda c: np.nonzero(c)[1].mean())
    ang = [comp_angle(c)[0] for c in comps]
    tips = []; fw = []
    for c in comps:   # 손가락 끝 (맨 위 10px 의 가운데), 손가락 폭 (줄마다 폭의 중앙값)
        ys, xs = np.nonzero(c); t = ys.min(); tips.append(xs[ys < t + 10].mean())
        fw.append(np.median(c.sum(1)[c.sum(1) > 0]))
    core = lf == 1; rows = np.nonzero(core.any(1))[0]; r0, r1 = rows.min(), rows.max()
    palm_rows = np.arange(int(r0 + 0.35 * (r1 - r0)), int(r0 + 0.7 * (r1 - r0)))
    cl = centerline(core, palm_rows); ok = ~np.isnan(cl)
    tiltF = np.arctan2(-np.polyfit(palm_rows[ok], cl[ok], 1)[0], 1)   # 손바닥 축 기울기 (x/위)
    if len(ang) == 4: tiltF = ang[2]   # 손바닥 윤곽은 엄지두덩 때문에 치우침 → 곧게 선 가운데 손가락을 손 축으로
    def base_tip(cm, core_m):   # 엄지: 손바닥에 붙은 뿌리 가운데 → 가장 먼 끝
        ys, xs = np.nonzero(cm); nb = ndi.binary_dilation(core_m, iterations=6)[ys, xs]
        bx, by = (xs[nb].mean(), ys[nb].mean()) if nb.any() else (xs.mean(), ys.max())
        k = np.argmax((xs - bx) ** 2 + (ys - by) ** 2); return np.arctan2(xs[k] - bx, by - ys[k])
    angT = base_tip(lf == 3, lf == 1)
    rowsF = np.nonzero(F['filled'].any(1))[0]; bF = rowsF.max(); HF = bF - rowsF.min()
    palmW = np.median([F['filled'][int(r)].sum() for r in np.linspace(bF - 0.3 * HF, bF - 0.2 * HF, 8)])
    # 옆: 손등 쪽(오른쪽) 기준. 손바닥 축, 손가락 다발 끝 방향, 엄지 방향
    body = (ls > 0) & (ls != 3); rows = np.nonzero(body.any(1))[0]; top, bot = rows.min(), rows.max(); H = bot - top
    pr = np.arange(int(top + 0.55 * H), int(top + 0.78 * H)); fr = np.arange(int(top + 0.03 * H), int(top + 0.3 * H))
    dorsal = np.array([np.nonzero(body[r])[0].max() if body[r].any() else np.nan for r in range(body.shape[0])])
    def slope(rr):
        v = dorsal[rr]; ok = ~np.isnan(v); return -np.polyfit(rr[ok], v[ok], 1)[0]   # dx/d(위)
    tiltS = np.arctan(slope(pr)); fingS = np.arctan(slope(fr))
    angTS = base_tip(ls == 3, (ls > 0) & (ls != 3))
    return dict(palmW=palmW, fingers=ang, tips=tips, fw=float(np.mean(fw)) if fw else 1.0, tiltF=tiltF, thumbF=angT, tiltS=tiltS, fingS=fingS, thumbS=angTS, labF=lf, labS=ls)

def pose(hd, m, g=0.0028):
    fs = [dict(J=f['J'].copy(), rs=f['rs']) for f in hd['fingers']]
    # 손가락 벌림: 손등 사진 각도 (손바닥 축 기준) 로 첫마디부터 돌림 (z 축 = 손등 방향 축)
    if len(m['fingers']) == 4:
        for i, a in zip([4, 3, 2, 1], m['fingers']):   # 새끼, 약지, 중지, 검지
            J = fs[i]['J']; d = J[3] - J[0]; cur = np.arctan2(d[0], d[1])
            # 손등 사진은 손등 쪽에서 봄 → 사진 오른쪽 = +x (엄지 쪽). 기울기 부호: 사진 오른쪽 기울기 = +x
            tgt = a - m['tiltF']
            R = rot([0, 0, 1], -(tgt - cur)); fs[i]['J'] = (J - J[0]) @ R.T + J[0]
    # 손가락 벌림 2: 사진의 손가락 끝 사이 간격 (가운데 손가락 기준, 손바닥 폭으로 나눔) 을 병사 손에도 그대로
    #   병사 손가락은 사진 장갑보다 굵음 → 간격을 손가락 굵기 단위로 맞춰 사진처럼 손가락 사이가 벌어지게
    if len(m['tips']) == 4:
        mt = m['tips'][2]
        for i, tx in zip([4, 3, 1], [m['tips'][0], m['tips'][1], m['tips'][3]]):
            J = fs[i]['J']; fd = 2 * (fs[i]['rs'][1] + g); want = fs[2]['J'][3][0] + (tx - mt) / m['fw'] * fd
            L = np.linalg.norm((J[3] - J[0])[:2]); cur = np.arctan2(J[3][0] - J[0][0], J[3][1] - J[0][1])
            tgt = np.clip(np.arcsin(np.clip((want - J[0][0]) / L, -0.9, 0.9)), -0.35, 0.35)
            R = rot([0, 0, 1], -(tgt - cur)); fs[i]['J'] = (J - J[0]) @ R.T + J[0]
    # 손가락 굽힘: 옆 사진의 손가락 다발 손등선 기울기 - 손바닥 손등선 기울기 (손바닥 쪽 = -z)
    bend = m['fingS'] - m['tiltS']   # + 면 손등 쪽으로 젖힘, - 면 손바닥 쪽으로 굽힘
    def tip_angle(J): d = J[3] - J[0]; return np.arctan2(d[2], d[1])
    def flex(J, th):
        J = J.copy()
        for k, w in ((0, 0.45), (1, 0.4), (2, 0.25)):
            R = rot([1, 0, 0], -th * w); J[k + 1:] = (J[k + 1:] - J[k]) @ R.T + J[k]
        return J
    for i in range(1, 5):
        J = fs[i]['J']; base = tip_angle(J); lo_, hi_ = -1.2, 1.2
        for _ in range(40):   # 끝 방향 각 = 사진 굽힘이 되게 이분법
            mid = (lo_ + hi_) / 2
            if tip_angle(flex(J, mid)) > bend: lo_ = mid
            else: hi_ = mid
        fs[i]['J'] = flex(J, (lo_ + hi_) / 2)
    # 엄지: 손등 사진 기울기(x/y)와 옆 사진 기울기(z/y) 로 3D 방향, 첫 관절(손목 쪽) 중심으로 돌림
    tx = np.tan(m['thumbF'] - m['tiltF']); tz = np.tan(m['thumbS'] - m['tiltS'])
    tgt = np.array([tx, 1.0, tz]); J = fs[0]['J']
    R = rot_to(J[3] - J[0], tgt); fs[0]['J'] = (J - J[0]) @ R.T + J[0]
    return dict(pa=hd['pa'], pb=hd['pb'], fingers=fs)

def cap(P, a, b, ra, rb):
    ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    q = a + t[:, None] * ab; return np.linalg.norm(P - q, axis=1) - (ra + (rb - ra) * t)

def palm(P, pa, pb):   # skinLayer palmD 그대로 (손 좌표에선 T0 = x, Dd = z)
    ab = pb - pa; L = np.linalg.norm(ab); F = ab / L
    t = np.clip(((P - pa) @ F) / L, 0, 1); A = pa + t[:, None] * ab
    w = P[:, 0] - A[:, 0]; th = P[:, 2] - A[:, 2]
    r2 = 0.03 + (0.042 - 0.03) * t; r1 = (0.0155 + (0.0135 - 0.0155) * t) * np.where(th < 0, 1.08, 1)
    k0 = np.hypot(w / r2, th / r1); k1 = np.hypot(w / r2 ** 2, th / r1 ** 2); de = np.where(k1 > 1e-12, k0 * (k0 - 1) / np.maximum(k1, 1e-12), -r1)
    along = (P - pa) @ F; over = np.maximum(0, np.maximum(along - L, -along))
    return np.where(over > 0, np.hypot(np.maximum(de, 0), over), de)

def hand_sdf(P, H, glove, cuff):
    d = palm(P, H['pa'], H['pb'])
    fd = lambda f: np.minimum.reduce([cap(P, f['J'][j], f['J'][j + 1], f['rs'][j], f['rs'][j + 1]) for j in range(3)])
    d = smin(d, fd(H['fingers'][0]), 0.014)
    d = smin(d, np.minimum.reduce([fd(f) for f in H['fingers'][1:]]), 0.007)
    # 손목 커프: 손목(y=0) 아래로 내려가는 타원 기둥 (손바닥 속 cy0 까지), 바닥은 평평
    y0, y1, a, b, zc = cuff
    yy = np.clip(P[:, 1], y0, y1); taper = 1 + 0.1 * np.clip((P[:, 1] - y0) / (y1 - y0), 0, 1)
    k = np.hypot(P[:, 0] / (a * taper), (P[:, 2] - zc) / b); de = (k - 1) * min(a, b)
    over = np.maximum(0, np.maximum(P[:, 1] - y1, y0 - P[:, 1]))
    dc = np.where(over > 0, np.hypot(np.maximum(de, 0), over), de)
    return smin(d, dc, 0.012) - glove

def hand_model(cfg, views, hand_labels, sample):
    hc = cfg['model']; res = cfg['res']
    m = measure(views, hand_labels)
    g = hc.get('glove', 0.0028)
    H = pose(load_hand(hc.get('side', 'L')), m, g)
    hj = json.load(open(os.path.join(HERE, 'soldier_hand.json')))[hc.get('side', 'L')]
    cfg['hand'] = dict(h=hj['h'], T0=hj['T0'], F=hj['F'], Dd=hj['Dd'], joints=[np.round(f['J'], 5).tolist() for f in H['fingers']])   # 입힐 때: 손 좌표틀 + 굽힌 손가락 관절
    # 커프 길이·굵기: 사진 비율 (손등 사진 높이 대비 커프 높이, 손바닥 폭 대비 커프 폭, 옆 사진 손바닥 두께 대비 커프 두께)
    F, S = views['F'], views['S']; lf, ls = m['labF'], m['labS']
    rowsF = np.nonzero(F['filled'].any(1))[0]; bF = rowsF.max(); HF = bF - rowsF.min()
    widthF = lambda r: F['filled'][int(r)].sum()
    palmW = np.median([widthF(r) for r in np.linspace(bF - 0.3 * HF, bF - 0.2 * HF, 8)])   # 커프 바로 위 손등 (엄지 아래)
    cuffW = np.median([widthF(r) for r in np.linspace(bF - 0.1 * HF, bF - 0.02 * HF, 8)])
    rowsS = np.nonzero(S['filled'].any(1))[0]; bS = rowsS.max(); HS = bS - rowsS.min()
    widthS = lambda r: ((ls[int(r)] > 0) & (ls[int(r)] != 3)).sum()
    palmT = np.median([widthS(r) for r in np.linspace(bS - 0.3 * HS, bS - 0.2 * HS, 8)])
    cuffT = np.median([widthS(r) for r in np.linspace(bS - 0.1 * HS, bS - 0.02 * HS, 8)])
    pw = 2 * 0.033 + 2 * g; pt = 2 * 0.0145 + 2 * g   # 병사 손바닥 폭·두께 (손목 쪽)
    a = 0.5 * pw * cuffW / palmW - g; b = 0.5 * pt * cuffT / palmT - g
    # 커프 아래 끝: 손등 사진에서 (가운데 손가락 끝 ~ 바닥) / 손바닥 폭 비율을 병사 손에 맞춤
    tipY = max(f['J'][3][1] + f['rs'][3] for f in H['fingers']) + g
    y0 = -(0.16 * HF / palmW) * pw - 0.01   # 사진의 손목띠(아래 16%)만큼 손목 아래로 + 1cm
    cuff = (y0, 0.03, a, b, -0.002)
    print('  장갑: 폭 px', palmW, cuffW, '두께 px', palmT, cuffT, '높이 px', HF, '\n  손가락 각', np.round(np.degrees(m['fingers']), 1), '굽힘', round(np.degrees(m['fingS'] - m['tiltS']), 1),
          '엄지', round(np.degrees(m['thumbF'] - m['tiltF']), 1), round(np.degrees(m['thumbS'] - m['tiltS']), 1), '커프', np.round([y0, a, b], 3))
    # 격자
    pts = np.vstack([np.vstack([f['J'] for f in H['fingers']]), [H['pa'], H['pb'], [a, y0, b], [-a, y0, -b]]])
    lo = pts.min(0) - 0.05; hi = pts.max(0) + 0.05; lo[1] = y0 - 2 * res
    gx = np.arange(lo[0], hi[0], res); gy = np.arange(lo[1], hi[1], res); gz = np.arange(lo[2], hi[2], res)
    G = np.stack(np.meshgrid(gx, gy, gz, indexing='ij'), -1).reshape(-1, 3)
    occ = np.zeros(len(G), bool)
    for i in range(0, len(G), 400000): occ[i:i + 400000] = hand_sdf(G[i:i + 400000], H, g, cuff) < 0
    occ = occ.reshape(len(gx), len(gy), len(gz))
    # 바닥을 y = 0 으로 옮기고 x · z 가운데로
    idx = np.nonzero(occ); c = np.array([(gx[idx[0]].min() + gx[idx[0]].max()) / 2, gy[idx[1]].min(), (gz[idx[2]].min() + gz[idx[2]].max()) / 2])
    gx, gy, gz = gx - c[0], gy - c[1], gz - c[2]
    cfg['origin'] = [float(v) for v in c]   # 손 좌표(손목 원점) → 장갑 그물 좌표 이동량: 캐릭터에 입힐 때 씀
    ext = np.array([gx[idx[0]].max() - gx[idx[0]].min(), gy[idx[1]].max() - gy[idx[1]].min(), gz[idx[2]].max() - gz[idx[2]].min()])
    ctr = np.array([0.0, ext[1] / 2, 0.0])
    fit_views(views, occ, gx, gy, gz, ctr, sample)
    return gx, gy, gz, occ, ctr, ext

def fit_views(views, occ, gx, gy, gz, ctr, sample):
    """사진마다 (배율 s, 중심 c): 모델 윤곽과 사진 윤곽이 가장 많이 겹치게"""
    gr = [gx, gy, gz]
    for k, v in views.items():
        cam = int(np.argmax(np.abs(v['cam']))); sil = occ.any(cam)   # 남은 두 축 순서 (오름차순)
        ax = [i for i in range(3) if i != cam]
        A, B = np.meshgrid(gr[ax[0]], gr[ax[1]], indexing='ij')
        Q = np.zeros(A.shape + (3,)); Q[..., ax[0]] = A; Q[..., ax[1]] = B; Q[..., cam] = ctr[cam]; Q = Q[sil]
        r = (Q - ctr) @ v['right']; d = (Q - ctr) @ v['down']
        cell = (gr[ax[0]][1] - gr[ax[0]][0]) ** 2; area_m = len(Q) * cell; area_p = v['filled'].sum()
        bx0, by0, bx1, by1 = v['bb']
        s0 = (by1 - by0) / (d.max() - d.min())
        c0 = ((bx0 + bx1) / 2 - s0 * (r.max() + r.min()) / 2, (by0 + by1) / 2 - s0 * (d.max() + d.min()) / 2)
        def iou(s, cx, cy):
            hit = sample(v['filled'], v['off'], cx + s * r, cy + s * d).sum() * cell
            return hit / (area_m + area_p / s ** 2 - hit)
        best = (iou(s0, *c0), s0, c0[0], c0[1])
        for step in (12, 6, 3, 1.5):
            for _ in range(3):
                _, s, cx, cy = best
                for ds in (0.97, 1.0, 1.03) if step > 3 else (0.99, 1.0, 1.01):
                    for dx in (-step, 0, step):
                        for dy in (-step, 0, step):
                            q = iou(s * ds, cx + dx, cy + dy)
                            if q > best[0]: best = (q, s * ds, cx + dx, cy + dy)
        q, s, cx, cy = best
        v['s'] = s; v['c'] = (cx, cy)   # proj: px = c + s * ((P-ctr)·right)
        print('  보기', k, '겹침 %.3f' % q)
