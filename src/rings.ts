// 飛過村子時的風圈：穿過去會被往前推一把，錯過也沒關係。衝的時候旁邊有一條一條的風
import * as THREE from 'three';
import { S, cast } from './state';
import { sfx } from './sound';

const R = 1.75, AT: [number, number, number][] = [[-45, 1.7, 0.3], [-37.5, -1.2, 1.1], [-30, 2.3, -0.5], [-22.5, -0.9, 0.8], [-15, -2.6, -0.8], [-7.5, 0.6, 1.0], [0, 2.7, 0]];
/** 風圈中心的高度、前後的中線 */
export const LANE = { y: 9.4, z: 2.4 };
export const LAST = AT[AT.length - 1][0];
interface Ring { g: THREE.Group; m: THREE.MeshBasicMaterial; x: number; y: number; z: number; state: number; t: number }
let rings: Ring[] = [], streaks: THREE.InstancedMesh, count = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), N = 34;

export function buildRings() {
  const g = new THREE.Group();
  rings = AT.map(([x, dz, dy]) => {
    const r = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#fffbe6', transparent: true, opacity: 0.85, depthWrite: false });
    for (const [q, w, tilt] of [[R, 0.055, 0], [R * 0.93, 0.028, 0.16], [R * 1.07, 0.022, -0.13]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(q, w, 6, 56, w > 0.05 ? 6.3 : 4.6), m); t.rotation.set(tilt, Math.PI / 2, 0, 'YXZ'); r.add(t); }
    r.position.set(x, LANE.y + 0.9 + dy, LANE.z + dz); g.add(r); return { g: r, m, x, y: r.position.y, z: r.position.z, state: 0, t: 0 };
  });
  streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.014, 0.014), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }), N); streaks.frustumCulled = false; g.add(streaks); return g;
}
export const ringSpots = () => rings;
export function resetRings() { count = 0; rings.forEach((r) => { r.state = 0; r.t = 0; }); }
/** 主角從 x0 飛到現在的位置，有沒有穿過風圈 */
export function throughRing(x0: number) {
  const p = cast.hero.p; let hit = false;
  for (const r of rings) if (!r.state && p.x >= r.x) { const ok = x0 < r.x && Math.hypot(p.z - r.z, p.y + 0.9 - r.y) < R + 0.15; r.state = ok ? 2 : 1; r.t = 0; if (ok) { hit = true; sfx.ring(count++); } }
  return hit;
}
export function ringTick(dt: number, rush: number) {
  const on = S.step === 'lift' && S.soar > 1, h = cast.hero.p;
  for (const r of rings) {
    r.t += dt; const near = Math.min(1, Math.max(0, (34 - (r.x - h.x)) / 10)), k = r.state === 2 ? Math.min(1, r.t / 0.45) : 0; r.g.visible = on && near > 0 && (r.state === 0 || (r.state === 2 && k < 1)); if (!r.g.visible) continue;
    r.g.children.forEach((c, i) => { c.rotation.z = S.t * (i - 1) * 1.4; }); r.g.scale.setScalar(1 + 0.7 * k + 0.02 * Math.sin(S.t * 3 + r.x)); r.m.opacity = 0.85 * near * (1 - k); r.m.color.set(r.state === 2 ? '#8ff0a8' : '#fffbe6');
  }
  const m = streaks.material as THREE.MeshBasicMaterial; m.opacity = 0.55 * rush; streaks.visible = on && rush > 0.03; if (!streaks.visible) return;
  for (let i = 0; i < N; i++) { const u = (S.t * 1.7 + i * 0.618) % 1, a = i * 2.4, q = 2.2 + 3.2 * ((i * 0.37) % 1); streaks.setMatrixAt(i, M.compose(V.set(h.x + 13 - 24 * u, h.y + 1 + Math.sin(a) * q * 0.7, h.z + Math.cos(a) * q), Q, SC.set(2.6, 1, 1))); } streaks.instanceMatrix.needsUpdate = true;
}
