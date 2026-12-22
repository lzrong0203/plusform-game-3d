// 鏡頭：平常跟著主角；玩法進行時把對方也框進來
import * as THREE from 'three';
import * as L from './land';
import { smooth as ss } from './wind';
import { S, calm, cast } from './state';
import { cam, post } from './stage';
import { dist } from './actors';
import { nut } from './beasts/peanut';
import { wax } from './beasts/wax';
import { KNOTS, MUD, kite, kitePos } from './beasts/kite';
import { cuddle } from './cuddle';
import { sheet } from './soar';
import { fly } from './route';
import { skyU } from './world';

export const INTRO = 2.4;   // 開場鏡頭幾秒
/** 鏡頭轉了多少；繞村子一圈會一路累加 */
export let camYaw = 0;
export const look = new THREE.Vector3(7, 0.8, -0.5); const eye = new THREE.Vector3(); let pitch = 0.40, cdist = 10.5, yawT = 0, fixed: number[] | null = null;
/** 截圖用：鏡頭釘在一個地方 */
export const setCam = (v: number[] | null) => { fixed = v; };

export function camera(dt: number) {
  if (fixed) { const c = fixed; cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); post.comp.uniforms.focus.value = Math.hypot(c[0] - c[3], c[1] - c[4], c[2] - c[5]); look.set(c[3], c[4], c[5]); return; }
  follow(dt);
}
export function follow(dt: number) {
  const { hero, wl, pn } = cast, f = hero.p, wide = cam.aspect < 1 ? 1.15 : 1;
  const fit = (o: THREE.Vector3) => Math.min(20, (Math.abs(o.x - f.x) + 2.6) / (2 * Math.tan(cam.fov * 0.00873) * cam.aspect));      // 兩個人都要在畫面裡（手機直式很窄）
  let tx = f.x + hero.v.x * 0.22, ty = f.y + 0.95, tz = f.z - 0.5, p = 0.36, d = 10.2 * wide;
  if (S.step === 'calm') { tx = f.x * 0.55 + wl.p.x * 0.45; tz = f.z * 0.55 + wl.p.z * 0.45 - 0.3; d = Math.max(7.4 * wide, fit(wl.p)); }
  if (S.step === 'chase') { tx = f.x * 0.5 + wl.p.x * 0.5 - 0.5; tz = f.z * 0.5 + wl.p.z * 0.5 - 0.3; d = Math.max((7.6 + 0.3 * Math.min(7, dist(f, wl.p))) * wide, fit(wl.p)); }
  if (S.step === 'joined') { d = 5.4 * wide; p = 0.22; ty = f.y + 0.75; tz = f.z; }
  if (nut.hush) { tx = f.x * 0.5 + pn.p.x * 0.5; tz = f.z * 0.5 + pn.p.z * 0.5 - 0.2; d = Math.max((6.2 + 0.32 * Math.min(8, dist(f, pn.p))) * wide, fit(pn.p)); p = 0.38; }
  if (S.step === 'water') { const w = cast.wax.p, k = ss(-10.5, -13.5, f.x); tx = f.x - 1.6 * (1 - k) + (w.x * 0.5 + f.x * 0.5 - f.x) * k; tz = f.z - 0.5 + 0.2 * k; ty += 0.25 * S.bowl; d = (9.6 - 2.2 * k) * wide; p = 0.34; if (wax.follow) { tx = w.x * 0.72 + f.x * 0.28; ty = w.y + 0.75; tz = w.z + 0.3; d = Math.max(4.6 * wide, fit(w) * 0.62); p = 0.22; } else if (wax.pop > 0.12 && f.x < -9) { tx = w.x * 0.65 + f.x * 0.35; d = 6.0 * wide; p = 0.28; } }
  if (wax.digging) { tx = -12.6; tz = -0.6; d = 10.4 * wide; }                       // 看土豆仔挖小溝
  if (S.step === 'drain' && S.told.dig) { tx = f.x * 0.4 - 6.1; tz = f.z * 0.4 + 4.2; ty = 0.5; d = 11 * wide; p = 0.46; }           // 看水退掉
  if (S.step === 'waxed') { d = 6.4 * wide; p = 0.24; ty = f.y + 0.8; }
  if (S.step === 'waxed' && kite.mode === 'blown') { tx = f.x * 0.45 + Math.max(kitePos.x, f.x - 9) * 0.55; ty = f.y + 1.9; p = 0.14; d = 10.5; }
  if (S.step === 'grove' && f.x < -24) { const n = KNOTS[Math.min(MUD, kite.knots)], a = ss(9, 4, Math.abs(f.x - n.x)); tx = f.x - 0.9 + 0.4 * a; const up = kite.knots === 2 && f.x < L.GULLY.x ? ss(9, 4, Math.abs(f.x - n.x)) : 0; ty = f.y + 1.35 + (kite.knots ? 0 : 0.35 * a) + up * (S.air > 0 ? 1.1 : 2.0); d = (10.4 + (kite.knots ? 0 : 1.6 * a) + 3.2 * up) * wide; p = 0.27; if (S.busy) { tx = f.x - 3.2; ty = f.y + 2.0; p = 0.16; } }
  if (kite.mode === 'free' && S.step === 'grove') { d = 7.0 * wide; p = 0.20; ty = f.y + 1.3; tx = f.x; }
  if (cuddle.who && !calm && S.step !== 'grove') { tx = f.x; ty = f.y + (cuddle.who === 'kite' ? 1.25 : 0.85); tz = f.z; d = 6.4 * wide; p = 0.24; }          // 撒嬌：靠近一點看
  if (S.air > 0) { p = 0.27; d = Math.max(d, 11); ty += 0.2; }
  if (S.step === 'finale' || (S.step === 'free' && S.swirl > 0.5)) { const k = S.step === 'finale' ? ss(0.4, 3.2, S.stepT) : 0; p = 0.36 - 0.37 * k; if (S.soar > 0) p = 0.10 - 0.12 * k; ty += 1.30 * k; d = 10.2 + 3.2 * k; }
  if (S.step === 'talk0') { tx = 8.0; tz = -1.7; d = 7.4 * wide; p = 0.23; }
  if (S.step === 'title' || S.step === 'intro') {
    const k = S.step === 'title' ? 0 : ss(0, INTRO, S.stepT), s = Math.sin(S.t * 0.12) * 0.8 * (1 - k); tx = 1.4 + s + (8.0 - 1.4) * k; ty = 4.2 - 3.3 * k; tz = -4 + 2.3 * k; p = 0.03 + 0.20 * k; d = 15.5 - 8.1 * k; look.set(tx, ty, tz); pitch = p; cdist = d;
  }
  const lap = 2 * Math.PI * Math.round(camYaw / (2 * Math.PI)), air = S.step === 'lift' && S.soar > 0;                        // 繞村子一圈，鏡頭也轉了一圈：回到最近的正北，不倒轉回去
  if (air) { tx = f.x + fly.fx * 3.6 + fly.fz * (0.3 * fly.lat + 0.2); ty = f.y + 1.45; tz = f.z + fly.fz * 3.6 - fly.fx * (0.3 * fly.lat + 0.2); d = (9.6 - 1.2 * sheet.dash) * wide; p = 0.24; if (sheet.got) { tx = f.x + 1.6; ty = f.y + 0.8; tz = f.z + 0.75; d = 7.0 * wide; p = 0.16; } }
  else if (S.step !== 'finale' && lap) { camYaw -= lap; }
  yawT = air ? (fly.yaw - Math.PI + 0.19) * ss(0.4, 3.6, S.soar) : S.step === 'finale' ? lap : 0; camYaw += (yawT - camYaw) * (1 - Math.exp(-dt * (air && S.soar > 4 ? 2.6 : 1.8))); skyU.uTurn.value = camYaw / (2 * Math.PI);
  const fov = (cam.aspect < 1 ? 52 : 36) + (calm ? 0 : 9 * sheet.dash * (air ? 1 : 0)); if (Math.abs(cam.fov - fov) > 0.02) { cam.fov = fov; cam.updateProjectionMatrix(); }                    // 衝的時候視野變寬，看起來更快
  const k = 1 - Math.exp(-dt * 3.6), q = calm ? 0 : S.shake * 0.035; look.x += (tx - look.x) * k; look.y += (ty - look.y) * k; look.z += (tz - look.z) * k; pitch += (p - pitch) * k * 0.7; cdist += (d - cdist) * k * 0.7;
  eye.set(look.x + Math.sin(camYaw) * Math.cos(pitch) * cdist + Math.sin(S.t * 23) * q, look.y + Math.sin(pitch) * cdist + Math.sin(S.t * 31) * q, look.z + Math.cos(camYaw) * Math.cos(pitch) * cdist); cast.sky.rotation.y = camYaw; const gy = L.height(eye.x, eye.z) + 0.35; if (eye.y < gy) eye.y = gy;
  cam.position.copy(eye); cam.lookAt(look); post.comp.uniforms.focus.value = cdist;
}
