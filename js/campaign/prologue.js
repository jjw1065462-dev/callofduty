import { OP } from '../world/zone/outpost.js';
export const SQUAD = [];
export function prologue1({ level, story }) {
  const y = (x, z) => level.ground(x, z), P = (x, z) => [x, y(x, z), z];
  return { id: 'p1', no: 0, map: 'zone', story: 'p1', title: '잔향의 항로', sub: '프롤로그', place: '', time: '', desc: '', view: [20, 3, 20, 0.8, -0.03], start: [...P(...OP.start), 1.57], groups: {}, squad: SQUAD, live: story, fx: {}, steps: [{ cp: [...P(...OP.start), 1.57], obj: '순찰', marker: [0, 2, 0], until: { reach: [-9, 38, 2] } }] };
}
export const STORY = { p1: prologue1 };
