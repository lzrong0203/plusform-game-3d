// 走路、轉身、讓開、飛過水圳：每個角色都會用到的動作
import * as THREE from 'three';
import { fly } from './route';
import * as L from './land';
import { smooth as ss } from './wind';
import { S, cast, type Actor } from './state';

/** 擋路的東西：x、z、半徑 */
export const blocks: [number, number, number][] = [[L.TREE.x, L.TREE.z, 1.15], [L.SHRINE.x, L.SHRINE.z - 0.1, 0.85]];
/** 阿伯站的地方：他會走開 */
export const uncleBlock: [number, number, number] = [-9.9, 2.75, 0.45];
/** 走得到嗎 */
export function walk(x: number, z: number) {
  if (x < (S.grove ? -62 : -21) || x > 20 || z < -3.4 || z > 17) return false;
  if (x < -21.5) { const d = z - L.groveZ(x); if (d < -2.1 || d > 3.0 || L.gully(x, z) > 0.3) return false; }
  if (z < -2.35 && !(x > 2 && x < 5.6) && L.HOUSES.some((h) => Math.abs(x - h.x) < h.w / 2 + 0.3)) return false;
  if (z > 2.3 && Math.abs(x - L.canalX(z)) < L.CANAL_W + 0.32) return false;
  if (L.paddyAt(x, z, 0.12)) return false;
  if (z > 3.0 && x < -9.3 && !S.drained) return false;                                    // 田埂淹水
  return !blocks.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < (r + 0.24) ** 2);
}
export const dist = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
export function move(a: Actor, dx: number, dz: number) { const x = a.p.x + dx, z = a.p.z + dz; if (walk(x, z)) { a.p.x = x; a.p.z = z; } else if (walk(x, a.p.z)) a.p.x = x; else if (walk(a.p.x, z)) a.p.z = z; }
export function turn(a: Actor, y: number, k: number) { let d = (y - a.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; a.yaw += d * k; }
/** 兩隻太近就讓 a 退開，不疊在一起 */
export function apart(a: Actor, b: Actor, r: number, dt: number) { const dx = a.p.x - b.p.x, dz = a.p.z - b.p.z, d = Math.hypot(dx, dz); if (d < r && d > 1e-3) { const k = (r - d) * Math.min(1, dt * 12) / d; move(a, dx * k, dz * k); } }
/** 跟班往目標走。站到水田、水圳裡，或是被東西擋著一直走不過去，就直接跳過去，不會卡在原地 */
export function toward(a: Actor, dx: number, dz: number, d: number, v: number, dt: number) {
  const bad = !walk(a.p.x, a.p.z); if (bad) a.hop = Math.max(a.hop ?? 0, 0.1);
  if ((a.hop ?? 0) > 0) { a.hop! -= dt; a.p.x += dx / d * 5 * dt; a.p.z += dz / d * 5 * dt; return 3; }
  const x = a.p.x, z = a.p.z; move(a, dx / d * v * dt, dz / d * v * dt); a.stuck = d > 1.1 && Math.hypot(a.p.x - x, a.p.z - z) < v * dt * 0.3 ? (a.stuck ?? 0) + dt : 0; if (a.stuck > 0.6) { a.stuck = 0; a.hop = 0.5; } return v;
}
/** 離太遠：直接到主角旁邊，挑一個站得住的地方 */
export function beside(a: Actor, x: number, z: number) { const h = cast.hero.p; for (const [i, j] of [[x, z], [-x, z], [x, -z], [0, 0.9], [0, -0.9], [0, 0]]) if (walk(h.x + i, h.z + j)) { a.p.set(h.x + i, a.p.y, h.z + j); a.hop = a.stuck = 0; return; } }
/** 跟在主角旁邊：right 右邊幾公尺、back 後面幾公尺。回傳走多快 */
export function heel(a: Actor, right: number, back: number, near: number, far: [number, number], dt: number) {
  const h = cast.hero, c = Math.cos(h.yaw), s = Math.sin(h.yaw); let tx = h.p.x, tz = h.p.z;
  for (const [r, b] of [[right, back], [-right, back], [right, -back], [-right, -back]]) { const x = h.p.x + c * r - s * b, z = h.p.z - s * r - c * b; if (walk(x, z)) { tx = x; tz = z; break; } }      // 旁邊是溝或水田就換一邊站
  const dx = tx - a.p.x, dz = tz - a.p.z, d = Math.hypot(dx, dz);
  if (d <= near) { turn(a, h.yaw, dt * 3); return 0; }
  if ((a.p.x - L.GULLY.x) * (h.p.x - L.GULLY.x) < 0) { a.p.x += dx / d * 5 * dt; a.p.z += dz / d * 5 * dt; turn(a, Math.atan2(dx, dz), dt * 8); return 3; }      // 跟主角隔著溝：直接跳過去
  const v = toward(a, dx, dz, d, Math.min(4.2, d * 2.6), dt); turn(a, Math.atan2(dx, dz), dt * 8); if (d > 9) beside(a, far[0], far[1]);
  return v;
}

// ---- 飛過水圳 ----
export const flyFrom = new THREE.Vector3(), flyTo = new THREE.Vector3(); const tmp = new THREE.Vector3();
/** 滑翔時走過的路：跟班照著飛 */
export const path = { on: false, now: 0, t: [] as number[], p: [] as THREE.Vector3[] };
export const GLIDE = 2.9;                                                  // 傘一直撐著大約飛幾秒
export function flyPos(k: number, o: THREE.Vector3) {
  if (path.on) { const T = Math.max(0, path.now - (S.flyT - k) * GLIDE * (S.soar > 0 ? 0.4 : 1)), n = path.t.length; let i = 0; while (i < n - 1 && path.t[i + 1] < T) i++; const a = path.p[i], b = path.p[Math.min(n - 1, i + 1)], d = (path.t[Math.min(n - 1, i + 1)] - path.t[i]) || 1; return o.lerpVectors(a, b, Math.min(1, Math.max(0, (T - path.t[i]) / d))); }
  const e = ss(0, 1, k), g0 = L.height(flyFrom.x, flyFrom.z), g1 = L.height(flyTo.x, flyTo.z);
  return o.set(flyFrom.x + (flyTo.x - flyFrom.x) * e, g0 + (g1 - g0) * e + 2.1 * Math.sin(Math.PI * k ** 0.8) * (1 - k * 0.12), flyFrom.z + (flyTo.z - flyFrom.z) * e);
}
/** 跟班晚一點起飛，排成一串，像風箏的尾巴 */
export function trail(a: Actor, lag: number, ox: number, oy: number, oz: number, lx: number, lz: number, dt: number) {
  const k = Math.min(1, Math.max(0, S.flyT - lag)), b = Math.sin(Math.PI * k), e = ss(0.6, 1, k); flyPos(k, tmp); let dx = ox + (lx - ox) * e, dz = lz * e + oz * (1 - e); tmp.y += (oy + 0.07 * Math.sin(S.t * 6 + lag * 20)) * b;
  if (S.soar > 0) { const u = Math.min(1, S.soar / 3) * (lag > 0.2 ? -1.9 : lag > 0.18 ? 2.9 : lag > 0.1 ? 1.7 : 0); const f = S.step === 'finale' ? ss(0.3, 2.4, S.stepT) : 0; dx += Math.abs(u) * 0.25 * (1 - f) + (u + 0.5 * Math.sign(u)) * f; dz += u * (1 - f); if (lag > 0.1) tmp.y += 0.5 * Math.min(1, S.soar / 3); }      // 被拉上天：鏡頭在後面，左右散開才看得到每一隻
  if (S.soar > 0) { tmp.x += fly.fx * dx - fly.fz * dz; tmp.z += fly.fz * dx + fly.fx * dz; } else { tmp.x += dx; tmp.z += dz; }              // 繞村子的時候跟著路線轉
  a.p.lerp(tmp, 1 - Math.exp(-dt * 13)); turn(a, cast.hero.yaw, dt * 6);
}
