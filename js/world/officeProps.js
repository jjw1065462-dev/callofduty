// 사무실 재질 · 가구 템플릿 (캠페인 항만사무소 · 급습 작전 실내 맵이 같이 씀)
import * as THREE from 'three';
import { add } from '../assets/geo.js';

export function officeProps(flat) {
  function cvTex(w, h, draw, srgb = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // 바닥(비닐 타일) · 천장(텍스 + T바) · 서버실 이중 바닥: 1.2m 한 장에 0.6m 타일 4개
  function tileMat(kind) {
    const r = (() => { let s = 77; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
    const tex = cvTex(256, 256, (x) => {
      if (kind === 'floor') {
        for (let i = 0; i < 4; i++) { x.fillStyle = ['#b9b4aa', '#c4bfb4', '#bdb8ad', '#c7c2b8'][i]; x.fillRect((i % 2) * 128, (i >> 1) * 128, 128, 128); }
        for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '70,66,60' : '235,232,226'},${0.12 + r() * 0.25})`; x.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
        x.fillStyle = '#8d8981'; for (const p of [0, 128]) { x.fillRect(p, 0, 2, 256); x.fillRect(0, p, 256, 2); }
      } else if (kind === 'ceil') {
        x.fillStyle = '#e2dfd8'; x.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(120,115,105,${0.1 + r() * 0.25})`; x.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1); }
        x.fillStyle = '#b4b1aa'; for (const p of [0, 128]) { x.fillRect(p, 0, 4, 256); x.fillRect(0, p, 256, 4); }
      } else {
        x.fillStyle = '#9ea2a4'; x.fillRect(0, 0, 256, 256);
        for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
          if ((tx + ty) % 2 === 0) { x.fillStyle = '#4b4f52'; for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) { x.beginPath(); x.arc(tx * 128 + 16 + a * 10.6, ty * 128 + 16 + b * 10.6, 2.6, 0, 7); x.fill(); } }
        }
        x.fillStyle = '#55595c'; for (const p of [0, 128]) { x.fillRect(p, 0, 3, 256); x.fillRect(0, p, 256, 3); }
      }
    });
    if (kind === 'ceil') return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.07 });
    return new THREE.MeshStandardMaterial({ map: tex, roughness: kind === 'floor' ? 0.45 : 0.6, metalness: kind === 'raised' ? 0.3 : 0 });
  }
  function deskT() {
    const g = new THREE.Group(), top = flat(0xcdbd9f, 0.55), under = flat(0x5a4a3a, 0.6), frame = flat(0x3d4144, 0.45, 0.6), ped = flat(0xa7abae, 0.45, 0.4), dark = flat(0x18191b, 0.4, 0.2), paper = flat(0xf2f0ea, 0.85);
    add(g, new THREE.BoxGeometry(1.5, 0.03, 0.75), top, 0, 0.735, 0);
    add(g, new THREE.BoxGeometry(1.46, 0.02, 0.71), under, 0, 0.71, 0);
    for (const s of [-1, 1]) {   // 옆 다리: 기둥 2개 + 바닥 받침 + 위 보
      for (const zz of [-0.3, 0.3]) add(g, new THREE.BoxGeometry(0.05, 0.69, 0.05), frame, s * 0.69, 0.345, zz);
      add(g, new THREE.BoxGeometry(0.07, 0.035, 0.72), frame, s * 0.69, 0.018, 0);
      add(g, new THREE.BoxGeometry(0.05, 0.05, 0.66), frame, s * 0.69, 0.675, 0);
    }
    add(g, new THREE.BoxGeometry(1.33, 0.34, 0.015), flat(0x5b6166, 0.6, 0.3), 0, 0.5, 0.33);
    add(g, new THREE.BoxGeometry(0.4, 0.6, 0.55), ped, 0.42, 0.31, -0.06);             // 서랍장
    for (const y of [0.52, 0.33, 0.14]) add(g, new THREE.BoxGeometry(0.12, 0.016, 0.02), dark, 0.42, y, -0.34);
    for (const y of [0.43, 0.235]) add(g, new THREE.BoxGeometry(0.38, 0.006, 0.006), dark, 0.42, y, -0.335);
    add(g, new THREE.BoxGeometry(0.22, 0.02, 0.16), dark, 0, 0.76, 0.16);                // 모니터
    add(g, new THREE.BoxGeometry(0.04, 0.22, 0.04), dark, 0, 0.87, 0.18);
    add(g, new THREE.BoxGeometry(0.56, 0.34, 0.03), dark, 0, 1.08, 0.17);
    add(g, new THREE.BoxGeometry(0.52, 0.3, 0.005), new THREE.MeshStandardMaterial({ color: 0x0a0d12, emissive: 0x1b2a3a, emissiveIntensity: 0.6, roughness: 0.2 }), 0, 1.08, 0.153);
    add(g, new THREE.BoxGeometry(0.44, 0.02, 0.14), dark, 0, 0.76, -0.12);               // 자판 · 마우스
    add(g, new THREE.BoxGeometry(0.06, 0.02, 0.1), dark, 0.33, 0.76, -0.12);
    add(g, new THREE.BoxGeometry(0.21, 0.012, 0.3), paper, -0.5, 0.756, -0.04, 0, 0.25, 0);   // 서류 · 컵
    add(g, new THREE.BoxGeometry(0.21, 0.012, 0.3), paper, -0.47, 0.768, -0.02, 0, 0.1, 0);
    add(g, new THREE.CylinderGeometry(0.04, 0.035, 0.1, 12), flat(0xe8e4da, 0.4), -0.6, 0.8, 0.2);
    g.userData.collider = [0.75, 0.39, 0.38]; return g;
  }
  function chairT() {
    const g = new THREE.Group(), fab = flat(0x2a2d31, 0.9), m = flat(0x3b3e42, 0.5, 0.5);
    add(g, new THREE.BoxGeometry(0.48, 0.07, 0.46), fab, 0, 0.47, 0);
    add(g, new THREE.BoxGeometry(0.46, 0.52, 0.06), fab, 0, 0.8, 0.22, -0.1);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.04, 0.03, 0.3), m, s * 0.24, 0.66, 0.02);   // 팔걸이
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.03, 0.16, 0.03), m, s * 0.24, 0.58, 0.02);
    add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.38, 8), m, 0, 0.26, 0);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(g, new THREE.BoxGeometry(0.3, 0.03, 0.04), m, Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15, 0, -a); add(g, new THREE.SphereGeometry(0.025, 6, 4), m, Math.cos(a) * 0.29, 0.025, Math.sin(a) * 0.29); }
    return g;
  }
  function cabinetT() {
    const g = new THREE.Group(), m = flat(0x7b8287, 0.45, 0.5), h = flat(0x2b2e30, 0.4, 0.6);
    add(g, new THREE.BoxGeometry(0.47, 1.32, 0.62), m, 0, 0.66, 0);
    for (let i = 0; i < 4; i++) { add(g, new THREE.BoxGeometry(0.43, 0.005, 0.01), h, 0, 0.33 * (i + 1) - 0.02, 0.312); add(g, new THREE.BoxGeometry(0.14, 0.025, 0.03), h, 0, 0.33 * i + 0.24, 0.32); }
    add(g, new THREE.BoxGeometry(0.1, 0.05, 0.006), flat(0xe8e4da, 0.6), 0, 0.33 * 3 + 0.12, 0.313);
    g.userData.collider = [0.24, 0.66, 0.31]; return g;
  }
  // 서버 랙: 테두리·옆판·위 덮개, 앞은 장비가 비치는 타공 문(LED 발광), 뒤는 케이블과 전원 막대
  function rackT() {
    const g = new THREE.Group(), side = flat(0x24272b, 0.5, 0.5), rail = flat(0x8c9196, 0.35, 0.8), base = flat(0x0d0e10, 0.6);
    add(g, new THREE.BoxGeometry(0.6, 2.0, 1.0), side, 0, 1.04, 0);
    add(g, new THREE.BoxGeometry(0.62, 0.05, 1.02), rail, 0, 2.06, 0);
    add(g, new THREE.BoxGeometry(0.58, 0.04, 0.98), base, 0, 0.02, 0);
    const r = (() => { let s = 9; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
    const front = document.createElement('canvas'); front.width = 128; front.height = 448; const f = front.getContext('2d');
    const glow = document.createElement('canvas'); glow.width = 128; glow.height = 448; const e = glow.getContext('2d');
    f.fillStyle = '#07080a'; f.fillRect(0, 0, 128, 448); e.fillStyle = '#000'; e.fillRect(0, 0, 128, 448);
    for (let y = 10; y < 438;) {
      const u = r() < 0.6 ? 1 : r() < 0.7 ? 2 : 4, hh = u * 9 - 1;
      if (r() < 0.12) { y += 9; continue; }   // 빈 칸
      f.fillStyle = ['#2a2e33', '#33383e', '#1f2226', '#3a3f45'][Math.floor(r() * 4)]; f.fillRect(10, y, 108, hh);
      if (u > 1) for (let i = 0; i < 8; i++) { f.fillStyle = '#16181b'; f.fillRect(14 + i * 13, y + 2, 11, hh - 4); }    // 디스크 칸
      for (let i = 0; i < (u > 1 ? 8 : 4); i++) {
        if (r() < 0.25) continue;
        const c = r() < 0.75 ? '#3cff7a' : r() < 0.7 ? '#ffb13c' : '#4fa3ff', lx = u > 1 ? 18 + i * 13 : 90 + i * 6, ly = y + hh - 4;
        f.fillStyle = c; f.fillRect(lx, ly, 3, 2); e.fillStyle = c; e.fillRect(lx - 1, ly - 1, 5, 4);
      }
      y += hh + 1;
    }
    f.fillStyle = 'rgba(0,0,0,.5)'; for (let y = 0; y < 448; y += 4) for (let x = (y / 4) % 2 * 2; x < 128; x += 4) f.fillRect(x, y, 2, 2);   // 타공 문
    f.strokeStyle = '#5a6066'; f.lineWidth = 6; f.strokeRect(3, 3, 122, 442);
    const T = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    add(g, new THREE.PlaneGeometry(0.56, 1.96), new THREE.MeshStandardMaterial({ map: T(front), emissive: 0xffffff, emissiveMap: T(glow), emissiveIntensity: 1.6, roughness: 0.4, metalness: 0.4 }), 0, 1.04, 0.503);
    add(g, new THREE.BoxGeometry(0.02, 0.3, 0.03), rail, 0.24, 1.1, 0.515);
    const back = document.createElement('canvas'); back.width = 128; back.height = 448; const b = back.getContext('2d');
    b.fillStyle = '#0b0c0e'; b.fillRect(0, 0, 128, 448);
    for (let i = 0; i < 26; i++) { b.strokeStyle = ['#2d5fb0', '#d9b02a', '#c43a2e', '#3a3d40', '#e8e8e8'][Math.floor(r() * 5)]; b.lineWidth = 2; const x0 = 20 + r() * 88; b.beginPath(); b.moveTo(x0, 448); b.bezierCurveTo(x0 + r() * 20 - 10, 300, 64 + r() * 20, 120, 40 + r() * 50, 10 + r() * 400); b.stroke(); }
    b.fillStyle = '#1c1e21'; b.fillRect(4, 10, 12, 428); b.fillStyle = '#ff5a3a'; for (let y = 30; y < 420; y += 24) b.fillRect(8, y, 4, 3);
    add(g, new THREE.PlaneGeometry(0.56, 1.96), new THREE.MeshStandardMaterial({ map: T(back), roughness: 0.7 }), 0, 1.04, -0.503, 0, Math.PI, 0);
    g.userData.collider = [0.3, 1.0, 0.5]; return g;
  }
  // 케이블 트레이 (랙 줄 위, 천장에 매닮): 길이 5.3m
  function trayT() {
    const g = new THREE.Group(), m = flat(0x9aa0a4, 0.4, 0.8), cab = flat(0x2d5fb0, 0.6), cab2 = flat(0xd9b02a, 0.6);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(5.3, 0.08, 0.02), m, 0, 0, s * 0.25);
    for (let x = -2.5; x <= 2.5; x += 0.3) add(g, new THREE.BoxGeometry(0.03, 0.015, 0.5), m, x, -0.035, 0);
    add(g, new THREE.BoxGeometry(5.2, 0.05, 0.16), cab, 0, -0.005, -0.08); add(g, new THREE.BoxGeometry(5.2, 0.04, 0.12), cab2, 0, -0.01, 0.1);
    for (const x of [-2.3, 0, 2.3]) for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.008, 0.008, 0.85, 4), m, x, 0.43, s * 0.25);
    return g;
  }
  function cracT() {
    const g = new THREE.Group(), body = flat(0xd8d6cf, 0.55, 0.1), dark = flat(0x2a2d30, 0.6);
    add(g, new THREE.BoxGeometry(1.8, 1.95, 0.8), body, 0, 0.975, 0);
    for (let i = 0; i < 12; i++) add(g, new THREE.BoxGeometry(1.5, 0.02, 0.01), dark, 0, 0.3 + i * 0.07, 0.405);
    add(g, new THREE.BoxGeometry(0.22, 0.14, 0.01), new THREE.MeshStandardMaterial({ color: 0x0a1a10, emissive: 0x3cff9a, emissiveIntensity: 0.8 }), 0.55, 1.6, 0.405);
    add(g, new THREE.BoxGeometry(1.82, 0.08, 0.82), flat(0x6a6e72, 0.5, 0.4), 0, 1.96, 0);
    g.userData.collider = [0.9, 0.98, 0.4]; return g;
  }
  function upsT() {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(0.6, 1.8, 0.8), flat(0x2b2e32, 0.5, 0.4), 0, 0.9, 0);
    add(g, new THREE.BoxGeometry(0.2, 0.1, 0.01), new THREE.MeshStandardMaterial({ color: 0x08121a, emissive: 0x4fb0ff, emissiveIntensity: 0.9 }), 0, 1.45, 0.405);
    for (let i = 0; i < 6; i++) add(g, new THREE.BoxGeometry(0.5, 0.01, 0.01), flat(0x141618, 0.6), 0, 0.3 + i * 0.12, 0.405);
    g.userData.collider = [0.3, 0.9, 0.4]; return g;
  }
  function tableT() {
    const g = new THREE.Group(), top = flat(0x6b5440, 0.5), leg = flat(0x3a3d40, 0.45, 0.6), dark = flat(0x18191b, 0.4, 0.2), paper = flat(0xf2f0ea, 0.85);
    add(g, new THREE.BoxGeometry(3.6, 0.05, 1.3), top, 0, 0.74, 0);
    for (const sx of [-1.55, 1.55]) for (const sz of [-0.5, 0.5]) add(g, new THREE.BoxGeometry(0.06, 0.72, 0.06), leg, sx, 0.36, sz);
    for (const sz of [-0.5, 0.5]) add(g, new THREE.BoxGeometry(3.1, 0.06, 0.04), leg, 0, 0.68, sz);
    add(g, new THREE.CylinderGeometry(0.14, 0.16, 0.05, 3), dark, 0, 0.79, 0);        // 회의용 전화
    for (const [x, z, r] of [[-1.1, 0.3, 0.2], [0.4, -0.35, -0.1], [1.2, 0.32, 0.3]]) add(g, new THREE.BoxGeometry(0.21, 0.01, 0.3), paper, x, 0.77, z, 0, r, 0);
    add(g, new THREE.BoxGeometry(0.34, 0.02, 0.24), dark, -0.3, 0.775, 0.3); add(g, new THREE.BoxGeometry(0.34, 0.22, 0.012), dark, -0.3, 0.88, 0.42, -0.2);
    g.userData.collider = [1.8, 0.38, 0.65]; return g;
  }
  // 안내 데스크: 나무 앞판 + 석재 윗단 + 숨은 조명 띠, 안쪽 업무대에 모니터·전화·서류
  function counterT() {
    const g = new THREE.Group(), wood = flat(0x6b4e36, 0.55), stone = flat(0x2f3133, 0.35, 0.1), white = flat(0xe2ded6, 0.6), dark = flat(0x18191b, 0.4, 0.2);
    add(g, new THREE.BoxGeometry(4.2, 1.06, 0.06), wood, 0, 0.62, -0.33);
    add(g, new THREE.BoxGeometry(4.16, 0.09, 0.06), dark, 0, 0.045, -0.28);
    add(g, new THREE.BoxGeometry(4.3, 0.05, 0.36), stone, 0, 1.17, -0.22);
    add(g, new THREE.BoxGeometry(4.1, 0.02, 0.012), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd9a0, emissiveIntensity: 1.6 }), 0, 1.13, -0.366, 0, 0, 0, false);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.06, 1.15, 0.75), wood, s * 2.1, 0.575, 0);
    add(g, new THREE.BoxGeometry(4.1, 0.04, 0.52), white, 0, 0.76, 0.1);
    for (const s of [-1, 1]) {
      add(g, new THREE.BoxGeometry(0.2, 0.02, 0.15), dark, s * 0.9, 0.79, 0.02); add(g, new THREE.BoxGeometry(0.04, 0.2, 0.04), dark, s * 0.9, 0.88, 0.02);
      add(g, new THREE.BoxGeometry(0.55, 0.33, 0.03), dark, s * 0.9, 1.05, 0.03);
      add(g, new THREE.PlaneGeometry(0.51, 0.29), new THREE.MeshStandardMaterial({ color: 0x0a0d12, emissive: 0x2a4a6a, emissiveIntensity: 0.8 }), s * 0.9, 1.05, 0.047, 0, 0, 0, false);
    }
    add(g, new THREE.BoxGeometry(0.2, 0.06, 0.18), dark, 0.2, 0.81, 0.15);
    add(g, new THREE.BoxGeometry(0.3, 0.012, 0.22), flat(0xf2f0ea, 0.85), -0.3, 0.786, 0.18, 0, 0.2, 0);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 48; const x = cv.getContext('2d');
    x.fillStyle = '#2a2d30'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#e8e2d2'; x.font = 'bold 24px "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif'; x.textAlign = 'center'; x.fillText('INFORMATION', 128, 33);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    add(g, new THREE.PlaneGeometry(1.2, 0.22), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), 0, 0.82, -0.362, 0, Math.PI, 0, false);
    g.userData.collider = [2.1, 0.58, 0.37]; return g;
  }
  function sofaT() {
    const g = new THREE.Group(), fab = flat(0x3c4a57, 0.95), leg = flat(0x1c1d1f, 0.5, 0.5);
    add(g, new THREE.BoxGeometry(2.0, 0.3, 0.85), fab, 0, 0.27, 0);
    for (const s of [-0.48, 0.48]) add(g, new THREE.BoxGeometry(0.94, 0.12, 0.66), fab, s, 0.48, 0.07);   // 방석 2개
    add(g, new THREE.BoxGeometry(2.0, 0.45, 0.2), fab, 0, 0.62, -0.33);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.2, 0.3, 0.85), fab, s * 0.9, 0.55, 0);
    for (const sx of [-0.9, 0.9]) for (const sz of [-0.35, 0.35]) add(g, new THREE.BoxGeometry(0.05, 0.12, 0.05), leg, sx, 0.06, sz);
    g.userData.collider = [1.0, 0.42, 0.43]; return g;
  }
  function shelfT() {
    const g = new THREE.Group(), m = flat(0x5a6670, 0.5, 0.6), box = flat(0xa88a5c, 0.85), box2 = flat(0x8f7a58, 0.85);
    for (const sx of [-0.95, 0.95]) for (const sz of [-0.22, 0.22]) add(g, new THREE.BoxGeometry(0.04, 2.2, 0.04), m, sx, 1.1, sz);
    for (const y of [0.1, 0.8, 1.5, 2.15]) add(g, new THREE.BoxGeometry(1.94, 0.03, 0.48), m, 0, y, 0);
    for (const y of [0.1, 0.8, 1.5]) for (let i = 0; i < 3; i++) if ((i + y * 10) % 4 > 0.5) add(g, new THREE.BoxGeometry(0.5, 0.4, 0.4), (i + y * 10) % 3 > 1 ? box2 : box, -0.6 + i * 0.6, y + 0.22, 0);
    g.userData.collider = [1.0, 1.1, 0.25]; return g;
  }
  function laptopT() {
    const g = new THREE.Group(), body = flat(0x2a2c2f, 0.4, 0.5);
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 80; const c = cv.getContext('2d');
    c.fillStyle = '#04121c'; c.fillRect(0, 0, 128, 80); c.fillStyle = '#3fd0ff';
    for (let y = 8; y < 72; y += 7) c.fillRect(8, y, 20 + Math.random() * 90, 3);
    c.strokeStyle = '#ff5a3a'; c.lineWidth = 3; c.strokeRect(2, 2, 124, 76);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    add(g, new THREE.BoxGeometry(0.36, 0.02, 0.25), body, 0, 0.01, 0);
    add(g, new THREE.BoxGeometry(0.36, 0.24, 0.012), body, 0, 0.13, -0.13, -0.25);
    add(g, new THREE.PlaneGeometry(0.33, 0.21), new THREE.MeshBasicMaterial({ map: t }), 0, 0.13, -0.123, -0.25);
    return g;
  }
  // 화분: 흙 + 잎 뭉치 (낮은 다면체를 겹쳐서)
  function plantT() {
    const g = new THREE.Group(), pot = flat(0x3b3f43, 0.6, 0.2), leafA = flat(0x3e6b38, 0.75), leafB = flat(0x2f5a2c, 0.75), stem = flat(0x4a3b2a, 0.8);
    add(g, new THREE.CylinderGeometry(0.22, 0.17, 0.45, 16), pot, 0, 0.225, 0);
    add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16), flat(0x2a2118, 0.95), 0, 0.44, 0);
    add(g, new THREE.CylinderGeometry(0.02, 0.025, 0.7, 6), stem, 0, 0.8, 0);
    const r = (() => { let s = 5; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, y = 0.75 + (i % 3) * 0.22 + r() * 0.1, d = 0.12 + r() * 0.12;
      const m = add(g, new THREE.IcosahedronGeometry(0.2 + r() * 0.06, 0), i % 2 ? leafA : leafB, Math.cos(a) * d, y, Math.sin(a) * d, r() * 3, r() * 3, 0);
      m.scale.set(1, 0.7, 1);
    }
    g.userData.collider = [0.22, 0.5, 0.22]; return g;
  }
  function planterT() {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(0.9, 0.6, 0.6), flat(0x6d6a65, 0.8), 0, 0.3, 0);
    add(g, new THREE.BoxGeometry(0.82, 0.02, 0.52), flat(0x2a2118, 0.95), 0, 0.59, 0);
    const lf = flat(0x355f31, 0.8);
    for (let i = 0; i < 5; i++) add(g, new THREE.IcosahedronGeometry(0.22, 0), lf, -0.3 + i * 0.15, 0.72 + (i % 2) * 0.08, (i % 2 ? 0.08 : -0.08), i, i * 2, 0);
    g.userData.collider = [0.45, 0.4, 0.3]; return g;
  }
  // 벽걸이 소품 (원점 = 벽면, 앞이 +z)
  function canvasPlane(w, h, cw, ch, draw, emissive = 0) {
    const t = cvTex(cw, ch, draw); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
    if (emissive) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = t; m.emissiveIntensity = emissive; }
    return [new THREE.PlaneGeometry(w, h), m];
  }
  function whiteboardT() {
    const g = new THREE.Group(), alu = flat(0xa9aeb2, 0.35, 0.8);
    add(g, new THREE.BoxGeometry(1.84, 1.14, 0.03), alu, 0, 1.55, 0.015);
    const [geo, m] = canvasPlane(1.76, 1.06, 352, 212, (x) => {
      x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, 352, 212);
      x.strokeStyle = '#2350a8'; x.lineWidth = 2.5; x.font = 'bold 18px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; x.fillStyle = '#2350a8';
      x.fillText('LOADING SCHEDULE', 16, 28);
      for (let i = 0; i < 4; i++) { x.strokeRect(20 + i * 82, 60, 60, 34); x.beginPath(); x.moveTo(80 + i * 82, 77); x.lineTo(100 + i * 82, 77); x.stroke(); }
      x.strokeStyle = '#c0392b'; x.beginPath(); x.ellipse(214, 77, 40, 26, 0, 0, 7); x.stroke();
      x.strokeStyle = '#333'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(20, 130 + i * 15); x.lineTo(120 + Math.sin(i * 3) * 60 + 60, 130 + i * 15); x.stroke(); }
    });
    add(g, geo, m, 0, 1.55, 0.032, 0, 0, 0, false);
    add(g, new THREE.BoxGeometry(1.6, 0.03, 0.07), alu, 0, 0.97, 0.05);
    for (const [x, c] of [[-0.3, 0x2350a8], [-0.2, 0xc0392b], [-0.1, 0x222222]]) add(g, new THREE.CylinderGeometry(0.01, 0.01, 0.12, 6), flat(c, 0.5), x, 0.995, 0.05, 0, 0, Math.PI / 2);
    return g;
  }
  function tvT(kind) {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(1.6, 0.94, 0.06), flat(0x101113, 0.35, 0.3), 0, 1.75, 0.04);
    const [geo, m] = canvasPlane(1.52, 0.86, 304, 172, (x) => {
      if (kind === 'map') {
        x.fillStyle = '#0b2135'; x.fillRect(0, 0, 304, 172); x.fillStyle = '#123a5a'; x.fillRect(0, 120, 304, 52);
        const cols = ['#d9541f', '#2d7bd0', '#3aa05a', '#c9a227', '#9aa3ab'];
        for (let i = 0; i < 40; i++) { x.fillStyle = cols[i % 5]; x.fillRect(30 + (i % 10) * 24, 40 + Math.floor(i / 10) * 16, 20, 10); }
        x.fillStyle = '#e8f0f7'; x.font = 'bold 14px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; x.fillText('PIER 3 · YARD STATUS', 10, 22);
        x.fillStyle = '#3ddc84'; x.fillRect(240, 10, 54, 16); x.fillStyle = '#0b2135'; x.fillText('NORMAL', 243, 23, 48);
      } else {
        for (let i = 0; i < 4; i++) { const gx = (i % 2) * 152, gy = Math.floor(i / 2) * 86, gr = x.createLinearGradient(gx, gy, gx, gy + 86);
          gr.addColorStop(0, '#2a3036'); gr.addColorStop(1, '#0e1114'); x.fillStyle = gr; x.fillRect(gx + 2, gy + 2, 148, 82);
          x.fillStyle = '#596068'; x.fillRect(gx + 20 + i * 12, gy + 40, 60, 30); x.fillStyle = '#e8f0f7'; x.font = '10px monospace'; x.fillText('CAM 0' + (i + 1), gx + 8, gy + 14); }
      }
    }, 0.9);
    add(g, geo, m, 0, 1.75, 0.072, 0, 0, 0, false);
    return g;
  }
  function noticeT() {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(1.2, 0.8, 0.03), flat(0x9a7246, 0.9), 0, 1.5, 0.015);
    add(g, new THREE.BoxGeometry(1.26, 0.86, 0.02), flat(0x5a4a3a, 0.7), 0, 1.5, 0.005);
    const papers = [[-0.38, 1.66, 0xf2f0ea], [-0.05, 1.62, 0xf6e7a2], [0.3, 1.68, 0xf2f0ea], [-0.3, 1.3, 0xd8e8f4], [0.1, 1.32, 0xf2f0ea], [0.38, 1.3, 0xf6c8c8]];
    for (const [x, y, c] of papers) add(g, new THREE.BoxGeometry(0.24, 0.3, 0.004), flat(c, 0.85), x, y, 0.033, 0, 0, (x * 7 % 1) * 0.1 - 0.05);
    return g;
  }
  // 회사 간판: 기본은 캠페인 항만운영사무소 (급습 맵은 다른 글자 · 색)
  function logoT(title = 'PORT OPERATIONS', sub = 'GRAYHAVEN PORT AUTHORITY · PIER 3', bg = '#1d3f6e', bar = '#f0b429') {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(2.6, 0.78, 0.05), flat(new THREE.Color(bg).getHex(), 0.4, 0.3), 0, 2.15, 0.025);
    const [geo, m] = canvasPlane(2.5, 0.68, 500, 136, (x) => {
      x.fillStyle = bg; x.fillRect(0, 0, 500, 136); x.fillStyle = bar; x.fillRect(24, 30, 10, 76);
      x.fillStyle = '#f1efe9'; x.font = 'bold 44px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; x.fillText(title, 52, 72, 430);
      x.font = '20px system-ui, sans-serif'; x.fillStyle = '#c8cfd6'; x.fillText(sub, 54, 104, 430);
    }, 0.35);
    add(g, geo, m, 0, 2.15, 0.052, 0, 0, 0, false);
    return g;
  }
  function extinguisherT() {
    const g = new THREE.Group(), red = flat(0xc0261c, 0.35, 0.2), blk = flat(0x18191b, 0.5);
    add(g, new THREE.CylinderGeometry(0.08, 0.08, 0.45, 14), red, 0, 0.5, 0.11);
    add(g, new THREE.SphereGeometry(0.08, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, 0.725, 0.11);
    add(g, new THREE.BoxGeometry(0.05, 0.08, 0.05), blk, 0, 0.8, 0.11); add(g, new THREE.BoxGeometry(0.14, 0.02, 0.03), blk, 0.04, 0.84, 0.11);
    add(g, new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), blk, 0.08, 0.62, 0.11, 0, 0, 0.2);
    add(g, new THREE.BoxGeometry(0.12, 0.08, 0.1), flat(0x55595c, 0.5, 0.5), 0, 0.62, 0.05);
    const [geo, m] = canvasPlane(0.26, 0.26, 64, 64, (x) => { x.fillStyle = '#c0261c'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff'; x.font = 'bold 11px sans-serif'; x.textAlign = 'center'; x.fillText('FIRE', 32, 46); x.font = 'bold 8px sans-serif'; x.fillText('EXTINGUISHER', 32, 57, 60); x.fillRect(26, 8, 12, 26); }, 0.25);
    add(g, geo, m, 0, 1.15, 0.005, 0, 0, 0, false);
    return g;
  }
  function exitT() {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(0.42, 0.16, 0.06), flat(0xe8e8e2, 0.5), 0, 2.48, 0.03);
    const [geo, m] = canvasPlane(0.38, 0.13, 152, 52, (x) => { x.fillStyle = '#16100e'; x.fillRect(0, 0, 152, 52); x.fillStyle = '#ff2b1c'; x.font = '800 42px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('EXIT', 76, 41, 136); }, 1.6);
    add(g, geo, m, 0, 2.48, 0.062, 0, 0, 0, false);
    return g;
  }
  function coolerT() {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(0.32, 0.95, 0.32), flat(0xe6e4de, 0.5), 0, 0.475, 0);
    add(g, new THREE.CylinderGeometry(0.13, 0.13, 0.4, 16), new THREE.MeshStandardMaterial({ color: 0x8fbad8, roughness: 0.1, transparent: true, opacity: 0.7 }), 0, 1.15, 0);
    for (const [x, c] of [[-0.06, 0x2f6fd0], [0.06, 0xc0392b]]) add(g, new THREE.BoxGeometry(0.03, 0.04, 0.04), flat(c, 0.4), x, 0.72, 0.17);
    g.userData.collider = [0.16, 0.6, 0.16]; return g;
  }
  function printerT() {
    const g = new THREE.Group(), body = flat(0xd9d7d0, 0.5), dark = flat(0x3a3d40, 0.5);
    add(g, new THREE.BoxGeometry(0.62, 0.55, 0.55), dark, 0, 0.275, 0);
    add(g, new THREE.BoxGeometry(0.6, 0.45, 0.52), body, 0, 0.775, 0);
    add(g, new THREE.BoxGeometry(0.5, 0.04, 0.3), body, 0, 1.02, -0.05);
    add(g, new THREE.BoxGeometry(0.2, 0.08, 0.01), new THREE.MeshStandardMaterial({ color: 0x08121a, emissive: 0x4fb0ff, emissiveIntensity: 0.8 }), 0.15, 0.95, 0.265);
    add(g, new THREE.BoxGeometry(0.21, 0.01, 0.29), flat(0xf2f0ea, 0.85), 0, 0.85, 0.28);
    g.userData.collider = [0.31, 0.52, 0.28]; return g;
  }
  function partitionT() {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(1.5, 1.22, 0.05), flat(0x55606b, 0.95), 0, 0.61, 0);
    add(g, new THREE.BoxGeometry(1.52, 0.03, 0.07), flat(0xa9aeb2, 0.35, 0.8), 0, 1.235, 0);
    g.userData.collider = [0.75, 0.62, 0.04]; return g;
  }
  return { cvTex, tileMat, deskT, chairT, cabinetT, rackT, trayT, cracT, upsT, tableT, counterT, sofaT, shelfT, laptopT, plantT, planterT, canvasPlane, whiteboardT, tvT, noticeT, logoT, extinguisherT, exitT, coolerT, printerT, partitionT };
}
