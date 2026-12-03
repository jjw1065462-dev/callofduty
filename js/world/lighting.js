// 하늘, 안개, 태양광과 그림자
import * as THREE from 'three';
import { RGBELoader } from '../../lib/jsm/loaders/RGBELoader.js';

const HDR = new URL('../../assets/hdri/sky_1k.hdr', import.meta.url).href;
const SKY_JPG = (q) => new URL(`../../assets/hdri/sky_${q === 'high' ? '4k' : '2k'}.jpg`, import.meta.url).href;

// 실사 HDRI(도시 공터, Poly Haven CC0): 배경 하늘 + 반사/주변광. 태양 방향은 HDRI의 해 위치에 맞춤
export async function setupLighting(scene, quality, renderer) {
  const horizon = new THREE.Color(0xa9b0b4);
  scene.fog = new THREE.Fog(horizon, 70, 260);
  const sunDir = new THREE.Vector3(0.673, 0.556, 0.489).normalize();

  const [hdr, bg] = await Promise.all([
    new RGBELoader().loadAsync(HDR),
    new THREE.TextureLoader().loadAsync(SKY_JPG(quality)).catch(() => null),
  ]);
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(hdr).texture;
  pmrem.dispose(); hdr.dispose();
  scene.environment = env;
  if (bg) { bg.mapping = THREE.EquirectangularReflectionMapping; bg.colorSpace = THREE.SRGBColorSpace; scene.background = bg; scene.backgroundIntensity = 0.92; }
  else scene.background = horizon;
  const sky = new THREE.Object3D();

  const hemi = new THREE.HemisphereLight(0xcfd8e0, 0x4d4a44, 0.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.6);
  sun.position.copy(sunDir).multiplyScalar(80);
  scene.add(sun); scene.add(sun.target);
  const sc = sun.shadow.camera;
  sc.left = -62; sc.right = 62; sc.top = 62; sc.bottom = -62; sc.near = 10; sc.far = 220;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;

  const apply = (q) => {
    sun.castShadow = q !== 'low';
    const size = q === 'high' ? 4096 : 2048;
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
  };
  apply(quality);
  return { sun, hemi, sky, apply, sunDir, env };
}
