// LoFi 畫面：下雨天的柑仔店，鏡頭固定、幾乎不動。只給錄影用（tools/lofi/shot.mjs 載入），不會進遊戲。
// 所有動作都是「一圈 LOOP 秒走整數次」，第 0 格和最後一格接得起來；每種天色的同一格動作完全一樣，後製可以直接疊過去。
import * as THREE from 'three';
import * as L from '../../src/land';
import { MOODS, lightU, paint } from '../../src/paint';
import { windU } from '../../src/wind';
import { S, cast } from '../../src/state';
import { R, applyMood, cam, mood, post, render, scene, setMood } from '../../src/stage';
import { camera, look, setCam } from '../../src/camera';
import { Batch } from '../../src/world';
import { charMat } from '../../src/rig';

export const LOOP = 20 * Math.PI, FPS = 30, N = Math.round(LOOP * FPS);         // 風的公式 1.5t、4.1t 都在 20π 秒回到原點
const TAU = Math.PI * 2, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
let u = 0; const wave = (k: number, ph = 0) => Math.sin(TAU * k * u + ph);        // 一圈走 k 次
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 在第 at 秒附近發生一次：升 up 秒、停 hold 秒、降 down 秒 */
const once = (at: number, up: number, hold: number, down: number) => { const t = ((u * LOOP - at) % LOOP + LOOP) % LOOP; return ss(0, up, t) * (1 - ss(up + hold, up + hold + down, t)); };
let seed = 5; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), rr = (a: number, b: number) => a + (b - a) * rnd();

// ---- 三種天色 ----  lamp：店裡的燈多亮；glass：窗戶透出來的光
const base = MOODS.rain;
const SKY: Record<string, { m: typeof base; lamp: number; out: number; glass: number; wet: number; rain: [number, number, number, number] }> = {
  day: { m: { ...base, sun: '#a9b7bf', shade: '#8798b2', haze: '#b4c3cf', sky: '#aebccc', dir: [-0.30, 0.90, 0.36], storm: 0.95, sat: 0.96, exp: 1.10, hazeAmt: 1.35, cloud: 0 }, lamp: 0.50, out: 0.06, glass: 0.22, wet: 0.9, rain: [0.92, 0.96, 1.0, 0.60] },
  dusk: { m: { ...base, sun: '#b98a96', shade: '#6d6a9f', haze: '#c79aa6', sky: '#dba6a8', dir: [-0.42, 0.80, 0.42], storm: 0.55, sat: 1.0, exp: 1.02, hazeAmt: 1.35, cloud: 0 }, lamp: 0.85, out: 0.50, glass: 0.70, wet: 1, rain: [1.0, 0.92, 0.90, 0.60] },
  night: { m: { ...MOODS.night, sun: '#40569a', shade: '#1f2b56', haze: '#25335a', sky: '#35466f', dir: [-0.35, 0.86, 0.38], storm: 0.7, night: 1, sat: 0.94, exp: 0.98, hazeAmt: 1.1, cloud: 0 }, lamp: 1.18, out: 0.76, glass: 1, wet: 1, rain: [0.66, 0.76, 1.0, 0.36] },
};
let sky = SKY.day;

// ---- 店的座標（跟著房子轉的那一點角度）----
export const H0 = L.HOUSES[0], FZ = H0.d / 2, at = (x: number, y: number, z: number) => V(x, y, z).applyAxisAngle(V(0, 1, 0), 0.05).add(V(H0.x, 0.02, H0.z));
export const shop = new THREE.Group(); shop.position.set(H0.x, 0.02, H0.z); shop.rotation.y = 0.05; export const STEP = 0.08;   // 門口台階的高度（店的座標）
export const KEEP = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor } as const;
export const ADD = { ...KEEP, blendDst: THREE.OneFactor, blendDstAlpha: THREE.OneFactor } as const;

// ---- 小道具 ----
export function stool(h: number, w: number, c: string, c2: string) {
  const b = new Batch(), top = new THREE.Shape(), r = w * 0.18, q = w / 2; top.moveTo(-q + r, -q); top.lineTo(q - r, -q); top.quadraticCurveTo(q, -q, q, -q + r); top.lineTo(q, q - r); top.quadraticCurveTo(q, q, q - r, q); top.lineTo(-q + r, q); top.quadraticCurveTo(-q, q, -q, q - r); top.lineTo(-q, -q + r); top.quadraticCurveTo(-q, -q, -q + r, -q);
  b.add(new THREE.ExtrudeGeometry(top, { depth: 0.012, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 6 }).rotateX(-Math.PI / 2), c, new THREE.Matrix4().makeTranslation(0, h - 0.02, 0));
  const g = new THREE.Shape(), a = w * 0.54, t = w * 0.47, y = h - 0.02; g.moveTo(-a, 0); g.lineTo(-a + w * 0.17, 0); g.lineTo(-t + w * 0.20, y * 0.62); g.quadraticCurveTo(-t + w * 0.22, y * 0.78, -t + w * 0.36, y * 0.78); g.lineTo(t - w * 0.36, y * 0.78); g.quadraticCurveTo(t - w * 0.22, y * 0.78, t - w * 0.20, y * 0.62); g.lineTo(a - w * 0.17, 0); g.lineTo(a, 0); g.lineTo(t, y); g.lineTo(-t, y); g.closePath();
  for (let i = 0; i < 4; i++) b.add(new THREE.ExtrudeGeometry(g, { depth: 0.012, bevelEnabled: false }), i % 2 ? c2 : c, new THREE.Matrix4().makeRotationY(i * Math.PI / 2).multiply(new THREE.Matrix4().compose(V(0, 0, w * 0.52), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.05, 0, 0)), V(1, 1, 1))), (p) => 0.55 + 0.45 * Math.min(1, p.y / h + 0.25));
  return b.mesh(paint({ vertexColors: true, ao: true, line: 0.5, brush: 0.1, side: THREE.DoubleSide }));
}
function fan() {
  const b = new Batch(), g = new THREE.CircleGeometry(0.115, 40), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setXYZ(i, x * (1 + 0.10 * (y / 0.115)), y * 0.94, 0.010 * Math.abs(Math.sin(Math.atan2(x, y + 0.13) * 13))); } g.computeVertexNormals();
  b.add(g, '#d8b878', new THREE.Matrix4().makeTranslation(0, 0.20, 0)).add(new THREE.TorusGeometry(0.113, 0.005, 6, 40), '#a9773f', new THREE.Matrix4().makeTranslation(0, 0.20, 0)).add(new THREE.CylinderGeometry(0.008, 0.010, 0.19, 8), '#a9773f', new THREE.Matrix4().makeTranslation(0, 0.015, 0));
  return b.mesh(paint({ vertexColors: true, ao: true, line: 0.4, brush: 0.12, side: THREE.DoubleSide }));
}
/** 貓窩：藍綠底、小白花，後面有一圈靠背。貓是橘的，店裡的光、架子、地板也偏橘黃，底下和背後都要換成對比的顏色才看得清楚（12/23 Steve） */
function cushion(rx: number, rz: number, h: number) {
  const g = new THREE.SphereGeometry(1, 220, 90), p = g.attributes.position, sq = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.hypot(x, z) || 1, a = Math.atan2(z, x), k = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 3.2) + Math.pow(Math.abs(Math.sin(a)), 3.2), 1 / 3.2); p.setXYZ(i, x / l * sq(l, 0.62) * k * rx, y * h / 2 * (y > 0 ? 1 - 0.30 * Math.exp(-l * l * 5) : 1), z / l * sq(l, 0.62) * k * rz); } g.computeVertexNormals();
  const m = new Batch().add(g, '#1f6f6c', undefined, (v) => 0.72 + 0.28 * ss(-h * 0.5, h * 0.2, v.y)).mesh(paint({ vertexColors: true, ao: true, line: 0.4, brush: 0.10 })), P = m.geometry.attributes.position, C = m.geometry.attributes.color, w = new THREE.Color('#e9eef6'), y0 = new THREE.Color('#e8c25a'), st = 0.105;
  const arc = Array.from({ length: 25 }, (_, i) => { const a = Math.PI * (1.02 + 0.96 * i / 24); return V(Math.cos(a) * rx * 0.93, 0.060 + 0.125 * Math.pow(Math.sin(Math.PI * i / 24), 0.7), Math.sin(a) * rz * 1.02); }), back = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 96, 0.062, 28), bp = back.attributes.position, cv = new THREE.CatmullRomCurve3(arc);
  for (let i = 0; i <= 96; i++) { const c = cv.getPointAt(i / 96), k = 0.30 + 0.70 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, 0.04 + 0.92 * i / 96))), 0.45); for (let j = 0; j <= 28; j++) { const q = i * 29 + j; bp.setXYZ(q, c.x + (bp.getX(q) - c.x) * k, c.y + (bp.getY(q) - c.y) * k * (1.35 + 1.55 * Math.pow(Math.sin(Math.PI * i / 96), 0.7)), c.z + (bp.getZ(q) - c.z) * k); } } back.computeVertexNormals();
  const rim = new Batch().add(back, '#2b8580', undefined, (v) => 0.58 + 0.42 * ss(0.0, 0.30, v.y)); for (const e of [arc[0], arc[24]]) rim.add(new THREE.SphereGeometry(0.030, 20, 14).scale(1, 1.3, 1), '#2b8580', new THREE.Matrix4().makeTranslation(e.x, e.y, e.z)); m.add(rim.mesh(paint({ vertexColors: true, ao: true, line: 0.4, brush: 0.10 })));
  for (let i = 0; i < P.count; i++) { if (P.getY(i) < -h * 0.1) continue; const x = P.getX(i), z = P.getZ(i), row = Math.round(z / (st * 0.86)), cx = (Math.round(x / st - (row & 1) / 2) + (row & 1) / 2) * st, dx = x - cx, dz = z - row * st * 0.86, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx) + row; if (d < 0.0065) C.setXYZ(i, y0.r, y0.g, y0.b); else if (d < 0.0135 + 0.0085 * Math.cos(a * 5)) C.setXYZ(i, w.r, w.g, w.b); } return m;
}
/** 阿嬤腿上的竹篩，裡面一堆四季豆 */
function beanAt(b: Batch, x: number, y: number, z: number, a: number, len: number, c: string) { const q = [-1, -0.4, 0.3, 1].map((k) => V(k * len / 2, 0.10 * len * (1 - k * k), 0.05 * len * k * k)); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 10, 0.0062, 7), c, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rr(-0.2, 0.2), a, rr(-0.15, 0.15))), V(1, 1, 1))); }
function basket() {
  const b = new Batch(), R0 = 0.132, pr = [[0.001, 0], [0.09, 0.002], [0.118, 0.014], [R0, 0.040], [R0 + 0.006, 0.044], [R0 - 0.008, 0.043], [0.110, 0.020], [0.09, 0.010], [0.001, 0.008]].map(([x, y]) => new THREE.Vector2(x, y));
  b.add(new THREE.LatheGeometry(pr, 48), '#cf9f5c', undefined, (p) => 0.80 + 0.20 * Math.sign(Math.sin(Math.atan2(p.z, p.x) * 24) * Math.sin(Math.hypot(p.x, p.z) * 210)) * 0.6);
  b.add(new THREE.TorusGeometry(R0 + 0.001, 0.0065, 8, 48).rotateX(Math.PI / 2), '#a8733a', new THREE.Matrix4().makeTranslation(0, 0.042, 0));
  for (let i = 0; i < 26; i++) { const a = rr(0, 6.28), d = 0.070 * Math.sqrt(rnd()); beanAt(b, Math.cos(a) * d, 0.020 + 0.030 * (1 - d / 0.075) + rr(0, 0.006), Math.sin(a) * d, rr(-0.9, 0.9) + (i % 3) * 0.5, rr(0.070, 0.095), ['#6fa544', '#82b552', '#5b9440'][i % 3]); }
  return b.mesh(paint({ vertexColors: true, ao: true, line: 0.4, brush: 0.12, side: THREE.DoubleSide }));
}
export function lampAt(x: number, y: number, z: number, cord: number, s: number) {
  const g = new THREE.Group(), b = new Batch(); b.add(new THREE.CylinderGeometry(0.006, 0.006, cord, 6), '#3a2c24', new THREE.Matrix4().makeTranslation(0, 0.10 * s + cord / 2, 0)).add(new THREE.LatheGeometry([[0.155, -0.035], [0.15, -0.02], [0.105, 0.045], [0.04, 0.085], [0.03, 0.12], [0.001, 0.125]].map(([a, c]) => new THREE.Vector2(a * s, c * s)), 28), '#3f7f63');
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045 * s, 20, 14), new THREE.ShaderMaterial({ uniforms: { k: bulbU }, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float k; void main(){ gl_FragColor=vec4(mix(vec3(.75,.68,.55),vec3(3.2,2.1,1.0),min(1.,k)),0.); }' }));
  bulb.position.y = -0.022 * s; g.add(b.mesh(paint({ vertexColors: true, ao: true, line: 0.6, brush: 0.1, side: THREE.DoubleSide })), bulb); g.position.set(x, y, z); return g;
}
export const bulbU = { value: 0 };

// ---- 店裡的光、窗戶的光 ----
export const glowU = { uLamp: { value: 0 }, uGlass: { value: 0 }, tW: { value: null as THREE.Texture | null },
  pX: { value: [[183, 200.7, 1087.5, 1107.5], [207.5, 225.7, 1114.5, 1132.5], [231.5, 247.5, 1139.5, 1158], [258, 277, 1168.7, 1186], [283, 301.7, 1192.5, 1211], [308, 328, 1217.5, 1238]].map((v) => new THREE.Vector4(...v)) }, pY: { value: [V(97.5, 166.5, 232), V(156.5, 223, 266.5)] } };   // 窗格在貼圖上的位置（像素）
export function glows(tex: THREE.Texture) {
  glowU.tW.value = tex; const W = H0.w, HH = 2.42, X = (k: number) => -W / 2 + k * W;
  const plane = (u0: number, v0: number, u1: number, v1: number, z: number, frag: string, o: object, back = false) => { const g = new THREE.PlaneGeometry(1, 1), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...glowU, r: { value: new THREE.Vector4(u0, v0, u1, v1) } }, vertexShader: 'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 q; uniform sampler2D tW; uniform vec4 r; uniform float uLamp,uGlass; uniform vec4 pX[6]; uniform vec3 pY[2]; void main(){ vec2 w=mix(r.xy,r.zw,q); vec3 c=texture2D(tW,vec2(.010+w.x*.98,.012+w.y*.958)).rgb; ${frag} }`, ...o })); const px = back ? 0.1 : 0, py = back ? 0.12 : 0; m.scale.set(X(u1) - X(u0) + 2 * px, (v1 - v0) * HH + py, 1); m.position.set((X(u0) + X(u1)) / 2, (v0 + v1) / 2 * HH + py / 2, z); m.renderOrder = 2; return m; };
  shop.add(plane(0.330, 0, 0.668, 0.575, FZ - 0.946, 'float d=length((q-vec2(.52,.92))*vec2(1.25,.95)); gl_FragColor=vec4(c*vec3(1.75,1.10,.52)*(1.35*pow(max(0.,1.-d*.62),1.5)+.20),uLamp);', ADD, true));   // 店裡的架子被燈照亮
  shop.add(plane(0.330, 0, 0.668, 0.575, FZ - 0.940, 'float a=smoothstep(.62,.16,q.y)*smoothstep(0.,.10,q.x)*smoothstep(1.,.90,q.x); gl_FragColor=vec4(vec3(.075,.040,.045),a*DARK);'.replace('DARK', P.cat.dark.toFixed(2)), KEEP));   // 架子下半部暗一點，貓才跳得出來
  for (const [a, b] of [[0.118, 0.242], [0.760, 0.897]]) shop.add(plane(a, 0.40, b, 0.84, FZ + 0.012, `vec2 t=vec2((.010+w.x*.98)*1406.,(1.-(.012+w.y*.958))*472.); float px=0.,py=0.; for(int i=0;i<6;i++){ vec2 k=t.x<700.?pX[i].xy:pX[i].zw; px=max(px,smoothstep(k.x-.8,k.x+.8,t.x)*smoothstep(k.y+.8,k.y-.8,t.x)); } for(int i=0;i<3;i++) py=max(py,smoothstep(pY[0][i]-.8,pY[0][i]+.8,t.y)*smoothstep(pY[1][i]+.8,pY[1][i]-.8,t.y)); vec3 s=sqrt(c); float leaf=smoothstep(.10,.22,s.g-s.b)*step(t.x,232.)*step(226.,t.y);
    float d=length((q-vec2(.5,.80))*vec2(.62,.95)), sh=.80+.20*smoothstep(.02,.05,abs(q.y-.36)); vec3 g=mix(vec3(.92,.45,.135),vec3(.42,.165,.05),smoothstep(.05,.95,d))*sh; gl_FragColor=vec4(g+c*.35,px*py*(1.-leaf)*uGlass*.94);`, KEEP));
}

// ---- 雨、屋簷滴水、水花、水漥倒影 ----
const rainU = { uL: { value: 0 }, uCol: { value: new THREE.Vector4(1, 1, 1, .4) } };
function rain() { const K = P.rain, n = K.n;
  const p: number[] = [], a: number[] = [], b: number[] = [], id: number[] = [], HH = 9;
  for (let i = 0; i < n; i++) { const far = i % 3 === 0, z = far ? rr(-13, -3.2) : rr(-2.35, 3.7), x = far ? rr(-22, 0) : rr(-15.5, -4.6), q = [x, z, rnd(), Math.round(LOOP * K.v * rr(0.87, 1.13) / HH)], w = [rr(0.55, 1), rr(0.26, 0.46) * K.len]; for (const s of [0, 1, 2, 3]) { p.push(s & 1, s >> 1, 0); a.push(...q); b.push(...w); } const k = i * 4; id.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(a, 4)); g.setAttribute('aB', new THREE.Float32BufferAttribute(b, 2)); g.setIndex(id);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...KEEP, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide, uniforms: rainU, vertexShader: `attribute vec4 aA; attribute vec2 aB; uniform float uL; varying float vA; varying vec2 vQ; void main(){ vec3 d=normalize(vec3(-.055,-1.,.012)); float y=${HH.toFixed(1)}*(1.-fract(aA.z+aA.w*uL)); vec3 p=vec3(aA.x-(y-2.)*d.x,y,aA.y-(y-2.)*d.z)-d*position.y*aB.y; float cd=length(cameraPosition-p); vec3 s=normalize(cross(d,normalize(cameraPosition-p))); p+=s*(position.x-.5)*(.0042+.0009*cd)*${K.w.toFixed(3)}; vQ=position.xy; vA=aB.x*smoothstep(1.4,3.4,cd)*smoothstep(-.05,.12,y); if(abs(p.x+10.2)<4.0&&p.z<-2.72&&p.z>-7.6&&p.y<3.95) vA=0.; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: 'uniform vec4 uCol; varying float vA; varying vec2 vQ; void main(){ float e=1.-abs(vQ.x*2.-1.); gl_FragColor=vec4(uCol.rgb,vA*uCol.a*e*smoothstep(0.,.35,vQ.y)*smoothstep(1.,.75,vQ.y)); }' })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
}
interface Drip { p: THREE.Vector3; y1: number; n: number; ph: number; s: number }
const drips: Drip[] = [], pats: { x: number; z: number; y: number; n: number; ph: number }[] = []; let dropM: THREE.InstancedMesh, ringM: THREE.InstancedMesh, crownM: THREE.InstancedMesh, ringA: THREE.InstancedBufferAttribute;
const hash = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, G = 9.8;
function water() {
  // 從鏡頭看，雨棚這滴水會不會落在誰的身上
  camera(0); cam.updateMatrixWorld(); const sx = (p: THREE.Vector3) => p.clone().project(cam).x * 960, who = [[P.uncle, 0.36], [P.gran, 0.34], [P.cat, 0.52], [P.hero, 0.36], [P.wl, 0.40]].map(([q, w]) => { const c = q as { x: number; z: number }; return [sx(at(c.x - (w as number), 0.5, c.z)), sx(at(c.x + (w as number), 0.5, c.z))]; });
  const ex = H0.w / 2 + 0.30, ey = 2.42 - 0.42 * 1.25 / FZ + 0.06, ez = FZ + 0.42, AX = 2.95 / 2 + 0.06;
  for (let k = 0; k < 26; k++) { const x = -ex + 0.14 + (k + 0.5) * (ex * 2 - 0.28) / 26; if (Math.abs(x) < AX) continue; const q = at(x, ey - 0.03, ez + 0.03); drips.push({ p: q, y1: Math.abs(x) < W2 ? 0.10 : L.height(q.x, q.z), n: Math.round(rr(16, 40) * P.rain.drip), ph: rnd(), s: rr(0.45, 0.68) }); }
  for (let k = 0; k <= 12; k++) { if (rnd() < 0.15) continue; const q = at(-1.475 + k * 2.95 / 12, 2.42 * 0.93 - 0.42 - 0.19, FZ + 0.99), X = sx(V(q.x, 0.5, q.z)); if (X > Math.min(...who.map((w) => w[0])) && X < Math.max(...who.map((w) => w[1]))) continue; drips.push({ p: q, y1: L.height(q.x, q.z), n: Math.round(rr(14, 34) * P.rain.drip), ph: rnd(), s: rr(0.42, 0.62) }); }
  for (let i = 0; i < P.rain.pats; i++) pats.push({ x: 0, z: 0, y: 0, n: Math.round(rr(46, 84)), ph: rnd() });
  const light = 'uniform vec3 uSun,uShade; uniform float uNight;', un = { uSun: lightU.uSun, uShade: lightU.uShade, uNight: lightU.uNight };
  dropM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), new THREE.ShaderMaterial({ ...KEEP, uniforms: un, vertexShader: 'varying vec3 vN; void main(){ vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: `${light} varying vec3 vN; void main(){ float f=1.-abs(normalize(vN).z), h=smoothstep(.55,.95,dot(normalize(vN),normalize(vec3(-.4,.7,.6)))); gl_FragColor=vec4(mix(uShade,uSun,.6)*(1.0+.3*f)+h*.4,.30+.30*f+.22*h); }` }), drips.length);
  crownM = new THREE.InstancedMesh(dropM.geometry, dropM.material, drips.length * 4 + pats.length * 2);
  const rg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); ringA = new THREE.InstancedBufferAttribute(new Float32Array(drips.length + pats.length), 1); rg.setAttribute('aK', ringA);
  ringM = new THREE.InstancedMesh(rg, new THREE.ShaderMaterial({ ...KEEP, uniforms: un, vertexShader: 'attribute float aK; varying float vK; varying vec2 q; void main(){ q=uv*2.-1.; vK=aK; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: `${light} varying float vK; varying vec2 q; void main(){ float l=length(q), w=.10+.10*vK, r=smoothstep(w,0.,abs(l-(1.-w)))+.45*smoothstep(w*.8,0.,abs(l-.52)); gl_FragColor=vec4(mix(uShade,uSun,.65)*1.25+.12,r*(1.-vK)*(1.-vK)*mix(.62,.50,uNight)); }` }), drips.length + pats.length);
  for (const m of [dropM, crownM, ringM]) { m.frustumCulled = false; m.renderOrder = 5; scene.add(m); }
}
const W2 = H0.w / 2 + 0.15, M = new THREE.Matrix4(), QI = new THREE.Quaternion(), Z0 = new THREE.Matrix4().makeScale(0, 0, 0);
function moveWater() {
  let c = 0; const T = u * LOOP;
  drips.forEach((d, i) => {
    const per = LOOP / d.n, a = ((d.ph + d.n * u) % 1) * per, fall = Math.sqrt(2 * Math.max(0.05, d.p.y - d.y1) / G), hang = per - fall; let s = 0.017 * d.s, y = d.p.y, st = 1, thin = 1;
    if (a < hang) { const g = ss(hang * 0.15, hang, a); s *= 0.10 + 0.90 * ss(hang * 0.72, hang, a); st = 1 + 0.45 * ss(hang * 0.8, hang, a); y -= 0.02 * g; } else { const f = a - hang; y -= 0.5 * G * f * f; st = 1.4 + 11 * f; thin = 1 - 0.55 * ss(0, 0.2, f); }
    dropM.setMatrixAt(i, M.compose(V(d.p.x, y, d.p.z), QI, V(s * thin, s * st, s * thin))); const k = a / 0.62, ok = k < 1 && d.y1 >= 0; ringA.setX(i, Math.min(1, k)); ringM.setMatrixAt(i, ok ? M.compose(V(d.p.x, d.y1 + 0.014, d.p.z), QI, V(0.03 + 0.17 * k, 1, 0.03 + 0.17 * k)) : Z0);
    for (let j = 0; j < 4; j++) { const an = j * 1.57 + d.ph * 9, q = a / 0.30, r = 0.02 + 0.10 * q; crownM.setMatrixAt(c++, q < 1 ? M.compose(V(d.p.x + Math.cos(an) * r, d.y1 + 0.01 + 0.34 * q * (1 - q), d.p.z + Math.sin(an) * r), QI, V(1, 1, 1).multiplyScalar(0.007 * (1.2 - q))) : Z0); }
  });
  pats.forEach((q, i) => {
    const w = q.ph + q.n * u, cy = Math.floor(w) % q.n, f = w - Math.floor(w), k = f * (LOOP / q.n) / 0.5, x = -15.2 + 10.6 * hash(i, cy), z = -2.25 + 5.6 * Math.pow(hash(i + 0.5, cy), 0.85), y = L.height(x, z), e = 0.05 + 0.06 * hash(i, 7), j = drips.length + i;
    ringA.setX(j, Math.min(1, k)); ringM.setMatrixAt(j, k < 1 ? M.compose(V(x, y + 0.014, z), QI, V(0.02 + e * k, 1, 0.02 + e * k)) : Z0);
    for (let g = 0; g < 2; g++) { const an = g * 3.1 + i, t = k * 1.9; crownM.setMatrixAt(c++, t < 1 ? M.compose(V(x + Math.cos(an) * 0.05 * t, y + 0.01 + 0.26 * t * (1 - t), z + Math.sin(an) * 0.05 * t), QI, V(1, 1, 1).multiplyScalar(0.0055 * (1.2 - t))) : Z0); }
  }); void T;
  ringA.needsUpdate = dropM.instanceMatrix.needsUpdate = crownM.instanceMatrix.needsUpdate = ringM.instanceMatrix.needsUpdate = true;
}
/** 濕地倒影：從地面底下的鏡像鏡頭再畫一次，貼回地上，越斜越亮，有水漥的地方最清楚 */
const mir = new THREE.PerspectiveCamera(), mirT = new THREE.WebGLRenderTarget(1280, 720, { type: THREE.HalfFloatType }), PLANE = 0.055; export const wetU = { tM: { value: mirT.texture }, uM: { value: new THREE.Matrix4() }, uL: { value: 0 }, uWetK: { value: 1 }, uRing: { value: 1 }, uFar: { value: 0 }, uPud: { value: 0 }, uHit: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 9, 0)) }, tB: lightU.uBrush, uNight: lightU.uNight }; export let wetM: THREE.Mesh; export const mirSize = (w: number, h: number) => mirT.setSize(w, h);
export function wet() {
  const g = new THREE.PlaneGeometry(15, 7.4, 90, 48).rotateX(-Math.PI / 2).translate(-9.8, 0, 1.45), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, L.height(P.getX(i), P.getZ(i)) + 0.010);
  wetM = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...KEEP, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: wetU, vertexShader: 'uniform mat4 uM; varying vec4 vM; varying vec3 vP; void main(){ vP=position; vM=uM*vec4(position.x,.055,position.z,1.); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`varying vec4 vM; varying vec3 vP; uniform sampler2D tM,tB; uniform float uL,uWetK,uNight,uRing,uFar,uPud; uniform vec4 uHit[8];   // uFar：遠處像鏡子、近處看得到地面（第六集用）；uHit：腳落地的漣漪（x、z、過了幾秒、多大力）
    vec2 hits(vec2 p){ vec2 o=vec2(0.); for(int i=0;i<8;i++){ vec4 h=uHit[i]; if(h.w<=0.||h.z>.8) continue; vec2 d=p-h.xy; float l=length(d), k=1.-h.z/.8, e=(l-.05-.24*h.w-h.z*.42)/.046; o+=d/max(l,.001)*h.w*k*k*(e*exp(-e*e)+.45*(e+2.6)*exp(-(e+2.6)*(e+2.6))); } return o; }
    float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    vec2 ring(vec2 p,float s,float n){ vec2 c=floor(p*s),f=fract(p*s)-.5; float h=h2(c), a=fract(uL*floor(n*(.8+.4*h))+h2(c+7.)), l=length(f-(vec2(h2(c+3.),h2(c+5.))-.5)*.4); return normalize(f+.001)*smoothstep(.07,.0,abs(l-a*.42))*(1.-a)*(1.-a); }
    void main(){ vec2 p=vP.xz; float pn=texture2D(tB,p*vec2(.052,.085)+.21).r-.5+.35*(texture2D(tB,p*vec2(.16,.24)).r-.5)+uPud, fine=texture2D(tB,p*.9).r-.5;
      float rz=.9*sin(p.x*.11+.4), dR=abs(p.y-rz)+fine*.5, road=max(1.-smoothstep(1.5,2.0,dR),1.-smoothstep(.2,1.3,max(abs(p.x+10.2)-3.6,abs(p.y+2.6)-1.2)+fine*.6)); if(uPud>0.) road=max(road,.96*(1.-smoothstep(2.7,3.5,p.y+fine))*(1.-smoothstep(.85,1.75,abs(p.x+9.95)+fine*.8)));
      float pud=smoothstep(.045,.105,pn+fine*.03), damp=.30+.34*smoothstep(-.12,.06,pn);
      vec2 rn=(ring(p,2.6,58.)+ring(p+4.3,3.7,71.))*uRing; vec2 uv=vM.xy/vM.w; vec2 hp=hits(p); vec2 off=rn*.012*pud+vec2(fine*.010*(1.-pud),0.)+hp*.030;
      vec3 c=vec3(0.); float w=0.; for(int i=-3;i<=3;i++){ float k=float(i), g=exp(-k*k*.18); c+=texture2D(tM,uv+off+vec2(fine*.004*k,k*mix(.011,.0022,pud)*(1.-.55*uFar*smoothstep(.46,.20,normalize(cameraPosition-vP).y)))).rgb*g; w+=g; } c/=w;
      vec3 V=normalize(cameraPosition-vP); float fr=.16+.84*pow(1.-max(0.,V.y),3.2); float a=clamp(fr*mix(damp*.62,.96,pud)*road*uWetK,0.,.92);
      float far=smoothstep(.46,.20,V.y); a=mix(a,clamp(mix(mix(.10,.20,pud),mix(.42,.94,pud),far)*road*uWetK,0.,.94),uFar); float hl=length(hp); a=clamp(a+hl*mix(1.5,.35,pud)*road,0.,.94);
      c=mix(c,c*vec3(.86,.92,1.02),.5); gl_FragColor=vec4(c*mix(.92,1.05,uNight)*(1.+uFar*.18*far)+length(rn)*pud*.10+vec3(.86,.90,1.)*(max(0.,-hp.y)*mix(1.5,.75,pud)+hl*mix(.55,.35,pud)-max(0.,hp.y)*mix(.9,.0,pud)),a*smoothstep(5.1,3.4,p.y)*smoothstep(-17.2,-15.6,p.x)*smoothstep(-2.4,-4.0,p.x)); }` })); wetM.renderOrder = 1; scene.add(wetM);
}
export const hideInMirror: THREE.Object3D[] = [];
export function mirror() {
  const e = cam.position, t = look; mir.fov = cam.fov; mir.aspect = cam.aspect; mir.near = cam.near; mir.far = cam.far; mir.updateProjectionMatrix(); mir.position.set(e.x, 2 * PLANE - e.y, e.z); mir.up.set(0, 1, 0); mir.lookAt(t.x, 2 * PLANE - t.y, t.z); mir.updateMatrixWorld(true);
  wetU.uM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse);
  const was = hideInMirror.map((o) => o.visible); hideInMirror.forEach((o) => (o.visible = false)); R.setRenderTarget(mirT); R.render(scene, mir); hideInMirror.forEach((o, i) => (o.visible = was[i]));
}

// ---- 角色 ----
export type Rot = [number, number?, number?]; export const rot = (o: THREE.Object3D | undefined, [x, y = 0, z = 0]: Rot) => o?.rotation.set(x, y, z);
export const face = (n: Record<string, THREE.Object3D>, eyes: 'eyes' | 'eyesShut' | 'eyesHappy', mouth: 'mouthSoft' | 'mouthOpen' | 'mouthOh' | '') => { for (const k of ['eyes', 'eyesShut', 'eyesHappy']) if (n[k]) n[k].visible = k === eyes; for (const k of ['mouthSoft', 'mouthOpen', 'mouthOh']) if (n[k]) n[k].visible = k === mouth; };
export const put = (a: { rig: { root: THREE.Object3D } }, x: number, y: number, z: number, yaw: number, s = 1) => { const r = a.rig.root; r.position.copy(at(x, y, z)); r.rotation.set(0, yaw + 0.05, 0); r.scale.setScalar(s); r.visible = true; };
/** 第幾版小動作：1＝一般；2＝阿伯打瞌睡、貓伸懶腰；3＝最安靜，女孩閉眼聽雨。三版第 0 格的姿勢一樣，可以互相接 */
let take = 1, hid = 0;
const BLINK = [3.1, 7.4, 11.9, 12.4, 17.8, 23.0, 28.6, 33.1, 37.9, 38.4, 44.2, 49.7, 55.3, 60.1];
const PICK: Record<number, number[]> = { 1: [3.5, 9, 14.5, 20, 33, 38.5, 45, 51], 2: [4, 10, 16, 22, 40, 46, 52], 3: [6, 13, 53] };
let fanM: THREE.Mesh, trayM: THREE.Mesh;
/** 位置和姿勢都集中在這裡，方便調 */
export const P = {
  // 雨：n 幾條、a 多濃、len 多長、w 多粗、v 落多快（公尺／秒）、pats 地上水花幾個、drip 屋簷滴水快慢。12/23 Steve：「雨水會不會太大？」第一次錄的是 1150／1／1／1／8.3／210／1，現在是小雨
  rain: { n: 560, a: 0.78, len: 0.72, w: 0.88, v: 7, pats: 120, drip: 0.7 },
  hero: { x: 0.78, z: FZ + 0.22, yaw: -0.34, seat: 0.22, leg: [-1.50, 0, 0.10], shin: [0.80, 0, 0], arm: [-0.62, 0, -0.02], fore: [-0.30, 0, 0.42] }, uncle: { x: -1.42, z: FZ + 0.14, yaw: -0.06, seat: 0.27, hem: -0.175, leg: [-1.22, -0.05, 0.14], shin: [1.12, 0, 0] }, cat: { x: 0.17, z: FZ + 0.34, yaw: -1.05, dark: 0.80, lift: 0.052, tail: [-0.12, -1.12, 0], curl: -0.40 }, wl: { x: 1.38, z: FZ + 0.26, yaw: -0.30 }, pn: { x: -2.12, z: FZ + 0.36, yaw: 0.20, tilt: [-0.12, 0, 0.42], y: 0.02, dx: 0.02 }, wax: { x: 3.40, z: FZ + 0.42, yaw: -0.70 },
  gran: { x: -0.62, z: FZ + 0.02, yaw: 0.26, seat: 0.24, arm: [-0.657, 0.065, 0.432, -0.316, 0.015, 0.578], dip: [-0.826, 0.097, 0.733, -0.057, -0.069, 0.184], snap: [-0.779, 0.080, 0.572, -0.314, 0.009, 0.618], tray: [0, 0.092, 0.225] },
};
function people() {
  const { hero, uncle, granny, cat, wl, pn, wax } = cast, br = wave(16), slow = wave(4), sl2 = wave(3, 1.1);
  { const n = hero.rig.n, q = P.hero, V1 = take === 1, up = V1 ? 0.55 * once(6, 3, 12, 4) + 0.5 * once(38, 3, 9, 4) : take === 2 ? 0.60 * once(9, 3, 9, 3) + 0.4 * once(44, 3, 7, 4) : 0.15 * once(5, 4, 44, 5), side = V1 ? once(27, 2.4, 5, 3) : 0, nudge = take === 2 ? once(28, 2.2, 7, 3) : 0, hush = take === 3 && u * LOOP > 6.5 && u * LOOP < 55, glad = take === 2 && u * LOOP > 31 && u * LOOP < 36.5; put(hero, q.x, STEP, q.z, q.yaw); n.body.position.y = q.seat + 0.045 + 0.002 * br; rot(n.body, [0.05 + 0.008 * br, 0, 0]);
    const sw = 0.10 * wave(20) * (take === 3 ? 0.35 * (1 - once(4, 3, 48, 4)) : take === 2 ? 0.35 + 1.0 * once(10, 3, 12, 4) : 0.35 + 0.65 * once(9, 3, 20, 5)); const [a, b, c] = q.leg, [d, e, f] = q.shin; rot(n.legL, [a, b, c]); rot(n.legR, [a, -b, -c]); rot(n.shinL, [d + sw, e, f]); rot(n.shinR, [d - sw, -e, -f]);
    { const [a, b, c] = q.arm, [d, e, f] = q.fore; rot(n.armL, [a, b, c]); rot(n.foreL, [d, -e, -f]); rot(n.armR, [a, -b, -c]); rot(n.foreR, [d, e, f]); }
    rot(n.head, [-0.04 - 0.20 * up + 0.26 * side + 0.012 * br, 0.07 * slow - 0.10 * up - 0.22 * side - 0.55 * nudge, 0.05 * sl2 + 0.05 * side + (take === 3 ? 0.10 * once(8, 5, 36, 6) : 0)]); face(n, BLINK.some((b) => { const t = u * LOOP - b; return t > 0 && t < 0.14; }) ? 'eyesShut' : hush ? 'eyesShut' : glad ? 'eyesHappy' : 'eyes', 'mouthSoft');
    rot(n.hairL, [0.012 * wave(9), 0, 0.02 * wave(7)]); rot(n.hairR, [0.012 * wave(9, 1), 0, 0.02 * wave(7, 0.6)]); rot(n.hairB, [0.015 * wave(8), 0, 0]); rot(n.ahoge, [0.06 * wave(11), 0, 0.08 * wave(9, 2)]); }
  { const n = uncle.rig.n, q = P.uncle, nap = take === 2 ? once(12, 5, 27, 1.2) : 0, dip = take === 2 ? 0.16 * once(19, 2.4, 0.2, 0.5) + 0.20 * once(26, 2.8, 0.3, 0.5) + 0.22 * once(34.5, 3.2, 0.4, 0.5) : 0, calm = take === 3 ? once(3, 4, 46, 5) : 0, f = (take === 1 ? 0.25 + 0.75 * Math.max(once(2, 2, 14, 3), once(34, 2, 12, 3)) : take === 2 ? 0.25 + 0.75 * Math.max(once(2, 2, 5, 4), once(47, 2, 7, 3)) : 0.25) * (1 - nap) * (1 - calm), w = wave(52) * f; put(uncle, q.x, STEP, q.z, q.yaw); n.body.position.y = q.seat + 0.09 + 0.002 * br; rot(n.body, [0.06 + 0.008 * br, 0, 0]);
    const [la, lb, lc] = q.leg, [sa, sb, sc] = q.shin; rot(n.legL, [la, lb, lc]); rot(n.legR, [la, -lb, -lc]); rot(n.shinL, [sa, sb, sc]); rot(n.shinR, [sa, -sb, -sc]); rot(n.armL, [-0.52, 0, 0.0]); rot(n.foreL, [-0.50, 0, -0.42]); rot(n.armR, [-0.42, 0, -0.02]); rot(n.foreR, [-0.92 + 0.13 * w + 0.34 * nap + 0.12 * calm, 0, 0.42 + 0.06 * w]);
    rot(n.head, [0.03 + 0.015 * br + 0.20 * nap + dip, 0.06 * slow, 0.03 * sl2 + 0.05 * nap]); face(n, nap > 0.5 ? 'eyesShut' : 'eyesHappy', 'mouthSoft'); }
  { const n = granny.rig.n, q = P.gran, pick = Math.max(...PICK[take].map((t) => once(t, 0.9, 0.5, 1.0))), snap = Math.max(...PICK[take].map((t) => once(t + 1.9, 0.25, 0.1, 0.5))), see = take === 1 ? once(26, 2, 4, 2.4) : 0, look2 = take === 2 ? once(29.5, 2, 5.5, 2.4) : 0, rest = take === 3 ? once(20, 3, 26, 4) : 0; put(granny, q.x, STEP, q.z, q.yaw); n.body.position.y = q.seat + 0.09 + 0.002 * wave(15, 1); rot(n.body, [0.07 + 0.007 * wave(15, 1), 0, 0]);
    rot(n.legL, [-1.30, 0.20, 0.03]); rot(n.legR, [-1.30, -0.20, -0.03]); rot(n.shinL, [1.22]); rot(n.shinR, [1.22]); const J = (dip: number, sn: number) => q.arm.map((v, i) => v + (q.dip[i] - v) * dip * (1 - sn) + (q.snap[i] - v) * sn), l = J(0.25 * pick, snap), r = J(pick, snap);   // 手臂的角度是用手要碰到籃子的位置算出來的
    rot(n.armL, [l[0], -l[1], -l[2]]); rot(n.foreL, [l[3], -l[4], -l[5]]); rot(n.armR, [r[0], r[1], r[2]]); rot(n.foreR, [r[3], r[4], r[5]]);
    rot(n.head, [0.26 - 0.20 * see - 0.12 * look2 - 0.22 * rest + 0.05 * pick + 0.010 * wave(15, 1), 0.04 * wave(3, 2) + 0.42 * see - 0.62 * look2 + 0.10 * rest, 0.03 * wave(4, 0.6)]); face(n, 'eyesHappy', 'mouthSoft'); }
  { const n = cat.rig.n, q = P.cat, st = take === 2 ? once(39, 1.6, 1.8, 2.2) : 0; put(cat, q.x, STEP + q.lift, q.z, q.yaw); n.body.position.y = 0.105; rot(n.body, [0, 0, 0.06]); (n.torso ?? n.body_m)?.scale.set(1.03 + 0.012 * br, 1 + 0.022 * br, 1); for (const k of ['legFL', 'legFR']) rot(n[k], [-1.35 - 0.20 * st]); for (const k of ['legBL', 'legBR']) rot(n[k], [1.25]);
    rot(n.head, [0.22 - 0.42 * st, 0.45 - 0.2 * st, 0.06]); n.head.position.y = (n.head.userData.y ??= n.head.position.y) - 0.075 + 0.035 * st + 0.003 * br; face(n, 'eyesShut', ''); const tw = (take === 2 ? [15, 15.6, 33] : take === 3 ? [30] : [21, 21.6, 50]).reduce((k, t) => k + once(t, 0.08, 0.05, 0.12), 0); rot(n.earL, [0, 0, -0.35 * tw]); rot(n.earR, [0, 0, 0]);
    rot(n.tail0, q.tail as Rot); for (let i = 1; i < 6; i++) rot(n[`tail${i}`], [0.03, q.curl + (0.05 * wave(6, -i * 0.7) + 0.10 * (take === 3 ? 0 : take === 2 ? once(20, 1.5, 0.5, 2) + once(41, 1.2, 0.6, 2) : once(30, 1.5, 0.5, 2))) * (i / 5), 0.0]); }
  const doze = (a: typeof wl, q: { x: number; z: number; yaw: number }, k: number, ph: number, tilt: Rot) => { const n = a.rig.n, b = wave(k, ph); put(a, q.x, STEP, q.z, q.yaw); n.body.position.y = (n.body.userData.y ??= n.body.position.y) - 0.03; rot(n.body, tilt); n.body.rotation.z += 0.012 * wave(4, ph); n.body.scale.set(1.02 + 0.014 * b, 0.985 + 0.024 * b, 1.02 + 0.014 * b); if (n.crown) rot(n.crown, [0.05 + 0.03 * wave(5, ph), 0, 0.04 * wave(6, ph)]); face(n, 'eyesShut', 'mouthSoft'); };
  doze(wl, P.wl, 15, 0.8, [0.02, 0, 0.17]); doze(pn, P.pn, 17, 2.0, P.pn.tilt as Rot); pn.rig.n.body.position.y = P.pn.y; pn.rig.root.position.copy(at(P.pn.x + P.pn.dx, STEP, P.pn.z));
  { doze(wax, P.wax, 16, 3.1, [0, 0, 0]); put(wax, P.wax.x, STEP, P.wax.z, P.wax.yaw); face(wax.rig.n, 'eyesHappy', 'mouthSoft'); }
}

/** 屋簷最前排的圓瓦：遊戲裡是單色的，固定鏡頭看久了像塑膠管。加上跟後排屋瓦一樣的斑駁、白斑和一圈圈的瓦痕（只染磚紅色、只在屋簷那個高度） */
export const TFN = `float tH(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float tN(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(tH(i),tH(i+vec3(1,0,0)),f.x),mix(tH(i+vec3(0,1,0)),tH(i+vec3(1,1,0)),f.x),f.y),mix(mix(tH(i+vec3(0,0,1)),tH(i+vec3(1,0,1)),f.x),mix(tH(i+vec3(0,1,1)),tH(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float tFbm(vec3 p){ return tN(p)*.55+tN(p*2.1+5.)*.29+tN(p*4.3+11.)*.16; }`;
export const TILE = `#if defined( USE_COLOR_ALPHA )
  { float hot=step(vColor.g*2.6,vColor.r)*step(vColor.b*3.4,vColor.r)*smoothstep(1.86,1.92,vWP.y)*smoothstep(2.64,2.58,vWP.y)*step(-3.35,vWP.z)*smoothstep(-14.6,-14.5,vWP.x)*smoothstep(-5.8,-5.9,vWP.x);
    if(hot>.01){ vec3 q=vWP*vec3(1.,1.,1.); float a=tFbm(q*4.6+3.), b=tFbm(q*11.+9.), c=tFbm(q*23.), len=(vWP.z-vWP.y)*3.1+a*.35, ring=smoothstep(.055,.015,abs(fract(len)-.5));
      vec3 t=vec3(1.10+.55*(b-.5)); t=mix(t,vec3(1.45,2.30,2.90),smoothstep(.50,.66,a*.6+b*.4)*.42); t=mix(t,vec3(1.75,3.1,4.2),smoothstep(.62,.72,c)*.30); t*=1.-.32*smoothstep(.40,.28,c*.5+b*.5); t*=1.-.34*ring; diffuseColor.rgb*=mix(vec3(1.),t,hot); } }
#endif`;
/** 坐著、躺著的東西底下壓一圈軟軟的影子，才不會像浮著 */
function contact() {
  const m = new THREE.ShaderMaterial({ ...KEEP, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; void main(){ float a=smoothstep(1.,.25,length(q)); gl_FragColor=vec4(.07,.045,.07,a*.50); }' });
  for (const [x, z, w, d] of [[P.hero.x - 0.06, P.hero.z + 0.10, 0.30, 0.25], [P.uncle.x, P.uncle.z, 0.24, 0.20], [P.uncle.x, P.uncle.z + 0.24, 0.17, 0.09], [P.cat.x, P.cat.z, 0.36, 0.17], [P.gran.x, P.gran.z, 0.24, 0.20], [P.gran.x + 0.08, P.gran.z + 0.24, 0.17, 0.09], [P.wl.x, P.wl.z, 0.36, 0.24], [P.pn.x - 0.02, P.pn.z, 0.36, 0.17], [P.wax.x, P.wax.z, 0.25, 0.18], [2.07, FZ + 0.46, 0.36, 0.10], [2.88, FZ + 0.48, 0.36, 0.10], [-2.62, FZ + 0.34, 0.20, 0.17]]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m); g.scale.set(w, 1, d); g.position.set(x, STEP + 0.004, Math.min(z, FZ + 0.59 - d * 0.6)); g.renderOrder = 1; shop.add(g); }
}

export function setup(name: string, view: number[], SS = 2, ver = 1) {
  take = ver;
  (window as any).__freeze = true; sky = SKY[name]; MOODS.lofi = sky.m; setMood('lofi'); setCam(view); S.flash = S.swirl = S.eyes = 0; S.rain = 0;
  for (const o of [cast.kite.root, cast.tail.mesh, ...cast.tail.bows, cast.paper, cast.sheet, cast.mound, cast.fx.group, cast.water.group]) o.visible = false;
  // 遊戲裡的小卡片：兩張凳子收掉（這裡另外做立體的）；兩個水果箱往店裡退，才整個放在台階上；綠葉盆栽移到蓮霧仔後面
  const MOVE: [number, number, number[] | null][] = [[-11.95, -2.72, null], [-12.55, -2.45, null], [-7.35, -2.75, [-7.35, 0.10, -2.94]], [-8.15, -2.85, [-8.15, 0.10, -2.92]], [-6.85, -3.0, [-6.62, 0.10, -3.26]]]; let moved = 0;
  scene.traverse((o) => { const m = o as THREE.InstancedMesh; if (!m.isInstancedMesh) return; const q = new THREE.Matrix4(), p = V(0, 0, 0); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, q); p.setFromMatrixPosition(q); const w = MOVE.find(([x, z]) => Math.abs(p.x - x) < 0.01 && Math.abs(p.z - z) < 0.01); if (!w) continue; m.setMatrixAt(i, w[2] ? q.setPosition(w[2][0], w[2][1], w[2][2]) : Z0); m.instanceMatrix.needsUpdate = true; moved++; } }); if (moved !== 5) console.error('要移的小卡片數量不對', moved);
  // 電線剛好橫過屋頂像一條裂縫，隔壁鐵皮棚只露一角像破洞：都收起來（12/23 Codex 檢查）
  scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh) return; m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox!.getSize(V(0, 0, 0)); if ((q.x > 40 && q.y < 6 && q.y > 3 && q.z < 4 && !m.frustumCulled) || (Math.abs(m.position.x - L.SHED.x) < 0.01 && Math.abs(m.position.z - L.SHED.z) < 0.01)) { m.visible = false; hid++; } }); if (hid !== 2) console.error('要收起來的東西數量不對', hid);
  for (let i = 0; i < 5; i++) windU.uPush.value[i].set(0, 0, 0, 0); for (const f of windU.uFeet.value) f.set(0, -99, 0, 0); windU.uShow.value = 0; windU.uShelter.value.set(0, 0, 0, 0);
  // 天空的雲停住，循環才接得起來
  cast.sky.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (m?.uniforms?.uTime) m.uniforms.uTime = { value: 40 }; });
  scene.add(shop); let wall: THREE.Texture | null = null; scene.traverse((o) => { const m = ((o as THREE.Mesh).material as THREE.MeshLambertMaterial)?.map; if (m && (m.image as HTMLImageElement)?.width === 1406) wall = m; }); if (wall) glows(wall); else console.error('找不到店面貼圖');
  const s1 = stool(0.27, 0.27, '#4f86c6', '#3f72ad'), s2 = stool(P.uncle.seat, 0.30, '#d9523c', '#bf4431'); s1.position.set(P.hero.x, STEP, P.hero.z - 0.02); s1.rotation.y = P.hero.yaw; s1.position.set(-2.62, STEP, FZ + 0.34); s2.position.set(P.uncle.x, STEP, P.uncle.z - 0.02); s2.rotation.y = P.uncle.yaw; shop.add(s1, s2); const s4 = stool(P.hero.seat, 0.25, '#b77d45', '#9d6838'); s4.position.set(P.hero.x, STEP, P.hero.z - 0.02); s4.rotation.y = P.hero.yaw; shop.add(s4);
  shop.add(lampAt(-0.1, 1.18, FZ - 0.45, 0.2, 0.8));
  fanM = fan(); const hr = cast.uncle.rig.n.foreR; hr.add(fanM); fanM.position.set(-0.01, -0.20, 0.05); fanM.rotation.set(1.42, 0, -0.25);
  const s3 = stool(P.gran.seat, 0.28, '#4f86c6', '#3f72ad'); s3.position.set(P.gran.x, STEP, P.gran.z - 0.02); s3.rotation.y = P.gran.yaw; shop.add(s3);
  for (const k of ['L', 'R']) { const b = new Batch(); b.add(new THREE.SphereGeometry(0.093, 32, 22).scale(0.98, 0.90, 0.98), '#7a4c58', undefined, (p) => 0.86 + 0.14 * Math.min(1, Math.max(0, p.y / 0.09 + 0.6))); const m = b.mesh(paint({ vertexColors: true, ao: true, kind: 'char', line: 0.4, brush: 0.08 })); m.position.set(0, -0.004, -0.012); cast.granny.rig.n['shin' + k].add(m); }
  for (const k of ['L', 'R']) { const b = new Batch(); b.add(new THREE.SphereGeometry(0.108, 32, 16).scale(1, 0.30, 1), '#6b6638'); const m = b.mesh(paint({ vertexColors: true, ao: true, kind: 'char', line: 0.2, brush: 0.08 })); m.position.set(0, P.uncle.hem, 0); cast.uncle.rig.n['leg' + k].add(m); }   // 短褲的褲管裡面
  trayM = basket(); cast.granny.rig.n.body.add(trayM); trayM.position.set(...(P.gran.tray as [number, number, number])); trayM.rotation.x = 0.06;
  const pad = cushion(0.37, 0.205, 0.10); pad.position.set(P.cat.x + 0.02, STEP + 0.040, P.cat.z + 0.02); pad.rotation.y = 0.03; shop.add(pad);
  // 收起來的紅傘靠在門邊
  const um = cast.umb.root; shop.add(um); for (const [k, v] of [['canopy', false], ['furled', true]] as const) if (cast.umb.n[k]) cast.umb.n[k].visible = v; um.scale.setScalar(0.62); um.position.set(1.30, 0.60, FZ + 0.12); um.rotation.set(Math.PI - 0.14, 0, 0.10);
  void charMat; contact(); rain(); water(); wet(); hideInMirror.push(wetM, dropM, crownM, ringM); scene.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g?.getAttribute?.('aM')) hideInMirror.push(o); });
  const done = new Set<THREE.Material>(); scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (!m || o === cast.sign || done.has(m) || !(m as THREE.MeshLambertMaterial).isMeshLambertMaterial) return; done.add(m); const was = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey.bind(m); m.onBeforeCompile = (s, r) => { was(s, r); s.fragmentShader = s.fragmentShader.replace('L.w*pow', 'L.w*(1.-.90*smoothstep(1.98,2.40,vWP.y))*pow').replace('float gAO; vec3 gGlow;', `float gAO; vec3 gGlow;\n${TFN}`).replace('gAO=1.; gGlow=vec3(0.);', `gAO=1.; gGlow=vec3(0.);\n${TILE}`); }; m.customProgramCacheKey = () => key() + 'L7'; m.needsUpdate = true; });
  R.setPixelRatio(SS); R.setSize(1920, 1080, false); post.size(1920 * SS, 1080 * SS); cam.aspect = 16 / 9; cam.updateProjectionMatrix();
  scene.traverse((o) => { const l = o as THREE.DirectionalLight; if (l.isDirectionalLight) { l.shadow.mapSize.set(4096, 4096); l.shadow.map?.dispose(); l.shadow.map = null; Object.assign(l.shadow.camera, { left: -10, right: 10, top: 9, bottom: -8 }); l.shadow.camera.updateProjectionMatrix(); l.shadow.radius = 4; } });
}
export function tick(f: number) {
  u = ((f % N) + N) % N / N; const t = u * LOOP, lp = lightU.uLamps.value; S.t = t; windU.uTime.value = t; windU.uBreeze.value = 0.13; windU.uGust.value.set(-99, 1, 0, 0);
  people(); moveWater(); rainU.uL.value = wetU.uL.value = u; camera(0); applyMood(0); cast.sign.rotation.x = 0.012 * wave(14); cast.sky.position.x = Math.min(0, cam.position.x + 12);
  const fl = 1 + 0.015 * wave(37) + 0.012 * wave(61, 1); glowU.uLamp.value = sky.lamp * fl; glowU.uGlass.value = sky.glass * fl; bulbU.value = sky.out + 0.15; wetU.uWetK.value = sky.wet; rainU.uCol.value.set(sky.rain[0], sky.rain[1], sky.rain[2], sky.rain[3] * P.rain.a);
  const a = at(-0.1, 1.05, FZ - 0.40), b = at(0.05, 1.62, FZ + 0.62); lp[0].set(a.x, a.y, a.z, sky.lamp * 0.95 * fl); lp[1].set(b.x, b.y, b.z, sky.out * 0.95 * fl); const c = at(-2.3, 1.45, FZ + 0.35), d = at(2.4, 1.45, FZ + 0.35); lp[2].set(c.x, c.y, c.z, sky.glass * 0.26); lp[3].set(d.x, d.y, d.z, sky.glass * 0.26); void mood;
  post.comp.uniforms.fade.value.w = 0; mirror(); render(look, 0);
}
/** 查畫面上某一點是什麼東西（除錯用） */
export function pick(pts: number[][]) {
  const r = new THREE.Raycaster(); (r.params as any).Line = { threshold: 0.03 };
  return pts.map(([x, y]) => { r.setFromCamera(new THREE.Vector2(x / 960 - 1, 1 - y / 540), cam); return `${x},${y}: ` + r.intersectObjects(scene.children, true).filter((h) => { let o: THREE.Object3D | null = h.object; while (o) { if (!o.visible) return false; o = o.parent; } return !((h.object as THREE.Mesh).material as any)?.blendSrc || true; }).slice(0, 5).map((h) => { const o = h.object as THREE.Mesh, path: string[] = []; let q: THREE.Object3D | null = o; while (q && q !== scene) { path.unshift(q.name || q.type); q = q.parent; } o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox!; return `${path.join('/')}#${o.id} d${h.distance.toFixed(2)} (${h.point.toArray().map((v) => v.toFixed(2))}) 大小(${bb.getSize(new THREE.Vector3()).toArray().map((v) => v.toFixed(1))})`; }).join(' | '); }).join('\n');
}
