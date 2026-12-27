// 설정 저장/불러오기 (각 기기 브라우저의 localStorage)
// 아이패드판(ipad.html 또는 ?lite): 절단·장기 없이 래그돌·출혈만, 설정도 따로 저장 (기본 화질 '보통')
// 휴대폰판(phone.html 또는 ?phone): 아이패드판 + 작은 가로 화면용 배치·낮은 화질 (테스트용 임시판)
export const PHONE = /(^|\/)phone(\.html)?$/i.test(location.pathname) || new URLSearchParams(location.search).has('phone');
export const LITE = PHONE || /(^|\/)ipad(\.html)?$/i.test(location.pathname) || new URLSearchParams(location.search).has('lite');
const KEY = PHONE ? 'cityfront.phone.settings.v1' : LITE ? 'cityfront.ipad.settings.v1' : 'cityfront.settings.v1';
const BEST_KEY = 'cityfront.best.v1';

const ua = navigator.userAgent;
const isIOS = /iP(ad|hone|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isTouch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
export const device = { isIOS, isTouch };
// 손가락이 주 입력인 기기 (아이패드·휴대폰): 처음부터 터치 조작
const touchFirst = isTouch && (isIOS || LITE || matchMedia('(hover: none)').matches);

export const defaults = {
  controlMode: touchFirst ? 'touch' : 'auto',        // auto | keyboard | hybrid | touch
  autoFull: true,             // 게임을 시작할 때 전체화면으로
  keyTurnSpeed: 1,
  touchSens: 1,
  mouseSens: 1,
  autoPitch: true,
  aimAssist: 0.6,
  autoFire: false,
  fireAds: false,
  bike3p: false,              // 오토바이를 3인칭으로 (끄면 1인칭 · 타는 중 T 로도 바뀜)
  unlockAll: false,           // 테스트 모드: 잠긴 무기·스트라타젬도 전부 사용 (암호 코드를 넣어야 켜짐)
  testKey: 0,                 // 암호 코드를 맞게 넣은 표시
  operator: 'base',           // 고른 대원: base | heavy | colossal (1인칭 팔 모습)
  joystick: 'floating',       // floating | fixed
  buttonScale: 1,
  buttonOpacity: 0.55,
  quality: isTouch ? 'medium' : 'high',
  fov: 75,
  crosshair: 0,
  showFps: false,
  difficulty: isTouch ? 'easy' : 'normal',   // 교전 모드 적 난이도: easy | normal | hard
  volume: 0.7,
};

if (LITE) defaults.quality = 'medium';
if (PHONE) Object.assign(defaults, { quality: 'low', buttonScale: 0.8, fov: 80, difficulty: 'easy' });
export const settings = { ...defaults };
try { Object.assign(settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 저장소 사용 불가 */ }
// v0.7.29: 터치 기기는 예전에 저장된 '자동'도 한 번 터치 전용으로 바꿈 (그 뒤 직접 바꾼 값은 유지)
if (!settings.v29) { if (touchFirst && settings.controlMode === 'auto') settings.controlMode = 'touch'; settings.autoFull = true; settings.v29 = 1; }
// 그래픽 문맥을 잃고 다시 시작한 경우: 이번 접속만 '낮음' (저장된 화질은 그대로)
const forceLow = (() => { try { return sessionStorage.getItem('cityfront.forceLow') === '1'; } catch (e) { return false; } })();
const savedQ = settings.quality;
if (forceLow) settings.quality = 'low';
export const sessionLow = forceLow;

// 테스트 모드 암호 코드: 맞게 넣은 기기에서만 켜 둘 수 있음 (예전에 켜 둔 것도 다시 넣어야 함)
const TEST_KEY = 2347997513, codeHash = (s, salt = 'cf.test.') => { let h = 2166136261; for (const c of salt + s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return h >>> 0; };
if (settings.testKey !== TEST_KEY) settings.unlockAll = false;
export function enterTest(code) { if (codeHash(String(code)) !== TEST_KEY) return false; settings.testKey = TEST_KEY; setSetting('unlockAll', true); return true; }
// 캠페인 잠금 (다듬는 동안): 암호 코드를 넣어야 들어감. 이 창을 닫을 때까지만 기억 (장마다 페이지가 새로 열리므로)
export const CAMP_CODE = true;   // false 로 바꾸면 잠금이 없어짐
const CAMP_KEY = 2878112630, CAMP_SS = 'cityfront.camp'; let campOk = false;
export const campOpen = () => { if (!CAMP_CODE || campOk) return true; try { return sessionStorage.getItem(CAMP_SS) === String(CAMP_KEY); } catch (e) { return false; } };
export function enterCamp(code) { if (codeHash(String(code), 'cf.camp.') !== CAMP_KEY) return false; campOk = true; try { sessionStorage.setItem(CAMP_SS, String(CAMP_KEY)); } catch (e) { /* 저장소 사용 불가: 이 페이지에서만 */ } return true; }
delete settings.strongRecoil;   // v0.58.1: 반동을 줄이는 설정을 없앰 (모두 같은 반동)

const subs = new Set();
const keep = {};   // 이 페이지에서만 바꿔 쓰는 값 (저장할 때는 원래 값)
export function holdSetting(k, v) { if (!(k in keep)) keep[k] = settings[k]; settings[k] = v; }
function save() { try { localStorage.setItem(KEY, JSON.stringify({ ...settings, ...(forceLow && settings.quality === 'low' ? { quality: savedQ } : {}), ...keep })); } catch (e) {} }
export function setSetting(k, v) { settings[k] = v; save(); subs.forEach(f => f(k, v)); }
export function onSettings(f) { subs.add(f); }
export function resetSettings() { for (const k in defaults) settings[k] = defaults[k]; save(); subs.forEach(f => f('*')); }

export function loadBest() { try { return JSON.parse(localStorage.getItem(BEST_KEY) || 'null'); } catch (e) { return null; } }
export function saveBest(b) { try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) {} }
