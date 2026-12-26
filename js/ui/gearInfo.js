// 무기 · 스트라타젬의 그림 · 설명 · 수치 (스토어 · 장비 보기 · 출격 준비 화면이 같이 씀)
//   그림 assets/ui/pass/<이름>.webp 는 게임 속 3D 모델을 그대로 찍은 것 · 스트라타젬은 아이콘 + 모델 그림 (공중 지원은 아이콘만)
import { STRATAGEMS, PICKABLE, arrows, CAT_NAME, iconOf, colorOf, descOf, factsOf, hasModel } from '../modes/stratagems.js';
import { WEAPONS, ARMOR, PACKS, SENTRY, BLASTS, PRIMARIES, SECONDARIES, GRENADES, MELEES, isLight } from '../weapons/config.js';
import { BLAST } from '../modes/strike.js';
export { PRIMARIES, SECONDARIES, GRENADES, MELEES };

export const IMG = 'assets/ui/pass/';
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const pic = (k, cls = 'art') => `<img class="${cls}" src="${IMG}${k}.webp" alt="" loading="lazy" decoding="async" draggable="false">`;
export const sgi = (k) => `<span class="sgi" style="--c:${colorOf(k)}">${iconOf(k)}</span>`;
export const duo = (k) => hasModel(k) ? `<span class="duo">${sgi(k)}${pic(k)}</span>` : `<span class="duo solo">${sgi(k)}</span>`;
export const art = (k) => STRATAGEMS[k] ? duo(k) : pic(k);
export const secs = (n) => n >= 60 ? `${Math.floor(n / 60)}분${n % 60 ? ` ${n % 60}초` : ''}` : `${n}초`;
export const LOCK = '<svg class="lk" viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2.2 0h5.6V7a2.8 2.8 0 0 0-5.6 0z"/></svg>';
export const CHECK = '<svg class="ck" viewBox="0 0 24 24"><path d="M4 12.5l5.2 5L20 6.5" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
export const CHEV = (d) => `<svg class="chev" viewBox="0 0 24 24"><path d="${d < 0 ? 'M15.5 4L7.5 12l8 8' : 'M8.5 4l8 8-8 8'}" fill="none" stroke="currentColor" stroke-width="2.8"/></svg>`;

export const SLOT_NAME = { primary: '주무기', secondary: '보조무기', grenade: '수류탄', melee: '근접 무기' };

const DESC = {
  rifle: '어떤 상황에서도 제 몫을 하는 표준형 돌격소총입니다. 연사와 정확도가 고르고 탄창이 일곱 개라 오래 싸울 수 있지만, 한 발의 위력이 평범해 덩치 큰 적을 눕히는 데 시간이 걸립니다.',
  shotgun: '한 번에 산탄 아홉 발을 쏟아 내는 펌프식 산탄총입니다. 코앞까지 온 적을 한 발에 쓰러뜨리지만, 멀어지면 위력이 크게 떨어지고 탄을 한 발씩 채워야 합니다.',
  dmr: '4배율 조준경을 단 반자동 소총입니다. 먼 거리에서 정확하고 일반 장갑까지 뚫지만, 반동이 있어 한 발씩 끊어 쏴야 하고 몰려드는 무리에는 손이 바빠집니다.',
  xdmr: '맞은 자리가 곧바로 좁게 터지는 폭발탄을 쓰는 소총입니다. 뭉쳐 있는 적을 함께 때릴 수 있지만, 탄창에 열 발뿐이고 재장전이 느립니다.',
  irifle: '나무 총몸의 옛 군용 소총에 앞쪽 조준경 · 제퇴기 · 볼 받침을 달아 고친 총입니다. 위력이 아주 세고 반동과 퍼짐이 거의 없어 정확하지만, 쏠 때마다 한 발씩 다시 채워야 해서 빗나가면 빈틈이 생깁니다.',
  brifle: '맞은 적에게 불을 붙이는 소이탄을 쓰는 돌격소총입니다. 여러 발 맞힐수록 불이 오래 타서 무리를 훑어 쏘기 좋지만, 한 발의 위력이 일반 소총보다 약하고 탄창이 작습니다.',
  smg: '분당 천 발이 넘게 퍼붓는 근접전용 기관단총입니다. 50발 탄창을 일곱 개나 들고 다녀 오래 밀어붙일 수 있고 가볍게 움직이지만, 반동이 거세서 길게 당기면 총구가 튀고 멀어질수록 위력이 떨어집니다.',
  pistol: '소음기를 단 기본 권총입니다. 총소리를 들은 적이 적어 조용히 움직이기 좋고 머리를 맞히면 강하지만, 장갑에는 통하지 않습니다.',
  bpistol: '맞은 곳에 좁고 강한 폭발을 일으키는 단발 권총입니다. 권총이면서 중장갑까지 뚫지만, 세 발마다 재장전해야 하고 반동이 큽니다.',
  dualinc: '양손에 한 자루씩 들고 번갈아 쏘는 소이 권총입니다. 작은 폭발과 함께 적에게 불을 붙이지만, 두 발마다 재장전해야 하고 멀리서는 잘 맞지 않습니다.',
  mpistol: '짧은 순간에 탄을 퍼붓는 연사 권총입니다. 반동이 아주 적고 재장전이 빨라 급할 때 든든하지만, 탄창이 금방 비고 한 발의 위력이 약합니다.',
  wppistol: '맞은 자리에 백린을 묻히는 특수 권총입니다. 한 발이면 아주 오랫동안 계속 타들어 가고 일반 장갑도 뚫지만, 백린은 겹쳐 붙지 않으니 여러 적에게 한 발씩 나눠 쏘는 편이 좋습니다.',
  ashot: '방아쇠를 당기고 있으면 산탄을 연달아 쏟아 내는 짧은 산탄총입니다. 코앞에서는 웬만한 적이 버티지 못하고 재장전도 눈 깜짝할 새 끝나지만, 탄창에 여섯 발뿐이고 멀거나 장갑을 두른 적에게는 통하지 않습니다.',
  grenade: '던지고 3초 뒤에 터지는 기본 수류탄입니다. 위력과 범위가 고르고 일반 장갑까지 뚫지만, 터지기까지 시간이 있어 달리는 적은 놓칠 수 있습니다.',
  frag: '파편을 아주 넓게 뿌리는 수류탄입니다. 흩어진 무리를 한꺼번에 맞히기 좋지만, 한 곳에 들어가는 피해는 기본 수류탄보다 약합니다.',
  sticky: '처음 닿은 것에 달라붙는 수류탄입니다. 붙은 대상 하나에게 중장갑도 뚫는 엄청난 피해를 주지만, 터지는 범위가 거의 없고 늦게 터집니다.',
  impact: '어디든 닿는 순간 바로 터지는 수류탄입니다. 달려오는 적에게 던지기 좋지만, 범위가 조금 좁고 가까이 던지면 자신도 다칩니다.',
  napgren: '작게 터진 뒤 넓은 불바다를 깔아 놓는 수류탄입니다. 좁은 길목을 막고 몰려드는 무리를 태우기 좋지만, 폭발 자체의 범위는 좁습니다.',
  wpgren: '터지면서 넓은 범위에 백린을 흩뿌리는 수류탄입니다. 불바다는 남지 않는 대신 휘말린 적 모두가 오랫동안 타들어 갑니다.',
  flash: '눈과 귀를 잠시 마비시키는 섬광탄입니다. 모든 대원이 항상 들고 가며, 피해는 없지만 몰린 상황에서 빠져나올 시간을 벌어 줍니다.',
  knife: '모든 대원에게 지급되는 전투용 칼입니다. 휘두르는 속도가 가장 빠르고, 소리 없이 뒤에서 찌르면 한 번에 쓰러뜨립니다.',
  machete: '길고 넓은 날로 크게 베는 칼입니다. 대거보다 멀리 닿고 훨씬 아프며 붙어 선 적 둘을 함께 베지만, 한 번 휘두르면 다음 동작까지 조금 더 걸립니다.',
  mace: '무거운 쇳덩이로 머리 위에서 내려찍는 둔기입니다. 근접 무기 가운데 가장 강하고 일반 장갑까지 부수며 맞은 적을 크게 휘청이게 하지만, 휘두르는 동작이 가장 느립니다.',
  bstake: '깔때기 모양 작약을 적에게 꽂고 곧바로 기폭하는 근접 무기입니다. 꽂는 피해는 보잘것없지만, 뒤따르는 불줄기가 중장갑을 뚫고 뒤에 선 적들까지 휩씁니다. 대신 다시 쓸 때까지 아주 오래 걸립니다.',
  reinf: '쓰러진 동료를 하늘에서 다시 투입하는 신호기입니다. 멀티 작전에서 모든 대원에게 기본으로 지급되며 칸을 차지하지 않습니다. 혼자일 때는 부르지 않아도 스스로 다시 강하합니다.',
};
export const gearDesc = (k) => DESC[k] || descOf(k);
export const nameOf = (k) => k === 'reinf' ? '증원' : STRATAGEMS[k]?.name || WEAPONS[k]?.name || k;
// 종류 이름 (작은 글씨)
export const typeName = (k) => k === 'reinf' || k === 'supply' ? '공통 지급' : STRATAGEMS[k] ? CAT_NAME[STRATAGEMS[k].cat] : PRIMARIES.includes(k) ? '주무기' : SECONDARIES.includes(k) ? '보조무기' : MELEES.includes(k) ? '근접 무기' : '투척';
export const stratsOf = (cat) => PICKABLE.filter(k => STRATAGEMS[k].cat === cat);

// ───── 경량 · 중량 표시 (마우스를 올리거나 손가락을 대면 설명: tip.js) ─────
const WT = {
  light: ['경량', '<b>경량 무기</b>재장전하면서 달리기 · 점프 · 다이빙을 할 수 있습니다.'],
  heavy: ['중량', '<b>중량 무기</b>재장전하는 동안 달리기 · 점프 · 다이빙을 할 수 없습니다. 급하면 다른 무기로 바꿔 재장전을 끊으세요.'],
  lightN: ['경량', '<b>경량 무기</b>재장전이 없는 무기입니다. 들고 있어도 달리기 · 점프 · 다이빙에 제한이 없습니다.'],
  heavyN: ['중량', '<b>중량 무기</b>재장전이 없는 무기라 멈춰 설 일은 없지만, 들고 있으면 걸음이 느려집니다.'],
  post: ['중량', '<b>고정 무기</b>자리에 붙어서 쏘는 무기입니다. 잡고 있는 동안은 움직일 수 없고 재장전도 없습니다.'],
};
export function weightOf(k) {
  const S = STRATAGEMS[k], wk = S ? S.weapon : k, W = WEAPONS[wk];
  if (S?.post) return 'post';
  if (!W || W.kind === 'none' || W.hidden) return null;
  return (isLight(wk) ? 'light' : 'heavy') + (W.kind !== 'gun' || W.noReload || W.disposable ? 'N' : '');
}
export const wtTag = (k) => { const t = weightOf(k); return t ? `<span class="wt ${t.startsWith('light') ? 'lt' : 'hv'}" data-tip="${esc(WT[t][1]).replace(/&lt;(\/?b)&gt;/g, '<$1>')}">${WT[t][0]}</span>` : ''; };

// ───── 수치 ─────
const n0 = (v) => Math.round(v).toLocaleString();
const penRow = (n) => ['장갑 관통', `<span class="pen p${n}">${ARMOR[n]}</span>`];
const THROW_CYCLE = 1.1;   // 수류탄 하나를 뽑아 던지고 다음 것을 꺼내기까지(초)
// 분당 발사 수: 한 발 넣고 쏘는 무기는 재장전까지 합친 값
export const fireRate = (W) => W.mag === 1 && !W.packOnly || !W.rpm ? Math.floor(60 / Math.max(W.reload || 1, W.rpm ? 60 / W.rpm : 0)) : W.rpm;
// 한 발당 데미지: 직격 · 산탄 수 · 따라오는 폭발까지
export function shotDamage(W) {
  if (W.pellets) return `${W.damage} × ${W.pellets}`;
  const B = W.boom && BLASTS[W.boom];
  if (B) return `${W.damage} + 폭발 ${n0(B.damage)}`;
  if (W.bomblets) return `직격 ${n0(W.direct)} · 자탄 ${BLASTS[W.bomblets.type].damage} × ${W.bomblets.n}`;
  if (W.cone) return `직격 ${n0(W.direct)} · 후폭풍 ${n0(W.cone.damage)}`;
  if (W.direct) return W.kind === 'throw' ? `붙은 적 ${n0(W.direct)}` : `직격 ${n0(W.direct)} · 폭발 ${n0(W.damage)}`;
  if (W.radius && W.damage) return `폭발 ${n0(W.damage)}`;
  return n0(W.damage || 0);
}
// 모든 무기 · 포탑에 꼭 있는 세 줄: 분당 발사 수 · 한 발당 데미지 · 장갑 관통
function mainRows(W) {
  const d = shotDamage(W), wide = d.length > 9 ? 1 : 0;
  if (W.stake) { const B = BLASTS[W.stake.boom]; return [['분당 공격 수', `${Math.max(1, Math.round(60 / W.stake.cd))}회`], ['한 번당 데미지', `꽂기 ${W.damage} · 기폭 ${n0(B.direct)} · 뒤쪽 ${n0(B.cone.damage)}`, 1], penRow(W.pen)]; }
  if (W.kind === 'melee') return [['분당 공격 수', `${Math.round(60 / W.rate)}회`], ['한 번당 데미지', n0(W.damage)], penRow(W.pen)];
  if (W.kind === 'throw') return [['분당 투척 수', `${Math.round(60 / THROW_CYCLE)}개`], ['한 발당 데미지', d, wide], penRow(W.pen)];
  return [['분당 발사 수', W.disposable && W.mag === 1 ? '1발 후 버림' : `${n0(fireRate(W))}발`], ['한 발당 데미지', d, wide], penRow(W.pen)];
}
// 스트라타젬이 쏘는 것 (포탑 · 거치포 · 공중 지원)
function stratRows(S, k) {
  const Q = SENTRY[k];
  if (Q) { const W = Q.shell && WEAPONS[Q.shell]; return [['분당 발사 수', `${n0(60 / Q.every)}발`], ['한 발당 데미지', W ? shotDamage(W) : String(Q.dmg)], penRow(Q.pen)]; }
  if (S.post) return mainRows(WEAPONS[S.post]);
  const B = S.mines ? BLASTS.apmine : BLAST[S.blast] || BLASTS[S.blast];
  if (B) return [['한 발당 데미지', n0(B.damage)], penRow(S.pen)];
  if (S.guns) return S.guns.flatMap(([n, g]) => [['무장', n, 1], ...mainRows(WEAPONS[g])]);   // 무장 차량
  return S.pen != null ? [penRow(S.pen)] : [];
}
// 수치 표 [이름, 값, 한 줄 전체?]
export function specRows(k) {
  const rows = [], S = STRATAGEMS[k], W = WEAPONS[S ? S.weapon : k];
  if (k === 'reinf') return [['호출 코드', `<span class="arr">${arrows('UDRLU')}</span>`, 1], ['대기 시간', '12초']];
  if (S) rows.push(['호출 코드', `<span class="arr">${arrows(S.code)}</span>`, 1], ['대기 시간', secs(S.cd)]);
  if (!W) { if (S) rows.push(...stratRows(S, k), ...factsOf(k)); return rows; }
  rows.push(...mainRows(W));
  if (W.stake) { rows.push(['쿨타임', secs(W.stake.cd)], ['사거리', `${W.reach}m`], ['뒤쪽 폭발 거리', `${BLASTS[W.stake.boom].cone.len}m`]); return rows; }
  if (W.kind === 'melee') { rows.push(['사거리', `${W.reach}m`]); if (W.arc) rows.push(['함께 베는 적', `${W.arc}명`]); rows.push(['기습', '피해 3배']); return rows; }
  if (W.kind === 'throw') rows.push(['개수', `${W.count}개`]);
  else if (W.disposable) rows.push(...(W.mag === 1 ? [['탄약', '일회용 2개']] : [['탄약', `${W.mag}발`], ['재장전', '없음']]));
  else if (W.packOnly) rows.push(['탄약 배낭', `${PACKS[W.pack].max.toLocaleString()}발`], ['재장전', '없음'], ['배낭 없으면', '못 쏨']);
  else if (W.noReload) rows.push(['총 안 연료', `${(W.mag * 60 / W.rpm).toFixed(1)}초`], ['연료통 배낭', `${Math.round(PACKS[W.pack].max * 60 / W.rpm)}초`]);
  else rows.push(['탄창 용량', `${W.mag}발`], W.perShell || W.mag === 1 ? ['예비 탄', `${W.reserve}발`] : ['예비 탄창', `${W.mags}개`]);
  if (W.proj?.guide) rows.push(['유도', '레이저 · 자동 추적', 1]);
  if (W.radius) rows.push(['폭발 반경', `${W.radius}m`]); else if (W.flame) { rows.push(['사거리', `${W.flame.range}m`]); if (W.flame.huge) rows.push(['덩치 큰 적', `피해 ${W.flame.huge}배`]); }
  if (W.stun) rows.push(['기절', `${W.stun}초`]);
  if (W.wp) rows.push(['백린', `${W.wp}초${W.wpR ? ` · ${W.wpR}m` : ''}`]); if (W.ignite) rows.push(['불붙임', `한 발 ${W.ignite.add}초 · 최대 ${W.ignite.max}초`, 1]); if (W.floor) rows.push(['불바다', `${W.floor.life}초`]);
  if (W.kind === 'gun' && !W.disposable && !W.perShell && !W.noReload) rows.push(['재장전', `${W.reload}초`]);
  return rows;
}
export const specHtml = (rows) => '<dl>' + rows.map(([k, v, wide]) => `<div${wide ? ' class="wide"' : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('') + '</dl>';
