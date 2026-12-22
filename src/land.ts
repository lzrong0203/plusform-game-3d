// 地形的形狀（純函式）：路、水圳、水田、土地公廟的土丘。畫面和碰撞都讀這裡。
import { smooth as ss } from './wind';
export const roadZ = (x: number) => 0.9 * Math.sin(x * 0.11 + 0.4);
export const ROAD_W = 1.6;
export const canalX = (z: number) => -1.9 + 0.7 * Math.sin(z * 0.28);
export const CANAL_W = 1.05;
export const pathX = (z: number) => -10.1 + 0.5 * Math.sin(z * 0.35);
export interface Paddy { x0: number; x1: number; z0: number; z1: number; ripe: boolean }
export const PADDIES: Paddy[] = [
  { x0: -9.0, x1: -3.9, z0: 3.4, z1: 7.7, ripe: false }, { x0: -20.5, x1: -11.3, z0: 3.4, z1: 9.0, ripe: true },
  { x0: -20.5, x1: -11.3, z0: 10.2, z1: 17.5, ripe: false }, { x0: -9.0, x1: -3.9, z0: 15.0, z1: 21, ripe: true },
];
export const SHRINE = { x: -6.5, z: 11.4 };
export const HOUSES = [{ x: -10.2, z: -5.0, w: 7.2, d: 3.4 }, { x: 10.2, z: -5.2, w: 7.0, d: 3.4 }];
export const TREE = { x: 0.2, z: -6.2 };
export const SHED = { x: -17.5, z: -3.2 };                 // 鐵皮棚
/** 竹林：路往左一直走進去，慢慢上坡；中間有一條溝 */
export const GROVE = { x0: -24, x1: -64 };
export const GULLY = { x: -41.0, w: 1.35 }, THICKET_X = -35.4;
/** 往上吹的風：撐著傘飄進去會被往上帶 */
export const UPDRAFT = { x: -47.4, w: 1.15, top: 4.4 };
export const groveZ = (x: number) => roadZ(x) + 0.2;
export const gully = (x: number, z: number) => (1 - ss(GULLY.w - 0.15, GULLY.w + 0.45, Math.abs(x - GULLY.x - 0.25 * Math.sin(z * 0.6)))) * (1 - ss(6, 9, z));
/** 不長草的地方：棚子底下 */
export const bare = (x: number, z: number) => Math.abs(x - SHED.x) < 1.7 && z > SHED.z - 1.3 && z < SHED.z + 1.5;
/** 會躲島獸的高草叢（橢圓） */
export const TALL = [{ x: 10.6, z: 7.4, a: 3.1, b: 2.3 }, { x: 5.2, z: 5.9, a: 2.2, b: 1.7 }, { x: 5.4, z: 15.0, a: 2.7, b: 1.2 }, { x: 16.6, z: 12.4, a: 3.0, b: 2.2 }];
export const inTall = (x: number, z: number, grow = 1) => TALL.some((t) => ((x - t.x) / (t.a * grow)) ** 2 + ((z - t.z) / (t.b * grow)) ** 2 < 1);
export const paddyAt = (x: number, z: number, m = 0) => PADDIES.find((p) => x > p.x0 - m && x < p.x1 + m && z > p.z0 - m && z < p.z1 + m);
export const canalDepth = (x: number, z: number) => ss(2.2, 2.9, z) * (1 - ss(CANAL_W + 0.02, CANAL_W + 0.30, Math.abs(x - canalX(z))));
export function height(x: number, z: number) {
  let h = 0.10 * Math.sin(x * 0.33 + 1) * Math.sin(z * 0.29) + 0.05 * Math.sin(x * 0.9) * Math.cos(z * 0.8);
  const flat = Math.max(1 - ss(ROAD_W + 0.2, ROAD_W + 2.2, Math.abs(z - roadZ(x))), ...HOUSES.map((o) => 1 - ss(0, 1.6, Math.max(Math.abs(x - o.x) - o.w / 2 - 0.4, Math.abs(z - o.z) - o.d / 2 - 0.5, 0))));
  h *= 1 - flat;
  h += 0.05 * (1 - ss(0, ROAD_W, Math.abs(z - roadZ(x))));
  h += 0.045 * Math.max(0, -10 - z) + 1.5 * ss(-14, -34, z) * (0.6 + 0.4 * Math.sin(x * 0.12 + 2));                 // 後面的緩坡
  h += 0.30 * ss(0.5, 4, x) * ss(5, 16, z) * (0.7 + 0.3 * Math.sin(x * 0.4));                                         // 右邊草地高一點
  h += 0.34 * (1 - ss(1.4, 3.4, Math.hypot(x - SHRINE.x, (z - SHRINE.z) * 1.1)));
  if (x < canalX(z) - CANAL_W && z > 2.6) { h *= 0.35; h += 0.09; h += 0.24 * (1 - ss(1.4, 3.2, Math.hypot(x - SHRINE.x, (z - SHRINE.z) * 1.1))); }
  h += 2.6 * ss(-26, -47, x) + 0.5 * ss(-24, -30, x) * ss(-2.4, -6, z);                                                   // 竹林的坡
  h -= 1.25 * gully(x, z);
  h -= 0.17 * (1 - ss(0.50, 0.98, Math.abs(x - pathX(z)))) * ss(3.3, 4.4, z) * (1 - ss(13.6, 14.8, z));                 // 田埂中間凹下去，會積水
  for (const p of PADDIES) { const e = Math.min(x - p.x0, p.x1 - x, z - p.z0, p.z1 - z); h = h + (-0.17 - h) * ss(-0.10, 0.22, e); }
  h += 0.10 * ss(CANAL_W + 0.5, CANAL_W + 0.2, Math.abs(x - canalX(z))) * ss(2.4, 3, z);                               // 水圳的石邊
  h = h + (-1.0 - h) * canalDepth(x, z);
  return h;
}
