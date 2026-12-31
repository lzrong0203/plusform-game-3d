// LoFi 第六集：雨停的晚上，柑仔店門口的晚會。只給錄影用（tools/lofi6/shot.mjs 載入），不會進遊戲。
// 全部對拍：120 BPM、30 fps，一拍 15 格、一小節 60 格。BARS 小節是一圈，第 0 格和最後一格接得起來。
// 燈光只跟小節慢慢換顏色，不跟拍閃（光敏感）。
import * as THREE from 'three';
import * as L from '../../src/land';
import { MOODS, lightU, paint } from '../../src/paint';
import { windU } from '../../src/wind';
import { S, cast } from '../../src/state';
import { R, applyMood, cam, post, render, scene, setMood } from '../../src/stage';
import { camera, look, setCam } from '../../src/camera';
import { Batch } from '../../src/world';
import { ADD, FZ, KEEP, STEP, TFN, TILE, at, bulbU, face, glowU, glows, hideInMirror, lampAt, mirSize, mirror, put, rot, shop, stool, wet, wetM, wetU, P as P5, type Rot } from '../lofi/scene';
import { HZ, nyBuild, nyTick, NYP } from './nye';

export const BEAT = 15; let BARS = 8; export const frames = () => BARS * 4 * BEAT;
const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let B = 0;                                                                         // 第幾拍（有小數）
/** 每 n 拍一圈的正弦 */
const osc = (n: number, ph = 0) => Math.sin(TAU * (B / fit(n)) + ph);
/** C 段只有 88 拍：16、32 拍一圈的慢動作改成剛好轉整數圈，頭尾才接得起來 */
const fit = (n: number) => part.fx === 'C' && 88 % n ? 88 / Math.round(88 / n) : n;
/** 正拍上是 1、兩拍中間是 0：點頭、蹲一下 */
const dip = (off = 0, k = 1.5) => Math.pow(0.5 + 0.5 * Math.cos(TAU * (B - off)), k);
/** 正拍踩地、拍子中間騰空 */
const hop = (off = 0) => Math.pow(Math.abs(Math.sin(Math.PI * (B - off))), 0.85);
/** 左右交換：偶數拍 +1、奇數拍 -1，換邊快、停一下 */
const alt = (off = 0) => { const c = Math.cos(Math.PI * (B - off)); return Math.sign(c) * Math.pow(Math.abs(c), 0.6); };
/** 兩種舞步各跳四小節，慢慢換；off 讓大家不要同時換 */
const stepA = (off = 0) => ss(-0.22, 0.22, Math.sin(TAU * (B / fit(32) + off / 32)));
/** 第 2、4 拍拍手；CLAP：阿嬤兩手合起來的位置（身體座標）和張開多寬 */
export const CLAP = { x: 0.028, y: 0.280, z: 0.260, wide: 0.150 }, HERO = { x: -0.004, y: 0.285, z: 0.235, wide: 0.16, rx: -0.020, ry: 0.250, rz: 0.215 };
const clap = () => Math.pow(0.5 + 0.5 * Math.cos(Math.PI * (B - 1)), 5);

// ---- 正式版：七段 A、兩段 B。每段 32 小節（BARS=32），用 shot.mjs 的 PART=A1…A7、B1、B2 選 ----
// 頭尾那幾拍九段都一樣（小事只排在中間、女孩第一個舞步都是 A、最後一個都是 K），所以任何一段都能接任何一段。
/** girl：女孩每 4 小節換一個舞步（A 輪流舉手、K 拍手、R 兩手在胸前繞圈、W 雙手舉高搖、S 輕輕晃）；ev：[誰做什麼, 第幾小節開始, 幾小節]；lap：燈光顏色怎麼輪（1 順、-1 逆、0 來回） */
interface Part { girl: string; ev: [string, number, number][]; lap: number; loud?: boolean; ny?: boolean; hz?: boolean; fx?: 'C' | 'D' | 'E' }
export const PARTS: Record<string, Part> = {
  '': { girl: 'AKAKAKAK', ev: [], lap: 1 },
  A1: { girl: 'AKAKRKAK', lap: 1, ev: [['catRoll', 8, 7], ['wlSpin', 22, 1]] },
  A2: { girl: 'AKRKAKAK', lap: -1, ev: [['kiteFly', 6, 5], ['granWave', 20, 6]] },
  A3: { girl: 'AWAKAKRK', lap: 0, ev: [['girlSpin', 13, 1], ['pnRoll', 19, 5]] },
  A4: { girl: 'AKAKWKAK', lap: 1, ev: [['uncleUp', 8, 5], ['waxBig', 22, 1]] },
  A5: { girl: 'ARAKAKWK', lap: -1, ev: [['duo', 8, 6], ['catLook', 21, 6]] },
  A6: { girl: 'AKKKAKAK', lap: 0, ev: [['girlGran', 5, 8], ['pnSpin', 23, 1]] },
  A7: { girl: 'AKAWAKRK', lap: 1, ev: [['unclePhone', 7, 6], ['kiteLoop', 17, 1], ['girlWave', 24, 4]] },
  B1: { girl: 'ARWAWSWK', lap: 1, loud: true, ev: [['uncleUp', 9, 4], ['granWave', 10, 6], ['girlSpin', 15, 1], ['wlSpin', 17, 1], ['uncleUp', 26, 5], ['wlSpin', 29, 1]] },
  // 跨年直式短片（2026-12-31）：816 格。第 0～19 拍倒數、大家抬頭等，第 20 拍（第 300 格）爆開，第 52 拍（第 780 格）最後一個重音，之後停住
  NY: { girl: 'SWAWAW', lap: 1, ny: true, ev: [['uncleUp', 6, 3.5], ['granWave', 6, 4], ['wlSpin', 9, 1], ['girlSpin', 10, 1], ['pnSpin', 11, 1], ['uncleUp', 11, 2], ['granWave', 11.5, 9], ['uncleUp', 13.5, 9]] },
  // 跨年橫式（2026-12-31，key nye2027）：P1、P2 照 A 段的規則；C 越搖越起勁、最後 20 拍抬頭等；D 第 0 格爆開、最後 8 拍抬頭等；E 慢慢回到 A、最後 16 拍揮手停住。順序 P1 C D P2 D E（P2 前後都接 D：開頭放完最後一朵煙火，最後 6 拍抬頭看升空的光）
  P1: { girl: 'AKAWKRAK', lap: 1, hz: true, ev: [['kiteFly', 6, 5], ['wlSpin', 13, 1], ['granWave', 18, 6], ['pnSpin', 27, 1]] },
  P2: { girl: 'AWRKAWAK', lap: -1, hz: true, ev: [['uncleUp', 6, 5], ['girlSpin', 14, 1], ['catRoll', 18, 7], ['waxBig', 27, 1]] },
  C: { girl: 'AKRWSK', lap: 1, hz: true, fx: 'C', ev: [['uncleUp', 5, 4], ['wlSpin', 8, 1], ['granWave', 11, 5], ['pnSpin', 13, 1], ['uncleUp', 14, 3]] },
  D: { girl: 'AWARKW', lap: 1, hz: true, fx: 'D', ev: [['uncleUp', 1, 3], ['granWave', 1, 4], ['wlSpin', 5, 1], ['girlSpin', 7, 1], ['uncleUp', 9, 4], ['pnSpin', 11, 1], ['kiteLoop', 14, 1], ['granWave', 17, 5], ['uncleUp', 17, 4], ['wlSpin', 19, 1], ['girlSpin', 22, 1], ['pnSpin', 24, 1], ['uncleUp', 25, 4], ['kiteLoop', 27, 1], ['waxSpin', 28, 1]] },
  E: { girl: 'AWAKRA', lap: 1, hz: true, fx: 'E', ev: [['uncleUp', 1, 3], ['granWave', 1, 4], ['wlSpin', 4, 1], ['girlSpin', 6, 1], ['uncleUp', 11, 3], ['pnSpin', 13, 1], ['kiteFly', 17, 5], ['catLook', 28, 9], ['girlWave', 28.8, 9], ['uncleUp', 28.9, 9], ['granWave', 29, 9]] },
  B2: { girl: 'AKWRASWK', lap: -1, loud: true, ev: [['uncleUp', 5, 4], ['duo', 10, 5], ['kiteLoop', 11, 1], ['uncleUp', 15, 5], ['pnSpin', 19, 1], ['granWave', 25, 6], ['girlSpin', 28, 1], ['kiteLoop', 30, 1]] },
};
let PART = '', part = PARTS[''], M = 1, QT = 0, GO = 0, WARM = 0, UPK = 0, CH = 0, REAL = 0;                                     // M：動作大小（A 段＝1）；QT：B 段安靜那 4 小節＝1；WARM：燈泡多暖多亮；GO：B 段晚會開到幾成（天空光束的顏色和擺幅）
const OFF = { k: 0, b: 0, n: 1 };
/** 這件小事做到哪了：k 淡入淡出、b 開始後第幾拍、n 總共幾拍 */
const ev = (id: string, fade = 2, at = B) => { for (const [w, bar, n] of part.ev) if (w === id) { const b = at - (bar - 1) * 4, m = n * 4; if (b > 0 && b < m) return { k: ss(0, fade, b) * (1 - ss(m - fade, m, b)), b, n: m }; } return OFF; };
/** B 段跟著音樂走（2027-01-01 改）：P.cue＝[主旋律進來, 全開, 收大鼓, 大鼓回來, 開始收尾] 各在第幾小節，換成第幾拍。
 *  進來之前只有燈泡慢慢轉暖黃；主旋律進來，光束和動作開始變大；全開那一拍大家一起跳；沒有大鼓就收小 */
const cue = () => P.cue.map((b) => (b - 1) * 4) as [number, number, number, number, number];
function mood() {
  if (part === PARTS.P2) { QT = CH = WARM = 0; M = 1; UPK = ss(121.6, 123.4, B) * (1 - ss(126.8, 128, B)); return; }
  if (part.fx === 'C') { QT = CH = 0; UPK = ss(67.4, 69.4, B) * (1 - ss(86.8, 88, B)); M = mix(mix(1, 1.3, ss(4, 60, B)), mix(0.35, 1, ss(70, 87, B)), ss(65.5, 69, B)); WARM = 0.55 * ss(8, 60, B) * (1 - ss(63, 70, B)); return; }
  if (part.fx === 'D') { QT = 0; UPK = ss(120.2, 122, B) * (1 - ss(126.8, 128, B)); M = mix(1 + 0.35 * ss(0, 1, B), mix(0.45, 1, ss(122, 127.5, B)), ss(118.5, 121, B)); WARM = ss(0, 2.2, B) * (1 - ss(119, 127, B)); CH = ss(0.1, 0.6, B) * (1 - ss(5, 7, B)) + ss(64.1, 64.6, B) * (1 - ss(68, 70, B)); return; }
  if (part.fx === 'E') { QT = UPK = 0; M = (1 + 0.35 * ss(0, 1, B) * (1 - ss(16, 88, B))) * (1 - 0.35 * ss(108, 113, B)) * (1 - 0.6 * ss(125, 126, REAL)); WARM = ss(0, 2.2, B) * (1 - 0.6 * ss(20, 110, B)); CH = ss(0.1, 0.6, B) * (1 - ss(5, 7, B)) + ss(111, 113, B); return; }
  if (part.ny) { const go = ss(19.4, 20.5, B); QT = 0; UPK = 1 - ss(19.2, 20.4, B); CH = ss(51.9, 52.5, B); M = mix(mix(0.35, 1.0, ss(2, 19, B)), 1.35, go) * (1 - 0.8 * ss(53, 54, REAL)); WARM = ss(19.6, 22, B); return; }
  QT = GO = WARM = 0; M = 1; if (!part.loud) return; const [c1, c2, c3, c4, c5] = cue(), end = 1 - ss(c5, BARS * 4, B), dip3 = c4 > c3 ? ss(c3, c3 + 5, B) * (1 - ss(c4 - 3, c4 + 2, B)) : 0;
  QT = c4 > c3 ? ss(c3 - 0.5, c3 + 1, B) * (1 - ss(c4 - 1, c4, B)) : 0; const go = 0.12 * ss(c1 - 0.5, c1 + 1.5, B) + 0.43 * ss(c1, c2, B) + 0.45 * ss(c2 - 0.5, c2 + 1.5, B);
  GO = go * end * (1 - 0.65 * dip3); M = mix(1 + 0.45 * go * end, 0.35, QT); WARM = (0.50 * ss(0, c1, B) + 0.20 * ss(c1, c2, B) + 0.30 * ss(c2 - 1, c2 + 2, B)) * end * (1 - 0.65 * dip3);
}
/** 女孩現在跳哪個舞步（各佔多少） */
function steps() { const o: Record<string, number> = { A: 0, K: 0, R: 0, W: 0, S: 0 }, g = part.girl;
  if (part.fx) { const q = FXG[part.fx], r = q.map(([a], i) => i ? ss(a - 1.13, a + 1.13, B) : 1); q.forEach(([, w], i) => (o[w] += r[i] - (r[i + 1] ?? 0))); return o; }   // 頭尾跟 A 段一樣：第 0 拍前是 K、後是 A
  if (part.ny) { const at0 = [-9, 20, 28, 36, 44, 51.4]; for (let i = 0; i < 6; i++) o[g[i]] += ss(at0[i] - 0.6, at0[i] + 0.4, B) * (i < 5 ? 1 - ss(at0[i + 1] - 0.6, at0[i + 1] + 0.4, B) : 1); return o; } const j = Math.round(B / 16), k = ss(-0.22, 0.22, Math.sin(Math.PI * (B - 16 * j) / 16)); o[g[j % 8]] += k; o[g[(j + 7) % 8]] += 1 - k; return o; }
/** 島獸每一拍做什麼：先排好整段，不記狀態。up 這拍有沒有跳、amp 跳多大、side 站哪邊、yaw 多轉多少、tilt 歪多大 */
const FXG: Record<string, [number, string][]> = {
  C: [[-99, 'K'], [0, 'A'], [16, 'K'], [32, 'R'], [48, 'W'], [66.5, 'S'], [86.2, 'K'], [88, 'A']],
  D: [[-99, 'K'], [0, 'A'], [1.9, 'W'], [16, 'A'], [32, 'R'], [48, 'K'], [62, 'W'], [80, 'A'], [96, 'W'], [112, 'R'], [119.5, 'S'], [126.2, 'K'], [128, 'A']],
  E: [[-99, 'K'], [0, 'A'], [1.9, 'W'], [16, 'A'], [32, 'K'], [48, 'R'], [64, 'A'], [80, 'K'], [96, 'A'], [110, 'S']],
};
interface Plan { up: boolean[]; amp: number[]; side: number[]; yaw: number[]; tilt: number[] } const plans: Record<string, Plan> = {};
function plan(id: 'wl' | 'pn' | 'wax') {
  const N = BARS * 4, up: boolean[] = [], amp: number[] = [], side = [id === 'wl' ? 1 : -1], yaw = [0], tilt = [1], L6 = part.loud, [, c2, , c4, c5] = cue(), last = Math.floor(Math.min(c5, N - 4) / 4) * 4, inside = (w: string, k: number) => { const e = part.ev.find(([a, bar, n]) => a === w && k >= (bar - 1) * 4 && k < (bar - 1 + n) * 4); return e ? k - (e[1] - 1) * 4 : -1; };
  if (part.fx) {   // 跨年橫式：第 -1、-2 拍也寫上（＝前一段的最後兩拍），接點的落地和漣漪才接得起來
    const X = part.fx, base = (k: number) => id === 'wl' || k % 2 !== (id === 'wax' ? 1 : 0), rest = (k: number) => id === 'wl' ? k % 2 === 0 || k % 8 === 5 : k % 4 === (id === 'pn' ? 1 : 3), T0 = X === 'C' ? 66 : 120;   // rest：抬頭等的時候輕輕彈
    const U = (k: number) => X === 'E' ? k < 16 || (k < 124 && base(k)) : k === N - 1 || k === T0 ? false : k > T0 ? rest(k) : X === 'C' ? k >= 44 || base(k) : k < 32 || (k >= 64 && k < 96) || base(k);
    const Am = (k: number) => k > T0 && X !== 'E' ? 0.16 + 0.44 * ss(N - 9, N - 2, k) : X === 'C' ? mix(1, 1.35, ss(4, 60, k)) : k === 0 || (X === 'D' && k === 64) ? 1.9 : X === 'D' ? 1.35 : mix(mix(1.35, 1, ss(16, 88, k)), 0.5, ss(106, 112, k));
    for (let k = 0; k < N; k++) { up.push(U(k)); amp.push(Am(k)); tilt.push(1); } if (X !== 'E' && up.filter(Boolean).length % 2) up[T0 - 1] = !up[T0 - 1];   // 跳雙數次，左右站位才回得來
    for (let k = 0; k < N; k++) { const b = inside(id + 'Spin', k), n = b < 0 ? 0 : [0, 1, 2, 3].filter((i) => up[k - b + i]).length; side.push(up[k] ? -side[k] : side[k]); yaw.push(yaw[k] + (up[k] && n ? TAU / n : 0)); }
    const a = up as unknown as Record<number, boolean>, c = amp as unknown as Record<number, number>, d = side as unknown as Record<number, number>; a[-1] = X === 'C' && base(127); a[-2] = X === 'C' ? base(126) : rest(126); c[-1] = 1; c[-2] = X === 'C' ? 1 : 0.6; d[-1] = a[-1] ? -side[0] : side[0];
    if (X !== 'E' && side[N] !== side[0]) console.error(`${id} 跳的次數不是雙數，頭尾接不起來`); plans[id] = { up, amp, side, yaw, tilt }; return;
  }
  if (part.ny) for (let k = 0; k < N; k++) {   // 等的時候輕輕彈、越來越起勁；第 20 拍一起大跳；第 51 拍蹲一下、第 52 拍（最後一個重音）一起大跳，第 53 拍落地停住
      const wait = k < 20, u = wait ? k < 19 && (id === 'wl' ? k % 2 === 0 : k % 4 === (id === 'pn' ? 1 : 3)) || (k >= 12 && k < 19 && id === 'wl') : k < 53 && k !== 51 && (k < 32 || k >= 44 || id === 'wl' || k % 2 !== (id === 'wax' ? 1 : 0)), a = wait ? 0.16 + 0.44 * ss(2, 18, k) : k === 20 || k === 52 ? 1.9 : 1.35, dy = inside(id + 'Spin', k) >= 0 && u ? TAU / (id === 'pn' ? 2 : 4) : 0;
      up.push(u); amp.push(a); side.push(u ? -side[k] : side[k]); yaw.push(yaw[k] + dy); tilt.push(1);
    }
  if (part.ny) { plans[id] = { up, amp, side, yaw, tilt }; return; }
  for (let k = 0; k < N; k++) {
    let u = id === 'wl' || k % 2 !== (id === 'wax' ? 1 : 0), a = L6 ? loudAmp(k, 1.6, 0.20) : 1, dy = 0, to = 1; if (L6 && (k === c2 || k === c4)) a = 1.9; if (L6 && (k >= c2 && k < c2 + 4 || k >= c4 && k < last)) u = true;   // B 段：全開的第一小節、大鼓回來之後，大家每拍一起跳
    if (inside('duo', k) >= 0 && id !== 'pn') u = true; if (inside(id + 'Spin', k) >= 0) { a *= 1.15; dy = u ? TAU / (id === 'wl' || L6 && k >= c4 && k < last ? 4 : 2) : 0; }
    if (id === 'wax') { const b = inside('waxBig', k); if (b >= 0) { u = b >= 2; a = b === 2 ? 1.95 : 1; dy = b === 2 ? TAU : 0; } }
    if (id === 'pn') { const b = inside('pnRoll', k); if (b >= 0 && b < 18) { to = 2.5; a = 0.5; } }
    if (part === PARTS.P2 && k >= 124) { u = k === 126 && id === 'wl'; a = k === 126 ? 0.6 : 1; if (k === 125) u = up.filter(Boolean).length % 2 !== (id === 'wl' ? 1 : 0); if (k === 125) a = 0.5; }   // P2 接 D：最後兩拍跟 C、D 的最後兩拍一樣
    up.push(u); amp.push(a); side.push(u ? -side[k] : side[k]); yaw.push(yaw[k] + dy); tilt.push(u ? to : tilt[k]);
  }
  for (let k = 0; k <= N; k++) { const b = inside('duo', k); if (b >= 1 && b < 23 && id !== 'pn') yaw[k] += id === 'wl' ? 0.95 : -0.55; }
  if (side[N] !== side[0]) console.error(`${id} 跳的次數不是雙數，頭尾接不起來`); plans[id] = { up, amp, side, yaw, tilt };
}
/** B 段第 k 拍跳多大：頭尾跟 A 段一樣是 1，主旋律進來開始變大，全開到 top，沒有大鼓時是 low */
function loudAmp(k: number, top: number, low: number) { const [c1, c2, c3, c4, c5] = cue(), N = BARS * 4; if (k < c1 || k >= N - 2) return 1; if (k >= c3 && k < c4) return low; return k < c2 ? mix(1.08, mix(1, top, 0.65), (k - c1) / (c2 - c1)) : mix(top, 1, ss(c5, N - 2, k)); }
let seed = 11; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), rr = (a: number, b: number) => a + (b - a) * rnd();
const gnd = (x: number, z: number) => { const p = at(x, 0, z); return L.height(p.x, p.z) - 0.02; };

export const P = {
  table: { x: 0, z: FZ + 0.92, w: 1.62, d: 0.50, h: 0.74 },
  uncle: { x: 0.0, z: FZ + 0.55, yaw: 0, up: 0.02 }, granny: { x: -3.00, z: FZ + 0.40, yaw: 0.30, seat: 0.24 }, hero: { x: -1.50, z: FZ + 2.05, yaw: 0.22 },
  wl: { x: 1.76, z: FZ + 2.10, yaw: -0.24 }, pn: { x: -2.80, z: FZ + 2.20, yaw: 0.36 }, wax: { x: 2.86, z: FZ + 1.55, yaw: -0.40 }, kite: { x: 3.42, y: 1.98, z: FZ + 0.95 },
  spk: [{ x: -1.27, z: FZ + 0.92 }, { x: 1.27, z: FZ + 0.92 }], cat: { x: 1.27, z: FZ + 0.96, yaw: -1.12 },
  key: 0.42, side: 0.86, dots: 0.85, beam: 0.30,
  cue: [5, 9, 21, 25, 31.5],   // B 段的音樂：主旋律進來、全開、收大鼓、大鼓回來、開始收尾（第幾小節）。可以用 JS='P.cue=[…]' 換
};

/** 跳的時候左右移多遠 */
const WAY = { wl: 0.05, pn: 0.05, wax: 0.06 };

// ---- 彩色的燈：加在遊戲原本的材質上 ----
const PAL = ['#ff5fa2', '#ffb347', '#37d6d0', '#9a7bff', '#ff7a4d', '#5fb7ff'].map((c) => new THREE.Color(c));
const partyU = { uPP: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4(0, -50, 0, 1)) }, uPC: { value: [0, 1, 2, 3, 4].map(() => V()) }, uBall: { value: V(0, -50, 0) }, uSpin: { value: 0 }, uDots: { value: 0 }, uSoft: { value: 0 }, uDC: { value: [0, 1, 2, 3].map(() => V()) } };
const PARTY = `uniform vec4 uPP[5]; uniform vec3 uPC[5]; uniform vec3 uBall; uniform float uSpin,uDots,uSoft; uniform vec3 uDC[4];
  vec3 party(vec3 p,vec3 n,float ch){ vec3 c=vec3(0.); for(int i=0;i<5;i++){ vec3 d=uPP[i].xyz-p; float l=length(d); c+=uPC[i]*pow(max(0.,1.-l/uPP[i].w),2.)*mix(.35,.55,ch)+uPC[i]*pow(max(0.,1.-l/uPP[i].w),2.)*mix(.65,.45,ch)*max(0.,dot(d/max(l,.01),n)); }
    c*=mix(1.-.62*smoothstep(1.85,2.5,p.y),1.,ch); { float g=dot(c,vec3(.36,.44,.20)), cool=clamp((max(c.g,c.b)-c.r)/max(g,.001),0.,1.); c=mix(c,g*vec3(1.16,.97,.84),uSoft*ch*(.18+.50*cool)); }
    vec3 q=p-uBall; float l=length(q); vec3 e=q/max(l,.01); float lat=asin(clamp(e.y,-1.,1.)), rows=lat*7.6, r=floor(rows), cols=max(16.,floor(cos((r+.5)/7.6)*3.+.5)*16.), lon=(atan(e.z,e.x)/6.2831853+.5)*cols+uSpin*cols/16.+mod(r,2.)*.5; float cc=floor(lon); vec2 f=vec2(fract(lon),fract(rows))-.5; f.x*=cos(lat)*6.2831853/cols*7.6;
    float s=smoothstep(.27,.15,length(f))*step(.34,fract(sin(mod(cc,cols/16.)*12.9+r*78.2)*437.5)); int k=int(4.*fract(sin(mod(cc,cols/16.)*7.7+r*31.3)*917.3)); vec3 dc=k==0?uDC[0]:k==1?uDC[1]:k==2?uDC[2]:uDC[3]; c+=dc*s*uDots*mix(1.,.16,ch)*(.25+.75*max(0.,dot(-e,n)))/(1.+l*l*.05); return c; }`;
function addParty(m: THREE.Material) {
  const was = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => { was(s, r); Object.assign(s.uniforms, partyU); const ch = s.fragmentShader.includes('float sl=dot(shade') ? '1.' : '0.'; s.fragmentShader = s.fragmentShader.replace('L.w*pow', 'L.w*(1.-.90*smoothstep(1.98,2.40,vWP.y))*pow').replace('float gAO; vec3 gGlow;', `float gAO; vec3 gGlow;\n${TFN}\n${PARTY}`).replace('gAO=1.; gGlow=vec3(0.);', `gAO=1.; gGlow=vec3(0.);\n${TILE}`).replace('vec3 outc=alb*light+gGlow', `light+=party(vWP,wn,${ch}); vec3 outc=alb*light+gGlow`); };
  m.customProgramCacheKey = () => key() + 'L6'; m.needsUpdate = true;
}

// ---- 手腳：給手或腳要碰到的位置，算出兩個關節的角度 ----
const mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), eu = new THREE.Euler(), one = V(1, 1, 1), qA = new THREE.Quaternion(), qB = new THREE.Quaternion();
/** end：手掌在前臂座標裡的位置；target：世界座標；q0：[上臂 x, z, 前臂 x, z] 平常的樣子；free：前臂 z 能不能動 */
function reach(n: Record<string, THREE.Object3D>, a: string, b: string, end: THREE.Vector3, target: THREE.Vector3, q0: number[], keep = 0.004) {
  n.body.updateWorldMatrix(true, false); const T = n.body.worldToLocal(target.clone()), J1 = n[a], J2 = n[b], e = V(), q = [...q0];
  const fk = (w: number[]) => { mA.compose(J1.position, qA.setFromEuler(eu.set(w[0], 0, w[1])), one); mB.compose(J2.position, qB.setFromEuler(eu.set(w[2], 0, w[3])), one); return e.copy(end).applyMatrix4(mB).applyMatrix4(mA).sub(T).clone(); };
  for (let it = 0; it < 14; it++) {
    const r0 = fk(q), J = q.map((_, i) => { const w = [...q]; w[i] += 1e-3; return fk(w).sub(r0).multiplyScalar(1000); });
    const A = q.map((_, i) => q.map((__, j) => J[i].dot(J[j]) + (i === j ? keep + 1e-4 : 0))), g = q.map((_, i) => -J[i].dot(r0) - keep * (q[i] - q0[i]));
    for (let i = 0; i < 4; i++) { const p = A[i][i]; for (let k = i + 1; k < 4; k++) { const f = A[k][i] / p; for (let j = i; j < 4; j++) A[k][j] -= f * A[i][j]; g[k] -= f * g[i]; } }
    const d = [0, 0, 0, 0]; for (let i = 3; i >= 0; i--) { let v = g[i]; for (let j = i + 1; j < 4; j++) v -= A[i][j] * d[j]; d[i] = v / A[i][i]; } for (let i = 0; i < 4; i++) q[i] += Math.max(-0.5, Math.min(0.5, d[i]));
  }
  J1.rotation.set(q[0], 0, q[1]); J2.rotation.set(q[2], 0, q[3]); return fk(q).length();
}
const PALM = (s: number) => V(0.028 * s, -0.165, 0.030);
const shopW = (x: number, y: number, z: number) => at(x, y, z);
/** 身體座標（肩膀、胸口）轉世界座標 */
const inBody = (n: Record<string, THREE.Object3D>, x: number, y: number, z: number) => { n.body.updateWorldMatrix(true, false); return n.body.localToWorld(V(x, y, z)); };
export const miss: Record<string, number> = {};

// ---- 道具 ----
const solid = (o: object = {}) => paint({ vertexColors: true, ao: true, line: 0.5, brush: 0.10, ...o });
/** B 段燈泡往暖黃偏、亮一點 */
const bulbU6 = { uWarm: { value: 0 } };
const glowMat = (c: THREE.ColorRepresentation, k = 1.6) => { const q = new THREE.Color(c); return new THREE.ShaderMaterial({ uniforms: { ...bulbU6, c: { value: V(q.r, q.g, q.b).multiplyScalar(k) } }, vertexShader: 'varying float vR; void main(){ vec3 n=normalize(normalMatrix*normal); vR=n.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 c; uniform float uWarm; varying float vR; void main(){ gl_FragColor=vec4(mix(c,vec3(1.95,.98,.26),.62*uWarm)*(1.+.10*uWarm)*(.62+.55*vR),0.); }' }); };
/** 燈泡、燈籠外面一圈柔柔的光 */
const halos: THREE.Mesh[] = [];
function halo(c: THREE.ColorRepresentation, r: number, a: number) { const q = new THREE.Color(c), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...ADD, uniforms: { ...bulbU6, c: { value: V(q.r, q.g, q.b) }, a: { value: a } }, vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*length(modelMatrix[0].xyz); p.z+=.06; gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform vec3 c; uniform float a,uWarm; varying vec2 q; void main(){ float d=max(0.,1.-length(q)); gl_FragColor=vec4(mix(c,vec3(1.,.62,.22),.62*uWarm),a*(1.+.60*uWarm)*d*d*d); }' })); m.scale.setScalar(r); m.renderOrder = 7; m.frustumCulled = false; halos.push(m); return m; }
interface Swing { o: THREE.Object3D; k: number; ph: number } const swings: Swing[] = [];
/** 一串燈泡：兩端固定、中間垂下來 */
function bulbs(a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number, off = 0) {
  const p: THREE.Vector3[] = []; for (let i = 0; i <= 40; i++) { const k = i / 40; p.push(V().lerpVectors(a, b, k).add(V(0, -sag * 4 * k * (1 - k), 0))); } const c = new THREE.CatmullRomCurve3(p); scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, 60, 0.009, 5), new THREE.MeshBasicMaterial({ color: '#2a2430' })));
  const col = ['#ffd27a', '#ff6b5e', '#ffe9b8', '#63d3c6', '#ffb14a', '#ff7fb0', '#8fb6ff'];
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, q = c.getPointAt(k), g = new THREE.Group(), cc = col[(i * 3 + off) % col.length]; g.position.copy(q); const cap = new Batch().add(new THREE.CylinderGeometry(0.018, 0.022, 0.045, 10), '#2f2b33', new THREE.Matrix4().makeTranslation(0, -0.022, 0)).mesh(solid({ line: 0.2 })), m = new THREE.Mesh(new THREE.SphereGeometry(0.040, 18, 14).scale(1, 1.18, 1), glowMat(cc, 1.9)); m.position.y = -0.082; const h = halo(cc, 0.20, 0.55); h.position.y = -0.082; g.add(cap, m, h); scene.add(g); swings.push({ o: g, k: 0.05, ph: i * 0.9 + off }); }
}
/** 紙燈籠：沒有字 */
function lantern(x: number, y: number, z: number, c: string, s: number, i: number) {
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(0.15, 40, 26), p = geo.attributes.position; for (let j = 0; j < p.count; j++) { const v = V().fromBufferAttribute(p, j), a = Math.atan2(v.z, v.x), k = 1 - 0.035 * Math.pow(Math.abs(Math.sin(a * 8)), 0.5); p.setXYZ(j, v.x * k, v.y * 0.86, v.z * k); } geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...bulbU6, c: { value: new THREE.Color(c) } }, vertexShader: 'varying vec3 vN,vP; void main(){ vN=normalize(normalMatrix*normal); vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 c; uniform float uWarm; varying vec3 vN,vP; void main(){ float rib=.80+.20*smoothstep(.0,.35,abs(sin(atan(vP.z,vP.x)*8.))), y=vP.y/.13; float core=smoothstep(-1.1,.2,-abs(y+.1))*(.55+.75*vN.z); gl_FragColor=vec4((c*(.55+.55*core)+vec3(1.,.62,.25)*core*core*.62)*rib*(1.+.28*uWarm),.35); }' }));
  const cap = new Batch(); for (const q of [1, -1]) cap.add(new THREE.CylinderGeometry(0.060, 0.060, 0.030, 20), '#c79a3e', new THREE.Matrix4().makeTranslation(0, q * 0.132, 0)); cap.add(new THREE.CylinderGeometry(0.004, 0.004, 0.18, 5), '#3a2c24', new THREE.Matrix4().makeTranslation(0, 0.235, 0)); for (let j = 0; j < 7; j++) cap.add(new THREE.CylinderGeometry(0.006, 0.004, 0.13, 5), c, new THREE.Matrix4().makeTranslation(Math.cos(j) * 0.022 * (j ? 1 : 0), -0.21, Math.sin(j) * 0.022 * (j ? 1 : 0)));
  const piv = new THREE.Group(); piv.position.copy(at(x, y + 0.32, z)); g.position.y = -0.32; g.add(body, cap.mesh(solid({ line: 0.3 })), halo(c, 0.42, 0.42)); piv.add(g); piv.scale.setScalar(s); scene.add(piv); swings.push({ o: piv, k: 0.07, ph: i * 1.7 });
}
/** 喇叭：木箱、兩個圓，圓跟著大鼓鼓一下 */
const cones: { m: THREE.Object3D; cap: THREE.Object3D; z: number }[] = [], SH = 0.90;
function speaker(x: number, z: number, trim: string) {
  const g = new THREE.Group(), b = new Batch(), W = 0.62, D = 0.46, wood = '#5a3326'; b.box(0, SH / 2, 0, W, SH, D, wood, [0, 0, 0], (p) => 0.78 + 0.22 * ss(-SH / 2, SH / 2, p.y)); b.box(0, SH / 2, D / 2 + 0.004, W - 0.07, SH - 0.07, 0.012, '#26212b');
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(sx * (W / 2 - 0.022), SH / 2 + sy * (SH / 2 - 0.022), D / 2 - 0.002, 0.056, 0.056, 0.036, '#c9b27c'); g.add(b.mesh(solid({ line: 0.8 })));
  for (const [y, r] of [[0.33, 0.205], [0.70, 0.105]]) { const ring = new Batch().add(new THREE.TorusGeometry(r, 0.020, 12, 44), trim).mesh(solid({ extraFrag: 'gGlow=diffuseColor.rgb*.55;' })); ring.position.set(0, y, D / 2 + 0.014); g.add(ring); const c = new Batch().add(new THREE.LatheGeometry([[0.001, 0.030], [r * 0.18, 0.028], [r * 0.29, 0.012], [r * 0.30, 0.004], [r * 0.42, 0.004], [r * 0.43, 0.007], [r * 0.82, 0.020], [r * 0.90, 0.034], [r * 0.98, 0.016]].map(([a, h]) => new THREE.Vector2(a, h)), 40).rotateX(Math.PI / 2), '#4a4454', undefined, (p) => 0.55 + 0.45 * Math.min(1, Math.hypot(p.x, p.y) / r)).mesh(solid({ side: THREE.DoubleSide })); const cap = new Batch().add(new THREE.TorusGeometry(r * 0.36, r * 0.062, 10, 40).scale(1, 1, 0.5), '#17131c').mesh(solid({})); cap.position.z = 0.012; c.add(cap); c.position.set(0, y, D / 2 + 0.012); g.add(c); cones.push({ m: c, cap, z: D / 2 + 0.012 }); }
  g.position.copy(at(x, gnd(x, z), z)); g.rotation.y = 0.05; scene.add(g); return g;
}
/** 唱盤：盤子會轉 */
const plates: THREE.Object3D[] = [];
function deck(g: THREE.Group, x: number, y: number, z: number, label: string, flip: number) {
  const b = new Batch(); b.box(x, y + 0.020, z, 0.42, 0.040, 0.36, '#d9d2c4'); b.add(new THREE.CylinderGeometry(0.020, 0.024, 0.040, 16), '#8a8494', new THREE.Matrix4().makeTranslation(x + 0.165 * flip, y + 0.055, z - 0.12)); b.add(new THREE.CylinderGeometry(0.0065, 0.0065, 0.22, 8), '#bcb6c4', new THREE.Matrix4().compose(V(x + 0.130 * flip, y + 0.074, z - 0.020), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0.36 * flip)), one)); b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 14), '#e2513f', new THREE.Matrix4().makeTranslation(x - 0.170 * flip, y + 0.046, z + 0.14)); g.add(b.mesh(solid()));
  const p = new Batch().add(new THREE.CylinderGeometry(0.150, 0.150, 0.014, 56), '#1d1a22').add(new THREE.CylinderGeometry(0.054, 0.054, 0.016, 32), label); for (const r of [0.075, 0.098, 0.122]) p.add(new THREE.TorusGeometry(r, 0.0016, 5, 60).rotateX(Math.PI / 2), '#5b5566', new THREE.Matrix4().makeTranslation(0, 0.008, 0)); p.box(0.030, 0.010, 0, 0.026, 0.004, 0.012, '#fff4dc'); p.add(new THREE.CircleGeometry(0.146, 10, 0, 0.42).rotateX(-Math.PI / 2), '#4b4558', new THREE.Matrix4().makeTranslation(0, 0.0078, 0)); const m = p.mesh(solid({ line: 0.3 })); m.position.set(x, y + 0.050, z); g.add(m); plates.push(m);
}
/** 紅色塑膠椅：有靠背、扶手，坐著的人兩側看得到 */
function chair(h: number, w: number, c: string, c2: string) {
  const g = new THREE.Group(), b = new Batch(), H = 0.46, W = w * 1.08; g.add(stool(h, w, c, c2)); const sh = new THREE.Shape(), q = W / 2, rd = 0.09; sh.moveTo(-q, 0); sh.lineTo(q, 0); sh.lineTo(q, H - rd); sh.quadraticCurveTo(q, H, q - rd, H); sh.lineTo(-q + rd, H); sh.quadraticCurveTo(-q, H, -q, H - rd); sh.lineTo(-q, 0);
  for (let i = -2; i <= 2; i++) { const x = i * W * 0.175, a = W * 0.045, o = new THREE.Path(); o.moveTo(x - a, 0.09); o.lineTo(x + a, 0.09); o.lineTo(x + a, H - 0.10); o.quadraticCurveTo(x, H - 0.07, x - a, H - 0.10); o.lineTo(x - a, 0.09); sh.holes.push(o); }
  b.add(new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: true, bevelSize: 0.007, bevelThickness: 0.007, bevelSegments: 3, curveSegments: 8 }), c, new THREE.Matrix4().compose(V(0, h - 0.01, -w / 2 + 0.01), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.14, 0, 0)), V(1, 1, 1)));
  for (const s of [-1, 1]) { const x = s * (W / 2 - 0.004); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x, h + 0.20, -w / 2 - 0.02), V(x * 1.04, h + 0.195, -w * 0.10), V(x * 1.05, h + 0.185, w * 0.26), V(x * 1.03, h + 0.13, w * 0.42), V(x * 0.98, h - 0.01, w * 0.44)]), 30, 0.019, 10), c2); }
  g.add(b.mesh(paint({ vertexColors: true, ao: true, line: 0.5, brush: 0.1, side: THREE.DoubleSide }))); return g;
}
const leds: { m: THREE.Mesh; i: number; ch: number }[] = []; let fader: THREE.Object3D;
let tableG: THREE.Group;
/** 櫃檯上每個位置的表面高度（櫃檯自己的座標，從桌腳算起） */
function surf(x: number, z: number, fz: number) {
  const h = P.table.h; if (Math.abs(x) > P.table.w / 2 + 0.03 || Math.abs(z) > P.table.d / 2 + 0.025) return -9; let y = h + 0.0025;
  for (const c of [-0.345, 0.345]) { if (Math.abs(x - c) < 0.21 && Math.abs(z) < 0.18) y = h + 0.040; if (Math.hypot(x - c, z) < 0.150) y = h + 0.058; }
  if (Math.abs(x) < 0.125 && Math.abs(z) < 0.18) y = h + 0.070; if (Math.abs(x - 0.07) < 0.020 && Math.abs(z - fz) < 0.013) y = h + 0.093; for (const kx of [-0.09, -0.03, 0.03, 0.09]) for (const kz of [-0.10, -0.045]) if (Math.hypot(x - kx, z - kz) < 0.015) y = h + 0.092; return y;
}
/** 手離檯面最近的地方有多遠（負的＝穿進去） */
function gap(o: THREE.Object3D, fz: number) { o.updateWorldMatrix(true, false); tableG.updateWorldMatrix(true, false); const m = tableG.matrixWorld.clone().invert().multiply(o.matrixWorld), p = (o as THREE.Mesh).geometry.attributes.position, v = V(); let g = 9; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); const y = surf(v.x, v.z, fz); if (y > 0) g = Math.min(g, v.y - y); } return g; }
function table() {
  const q = P.table, g = new THREE.Group(), b = new Batch(), w = q.w, d = q.d, h = q.h; b.box(0, h - 0.02, 0, w + 0.06, 0.045, d + 0.05, '#a86b3c'); for (const s of [-1, 1]) { b.box(s * (w / 2 - 0.03), h / 2 - 0.02, d / 2 - 0.03, 0.06, h - 0.04, 0.06, '#7d4a2b'); b.box(s * (w / 2 - 0.03), h / 2 - 0.02, -d / 2 + 0.03, 0.06, h - 0.04, 0.06, '#7d4a2b'); b.box(s * (w / 2 - 0.02), h / 2, 0, 0.02, h - 0.10, d - 0.08, '#8d5633'); }
  for (let i = 0; i < 9; i++) b.box(-w / 2 + (i + 0.5) * w / 9, h / 2, d / 2 - 0.035, w / 9 - 0.008, h - 0.08, 0.02, i % 2 ? '#94593a' : '#8a5033'); g.add(b.mesh(solid({ line: 0.9, brush: 0.18 })));
  deck(g, -0.345, h, 0.0, '#ff8a4a', 1); deck(g, 0.345, h, 0.0, '#45c7bd', -1);
  { const m = new Batch(); m.box(0, h + 0.035, 0, 0.25, 0.070, 0.36, '#2d2834'); for (const x of [-0.09, -0.03, 0.03, 0.09]) for (const z of [-0.10, -0.045]) m.add(new THREE.CylinderGeometry(0.013, 0.015, 0.022, 14), z < -0.08 ? '#f0e6d0' : '#e7a93f', new THREE.Matrix4().makeTranslation(x, h + 0.081, z)); for (const x of [-0.07, 0, 0.07]) m.box(x, h + 0.0715, 0.055, 0.008, 0.003, 0.11, '#0f0d12'); g.add(m.mesh(solid())); const f = new Batch().box(0, 0, 0, 0.036, 0.022, 0.022, '#f5efe0').mesh(solid({ line: 0.3 })); f.position.set(0.07, h + 0.082, 0.02); g.add(f); fader = f;
    for (let ch = 0; ch < 2; ch++) for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.030, 0.011), glowMat(i < 4 ? '#5fe08a' : i < 6 ? '#ffc94d' : '#ff6b5e', 1.5)); l.position.set(-0.11 + ch * 0.04 + 0.09, 0.010 + h + i * 0.0085, 0.1815); l.visible = false; g.add(l); leds.push({ m: l, i, ch }); } }
  // 糖果罐：看得出是柑仔店的櫃檯
  for (const [x, z, cs] of [[-0.735, 0.10, ['#ff6b5e', '#ffd27a', '#ff9ec2']], [0.735, 0.10, ['#63d3c6', '#ffe08a', '#b79bff']], [0.735, -0.12, ['#ff9b54', '#fff0c9', '#ff6b5e']]] as [number, number, string[]][]) { const j = new Batch(); for (let i = 0; i < 46; i++) { const a = rr(0, TAU), r = 0.050 * Math.sqrt(rnd()); j.add(new THREE.SphereGeometry(0.0155, 10, 8), cs[i % 3], new THREE.Matrix4().makeTranslation(x + Math.cos(a) * r, h + 0.022 + 0.095 * (i / 46), z + Math.sin(a) * r)); } j.add(new THREE.CylinderGeometry(0.050, 0.050, 0.030, 28), '#d9503f', new THREE.Matrix4().makeTranslation(x, h + 0.176, z)); g.add(j.mesh(solid({ line: 0.3 }))); const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.070, 0.070, 0.155, 32, 1, true), new THREE.ShaderMaterial({ ...KEEP, side: THREE.DoubleSide, vertexShader: 'varying vec3 n; void main(){ n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 n; void main(){ float f=pow(1.-abs(n.z),2.), s=smoothstep(.90,.97,dot(n,normalize(vec3(-.55,.0,.8)))); gl_FragColor=vec4(vec3(.85,.93,1.),.10+.45*f+.5*s); }' })); gl.position.set(x, h + 0.082, z); gl.renderOrder = 4; g.add(gl); }
  // 前面的布條
  const c = document.createElement('canvas'); c.width = 1536; c.height = 480; const k = c.getContext('2d')!, gr = k.createLinearGradient(0, 0, 1536, 0); gr.addColorStop(0, '#d8437f'); gr.addColorStop(0.5, '#e8683f'); gr.addColorStop(1, '#7a52c9'); k.fillStyle = gr; k.fillRect(0, 0, 1536, 480); k.strokeStyle = '#ffe6b0'; k.lineWidth = 12; k.strokeRect(26, 26, 1484, 428); k.font = '272px Huninn'; k.textAlign = 'center'; k.textBaseline = 'middle'; for (const [c0, o] of [['#5b1f3f66', 8], ['#fff6df', 0]] as [string, number][]) { k.fillStyle = c0; if (part.ny) { k.font = '152px HuninnNY'; k.fillText('2027 跨年晚會', 884 + o, 244 + o); } else if (part.hz) { k.font = '196px HuninnNY'; k.fillText('2027 跨年晚會', 768 + o, 246 + o); } else [...'雨停晚會'].forEach((t, i) => k.fillText(t, 258 + i * 340 + o, 244 + o)); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const pg = new THREE.PlaneGeometry(1.56, 0.488, 60, 8), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i); pp.setZ(i, 0.010 * Math.sin(x * 13) * (0.25 - y) + 0.004); } pg.computeVertexNormals(); const cloth = new THREE.Mesh(pg, paint({ map: t, side: THREE.DoubleSide, brush: 0.06, line: 0.35, extraFrag: 'gGlow=diffuseColor.rgb*.22;' })); cloth.position.set(0, 0.395, d / 2 + 0.028); cloth.receiveShadow = true; g.add(cloth);
  g.position.copy(at(q.x, gnd(q.x, q.z), q.z)); g.rotation.y = 0.05; scene.add(g); tableG = g; return g;
}
/** 鏡球 */
let ball: THREE.Mesh; const BALL = { x: 0, y: 1.97, z: FZ + 1.16, r: 0.18 };
function mirrorBall() {
  ball = new THREE.Mesh(new THREE.SphereGeometry(BALL.r, 48, 32), new THREE.ShaderMaterial({ uniforms: { uSpin: partyU.uSpin, uDC: partyU.uDC }, vertexShader: 'varying vec3 vP,vW,vN; void main(){ vP=normalize(position); vN=normalize(mat3(modelMatrix)*normal); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: /* glsl */`varying vec3 vP,vW,vN; uniform float uSpin; uniform vec3 uDC[4]; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
    void main(){ float lat=asin(vP.y), rows=lat*5.8, r=floor(rows), cols=max(16.,floor(cos((r+.5)/5.8)*2.3+.5)*16.), lon=(atan(vP.z,vP.x)/6.2831853+.5)*cols+uSpin*cols/16., c=floor(lon); vec2 f=abs(vec2(fract(lon),fract(rows))-.5); float edge=smoothstep(.50,.42,max(f.x,f.y)), k=h(vec2(mod(c,cols/16.),r)); vec3 V0=normalize(cameraPosition-vW), rf=reflect(-V0,normalize(vN+.35*(vec3(k,h(vec2(k,3.)),h(vec2(k,7.)))-.5)));
      vec3 e=mix(vec3(.10,.12,.24),vec3(.62,.68,.86),smoothstep(-.3,.9,rf.y)); int j=int(4.*fract(k*7.3)); vec3 dc=j==0?uDC[0]:j==1?uDC[1]:j==2?uDC[2]:uDC[3]; e+=dc*smoothstep(.35,.9,k)*.75+vec3(1.,.95,.85)*smoothstep(.93,.985,dot(rf,normalize(vec3(-.3,.6,.7))))*1.3; gl_FragColor=vec4(e*edge+vec3(.05,.05,.09)*(1.-edge),.4); }` }));
  ball.position.copy(at(BALL.x, BALL.y, BALL.z)); scene.add(ball); const h = halo('#cfd8ff', 0.46, 0.30); h.position.copy(ball.position); scene.add(h);
  const rod = new Batch().add(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 6), '#2a2430', new THREE.Matrix4().makeTranslation(0, 0.25, 0)).add(new THREE.CylinderGeometry(0.030, 0.036, 0.04, 16), '#8a8494', new THREE.Matrix4().makeTranslation(0, 0.18, 0)).mesh(solid({ line: 0.2 })); rod.position.copy(ball.position); scene.add(rod);
}
/** 一道柔柔的光 */
interface Beam { m: THREE.Mesh; from: THREE.Vector3; to: THREE.Vector3; sw: THREE.Vector3; n: number; ph: number; c: number; a: number; w: number } const beams: Beam[] = [];
function beam(from: THREE.Vector3, to: THREE.Vector3, sw: THREE.Vector3, n: number, ph: number, c: number, a = 1, w = 0.75, order = 6) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: { p0: { value: V() }, p1: { value: V() }, w: { value: w }, c: { value: V() } }, vertexShader: 'uniform vec3 p0,p1; uniform float w; varying vec2 q; void main(){ q=vec2(position.x*2.,position.y+.5); vec3 p=mix(p0,p1,q.y), s=normalize(cross(p1-p0,cameraPosition-p)); p+=s*q.x*mix(.05,w,q.y); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'uniform vec3 c; varying vec2 q; void main(){ float x=1.-abs(q.x); gl_FragColor=vec4(c,x*x*(3.-2.*x)*pow(1.-q.y,1.35)*smoothstep(0.,.03,q.y)); }' }));
  m.frustumCulled = false; m.renderOrder = order; scene.add(m); beams.push({ m, from, to, sw, n, ph, c, a, w });
}
/** 耳機：a 頭多寬、b 頂多高、y 耳朵高度 */
function phones(a: number, b: number, y: number, z: number, c: string, r: number) {
  const h = new Batch(), arc = Array.from({ length: 25 }, (_, i) => { const t = Math.PI * i / 24; return V(Math.cos(t) * a, y + Math.sin(t) * b, z); }); h.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 48, r * 0.24, 10), '#2f2b36'); for (const s of [-1, 1]) { h.add(new THREE.CylinderGeometry(r, r * 1.08, r * 0.62, 32).rotateZ(Math.PI / 2), c, new THREE.Matrix4().makeTranslation(s * (a + r * 0.12), y, z)); h.add(new THREE.CylinderGeometry(r * 0.62, r * 0.62, r * 0.70, 28).rotateZ(Math.PI / 2), '#fff0d2', new THREE.Matrix4().makeTranslation(s * (a + r * 0.12), y, z)); } return h.mesh(paint({ vertexColors: true, ao: true, kind: 'char', line: 0.5, brush: 0.08 }));
}
/** 風吹仔的尾巴 */
let tailM: THREE.Mesh; const tailP = Array.from({ length: 12 }, () => V());

/** 腳下的影子：跳越高越淡越小 */
const blobs: { m: THREE.Mesh; o: () => THREE.Object3D; w: number }[] = [];
function blob(o: () => THREE.Object3D, w: number) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...KEEP, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, uniforms: { a: { value: 0.6 } }, vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float a; varying vec2 q; void main(){ float d=max(0.,1.-dot(q,q)); gl_FragColor=vec4(.07,.04,.13,a*smoothstep(0.,.75,d)); }' })); m.renderOrder = 3; scene.add(m); hideInMirror.push(m); blobs.push({ m, o, w }); }

// ---- 跳舞 ----
const BLINKS = [7.3, 15.6, 22.4, 30.7];
/** 正式版每段眨眼的時間不同（頭尾 6 拍不眨） */
const eyes = (off = 0) => { if (part !== PARTS['']) { let q = (off + 3) * 7919 + part.girl.charCodeAt(4) * 31 + part.ev.length * 101 + part.ev[0][1] * 17; for (let t = 6; t < BARS * 4 - 6;) { if (B > t && B < t + 0.28) return true; q = (q * 48271) % 2147483647; t += 5 + 9 * (q / 2147483647); } return false; } const t = ((B + off) % 32 + 32) % 32; return BLINKS.some((b) => t > b && t < b + 0.28); };
/** 鞋底最低點離地多遠 */
function sole(o: THREE.Object3D) { o.updateWorldMatrix(true, false); const v = V(), p = (o as THREE.Mesh).geometry.attributes.position; let y = 9; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); y = Math.min(y, v.y - L.height(v.x, v.z)); } return y; }
/** 兩隻腳：lift 是鞋底離地多高（0＝踩在地上），wide 是兩腳張開多少 */
function legs(n: Record<string, THREE.Object3D>, root: THREE.Object3D, wide: number, foot: number, lift: [number, number], out: [number, number]) {
  root.updateWorldMatrix(true, false); for (const [k, s, i] of [['L', 1, 0], ['R', -1, 1]] as const) { const t = root.localToWorld(V(s * wide + out[i], -foot + lift[i], 0.02 + lift[i] * 0.6)); for (let j = 0; j < 5; j++) { reach(n, 'leg' + k, 'shin' + k, V(0, foot, 0), t, [-0.12, 0.05 * s, 0.24, 0], 0.0006); n['shin' + k].rotation.x = Math.max(0, n['shin' + k].rotation.x); const e = sole(n['shin' + k + '_m']) - lift[i] + 0.002; miss['foot' + k] = e; if (Math.abs(e) < 0.001) break; t.y -= e; } }
}
const fxStep = (k: number) => { const X = part.fx, N = BARS * 4, T0 = X === 'C' ? 66 : 120; if (k < 0) return X === 'C' ? 1 : k === -1 ? 0 : 0.6; if (X === 'E') return k >= 125 ? 0 : mix(mix(1.3, 1, ss(16, 88, k)), 0.3, ss(108, 113, k)); return k === N - 1 ? 0 : k >= T0 ? 0.10 + 0.5 * ss(N - 9, N - 2, k) : X === 'C' ? mix(1, 1.3, ss(0, 60, k)) : 1.3; };
/** 女孩抬腳多高：B 段大一點，安靜那 4 小節小一點 */
const girlAmp = (k: number) => part.fx ? fxStep(k) : part === PARTS.P2 && k >= 124 ? (k === 127 ? 0 : 0.6) : part.ny ? (k < 19 ? 0.10 + 0.5 * ss(4, 18, k) : k < 20 || k >= 53 ? 0 : 1.3) : !part.loud ? 1 : loudAmp(k, 1.45, 0.35);
/** 貓最低的地方離喇叭上面多遠（回傳要往上抬多少） */
function lowCat(n: Record<string, THREE.Object3D>, top: number) { n.body.updateWorldMatrix(true, true); const v = V(); let y = 9; for (const k of ['body_m', 'head_m', 'legFL', 'legFR', 'legBL', 'legBR']) { const m = n[k] as THREE.Mesh, p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (k.startsWith('leg') && v.z > P_SPK_FRONT()) continue; y = Math.min(y, v.y); } } return top - y; }
const P_SPK_FRONT = () => at(0, 0, P.spk[1].z + 0.23).z;
/** 風吹仔飛出去：fly 飛到屋頂前面再回來、loop 翻一個筋斗 */
function kiteGo(b: number) {
  const f = ev('kiteFly', 1, b), l = ev('kiteLoop', 1, b), o = { x: 0, y: 0, z: 0, r: 0 }; if (f.b) { const p = ss(0, 1, f.b / f.n), k = Math.sin(Math.PI * p); o.x = -2.55 * (1 - Math.cos(TAU * p)); o.y = 0.86 * k + 0.10 * Math.sin(TAU * p * 3) * k; o.z = 0.75 * k; o.r = 0.42 * Math.sin(TAU * p); }
  if (l.b) { const a = TAU * ss(0, 1, l.b / l.n), R = 0.40; o.x -= R * Math.sin(a) + 0.62 * Math.sin(a / 2) ** 2; o.y += R * (1 - Math.cos(a)); o.z += 0.35 * Math.sin(a / 2); o.r -= a; } return o;
}
function people() {
  const { hero, uncle, granny, cat, wl, pn, wax, kite } = cast, y0 = (o: THREE.Object3D) => (o.userData.y6 ??= o.position.y);
  { // 女孩：A 兩手輪流往上舉；B 胸前拍手
    const n = hero.rig.n, q = P.hero, w = steps(), A = w.A, s = alt(), d = dip() * M, tw = ev('girlSpin', 1), gr = ev('girlGran', 3), wv = ev('girlWave', 1.5), sway = osc(4), way = 1 - 0.75 * w.S; let turnY = 0; if (tw.k) { const i = Math.floor(tw.b), f = tw.b - i; turnY = TAU * (i + ss(0.05, 0.95, f)) / tw.n; }
    put(hero, q.x, gnd(q.x, q.z), q.z, q.yaw + turnY - 0.80 * gr.k); n.body.position.y = 0.30 - 0.050 * d - 0.012; n.body.position.x = 0.045 * osc(2, Math.PI / 2) * way; rot(n.body, [0.05 + 0.05 * d, (0.20 * s * A + 0.06 * s * (1 - A)) * way, -0.05 * s * way - 0.10 * sway * w.W - 0.05 * osc(8) * w.S]);
    const st = Math.sin(Math.PI * B), lh = 0.070 * girlAmp(Math.floor(B + 1e-6)), lf: [number, number] = [lh * Math.pow(Math.max(0, -st), 1.3), lh * Math.pow(Math.max(0, st), 1.3)]; legs(n, hero.rig.root, 0.095, -0.150, lf, [0.03, -0.03]);
    const c = clap(), up = (k: number) => 0.5 + 0.5 * k * s; for (const [k, sg] of [['L', 1], ['R', -1]] as const) { const u = up(sg), a = V(sg * (0.30 + 0.08 * u), 0.20 + 0.32 * u + 0.02 * d, 0.16 - 0.06 * u), b = V(sg * (HERO.x + HERO.wide * (1 - c)), HERO.y - 0.03 * (1 - c), HERO.z), ro = TAU * B / 2 + (sg > 0 ? 0 : Math.PI), t = a.multiplyScalar(A).add(b.multiplyScalar(w.K));
      if (w.R) t.add(V(sg * HERO.rx, HERO.ry + 0.065 * Math.sin(ro), HERO.rz + 0.045 * Math.cos(ro)).multiplyScalar(w.R)); if (w.W) t.add(V(sg * 0.22 + 0.09 * sway, 0.52 + 0.03 * d, 0.10).multiplyScalar(w.W)); if (w.S) t.add(V(sg * (0.05 + 0.01 * osc(4)), 0.225 + 0.01 * osc(8), 0.225).multiplyScalar(w.S));
      if (tw.k) t.lerp(V(sg * 0.38, 0.40, 0.02), tw.k); if (wv.k) t.lerp(sg < 0 ? V(-0.27 + 0.075 * osc(1), 0.56, 0.12) : V(0.20, 0.17, 0.13), wv.k);
      miss['hero' + k] = reach(n, 'arm' + k, 'fore' + k, PALM(sg), inBody(n, t.x, t.y, t.z), [-0.7, 0.5 * sg, -0.9, 0]); }
    rot(n.head, [-0.04 + 0.11 * d - 0.30 * UPK, -0.10 * s * A - 0.30 * gr.k + 0.10 * wv.k, 0.085 * osc(2, Math.PI / 2) * way + 0.06 * osc(8) * w.S + 0.07 * sway * w.W]); face(n, CH > 0.9 && !(part.fx === 'E' && B > 100 && B < 124) ? 'eyesHappy' : eyes() ? 'eyesShut' : UPK > 0.5 || A + w.W > 0.5 || wv.k > 0.5 ? 'eyes' : 'eyesHappy', part.ny && B > 16 && B < 19.8 || part.fx && UPK > 0.5 && B > BARS * 4 - 4 || part === PARTS.P2 && UPK > 0.5 ? 'mouthOh' : w.S > 0.5 && part.fx !== 'E' ? 'mouthSoft' : 'mouthOpen'); const sw = osc(2, Math.PI / 2 - 0.7), v = dip(0.22, 1); rot(n.hairL, [0.05 * v, 0, 0.10 * sw + 0.05 * v]); rot(n.hairR, [0.05 * v, 0, 0.10 * sw - 0.05 * v]); rot(n.hairB, [-0.10 * v, 0, 0.06 * sw]); rot(n.ahoge, [0.22 * dip(0.3, 1) - 0.1, 0, 0.18 * sw]); if (n.coat) { n.coat.scale.set(1 + 0.05 * v, 1, 1 + 0.05 * v); rot(n.coat, [0, 0, 0.04 * sw]); } }
  { // 阿伯：右手搓唱片、左手推音量，跟著點頭。手的位置直接對到唱盤和混音器
    const n = uncle.rig.n, q = P.uncle, d = dip() * M, s = osc(4) * Math.min(1.3, M), hi = ev('uncleUp'), ph = ev('unclePhone'); put(uncle, q.x, STEP + q.up, q.z, q.yaw); n.body.position.y = 0.555 - 0.022 * d; n.body.position.x = 0.02 * osc(4, 0.6); rot(n.body, [0.15 + 0.03 * d, 0.05 * s, 0.02 * osc(4, 0.6)]); rot(n.legL, [-0.10, 0, 0.03]); rot(n.legR, [-0.10, 0, -0.03]); rot(n.shinL, [0.16]); rot(n.shinR, [0.16]);
    const T = P.table, top = gnd(T.x, T.z) + T.h, sc = Math.sin(TAU * B + 0.4) * ss(0.2, 0.7, osc(16, 0.8)) * (1 - QT), fz = -0.018 * osc(16); fader.position.z = fz;   // 右手搓唱片、左手慢慢推
    for (const [k, sg, x, y, z, qx] of [['R', -1, T.x - 0.295 + 0.022 * sc, 0.070, T.z - 0.085 + 0.012 * sc, -0.15], ['L', 1, T.x + 0.085, 0.100, T.z + fz - 0.045, 0]] as [string, number, number, number, number, number][]) { const t = shopW(x, top + y, z); for (let i = 0; i < 4; i++) { miss['uncle' + k] = reach(n, 'arm' + k, 'fore' + k, PALM(sg), t, [-0.7, qx, -0.6, 0], 0.0015); const e = gap(n['hand' + k], fz) - 0.001; miss['gap' + k] = e + 0.001; if (Math.abs(e) < 0.0006) break; t.y -= e; }
      const go = k === 'L' ? hi : ph; if (go.k) { t.lerp(k === 'L' ? inBody(n, 0.36, 0.50 + 0.07 * dip(0.5, 1), 0.17) : inBody(n, -0.415, 0.560, 0.13), go.k); reach(n, 'arm' + k, 'fore' + k, PALM(sg), t, k === 'L' ? [-1.6, 0.6, -0.5, 0] : [-1.3, -0.7, -1.2, 0], 0.0015); miss['gap' + k] = 0.001; } }   // 離開檯面：先算好貼著檯面的位置，再慢慢移過去
    rot(n.head, [0.10 + 0.17 * d * (1 - 0.6 * UPK) - 0.10 * hi.k - 0.26 * UPK, 0.14 * osc(8, 0.5), 0.05 * osc(4, 0.6) + 0.13 * ph.k]); face(n, ph.k > 0.5 ? 'eyesShut' : 'eyesHappy', hi.k > 0.5 || stepA(5) > 0.5 ? 'mouthOpen' : 'mouthSoft'); }
  { // 阿嬤：坐著，點頭、第 2、4 拍拍手
    const n = granny.rig.n, q = P.granny, d = dip() * M, c = clap() * (1 - QT) * (1 - UPK), wv = ev('granWave'), gr = ev('girlGran', 3), sw4 = osc(4); put(granny, q.x, STEP, q.z, q.yaw); n.body.position.y = q.seat + 0.09 - 0.006 * d; rot(n.body, [0.06 + 0.02 * d, 0, 0.045 * sw4 * (1 + 0.9 * wv.k)]); rot(n.legL, [-1.30, 0.20, 0.03]); rot(n.legR, [-1.30, -0.20, -0.03]); rot(n.shinL, [1.22]); rot(n.shinR, [1.22]);
    for (const [k, sg] of [['L', 1], ['R', -1]] as const) miss['gran' + k] = reach(n, 'arm' + k, 'fore' + k, PALM(sg), inBody(n, ...V(sg * (CLAP.x + CLAP.wide * (1 - c)), CLAP.y - 0.030 * (1 - c), CLAP.z - 0.030 * (1 - c)).lerp(V(sg * 0.115, 0.165, 0.250), Math.max(QT, UPK)).lerp(V(sg * 0.29 - 0.05 * sw4, 0.475 + 0.02 * d, 0.13), wv.k).toArray()), [-1.0, 0.10 * sg, -0.7, 0]);
    rot(n.head, [0.06 + 0.11 * d - 0.24 * UPK, 0.10 + 0.08 * osc(8) + 0.32 * gr.k, 0.07 * sw4]); face(n, 'eyesHappy', 'mouthOpen'); }
  { // 貓：趴在喇叭上，戴耳機，頭跟尾巴打拍子
    const n = cat.rig.n, q = P.cat, d = dip() * M, ro = ev('catRoll', 3), lk = ev('catLook'); put(cat, q.x, gnd(q.x, q.z) + SH + 0.004, q.z, q.yaw); n.body.position.y = 0.105 + 0.004 * dip(0.05); rot(n.body, [0, 0, 0.03]); (n.torso ?? n.body_m)?.scale.set(1.03, 1 - 0.02 * d, 1); for (const k of ['legFL', 'legFR']) rot(n[k], [-1.35]); for (const k of ['legBL', 'legBR']) rot(n[k], [1.25]);
    rot(n.head, [0.10 + 0.10 * d - 0.26 * UPK, 0.62 + 0.05 * osc(8) - 0.12 * UPK, 0.05 + 0.05 * osc(4)]); n.head.position.y = y0(n.head) - 0.035 - 0.010 * d; face(n, (lk.k > 0.5 || UPK > 0.5) && !eyes(30) ? 'eyes' : ro.k > 0.5 || stepA(9) > 0.5 ? 'eyesHappy' : 'eyesShut', ''); rot(n.earL, [0, 0, 0.12]); rot(n.earR, [0, 0, -0.12]); rot(n.tail0, [0.10, -0.75, 0]); for (let i = 1; i < 6; i++) rot(n[`tail${i}`], [0.10 + 0.02 * i, -0.22 + 0.20 * osc(2, -i * 0.45) * (i / 5) * Math.min(1.2, M), 0]);
    if (lk.k) { const y = part.fx === 'E' ? 0.38 + 0.03 * osc(4) : 0.45 * osc(16); n.head.rotation.x += (-0.16 - 0.10 * d) * lk.k; n.head.rotation.y += (y - 0.10) * lk.k; n.head.position.y += 0.028 * lk.k; for (const [f, sg] of [['earL', 1], ['earR', -1]] as const) n[f].rotation.z += sg * (0.14 * Math.pow(Math.max(0, osc(2)), 6) - 0.10) * lk.k; }   // 醒來看看左右、耳朵動一下
    if (ro.k) {   // 翻身：側躺露出肚子，前腳跟著拍子撥；再翻回來
      const r = ro.k, pad = 0.22 * osc(2); rot(n.body, [0, 0, 0.03 + 1.72 * r]); rot(n.legFL, [mix(-1.35, -0.75 + pad, r), 0, 0.10 * r]); rot(n.legFR, [mix(-1.35, -0.75 - pad, r), 0, -0.10 * r]); rot(n.legBL, [mix(1.25, 0.55 - 0.5 * pad, r)]); rot(n.legBR, [mix(1.25, 0.55 + 0.5 * pad, r)]);
      n.head.rotation.set(mix(n.head.rotation.x, 0.72 + 0.06 * d, r), mix(n.head.rotation.y, 0.10, r), mix(n.head.rotation.z, -0.95 + 0.06 * osc(4), r)); n.body.position.y += lowCat(n, gnd(q.x, q.z) + SH + 0.004) * ss(0, 0.15, r); } }
  /** 島獸：落地一定在拍子上、最高點在兩拍中間。every＝每拍跳；even／odd＝兩拍跳一次，落在雙數拍／單數拍，中間那拍原地彈一下 */
  const beast = (a: typeof wl, q: { x: number; z: number; yaw: number }, o: { how: 'every' | 'even' | 'odd'; h: number; sq: number; tilt: number; turn: number; dx: number; arm: number; off: number; look: 'eyes' | 'eyesHappy' }) => {
    const n = a.rig.n, every = o.how === 'every', id = a === wl ? 'wl' : a === pn ? 'pn' : 'wax', pl = plans[id], N = BARS * 4, fl = Math.min(N - 1, Math.floor(B + 1e-6)), nb = part.fx ? Math.round(B) - 1 : (Math.round(B) + N - 1) % N, f = B - fl, air = pl.up[fl], j = air ? hop() * pl.amp[fl] : 0, land = Math.pow(0.5 + 0.5 * Math.cos(TAU * B), 3) * (pl.up[nb] ? 0.4 + 0.6 * pl.amp[nb] : 0.55 * Math.min(1, M)), up = Math.min(1, j * 1.3), g = gnd(q.x, q.z);
    const go = every ? (1 - Math.cos(Math.PI * f)) / 2 : ss(0, 1, f), side = mix(pl.side[fl], pl.side[fl + 1], go), yaw = mix(pl.yaw[fl], pl.yaw[fl + 1], ss(0, 1, f)), tilt = o.tilt * mix(pl.tilt[fl], pl.tilt[fl + 1], go), big = id === 'wax' ? ev('waxBig', 0.01) : OFF, low = big.k ? (0.17 + 0.012 * Math.sin(TAU * B * 4)) * ss(0, 1.5, big.b) * (1 - ss(1.86, 2.10, big.b)) : 0;   // 只有在空中才換邊、轉身，腳不會在地上滑；low：大跳之前先蹲低
    put(a, q.x + o.dx * side, g + o.h * j + 0.09 * Math.max(0, Math.sin(tilt) - Math.sin(o.tilt)) * Math.abs(side), q.z, q.yaw + o.turn * side + yaw); n.body.position.y = y0(n.body); rot(n.body, [0.03 - 0.20 * UPK, 0, -tilt * side * (part.ny ? 0.7 + 0.3 * Math.min(1, M) : 1)]); const k = 1 - o.sq * land + 0.05 * up - low; n.body.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
    for (const f of ['footL', 'footR']) if (n[f]) { n[f].position.y = y0(n[f]) - 0.012 * up; n[f].rotation.x = 0.45 * up; } for (const [f, sg] of [['armL', 1], ['armR', -1]] as const) if (n[f]) n[f].rotation.z = sg * (o.arm + 0.65 * up + (0.95 + (part.fx === 'E' ? 0.28 * ss(110, 113, B) * Math.sin(TAU * B) : 0)) * CH * (1 - 0.5 * up) + 0.22 * sg * side); if (n.crown) rot(n.crown, [0.10 * dip(0.25, 1) - 0.05, 0, 0.14 * osc(every ? 2 : 4, every ? Math.PI / 2 - 0.8 : 0)]); if (n.crowndry) n.crowndry.visible = false; if (n.drop) n.drop.visible = false; face(n, eyes(o.off) ? 'eyesShut' : o.look, 'mouthOpen'); };
  beast(wl, P.wl, { how: 'every', h: 0.115, sq: 0.13, tilt: 0.09, turn: 0.16, dx: WAY.wl, arm: 0.35, off: 12, look: 'eyes' }); beast(pn, P.pn, { how: 'even', h: 0.130, sq: 0.10, tilt: 0.12, turn: 0.22, dx: WAY.pn, arm: 0.45, off: 4, look: 'eyesHappy' }); beast(wax, P.wax, { how: 'odd', h: 0.155, sq: 0.13, tilt: 0.10, turn: 0.20, dx: WAY.wax, arm: 0.40, off: 21, look: 'eyes' });
  { // 風吹仔：飄在空中搖
    const flying = part.ev.some(([w]) => w.startsWith('kite')), q = P.kite, r = kite.root, fo = kiteGo(B), x = q.x + 0.10 * osc(4) + fo.x, y = q.y + 0.045 * (1 - 2 * dip(0, 1)) + 0.05 * osc(8, 1) + fo.y; r.visible = true; r.position.copy(at(x, y, q.z + fo.z)); r.rotation.set(-0.05, -0.28 + 0.10 * osc(8), 0.17 * osc(4, 0.5) + fo.r); r.scale.setScalar(0.86); r.updateWorldMatrix(true, false); const a = r.localToWorld(V(0, -0.54, -0.02)); tailP.forEach((p, i) => { const k = i / 11; p.copy(a).add(V(k * 0.24 + 0.17 * k * Math.sin(TAU * B / 4 - k * 4.2), -0.86 * k, 0.05 * Math.sin(TAU * B / 4 - k * 3))); if (flying) { const o = kiteGo(B - k * 0.9), h = 0.46; p.x += o.x - fo.x + h * (Math.sin(o.r) - Math.sin(fo.r)); p.y += o.y - fo.y - h * (Math.cos(o.r) - Math.cos(fo.r)); p.z += o.z - fo.z; } });
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailP.map((p) => p.clone())), 40, 0.008, 5); const n = g.attributes.position.count, c = new Float32Array(n * 4).fill(1); for (let i = 0; i < n; i++) c.set([0.55, 0.10, 0.08, 1], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); tailM.geometry.dispose(); tailM.geometry = g; cast.tail.bows.forEach((b, i) => { b.visible = true; b.position.copy(tailP[2 + i * 2]); b.rotation.set(0, -0.2, 0.30 * Math.sin(TAU * B / 4 - i)); b.scale.setScalar(1.25); }); }
}

const SKY6 = { ...MOODS.night, sun: '#4a5ca4', shade: '#262e62', haze: '#2a3566', sky: '#3a4a86', dir: [-0.35, 0.86, 0.38], storm: 0.22, night: 1, sat: 1.08, exp: 0.98, hazeAmt: 1.0, cloud: 0 } as typeof MOODS.night;
export function setup(view: number[], bars = 8, SS = 2, which = '', W = 1920, H = 1080) {
  if (!PARTS[which]) throw new Error('沒有這一段：' + which); part = PARTS[PART = which]; BARS = part.ny ? 14 : part.fx === 'C' ? 22 : which ? 32 : bars; if (part.ny) { const { spk, ...q } = NYP; Object.assign(P, q); P.spk.splice(0, 2, ...spk); } partyU.uSoft.value = which ? 1 : 0; for (const id of ['wl', 'pn', 'wax'] as const) plan(id); (window as any).__freeze = true; MOODS.lofi6 = SKY6; setMood('lofi6'); setCam(view); S.flash = S.swirl = S.eyes = 0; S.rain = 0;
  for (const o of [cast.tail.mesh, cast.paper, cast.sheet, cast.mound, cast.fx.group, cast.water.group, cast.umb.root]) o.visible = false;
  // 遊戲裡的小卡片：凳子收掉，水果箱往店裡退（跟第五集一樣）
  const Z0 = new THREE.Matrix4().makeScale(0, 0, 0), MOVE: [number, number, number[] | null][] = [[-11.95, -2.72, null], [-12.55, -2.45, null], [-7.35, -2.75, [-7.35, 0.10, -2.94]], [-8.15, -2.85, [-8.15, 0.10, -2.92]], [-6.85, -3.0, [-6.62, 0.10, -3.26]]];
  scene.traverse((o) => { const m = o as THREE.InstancedMesh; if (!m.isInstancedMesh) return; const q = new THREE.Matrix4(), p = V(); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, q); p.setFromMatrixPosition(q); const w = MOVE.find(([x, z]) => Math.abs(p.x - x) < 0.01 && Math.abs(p.z - z) < 0.01); if (w) { m.setMatrixAt(i, w[2] ? q.setPosition(w[2][0], w[2][1], w[2][2]) : Z0); m.instanceMatrix.needsUpdate = true; } } });
  scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh) return; m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox!.getSize(V()); if ((q.x > 40 && q.y < 6 && q.y > 3 && q.z < 4 && !m.frustumCulled) || (Math.abs(m.position.x - L.SHED.x) < 0.01 && Math.abs(m.position.z - L.SHED.z) < 0.01)) m.visible = false; });
  for (let i = 0; i < 5; i++) windU.uPush.value[i].set(0, 0, 0, 0); for (const f of windU.uFeet.value) f.set(0, -99, 0, 0); windU.uShow.value = 0; windU.uShelter.value.set(0, 0, 0, 0);
  cast.sky.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (m?.uniforms?.uTime) m.uniforms.uTime = { value: 40 }; });
  scene.add(shop); let wall: THREE.Texture | null = null; scene.traverse((o) => { const m = ((o as THREE.Mesh).material as THREE.MeshLambertMaterial)?.map; if (m && (m.image as HTMLImageElement)?.width === 1406) wall = m; }); P5.cat.dark = 0.55; if (wall) glows(wall); else console.error('找不到店面貼圖');
  shop.add(lampAt(-0.1, 1.18, FZ - 0.45, 0.2, 0.8)); const st = chair(P.granny.seat, 0.54, '#e0392c', '#c42e24'); st.position.set(P.granny.x, STEP, P.granny.z - 0.02); st.rotation.y = P.granny.yaw; shop.add(st);
  table(); speaker(P.spk[0].x, P.spk[0].z, '#ff6fa8'); speaker(P.spk[1].x, P.spk[1].z, '#45d6cc'); mirrorBall();
  ['#e8452f', '#ff9a3c', '#f2c230'].forEach((c, i) => { lantern(-3.05 + i * 0.56, 1.86, FZ + 0.62, c, 1, i); lantern(2.98 - i * 0.56, 1.86, FZ + 0.62, c, 1, i + 3); });
  if (part.ny) nyBuild();
  bulbs(at(-4.7, 2.62, FZ + 1.9), at(-0.02, 3.20, FZ + 1.2), 0.34, 12, 0); bulbs(at(0.02, 3.20, FZ + 1.2), at(4.7, 2.62, FZ + 1.9), 0.34, 12, 2); bulbs(at(-4.6, 3.72, FZ + 0.6), at(4.6, 3.72, FZ + 0.6), 0.36, 19, 4);
  cast.uncle.rig.n.head.add(phones(0.328, 0.330, 0.165, 0.0, '#f2662f', 0.092)); cast.cat.rig.n.head.add(phones(0.238, 0.245, 0.115, 0.045, '#2fb6ad', 0.076));
  for (const k of ['L', 'R']) { const b = new Batch(); b.add(new THREE.SphereGeometry(0.093, 32, 22).scale(0.98, 0.90, 0.98), '#7a4c58', undefined, (p) => 0.86 + 0.14 * Math.min(1, Math.max(0, p.y / 0.09 + 0.6))); const m = b.mesh(paint({ vertexColors: true, ao: true, kind: 'char', line: 0.4, brush: 0.08 })); m.position.set(0, -0.004, -0.012); cast.granny.rig.n['shin' + k].add(m); }
  blob(() => cast.hero.rig.root, 0.38); blob(() => cast.wl.rig.root, 0.50); blob(() => cast.pn.rig.root, 0.38); blob(() => cast.wax.rig.root, 0.40);
  tailM = new THREE.Mesh(new THREE.BufferGeometry(), solid({ line: 0.2 })); tailM.frustumCulled = false; scene.add(tailM);
  beam(at(-3.4, 3.3, FZ - 0.2), at(-0.6, 0.1, FZ + 2.6), V(0.9, 0, 0.3), 32, 0, 0, 1, 0.70); beam(at(3.4, 3.3, FZ - 0.2), at(0.6, 0.1, FZ + 2.6), V(-0.9, 0, 0.3), 32, 0, 1, 1, 0.70);
  for (const [x, i] of [[-3.0, 0], [-1.2, 1], [1.2, 2], [3.0, 3]]) beam(at(x, 1.5, -FZ - 1.2), at(x * 1.9, 8.2, -FZ - 1.6), V(x > 0 ? -1.5 : 1.5, 0, 0), 32, i * 0.8, i, 1.5, 0.9, 0);
  wet(); wetU.uRing.value = 0; wetU.uFar.value = 1; wetU.uPud.value = part.ny || part.hz ? 0.065 : 0; hideInMirror.push(wetM, ...beams.slice(0, 2).map((b) => b.m)); scene.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g?.getAttribute?.('aM')) hideInMirror.push(o); });
  const done = new Set<THREE.Material>(); scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (!m || done.has(m) || !(m as THREE.MeshLambertMaterial).isMeshLambertMaterial) return; done.add(m); addParty(m); });
  R.setPixelRatio(SS); R.setSize(W, H, false); post.size(W * SS, H * SS); cam.aspect = W / H; if (W < H) { cam.fov = 52; mirSize(1080, 1920); } cam.updateProjectionMatrix(); if (part.hz) mirSize(1920, 1080); if (HZ[which]) { camera(0); cam.updateMatrixWorld(true); nyBuild(HZ[which]); }
  scene.traverse((o) => { const l = o as THREE.DirectionalLight; if (l.isDirectionalLight) { l.shadow.mapSize.set(4096, 4096); l.shadow.map?.dispose(); l.shadow.map = null; Object.assign(l.shadow.camera, { left: -10, right: 10, top: 9, bottom: -8 }); l.shadow.camera.updateProjectionMatrix(); l.shadow.radius = 4; } });
}
/** 腳落地的漣漪：最近兩拍各看一次誰落地。只跟第幾拍有關，不記狀態，分兩半錄也一樣 */
function ripples() {
  const h = wetU.uHit.value, k0 = Math.floor(B + 1e-6); for (let i = 0; i < 8; i++) h[i].set(0, 0, 9, 0); let i = 0;
  for (const k of [k0, k0 - 1]) { const N = BARS * 4, q = part.fx ? k : (k + N) % N, was = part.fx ? k - 1 : (k - 1 + N) % N, age = (B - k) * 0.5, odd = q & 1, add = (x: number, z: number, w: number) => { const p = at(x, 0, z); h[i++].set(p.x, p.z, age, w); };
    add(P.hero.x + (odd ? -0.125 : 0.125), P.hero.z + 0.03, 0.55 * Math.min(1.2, girlAmp(was))); for (const [id, w] of [['wl', 0.85], ['wax', 1], ['pn', 0.9]] as const) { const pl = plans[id]; if (pl.up[was]) add(P[id].x + WAY[id] * pl.side[q], P[id].z, w * Math.min(1.25, pl.amp[was])); } }
}
/** 顏色慢慢輪：一圈 32 小節走完六色；短的試看在鄰色之間來回，頭尾才接得起來 */
const hue = (i: number, out: THREE.Vector3, k: number) => { const n = PAL.length, x = ((i + (BARS >= 32 || part.ny || part.fx ? part.lap ? part.lap * n * B / (BARS * 4) : 1.5 * Math.sin(TAU * B / (BARS * 4)) : 0.9 * Math.sin(TAU * B / 32))) % n + n) % n, a = PAL[Math.floor(x)], b = PAL[(Math.floor(x) + 1) % n], f = ss(0.25, 0.75, x % 1); return out.set(mix(a.r, b.r, f), mix(a.g, b.g, f), mix(a.b, b.b, f)).multiplyScalar(k); };
export function tick(f: number, draw = true) {
  const N = frames(); B = ((f % N) + N) % N / BEAT; REAL = B; const u = B / (BARS * 4), t = part.ny ? B / 128 * 20 * Math.PI : u * 20 * Math.PI * Math.max(1, Math.round(BARS / 32)); S.t = t; windU.uTime.value = t; windU.uBreeze.value = 0.10; windU.uGust.value.set(-99, 1, 0, 0);
  mood(); const pt = partyU; bulbU6.uWarm.value = WARM;
  // 位置、顏色、亮度：都是一圈整數次
  const slow = 0.94 + 0.06 * osc(16), set = (i: number, x: number, y: number, z: number, w: number) => { const p = at(x, y, z); pt.uPP.value[i].set(p.x, p.y, p.z, w); };
  set(0, 0, 1.75, FZ + 1.75, 3.4); pt.uPC.value[0].set(1.0, 0.70, 0.42).multiplyScalar(1.15 * P.side * slow * (1 + 0.30 * WARM)); set(1, -3.1 + 0.4 * osc(32), 2.1, FZ + 2.7, 5.2); hue(0, pt.uPC.value[1], 1.55 * P.side); set(2, 3.1 - 0.4 * osc(32), 2.1, FZ + 2.7, 5.2); hue(2, pt.uPC.value[2], 1.55 * P.side); set(3, 0.2, 2.5, FZ + 5.2, 9.0); pt.uPC.value[3].set(1.0, 0.86, 0.74).multiplyScalar(P.key * (1 + 0.10 * WARM)); set(4, 0, 3.6, FZ + 0.9, 5.0); hue(3, pt.uPC.value[4], 0.95 * P.side);
  pt.uBall.value.copy(at(BALL.x, BALL.y, BALL.z)); pt.uSpin.value = B / fit(32); pt.uDots.value = P.dots; for (let i = 0; i < 4; i++) hue(i * 1.5, pt.uDC.value[i], 1.6);
  for (const b of beams) { const k = Math.sin(TAU * B / fit(b.n) + b.ph), q = (b.m.material as THREE.ShaderMaterial).uniforms; q.p0.value.copy(b.from); q.p1.value.copy(b.to).addScaledVector(b.sw, k * (1 + 0.35 * GO)); const c = hue(b.c * 1.5, q.c.value, P.beam * b.a); if (GO) { const l = 0.3 * c.x + 0.5 * c.y + 0.2 * c.z, g = 1 + 0.9 * GO; c.set(Math.max(0, mix(l, c.x, 1 + 0.5 * GO)) * g, Math.max(0, mix(l, c.y, 1 + 0.5 * GO)) * g, Math.max(0, mix(l, c.z, 1 + 0.5 * GO)) * g); } }   // 晚會全開：光束顏色濃一點、擺得開一點
  if (part.ny && B > 53) B = 53 + 0.5 * (1 - Math.exp(-(REAL - 53) * 1.6)) + 0.02 * Math.sin((REAL - 53) * 1.5);   // 最後停在開心的姿勢，留一點呼吸
  if (part.fx === 'E' && B > 125) B = 125 + 0.5 * (1 - Math.exp(-(REAL - 125) * 1.6)) + 0.02 * Math.sin((REAL - 125) * 1.5);
  people(); ripples(); B = REAL; for (const b of blobs) { const p = b.o().position, g = L.height(p.x, p.z), h = Math.max(0, p.y - g); b.m.position.set(p.x, g + 0.016, p.z + 0.05); b.m.scale.set(b.w * (1 - h * 1.1), 1, b.w * 0.80 * (1 - h * 1.1)); (b.m.material as THREE.ShaderMaterial).uniforms.a.value = 0.86 * (1 - h * 3.6); }
  for (const s of swings) s.o.rotation.set(0, 0, s.k * osc(8, s.ph)); for (const c of cones) { const k = dip(0, 3) * (1 - 0.85 * QT) * (M > 1 ? M : 1); c.m.position.z = c.z + 0.012 * k; c.cap.scale.setScalar(1 + 0.16 * k); } plates.forEach((p, i) => { p.rotation.y = -TAU * B / 4 * (i ? 1 : 1); });
  const lv = (ch: number) => 3.2 + 2.6 * dip(0, 1.1) * (1 - 0.8 * QT) + 0.7 * osc(4, ch * 2) + 0.8 * WARM - 1.0 * QT; for (const l of leds) l.m.visible = l.i < lv(l.ch);
  camera(0); applyMood(0); cast.sign.rotation.x = 0.012 * osc(16); cast.sky.position.x = Math.min(0, cam.position.x + 12);
  glowU.uLamp.value = 0.95; glowU.uGlass.value = 0.62; bulbU.value = 0.9; wetU.uWetK.value = 1; const lp = lightU.uLamps.value, a = at(-0.1, 1.05, FZ - 0.40), b = at(-2.45, 1.62, FZ + 1.0), c = at(2.45, 1.62, FZ + 1.0); lp[0].set(a.x, a.y, a.z, 0.9); lp[1].set(b.x, b.y, b.z, 0.34 * (1 + 0.35 * WARM)); lp[2].set(c.x, c.y, c.z, 0.34 * (1 + 0.35 * WARM)); lp[3].set(0, -50, 0, 0);
  post.comp.uniforms.fade.value.w = 0; const m2 = part.ny || HZ[PART] ? nyTick(B / 2, pt.uPC.value) : null; if (draw) { if (m2) m2(true); mirror(); if (m2) m2(false); render(look, 0); }
}
/** 量動作：手離檯面、腳離地各幾公尺（tools/lofi6/measure.mjs 用） */
export function measure() {
  const o: Record<string, number> = { gapR: miss.gapR, gapL: miss.gapL }, v = V(), low = (r: THREE.Object3D, only?: string[]) => { let y = 9; r.updateWorldMatrix(true, true); r.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh || !m.visible || (only && !only.some((k) => cast.hero.rig.n[k] === m || cast.hero.rig.n[k] === m.parent))) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); y = Math.min(y, v.y - L.height(v.x, v.z)); } }); return y; };
  for (const [k, a] of [['旺來仔', cast.wl], ['土豆仔', cast.pn], ['蓮霧仔', cast.wax]] as const) o[k] = low(a.rig.root); o.女孩左腳 = low(cast.hero.rig.root, ['shinL']); o.女孩右腳 = low(cast.hero.rig.root, ['shinR']);
  // 阿嬤兩手離多遠（身體座標的左右方向；負的＝疊在一起）
  const n = cast.granny.rig.n, inv = n.body.matrixWorld.clone().invert(), inner = (h: THREE.Object3D, s: number) => { let x = 9; h.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh || !m.visible) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) x = Math.min(x, s * v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv).x); }); return x; };
  cast.granny.rig.root.updateWorldMatrix(true, true); inv.copy(n.body.matrixWorld).invert(); o.阿嬤兩手 = inner(n.foreL, 1) + inner(n.foreR, -1);
  const m = cast.hero.rig.n; cast.hero.rig.root.updateWorldMatrix(true, true); inv.copy(m.body.matrixWorld).invert(); o.女孩兩手 = inner(m.foreL, 1) + inner(m.foreR, -1);
  o.拍手 = ev('girlSpin', 1).k || ev('girlWave').k ? 0 : steps().K; o.安靜 = QT; o.阿嬤舉手 = ev('granWave').k; o.貓離喇叭 = -lowCat(cast.cat.rig.n, gnd(P.cat.x, P.cat.z) + SH);
  const kp = cast.kite.root.position.clone().project(cam); o.風吹仔左右 = Math.abs(kp.x); o.風吹仔上下 = kp.y; return o;
}
export type { Rot };
