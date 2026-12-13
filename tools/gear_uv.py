# 장비 7가지를 한 장의 텍스처(아틀라스)에 펼침 (xatlas)
#   사진 투영 셰이더 → 일반 텍스처로 굽기 위한 UV. 펼치면서 UV 이음매에서 정점이 갈라짐 → vmap(새 정점 → 원래 정점 번호)
#   출력: assets/gear/uv.json · uv.bin  [아이템마다: vmap u16 · uv u16×2 (0~65535) · idx u16]
#   사용: python3 tools/gear_uv.py [해상도=2048]
import json, os, sys, numpy as np, xatlas

ROOT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'gear')
KEYS = ['bala', 'glass', 'shirt', 'pants', 'vest', 'glove', 'boot']
RES = int(sys.argv[1]) if len(sys.argv) > 1 else 2048

def load(k):
    m = json.load(open(os.path.join(ROOT, k + '.json'))); b = open(os.path.join(ROOT, k + '.bin'), 'rb').read()
    nv, nf = m['nv'], m['nf']
    pos = np.frombuffer(b, np.float32, nv * 3).reshape(-1, 3)
    idx = np.frombuffer(b, np.uint16 if m['idx16'] else np.uint32, nf * 3, nv * 18).reshape(-1, 3).astype(np.uint32)
    return pos, idx

atlas = xatlas.Atlas()
meshes = {k: load(k) for k in KEYS}
for k in KEYS: atlas.add_mesh(*meshes[k])
co = xatlas.ChartOptions(); co.max_iterations = 2
po = xatlas.PackOptions(); po.resolution = RES; po.padding = 4; po.bilinear = True; po.bruteForce = False
atlas.generate(co, po)
print('아틀라스', atlas.width, 'x', atlas.height, '차트', atlas.chart_count, '사용률 %.0f%%' % (100 * atlas.utilization[0] if hasattr(atlas.utilization, '__len__') else 100 * atlas.utilization))
out = bytearray(); man = dict(res=[atlas.width, atlas.height], items={})
for i, k in enumerate(KEYS):
    vm, ind, uv = atlas[i]
    uvq = np.clip(np.round(uv * 65535), 0, 65535).astype(np.uint16)
    ent = dict(nv=int(len(vm)), nf=int(len(ind)))
    assert len(vm) < 65536
    ent['vmap'] = len(out); out += vm.astype(np.uint16).tobytes()
    ent['uv'] = len(out); out += uvq.tobytes()
    while len(out) % 4: out += b'\0'
    ent['idx'] = len(out); out += ind.astype(np.uint16).tobytes()
    man['items'][k] = ent
    print(' ', k, '정점', len(meshes[k][0]), '→', len(vm))
open(os.path.join(ROOT, 'uv.bin'), 'wb').write(out)
json.dump(man, open(os.path.join(ROOT, 'uv.json'), 'w'))
print('uv.bin %.2f MB' % (len(out) / 1e6))
