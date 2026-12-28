// 후처리: 월드 → (높음: GTAO 접촉 그림자) → 1인칭 손/총 → (높음: 빛 번짐) → 톤매핑+색보정 한 번에
// 낮음: 후처리 없이 바로 그림 (야간 투시경을 켜면 가벼운 후처리 하나만 씀)
// 야간 투시경: 톤매핑 전에 밝기를 증폭 → 흑백 → 초록 형광 화면 + 입자 노이즈 + 주사선 + 둥근 렌즈 테두리
import * as THREE from 'three';
import { EffectComposer } from '../../lib/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../../lib/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../../lib/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../../lib/jsm/postprocessing/OutputPass.js';
import { GTAOPass } from '../../lib/jsm/postprocessing/GTAOPass.js';
import { Pass, FullScreenQuad } from '../../lib/jsm/postprocessing/Pass.js';

// 조준경 렌즈 (화면 속 화면): 렌즈 안만 크게 확대해서 따로 그리고, 렌즈 밖은 평소 시야 그대로 → 주변 · 버튼이 보임
//   on: 켜짐 · fov: 렌즈 안 시야각 · cx,cy: 화면 중심(px) · r: 렌즈 반지름(px)
export class ScopeLens extends Pass {
  constructor(scene, camera) {
    super(); this.scene = scene; this.camera = camera; this.needsSwap = false; this.on = false; this.fov = 20; this.r = 200; this.res = 512;
    this.cam = new THREE.PerspectiveCamera(20, 1, 0.1, 3000);
    this.rt = new THREE.WebGLRenderTarget(this.res, this.res, { type: THREE.HalfFloatType, samples: 2 });
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tex: { value: this.rt.texture }, ctr: { value: new THREE.Vector2() }, rad: { value: 200 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D tex; uniform vec2 ctr; uniform float rad;
        void main() {
          vec2 d = (gl_FragCoord.xy - ctr) / rad; float l = length(d);
          if (l > 1.0) discard;
          vec4 c = texture2D(tex, d * 0.5 + 0.5);
          c.rgb *= 1.0 - 0.55 * smoothstep(0.78, 1.0, l);   // 렌즈 가장자리 어둡게
          gl_FragColor = vec4(c.rgb, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      depthTest: false, depthWrite: false, toneMapped: true,
    });
    this.quad = new FullScreenQuad(this.mat);
  }
  sync(pr) {
    const c = this.cam, m = this.camera;
    c.position.copy(m.position); c.quaternion.copy(m.quaternion); c.fov = this.fov; c.near = m.near; c.far = m.far; c.updateProjectionMatrix(); c.updateMatrixWorld();
    const want = Math.min(1024, Math.max(256, Math.round(this.r * 2 * pr / 64) * 64));
    if (want !== this.res) { this.res = want; this.rt.setSize(want, want); }
    this.mat.uniforms.ctr.value.set(this.cx * pr, this.cy * pr); this.mat.uniforms.rad.value = this.r * pr;
  }
  // 합성기 없이(낮음 화질) 바로 화면에 그릴 때
  draw(r) {
    if (!this.on) return;
    this.sync(r.getPixelRatio());
    const old = r.getRenderTarget(); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam);
    r.setRenderTarget(old); this.quad.render(r);
  }
  render(r, writeBuffer, readBuffer) {
    if (!this.on) return;
    this.sync(r.getPixelRatio());
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam);
    r.setRenderTarget(readBuffer); this.quad.render(r);
  }
  dispose() { this.rt.dispose(); this.mat.dispose(); this.quad.dispose(); }
}

// NaN·무한대 판정: 'x == x' 비교는 모바일 GPU 컴파일러가 빠른 계산 최적화로 지워 버릴 수 있어서 비트(지수부가 모두 1)로 봄 (v0.7.36)
const CLEAN = `bool cfBad(vec4 c) { uvec4 u = floatBitsToUint(c) & 0x7f800000u; return any(equal(u, uvec4(0x7f800000u))) || max(max(c.r, c.g), c.b) > 65000.0; }
vec4 cfClean(vec4 c, vec4 bad) { return cfBad(c) ? bad : clamp(c, 0.0, 512.0); }
`;
// 마지막 색보정 패스는 원시 셰이더(GLSL 1.0)라 비트 변환이 없음 → 비교로 (화면 전체로 번지는 건 위의 빛 번짐 쪽에서 막힘)
const CLEAN1 = `bool cfBad(vec4 c) { return !(c.r == c.r && c.g == c.g && c.b == c.b) || max(max(c.r, c.g), c.b) > 65000.0; }
vec4 cfClean(vec4 c, vec4 bad) { return cfBad(c) ? bad : clamp(c, 0.0, 512.0); }
`;
// 빛 번짐 입력에서 NaN·무한대 제거: 한 픽셀이라도 NaN 이면 흐림을 타고 화면 전체가 검게 됨 (아이패드 GPU)
function cleanBloom(b) {
  const m = b.materialHighPassFilter;
  m.fragmentShader = CLEAN + m.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = cfClean(texture2D( tDiffuse, vUv ), vec4(0.0));');
  m.needsUpdate = true;
  // 합치는 단계(흐린 단계 5개를 더함)도 한 번 더 걸러서 남은 NaN 이 화면 전체로 번지지 않게
  const cm = b.compositeMaterial;
  if (cm && /gl_FragColor = /.test(cm.fragmentShader)) {
    cm.fragmentShader = CLEAN + cm.fragmentShader.replace(/(\n\s*}\s*)$/, '\n  gl_FragColor = cfClean(gl_FragColor, vec4(0.0));$1');
    cm.needsUpdate = true;
  }
  return b;
}
// 톤매핑 + sRGB 변환 + 색보정(대비·채도·비네트)을 전체 화면 패스 한 번에 (모바일 성능)
class GradeOutputPass extends OutputPass {
  constructor() {
    super();
    Object.assign(this.uniforms, { contrast: { value: 1.08 }, saturation: { value: 1.04 }, vignette: { value: 0.38 }, tint: { value: new THREE.Vector3(0.98, 0.99, 1.03) },
      nv: { value: 0 }, nvGain: { value: 7 }, nvTime: { value: 0 }, aspect: { value: 16 / 9 }, grain: { value: 0.022 }, ca: { value: 0 }, split: { value: 1 }, toe: { value: 1 } });
    this.material.fragmentShader = this.material.fragmentShader
      .replace('varying vec2 vUv;', `varying vec2 vUv;
        ${CLEAN1}
        uniform float contrast, saturation, vignette, nv, nvGain, nvTime, aspect, grain, ca, split, toe; uniform vec3 tint;
        float nvh(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }`)
      .replace('gl_FragColor = texture2D( tDiffuse, vUv );', `gl_FragColor = texture2D( tDiffuse, vUv );
        gl_FragColor = cfClean(gl_FragColor, vec4(0.0, 0.0, 0.0, 1.0));   // NaN·무한대 제거 (아이패드 GPU)
        if (ca > 0.0) { // 렌즈 색수차: 화면 가장자리에서만 빨강/파랑이 살짝 어긋남
          vec2 cd = (vUv - 0.5) * dot(vUv - 0.5, vUv - 0.5) * ca;
          gl_FragColor.r = texture2D(tDiffuse, vUv - cd).r; gl_FragColor.b = texture2D(tDiffuse, vUv + cd).b;
        }
        if (nv > 0.0) { // 빛 증폭 (밝은 불빛은 하얗게 번짐)
          float L = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722)) * nvGain + 0.004;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(L), nv);
        }`)
      .replace(/}\s*$/, `
        vec3 col = gl_FragColor.rgb * tint;
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(l), col, saturation);
        // 분할 톤: 어두운 곳은 차가운 청록, 밝은 곳은 따뜻한 나트륨 빛 (밤 영화 색감)
        col *= mix(vec3(1.0), mix(vec3(0.93, 1.0, 1.1), vec3(1.05, 1.0, 0.93), smoothstep(0.05, 0.6, l)), split); if (toe < 1.0) col = pow(max(col, 0.0), vec3(toe));   // 낮: 그늘 속이 보이게
        // 부드러운 S 곡선 대비 + 아주 어두운 곳이 새까맣게 뭉개지지 않게 남색으로 살짝 들어올림
        col = (col - 0.5) * contrast + 0.5;
        col = max(col, 0.0) * 0.985 + vec3(0.006, 0.009, 0.016);
        vec2 d = vUv - 0.5; float v = 1.0 - dot(d, d) * vignette * 2.2;
        col *= v;
        // 필름 입자 (어두운 곳에서 더 보임, 매 프레임 바뀜)
        float gn = nvh(floor(gl_FragCoord.xy) + fract(nvTime * 7.13) * vec2(1733.0, 977.0)) - 0.5;
        col += gn * grain * (1.0 - smoothstep(0.0, 0.7, l));
        if (nv > 0.0) {
          float y = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          vec2 px = floor(gl_FragCoord.xy * 0.75);
          float g = nvh(px + floor(nvTime * 30.0) * vec2(37.0, 91.0)) - 0.5;
          y = clamp(y + g * (0.06 + 0.12 * (1.0 - y)), 0.0, 1.0);
          y *= 0.95 + 0.05 * sin(gl_FragCoord.y * 1.6);
          y *= 0.97 + 0.03 * sin(nvTime * 50.0); // 미세한 깜빡임
          vec3 ph = vec3(0.28, 1.0, 0.4) * y + vec3(0.03, 0.08, 0.04) * (1.0 - y);
          vec2 q = (vUv - 0.5) * vec2(aspect * 0.72, 1.0);
          float tube = smoothstep(0.8, 0.52, length(q));
          col = mix(col, ph * tube, nv);
        }
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }`);
  }
}

export class Post {
  constructor(renderer, scene, camera, vmScene, vmCam) {
    this.renderer = renderer; this.scene = scene; this.camera = camera; this.vmScene = vmScene; this.vmCam = vmCam;
    this.mode = 'off'; this.nvOn = false; this.nv = 0; this.nvT = 0;
    this.lens = new ScopeLens(scene, camera);
  }
  // 야간 투시경 켜기/끄기 (낮음 화질에서는 가벼운 후처리를 이때만 만듦)
  setNV(on) {
    this.nvOn = on; if (on) this.nvT = 0;
    if (this.q === 'low' && this.size) this.setQuality(this.q, ...this.size);
  }
  update(dt) {
    this.nvT += dt;
    this.nv = THREE.MathUtils.clamp(this.nv + (this.nvOn ? dt / 0.25 : -dt / 0.15), 0, 1);
    if (this.grade) {
      const u = this.grade.uniforms;
      u.nv.value = this.nv; u.nvTime.value = this.nvT;
      u.nvGain.value = 7 * (1 + 2.5 * Math.exp(-this.nvT * 6)); // 켤 때 잠깐 확 밝았다가 자리 잡음
    }
    if (!this.nvOn && this.nv === 0 && this.mode === 'lite') this.setQuality(this.q, ...this.size);
  }
  setQuality(q, w, h) {
    this.q = q; this.size = [w, h];
    const mode = q === 'low' ? (this.nvOn ? 'lite' : 'off') : q;
    if (mode === this.mode && this.composer) { this.setSize(w, h); return; }
    this.dispose();
    this.mode = mode;
    if (mode === 'off') return;
    const r = this.renderer;
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: mode === 'high' ? 4 : mode === 'medium' ? 2 : 0 });
    const c = new EffectComposer(r, rt);
    const world = new RenderPass(this.scene, this.camera); c.addPass(world);
    if (mode === 'high') {
      const ao = new GTAOPass(this.scene, this.camera, w, h);
      ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: 12 });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
      ao.blendIntensity = 0.85;
      // 접촉 그림자 계산용 깊이/법선 그림에서 연기·불꽃·자국 같은 반투명 효과는 뺌 (안 빼면 연기가 어두운 네모로 보임)
      const post = this, ctr = new THREE.Vector3();
      const isFar = (o) => {   // 넓은 맵: 접촉 그림자가 안 보일 만큼 먼 물체는 이 계산에서 다시 그리지 않음
        if (!post.aoFar || !o.isMesh || (o.isSkinnedMesh && !o.frustumCulled)) return false; const s = o.boundingSphere || o.geometry.boundingSphere; if (!s) return false;
        ctr.copy(s.center).applyMatrix4(o.matrixWorld); return ctr.distanceTo(post.camera.position) - s.radius * o.matrixWorld.getMaxScaleOnAxis() > post.aoFar;
      };
      // 보이는 것만 훑고, 숨긴 것만 되돌림 (물체 1만여 개를 매 프레임 두 번씩 다 훑던 것). userData.aoWhole: 뼈까지 내려가 볼 필요 없는 묶음 (좀비)
      const hid = [];
      const walk = (o) => {
        if (!o.visible) return;
        if (o.userData.aoWhole) { if (post.aoFar && ctr.copy(o.position).distanceTo(post.camera.position) > post.aoFar + 8) { hid.push(o); o.visible = false; } return; }
        if (o.isPoints || o.isLine || o.isSprite || o.userData.noAO || (o.material && (o.material.depthWrite === false || o.material.alphaTest > 0)) || isFar(o)) { hid.push(o); o.visible = false; return; }   // 오려 낸 그림(잎 · 풀 · 철망)은 이 그림에서 네모 판으로 나옴 → 뺌
        const c = o.children; for (let i = 0, n = c.length; i < n; i++) walk(c[i]);
      };
      ao.overrideVisibility = function () { hid.length = 0; walk(this.scene); };
      ao.restoreVisibility = function () { for (const o of hid) o.visible = true; hid.length = 0; };
      c.addPass(ao); this.ao = ao;
    }
    c.addPass(this.lens);   // 접촉 그림자 뒤 · 손 모델 앞
    const vm = new RenderPass(this.vmScene, this.vmCam); vm.clear = false; vm.clearDepth = true; c.addPass(vm); this.vmPass = vm;
    // 빛 번짐: 높음은 크게, 보통은 약하게 (가로등·네온·총구 불꽃 주변 번짐)
    if (mode === 'high') c.addPass(cleanBloom(new UnrealBloomPass(new THREE.Vector2(w, h), 0.55, 0.6, 0.78)));
    else if (mode === 'medium') { // 보통: 절반 해상도로 흐려서 가볍게 (v0.7.33: 아이패드판도 켬, 느리면 자동 단계에서 꺼짐)
      const b = cleanBloom(new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.32, 0.5, 0.88)), ss = b.setSize.bind(b);
      b.setSize = (W, H) => ss(Math.max(2, Math.round(W / 2)), Math.max(2, Math.round(H / 2))); c.addPass(b);
    }
    // 마지막 패스는 화면에 그리므로 버퍼를 바꿀 필요 없음 → 장면은 늘 첫 버퍼(MSAA)에 그려지고 둘째 버퍼는 (보통 화질에선) 아예 안 만들어짐: GPU 약 40MB 절약 (v0.7.36)
    this.grade = new GradeOutputPass(); this.grade.needsSwap = false; c.addPass(this.grade);
    this.grade.uniforms.ca.value = mode === 'high' ? 0.012 : 0;
    this.grade.uniforms.grain.value = mode === 'lite' ? 0 : 0.022;
    this.composer = c; this.applyDay();
    this.setSize(w, h);
  }
  // 낮 환경 색 보정 (밤 도시용 대비 · 어두운 테두리 · 푸른 그늘을 덜어냄)
  applyDay() { const u = this.grade?.uniforms, d = this.dayGrade; if (!u || !d) return; u.contrast.value = d.contrast ?? 1.05; u.saturation.value = d.sat ?? 1; u.vignette.value = d.vig ?? 0.16; u.split.value = d.split ?? 0.25; u.toe.value = d.toe ?? 0.93; for (const p of this.composer.passes) if (p.strength != null && p.threshold != null) { p.strength = d.bloom ?? 0.09; p.threshold = 1.15; p.radius = 0.35; }   // 하늘이 온통 번져 뿌옇게 되지 않게
    u.tint.value.set(...(d.tint || [1, 1, 1])); }
  setSize(w, h) {
    this.size = [w, h];
    if (this.grade) this.grade.uniforms.aspect.value = w / h;
    if (this.composer) { this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); } }
  // showVm: 1인칭 모델을 그릴지
  render(showVm) {
    if (!this.composer) {
      const r = this.renderer;
      r.clear(); r.render(this.scene, this.camera); this.lens.draw(r);
      if (showVm) { r.clearDepth(); r.render(this.vmScene, this.vmCam); }
      return;
    }
    this.vmPass.enabled = showVm;
    this.composer.render();
  }
  // 검은 화면 감시: 4초마다 화면 다섯 곳을 비동기로 읽음 (WebGL2 픽셀 버퍼 + 동기화 객체 → 그리기를 기다리며 멈추지 않음).
  //   다섯 곳이 두 번 연속 완전한 검정이면 onBlack('black'), 그래픽 문맥이 조용히 사라졌으면 onBlack('lost')
  watch(now, onBlack) {
    const gl = this.renderer.getContext();
    if (typeof WebGL2RenderingContext === 'undefined' || !(gl instanceof WebGL2RenderingContext)) return;
    if (gl.isContextLost()) { onBlack('lost'); return; }
    const W = this.watchS || (this.watchS = { t: now, pbo: gl.createBuffer(), fence: null, n: 0, sized: false });
    if (W.fence) {
      const st = gl.clientWaitSync(W.fence, 0, 0);
      if (st === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(W.fence); W.fence = null;
      if (st === gl.WAIT_FAILED) return;
      const px = new Uint8Array(20);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, W.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      // 읽기가 빗나간 경우(불투명도 0) 는 판단하지 않음. 그린 화면은 불투명도 255 → 그런데 색이 다섯 곳 모두 0 이면 검은 화면
      let valid = false, black = true;
      for (let i = 0; i < 5; i++) { if (px[i * 4 + 3] === 255) valid = true; if (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2] > 0) black = false; }
      if (!valid) return;
      W.n = black ? W.n + 1 : 0;
      if (W.n >= 2) { W.n = 0; onBlack('black'); }
      return;
    }
    if (now - W.t < 4000) return;
    W.t = now;
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, prev = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, W.pbo);
    if (!W.sized) { gl.bufferData(gl.PIXEL_PACK_BUFFER, 20, gl.STREAM_READ); W.sized = true; }
    [[0.5, 0.5], [0.25, 0.3], [0.75, 0.3], [0.25, 0.7], [0.75, 0.7]].forEach(([x, y], i) => gl.readPixels(Math.floor(w * x), Math.floor(h * y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, i * 4));
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, prev);
    W.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  }
  dispose() { if (this.composer) { this.composer.renderTarget1.dispose(); this.composer.renderTarget2.dispose(); this.composer = null; this.ao = null; this.grade = null; } }
}
