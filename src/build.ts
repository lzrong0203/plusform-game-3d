// 把村子蓋起來：載入模型和貼圖，擺好房子、樹、水圳和所有角色
import * as THREE from 'three';
import * as L from './land';
import * as W from './world';
import * as A from './rig';
import { Fx, Tail } from './fx';
import { smooth as ss } from './wind';
import { cast, type Actor } from './state';
import { scene } from './stage';
import { blocks, uncleBlock } from './actors';
import { HOME } from './beasts/wanglai';
import { HOLES } from './beasts/peanut';
import { NEST, waxU } from './beasts/wax';
import { THICKET, buildKite, mudBlock } from './beasts/kite';
import { buildRings } from './rings';
import { buildTaro } from './taro';
import { Water } from './water';
import { fetchRetry } from './load';
import { VERSION } from './version';
import { paint } from './paint';

const T: W.Tex = {};
const actor = (rig: A.Rig, x: number, z: number, yaw = 0): Actor => { scene.add(rig.root); return { rig, p: new THREE.Vector3(x, L.height(x, z), z), yaw, v: new THREE.Vector3(), sp: 0 }; };
export async function build() {
  const tl = new THREE.TextureLoader(), names = ['blades', 'leaves', 'plants', 'bamboo', 'bits', 'shop_wall', 'shop_roof', 'house_wall', 'house_roof', 'brick', 'plaster', 'ground', 'road', 'sky', 'hills'];
  const tj = Promise.all(names.map(async (n) => { const t = await fetchRetry(() => tl.loadAsync(`./tex/${n}.webp?v=${VERSION}`)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (n === 'ground' || n === 'road') t.wrapS = t.wrapT = THREE.RepeatWrapping; T[n] = t; }));
  const cm = A.charMat(), pm = A.propMat(), C = (n: string) => A.load(n, cm), P = (n: string) => A.load(n, pm); const wm = paint({ vertexColors: true, ao: true, kind: 'char', brush: 0.10, brushScale: 1.7, line: 0.32, uniforms: waxU, extraFragPars: 'uniform float uDry;', extraFrag: '{ float g=dot(diffuseColor.rgb,vec3(.36,.46,.18)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(g)*vec3(1.30,.90,.86)+vec3(.10,.045,.045),uDry*.62); }' }); const [h, c, g, u, w, p, wx, k, um, ban, shr, pole, bench, bridge, stones, farm, pap, bj] = await Promise.all([C('hero'), C('cat'), C('grandma'), C('uncle'), C('wanglai'), C('peanut'), A.load('wax', wm), C('kite'), C('umbrella'), P('banyan'), P('shrine'), P('pole'), P('bench'), P('bridge'), P('stones'), P('farmhouse'), P('paper'), fetch('./models/banyan.json').then((r) => r.json()), tj, document.fonts.load('40px Huninn', '颱風假柑仔店').catch(() => {})]);
  performance.mark('檔案到齊'); cast.sky = W.sky(T); scene.add(cast.sky, W.terrain(T), W.water(T), W.canalWall(), W.plants(T)); const H = W.houses(T); scene.add(H.group); cast.sign = H.sign; const put = (o: THREE.Object3D, x: number, z: number, y = 0, ry = 0, s = 1) => { o.position.set(x, L.height(x, z) + y, z); o.rotation.y = ry; o.scale.setScalar(s); scene.add(o); return o; };
  const tr = new THREE.Group(); tr.add(ban.root, W.banyanCrown(T, bj.tips)); put(tr, L.TREE.x, L.TREE.z, -0.02, 0, 1); put(shr.root, L.SHRINE.x, L.SHRINE.z, 0, 0.12, 1); put(bench.root, 2.6, -4.6, 0, -0.15); scene.add(W.shed(), W.bamboo(T)); blocks.push([L.SHED.x - 1.0, L.SHED.z - 0.45, 0.5], [L.SHED.x + 0.9, L.SHED.z - 0.6, 0.4], [L.SHED.x - 1.3, L.SHED.z + 0.93, 0.12], [L.SHED.x + 1.3, L.SHED.z + 0.93, 0.12]); put(farm.root, -17.5, -16, 0, 0.5, 1.5);
  const poles: [number, number][] = [[-21, -2.0], [-14.9, -2.1], [-4.6, -2.25], [5.2, -1.9], [15.2, -1.6], [24, -2.2]]; for (const [x, z] of poles) { put(pole.root.clone(), x, z, -0.05); blocks.push([x, z, 0.28]); } scene.add(W.wires(poles));
  const cz = 11.2, bx = L.canalX(cz); bridge.root.position.set(bx, 0.02, cz); scene.add(bridge.root);
  const st = stones.root; st.updateMatrixWorld(true); const S = [0, 1, 2, 3, 4].map((i) => stones.n[`stone${i}`] ?? st); st.removeFromParent(); for (let i = 0; i < 46; i++) { const z = 2.6 + i * 0.44, sd = i % 2 ? 1 : -1, x = L.canalX(z) + sd * (L.CANAL_W + 0.34 + 0.12 * W.rnd()), s = S[i % 5].clone(); s.position.set(x, L.height(x, z) - 0.06, z); s.rotation.y = i * 2.1; s.scale.multiplyScalar(0.55 + 0.4 * W.rnd()); scene.add(s); }
  cast.hero = actor(h, 7.6, -0.9, 0.5); cast.cat = actor(c, 6.7, -0.7, 0.8); cast.granny = actor(g, 8.7, -2.0, -0.6); cast.uncle = actor(u, -9.9, 2.75, 0.2); cast.wl = actor(w, HOME.x, HOME.z, 0.5); cast.pn = actor(p, HOLES[0][0], HOLES[0][1], 1.0); cast.mound = moundMesh(pm); scene.add(cast.mound); cast.umb = um; h.root.add(um.root); cast.kite = k; scene.add(k.root); cast.sheet = W.sheet(); scene.add(cast.sheet); cast.paper = put(pap.root, L.SHRINE.x + 0.3, L.SHRINE.z + 1.15, 0.06, 0.4, 1.15);
  scene.add(buildKite(), buildRings(), buildTaro()); blocks.push(THICKET, mudBlock); cast.wax = actor(wx, NEST.x, NEST.z, 0.35); cast.water = new Water(W.waterMat(T, false)); scene.add(cast.water.group);
  blocks.push([8.7, -2.0, 0.4], uncleBlock); cast.fx = new Fx(T.leaves); scene.add(cast.fx.group);
  const tail = (cast.tail = new Tail()); scene.add(tail.mesh); for (let j = 0; j < 5; j++) { const b = k.n[`bow${j}`]; if (b) { b.removeFromParent(); tail.bows.push(b); scene.add(b); } }
}
/** 洞口的一圈鬆土：看得出牠是從土裡探頭，不是陷進地面 */
function moundMesh(m: THREE.Material) { const g = new THREE.LatheGeometry([[0.0, 0.03], [0.14, 0.04], [0.20, 0.13], [0.26, 0.185], [0.33, 0.195], [0.40, 0.165], [0.46, 0.09], [0.49, 0.0], [0.50, -0.12]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 48), p = g.attributes.position, c = new Float32Array(p.count * 4), A = new THREE.Color('#6b4428'), B = new THREE.Color('#bd8a55'), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), k = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.abs(Math.sin(a * 4.5)); p.setXYZ(i, x * k, p.getY(i) * (r > 0.15 ? 0.80 + 0.34 * Math.abs(Math.sin(a * 4.5 + 0.6)) : 1), z * k); q.copy(A).lerp(B, ss(0.10, 0.30, r)); c.set([q.r, q.g, q.b, 1], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o; }
