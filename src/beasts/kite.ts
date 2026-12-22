// 風吹仔：一開始就在天上飛；颱風快來的時候被大風吹走，線打了三個結，卡在竹林裡。
// 風來時撐傘跳起來，順風飛過去碰結。第一個照飛就碰得到；第二個比較低，飛到上面要收傘掉下去；第三個埋在泥巴裡，蓮霧仔吐水沖掉
// 解開以後牠拉著大家飛起來
import { umbKey } from '../input';
import * as THREE from 'three';
import * as L from '../land';
import * as A from '../rig';
import { gustAt, smooth as ss } from '../wind';
import { S, cast, el, go, gust, once } from '../state';
import { bubble, hint, say, talking } from '../ui';
import { dist } from '../actors';
import { camYaw, look } from '../camera';
import { fly, resetFly } from '../route';
import { cam, setMood } from '../stage';
import { paint } from '../paint';
import { sfx } from '../sound';
import { wax } from './wax';
import { called } from '../call';
import { sheet } from '../soar';
import { cuddle, cuddleWord } from '../cuddle';

const at = (x: number, dz: number, up: number) => new THREE.Vector3(x, L.height(x, L.groveZ(x) + dz) + up, L.groveZ(x) + dz);
/** 四個結：高的、矮的（放開傘掉下去）、很高的（靠往上吹的風）、埋在泥巴裡的 */
export const KNOTS = [at(-31.2, -0.35, 3.6), at(L.THICKET_X, -0.75, 1.65), at(-50.0, -0.3, 6.3), at(-56.4, -0.1, 0.32)];
export const MUD = 3, ALL = 4;
/** 泥巴堆：沖掉之前走不進去 */
export const mudBlock: [number, number, number] = [KNOTS[3].x, KNOTS[3].z, -0.24];
/** 第二個結在一叢矮竹中間，走不進去，只能從上面掉下去碰 */
export const THICKET: [number, number, number] = [KNOTS[1].x, KNOTS[1].z, 1.25];
const STUCK = at(-59.0, -1.3, 2.9);
export const kite = { mode: 'sky' as 'sky' | 'blown' | 'stuck' | 'free', knots: 0, wash: 0, pop: 0, happy: 0, t: 0, near: 9, miss: 0 };
const LOW = KNOTS[1].y, HIGH = KNOTS[2].y; let lift: THREE.Group, bits: THREE.InstancedMesh;
const p = new THREE.Vector3(0, 5, 0), to = new THREE.Vector3(), tmp = new THREE.Vector3(); let balls: THREE.Mesh[] = [], rings: THREE.Mesh[] = [], mud: THREE.Mesh, line: THREE.Mesh, gone = [0, 0, 0, 0]; const criEl = el('cry'), hintEl = el('hint');
export const kitePos = p;

export function buildKite() {
  const g = new THREE.Group(), red = paint({ color: '#e0402c', line: 0.7, brush: 0.2 }), dark = paint({ color: '#b52a1e', line: 0.7, brush: 0.2 });          // 跟風箏線同一種紅線，纏成一團
  KNOTS.forEach((k) => { const b = new THREE.Mesh(new THREE.TorusKnotGeometry(0.17, 0.022, 110, 6, 3, 7), red); b.castShadow = true; for (const [a, q, r] of [[2, 5, 0.15], [5, 3, 0.13]]) { const m = new THREE.Mesh(new THREE.TorusKnotGeometry(r, 0.022, 110, 6, a, q), a === 2 ? dark : red); m.rotation.set(a, q, r * 9); b.add(m); } for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 6, 20, 4.4), s > 0 ? red : dark); m.position.set(0.24 * s, 0.10 * s, 0.05); m.rotation.z = s; b.add(m); } b.position.copy(k); g.add(b); balls.push(b);
    const r = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.50, 40), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); r.position.copy(k); g.add(r); rings.push(r); });
  mud = new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.25, 0.72, 1), paint({ color: '#8a6446', brush: 0.55, brushScale: 1.6, line: 0.8 })); mud.position.copy(KNOTS[MUD]).y -= 0.36; mud.castShadow = mud.receiveShadow = true; g.add(mud);
  line = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#d9412c', side: THREE.DoubleSide })); line.frustumCulled = false; line.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(66 * 6), 3)); line.geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(66 * 6).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); const id: number[] = []; for (let i = 0; i < 65; i++) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); line.geometry.setIndex(id); g.add(line, updraft()); return g;
}
/** 往上吹的風：葉子繞著圈往上飛，旁邊兩條白白的風 */
const BITS = 46;
function updraft() {
  lift = new THREE.Group(); lift.position.copy(at(L.UPDRAFT.x, 0, 0));
  for (const s of [0, 1]) { const c = new THREE.CatmullRomCurve3(Array.from({ length: 34 }, (_, i) => { const a = i * 0.52 + s * Math.PI, q = 0.62 + 0.012 * i; return new THREE.Vector3(Math.cos(a) * q, i * 0.19, Math.sin(a) * q); })); lift.add(new THREE.Mesh(new THREE.TubeGeometry(c, 130, 0.022, 4), new THREE.MeshBasicMaterial({ color: '#fffbe8', transparent: true, opacity: 0.5, depthWrite: false }))); }
  bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.11), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), BITS); const cs = ['#e8c65a', '#b7c95c', '#d99a45', '#8fae4e'].map((c) => new THREE.Color(c)); for (let i = 0; i < BITS; i++) bits.setColorAt(i, cs[i % 4]); bits.frustumCulled = false; lift.add(bits); return lift;
}
const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), V4 = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
function blowUp(t: number) {
  lift.visible = kite.mode === 'stuck' && kite.knots === 2; if (!lift.visible) return; lift.children[0].rotation.y = lift.children[1].rotation.y = -t * 2.2;
  for (let i = 0; i < BITS; i++) { const u = (t * 0.42 + i * 0.618) % 1, a = t * 2.4 + i * 2.4, q = 0.45 + 0.55 * ((i * 0.37) % 1); bits.setMatrixAt(i, M4.compose(V4.set(Math.cos(a) * q, u * (L.UPDRAFT.top + 1.8), Math.sin(a) * q), Q4.setFromEuler(E4.set(t * 3 + i, t * 2 + i * 2, i)), ONE)); } bits.instanceMatrix.needsUpdate = true;
}
export function resetKite() { resetFly(); Object.assign(kite, { mode: 'sky', knots: 0, wash: 0, pop: 0, happy: 0, t: 0, miss: 0 }); KNOTS[1].y = LOW; KNOTS[2].y = HIGH; gone = [0, 0, 0, 0]; }
/** 接著玩：風箏已經卡在竹林裡，解了幾個結 */
export function placeKite(knots: number, free = false) { S.grove = true; kite.mode = free ? 'free' : 'stuck'; kite.knots = free ? ALL : knots; gone = [0, 1, 2, 3].map((i) => (i < kite.knots ? 1 : 0)); p.copy(STUCK); kite.wash = free ? 1 : 0; }
export function blowAway() { kite.mode = 'blown'; kite.t = 0; p.set(cast.hero.p.x + 4.6, cast.hero.p.y + 3.3, cast.hero.p.z + 0.4); }

function untie(i: number) {
  const { fx } = cast, k = KNOTS[i]; kite.knots = i + 1; kite.pop = 1; kite.happy = 1; kite.miss = 0; gone[i] = 0.001; sfx.heart(i); fx.puff(tmp.copy(k), 10, 0.07, 1); S.shake = 0.6; S.vy = i === 2 ? 1.6 : Math.max(S.vy, 4.7);                    // 線一鬆把人彈上去：一直撐著傘會從第二個結上面飛過去，放開傘才接得到
 
  if (i === 0) hint('解開一個了！下一個比較低，放開傘就會掉下去', 5); else if (i === 1) hint('兩個了！前面有一條溝，撐著傘滑過去', 7); else if (i === 2) hint('三個了！最後一個在路的盡頭', 6);
  else { S.gustNext = 6; sfx.join(); kite.mode = 'free'; kite.t = 0; say([['風吹仔', '呼……呼～～！']], () => { go('lift'); hint(`按住${umbKey()}，抓緊風吹仔`, 8); S.gustNext = 2.4; }); }
}

export function kiteTick(dt: number) {
  const { hero: h, wax: w, water } = cast, t = S.t, r = cast.kite.root, g = gustAt(p.x, p.z, t); kite.t += dt; kite.pop *= Math.exp(-dt * 2.6); kite.happy = Math.max(0, kite.happy - dt * 0.5);
  if (kite.mode === 'sky') { p.set(look.x + 5.5 + 1.8 * Math.sin(t * 0.42), 0, look.z - 7 + Math.cos(t * 0.33)); const q = gustAt(p.x, p.z, t); p.y = 5.1 + 0.5 * Math.sin(t * 0.9) + q * 0.7; r.rotation.set(-0.25 + 0.1 * Math.sin(t * 1.3), 0.35 + 0.25 * Math.sin(t * 0.5), 0.22 * Math.sin(t * 1.1) + q * 0.2); }
  else if (kite.mode === 'blown') { const k = kite.t; p.x -= (0.8 + k * k * 3.4) * dt; p.y += Math.sin(k * 5) * dt * 1.6 + dt * 0.25; r.rotation.set(0.3 * Math.sin(k * 7), 0.4 * Math.sin(k * 3), k < 1 ? 0.5 * Math.sin(k * 14) : (k - 1) * 5.5); if (k > 3.2) { placeKite(0); S.grove = false; } }
  else if (kite.mode === 'stuck') { const pull = kite.knots * 0.12; to.copy(STUCK); to.y += pull + 0.12 * Math.sin(t * 1.7) + 0.25 * g; p.lerp(to, 1 - Math.exp(-dt * 4)); r.rotation.set(-0.15 + 0.06 * Math.sin(t * 2.1), 0.15, 0.55 - 0.16 * kite.knots + (0.10 + 0.2 * g) * Math.sin(t * (3 + 6 * g)) + kite.pop * 0.5 * Math.sin(t * 19)); }
  else { const k = ss(0, 1.4, kite.t), sky = S.soar > 0 ? ss(0, 2.5, S.soar) : 0, up = 2.0 + 0.15 * sky, dx = -0.15 - 0.45 * sky + 0.35 * Math.sin(t * 1.3) + 2.4 * sheet.dash * sky, dz = -0.35 - 1.15 * sky; to.set(h.p.x + fly.fx * dx - fly.fz * dz, h.p.y + up + 0.14 * Math.sin(t * 2.2), h.p.z + fly.fz * dx + fly.fx * dz);      // 衝的時候風吹仔在最前面拉
    if (cuddle.who === 'kite') { to.x += Math.cos(cuddle.t * 4.8) * 1.1; to.z += Math.sin(cuddle.t * 4.8) * 0.9 + 0.5; to.y -= 0.35 * Math.sin(cuddle.t * 1.2); kite.happy = 1; }
    if (kite.t < 2.6 && S.soar <= 0) { to.x += Math.cos(kite.t * 4) * 1.6 * (1 - k * 0.5); to.z += Math.sin(kite.t * 4) * 1.2 * (1 - k * 0.5); } p.lerp(to, 1 - Math.exp(-dt * (S.soar > 0 ? 9 : 3.4))); r.rotation.set(-0.28 + 0.06 * Math.sin(t * 2) + 0.35 * sheet.dash, camYaw + 0.45 * sky * (S.step === 'lift' ? 1 : 0) + 0.12 * Math.sin(t * 1.1), 0.12 * Math.sin(t * 1.9)); }
  r.rotation.order = 'YXZ'; r.position.copy(p); r.scale.setScalar((kite.mode === 'blown' ? 1.7 : 1.25) * (1 + kite.pop * 0.12)); A.blink(cast.kite, dt);
  cast.tail.update(tmp.set(0, -0.52, 0).applyEuler(r.rotation).multiplyScalar(1.25).add(p), t, dt, g);
  blowUp(t); if (kite.knots === 2) KNOTS[2].y += (HIGH - (kite.miss > 2 ? 2.2 : 0) - KNOTS[2].y) * Math.min(1, dt * 1.6);
  if (kite.knots === 1) KNOTS[1].y += (LOW + (kite.miss > 2 ? 2.1 : 0) - KNOTS[1].y) * Math.min(1, dt * 1.6);          // 三次都沒碰到：風吹仔把線拉高，撐著傘直接飛也碰得到
  knots(dt); string(t);

  const inG = S.step === 'grove' && !S.busy; kite.near = 9;
  if (inG && kite.knots < MUD && S.air > 0) { const k = KNOTS[kite.knots], d = Math.hypot(h.p.x - k.x, (h.p.z - k.z) * 0.7), dy = k.y - (h.p.y + 1.25); kite.near = d; const n = kite.knots; if (d < (n === 2 ? 1.15 : 0.95) && dy > [-0.8, -0.45, -1.3][n] && dy < (n === 2 ? 1.1 : 0.75)) untie(n); }
  if (inG && kite.knots === MUD) {                                                          // 泥巴：蓮霧仔自己跑過去吐水
    const k = KNOTS[MUD], d = dist(h.p, k as THREE.Vector3); if (kite.wash >= 1) { if (d < 1.15 && S.air <= 0) untie(MUD); } else if ((d < 3 || wax.job) && S.air <= 0) { if (once('mud')) hint('結埋在泥巴裡。叫蓮霧仔來吐水', 8); if (!wax.job && called(w, '叫蓮霧仔吐水')) { hint('蓮霧仔，吐水！', 2); const s = h.p.x > k.x ? -1 : 1; wax.job = { x: k.x + 0.75 * s, z: k.z + 1.0, face: Math.atan2(-0.75 * s, -1.0) }; }                                  // 站在女孩的另一邊，不會被擋住
      if (wax.job && Math.hypot(w.p.x - wax.job.x, w.p.z - wax.job.z) < 0.4) { kite.wash = Math.min(1, kite.wash + dt / 1.6); wax.happy = Math.max(wax.happy, 0.5); if (Math.random() < dt * 70) { const a = Math.atan2(k.z - w.p.z, k.x - w.p.x); water.splash(w.p.x, w.p.y + 0.55, w.p.z, 2, 0.25, 1.5, 0.045, Math.cos(a) * 2.6, Math.sin(a) * 2.6); } if (Math.random() < dt * 14) sfx.drip(Math.random()); if (kite.wash >= 1) { wax.job = null; sfx.heart(2); hint('結露出來了！走過去解開', 8); } } } }
  const word = talking() || (kite.mode === 'stuck' && hintEl.classList.contains('on')) || Math.abs(h.p.x - p.x) > 11 ? '' : kite.mode === 'stuck' ? (kite.pop > 0.3 ? '呼！' : g > 0.3 ? '嗚～～' : '線……') : (kite.mode === 'blown' && kite.t < 1.8) || sheet.dash > 0.35 ? '呼～～！' : cuddleWord('kite'); bubble(criEl, offTop() ? '' : word, p.x, p.y + 0.85, p.z);
}
/** 風箏飛到畫面最上面：不要出泡泡，會擠在提示的位置，看起來像提示壞掉 */
const offTop = () => tmp.copy(p).project(cam).y > 0.72;
function knots(dt: number) {
  balls.forEach((b, i) => { const show = kite.mode === 'stuck' || gone[i] > 0; if (gone[i] > 0) gone[i] = Math.min(1, gone[i] + dt * 1.5); const u = gone[i], z = 1 - 0.75 * u; b.visible = show && u < 1; b.scale.setScalar(z);
    b.children.forEach((c, j) => { const o = (c.userData.o ??= c.position.clone()) as THREE.Vector3, a = j * 1.7 + i; c.position.set(o.x + Math.cos(a) * 1.5 * u / z, o.y + (1.6 * u - 2.4 * u * u) / z, o.z + Math.sin(a) * 0.8 * u / z); c.scale.setScalar(1 + 1.6 * u); });      // 線鬆開，一圈一圈飛散 b.rotation.set(0.25 * Math.sin(S.t * 1.3 + i) + u * 7, 0.4 * Math.sin(S.t * 0.9 + i), 0.2 * Math.sin(S.t * 1.7)); if (i === MUD && kite.wash < 0.6) b.visible = false; b.position.y = KNOTS[i].y + (i < MUD ? 0.05 * Math.sin(S.t * 2 + i) : 0.45 * ss(0.6, 1, kite.wash));
    const r = rings[i], m = r.material as THREE.MeshBasicMaterial, on = (b.visible || (i === MUD && kite.mode === 'stuck')) && kite.knots === i, under = i === MUD && kite.wash < 0.6; r.visible = on || (u > 0 && u < 1); if (!r.visible) return; r.quaternion.copy(cam.quaternion); m.depthTest = !under;
    if (u > 0) { r.position.copy(KNOTS[i]); r.scale.setScalar(1 + 3.2 * u); m.color.set('#ffcf3f'); m.opacity = 1 - u; return; }                    // 解開：一個金色的圈往外散
    const k = (S.t * 0.8) % 1; r.position.copy(b.position); if (under) r.position.y += 0.15; r.scale.setScalar((0.75 + 0.55 * k) * (under ? 1.9 : 1)); m.color.set('#fff3c4'); m.opacity = 0.95 * (1 - k); });
  mudBlock[2] = kite.mode === 'stuck' && kite.wash < 1 ? 0.62 : -0.24; mud.visible = (kite.mode === 'stuck' || kite.mode === 'free') && kite.wash < 1; mud.scale.set(1 - 0.25 * kite.wash, Math.max(0.02, 1 - kite.wash), 1 - 0.25 * kite.wash);
}
/** 線：從還沒解開的結一路拉到風箏，中間往下垂；全解開就拿在手上 */
function string(t: number) {
  const pts: THREE.Vector3[] = []; if (kite.mode === 'stuck') { if (kite.knots === 0) pts.push(at(-29.2, 0.6, 0.05)); for (let i = kite.knots; i < ALL; i++) pts.push(balls[i].position.clone()); pts.push(p.clone().add(tmp.set(0, -0.35, 0))); } else if (kite.mode === 'free') { const h = cast.hero, c = Math.cos(h.yaw), s = Math.sin(h.yaw); pts.push(new THREE.Vector3(h.p.x + c * 0.24 + s * 0.10, h.p.y + 0.95, h.p.z - s * 0.24 + c * 0.10), p.clone().add(tmp.set(0, -0.35, 0))); }
  line.visible = pts.length > 1; if (!line.visible) return; const a = line.geometry.attributes.position as THREE.BufferAttribute, n = pts.length - 1;
  for (let i = 0; i < 66; i++) { const u = (i / 65) * n, k = Math.min(n - 1, Math.floor(u)), f = u - k, A_ = pts[k], B = pts[k + 1], L_ = A_.distanceTo(B), sag = Math.min(1.1, L_ * 0.10) * 4 * f * (1 - f), sw = Math.sin(t * 3 + i * 0.5) * 0.04 * Math.sin(Math.PI * f), x = A_.x + (B.x - A_.x) * f, y = A_.y + (B.y - A_.y) * f - sag, z = A_.z + (B.z - A_.z) * f + sw; a.setXYZ(i * 2, x, y + 0.020, z); a.setXYZ(i * 2 + 1, x, y - 0.020, z + 0.012); }
  a.needsUpdate = true;
}

/** 大風把風箏吹走 → 走進竹林 → 解四個結 → 一起飛起來，看到整個村子和颱風的眼睛 */
export function groveStory() {
  const h = cast.hero, busy = S.busy;
  if (S.step === 'waxed' && S.stepT > 1.8 && !busy && once('blow')) { hint(''); blowAway(); gust(3.2, 1.35, h.p, 0.2, 4); sfx.roll(); }
  if (S.step === 'waxed' && S.told.blow && kite.mode === 'stuck' && !busy) say([['', '（天上那隻風箏被吹走了，掉進左邊的竹林裡！）'], ['阿伯', '那是風吹仔啦！幫牠把線解開，牠會帶你飛上去找另一張作業。']], () => { S.grove = true; go('grove'); hint('沿著路往左走，去竹林看看', 7); });
  if (S.step === 'grove' && !busy) {
    if (h.p.x < -23 && once('dusk')) { setMood('dusk', 9); S.rain = 0; }
    if (h.p.x < -26.4 && kite.knots === 0 && once('string')) say([['', '（風吹仔的線打了四個結，纏在竹子上。）']], () => { hint('風來的時候撐傘，會飛起來。去碰那個結', 9); S.gustNext = 1.2; });
    if (kite.knots === 1 && h.p.x < -31 && S.air <= 0 && once('low')) hint('這個結比較低：飛到上面，放開傘掉下去', 9);
    if (kite.knots === 2 && h.p.x < L.GULLY.x - 1.5 && S.air <= 0 && once('high')) hint('葉子在打轉的地方，風是往上吹的。撐著傘飄進去', 9);
  }
}
/** 結、泥巴的提示範圍給風用：在竹林裡風比較常來 */
export const inGrove = () => S.step === 'grove' && cast.hero.p.x < -26;
