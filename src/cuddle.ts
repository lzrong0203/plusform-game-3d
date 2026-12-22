// 站著不動的時候，夥伴會輪流過來撒嬌：旺來仔蹭過來、土豆仔從旁邊的土裡冒出來、蓮霧仔噴一小口水、風吹仔繞一圈
import { calling } from './call';
import { S, cast, type Actor } from './state';
import { talking } from './ui';
import { move, turn } from './actors';
import { sfx } from './sound';
import { wang } from './beasts/wanglai';
import { nut } from './beasts/peanut';
import { wax } from './beasts/wax';
import { kite } from './beasts/kite';

type Who = '' | 'wl' | 'pn' | 'wax' | 'kite';
export const cuddle = { who: '' as Who, t: 0 };
const WORD: Record<string, string> = { wl: '旺來～', pn: '土豆！', wax: '噗～', kite: '呼～～' }, LONG = 2.6; let idle = 0, turnI = 0, wait = 4.5;
/** 這一隻現在該說什麼 */
export const cuddleWord = (w: Who) => (cuddle.who === w && cuddle.t > 0.7 ? WORD[w] : '');
export function resetCuddle() { cuddle.who = ''; idle = 0; wait = 4.5; }

export function cuddleTick(dt: number) {
  const h = cast.hero, still = Math.hypot(h.v.x, h.v.z) < 0.1 && S.air <= 0 && S.flyT > 1.5 && S.open < 0.3 && !talking() && !S.busy && !nut.hush && !S.carry && !wax.job && !calling.on && !wang.roll && S.step !== 'finale' && S.step !== 'joined';
  if (!still) { idle = 0; wait = 4.5; cuddle.who = ''; return; }
  idle += dt;
  if (cuddle.who) {
    const t0 = cuddle.t; cuddle.t += dt; if (t0 < 0.7 && cuddle.t >= 0.7) { sfx.heart(turnI % 4); if (cuddle.who === 'wax') wax.spit = 0.35; }
    if (cuddle.t > LONG) { cuddle.who = ''; idle = 0; wait = 6; }
  } else if (idle > wait) {
    const all = ([['wl', wang.follow], ['pn', nut.pal], ['wax', wax.follow], ['kite', kite.mode === 'free']] as [Who, boolean][]).filter((q) => q[1]); if (!all.length) return;
    cuddle.who = all[turnI++ % all.length][0]; cuddle.t = 0;
  }
}
/** 走到主角面前斜斜的地方，抬頭看主角 */
export function nuzzle(a: Actor, dt: number) {
  const h = cast.hero, s = a.p.x < h.p.x ? -1 : 1, dx = h.p.x + s * 0.80 - a.p.x, dz = h.p.z + 0.48 - a.p.z, d = Math.hypot(dx, dz); turn(h, s * 0.75, dt * 5);
  if (d < 0.08 || cuddle.t > 1.6) { turn(a, Math.atan2(h.p.x - a.p.x, h.p.z - a.p.z + 0.9), dt * 9); return 0; }
  const v = Math.min(3.4, d * 5); move(a, dx / d * v * dt, dz / d * v * dt); turn(a, Math.atan2(dx, dz), dt * 9); return v;
}
