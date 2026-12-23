// 會動的水：淹水的田埂、屋簷流下來的水柱、傘裡的水、土豆仔挖的小溝、水花
import * as THREE from 'three';
import * as L from './land';
import { windU } from './wind';
import { lightU, paint } from './paint';

export const SPOUT = { x: -6.05, z: -2.78, top: 2.12 };                    // 柑仔店右邊屋簷的水柱
export const DITCH: [number, number][] = [[-13.2, -1.30], [-14.2, -1.45], [-15.2, -1.42], [-16.2, -1.72], [-17.0, -2.12]];   // 小溝：最前面倒水，最後面是蓮霧仔
const LIGHT = 'uniform vec3 uSun,uShade; vec3 lit(vec3 c){ return c*(uSun*.62+uShade*.55); }';
/** 畫布的 alpha 存的是鉛筆線濃度：半透明的水蓋上去要把線一起蓋淡，不能把後面的線加濃 */
const KEEP_LINE = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor } as const;
const mat = (vert: string, frag: string, uniforms: Record<string, { value: unknown }>, o: Partial<THREE.ShaderMaterialParameters> = {}) => new THREE.ShaderMaterial({ uniforms: { uTime: windU.uTime, uSun: lightU.uSun, uShade: lightU.uShade, ...uniforms }, vertexShader: `varying vec2 vU; varying vec3 vP; ${vert}`, fragmentShader: `varying vec2 vU; varying vec3 vP; uniform float uTime; ${LIGHT} ${frag}`, ...(o.transparent ? KEEP_LINE : {}), ...o });
const FLAT = 'void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';

/** 沿著一串點的帶子，貼在地上。uv.x 0–1 是從頭走到尾 */
function ribbon(pts: [number, number][], w: number, lift: number, wob = 0) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))), N = 60, v: number[] = [], u: number[] = [], id: number[] = [];
  for (let i = 0; i <= N; i++) { const k = i / N, p = c.getPointAt(k), t = c.getTangentAt(k), nx = -t.z, nz = t.x, end = Math.min(1, Math.min(k, 1 - k) * 14 + 0.35); for (const s of [-1, 1]) { const q = w * end * (1 + wob * Math.sin(i * 0.55 + s * 2) * 0.35 + wob * Math.sin(i * 0.23 + s) * 0.4), x = p.x + nx * s * q, z = p.z + nz * s * q; v.push(x, L.height(x, z) + lift, z); u.push(k, s * 0.5 + 0.5); } if (i < N) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals(); return { g, N, c };
}

export class Water {
  group = new THREE.Group(); private flood: THREE.Mesh; private spout: THREE.Mesh; private ditch: THREE.Mesh; private flow: THREE.Mesh; curve: THREE.CatmullRomCurve3; bowl: THREE.Mesh;
  private uF = { value: 0 }; private uTail = { value: 0 }; private uA = { value: 0 }; private uSp = { value: 0 }; private slosh = new THREE.Vector2(); private sv = new THREE.Vector2();
  private drops: THREE.InstancedMesh; private dp: { p: THREE.Vector3; v: THREE.Vector3; a: number; s: number; g: number }[] = []; private di = 0;
  constructor(floodMat: THREE.Material) {
    this.flood = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 11.6).rotateX(-Math.PI / 2), floodMat); this.flood.position.set(-10.1, 0, 9.0);
    // 水柱：一條一條往下流的白線，越下面越散
    const sg = new THREE.CylinderGeometry(0.075, 0.15, 1, 14, 8, true).translate(0, 0.5, 0);
    this.spout = new THREE.Mesh(sg, mat(FLAT, 'uniform float uA; void main(){ float x=vU.x*6.2832, s=sin(x*4.+sin(vU.y*5.)*1.2)*.5+.5, d=fract(vU.y*2.2+uTime*3.4+s*.4); vec3 c=mix(vec3(.42,.72,.86),vec3(1.),smoothstep(.35,.95,s)*.8+.2*step(.8,d)); gl_FragColor=vec4(lit(c),uA*(.42+.42*s)*(.75+.25*smoothstep(0.,.3,vU.y))); }', { uA: this.uSp }, { transparent: true, depthWrite: false, side: THREE.DoubleSide })); this.spout.position.set(SPOUT.x, 0, SPOUT.z);
    // 小溝：濕土，上面一層會往前流的水
    const a = ribbon(DITCH, 0.24, 0.018, 0.5), b = ribbon(DITCH, 0.145, 0.034, 0.35); this.curve = b.c; this.ditch = new THREE.Mesh(a.g, paint({ color: '#5d3f2c', brush: 0.35, brushScale: 0.7, line: 0.8, side: THREE.DoubleSide })); this.ditch.receiveShadow = true;
    this.flow = new THREE.Mesh(b.g, mat(FLAT, 'uniform float uF,uTail; void main(){ if(vU.x>uF||vU.x<uTail) discard; float e=abs(vU.y-.5)*2., w=sin(vU.x*70.-uTime*13.+sin(vU.y*7.)*1.4)*.5+.5, tip=smoothstep(uF-.05,uF,vU.x); vec3 c=mix(vec3(.17,.46,.62),vec3(.60,.86,.94),w*.55+.35*smoothstep(.6,1.,e)); c=mix(c,vec3(1.),max(tip*.75,smoothstep(.93,1.,w)*.5)); gl_FragColor=vec4(lit(c),0.); }', { uF: this.uF, uTail: this.uTail }, { side: THREE.DoubleSide }));
    // 傘裡的水：藍藍的一碗，邊緣亮一圈，晃的時候有水波
    this.bowl = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(Math.PI / 2), mat(FLAT, 'uniform float uA; void main(){ vec2 q=vU*2.-1.; float r=length(q), w=sin(r*17.-uTime*7.)*.5+.5, x=sin(q.x*9.+uTime*3.)*sin(q.y*8.-uTime*2.3); vec3 c=mix(vec3(.20,.54,.72),vec3(.56,.84,.94),.35*w*uA+.35*smoothstep(.35,.8,x)+.18); c=mix(c,vec3(1.),smoothstep(.90,.97,r)*.8+smoothstep(.86,.95,x)*.5); gl_FragColor=vec4(lit(c),0.); }', { uA: this.uA }, { side: THREE.DoubleSide })); this.bowl.visible = false;
    this.drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat('varying float vN; void main(){ vU=uv; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(viewMatrix)*mat3(instanceMatrix)*normal).y; gl_Position=projectionMatrix*viewMatrix*w; }', 'varying float vN; void main(){ gl_FragColor=vec4(lit(mix(vec3(.20,.52,.80),vec3(.86,.97,1.),smoothstep(.30,.98,vN))),0.); }', {}), 90);
    for (let i = 0; i < 90; i++) this.dp.push({ p: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), a: 9, s: 0, g: -50 }); this.drops.frustumCulled = false; this.group.add(this.flood, this.spout, this.ditch, this.flow, this.drops);
  }
  /** 水花：n 顆，sp 往旁邊散多快、up 往上噴多快、size 多大 */
  splash(x: number, y: number, z: number, n: number, sp = 1.2, up = 1.8, size = 0.035, dx = 0, dz = 0) {
    const R = Math.random; for (let i = 0; i < n; i++) { const d = this.dp[this.di++ % 90], a = R() * 6.283, q = sp * (0.4 + R() * 0.8); d.p.set(x + Math.cos(a) * 0.06, y, z + Math.sin(a) * 0.06); d.v.set(Math.cos(a) * q + dx, up * (0.6 + R() * 0.7), Math.sin(a) * q + dz); d.a = 0; d.s = size * (0.7 + R() * 0.7); d.g = L.height(x, z); }
  }
  /** flood 田埂淹多深、dig 溝挖到哪、head/tail 水流的頭尾、rain 雨多大、under 水柱被東西接住的高度（沒有就 0） */
  update(dt: number, o: { flood: number; dig: number; head: number; tail: number; rain: number; under: number }) {
    this.flood.visible = o.flood > 0.01; this.flood.position.y = -0.16 + 0.225 * o.flood;
    this.uSp.value = Math.min(1, o.rain * 2.6); this.spout.visible = this.uSp.value > 0.02; const y = Math.max(L.height(SPOUT.x, SPOUT.z), o.under); this.spout.position.y = y; this.spout.scale.set(1, SPOUT.top - y, 1);
    this.ditch.visible = o.dig > 0; this.ditch.geometry.setDrawRange(0, Math.floor(o.dig * 60) * 6); this.uF.value = o.head; this.uTail.value = o.tail; this.flow.visible = o.head > o.tail;
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3();
    this.dp.forEach((d, i) => { if (d.a < 1.4) { d.a += dt; d.v.y -= 9.5 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < d.g && d.v.y < 0) d.a = 9; } const v = d.v.length(); q.setFromUnitVectors(up, n.copy(d.v).normalize()); M.compose(d.p, q, s.set(d.s, d.s * (1 + Math.min(1.4, v * 0.25)), d.s).multiplyScalar(d.a < 1.4 ? 1 : 1e-4)); this.drops.setMatrixAt(i, M); }); this.drops.instanceMatrix.needsUpdate = true;
  }
  /** 傘裡的水面：amt 有多滿、wide 傘口張多開、deep 傘多深、ax/az 人的加速度（水往反方向晃） */
  hold(amt: number, wide: number, deep: number, ax: number, az: number, dt: number) {
    this.bowl.visible = amt > 0.02; const u = (0.10 + 0.80 * amt) ** (1 / 1.75); this.bowl.position.y = 0.30 - 0.30 * deep * u ** 1.75; this.bowl.scale.set(0.845 * u * wide, 1, 0.845 * u * wide);
    this.sv.x += (-this.slosh.x * 70 - this.sv.x * 5 + ax * 1.6) * dt; this.sv.y += (-this.slosh.y * 70 - this.sv.y * 5 + az * 1.6) * dt; this.slosh.addScaledVector(this.sv, dt); this.slosh.clampLength(0, 0.22); this.bowl.rotation.set(this.slosh.y, 0, this.slosh.x); this.uA.value = Math.min(1, this.sv.length() * 0.8 + 0.25);
  }
}
