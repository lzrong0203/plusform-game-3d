// 人物與島獸：載入 Blender 建的模型，用程式擺動關節（走路、撐傘、發抖、翻滾、眨眼）。
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint } from './paint';
import { smooth as ss } from './wind';

const loader = new GLTFLoader();
export const charMat = () => paint({ vertexColors: true, ao: true, kind: 'char', brush: 0.34, brushScale: 1.7, line: 1 });
export const propMat = () => paint({ vertexColors: true, ao: true, brush: 0.2, brushScale: 0.5, line: 0.9 });
const HUMAN = /hero|grandma|uncle/;   // 人的頭小一點，不要像大頭公仔（12/22 盲評）
const KEEP = /^(leg|arm|foot|crown|eyes|tail|canopy)/;

export interface Rig { root: THREE.Group; n: Record<string, THREE.Object3D>; blink: number; phase: number; lean: THREE.Vector2 }
export async function load(name: string, mat: THREE.Material, merge = true): Promise<Rig> {
  const g = await loader.loadAsync(`./models/${name}.glb`), root = new THREE.Group(), n: Record<string, THREE.Object3D> = {}; root.add(g.scene);
  if (merge) {
    const visit = (o: THREE.Object3D) => {
      const ms = o.children.filter((c): c is THREE.Mesh => (c as THREE.Mesh).isMesh && !KEEP.test(c.name) && !c.children.length);
      if (ms.length > 1) { const gs = ms.map((m) => { m.updateMatrix(); const q = m.geometry.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k); return q.applyMatrix4(m.matrix); }); const one = new THREE.Mesh(mergeGeometries(gs)); one.name = o.name + '_m'; ms.forEach((m) => { o.remove(m); m.geometry.dispose(); }); o.add(one); }
      for (const c of [...o.children]) visit(c);
    }; visit(g.scene);
  }
  root.traverse((o) => { if (o.name) n[o.name] = o; if (HUMAN.test(name)) { if (o.name === 'head') o.scale.setScalar(0.84); if (/^leg[LR]$/.test(o.name)) o.scale.y = 1.2; } const m = o as THREE.Mesh; if (m.isMesh) { m.material = mat; m.castShadow = m.receiveShadow = true; } });
  if (HUMAN.test(name) && n.body) n.body.position.y *= 1.19;   // 腿長一點，身體跟著抬高
  return { root, n, blink: 2 + Math.random() * 3, phase: 0, lean: new THREE.Vector2() };
}
const L = THREE.MathUtils.lerp, set = (o: THREE.Object3D | undefined, k: number, x: number, y = 0, z = 0) => { if (!o) return; o.rotation.x = L(o.rotation.x, x, k); o.rotation.y = L(o.rotation.y, y, k); o.rotation.z = L(o.rotation.z, z, k); };
export function blink(r: Rig, dt: number) { r.blink -= dt; if (r.blink < 0) r.blink = 2 + Math.random() * 3.5; if (r.n.eyes) r.n.eyes.scale.y = r.blink < 0.13 ? 0.12 : 1; }

/** 人：speed 每秒幾公尺；umb 傘撐開多少 0–1；air 在空中；brace 頂著風 */
export function human(r: Rig, dt: number, t: number, speed: number, umb = 0, air = 0, brace = 0) {
  const n = r.n, run = Math.min(1, speed / 3.4); r.phase += dt * (4.2 + speed * 2.5) * (speed > 0.05 ? 1 : 0); const k = 1 - Math.exp(-dt * 14), s = Math.sin(r.phase), c = Math.cos(r.phase), A = (0.28 + 0.50 * run) * Math.min(1, speed * 1.5) * (1 - air), br = Math.sin(t * 2.2) * 0.02;
  set(n.legL, k, -s * A + air * -0.35 + brace * 0.30, 0, 0.02); set(n.legR, k, s * A + air * 0.40 - brace * 0.34, 0, -0.02); set(n.shinL, k, Math.max(0, c) * A * 1.5 + air * 0.75); set(n.shinR, k, Math.max(0, -c) * A * 1.5 + air * 0.55);
  set(n.armL, k, s * A * 1.05 + br, 0, 0.10 + 0.10 * run + air * 0.9); set(n.foreL, k, -0.22 - 0.5 * run - air * 0.2);
  const cl = { a: -s * A * 0.35 - 0.05, f: -0.25 }; set(n.armR, k, L(cl.a, -1.05, umb), 0, L(-0.12, -0.16, umb)); set(n.foreR, k, L(cl.f, -1.05, umb), 0, 0);
  if (n.body) { n.body.position.y = (n.body.userData.y ??= n.body.position.y) + Math.abs(c) * 0.035 * A * 1.6 - brace * 0.05 + br * 0.3; set(n.body, k, 0.05 * run + brace * 0.10, s * A * 0.14, 0); }
  if (n.head) set(n.head, k, -0.03 * run - air * 0.18 + br, -s * A * 0.10, Math.sin(t * 1.1) * 0.03); blink(r, dt);
}
export function cat(r: Rig, dt: number, t: number, speed: number, puff = 0) {
  const n = r.n, k = 1 - Math.exp(-dt * 16), A = Math.min(0.75, speed * 0.26); r.phase += dt * (3 + speed * 3.4); const s = Math.sin(r.phase);
  set(n.legFL, k, s * A); set(n.legBR, k, s * A); set(n.legFR, k, -s * A); set(n.legBL, k, -s * A); if (n.body) { n.body.position.y = (n.body.userData.y ??= n.body.position.y) + Math.abs(Math.cos(r.phase)) * 0.03 * A * 2; n.body.rotation.x = L(n.body.rotation.x, -0.04 * A, k); }
  for (let i = 0; i < 6; i++) set(n[`tail${i}`], k, (i === 0 ? 0.75 : 0.20) + 0.10 * Math.sin(t * 2.3 - i * 0.7) + puff * 0.1, (0.22 + puff * 0.2) * Math.sin(t * 1.9 - i * 0.55)); if (n.head) set(n.head, k, 0.02 + 0.05 * Math.sin(t * 1.3), 0.12 * Math.sin(t * 0.7)); blink(r, dt);
}
/** 島獸：fear 發抖、walk 小碎步、happy 開心搖 */
export function beast(r: Rig, dt: number, t: number, o: { fear?: number; walk?: number; happy?: number; wind?: number }) {
  const n = r.n, f = o.fear ?? 0, w = o.walk ?? 0, h = o.happy ?? 0; r.phase += dt * (6 + w * 5) * (w > 0.05 || h > 0.05 ? 1 : 0); const s = Math.sin(r.phase); if (!n.body) return;
  n.body.position.x = f * 0.014 * Math.sin(t * 47); n.body.rotation.z = s * (0.10 * Math.min(1, w) + 0.16 * h); n.body.scale.set(1 + f * 0.05 + 0.02 * Math.sin(t * 2.4), 1 - f * 0.10 + 0.02 * Math.sin(t * 2.4 + 3), 1 + f * 0.05);
  const y0 = (n.body.userData.y ??= n.body.position.y); n.body.position.y = y0 + Math.abs(s) * (0.05 * Math.min(1, w) + 0.11 * h);
  for (const [q, sg] of [['footL', 1], ['footR', -1]] as const) if (n[q]) { n[q].position.y = (n[q].userData.y ??= n[q].position.y); n[q].rotation.x = sg * s * 0.6 * Math.min(1, w + h); }
  for (const [q, sg] of [['armL', 1], ['armR', -1]] as const) if (n[q]) n[q].rotation.z = sg * (h * (0.9 + 0.4 * Math.sin(r.phase * 2)) - f * 0.55) + s * 0.1 * w;
  if (n.crown) { n.crown.rotation.z = -s * 0.10 * (w + h) - (o.wind ?? 0) * 0.35; n.crown.rotation.x = f * 0.03 * Math.sin(t * 41) + 0.03 * Math.sin(t * 2); } blink(r, dt); if (n.eyes && f > 0.5) n.eyes.scale.y *= 0.72;
}
/** 傘：open 0 收著（傘尖朝下提在手邊）→ 1 撐在頭上 */
const hand = new THREE.Vector3(), tip = new THREE.Vector3(), eul = new THREE.Euler();
export function umbrella(r: Rig, holder: Rig, open: number, t: number, wind: number, face: { x: number; y: number }) {   // face：風從哪裡來（人的座標），傘往那邊斜
  const n = r.n, o = ss(0.25, 1, open), pop = open < 1 ? 1 + 0.10 * Math.sin(Math.min(1, open) * Math.PI) : 1, k = L(2.7, 1, o), c = n.canopy; if (c) { c.scale.set(L(0.12, 1, o) * pop, k, L(0.12, 1, o) * pop); c.position.y = 0.30 - 0.30 * k; }
  // 傘柄真的握在右手裡：先算手在哪，再把傘柄接上去
  const u = ss(0, 0.45, open), h = holder.n, fore = h.foreR; hand.set(0, -0.17, 0.02); if (fore) { holder.root.updateMatrixWorld(true); fore.localToWorld(hand); holder.root.worldToLocal(hand); }
  const th = 0.16 + 0.46 * Math.min(1, wind) + 0.03 * Math.sin(t * 9) * wind, rx = face.y * th, rz = -face.x * th, up = 0.63; tip.set(0, up, 0).applyEuler(eul.set(rx, 0, rz)); r.root.position.set(L(hand.x - 0.02, hand.x + 0.03 + tip.x, u), L(hand.y - 0.02, hand.y + tip.y, u), L(hand.z, hand.z + 0.015 + tip.z, u)); r.root.rotation.set(L(Math.PI + 0.16, rx, u), 0, L(0.05, rz, u)); r.root.scale.setScalar(L(0.78, 1, u));
}
