// 飛過村子的路線：從竹林出來往東，繞到南邊，低低飛過水田和土地公廟，再從柑仔店上面轉回來，最後一段直直往東（作業在這裡）
import * as THREE from 'three';

const P: [x: number, y: number, z: number][] = [[-62, 9.4, 2.4], [-42, 9.4, 2.4], [-22, 9.4, 2.2], [-6, 9.3, 1.6], [6, 9.0, 3.2], [13.6, 8.4, 8.0], [13.2, 7.6, 14], [7, 6.9, 17.8], [-3, 6.6, 17.4], [-13.5, 7.2, 15.2], [-22, 8.8, 10.6], [-23.6, 10.0, 4.6], [-17.5, 10.0, 0.2], [-6, 9.5, -0.6], [6, 9.4, 1.2], [18, 9.4, 2.2], [32, 9.4, 2.4], [48, 9.4, 2.4]];
export interface At { x: number; y: number; z: number; yaw: number }
const N = 900, tab: At[] = []; let step = 1;
{
  const c = new THREE.CatmullRomCurve3(P.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal'); c.arcLengthDivisions = 1200; step = c.getLength() / N; let last = Math.PI / 2;
  for (let i = 0; i <= N; i++) { const p = c.getPointAt(i / N), t = c.getTangentAt(i / N); let a = Math.atan2(t.x, t.z); while (a - last > Math.PI) a -= 2 * Math.PI; while (a - last < -Math.PI) a += 2 * Math.PI; last = a; tab.push({ x: p.x, y: p.y, z: p.z, yaw: a }); }      // yaw 一路累加，轉一圈就是少 2π
}
/** 沿著路線走了 s 公尺，在哪裡、朝哪邊 */
export function route(s: number, o: At): At {
  const u = Math.min(N - 1e-6, Math.max(0, s / step)), i = Math.floor(u), k = u - i, a = tab[i], b = tab[i + 1];
  o.x = a.x + (b.x - a.x) * k; o.y = a.y + (b.y - a.y) * k; o.z = a.z + (b.z - a.z) * k; o.yaw = a.yaw + (b.yaw - a.yaw) * k; return o;
}
/** 最後一段直線上，x 走到哪就是第幾公尺 */
const sAt = (x: number) => { for (let i = N; i > 0; i--) if (tab[i].x < x) return i * step; return 0; };
export const START = tab[0].x, LAST = sAt(-3), END = sAt(30);

/** 現在飛到哪：s 走了幾公尺、lat 往右偏幾公尺、f 正前方（地面上的方向）、bank 身體往轉彎的那邊斜 */
export const fly = { s: 0, lat: 0, yaw: Math.PI / 2, fx: 1, fz: 0, bank: 0 };
export const resetFly = () => { Object.assign(fly, { s: 0, lat: 0, yaw: Math.PI / 2, fx: 1, fz: 0, bank: 0 }); };
