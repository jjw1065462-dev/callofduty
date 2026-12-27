// 좀비 5종 디자인 (조형 엔진 sculpt.js 로 깎음)
//   워커 · 헌터 워커 (사람 크기) · 브루저 워커 (약 2배) · 차저 워커 (약 4.5배) · 기가 워커 (약 7배)
//   공통 설정: 항구 도시에 번진 감염. 피부는 잿빛 녹색에 멍 자국, 감염이 깊어질수록 검붉은 종양 덩어리가 자라고
//   그 갈라진 틈에서 호박색 빛이 샘 → 큰 개체일수록 이 빛나는 종양이 약점
// 각 모델은 사람 기준 단위(키 1.75m 안팎)로 만든 뒤 frame 크기로 키움 → 나중에 게임용 뼈대에 붙일 때도 같은 관절 위치를 씀
import { rigFromJoints, skinWeights } from './zombieRigDef.js';
import { Sculpt, mesh, add, sub, mul, norm, cross, dot, len, basis, euler, lerp3, rmul, fbm, noise3, ridge, I3 , mirrorX } from './sculpt.js';

// ───── 정보 카드 ─────
export const ZOMBIES = [
  { id: 'walker', name: '워커', en: 'WALKER', scale: 1, height: '약 1.75m', role: '기본 무리',
    look: '항만 노동자였던 감염자. 찢어진 형광 조끼와 회색 티셔츠, 작업 바지, 한쪽만 남은 작업화. 목덜미의 물린 상처, 살점이 떨어져 뼈가 드러난 오른팔, 한쪽 볼이 찢겨 드러난 이빨. 한 팔을 앞으로 뻗고 한 다리를 끌며 걸음',
    play: '느리게 걷고 무리 지어 몰려옴. 머리를 맞히면 바로 쓰러짐. 붙잡으면 물어뜯음' },
  { id: 'hunter', name: '헌터 워커', en: 'HUNTER WALKER', scale: 1.05, height: '약 1.85m (달릴 때 1.4m)', role: '속도형',
    look: '살이 말라붙어 갈비뼈와 척추 마디가 드러난 몸, 길어진 팔과 손가락 끝에 뼈 발톱. 턱이 빠질 만큼 벌어진 입, 털 없는 창백한 머리. 너덜너덜한 검은 후드와 무릎에서 찢긴 트레이닝 바지, 맨발',
    play: '몸을 낮추고 네 발로 질주하다 도약해 덮침. 체력은 낮지만 빠르고 옆으로 꺾어 달려 맞히기 어려움' },
  { id: 'high', name: '하이 워커', en: 'HIGH WALKER', scale: 1.5, height: '약 2.7m', role: '중보병',
    look: '진압 경찰이었던 감염자가 부풀어 오른 거구. 길어진 팔다리와 불룩한 근육, 터진 검은 진압 조끼와 가슴 방탄판, 어깨 보호대. 어깨와 등줄기를 뚫고 솟은 뼈 돌기, 찢어진 기동복 바지와 전투화',
    play: '사람보다 1.5배 큰 덩치로 성큼성큼 뛰어옴. 브루저보다 훨씬 빠르고 일반 총 몇 발로는 안 쓰러짐. 한 팔로 크게 후려침' },
  { id: 'armor', name: '아머 워커', en: 'ARMOR WALKER', scale: 1.03, height: '약 1.85m', role: '튼튼한 무리',
    look: '검문소를 지키다 감염된 경비병. 방탄 헬멧과 판 조끼, 어깨 · 팔꿈치 · 무릎 보호대, 총구멍이 난 앞판, 찢긴 야전복 사이로 드러난 살. 물어뜯긴 목과 오른 팔뚝',
    play: '워커와 같이 걷지만 체력이 두 배쯤. 헬멧이 머리 피해를 조금 막아 한 발에 안 쓰러질 때가 있음' },
  { id: 'warrior', name: '워리어 워커', en: 'WARRIOR WALKER', scale: 1.75, height: '약 2.9m', role: '중형 보병',
    look: '조선소 용접공이었던 거구. 불에 그을린 가죽 앞치마와 멜빵, 터진 작업 바지. 오른 어깨의 종양과 팔뚝에 솟은 뼈 판, 왼팔에 감은 천',
    play: '하이와 브루저 사이의 덩치. 보통 걸음으로 다가와 팔을 크게 휘두름. 특별한 재주는 없음' },
  { id: 'dash', name: '대시 워커', en: 'DASH WALKER', scale: 1.6, height: '약 2.3m (굽은 채)', role: '돌진형 (약함)',
    look: '앞으로 굽은 몸에 이마와 두 어깨를 덮은 뼈 판과 짧은 뿔. 등에는 누런 녹색 점액 주머니가 매달려 흘러내림',
    play: '가까워지면 어깨를 앞세워 짧게 돌진. 벽에 부딪히면 잠깐 멍해짐. 아주 가끔 지나간 자리에 점액을 남겨 밟으면 느려짐. 등 주머니가 약점이고 덩치에 비해 약함' },
  { id: 'bruiser', name: '브루저 워커', en: 'BRUISER WALKER', scale: 2, height: '약 3.4m', role: '중대형 탱커',
    look: '근육과 지방이 부풀어 터진 거구. 오른팔이 몽둥이처럼 비대해지고 손등·팔뚝에 뼈 판이 솟음, 팔에 계류용 쇠사슬이 감겨 박힘. 어깨 사이에 파묻힌 작은 머리. 살에 파묻힌 벨트와 찢어진 경비원 바지. 등 위쪽에 빛나는 종양 덩어리',
    play: '정면은 총알을 잘 버팀. 큰 팔로 내려찍어 주변을 날림. 등 종양을 맞히면 큰 피해' },
  { id: 'charger', name: '차저 워커', en: 'CHARGER WALKER', scale: 4.5, height: '약 7.9m (등 혹 꼭대기)', role: '대형 돌진',
    look: '고릴라처럼 거대한 앞팔 주먹으로 땅을 짚고 다니는 몸. 머리와 어깨 앞을 여러 겹의 뼈 판이 방패처럼 덮고 앞으로 뼈 가시가 뻗음. 방패 아래 세로로 갈라진 턱. 짧은 뒷다리. 등 혹 뒤쪽에 부풀어 빛나는 주머니, 몸에 꽂힌 철근',
    play: '플레이어를 향해 일직선으로 돌진, 벽·차에 부딪히면 잠시 멈칫. 앞쪽 뼈 방패는 거의 안 뚫림. 옆으로 피해 등 주머니를 노림' },
  { id: 'giga', name: '기가 워커', en: 'GIGA WALKER', scale: 7, height: '약 12.3m', role: '초대형',
    look: '수많은 시체가 한 덩어리로 엉겨 붙은 거인. 몸 곳곳에서 사람 팔과 머리가 튀어나옴. 왼쪽 어깨에 컨테이너 조각이 갑옷처럼 박힘. 등에 뼈 첨탑, 길게 늘어진 팔, 뿔 왕관을 쓴 작은 머리. 열린 가슴 갈비뼈 우리 속에서 고동치는 빛의 핵',
    play: '느리지만 한 걸음마다 땅이 울리고, 팔을 휘둘러 넓게 쓸어냄. 다리를 공격해 무릎 꿇리면 가슴 핵이 드러남. 궤도 폭격급 지원이 필요' },
];

// ───── 보조: 선분 방향으로 y축을 맞춘 회전 ─────
function alongY(dir, hint = [0, 0, 1]) {
  const y = norm(dir); let x = cross(y, hint); if (len(x) < 1e-5) x = cross(y, [1, 0, 0]); x = norm(x); const z = cross(x, y);
  return [...x, ...y, ...z];
}
const L3 = lerp3;
// 선분 위 t 지점에 근육 덩어리 (선분 방향으로 길쭉)
function bulge(B, a, b, t, r, off = [0, 0, 0], o = {}) {
  const R = alongY(sub(b, a), o.hint || [0, 0, 1]);
  B.ell(add(L3(a, b, t), rmul(R, off)), r, R, o);
}
// 시드 고정 난수
function rng(seed) { let s = (seed >>> 0) % 2147483646 + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }

// ───── 머리 (머리뼈 중심이 원점, 사람 머리 크기) ─────
//   o.jaw: 턱 벌림(rad), o.gaunt: 0~1 마름, o.tear: 1(왼볼)/-1(오른볼) 찢김, o.nose: false 면 코가 썩어 없음,
//   o.long: 턱 길이 배율, o.teeth: 'human'|'fang', o.ears, o.brow, o.hair: true
function head(B, o = {}) {
  const jaw = o.jaw ?? 0.25, g = o.gaunt ?? 0, longJ = o.long ?? 1;
  const mini = !!B.marks.jaw, T = (t) => mini ? 'mini' : t;   // 두 번째부터는 몸에 붙은 작은 머리 (기가): 뼈대 턱·머리가 아님
  B.with({ mat: 'skin', k: 0.016, tag: T('head') }, () => {
    B.ell([0, 0.026, -0.014], [0.073, 0.083, 0.094]);                                  // 머리통
    B.ell([0, 0.034, 0.045], [0.064, 0.058, 0.05]);                                    // 이마
    B.cap([-0.043, 0.012, 0.076], [0.043, 0.012, 0.076], 0.012 + (o.brow || 0), 0.012 + (o.brow || 0), { k: 0.014 });  // 눈썹뼈
    for (const s of [1, -1]) {
      B.ell([s * 0.047, -0.022, 0.057], [0.019 - g * 0.004, 0.017, 0.021]);           // 광대
      B.ell([s * 0.074, -0.004, -0.004], [0.009, 0.028, 0.018], euler(0, s * 0.3, 0), { k: 0.006, tag: T('ear') });   // 귀
      if (g > 0.3) B.sph([s * 0.04, -0.045, 0.05], 0.014, { op: 'sub', k: 0.025, mat: 'skin' });                       // 꺼진 볼
    }
    B.ell([0, -0.036, 0.058], [0.04, 0.034, 0.034]);                                   // 위턱
    if (o.nose !== false) { B.cap([0, 0.006, 0.088], [0, -0.022, 0.104], 0.008, 0.011, { k: 0.01 }); B.sph([0, -0.026, 0.098], 0.012, { k: 0.008 }); }
    else B.ell([0, -0.012, 0.092], [0.012, 0.016, 0.02], I3, { op: 'sub', k: 0.006, mat: 'mouth' });                 // 썩어 없어진 코 구멍
    // 아래턱: 귀 앞 경첩에서 벌어짐
    B.frame([0, -0.028, 0.004], euler(jaw, 0, 0), 1, () => B.with({ tag: T('jaw') }, () => {
      if (!mini) { B.marks.jaw = B.P([0, 0, 0]); B.marks.chin = B.P([0, -0.06 * longJ, 0.058]); }   // 뼈대용: 턱 경첩 · 턱끝
      for (const s of [1, -1]) B.cap([s * 0.053, 0.0, -0.012], [s * 0.034, -0.058 * longJ, 0.044], 0.014, 0.012);
      B.cap([0.034, -0.058 * longJ, 0.044], [-0.034, -0.058 * longJ, 0.044], 0.012, 0.012);
      B.ell([0, -0.06 * longJ, 0.058], [0.021, 0.016, 0.016]);
      // 아래 이빨 + 턱 안쪽 (혀 자리)을 파서 U 자 턱으로
      B.ell([0, -0.046 * longJ, 0.048], [0.026, 0.013, 0.042], I3, { op: 'sub', k: 0.006, mat: 'mouth' });
      teeth(B, -0.044 * longJ, o.teeth, 1, o.missing);
    }));
    // 목
    // 목: 몸통의 목 관절 쪽으로 (없으면 곧장 아래)
    const nb = o.neckTo ? B.toLocal(o.neckTo) : [0, -0.17, -0.035], nd = norm(sub(nb, [0, -0.04, -0.02]));
    const ne = add([0, -0.04, -0.02], mul(nd, Math.min(0.14, len(sub(nb, [0, -0.04, -0.02])))));
    B.cap([0, -0.04, -0.02], ne, 0.048 - g * 0.008, 0.052 - g * 0.006, { tag: T('neck') });
    if (g > 0.4) for (const s of [1, -1]) B.cap([s * 0.025, -0.06, 0.02], add(ne, [s * 0.012, 0, 0.04]), 0.009, 0.011, { k: 0.01, tag: T('neck') });   // 목 힘줄
  });
  // 파냄: 눈구멍 · 입 · 찢긴 볼
  B.with({ op: 'sub' }, () => {
    for (const s of [1, -1]) B.ell([s * 0.031, 0.002, 0.08], [0.018, 0.015, 0.014], I3, { k: 0.014, mat: 'socket' });
    // 입: 위아래 이 사이 (턱이 벌어진 만큼 아래로 깊게)
    const open = Math.sin(jaw) * 0.075 * longJ;
    B.ell([0, -0.057, 0.072], [0.027, 0.011, 0.04], I3, { k: 0.006, mat: 'mouth' });                       // 위쪽 (위 이 뒤)
    B.ell([0, -0.06 - open * 0.4, 0.06], [0.03, 0.005 + open * 0.36, 0.03], euler(jaw * 0.5, 0, 0), { k: 0.006, mat: 'mouth' });   // 벌어진 사이
    if (o.tear) B.ell([o.tear * 0.033, -0.055 - open * 0.3, 0.066], [0.018, 0.01 + open * 0.4, 0.03], I3, { k: 0.006, mat: 'flesh' });
  });
  teeth(B, -0.044, o.teeth, -1, o.missing);
  // 눈: 푹 꺼진 자리에 탁한 눈알, 처진 윗눈꺼풀
  for (const s of [1, -1]) {
    B.extra('eye', { p: [s * 0.031, 0.002, 0.066], r: 0.0112, mini });
    B.ell([s * 0.031, 0.0105, 0.071], [0.0165, 0.0072, 0.0115], euler(0.25, 0, s * -0.12), { op: 'add2', mat: 'skin', k: 0.004, tag: T('head') });
    B.ell([s * 0.031, -0.0085, 0.072], [0.015, 0.0045, 0.009], I3, { op: 'add2', mat: 'skin', k: 0.004, tag: T('head') });
  }
  const nd = B.detail.length;
  B.detailAround([0, -0.01, 0.0], 0.155, 0.0035);
  if (!mini && B.detail.length > nd) B.detail[nd].face = true;   // 게임용으로 낮출 때도 얼굴은 더 촘촘히
}
// 이빨 한 줄: y 높이, 위(-1: 아래로 자람)/아래(1: 위로 자람)
function teeth(B, y, kind = 'human', dir = -1, missing = []) {
  const fang = kind === 'fang';
  for (let i = 0; i < 10; i++) {
    if (missing?.includes(i + (dir < 0 ? 0 : 10))) continue;
    const t = (i - 4.5) / 4.5, x = t * 0.024, z = 0.083 - t * t * 0.022, l = fang ? (i === 2 || i === 7 ? 0.014 : 0.009) : 0.0075;
    const base = [x, y + (dir < 0 ? 0.002 : -0.002), z - 0.004];
    B.cap(base, [x * 1.02, y + dir * l, z], 0.0032, fang ? 0.0008 : 0.0026, { op: 'add2', mat: 'teeth', k: 0.001 });
  }
}

// ───── 손 (손목이 원점, +z 손가락, +y 손등, side: 1 오른손 / -1 왼손) ─────
//   o.curl: [관절1, 관절2, 관절3] 굽힘(rad), o.spread, o.len 손가락 길이 배율, o.claw 발톱 길이, o.thick 굵기, o.missing 없는 손가락 번호
function hand(B, side, o = {}) {
  const curl = o.curl || [0.35, 0.5, 0.35], th = o.thick || 1, Lm = o.len || 1;
  B.with({ mat: 'skin', k: 0.009, tag: o.tag || 'hand' }, () => {
    B.ell([0, 0, 0.006], [0.03 * th, 0.019 * th, 0.024]);                    // 손목
    B.ell([0, 0, 0.05], [0.041 * th, 0.015 * th, 0.047]);                    // 손바닥
    B.ell([side * 0.026, -0.008, 0.035], [0.018 * th, 0.016 * th, 0.03], I3, { k: 0.012 });   // 엄지 두덩
    const fx = [-0.027, -0.009, 0.009, 0.027], fl = [0.82, 1.0, 1.08, 1.0];  // 새끼 → 검지 (+x 쪽이 검지: side 로 뒤집음)
    for (let f = 0; f < 4; f++) {
      if (o.missing?.includes(f)) continue;
      const x = side * fx[f], spread = side * (f - 1.5) * -0.07 * (o.spread ?? 1);
      let p = [x, 0.001, 0.092], ang = 0;
      const pts = [p], seg = [0.042, 0.026, 0.02].map(s => s * fl[f] * Lm);
      for (let s = 0; s < 3; s++) {
        ang += curl[s] * (o.curlVar ? 1 + Math.sin(f * 2.3 + s) * o.curlVar : 1);
        const d = [Math.sin(spread) * Math.cos(ang), -Math.sin(ang), Math.cos(spread) * Math.cos(ang)];
        p = add(p, mul(d, seg[s])); pts.push(p);
      }
      const r = [0.0098, 0.0088, 0.0078, 0.0068].map(v => v * th);
      B.chain(pts, r, { k: 0.004 });
      for (let s = 1; s < 3; s++) B.sph(pts[s], r[s] * 1.08, { k: 0.004 });   // 마디
      if (o.claw) {
        const d = norm(sub(pts[3], pts[2]));
        B.cap(sub(pts[3], mul(d, 0.008)), add(pts[3], add(mul(d, o.claw), [0, -o.claw * 0.25, 0])), 0.0055 * th, 0.0007, { mat: 'nail', k: 0.003 });
      } else B.ell(add(pts[3], [0, 0.004, -0.004]), [0.006, 0.002, 0.007], I3, { mat: 'nail', k: 0.002 });
    }
    // 엄지
    let p = [side * 0.03, -0.006, 0.022], ang = 0;
    const pts = [p], seg = [0.034, 0.028, 0.024].map(s => s * Lm);
    for (let s = 0; s < 3; s++) {
      ang += (o.thumbCurl ?? 0.3);
      const d = norm([side * (0.75 - ang * 0.5), -0.35 - ang * 0.3, 0.6 + ang * 0.2]);
      p = add(p, mul(d, seg[s])); pts.push(p);
    }
    B.chain(pts, [0.013, 0.011, 0.0095, 0.008].map(v => v * th), { k: 0.005 });
    if (o.claw) { const d = norm(sub(pts[3], pts[2])); B.cap(pts[3], add(pts[3], mul(d, o.claw * 0.8)), 0.006 * th, 0.0008, { mat: 'nail', k: 0.003 }); }
  });
  B.detailAround([0, 0, 0.075], 0.1 * Math.max(1, Lm * 0.9 + (o.claw || 0) * 3), 0.0028);
}

// ───── 발 (발목이 원점, +z 앞) ─────
function foot(B, o = {}) {
  const boot = o.boot, long = o.long || 1;
  B.with({ mat: boot ? 'boot' : 'skin', k: 0.012, tag: 'foot' }, () => {
    B.sph([0, -0.045, -0.035], boot ? 0.04 : 0.034);                       // 뒤꿈치
    B.ell([0, -0.045, 0.06 * long], boot ? [0.046, 0.036, 0.112 * long] : [0.041, 0.028, 0.095 * long]);
    B.ell([0, -0.062, 0.14 * long], boot ? [0.047, 0.027, 0.058] : [0.045, 0.022, 0.045]);
    if (boot) { B.cap([0, -0.01, -0.005], [0, 0.1, -0.01], 0.047, 0.043); B.box([0, -0.083, 0.07], [0.054, 0.012, 0.15], I3, 0.01, { k: 0.004, mat: 'sole' }); }
    else for (let t = 0; t < 5; t++) {
      const x = (t - 1.6) * 0.0165, r = t === 0 ? 0.012 : 0.0085 - t * 0.0006, l = (t === 0 ? 0.04 : 0.032 - t * 0.003) * (o.toeLen || 1);
      const z0 = 0.165 * long - Math.abs(t - 0.4) * 0.008;
      B.cap([x, -0.064, z0], [x * 1.08, -0.07 - (o.toeCurl || 0) * 0.01, z0 + l], r, r * 0.85, { k: 0.005 });
      if (o.claw) B.cap([x * 1.08, -0.07, z0 + l], [x * 1.1, -0.078, z0 + l + o.claw], r * 0.6, 0.0008, { mat: 'nail', k: 0.002 });
    }
  });
}

// ───── 몸통 + 팔다리 (관절 좌표는 세계 기준) ─────
//   J: pelvis waist chest neck shL shR elL elR wrL wrR hipL hipR knL knR anL anR toeL toeR
//   o: r 굵기, w 몸 폭, belly 배, chestD 가슴 두께, mus 근육, thin 마름(갈비·척추 드러남), arm{L,R} 팔 굵기 배율
function body(B, J, o = {}) {
  const r = o.r || 1, w = o.w || 1, mus = o.mus ?? 1, thin = o.thin || 0, fw = o.fwd || [0, 0, 1];
  const Rpel = alongY(sub(J.waist, J.pelvis), fw), Rab = alongY(sub(J.chest, J.pelvis), fw), Rch = alongY(sub(J.neck, J.waist), fw);
  const P = (base, R, v) => add(base, rmul(R, v));
  B.with({ mat: 'skin', k: 0.04 * r, tag: 'pelvis' }, () => {
    B.ell(J.pelvis, [0.155 * w * r, 0.105 * r, 0.11 * r], Rpel);
    for (const s of [1, -1]) B.ell(P(J.pelvis, Rpel, [s * 0.07 * w, -0.035, -0.06]), [0.078 * r, 0.09 * r, 0.075 * r], Rpel);   // 엉덩이
  });
  B.with({ mat: 'skin', k: 0.05 * r, tag: 'torso' }, () => {
    B.ell(P(J.waist, Rab, [0, 0, (o.belly || 0) * 0.5]), [(0.13 + (o.belly || 0) * 0.6) * w * r, 0.12 * r, (0.1 + (o.belly || 0)) * r], Rab);   // 배
    B.ell(J.chest, [0.155 * w * r, 0.17 * r, (0.112 + (o.chestD || 0)) * r], Rch);                     // 가슴통
    B.chain([J.pelvis, J.waist, J.chest, J.neck], [0.075 * r, 0.075 * r, 0.08 * r, 0.055 * r]);
    for (const s of [1, -1]) {
      const sh = s > 0 ? J.shL : J.shR;
      B.ell(P(J.chest, Rch, [s * 0.07 * w, 0.045, 0.082 + (o.chestD || 0) * 0.7]), [0.072 * mus * r, 0.056 * mus * r, 0.034 * mus * r], Rch, { k: 0.03 * r });   // 가슴 근육
      B.cap(P(J.neck, Rch, [s * 0.02, 0.0, -0.02]), sh, 0.05 * mus * r, 0.045 * mus * r, { k: 0.05 * r });   // 승모근
      B.ell(P(J.chest, Rch, [s * 0.1 * w, -0.02, -0.06]), [0.06 * mus * r, 0.12 * r, 0.045 * mus * r], Rch, { k: 0.04 * r });   // 광배근
    }
  });
  // 마른 몸: 갈비뼈 · 척추 마디
  if (thin > 0) B.with({ mat: 'skin', k: 0.012 * r, tag: 'torso' }, () => {
    for (let i = 0; i < 6; i++) for (const s of [1, -1]) {
      const y = 0.09 - i * 0.032, sp = 0.15 - i * 0.004;
      const pts = [[s * 0.03, y + 0.01, 0.105], [s * sp * 0.8 * w, y, 0.07], [s * sp * w, y - 0.012, -0.01]];
      B.chain(pts.map(v => P(J.chest, Rch, v)), [0.008 * thin * r, 0.01 * thin * r, 0.008 * thin * r]);
    }
    for (let i = 0; i < 9; i++) { const t = i / 8; B.sph(add(L3(J.waist, J.neck, t), rmul(Rch, [0, 0, -0.085 - 0.02 * Math.sin(t * 3)])), 0.016 * thin * r, { k: 0.012 * r }); }
  });
  // 팔
  for (const s of [1, -1]) {
    const sh = s > 0 ? J.shL : J.shR, el = s > 0 ? J.elL : J.elR, wr = s > 0 ? J.wrL : J.wrR;
    const ar = (s > 0 ? o.armL : o.armR) || 1, R = r * ar;
    B.with({ mat: 'skin', k: 0.025 * R, tag: 'uarm' }, () => {
      B.ell(add(sh, [s * 0.01, 0.005, 0]), [0.056 * mus * R, 0.06 * R, 0.056 * mus * R], I3, { k: 0.035 * R });   // 어깨 세모근
      B.cap(sh, el, 0.046 * R, 0.037 * R);
      bulge(B, sh, el, 0.5, [0.04 * mus * R, 0.085 * R, 0.044 * mus * R], [0, 0, 0.008], { k: 0.02 * R });
    });
    B.with({ mat: 'skin', k: 0.02 * R, tag: 'farm' }, () => {
      B.sph(el, 0.04 * R);
      B.cap(el, wr, 0.038 * R, 0.026 * R);
      bulge(B, el, wr, 0.28, [0.04 * mus * R, 0.08 * R, 0.035 * mus * R], [0, 0, 0], { k: 0.02 * R });
    });
  }
  // 다리
  for (const s of [1, -1]) {
    const hp = s > 0 ? J.hipL : J.hipR, kn = s > 0 ? J.knL : J.knR, an = s > 0 ? J.anL : J.anR;
    const lr = (s > 0 ? o.legL : o.legR) || 1, R = r * lr;
    B.with({ mat: 'skin', k: 0.03 * R, tag: 'thigh' }, () => {
      B.cap(hp, kn, 0.083 * R, 0.052 * R);
      bulge(B, hp, kn, 0.42, [0.072 * mus * R, 0.17 * R, 0.07 * mus * R], [0, 0, 0.01], { k: 0.03 * R });
      B.sph(kn, 0.048 * R, { k: 0.02 * R });
    });
    B.with({ mat: 'skin', k: 0.022 * R, tag: 'calf' }, () => {
      B.cap(kn, an, 0.048 * R, 0.031 * R);
      const legF = norm(sub(kn, hp));
      bulge(B, kn, an, 0.3, [0.047 * mus * R, 0.1 * R, 0.048 * mus * R], [0, 0, -0.022], { k: 0.025 * R, hint: o.legHint || [0, 0, 1] });
      void legF;
    });
  }
}
// 발: 발목에서 발끝 방향으로
function feet(B, J, oL = {}, oR = {}) {
  for (const s of [1, -1]) {
    const an = s > 0 ? J.anL : J.anR, toe = s > 0 ? J.toeL : J.toeR, o = s > 0 ? oL : oR;
    const d = sub(toe, an), hor = norm([d[0], 0, d[2]]);
    const pitch = Math.atan2(-(d[1] + 0.07), Math.hypot(d[0], d[2]));     // 발끝이 내려가면 + (끌거나 까치발)
    const R = basis([hor[0] * Math.cos(pitch), -Math.sin(pitch), hor[2] * Math.cos(pitch)], [0, 1, 0]);
    B.frame(an, R, o.s || 1, () => foot(B, o));
  }
}
// 손: 손목에서 fwd 방향, up(손등) 방향
function hands(B, J, oL, oR) {
  for (const s of [1, -1]) {
    const el = s > 0 ? J.elL : J.elR, wr = s > 0 ? J.wrL : J.wrR, o = s > 0 ? oL : oR;
    if (!o) continue;
    const fwd = o.fwd || norm(sub(wr, el)), R = basis(fwd, o.up || [0, 1, 0]);
    B.frame(wr, R, o.s || 1, () => hand(B, s > 0 ? -1 : 1, o));
  }
}
// 목 위에 머리 붙이기
function putHead(B, J, R, s, o) { B.frame(J.head, R, s, () => head(B, { neckTo: J.neck, ...o })); }

// 종양 덩어리 (빛나는 틈은 칠할 때 'growth' 위 능선 잡음으로)
function growth(B, c, r, n, seed, o = {}) {
  const R = rng(seed);
  B.with({ mat: 'growth', k: r * 0.35, tag: o.tag || 'growth' }, () => {
    B.sph(c, r * 0.75);
    for (let i = 0; i < n; i++) {
      const a = R() * 6.283, b = Math.acos(R() * 2 - 1), d = r * (0.55 + R() * 0.5);
      const p = add(c, [Math.sin(b) * Math.cos(a) * d * (o.sx || 1), Math.cos(b) * d * (o.sy || 1), Math.sin(b) * Math.sin(a) * d * (o.sz || 1)]);
      B.sph(p, r * (0.22 + R() * 0.35));
    }
  });
}
// 뼈 가시
function spike(B, a, dir, l, r, o = {}) { B.cap(a, add(a, mul(norm(dir), l)), r, r * 0.08, { mat: 'bone', k: r * 0.6, tag: 'spike', ...o }); }

// ═════ 1. 워커 ═════
// 뼈대용 기본 자세 (똑바로 서서 팔을 비스듬히 내림): 게임에서는 이 자세로 조형해 뼈에 붙이고 애니메이션으로 움직임
const WALKER_REST = {
  pelvis: [0, 0.99, 0], waist: [0, 1.13, 0.012], chest: [0, 1.32, 0.022], neck: [0, 1.48, 0.03], head: [0, 1.597, 0.062],
  shL: [0.172, 1.415, 0.03], shR: [-0.172, 1.415, 0.03],
  elL: [0.315, 1.158, 0.058], wrL: [0.43, 0.932, 0.138], elR: [-0.315, 1.158, 0.058], wrR: [-0.43, 0.932, 0.138],
  hipL: [0.09, 0.955, 0], knL: [0.1, 0.53, 0.03], anL: [0.105, 0.1, 0], toeL: [0.118, 0.025, 0.17],
  hipR: [-0.09, 0.955, 0], knR: [-0.1, 0.53, 0.03], anR: [-0.105, 0.1, 0], toeR: [-0.118, 0.025, 0.17],
};
function walker(B, o = {}) {
  if (o.rest) return walkerBody(B, WALKER_REST, true);
  return walkerBody(B, {
    pelvis: [0, 0.97, 0], waist: [0, 1.11, 0.025], chest: [0, 1.3, 0.06], neck: [0.01, 1.46, 0.1], head: [0.035, 1.575, 0.14],
    shL: [0.175, 1.405, 0.06], shR: [-0.17, 1.37, 0.075],
    elL: [0.22, 1.29, 0.34], wrL: [0.18, 1.29, 0.6], elR: [-0.24, 1.08, 0.07], wrR: [-0.255, 0.82, 0.12],
    hipL: [0.09, 0.93, 0], knL: [0.11, 0.52, 0.09], anL: [0.11, 0.095, 0.0], toeL: [0.12, 0.02, 0.17],
    hipR: [-0.09, 0.93, 0], knR: [-0.11, 0.5, -0.05], anR: [-0.12, 0.115, -0.22], toeR: [-0.125, 0.015, -0.07],
  }, false);
}
function walkerBody(B, J, rest) {
  body(B, J, { r: 1, w: 1.02, belly: 0.02, mus: 0.95 });
  putHead(B, J, rest ? euler(0.06, 0, 0) : euler(0.12, 0.1, 0.2), 1, { jaw: 0.32, tear: 1, missing: [3, 14], hair: true });
  hands(B, J, { curl: [0.25, 0.45, 0.35], curlVar: 0.4, up: rest ? [1, 0, 0.3] : [0, 1, 0] }, { curl: [0.15, 0.3, 0.2], up: rest ? [-1, 0, 0.3] : [-1, 0, 0], missing: [0] });
  feet(B, J, { boot: true }, {});
  // 상처: 왼쪽 목덜미 물린 자리 · 오른팔 뜯겨 드러난 뼈 (목 관절 기준)
  B.sph(add(J.neck, [0.09, -0.01, -0.025]), 0.042, { op: 'sub', k: 0.02, mat: 'flesh' });
  B.cap(add(J.neck, [0.03, -0.03, 0.01]), add(J.neck, [0.14, -0.04, -0.03]), 0.009, 0.009, { op: 'add2', mat: 'bone', k: 0.004 });
  const fa = L3(J.elR, J.wrR, 0.5);
  B.ell(add(fa, [-0.03, 0, 0.012]), [0.03, 0.075, 0.03], alongY(sub(J.wrR, J.elR)), { op: 'sub', k: 0.012, mat: 'flesh' });
  B.cap(L3(J.elR, J.wrR, 0.15), L3(J.elR, J.wrR, 0.85), 0.011, 0.01, { op: 'add2', mat: 'bone', k: 0.003 });
  // 배 옆구리 뜯김
  B.ell(add(J.waist, [0.12, 0.01, 0.045]), [0.045, 0.05, 0.04], I3, { op: 'sub', k: 0.02, mat: 'flesh' });
  return { J, clothes: walkerClothes(J) };
}
function walkerClothes(J) {
  return (x, y, z, own) => {
    if (!own || own.mat !== 'skin') return null;
    const t = own.tag, tear = fbm(x * 9, y * 9, z * 9);
    if (t === 'pelvis' || t === 'thigh' || (t === 'calf' && y > 0.2)) {
      if (Math.hypot(x - J.knR[0], y - J.knR[1], z - J.knR[2] - 0.04) < 0.075 + tear * 0.05) return null;   // 오른 무릎 찢김
      if (y < 0.24 && tear > 0.12) return null;
      return { mat: 'pants', off: 0.006 };
    }
    if (t === 'torso' || (t === 'uarm' && segT(own, x, y, z) < 0.45) || (t === 'neck' && y < 1.47)) {
      if (y > 1.49 || (t === 'neck' && y > 1.455)) return null;
      const vest = t === 'torso' && y > 1.0 && !(Math.abs(x) < 0.035 && z > 0.05) && tear < 0.22;
      if (vest && x > 0.06 && y < 1.2 && z > 0.02 && tear > 0.05) return { mat: 'shirt', off: 0.006 };   // 조끼 앞자락 뜯김
      if (vest) return { mat: (Math.abs(y - 1.17) < 0.018 || Math.abs(y - 1.25) < 0.018) ? 'reflect' : 'vest', off: 0.011 };
      if (tear > 0.28) return null;
      return { mat: 'shirt', off: 0.006 };
    }
    return null;
  };
}
// 캡슐 위에서 a→b 비율
function segT(P, x, y, z) { if (P.kind !== 'cap') return 0.5; const ba = sub(P.b, P.a); return dot(sub([x, y, z], P.a), ba) / P.l2; }

// ═════ 2. 헌터 워커 ═════
function hunter(B) {
  const J = {
    pelvis: [0, 0.8, -0.12], waist: [0, 0.93, 0.03], chest: [0, 1.06, 0.2], neck: [0, 1.15, 0.34], head: [0, 1.22, 0.44],
    shL: [0.17, 1.1, 0.26], shR: [-0.17, 1.1, 0.26],
    elL: [0.25, 0.84, 0.43], wrL: [0.23, 0.52, 0.62], elR: [-0.27, 0.97, 0.02], wrR: [-0.3, 0.86, -0.27],
    hipL: [0.085, 0.77, -0.1], knL: [0.13, 0.55, 0.3], anL: [0.12, 0.13, 0.17], toeL: [0.13, 0.02, 0.35],
    hipR: [-0.085, 0.77, -0.12], knR: [-0.12, 0.43, -0.4], anR: [-0.12, 0.2, -0.77], toeR: [-0.12, 0.02, -0.66],
  };
  body(B, J, { r: 0.88, w: 0.94, mus: 0.8, thin: 0.85, belly: -0.02, armL: 0.95, armR: 0.95, legL: 1.05, legR: 1.05 });
  putHead(B, J, euler(-0.35, 0, -0.08), 1.0, { jaw: 0.6, gaunt: 1, long: 1.25, teeth: 'fang', nose: false, tear: -1, brow: 0.004 });
  hands(B, J, { curl: [0.15, 0.35, 0.45], len: 1.35, claw: 0.035, spread: 1.6, up: [0, 0.3, 1], thick: 0.85 },
    { curl: [0.4, 0.6, 0.5], len: 1.35, claw: 0.035, spread: 1.2, up: [0, 1, 0], thick: 0.85 });
  feet(B, J, { long: 1.15, toeLen: 1.5, claw: 0.012 }, { long: 1.15, toeLen: 1.5, claw: 0.012 });
  // 등뼈 가시처럼 솟은 척추
  for (let i = 0; i < 7; i++) { const t = 0.15 + i * 0.12, p = add(L3(J.waist, J.neck, t), [0, 0.045, -0.06]); spike(B, p, [0, 0.7, -0.5], 0.018 + 0.006 * Math.sin(i), 0.011); }
  // 후드 (목 뒤에 뭉친 천)
  B.with({ mat: 'hood', k: 0.03, tag: 'cloth' }, () => {
    B.ell(add(J.neck, [0, 0.02, -0.09]), [0.1, 0.06, 0.06], euler(-0.6, 0, 0));
    B.ell(add(J.neck, [0, 0.0, -0.05]), [0.13, 0.045, 0.09], euler(-0.4, 0, 0));
  });
  // 옆구리 뜯김
  B.ell([-0.11, 0.97, 0.12], [0.04, 0.05, 0.05], I3, { op: 'sub', k: 0.015, mat: 'flesh' });
  return {
    J, clothes: (x, y, z, own) => {
      if (!own || own.mat !== 'skin') return null;
      const t = own.tag, tear = fbm(x * 11 + 3, y * 11, z * 11);
      if ((t === 'torso' && z < 0.22 + (y - 0.9) * 0.4 && tear < 0.15) || (t === 'uarm' && segT(own, x, y, z) < 0.55 && tear < 0.18)) return { mat: 'hoodie', off: 0.006 };
      if ((t === 'pelvis' || (t === 'thigh' && segT(own, x, y, z) < 0.85)) && tear < 0.3) return { mat: 'track', off: 0.006 };
      return null;
    },
  };
}

// ═════ 2-2. 하이 워커 (사람 단위로 만들고 1.5배) — 중보병: 진압 경찰 출신 거구 ═════
//   뼈대용 기본 자세 = 디자인 자세 (똑바로 서서 팔을 늘어뜨림, 살짝 앞으로 숙임)
function high(B) {
  const J = {
    pelvis: [0, 0.98, -0.02], waist: [0, 1.13, 0.015], chest: [0, 1.32, 0.06], neck: [0, 1.475, 0.11], head: [0, 1.58, 0.16],
    shL: [0.205, 1.415, 0.06], shR: [-0.205, 1.415, 0.06],
    elL: [0.3, 1.15, 0.04], wrL: [0.355, 0.88, 0.11], elR: [-0.3, 1.15, 0.04], wrR: [-0.355, 0.88, 0.11],
    hipL: [0.1, 0.94, -0.02], knL: [0.125, 0.52, 0.05], anL: [0.125, 0.1, -0.01], toeL: [0.135, 0.022, 0.18],
    hipR: [-0.1, 0.94, -0.02], knR: [-0.125, 0.52, 0.05], anR: [-0.125, 0.1, -0.01], toeR: [-0.135, 0.022, 0.18],
  };
  body(B, J, { r: 1.12, w: 1.12, mus: 1.32, chestD: 0.03, belly: 0.0, armL: 1.12, armR: 1.12, legL: 1.1, legR: 1.1 });
  // 부푼 승모근 · 목
  B.with({ mat: 'skin', k: 0.05, tag: 'torso' }, () => {
    B.ell([0, 1.44, 0.03], [0.17, 0.08, 0.11], euler(-0.3, 0, 0));
  });
  putHead(B, J, euler(-0.12, 0, 0), 0.97, { jaw: 0.42, brow: 0.009, tear: 1, missing: [2, 9, 13], gaunt: 0.4 });
  hands(B, J, { curl: [0.3, 0.5, 0.4], len: 1.12, claw: 0.018, thick: 1.18, s: 1.1, up: [1, 0, 0.3] }, { curl: [0.3, 0.5, 0.4], len: 1.12, claw: 0.018, thick: 1.18, s: 1.1, up: [-1, 0, 0.3] });
  feet(B, J, { boot: true, s: 1.12 }, { boot: true, s: 1.12 });
  // 진압 장비: 가슴 방탄판 · 어깨 보호대 · 정강이 보호대
  const Rch = alongY(sub(J.neck, J.waist), [0, 0, 1]);
  B.with({ mat: 'armor', k: 0.012, tag: 'torso' }, () => {
    B.ell(add(J.chest, rmul(Rch, [0, -0.01, 0.135])), [0.15, 0.15, 0.03], Rch);
    B.ell(add(J.chest, rmul(Rch, [0, -0.02, -0.125])), [0.15, 0.16, 0.03], Rch);
  });
  for (const sd of [1, -1]) {
    const sh = sd > 0 ? J.shL : J.shR, el = sd > 0 ? J.elL : J.elR, kn = sd > 0 ? J.knL : J.knR, an = sd > 0 ? J.anL : J.anR;
    B.ell(add(sh, [sd * 0.035, 0.035, 0]), [0.085, 0.05, 0.085], euler(0, 0, -sd * 0.5), { mat: 'armor', k: 0.012, tag: 'uarm' });
    B.ell(add(L3(sh, el, 0.35), [sd * 0.03, 0, 0]), [0.06, 0.08, 0.065], alongY(sub(el, sh)), { mat: 'armor', k: 0.01, tag: 'uarm' });
    B.ell(add(L3(kn, an, 0.4), [0, 0, 0.045]), [0.05, 0.15, 0.03], alongY(sub(an, kn)), { mat: 'armor', k: 0.01, tag: 'calf' });
    B.ell(add(kn, [0, 0.01, 0.05]), [0.055, 0.055, 0.035], I3, { mat: 'armor', k: 0.01, tag: 'thigh' });
    // 어깨를 뚫고 솟은 뼈 돌기
    for (let i = 0; i < 3; i++) spike(B, add(sh, [sd * (0.02 + i * 0.035), 0.05 - i * 0.012, -0.05 - i * 0.02]), [sd * 0.3, 1, -0.6], 0.06 - i * 0.012, 0.018);
  }
  // 등줄기 뼈 돌기
  for (let i = 0; i < 6; i++) { const t = 0.1 + i * 0.15, p = add(L3(J.waist, J.neck, t), [0, 0.02, -0.11]); spike(B, p, [0, 0.6, -0.8], 0.035 + 0.01 * Math.sin(i * 1.7), 0.014); }
  // 등에 붙은 작은 종양
  growth(B, [0.07, 1.28, -0.15], 0.045, 6, 21);
  // 상처: 왼쪽 옆구리 · 오른 팔뚝 뜯김 · 목 물린 자리
  B.ell(add(J.waist, [0.15, 0.02, 0.04]), [0.05, 0.06, 0.05], I3, { op: 'sub', k: 0.02, mat: 'flesh' });
  B.ell(add(L3(J.elR, J.wrR, 0.5), [-0.035, 0, 0.01]), [0.035, 0.08, 0.035], alongY(sub(J.wrR, J.elR)), { op: 'sub', k: 0.012, mat: 'flesh' });
  B.sph(add(J.neck, [-0.09, -0.01, -0.02]), 0.04, { op: 'sub', k: 0.02, mat: 'flesh' });
  return {
    J, clothes: (x, y, z, own) => {
      if (!own || own.mat !== 'skin') return null;
      const t = own.tag, tear = fbm(x * 8 + 13, y * 8, z * 8);
      if (t === 'pelvis' || t === 'thigh' || (t === 'calf' && y > 0.22)) { if (y < 0.3 && tear > 0.1) return null; return tear < 0.3 ? { mat: 'uniform', off: 0.007 } : null; }
      if (t === 'torso' && y > 1.0 && y < 1.47 && tear < 0.24) return { mat: 'riot', off: 0.012 };   // 진압 조끼 (군데군데 터짐)
      return null;
    },
  };
}

// ═════ 2-3. 아머 워커 (사람 크기) — 방탄 장비를 갖춘 채 감염된 경비병: 헬멧 · 판 조끼 · 팔꿈치/무릎 보호대 ═════
function armor(B, o = {}) {
  const J = WALKER_REST; void o;
  body(B, J, { r: 1.05, w: 1.06, belly: 0.012, mus: 1.12 });
  putHead(B, J, euler(0.06, 0, 0), 1, { jaw: 0.26, missing: [6, 12], gaunt: 0.35 });
  hands(B, J, { curl: [0.2, 0.4, 0.3], curlVar: 0.4, up: [1, 0, 0.3], thick: 1.1 }, { curl: [0.2, 0.35, 0.25], up: [-1, 0, 0.3], thick: 1.1 });
  feet(B, J, { boot: true, s: 1.04 }, { boot: true, s: 1.04 });
  // 헬멧: 이마 위 ~ 뒤통수 · 귀 덮개 · 앞 고정대 · 턱끈
  B.frame(J.head, euler(0.02, 0, 0), 1, () => {
    B.with({ mat: 'helmet', k: 0.008, tag: 'head' }, () => {
      B.ell([0, 0.05, -0.012], [0.094, 0.082, 0.114]);
      for (const s of [1, -1]) B.ell([s * 0.078, 0.004, -0.02], [0.019, 0.047, 0.05], euler(0, s * 0.1, 0));
      B.ell([0, 0.0, -0.075], [0.07, 0.045, 0.04]);
      B.box([0, 0.088, 0.09], [0.019, 0.016, 0.01], euler(-0.5, 0, 0), 0.004, { k: 0.004 });
      for (const s of [1, -1]) B.box([s * 0.093, 0.035, 0.0], [0.006, 0.01, 0.04], I3, 0.003, { k: 0.003 });
    });
    B.with({ op: 'sub', mat: 'skin', k: 0.006 }, () => B.ell([0, -0.028, 0.115], [0.062, 0.062, 0.07]));   // 얼굴 앞 열린 곳
    for (const s of [1, -1]) B.cap([s * 0.078, -0.03, 0.0], [s * 0.03, -0.092, 0.05], 0.005, 0.005, { op: 'add2', mat: 'strap', k: 0.002, tag: 'jaw' });
  });
  const Rch = alongY(sub(J.neck, J.waist), [0, 0, 1]), at = (v) => add(J.chest, rmul(Rch, v));
  // 판 조끼: 앞뒤 방탄판 + 어깨끈 + 옆판 + 탄창 주머니
  B.with({ mat: 'kevlar', k: 0.014, tag: 'torso' }, () => {
    B.box(at([0, -0.02, 0.132]), [0.118, 0.142, 0.022], Rch, 0.018);
    B.box(at([0, -0.02, -0.118]), [0.122, 0.152, 0.024], Rch, 0.018);
    for (const s of [1, -1]) {
      B.box(at([s * 0.152, -0.09, 0.005]), [0.02, 0.07, 0.1], Rch, 0.014);
      B.chain([at([s * 0.075, 0.1, 0.135]), at([s * 0.082, 0.165, 0.04]), at([s * 0.075, 0.12, -0.12])], [0.021, 0.024, 0.021]);
    }
    for (let i = 0; i < 3; i++) B.box(at([(i - 1) * 0.068, -0.095, 0.168]), [0.028, 0.052, 0.018], Rch, 0.006, { k: 0.005 });
    B.box(at([0.07, 0.055, 0.16]), [0.032, 0.026, 0.013], Rch, 0.005, { k: 0.004 });
  });
  B.sph(at([-0.05, 0.05, 0.16]), 0.03, { op: 'sub', k: 0.008, mat: 'flesh' });   // 앞판에 난 총구멍
  B.sph(at([-0.085, -0.0, 0.158]), 0.018, { op: 'sub', k: 0.006, mat: 'flesh' });
  // 보호대: 어깨 · 팔꿈치 · 무릎 + 벨트 · 다리 주머니
  for (const s of [1, -1]) {
    const L = s > 0, sh = L ? J.shL : J.shR, el = L ? J.elL : J.elR, kn = L ? J.knL : J.knR, hp = L ? J.hipL : J.hipR, wr = L ? J.wrL : J.wrR;
    B.ell(add(sh, [s * 0.04, 0.012, 0]), [0.05, 0.062, 0.068], euler(0, 0, -s * 0.4), { mat: 'kevlar', k: 0.01, tag: 'uarm' });
    B.ell(add(el, [s * 0.016, 0.0, -0.022]), [0.042, 0.055, 0.036], alongY(sub(wr, el)), { mat: 'armor', k: 0.008, tag: 'farm' });
    if (L) B.box(add(L3(el, wr, 0.5), [0.022, 0.012, -0.005]), [0.018, 0.06, 0.034], alongY(sub(wr, el)), 0.012, { mat: 'armor', k: 0.008, tag: 'farm' });
    B.ell(add(kn, [0, 0.0, 0.043]), [0.052, 0.064, 0.03], I3, { mat: 'armor', k: 0.008, tag: 'thigh' });
    B.box(add(L3(hp, kn, 0.42), [s * 0.088, 0, 0.0]), [0.022, 0.07, 0.055], alongY(sub(kn, hp)), 0.01, { mat: 'kevlar', k: 0.01, tag: 'thigh' });
  }
  B.with({ mat: 'strap', k: 0.006, tag: 'pelvis' }, () => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283, q = (t) => add(J.waist, [Math.sin(t) * 0.158, -0.05, Math.cos(t) * 0.13 + 0.002]); B.cap(q(a), q(b), 0.017, 0.017); } });
  // 상처: 오른 팔뚝 · 목 물린 자리
  B.ell(add(L3(J.elR, J.wrR, 0.55), [-0.028, 0, 0.012]), [0.03, 0.06, 0.03], alongY(sub(J.wrR, J.elR)), { op: 'sub', k: 0.012, mat: 'flesh' });
  B.sph(add(J.neck, [0.075, -0.005, 0.03]), 0.032, { op: 'sub', k: 0.015, mat: 'flesh' });
  return {
    J, clothes: (x, y, z, own) => {
      if (!own || own.mat !== 'skin') return null;
      const t = own.tag, tear = fbm(x * 9 + 21, y * 9, z * 9);
      if (t === 'pelvis' || t === 'thigh' || (t === 'calf' && y > 0.2)) return t !== 'pelvis' && tear > 0.34 ? null : { mat: 'fatigue', off: 0.007 };
      if (t === 'torso' && y < 1.47) return { mat: 'fatigue', off: 0.006 };
      if (t === 'uarm' || (t === 'farm' && segT(own, x, y, z) < 0.6)) return tear > 0.2 ? null : { mat: 'fatigue', off: 0.006 };
      return null;
    },
  };
}

// ═════ 2-4. 워리어 워커 (사람 단위로 만들고 1.75배) — 조선소 용접공이었던 거구: 가죽 앞치마 · 멜빵 · 감은 천 · 두꺼운 팔 ═════
function warrior(B) {
  const J = {
    pelvis: [0, 0.94, -0.03], waist: [0, 1.09, 0.02], chest: [0, 1.28, 0.08], neck: [0, 1.43, 0.15], head: [0.01, 1.515, 0.215],
    shL: [0.245, 1.385, 0.075], shR: [-0.245, 1.385, 0.075],
    elL: [0.36, 1.1, 0.07], wrL: [0.4, 0.82, 0.18], elR: [-0.36, 1.1, 0.07], wrR: [-0.4, 0.82, 0.18],
    hipL: [0.12, 0.9, -0.03], knL: [0.155, 0.5, 0.05], anL: [0.155, 0.1, -0.02], toeL: [0.17, 0.022, 0.18],
    hipR: [-0.12, 0.9, -0.03], knR: [-0.155, 0.5, 0.05], anR: [-0.155, 0.1, -0.02], toeR: [-0.17, 0.022, 0.18],
  };
  body(B, J, { r: 1.28, w: 1.12, mus: 1.36, chestD: 0.035, belly: 0.055, armL: 1.18, armR: 1.18, legL: 1.12, legR: 1.12 });
  B.with({ mat: 'skin', k: 0.06, tag: 'torso' }, () => {
    B.ell([0, 1.42, 0.05], [0.23, 0.1, 0.14], euler(-0.35, 0, 0));
    B.ell([0, 1.05, 0.12], [0.17, 0.14, 0.11], euler(0.2, 0, 0));     // 두툼한 배
  });
  putHead(B, J, euler(-0.18, 0.08, 0.1), 0.98, { jaw: 0.38, brow: 0.012, tear: -1, missing: [4, 11, 15], hair: true });
  hands(B, J, { curl: [0.45, 0.65, 0.5], thick: 1.32, s: 1.16, up: [1, 0, 0.3] }, { curl: [0.45, 0.65, 0.5], thick: 1.32, s: 1.16, up: [-1, 0, 0.3] });
  feet(B, J, { boot: true, s: 1.2 }, { boot: true, s: 1.2 });
  const Rch = alongY(sub(J.neck, J.waist), [0, 0, 1]), at = (v) => add(J.chest, rmul(Rch, v));
  // 가죽 앞치마: 가슴판 + 배를 덮는 판 + 멜빵 (등에서 엇갈림)
  B.with({ mat: 'leather', k: 0.02, tag: 'torso' }, () => {
    for (const s of [1, -1]) B.chain([at([s * 0.1, 0.1, 0.17]), at([s * 0.125, 0.2, 0.05]), at([s * 0.06, 0.1, -0.15]), at([-s * 0.13, -0.16, -0.13])], [0.018, 0.02, 0.018, 0.018], { k: 0.008 });
  });
  for (const [y, z, w, h, a] of [[0.9, 0.19, 0.17, 0.075, 0.12], [0.77, 0.17, 0.165, 0.075, 0.1], [0.65, 0.158, 0.15, 0.06, 0.06]]) B.box([0, y, z], [w, h, 0.012], euler(a, 0, 0), 0.011, { mat: 'leather', k: 0.035, tag: 'pelvis' });   // 앞치마 아랫자락
  B.ell([-0.1, 0.6, 0.165], [0.05, 0.05, 0.05], I3, { op: 'sub', k: 0.01, mat: 'leather' });   // 찢긴 끝
  B.with({ mat: 'strap', k: 0.008, tag: 'pelvis' }, () => { for (let i = 0; i < 14; i++) { const q = (t) => [Math.sin(t) * 0.225, 0.985, Math.cos(t) * 0.2 + 0.03]; B.cap(q(i / 14 * 6.283), q((i + 1) / 14 * 6.283), 0.018, 0.018); } });
  // 두 팔뚝: 감은 천 (왼팔) · 굳은 뼈 판이 돋은 팔 (오른팔)
  for (let i = 0; i < 6; i++) { const p = L3(J.elL, J.wrL, 0.22 + i * 0.12), R = alongY(sub(J.wrL, J.elL)); B.ell(p, [0.062 - i * 0.004, 0.017, 0.062 - i * 0.004], rcomp3(R, euler(0.16 * (i % 2 ? 1 : -1), 0, 0.1)), { mat: 'wrap', k: 0.006, tag: 'farm' }); }
  for (let i = 0; i < 3; i++) { const p = add(L3(J.elR, J.wrR, 0.2 + i * 0.22), [-0.045, 0, -0.01]); B.ell(p, [0.035, 0.055, 0.02], rcomp3(alongY(sub(J.wrR, J.elR)), euler(0, 1.3, 0.2)), { mat: 'bone', k: 0.02, tag: 'plate' }); }
  // 오른 어깨 종양 + 등뼈 돌기 몇 개
  growth(B, add(J.shR, [-0.03, 0.055, -0.05]), 0.055, 8, 31);
  for (let i = 0; i < 5; i++) { const p = add(L3(J.waist, J.neck, 0.2 + i * 0.17), [0, 0.03, -0.15]); spike(B, p, [0, 0.5, -0.9], 0.026, 0.015); }
  // 상처: 가슴 옆 · 배 아래 · 왼 위팔
  B.ell(add(J.waist, [-0.19, 0.03, 0.07]), [0.05, 0.07, 0.06], I3, { op: 'sub', k: 0.025, mat: 'flesh' });
  B.ell(add(L3(J.shL, J.elL, 0.55), [0.045, 0, 0.02]), [0.03, 0.06, 0.035], alongY(sub(J.elL, J.shL)), { op: 'sub', k: 0.012, mat: 'flesh' });
  return {
    J, clothes: (x, y, z, own) => {
      if (!own || own.mat !== 'skin') return null;
      const t = own.tag, tear = fbm(x * 8 + 41, y * 8, z * 8);
      if (t === 'pelvis' || t === 'thigh' || (t === 'calf' && y > 0.2)) { if (y < 0.27 && tear > 0.08) return null; return tear < 0.32 ? { mat: 'denim', off: 0.007 } : null; }
      if (t === 'torso' && z > 0.05 && y < 1.36 && Math.abs(x) < 0.125 + Math.max(0, 1.24 - y) * 0.55 + tear * 0.02) return { mat: 'leather', off: 0.014 };   // 가죽 앞치마 가슴판
      if (t === 'torso' && y < 1.4 && tear < 0.16) return { mat: 'under', off: 0.006 };   // 찢어진 속옷
      return null;
    },
  };
}

// ═════ 2-5. 대시 워커 (사람 단위로 만들고 1.6배) — 어깨를 앞세워 돌진: 앞으로 굽은 몸 · 이마와 어깨를 덮은 뼈 판 · 등에 점액 주머니 ═════
function dash(B) {
  const J = {
    pelvis: [0, 0.9, -0.16], waist: [0, 1.04, -0.05], chest: [0, 1.2, 0.12], neck: [0, 1.29, 0.27], head: [0, 1.31, 0.375],
    shL: [0.25, 1.29, 0.16], shR: [-0.25, 1.29, 0.16],
    elL: [0.37, 1.02, 0.14], wrL: [0.38, 0.73, 0.27], elR: [-0.37, 1.02, 0.14], wrR: [-0.38, 0.73, 0.27],
    hipL: [0.105, 0.87, -0.16], knL: [0.14, 0.5, 0.05], anL: [0.14, 0.12, -0.12], toeL: [0.15, 0.022, 0.06],
    hipR: [-0.105, 0.87, -0.16], knR: [-0.14, 0.5, 0.05], anR: [-0.14, 0.12, -0.12], toeR: [-0.15, 0.022, 0.06],
  };
  body(B, J, { r: 1.1, w: 1.14, mus: 1.28, chestD: 0.03, belly: 0.035, thin: 0.5, armL: 1.12, armR: 1.12, legL: 1.04, legR: 1.04 });
  B.with({ mat: 'skin', k: 0.07, tag: 'torso' }, () => {
    B.ell([0, 1.33, 0.08], [0.25, 0.13, 0.17], euler(-0.5, 0, 0));      // 굽은 등 혹
    B.ell([0, 1.1, 0.03], [0.165, 0.15, 0.13], euler(0.5, 0, 0));       // 가슴 아래 ~ 배를 메움
    B.ell([0, 0.96, -0.12], [0.16, 0.1, 0.12], euler(0.6, 0, 0));
    for (const s of [1, -1]) B.ell([s * 0.235, 1.3, 0.15], [0.105, 0.1, 0.11]);
  });
  putHead(B, J, euler(0.12, 0, 0), 1.02, { jaw: 0.7, long: 1.2, teeth: 'fang', nose: false, gaunt: 0.7, tear: 1 });
  hands(B, J, { curl: [0.4, 0.6, 0.5], len: 1.1, claw: 0.026, thick: 1.15, s: 1.08, up: [1, 0, 0.3] }, { curl: [0.4, 0.6, 0.5], len: 1.1, claw: 0.026, thick: 1.15, s: 1.08, up: [-1, 0, 0.3] });
  feet(B, J, { s: 1.22, toeLen: 1.25, claw: 0.014, long: 1.06 }, { s: 1.22, toeLen: 1.25, claw: 0.014, long: 1.06 });
  // 뼈 판: 이마 뿔판 (머리) + 두 어깨 앞 방패 + 짧은 가시
  B.frame(J.head, euler(0.12, 0, 0), 1.02, () => {
    B.with({ mat: 'bone', k: 0.012, tag: 'head' }, () => {
      B.ell([0, 0.066, 0.05], [0.07, 0.026, 0.066], euler(0.55, 0, 0)); B.ell([0, 0.098, -0.01], [0.064, 0.028, 0.07]);
      for (const s of [1, -1]) B.ell([s * 0.05, 0.062, 0.03], [0.03, 0.02, 0.05], euler(0.4, 0, -s * 0.6));
    });
    for (const s of [1, -1]) spike(B, [s * 0.034, 0.092, 0.075], [s * 0.25, 0.35, 1], 0.075, 0.017, { tag: 'head' });
  });
  for (const s of [1, -1]) {
    const sh = s > 0 ? J.shL : J.shR, el = s > 0 ? J.elL : J.elR;
    for (const [d, h, R] of [[[0.03, 0.05, 0.085], [0.105, 0.03, 0.085], euler(-1.0, s * 0.35, -s * 0.35)], [[0.075, 0.075, 0.0], [0.09, 0.028, 0.09], euler(-0.25, 0, -s * 0.75)], [[0.06, -0.06, 0.09], [0.07, 0.024, 0.07], euler(-1.35, s * 0.5, 0)]])
      B.ell(add(sh, [s * d[0], d[1], d[2]]), h, R, { mat: 'bone', k: 0.018, tag: 'plate' });
    spike(B, add(sh, [s * 0.06, 0.075, 0.12]), [s * 0.35, 0.35, 1], 0.085, 0.022);
    spike(B, add(sh, [s * 0.12, 0.08, 0.04]), [s * 0.9, 0.55, 0.5], 0.065, 0.019);
    B.ell(add(L3(sh, el, 0.62), [s * 0.045, 0, 0.02]), [0.028, 0.07, 0.045], alongY(sub(el, sh)), { mat: 'bone', k: 0.016, tag: 'uarm' });
  }
  // 등 점액 주머니 (느려지는 장판의 출처): 누런 녹색으로 비침
  B.with({ mat: 'slime', k: 0.03, tag: 'torso' }, () => {
    for (const [p, r] of [[[0.07, 1.3, -0.07], 0.075], [[-0.075, 1.25, -0.09], 0.068], [[0.0, 1.17, -0.135], 0.06], [[0.1, 1.15, -0.12], 0.045], [[-0.02, 1.36, -0.03], 0.05], [[-0.11, 1.13, -0.12], 0.04]]) B.sph(p, r);
  });
  for (const [p, d] of [[[0.03, 1.12, -0.16], [0.02, -1, -0.25]], [[-0.07, 1.16, -0.15], [-0.05, -1, -0.2]]]) B.cap(p, add(p, mul(norm(d), 0.12)), 0.014, 0.005, { mat: 'slime', k: 0.012, tag: 'torso' });
  B.ell(add(J.waist, [0.13, 0.02, 0.05]), [0.045, 0.06, 0.05], I3, { op: 'sub', k: 0.02, mat: 'flesh' });
  return {
    J, clothes: (x, y, z, own) => {
      if (!own || own.mat !== 'skin') return null;
      const t = own.tag, tear = fbm(x * 9 + 61, y * 9, z * 9);
      if ((t === 'pelvis' || (t === 'thigh' && segT(own, x, y, z) < 0.8)) && tear < 0.26) return { mat: 'oil', off: 0.007 };
      return null;
    },
  };
}

// ═════ 3. 브루저 워커 (사람 단위로 만들고 2배) ═════
function bruiser(B) {
  const J = {
    pelvis: [0, 0.86, -0.06], waist: [0, 1.02, 0.03], chest: [0, 1.2, 0.15], neck: [0, 1.31, 0.29], head: [0, 1.35, 0.39],
    shL: [0.34, 1.33, 0.14], shR: [-0.37, 1.31, 0.12],
    elL: [0.47, 0.99, 0.24], wrL: [0.46, 0.68, 0.36], elR: [-0.55, 0.96, 0.2], wrR: [-0.58, 0.58, 0.33],
    hipL: [0.16, 0.82, -0.06], knL: [0.22, 0.47, 0.1], anL: [0.22, 0.1, 0.0], toeL: [0.23, 0.02, 0.2],
    hipR: [-0.16, 0.82, -0.06], knR: [-0.21, 0.46, -0.02], anR: [-0.22, 0.1, -0.13], toeR: [-0.23, 0.02, 0.06],
  };
  body(B, J, { r: 1.5, w: 1.18, belly: 0.1, mus: 1.4, chestD: 0.04, armR: 1.2, armL: 1.2, legL: 1.25, legR: 1.25 });
  // 어깨 사이로 솟은 승모근 혹 (머리가 그 안에 파묻힘)
  B.with({ mat: 'skin', k: 0.09, tag: 'torso' }, () => {
    B.ell([0, 1.39, 0.12], [0.33, 0.15, 0.2], euler(-0.35, 0, 0));
    B.ell([0, 1.3, -0.04], [0.3, 0.2, 0.2], euler(-0.5, 0, 0));
    B.ell([-0.36, 1.36, 0.1], [0.17, 0.15, 0.17]); B.ell([0.33, 1.36, 0.1], [0.15, 0.13, 0.15]);
    B.ell([0, 0.98, 0.2], [0.22, 0.17, 0.15], euler(0.3, 0, 0));          // 늘어진 배
  });
  putHead(B, J, euler(-0.3, 0.12, 0.05), 0.95, { jaw: 0.42, brow: 0.01, missing: [1, 5, 12] });
  // 몽둥이 팔 (오른쪽): 부푼 팔뚝 + 덩어리 주먹 + 뼈 판 + 너클 뼈 돌기
  const fa = norm(sub(J.wrR, J.elR)), RA = alongY(fa, [0, 0, 1]);
  B.with({ mat: 'skin', k: 0.06, tag: 'farm' }, () => {
    B.ell(L3(J.elR, J.wrR, 0.45), [0.13, 0.25, 0.12], RA);
    B.ell(add(J.wrR, [-0.01, -0.12, 0.03]), [0.13, 0.12, 0.14], RA);
    B.ell(add(J.elR, [0, 0.05, 0]), [0.12, 0.14, 0.12]);
  });
  for (let i = 0; i < 6; i++) {
    const t = 0.12 + i * 0.14, side = i % 2 ? 1 : -1;
    const p = add(L3(J.elR, J.wrR, t), rmul(RA, [-0.11 + side * 0.03, 0, -0.03 + side * 0.04]));
    B.ell(p, [0.05, 0.08, 0.015], rcomp3(RA, euler(0, 0.9 + side * 0.5, side * 0.2)), { mat: 'bone', k: 0.03, tag: 'plate' });
  }
  for (let f = 0; f < 4; f++) spike(B, add(J.wrR, rmul(RA, [-0.07 + f * 0.045, 0.2, 0.09])), add(fa, [0, 0, 0.6]), 0.05, 0.022);
  hands(B, J, { curl: [0.5, 0.75, 0.55], thick: 1.35, s: 1.25, up: [1, 0.3, 0.2] }, null);
  feet(B, J, { s: 1.3 }, { s: 1.3 });
  // 등 종양 (약점)
  growth(B, [0.02, 1.4, -0.12], 0.12, 14, 7, { sy: 0.8 });
  growth(B, [-0.2, 1.26, -0.14], 0.07, 7, 11);
  // 살에 파묻힌 벨트 · 팔에 감긴 쇠사슬
  B.extra('belt', { p: [0, 0.93, 0.0], rx: 0.3, rz: 0.27, h: 0.045 });
  B.extra('chainWrap', { a: L3(J.elR, J.wrR, 0.1), b: L3(J.elR, J.wrR, 0.75), r: 0.12, turns: 3.4, link: 0.032 });
  B.extra('chainHang', { a: L3(J.elR, J.wrR, 0.75), pts: [[-0.66, 0.5, 0.36], [-0.65, 0.3, 0.3], [-0.6, 0.14, 0.36], [-0.55, 0.03, 0.46]], link: 0.032 });
  // 상처
  B.ell([0.22, 1.1, 0.27], [0.07, 0.06, 0.05], I3, { op: 'sub', k: 0.03, mat: 'flesh' });
  return {
    J, clothes: (x, y, z, own) => {
      if (!own || own.mat !== 'skin') return null;
      const t = own.tag, tear = fbm(x * 6, y * 6, z * 6);
      if ((t === 'pelvis' || t === 'thigh' || (t === 'calf' && y > 0.3)) && tear < 0.25) return { mat: 'uniform', off: 0.006 };
      return null;
    },
  };
}
const rcomp3 = (A, B2) => { const x = rmul(A, B2.slice(0, 3)), y = rmul(A, B2.slice(3, 6)), z = rmul(A, B2.slice(6, 9)); return [...x, ...y, ...z]; };

// ═════ 4. 차저 워커 (사람 단위로 만들고 4.5배) ═════
function charger(B) {
  const J = {
    pelvis: [0, 0.82, -0.55], waist: [0, 1.0, -0.22], chest: [0, 1.2, 0.18], neck: [0, 1.08, 0.48], head: [0, 0.96, 0.62],
    shL: [0.4, 1.28, 0.28], shR: [-0.4, 1.28, 0.28],
    elL: [0.56, 0.78, 0.4], wrL: [0.52, 0.28, 0.55], elR: [-0.56, 0.78, 0.36], wrR: [-0.52, 0.28, 0.5],
    hipL: [0.2, 0.78, -0.62], knL: [0.28, 0.5, -0.36], anL: [0.27, 0.14, -0.72], toeL: [0.28, 0.02, -0.55],
    hipR: [-0.2, 0.78, -0.62], knR: [-0.28, 0.48, -0.42], anR: [-0.27, 0.14, -0.8], toeR: [-0.28, 0.02, -0.63],
  };
  body(B, J, { r: 2.0, w: 1.2, mus: 1.25, chestD: 0.05, armL: 1.45, armR: 1.45, legL: 0.95, legR: 0.95, fwd: [0, 0, 1] });
  // 등 혹 (어깨 위로 솟은 근육 덩어리)
  B.with({ mat: 'skin', k: 0.12, tag: 'torso' }, () => {
    B.ell([0, 1.42, 0.05], [0.42, 0.28, 0.4], euler(-0.15, 0, 0));
    B.ell([0, 1.3, -0.25], [0.33, 0.22, 0.35], euler(-0.35, 0, 0));
    for (const s of [1, -1]) B.ell([s * 0.38, 1.3, 0.22], [0.2, 0.2, 0.22]);
  });
  // 앞팔 끝: 땅을 짚는 뼈 주먹 (손가락이 엉겨 붙은 덩어리 + 굳은 뼈 발굽)
  for (const s of [1, -1]) {
    const wr = s > 0 ? J.wrL : J.wrR;
    B.with({ mat: 'skin', k: 0.05, tag: 'fist' }, () => {
      B.ell(add(wr, [0, -0.1, 0.06]), [0.17, 0.13, 0.17]);
      for (let f = 0; f < 4; f++) B.cap(add(wr, [(f - 1.5) * 0.075, -0.06, 0.13]), add(wr, [(f - 1.5) * 0.08, -0.2, 0.18]), 0.05, 0.045, { k: 0.03 });
    });
    for (let f = 0; f < 4; f++) B.ell(add(wr, [(f - 1.5) * 0.08, -0.235, 0.17]), [0.042, 0.025, 0.05], I3, { mat: 'bone', k: 0.02, tag: 'hoof' });
  }
  feet(B, J, { s: 1.8, toeLen: 1.2, claw: 0.02, long: 1.1 }, { s: 1.8, toeLen: 1.2, claw: 0.02, long: 1.1 });
  // 머리 (방패 아래로 숙인, 세로로 갈라지는 턱)
  B.frame(J.head, euler(0.35, 0, 0), 2.1, () => {
    head(B, { jaw: 0.9, long: 1.4, teeth: 'fang', nose: false, gaunt: 0.6 });
    // 턱이 옆으로도 갈라짐: 양 볼을 길게 파냄
    for (const s of [1, -1]) B.ell([s * 0.03, -0.07, 0.06], [0.012, 0.045, 0.04], euler(0, 0, s * 0.3), { op: 'sub', k: 0.008, mat: 'flesh' });
  });
  // 뼈 방패: 이마·어깨 앞을 덮는 겹친 판 + 앞으로 뻗은 가시
  const plates = [
    [[0, 1.25, 0.62], [0.36, 0.05, 0.22], euler(-0.9, 0, 0)],
    [[0, 1.05, 0.74], [0.3, 0.045, 0.16], euler(-1.25, 0, 0)],
    [[0.28, 1.32, 0.48], [0.22, 0.045, 0.2], euler(-0.75, 0.4, -0.35)],
    [[-0.28, 1.32, 0.48], [0.22, 0.045, 0.2], euler(-0.75, -0.4, 0.35)],
    [[0.5, 1.22, 0.36], [0.16, 0.04, 0.22], euler(-0.5, 0.7, -0.8)],
    [[-0.5, 1.22, 0.36], [0.16, 0.04, 0.22], euler(-0.5, -0.7, 0.8)],
    [[0, 1.45, 0.42], [0.3, 0.045, 0.18], euler(-0.55, 0, 0)],
  ];
  for (const [c, h, R] of plates) { B.ell(c, [h[0] * 1.15, h[1] * 1.2, h[2] * 1.2], R, { mat: 'bone', k: 0.035, tag: 'plate' }); B.ell(add(c, rmul(R, [0, -h[1] * 1.6, 0])), [h[0] * 0.95, h[1] * 0.9, h[2] * 0.95], R, { op: 'sub', k: 0.02, mat: 'bone' }); }
  for (const [p, d, l] of [[[0.12, 1.2, 0.8], [0.15, 0.25, 1], 0.32], [[-0.12, 1.2, 0.8], [-0.15, 0.25, 1], 0.32], [[0.32, 1.38, 0.62], [0.4, 0.5, 0.8], 0.26],
    [[-0.32, 1.38, 0.62], [-0.4, 0.5, 0.8], 0.26], [[0, 1.55, 0.5], [0, 0.8, 0.6], 0.3], [[0.55, 1.3, 0.48], [0.9, 0.3, 0.6], 0.2], [[-0.55, 1.3, 0.48], [-0.9, 0.3, 0.6], 0.2]])
    spike(B, p, d, l, 0.055);
  // 등 뒤 주머니 (약점)
  growth(B, [0, 1.34, -0.42], 0.26, 22, 3, { sx: 1.2, sy: 0.8 });
  growth(B, [0.22, 1.12, -0.62], 0.12, 8, 5);
  growth(B, [-0.25, 1.48, -0.18], 0.1, 7, 9);
  // 몸에 박힌 철근
  for (const [a, b] of [[[0.3, 1.5, -0.1], [0.45, 1.85, -0.25]], [[-0.15, 1.6, 0.1], [-0.3, 1.95, 0.0]], [[0.55, 0.9, 0.3], [0.8, 1.05, 0.15]]]) B.extra('rebar', { a, b, r: 0.012 });
  // 옆구리 상처
  B.ell([0.42, 0.95, -0.25], [0.08, 0.1, 0.12], I3, { op: 'sub', k: 0.05, mat: 'flesh' });
  return { J, clothes: () => null };
}

// ═════ 5. 기가 워커 (사람 단위로 만들고 7배) ═════
function giga(B) {
  const J = {
    pelvis: [0, 0.92, 0], waist: [0, 1.1, 0.03], chest: [0, 1.33, 0.07], neck: [0, 1.53, 0.15], head: [0, 1.63, 0.22],
    shL: [0.28, 1.46, 0.05], shR: [-0.28, 1.46, 0.07],
    elL: [0.42, 1.08, 0.1], wrL: [0.46, 0.66, 0.2], elR: [-0.4, 1.1, 0.2], wrR: [-0.42, 0.72, 0.38],
    hipL: [0.13, 0.88, 0], knL: [0.17, 0.5, 0.1], anL: [0.17, 0.09, 0.02], toeL: [0.18, 0.02, 0.19],
    hipR: [-0.13, 0.88, 0], knR: [-0.16, 0.5, -0.06], anR: [-0.17, 0.1, -0.16], toeR: [-0.18, 0.02, 0.0],
  };
  body(B, J, { r: 1.3, w: 1.1, mus: 1.3, chestD: 0.04, armL: 1.15, armR: 1.15, legL: 1.35, legR: 1.35 });
  // 덩어리진 몸: 엉겨 붙은 살덩이 혹
  const R = rng(42);
  B.with({ mat: 'skin', k: 0.06, tag: 'mass' }, () => {
    for (let i = 0; i < 16; i++) {
      const t = R(), a = R() * 6.28, p = add(L3(J.pelvis, J.neck, 0.15 + t * 0.75), [Math.cos(a) * 0.16, 0, Math.sin(a) * 0.12]);
      B.sph(p, 0.05 + R() * 0.05);
    }
  });
  // 길게 늘어진 손 (갈고리 손가락)
  hands(B, J, { curl: [0.45, 0.6, 0.5], claw: 0.04, len: 1.3, s: 1.45, up: [1, 0.2, 0.3], thick: 1.15 }, { curl: [0.3, 0.45, 0.4], claw: 0.04, len: 1.3, s: 1.45, up: [-1, 0.3, 0.3], thick: 1.15 });
  feet(B, J, { s: 1.4, toeLen: 1.1, claw: 0.015 }, { s: 1.4, toeLen: 1.1, claw: 0.015 });
  // 작은 머리 + 뿔 왕관
  B.frame(J.head, euler(0.05, 0, 0), 0.82, () => {
    head(B, { jaw: 0.45, long: 1.3, teeth: 'fang', nose: false, gaunt: 0.8, brow: 0.008 });
    for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.6; spike(B, [Math.sin(a) * 0.065, 0.075, -0.01 + Math.cos(a) * 0.03], [Math.sin(a) * 0.6, 1, -0.25], 0.07 + (i === 3 ? 0.03 : 0), 0.012); }
  });
  // 열린 가슴: 갈비뼈 우리 + 고동치는 핵 (약점)
  const C = add(J.chest, [0, -0.02, 0.06]);
  B.ell(add(C, [0, 0, 0.09]), [0.11, 0.13, 0.09], I3, { op: 'sub', k: 0.04, mat: 'flesh' });
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) {
    const y = 0.09 - i * 0.042;
    B.chain([add(C, [s * 0.015, y + 0.02, 0.04]), add(C, [s * 0.075, y + 0.01, 0.15]), add(C, [s * 0.12, y - 0.01, 0.1])], [0.012, 0.014, 0.012], { op: 'add2', mat: 'bone', k: 0.008 });
  }
  B.cap(add(C, [0, 0.11, 0.06]), add(C, [0, -0.11, 0.07]), 0.014, 0.012, { op: 'add2', mat: 'bone', k: 0.006 });   // 흉골
  B.sph(add(C, [0, 0, 0.07]), 0.055, { op: 'add2', mat: 'core', k: 0.02 });
  // 몸에서 튀어나온 사람 팔·머리 (작은 크기: 거인 기준 1/7)
  const mini = 1 / 7 * 1.05;
  const limbs = [
    [[0.13, 1.05, 0.12], [0.6, -0.2, 0.8]], [[-0.15, 1.18, 0.12], [-0.7, 0.3, 0.6]], [[0.2, 0.75, 0.1], [0.8, -0.3, 0.5]],
    [[-0.08, 1.38, -0.15], [-0.3, 0.6, -0.8]], [[0.18, 1.25, -0.12], [0.6, 0.2, -0.8]], [[-0.21, 0.7, 0.06], [-0.6, -0.5, 0.7]],
    [[0.02, 0.92, 0.14], [0.1, -0.6, 0.8]], [[-0.1, 1.3, 0.13], [-0.4, 0.5, 0.8]], [[0.22, 1.08, 0.0], [0.9, 0.1, 0.3]], [[-0.22, 1.0, -0.06], [-0.9, -0.2, -0.3]],
    [[0.12, 0.62, -0.08], [0.5, -0.3, -0.8]], [[-0.15, 0.55, 0.08], [-0.3, -0.6, 0.8]], [[0.05, 1.45, -0.16], [0.1, 0.8, -0.6]], [[-0.27, 1.43, 0.1], [-0.8, 0.5, 0.4]],
  ];
  for (const [p, d] of limbs) B.frame(p, basis(d, [0, 1, 0]), mini, () => { B.plain(() => miniArm(B)); B.detailAround([0, 0, 0.3], 0.42, 0.02); });
  for (const [p, d] of [[[0.05, 1.0, 0.13], [0.2, -0.1, 1]], [[-0.18, 1.42, 0.0], [-0.8, 0.4, 0.4]], [[0.1, 1.15, -0.16], [0.2, 0, -1]], [[0.24, 1.32, 0.12], [0.7, 0.1, 0.7]], [[-0.12, 0.85, 0.11], [-0.3, -0.2, 1]], [[0.16, 0.75, 0.05], [0.7, -0.2, 0.6]], [[-0.1, 1.2, -0.15], [-0.3, 0.2, -1]]])
    B.frame(p, basis(d, [0, 1, 0]), mini * 1.05, () => { B.plain(() => miniHead(B)); B.detailAround([0, -0.02, 0.07], 0.16, 0.012); });
  // 등 뼈 첨탑 + 종양
  for (const [p, d, l] of [[[0.08, 1.48, -0.13], [0.3, 1, -0.4], 0.32], [[-0.1, 1.5, -0.12], [-0.35, 1, -0.35], 0.36], [[0.0, 1.35, -0.17], [0, 0.6, -1], 0.22],
    [[0.17, 1.3, -0.15], [0.6, 0.6, -0.6], 0.2], [[-0.2, 1.28, -0.14], [-0.6, 0.6, -0.6], 0.22], [[0.0, 1.2, -0.17], [0, 0.3, -1], 0.16]])
    spike(B, p, d, l, 0.032);
  growth(B, [0.0, 1.4, -0.15], 0.07, 12, 21);
  growth(B, [-0.24, 1.5, 0.0], 0.05, 8, 23);
  growth(B, [0.14, 0.62, 0.05], 0.045, 7, 25);
  // 왼쪽 어깨: 박힌 컨테이너 조각 (둘레를 살이 감쌈)
  const cp = [0.3, 1.55, 0.04], cR = euler(0.15, 0.25, -0.38);
  B.extra('container', { p: cp, R: cR, w: 0.16, h: 0.022, d: 0.15 });
  B.with({ mat: 'skin', k: 0.04, tag: 'mass' }, () => { for (const o of [[0.13, -0.03, 0.1], [-0.12, -0.03, -0.09], [0.1, -0.04, -0.1], [-0.13, -0.03, 0.08], [0, -0.05, 0]]) B.sph(add(cp, rmul(cR, o)), 0.055); });
  // 오른팔에 늘어진 계류 사슬
  B.extra('chainHang', { a: L3(J.elR, J.wrR, 0.3), pts: [[-0.47, 0.85, 0.3], [-0.5, 0.6, 0.25], [-0.46, 0.4, 0.3], [-0.42, 0.28, 0.36]], link: 0.012 });
  return { J, clothes: () => null };
}
function miniArm(B) {   // 사람 팔 (어깨가 원점, +z 로 뻗음)
  B.with({ mat: 'skin', k: 0.03, tag: 'mini' }, () => {
    B.cap([0, 0, -0.1], [0, -0.02, 0.28], 0.05, 0.04);
    B.cap([0, -0.02, 0.28], [0.02, 0.06, 0.52], 0.04, 0.03);
  });
  B.frame([0.02, 0.06, 0.52], basis([0.05, 0.3, 1], [0, 1, 0]), 1.1, () => hand(B, 1, { curl: [0.5, 0.7, 0.5], curlVar: 0.5, tag: 'mini' }));
}
function miniHead(B) {
  B.frame([0, 0, 0.05], I3, 1, () => head(B, { jaw: 0.6, gaunt: 0.7, nose: false }));
}

// ═════ 10. 시타델 워커 — 보스 (사람 단위로 만들고 10배) ═════
//   몸(살 · 근육 · 약점)과 뼈 장갑을 따로 조형: 장갑은 부위마다 한 조각(citadelPlates) → 게임에서 뼈에 붙였다가 깨지면 떼어 냄
//   장갑 아래에는 부위마다 드러날 약점(빛나는 종양 · 핵 · 맨살)을 미리 파 둠
const CIT = {
  pelvis: [0, 0.82, -0.2], waist: [0, 0.99, -0.13], chest: [0, 1.21, 0.02], neck: [0, 1.38, 0.24], head: [0, 1.4, 0.44],
  shL: [0.42, 1.34, 0.05], shR: [-0.42, 1.34, 0.05],
  elL: [0.67, 0.95, -0.02], wrL: [0.65, 0.5, 0.18], elR: [-0.67, 0.95, -0.02], wrR: [-0.65, 0.5, 0.18],
  hipL: [0.2, 0.78, -0.2], knL: [0.3, 0.46, 0.04], anL: [0.29, 0.13, -0.16], toeL: [0.32, 0.02, 0.05],
  hipR: [-0.2, 0.78, -0.2], knR: [-0.3, 0.46, 0.04], anR: [-0.29, 0.13, -0.16], toeR: [-0.32, 0.02, 0.05],
};
const CITC = [0, 1.13, 0.27];   // 가슴 핵 가운데
function citadel(B) {
  const J = CIT;
  body(B, J, { r: 1.72, w: 1.16, mus: 1.3, chestD: 0.05, armL: 1.25, armR: 1.25, legL: 1.12, legR: 1.12, fwd: [0, 0, 1] });
  B.with({ mat: 'skin', k: 0.1, tag: 'torso' }, () => {   // 등 혹 · 어깨 사이를 메운 근육
    B.ell([0, 1.4, -0.08], [0.36, 0.2, 0.27], euler(0.25, 0, 0)); B.ell([0, 1.18, -0.22], [0.27, 0.24, 0.16], euler(0.2, 0, 0));
    for (const s of [1, -1]) B.ell([s * 0.33, 1.35, 0.04], [0.17, 0.16, 0.17]);
  });
  // 살가죽 위로 불거진 근육 가닥 · 힘줄 (매끈한 사람 몸처럼 보이지 않게)
  B.with({ mat: 'flesh', k: 0.014 }, () => {
    const strand = (tag, pts, r) => B.chain(pts, pts.map((_, i) => r * (i === 0 || i === pts.length - 1 ? 0.55 : 1)), { tag });
    for (const s of [1, -1]) {
      const K = s > 0 ? 'L' : 'R', H = J['hip' + K], N = J['kn' + K], A = J['an' + K], S = J['sh' + K], E = J['el' + K], W = J['wr' + K];
      for (let i = 0; i < 3; i++) strand('torso', [[s * (0.13 + i * 0.06), 1.5 - i * 0.03, 0.08], [s * (0.1 + i * 0.045), 1.46 - i * 0.05, 0.22], [s * (0.05 + i * 0.02), 1.36 - i * 0.03, 0.36]], 0.03);
      for (let i = 0; i < 5; i++) { const a = -0.5 + i * 0.62, o = (r) => [s * Math.sin(a) * r, 0, Math.cos(a) * r]; strand('thigh', [add(L3(H, N, 0.02), o(0.15)), add(L3(H, N, 0.45), o(0.19)), add(L3(H, N, 0.95), o(0.09))], 0.034); }
      for (let i = 0; i < 4; i++) { const a = 0.4 + i * 0.95, o = (r) => [s * Math.sin(a) * r, 0, Math.cos(a) * r]; strand('uarm', [add(L3(S, E, 0.1), o(0.12)), add(L3(S, E, 0.5), o(0.125)), add(L3(S, E, 0.98), o(0.075))], 0.028); strand('farm', [add(L3(E, W, 0.0), o(0.075)), add(L3(E, W, 0.35), o(0.105)), add(L3(E, W, 0.95), o(0.055))], 0.022); }
      for (let i = 0; i < 3; i++) { const a = 2.2 + i * 0.9, o = (r) => [Math.sin(a) * r, 0, Math.cos(a) * r]; strand('calf', [add(L3(N, A, 0.02), o(0.075)), add(L3(N, A, 0.35), o(0.115)), add(L3(N, A, 0.97), o(0.045))], 0.026); }
      for (let i = 0; i < 4; i++) strand('torso', [[s * 0.3, 1.14 - i * 0.055, 0.1], [s * (0.27 - i * 0.012), 1.06 - i * 0.05, 0.17], [s * (0.16 - i * 0.015), 0.95 - i * 0.03, 0.14]], 0.026);   // 옆구리 톱니 근육
    }
  });
  // 등뼈 마디 · 옆구리로 뚫고 나온 갈비 끝
  for (let i = 0; i < 6; i++) B.ell([0, 1.05 - i * 0.055, -0.33 - 0.055 * Math.sin(i * 0.6)], [0.035, 0.022, 0.045], euler(-0.35, 0, 0), { mat: 'bone', k: 0.02, tag: 'torso' });
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) spike(B, [s * (0.28 - i * 0.01), 1.13 - i * 0.075, -0.06], [s * 0.8, 0.15, 0.65], 0.12 - i * 0.02, 0.024, { tag: 'torso' });
  // 엉치: 겹친 꼬리뼈 판 + 골반을 감싼 뼈 테 (뒤에서 봐도 갑옷 입은 괴물처럼)
  for (let i = 0; i < 4; i++) B.ell([0, 0.9 - i * 0.075, -0.4 + i * 0.012 * i], [0.16 - i * 0.03, 0.065, 0.06], euler(0.5 - i * 0.2, 0, 0), { mat: 'bone', k: 0.008, tag: 'pelvis' });
  spike(B, [0, 0.66, -0.36], [0, -0.55, -0.8], 0.22, 0.05, { tag: 'pelvis' });
  for (const s of [1, -1]) { for (let i = 0; i < 3; i++) B.ell([s * (0.15 + i * 0.075), 0.9 - i * 0.035, -0.385 + i * 0.055], [0.075, 0.1, 0.05], euler(0.2, -s * (0.35 + i * 0.4), s * 0.3), { mat: 'bone', k: 0.008, tag: 'pelvis' }); spike(B, [s * 0.27, 0.93, -0.33], [s, 0.35, -0.8], 0.15, 0.036, { tag: 'pelvis' }); for (let i = 0; i < 3; i++) B.chain([[s * (0.07 + i * 0.06), 0.82 - i * 0.02, -0.38], [s * (0.13 + i * 0.05), 0.68, -0.37 + i * 0.03], [s * (0.18 + i * 0.05), 0.55, -0.26 + i * 0.03]], [0.03, 0.036, 0.018], { mat: 'flesh', k: 0.014, tag: 'thigh' }); }
  // 망치 주먹: 손가락이 엉겨 붙어 굳은 덩어리 + 마디마다 뼈 덩이
  for (const s of [1, -1]) {
    const wr = s > 0 ? J.wrL : J.wrR;
    B.with({ mat: 'skin', k: 0.04, tag: 'fist' }, () => {
      B.ell(add(wr, [s * 0.01, -0.12, 0.04]), [0.15, 0.14, 0.16]);
      for (let f = 0; f < 4; f++) B.cap(add(wr, [(f - 1.5) * 0.078, -0.08, 0.12]), add(wr, [(f - 1.5) * 0.084, -0.25, 0.16]), 0.05, 0.046, { k: 0.018 });
      B.cap(add(wr, [-s * 0.12, -0.06, 0.08]), add(wr, [-s * 0.13, -0.2, 0.16]), 0.045, 0.036, { k: 0.02 });
    });
    for (let f = 0; f < 4; f++) { const x = (f - 1.5) * 0.084; B.ell(add(wr, [x, -0.12, 0.2]), [0.044, 0.055, 0.04], euler(-0.3, 0, 0), { mat: 'bone', k: 0.01, tag: 'hoof' }); spike(B, add(wr, [x, -0.11, 0.21]), [x * 1.5, 0.15, 1], 0.1, 0.028, { tag: 'hoof' }); B.ell(add(wr, [x, -0.28, 0.16]), [0.042, 0.03, 0.055], I3, { mat: 'bone', k: 0.01, tag: 'hoof' }); }
  }
  feet(B, J, { s: 2.0, toeLen: 1.0, claw: 0.022, long: 0.95 }, { s: 2.0, toeLen: 1.0, claw: 0.022, long: 0.95 });
  // 투구 속 머리: 살가죽이 벗겨지고 눈이 네 개
  B.frame(J.head, euler(0.2, 0, 0), 1.75, () => {
    head(B, { jaw: 0.3, long: 1.05, teeth: 'fang', nose: false, gaunt: 1, brow: 0.004, neckTo: J.neck });
    for (const s of [1, -1]) {
      B.ell([s * 0.024, 0.043, 0.082], [0.012, 0.009, 0.014], I3, { op: 'sub', k: 0.008, mat: 'socket' }); B.extra('eye', { p: [s * 0.024, 0.043, 0.074], r: 0.0095 });
      B.chain([[s * 0.02, 0.022, 0.1], [s * 0.05, 0.02, 0.083], [s * 0.066, -0.02, 0.05]], [0.007, 0.009, 0.006], { op: 'add2', mat: 'bone', k: 0.004, tag: 'head' });   // 드러난 눈썹뼈 · 광대
    }
  });
  // 가슴 용광로: 세로로 갈라진 갈비 안에서 타는 핵 (가장 큰 약점)
  const C = CITC;
  B.ell(C, [0.15, 0.17, 0.13], euler(-0.1, 0, 0), { op: 'sub', k: 0.05, mat: 'flesh' });
  B.with({ op: 'add2', mat: 'core' }, () => { B.ell(add(C, [0, 0, -0.045]), [0.095, 0.12, 0.08], I3, { k: 0.02 }); B.sph(add(C, [0.04, 0.06, 0.005]), 0.05, { k: 0.02 }); B.sph(add(C, [-0.045, -0.05, 0.005]), 0.055, { k: 0.02 }); });
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) {
    const y = 0.13 - i * 0.085;
    B.chain([add(C, [s * 0.19, y + 0.03, -0.02]), add(C, [s * 0.14, y + 0.005, 0.06]), add(C, [s * 0.055, y - 0.03, 0.09])], [0.022, 0.02, 0.008], { op: 'add2', mat: 'bone', k: 0.012 });
  }
  // 등 종양 군체 (두 번째 약점)
  growth(B, [0, 1.39, -0.28], 0.16, 22, 71, { sx: 1.35, sz: 0.75, tag: 'torso' }); growth(B, [0.13, 1.17, -0.34], 0.085, 9, 72, { tag: 'torso' }); growth(B, [-0.12, 1.21, -0.34], 0.09, 10, 73, { tag: 'torso' });
  // 팔 · 다리: 장갑이 떨어지면 드러날 터진 살 + 불거진 종양
  const wound = (p, r, dir, seed, g, tag) => { B.ell(p, r, I3, { op: 'sub', k: 0.04, mat: 'flesh' }); growth(B, sub(p, mul(dir, g * 0.35)), g, 10, seed, { tag }); };
  for (const s of [1, -1]) {
    const q = s > 0 ? 0 : 10, K = s > 0 ? 'L' : 'R';
    wound(add(J['sh' + K], [s * 0.15, 0.05, 0.02]), [0.05, 0.1, 0.11], [s, 0, 0], 81 + q, 0.075, 'uarm');
    wound(add(L3(J['el' + K], J['wr' + K], 0.42), [s * 0.1, 0, 0.02]), [0.04, 0.11, 0.07], [s, 0, 0], 82 + q, 0.055, 'farm');
    wound(add(L3(J['hip' + K], J['kn' + K], 0.45), [s * 0.14, 0.02, 0.11]), [0.06, 0.11, 0.07], [s * 0.8, 0, 0.6], 83 + q, 0.068, 'thigh');
    wound(add(L3(J['kn' + K], J['an' + K], 0.4), [s * 0.02, 0, 0.1]), [0.06, 0.1, 0.04], [0, 0, 1], 84 + q, 0.055, 'calf');
  }
  B.ell([0, 0.96, 0.05], [0.11, 0.08, 0.06], I3, { op: 'sub', k: 0.04, mat: 'flesh' }); growth(B, [0, 0.95, 0.03], 0.075, 10, 90, { tag: 'torso' });
  return { J, clothes: () => null };
}

// 뼈 장갑 조각들: [이름, 붙을 뼈, 조형 함수]. 팔다리는 왼쪽만 적고 오른쪽은 뒤집음
//   겹친 판(작은 k 로 또렷한 겹침 선) → 안쪽을 몸보다 조금 크게 파내 두께 있는 껍데기로 → 필요 없는 쪽은 상자로 잘라 냄
const PL = { mat: 'bone', k: 0.007, tag: 'plate' }, PC = { op: 'sub', k: 0.005, mat: 'bone', tag: 'plate' };
// 성벽: 판 가장자리를 따라 선 낮은 담 + 네모난 이빨 (걸어 다니는 성채의 상징)
function merlon(B, a, b, n, up, h, w, d) {
  const ax = norm(sub(b, a)), L = len(sub(b, a)), u = norm(up), z = norm(cross(ax, u)), R = [...ax, ...u, ...z], m = L3(a, b, 0.5);
  B.box(add(m, mul(u, h * 0.25)), [L / 2 + w, h * 0.3, d], R, d * 0.4, { ...PL, k: 0.012 });
  for (let i = 0; i < n; i++) { const t = i / (n - 1), hh = h * (1 + 0.22 * Math.sin(i * 2.7 + n)); B.box(add(L3(a, b, t), mul(u, h * 0.4 + hh * 0.35)), [w * (1 + 0.12 * Math.sin(i * 4.1)), hh * 0.5, d * 1.1], R, d * 0.35, { ...PL, k: 0.006 }); }
}
const CIT_PLATES = [
  ['helm', 'head', (B) => {
    const c = CIT.head, P = (x, y, z) => add(c, [x, y, z]);
    B.ell(P(0, 0.03, 0.0), [0.18, 0.165, 0.21], euler(0.2, 0, 0), PL); B.ell(P(0, 0.12, 0.07), [0.07, 0.085, 0.25], euler(0.25, 0, 0), { ...PL, k: 0.03 });   // 머리통 · 이마 용골
    B.ell(P(0, 0.055, 0.19), [0.155, 0.045, 0.11], euler(0.35, 0, 0), PL);                                                                                  // 눈 위 차양
    for (const s of [1, -1]) { B.ell(P(s * 0.12, -0.08, 0.1), [0.06, 0.13, 0.15], euler(0.1, s * 0.35, -s * 0.12), PL); B.ell(P(s * 0.075, -0.15, 0.19), [0.06, 0.09, 0.07], euler(0.1, s * 0.5, 0), PL); spike(B, P(s * 0.15, 0.1, -0.02), [s * 0.85, 0.6, 0.4], 0.26, 0.052); spike(B, P(s * 0.12, -0.2, 0.2), [s * 0.3, -0.45, 1], 0.17, 0.034); }
    spike(B, P(0, 0.17, 0.24), [0, 0.55, 1], 0.28, 0.055);
    B.ell(P(0, -0.02, 0.01), [0.145, 0.15, 0.2], euler(0.1, 0, 0), PC); B.box(P(0, -0.02, -0.29), [0.4, 0.5, 0.19], euler(-0.2, 0, 0), 0, PC); B.box(P(0, -0.42, -0.06), [0.4, 0.2, 0.3], euler(0.25, 0, 0), 0, PC);
    for (const s of [1, -1]) B.box(P(s * 0.075, -0.012, 0.24), [0.062, 0.018, 0.14], euler(0.1, 0, s * 0.3), 0.008, PC);   // 눈 틈
    for (let i = -2; i <= 2; i++) B.box(P(i * 0.034, -0.15, 0.24), [0.007, 0.055, 0.12], I3, 0.003, PC);                    // 숨구멍 창살
  }],
  ['chest', 'chest', (B) => {
    const c = [0, 1.15, 0.02], P = (x, y, z) => add(c, [x, y, z]);
    for (const s of [1, -1]) { B.ell(P(s * 0.17, 0.09, 0.2), [0.22, 0.16, 0.16], euler(-0.35, s * 0.42, s * 0.18), PL); B.ell(P(s * 0.16, -0.05, 0.215), [0.2, 0.13, 0.145], euler(-0.05, s * 0.42, s * 0.05), PL); B.ell(P(s * 0.14, -0.18, 0.2), [0.17, 0.11, 0.12], euler(0.2, s * 0.42, -s * 0.08), PL); }
    B.ell(P(0, -0.02, 0.32), [0.07, 0.25, 0.08], euler(-0.05, 0, 0), { ...PL, k: 0.02 });   // 가운데 용골
    for (let i = 0; i < 3; i++) spike(B, P(0, 0.11 - i * 0.13, 0.37), [0, 0.35 - i * 0.2, 1], 0.17 - i * 0.03, 0.045);
    for (const s of [1, -1]) { spike(B, P(s * 0.24, 0.13, 0.31), [s * 0.5, 0.45, 1], 0.17, 0.036); spike(B, P(s * 0.22, -0.03, 0.32), [s * 0.5, 0.1, 1], 0.12, 0.03); }
    B.ell([0, 1.16, 0.02], [0.35, 0.36, 0.305], I3, PC); B.box(P(0, 0, -0.12), [0.7, 0.7, 0.22], I3, 0, PC);
  }],
  ['waist', 'hips', (B) => {
    const c = [0, 0.9, -0.14], P = (x, y, z) => add(c, [x, y, z]);
    B.ell(P(0, 0.09, 0.1), [0.29, 0.085, 0.2], euler(-0.15, 0, 0), PL); B.ell(P(0, -0.0, 0.11), [0.28, 0.085, 0.2], euler(-0.05, 0, 0), PL); B.ell(P(0, -0.1, 0.13), [0.22, 0.09, 0.17], euler(0.1, 0, 0), PL); B.ell(P(0, -0.21, 0.17), [0.12, 0.11, 0.09], euler(0.15, 0, 0), PL);
    spike(B, P(0, -0.28, 0.21), [0, -0.9, 0.4], 0.17, 0.045); for (const s of [1, -1]) { spike(B, P(s * 0.12, 0.0, 0.29), [s * 0.35, 0.1, 1], 0.11, 0.03); B.ell(P(s * 0.25, -0.09, 0.08), [0.06, 0.15, 0.13], euler(0, 0, s * 0.25), PL); }
    B.ell(P(0, 0.02, 0.0), [0.255, 0.4, 0.235], I3, PC); B.box(P(0, 0, -0.2), [0.6, 0.6, 0.2], I3, 0, PC);
  }],
  ['back', 'chest', (B) => {
    for (const [y, z, w, h, d, t] of [[1.56, -0.02, 0.34, 0.12, 0.26, 0.0], [1.55, -0.2, 0.39, 0.13, 0.28, 0.45], [1.41, -0.36, 0.395, 0.12, 0.25, 0.85], [1.25, -0.44, 0.35, 0.115, 0.21, 1.15], [1.09, -0.43, 0.28, 0.11, 0.17, 1.35]]) B.ell([0, y, z], [w, h, d], euler(-t, 0, 0), PL);   // 겹친 등딱지 다섯 장
    B.ell([0, 1.35, -0.14], [0.365, 0.215, 0.31], euler(0.25, 0, 0), PC); B.ell([0, 1.12, -0.22], [0.3, 0.28, 0.24], I3, PC); B.box([0, 1.12, 0.14], [0.7, 0.8, 0.2], euler(0.2, 0, 0), 0, PC); B.box([0, 0.8, -0.3], [0.7, 0.16, 0.4], I3, 0, PC);
    // 성탑: 등에서 솟은 굵은 뼈 기둥 다섯, 꼭대기에 성벽 이빨
    for (const [x, y, z, dx, dz, l, r] of [[0, 1.6, -0.2, 0, -0.2, 0.44, 0.078], [0.2, 1.57, -0.1, 0.28, -0.1, 0.33, 0.065], [-0.2, 1.57, -0.1, -0.28, -0.1, 0.36, 0.065], [0.25, 1.45, -0.32, 0.45, -0.45, 0.25, 0.055], [-0.25, 1.45, -0.32, -0.45, -0.45, 0.27, 0.055]]) {
      const d = norm([dx, 1, dz]), a = [x, y - 0.1, z], b = add(a, mul(d, l)), u = norm(cross(d, [0, 0, 1])), v = cross(d, u), R = [...u, ...d, ...v];
      B.cap(a, b, r * 1.15, r * 0.78, { ...PL, k: 0.04 }); B.ell(b, [r * 1.12, r * 0.42, r * 1.12], R, PL); for (let i = 1; i < 4; i++) B.ell(L3(a, b, i / 4), [r * 1.24, r * 0.16, r * 1.24], R, PL);
      for (let i = 0; i < 6; i++) { const g = i / 6 * 6.283; B.box(add(b, add(mul(d, r * 0.62), add(mul(u, Math.cos(g) * r * 0.85), mul(v, Math.sin(g) * r * 0.85)))), [r * 0.27, r * (0.6 + 0.2 * Math.sin(i * 3 + x * 20)), r * 0.27], R, r * 0.1, { ...PL, k: 0.004 }); }
      B.cap(add(b, mul(d, r * 0.2)), add(b, mul(d, r * 2)), r * 0.6, r * 0.6, { ...PC, k: 0.004 });   // 속이 빈 꼭대기
    }
    for (const s of [1, -1]) { spike(B, [s * 0.27, 1.27, -0.52], [s * 0.6, 0.25, -1], 0.22, 0.05); spike(B, [s * 0.2, 1.1, -0.52], [s * 0.5, 0.0, -1], 0.17, 0.04); }
  }],
  ['sh', 'uarm', (B) => {
    const c = [0.48, 1.4, 0.04], P = (x, y, z) => add(c, [x, y, z]);
    B.ell(P(-0.02, 0.05, 0), [0.24, 0.13, 0.27], euler(0, 0, -0.35), PL); B.ell(P(0.08, -0.03, 0), [0.23, 0.12, 0.28], euler(0, 0, -0.75), PL); B.ell(P(0.15, -0.14, 0), [0.2, 0.115, 0.26], euler(0, 0, -1.05), PL); B.ell(P(0.19, -0.26, -0.01), [0.16, 0.1, 0.22], euler(0, 0, -1.25), PL);
    B.ell(P(-0.03, -0.09, 0), [0.225, 0.2, 0.225], euler(0, 0, -0.45), PC); B.cap([0.43, 1.33, 0.04], [0.68, 0.88, -0.02], 0.17, 0.155, PC); B.box([0.28, 1.0, 0.04], [0.27, 0.32, 0.45], euler(0, 0, -0.42), 0, PC); B.box([0.12, 1.4, 0.04], [0.12, 0.4, 0.4], I3, 0, PC);
    merlon(B, P(0.03, 0.155, -0.18), P(0.03, 0.155, 0.18), 4, [0.4, 1, 0], 0.08, 0.034, 0.028);
    for (const [z, l] of [[-0.15, 0.2], [0.0, 0.3], [0.15, 0.2]]) spike(B, P(0.25, 0.0, z), [1, 0.5, z * 2.2], l, 0.05);
  }],
  ['ar', 'farm', (B) => {
    const e = CIT.elL, w = CIT.wrL, at = (t, o = [0, 0, 0]) => add(L3(e, w, t), o), R = alongY(sub(w, e));
    for (const [t, r, h] of [[0.06, 0.155, 0.1], [0.32, 0.165, 0.11], [0.6, 0.165, 0.11], [0.86, 0.16, 0.1]]) B.ell(at(t), [r, h, r * 1.04], R, PL); B.ell(add(e, [0.03, 0.0, -0.12]), [0.1, 0.12, 0.1], I3, PL);
    B.cap(at(-0.35), at(1.3), 0.135, 0.125, PC); B.box(at(0.4, [-0.22, 0, 0.02]), [0.14, 0.5, 0.3], R, 0, PC);
    spike(B, add(e, [0.03, 0.04, -0.18]), [0.1, 0.4, -1], 0.3, 0.065); for (const t of [0.2, 0.48, 0.76]) spike(B, at(t, [0.14, 0.02, -0.02]), [1, 0.4, -0.25], 0.15, 0.038);
    merlon(B, at(0.12, [0.03, 0, 0.165]), at(0.85, [0.03, 0, 0.165]), 4, [0.15, 0.3, 1], 0.05, 0.026, 0.022);
  }],
  ['th', 'thigh', (B) => {
    const h = CIT.hipL, k = CIT.knL, at = (t, o = [0, 0, 0]) => add(L3(h, k, t), o), R = alongY(sub(k, h));
    B.ell(at(0.2, [0.03, 0, 0.02]), [0.25, 0.1, 0.25], R, PL); B.ell(at(0.45, [0.03, 0, 0.02]), [0.24, 0.1, 0.245], R, PL); B.ell(at(0.72, [0.02, 0, 0.02]), [0.205, 0.095, 0.21], R, PL);
    B.cap(at(-0.3, [0.02, 0, 0.0]), at(1.1, [0.01, 0, 0.0]), 0.215, 0.155, PC); B.box(at(0.4, [-0.25, 0, -0.1]), [0.15, 0.5, 0.5], R, 0, PC); B.box(at(0.4, [0.05, 0, -0.32]), [0.5, 0.5, 0.16], R, 0, PC);
    for (const [t, l] of [[0.16, 0.2], [0.42, 0.18], [0.7, 0.14]]) spike(B, at(t, [0.2, 0.02, 0.1]), [1, 0.35, 0.45], l, 0.045);
  }],
  ['sn', 'calf', (B) => {
    const k = CIT.knL, a = CIT.anL, at = (t, o = [0, 0, 0]) => add(L3(k, a, t), o), R = alongY(sub(a, k));
    B.ell(add(k, [0, 0.02, 0.07]), [0.165, 0.15, 0.15], I3, PL); B.ell(at(0.32, [0, 0, 0.04]), [0.18, 0.115, 0.18], R, PL); B.ell(at(0.6, [0, 0, 0.04]), [0.17, 0.11, 0.17], R, PL); B.ell(at(0.88, [0, 0, 0.045]), [0.16, 0.1, 0.165], R, PL);
    B.cap(at(-0.5, [0, 0, -0.02]), at(1.3), 0.138, 0.115, PC); B.box(at(0.4, [0, 0.0, -0.22]), [0.4, 0.55, 0.17], R, 0, PC);
    spike(B, add(k, [0, 0.05, 0.14]), [0.05, 0.8, 1], 0.27, 0.06); for (const s of [1, -1]) for (const t of [0.4, 0.8]) spike(B, at(t, [s * 0.11, 0, 0.09]), [s, 0.45, 0.6], 0.12, 0.032);
  }],
];
// 장갑 조각마다 따로 메시로: [{ id, bone, region }]. 오른쪽 조각은 왼쪽을 x 로 뒤집음
export function sculptPlates(id, { quality = 1 } = {}) {
  if (id !== 'citadel') return null;
  const s = SCALE[id], out = [];
  for (const [pid, bone, fn] of CIT_PLATES) {
    const B = new Sculpt(); B.frame([0, 0, 0], I3, s, () => fn(B)); finish(B, id, () => null);
    const [r] = mesh(B, { step: 0.0115 * s * 0.75 / Math.sqrt(quality), bumpMax: 0.02 * s, ao: [0.02 * s, 0.06 * s] }), side = !/^(head|chest|hips)$/.test(bone);
    const q = (a) => a.map(v => Math.round(v * 1000) / 1000), hull = B.prims.filter(p => p.kind === 'ell' && p.op === 'add').map(p => [q(p.c), q(p.r), q(p.R)]);   // 맞는 모양: 판을 이룬 타원들
    out.push({ id: pid + (side ? 'L' : ''), bone: bone + (side ? 'L' : ''), r, hull });
    if (side) {
      const m = { ...r, pos: r.pos.slice(), nor: r.nor.slice(), idx: r.idx.slice() };
      for (let i = 0; i < m.pos.length; i += 3) { m.pos[i] *= -1; m.nor[i] *= -1; } for (let i = 0; i < m.idx.length; i += 3) { const t = m.idx[i + 1]; m.idx[i + 1] = m.idx[i + 2]; m.idx[i + 2] = t; }
      out.push({ id: pid + 'R', bone: bone + 'R', r: m, hull: hull.map(([c, r2, R]) => [[-c[0], c[1], c[2]], r2, mirrorX(R)]) });
    }
  }
  return { id: id + '_armor', scale: s, extras: [], joints: null, rig: null, regions: out.map(o => o.r), plates: out.map(o => ({ id: o.id, bone: o.bone, hull: o.hull })) };
}

// ───── 기준 사람 (1.8m, 무표정 마네킹) ─────
function human(B) {
  const J = {
    pelvis: [0, 1.0, 0], waist: [0, 1.16, 0.01], chest: [0, 1.36, 0.0], neck: [0, 1.52, 0.0], head: [0, 1.66, 0.02],
    shL: [0.19, 1.46, 0], shR: [-0.19, 1.46, 0], elL: [0.27, 1.17, -0.02], wrL: [0.3, 0.92, 0.03], elR: [-0.27, 1.17, -0.02], wrR: [-0.3, 0.92, 0.03],
    hipL: [0.095, 0.96, 0], knL: [0.105, 0.53, 0.01], anL: [0.11, 0.09, -0.01], toeL: [0.12, 0.02, 0.17],
    hipR: [-0.095, 0.96, 0], knR: [-0.105, 0.53, 0.01], anR: [-0.11, 0.09, -0.01], toeR: [-0.12, 0.02, 0.17],
  };
  B.with({ mat: 'ref' }, () => {
    body(B, J, { r: 1.0, w: 1.0, mus: 1.0 });
    B.with({ mat: 'ref', k: 0.03 }, () => { B.ell([0, 1.67, 0.01], [0.075, 0.105, 0.09]); B.cap([0, 1.6, 0], [0, 1.5, -0.01], 0.05, 0.055); });
    for (const s of [1, -1]) B.ell([s * 0.305, 0.86, 0.035], [0.03, 0.08, 0.045], I3, { k: 0.03 });
    feet(B, J, { boot: true }, { boot: true });
  });
  return { J, clothes: () => ({ mat: 'ref' }) };
}

// ───── 재질 · 색 ─────
const SKIN = {   // 피부 기본색 · 멍 · 누런 기
  walker: [[0.36, 0.39, 0.34], [0.3, 0.22, 0.27], [0.45, 0.42, 0.3]],
  hunter: [[0.37, 0.4, 0.41], [0.29, 0.23, 0.3], [0.4, 0.4, 0.34]],
  bruiser: [[0.37, 0.36, 0.32], [0.34, 0.2, 0.22], [0.46, 0.4, 0.28]],
  charger: [[0.3, 0.29, 0.27], [0.33, 0.17, 0.18], [0.4, 0.34, 0.24]],
  giga: [[0.33, 0.31, 0.29], [0.32, 0.16, 0.18], [0.42, 0.36, 0.26]],
  high: [[0.35, 0.37, 0.33], [0.32, 0.2, 0.24], [0.44, 0.4, 0.3]],
  armor: [[0.35, 0.37, 0.35], [0.28, 0.2, 0.26], [0.42, 0.4, 0.31]],
  warrior: [[0.42, 0.36, 0.31], [0.36, 0.2, 0.2], [0.47, 0.39, 0.27]],
  dash: [[0.4, 0.4, 0.33], [0.33, 0.23, 0.24], [0.46, 0.45, 0.27]],
  citadel: [[0.29, 0.26, 0.24], [0.34, 0.13, 0.13], [0.38, 0.3, 0.22]],
  human: [[0.55, 0.56, 0.58], [0.55, 0.56, 0.58], [0.55, 0.56, 0.58]],
};
const CLOTH = {
  pants: [0.2, 0.24, 0.32], shirt: [0.44, 0.44, 0.42], vest: [0.95, 0.45, 0.08], reflect: [0.78, 0.8, 0.78], boot: [0.24, 0.18, 0.13], sole: [0.1, 0.09, 0.08],
  fatigue: [0.24, 0.26, 0.2], kevlar: [0.17, 0.18, 0.14], helmet: [0.2, 0.215, 0.17], strap: [0.1, 0.095, 0.085], leather: [0.3, 0.19, 0.11], denim: [0.17, 0.2, 0.26], under: [0.46, 0.44, 0.39], wrap: [0.52, 0.47, 0.38], oil: [0.2, 0.17, 0.13],
  hoodie: [0.13, 0.13, 0.14], hood: [0.13, 0.13, 0.14], track: [0.34, 0.35, 0.38], uniform: [0.15, 0.18, 0.26], riot: [0.09, 0.095, 0.1], armor: [0.16, 0.17, 0.17], uShirt: [0.38, 0.45, 0.55], ref: [0.62, 0.63, 0.65],
};
const CIT_ROUGH = { flesh: 0.46, bone: 0.72, skin: 0.7 };   // 보스: 덜 번들거리게
const ROUGH = { kevlar: 0.85, helmet: 0.55, strap: 0.7, leather: 0.5, denim: 0.9, slime: 0.12, skin: 0.6, ref: 0.55, flesh: 0.25, mouth: 0.4, socket: 0.5, teeth: 0.45, bone: 0.5, nail: 0.4, growth: 0.26, glow: 0.4, core: 0.3, vest: 0.8, riot: 0.75, armor: 0.45, reflect: 0.3, boot: 0.65, sole: 0.85 };
const EMIT = { glow: 2.4, core: 3.6, slime: 0.35 };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// 오래된 뼈: 자란 줄무늬 + 금에 낀 때 + 마른 피
const crack = (x, y, z) => { const w = 0.35 * fbm(x * 5, y * 5, z * 5), v = 0.35 * fbm(x * 5 + 9, y * 5, z * 5 + 4); return ridge(x * 11 + w * 4, y * 8 + v * 4, z * 11 - w * 4); };
function boneOld(c, x, y, z) {
  const g = 0.5 + 0.5 * Math.sin((y * 90 + 9 * fbm(x * 6, y * 6, z * 6)) * 1.6), cr = crack(x, y, z), d = fbm(x * 5 + 11, y * 5, z * 5), bl = fbm(x * 6 + 41, y * 6, z * 6), n = fbm(x * 40, y * 40, z * 40);
  c = mix3([0.6, 0.53, 0.42], [0.42, 0.35, 0.26], clamp01(0.45 * g + 0.5 * n + 0.2)); c = mix3(c, [0.24, 0.19, 0.14], clamp01(d * 1.4 + 0.05) * 0.6); if (cr > 0.94) c = mix3(c, [0.11, 0.075, 0.06], clamp01((cr - 0.94) * 22)); if (bl > 0.3) c = mix3(c, [0.2, 0.05, 0.035], clamp01((bl - 0.3) * 4) * 0.7);
  return c;
}
const clamp01 = (x) => Math.max(0, Math.min(1, x));

const BUILD = { walker, hunter, high, armor, warrior, dash, bruiser, charger, giga, human, citadel };
const SCALE = { walker: 1, hunter: 1.05, high: 1.5, armor: 1.03, warrior: 1.75, dash: 1.6, bruiser: 2, charger: 4.5, giga: 7, human: 1, citadel: 10 };
const STEP = { walker: 1.15, hunter: 1.15, high: 1.1, armor: 1.1, warrior: 1.05, dash: 1.08, bruiser: 1.0, charger: 0.85, giga: 0.6, human: 1.5, citadel: 0.75 };   // 큰 것은 상대적으로 더 촘촘히

// 조형마다 같은 겉 무늬 · 색 (몸 · 장갑 조각 공용)
function finish(B, id, clothes) {
  const U = SCALE[id], pal = SKIN[id];
  B.bump = (x, y, z, own) => {
    if (!own) return 0;
    const lx = x / U, ly = y / U, lz = z / U;
    if (own.layer !== 1 && own.mat === 'skin') {
      const c = clothes(lx, ly, lz, own);
      if (c && c.mat !== 'ref') return -(c.off || 0.005) * U - 0.0025 * U * fbm(lx * 22, ly * 22, lz * 22);   // 옷: 살짝 떠 있고 구김
      if (c?.mat === 'ref') return 0;
      return U * (0.0011 * fbm(lx * 90, ly * 90, lz * 90) + 0.0016 * fbm(lx * 26, ly * 26, lz * 26));   // 피부 주름·울퉁불퉁
    }
    if (own.mat === 'growth') return -U * 0.006 * fbm(lx * 40, ly * 40, lz * 40, 2);
    if (own.mat === 'flesh') return U * 0.0025 * (ridge(lx * 70, ly * 25, lz * 70) - 0.5);
    if (own.mat === 'bone' && id === 'citadel') return U * (0.0035 * fbm(lx * 24, ly * 24, lz * 24) + 0.005 * clamp01((crack(lx, ly, lz) - 0.92) * 14));   // 성채의 뼈: 패인 금
    if (own.mat === 'bone' && own.tag === 'plate') return U * 0.003 * fbm(lx * 30, ly * 30, lz * 30);
    return 0;
  };
  B.paint = (x, y, z, nx, ny, nz, own) => {
    if (!own) return 'skin';
    if (own.mat === 'skin') { const c = clothes(x / U, y / U, z / U, own); if (c) return c.mat; if (id === 'citadel' && fbm(x / U * 5 + 3, y / U * 3, z / U * 5) > (/^(head|jaw|neck|ear)$/.test(own.tag) ? -0.25 : 0.12)) return 'flesh'; return id === 'human' ? 'ref' : 'skin'; }
    if (own.mat === 'growth') return ridge(x / U * 34, y / U * 34, z / U * 34) > 0.9 ? 'glow' : 'growth';
    return own.mat;
  };
  B.color = (mat, x, y, z, nx, ny, nz, own, ao = 1) => {
    const lx = x / U, ly = y / U, lz = z / U;
    let c;
    if (mat === 'skin') {
      const m = fbm(lx * 6, ly * 6, lz * 6), b = fbm(lx * 3 + 7, ly * 3, lz * 3), v = ridge(lx * 18, ly * 18, lz * 18);
      c = mix3(pal[0], pal[1], clamp01(m * 1.6 + 0.2));
      c = mix3(c, pal[2], clamp01(b * 1.5));
      const v2 = ridge(lx * 9 + fbm(lx * 4, ly * 4, lz * 4) * 2, ly * 9, lz * 9);
      if (v2 > 0.965) c = mix3(c, [0.2, 0.15, 0.2], (v2 - 0.965) * 14);               // 비치는 핏줄 (가늘게)
      void v;
      if (own?.tag === 'hand' || own?.tag === 'foot') c = mix3(c, [0.2, 0.17, 0.16], 0.25);   // 손발 끝은 더 거무죽죽
      const blood = fbm(lx * 7 + 31, ly * 7, lz * 7);
      if (blood > 0.36) c = mix3(c, [0.2, 0.05, 0.04], clamp01((blood - 0.36) * 4) * 0.8);
    } else if (mat === 'flesh') { const f = ridge(lx * 70, ly * 25, lz * 70); c = mix3([0.22, 0.03, 0.04], [0.45, 0.12, 0.1], f); if (id === 'citadel') { c = mix3(c, [0.26, 0.14, 0.11], 0.45); if (fbm(lx * 8 + 2, ly * 8, lz * 8) > 0.2) c = mul(c, 0.6); } }
    else if (mat === 'mouth') c = [0.08, 0.02, 0.025];
    else if (mat === 'socket') c = [0.16, 0.09, 0.09];
    else if (mat === 'teeth') c = mix3([0.62, 0.55, 0.38], [0.35, 0.28, 0.16], clamp01(fbm(lx * 200, ly * 200, lz * 200) + 0.3));
    else if (mat === 'bone' || mat === 'nail') { const n = fbm(lx * 25, ly * 25, lz * 25); c = mix3([0.66, 0.6, 0.48], [0.38, 0.3, 0.22], clamp01(n + 0.35)); if (mat === 'nail') c = mul(c, 0.6); if (id === 'citadel') c = boneOld(c, lx, ly, lz); }
    else if (mat === 'growth') { const n = fbm(lx * 30, ly * 30, lz * 30); c = mix3([0.12, 0.03, 0.04], [0.28, 0.06, 0.05], clamp01(n + 0.5)); }
    else if (mat === 'slime') { const n = fbm(lx * 22, ly * 22, lz * 22); c = mix3([0.5, 0.58, 0.14], [0.28, 0.24, 0.07], clamp01(n * 1.6 + 0.35)); const v = ridge(lx * 26, ly * 26, lz * 26); if (v > 0.93) c = mix3(c, [0.24, 0.05, 0.05], (v - 0.93) * 9); }
    else if (mat === 'glow') c = [1.0, 0.55, 0.15];
    else if (mat === 'core') c = [1.0, 0.6, 0.2];
    else {
      c = CLOTH[mat] || [0.5, 0.5, 0.5];
      if (mat !== 'ref') {
        const d = fbm(lx * 10 + 5, ly * 10, lz * 10), grime = clamp01(0.5 - ly * 0.6 / (id === 'walker' ? 1 : 1));
        c = mix3(c, [0.14, 0.11, 0.08], clamp01(d * 0.8 + 0.25) * 0.5 + grime * 0.3);   // 때
        const blood = fbm(lx * 9 + 51, ly * 9, lz * 9);
        if (blood > 0.32) c = mix3(c, [0.15, 0.04, 0.03], clamp01((blood - 0.32) * 4) * 0.8);
      }
    }
    if (mat !== 'glow' && mat !== 'core') c = mul(c, 0.35 + 0.65 * ao);
    const L = c.map(v => Math.pow(Math.max(0, v), 2.2));   // 위 색은 sRGB 기준 → 선형으로
    return [L[0], L[1], L[2], id === 'citadel' ? CIT_ROUGH[mat] ?? ROUGH[mat] ?? 0.9 : ROUGH[mat] ?? 0.9, EMIT[mat] || 0];
  };
}
// 조형 + 메시화 (무거움: 미리 구워 두는 것이 좋음). 반환: { regions, extras, scale }
//   rig: 뼈대용으로 꼭짓점마다 뼈 무게를 붙임 (워커는 똑바로 선 기본 자세, 나머지는 디자인 자세 그대로가 기본 자세)
export function sculptZombie(id, { quality = 1, rig = false, detail = true } = {}) {
  const B = new Sculpt(), s = SCALE[id];
  let info;
  B.frame([0, 0, 0], I3, s, () => { info = BUILD[id](B, { rest: rig }); });
  const R = rig ? rigFromJoints(info.J, B.marks, s) : null;
  if (R) B.skin = skinWeights(R);
  finish(B, id, info.clothes);
  const step = 0.0115 * s * STEP[id] / Math.sqrt(quality);
  if (!detail) for (const d of B.detail) d.step = Math.max(d.step, step * (d.face && s < 1.5 ? 0.47 : 0.62));   // 게임용: 얼굴·손 상세 구역을 덜 촘촘히
  const regions = mesh(B, { step, bumpMax: 0.012 * s, ao: [0.02 * s, 0.06 * s] });
  return { id, regions, extras: B.extras, scale: s, joints: info.J, rig: R };
}
