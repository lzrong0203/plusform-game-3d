// 飛過村子時的風圈：穿過去會被往前推一把，錯過也沒關係。下一個要穿的最亮，後面的淡淡的。衝的時候旁邊有一條一條的風
import * as THREE from 'three';
import { S, cast } from './state';
import { type At, LAST, fly, route } from './route';
import { sfx } from './sound';

const R = 1.75, FIRST = 17, LAT = [1.7, -1.2, 2.2, -0.9, -2.6, 0.4, 2.5, 0.9, -1.8, -2.4, 0.6, 2.3, 0.2, -2.2, -0.4, 2.2, 0], DY = [0.3, 1.1, -0.5, 0.8, -0.8, 1.0, 0, -1.0, 0.9, -0.6, -1.1, 0.6, 1.2, -0.3, 0.9, -0.7, 0.3];
interface Ring { g: THREE.Group; m: THREE.MeshBasicMaterial; s: number; lat: number; y: number; state: number; t: number }
let rings: Ring[] = [], streaks: THREE.InstancedMesh, count = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0), at: At = { x: 0, y: 0, z: 0, yaw: 0 }, N = 34;

export function buildRings() {
  const g = new THREE.Group(), gap = (LAST - FIRST) / (LAT.length - 1);
  rings = LAT.map((lat, k) => {
    const r = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#fffbe6', transparent: true, opacity: 0, depthWrite: false }), s = FIRST + gap * k; route(s, at);
    for (const [q, w, tilt] of [[R, 0.055, 0], [R * 0.93, 0.028, 0.16], [R * 1.07, 0.022, -0.13]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(q, w, 6, 56, w > 0.05 ? 6.3 : 4.6), m); t.rotation.set(tilt, 0, 0); r.add(t); }
    r.position.set(at.x - Math.cos(at.yaw) * lat, at.y + 0.9 + DY[k], at.z + Math.sin(at.yaw) * lat); r.rotation.y = at.yaw; r.visible = false; g.add(r); return { g: r, m, s, lat, y: r.position.y, state: 0, t: 0 };
  });
  streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.014, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }), N); streaks.frustumCulled = streaks.visible = false; g.add(streaks); return g;
}
export const ringSpots = () => rings;
export function resetRings() { count = 0; rings.forEach((r) => { r.state = 0; r.t = 0; }); }
/** 主角沿著路線從 s0 飛到現在的位置，有沒有穿過風圈 */
export function throughRing(s0: number) {
  let hit = false;
  for (const r of rings) if (!r.state && fly.s >= r.s) { const ok = s0 < r.s && Math.hypot(fly.lat - r.lat, cast.hero.p.y + 0.9 - r.y) < R + 0.15; r.state = ok ? 2 : 1; r.t = 0; if (ok) { hit = true; sfx.ring(count++); } }
  return hit;
}
export function ringTick(dt: number, rush: number) {
  const on = S.step === 'lift' && S.soar > 1, h = cast.hero.p; let first = true;
  for (const r of rings) {
    r.t += dt; const near = Math.min(1, Math.max(0, (36 - (r.s - fly.s)) / 9)), k = r.state === 2 ? Math.min(1, r.t / 0.5) : 0, next = r.state === 0 && first; if (next) first = false;
    r.g.visible = on && near > 0 && (r.state === 0 || (r.state === 2 && k < 1)); if (!r.g.visible) { r.m.opacity = 0; continue; }
    r.g.children.forEach((c, i) => { c.rotation.z = S.t * (i - 1) * 1.4; }); r.g.scale.setScalar(1 + 0.8 * k + (next ? 0.03 : 0) * Math.sin(S.t * 5)); const o = r.state === 2 ? 1 - k : near * (next ? 0.95 : 0.24); r.m.opacity += (o - r.m.opacity) * Math.min(1, dt * (r.state === 2 ? 30 : 6)); r.m.color.set(r.state === 2 ? '#ffcf3f' : '#fffbe6');
  }
  const m = streaks.material as THREE.MeshBasicMaterial; m.opacity = 0.6 * rush; streaks.visible = on && rush > 0.03; if (!streaks.visible) return; Q.setFromAxisAngle(UPV, fly.yaw);
  for (let i = 0; i < N; i++) { const u = (S.t * 1.7 + i * 0.618) % 1, a = i * 2.4, q = 2.2 + 3.2 * ((i * 0.37) % 1), f = 13 - 18 * u, l = Math.cos(a) * q; streaks.setMatrixAt(i, M.compose(V.set(h.x + fly.fx * f - fly.fz * l, h.y + 1 + Math.sin(a) * q * 0.7, h.z + fly.fz * f + fly.fx * l), Q, SC.set(1, 1, 2.6))); } streaks.instanceMatrix.needsUpdate = true;
}
