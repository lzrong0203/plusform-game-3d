// 跨年直式短片（2026-12-31，key nye2027）：站位、煙火、彩帶。只有 PART=NY 用到，其他九段不受影響。
// 煙火和彩帶都只看「第幾秒」，不記狀態，分兩半錄也一樣；煙火慢慢開、慢慢散，每秒最多一兩朵。
import * as THREE from 'three';
import { R, scene } from '../../src/stage';
import { ADD, FZ, at, hideInMirror } from '../lofi/scene';

/** 直式的站位：主要角色靠中間偏左（右邊會被手機按鈕蓋住） */
export const NYP = {
  granny: { x: -1.64, z: FZ + 0.85, yaw: 0.40, seat: 0.34 }, hero: { x: -0.76, z: FZ + 2.50, yaw: 0.18 }, wl: { x: 1.00, z: FZ + 2.50, yaw: -0.18 },
  pn: { x: -1.10, z: FZ + 3.25, yaw: 0.36 }, wax: { x: 1.58, z: FZ + 2.10, yaw: -0.36 }, kite: { x: 1.62, y: 1.98, z: FZ + 0.95 },
  spk: [{ x: -1.27, z: FZ + 0.60 }, { x: 1.18, z: FZ + 0.92 }], cat: { x: 1.18, z: FZ + 0.96, yaw: -1.12 },
};

let s0 = 2027; const rnd = () => ((s0 = (s0 * 48271) % 2147483647) / 2147483647), rr = (a: number, b: number) => a + (b - a) * rnd();
const uT = { value: 0 }, uPx = { value: 1 }, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const GOLD = '#ffd27a', PINK = '#ff7fb5', TEAL = '#6fe6da', VIO = '#b79bff', RED = '#ff7a5e', WHITE = '#fff1cf', BLUE = '#86c3ff';
/** [第幾秒開, 左右, 高, 多大, 主色, 配色, 樣子] 樣子：0 圓、1 柳（往下垂）、2 圈加心 */
type Burst = [number, number, number, number, string, string, 0 | 1 | 2];
export const BURSTS: Burst[] = [
  [9.90, 0.3, 13.6, 3.7, GOLD, WHITE, 0], [10.7, -4.0, 11.2, 2.5, PINK, WHITE, 0], [11.7, 4.0, 12.2, 2.7, TEAL, WHITE, 2], [12.6, -2.2, 14.6, 2.9, VIO, PINK, 0], [13.5, 2.6, 10.8, 2.4, RED, GOLD, 0],
  [14.4, -3.6, 13.2, 3.1, GOLD, GOLD, 1], [15.4, 3.4, 14.4, 2.8, PINK, GOLD, 2], [16.3, 0.0, 11.4, 2.5, BLUE, WHITE, 0], [17.2, -4.2, 11.6, 2.5, TEAL, GOLD, 0], [18.0, 2.4, 13.4, 3.3, GOLD, RED, 0],
  [18.5, -2.0, 14.8, 2.6, VIO, WHITE, 2], [19.6, 4.2, 11.4, 2.6, RED, WHITE, 0], [20.5, -3.2, 13.4, 3.0, GOLD, GOLD, 1], [21.4, 1.2, 14.6, 2.8, PINK, WHITE, 0], [22.2, -4.2, 11.2, 2.4, BLUE, WHITE, 2],
  [23.1, 3.6, 13.0, 3.0, TEAL, GOLD, 0], [24.0, -1.4, 13.8, 3.0, RED, GOLD, 0], [24.9, 3.0, 11.0, 2.4, VIO, WHITE, 0], [25.90, -2.5, 13.2, 3.7, GOLD, WHITE, 0], [26.05, 2.9, 13.8, 3.5, PINK, GOLD, 0],
];
for (const b of BURSTS) { b[1] = b[1] * 1.05 + 0.15; b[2] = 8.7 + (b[2] - 10.8) * 0.58; b[3] *= 0.84; }   // 直式畫面看得到的天空：高 7～12.8、左右 ±6
const ZB = -FZ - 9, LIFE = [2.5, 3.3, 2.5];
const cv = (h: string) => { const c = new THREE.Color(h); return V(c.r, c.g, c.b); };
const env = (a: number, life: number) => a <= 0 || a >= life ? 0 : Math.min(1, a / 0.3) ** 2 * (3 - 2 * Math.min(1, a / 0.3)) * Math.pow(1 - a / life, 1.7);
const mirrorOnly: THREE.Object3D[] = [], glowsM: { m: THREE.Mesh; b: Burst; k: number }[] = [];

/** 一整場煙火做成一堆點：每顆火花拖一小段尾巴；升空的那條也在裡面 */
function sparks(place: (b: Burst) => { c: THREE.Vector3; r: number }, size: number, gain: number) {
  const P: number[] = [], D: number[] = [], C: number[] = [], A: number[] = [], K = 8;
  for (const b of BURSTS) {
    const { c, r } = place(b), life = LIFE[b[6]], n = b[6] === 1 ? 90 : 120, c1 = cv(b[4]), c2 = cv(b[5]);
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996, core = b[6] === 2 ? i % 3 === 0 : i % 5 === 0; let d = V(Math.cos(a) * q, y, Math.sin(a) * q);
      if (b[6] === 2 && !core) { const t = i / n * Math.PI * 2 * 3; d = V(Math.cos(t), Math.sin(t) * 0.42, Math.sin(t) * 0.9).applyAxisAngle(V(0, 0, 1), 0.35); }
      d.multiplyScalar((core ? 0.52 : 1) * rr(0.93, 1.05)); const cc = core ? c2 : c1;
      for (let k = 0; k < K; k++) { P.push(c.x, c.y, c.z); D.push(d.x * r, d.y * r, d.z * r); C.push(cc.x, cc.y, cc.z); A.push(b[0] + k * (b[6] === 1 ? 0.060 : 0.042), life - k * 0.04, 1 - k / K, b[6] === 1 ? 1 : 0); }
    }
    for (let k = 0; k < 26; k++) { P.push(c.x, c.y, c.z); D.push(rr(-0.03, 0.03) * r, -7.5 * (r / b[3]), 0); C.push(1, 0.80, 0.50); A.push(b[0] - 1.05 + k * 0.022, 1.05, 1 - k / 26, 2); }   // 升空
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...ADD, uniforms: { uT, uPx, uS: { value: size }, uG: { value: gain } }, vertexShader: `attribute vec3 aD,aC; attribute vec4 aA; uniform float uT,uPx,uS; varying vec4 vC;
    void main(){ float a=uT-aA.x, u=a/aA.y; vec3 p=position; float k=0.;
      if(a>0.&&u<1.){ if(aA.w>1.5){ float e=1.-(1.-u)*(1.-u); p+=vec3(aD.x*sin(a*9.),aD.y*(1.-e),0.); k=.55*smoothstep(0.,.25,u)*(1.-smoothstep(.72,1.,u))*aA.z*aA.z; }
        else { float o=1.-exp(-(aA.w>.5?1.5:2.3)*a), R=length(aD); p+=aD*o; p.y-=R*(aA.w>.5?.115:.050)*a*a; k=smoothstep(0.,.22,a)*pow(1.-u,aA.w>.5?1.2:1.5)*pow(aA.z,1.5); } }
      vC=vec4(aC,k); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); gl_PointSize=k<=0.?0.:uS*uPx/gl_Position.w*(.55+.45*aA.z); }`,
    fragmentShader: 'uniform float uG; varying vec4 vC; void main(){ float d=max(0.,1.-2.*length(gl_PointCoord-.5)); gl_FragColor=vec4(mix(vC.rgb,vec3(1.,.97,.90),.45*d*d)*uG,vC.a*d*d*(3.-2.*d)); }' }));
  m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return m;
}
/** 煙火後面一團柔柔的光，讓夜空跟著亮一點 */
function skyGlow(c: THREE.Vector3, r: number, b: Burst, k: number) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...ADD, uniforms: { c: { value: cv(b[4]) }, a: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*length(modelMatrix[0].xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform vec3 c; uniform float a; varying vec2 q; void main(){ float d=max(0.,1.-length(q)); gl_FragColor=vec4(c,a*d*d); }' })); m.position.copy(c); m.scale.setScalar(r); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); glowsM.push({ m, b, k }); return m; }

/** 彩帶和紙片：第 10 秒從兩邊噴一把，之後一直從上面飄下來 */
function confetti(n: number, ribbon: boolean) {
  const g = ribbon ? new THREE.PlaneGeometry(0.030, 0.34, 1, 26) : new THREE.PlaneGeometry(0.052, 0.034), ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.setAttribute('position', g.attributes.position); const A: number[] = [], B: number[] = [], C: number[] = [], pal = [GOLD, PINK, TEAL, VIO, RED, WHITE, BLUE].map(cv);
  for (let i = 0; i < n; i++) {
    const shot = !ribbon && i < n * 0.34, sd = i % 2 ? 1 : -1, o = shot ? at(sd * rr(1.0, 1.3), 1.0, FZ + rr(1.2, 1.8)) : at(ribbon ? sd * rr(0.45, 2.2) + 0.1 : rr(-2.1, 2.3), 0, FZ + (ribbon || i % 4 ? rr(0.9, 2.1) : rr(2.8, 4.1)));   // 彩帶只在角色後面飄，不蓋住臉
    A.push(o.x, shot ? o.y : rr(4.3, 5.2), o.z, shot ? 9.95 + rr(0, 0.10) : 10 + rr(0, 13.5)); B.push(shot ? -sd * rr(0.1, 1.5) : 0, shot ? rr(2.6, 5.2) : 0, rr(0.42, 0.72) * (ribbon ? 0.85 : 1), rnd() * 6.283); const c = pal[i % pal.length]; C.push(c.x, c.y, c.z, rr(0.8, 1.25));
  }
  ig.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); ig.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); ig.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(C), 4)); ig.instanceCount = n;
  const m = new THREE.Mesh(ig, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT }, vertexShader: `attribute vec4 aA,aB,aC; uniform float uT; varying vec3 vC; varying float vL;
    mat3 rx(float a){ float s=sin(a),c=cos(a); return mat3(1.,0.,0.,0.,c,s,0.,-s,c); } mat3 ry(float a){ float s=sin(a),c=cos(a); return mat3(c,0.,-s,0.,1.,0.,s,0.,c); } mat3 rz(float a){ float s=sin(a),c=cos(a); return mat3(c,s,0.,-s,c,0.,0.,0.,1.); }
    void main(){ float t=uT-aA.w, ph=aB.w; vec3 q=position*aC.w, nn=vec3(0.,0.,1.); ${ribbon ? 'float w=q.y*24.+ph; q=vec3(q.x*cos(w)+.030*sin(w),q.y,q.x*sin(w)+.030*cos(w)); nn=vec3(-sin(w),0.,cos(w)); mat3 r=rz(.35*sin(t*1.3+ph))*ry(t*1.1+ph);' : 'mat3 r=ry(t*(1.6+fract(ph)*1.4)+ph)*rx(t*(2.2+fract(ph*3.)*1.8)+ph*2.);'}
      float dr=1.-exp(-2.1*max(t,0.)); vec3 p=aA.xyz; p.x+=aB.x*dr/1.1+.16*sin(t*1.5+ph)*dr; p.z+=.10*cos(t*1.2+ph)*dr; p.y+=aB.y*dr/2.1-aB.z*max(0.,t-(aB.y>0.?.35:0.))*(aB.y>0.?dr:1.);
      float ok=step(0.,t)*step(.03,p.y); vC=aC.rgb; vL=abs((r*nn).z)*.55+.50; gl_Position=projectionMatrix*viewMatrix*vec4(p+r*q*ok,1.); if(ok<.5) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: 'varying vec3 vC; varying float vL; void main(){ gl_FragColor=vec4(vC*vL*.86,.15); }' }));
  m.frustumCulled = false; scene.add(m); return m;
}

export function nyBuild() {
  const s = sparks(([, x, y, r]) => ({ c: at(x, y, ZB), r }), 0.125, 2.3); for (const b of BURSTS) hideInMirror.push(skyGlow(at(b[1], b[2], ZB - 0.5), b[3] * 2.2, b, 0.24)); hideInMirror.push(s);
  // 積水裡的倒影：房子會擋住真的倒影，所以另外放一份小的在門前，只有鏡子看得到
  const near = (b: Burst) => ({ c: at(b[1] * 0.27, 0.62 + (b[2] - 8.7) * 0.17, FZ + 3.0), r: b[3] * 0.13 }), w = sparks(near, 0.024, 2.0); mirrorOnly.push(w); for (const b of BURSTS) { const q = near(b); mirrorOnly.push(skyGlow(q.c, q.r * 2.4, b, 0.17)); } for (const o of mirrorOnly) o.visible = false;
  confetti(300, false); confetti(64, true);
}
/** sec：第幾秒；lights：場景彩色燈（煙火亮的時候屋頂和地面跟著亮一點）。回傳切換「只給倒影看」的開關 */
export function nyTick(sec: number, lights: THREE.Vector3[]) {
  uT.value = sec; uPx.value = R.domElement.height * 1.025; const sum = V(); for (const g of glowsM) { const e = env(sec - g.b[0], 2.4); (g.m.material as THREE.ShaderMaterial).uniforms.a.value = g.k * e; if (g.k < 0.3) sum.addScaledVector(cv(g.b[4]), e); }
  lights[4].addScaledVector(sum, 0.55); lights[3].addScaledVector(sum, 0.07); return (on: boolean) => { for (const o of mirrorOnly) o.visible = on; };
}
