import { OP } from '../world/zone/outpost.js';
import { SQUAD, CAST, dressCast, sootFace } from './echoCast.js';
import { Cast } from './stage.js';
import { PovHands } from './povHands.js';
import { act } from './act.js';
export { SQUAD };
export function prologue1({ level, story }) {
  const y = (x, z) => level.ground(x, z), P = (x, z) => [x, y(x, z), z];
  return { id: 'p1', no: 0, map: 'zone', story: 'p1', title: '잔향의 항로', sub: '프롤로그', place: '', time: '', desc: '', view: [20, 3, 20, 0.8, -0.03], start: [...P(...OP.start), 1.57], groups: {}, squad: SQUAD, live: story, fx: {},
    load: async (s) => { await dressCast(s); const C = s.cast = new Cast(s, Object.values(CAST)); await C.load(); C.make(); sootFace(C.by('wound')); s.hands = new PovHands(s.o.kit.lib, s.o.scene); s.actOf = act; s.Carry = (await import('./carry.js')).Carry; },
    steps: [{ cp: [...P(...OP.start), 1.57], obj: '순찰', marker: [0, 2, 0], until: { reach: [-9, 38, 2] } }] };
}
export const STORY = { p1: prologue1 };
