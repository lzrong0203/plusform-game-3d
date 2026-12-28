// 人物與島獸：載入 Blender 建的模型，用程式擺動關節（走路、撐傘、發抖、翻滾、眨眼）。
import { fetchRetry } from './load';
import { VERSION } from './version';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint } from './paint';
import { smooth as ss } from './wind';

const loader = new GLTFLoader();
export const charMat = () => paint({ vertexColors: true, ao: true, kind: 'char', brush: 0.10, brushScale: 1.7, line: 0.32 });
export const faceMat = () => paint({ vertexColors: true, kind: 'char', face: true, brush: 0, line: 0.5 });
export const propMat = () => paint({ vertexColors: true, ao: true, brush: 0.2, brushScale: 0.5, line: 0.9 });
const FACE = /^(eyes|brow|mouth)/, KEEP = /^(leg|arm|foot|crown|eyes|tail|canopy|furled|brow|mouth|coat$|hair[LRB]$|ahoge|ear)/;
let fm: THREE.Material | null = null;

export interface Rig { root: THREE.Group; n: Record<string, THREE.Object3D>; blink: number; phase: number; lean: THREE.Vector2; look: Look }
export type Look = 'soft' | 'smile' | 'happy' | 'worry' | 'brave' | 'grin';   // grin：瞇著眼笑，嘴巴閉著
export async function load(name: string, mat: THREE.Material, merge = true): Promise<Rig> {
  const g = await fetchRetry(() => loader.loadAsync(`./models/${name}.glb?v=${VERSION}`)), root = new THREE.Group(), n: Record<string, THREE.Object3D> = {}; root.add(g.scene);
  if (merge) {
    const visit = (o: THREE.Object3D) => {
      const ms = o.children.filter((c): c is THREE.Mesh => (c as THREE.Mesh).isMesh && !KEEP.test(c.name) && !c.children.length);
      if (ms.length > 1) { const gs = ms.map((m) => { m.updateMatrix(); const q = m.geometry.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k); return q.applyMatrix4(m.matrix); }); const one = new THREE.Mesh(mergeGeometries(gs)); one.name = o.name + '_m'; ms.forEach((m) => { o.remove(m); m.geometry.dispose(); }); o.add(one); }
      for (const c of [...o.children]) visit(c);
    }; visit(g.scene);
  }
  root.traverse((o) => { if (o.name) n[o.name] = o; const m = o as THREE.Mesh; if (m.isMesh) { const f = FACE.test(o.name); m.material = f ? (fm ??= faceMat()) : mat; m.castShadow = !f; m.receiveShadow = true; } });
  return { root, n, blink: 2 + Math.random() * 3, phase: 0, lean: new THREE.Vector2(), look: 'soft' };
}
const L = THREE.MathUtils.lerp, set = (o: THREE.Object3D | undefined, k: number, x: number, y = 0, z = 0) => { if (!o) return; o.rotation.x = L(o.rotation.x, x, k); o.rotation.y = L(o.rotation.y, y, k); o.rotation.z = L(o.rotation.z, z, k); };
/** 表情：哪一種眼睛、嘴巴、眉毛的角度 */
const BROW: Record<Look, [number, number]> = { soft: [0, 0], smile: [0.05, 0.004], happy: [0.10, 0.007], worry: [-0.34, 0.003], brave: [0.30, -0.007], grin: [0.05, 0.003] };
function express(r: Rig, dt: number) {
  const n = r.n, l = r.look, shut = r.blink < 0.12, hap = l === 'happy' || l === 'grin', k = Math.min(1, dt * 14), on = (q: string, v: boolean) => { if (n[q]) n[q].visible = v; };
  on('eyes', !shut && !hap); on('eyesShut', shut && !hap); on('eyesHappy', hap); on('mouthOpen', l === 'smile' || l === 'happy'); on('mouthOh', l === 'worry'); on('mouthSoft', l === 'soft' || l === 'brave' || l === 'grin');
  for (const [q, s] of [['browL', 1], ['browR', -1]] as const) if (n[q]) { const b = n[q], y = (b.userData.y ??= b.position.y); b.rotation.z += (s * BROW[l][0] - b.rotation.z) * k; b.position.y += (y + BROW[l][1] - b.position.y) * k; }
}
/** 頭髮、翹起來的那撮、雨衣下襬跟著風和跑步擺。wx 右、wz 前：風往哪裡吹（人的座標） */
export function sway(r: Rig, dt: number, t: number, wx: number, wz: number, speed: number, air = 0) {
  const n = r.n, k = 1 - Math.exp(-dt * 9), w = Math.hypot(wx, wz), run = Math.min(1, speed / 3.4), fl = Math.sin(t * 11) * 0.10 * w + Math.sin(t * 2.1) * 0.015, st = Math.abs(Math.sin(r.phase)) * 0.10 * run;
  for (const [q, a, b] of [['hairL', 1, 0.6], ['hairR', 1, 0.6], ['hairB', 0.7, 1]] as const) if (n[q]) { const out = q === 'hairL' ? 1 : q === 'hairR' ? -1 : 0; set(n[q], k, -(Math.min(0, wz) * 0.34) * b + 0.10 * run + st * 0.6 - Math.max(0, wz) * 0.08 + fl * 0.5 + air * 0.10, 0, (out * wx > 0 || !out ? wx * 0.20 * a : wx * 0.05) + out * (st * 0.45 + air * 0.16) + fl * 0.6); }
  if (n.ahoge) set(n.ahoge, 1 - Math.exp(-dt * 6), wz * 0.7 - 0.35 * run + Math.sin(t * 5) * 0.05 * (1 + w), 0, -wx * 0.8 + Math.sin(t * 7.3) * (0.05 + 0.16 * w) + Math.sin(r.phase * 2) * 0.18 * run);
  if (n.coat) { const f = 1 + 0.05 * run * Math.abs(Math.sin(r.phase)) + 0.16 * air; n.coat.scale.x += (f - n.coat.scale.x) * k; n.coat.scale.z += (f - n.coat.scale.z) * k; set(n.coat, k, 0.07 * run - wz * 0.10, 0, wx * 0.10 + fl * 0.3); }
}
export function blink(r: Rig, dt: number) { r.blink -= dt; if (r.blink < 0) r.blink = 2 + Math.random() * 3.5; if (r.n.eyesShut) { express(r, dt); return; } if (r.n.eyes) r.n.eyes.scale.y = r.blink < 0.13 ? 0.12 : 1; }

/** 人：speed 每秒幾公尺；umb 傘撐開多少 0–1；air 在空中；brace 頂著風 */
export function human(r: Rig, dt: number, t: number, speed: number, umb = 0, air = 0, brace = 0) {
  const n = r.n, run = Math.min(1, speed / 3.4); r.phase += dt * (4.2 + speed * 2.5) * (speed > 0.05 ? 1 : 0); const k = 1 - Math.exp(-dt * 14), s = Math.sin(r.phase), c = Math.cos(r.phase), A = (0.28 + 0.50 * run) * Math.min(1, speed * 1.5) * (1 - air), br = Math.sin(t * 2.2) * 0.02;
  set(n.legL, k, -s * A + air * -0.35 + brace * 0.30, 0, 0.02); set(n.legR, k, s * A + air * 0.40 - brace * 0.34, 0, -0.02); set(n.shinL, k, Math.max(0, c) * A * 1.5 + air * 0.75); set(n.shinR, k, Math.max(0, -c) * A * 1.5 + air * 0.55);
  set(n.armL, k, s * A * 1.05 + br, 0, 0.10 + 0.10 * run + air * 0.9); set(n.foreL, k, -0.22 - 0.5 * run - air * 0.2);
  const cl = { a: -s * A * 0.35 - 0.05, f: -0.25 }; set(n.armR, k, L(cl.a, -1.15, umb), 0, L(-0.12, -0.28, umb)); set(n.foreR, k, L(cl.f, -1.05, umb), 0, 0);
  if (n.body) { n.body.position.y = (n.body.userData.y ??= n.body.position.y) + Math.abs(c) * 0.035 * A * 1.6 - brace * 0.05 + br * 0.3; set(n.body, k, 0.05 * run + brace * 0.10, s * A * 0.14, 0); }
  if (n.head) set(n.head, k, -0.03 * run - air * 0.18 + br, -s * A * 0.10, Math.sin(t * 1.1) * 0.03); blink(r, dt);
}
export function cat(r: Rig, dt: number, t: number, speed: number, puff = 0) {
  const n = r.n, k = 1 - Math.exp(-dt * 16), A = Math.min(0.75, speed * 0.26); r.phase += dt * (3 + speed * 3.4); const s = Math.sin(r.phase);
  set(n.legFL, k, s * A); set(n.legBR, k, s * A); set(n.legFR, k, -s * A); set(n.legBL, k, -s * A); if (n.body) { n.body.position.y = (n.body.userData.y ??= n.body.position.y) + Math.abs(Math.cos(r.phase)) * 0.03 * A * 2; n.body.rotation.x = L(n.body.rotation.x, -0.04 * A, k); }
  for (let i = 0; i < 6; i++) set(n[`tail${i}`], k, (i === 0 ? 0.85 : 0.17 + 0.035 * i) + 0.10 * Math.sin(t * 2.3 - i * 0.7) + puff * 0.1, (0.22 + puff * 0.2) * Math.sin(t * 1.9 - i * 0.55)); if (n.head) set(n.head, k, 0.02 + 0.05 * Math.sin(t * 1.3), 0.12 * Math.sin(t * 0.7), 0.05 * Math.sin(t * 0.43));
  for (const [q, sg] of [['earL', 1], ['earR', -1]] as const) if (n[q]) { const tw = Math.max(0, Math.sin(t * 0.9 + sg * 1.7) - 0.965) * 9 * Math.sin(t * 38); set(n[q], k, -0.35 * puff, 0, sg * (-0.45 * puff - tw)); } blink(r, dt);
}
/** 島獸：fear 發抖、walk 小碎步、happy 開心搖 */
export function beast(r: Rig, dt: number, t: number, o: { fear?: number; walk?: number; happy?: number; wind?: number }) {
  const n = r.n, f = o.fear ?? 0, w = o.walk ?? 0, h = o.happy ?? 0; r.phase += dt * (6 + w * 5) * (w > 0.05 || h > 0.05 ? 1 : 0); const s = Math.sin(r.phase); if (!n.body) return;
  n.body.position.x = f * 0.014 * Math.sin(t * 47); n.body.rotation.z = s * (0.10 * Math.min(1, w) + 0.16 * h); n.body.scale.set(1 + f * 0.05 + 0.02 * Math.sin(t * 2.4), 1 - f * 0.10 + 0.02 * Math.sin(t * 2.4 + 3), 1 + f * 0.05);
  const y0 = (n.body.userData.y ??= n.body.position.y); n.body.position.y = y0 + Math.abs(s) * (0.05 * Math.min(1, w) + 0.11 * h);
  for (const [q, sg] of [['footL', 1], ['footR', -1]] as const) if (n[q]) { n[q].position.y = (n[q].userData.y ??= n[q].position.y); n[q].rotation.x = sg * s * 0.6 * Math.min(1, w + h); }
  for (const [q, sg] of [['armL', 1], ['armR', -1]] as const) if (n[q]) n[q].rotation.z = sg * (h * (0.9 + 0.4 * Math.sin(r.phase * 2)) - f * 0.55) + s * 0.1 * w;
  if (n.crown) { n.crown.rotation.z = -s * 0.10 * (w + h) - (o.wind ?? 0) * 0.35; n.crown.rotation.x = f * 0.03 * Math.sin(t * 41) + 0.03 * Math.sin(t * 2); } r.look = h > 0.25 ? 'happy' : f > 0.30 ? 'worry' : f > 0.08 ? 'soft' : 'smile'; blink(r, dt);
}
/** 傘：open 0 收著（傘尖朝下提在手邊）→ 1 撐在頭上 */
const hand = new THREE.Vector3(), tip = new THREE.Vector3(), eul = new THREE.Euler();
export function umbrella(r: Rig, holder: Rig, open: number, t: number, wind: number, face: { x: number; y: number }, bowl = 0, guard = 0) {   // face：風從哪裡來（人的座標），傘往那邊斜；bowl 倒過來頂在頭上接水；guard 傘口收起來護住水
  const n = r.n, o = Math.max(ss(0.25, 1, open), ss(0.15, 0.9, bowl)), pop = open < 1 ? 1 + 0.10 * Math.sin(Math.min(1, open) * Math.PI) : 1, k = L(2.7, 1, o), c = n.canopy; if (n.furled) n.furled.visible = o < 0.04; if (c) { c.visible = !n.furled || o >= 0.04; c.scale.set(L(0.12, 1, o) * pop, k, L(0.12, 1, o) * pop); c.position.y = 0.30 - 0.30 * k; }
  // 傘柄真的握在右手裡：先算手在哪，再把傘柄接上去
  const u = ss(0, 0.45, open), h = holder.n, fore = h.foreR; hand.set(-0.018, -0.177, 0.022); if (fore) { holder.root.updateMatrixWorld(true); fore.localToWorld(hand); holder.root.worldToLocal(hand); }
  const th = 0.16 + 0.46 * Math.min(1, wind) + 0.03 * Math.sin(t * 9) * wind, rx = face.y * th, rz = -face.x * th, up = 0.60; tip.set(0, up, 0).applyEuler(eul.set(rx, 0, rz)); r.root.position.set(L(hand.x, hand.x + tip.x, u), L(hand.y - 0.343, hand.y + tip.y, u), L(hand.z - 0.055, hand.z + tip.z, u)); r.root.rotation.set(L(Math.PI + 0.16, rx, u), 0, L(0.05, rz, u)); r.root.scale.setScalar(L(0.58, 1, u));
  if (bowl > 0.01) {                                                                     // 傘頂朝下，像一個碗頂在頭上
    const b = ss(0, 1, bowl), s = 0.72, bob = (h.body?.position.y ?? 0) - (h.body?.userData.y ?? 0); if (c) { const w = 1 - 0.42 * guard, d = 1 + 0.35 * guard; c.scale.x = c.scale.z = L(c.scale.x, w, b); c.scale.y = L(c.scale.y, d, b); c.position.y = 0.30 - 0.30 * c.scale.y; }
    r.root.position.lerp(hand.set(0, 1.27 - 0.07 * guard + bob + 0.30 * s, 0.03), b); r.root.rotation.set(L(r.root.rotation.x, Math.PI, b), 0, L(r.root.rotation.z, 0, b)); r.root.scale.setScalar(L(r.root.scale.x, s, b));
  }
}
