// 후처리: 월드 → (높음: GTAO 접촉 그림자) → 1인칭 손/총 → 빛 번짐 → 톤매핑 → 색보정(대비·채도·비네트)
// 낮음: 후처리 없이 바로 그림
import * as THREE from 'three';
import { EffectComposer } from '../../lib/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../../lib/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../../lib/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../../lib/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from '../../lib/jsm/postprocessing/ShaderPass.js';
import { GTAOPass } from '../../lib/jsm/postprocessing/GTAOPass.js';

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, contrast: { value: 1.08 }, saturation: { value: 0.92 }, vignette: { value: 0.28 }, tint: { value: new THREE.Vector3(1.0, 0.99, 0.965) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float contrast, saturation, vignette; uniform vec3 tint; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb * tint;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, saturation);
      col = (col - 0.5) * contrast + 0.5;
      vec2 d = vUv - 0.5; float v = 1.0 - dot(d, d) * vignette * 2.2;
      gl_FragColor = vec4(clamp(col * v, 0.0, 1.0), c.a);
    }`,
};

export class Post {
  constructor(renderer, scene, camera, vmScene, vmCam) {
    this.renderer = renderer; this.scene = scene; this.camera = camera; this.vmScene = vmScene; this.vmCam = vmCam;
    this.mode = 'off';
  }
  setQuality(q, w, h) {
    const mode = q === 'low' ? 'off' : q;
    if (mode === this.mode && this.composer) { this.setSize(w, h); return; }
    this.dispose();
    this.mode = mode;
    if (mode === 'off') return;
    const r = this.renderer;
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: mode === 'high' ? 4 : 2 });
    const c = new EffectComposer(r, rt);
    const world = new RenderPass(this.scene, this.camera); c.addPass(world);
    if (mode === 'high') {
      const ao = new GTAOPass(this.scene, this.camera, w, h);
      ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: 12 });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
      ao.blendIntensity = 0.85;
      c.addPass(ao); this.ao = ao;
    }
    const vm = new RenderPass(this.vmScene, this.vmCam); vm.clear = false; vm.clearDepth = true; c.addPass(vm); this.vmPass = vm;
    const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.22, 0.5, 0.92); c.addPass(bloom);
    c.addPass(new OutputPass());
    c.addPass(new ShaderPass(GradeShader));
    this.composer = c;
    this.setSize(w, h);
  }
  setSize(w, h) { if (this.composer) { this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); } }
  // showVm: 1인칭 모델을 그릴지
  render(showVm) {
    if (!this.composer) {
      const r = this.renderer;
      r.clear(); r.render(this.scene, this.camera);
      if (showVm) { r.clearDepth(); r.render(this.vmScene, this.vmCam); }
      return;
    }
    this.vmPass.enabled = showVm;
    this.composer.render();
  }
  dispose() { if (this.composer) { this.composer.renderTarget1.dispose(); this.composer.renderTarget2.dispose(); this.composer = null; this.ao = null; } }
}
