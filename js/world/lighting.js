// 하늘, 안개, 태양광과 그림자
import * as THREE from 'three';

export function setupLighting(scene, quality, renderer) {
  const horizon = new THREE.Color(0xb9b6ad), zenith = new THREE.Color(0x6f8193);
  scene.fog = new THREE.Fog(horizon, 45, 190);
  scene.background = horizon;

  // 하늘 돔 (그라디언트 + 태양 번짐)
  const sunDir = new THREE.Vector3(-0.45, 0.62, -0.38).normalize();
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: zenith }, bottom: { value: horizon }, sun: { value: sunDir } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }',
    fragmentShader: `varying vec3 vDir; uniform vec3 top; uniform vec3 bottom; uniform vec3 sun;
      void main(){ float h = clamp(vDir.y, 0.0, 1.0); vec3 c = mix(bottom, top, pow(h, 0.55));
        if (vDir.y < 0.0) c = mix(bottom, vec3(0.2, 0.19, 0.18), clamp(-vDir.y * 4.0, 0.0, 1.0));
        float s = max(dot(normalize(vDir), sun), 0.0); c += vec3(1.0,0.92,0.78) * (pow(s, 24.0) * 0.35 + pow(s, 400.0) * 0.8);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 12), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -1;
  scene.add(sky);

  // 금속 재질이 반사할 환경맵 (하늘 돔을 미리 구워서 사용)
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), skyMat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(envScene, 0.02).texture;
  scene.environment = env;
  pmrem.dispose();

  const hemi = new THREE.HemisphereLight(0xcfd8e0, 0x4d4a44, 0.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.4);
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
