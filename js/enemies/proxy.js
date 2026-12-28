// 총알 판정용 보이지 않는 조각: 그릴 일이 없으니 그리기 목록 · 매 프레임 행렬 계산에서 빼고, 광선이 지나갈 때만 자리를 계산
//   (좀비 200여 마리 × 16조각이 매 프레임 계산되던 것)
import * as THREE from 'three';
const NOP = () => {}, ray = THREE.Mesh.prototype.raycast;
function cast(rc, out) { this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); ray.call(this, rc, out); }
export function lazyHit(m) { m.updateMatrix(); m.matrixAutoUpdate = false; m.updateMatrixWorld = NOP; m.raycast = cast; m.visible = false; return m; }
