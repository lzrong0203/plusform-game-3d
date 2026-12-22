// 風吹仔拉著飛：從竹林升上去，穿過風圈繞村子一圈，追第二張作業。上下左右自己飛，按一下傘往前衝；圈圈變綠就是對準了，沒對準才會錯過
import * as THREE from 'three';
import { smooth as ss } from './wind';
import { S, cast, el, go, gust, once } from './state';
import { bubble, hint, say, talking } from './ui';
import { dist, path, turn } from './actors';
import { cam, setMood } from './stage';
import { input, umbKey } from './input';
import { sfx } from './sound';
import { resetRings, ringTick, throughRing } from './rings';
import { type At, END, LAST, START, fly, resetFly, route } from './route';

export const sheet = { got: false, out: false, on: false, dash: 0, ahead: 9, t: 0, push: 0, miss: 0, spot: 0 };          // on 對準了、dash 衝多快、ahead 離前面的紙多遠、push 錯過後紙飄遠
const from = new THREE.Vector3(), c: At = { x: 0, y: 0, z: 0, yaw: 0 }, c1: At = { x: 0, y: 0, z: 0, yaw: 0 }, off = new THREE.Vector2(), fv = new THREE.Vector2(), p = new THREE.Vector3(), wowEl = el('wow'); let speed = 0, held = true, dashT = 0, boost = 0, pl = 0, ring: THREE.Mesh | null = null;
const HI = 2.1, SIDE = [2.7, -3.1, 2.3], UP = [0.5, 1.3, -0.8], clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** 主角飛到哪 */
export function soar(dt: number, i: { x: number; y: number; umb: boolean }) {
  const h = cast.hero; if (S.soar < 0.02) { resetFly(); fly.s = Math.max(0, h.p.x - START); route(fly.s, c); from.set(h.p.x - c.x, h.p.y, h.p.z - c.z); off.set(0, 0); fv.set(0, 0); speed = dashT = boost = 0; held = true; resetRings(); Object.assign(sheet, { got: false, out: false, on: false, dash: 0, ahead: 9, t: 0, push: 0, miss: 0, spot: 0 }); Object.assign(path, { on: true, t: [0], p: [h.p.clone()] }); }
  S.soar += dt; const s = S.soar, fly_ = S.step === 'lift' && !sheet.got, free = fly_ && !S.busy && s > 1.8, s0 = fly.s; dashT -= dt;
  if (free && i.umb && !held && dashT < -0.15) { dashT = 0.75; sfx.lift(); cast.fx.puff(h.p, 12, 0.13, 1.6); S.shake = 0.5; } held = i.umb;                    // 按一下衝一次，不用一直按著
  sheet.dash += ((fly_ && dashT > 0 ? 1 : 0) - sheet.dash) * Math.min(1, dt * (dashT > 0 ? 12 : 5)); boost = Math.max(0, boost - dt * 1.1);
  if (free && once('steer')) hint(input.touch ? '拖左邊：上下左右飛。穿過風圈會變快' : '方向鍵：上下左右飛。穿過風圈會變快', 4.5); if (free && s > 7 && !sheet.out && once('dash')) hint(`按一下${umbKey()}，風吹仔就往前衝一次`, 5);
  speed += ((fly_ ? 4.9 * ss(0.8, 3.6, s) + 6.5 * sheet.dash + 3.4 * Math.min(1, boost) : 0) - speed) * Math.min(1, dt * (sheet.dash > 0.1 || boost > 0.2 ? 7 : 2));
  fv.x += ((free ? i.x * 3.7 : 0) - fv.x) * Math.min(1, dt * 3.6); fv.y += ((free ? -i.y * 2.6 : 0) - fv.y) * Math.min(1, dt * 3.6);
  off.x = clamp(off.x + fv.x * dt, -4.6, 4.6); off.y = clamp(off.y + fv.y * dt, -1.9, 2.4);
  fly.s = Math.min(END, fly.s + speed * dt); route(fly.s, c); route(fly.s + 3, c1); fly.bank += (0.9 * (c.yaw - c1.yaw) + 0.05 * fv.x - fly.bank) * Math.min(1, dt * 4); fly.yaw = c.yaw; fly.fx = Math.sin(c.yaw); fly.fz = Math.cos(c.yaw); fly.lat = off.x + 0.2 * Math.sin(S.t * 0.9) * ss(0, 3, s);
  const k = 1 - ss(1, 6, s), up = ss(0, 4.2, s); h.p.set(c.x - fly.fz * fly.lat + from.x * k, from.y + (c.y - from.y) * up + off.y + 0.16 * Math.sin(S.t * 1.6) * ss(0, 3, s), c.z + fly.fx * fly.lat + from.z * k);
  if (fly_ && throughRing(s0)) boost = 1;
  S.flyT = 0.6; path.now = s; path.t.push(s); path.p.push(h.p.clone()); if (path.t.length > 400) { path.t.shift(); path.p.shift(); }
  turn(h, S.step === 'lift' ? fly.yaw - fv.x * 0.10 : 0.5, Math.min(1, dt * 4));
}

/** 第二張作業在前面飄 */
export function chaseSheet(dt: number) {
  const { hero: h, sheet: o, uncle, granny } = cast; ringTick(dt, Math.min(1, sheet.dash + boost * 0.35)); if (S.step === 'lift' && S.soar > 3.4 && fly.s > LAST + 1) sheet.out = true; o.visible = S.step === 'lift' && sheet.out;
  const low = S.step === 'lift' && S.soar > 0 && !talking() ? (dist(h.p, uncle.p) < 8 ? uncle : dist(h.p, granny.p) < 9 ? granny : null) : null;      // 地上的人抬頭看到了
  if (low) bubble(wowEl, low === uncle ? '哇！飛那麼高！' : '小心喔——！', low.p.x, low.p.y + 1.7, low.p.z); else wowEl.classList.remove('on');
  if (!ring) { ring = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.09, 48), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); ring.renderOrder = 5; o.parent!.add(ring); }
  ring.visible = o.visible && !sheet.got; if (!o.visible) return; sheet.t += dt;
  if (!sheet.got) {
    if (once('sheet')) { pl = fly.lat + 3; p.set(h.p.x + 9, h.p.y + 3, h.p.z + 3); hint(`另一張作業！圈圈變綠，就按一下${umbKey()}衝過去抓`, 9); }
    if ((sheet.spot += dt) > 21) sheet.spot = 0; const n = Math.floor(sheet.spot / 7), help = Math.max(ss(9, 15, sheet.t), sheet.miss > 2 ? 0.7 : 0), z = SIDE[n] + 0.7 * Math.sin(S.t * 0.8), y = c.y + HI + UP[n] + 0.25 * Math.sin(S.t * 1.7);      // 每 7 秒換一個位置；追太久、錯過太多次，紙自己飄過來
    pl += (z + (fly.lat - z) * help - pl) * Math.min(1, dt * 1.5); p.y += (y + (h.p.y + HI - y) * help - p.y) * Math.min(1, dt * 1.5);
    const miss = Math.hypot(pl - fly.lat, (p.y - h.p.y - HI) * 0.8), wasOn = sheet.on; sheet.push = Math.max(0, sheet.push - dt); sheet.on = !sheet.push && miss < 1.15 + 0.25 * sheet.miss; if (sheet.on && !wasOn) sfx.drip(0.8);
    const auto = sheet.t > 17 && sheet.on ? 1 : 0; sheet.ahead += (sheet.push ? 7 : sheet.dash > 0.3 || auto ? -9 * Math.max(sheet.dash, auto * 0.5) : (5.4 - sheet.ahead) * 1.4) * dt; route(fly.s + sheet.ahead, c1); p.x = c1.x - Math.cos(c1.yaw) * pl; p.z = c1.z + Math.sin(c1.yaw) * pl;
    if (sheet.ahead < 0.85) {
      if (sheet.on) { sheet.got = true; sheet.t = 0; sfx.paper(); sfx.join(); hint('抓到了！', 2); cast.fx.puff(p, 10, 0.08, 1.2); }
      else { sheet.miss++; sheet.push = 0.75; sfx.scare(); hint('沒對準，從旁邊飛過去了。等圈圈變綠再衝', 5); }
    }
    o.scale.setScalar(1); o.position.copy(p); o.quaternion.copy(cam.quaternion); o.rotateZ(0.3 * Math.sin(S.t * 2.3)); o.rotateY(0.6 * Math.sin(S.t * 3.1) + sheet.push * 8);
    const m = ring.material as THREE.MeshBasicMaterial; m.color.set(sheet.on ? '#4fe07a' : '#fff6d8'); m.opacity = sheet.push ? 0 : sheet.on ? 1 : 0.6; ring.position.copy(p); ring.quaternion.copy(cam.quaternion); ring.scale.setScalar(sheet.on ? 1 + 0.06 * Math.sin(S.t * 14) : 1.12); return;
  }
  // 抓到了：先收進手裡，再拿到面前看
  const k1 = ss(0, 0.4, sheet.t), k2 = ss(0.55, 1.15, sheet.t); tmp.set(h.p.x + 0.3, h.p.y + 1.0, h.p.z + 0.3); o.position.lerpVectors(p, tmp, k1); tmp.set(h.p.x - 1.3, h.p.y + 1.75 + 0.05 * Math.sin(S.t * 2.6), h.p.z + 1.55); o.position.lerp(tmp, k2); o.scale.setScalar(1 - 0.7 * k1 * (1 - k2)); o.quaternion.copy(cam.quaternion); o.rotateZ(0.12 + 0.05 * Math.sin(S.t * 2.1) + 3 * k1 * (1 - k2)); o.rotateY(0.12 * Math.sin(S.t * 3));
  if (sheet.t > 1.9 && !talking() && once('second')) say([['', '（另一張作業也找到了！可是上面畫的……是一圈一圈的漩渦。）']], () => { go('finale'); setMood('storm', 3.2); gust(5.5, 0.9, h.p, 1.2); });
}
const tmp = new THREE.Vector3();
