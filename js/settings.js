// 설정 저장/불러오기 (각 기기 브라우저의 localStorage)
// 아이패드판(ipad.html 또는 ?lite): 절단·장기 없이 래그돌·출혈만, 설정도 따로 저장 (기본 화질 '보통')
export const LITE = /(^|\/)ipad(\.html)?$/i.test(location.pathname) || new URLSearchParams(location.search).has('lite');
const KEY = LITE ? 'cityfront.ipad.settings.v1' : 'cityfront.settings.v1';
const BEST_KEY = 'cityfront.best.v1';

const ua = navigator.userAgent;
const isIOS = /iP(ad|hone|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isTouch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
export const device = { isIOS, isTouch };

export const defaults = {
  controlMode: 'auto',        // auto | keyboard | hybrid | touch
  keyTurnSpeed: 1,
  touchSens: 1,
  mouseSens: 1,
  autoPitch: true,
  aimAssist: 0.6,
  autoFire: false,
  joystick: 'floating',       // floating | fixed
  buttonScale: 1,
  buttonOpacity: 0.55,
  quality: isTouch ? 'medium' : 'high',
  fov: 75,
  crosshair: 0,
  showFps: false,
  strongRecoil: false,
  difficulty: isTouch ? 'easy' : 'normal',   // 교전 모드 적 난이도: easy | normal | hard        // 반동 강화 (끄면 기본 반동)
  volume: 0.7,
};

if (LITE) defaults.quality = 'medium';
export const settings = { ...defaults };
try { Object.assign(settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 저장소 사용 불가 */ }
// 그래픽 문맥을 잃고 다시 시작한 경우: 이번 접속만 '낮음' (저장된 화질은 그대로)
const forceLow = (() => { try { return sessionStorage.getItem('cityfront.forceLow') === '1'; } catch (e) { return false; } })();
const savedQ = settings.quality;
if (forceLow) settings.quality = 'low';
export const sessionLow = forceLow;

const subs = new Set();
function save() { try { localStorage.setItem(KEY, JSON.stringify(forceLow && settings.quality === 'low' ? { ...settings, quality: savedQ } : settings)); } catch (e) {} }
export function setSetting(k, v) { settings[k] = v; save(); subs.forEach(f => f(k, v)); }
export function onSettings(f) { subs.add(f); }
export function resetSettings() { for (const k in defaults) settings[k] = defaults[k]; save(); subs.forEach(f => f('*')); }

export function loadBest() { try { return JSON.parse(localStorage.getItem(BEST_KEY) || 'null'); } catch (e) { return null; } }
export function saveBest(b) { try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) {} }
