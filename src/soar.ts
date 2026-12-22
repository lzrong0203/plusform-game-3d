// 風吹仔拉著飛：從竹林升上去，飛過整個村子，追第二張作業。左右上下自己飛，對準了就會靠近；前兩次被風吹走，第三次抓到
import * as THREE from 'three';
import { smooth as ss } from './wind';
import { S, cast, el, go, gust, once } from './state';
import { bubble, hint, say, talking } from './ui';
import { path, turn } from './actors';
import { cam, setMood } from './stage';
import { input } from './input';
import { sfx } from './sound';

export const sheet = { got: false, n: 0, ahead: 9, t: 0, push: 0, on: false };
const from = new THREE.Vector3(), mid = new THREE.Vector3(), off = new THREE.Vector2(), fv = new THREE.Vector2(), p = new THREE.Vector3(), wowEl = el('wow'); let speed = 0;
const SIDE = [2.7, -3.1, 2.3], UP = [0.5, 1.3, -0.8], clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** 主角飛到哪 */
export function soar(dt: number, i: { x: number; y: number }) {
  const h = cast.hero; if (S.soar < 0.02) { from.copy(h.p); off.set(0, 0); fv.set(0, 0); speed = 0; Object.assign(sheet, { got: false, n: 0, ahead: 9, t: 0, push: 0, on: false }); Object.assign(path, { on: true, t: [0], p: [h.p.clone()] }); }
  S.soar += dt; const s = S.soar, fly = S.step === 'lift' && !sheet.got, free = fly && !S.busy && s > 2.4;
  speed += ((fly ? 4.1 * ss(0.8, 3.6, s) : 0) - speed) * Math.min(1, dt * 1.4);
  fv.x += ((free ? i.x * 3.7 : 0) - fv.x) * Math.min(1, dt * 3.6); fv.y += ((free ? -i.y * 2.6 : 0) - fv.y) * Math.min(1, dt * 3.6);
  off.x = clamp(off.x + fv.x * dt, -4.6, 4.6); off.y = clamp(off.y + fv.y * dt, -1.9, 2.4);
  mid.set(0, from.y + (10.4 - from.y) * ss(0, 4.4, s) - 1.4 * ss(9, 15, s), from.z + (2.4 - from.z) * ss(1, 9, s));
  h.p.set(Math.min(4, h.p.x + speed * dt), mid.y + off.y + 0.16 * Math.sin(S.t * 1.6) * ss(0, 3, s), mid.z + off.x + 0.2 * Math.sin(S.t * 0.9) * ss(0, 3, s));
  S.flyT = 0.6; path.now = s; path.t.push(s); path.p.push(h.p.clone()); if (path.t.length > 400) { path.t.shift(); path.p.shift(); }
  turn(h, S.step === 'lift' ? Math.PI / 2 - fv.x * 0.10 : 0.5, dt * 2.4);
}

/** 第二張作業在前面飄 */
export function chaseSheet(dt: number) {
  const { hero: h, sheet: o, uncle, granny } = cast; o.visible = S.step === 'lift' && S.soar > 3.4;
  const low = S.step === 'lift' && S.soar > 0 && !talking() ? (Math.abs(h.p.x - uncle.p.x) < 7 ? uncle : Math.abs(h.p.x - granny.p.x) < 9 ? granny : null) : null;      // 地上的人抬頭看到了
  if (low) bubble(wowEl, low === uncle ? '哇！飛那麼高！' : '小心喔——！', low.p.x, low.p.y + 1.7, low.p.z); else wowEl.classList.remove('on');
  if (!o.visible) return; sheet.t += dt;
  if (!sheet.got) {
    if (once('sheet')) { p.set(h.p.x + 9, h.p.y + 3, h.p.z + 3); hint(input.touch ? '第二張作業在前面！拖左邊，飛過去抓' : '第二張作業在前面！按方向鍵，飛過去抓', 8); }
    const n = sheet.n, help = ss(6, 13, sheet.t), z = mid.z + SIDE[n] + 0.8 * Math.sin(S.t * 0.8), y = mid.y + 1.1 + UP[n] + 0.3 * Math.sin(S.t * 1.7);               // 追太久，紙自己飄過來
    p.z += (z + (h.p.z - z) * help - p.z) * Math.min(1, dt * 1.7); p.y += (y + (h.p.y + 1.1 - y) * help - p.y) * Math.min(1, dt * 1.7);
    const off_ = Math.hypot(p.z - h.p.z, (p.y - h.p.y - 1.1) * 0.8); sheet.push = Math.max(0, sheet.push - dt); sheet.on = !sheet.push && !S.busy && off_ < 1.25;
    sheet.ahead += (sheet.push ? 8 : sheet.on ? -4.4 : (5.6 - sheet.ahead) * 1.1) * dt; p.x = h.p.x + sheet.ahead;
    if (sheet.on && sheet.ahead < 0.85) {
      sheet.n++; sheet.t = 0; sfx.paper(); if (sheet.n > 2) { sheet.got = true; sfx.join(); hint('抓到了！', 2); } else { sheet.push = 0.8; gust(1.2, 0.9, h.p, 0, 2); S.shake = 0.5; hint(sheet.n === 1 ? '差一點！被風吹走了' : '又跑掉了！再一次', 3); }
    }
    o.position.copy(p); o.quaternion.copy(cam.quaternion); o.rotateZ(0.35 * Math.sin(S.t * 2.3)); o.rotateY(0.7 * Math.sin(S.t * 3.1) + sheet.push * 9); return;
  }
  // 抓到了：拿到面前看
  const k = ss(0, 0.9, sheet.t), a = 1.7; tmp.set(h.p.x + 0.7, h.p.y + 1.8 + 0.08 * Math.sin(S.t * 2.6), h.p.z + a); o.position.lerpVectors(p, tmp, k); o.quaternion.copy(cam.quaternion); o.rotateZ(0.16 + 0.08 * Math.sin(S.t * 2.1)); o.rotateY(0.15 * Math.sin(S.t * 3));
  if (sheet.t > 1.5 && !talking() && once('second')) say([['', '（第二張作業！可是上面畫的……是一圈一圈的漩渦。）']], () => { go('finale'); setMood('storm', 3.2); gust(5.5, 0.9, h.p, 1.2); });
}
const tmp = new THREE.Vector3();
