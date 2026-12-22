// 風吹仔拉著飛：從竹林升上去，飛過整個村子，追第二張作業。上下左右自己飛，圈圈變綠就是對準了，按住傘風吹仔會往前衝；沒對準才會錯過
import * as THREE from 'three';
import { smooth as ss } from './wind';
import { S, cast, el, go, gust, once } from './state';
import { bubble, hint, say, talking } from './ui';
import { path, turn } from './actors';
import { cam, setMood } from './stage';
import { input } from './input';
import { sfx } from './sound';

export const sheet = { got: false, out: false, on: false, dash: 0, ahead: 9, t: 0, push: 0, miss: 0, spot: 0 };          // on 對準了、dash 衝多快、ahead 離前面的紙多遠、push 錯過後紙飄遠
const from = new THREE.Vector3(), mid = new THREE.Vector3(), off = new THREE.Vector2(), fv = new THREE.Vector2(), p = new THREE.Vector3(), wowEl = el('wow'); let speed = 0, held = true, ring: THREE.Mesh | null = null;
const HI = 2.1, SIDE = [2.7, -3.1, 2.3], UP = [0.5, 1.3, -0.8], clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** 主角飛到哪 */
export function soar(dt: number, i: { x: number; y: number; umb: boolean }) {
  const h = cast.hero; if (S.soar < 0.02) { from.copy(h.p); off.set(0, 0); fv.set(0, 0); speed = 0; held = true; Object.assign(sheet, { got: false, out: false, on: false, dash: 0, ahead: 9, t: 0, push: 0, miss: 0, spot: 0 }); Object.assign(path, { on: true, t: [0], p: [h.p.clone()] }); }
  S.soar += dt; const s = S.soar, fly = S.step === 'lift' && !sheet.got, free = fly && !S.busy && s > 1.8, go_ = free && i.umb && !held; held = i.umb && (held || s < 1.8);                    // 起飛時按著的傘要先放開，才算衝
  if (go_ && sheet.dash < 0.05) { sfx.lift(); cast.fx.puff(h.p, 8, 0.12, 1.2); } sheet.dash += ((go_ ? 1 : 0) - sheet.dash) * Math.min(1, dt * 6);
  if (free && once('steer')) hint(input.touch ? '拖左邊：上下左右飛' : '方向鍵：上下左右飛', 2.6); if (free && s > 4.6 && !sheet.out && once('dash')) hint('按住傘，風吹仔會拉著你往前衝', 5);
  speed += ((fly ? 4.2 * ss(0.8, 3.6, s) + 3.2 * sheet.dash : 0) - speed) * Math.min(1, dt * (sheet.dash > 0.1 ? 4 : 1.4));
  fv.x += ((free ? i.x * 3.7 : 0) - fv.x) * Math.min(1, dt * 3.6); fv.y += ((free ? -i.y * 2.6 : 0) - fv.y) * Math.min(1, dt * 3.6);
  off.x = clamp(off.x + fv.x * dt, -4.6, 4.6); off.y = clamp(off.y + fv.y * dt, -1.9, 2.4);
  mid.set(0, from.y + (10.4 - from.y) * ss(0, 4.4, s) - 1.4 * ss(9, 15, s), from.z + (2.4 - from.z) * ss(1, 9, s));
  h.p.set(Math.min(4, h.p.x + speed * dt), mid.y + off.y + 0.16 * Math.sin(S.t * 1.6) * ss(0, 3, s), mid.z + off.x + 0.2 * Math.sin(S.t * 0.9) * ss(0, 3, s));
  S.flyT = 0.6; path.now = s; path.t.push(s); path.p.push(h.p.clone()); if (path.t.length > 400) { path.t.shift(); path.p.shift(); }
  turn(h, S.step === 'lift' ? Math.PI / 2 - fv.x * 0.10 : 0.5, dt * 2.4);
}

/** 第二張作業在前面飄 */
export function chaseSheet(dt: number) {
  const { hero: h, sheet: o, uncle, granny } = cast; if (S.step === 'lift' && S.soar > 3.4 && (h.p.x > -23 || S.soar > 12)) sheet.out = true; o.visible = S.step === 'lift' && sheet.out;
  const low = S.step === 'lift' && S.soar > 0 && !talking() ? (Math.abs(h.p.x - uncle.p.x) < 7 ? uncle : Math.abs(h.p.x - granny.p.x) < 9 ? granny : null) : null;      // 地上的人抬頭看到了
  if (low) bubble(wowEl, low === uncle ? '哇！飛那麼高！' : '小心喔——！', low.p.x, low.p.y + 1.7, low.p.z); else wowEl.classList.remove('on');
  if (!ring) { ring = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.09, 48), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); ring.renderOrder = 5; o.parent!.add(ring); }
  ring.visible = o.visible && !sheet.got; if (!o.visible) return; sheet.t += dt;
  if (!sheet.got) {
    if (once('sheet')) { p.set(h.p.x + 9, h.p.y + 3, h.p.z + 3); hint('對準第二張作業。圈圈變綠，就按住傘往前衝', 9); }
    if ((sheet.spot += dt) > 21) sheet.spot = 0; const n = Math.floor(sheet.spot / 7), help = Math.max(ss(12, 20, sheet.t), sheet.miss > 2 ? 0.7 : 0), z = mid.z + SIDE[n] + 0.7 * Math.sin(S.t * 0.8), y = mid.y + HI + UP[n] + 0.25 * Math.sin(S.t * 1.7);      // 每 7 秒換一個位置；追太久、錯過太多次，紙自己飄過來
    p.z += (z + (h.p.z - z) * help - p.z) * Math.min(1, dt * 1.5); p.y += (y + (h.p.y + HI - y) * help - p.y) * Math.min(1, dt * 1.5);
    const miss = Math.hypot(p.z - h.p.z, (p.y - h.p.y - HI) * 0.8), wasOn = sheet.on; sheet.push = Math.max(0, sheet.push - dt); sheet.on = !sheet.push && miss < 1.15 + 0.25 * sheet.miss; if (sheet.on && !wasOn) sfx.drip(0.8);
    const auto = sheet.t > 24 && sheet.on ? 1 : 0; sheet.ahead += (sheet.push ? 7 : sheet.dash > 0.3 || auto ? -7 * Math.max(sheet.dash, auto * 0.6) : (5.4 - sheet.ahead) * 1.4) * dt; p.x = h.p.x + sheet.ahead;
    if (sheet.ahead < 0.85) {
      if (sheet.on) { sheet.got = true; sheet.t = 0; sfx.paper(); sfx.join(); hint('抓到了！', 2); cast.fx.puff(p, 10, 0.08, 1.2); }
      else { sheet.miss++; sheet.push = 0.75; sfx.scare(); hint('沒對準，從旁邊飛過去了。等圈圈變綠再衝', 5); }
    }
    o.position.copy(p); o.quaternion.copy(cam.quaternion); o.rotateZ(0.3 * Math.sin(S.t * 2.3)); o.rotateY(0.6 * Math.sin(S.t * 3.1) + sheet.push * 8);
    const m = ring.material as THREE.MeshBasicMaterial; m.color.set(sheet.on ? '#4fe07a' : '#fff6d8'); m.opacity = sheet.push ? 0 : sheet.on ? 1 : 0.6; ring.position.copy(p); ring.quaternion.copy(cam.quaternion); ring.scale.setScalar(sheet.on ? 1 + 0.06 * Math.sin(S.t * 14) : 1.12); return;
  }
  // 抓到了：拿到面前看
  const k = ss(0, 0.9, sheet.t), a = 1.7; tmp.set(h.p.x + 0.7, h.p.y + 1.8 + 0.08 * Math.sin(S.t * 2.6), h.p.z + a); o.position.lerpVectors(p, tmp, k); o.quaternion.copy(cam.quaternion); o.rotateZ(0.16 + 0.08 * Math.sin(S.t * 2.1)); o.rotateY(0.15 * Math.sin(S.t * 3));
  if (sheet.t > 1.5 && !talking() && once('second')) say([['', '（第二張作業！可是上面畫的……是一圈一圈的漩渦。）']], () => { go('finale'); setMood('storm', 3.2); gust(5.5, 0.9, h.p, 1.2); });
}
const tmp = new THREE.Vector3();
