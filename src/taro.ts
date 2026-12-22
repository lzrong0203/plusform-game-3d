// 姑婆芋的葉子：土豆仔和蓮霧仔飛的時候撐著當傘，不然看起來像憑空飄起來
import * as THREE from 'three';
import { paint } from './paint';
import { S, cast, type Actor } from './state';
import { nut } from './beasts/peanut';
import { wax } from './beasts/wax';

function leaf() {
  const RN = 7, AN = 64, P: number[] = [], C: number[] = [], id: number[] = [];
  for (let r = 0; r <= RN; r++) for (let a = 0; a <= AN; a++) {
    const t = (a / AN) * Math.PI * 2, d = Math.abs(((t - Math.PI + Math.PI * 3) % (Math.PI * 2)) - Math.PI), R = 0.62 * (1 + 0.16 * Math.cos(t)) * (1 - 0.5 * Math.exp(-((d / 0.26) ** 2))), u = r / RN, vein = Math.abs(((t * 9) / (Math.PI * 2)) % 1 - 0.5) > 0.44 ? 1.28 : 1;      // 後面有一個凹口，像愛心；九條葉脈亮一點
    P.push(Math.cos(t) * R * u, -0.24 * u * u + 0.018 * Math.sin(t * 9) * u, Math.sin(t) * R * u); const c = (0.86 + 0.18 * u) * vein; C.push(c, c, c * 0.9);
    if (r < RN && a < AN) { const k = r * (AN + 1) + a; id.push(k, k + 1, k + AN + 1, k + 1, k + AN + 2, k + AN + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(id); g.computeVertexNormals();
  const o = new THREE.Group(), m = new THREE.Mesh(g, paint({ color: '#5fa845', vertexColors: true, side: THREE.DoubleSide, brush: 0.25, line: 0.8 })), s = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.028, 0.62, 7).translate(0, -0.31, 0), paint({ color: '#86b457', line: 0.8 })); m.castShadow = true; o.add(m, s); o.visible = false; return o;
}
const all: { o: THREE.Group; k: number }[] = [];
export function buildTaro() { const g = new THREE.Group(); for (let i = 0; i < 2; i++) { const o = leaf(); all.push({ o, k: 0 }); g.add(o); } return g; }
export function taroTick(dt: number) {
  const put = (i: number, a: Actor, on: boolean, up: number) => { const l = all[i]; l.k += ((on ? 1 : 0) - l.k) * Math.min(1, dt * 10); l.o.visible = l.k > 0.04; if (!l.o.visible) return; l.o.scale.setScalar(l.k * 0.86); l.o.position.set(a.p.x, a.p.y + up, a.p.z); l.o.rotation.set(0.12 * Math.sin(S.t * 3.1 + i), a.yaw + 0.3 * Math.sin(S.t * 1.7 + i), 0.14 * Math.sin(S.t * 2.6 + i * 2)); };
  put(0, cast.pn, nut.pal && S.flyT < 1.12, 1.36); put(1, cast.wax, wax.follow && S.flyT < 1.14, 1.14);
}
