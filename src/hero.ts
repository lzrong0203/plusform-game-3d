// 主角：走路、被風推、撐傘、順風飛過水圳
import * as L from './land';
import * as A from './rig';
import { windU, WIND, gustAt, smooth as ss } from './wind';
import { S, cast, go } from './state';
import { hint, talking } from './ui';
import { flyFrom, flyPos, flyTo, move, turn } from './actors';
import { sfx } from './sound';
import { wang } from './beasts/wanglai';
import { nut } from './beasts/peanut';
import { wax } from './beasts/wax';

let stepD = 0;
export function hero(dt: number, i: { x: number; y: number }) {
  const { hero: h, wl, umb, fx } = cast, busy = S.busy, gh = (S.gh = gustAt(h.p.x, h.p.z, S.t, false)), sh = windU.uShelter.value;
  sh.set(h.p.x, h.p.z, S.open > 0.7 ? ss(0.7, 1, S.open) : 0, 0); S.shake += ((gh > 0.3 ? gh * 0.6 : 0) - S.shake) * dt * 4;
  let sp = 0;
  if (S.air <= 0) {
    const run = S.step === 'chase', slow = S.open > 0.5 && !run ? 0.62 : 1, V = (nut.hush ? 2.7 : S.carry ? (S.guard > 0.4 ? 0.9 : 2.9) : 3.5) * slow, halt = busy || nut.dive > nut.dazed, tx = halt ? 0 : i.x * V, tz = halt ? 0 : i.y * V;
    h.v.x += (tx - h.v.x) * Math.min(1, dt * 11); h.v.z += (tz - h.v.z) * Math.min(1, dt * 11);
    const push = S.open > 0.5 ? (run ? 1.9 : 1.0) : 0.45;                                 // 追旺來仔的時候，撐著傘風會推著你跑
    let dx = h.v.x + WIND.x * gh * push, dz = h.v.z + WIND.y * gh * push; if (gh < 0.12 || busy || (S.step === 'calm' && S.open > 0.5)) { dx = h.v.x; dz = h.v.z; }
    move(h, dx * dt, dz * dt); const ax = run ? dx : h.v.x, az = run ? dz : h.v.z; sp = Math.min(4.6, Math.hypot(ax, az));
    if (sp > 0.25) turn(h, Math.atan2(ax, az), Math.min(1, dt * 12)); else if (run && !busy) turn(h, Math.atan2(wl.p.x - h.p.x, wl.p.z - h.p.z), dt * 6); else if (S.open > 0.6 && !busy) turn(h, Math.atan2(-WIND.x, -WIND.y + 0.35), Math.min(1, dt * 6));
    h.p.y += (L.height(h.p.x, h.p.z) - h.p.y) * Math.min(1, dt * 18);
    if (sp > 2.6) { stepD += sp * dt; if (stepD > 0.95) { stepD = 0; sfx.step(); fx.puff(h.p, 2, 0.055, 0.35); } }
    // 起飛：在圳邊、撐著傘、風來了
    const e = h.p.x - L.canalX(h.p.z), edge = e > 0 && e < 2.7 && h.p.z > 9.6 && h.p.z < 13.2;
    if (S.open > 0.85 && gh > 0.55 && edge && !busy && ((S.step === 'cross' && nut.pal) || S.step === 'free')) {
      S.air = 0.001; S.flyT = 0; fx.puff(h.p, 10, 0.12, 1.2); sfx.lift(); hint(''); flyFrom.copy(h.p); flyTo.set(L.canalX(12.7) - 2.55, 0, 13.35);
    }
  } else {
    S.air += dt / 2.3; const k = Math.min(1, S.air); flyPos(k, h.p); turn(h, Math.atan2(flyTo.x - flyFrom.x, flyTo.z - flyFrom.z) * 0.55, dt * 5);
    if (k >= 1) { S.air = 0; S.crossed = true; fx.puff(h.p, 8, 0.10, 0.7); sfx.step(); if (S.step !== 'free') { go('paper'); hint('作業紙在土地公廟前面', 5); } }
  }
  if (S.step === 'water' && busy && wax.follow) turn(h, Math.atan2(cast.wax.p.x - h.p.x, cast.wax.p.z - h.p.z), dt * 7);
  h.sp = sp; const fly = S.air > 0, r = h.rig.root; r.position.copy(h.p); r.rotation.y = h.yaw; r.rotation.z = fly ? -0.12 * Math.sin(S.air * 9) : 0;
  const against = gh > 0.3 && !fly ? gh : 0; h.rig.look = face(against); A.human(h.rig, dt, S.t, sp, Math.max(S.open, 0), fly ? 1 : 0, Math.max(against * 0.8, S.guard * 0.9));
  if (S.bowl > 0.02) { const n = h.rig.n, b = S.bowl; for (const [a, f, sg] of [[n.armL, n.foreL, 1], [n.armR, n.foreR, -1]] as const) { a.rotation.x += (-2.72 - a.rotation.x) * b; a.rotation.z += (sg * 0.30 - a.rotation.z) * b; f.rotation.x += (-0.30 - f.rotation.x) * b; } }
  if (wang.hug > 0.02) { const a = h.rig.n.armL.rotation; a.x += (-1.15 - a.x) * wang.hug; a.z += (0.35 - a.z) * wang.hug; }
  const c = Math.cos(h.yaw), s = Math.sin(h.yaw), ux = -WIND.x, uz = -WIND.y, hw = (fly ? 0.5 : gh) * (1 - 0.55 * S.open);
  A.sway(h.rig, dt, S.t, -(ux * c - uz * s) * hw, -(ux * s + uz * c) * hw, sp, fly ? 1 : 0); A.umbrella(umb, h.rig, S.open, S.t, fly ? 0 : gh, { x: ux * c - uz * s, y: ux * s + uz * c }, S.bowl, S.guard);
}
function face(against: number): A.Look {
  if (S.air > 0 || (wang.happy > 0.15 && S.step !== 'free')) return 'happy';
  if (S.step === 'finale') return 'worry';
  if (talking() || S.step === 'title' || S.step === 'intro' || S.step === 'talk0') return 'smile';
  if (S.carry) return against > 0.3 ? (S.guard > 0.5 ? 'brave' : 'worry') : 'smile';
  if (against > 0.55) return S.open > 0.5 ? 'brave' : 'worry';
  return (S.step === 'calm' && S.open > 0.5) || S.step === 'chase' || nut.hush ? 'brave' : 'smile';
}
