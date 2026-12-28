// CITY FRONT — 진입점, 게임 루프
import * as THREE from 'three';
import { initPhysics, Physics, PLAYER_QUERY, PLAYER_GROUPS } from './physics.js';
import { settings, onSettings, setSetting, device, loadBest, saveBest, LITE, PHONE, sessionLow, holdSetting, campOpen, enterCamp } from './settings.js';
import { askCode } from './ui/codePad.js';
import { Input } from './input.js';
import { createMaterials } from './world/textures.js';
import { createAssetKit } from './assets/index.js';
import { loadSkins } from './assets/skins.js';
import { setupGunSkins } from './weapons/gunSkins.js';
import { setupGloves } from './assets/arms.js';
import { buildLevel, makeFarCull } from './world/level.js';
import { batchStatic } from './world/batch.js';
import { PARTS } from './world/instancer.js';
import { Wreck } from './world/wreck.js';
import { BossHud } from './ui/bossHud.js';
import { setupLighting } from './world/lighting.js';
import { Night } from './world/night.js';
import { buildHarbor } from './world/harbor.js';
import { biomeOf, BIOMES, ZONE as ZCFG } from './world/zone/biomes.js';
import { setupBioLighting, Day } from './world/zone/sky.js';
import { buildRaidLevel } from './world/raidMap.js';
import { RAID_MAPS, raidMapById, getRaidMap, setRaidMap } from './world/raidMaps.js';
import { Raid } from './modes/raid.js';
import { RaidPeople, civLooks, susLooks, kidLooks, arabFoes } from './modes/raidPeople.js';
import { RAID_HP, RAID_ARMOR, RAID_STIMS, RAID_STIMS_MP } from './modes/raidRules.js';
import { Injuries } from './modes/raidInjury.js';
import { InjuryHud } from './ui/injuryHud.js';
import { loadPerson, fitPerson, vestFrom } from './enemies/people.js';
import { resume } from './modes/resume.js';
import { DIFFS, getDiff, builtDiff, mapSeed } from './modes/difficulty.js';
import { FarHorde } from './enemies/farHorde.js';
import { CorpseField } from './enemies/corpseField.js';
import { SHIP } from './world/ship.js';
import { Post } from './fx/post.js';
import { Player } from './player/controller.js';
import { releaseBitmaps } from './assets/texLoad.js';
import { keepFiles } from './fileCache.js';
import { Soldiers, Soldier, seatedFigure, voiceHook, setLodView } from './enemies/soldier.js';
import { DIFFICULTY } from './enemies/ai.js';
import { loadSoldierTemplate, loadSoldierSet } from './enemies/soldierModel.js';
import { PBRLibrary } from './assets/pbr.js';
import { BLOOD, Effects, bloodMaterial } from './fx/effects.js';
import { growMaterial } from './fx/wounds.js';
import { Audio } from './fx/audio.js';
import { Weapons } from './weapons/weapons.js';
import { Grenades } from './weapons/grenade.js';
import { Projectiles } from './weapons/projectiles.js';
import { WEAPONS, SLOT_ORDER, SUPPORT, GRENADES, MELEES, ARMOR, BLASTS, isLight } from './weapons/config.js';
import { Vehicles } from './enemies/vehicles.js';
import { PlayerVehicles } from './modes/playerVehicles.js';
import { soilAt } from './fx/rideFx.js';
const G_BASE = Object.fromEntries(GRENADES.map(k => [k, { count: WEAPONS[k].count, max: WEAPONS[k].max }]));
import { Aim } from './aim.js';
import { Hud } from './ui/hud.js';
import { Menu } from './ui/menu.js';
import { StrikeOps, BLAST, OPS as OP_TYPES, MODS } from './modes/strike.js';
import { Zombies } from './enemies/zombies.js';
import { STRATAGEMS, stratLoadout } from './modes/stratagems.js';
import { Mission, loadCampaign } from './campaign/mission.js';
import { MISSIONS } from './campaign/missions.js';
import { CampaignLobby, showResult } from './ui/campaignUI.js';
import { Comms, ObjectiveHud } from './campaign/comms.js';
import { Account } from './meta/account.js';
import { xpFor } from './meta/progress.js';
import { Economy } from './meta/economy.js';
import { val } from './meta/hangar.js';
import { setupHangarUI } from './ui/hangarUI.js';
import { STATES, missionById, missionUrl, missionPlace, MIS_NAME } from './meta/operations.js';
import { setupWarMap } from './ui/warMap.js';
import { setupWarNews, pc } from './ui/warNews.js';
import { WarNet } from './meta/warNet.js';
import { setupKit } from './ui/kitUI.js';
import { setupTips } from './ui/tip.js';
import { setupGearUI } from './ui/gearUI.js';
import { setupEconomyUI, curChip } from './ui/economyUI.js';
import { OPERATORS, opById, applyOperatorArms, operatorStats } from './meta/operators.js';
import { createOperatorStage } from './ui/operatorStage.js';
import { setupAccountUI, insignia, lvLine } from './ui/accountUI.js';
import { Tutorial, tutScreen, tutDone, setTutDone } from './modes/tutorial.js';
import { RaidCourse, raidSteps, TUT_AT as TUT_ATR } from './modes/tutRaid.js';
import { AfterAction } from './ui/afterAction.js';
import { BigMap } from './ui/bigMap.js';
import { BlackTideIntro } from './campaign/intro.js';
import { Avatars } from './net/avatars.js';
import { loadOperator, operatorNow, preloadOperator } from './enemies/operatorModel.js';
import { CoopFx } from './net/coopFx.js';
import { setupCoop } from './net/coopUI.js';
import { earlyRoom, myName } from './net/early.js';
import { CoopRaid } from './net/coopRaid.js';
import { CoopStrike, withSeed } from './net/coopStrike.js';
import { RaidPlan, showRaidResult, opName, ARMOR_KIT, fmtT } from './ui/raidPlan.js';

export const VERSION = '0.68.4';
window.__cfVersion = VERSION;
const _lv = new THREE.Vector3();
const ZLOD = { high: [7, 16, 34], medium: [5, 12, 26], low: [4, 9, 20] };   // 좀비를 단순한 모델로 바꾸는 거리(m, 화질별)
const STEP = 1 / 60;
const FLOOR = 0.7;   // 자동 해상도 최저 배율 (v0.7.33: 아이패드판 0.5 → 화면이 뭉개져 알아볼 수 없어서 올림)
const NOAUTO = new URLSearchParams(location.search).has('noauto');   // 시험용: 자동 화질 낮춤 끔
function dropArray() { this.array = null; }   // onUpload 콜백: GPU에 올린 뒤 CPU 사본 버림
const MAPID = new URLSearchParams(location.search).get('map');
const CAMP = MAPID === 'campaign';   // 캠페인 맵 (넓은 항구)
const SHIPMAP = MAPID === 'ship';    // 임무 2 화물선 맵 (기본 항구 + 올라갈 수 있는 화물선)
const ZONE = MAPID === 'zone';       // 격리구역 7지구 (강습 작전 ② 좀비 전용: 넓은 폐허 들판)
const TUTC = ZONE && new URLSearchParams(location.search).get('camp') === '1';   // 훈련소 맵 (기본 훈련 전용 · world/zone/camp.js)
const STORY = ZONE && !TUTC ? new URLSearchParams(location.search).get('story') : null;   // 캠페인 이야기 맵 (p1: 프롤로그 '잔향의 항로' · world/zone/outpost.js)
if (STORY) holdSetting('operator', STORY === 'p2' ? 'heavy' : 'base');   // 이야기의 주인공 (저장된 내 대원은 그대로)
const FIXZ = TUTC || !!STORY;        // 들판 엔진을 쓰지만 좀비 작전이 아닌 고정 맵
const RAID = MAPID === 'raid';       // 급습 작전 실내 맵 (rm = 어느 건물인지: world/raidMaps.js)
const RMAP = RAID ? raidMapById(new URLSearchParams(location.search).get('rm') || getRaidMap()).id : null;
if (RMAP) setRaidMap(RMAP);   // 주소로 들어온 맵을 고른 맵으로 (로비 표시 · 다시하기와 맞춤)
const RMP = RAID && RMAP !== 'train' && new URLSearchParams(location.search).get('mp') === '1';   // 멀티용 급습 건물: 기기와 상관없이 같은 사람 수
const MPMAP = ZONE && new URLSearchParams(location.search).get('mp') === '1';   // 멀티용 격리구역: 기기와 상관없이 같은 맵
const CAMPUI = CAMP || SHIPMAP;      // 캠페인 로비·임무 진행을 쓰는 맵
const TRAIN = RMAP === 'train';     // 급습 튜토리얼 건물
const CHAP = CAMPUI && MISSIONS.find(m => m.chapter && m.id === new URLSearchParams(location.search).get('go')) || null;   // 이야기 장으로 바로 들어온 본편 임무 (로비 없이 시작 화면만)
const BASEMAP = !CAMPUI && !ZONE && !RAID;   // 기본 항구 (사격장 · 기본 훈련)
const $ = id => document.getElementById(id);
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
const mark = (s) => window.__diag?.add('단계', s);
// 그림·텍스처 파일 내려받기 추적 (THREE 기본 로더 전부) → 다 받은 뒤에만 게임 시작
const netLoads = { n: 0, done: 0, wait: [] };
THREE.DefaultLoadingManager.onStart = (u, l, t) => { netLoads.n = t; netLoads.done = l; };
THREE.DefaultLoadingManager.onProgress = (u, l, t) => { netLoads.n = t; netLoads.done = l; };
THREE.DefaultLoadingManager.onLoad = () => { netLoads.done = netLoads.n; netLoads.wait.splice(0).forEach(f => f()); };
const loadsIdle = () => netLoads.done >= netLoads.n ? Promise.resolve() : new Promise(r => netLoads.wait.push(r));
const account = new Account();   // 계정 · 경험치 (로딩과 함께 로그인 상태 확인)
const eco = new Economy(account);   // 재화 · 매일 미션 · 패스 · 해금 (account.prog.eco)
stratLoadout.owns = (k) => eco.ownsStrat(k);
account.ready = account.init().catch(e => console.warn(e));
const war = new WarNet(account);   // 해방 전쟁: 모든 대원이 함께 쓰는 전선 (서버 문서 하나)
war.onSent = (c) => { if (c.mo) eco.joinOrder(c.mo); };
account.ready.then(() => war.sync(true));
const loadStep = async (p, text) => { mark(text); $('loadFill').style.width = p * 100 + '%'; $('loadText').textContent = text; await nextFrame(); };

// 캠페인 잠금: 로비의 CAMPAIGN 과 캠페인 주소(이야기 맵 · 항구 맵)로 바로 들어올 때 암호 코드를 물어봄
const askCamp = () => campOpen() ? Promise.resolve(true) : askCode({ title: '캠페인 잠금', text: '지금 다듬는 중입니다<br>암호 코드 4자리를 입력하세요', check: enterCamp });

async function boot() {
  if ((STORY || CAMPUI) && !campOpen()) {   // 맵을 받기 전에 먼저 물어보고, 취소하면 로비로
    $('loadText').textContent = '캠페인 잠금';
    if (!await askCamp()) { location.replace(location.pathname); return; }
  }
  await earlyRoom({ name: myName(account.nick), op: opById(settings.operator).id, ver: VERSION });   // 방 주소로 열렸으면 맵을 불러오기 전에 먼저 접속 (맵이 다르면 여기서 바로 맞는 맵으로)
  await loadStep(0.1, '물리 엔진 준비 중…');
  await initPhysics();
  await loadStep(0.35, '그래픽 준비 중…');

  const canvas = $('game');
  // GPU 문맥을 잃으면(아이패드 백그라운드·메모리 부족) 다시 불러옴: 버린 CPU 사본은 되살릴 수 없으므로
  let ctxLost = false;
  //   v0.38: 갑자기 새로고침하지 않음 → 판을 저장하고 멈춘 뒤, PC 는 그 자리에서 그래픽만 되살리고(gfxBack) 휴대폰 · 아이패드는 다시 불러와 이어서 함
  let onLost = null, onBack = null, bootDone = false;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ctxLost = true; window.__diag?.lost(bootDone); if (onLost) onLost(); else if (!window.__diag) setTimeout(() => location.reload(), 300); });
  document.addEventListener('visibilitychange', () => { if (ctxLost && !bootDone && document.visibilityState === 'visible') location.reload(); });
  canvas.addEventListener('webglcontextrestored', () => { window.__diag?.add('그래픽 문맥 복구', bootDone ? '' : '로딩 중'); onBack?.(); });
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LITE && settings.quality !== 'low', powerPreference: 'high-performance' });   // 아이패드판: 화면 버퍼 MSAA 끔 (후처리 버퍼가 이미 MSAA → 1.5배 해상도에서 약 85MB 낭비, 튕김 원인)
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = settings.quality === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  let shadowTick = 99;
  renderer.autoClear = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(settings.fov, 1, 0.05, ZONE ? 1000 : 600);
  camera.rotation.order = 'YXZ';

  const physics = new Physics();
  await loadStep(0.5, '텍스처 만드는 중…');
  const M = createMaterials(renderer, settings.quality);
  const pbr = new PBRLibrary(renderer, { quality: settings.quality, slim: RAID });
  setupGunSkins({ touch: !!pbr.maxSize, anisotropy: pbr.aniso }); setupGloves({ touch: !!pbr.maxSize });
  const kit = createAssetKit(renderer, { textureSize: settings.quality === 'low' ? 256 : 512, pbr });
  if (!RAID) await loadSkins(kit, pbr);   // 맵 소품 실사 모델 (급습 실내는 자기 가구 세트를 씀)
  await loadStep(0.7, '도시 짓는 중…');
  mark('도시: 지형');
  const BUILT_DIFF = builtDiff(), SEED = mapSeed();   // 좀비 작전 맵: 임무마다 정해진 seed · 난이도별 무너짐 정도
  const CUR_MIS = ZONE && !FIXZ ? missionById(new URLSearchParams(location.search).get('mis'), BUILT_DIFF) : null;   // 작전 지도에서 고른 임무 (주소의 mis)
  // 환경: 임무를 고른 주의 환경 (숲 · 해안 · 설원 · 산악 · 사막 · 평원 · 늪지 · 도심). ?bio= 는 시험용
  const FRONT = STORY ? await import('./world/zone/outpost.js') : null;
  const BIO = TUTC ? BIOMES.desert : FRONT ? FRONT.outpostBio() : ZONE ? BIOMES[new URLSearchParams(location.search).get('bio')] || biomeOf(CUR_MIS ? STATES[CUR_MIS.st].e : 'city') : null;
  const WRECK = ZONE && !FIXZ && BUILT_DIFF >= 8; PARTS.on = WRECK;   // 보스가 나오는 난이도: 배경을 부술 수 있게 조각 목록을 적어 둠
  const zoneOpt = { seed: SEED, ruin: DIFFS[BUILT_DIFF].ruin, mp: MPMAP, bio: BIO, renderer, quality: settings.quality };
  const level = RAID ? await buildRaidLevel(scene, physics, M, kit, { seed: SEED, map: RMAP }) : TUTC ? await (await import('./world/zone/camp.js')).buildCamp(scene, physics, M, kit, { bio: BIO, renderer, quality: settings.quality }) : FRONT ? await FRONT.buildFront(scene, physics, M, kit, { bio: BIO, renderer, quality: settings.quality }) : ZONE ? await (await import('./world/zone/wild.js')).buildWild(scene, physics, M, kit, zoneOpt) : buildLevel(scene, physics, M, kit, { campaign: CAMP, ship: SHIPMAP });
  mark('도시: 조명');
  const light = FRONT ? await setupLighting(scene, settings.quality, renderer, 'outpost') : ZONE ? await setupBioLighting(scene, settings.quality, renderer, BIO) : await setupLighting(scene, settings.quality, renderer, null); if (ZONE) light.ground = level.ground;
  mark('도시: 밤');
  const night = FRONT ? new Night(scene, { lamps: level.lamps, quality: settings.quality, light, ground: level.ground, indoor: level.indoor, roofs: level.roofs, quayZ: -9999, thick: true }) : ZONE ? new Day(scene, { light, bio: BIO, terrain: level.terrain, quality: settings.quality }) : new Night(scene, { lamps: level.lamps, signs: level.signs, quality: settings.quality, light, ground: level.ground, indoor: level.campaign?.indoor || level.indoor, quayZ: -36 });
  if (RAID) night.lampOk = level.raid.lampOk; if (FRONT) { night.lampOk = level.lampOk; camera.far = 300; camera.updateProjectionMatrix(); }   // 짙은 안개 너머는 그리지 않음
  mark('도시: 항구');
  const harbor = ZONE || RAID ? { update() {} } : buildHarbor(scene, kit.lib, night, { cranes: CAMP ? [-10, 26, -118, 116] : [-10, 26], physics, bound: level.bound, yard: !CAMP, ship: !SHIPMAP, gap: SHIPMAP ? SHIP.quayGap : null });
  // 정적 배치: 같은 재질의 작은 배경 부품을 구역마다 한 메시로 (그리기 호출 감소) → 먼 구역 숨기기 목록도 다시
  mark('도시: 배치');
  const bt = batchStatic(scene, ZONE ? { cell: 64 } : undefined);
  PARTS.on = false; if (WRECK) { level.wreck = new Wreck({ scene, physics, level, ground: level.ground, keep: () => [] }); level.wreck.scan(); }
  if (CAMP) level.farCull = makeFarCull(scene);
  if (ZONE) level.farCull = makeFarCull(scene, { dist: BIO.id === 'city' ? (LITE ? 110 : 230) : LITE ? 170 : 320, top: LITE ? 5 : 3, rel: true });   // 넓은 폐허: 낮은 잔해만 멀리서 숨김 (건물 뼈대는 끝까지 보임)
  console.info(`정적 배치: 메시 ${bt.before}개 → ${bt.after}개`);
  // 터치 기기: 움직이지 않는 배경 기하는 GPU에 올린 뒤 CPU 사본을 버림 (아이패드 메모리 절반 가까이 절약)
  //   (예전엔 여기서 한 번 미리 그렸지만, 아이패드에서 셰이더 100여 개를 한꺼번에 만들다 멈춰서 뺌 → 첫 화면 때 올라감)
  //   v0.7.36: 묶인 정적 메시만이 아니라 지금 장면의 모든 배경 메시(배·항구·밤 조명·소품)로 넓힘 — 병사·총·효과는 아직 없음.
  //   실행 중에 정점을 고치는 기하(동적 사용)·keepCpu 표시는 제외
  if (device.isTouch) scene.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh || o.userData.keepCpu || !o.geometry) return;
    const at = [...Object.values(o.geometry.attributes), o.geometry.userData.parts ? null : o.geometry.index].filter(Boolean);   // 부술 수 있는 배경: 색인은 남겨 둠
    if (at.some(a => a.usage !== THREE.StaticDrawUsage || a.isInterleavedBufferAttribute)) return;
    const g = o.geometry;   // 화면 밖 거르기·그림자에 쓰는 경계는 배열을 버리기 전에 미리 계산
    if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox();
    if (o.isInstancedMesh) { o.computeBoundingSphere(); o.computeBoundingBox(); }
    for (const a of at) a.onUpload(dropArray);
  });
  await loadStep(0.85, '병력 배치 중…');

  const player = new Player(physics, level.spawn);
  // ?uniform: 적 병사에 사진 장비 입히기 (시험 중)
  mark('병사 모델');
  // 격리구역(좀비) 맵에는 병사가 나오지 않음 → 병사 모델 6벌을 불러오지 않음 (휴대폰 메모리 약 100MB 절약 · 로딩도 빨라짐)
  // 이야기 맵: 적도 아군과 같은 실사 모델 (campaign/foes.js). 못 받으면 예전 병사로
  const storyTpl = STORY ? await loadSoldierTemplate(kit, pbr, { variant: 'civ', build: 'athletic' }) : null, foeM = STORY ? await import('./campaign/foes.js') : null, foeSet = STORY ? await foeM.foeSet(storyTpl, LITE).catch(e => { console.warn('적 모델', e); return null; }) : null;
  const soldierSet = foeSet || (ZONE && !STORY) ? foeSet || { byBuild: {}, looks: null, rifle: null, goreReady: null } : await loadSoldierSet(kit, pbr, { uniform: !new URLSearchParams(location.search).has('classic'), atlasSize: settings.quality === 'high' || (settings.quality === 'medium' && !LITE) ? 2048 : 1024, lodDist: settings.quality === 'high' ? [6, 16] : settings.quality === 'medium' ? [5, 13] : RAID && LITE ? [3.5, 8] : [4, 10], gore: !LITE, builds: RAID ? (level.raid.cfg.folk === 'arab' ? ['athletic'] : ['athletic', 'broad']) : LITE ? ['athletic', 'broad'] : null });   // 체형 4가지 × 병사별 인종·얼굴·키·장비;
  const plainN = RAID ? level.raid.cfg.plain ?? Math.min(LITE || RMP ? 5 : 6, Math.ceil(level.dummySpots.length * 0.6)) : 0;   // 급습: 용의자 열에 여섯쯤은 사복 (나머지는 무장 조직원 차림)
  const ARAB = RAID && level.raid.cfg.folk === 'arab';   // 중동 맵: 용의자 · 민간인 모두 아랍인
  const dummies = new Soldiers(scene, soldierSet, (ZONE && !STORY) || ARAB ? [] : plainN ? level.dummySpots.slice(plainN) : level.dummySpots, { physics, effects: null });
  if (foeSet) foeM.masks(dummies.list);
  if (RAID && level.raid.zones) dummies.unseen = (p) => !level.raid.visAt(p);   // 큰 급습 맵: 안 보이는 사람은 덜 자주 계산
  // 급습: 민간인 · 인질 (헬멧 · 장비 없는 맨얼굴 모델, 체형 2가지)
  let civs = [], kids = [];
  if (RAID) {
    mark('민간인 모델');
    // 실사 사람 모델 (사진 질감 그물을 병사 뼈대에 맞춰 굳힘) — 못 불러오면 예전 만든 몸으로
    const civTpl = await loadSoldierTemplate(kit, pbr, { variant: 'civ', build: 'athletic' }), looks = civLooks(1 + (level.raid.cfg.people?.civ[1] ?? 4), SEED, level.raid.cfg.folk),
      sLooks = ARAB ? arabFoes(level.dummySpots.length, SEED, plainN, vestFrom(soldierSet.byBuild.athletic, civTpl, LITE ? 2 : 1)) : susLooks(plainN, SEED, looks, Math.max(5, 12 - looks.length));
    await Promise.all([...looks, ...sLooks].map(lk => loadPerson(lk.person).then(per => { lk.person = fitPerson(per, civTpl); }).catch(e => { console.warn('person', lk.person, e); lk.person = null; lk.build = 'athletic'; })));
    civs = looks.map((lk, i) => new Soldier(scene, civTpl, { p: [0, -60, 0], yaw: 0 }, 20 + i, { physics, effects: null, look: lk }));
    civs.forEach((d, i) => { d.woman = !!(looks[i].woman && looks[i].person); });   // 목소리
    // 어린이 (학교): 키는 모델의 실제 키 그대로 (병사 뼈대에 맞춰 키운 만큼 되돌림). 모델을 못 받으면 두지 않음
    const kl = kidLooks(level.raid.cfg.people?.kids?.[1] ?? 0, SEED);
    await Promise.all(kl.map(lk => loadPerson(lk.person).then(per => { lk.h = per.J.Neck.y / civTpl.P.Neck.y * lk.hk; lk.person = fitPerson(per, civTpl); }).catch(e => { console.warn('person', lk.person, e); lk.person = null; })));
    kids = kl.filter(lk => lk.person).map((lk, i) => new Soldier(scene, civTpl, { p: [0, -60, 0], yaw: 0 }, 60 + i, { physics, effects: null, look: lk }));
    // 사복 용의자: 민간인과 같은 사람 모델에 총만 듦
    const plain = sLooks.map((lk, i) => new Soldier(scene, civTpl, level.dummySpots[i], 40 + i, { physics, effects: null, look: lk }));
    plain.forEach((d, i) => { d.woman = !!(sLooks[i].woman && sLooks[i].person); });
    dummies.addMore(plain); dummies.addMore(civs); dummies.addMore(kids); dummies.noDots = true;
  }
  // 피격 파손 셰이더를 미리 만들어 둠 (첫 피격 때 멈칫하지 않게)
  soldierSet.goreReady?.then(() => setTimeout(() => dummies.list.find(d => d.gore?.ready)?.gore.prewarm(renderer, camera, scene), 1500));
  // 플레이어 대원 (타이틀 화면용, 플레이어 참고 시트: 어두운 멀티캠 + 검은 장비)
  mark('대원 모델');
  preloadOperator(settings.operator);
  const operatorTpl = await loadSoldierTemplate(kit, pbr, { variant: 'player' });
  await Promise.race([loadOperator(settings.operator, operatorTpl).catch(e => console.warn('operator body', e)), new Promise(r => setTimeout(r, 4000))]);   // 고른 대원의 몸 (늦으면 기본 병사로 시작하고 받는 대로 바꿈)
  const ownTpl = () => operatorNow(settings.operator) || operatorTpl;
  const OP = ZONE ? { x: 3, z: 30 } : level.campaign?.bt ? { x: level.campaign.bt.BT.rib.x + 3.4, z: -33.4 } : { x: 1.2, z: 35 };   // 캠페인 맵: 서쪽 외곽 부두, 계류된 고무보트 옆
  OP.y = level.terrain ? level.ground(OP.x, OP.z) : 0;
  let operator = null;
  const setOperator = (t) => {   // 로비에 서 있는 대원: 고른 사람으로
    if (operator?.tpl === t) return; const o = operator;
    operator = new Soldier(scene, t, { p: [OP.x, OP.y, OP.z], yaw: Math.PI }, 3); operator.ring.visible = false; operator.hitMeshes.length = 0; operator.lodEye = camera.position;
    if (o) { operator.root.visible = o.root.visible; o.mixer.stopAllAction(); scene.remove(o.root); o.model.traverse(m => { if (m.isSkinnedMesh) m.skeleton.dispose(); }); }
  };
  setOperator(ownTpl());
  const avatars = new Avatars(scene, operatorTpl, physics);   // 멀티: 동료 대원 (같은 플레이어 모델)
  if (STORY) { BLOOD.rough = 0.5; BLOOD.env = 0.3; }
  const effects = new Effects(scene, kit.vfx.textures); effects.view = camera;
  effects.physics = physics;
  // 상처 자국 셰이더 미리 만들기용 (안 보이는 견본 1개 — 첫 총상 때 멈칫 방지)
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), growMaterial(bloodMaterial('entry0'))); w.visible = false; w.receiveShadow = true; scene.add(w); }
  for (const d of dummies.list) d.effects = effects;
  const audio = new Audio(); if (RAID) { audio.room(0.32); WEAPONS.flash.count = WEAPONS.flash.max = 3; }   // 급습: 실내 울림 · 섬광탄 3개
  const grenades = new Grenades(scene, physics, effects, audio);
  const projectiles = new Projectiles(scene, physics, effects, audio);
  const aim = new Aim(physics);
  const input = new Input(canvas);
  const hud = new Hud(level);
  // 전체 지도: 목표 · 탈출 · 적 출현 지역(뭉뚱그린 붉은 원) · 나
  const bigMap = new BigMap({ level });
  bigMap.info = () => {
    const I = { eye: camera.position, yaw: player.yaw };
    if (strike.active && gameMode === 'pve') {
      // 부가 목표는 알려진(발견한) 곳만
      I.sites = strike.sites.filter(st => st.side ? st.known : st.seen !== false).map(st => ({ title: (st.pre ? '선행 · ' : st.final ? '최종 · ' : '') + st.title, x: st.at[0], z: st.at[2], done: st.done, side: !!st.side }));
      if (strike.exfil) I.exfil = { x: strike.exfil.x, z: strike.exfil.z, on: strike.phase === 'exfil' };
      I.zones = (strike.zones || []).filter(z => !z.site.side || z.site.known).map(z => ({ ...z, hot: !z.site.done }));
      if (strike.planning && planPick) I.pick = planPick;
      I.grid = ZONE ? null : strike.cfg.grid;   // 격리구역은 바탕 그림에 이미 구역 이름이 있음
      I.outposts = (strike.outposts || []).filter(o => o.known).map(o => ({ x: o.at[0], z: o.at[2], size: o.size, done: o.cleared, title: o.title }));
      I.pois = (strike.pois || []).filter(P => P.known).map(P => ({ x: P.at.x, z: P.at.z, done: P.opened }));
    }
    return I;
  };
  const stats = { shots: 0, hits: 0, kills: 0, heads: 0 };
  const ctx = { scene, physics, effects, audio, dummies, grenades, hud, player, camera, input, aim, stats, onExplode: null, raidGear: RAID };
  const weapons = new Weapons(kit, ctx);
  let opFx = operatorStats(settings.operator);
  applyOperatorArms(settings.operator).catch((e) => console.warn('operator arms', e));   // 1인칭 팔: 고른 대원 모습
  weapons.vmScene.environment = light.env;
  ctx.onExplode = (type, pos) => explode(type, pos);
  // 폭발탄 (폭발 DMR · 폭파 권총 · 소이 권총): delay 초 뒤 그 자리에서 (맞은 적이 있으면 그 몸을 따라)
  const booms = [];
  ctx.boom = (type, pos, o = {}) => {
    if (!o.delay) { explode(type, pos, { dummy: o.dummy, dir: o.dir, vehicle: o.vehicle }); return; }
    booms.push({ type, p: pos.clone(), t: o.delay, dummy: o.dummy || null, off: o.dummy ? pos.clone().sub(o.dummy.root.position) : null, dir: o.dir });
    effects.emit(pos, { tex: 'spark', life: 0.12, size: [0.15, 0.05], additive: true, color: 0xffa040 });
  };
  const updateBooms = ctx.updateBooms = (dt) => {
    for (let i = booms.length - 1; i >= 0; i--) {
      const B = booms[i];
      if (B.dummy && (B.dummy.alive || B.dummy.ragdoll)) B.p.copy(B.dummy.root.position).add(B.off);
      if ((B.t -= dt) > 0) continue;
      booms.splice(i, 1); explode(B.type, B.p, { dummy: B.dummy?.alive ? B.dummy : null, dir: B.dir });
    }
  };
  // 유탄 · 로켓 쏘기: 멀티면 동료 화면에도 같은 탄이 날아감 (모양만)
  const launchP = (type, origin, vel, guide) => { projectiles.launch(type, origin, vel, undefined, guide); cfx.launch(type, origin, vel, guide); };
  ctx.launch = launchP; ctx.projectiles = projectiles;
  // 멀티 M3a: 동료 행동 연출 (사격 · 투척 · 폭발)
  let igNow = false;
  const cfx = new CoopFx({ net: () => coop?.net, ig: () => igNow, avatars, effects, audio, camera, projectiles, grenades, fire: weapons.fire,
    quiet: (key) => raid.on && !!weapons.gear.def('rifle') && (key === 'rifle' || key === 'pistol'),
    explode: (t, p, i) => explode(t, p, i), onBoom: (t, p) => { strike.netBoom?.(t, p); if (t === 'flash' && cr.host) stunBy(p); } });
  ctx.onShotFx = (key, ends, dir) => cfx.shot(key, ends, dir);
  ctx.onThrowFx = (key, o, v, fuse) => cfx.thrown(key, o, v, fuse);
  mark('후처리');
  const post = new Post(renderer, scene, camera, weapons.vmScene, weapons.vmCam); ctx.lens = () => post.lens;
  post.aoFar = 45;   // 이보다 먼 물체의 접촉 그림자는 눈에 안 보임 → 계산에서 뺌
  if (ZONE) { post.dayGrade = BIO.grade || {}; post.applyDay(); }
  // ───── 교전 모드: 적 AI ─────
  let gameMode = 'range';
  const hearR = () => (DIFFICULTY[settings.difficulty] || DIFFICULTY.normal).hear;
  dummies.setupAI({
    physics, player, camera, effects, audio, hud, grenades, flashTex: kit.vfx.textures.flash,
    onPlayerHit: (dmg, from, kind, round) => { if (!(story?.shield > 0)) playerHit(dmg, from, kind, round); },   // shield: 이야기 연출로 못 움직이는 동안
  });
  for (const c of [...civs, ...kids]) c.brain = null;   // 민간인: AI 두뇌 없음 (raidPeople 이 조종)
  function playerHit(dmg, from, kind, round) {   // round: 용의자가 쓴 무기 (급습 방패가 막는지)
    if (player.dead || player.downed || (state !== 'playing' && !(cr.on && state === 'paused')) || strike.boarded) return;   // 같이 하는 급습은 멈춰 있어도 다침
    if (round && raid.on) { dmg *= raid.guard(from, round); if (dmg <= 0) return; dmg = injuries.hit(from, dmg, round); }
    pveh.hitFrom = from; player.damage(dmg, performance.now(), kind); pveh.hitFrom = null; player.lastCause = 'enemy';
    const e = camera.position;
    hud.damage(Math.atan2(-(from.x - e.x), -(from.z - e.z)), dmg);
    // 경직: 맞으면 조준선이 튐 (레이스 절반 · 불워크 없음)
    const pk = opFx.punch, DEG = Math.PI / 180;
    if (pk > 0) { weapons.recoil += Math.min(2.2, 0.5 + dmg * 0.06) * DEG * pk; weapons.recoilYaw += (Math.random() - 0.5) * 2.4 * DEG * pk; }
    audio.hurt(); effects.shake = Math.max(effects.shake, 0.25 * pk);
  }
  // 총소리: 소총은 멀리까지 (들은 적은 교전), 소음 권총은 가까운 적만 '의심'. 소음 권총 탄착음도 바로 옆 적에게 들림
  ctx.onShot = (pos, quiet) => { cr.noise(pos, quiet || 0); shotNoise(pos, quiet); };
  const shotNoise = (pos, quiet) => { if (!quiet && gameMode === 'campaign') story?.battle.onShot(); if (quiet === 'mid') dummies.noise(pos, 13, 'quiet'); else if (quiet) dummies.noise(pos, 7, 'quiet'); else dummies.noise(pos, hearR()); zombies?.noise(pos, quiet ? 6 : 32); people?.heard(pos, quiet === 'mid' ? 9 : quiet ? 5 : 22); };
  ctx.onImpact = (pos) => { cr.noise(pos, 'imp'); dummies.noise(pos, 4.5, 'quiet'); };
  hud.onAlarm = (full) => audio.detect(full);
  // 사람이 맞거나 쓰러질 때: 신음 · 숨 끊어지는 소리 · 몸이 바닥에 닿는 소리 (soldier.js 가 부름)
  audio.listen(camera);
  voiceHook.fn = (d, k) => {
    if (d.avatar) return;
    const { dist, pan } = audio.at(d.root.position); d.voiceId ??= (Math.random() * 1000) | 0;
    const t = performance.now(); if (k === 'hurt' && t - (d.voiceT || 0) < 700) return; d.voiceT = t;
    if (d.woman) { if (k !== 'quiet') audio.scream(pan, true, dist + 2); } else if (k !== 'quiet') audio.pain(dist, pan, d.voiceId, k === 'dead');
    if (k !== 'hurt') audio.fall(dist, pan, 0.45 + Math.random() * 0.2);
  };
  if (CAMPUI || ZONE || RAID) dummies.setCampaign();   // 격리구역 · 급습(R1): 병사 없음
  // ───── 캠페인 임무 ─────
  const comms = new Comms(audio), objective = new ObjectiveHud(audio);
  comms.compass.hidden = true;
  const BTS = level.campaign?.bt || null;   // 블랙 타이드 세트 (캠페인 맵)
  const fx = makeFx();
  let story = null, storyDef = null;   // 캠페인 이야기 (campaign/story.js · prologue.js) — 이야기 맵에서만
  const mission = new Mission({ soldiers: dummies, player, weapons, hud, audio, camera, physics, level, stats, comms, objective, fx,
    onComplete: (res, best, prev) => { const end = () => missionDone(res, best, prev), c = story && missionDef.outro?.(story); if (c) playCine(c, end); else end(); }, onFail: (why) => missionFail(why) });
  let missionDef = null;
  if (STORY) {
    const [A, P] = await Promise.all([import('./campaign/story.js'), import('./campaign/prologue.js')]);
    story = new A.Story({ kit, scene, level, physics, ground: level.ground, rect: FRONT.RECT, player, camera, effects, audio, hud, weapons, grenades, foes: dummies, tpl: operatorTpl, civTpl: storyTpl, flashTex: kit.vfx.textures.flash, comms, objective, light, night, renderer, lite: LITE, phone: PHONE,
      setHud: (m) => setHud(m), playCine: (c, f) => playCine(c, f), voice: (s, k) => voiceHook.fn?.(s, k), loadOp: (id) => loadOperator(id, operatorTpl) });
    storyDef = P.STORY[STORY]({ level, lite: LITE, phone: PHONE, story }); mission.c.story = story; Object.assign(fx, storyDef.fx || {}); hud.allies = () => gameMode === 'campaign' ? story.battle.allies : [];
    comms.near = new Set(['레이스', ...storyDef.squad.flatMap(s => [s.name, s.full])]);
    mark('소대원 모델'); await story.dress(storyDef.squad); await storyDef.load?.(story);
  }
  // ───── 강습 작전 (PvE, 캠페인 맵) ─────
  const strike = new StrikeOps({ kit, soldiers: dummies, player, weapons, hud, audio, camera, physics, level, stats, effects, scene, comms, objective,
    explode: (t, p, i) => explode(t, p, i), launch: launchP, onEnd: (res) => pveEnd(res), onBossDown: () => { runK.citadel = (runK.citadel | 0) + 1; } });   // 보스: 분대 모두의 전과
  // ───── 급습 작전 (실내 근접 전술 · 이 맵에서만 문이 있음) ─────
  const people = RAID ? new RaidPeople({ level, physics, player, camera, hud, audio, dummies, civs, kids, effects, onFinish: () => raidFinish(), onBan: (by) => raidEnd('kid', by) }) : null;
  const raidPlan = RAID ? new RaidPlan({ level, audio }) : null;
  const raid = new Raid({ level, player, camera, physics, hud, audio, weapons, effects, scene, lite: LITE, people, onNoise: (p, r) => { dummies.noise(p, r, 'loud'); people?.heard(p, r); }, onLight: (on) => $('tLight').classList.toggle('lit', on) });
  // 급습: 맞은 부위에 부상 (팔 = 재장전 · 반동 / 다리 = 이동 · 점프), 주사기로 나음
  const injuries = new Injuries({ player, physics, weapons, hud }), injuryHud = new InjuryHud(injuries);
  // 급습 같이 하기 (net/coopRaid.js): 방장이 사람을 계산 · 문 · 외치기 · 수갑 · 쓰러짐을 맞춤
  const cr = new CoopRaid({ net: () => coop?.net, people, raid, level, dummies, player, camera, audio, effects, hud, avatars,
    live: () => cr.phase === 'run' && (state === 'playing' || state === 'paused'),
    hurtMe: (d, f, k, r) => playerHit(d, f, k, r), noise: (p, q) => { if (q === 'imp') dummies.noise(p, 4.5, 'quiet'); else shotNoise(p, q); },
    onLayout: (run) => raidBrief(run), onKits: () => raidPlan.crew(raidCrew()), onGo: () => { if (state === 'rplan') raidGo(raidPlan.kit, raidPt); },
    onFail: () => raidEnd('down'), onDone: (g) => people.doneFx(g), onResult: (m) => { coop.finished(); if (state === 'rplan' || state === 'loading') { raidPlan.close(); quit(); coop.open(); } else raidShow(m); },
    onSelf: (st) => raidSelf(st), onKill: (head, d) => { stats.kills++; if (head) stats.heads++; hud.kill(head, weapons.current); hud.hitmarker(true, head); audio.kill(head, camera.position.distanceTo(d.root.position)); } });
  player.onHeal = () => { if (injuries.any) { injuries.reset(); hud.toast('부상 치료', 1.2); } };
  { let t = 0; player.onReloadLock = () => { const n = performance.now(); if (n - t > 2600) hud.toast(`${WEAPONS[weapons.current].name} 재장전 중 — 중량 무기라 달리기 · 점프 · 다이빙 불가`, 1.6); t = n; }; }   // 계속 누르고 있으면 한 번만
  { let t = 0; player.onNoJump = () => { const n = performance.now(); if (n - t > 1500) { t = n; hud.toast(player.stims > 0 ? '다리 부상 — 점프 못 함 · 주사기로 치료' : '다리 부상 — 점프 못 함', 1.2); } }; }
  // ───── 좀비 (강습 작전 2번): 병사와 같은 표적 목록으로 총·폭발·불·조준 보조에 걸림 ─────
  const zombies = new Zombies({ ground: ZONE ? level.ground : null, scene, physics, player, camera, effects, audio, onPlayerHit: (dmg, from, kind) => playerHit(dmg, from, kind), onSlime: () => { if ((zombies.slimeSaid = (zombies.slimeSaid | 0) + 1) <= 3) hud.toast('점액을 밟음 — 움직임이 느려지고 달릴 수 없음', 1.8); } });
  dummies.setExtra(zombies); strike.c.zombies = zombies;
  const bossHud = level.wreck ? new BossHud() : null;
  if (level.wreck) Object.assign(level.wreck.o, { effects, audio, player, camera, hurt: (dmg, from) => playerHit(dmg, from, 'blast'), keep: () => strike.wreckKeep(), items: () => strike.items });
  // ───── 적 차량 (강습 작전 1번): 장갑차 · 전차 ─────
  const vehicles = new Vehicles({ scene, physics, effects, audio, player, camera, hud, stats, explode: (t, p) => explode(t, p), hurt: (dmg, from) => playerHit(dmg, from), inPlay: (x, z) => strike.cfg.inPlay(x, z) });
  strike.c.vehicles = vehicles; ctx.vehicles = vehicles;
  // ───── 내 차량 (Volume 2: 산업혁명): 공수 투하 → 타고 몰기 ─────
  const crewTpl = {};   // 차량에 앉은 대원 (처음 차량이 올 때 대원 · 자세마다 한 번 만듦)
  let riderS = null;   // 튕겨 나갈 때의 내 몸 (래그돌)
  const pveh = new PlayerVehicles({ lib: kit.lib, soil: (x, z) => soilAt(level, x, z), ground: () => level.terrain ? level.ground : null, scene, physics, camera, effects, audio, hud, comms, dummies, vehicles, player, weapons, playerGroups: PLAYER_GROUPS, figure: (pose = 'seat') => { const t = ownTpl(), k = pose + (t.op || ''), c = crewTpl[k] ??= seatedFigure(scene, t, pose), f = c.clone(); f.userData.hip = c.userData.hip; f.userData.eye = c.userData.eye; return f; },
    rider: () => { const t = ownTpl(); if (riderS && riderS.tpl !== t && riderS.alive) { scene.remove(riderS.root); riderS = null; } if (!riderS) { riderS = new Soldier(scene, t, { p: [0, -60, 0], yaw: 0 }, 17, { physics }); riderS.ring.visible = false; riderS.hitMeshes.length = 0; riderS.manual = true; riderS.noRifle = true; riderS.root.visible = false; } return riderS; },
    explode: (t, p) => explode(t, p), launch: launchP,
    onKill: () => { stats.kills++; hud.kill(false, 'ram'); audio.kill(); }, onShot: (pos) => ctx.onShot(pos, false), onShotFx: (...a) => cfx.shot(...a) });
  strike.c.pveh = pveh; pveh.net = strike; cfx.o.postMuzzle = (slot) => pveh.postMuzzle(slot); player.rideHit = (amt, kind) => pveh.riderHit(amt, kind);
  zombies.corpses = new CorpseField(scene, physics, { max: PHONE ? 80 : LITE ? 120 : 240 });   // 쓰러진 좀비: 저품질 정적 시체로 오래 남김
  if (CAMP || (ZONE && !STORY)) setTimeout(() => zombies.load(), ZONE ? 300 : 2500);
  // 격리구역: 멀리서 떠도는 수백 마리 (가까이 오면 진짜 좀비로)
  const farHorde = ZONE && !FIXZ ? new FarHorde(scene, { n: PHONE ? 150 : LITE ? 220 : 420, half: ZCFG.bound - 6, minZ: BIO.id === 'city' ? ZCFG.river + 8 : 6 - ZCFG.bound, ground: level.ground }) : null;
  const zCap = PHONE ? 32 : LITE ? 40 : 66;
  const promote = (x, z, yaw) => {
    if (zombies.alive() >= zCap || !zombies.ready('walker')) return false;
    const q = strike.okSpot(x, 0, z); if (!q) return false;
    const r = Math.random(); return !!zombies.spawn(r < 0.1 && zombies.ready('high') ? 'high' : r < 0.22 && zombies.ready('hunter') ? 'hunter' : 'walker', q, yaw);
  };   // 캠페인 맵: 좀비 모델을 미리 받아 둠 (2MB 남짓)
  $('version').textContent = `v${VERSION} 베타${PHONE ? ' · 휴대폰판' : LITE ? ' · 아이패드판' : ''}`;

  // ───── 설정 적용 ─────
  // 자동 화질 낮춤 단계 (해상도를 최저로 내려도 느릴 때): 1 = 후처리(빛 번짐·MSAA) 끔, 2 = 달빛 그림자도 끔
  let autoTier = 0, lastQ = settings.quality;
  const effQ = (what) => autoTier >= (what === 'post' ? 1 : 2) ? 'low' : settings.quality;
  const applySettings = () => {
    const q = settings.quality;
    if (q !== lastQ) { autoTier = 0; lastQ = q; }   // 직접 화질을 바꾸면 자동 단계는 처음부터
    light.apply(effQ('light'));
    dyn.scale = 1;
    const r = document.documentElement.style;
    r.setProperty('--bs', settings.buttonScale); r.setProperty('--bo', settings.buttonOpacity);
    $('joyBase').classList.toggle('floating', settings.joystick === 'floating');
    resize();
  };
  // 해상도: 품질별 최대치 × 자동 배율(프레임이 떨어지면 낮추고, 여유가 생기면 다시 올림)
  const dyn = { scale: 1, acc: 0, n: 0, cool: 0, slow: 0 };
  const basePixelRatio = () => {
    const q = settings.quality, dpr = window.devicePixelRatio || 1;
    const cap = PHONE ? (q === 'high' ? 1.5 : q === 'medium' ? 1.2 : 1) : q === 'low' ? 1 : q === 'medium' ? (LITE ? 1.35 : 1.5) : 2;   // 휴대폰판: 화면이 작아 낮게   // 보통: 화면 픽셀 1.5배 (아이패드판 1.35배: 1배는 흐리고 1.5배는 메모리 부족으로 튕김)
    return Math.min(dpr, cap);
  };
  const resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(Math.max(0.5, basePixelRatio() * dyn.scale));
    window.__cfScale = renderer.getPixelRatio().toFixed(2);
    renderer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    weapons.vmCam.aspect = w / h; weapons.vmCam.updateProjectionMatrix();
    post.setQuality(effQ('post'), w, h);
    night.setPixelScale(h * renderer.getPixelRatio());
  };
  addEventListener('resize', resize);
  onSettings(applySettings);
  applySettings();

  // ───── 상태 ─────
  let state = 'title';
  let uiMode = null;
  let wasLocked = false;
  let deadT = 0, interactCd = 0;
  const lockPointer = () => { if (lastPointer === 'touch' || lastPointer === 'pen') return; try {   // 손가락으로 하는 중에는 잠그지 않음: 잠기면 손가락 좌표가 멈춰 조이스틱 · 시점이 엉뚱하게 움직임
    const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    if (!locked && wasLocked && state === 'playing' && !bigMap.open && lastPointer !== 'touch') pause();
    wasLocked = locked;
  });
  canvas.addEventListener('pointerdown', e => { if (state === 'playing' && e.pointerType === 'mouse' && !input.locked) lockPointer(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'playing') pause(); });

  const MODE_LABEL = { range: '사격장 · 베타', pve: '세계 수호 · 병사 · 베타', pvez: '세계 수호 · 베타', raid: '현장 진압 · 베타', tut: '기본 훈련', coop: '합동 정찰 · 멀티 시험' };
  if (STORY) $('tSquad').hidden = false;
  const CAMP_LOCK = true;   // 예전 항구 임무 3개 잠금 (새 이야기에 맞게 고칠 때까지 · 이야기 자체는 아래 CHAPTERS)
  const startMission = (def, fromCp, pointerType, opts = {}) => {
    applyLoadout();
    if (strike.active) { strike.stop(); zombies.clear(); weapons.clearGear(); player.spawn = level.spawn; }
    gameMode = 'campaign'; missionDef = def;
    campUi(true);
    if (def.squad) { weapons.fixLoadout('rifle', 'pistol'); document.body.classList.add('story'); awarded = false; }
    mission.start(def, fromCp, opts.fromStep ?? null);
    hud.killLabel = '적 처치'; hud.scoreFn = null; hud.stealthMode = !def.squad;
    $('modeLabel').textContent = def.title;
    if (def.squad) { if (!opts.intro) play(pointerType); return; }
    if (opts.intro) return;   // 인트로 컷신이 이어서 조작을 넘겨줌
    play(pointerType);
    if (!fromCp && !opts.fromStep) setTimeout(() => { if (state === 'playing') hud.toast('C 두 번: 엎드려 포복 · F: 근접 공격 (뒤에서 치면 한 번에)', 5); }, 1200);
  };
  // 캠페인 맵 타이틀: 임무 선택 로비
  // 다른 맵의 임무를 고르면 그 맵으로 다시 불러옴 (go: 로비에서 그 임무를 골라 둠)
  const goMap = (m) => { const q = new URLSearchParams(location.search); q.set('map', m.map || 'campaign'); q.set('go', m.id); location.href = location.pathname + '?' + q; };
  const lobby = CAMPUI ? new CampaignLobby({ missions: MISSIONS, level, here: MAPID, load: loadCampaign, upcoming: [{ no: 3, title: '다음 작전' }], sel: new URLSearchParams(location.search).get('go'),
    onStart: (m, cp, pt, act) => CAMP_LOCK && m !== CHAP ? campLocked() : (m.map || 'campaign') !== MAPID ? goMap(m) : m.id === 'bt' && cp == null && !act && cine ? runIntro(pt) : startMission(m, cp, pt, { fromStep: act || null }),
    onOther: () => { location.href = location.pathname; }, onSelect: () => lobbyPanel?.() }) : null;
  const buildCampMenu = () => lobby?.render();
  let lobbyPanel = null, ecoUI = null, hangar = null, prep = null;   // 로비 아래 '시작' 줄 글 갱신 (아래 로비 블록에서 정함)
  if (CAMPUI) buildCampMenu();

  // ───── 블랙 타이드 인트로 컷신 (INTRO_CUTSCENE → GAMEPLAY): intro.js ─────
  //   임무를 먼저 시작해 두고(병력 배치 · 플레이어는 엄폐물 옆), 컷신이 끝나면 그 자리에서 바로 조작
  const INTRO_KEY = 'cityfront.intro.bt1';
  // 캠페인 잠시 막음 (개편 중): 목록은 보이지만 출격 불가
  function campLocked() { audio.hudBlip?.(0); hud.toast('캠페인은 개편 중입니다', 2.6); const c = $('clCur'); c.innerHTML = '<b>캠페인 개편 중</b>  |  지금은 OPERATIONS 의 세계 수호를 플레이하세요'; c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); }
  if (CAMP_LOCK) $('clList').hidden = $('clBrief').hidden = true;
  let lastPointer = null;
  addEventListener('pointerdown', (e) => { if (e.pointerType) lastPointer = e.pointerType; if (e.pointerType === 'touch' && document.pointerLockElement) document.exitPointerLock(); }, true);   // 트랙패드로 하다가 손가락을 대면 잠금을 풂
  const setHud = (m) => { const h = $('hud'); h.hidden = false; h.classList.toggle('cine', m === 'cine'); if (m === 'boot') h.classList.add('boot'); };
  const cine = BTS ? new BlackTideIntro({ scene, camera, player, weapons, audio, comms, mission, bt: BTS, operator, setHud, onEnd: () => endIntro() }) : null;
  let intro = null;
  function runIntro(pointerType) {
    if (!cine) return startMission(MISSIONS[0], null, pointerType);
    try { localStorage.setItem(INTRO_KEY, '1'); } catch (e) {}
    audio.init(); tryFull();
    menu.hideAll(); $('clickHint').hidden = true;
    startMission(MISSIONS[0], null, pointerType, { intro: true });
    state = 'intro'; input.active = false; intro = true;
    if (pointerType === 'mouse') lockPointer();
    cine.start();
  }
  function endIntro() {
    intro = null;
    $('hud').classList.remove('cine');
    play(document.pointerLockElement ? 'mouse' : null);
  }
  // 이야기 컷신 (cutscene.js): 게임 도중에도 이어서 틀 수 있음. 끝나면 그 자리에서 다시 조작
  function playCine(c, onEnd) {
    if (!c) { onEnd?.(); return; }
    state = 'intro'; input.active = false; input.releaseTouches(); grenades.hidePreview(); menu.hideAll(); $('clickHint').hidden = true; bigMap.open && mapShow(false);
    story.cut.play(c, (skipped) => { $('hud').classList.remove('cine'); if (!c.keep) play(document.pointerLockElement ? 'mouse' : null); onEnd?.(skipped); });
  }
  // 이야기 맵의 첫 화면: 제목 · 이어서 하기 · 처음부터 (주소의 pt = 로비에서 누른 방식)
  const storyAsk = () => {
    menu.hideAll(); $('hud').hidden = true; operator.root.visible = false; state = 'result'; input.active = false; tutAsk = true;
    const D = storyDef, v = D.view || [0, 2, 0, 0, 0]; camera.position.set(v[0], v[1], v[2]); camera.rotation.set(v[4], v[3], 0, 'YXZ'); camera.updateMatrixWorld();
    const sv = loadCampaign()[D.id], cont = sv?.cp ? sv : null, go = (cp, p) => storyGo(cp, p === 'touch' || p === 'pen' ? 'touch' : 'mouse');
    tutScreen({ tag: `${D.sub} · ${D.place}`, title: D.title, text: D.desc, btns: [...(cont ? [{ t: '이어서 하기', primary: true, go: (p) => go(true, p) }] : []), { t: cont ? '처음부터' : '시작', primary: !cont, go: (p) => go(false, p) }, { t: '로비로', go: () => { location.href = location.pathname; } }] });
  };
  // 본편 임무 시작 화면 (항구 맵): 로비 대신 제목 · 설명 · 시작
  const chapAsk = () => {
    menu.hideAll(); $('hud').hidden = true; operator.root.visible = false; state = 'result'; input.active = false; tutAsk = true;
    const D = CHAP, sv = loadCampaign()[D.id], cont = sv?.cp ? sv : null, go = (cp, p) => { const pt = p === 'touch' || p === 'pen' ? 'touch' : 'mouse'; audio.init(); tryFull(); menu.hideAll(); tutAsk = false; if (cp == null && cine) runIntro(pt); else { if (pt === 'mouse') lockPointer(); startMission(D, cp, pt); } };
    tutScreen({ tag: `${D.chapter} · ${D.place}`, title: D.title, text: D.brief, btns: [...(cont ? [{ t: '이어서 하기', primary: true, go: (p) => go(cont.cp, p) }] : []), { t: cont ? '처음부터' : '시작', primary: !cont, go: (p) => go(null, p) }, { t: '로비로', go: () => { location.href = location.pathname; } }] });
  };
  const storyGo = (cp, pt) => {
    audio.init(); tryFull(); if (pt === 'mouse') lockPointer(); menu.hideAll(); tutAsk = false; operator.root.visible = false;
    physics.world.step();   // 아직 한 번도 안 돌았으면 바닥 광선이 빗나감 (길찾기 격자가 막힌 것으로 앎)
    const c = !cp && storyDef.intro?.(story); startMission(storyDef, cp ? true : null, pt, { intro: !!c }); if (c) playCine(c, () => {});
  };
  // 컷신 중: 입력 잠금, 세계(병사·물리)는 계속 돌아감. 적은 플레이어를 못 봄 (player.cine)
  function cineFrame(dt) {
    input.consumeLook(); const C = story?.cut.on ? story.cut : cine;
    C.update(dt); if (state !== 'intro') return;
    acc += dt; let n = 0;
    while (acc >= STEP && n < 5) { player.fixedUpdate(STEP, { move: { x: 0, y: 0 }, sprint: false, ads: false }); physics.world.step(); dummies.afterStep(); story?.battle.afterStep(); acc -= STEP; n++; }
    if (n === 5) acc = 0;
    physics.sync();
    if (C.fp) weapons.update(dt, { fire: false, ads: false, sprinting: false, autoFire: false });
    dummies.update(dt, player.position(), acc / STEP); story?.update(dt, acc / STEP); updateBooms(dt);
    comms.update(dt, { yaw: player.yaw, eye: camera.position, target: mission.target() });
    objective.update(dt, camera.position);
    if ($('hud').classList.contains('boot')) hud.update(dt, { player, weapons, stats, prompt: null, aim, yaw: player.yaw, dummies, eye: camera.position });
    effects.update(dt);
    light.sky.position.copy(camera.position);
  }
  // 임무 실패 (제한 시간 등): 전사 화면과 같은 창으로 체크포인트 재시작
  const missionFail = (why) => {
    if (state !== 'playing') return;
    $('deadTitle').textContent = '임무 실패';
    $('deadText').textContent = `${why} 마지막 체크포인트에서 다시 시작할 수 있습니다.`;
    $('deadNote').hidden = true; $('deadBtns').hidden = false; $('btnRetry').textContent = '체크포인트에서 다시';
    if (document.pointerLockElement) document.exitPointerLock();
    comms.stopTimer(); fx.env({ alarm: comms.alarm });
    state = 'dead'; deadT = 0; input.active = false; input.releaseTouches(); menu.show('dead'); grenades.hidePreview(); $('clickHint').hidden = true;
  };
  // 캠페인 전용 HUD (나침반 · 무전 · 목표 자리)
  function campUi(on) {
    document.body.classList.toggle('camp', on); comms.compass.hidden = !on;
    if (!on) { comms.clearRadio(); comms.stopTimer(); comms.setAlarm(false); objective.reset(); }
  }
  // 임무 연출 (missions.js 의 fx 이름 → 여기). 체크포인트 재시작 땐 env 로 상태를 맞춤
  function makeFx() {
    const S = { lift: null, bomb: -1, launch: false, under: false };
    const baseSun = light.sun.intensity, baseHemi = light.hemi.intensity;
    const tmpV = new THREE.Vector3();
    const F = {
      env(e = {}) {
        S.lift = null; S.bomb = -1; S.launch = false; S.under = !!e.under;
        audio.siren?.(!!e.alarm);
        if (!S.under) { light.sun.intensity = baseSun; light.hemi.intensity = baseHemi; }
        if (!BTS) return;
        BTS.setAlarm(!!e.alarm); BTS.gates(false); BTS.openHatch(false); if (BTS.exfilGlow) BTS.exfilGlow.visible = false;
        BTS.setScreen('CHARON-7 · STANDBY', 'SILO 02 · LAUNCH CONTROL', false);
      },
      alarmOn() { mission.alertAll(80); audio.siren?.(true); },
      liftDown() { S.lift = { t: 0, dy: BTS.BT.UG }; player.locked = 4.2; },
      liftUp() { S.lift = { t: 0, dy: -BTS.BT.UG }; player.locked = 4.2; },
      launchSeq() { S.launch = true; BTS?.openHatch(true); audio.siren?.(true); },
      launchAbort() { S.launch = false; BTS?.openHatch(false); BTS?.setScreen('LAUNCH ABORTED', 'CHARON-7 · SAFE', false); },
      bombard() { S.bomb = 1.5; },
      exfilGlow() { if (BTS) BTS.exfilGlow.visible = true; },
      update(dt) {
        if (S.under) { light.sun.intensity = 0; light.hemi.intensity = baseHemi * 0.3; }
        const L = S.lift;
        if (L && BTS) {
          L.t += dt;
          if (L.t < 0.6) { const p = player.position(), c = BTS.BT.lift, k = Math.min(1, dt * 7); player.teleport((c.x - p.x) * k, 0, (c.z - p.z) * k); }
          if (!L.closed && L.t > 0.5) { L.closed = true; BTS.gates(true); audio.lift?.(3.2); }
          if (L.t > 0.7 && L.t < 3.5) effects.shake = Math.max(effects.shake, 0.06);
          if (L.t > 0.6 && L.t < 2.4) { let d = 0 - player.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); player.yaw += d * Math.min(1, dt * 3); }   // 문(남쪽)을 보게
          if (!L.moved && L.t > 1.9) {
            L.moved = true; player.teleport(0, L.dy, 0); S.under = L.dy < 0;
            if (!S.under) { light.sun.intensity = baseSun; light.hemi.intensity = baseHemi; }
          }
          if (L.t > 3.9) { BTS.gates(false); S.lift = null; audio.pickup?.(); }
        }
        if (S.launch && BTS && comms.timer) {
          const left = Math.max(0, Math.ceil(comms.timer.left));
          BTS.setScreen(`T-${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`, 'CHARON-7 · LAUNCH SEQUENCE', true);
        }
        // 탈출 중 해상 폭격: 플레이어 주변 15~45m 에 포탄 (피해 없음, 화면 흔들림)
        if (S.bomb >= 0 && !S.under) {
          S.bomb -= dt;
          if (S.bomb <= 0) {
            const p = player.position(), a = Math.random() * Math.PI * 2, r = 15 + Math.random() * 30;
            const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
            tmpV.set(x, z < -36.5 ? -1.6 : 0.05, z);
            const d = tmpV.distanceTo(camera.position);
            effects.explosion(tmpV.clone(), false); audio.explosion(d, false);
            effects.shake = Math.max(effects.shake, Math.max(0.15, 1 - d / 40));
            S.bomb = 0.8 + Math.random() * 1.6;
          }
        }
      },
    };
    return F;
  }
  // 소리는 첫 입력 때 켬 (브라우저 정책)
  //   (아이패드는 pointerdown 만으로는 안 풀리는 경우가 있어 손 뗄 때·클릭 때도 시도. 백그라운드 뒤 다시 멈춰도 다음 탭에 다시 켬)
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, () => audio.init(), true);
  // 강습 작전 결과: 전사 창을 결과 창으로 씀
  const pveEnd = (res) => {
    const m = Math.floor(res.time / 60), sec = Math.floor(res.time % 60);
    const M = opRun?.m, coopOn = cs.on, mr = res.ok && M && !M.free && !awarded ? eco.missionDone(M, coopOn ? cs.op?.kth || 1 : 0) : null;
    res.war = mr ? war.report({ st: M.st, diff: M.diff, k: mr.k, n: mr.n, z: { ...runK }, smp: res.samples | 0 }) : null;   // 해방 전쟁에 반영 (멀티는 저마다 자기 몫)
    const wr = res.war, wl = !wr ? '' : wr.kind === 'none' ? '<span class="dWar">지금은 전선이 아닌 주라 해방도는 오르지 않았습니다.</span>' : `<span class="dWar">${wr.kind === 'def' ? '방어도' : '해방도'} <b>+${pc(wr.gain)}%</b> → ${pc(wr.after)}%${wr.freed ? ' · 해방!' : wr.held ? ' · 방어 성공' : ''}</span>`;
    $('deadTitle').textContent = !res.ok ? '임무 실패' : mr?.full ? `${M.op} 완료` : '임무 성공';
    const smp = (res.samples ? ` · 샘플 ${res.samples} 확보` : res.samplesLost ? ` · 샘플 ${res.samplesLost} 잃음` : '') + (res.rare ? ` · 희귀 샘플 ${res.rare} 확보` : res.rareLost ? ` · 희귀 샘플 ${res.rareLost} 잃음` : '');
    const opLine = !M || M.free ? '' : `${missionPlace(M)} · ${M.op}${mr ? ` ${mr.k}/${mr.n}` : ''}`;
    $('deadText').innerHTML = (opLine ? `<b class="dOp">${opLine}</b>` : '') + (mr ? `<span class="dTok">${mr.n > 1 ? `${mr.k}번째 임무 ` : ''}보상 ${curChip('tokens', mr.tok, true)}${mr.coins ? `작전 완료 ${curChip('coins', mr.coins, true)}` : ''}</span>` : '') + wl
      + `${res.ok ? '탈출 완료.' : res.why}${mr && !mr.full ? ` 이 작전에 남은 임무 ${mr.n - mr.k}개 — 다음 임무는 토큰을 더 많이 줍니다.` : mr?.full ? ' 이 지역에 새 작전이 열렸습니다.' : !res.ok && opLine ? ' 진행도는 그대로입니다.' : ''}<br>거점 ${res.outposts}/${res.outpostsN}${smp} · 목표 ${res.done}/${res.total}${res.sideN ? ` (부가 ${res.side}/${res.sideN})` : ''} · 난이도 ${res.diff} · 처치 ${res.kills} (헤드샷 ${res.heads}) · 명중률 ${res.acc}% · 증원 사용 ${res.used} · ${m}분 ${String(sec).padStart(2, '0')}초`;
    $('deadNote').hidden = true; $('deadBtns').hidden = false; $('btnRetry').textContent = coopOn ? '방으로 돌아가기' : res.ok ? '다음 임무 고르기' : '다시 도전'; $('btnDeadMap').hidden = coopOn || res.ok || !ZONE;
    opEnd = res.ok ? 'won' : 'lost';
    $('dead').classList.toggle('red', !res.ok);
    if (document.pointerLockElement) document.exitPointerLock();
    state = 'dead'; deadT = 0; input.active = false; input.releaseTouches(); menu.show('dead'); grenades.hidePreview(); $('clickHint').hidden = true;
    audio.siren?.(false);
    res.mr = mr; grant('pve', res, res.ok);
  };
  const missionDone = (res, best, prev) => {
    state = 'result'; input.active = false; input.releaseTouches(); grenades.hidePreview(); $('clickHint').hidden = true;
    if (document.pointerLockElement) document.exitPointerLock();
    fx.env({}); comms.clearRadio();
    menu.show('result');
    showResult(missionDef, res, prev);
    if (!res.practice) grant('mission', res, true);
  };
  // ───── 경험치: 판이 끝날 때 한 번 (높은 난이도일수록 많이) ─────
  let awarded = false;
  //   + 재화 (킬 크레딧 · 코인) · 매일 미션 진행 (미션 토큰)
  let runK = {};   // 이번 판에 잡은 좀비 종류별 수
  let runBoom = 0;   // 폭파 숙련 증강 (내 폭발 피해 +)
  zombies && (zombies.onKill = (z) => { if (!z.killBy && !z.D.boss) runK[z.kind] = (runK[z.kind] | 0) + 1; });   // 멀티: 동료가 잡은 건 그 사람 몫
  let leftKey = '';   // 급습 HUD: 남은 용의자 · 민간인
  const AAR = new AfterAction({ audio });
  // 판에서 나가기: 받은 보상이 있으면 정산 화면을 먼저 보여 주고 감
  const leave = (label, fn) => { if (AAR.pending) AAR.run(label, fn); else fn(); };
  const grant = (kind, r, win = false) => {
    if (kind !== 'range') resume.clear();   // 끝난 판은 이어할 것이 없음
    if (awarded) return; awarded = true;
    const x = xpFor(kind, r);
    const rec = { ...runK, kills: r.kills | 0, heads: r.heads | 0, strat: strike.nCalls | 0 };
    if (kind === 'pve') { rec.ops = 1; rec.obj = r.done | 0; rec.extract = r.ok ? 1 : 0; rec.hard = r.ok && r.diff >= 4 ? 1 : 0; }
    if (kind === 'raid' && r.ok) rec.raid = 1;
    const D0 = eco.daily().list.filter(m => !m.done).map(m => ({ m, from: m.n }));
    const ec = eco.finish(kind, { ...r, diff: r.diff ?? getDiff() }, rec);
    // 정산 화면에서 보여 줄 것 (로비로 나갈 때: leave)
    const got = { credits: ec.credits, coins: ec.coins + (r.mr?.coins | 0), tokens: ec.tokens + (r.mr?.tok | 0), samples: r.samples | 0, rare: r.rare | 0 }, have = {};
    for (const k in got) have[k] = eco.e[k] | 0;
    AAR.set({ title: `${{ pve: '세계 수호', raid: '현장 진압', mission: '캠페인', range: '사격장' }[kind] || '작전'} 정산`, ok: kind === 'range' || win, lines: x.lines, cur: got, have,
      res: x.total > 0 ? account.award(x.total, { kills: r.kills, heads: r.heads, win }) : null, mis: D0.filter(d => d.m.n > d.from), war: r.war || null });
    showBest();
  };
  // 대원 능력치 → 플레이어 · 무기 · 적 AI (출격할 때 / 대원을 바꿀 때)
  function applyOpStats() {
    opFx = operatorStats(settings.operator);
    player.armorMax = opFx.armorMax; player.eyeK = opFx.eyeK; player.armor = opFx.armorMax; player.speedMul = opFx.speedMul; player.staminaRegen = opFx.staminaRegen;
    player.detectMul = opFx.detect; player.blastMul = opFx.blast; player.hurtSlow = opFx.hurtSlow; player.stamina = 100;
    weapons.op = opFx; hud.scanOn = opFx.scan; hud.armorMax = opFx.armorMax;
    player.stimMax = opFx.stims; player.stims = opFx.stims;   // 치료 주사기: 레이스 6 · 나머지 4
  }
  applyOpStats();
  // 출격할 때: 잠긴 장비는 기본으로 · 능력치 증강 적용
  const applyLoadout = () => {
    runK = {};
    if (!eco.ownsPrimary(SLOT_ORDER[0])) weapons.setPrimary('rifle');
    if (!eco.ownsSecondary(SLOT_ORDER[1])) weapons.setSecondary('pistol');
    if (!eco.ownsGrenade(SLOT_ORDER[3])) weapons.setGrenade('grenade');
    if (!eco.ownsMelee(SLOT_ORDER[5])) weapons.setMelee('knife');
    for (const k of MELEES) weapons.state[k].cd = 0;   // 폭파 말뚝: 새 판은 바로 쓸 수 있게
    const b = eco.boosts();
    player.dmgMul = (1 - b.armor) / (1 + b.hp); player.moveMul = 1 + b.move; weapons.reloadMul = 1 - b.reload; strike.cdMul = 1 - b.cd;
    applyOpStats();
    for (const k in G_BASE) { WEAPONS[k].count = G_BASE[k].count + b.grenade; WEAPONS[k].max = G_BASE[k].max + b.grenade + b.gmax; }   // 수류탄 + 수류탄 주머니
    weapons.fire.dmgMul = 1 + b.burn; weapons.fire.timeMul = 1 + b.burnt; weapons.fuelMul = 1 + b.fuel;   // Volume 3 증강: 화염 숙련 · 잔불 · 연료 압축
    weapons.recoilMul = 1 - b.recoil; weapons.meleeMul = 1 + b.melee; weapons.magBonus = b.mags; weapons.magBonus2 = b.smags; weapons.swapMul = 1 - b.swap; weapons.gripK = 1 - b.grip; weapons.ammoMul = 1 + b.ammo; strike.airMul = 1 - b.aircd;   // Volume 4 증강: 반동 제어 · 근접 숙련 · 탄약 조끼 · 빠른 손놀림 · 중화기 단련 · 급탄 배낭 · 공중 지원 연계
    for (const k of SLOT_ORDER.slice(0, 2)) if (weapons.state[k]) weapons.state[k].reserve = Math.max(weapons.state[k].reserve, weapons.maxReserve(k));
    player.blastMul *= 1 - b.blast; runBoom = b.boom;   // Volume 1 증강: 폭발 방호 · 폭파 숙련
    strike.up = eco.upLevels(); weapons.supBonus = val(strike.up, 'mag');   // 격납고 강화 (수송기 · 공격기)
    pveh.hpMul = 1 + b.veh + val(strike.up, 'veh', 'hp'); pveh.crashMul = Math.max(0.2, 1 - b.crash); strike.vcdMul = 1 - b.vcd;   // Volume 2 증강: 차체 보강 · 충돌 완충 · 차량 정비
    const gk = SLOT_ORDER[3]; if (weapons.state[gk]) weapons.state[gk].count = Math.max(weapons.state[gk].count, WEAPONS[gk].count);
    hud.buildSlots?.();
  };
  // 맵이 다른 모드를 고르면 페이지를 새로 불러옴 → go=1 이면 로딩이 끝나자마자 그 모드로 바로 출격 (로비를 다시 거치지 않음)
  const raidUrl = (rm, pt) => location.pathname + '?map=raid&rm=' + rm + '&op=raid&seed=' + (1 + Math.floor(Math.random() * 2e9)) + goTail(pt);
  const goTail = (pt) => '&go=1&pt=' + (pt === 'touch' || pt === 'pen' ? 'touch' : 'mouse');
  // ───── 좀비 강습: 작전 지도(ui/warMap.js, 로비) → 강하 지점 → 출격 준비(ui/kitUI.js) → 강하 ─────
  let planPick = null, planCtx = null, opRun = null, opEnd = '';   // opRun: { m: 임무 } · opEnd: 방금 끝난 판 결과
  // 주소에 임무가 없을 때 (옛 링크): 아무 임무 · 진행도 없음
  const freeMission = () => { const K = Object.keys(OP_TYPES); return { free: true, key: K[Math.floor(Math.random() * K.length)], mods: [], i: 0, n: 1, diff: BUILT_DIFF, op: '자유 작전' }; };
  const opOpts = () => ({ op: opRun.m.key, mods: opRun.m.mods, mission: { k: opRun.m.i + 1, n: opRun.m.n } });
  const goMission = (m, pt, room) => {
    if (room) { coop.toMission(m); return; }
    if (CUR_MIS && CUR_MIS.id === m.id && BUILT_DIFF === m.diff && SEED === m.seed && !MPMAP && !zoneRuns) { start('pvez', pt); return; }   // 이미 이 임무의 맵
    location.href = location.pathname + missionUrl(m) + goTail(pt);
  };
  setupTips();   // 경량 · 중량 표시에 손을 대면 설명
  const warMap = setupWarMap({ eco, audio, onGo: goMission, war, onHelp: () => warNews.help(), onBack: () => warSoon() });
  const warNews = setupWarNews({ war, eco, audio, openMap: (pt) => openWarMap({ pointer: pt }) });
  // 처음 여는 사람에게는 해방 전쟁 안내부터
  const openWarMap = (o) => { warMap.open(o); if (war.ready && !warNews.helped) warNews.help(); };
  // 로비가 비어 있을 때 전황 보고 (바뀐 것이 있을 때만)
  const warCheck = () => { if (bootDone && state === 'title' && menu.current === 'title' && !tutAsk && !AAR.open && !coop.isOpen() && !warMap.isOpen() && !prep.isOpen() && $('acct').hidden && !account.needsLogin && tutDone('basic')) lvNote() || warNews.brief(); };
  // 레벨 표가 바뀐 뒤 처음 들어온 대원: 지금까지 모은 경험치로 다시 센 레벨을 한 번 알려 줌
  const lvNote = () => {
    const n = !warNews.open && account.lvNews(); if (!n) return false; const L = n.to;
    warNews.note('레벨이 다시 정해졌습니다', '최고 레벨 80 → 100', `<div class="lvn"><span><small>예전</small><b>Lv ${n.from}</b></span><i></i><span class="to">${insignia(L.rank.idx)}<small>${L.rank.name}</small><b>Lv ${L.lv}</b></span></div><p class="wbLead">만렙이 100레벨로 늘고, 레벨마다 필요한 경험치도 늘었습니다. 모은 경험치 <b>${n.xp.toLocaleString()}</b>은 그대로이고, 레벨만 새 기준으로 다시 계산했습니다. 이미 받은 장비와 재화는 바뀌지 않습니다.</p>`, [['확인']], warSoon);
    audio.hudBlip?.(1); return true;
  };
  const warSoon = () => setTimeout(warCheck, 500);
  let warUser = account.id;
  war.onChange = () => { warMap.refresh(); warNews.refresh(); warCheck(); };
  // 배치 seed 를 적어 두면 이어할 때 똑같이 다시 만들 수 있음
  let runSeed = 0;
  const strikeStart = (variant, diff, opts, seed = 0) => { runSeed = seed || 1 + Math.floor(Math.random() * 2e9); withSeed(runSeed, () => strike.start(variant, diff, opts)); };
  const drawOps = () => {
    const M = opRun?.m; if (!M) { $('bmOps').innerHTML = ''; return; }
    $('bmOps').innerHTML = `<div class="opCard on"><b>${M.free ? M.op : missionPlace(M)}</b><span>${M.free ? '' : `${M.op} · 임무 ${M.i + 1}/${M.n} · `}난이도 ${M.diff} ${DIFFS[M.diff].name}</span>${M.mods.map(k => `<em>${MODS[k].name}<i>${MODS[k].desc}</i></em>`).join('')}</div>`;
  };
  const drawPlanList = () => {
    const S = strike, O = S.op, pl = (st) => st.place ? ` <i>${st.place}</i>` : '';
    const items = O ? [`<li class="op">작전 · ${O.name} <i>${O.desc}</i></li>`, ...O.pre.map((st, i) => `<li>선행 ${i + 1} · ${st.title}${pl(st)}</li>`), `<li class="fin">최종 · ${O.final.title}${pl(O.final)}${O.pre.length ? ' <i>선행을 다 끝내야 열림</i>' : ''}</li>`] : [];
    const kn = S.sites.filter(st => st.side && st.known), nSide = S.sites.filter(st => st.side).length;
    items.push(...kn.map(st => `<li class="side">부가 · ${st.title}</li>`));
    if (nSide > kn.length) items.push(`<li class="side">부가 목표 ${nSide - kn.length}곳 더 — 위치 모름</li>`);
    if (planPick) {
      items.push(`<li class="drop">강하 지점 ${S.zoneLabel(planPick.x, planPick.z) || ''}</li>`);
      const near = S.sites.filter(st => !st.side || st.known).some(st => Math.hypot(st.at[0] - planPick.x, st.at[2] - planPick.z) < 40);
      if (!planPick.ok) items.push('<li class="warn">거기는 내릴 수 없어 가장 가까운 빈터로 옮김</li>');
      if (near) items.push('<li class="warn">목표와 40m 안 — 내리자마자 교전</li>');
    }
    $('bmPlanList').innerHTML = items.join('');
  };
  const setPick = (x, z) => { planPick = strike.dropCheck(x, z); drawPlanList(); audio.hudBlip?.(1); };
  const openPlan = (variant, diff, pointerType, wait = false, keep = null) => {   // keep: 출격 준비에서 돌아옴 (고른 자리 그대로)
    planCtx = { variant, diff, pt: pointerType, wait };
    drawOps();
    $('bmLobby').textContent = cs.on ? '그만두기' : '작전 지도로';
    state = 'plan'; input.active = false; $('hud').hidden = true;
    if (document.pointerLockElement) document.exitPointerLock();
    planPick = keep || strike.dropCheck(strike.planD0[0], strike.planD0[1]);
    $('bigMap').classList.add('plan'); $('bmPlan').hidden = false;
    bigMap.onPick = wait ? null : setPick; bigMap.show(true); drawPlanList();
    if (wait) $('bmPlanList').insertAdjacentHTML('afterbegin', '<li class="warn">강하 지점은 방장이 고릅니다. 방장이 출격하면 바로 함께 강하합니다</li>');
  };
  const closePlan = () => { bigMap.onPick = null; $('bigMap').classList.remove('plan'); $('bmPlan').hidden = true; bigMap.show(false); };
  // 고른 무기 · 스트라타젬으로 출격 (강하 직전에 한 번 더 채움)
  const armUp = () => { applyLoadout(); weapons.refill(); if (gameMode === 'pve') strike.setCalls(); };
  const readyN = () => { const g = coop.net?.roster.filter(q => q.slot) || []; return g.length ? `준비 완료 ${g.filter(q => cs.rdy?.has(q.slot)).length} / ${g.length} · 모두 기다리지 않아도 출격할 수 있습니다` : ''; };
  const planGo = (e) => {
    if (state !== 'plan' || !planPick || prep.isOpen()) return;
    const pt = e?.pointerType || planCtx.pt || 'mouse', M = opRun?.m, P = planCtx, wait = P.wait, pick = planPick;
    closePlan();
    prep.open({
      title: '출격 준비', back: wait ? '지도 보기' : '강하 지점', go: '강하', mods: M?.mods, wait,
      sub: M ? `${M.free ? M.op : missionPlace(M)} · ${MIS_NAME(M.key)} · 난이도 ${M.diff}` : '', note: wait ? '방장이 출격하면 바로 함께 강하합니다' : '',
      onBack: () => openPlan(P.variant, P.diff, P.pt, wait, pick),
      onReady: (on) => cs.send({ k: 'rdy', on: on ? 1 : 0 }, 0),
      onGo: (pt2) => {
        if (state !== 'plan') return;
        const q = pt2 || pt; armUp();
        if (cs.host) { cs.go = [pick.x, pick.z]; cs.send({ k: 'go', x: pick.x, z: pick.z }); }
        const o = coopOff(); strike.beginOps(pick.x + o, pick.z + o * 0.5); planPick = null;
        play(q === 'touch' || q === 'pen' ? 'touch' : 'mouse');
      },
    });
    if (cs.host) prep.note(readyN());
  };
  $('bmGo').addEventListener('click', planGo);
  $('bmLobby').addEventListener('click', (e) => { if (state !== 'plan') return; const solo = !cs.on; closePlan(); planPick = null; opRun = null; quit(); if (solo) { zoneRuns = 0; openWarMap({ pointer: e.pointerType }); } });
  addEventListener('keydown', e => { if (state === 'plan' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); planGo(null); } });
  // ───── 멀티 M2: 강습 작전 ② 좀비 협동 ─────
  const coopOff = () => cs.on ? ((coop.net?.slot || 0) - 1.5) * 3 : 0;   // 분대 순서대로 옆으로 3m 씩 떨어져 강하
  let coopGo = null;   // 참가자: 로딩 중에 방장이 먼저 강하하면 기억해 둠
  const guestGo = (x, z) => {
    if (!cs.guest || !strike.active || strike.over) return;
    if (state === 'loading') { coopGo = [x, z]; return; }
    if (state === 'plan') { closePlan(); prep.close(); }
    if (!strike.planning) return;
    armUp();
    const o = coopOff(); strike.beginOps(x + o, z + o * 0.5); play(planCtx?.pt || coop.pt);
  };
  const cs = new CoopStrike({ net: () => coop?.net, strike, zombies, player,
    onHurt: (dmg, from, kind) => playerHit(dmg, from, kind),
    onKillCredit: (z, head) => { stats.kills++; if (head) stats.heads++; audio.kill(head); hud.kill(head, weapons.current || 'rifle'); hud.hitmarker(true, head); if (z && !z.D.boss) runK[z.kind] = (runK[z.kind] | 0) + 1; },
    onGo: (x, z) => guestGo(x, z),
    onEarly: (m) => { if (m.k === 'go') coopGo = [m.x, m.z]; },
    onHello: (slot) => cs.send(strike.syncState(), slot),
    onReady: () => { if (state === 'plan' && cs.host) prep.note(readyN()); },
    onSync: (m) => { if (m.go && strike.planning) guestGo(m.go[0], m.go[1]); strike.applySync(m); } });
  strike.c.onReinforce = (x, z) => {   // 동료의 증원 신호기: 쓰러져 있으면 그 자리로 강하
    if (state !== 'dead' || gameMode !== 'pve' || !strike.active || strike.over) return;
    const o = coopOff(); strike.dropAt(x + o * 0.7, z + o * 0.4); menu.hideAll(); state = 'playing'; input.active = true;
    comms.triggerRadioComms('TF-09 HQ', `증원 투입. 남은 증원 ${strike.lives}.`, 3);
  };
  const beginCoopStrike = (op, pt) => {
    if (!ZONE) { hud.toast('맵이 맞지 않습니다', 2); return; }
    awarded = false; applyLoadout(); coopGo = null;
    if (gameMode === 'campaign') mission.stop();
    strike.stop(); zombies.clear(); weapons.clearGear(); projectiles.clear?.();
    gameMode = 'pve'; campUi(true); fx.env({}); prep.close();
    opRun = { m: CUR_MIS && CUR_MIS.key === op.key ? CUR_MIS : { ...freeMission(), key: op.key, mods: op.mods || [], diff: op.diff } };
    hud.stealthMode = false; hud.killLabel = '감염체 처치'; hud.scoreFn = null;
    Object.assign(stats, { shots: 0, hits: 0, kills: 0, heads: 0 }); $('dead').classList.add('red');
    $('modeLabel').textContent = '세계 수호 · 멀티';
    audio.init(); tryFull(); if (pt === 'mouse') lockPointer();
    menu.hideAll(); state = 'loading'; input.active = false;
    const L = $('loading'); L.hidden = false; L.classList.add('op');
    const bar = (k, t) => { $('loadFill').style.width = Math.round(k * 100) + '%'; $('loadText').textContent = t; };
    (async () => {
      bar(0.05, '분대와 함께 작전 지역으로…'); await nextFrame();
      bar(0.15, '감염체 정보 받는 중…'); await zombies.load(); if (level.wreck) await zombies.loadBoss();
      await warmUp(renderer, camera, post.composer?.readBuffer || null, [[strike.ins.root, scene, true], [strike.root, scene, true]], (k) => bar(0.3 + k * 0.4, '수송기 준비 중… ' + Math.round(k * 100) + '%'));
      bar(0.75, '부대 배치 중…'); await nextFrame();
      physics.world.step();
      cs.begin(op);
      withSeed(op.run, () => strike.start('zombie', op.diff, { op: op.key, mods: op.mods || [], coopN: op.n || 1 }));   // 같은 seed → 모두 같은 배치
      play(pt); state = 'loading'; input.active = false;
      for (let i = 0; i < 6; i++) { bar(0.75 + i / 6 * 0.25, '작전 지도 준비 중…'); placeCamera(1, 1 / 60); await nextFrame(); }
      bar(1, '완료'); L.hidden = true; L.classList.remove('op');
      openPlan('zombie', op.diff, pt, cs.guest);
      if (cs.guest) planGo(null);   // 참가자: 방장이 강하 지점을 고르는 동안 장비부터
      if (cs.guest) { cs.send({ k: 'hello2' }, 0); if (coopGo) { const g = coopGo; coopGo = null; guestGo(g[0], g[1]); } }
    })().catch(e => {   // 작전을 못 세우면 로딩에 멈추지 않고 방으로 돌아감 (오류 내용을 알림)
      console.error(e); L.hidden = true; L.classList.remove('op');
      try { quit(); } catch (e2) { console.error(e2); }
      coop.open(); hud.toast('작전을 시작하지 못했습니다: ' + (e?.message || e), 5);
    });
  };
  let retryRange = false;
  const start = (mode, pointerType, cp = null) => {   // cp: 이어하기 (저장해 둔 판)
    if (!cp) resume.clear();
    if (mode === 'tut') { if (TUTC) tutGo(pointerType); else location.href = location.pathname + '?map=zone&camp=1&op=tut' + goTail(pointerType); return; }
    // 급습 튜토리얼: 처음 급습에 나갈 때 한 번 (건너뛸 수 있음) · 설정에서 다시
    if (mode === 'rtut' || mode === 'raid' && !cp && !coop.net?.active && !tutDone('raid')) { if (TRAIN) raidTutAsk(pointerType); else location.href = location.pathname + '?map=raid&rm=train&op=rtut' + goTail(pointerType); return; }
    if (mode === 'coop') {   // 같이 하기: 방 화면 (출격은 방장이 방에서)
      if (CAMPUI || TRAIN) { location.href = location.pathname + '?op=coop' + goTail(pointerType); return; }   // 캠페인 · 훈련 맵 말고
      if (opSel !== 'coop') coop.pick(opSel); coop.open(); return;
    }
    if (mode === 'raid') {   // 급습 작전: 실내 맵에서만 (다른 맵이면 불러옴)
      if (!RAID) { location.href = raidUrl(getRaidMap(), pointerType); return; }
      if (RMAP !== getRaidMap()) { location.href = raidUrl(getRaidMap(), pointerType); return; }
      beginRaid(pointerType); return;
    }
    awarded = false; applyLoadout();
    if (mode === 'pve' || mode === 'pvez') {   // 강습 작전 (1 병사 · 2 좀비): 캠페인 맵에서만 (다른 맵이면 불러옴)
      const want = mode === 'pvez' ? 'zone' : 'campaign';   // ① 병사: 캠페인 항구 · ② 좀비: 격리구역 7지구
      const diff = BUILT_DIFF;
      // 다른 맵이거나 격리구역을 이미 한 판 했으면 → 맵을 새로 만듦 (임무마다 seed 가 정해져 있어 다시 해도 같은 맵)
      if (MAPID !== want || (ZONE && zoneRuns > 0)) { location.href = location.pathname + (CUR_MIS && want === 'zone' ? missionUrl(CUR_MIS) : '?map=' + want + '&op=' + mode + '&diff=' + diff + (want === 'zone' ? '&seed=' + (1 + Math.floor(Math.random() * 2e9)) : '')) + goTail(pointerType); return; }
      if (ZONE) zoneRuns++;
      const variant = mode === 'pvez' ? 'zombie' : 'soldier';
      if (gameMode === 'campaign') mission.stop();
      gameMode = 'pve'; campUi(true); fx.env({});
      hud.stealthMode = variant !== 'zombie'; hud.killLabel = variant === 'zombie' ? '감염체 처치' : '적 처치'; hud.scoreFn = null;
      Object.assign(stats, { shots: 0, hits: 0, kills: 0, heads: 0 });
      projectiles.clear?.(); $('dead').classList.add('red');
      $('modeLabel').textContent = MODE_LABEL[mode];
      // 투입 전 로딩 화면: 좀비 모델·수송기·낙하산·헬기 셰이더를 미리 준비 (첫 장면에서 멈칫·튕김 방지)
      audio.init(); tryFull(); if (pointerType === 'mouse') lockPointer();
      menu.hideAll(); state = 'loading'; input.active = false;
      const L = $('loading'); L.hidden = false; L.classList.add('op');
      const bar = (k, t) => { $('loadFill').style.width = Math.round(k * 100) + '%'; $('loadText').textContent = t; };
      (async () => {
        bar(0.05, '작전 지역으로 이동 중…'); await nextFrame();
        if (variant === 'zombie') { bar(0.15, '감염체 정보 받는 중…'); await zombies.load(); if (level.wreck) await zombies.loadBoss(); }
        await warmUp(renderer, camera, post.composer?.readBuffer || null, [[strike.ins.root, scene, true], [strike.root, scene, true]], (k) => bar(0.3 + k * 0.4, '수송기 준비 중… ' + Math.round(k * 100) + '%'));
        bar(0.75, '부대 배치 중…'); await nextFrame();
        physics.world.step();   // 바로 출격(로딩 직후)이면 물리 광선 구조가 아직 비어 있음 → 목표 · 강하 지점 계산 전에 갱신
        const old = cp?.op?.card;   // v0.42 이전에 저장한 판
        opRun = { m: cp?.op?.m || (old ? { ...freeMission(), key: old.missions[cp.op.k | 0], mods: old.mods || [] } : CUR_MIS || freeMission()) };
        strikeStart(variant, diff, opOpts(), cp?.runSeed);
        if (cp?.ph === 'run') {
          planCtx = { variant, diff, pt: pointerType, wait: false };
          strike.loadRun(cp.pve); loadPlayer(cp); play(null); state = 'loading'; input.active = false;
          for (let i = 0; i < 6; i++) { bar(0.75 + i / 6 * 0.25, '하던 자리로 돌아가는 중…'); zombies.update(1 / 60); placeCamera(1, 1 / 60); await nextFrame(); }
          bar(1, '완료'); L.hidden = true; L.classList.remove('op'); state = 'playing'; resumePause(); return;
        }
        play(pointerType); state = 'loading'; input.active = false;
        for (let i = 0; i < 6; i++) { bar(0.75 + i / 6 * 0.25, '작전 지도 준비 중…'); placeCamera(1, 1 / 60); await nextFrame(); }
        bar(1, '완료'); L.hidden = true; L.classList.remove('op');
        openPlan(variant, diff, pointerType);   // 작전 지도: 목표 확인 · 강하 지점 고르기 → '강하'로 시작
      })().catch(e => { console.error(e); L.hidden = true; L.classList.remove('op'); if (cp) { resume.clear(); quit(); hud.toast('이어하지 못했습니다. 처음부터 다시 시작해 주세요.', 4); return; } state = 'playing'; input.active = true; });
      return;
    }
    if (CAMPUI || ZONE || RAID) { location.href = location.pathname + '?op=' + mode + goTail(pointerType); return; }   // 사격장은 기본 맵에서
    if (gameMode === 'pve') { strike.stop(); zombies.clear(); player.spawn = level.spawn; }
    strike.stop(); weapons.clearGear();
    if (gameMode === 'campaign') { mission.stop(); player.spawn = level.spawn; }
    gameMode = mode; hud.stealthMode = false; campUi(false);
    dummies.setAI(false);
    hud.killLabel = '표적 처치'; hud.scoreFn = null;
    $('modeLabel').textContent = MODE_LABEL[mode];
    if (cp || retryRange) { play(pointerType); return; }
    prep.open({ title: '사격장', sub: '연습할 장비를 고르세요', back: '로비', go: '사격장 들어가기', strat: false, onBack: () => {}, onGo: (pt) => { armUp(); play(pt || pointerType); } });
  };
  const play = (pointerType) => {
    audio.init(); tryFull();   // 시작·계속하기 버튼(탭) 때마다 전체화면 유지
    menu.hideAll(); $('hud').hidden = false;
    input.reset(); state = 'playing'; input.active = true; operator.root.visible = false;
    if (pointerType === 'mouse') lockPointer();
  };
  // ───── 기본 훈련 (modes/tutorial.js · tutBasic.js · tutCourse.js · world/zone/camp.js): 처음 접속 · 설정에서 다시 하기. 훈련소 맵(TUTC)을 따로 불러옴 ─────
  const tut = new Tutorial({ scene, camera, audio, hud, input, player, strike, weapons, mode: () => uiMode });
  let course = null, tutMod = null, tutAsk = false;   // tutAsk: 처음 온 사람에게 시작 화면을 띄운 상태
  ctx.onWorldHit = (c, wh) => { if (course && gameMode === 'tut') course.hit(c); else if (rtut) return rCourse.hit(c, wh); };
  // 훈련 코스 · 동료를 만들고 그림 준비까지 (로딩 화면이 떠 있는 동안)
  const makeCourse = async (bar) => {
    const [A, B] = await Promise.all([import('./modes/tutCourse.js'), import('./modes/tutBasic.js'), zombies.load()]); tutMod = B;
    strike.stop(); zombies.clear(); weapons.clearGear(); weapons.fixLoadout('rifle', 'pistol');
    const C = course = new A.CampCourse({ scene, physics, kit, player, weapons, strike, zombies, hud, audio, effects, level, camera, stats, comms, tpl: operatorTpl, hurt: (d, p) => playerHit(d, p) });
    strike.startTut([], { dead: () => C.mate.M.st === 'down', reinf: (p) => C.mateDrop(p), site: (s) => C.site?.(s) });
    physics.world.step(); C.sites(); await Promise.race([Promise.allSettled(C.ready), new Promise(r => setTimeout(r, 6000))]);
    await warmUp(renderer, camera, post.composer?.readBuffer || null, [[C.root, scene, true], [strike.root, scene, true], [C.coach.s.root, scene, true], [C.mate.s.root, scene, true]], bar);
  };
  const tutGo = (pt) => {
    audio.init(); tryFull(); if (pt === 'mouse') lockPointer();
    menu.hideAll(); state = 'loading'; input.active = false;
    const L = $('loading'), bar = (k) => { $('loadFill').style.width = Math.round(k * 100) + '%'; $('loadText').textContent = '훈련소 준비 중…'; };
    L.hidden = false; bar(0.1);
    (async () => { await nextFrame(); if (!course) await makeCourse((k) => bar(0.2 + k * 0.8)); L.hidden = true; tutStart(pt); })()
      .catch(e => { console.error(e); L.hidden = true; quit(); hud.toast('튜토리얼을 시작하지 못했습니다', 3); });
  };
  const tutStart = (pt) => {
    tutAsk = false; awarded = false; applyLoadout();
    if (gameMode === 'campaign') mission.stop();
    projectiles.clear?.();
    gameMode = 'tut'; hud.stealthMode = false; campUi(false); document.body.classList.add('pve'); dummies.setCampaign();
    hud.killLabel = '감염체 처치'; hud.scoreFn = null; $('dead').classList.add('red'); $('modeLabel').textContent = MODE_LABEL.tut;
    player.spawn = tutMod.START(course); player.respawn(); weapons.refill(); player.stims = 0; course.arm(0, true); Object.assign(stats, { shots: 0, hits: 0, kills: 0, heads: 0 });
    let from = null; try { from = sessionStorage.getItem(tutMod.TUT_AT); } catch (e) {}   // 새로고침: 하던 단계부터
    const t0 = performance.now();
    play(pt);
    tut.begin('basic', tutMod.basicSteps({ player, weapons, strike, zombies, hud, audio, effects, comms }, course), (done) => {
      setTutDone('basic'); if (!done) return;
      try { sessionStorage.removeItem(tutMod.TUT_AT); } catch (e) {}
      $('hud').hidden = true;
      state = 'result'; input.active = false; input.releaseTouches(); grenades.hidePreview(); $('clickHint').hidden = true; if (document.pointerLockElement) document.exitPointerLock();
      const need = !account.user;
      tutScreen({ tag: '훈련 완료', title: '기본 훈련을 마쳤습니다', text: need ? '이제 계정을 만들면 레벨 · 재화 · 산 장비가 저장되고, 다른 기기에서도 이어서 할 수 있습니다. 지금 만들지 않아도 설정에서 언제든 만들 수 있습니다.' : '로비에서 작전을 고르세요. 훈련은 설정에서 언제든 다시 할 수 있습니다.', list: gradReport(t0),
        btns: need ? [{ t: '계정 만들기', primary: true, go: () => { tutNext = 'acct'; quit(); } }, { t: '나중에', go: () => { tutNext = 'later'; quit(); } }] : [{ t: '로비로', primary: true, go: () => quit() }] });
    }, from);
  };
  // 훈련 기록 + 첫 수료 보상 (한 계정에 한 번)
  const GRAD = { credits: 500, xp: 150 };
  const gradReport = (t0) => {
    const s = Math.round((performance.now() - t0) / 1000), acc = stats.shots ? Math.round(Math.min(1, stats.hits / stats.shots) * 100) : 0, out = [`걸린 시간 ${Math.floor(s / 60)}분 ${s % 60}초 · 감염체 처치 ${stats.kills}`, `명중률 ${acc}% · 포복 구간 재시도 ${course.fails}번`];
    if (!account.prog.grad) { account.prog.grad = 1; eco.e.credits += GRAD.credits; account.award(GRAD.xp); eco.save(); out.push(`첫 수료 보상: 킬 크레딧 ${GRAD.credits} · 경험치 ${GRAD.xp}`); }
    return out;
  };
  let tutNext = '';
  // 훈련소에서 새로고침: 시작 화면 (하던 단계가 있으면 이어서)
  const campAsk = () => {
    menu.hideAll(); $('hud').hidden = true; operator.root.visible = false; state = 'result'; input.active = false; tutAsk = true;
    const Y = level.camp.y; camera.position.set(-3.2, Y + 1.9, 90); camera.rotation.set(0.05, -0.12, 0, 'YXZ'); camera.updateMatrixWorld(); let at = null; try { at = sessionStorage.getItem('cf_tutAt'); } catch (e) {}
    tutScreen({ tag: 'CAMP STONE MESA', title: '훈련소', text: at ? '하던 훈련을 이어서 할 수 있습니다.' : '정문에서 교관이 기다리고 있습니다.', btns: [{ t: at ? '이어서 하기' : '훈련 시작', primary: true, go: (p) => start('tut', p) }, ...(at ? [{ t: '처음부터', go: (p) => { try { sessionStorage.removeItem('cf_tutAt'); } catch (e) {} start('tut', p); } }] : []), { t: '로비로', go: () => { setTutDone('basic'); location.href = location.pathname; } }] });
  };
  // 훈련을 치움 (끝남 · 중간에 나감). 훈련 중이었으면 true
  const tutClean = () => {
    if (gameMode !== 'tut') return false;
    tut.quit(); try { sessionStorage.removeItem(tutMod.TUT_AT); } catch (e) {} return true;
  };
  const afterTut = () => {
    const n = tutNext; tutNext = ''; if (n === 'later') { if (account.needsLogin) account.guest(); warSoon(); return; }
    if (n === 'acct' || account.needsLogin) acctUI.open(n !== 'acct', n === 'login' ? 'in' : 'up');   // 닫기 · '게스트로 시작' 도 있음
  };
  // ───── 급습 튜토리얼 (modes/tutRaid.js · world/raid/train.js): 훈련 건물은 이 용도로만 불러옴 ─────
  let rtut = false, rCourse = null;
  const raidTutAsk = (pt) => {
    menu.hideAll(); $('hud').hidden = true; operator.root.visible = false; state = 'result'; input.active = false; tutAsk = true; light.amb = 0.85; light.hemi.color.setHex(0xe4e9ec); light.hemi.groundColor.setHex(0xa8a49a);   // tutAsk: 1인칭 총을 안 그림
    camera.position.set(12.6, 1.75, 27.2); camera.rotation.set(-0.06, 0.62, 0, 'YXZ'); camera.updateMatrixWorld(); level.raid.cull(camera); let at = null; try { at = sessionStorage.getItem(TUT_ATR); } catch (e) {}
    const go = (p2) => raidTutGo(p2 === 'touch' || p2 === 'pen' || pt === 'touch' && p2 !== 'mouse' ? 'touch' : 'mouse');
    tutScreen({ tag: 'TASK FORCE 09', title: '현장 진압 훈련', text: at ? '하던 훈련을 이어서 할 수 있습니다.' : '현장 진압은 용의자와 민간인이 섞여 있는 건물에 들어가 모두 확보하는 작전입니다. 쏘기 전에 외치는 것이 기본입니다. 실제 작전에 나가기 전에 훈련장을 한 바퀴 돕니다.', list: at ? [] : ['실탄 사격장 · 엄폐와 기울이기 · 암실 표적 식별', '문 열기와 부수기 · 섬광탄 · 민간인과 용의자 다루기', '교전 규칙 · 부상 치료 · 킬하우스 최종 시험'],
      btns: [{ t: at ? '이어서 하기' : '훈련 시작', primary: true, go }, ...(at ? [{ t: '처음부터', go: (p2) => { try { sessionStorage.removeItem(TUT_ATR); } catch (e) {} go(p2); } }] : []), { t: '건너뛰고 현장 진압으로', go: (p2) => { setTutDone('raid'); location.href = raidUrl(getRaidMap(), p2); } }] });
  };
  const raidTutGo = (pt) => {
    audio.init(); tryFull(); if (pt === 'mouse') lockPointer();
    rtut = true; tutAsk = false; strike.stop(); zombies.clear(); weapons.clearGear(); state = 'loading'; input.active = false;
    gameMode = 'raid'; hud.stealthMode = false; campUi(false); fx.env?.({}); dummies.setCampaign(); raid.start();
    const L = $('loading'); L.hidden = false; $('loadFill').style.width = '60%'; $('loadText').textContent = '훈련장 준비 중…';
    (async () => {
      await nextFrame(); rCourse = new RaidCourse({ scene, physics, kit, raid, people, player, hud, injuries, weapons, level, audio, effects, stats, light }); physics.world.step();
      await Promise.race([Promise.allSettled(rCourse.ready), new Promise(r => setTimeout(r, 6000))]); await warmUp(renderer, camera, post.composer?.readBuffer || null, [[rCourse.root, scene, true]], (k) => { $('loadFill').style.width = 60 + 40 * k + '%'; });
      L.hidden = true; let at = null; try { at = sessionStorage.getItem(TUT_ATR); } catch (e) {} raidTutRun(pt, at);
    })().catch(e => { console.error(e); L.hidden = true; location.href = location.pathname; });
  };
  const raidTutRun = (pt, from) => {
    raidGo({ shield: 'off', armor: 'mid', entry: 'door' }, pt); input.lookDX = input.lookDY = 0; $('modeLabel').textContent = '현장 진압 훈련'; hud.toast('', 0.01); rCourse.base = new Set(weapons.banned);
    tut.course = rCourse; rCourse.T = tut;
    tut.begin('raid', raidSteps({ raid, people, player, hud, injuries, weapons, audio, comms }, rCourse), (done) => {
      setTutDone('raid'); if (!done) return; try { sessionStorage.removeItem(TUT_ATR); } catch (e) {}
      state = 'result'; input.active = false; input.releaseTouches(); comms.clearRadio(); $('hud').hidden = true; $('clickHint').hidden = true; if (document.pointerLockElement) document.exitPointerLock();
      const T = uiMode === 'touch', R = rCourse.result, q = R?.T, bad = R ? R.events.reduce((a, e) => a + e.pts, 0) : 0;
      tutScreen({ tag: R ? `최종 시험 · 등급 ${R.grade}` : '훈련 완료', title: '현장 진압 훈련을 마쳤습니다', text: '훈련은 설정에서 언제든 다시 할 수 있습니다.',
        list: R ? [`점수 ${R.total} · 걸린 시간 ${Math.floor(R.time / 60)}분 ${R.time % 60}초`, `용의자 ${q.susN}명: 체포 ${q.arrested + q.incap} · 사살 ${q.killed}`, `민간인 ${q.safe}/${q.civN}명 확보`, R.events.length ? `부당한 무력 사용 ${R.events.length}건 (${bad}점)` : '부당한 무력 사용 없음'] : ['최종 시험은 건너뛰었습니다'],
        btns: [{ t: '현장 진압 시작', primary: true, go: (p2) => { location.href = raidUrl(getRaidMap(), T ? 'touch' : p2); } }, { t: '시험 다시 보기', go: (p2) => { if (p2 === 'mouse' && !T) lockPointer(); raidTutRun(T ? 'touch' : p2, 'exam'); } }, { t: '로비로', go: () => { location.href = location.pathname; } }] });
    }, from);
  };
  const tutWelcome = () => {
    tutAsk = true; menu.hideAll(); const skip = (n) => { tutAsk = false; tutNext = n; setTutDone('basic'); menu.show('title'); afterTut(); };
    tutScreen({ tag: 'TASK FORCE 09', title: '환영합니다, 신입 대원', text: '작전에 나가기 전에 훈련소 캠프 스톤 메사에서 기본 훈련을 받습니다. 한 단계씩 따라 하면 되고, 아는 단계는 건너뛸 수 있습니다.', list: ['장애물 코스 · 실탄 포복 · 부상 치료', '권총과 소총 · 수류탄 · 살아 있는 감염체', '공중 지원 · 증원 · 기관총 투하 · 최종 시험'],
      btns: [{ t: '훈련 시작', primary: true, go: (pt) => start('tut', pt) }, { t: '건너뛰기', go: () => skip('') }, { t: '이미 계정이 있음', go: () => skip('login') }] });
  };
  // 합동 정찰 (멀티 M1): 적 · 목표 없이 같은 맵을 같이 돌아다님. 모두 시작 지점 옆에 분대 순서대로 섬
  const beginCoop = (pt) => {
    awarded = false; applyLoadout();
    if (gameMode === 'campaign') mission.stop();
    strike.stop(); zombies.clear(); weapons.clearGear(); projectiles.clear?.();
    gameMode = 'coop'; hud.stealthMode = false; campUi(false); fx.env?.({});
    if (!ZONE) dummies.setAI(false);
    hud.killLabel = '표적 처치'; hud.scoreFn = null; $('dead').classList.add('red');
    $('modeLabel').textContent = MODE_LABEL.coop;
    const s = level.spawn, k = (coop.net?.slot || 0) - 1.5, a = s.yaw || 0;
    player.spawn = { ...s, x: s.x + Math.cos(a) * k * 1.8, z: s.z - Math.sin(a) * k * 1.8 };
    player.respawn(); weapons.refill();
    play(pt);
  };
  // 급습 같이 하기 (R4): 방장이 사람을 배치 → 참가자는 배치를 받아 같은 작전 지도를 봄 → 방장이 진입을 누르면 모두 함께
  let raidPt = 'mouse';
  const beginRaidCo = (op, pt) => {
    raidPt = pt || 'mouse'; raidInit();
    const host = coop.net.role === 'host'; if (host) people.setup(SEED);
    if (!LITE) avatars.makeLight(); avatars.shield = () => { const g = weapons.models.shield?.group.clone(true); g?.traverse(o => { o.frustumCulled = true; }); return g; };
    cr.begin(op);
    if (host) { raidBrief(false); return; }
    state = 'loading'; input.active = false; $('loading').hidden = false; $('loading').classList.add('op'); $('loadFill').style.width = '40%'; $('loadText').textContent = '방장에게서 작전 정보를 받는 중…';
  };
  const raidCrew = () => (coop.net?.roster || []).map(r => ({ slot: r.slot, name: r.name, me: r.slot === cr.slot, ...cr.kits.get(r.slot) }));
  const raidBrief = (run) => {
    $('loading').hidden = true; $('loading').classList.remove('op'); state = 'rplan'; const host = cr.host, ready = () => host || !!cr.kits.get(cr.slot)?.r;
    raidPlan.open({ seed: SEED, intel: { ...people.intel(), flash: WEAPONS.flash?.count ?? 1 }, stims: raidStims(), best: account.raidBest(RMAP), touch: uiMode === 'touch', mp: { host, run } },
      { go: (kit, p2) => { if (p2) raidPt = p2; if (cr.phase === 'run') raidGo(kit, raidPt); else if (host) cr.go(); else cr.setKit(kit, !ready()); },
        change: (kit) => cr.setKit(kit, ready()), lobby: () => { raidPlan.close(); quit(); coop.open(); } });
    cr.setKit(raidPlan.kit, host);
  };
  // 같은 진입구를 고른 사람끼리 옆으로 벌려 섬 (벽 · 낭떠러지면 가운데로)
  const raidStand = (E) => {
    const L = [...cr.kits].filter(([, k]) => k.e === E.id).map(([s]) => s).sort(), i = Math.max(0, L.indexOf(cr.slot)), c = Math.cos(E.yaw), s = Math.sin(E.yaw), y = E.y || 0;
    const [r, b] = [[0, 0], [0.95, 0.25], [-0.95, 0.25], [0, 1.1]][i % 4], dx = c * r + s * b, dz = -s * r + c * b, len = Math.hypot(dx, dz);
    if (!len) return [E.x, E.z];
    const h = physics.ray({ x: E.x, y: y + 1, z: E.z }, { x: dx / len, y: 0, z: dz / len }, len + 0.4, player.collider, PLAYER_QUERY), g = physics.ray({ x: E.x + dx, y: y + 0.8, z: E.z + dz }, { x: 0, y: -1, z: 0 }, 1.2, player.collider, PLAYER_QUERY);
    return h || !g ? [E.x + (i - 1.5) * 0.12, E.z] : [E.x + dx, E.z + dz];
  };
  // 내가 쓰러짐 · 일어남 · 전투 불능
  const raidSelf = (st) => {
    if (st !== 'up') { if (raid.lightOn) raid.setLight(false, false); weapons.interrupt?.(); grenades.hidePreview(); input.releaseTouches(); if (nvOn) setNV(false, false); }
    if (st === 'down') { audio.hurt(); hud.toast('', 0.01); } else if (st === 'up') { injuries.reset(); audio.pickup(); hud.toast('일어남 — 치료 주사기로 회복하세요', 2.2); }
    weapons.hidden = st !== 'up';
  };
  // 쓰러짐 · 관전 안내 (화면 아래)
  let downKey = '';
  const raidDownHud = () => {
    const el = $('raidDown'), on = cr.on && cr.phase === 'run' && !cr.up; document.body.classList.toggle('raidDowned', on && cr.me.st === 'down'); document.body.classList.toggle('raidSpec', on && cr.me.st === 'out'); avatars.spec = on && cr.me.st === 'out' ? cr.spec ?? -1 : -1;
    if (!on) { if (!el.hidden) { el.hidden = true; downKey = ''; } return; }
    const m = cr.me, h = m.st === 'down' && cr.helper(), T = uiMode === 'touch', sp = m.st === 'out' ? cr.mem.get(cr.spec) : null;
    const t = m.st === 'down' ? ['쓰러짐', h ? `${h.name} 이(가) 일으키는 중` : '동료가 다가와 일으켜 줄 수 있습니다'] : [sp ? `${sp.name} 관전 중` : '전투 불능', sp ? cr.ups().length > 1 ? `${T ? '오른쪽 버튼' : '클릭 · F'}: 다음 동료` : '작전이 끝날 때까지 지켜봅니다' : '볼 수 있는 동료가 없습니다'];
    const n = m.st === 'down' ? Math.ceil(m.bleed) : '', k = t.join('|') + n + !!h; if (k === downKey) return; downKey = k;
    el.hidden = false; el.className = m.st === 'down' ? h ? 'down help' : 'down' : 'out'; el.children[0].textContent = t[0]; el.children[1].textContent = n; el.children[2].textContent = t[1]; el.children[3].firstChild.style.width = m.st === 'down' ? m.bleed / m.max * 100 + '%' : 0;
  };
  // 멈춘 동안에도 (같이 하는 급습) 세계는 계속 돎: 방장이 멈추면 모두 멈추지 않게
  const raidBg = (dt, now) => {
    acc += dt; let n = 0;
    while (acc >= STEP && n < 5) { player.fixedUpdate(STEP, { move: { x: 0, y: 0 }, sprint: false, ads: false }); physics.world.step(); dummies.afterStep(); acc -= STEP; n++; }
    if (n === 5) acc = 0;
    physics.sync(); player.update(dt, now); placeCamera(acc / STEP, dt);
    grenades.update(dt, explode, { dummies, vehicles }); updateBooms(dt);
    dummies.update(dt, player.position(), acc / STEP); raid.update(dt); effects.update(dt);
    if (player.dead) cr.goDown();
  };
  // 급습 작전 (R3): 작전 지도(평면도 · 브리핑 · 진입구 · 장비) → 진입 → 건물 확보 / 철수 · 사망 = 실패 → 결과 화면 · 보상
  let raidWhy = null, raidKit = null;
  const raidStims = () => (coop.net?.active ? RAID_STIMS_MP : RAID_STIMS) + (opFx.stims > 4 ? 1 : 0);
  // ───── 하던 게임 저장 · 이어하기 (modes/resume.js) ─────
  const RUN_ID = { map: MAPID || '', rm: RMAP || '', seed: ZONE || RAID ? SEED : '', diff: ZONE ? BUILT_DIFF : '', mp: MPMAP || RMP ? 1 : '', mis: CUR_MIS ? CUR_MIS.id : '' };
  const snapRun = () => {
    if (rtut || TUTC) return null;
    const base = { id: RUN_ID, v: VERSION };
    if (coop.net?.active) return coop.inGame && coop.net.role === 'guest' ? { ...base, ph: 'room', mode: 'room', code: coop.net.code, did: coop.did, name: `멀티 방 ${coop.net.code}` } : null;   // 참가자: 방으로 다시 들어감 (방장이 꺼지면 방이 없어짐)
    const p = player.position(), n = (v) => Math.round(v * 1000) / 1000;
    const pl = () => ({ p: [n(p.x), n(player.feetY()), n(p.z)], yaw: n(player.yaw), pitch: n(player.pitch), hp: Math.round(player.health), ar: Math.round(player.armor), stims: player.stims, inj: injuries.save(), crouch: player.stance ? 1 : 0, dead: player.dead || state === 'dead' ? 1 : 0,
      w: weapons.saveRun(), stats: { ...stats }, runK: { ...runK }, nv: nvOn ? 1 : 0 });
    const live = state === 'playing' || state === 'paused' || state === 'dead';
    if (gameMode === 'raid' && people?.on) {
      if (state === 'rplan') return { ...base, mode: 'raid', ph: 'plan', name: `현장 진압 · ${opName(SEED)}` };
      if (!live || people.done || player.dead || state === 'dead') return null;
      return { ...base, mode: 'raid', ph: 'run', name: `현장 진압 · ${opName(SEED)}`, time: people.time, kit: raidKit, pl: pl(), raid: { ppl: people.saveRun(), doors: raid.doors?.saveRun(), light: raid.lightOn ? 1 : 0 } };
    }
    if (gameMode === 'pve' && strike.active && !strike.over && strike.variant === 'zombie' && opRun) {
      const b2 = { ...base, mode: 'pvez', name: `좀비 작전 · ${opRun.m.free ? '' : missionPlace(opRun.m) + ' · '}${strike.op?.name || ''}`, runSeed, op: { m: opRun.m } };
      if (state === 'plan' && strike.planning) return { ...b2, ph: 'plan' };
      if (!live || strike.planning) return null;
      return { ...b2, ph: 'run', time: strike.t, pl: pl(), pve: strike.saveRun() };
    }
    if (gameMode === 'range' && live && !CAMPUI) return { ...base, mode: 'range', ph: 'run', name: '사격장', pl: pl() };
    return null;
  };
  let goodT = 0;
  const saveRun = () => { try { const c = snapRun(); if (c) { c.tries = goodT > 30 ? 0 : resume.tries | 0; resume.write(c); } } catch (e) { console.warn('이어하기 저장', e); } };
  // 플레이어 · 무기 되돌리기 (모드가 시작된 뒤)
  const loadPlayer = (cp) => {
    const m = cp.pl; Object.assign(stats, m.stats); runK = { ...m.runK };
    weapons.loadRun(m.w);
    if (cp.mode === 'pvez' && (cp.pve.drop || m.dead)) { if (m.dead && !cp.pve.drop) strike.dropAt(m.p[0], m.p[2]); return; }   // 강하 중이었거나 쓰러져 있었으면: 다시 강하
    const sp = player.spawn; player.spawn = { x: m.p[0], y: m.p[1], z: m.p[2], yaw: m.yaw }; player.respawn(); player.spawn = sp;
    player.pitch = m.pitch; player.health = Math.min(player.healthMax, Math.max(1, m.hp)); player.armor = Math.min(player.armorMax, m.ar); player.stims = m.stims; if (cp.mode === 'raid') injuries.load(m.inj);
    if (m.crouch) player.setStance(1);
    if (m.nv) setNV(true, false);
  };
  const resumePause = () => {
    goodT = 0; pause();
    $('pauseTitle').textContent = '이어서 하기'; $('pauseNote').hidden = false;
    $('pauseNote').innerHTML = '게임이 갑자기 끊겨 마지막 상태로 되돌렸습니다.<br>지금은 멈춰 있습니다. 준비되면 <b>계속하기</b>를 누르세요.' + (sessionLow ? '<br>메모리가 모자라 이번 접속만 화질을 낮췄습니다.' : '');
  };
  const resumeRun = (cp) => {
    resume.tried(cp); resume.tries = cp.tries; window.__diag?.add('이어하기', `${cp.name} · ${cp.ph} · ${cp.tries}번째`);
    if (cp.mode === 'room') { resume.clear(); coop.rejoin(cp.code, cp.did); return; }
    if (cp.mode === 'raid') { beginRaid(null); if (cp.ph !== 'run') return; raidGo(cp.kit, null); people.loadRun(cp.raid.ppl); raid.doors?.loadRun(cp.raid.doors); if (cp.raid.light) raid.setLight(true, false); }
    else { start(cp.mode, null, cp); if (cp.mode !== 'range') return; }   // 좀비 작전은 로딩이 끝난 뒤 스스로 멈춤
    loadPlayer(cp);
    for (let i = 0; i < 90; i++) { physics.world.step(); physics.sync(); dummies.update(1 / 60, camera.position); }   // 쓰러진 사람 · 놓친 총이 자리를 잡게
    placeCamera(1, 1 / 60); resumePause();
  };
  const raidInit = () => {
    if (gameMode === 'campaign') mission.stop();
    strike.stop(); zombies.clear(); weapons.clearGear(); projectiles.clear?.();
    gameMode = 'raid'; hud.stealthMode = false; campUi(false); fx.env?.({});
    dummies.setCampaign();
    raid.start(); raidWhy = null;
    menu.hideAll(); $('hud').hidden = true; operator.root.visible = false;
    state = 'rplan'; input.active = false; input.releaseTouches();
    if (document.pointerLockElement) document.exitPointerLock();
  };
  const beginRaid = (pt) => {
    raidInit(); people?.setup(SEED);   // 배치를 먼저 해야 정찰 정보(성향 · 인질 층)를 보여 줌
    raidPlan.open({ seed: SEED, intel: { ...people.intel(), flash: WEAPONS.flash?.count ?? 1 }, stims: raidStims(), best: account.raidBest(RMAP), touch: uiMode === 'touch' },
      { go: (kit, p2) => raidGo(kit, p2 || pt), lobby: () => { raidPlan.close(); quit(); }, map: (id) => { setRaidMap(id); location.href = raidUrl(id, pt); } });
  };
  const raidGo = (kit, pt) => {
    raidPlan.close(); raidKit = { ...kit }; awarded = false;
    applyLoadout();
    hud.shortOf = (k) => weapons.gear.def(k)?.short; weapons.gear.start({ shield: kit.shield === 'on' }); weapons.fixLoadout('rifle', 'pistol');   // 소음기 소총 + 소음 권총
    const A = ARMOR_KIT[kit.armor] || ARMOR_KIT.mid;   // 방탄: 무거울수록 단단하고 느림
    player.armorMax = Math.round(opFx.armorMax * A.armor * RAID_ARMOR); player.healthMax = RAID_HP; player.stimMax = raidStims(); player.speedMul = opFx.speedMul * A.speed; hud.armorMax = player.armorMax;
    hud.killLabel = '처치'; hud.scoreFn = null; $('dead').classList.add('red');
    $('modeLabel').textContent = MODE_LABEL.raid;
    const E = level.raid.entries.find(e => e.id === kit.entry) || level.raid.entries[0];
    const [ex, ez] = cr.on ? raidStand(E) : [E.x, E.z];
    player.spawn = { x: ex, y: E.y || 0, z: ez, yaw: E.yaw }; player.respawn(); weapons.refill(); injuries.start();
    weapons.banned = new Set([SLOT_ORDER[5], SLOT_ORDER[3], ...(kit.shield === 'on' ? ['rifle'] : [])]);   // 급습: 근접 무기 · 수류탄 없음 (섬광탄만) · 방패를 들면 소총도 없음
    weapons.select(kit.shield === 'on' ? 'pistol' : 'rifle');
    Object.assign(stats, { shots: 0, hits: 0, kills: 0, heads: 0 });
    if (!cr.guest) people.time = 0;
    play(pt === 'touch' || pt === 'pen' ? 'touch' : 'mouse');
    audio.radio?.();
    hud.toast(`${E.name}으로 진입 — ` + (pt === 'touch' || pt === 'pen' ? '행동 버튼: 외치기 · 문 · 수갑(길게) · 보고 · 회수 / 문 앞 램 · ◀ ▶ 기울이기 · 손전등' : 'F: 외치기 · 문 · 수갑(길게) · 보고 · 회수 / G 배터링 램 · Q/E 기울이기 · T 손전등'), 6);
    if (cr.on && cr.late) { cr.goDown(); cr.out(); hud.toast('쓰러진 채 나갔던 작전 — 이번 판은 관전합니다', 4); }
  };
  // 건물 확보: 무전 · 목소리가 나갈 틈을 두고 결과 화면
  const raidFinish = () => { setTimeout(() => { if (gameMode === 'raid' && (state === 'playing' || state === 'paused')) raidEnd('ok'); }, 2600); };
  // 사망: 잠깐 쓰러진 화면 → 결과
  const raidDie = () => {
    if (rtut) { player.respawn(); injuries.reset(); weapons.refill(); if (!rCourse.died()) hud.toast('쓰러짐 — 이 단계부터 다시', 2.4); return; }
    resume.clear();
    raidWhy = 'dead';
    $('deadTitle').textContent = '작전 실패'; $('deadText').textContent = '대원이 쓰러졌습니다.';
    $('deadNote').textContent = '결과 보고로 넘어갑니다…'; $('deadNote').hidden = false; $('deadBtns').hidden = true;
    if (document.pointerLockElement) document.exitPointerLock();
    state = 'dead'; deadT = 0; input.active = false; input.releaseTouches(); menu.show('dead'); grenades.hidePreview(); $('clickHint').hidden = true;
  };
  const raidEnd = (why, by = 0) => {
    if (rtut || gameMode !== 'raid' || !people || state === 'result' || cr.guest) return;   // 참가자: 방장이 보낸 결과로 (raidShow)
    raidWhy = null;
    const T = people.tally(), ok = why === 'ok' && !T.hosDead;
    const s = people.score(); people.done = true;
    if (!ok) s.grade = 'F';
    const why2 = { dead: '대원 사망', down: '분대 전원 쓰러짐', abort: '철수 — 건물을 확보하지 못함', ok: '인질 사망', kid: (cr.on ? `${cr.nameOf(by)} · ` : '') + '어린이를 연달아 쏨' }[why] || why, m = { ok, w: why2, s, T, tm: people.time, dq: why === 'kid' ? by + 1 : 0 };   // dq: 실격시킨 대원 번호 + 1
    if (cr.on) { cr.finish(m); coop.finished(); }
    raidShow(m);
  };
  const raidShow = ({ ok, w: why2, s, T, tm: time, dq = 0 }) => {
    const mp = cr.on; people.done = true; raidWhy = null; if (mp) { avatars.spec = -1; weapons.hidden = false; document.body.classList.remove('raidDowned', 'raidSpec'); $('raidDown').hidden = true; downKey = ''; }
    const acc = stats.shots ? Math.round(stats.hits / stats.shots * 100) : 0;
    const prev = account.raidBest(RMAP), rec = { grade: s.grade, total: s.total, time };
    const isNew = ok && account.saveRaid(RMAP, rec);
    state = 'result'; input.active = false; input.releaseTouches(); grenades.hidePreview(); $('clickHint').hidden = true;
    if (document.pointerLockElement) document.exitPointerLock();
    menu.show('result');
    showRaidResult({ ok, dq, why: why2, name: opName(SEED), s, time, kills: stats.kills, heads: stats.heads, shots: stats.shots, hits: stats.hits, acc, ...T, best: prev, isNew, mp });
    if (dq && dq - 1 === (mp ? cr.slot : 0)) { resume.clear(); awarded = true; return; }   // 실격: 쏜 사람은 경험치 · 코인 없음
    grant('raid', { ok, total: s.total, grade: s.grade, kills: stats.kills, heads: stats.heads, arrested: T.arrested }, ok);
  };
  $('btnRaidOut').addEventListener('click', () => { if (state === 'paused' && gameMode === 'raid') raidEnd(people.clearLeft != null ? 'ok' : 'abort'); });   // 모두 확보한 뒤면 성공으로
  const raidRetry = (pt) => { location.href = raidUrl(RMAP, pt); };
  const myNetState = () => {
    const p = player.position(), v = player.vel, r2 = (x) => Math.round(x * 100) / 100, r3 = (x) => Math.round(x * 1000) / 1000;
    return { ts: Math.round(performance.now()), p: [r2(p.x), r2(player.feetY()), r2(p.z)], v: [r2(v.x), r2(v.z)], yaw: r3(player.yaw), pitch: r3(player.pitch),
      st: player.stance, run: player.sprinting ? 1 : 0, ads: weapons.current?.adsAmount?.() > 0.5 ? 1 : 0, dead: player.dead || state === 'dead' ? 1 : 0, drop: strike.drop ? 1 : 0, ...(pveh.fly ? { tb: 1 } : {}), ...(pveh.ride?.v.post ? { pm: 1 } : {}), board: strike.boarded ? 1 : 0, ...cr.state(), ...(weapons.pack ? { bp: weapons.pack.key, ...(weapons.pack.key === 'suppack' ? { bn: weapons.pack.fuel } : {}) } : {}),
      ch: strike.drop ? (player.chute === 'free' ? 2 : player.chute === 'open' ? 3 : 1) : 0 };   // 강하: 1 수송기 안 · 2 자유 낙하 · 3 낙하산
  };
  const pause = () => {
    if (state !== 'playing') return;
    $('clickHint').hidden = true; $('pauseTitle').textContent = '일시정지'; $('pauseNote').hidden = true;
    state = 'paused'; input.active = false; input.releaseTouches(); if (cr.on) { raid.rest(0); $('pauseNote').hidden = false; $('pauseNote').textContent = '같이 하는 중이라 작전은 계속 진행됩니다.'; }
    $('btnRaidOut').hidden = rtut || cr.guest || !(gameMode === 'raid' && people && !people.done);
    if (weapons.flaming) { weapons.flaming = false; audio.flame?.(false); }
    if (weapons.spinV) { weapons.spinV = 0; audio.spin?.(0); }
    menu.show('pause');
    if (document.pointerLockElement) document.exitPointerLock();
  };
  // 야간 투시경 (V / 터치 버튼)
  let nvOn = false;
  const setNV = (on, sound = true) => {
    nvOn = on; post.setNV(on); if (sound) audio.nv(on);
    $('nvTag').hidden = !on; $('tNV').classList.toggle('lit', on);
  };
  const quit = () => {
    if (STORY || CHAP) { mission.stop(); location.href = location.pathname; return; }   // 이야기 맵에는 로비를 두지 않음
    if (rtut) { setTutDone('raid'); location.href = location.pathname; return; }   // 훈련 건물에는 로비를 두지 않음
    if (tutClean()) { if (tutNext === 'later' && account.needsLogin) account.guest(); location.href = location.pathname; return; }   // 훈련소에도 (계정 만들기는 로비로 돌아가면 저절로 물어봄)
    grenades.clearGhosts?.(); cfx.clear();
    if (gameMode === 'range' && stats.kills) grant('range', stats);
    if (gameMode === 'coop' || cs.on || cr.on) coop.quitGame();
    if (cr.on) { cr.end(); weapons.hidden = false; raidDownHud(); $('loading').hidden = true; $('loading').classList.remove('op'); }
    raid.stop(); injuries.stop(); resume.clear();
    if (hud.shortOf) { weapons.gear.stop(); weapons.fixLoadout(null); hud.shortOf = null; player.healthMax = 100; }   // 급습에서 고정했던 무기 · 체력을 되돌림
    weapons.banned = new Set();
    cs.end();
    saveRecord(); mission.stop(); strike.stop(); zombies.clear(); $('dead').classList.add('red'); if (nvOn) setNV(false, false); campUi(false);
    state = 'title'; input.active = false; $('hud').hidden = true; operator.root.visible = true; $('clickHint').hidden = true;
    operator.brain = null; operator.root.position.set(OP.x, OP.y, OP.z); operator.root.rotation.y = Math.PI;
    if (document.pointerLockElement) document.exitPointerLock();
    player.spawn = level.spawn; player.respawn(); weapons.refill();
    if (CAMPUI) { dummies.setCampaign(); buildCampMenu(); } else if (ZONE || RAID) dummies.setCampaign(); else dummies.setAI(false);
    Object.assign(stats, { shots: 0, hits: 0, kills: 0, heads: 0 });
    menu.show('title'); showBest(); lobbyPanel?.();
    if (AAR.pending) AAR.run('닫기', () => {});   // 방이 닫히는 등 정산을 못 보고 로비로 온 경우
    war.sync(); warSoon();
  };
  // 전체화면: 지원하지 않는 브라우저(아이패드 Chrome 등)는 '홈 화면에 추가' 안내
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const fsHelp = () => { if (state === 'playing') pause(); menu.open('fsHelp'); };
  const fullscreen = () => {
    const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (isFull()) { fsOptOut = true; (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    if (!req || !(document.fullscreenEnabled || document.webkitFullscreenEnabled)) { fsHelp(); return; }
    try { const p = req.call(el); p?.catch?.(fsHelp); } catch (e) { fsHelp(); }
  };
  // 조용히 전체화면 시도 (사용자 탭 안에서만 허용됨, 실패해도 안내창은 띄우지 않음)
  let fsOptOut = false;   // 직접 전체화면을 끄면 이번 접속 동안은 다시 켜지 않음
  const tryFull = () => {
    if (!settings.autoFull || fsOptOut || isFull() || standalone) return;
    const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req || !(document.fullscreenEnabled || document.webkitFullscreenEnabled)) return;
    try { const p = req.call(el, { navigationUI: 'hide' }); p?.catch?.(() => {}); } catch (e) {}
  };
  // 처음 화면을 누르는 순간 전체화면으로 (브라우저는 탭·클릭 없이 전체화면을 허용하지 않음)
  { const first = (e) => { if (e.target.closest?.('.fsLabel, #fullBtn, #btnFull')) return; for (const ev of ['click', 'touchend']) document.removeEventListener(ev, first, true); tryFull(); };
    for (const ev of ['click', 'touchend']) document.addEventListener(ev, first, true); }
  const fsLabels = () => { for (const b of document.querySelectorAll('.fsLabel')) b.textContent = isFull() ? '전체화면 끄기' : '전체화면'; };
  // 아이패드 브라우저(홈 화면 앱이 아닐 때): 타이틀에 '홈 화면에 추가' 안내 (닫으면 다시 안 보임)
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  const a2hsOff = (() => { try { return localStorage.getItem('cityfront.a2hs.off') === '1'; } catch (e) { return false; } })();
  //   v0.17: 터치 기기 브라우저면 모두 권장 안내 (닫으면 이번 접속만 숨김 · 사흘 뒤 다시) · 안드로이드 크롬은 '지금 추가' 버튼으로 바로 설치
  const a2hsSnooze = (() => { try { return Date.now() - (+localStorage.getItem('cityfront.a2hs.t') || 0) < 3 * 864e5; } catch (e) { return false; } })();
  void a2hsOff;
  if ((device.isIOS || device.isTouch) && !standalone && !a2hsSnooze) $('a2hs').hidden = false;
  if (device.isIOS) $('a2hsHow').innerHTML = '위쪽 <b>공유 버튼</b>(네모 위 화살표) → <b>홈 화면에 추가</b> → 홈 화면의 CITY FRONT 아이콘으로 실행';
  let a2Prompt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); a2Prompt = e; $('a2hsGo').hidden = false; });
  $('a2hsGo').addEventListener('click', async () => { if (!a2Prompt) return; a2Prompt.prompt(); try { await a2Prompt.userChoice; } catch (e) {} a2Prompt = null; $('a2hs').hidden = true; });
  $('a2hsX').addEventListener('click', () => { $('a2hs').hidden = true; try { localStorage.setItem('cityfront.a2hs.t', String(Date.now())); } catch (e) {} });
  document.addEventListener('fullscreenchange', fsLabels); document.addEventListener('webkitfullscreenchange', fsLabels);
  // 터치 플레이 중 전체화면이 저절로 풀리면 (시스템 끌기 동작 · 화면 위쪽 버튼 실수 등): 다음 터치 때 조용히 다시 켬
  let fsLost = false;
  //   브라우저는 전체화면을 '강제 고정'할 수 없음 (두 손가락 동시 조작을 오므리기로 보고 끄는 브라우저도 있음) → 풀리는 즉시 다음 손 뗌에 다시 켬 (메뉴·로비 포함)
  const fsWatch = () => { if (!isFull() && !fsOptOut && settings.autoFull && (uiMode === 'touch' || device.isTouch)) fsLost = true; };
  document.addEventListener('fullscreenchange', fsWatch); document.addEventListener('webkitfullscreenchange', fsWatch);
  const fsBack = (e) => { if (!fsLost || isFull()) return; if (e?.target?.closest?.('.fsLabel, #fullBtn, #btnFull')) return; fsLost = false; tryFull(); };
  for (const ev of ['pointerup', 'touchend', 'click']) document.addEventListener(ev, fsBack, true);
  // 플레이 중 손가락 끌기가 브라우저 동작(전체화면 끄기·뒤로 가기·당겨서 새로고침)으로 넘어가지 않게
  $('touch').addEventListener('touchmove', e => { if (state === 'playing' && e.cancelable) e.preventDefault(); }, { passive: false });
  const retry = (pt) => {
    if (cs.on) { quit(); setTimeout(() => coop.open(), 0); return; }   // 멀티 강습: 방으로 (방장이 다시 출격)
    if (gameMode === 'coop') beginCoop(pt);
    else if (gameMode === 'campaign') { mission.retry(); play(pt); }
    else if (gameMode === 'pve' && strike.variant === 'zombie' && opEnd === 'won') toMap(pt);
    else if (gameMode === 'pve') start(strike.variant === 'zombie' ? 'pvez' : 'pve', pt);
    else { retryRange = true; try { start('range', pt); } finally { retryRange = false; } }
  };
  const toMap = (pt) => { quit(); openWarMap({ pointer: pt }); };
  $('btnDeadMap').addEventListener('click', (e) => { audio.init(); const pt = e.pointerType; leave('다른 임무 고르기', () => toMap(pt)); });
  const menu = new Menu({ action: (k, pt) => menuAct(k, pt), start, resume: play, retry: (pt) => leave($('btnRetry').textContent, () => retry(pt)), quit: () => { if (gameMode === 'range' && stats.kills) grant('range', stats); leave('로비로', quit); }, fullscreen,
    resultNext: () => leave($('btnResNext').textContent, () => { if (missionDef?.next) location.href = location.pathname + missionDef.next.url; }),
    campaign: () => { location.href = location.pathname + '?map=campaign'; },
    resultRetry: (pt) => leave($('btnResRetry').textContent, () => gameMode === 'raid' ? (cr.on ? (quit(), coop.open()) : raidRetry(pt)) : STORY ? storyGo(false, pt) : startMission(missionDef, null, pt)) });
  // 설정 화면의 버튼: 튜토리얼 다시 하기 · 계정 (로비에서만)
  const menuAct = (k, pt) => {
    if (k === 'acct') { acctUI.open(false, 'up'); return; }
    if (state !== 'title') { const b = menu.ctrls['@' + k].input, t = b.textContent; b.textContent = '로비에서 할 수 있음'; b.disabled = true; setTimeout(() => { b.textContent = t; b.disabled = false; }, 1600); return; }
    start(k === 'tutRaid' ? 'rtut' : 'tut', pt === 'touch' || pt === 'pen' ? 'touch' : 'mouse');
  };
  // 이 맵의 임무를 이미 깼는지
  const misDone = () => { if (!CUR_MIS) return false; const q = eco.opState(CUR_MIS.st, CUR_MIS.diff, CUR_MIS.ar); return q.gen !== CUR_MIS.gen || !!(q.mask >> CUR_MIS.i & 1); };
  const coop = setupCoop({ ver: VERSION, account, settings, audio,
    mapOp: () => RAID ? { map: 'raid', rm: RMAP, seed: SEED, mp: RMP ? 1 : 0 } : ({ map: ZONE ? 'zone' : CAMPUI ? MAPID : '', seed: ZONE ? SEED : 0, diff: ZONE ? BUILT_DIFF : 0, mp: MPMAP ? 1 : 0, mis: CUR_MIS ? CUR_MIS.id : '' }),
    onStart: (net) => { menu.hideAll(); const pt = device.isTouch ? 'touch' : coop.pt; if (net?.op?.mode === 'pvez') beginCoopStrike(net.op, pt); else if (net?.op?.mode === 'raid' && RMP) beginRaidCo(net.op, pt); else beginCoop(pt); },
    onEnd: () => { raidPlan?.close(); if ((gameMode === 'coop' || cs.on || cr.on) && state !== 'title' && state !== 'result') quit(); },
    onMsg: (m) => { if (!cfx.onMsg(m) && !cr.onMsg(m)) cs.onMsg(m); }, onZs: (m) => (m.r ? cr : cs).onZs(m),
    canZombie: () => MPMAP,
    raid: { maps: RAID_MAPS, here: () => RMP, pick: getRaidMap, set: setRaidMap, url: (o) => `?map=raid&rm=${raidMapById(o.rm).id}&seed=${o.seed | 0}&mp=1` },
    mission: () => CUR_MIS && { ...CUR_MIS, place: missionPlace(CUR_MIS), name: MIS_NAME(CUR_MIS.key), dname: DIFFS[BUILT_DIFF].name, done: misDone(), url: missionUrl(CUR_MIS, true) },
    missionInfo: (op) => { const m = missionById(op?.mis, op?.diff); return m && { ...m, place: missionPlace(m), name: MIS_NAME(m.key), dname: DIFFS[m.diff].name }; },
    urlOf: (m) => missionUrl(m, true), pickMission: (pt) => openWarMap({ room: true, pointer: pt }),
    // 작전 종류 · 조건은 고른 임무 그대로 · kth: 방장 진행도로 몇 번째 임무인지 (모두 같은 토큰)
    prepOp: (mode) => { if (mode !== 'pvez') return {}; const m = CUR_MIS || freeMission(), q = CUR_MIS && eco.opState(m.st, m.diff, m.ar), k = q ? [0, 1, 2].filter(i => q.mask >> i & 1).length + 1 : 1; return { run: 1 + Math.floor(Math.random() * 2e9), key: m.key, mods: m.mods, diff: BUILT_DIFF, kth: k }; },
    toast: (m) => hud.toast(m, 2.5) });
  coop.setDist((slot) => avatars.dist(slot, camera));
  loadOperator(settings.operator, operatorTpl).then(() => setOperator(ownTpl())).catch(() => {});
  coop.setState((slot) => { const m = cr.on && cr.phase === 'run' && cr.mem.get(slot); return !m || (m.st === 'up' && m.here) ? null : m.st === 'down' ? { t: `쓰러짐 ${Math.ceil(m.bleed)}`, c: 'dn' } : m.st === 'out' ? { t: '전투 불능', c: 'out' } : { t: '신호 없음', c: 'out' }; });
  // 터치는 click 이 늦거나 안 오는 경우가 있어 누르는 즉시 일시정지
  $('pauseBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pause(); });
  $('fullBtn').addEventListener('pointerdown', e => e.stopPropagation());
  $('fullBtn').addEventListener('click', e => { e.stopPropagation(); fullscreen(); });
  $('btnFullP').addEventListener('click', () => fullscreen());
  // 무기 칸 탭으로 무기 바꾸기 (아이패드)
  $('slots').addEventListener('pointerdown', e => { const d = e.target.closest('[data-slot]'); if (d && state === 'playing') { e.preventDefault(); weapons.selectSlot(+d.dataset.slot); } });

  const saveRecord = () => {
    const b = loadBest() || { kills: 0, acc: 0 };
    const acc = stats.shots ? Math.round(stats.hits / stats.shots * 100) : 0;
    if (stats.kills > b.kills) { b.kills = stats.kills; b.acc = acc; saveBest(b); }
  };
  // 캠페인: 이야기 장 고르기 (장마다 다른 맵으로 불러옴)
  const CHAPTERS = [
    { id: 'p1', no: '프롤로그', title: '잔향의 항로', sub: '중대 전초기지 에코 // 22:40', img: 'camp_p1.jpg', desc: '본편으로부터 6년 전. 비 내리는 밤, 소대장 레이스가 마지막 순찰을 나선다. 무전 너머에는 통신 담당 헤이즈 하사가 있다. 근무가 끝나면 같이 따뜻한 것을 마시기로 했다.', foot: [['주인공', '레이스'], ['인원', '1명'], ['주의', '부상 · 유혈 묘사']] },
    { id: 'bt', no: '본편 1', title: '항만 잠입', sub: '포트 그레이헤이븐 · 메릴랜드주 // 02:40', img: 'mis_1.jpg', url: '?map=campaign&go=bt', desc: '6년 뒤. 무장 용병 조직 카론 PMC가 산업 항구 포트 그레이헤이븐을 점거했다. 레이스 대위는 고무보트로 서쪽 외곽 부두에 상륙해, 보초를 피해 제1 관제탑까지 접근한다.', foot: [['주인공', '레이스'], ['인원', '1명']] },
    { id: 'c2', no: '본편 2', title: '준비 중', sub: '다음 업데이트', img: 'mis_x.jpg', soon: true, desc: '다음 업데이트에서 이어집니다.', foot: [] },
  ];
  const showBest = () => {
    const b = loadBest(), parts = [];
    if (b) parts.push(`처치 ${b.kills} · 명중률 ${b.acc}%`);
    $('bestLine').textContent = parts.length ? `이 기기 최고 기록: ${parts.join(' / ')}` : '';
    // 프로필 카드 (이 기기 기록)
    const cs = loadCampaign(), CH = CHAPTERS.filter(c => !c.soon), done = CH.filter(c => cs[c.id]?.best || cs[c.id]?.done).length;
    const L = account.level;
    $('acctLabel').textContent = account.user ? account.user.email : '게스트 · 로그인'; menu.ctrls['@acct'].input.textContent = account.user ? '내 계정' : '만들기 · 로그인';
    $('clProfile').innerHTML = `<div class="pfTop"><i class="pfAv"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg><u></u></i><div class="pfId"><b>${account.callsign}</b><span>LV. ${L.lv}${account.stateShort}</span></div></div>
      <div class="pfXp"><div class="pfBar"><span style="width:${Math.round(L.frac * 100)}%"></span></div><em>${lvLine(L).replace(/^Lv \d+ · /, '')}</em></div>
      <div class="pfRow"><span><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>캠페인 ${done}/${CH.length} 완료</span></div>`;
  };
  // 계정: 같은 기기는 로그인 상태를 기억 (처음 한 번만 물어봄)
  const acctUI = setupAccountUI(account, { onClose: () => { showBest(); warSoon(); }, onState: () => showBest() });
  account.onChange = () => showBest();
  $('btnAcct').addEventListener('click', () => acctUI.open(false));
  $('clProfile').addEventListener('click', () => acctUI.open(false));
  showBest();

  // ───── 로비 (모든 맵 공통): 왼쪽 메뉴 · 오른쪽 위 프로필 · 아래 'PRESS SPACE' ─────
  //   CAMPAIGN: 캠페인 맵이면 작전 목록 + 브리핑, 기본 맵이면 캠페인 맵 불러오기 안내
  //   OPERATIONS: 급습 · 좀비 강습 · 같이 하기 · 사격장
  $('campLobby').classList.toggle('campHere', CAMPUI);
  $('clVer').textContent = `TASK FORCE 09 // v${VERSION} BETA`;
  // 로비는 1344×756 기준으로 그린 뒤 화면에 맞게 배율 (폰은 글씨가 너무 작아지지 않게 최소 0.7배)
  const lzFit = () => { const t = $('title'), W = t.clientWidth || innerWidth, H = t.clientHeight || innerHeight; document.documentElement.style.setProperty('--lz', Math.max(Math.min(0.7, W / 1160), Math.min(1.6, W / 1344, H / 756)).toFixed(4)); };
  lzFit(); addEventListener('resize', lzFit); addEventListener('orientationchange', () => setTimeout(lzFit, 300));
  let zoneRuns = 0;
  // 급습 맵 고르기 (기억해 둠)
  $('raidMaps').querySelector('.diffRow').innerHTML = RAID_MAPS.map((m, i) => `<button data-rm="${m.id}"${m.co ? ' class="co"' : ''}>${i + 1} ${m.name}</button>`).join('');
  $('raidMaps').addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (!b) return; e.stopPropagation(); setRaidMap(b.dataset.rm); drawOpDetail(); });
  let panel = null, opSel = 'raid';
  let chSel = 'p1';
  const chapter = () => CHAPTERS.find(c => c.id === chSel), chState = (c) => { const sv = loadCampaign()[c.id]; return c.soon ? 'soon' : sv?.cp ? 'cont' : sv?.done || sv?.best ? 'done' : ''; };
  const drawChapters = () => {
    const c = chapter(), st = chState(c), R = $('chRow'), N = { soon: '준비 중', cont: '진행 중', done: '완료' };
    if (!R.children.length) for (const x of CHAPTERS) { const b = document.createElement('button'); b.className = 'opCard'; b.dataset.ch = x.id; b.style.setProperty('--img', `url(assets/ui/${x.img})`); b.innerHTML = `<i>${x.no}</i><em class="lzBdg"></em><b>${x.title}</b><span>${x.sub.split(' // ')[0]}</span>`; b.addEventListener('click', () => { audio.init(); if (chSel !== x.id) audio.hudBlip?.(0); chSel = x.id; setPanel('camp'); }); R.append(b); }
    for (const b of R.children) { const x = CHAPTERS.find(y => y.id === b.dataset.ch), t = chState(x), e = b.querySelector('.lzBdg'); b.classList.toggle('sel', x.id === chSel); b.classList.toggle('soon', t === 'soon'); e.hidden = false; e.textContent = N[t] || 'NEW'; }
    $('chTitle').textContent = c.soon ? c.no : c.title; $('chSub').textContent = c.sub; $('chDesc').textContent = c.desc; $('chBdg').hidden = !st; $('chBdg').textContent = N[st] || '';
    $('chFoot').innerHTML = c.foot.map(([k, v]) => `${k}: <b>${v}</b>`).join('<i>|</i>'); $('chFoot').hidden = !c.foot.length;
    $('clStartT').textContent = c.soon ? '준비 중' : st === 'cont' ? '이어서 하기 [SPACE]' : '시작 [SPACE]'; $('clStartS').textContent = c.soon ? '다음 업데이트' : `${c.no} · ${c.title}`;
    $('clCur').innerHTML = c.soon ? '<b>준비 중</b>  |  다음 업데이트에서 이어집니다' : `SELECTED: <b>${c.no} · ${c.title}</b>  |  맵을 불러옵니다`;
  };
  // 작전 모드 상세 (로비 왼쪽 카드)
  const OPINFO = {
    range: { sub: '포트 그레이헤이븐 // 훈련', desc: '가만히 있는 표적으로 사격과 조작을 연습합니다.', foot: [['맵', '포트 그레이헤이븐'], ['표적', '고정'], ['시간', '제한 없음']] },
    pve: { sub: '포트 그레이헤이븐 // PVE', bdg: 'PvE', line: true, desc: '수송기에서 낙하산으로 강하해 무장 병력의 거점을 무너뜨리고 헬기로 탈출하는 작전.', foot: [] },
    raid: { maps: true, sub: '', bdg: 'NEW', desc: 'TF-09 가 무장 조직이 차지한 건물에 들어가 현장을 진압합니다. 먼저 한 번 외치고, 따르면 수갑. 안 따르거나, 적이 한 번이라도 쏘면 사살해도 됩니다. 몇 발만 맞아도 쓰러지니 문과 모퉁이를 천천히 여세요. 용의자는 작은 건물에 5~11명, 협동 권장 건물에 20명 이상.', foot: [['조작', 'F 외치기 · 문 · 수갑 · 보고 · 회수 / G 배터링 램 / Q·E 기울이기 / T 손전등'], ['인원', '1~4명 (멀티는 같이 하기)']] },
    pvez: { war: true, sub: '미국 50개 주 // PVE', bdg: 'NEW', desc: '작전 지도에서 주와 도시, 난이도, 임무를 고르고 낙하산으로 강하합니다. 몰려드는 감염체를 뚫고 목표를 끝낸 뒤 헬기로 탈출하세요. 한 작전의 임무를 이어서 깰수록 미션 토큰을 더 많이 줍니다.' },
    coop: { sub: '멀티 // 최대 4명', bdg: 'MULTI', desc: '친구에게 받은 방 코드를 넣으면 방장의 작전으로 바로 들어갑니다. 방을 만들 때는 세계 수호 · 현장 진압 · 합동 정찰 가운데 고릅니다.', foot: [['인원', '최대 4명'], ['작전', '방장을 따라감'], ['연결', 'P2P']] },
  };
  const drawOpDetail = () => {
    const I = OPINFO[opSel];
    $('opdTitle').textContent = OPN[opSel]; $('opdSub').textContent = I.sub; $('opdDesc').textContent = I.desc;
    const bd = $('opdBdg'); bd.hidden = !I.bdg; bd.textContent = I.bdg || ''; bd.classList.toggle('line', !!I.line);
    $('raidMaps').hidden = !I.maps; $('opDetail').classList.toggle('maps', !!I.maps);
    if (I.maps) { const m = raidMapById(getRaidMap()), b = account.raidBest(m.id); $('opdSub').textContent = `${m.name} // ${m.loc}`; for (const x of $('raidMaps').querySelectorAll('[data-rm]')) x.classList.toggle('sel', x.dataset.rm === m.id); $('raidMapInfo').innerHTML = `<span class="rs">${m.sub} · </span>${m.size} · ${m.feel} · 난이도 <b>${m.level}</b>${m.co ? ' · <b>협동 권장</b>' : ''}${b ? ` · 최고 <b>${b.grade}</b> ${b.total}점` : ''}`; }
    const d = getDiff(), foot = I.war ? [['난이도', `${d} ${DIFFS[d].name}`], ['끝낸 작전', Object.keys(eco.e.ops).reduce((n, k) => n + (eco.e.ops[k] >> 3), 0)], ['인원', '1~4명']] : I.foot;
    $('clStartT').textContent = I.war ? '작전 지도 [SPACE]' : opSel === 'coop' ? '같이 하기 [SPACE]' : 'DEPLOY [SPACE]'; $('clStartS').textContent = I.war ? '지역 · 난이도 · 임무 고르기' : opSel === 'coop' ? '방 만들기 · 코드로 참가' : `${OPN[opSel]} 시작`;
    $('opdFoot').innerHTML = foot.map(([k, v]) => `${k}: <b>${v}</b>`).join('<i>|</i>');
  };
  const OPS = ['raid', 'pvez', 'coop', 'range'], OPN = { range: '사격장', pve: '세계 수호 · 병사', raid: '현장 진압', pvez: '세계 수호', coop: '같이 하기' };
  let oprBackTo = 'ops';   // 대원 선택 화면에서 돌아갈 로비 패널
  const setPanel = (id) => {
    const panel0 = panel; panel = id;
    for (const b of document.querySelectorAll('#clMenu [data-panel]')) b.classList.toggle('sel', b.dataset.panel === id);
    // 로비 배경 그림: 좀비 작전을 고르고 있거나 격리구역 맵이면 좀비 그림, 아니면 캠페인 · 병사 그림. 대원 화면만 3D 대원을 보여줌
    $('title').classList.toggle('bgZ', id === 'ops' ? opSel === 'pvez' : ZONE); $('title').classList.toggle('oprOn', id === 'opr'); $('title').classList.toggle('passOn', id === 'pass'); $('title').classList.toggle('hangOn', id === 'hangar'); $('title').classList.toggle('gearOn', id === 'gear');
    $('oprScreen').hidden = id !== 'opr';
    if (id === 'opr') { if (panel0 && panel0 !== 'opr') oprBackTo = panel0; renderOpr(); opStage.start(); } else opStage.stop();
    $('pCamp').hidden = id !== 'camp'; $('pOps').hidden = id !== 'ops'; $('pOpr').hidden = id !== 'opr'; $('pGear').hidden = id !== 'gear'; $('pPass').hidden = id !== 'pass'; $('pHangar').hidden = id !== 'hangar';
    if (id === 'hangar') hangar?.open();
    warNews.card(id === 'ops');
    if (id === 'gear') gearUI.render(); if (id === 'pass') ecoUI?.renderPass();
    for (const c of document.querySelectorAll('.opCard[data-mode]')) c.classList.toggle('sel', c.dataset.mode === opSel);
    const sc = document.querySelector('.opCard.sel'), P = $('pOps');   // 방향키로 고른 카드가 보이게 (패널만 스크롤)
    if (id === 'ops' && sc && P.clientHeight) { const r = sc.getBoundingClientRect(), q = P.getBoundingClientRect();
      if (r.top < q.top) P.scrollTop += r.top - q.top - 6; else if (r.bottom > q.bottom) P.scrollTop += r.bottom - q.bottom + 6; }
    { const row = sc?.parentElement; if (id === 'ops' && row && row.scrollWidth > row.clientWidth + 4) {   // 카드 줄이 가로로 넘치면 고른 카드가 보이게 (6번 같이 하기)
      const r = sc.getBoundingClientRect(), q = row.getBoundingClientRect();
      if (r.left < q.left) row.scrollLeft += r.left - q.left - 6; else if (r.right > q.right) row.scrollLeft += r.right - q.right + 6; } }
    const m = lobby?.current();
    $('clCur').innerHTML = 'SELECTED: <b>' + (id === 'ops' ? OPN[opSel] : id === 'camp' ? (m ? `작전 ${String(m.no).padStart(2, '0')} · ${m.title}` : '캠페인') : '—') + '</b>  |  ' + (id === 'ops' && (opSel === 'raid' ? RMAP !== getRaidMap() : opSel !== 'pvez' && (CAMPUI || ZONE || RAID)) ? '맵을 불러옵니다' : opSel === 'pvez' && id === 'ops' ? '지역을 고르세요' : '매칭 대기 중');
    if (id === 'camp') drawChapters();
    if (id === 'ops') drawOpDetail();
    if (0) $('clCur').textContent = id === 'ops' ? `SELECTED MODE: ${OPN[opSel]}${(opSel === 'pve' ? !CAMP : opSel === 'pvez' ? !ZONE : CAMPUI || ZONE) ? ' — 맵을 불러옵니다' : ''}`
      : id === 'camp' ? (m ? `CURRENT OPERATION: ${String(m.no).padStart(2, '0')} — ${m.title}${m.en ? ' · ' + m.en : ''}` : 'OPERATION BLACK TIDE — 캠페인 맵을 불러옵니다') : id === 'gear' ? `PRIMARY: ${WEAPONS[SLOT_ORDER[0]].name}` : id === 'pass' ? 'STORE · 스토어' : id === 'hangar' ? 'HANGAR · 격납고' : `TASK FORCE 09 · 출격 대원: ${opById(settings.operator).name}`;
    $('clStart').hidden = id === 'opr' || id === 'gear' || id === 'pass' || id === 'hangar';
  };
  lobbyPanel = () => setPanel(panel);
  // 대원 선택: 정면 그림 레이어 애니메이션 (헬멧 착용 / 벗음) + 고른 대원의 팔이 1인칭 화면에 나옴
  const opStage = createOperatorStage($('oprStage'));
  const opKey = (id = settings.operator) => `${opById(id).id}_off`;   // 선택 화면은 헬멧 벗은 모습
  // 키 표시: 머리 꼭대기 높이에 점선 + 키 (선택 화면 캔버스 위치 기준)
  const pickOp = (id, dir = 0) => { audio.init(); audio.swap?.(); setSetting('operator', id); applyOperatorArms(id).catch(() => {}); loadOperator(id, operatorTpl).then(() => setOperator(ownTpl())).catch(e => console.warn('operator body', e)); applyOpStats(); if (panel === 'opr') renderOpr(dir); coop.opChanged(); };
  const stepOp = (d) => { const i = OPERATORS.findIndex(o => o.id === opById(settings.operator).id); pickOp(OPERATORS[(i + d + OPERATORS.length) % OPERATORS.length].id, d); };
  function renderOpr(dir = 0) {
    const L = $('oprList');
    if (!L.children.length) for (const o of OPERATORS) {
      const b = document.createElement('button'); b.className = 'oprCard'; b.dataset.op = o.id;
      b.innerHTML = `<i>${o.code} · ${o.clsEn}</i><b>${o.name}</b><span>${o.rank} ${o.rankEn} · ${o.role}</span>`;
      b.onclick = () => { const i0 = OPERATORS.findIndex(q => q.id === opById(settings.operator).id), i1 = OPERATORS.indexOf(o); if (i0 !== i1) pickOp(o.id, Math.sign(i1 - i0)); };
      L.appendChild(b);
    }
    for (const b of L.children) b.classList.toggle('on', b.dataset.op === opById(settings.operator).id);
    const op = opById(settings.operator);
    $('odCode').textContent = `TF09 · ${op.code} · ${op.clsEn}`; $('odName').textContent = op.name;
    $('odSub').innerHTML = `${op.rank} ${op.rankEn}<br>역할: ${op.role}`;
    const bar = (k, v, max, txt) => `<div class="odStat">${k}<div><i style="width:${Math.round(v / max * 100)}%"></i></div><em>${txt}</em></div>`;
    $('odStats').innerHTML = `<div class="odStat">방어구<span style="grid-column:2/4;color:#fff;font-weight:700">${op.cls} (${op.clsEn})</span></div>`
      + bar('방어력', op.stats.armor, 200, op.stats.armor) + bar('이동 속도', op.stats.speed - 350, 250, op.stats.speed) + bar('스태미나 회복', op.stats.stamina, 150, op.stats.stamina);
    $('odPerks').innerHTML = op.perks.map(([n, d]) => `<p><b>${n}</b>${d}</p>`).join('');
    $('odBio').innerHTML = op.bio.map(t => `<p>${t}</p>`).join('');
    opStage.show(opKey(), dir);
    opStage.preload(OPERATORS.map(o => opKey(o.id)));
  }
  { let sx = null; const sw = $('oprSwipe');   // 터치 · 마우스로 좌우로 밀어 대원 바꾸기
    sw.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    sw.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) stepOp(dx < 0 ? 1 : -1); });
    sw.addEventListener('pointercancel', () => { sx = null; }); }
  $('odBioBtn').onclick = () => { const b = $('odBio'); b.hidden = !b.hidden; $('odBioBtn').textContent = `배경 및 인간사 ${b.hidden ? '▾' : '▴'}`; };
  $('oprBack').onclick = () => { audio.init(); audio.hudBlip?.(0); setPanel(oprBackTo); };
  // 장비 보기 (로비 LOADOUT): 가진 것 · 잠긴 것의 설명과 수치. 고르는 것은 출격 준비 화면에서
  const gearUI = setupGearUI(eco, { audio });
  // 출격 준비 화면 (강하 지점을 고른 뒤 · 사격장 · 멀티 방): 요원 · 무기 · 스트라타젬
  prep = setupKit({ eco, audio, loadout: stratLoadout,
    slotKey: (t) => SLOT_ORDER[{ primary: 0, secondary: 1, grenade: 3, melee: 5 }[t]],
    setGear: (t, k) => t === 'primary' ? weapons.setPrimary(k) : t === 'secondary' ? weapons.setSecondary(k) : t === 'melee' ? weapons.setMelee(k) : weapons.setGrenade(k),
    operator: () => opById(settings.operator).id, setOperator: (id) => pickOp(id) });
  // 재화 UI: 스토어 (패스 · 스트라타젬 상점)
  const refreshEco = () => { showBest(); if (panel) setPanel(panel); if (account.id !== warUser) { warUser = account.id; war.sync(true); } };
  ecoUI = setupEconomyUI(eco, { audio, onChange: () => refreshEco() });
  hangar = setupHangarUI(eco, { audio, onChange: () => showBest() });
  onSettings((k) => { if (k === 'unlockAll' || k === '*') refreshEco(); });
  account.onChange = () => refreshEco();
  for (const b of document.querySelectorAll('#clMenu [data-panel]')) b.addEventListener('click', () => { if (b.dataset.panel === 'camp' && !campOpen()) { audio.init(); askCamp().then(ok => { campMark(); if (ok) setPanel('camp'); }); return; } if (b.dataset.panel === 'pass') ecoUI?.toStore(); setPanel(b.dataset.panel); });
  campMark();
  function campMark() { document.querySelector('#clMenu [data-panel="camp"]').classList.toggle('locked', !campOpen()); }
  const lobbyGo = (pt) => {
    if (panel === 'camp') { const c = chapter(); if (c.soon) { audio.hudBlip?.(0); hud.toast('다음 업데이트에서 이어집니다', 2.2); } else location.href = location.pathname + (c.url || '?map=zone&story=' + c.id); }
    else if (panel === 'ops') { if (opSel === 'pvez') { audio.init(); tryFull(); openWarMap({ pointer: pt }); } else start(opSel, pt); }
  };
  $('clStart').addEventListener('pointerdown', (e) => { $('clStart').pt = e.pointerType; });
  $('clStart').addEventListener('click', () => lobbyGo($('clStart').pt || 'mouse'));
  addEventListener('keydown', (e) => {
    if (state !== 'title' || menu.current !== 'title' || e.repeat || coop.isOpen() || warMap.isOpen() || prep.isOpen() || warNews.open) return;
    if (panel === 'opr') {   // 대원 선택 화면: ↑↓(←→) 대원 · Esc 로비
      if (e.code === 'Escape' || e.code === 'Backspace') { e.preventDefault(); setPanel(oprBackTo); }
      else if (/^Arrow(Up|Left)$/.test(e.code)) { e.preventDefault(); stepOp(-1); }
      else if (/^Arrow(Down|Right)$/.test(e.code)) { e.preventDefault(); stepOp(1); }
      return;
    }
    if (panel === 'pass' && ecoUI?.key(e.code)) { e.preventDefault(); return; }
    if (panel === 'gear') { if (e.code === 'Escape') { e.preventDefault(); setPanel('ops'); } else if (gearUI.key(e.code)) e.preventDefault(); return; }
    if (panel === 'hangar') { if (e.code === 'Escape') { e.preventDefault(); setPanel('ops'); } else if (hangar.key(e.code)) e.preventDefault(); return; }
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); lobbyGo('mouse'); }
    else if (panel === 'camp' && /^Arrow(Up|Down|Left|Right)$/.test(e.code)) { e.preventDefault(); const i = CHAPTERS.findIndex(c => c.id === chSel), n = CHAPTERS.length; chSel = CHAPTERS[(i + (/Down|Right/.test(e.code) ? 1 : n - 1)) % n].id; setPanel('camp'); }
    else if (panel === 'ops' && /^Arrow(Up|Down|Left|Right)$/.test(e.code)) { e.preventDefault(); opSel = OPS[(OPS.indexOf(opSel) + (/Down|Right/.test(e.code) ? 1 : OPS.length - 1)) % OPS.length]; setPanel(panel); }
  });
  // 모드 카드는 고르기만 함. 시작은 아래 큰 버튼 (또는 SPACE)
  for (const c of document.querySelectorAll('.opCard[data-mode]')) c.addEventListener('click', () => { audio.init(); if (opSel !== c.dataset.mode) audio.hudBlip?.(0); opSel = c.dataset.mode; setPanel(panel); });
  $('clCoop').addEventListener('click', () => { audio.init(); start('coop', 'mouse'); });
  { const q = new URLSearchParams(location.search).get('op');   // 다른 맵에서 고른 모드로 바로
    if (OPS.includes(q)) { opSel = q; setPanel('ops'); } else setPanel(CAMPUI && !CAMP_LOCK ? 'camp' : 'ops'); }

  // ───── 폭발 처리 ─────
  function los(from, to) {
    const dir = to.clone().sub(from), len = dir.length(); dir.normalize();
    return !physics.ray(from, dir, Math.max(0, len - 0.3), player.collider, PLAYER_QUERY);
  }
  const STRIKE_FX = new Set(['airbomb', 'carpet', 'napalm', 'incbomb', 'clusterb', 'gunrun', 'gatling']);   // 불덩이는 strike.js 의 airHit · pop 이 그림 (모두의 화면에서) → 여기선 빛만
  const ENEMY_BOOM = { tankgun: 1, vehboom: 1, mortar: 1, shell: 1 };   // 적이 쏜 폭발 (폭파 숙련 증강 안 받음 · 맞혀도 표시 안 함)
  // info.ghost: 동료의 폭발 (모양 · 소리 · 흔들림 · 내 몸 피해만 — 적 피해는 일으킨 사람이 계산)
  // info.nob: 모두가 각자 같은 폭발을 일으키는 경우 (목표 폭파 등) → 동료에게 알리지 않음
  function explode(type, pos, info = {}) {
    const W = BLASTS[type] || WEAPONS[type] || BLAST[type], flash = type === 'flash', ghost = !!info.ghost;
    if (!W) return;
    if (!ghost && !info.nob) cfx.boom(type, pos, W.cone && info.dir);
    const eye = camera.position, dist = pos.distanceTo(eye);
    const src = pos.clone(); src.y += 0.25;
    const mine = !ENEMY_BOOM[type];
    const boost = mine ? (1 + (runBoom || 0)) * (info.mul || 1) : 1;   // 폭파 숙련 (Volume 1 증강)
    if (type === 'nuke') nukeFx(pos, dist); else if (STRIKE_FX.has(type)) effects.boomFlash(pos, W.small || 2.4); else effects.explosion(W.push && info.dir ? pos.clone().addScaledVector(info.dir, W.push) : pos, flash, W.small || 1);
    if (!W.mute) audio.explosion(type === 'nuke' ? Math.max(0, dist - 40) : dist / (W.small ? Math.max(0.35, W.small) : 1), flash);
    const tmp = new THREE.Vector3();
    if (!flash) {
      const h = physics.ray(src, { x: 0, y: -1, z: 0 }, 1.5, player.collider, PLAYER_QUERY);
      if (h && !(W.small < 0.4)) effects.scorch(h.point, h.normal);
      const fresh = new Set();
      // 직격 (로켓 · 점착 수류탄): 맞은 대상 하나에 큰 피해 — 차량은 관통(pen)과 장갑 비교
      if (!ghost) {
      if (W.direct && info.dummy?.alive) {
        const d = info.dummy, killed = d.hit(W.direct * boost, { blast: pos, k: 1, force: 5, dir: info.dir ? info.dir.clone() : d.root.position.clone().sub(pos), stagger: 6, gun: W.pen ?? 2, one: true });
        if (killed) { stats.kills++; hud.kill(false, type); audio.kill(); }
        if (killed || W.solo) fresh.add(d);
        hud.hitmarker(killed, false);
      }
      if (W.direct && info.vehicle && !info.vehicle.dead) {
        const r = vehicles.hit(info.vehicle, W.direct * boost, W.pen ?? 2, pos, info.dir || new THREE.Vector3(0, -1, 0));
        if (r.mul > 0) hud.hitmarker(info.vehicle.dead, false); else vehicles.bounceNote(info.vehicle, W.pen ?? 2, r.armor);
      }
      const curve = W.curve || 0.9;
      for (const d of dummies.targets) {
        if (!d.alive || !d.root.visible || fresh.has(d)) continue;
        const dd = d.blastPoint ? d.blastPoint(pos, tmp) : d.chest(tmp).distanceTo(pos);
        if (dd < W.radius && (dd < (W.noLos || 0) || los(src, tmp))) {
          const k = 1 - dd / W.radius;
          const heavy = W.vsHeavy != null && (d.kind === 'charger' || d.kind === 'giga' || d.kind === 'citadel') ? W.vsHeavy : 1;
          // 피해: 약 4.3m 안은 거의 즉사, 그 밖은 다쳐서 쓰러지거나 총을 놓침
          const killed = d.hit(W.damage * Math.pow(k, curve) * heavy * boost, { blast: pos, k, force: 1.3 + 3.2 * k, dir: tmp.clone().sub(pos), gun: W.pen ?? 2 });
          if (killed) { stats.kills++; fresh.add(d); hud.kill(false, type); audio.kill(); }
          else if (W.burn) weapons.fire.ignite(d, W.burn);
          if (mine) hud.hitmarker(killed, false);
        }
      }
      if (W.burn && info.dummy?.alive) weapons.fire.ignite(info.dummy, W.burn + 1);
      if (W.cone) coneBlast(W, pos, info.dir, fresh, boost, type);
      if (W.wp) {   // 백린: 폭발보다 훨씬 넓은 범위의 적 모두에게 묻음 (불똥이 위에서 떨어지므로 낮은 엄폐물은 넘어감)
        const hi = src.clone(); hi.y += 2.5; let n = 0;
        for (const d of dummies.targets) {
          if (!d.alive || !d.root.visible) continue;
          const dd = d.chest(tmp).distanceTo(pos); if (dd > W.wpR || (dd > 3 && !los(hi, tmp) && !los(src, tmp))) continue;
          weapons.fire.whiten(d, W.wp); n++;
        }
        if (n && mine) hud.hitmarker(false, false);
      }
      }
      if (W.cone) coneFx(W.cone, pos, info.dir, ghost);
      // 화염 무기: 백린 불똥 · 남는 연기 · 불바다 · 잠깐의 불길 (동료 것은 모양만)
      const F = weapons.fire, gp = h ? new THREE.Vector3(h.point.x, h.point.y, h.point.z) : pos.clone();
      if (W.wpR) F.wpBurst(pos.clone().setY(pos.y + (type === 'wpbomb' ? 5 : 0.6)), W.wpR);
      if (W.cloud) F.patch(gp, W.wpR * 0.6, W.cloud, type, ghost, { wp: 8 });
      if (W.floor) F.floor(pos, W.floor, type, ghost);
      if (W.flare) F.patch(gp, W.radius * 0.85, W.flare, type, ghost, { flare: true, burn: W.burn });
      for (const d of dummies.list) if (!d.alive && !fresh.has(d)) d.blast(pos, 3, W.radius);   // 이미 쓰러진 시체도 밀려남 (방금 쓰러진 몸은 위에서 이미 밀림)
      if (dist < W.radius && W.playerMul !== 0 && (dist < (W.noLos || 0) || los(src, eye))) { player.damage(W.damage * 0.85 * (1 - dist / W.radius) * (W.playerMul ?? 1), performance.now(), 'blast'); player.lastCause = 'grenade'; }
      if (!ghost) { dummies.noise(pos, hearR() * 1.3); zombies.noise(pos, type === 'nuke' ? 200 : W.small ? 25 : 50); }
      for (const r of physics.dynamic) {
        const t = r.body.translation(); const v = new THREE.Vector3(t.x - pos.x, t.y - pos.y + 0.3, t.z - pos.z);
        const d = v.length(); if (d > W.radius * 1.3) continue;
        // 폭발이 주는 속도: 가벼울수록 빠름 (고깔 ≈ 9.6 m/s, 빈 드럼통 ≈ 4, 찬 드럼통 ≈ 1.6 — 가까울 때)
        const m = r.body.mass(), k = (1 - d / (W.radius * 1.3)) * Math.min(14, 9 * Math.sqrt(4 / Math.max(0.5, m))) * m;
        v.normalize().multiplyScalar(k); v.y += k * 0.5;
        r.body.applyImpulse(v, true);
        r.body.applyTorqueImpulse({ x: (Math.random() - .5) * k * 0.1, y: (Math.random() - .5) * k * 0.1, z: (Math.random() - .5) * k * 0.1 }, true);
      }
      effects.shake = Math.max(effects.shake, Math.max(0, (W.small ? 0.5 : 1.1) - dist / 22));
      if (ghost) return;
      if (gameMode === 'pve' || gameMode === 'tut') strike.blast(pos, W.radius, W.damage);
      if (pveh.list.length) pveh.blast(pos, W.radius, W.damage * (W.ownMul ?? 1), W.pen ?? 2);
      // 차량: 폭발 관통(pen)과 맞은 쪽 장갑 비교 (적 포탄 · 차량 폭발 말고는 맞히면 표시)
      if (vehicles.list.length) { const r = vehicles.blast(pos, W.radius, W.damage * boost, W.pen ?? 2);
        if (mine) { if (r.some(x => x.mul > 0)) hud.hitmarker(r.some(x => x.v.dead), false); else if (r.length) vehicles.bounceNote(r[0].v, W.pen ?? 2, r[0].armor); } }
      if (W.bomblets) projectiles.scatter(pos, info.dir || new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), W.bomblets);
    } else {
      if (!ghost) stunBy(pos);
      if (dist < 26 && los(src, eye)) {
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        const facing = (fwd.dot(pos.clone().sub(eye).normalize()) + 0.4) / 1.4;
        let k = Math.max(0, Math.min(1, facing)) * Math.max(0, 1 - dist / 26);
        if (dist < 4) k = Math.max(k, 0.7);
        if (k > 0.05) hud.flashbang(k);
      }
      effects.shake = Math.max(effects.shake, 0.3);
    }
  }
  // 섬광탄에 휘청 (같이 하는 급습: 동료가 던진 것은 방장 기기에서)
  function stunBy(pos) {
    const W = WEAPONS.flash, src = pos.clone(), tmp = new THREE.Vector3(); src.y += 0.25;
    for (const d of dummies.targets) if (d.alive && d.root.visible && d.chest(tmp).distanceTo(pos) < W.radius && los(src, tmp) && !d.shield) d.stun = W.stun;
    people?.flashed();
  }
  // 대전차 고폭탄: 맞은 곳에서 날아온 방향 뒤쪽으로 원뿔 모양 산탄 폭발 + 충격파 (벽에 막힘)
  const coneDir = (dir) => { const f = dir ? dir.clone() : new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); f.y = Math.max(f.y, -0.12); return f.normalize(); };
  function coneBlast(W, pos, dir, skip, boost, type) {
    const C = W.cone, f = coneDir(dir);
    const tmp = new THREE.Vector3(), cosA = Math.cos(C.ang), src = pos.clone().addScaledVector(f, -0.2);
    for (const d of dummies.targets) {
      if (!d.alive || !d.root.visible || skip.has(d)) continue;
      const c = d.chest(tmp), v = c.clone().sub(pos), L = v.length(); if (L > C.len || L < 0.01) continue;
      if (v.dot(f) / L < cosA || !los(src, c)) continue;
      const k = 1 - L / C.len, killed = d.hit(C.damage * (0.35 + 0.65 * k) * boost, { blast: pos, k, force: C.force * (0.4 + k), dir: v.clone().normalize(), stagger: 5, gun: W.pen ?? 2 });
      if (killed) { stats.kills++; hud.kill(false, type); audio.kill(); }
      hud.hitmarker(killed, false);
    }
    if (pos.distanceTo(camera.position) < C.len && los(src, camera.position)) { const v = camera.position.clone().sub(pos); if (v.dot(f) / v.length() > cosA) { player.damage(C.damage * 0.5, performance.now(), 'blast'); player.lastCause = 'grenade'; } }
  }
  // 원뿔 폭발의 모양: 산탄 불꽃 + 충격파 고리 (동료 것도) · jet (폭파 말뚝): 고리 없이 앞으로 길게 뿜는 불줄기
  function coneFx(C, pos, dir, ghost) {
    if (ghost && !dir) return;
    const f = coneDir(dir);
    for (let i = 0; i < 26; i++) { const r = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2 * Math.tan(C.ang)).add(f).normalize().multiplyScalar(18 + Math.random() * 22);
      effects.emit(pos, { vel: r.toArray(), life: 0.35 + Math.random() * 0.2, size: [0.12, 0.05], tex: 'spark', additive: true, gravity: 4, color: 0xffd080 }); }
    if (C.jet) {
      for (let i = 0; i < 11; i++) { const t = i / 10, s = 0.35 + t * C.len * Math.tan(C.ang) * 0.5, r = () => (Math.random() - 0.5) * s; effects.emit(pos.clone().addScaledVector(f, 0.6 + t * C.len * 0.72).add(new THREE.Vector3(r(), r() * 0.6 + 0.1, r())), { vel: f.clone().multiplyScalar(13 - t * 6).toArray(), life: 0.3 + t * 0.28, size: [s * 0.9, s * 2.6], tex: 'fire', additive: true, drag: 3.5 }); }
      for (let i = 0; i < 8; i++) { const t = (i + 1) / 8; effects.emit(pos.clone().addScaledVector(f, t * C.len * 0.8), { vel: f.clone().multiplyScalar(4).add(new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random(), (Math.random() - 0.5) * 3)).toArray(), life: 1.1 + Math.random() * 0.5, size: [0.6 + t, 2.6 + t * 2], tex: 'dust', color: 0x6d665c, opacity: 0.42, drag: 2 }); }
      return;
    }
    for (let i = 0; i < 6; i++) effects.emit(pos.clone().addScaledVector(f, 1 + i * 1.6), { vel: f.clone().multiplyScalar(8).toArray(), life: 0.5, size: [0.8, 3.5], tex: 'fire', additive: true, drag: 3 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; effects.emit(pos, { vel: [Math.cos(a) * 14, 0.5, Math.sin(a) * 14], life: 0.6, size: [0.6, 3], tex: 'dust', color: 0x9a9080, opacity: 0.5, drag: 3 }); }
  }
  // 공중 전술핵: 하얀 섬광 → 큰 불덩이 → 버섯구름 기둥 → 넓은 먼지 고리 (멀리서도 보이게)
  function nukeFx(q, dist) {
    effects.boom.nuke(q); effects.boomLight.position.copy(q).y += 9; effects.boomLight.intensity = 900; effects.boomLight.color.setHex(0xffd0a0);
    if (dist < 160) hud.flashbang(Math.max(0.35, 1 - dist / 160));
    effects.shake = Math.max(effects.shake, Math.max(0.6, 2.4 - dist / 60));
  }

  // ───── 상호작용 ─────
  const niDir = new THREE.Vector3();
  function nearbyInteract() {
    const p = player.position(), d = camera.getWorldDirection(niDir), c = camera.position; let best = null, bs = 1e9;
    for (const it of level.interactables) {
      if (it.enabled === false) continue;
      const x = it.pos.x - p.x, z = it.pos.z - p.z, h = Math.hypot(x, z);
      if (h >= 2.2 || Math.abs(it.pos.y - p.y) >= 1.8) continue;
      if (it.face && (x * it.face[0] + z * it.face[1]) > 0.55) continue;   // 포드에 달린 물건: 그 면 앞에서만
      // 여럿이면 가까우면서 바라보는 쪽 (위아래로 달린 보급 상자는 시선으로 고름)
      const ex = it.pos.x - (it.face?.[0] || 0) * 0.6 - c.x, ey = it.pos.y - c.y, ez = it.pos.z - (it.face?.[1] || 0) * 0.6 - c.z, l = Math.hypot(ex, ey, ez) || 1, s = h - 1.6 * (ex * d.x + ey * d.y + ez * d.z) / l;
      if (s < bs) { bs = s; best = it; }
    }
    return best || (strike.active && strike.coopOn ? matePack(p, d) : null);
  }
  // 보급 배낭을 멘 동료의 등 뒤: 상자 하나 꺼내기
  function matePack(p, d) {
    for (const [slot, a] of avatars.list) {
      const S = a.cur; if (!S || S.dead || S.bp !== 'suppack' || !(S.bn > 0) || !a.s.root.visible) continue;
      const x = S.x - p.x, z = S.z - p.z, h = Math.hypot(x, z); if (h > 1.9 || h < 0.2 || Math.abs(S.y - player.feetY()) > 1.2) continue;
      if ((x * d.x + z * d.z) / h < 0.5 || (x * -Math.sin(S.yaw) + z * -Math.cos(S.yaw)) / h < 0.35) continue;   // 등 쪽에서 바라볼 때만
      return { type: 'pve', label: `동료 배낭에서 보급 꺼내기 · 남은 ${S.bn}`, pve: { kind: 'mate', slot } };
    }
    return null;
  }

  // 전체 지도 열기·닫기 (PC: 마우스 잠금을 풀어 끌 수 있게, 닫으면 다시 잠금)
  let mapRelock = false;
  const mapShow = (on) => {
    if (on === bigMap.open) return;
    if (on && state !== 'playing') return;
    if (on) { mapRelock = input.locked; bigMap.show(true); $('bmHint').textContent = uiMode === 'touch' ? '손가락으로 끌기: 이동 · 두 손가락: 확대' : '우클릭 드래그·방향키: 이동 · 휠: 확대 · Tab/M: 닫기'; if (document.pointerLockElement) document.exitPointerLock(); }
    else { bigMap.show(false); if (mapRelock && state === 'playing') lockPointer(); mapRelock = false; }
  };
  // 터치 버튼 아래의 작은 자판 표시 (키보드를 붙이면 무엇을 눌러야 하는지) — 모드에 따라 다른 것만 바꿈
  let tkMode = '';
  const touchKeys = (r, ride) => {
    const m = r ? 'raid' : ride ? 'ride' : ''; if (m === tkMode) return; tkMode = m; $('joyRun').hidden = input.noRun = ride;   // 차량에서는 달리기 원 없음
    for (const [id, base, inRaid, inRide] of [['tInteract', 'E', 'F', 'E'], ['tMelee', 'F', 'G', 'F'], ['tWeapon', 'Q', '1 · 2', 'Q'], ['joyBase', 'W A S D', 'W A S D', 'W A S D']]) $(id).dataset.key = r ? inRaid : ride ? inRide : base;
  };
  $('mapBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); mapShow(!bigMap.open); });
  $('bmX').addEventListener('click', e => { e.stopPropagation(); mapShow(false); });
  addEventListener('keydown', e => { if (bigMap.open && (e.code === 'Tab' || e.code === 'KeyM') && state !== 'playing') e.preventDefault(); });

  // ───── 입력 → 행동 ─────
  function handleActions(dt) {
    const hitAny = (...c) => c.some(k => input.hit(k));
    if (bigMap.open && input.hit('Escape')) { mapShow(false); return; }
    // P: 강습 · 스트라타젬 모드에서는 '제자리 호출' (일시정지는 Esc)
    if (input.hit('Escape') || (input.hit('KeyP') && !(strike.active && strike.aimCall >= 0))) { pause(); return; }
    if (input.hit('KeyP') && strike.active && strike.aimCall >= 0) strike.callHere();
    // 같이 하는 급습: 쓰러짐 · 관전 중에는 다른 조작 없음 (전투 불능이면 클릭 · F 로 볼 동료 바꾸기)
    if (cr.on && !cr.up) {
      raid.rest(dt); const f = input.fireHeld() || input.down('KeyF'); if (cr.me.st === 'out' && (f && !specF || input.tap.has('interact'))) { cr.specOf(1); audio.hudBlip?.(0); } specF = f;
      player.jumpQueued = player.diveQueued = false; player.stanceQueued = -1; vPrompt = tdTarget = null; return null;
    }
    // X: 치료 주사기
    if ((input.hit('KeyX') || input.tap.has('heal')) && !(strike.active && strike.menu)) {
      if (player.heal()) { audio.pickup(); hud.toast(`치료 주사기 · 남은 ${player.stims}`, 1.4); }
      else if (!player.dead) hud.toast(player.stims <= 0 ? '치료 주사기가 없습니다 · 보급에서 채우세요' : player.health >= player.healthMax ? '다친 곳이 없습니다' : '', 1.2);
    }
    // B: 보급 배낭에서 하나 꺼내 씀
    if ((input.hit('KeyB') || input.tap.has('pack')) && !(strike.active && strike.menu) && weapons.pack?.key === 'suppack') weapons.usePack();
    if (hitAny('Tab', 'KeyM') && !(strike.active && strike.menu)) mapShow(!bigMap.open);
    const pve = strike.active;   // 강습 작전 · 교전 · 웨이브: 스트라타젬
    if (pve && (input.hit('KeyZ') || input.tap.has('call'))) strike.toggleMenu();
    // 스트라타젬 단말기: WASD · 방향키 = 코드 (이동·시점 돌리기 대신)
    if (pve && (strike.menu || strike.term)) {
      for (const [d, keys] of [['U', ['KeyW', 'ArrowUp']], ['D', ['KeyS', 'ArrowDown']], ['L', ['KeyA', 'ArrowLeft']], ['R', ['KeyD', 'ArrowRight']]]) if (keys.some(k => input.hit(k))) strike.dir(d);
    }
    input.typing = pve && (strike.menu || !!strike.term);
    const vSeat = pveh.fly || (pveh.ride && pveh.ride.role !== 'pass');   // 운전석 · 사수석: 내 총 대신 차량 조작
    if (!vSeat) {
    if (input.hit('Digit1')) weapons.selectSlot(1);
    if (input.hit('Digit2')) weapons.selectSlot(2);
    if (input.hit('Digit3')) weapons.selectSlot(3);
    if (input.hit('Digit4')) weapons.selectSlot(4);
    if (input.hit('Digit5')) weapons.selectSlot(5);
    if (input.hit('Digit6')) weapons.selectSlot(6);
    // 급습 작전: F 는 문(겨눈 문이 없을 때만 대거) · 터치 대거 버튼은 '램' · Q 는 기울이기
    if (!raid.on && (input.hit('KeyF') || input.tap.has('melee')) && !td) weapons.quickMelee();   // 급습: 대거 없음 — F 는 외치기 · 문 · 수갑, 터치 대거 버튼은 램
    if (input.hit('KeyQ') && !raid.on) weapons.quickSwap();
    if (input.hit('KeyR') || input.tap.has('reload')) weapons.reload();
    if (input.hit('KeyV') || input.tap.has('nv')) setNV(!nvOn);
    if (input.tap.has('weapon')) weapons.next();
    }
    if (input.hit('Space') || input.tap.has('jump')) player.jumpQueued = true;
    if (input.hit('AltLeft') || input.hit('AltRight') || input.tap.has('dive')) player.diveQueued = true;   // 다이브
    // C 한 번: 앉기 ↔ 서기 (엎드린 상태면 앉기), 빠르게 두 번: 엎드리기 (엎드린 데서 두 번이면 일어섬)
    for (const now of input.presses('KeyC', 'tap:crouch')) {   // 실제로 누른 시각 기준
      const cur = player.stanceQueued >= 0 ? player.stanceQueued : player.stance;
      if (now - cTap.t < 380 && cTap.from !== 2) player.stanceQueued = 2;
      else { cTap.from = cur; player.stanceQueued = cur === 1 ? 0 : 1; }
      cTap.t = now;
    }
    interactCd -= dt;
    raid.handle(dt, input);
    tdTarget = null;   // 맨손 제압 삭제
    // 내 차량: 가까우면 E 타기 · 타고 있으면 E 내리기 · T 좌석 바꾸기
    vPrompt = state === 'playing' ? pveh.prompt() : null;
    if (pveh.ride) {
      if ((input.hit('KeyT') || input.tap.has('seat'))) pveh.switchSeat();
      if (interactCd <= 0 && (input.hit('KeyE') || input.tap.has('interact'))) { interactCd = 0.4; pveh.exit(); }
      player.jumpQueued = false; player.diveQueued = false; player.stanceQueued = -1;
      if ($('tSeat').hidden) { $('tSeat').hidden = false; document.body.classList.add('riding'); document.body.classList.toggle('posted', !!pveh.ride?.v.post); document.body.classList.toggle('biking', pveh.ride.v.kind === 'bike'); const nm = pveh.ride.v.kind === 'bike' ? '시점' : '좌석'; if ($('tSeat').firstChild.nodeValue !== nm) $('tSeat').firstChild.nodeValue = nm; }
      const jn = pveh.ride.role === 'drive' ? '제동' : '점프'; if ($('tJump').firstChild.nodeValue !== jn) $('tJump').firstChild.nodeValue = jn;
      return null;
    }
    if (!$('tSeat').hidden) { $('tSeat').hidden = true; $('tJump').firstChild.nodeValue = '점프'; document.body.classList.remove('riding'); }
    if (pveh.fly) { player.jumpQueued = false; player.diveQueued = false; player.stanceQueued = -1; return null; }   // 튕겨 나가는 중: 조작 불가
    const it = tdTarget ? null : nearbyInteract();
    if (!it && vPrompt && interactCd <= 0 && (input.hit('KeyE') || input.tap.has('interact'))) { interactCd = 0.4; pveh.enter(); }
    if (it && !raid.on && interactCd <= 0 && (input.hit('KeyE') || input.tap.has('interact'))) {
      interactCd = 1;
      if (it.use) { interactCd = 0.4; it.use(); }
      else if (it.type === 'ammo' && gameMode === 'range') {   // 사격장: 보급 상자에서 지원 무기를 돌아가며 시험
        const i = (SUPPORT.indexOf(SLOT_ORDER[2]) + 1) % (SUPPORT.length + 1);
        weapons.refill(); player.armor = player.armorMax; audio.pickup();
        weapons.dropPack(); if (WEAPONS[SUPPORT[i]]?.pack) weapons.givePack(WEAPONS[SUPPORT[i]].pack);   // 크리메이터 · 맥시건은 이어지는 배낭까지
        if (i < SUPPORT.length) { weapons.giveSupport(SUPPORT[i]); hud.toast(`시험용 지원 무기: ${WEAPONS[SUPPORT[i]].name} (3번) · 다시 E: 다음 무기`, 2.4); }
        else { weapons.clearGear(); hud.toast('지원 무기 반납 · 탄약 보급 완료', 2); }
      }
      else if (it.type === 'ammo') { weapons.refill(); player.armor = player.armorMax; audio.pickup(); hud.toast('탄약 · 수류탄 · 주사기 · 방탄 보급 완료'); }
      else if (it.pve && strike.active) strike.interact(it);
      else mission.interact(it);
    }
    return it;
  }

  // ───── 맨손 제압: 눈치 못 챈 적 바로 뒤(1.8m 안)에서 E ─────
  const cTap = { t: -1e9, from: 0 };
  let specF = true;   // 관전: 누르고 있는 동안 한 번만
  let lensZoom = 0;   // 조준경 렌즈 배율 → 감도
  let td = null, tdTarget = null, vPrompt = null;
  function takedownTarget() {
    if (raid.on) return null;   // 급습: 맨손 제압 없음 (F 는 외치기 · 수갑)
    if (td || weapons.busy() || player.dead || player.prone || !dummies.ai) return null;
    const p = player.position(), fy = player.feetY(), fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
    let best = null, bd = 1.8;
    for (const d of dummies.list) {
      const B = d.brain;
      if (!d.alive || !d.root.visible || d.held || d.down || !B?.on || (B.state === 'combat' && B.seen)) continue;
      const q = d.root.position, dx = q.x - p.x, dz = q.z - p.z, dist = Math.hypot(dx, dz);
      if (dist > bd || dist < 0.2 || Math.abs(q.y - fy) > 0.7) continue;
      const ex = -Math.sin(d.root.rotation.y), ez = -Math.cos(d.root.rotation.y);
      if ((ex * -dx + ez * -dz) / dist > -0.3) continue;     // 적이 등을 보이고 있어야 함
      if ((fx * dx + fz * dz) / dist < 0.55) continue;        // 내가 적 쪽을 보고 있어야 함
      best = d; bd = dist;
    }
    return best;
  }
  function startTakedown(d) {
    td = { d, t: 0, yaw: player.yaw, from: d.root.position.clone(), ry: d.root.rotation.y };
    d.held = true; d.brain.aware = 0;
    weapons.startTakedown(); audio.takedown();
    player.locked = 1.25; if (player.stance === 2) player.stanceQueued = 1;
  }
  function updateTakedown(dt) {
    if (!td) return;
    const d = td.d; td.t += dt;
    player.yaw = td.yaw; player.pitch += (-0.12 - player.pitch) * Math.min(1, dt * 6);
    if (!d.alive || !d.held) { td = null; return; }
    const p = player.position(), fx = -Math.sin(td.yaw), fz = -Math.cos(td.yaw);
    const k = Math.min(1, td.t / 0.22), e = k * k * (3 - 2 * k);
    d.root.position.x = td.from.x + (p.x + fx * 0.6 - td.from.x) * e;
    d.root.position.z = td.from.z + (p.z + fz * 0.6 - td.from.z) * e;
    let dy = td.yaw - td.ry; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    d.root.rotation.y = td.ry + dy * e;
    if (td.t >= 0.95) {
      d.subdue(new THREE.Vector3(fx, -0.2, fz));
      stats.kills++; hud.kill(false, 'hand'); hud.hitmarker(true, false);
      td = null;
    }
  }

  function updateUiMode() {
    const mode = state === 'playing' ? input.effectiveMode() : 'none';
    if (mode === uiMode) return;
    uiMode = mode;
    $('touch').hidden = !(mode === 'touch' || mode === 'hybrid');
    document.body.classList.toggle('touchUI', mode === 'touch' || mode === 'hybrid');
    document.body.classList.toggle('hybrid', mode === 'hybrid');
    $('prompt').querySelector('kbd').hidden = mode === 'touch';
  }

  // ───── 게임 업데이트 ─────
  let fireAdsT = 0;
  let acc = 0;
  const eyeTmp = new THREE.Vector3();
  function updateGame(dt, now) {
    const it0 = handleActions(dt), it = raid.on ? null : it0;   // 급습: E 는 기울이기 → 보급 · 조작 안내 없음
    if (state !== 'playing') return;
    const well = !cr.on || cr.up;   // 쓰러짐 · 관전이 아님
    const rp = well ? raid.prompt(uiMode === 'touch' ? 'btn' : false) : cr.me.st === 'out' && uiMode === 'touch' && cr.ups().length > 1 ? '다음' : null;
    $('tInteract').hidden = !it && !tdTarget && !vPrompt && !rp;
    if (rp) { if ($('tInteract').textContent !== rp) $('tInteract').textContent = rp; }
    else if (it || tdTarget || vPrompt) { const t = tdTarget ? '제압' : !it ? (pveh.ride ? pveh.ride.v.post ? '놓기' : '내리기' : vPrompt.includes('잡기') ? '잡기' : '타기') : it.act || (it.type === 'ammo' ? '보급' : '조작'); if ($('tInteract').textContent !== t) $('tInteract').textContent = t; }
    { const h = input.locked || uiMode !== 'keyboard'; if ($('clickHint').hidden !== h) $('clickHint').hidden = h; }
    { const t = ['앉기', '앉음', '엎드림'][player.stance]; if ($('tCrouch').textContent !== t) { $('tCrouch').textContent = t; $('tCrouch').classList.toggle('lit', player.stance > 0); } }
    const kind = WEAPONS[weapons.current].kind;
    if (player.sprinting || weapons.switchTo || kind !== 'gun') input.cancelAdsToggle(); // 터치 정조준 유지 해제
    const fire = well && input.fireHeld();
    // 설정 '사격 시 자동 정조준': 쏘는 동안(+ 뗀 뒤 0.35초) 정조준 — 단발 총도 연달아 누를 때 조준이 풀렸다 잡혔다 하지 않게
    if (settings.fireAds && fire && kind === 'gun' && !player.sprinting) fireAdsT = 0.35; else fireAdsT = Math.max(0, fireAdsT - dt);
    const ads = well && input.adsHeld() || (fireAdsT > 0 && kind === 'gun');
    const move = input.move();
    const riding = !!pveh.ride || !!pveh.fly;
    const vSeatNow = pveh.fly || (riding && pveh.ride.role !== 'pass');   // 운전석 · 사수석: 조준 보조 끔
    const sprint = input.sprintHeld() && !fire && !riding;

    const aimRes = aim.update(dt, { player, eye: player.currEye, input, dummies, adsing: ads && kind === 'gun' && !vSeatNow, weaponKind: vSeatNow ? 'none' : kind, zoom: lensZoom || Math.min(1, camera.fov / settings.fov) });
    weapons.holdKey = input.down('ShiftLeft') || input.down('ShiftRight'); weapons.touchAim = !input.mouseAiming();
    updateTakedown(dt);

    acc += dt; let n = 0;
    while (acc >= STEP && n < 5) {
      player.reloadLock = !riding && weapons.isReloading() && !isLight(weapons.current);   // 중량 무기: 재장전이 끝날 때까지 달리기 · 점프 · 다이빙 못 함
      player.fixedUpdate(STEP, { move: riding ? { x: 0, y: 0 } : move, sprint, ads: ads && kind === 'gun' });
      pveh.fixedUpdate(STEP, { move, brake: input.down('Space') });
      physics.world.step(); dummies.afterStep(); zombies.afterStep(); if (gameMode === 'campaign') story?.battle.afterStep();
      acc -= STEP; n++;
    }
    if (n === 5) acc = 0;
    physics.sync();
    player.update(dt, now);
    footsteps();

    pveh.postLimit(); pveh.placeRide(acc / STEP, dt);
    placeCamera(acc / STEP, dt);
    const callBlock = strike.blocksFire(fire);
    physics.skipBody = pveh.riddenBody();   // 탄 차량 안에서 쏜 총알·수류탄·로켓은 내 차를 무시
    weapons.update(dt, { fire: fire && !td && !callBlock, ads, sprinting: player.sprinting, autoFire: aimRes.autoFire && !td && !callBlock, crawling: (player.prone && player.moving > 0.3) || !!player.dive });
    grenades.update(dt, explode, { dummies, vehicles });
    projectiles.update(dt, { dummies, collider: player.collider, onExplode: explode, vehicles });
    physics.skipBody = null;
    pveh.update(dt, { fire: fire && !callBlock, alpha: acc / STEP, input });
    updateBooms(dt);
    dummies.update(dt, player.position(), acc / STEP);   // 래그돌: 물리 단계 사이를 보간해서 부드럽게
    zombies.update(dt, acc / STEP); if (level.wreck?.act.length) level.wreck.update(dt); bossHud?.update(dt, zombies.boss);
    if (story && gameMode === 'campaign') { story.update(dt, acc / STEP); if (input.hit('KeyH') || input.tap.has('squad')) story.battle.order(); }
    mission.update(dt); if (state !== 'playing') return;
    raid.update(dt);
    if (rtut) { rCourse.update(dt); comms.update(dt, { yaw: player.yaw, eye: camera.position, target: null }); }
    if (gameMode === 'tut' && course) { course.update(dt); comms.update(dt, { yaw: player.yaw, eye: camera.position, target: null }); }
    if (gameMode !== 'pve' && strike.active) strike.update(dt, { fire: fire || input.hit('KeyK') });
    if (gameMode === 'pve') { strike.update(dt, { fire: fire || input.hit('KeyK') }); comms.update(dt, { yaw: player.yaw, eye: camera.position, target: strike.target() }); objective.update(dt, camera.position); }
    if (gameMode === 'campaign') { comms.update(dt, { yaw: player.yaw, eye: camera.position, target: mission.active ? mission.target() : null }); objective.update(dt, camera.position); fx.update(dt); }
    if (tut.on) { tut.update(dt); if (state !== 'playing') return; }
    effects.update(dt);
    weapons.shells.update(dt);
    { const k = raid.on ? 'F' : 'E', kb = $('prompt').firstChild; if (kb.textContent !== k) kb.textContent = k; }
    touchKeys(raid.on, !!pveh.ride);
    { const cd = raid.on ? 0 : Math.ceil(weapons.stakeCd()), t = raid.on ? '램' : cd ? cd + '초' : WEAPONS[SLOT_ORDER[5]].short; if ($('tMelee').textContent !== t) $('tMelee').textContent = t; $('tMelee').classList.toggle('dim', raid.on ? !raid.aim : cd > 0); }
    hud.update(dt, { player, weapons, stats, prompt: tdTarget ? '맨손 제압' : rp && well ? raid.prompt(uiMode === 'touch') : it ? (it.label || '탄약 보급') : vPrompt, aim, yaw: player.yaw, dummies, eye: camera.position, camera });
    if (raid.on && people) {   // 급습: 왼쪽 위 = 용의자 · 민간인 · 수갑 (처치 수 대신)
      const c = people.counts(), leftC = c.left - c.leftS - c.leftK, t = `${c.clear != null ? '철수까지 ' + Math.ceil(c.clear) + '초 · ' : ''}보고 ${c.rep}/${Math.max(c.met, c.rep)} · 무기 ${c.wep.got}/${c.wep.seen} · 수갑 ${c.cuffs} · ${fmtT(people.time)}`;
      if ($('score').textContent !== t) $('score').textContent = t;
      const k = c.leftS + ',' + leftC + ',' + c.leftK; if (k !== leftKey) { leftKey = k; $('rlS').textContent = c.leftS; $('rlC').textContent = leftC; $('raidLeft').children[0].classList.toggle('zero', !c.leftS); $('raidLeft').children[1].classList.toggle('zero', !leftC); const ek = $('raidLeft').children[2]; ek.hidden = !c.kid; $('rlK').textContent = c.leftK; ek.classList.toggle('zero', !c.leftK); }
      injuryHud.update();
    }

    if (player.dead && (pveh.ride || pveh.fly)) pveh.eject();
    if (player.dead && gameMode === 'pve') {
      strike.died();
      if (strike.over) return;
      $('deadTitle').textContent = '전사';
      $('deadText').textContent = `남은 증원 ${strike.lives}`;
      $('deadNote').textContent = cs.on ? (cs.othersAlive() ? '동료가 증원(↑↓→←↑)을 부르면 그 자리로 다시 투입합니다 · 모두 쓰러지면 자동 투입' : '분대 전원이 쓰러짐 — 잠시 후 다시 투입합니다…') : '잠시 후 수송기에서 낙하산으로 다시 투입합니다…'; $('deadNote').hidden = false; $('deadBtns').hidden = true;
      state = 'dead'; deadT = 0; input.active = false; input.releaseTouches(); menu.show('dead'); grenades.hidePreview(); $('clickHint').hidden = true;
      return;
    }
    if (player.dead && gameMode === 'raid') { if (cr.on) cr.goDown(); else if (state === 'playing') raidDie(); return; }
    if (player.dead) {
      $('deadNote').textContent = '잠시 후 다시 시작합니다…';
      const cause = player.lastCause === 'enemy' ? '적에게 당했습니다.' : '자기 수류탄에 당했습니다.';
      const camp = gameMode === 'campaign', btns = camp;
      $('deadTitle').textContent = btns ? '전사' : '사망';
      $('deadText').textContent = camp ? `${cause} 마지막 체크포인트에서 다시 시작할 수 있습니다.` : cause;
      $('deadNote').hidden = btns; $('deadBtns').hidden = !btns;
      $('btnRetry').textContent = camp ? '체크포인트에서 다시' : '다시 하기';
      if (btns && document.pointerLockElement) document.exitPointerLock();
      state = 'dead'; deadT = 0; input.active = false; input.releaseTouches(); menu.show('dead'); grenades.hidePreview(); $('clickHint').hidden = true;
    }
  }

  // 발소리: 걸음 흔들림(bob)이 반 바퀴 돌 때마다 한 걸음 (화면이 가장 내려가는 순간)
  let stepIdx = 0;
  function footsteps() {
    if (player.landed) { audio.land(Math.min(1, 0.5 + player.landed)); player.landed = 0; stepIdx = Math.floor(player.bob / Math.PI + 0.25); return; }
    const i = Math.floor(player.bob / Math.PI + 0.25);
    if (i !== stepIdx) {
      stepIdx = i;
      if (player.grounded && player.moving > 0.8 && !player.prone) {
        audio.step({ sprint: player.sprinting, crouch: player.crouched || weapons.adsAmount() > 0.5 });
        // 발소리도 적에게 들림: 달리기 11m, 걷기 5m (정조준 걸음 3m), 앉아 걷기 1.5m, 포복은 안 들림
        const r = player.sprinting ? 11 : player.crouched ? 1.5 : weapons.adsAmount() > 0.5 ? 3 : 5;
        dummies.noise(player.position(), r, 'quiet');
      }
    }
  }

  function placeCamera(alpha, dt) {
    player.eye(alpha, camera.position);
    const adsT = weapons.adsAmount();
    const bobK = Math.min(1, player.moving / 4) * (player.grounded ? 1 : 0) * (1 - adsT * 0.85);
    camera.position.y += Math.sin(player.bob * 2) * 0.028 * bobK - player.landDip;
    camera.position.x += Math.cos(player.yaw) * Math.cos(player.bob) * 0.015 * bobK;
    camera.position.z -= Math.sin(player.yaw) * Math.cos(player.bob) * 0.015 * bobK;
    const sh = effects.shake * 0.03;
    // 다이브: 몸이 날아가는 동안 시점이 기울고 출렁임 (축 늘어진 몸)
    const dv = player.dive ? Math.sin(Math.min(1, player.dive.t / 0.55) * Math.PI) : 0, dvR = dv * 0.32 * (player.dive?.spin || 1);
    camera.rotation.set(player.pitch + weapons.recoil + weapons.scopeSway.y + (Math.random() - .5) * sh - dv * 0.18, player.yaw + weapons.recoilYaw + weapons.scopeSway.x + (Math.random() - .5) * sh, (Math.random() - .5) * sh * 0.5 + dvR);
    raid.applyCam(camera);   // 급습: 기울이기 · 램 충격 · 손전등
    if (cr.on) cr.cam(camera, dt);   // 쓰러짐 · 동료 눈으로 관전
    strike.ins.applyCam(camera);   // 낙하산 강하: 수송기 안 시점 · 뛰어내릴 때 쏠림 · 낙하 흔들림
    if (pveh.applyCam(camera, alpha)) camera.rotation.z += (Math.random() - .5) * sh * 0.5;   // 운전석 · 전차 포수: 3인칭
    const w = WEAPONS[weapons.current];
    const baseFov = settings.fov + (player.sprinting ? 4 : 0) + (strike.ins.on ? strike.ins.fovAdd : 0) + (pveh.fovAdd || 0);
    const zoomFov = (w.adsFov || settings.fov) * settings.fov / 75;
    // 조준경 무기: 화면은 살짝만 당기고, 확대는 가운데 렌즈 안에서만 (렌즈 밖 주변 · 버튼이 보임)
    const adsFov = w.scope ? baseFov * 0.84 : zoomFov;
    const fov = baseFov + (adsFov - baseFov) * adsT;
    camera.fov += (fov - camera.fov) * Math.min(1, dt * 18);
    camera.updateProjectionMatrix();
    const L = post.lens; L.on = !!w.scope && weapons.scoped() && !pveh.thirdPerson?.();
    if (L.on) {
      const W = innerWidth, H = innerHeight; L.r = Math.min(W * 0.31, H * 0.4); L.cx = W / 2; L.cy = H / 2;
      L.fov = zoomFov * (2 * L.r / H);
      document.documentElement.style.setProperty('--sr', L.r + 'px');
    }
    lensZoom = L.on ? Math.min(1, zoomFov / settings.fov) : 0;
    camera.updateMatrixWorld();
    light.sky.position.copy(camera.position);
  }

  // 타이틀 배경: 플레이어 대원 주위를 천천히 오가는 카메라 (대원은 화면 오른쪽)
  let orbit = 0;
  const opTarget = new THREE.Vector3(OP.x, 0, OP.z + 60);
  function titleCamera(dt) {
    orbit += dt * 0.12;
    const a = Math.sin(orbit) * 0.4 - 0.3, R = 3.3, fov = 48;
    camera.fov = fov; camera.updateProjectionMatrix();
    camera.position.set(OP.x + Math.sin(a) * R, OP.y + 1.3, OP.z + Math.cos(a) * R);
    // 대원이 메뉴와 겹치지 않게 화면 오른쪽에 오도록 시선을 옆으로 비킴
    const halfW = Math.tan(fov * Math.PI / 360) * camera.aspect * R;
    const off = Math.min(halfW * 0.6, 2.2);
    const right = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    camera.lookAt(OP.x - right.x * off, OP.y + 1.0, OP.z - right.z * off);
    operator.update(dt, opTarget);
    light.sky.position.copy(camera.position);
    dummies.update(dt, camera.position);
    physics.world.step(); physics.sync();
    effects.update(dt);
  }

  // ───── 메인 루프 ─────
  let last = performance.now();
  let inGameCls = null;
  function frame(now) {
    requestAnimationFrame(frame); const fT0 = performance.now();
    if (ctxLost) return;   // 그래픽 문맥을 잃은 뒤: 버린 CPU 사본을 다시 올리려다 매 프레임 오류가 쏟아지며 멈추던 것 → 그리지 않고 다시 불러오기를 기다림
    if ((state === 'playing') !== inGameCls) { inGameCls = state === 'playing'; document.body.classList.toggle('inGame', inGameCls);
      if (!inGameCls && weapons.spinV) { weapons.spinV = 0; audio.spin?.(0); } }   // 메뉴·로비에서는 터치 스크롤 허용
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (dyn.pending) { dyn.pending = false; resize(); }
    updateUiMode();
    const paused0 = state === 'paused';   // P 로 방금 멈춘 것을 같은 프레임에 다시 풀지 않게
    if (state === 'playing') { updateGame(dt, now); goodT += dt; }
    if (now - resume.t > 3000) { resume.t = now; if (state !== 'title' && state !== 'loading') saveRun(); }   // 3초마다 적어 둠
    if (coop.net?.active) {   // 멀티: 내 상태 보내기 · 동료 아바타 · 분대 목록
      const ig = coop.inGame && (gameMode === 'coop' || (gameMode === 'pve' && cs.on) || (cr.on && cr.phase === 'run' && state !== 'rplan' && state !== 'loading')) && state !== 'title';
      igNow = ig; cfx.update(dt);
      coop.net.tick(dt, ig ? myNetState() : null); cs.tick(dt); cr.tick(dt); if (cr.on) { raidDownHud(); if (state === 'paused' && cr.phase === 'run') raidBg(dt, now); } avatars.update(dt, ig ? coop.net : null, camera, player.collider, PLAYER_QUERY); coop.update(dt);
    } else { igNow = false; if (avatars.list.size) avatars.clear(); }
    if (coop.net?.active && !coop.net.playing) avatars.preload(coop.net.roster);
    if (bigMap.open) { if (state === 'playing' || state === 'plan') bigMap.update(dt); else mapShow(false); }
    else if (state === 'title' && !window.__camHold) titleCamera(dt);
    else if (state === 'intro') cineFrame(dt);
    else {
      input.consumeLook();
      if (paused0 && state === 'paused' && input.hit('KeyP')) play(null);
      if (state === 'dead') { deadT += dt; effects.update(dt); if (gameMode === 'pve') { if (deadT > 4 && strike.active && !strike.over && (!cs.on || !cs.othersAlive() || deadT > 60)) { strike.redeploy(); menu.hideAll(); state = 'playing'; input.active = true; } }
      else if (gameMode === 'raid') { if (raidWhy && deadT > 2.4) raidEnd(raidWhy); }
      else if (deadT > 3 && gameMode !== 'campaign') { player.respawn(); dummies.calm(); menu.hideAll(); state = 'playing'; input.active = true; } }
    }
    // 해는 고정 → 그림자는 움직이는 물체(표적·소품)만 반영되면 되므로 몇 프레임마다 갱신
    if (++shadowTick >= (settings.quality === 'high' ? 2 : device.isTouch ? 4 : 3)) { shadowTick = 0; renderer.shadowMap.needsUpdate = true; night.shadowTurn?.(camera); }
    if (CAMP || ZONE) { light.follow(camera.position); level.tick?.(dt, camera.position); level.farCull(camera.position, dt); }
    if (farHorde) { const zOp = state === 'playing' && strike.active && strike.variant === 'zombie' && !strike.over;
      farHorde.update(dt, camera.position, zOp && !cs.guest ? promote : null, zOp ? Math.min(0.6, 0.18 + strike.t / 900) : 0); }
    if (RAID) level.raid.tick?.(now, night);
    if (RAID && level.raid.cull(camera)) { night.poolT = 0; renderer.shadowMap.needsUpdate = true; night.shadowTurn?.(camera, true); }   // 급습: 지금 층만 그림
    night.update(dt, camera, { audio, vm: weapons.vmLights, muzzle: effects.flashLight.intensity }); harbor.update(dt, audio);
    BTS?.update(dt, camera);
    post.update(dt);
    // 로비에서 배경 그림이 화면을 덮고 있으면 3D 장면은 그리지 않음 (배터리 · 발열)
    const lobbyPic = (state === 'title' && !$('title').hidden) || state === 'plan' || state === 'rplan';   // 작전 지도도 화면을 다 덮음
    const far = RAID && people?.on && !lobbyPic ? [...people.hideFar(), ...(avatars.list.size ? avatars.hideFar(level.raid) : [])] : null;   // 숨긴 층의 사람은 그리는 동안만 감춤 (판정은 그대로)
    setLodView(camera, post.lens, _lv);
    if (strike.active) strike.tiny(camera, renderer.domElement.height * (post.lens.on ? Math.max(1, Math.tan(camera.fov * Math.PI / 360) / Math.tan(post.lens.fov * Math.PI / 360)) : 1), dt);
    if (!lobbyPic) zombies.lod(camera, ZLOD[settings.quality] || ZLOD.medium, post.lens);
    if (!lobbyPic) post.render(state !== 'title' && !tutAsk && (state !== 'intro' || !!(story ? story.cut.fp : cine?.fp)) && !(state === 'playing' && strike.ins.hideVM));
    if (far) for (const r of far) r.visible = true;
    post.lens.on = false;   // 렌즈는 매 프레임 placeCamera 가 다시 켬
    if (state === 'playing') post.watch(now, onBlack);
    if ((window.__cfFrames = (window.__cfFrames || 0) + 1) === 1) mark('첫 화면 그림');
    window.__cfJs = (window.__cfJs || 0) * 0.9 + (performance.now() - fT0) * 0.1;   // 진단: 프레임 처리 시간(JS·그리기 명령)
    input.endFrame();
    adaptResolution(dt);
  }
  // 게임 중 화면이 통째로 까매짐(게임은 계속 돌아감): 1번째 = 후처리 버퍼를 새로 만듦, 2번째 = 후처리(빛 번짐) 끔, 3번째 = 새로 불러옴
  // 그래픽 문맥을 잃음: 저장 → 멈춤 → (PC) 그 자리에서 되살림 · (터치 기기 · 못 되살림) 다시 불러와 이어하기
  let reloading = false;
  const gfxReload = () => { if (reloading) return; reloading = true; if (state === 'playing') pause(); saveRun(); $('gfxLost').hidden = false; const go = () => { if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', go); setTimeout(() => location.reload(), 600); } }; document.addEventListener('visibilitychange', go); go(); };
  let backT = 0;
  onLost = () => {
    if (state === 'playing') pause();
    saveRun(); $('gfxLost').hidden = false; clearTimeout(backT);
    if (LITE) { gfxReload(); return; }   // 버린 CPU 사본은 되살릴 수 없음
    backT = setTimeout(gfxReload, 8000);   // 브라우저가 돌려주지 않으면
  };
  onBack = async () => {
    if (LITE) return;
    clearTimeout(backT);
    try {
      await light.rebuildEnv(); weapons.vmScene.environment = light.env;
      ctxLost = false; post.dispose(); post.mode = null; resize(); renderer.shadowMap.needsUpdate = true; night.poolT = 0;
      if (state === 'paused') { $('pauseTitle').textContent = '이어서 하기'; $('pauseNote').hidden = false; $('pauseNote').innerHTML = '그래픽이 잠깐 끊겨 멈춰 두었습니다.<br>준비되면 <b>계속하기</b>를 누르세요.'; }
      setTimeout(() => { $('gfxLost').hidden = true; }, 400);
    } catch (e) { console.warn(e); gfxReload(); }
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && state !== 'title' && state !== 'loading') saveRun(); });   // 다른 앱으로 가면 저장 (멈추는 것은 위에서)
  addEventListener('pagehide', saveRun);
  let blackN = 0;
  function onBlack(why) {
    if (why === 'lost') return;   // 문맥 손실은 webglcontextlost 에서 처리
    blackN++;
    window.__diag?.add('검은 화면 감지', `${blackN}번째 · 해상도 ${window.__cfScale} · 화질 ${settings.quality}${autoTier ? ' · 자동 단계 ' + autoTier : ''}`);
    if (blackN === 1) { post.dispose(); post.mode = null; resize(); }
    else if (blackN === 2) { autoTier = Math.max(autoTier, 1); post.dispose(); post.mode = null; resize(); hud.toast?.('화면 오류로 빛 번짐 효과를 껐습니다', 3); }
    else gfxReload();
  }
  // 1초 평균 프레임 시간으로 해상도 배율 조절 (0.6 ~ 1)
  function adaptResolution(dt) {
    if (state !== 'playing' && state !== 'title' && state !== 'intro') return;
    dyn.acc += dt; dyn.n++;
    if (dyn.acc < 1) return;
    const ms = dyn.acc / dyn.n * 1000; dyn.acc = 0; dyn.n = 0;
    if (dyn.cool > 0) { dyn.cool--; return; }
    let s = dyn.scale;
    // 해상도가 이미 최저인데도 3초 넘게 느리면 무거운 효과를 한 단계씩 끔 (보급형 아이패드)
    if (s <= FLOOR && ms > 26 && state === 'playing') {
      if (++dyn.slow >= 3 && autoTier < 2 && !NOAUTO) {
        dyn.slow = 0; autoTier++; dyn.cool = 3;
        light.apply(effQ('light')); renderer.shadowMap.needsUpdate = true; resize();
        hud.toast?.(autoTier === 1 ? '프레임 유지를 위해 빛 번짐 효과를 껐습니다' : '프레임 유지를 위해 그림자를 껐습니다', 3);
        return;
      }
    } else dyn.slow = 0;
    // 해상도를 낮췄는데 프레임이 거의 안 좋아졌으면(그리기 말고 계산이 느린 경우) 되돌리고 한동안 안 낮춤 → 괜히 흐려지지 않게
    if (dyn.tried) {
      const t = dyn.tried; dyn.tried = null;
      const f = (dyn.scale / t.from) ** 2;   // 남은 픽셀 비율: 그리기가 느린 거라면 프레임 시간도 대략 이만큼 줄어야 함
      if (ms > t.ms * (1 - 0.35 * (1 - f))) { dyn.hold = 30; if (s !== t.from) { dyn.scale = t.from; dyn.cool = 1; dyn.pending = true; } return; }
    }
    if (dyn.hold > 0) dyn.hold--;
    if (ms > 24 && !(dyn.hold > 0)) { s = Math.max(FLOOR, s - (ms > 34 ? 0.1 : 0.06)); if (s !== dyn.scale) dyn.tried = { ms, from: dyn.scale }; }
    else if (ms < 18.5 && s < 1) s = Math.min(1, s + 0.05);
    if (s !== dyn.scale) { dyn.scale = s; dyn.cool = 1; dyn.pending = true; } // 크기 변경은 다음 프레임 그리기 직전에 (화면 깜빡임 방지)
  }

  // ── 모든 준비를 끝낸 뒤에만 시작 (게임 중 멈칫·튕김 방지) ──
  // 1) 남은 텍스처 파일 다 받기 (멈춘 파일이 있어도 25초 뒤엔 진행)
  await loadStep(0.9, '텍스처·소리 받는 중…');
  await Promise.race([Promise.all([loadsIdle(), ...pbr.pending, soldierSet.goreReady || null, audio.ready]), new Promise(r => setTimeout(r, 25000))]);
  mark('소리 ' + Object.keys(audio.buf).length + '개 준비');
  // 2) 셰이더 미리 만들기: 장면·총·효과의 모든 재질을 조금씩 나눠 컴파일 (한 번에 하면 아이패드가 멈춤)
  await warmUp(renderer, camera, post.composer?.readBuffer || null, [[scene, scene, false], [weapons.vmScene, weapons.vmScene, true]], (k) => {
    $('loadFill').style.width = (0.9 + k * 0.1) * 100 + '%'; $('loadText').textContent = '그래픽 준비 중… ' + Math.round(k * 100) + '%';
  });
  mark('셰이더 준비 끝');
  for (const d of dummies.list) { try { d.prewarmWounds?.(); } catch (e) { console.warn(e); } }   // 첫 총상 계산 준비
  mark('총상 준비 끝');
  if (device.isTouch) mark('텍스처 CPU 사본 버림 ' + releaseTexCpu(renderer, [scene, weapons.vmScene]));
  // 처음 온 사람(로그인 · 게스트 기록이 없음): 로비보다 기본 훈련 먼저
  let firstTut = false;
  { const q = new URLSearchParams(location.search);
    if (BASEMAP && !tutDone('basic') && !['go', 'room', 'mkroom', 'resume'].some(k => q.get(k)) && !resume.read()) {
      await loadStep(1, '튜토리얼 준비 중…'); await Promise.race([account.ready, new Promise(r => setTimeout(r, 6000))]);
      if (account.needsLogin) firstTut = true;
    } }
  await loadStep(1, firstTut ? '튜토리얼 준비 중…' : '완료');
  $('loading').hidden = true; bootDone = true; if (ctxLost) onLost();
  setInterval(() => { if (!ctxLost) releaseBitmaps(renderer); }, 700);   // 올라간 그림의 CPU 사본을 조금씩 비움
  setTimeout(() => keepFiles().catch(e => console.warn('파일 보관', e)), 2500);
  window.__diag?.ok();
  // 캠페인 첫 방문: 인트로 → 임무 1 바로 시작. 그 뒤로는 임무 선택 로비
  menu.show('title');
  account.ready.then(() => { showBest(); if (state !== 'title' || intro || tutAsk || firstTut) return; if (account.needsLogin) acctUI.open(true); else if (account.askUpgrade()) acctUI.move(); else warSoon(); });
  requestAnimationFrame(frame);
  // 로비에서 고른 모드로 바로 (페이지를 옮겨 온 경우): 같은 작업 안에서 시작해 로비가 한 번도 보이지 않음
  //   하던 게임이 저장돼 있으면 (브라우저가 탭을 닫았거나 그래픽이 끊김): 같은 맵이면 바로 불러와 멈춰 두고, 아니면 물어봄
  { const q = new URLSearchParams(location.search), op = q.get('op'), want = q.get('resume') === '1', cp = TUTC || q.get('go') === '1' || q.get('room') || q.get('mkroom') ? null : resume.read();
    if (want) { q.delete('resume'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '')); }
    const same = cp && resume.same(cp, RUN_ID);
    if (cp && same && cp.mode !== 'room' && (want || resume.auto(cp))) { try { resumeRun(cp); } catch (e) { console.error(e); resume.clear(); quit(); hud.toast('이어하지 못했습니다. 처음부터 다시 시작해 주세요.', 4); } }
    else if (cp) resume.ask(cp, () => { audio.init(); if (same || cp.mode === 'room') resumeRun(cp); else location.href = resume.url(cp); });
    else if (q.get('go') === '1' && ['range', 'pve', 'pvez', 'raid', 'tut', 'rtut'].includes(op)) {
      const pt = q.get('pt') || (device.isTouch ? 'touch' : 'mouse');
      q.delete('go'); q.delete('pt'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));   // 새로고침하면 로비로
      start(op, pt);
    } }
  coop.ready();   // 방 주소로 열렸으면: 불러오는 동안 붙어 둔 방으로
  if (firstTut) tutWelcome();
  if (TUTC && state === 'title') campAsk();
  if (STORY && state === 'title') storyAsk(); else if (CHAP && state === 'title') chapAsk();
  window.__game = { story, storyDef, storyGo, playCine, war, warNews, eco, openWarMap, warCheck, tut, get course() { return course; }, injuries, AAR, warMap, prep, goMission, get mission_() { return opRun?.m; }, resume, saveRun, raid, people, level, coop, cs, cr, raidPlan, cfx, avatars, projectiles, grenades, vehicles, pveh, account, grant, farHorde, strike, zombies, runIntro, endIntro, cine, comms, objective, fx, get intro() { return intro; }, get td() { return td; }, takedownTarget, startTakedown, hud, night, light, start, mission, startMission, MISSIONS, level, dyn, effects, audio, scene, camera, player, weapons, dummies, physics, input, stats, get state() { return state; }, play, pause, explode, renderer, setNV, post };
  void eyeTmp;
}

// 터치 기기: GPU에 올라간 텍스처의 CPU 사본(사진·캔버스)을 1×1 로 바꿔 메모리 해제. 아직 안 올라간 것은 올라가는 즉시.
//   (재질마다 복제한 텍스처가 올라가서 PBR 원본에 건 해제 훅이 불리지 않던 것 → 아이패드에서 약 110MB가 남아 있었음, v0.7.36)
//   그래픽 문맥을 잃으면 페이지를 새로 불러오므로 다시 올릴 일 없음
function releaseTexCpu(renderer, roots) {
  const one = document.createElement('canvas'); one.width = one.height = 1;
  const drop = (t) => { const d = t.source.data; if (d && (d.width || 0) * (d.height || 0) > 4 && !d.data) { t.source.data = one; d.close?.(); } };
  const seen = new Set(); let n = 0;
  for (const root of roots) root.traverse(o => {
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) for (const k in m) {
      const t = m[k];
      if (!t || !t.isTexture || seen.has(t) || t.isRenderTargetTexture || t.isDataTexture || t.isCubeTexture || t.isVideoTexture || t.userData?.keepCpu) continue;
      seen.add(t);
      if (renderer.properties.get(t).__webglTexture) { drop(t); n++; }
      else { const prev = t.onUpdate; t.onUpdate = (x) => { t.onUpdate = prev; prev?.(x); drop(t); }; }
    }
  });
  return n;
}

// 재질을 묶음별로 컴파일 + 텍스처 GPU 업로드. 묶음마다 한 프레임 쉬어 화면이 멈추지 않게
async function warmUp(renderer, camera, target, pairs, progress) {
  const jobs = [], seenTex = new Set();
  // 텍스처는 보이는 물체(+ 총)만 미리 올림: 숨은 옷 변형 등까지 올리면 아이패드 메모리만 더 씀
  const shown = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  for (const [root, lights, allTex] of pairs) { const list = []; root.traverse(o => { if (o.material) list.push(o); }); for (let i = 0; i < list.length; i += 24) jobs.push([list.slice(i, i + 24), lights, allTex]); }
  const texOf = (m) => { for (const k in m) { const v = m[k]; if (v && v.isTexture && !seenTex.has(v) && v.image && !v.isRenderTargetTexture) { seenTex.add(v); renderer.initTexture(v); } } };
  const total = jobs.reduce((a, j) => a + j[0].length, 0); let done = 0;
  for (const [part, lights, allTex] of jobs) {
    const fake = { traverse(cb) { part.forEach(cb); }, traverseVisible() {} };
    try {
      renderer.setRenderTarget(target);   // 실제처럼 후처리 버퍼에 그릴 때의 셰이더 변형으로 만들어야 재사용됨
      const p = renderer.compileAsync(fake, camera, lights);
      renderer.setRenderTarget(null);
      await p;
      for (const o of part) if (allTex || shown(o)) for (const m of Array.isArray(o.material) ? o.material : [o.material]) texOf(m);
    } catch (e) { console.warn('warmUp', e); }
    done += part.length; progress(done / total);
    await nextFrame();
  }
}

boot().catch(err => {
  console.error(err); window.__diag?.add('불러오기 중단', err && (err.stack || err.message) || err); window.__diag?.show();
  $('loadText').textContent = '불러오기 실패: ' + (err && err.message || err) + ' (Safari 16.4 이상 / 최신 크롬이 필요합니다)';
});
