// 土豆仔：一二三木頭人。風來牠縮進土裡（快靠近），風停牠探頭盯著看（不能動）；被看到就鑽土換一次洞
// 加入以後：會挖洞
import * as L from '../land';
import * as A from '../rig';
import { windU, gustAt, smooth as ss } from '../wind';
import { S, cast, el, once } from '../state';
import { bubble, hint, say, talking } from '../ui';
import { dist, heel, trail, turn, walk } from '../actors';
import { sfx } from '../sound';
import { wang } from './wanglai';
import { cuddle, cuddleWord, nuzzle } from '../cuddle';

export const HOLES = [[1.9, 8.7], [5.2, 8.65], [8.4, 12.6], [4.7, 12.6], [9.7, 10.6]];
const GUSTS = [2.1, 1.6, 2.4, 1.4];
export const nut = {
  pal: false, hush: false, touch: false, // 摸到過一次了； 是朋友了、正在玩木頭人
  caught: 0, seen: 0, up: 0, dive: 0,   // 被看到幾次、正在被盯多久、探出頭多少、鑽土還有幾秒
  dazed: 9, go: false, happy: 0,        // 被看到時主角愣住、旺來仔可以喊「走！」了
};
let hole = 0, gustI = 0, dig = 0; const earEl = el('ear');

/** 在土裡鑽一段路：沿著 pts 走，sec 秒；step 每一格回報走到哪（0–1） */
let task: { pts: [number, number][]; sec: number; t: number; step: (k: number) => void } | null = null;
export const job = (pts: [number, number][], sec: number, step: (k: number) => void) => { task = { pts, sec, t: 0, step }; };
function tunnel(dt: number) {
  const { pn, fx } = cast, a = task!; a.t += dt; const k = Math.min(1, a.t / a.sec), L_ = a.pts.slice(1).map((p, i) => Math.hypot(p[0] - a.pts[i][0], p[1] - a.pts[i][1])), sum = L_.reduce((p, q) => p + q, 0) || 1; let d = ss(0.08, 0.95, k) * sum, i = 0; while (i < L_.length - 1 && d > L_[i]) d -= L_[i++];
  const q = Math.min(1, d / (L_[i] || 1)), [x0, z0] = a.pts[i], [x1, z1] = a.pts[i + 1]; pn.p.x = x0 + (x1 - x0) * q; pn.p.z = z0 + (z1 - z0) * q; nut.up += ((k > 0.93 ? 1 : -0.2) - nut.up) * Math.min(1, dt * 11); if ((dig += dt * 3) > 0.3) { dig = 0; fx.puff(pn.p, 4, 0.13, 1); sfx.step(); }
  a.step(k); if (k >= 1) { task = null; nut.happy = 1.4; }
}

export function resetPeanut() { task = null; Object.assign(nut, { pal: false, hush: false, touch: false, caught: 0, seen: 0, dive: 0, happy: 0 }); hole = 0; cast.pn.p.set(HOLES[0][0], 0, HOLES[0][1]); }
export function joinPeanut(x: number, z: number) { nut.pal = true; nut.hush = false; S.told.hush = true; cast.pn.p.set(x, 0, z); }
/** 木頭人的風：一陣長一陣短，抓不準 */
export const nutGust = () => GUSTS[gustI++ % 4];
/** 離主角最接近 want 公尺的洞 */
const pickHole = (want: number, not: number) => { let b = 0, bd = 99; HOLES.forEach(([x, z], k) => { const e = Math.abs(Math.hypot(x - cast.hero.p.x, z - cast.hero.p.z) - want); if (k !== not && e < bd) { bd = e; b = k; } }); return b; };

export function peanut(dt: number) {
  const { hero: h, pn, fx, mound } = cast, g = windU.uGust.value; nut.go = S.t > g.x - 0.05 && S.t < g.x + g.y - 0.55;
  const pd = dist(pn.p, h.p), gn = gustAt(pn.p.x, pn.p.z, S.t, false); let ps = 0; nut.happy = Math.max(0, nut.happy - dt * 0.6);
  if (!nut.pal) play(dt, pd);
  else if (task) tunnel(dt);
  else {
    const pop = cuddle.who === 'pn' && cuddle.t < 0.55; nut.up += ((pop ? -0.25 : 1) - nut.up) * Math.min(1, dt * (pop ? 14 : 9));
    if (cuddle.who === 'pn') { if (pop && cuddle.t + dt >= 0.55) { const s = pn.p.x < h.p.x ? -1 : 1; if (walk(h.p.x + s * 0.8, h.p.z + 0.48)) pn.p.set(h.p.x + s * 0.8, pn.p.y, h.p.z + 0.48); fx.puff(pn.p, 7, 0.11, 1); sfx.step(); } if (!pop) { nuzzle(pn, dt); nut.happy = 1; } } else
    if (S.flyT < 1.19) { trail(pn, 0.19, 0.14, -0.92, 0.12, 0.35, 0.95, dt); nut.happy = 1; } else if (!S.busy || S.step === 'finale') ps = heel(pn, -0.2, S.carry ? 2.5 : 1.25, 0.45, [0.5, 0.9], dt);
  }
  const g0 = L.height(pn.p.x, pn.p.z); const deep = !nut.pal || !!task || nut.up < 0.98; if (!(nut.pal && S.flyT < 1.19)) pn.p.y = !deep ? pn.p.y + (g0 - pn.p.y) * Math.min(1, dt * 12) : g0 - 0.80 * (1 - nut.up) - 0.10;
  if (!nut.pal && pd < 9) turn(pn, Math.atan2(h.p.x - pn.p.x, h.p.z - pn.p.z + 3.2), dt * 5);
  pn.rig.root.position.copy(pn.p); pn.rig.root.rotation.y = pn.yaw; A.beast(pn.rig, dt, S.t, { fear: S.step === 'finale' ? 0.6 : nut.pal ? 0 : nut.dive > 0 ? 0.5 : 0.15, happy: S.step === 'finale' ? 0 : Math.min(1, nut.happy), walk: ps / 3, wind: gn });
  pn.rig.root.visible = nut.pal || !!S.told.hush; mound.visible = (!nut.pal && !!S.told.hush) || !!task; if (mound.visible) mound.position.set(pn.p.x, g0, pn.p.z);
  ears(pd);
}

function play(dt: number, pd: number) {
  const { hero: h, pn, fx } = cast, moving = Math.hypot(h.v.x, h.v.z) > 0.55;
  const can = (S.step === 'cross' || S.step === 'free') && (S.told.hush || S.stepT > 1.7) && S.air <= 0 && !(h.p.x < 0.95 && h.p.z > 9.4) && h.p.x > -0.6 && h.p.z > 2.6;
  if (can && !S.busy && !nut.hush && pd < 7) {
    nut.hush = true; nut.seen = 0; S.gustNext = 1.4;
    if (once('hush')) { hole = pickHole(5.4, -1); pn.p.set(HOLES[hole][0], 0, HOLES[hole][1]); nut.up = 0; hint(''); fx.puff(pn.p, 7, 0.09, 0.9); say([['', '（土裡有東西在偷看你……是土豆仔！）']], () => { hint('木頭人：牠探頭就停住，風來再靠近，摸到就贏', 9); S.gustNext = 0.5; }); }
  }
  if (nut.hush && (!can || pd > 9)) nut.hush = false;
  if (nut.dive > 0) {                                                                     // 在土裡鑽過去：看得到土一路拱過去
    nut.dive -= dt; const [hx, hz] = HOLES[hole], d = Math.hypot(hx - pn.p.x, hz - pn.p.z);
    if (d <= 0.05 && pd < 2.6 && moving) nut.dive = Math.max(nut.dive, 0.2);              // 主角還在旁邊跑，牠就不出來
    if (d > 0.05) { nut.dive = Math.max(nut.dive, 0.35); if (nut.up < 0.2) { const v = Math.min(d, 4.6 * dt); pn.p.x += (hx - pn.p.x) / d * v; pn.p.z += (hz - pn.p.z) / d * v; if ((dig += v) > 0.3) { dig = 0; fx.puff(pn.p, 3, 0.11, 0.9); sfx.step(); } } }
  }
  const up = nut.dive > 0 ? -0.25 : nut.hush ? (nut.go ? 0.1 : 1) : ss(2.2, 4.2, pd); nut.up += (up - nut.up) * Math.min(1, dt * (up > nut.up ? 6.5 : 13));
  if (!nut.hush || S.busy) return;
  nut.seen = nut.dive <= 0 && nut.up > 0.85 && !nut.go && moving ? nut.seen + dt : Math.max(0, nut.seen - dt * 2);
  if (nut.dive <= 0 && pd < 1.3 && !nut.touch) {                                            // 第一次摸到：牠玩開了，鑽去遠一點的洞再來一次
    nut.touch = true; nut.happy = 1.2; nut.seen = 0; hole = pickHole(5.6, hole); nut.dive = 1.1; nut.dazed = 9; S.gustNext = 1.7; sfx.heart(0); fx.puff(pn.p, 8, 0.10, 1); hint('摸到了！牠還想玩，再抓一次', 5);
  } else if (nut.dive <= 0 && pd < 1.3) {
    nut.pal = true; nut.hush = false; nut.happy = 1.6; sfx.join(); fx.puff(pn.p, 10, 0.10, 1); hint('');
    say([['土豆仔', '……土、土豆！']], () => { hint('水圳上的橋斷了：到圳邊撐傘，等風來', 7); S.gustNext = Math.max(S.gustNext, 2); });
  } else if (nut.seen > 0.45) {                                                           // 只換一次洞：試玩時一直換，拖了十幾秒
    nut.caught++; nut.seen = 0; sfx.scare(); fx.puff(pn.p, 7, 0.11, 0.9); const run = nut.caught === 1; if (run) hole = pickHole(4.2, hole);
    nut.dive = run ? 1.3 : 1.9; nut.dazed = nut.dive - 0.6; nut.up = Math.min(nut.up, 0.8); S.gustNext = run ? 0.9 : 0.6; hint(run ? '你動了！牠鑽到旁邊去，風來再靠近一次' : '又被看到了！不過牠懶得跑了', 5);
  }
}

/** 土豆仔「盯——」、旺來仔「呼～」：同一個泡泡，誰在演就貼誰 */
function ears(pd: number) {
  const word = talking() ? '' : nut.hush ? (nut.dive > 0.45 ? (nut.happy > 0.3 ? '嘻！' : '！') : nut.up > 0.6 && nut.dive <= 0 && !nut.go ? (pd < 2.6 ? '盯……？' : '盯——') : '')
    : wang.roll === 2 ? '旺～～～' : wang.roll === 3 ? '暈……' : wang.roll === 1 && wang.rollT < 1.2 ? '旺來！' : S.step === 'calm' && wang.raw > 0.3 ? (wang.cover > 0.5 ? '呼～' : '嗚嗚……') : cuddleWord('pn');
  const a = nut.hush || cuddle.who === 'pn' ? cast.pn : cast.wl; bubble(earEl, word, a.p.x, L.height(a.p.x, a.p.z) + (a === cast.pn ? 1.25 : 1.45), a.p.z);
  if (word) earEl.classList.toggle('hot', nut.hush && ((nut.dive > 0 && nut.happy < 0.1) || nut.seen > 0.08));
}
