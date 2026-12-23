// 蓮霧仔：離水太久，縮在鐵皮棚裡，乾得走不動。
// 站到屋簷的水柱下，傘自己翻過來接水；端去倒進土豆仔挖的小溝。風來時按住傘，把傘口收起來護住水，沒護住就灑掉
// 加入以後：會吐水
import { called } from '../call';
import { umbKey } from '../input';
import * as THREE from 'three';
import * as L from '../land';
import * as A from '../rig';
import { WIND, gustAt, smooth as ss, windU } from '../wind';
import { S, cast, el, go, once } from '../state';
import { bubble, hint, say, talking } from '../ui';
import { dist, heel, trail, turn } from '../actors';
import { sfx } from '../sound';
import { DITCH, SPOUT } from '../water';
import { job } from './peanut';
import { cuddle, nuzzle } from '../cuddle';

export const NEST = { x: -17.35, z: -2.62 };                              // 鐵皮棚底下
export const waxU = { uDry: { value: 1 } };                                // 1 乾掉（顏色灰灰的）→ 0 水噹噹
export const wax = { digging: false, job: null as { x: number; z: number; face: number } | null, near: false, follow: false, wet: 0, show: 0, happy: 0, pop: 0, trips: 0, spit: 0 };
let flow = 0, tail = 0, amt = 0, pouring = false, spillAt = 0, dig = 0, dripT = 0, lastV = new THREE.Vector2(); const HEAD = DITCH[0], tipEl = el('tip'), earEl = el('sip'), cupEl = el('cup'); let held = false;

/** 小溝挖好了沒 */
export const dug = () => dig >= 1;
export function resetWax() { Object.assign(wax, { job: null, digging: false, follow: false, wet: 0, show: 0, happy: 0, pop: 0, trips: 0, spit: 0 }); flow = tail = amt = dig = 0; pouring = false; S.carry = false; S.water = 0; cast.wax.p.set(NEST.x, L.height(NEST.x, NEST.z), NEST.z); cast.wax.yaw = 0.35; }
export function joinWax(x: number, z: number) { Object.assign(wax, { follow: true, wet: 1, show: 1 }); dig = 1; cast.wax.p.set(x, L.height(x, z), z); }
/** 阿伯講完：先叫土豆仔把溝挖好 */
export function startWater() { go('water'); S.gustNext = 4; hint(dig < 1 ? '蓮霧仔走不過來。叫土豆仔挖一條小溝過去' : SPOUTHINT, 9); }
const SPOUTHINT = '走到右邊滴水的屋簷下，傘會自己翻過來接水';
function ditch() { hint('土豆仔挖過去了……', 0); wax.digging = true; job([[cast.pn.p.x, cast.pn.p.z], ...DITCH], 1.8, (k) => { dig = Math.max(dig, ss(0.25, 1, k)); if (k >= 1) { wax.digging = false; hint(SPOUTHINT, 9); } }); }

export function waxTick(dt: number) {
  const { hero: h, wax: w, water, umb } = cast, rig = w.rig, play = S.step === 'water' && !S.busy && dig >= 1, atSpout = Math.hypot(h.p.x - SPOUT.x, h.p.z - SPOUT.z) < 0.8, atHead = Math.hypot(h.p.x - HEAD[0], h.p.z - HEAD[1]) < 1.0; let ws = 0;
  if (S.step === 'water' && !S.busy && dig < 1 && !wax.digging && called(cast.pn, '叫土豆仔挖小溝')) ditch();
  wax.near = atHead; if (play) carry(dt, atSpout, atHead); else if (S.step !== 'water') { S.carry = false; S.water = 0; }
  if (amt > 0 && flow < 1) { flow = Math.min(1, flow + dt / 1.3); if (flow >= 1) drink(); } if (!pouring && flow >= 1) { tail = Math.min(1, tail + dt / 1.1); if (tail >= 1) flow = tail = 0; }

  // 樣子：越濕越胖、越紅、眼睛張開
  wax.show += (wax.wet - wax.show) * Math.min(1, dt * 3.2); wax.pop *= Math.exp(-dt * 3.4); wax.happy = Math.max(0, wax.happy - dt * 0.6); const q = wax.show, b = 1 + wax.pop * 0.22 * Math.sin(S.t * 21); waxU.uDry.value = 1 - q;
  rig.root.scale.set((0.76 + 0.24 * q) * (2 - b), (0.86 + 0.14 * q) * b, (0.76 + 0.24 * q) * (2 - b));
  if (wax.follow && S.busy && S.step === 'water') turn(w, Math.atan2(h.p.x - w.p.x, h.p.z - w.p.z + 2.5), dt * 6);
  else if (wax.follow && L.bare(w.p.x, w.p.z) && w.p.z < -1.75) { ws = 2.2; w.p.z += ws * dt; w.p.x += (-17.0 - w.p.x) * dt; turn(w, 0.2, dt * 8); w.p.y = L.height(w.p.x, w.p.z); }                    // 先從棚子前面走出來，不要卡在柱子
  else if (wax.job) { const dx = wax.job.x - w.p.x, dz = wax.job.z - w.p.z, d = Math.hypot(dx, dz); if (d > 0.12) { ws = Math.min(3.8, d * 5); w.p.x += dx / d * ws * dt; w.p.z += dz / d * ws * dt; turn(w, Math.atan2(dx, dz), dt * 9); } else turn(w, wax.job.face, dt * 8); w.p.y += (L.height(w.p.x, w.p.z) - w.p.y) * Math.min(1, dt * 12); }
  else if (wax.follow && S.flyT < 1.21) { trail(w, 0.21, -0.55, -0.55, 0.30, -0.35, 1.25, dt); wax.happy = Math.max(wax.happy, 0.4); }
  else if (wax.follow && cuddle.who === 'wax') { ws = nuzzle(w, dt); if (cuddle.t > 0.5) wax.happy = 1; w.p.y += (L.height(w.p.x, w.p.z) - w.p.y) * Math.min(1, dt * 12); }
  else if (wax.follow) { ws = heel(w, 0.95, 1.35, 0.45, [0.9, 1.1], dt); w.p.y += (L.height(w.p.x, w.p.z) - w.p.y) * Math.min(1, dt * 12); }
  else { turn(w, dist(h.p, w.p) < 7 && q > 0.2 ? Math.atan2(h.p.x - w.p.x, h.p.z - w.p.z + 1.5) : 0.35, dt * 3); if (q < 0.2) rig.blink = 0.06; }
  rig.root.position.copy(w.p); rig.root.rotation.y = w.yaw; const dry = q < 0.5, n = rig.n; if (n.crown) n.crown.visible = !dry; if (n.crowndry) { n.crowndry.visible = dry; n.crowndry.rotation.z = 0.05 * Math.sin(S.t * 1.3); } if (n.drop) n.drop.visible = !dry;
  A.beast(rig, dt, S.t, { fear: S.step === 'finale' ? 0.6 : wax.follow ? 0 : q < 0.2 ? 0.1 : q < 0.8 ? 0.35 : 0, happy: S.step === 'finale' ? 0 : Math.min(1, wax.happy), walk: ws / 3, wind: wax.follow ? gustAt(w.p.x, w.p.z, S.t) : 0 });
  if (wax.spit > 0) { wax.spit -= dt; if (Math.random() < dt * 60) water.splash(w.p.x, w.p.y + 0.72, w.p.z, 2, 0.7, 3.4, 0.04); }

  const rain = cast.fx.u.uRain.value, bowlY = S.bowl > 0.6 ? h.p.y + 1.36 : 0; water.update(dt, { flood: S.flood, dig, head: flow, tail, rain, under: atSpout ? bowlY : 0 });
  if (rain > 0.1 && (dripT -= dt) < 0) { dripT = 0.09; const y = atSpout && bowlY ? bowlY + 0.05 : L.height(SPOUT.x, SPOUT.z) + 0.03; water.splash(SPOUT.x, y, SPOUT.z, 2, 0.7, 1.1, 0.024); }
  const vx = h.v.x, vz = h.v.z, c = Math.cos(h.yaw), s = Math.sin(h.yaw), ax = (vx - lastV.x) / Math.max(dt, 1e-3), az = (vz - lastV.y) / Math.max(dt, 1e-3); lastV.set(vx, vz); if (water.bowl.parent !== umb.root) umb.root.add(water.bowl); water.hold(S.bowl > 0.5 ? S.water : 0, 1 - 0.42 * S.guard, 1 + 0.35 * S.guard, ax * c - az * s, ax * s + az * c, Math.min(dt, 0.033));
  marks(play, atSpout, atHead);
}

/** 灑到最少剩多少：失敗越多次留越多，不會一直重來 */
const keep = () => [0.45, 0.6, 0.8][Math.min(2, wax.trips)];
/** 接水 → 端著走 → 倒水 */
function carry(dt: number, atSpout: boolean, atHead: boolean) {
  const { hero: h, water } = cast, gh = S.gh;
  if (atSpout && wax.wet < 0.76) {
    if (!S.carry) { S.carry = true; sfx.open(); if (windU.uGust.value.x > S.t) windU.uGust.value.x = -99; }                    // 還沒吹到的風先取消：不要一接滿就被吹灑
    if (S.bowl > 0.8 && S.water < 1) { const o = S.water; S.water = Math.min(1, S.water + dt / 1.7); S.gustNext = Math.max(S.gustNext, 0.5); if (Math.floor(S.water * 7) > Math.floor(o * 7)) sfx.drip(S.water); if (S.water >= 1) { S.gustNext = 0.12; sfx.heart(0); hint(wax.trips ? '滿了！風來一樣要護住' : `滿了！端到左邊的小溝。風來就按住${umbKey()}，護住水`, 7); } }
  }
  if (!S.carry) return;
  if (gh > 0.3 && S.guard < 0.5 && !atSpout && !atHead && S.water > keep()) {                       // 沒護住：被風吹灑
    S.water = Math.max(keep(), S.water - dt * 0.75 * gh); if (Math.random() < dt * 40) water.splash(h.p.x, h.p.y + 1.5, h.p.z, 2, 0.5, 0.9, 0.04, WIND.x * 2.6, WIND.y * 2.6);
    if (S.t - spillAt > 0.35) { spillAt = S.t; sfx.splash(); } if (S.water < 0.85 && once(`spill${wax.trips}`)) hint(`水灑出來了！風來的時候按住${umbKey()}`, 4);
  }
  if (gh > 0.5 && S.guard > 0.7) held = true; else if (held && gh < 0.1) { held = false; if (S.water > 0.9 && once('held')) hint('護住了！一滴都沒灑', 3); }
  pouring = atHead && S.water > 0.02;
  if (pouring) {
    if (amt === 0) { flow = tail = 0; sfx.pour(); } const d = Math.min(S.water, dt / 0.95); S.water -= d; amt += d; if (Math.random() < dt * 50) water.splash(HEAD[0], L.height(HEAD[0], HEAD[1]) + 0.12, HEAD[1], 2, 0.6, 1.2, 0.034);
    if (S.water <= 0.02) { S.water = 0; pouring = false; S.carry = false; if (flow >= 1) drink(); }
  } else if (S.water <= 0.02 && !atSpout) S.carry = false;
}

/** 水流到了：喝下去，一下子膨起來。倒完才算，所以倒的時候走開也不會漏算 */
function drink() {
  if (pouring || amt <= 0) return; const { wax: w, water, fx } = cast; wax.wet = Math.min(1, wax.wet + amt * 0.85); amt = 0; wax.trips++; wax.pop = 1; water.splash(w.p.x, w.p.y + 0.15, w.p.z + 0.35, 14, 1.3, 2.2, 0.04); sfx.gulp();
  if (wax.wet >= 0.76) {
    wax.wet = 1; wax.happy = 1.8; wax.spit = 1.6; sfx.join(); fx.puff(w.p, 8, 0.08, 1); hint(''); wax.follow = true;
    say([['蓮霧仔', '蓮……蓮霧！']], () => { wax.happy = 1; go('waxed'); hint('蓮霧仔跟來了。牠會吐水', 5); });
  } else hint(wax.wet > 0.55 ? '只差一點點了，再接一次！' : wax.wet > 0.36 ? '牠醒了！還差一點，再接一次' : '水太少了……再接一次，風來要護住', 6);
}

/** 水柱上面的圖示、蓮霧仔的聲音 */
function marks(play: boolean, atSpout: boolean, atHead: boolean) {
  const { wax: w } = cast, full = S.water > 0.98 || (S.water > 0.1 && !atSpout), y = 2.45 + 0.06 * Math.sin(S.t * 4), show = play && !atHead && amt <= 0 && !(atSpout && !full);
  tipEl.classList.toggle('pour', full); if (full) bubble(tipEl, show ? ' ' : '', HEAD[0], L.height(HEAD[0], HEAD[1]) + 1.0 + 0.06 * Math.sin(S.t * 4), HEAD[1], true); else bubble(tipEl, show ? ' ' : '', SPOUT.x, y - 0.35, SPOUT.z, true);
  const h = cast.hero, cup = play && S.carry && S.bowl > 0.5; bubble(cupEl, cup ? ' ' : '', h.p.x, h.p.y + 1.95, h.p.z, true);                 // 頭上看得到還剩多少水
  if (cup) { cupEl.style.setProperty('--w', `${Math.round(S.water * 100)}%`); cupEl.classList.toggle('spill', S.t - spillAt < 0.45); cupEl.classList.toggle('safe', S.gh > 0.3 && S.guard > 0.5); }
  const near = Math.abs(cast.hero.p.x - w.p.x) < 9, word = talking() || !near || wax.follow || (S.step !== 'water' && S.step !== 'shop') ? '' : wax.pop > 0.35 ? '咕嚕咕嚕！' : wax.wet < 0.2 ? '乾……' : '還要……'; bubble(earEl, word, w.p.x, w.p.y + 1.0, w.p.z);
}
