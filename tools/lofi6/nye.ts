// 跨年直式短片（2026-12-31，key nye2027）：站位、煙火、彩帶。只有 PART=NY 用到，其他九段不受影響。
// 煙火和彩帶都只看「第幾秒」，不記狀態，分兩半錄也一樣；煙火慢慢開、慢慢散，每秒最多一兩朵。
import * as THREE from 'three';
import { R, cam, scene } from '../../src/stage';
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

// ---- 橫式（P1、P2、C、D、E）：位置用畫面座標排，[第幾拍開, 畫面 x, 畫面 y, 半徑（像素）, 主色, 配色, 樣子]，1920×1080 ----
const SEAM: [number, number, number, string, string, 0 | 1 | 2] = [960, 175, 172, GOLD, WHITE, 0], XS = [610, 1330, 860, 1480, 480, 1130, 700, 1400, 970, 540, 1240, 780], DUO = [[PINK, WHITE], [TEAL, WHITE], [VIO, PINK], [RED, GOLD], [GOLD, GOLD], [BLUE, WHITE], [PINK, GOLD], [TEAL, GOLD], [VIO, WHITE], [GOLD, RED]];
const list = (beats: number[]): Burst[] => beats.map((b, i) => { const s = i % 6 === 4 && b < 116 ? 1 : i % 4 === 2 ? 2 : 0, d = s === 1 ? DUO[4] : DUO[(i * 3 + 1) % 10]; return [b / 2 - 0.1, XS[i % 12] + 40 * Math.sin(i * 2.3), 165 + 55 * Math.sin(i * 1.9 + 0.6), 128 + 26 * Math.sin(i * 1.3), d[0], d[1], s]; });
const seam = (b: number): Burst => [b / 2 - 0.1, ...SEAM], range = (a: number, b: number, s: number) => Array.from({ length: Math.floor((b - a) / s) + 1 }, (_, i) => a + i * s);
export interface Show { bursts: Burst[]; paper: number; ribbon: number; last: number; pow: number; end: number }
/** 接點：前一段最後一秒升空的光、第 0 格爆開的那朵，C、D、E、P2 寫的是同一朵（SEAM）。D 最後 2 秒煙火散完、紙片落完，才能再接 D 或 E 的開頭 */
export const HZ: Record<string, Show> = {
  P2: { bursts: [seam(0), seam(128)], paper: 0, ribbon: 0, last: 0, pow: 1, end: 999 },
  C: { bursts: [seam(88)], paper: 0, ribbon: 0, last: 0, pow: 1, end: 999 },
  D: { bursts: [seam(0), ...list([1.5, ...range(3.5, 61.5, 2), 64, 64.4, ...range(66, 122, 2)]), seam(128)], paper: 1500, ribbon: 420, last: 54, pow: 1, end: 63.7 },
  E: { bursts: [seam(0), ...list([1.5, 3.5, 5.5, 7.5, 9.5, 12, 14.5, 17, 20, 23, 26, 30, 34, 38, 43, 48, 54, 60, 67, 75, 84, 94, 104, 113, 123])], paper: 950, ribbon: 230, last: 44, pow: 1.7, end: 999 },
};
let show: Show | null = null; const F = () => 540 / Math.tan(cam.fov * Math.PI / 360);   // 焦距（1080 高的像素）
const ray = (sx: number, sy: number) => V(sx / 960 - 1, 1 - sy / 540, 0.5).unproject(cam).sub(cam.position).normalize(), depth = (p: THREE.Vector3) => -p.clone().applyMatrix4(cam.matrixWorldInverse).z;
/** 畫面上 (sx, sy) 的點，放在世界 z＝z 的平面上 */
const onZ = (sx: number, sy: number, z: number) => { const d = ray(sx, sy); return cam.position.clone().addScaledVector(d, (z - cam.position.z) / d.z); };
/** 倒影：畫面上 (sx, sy) 那一點水面照得到的地方，離水面 far 公尺 */
const onWater = (sx: number, sy: number, far: number) => { const d = ray(sx, sy), p = cam.position.clone().addScaledVector(d, (0.055 - cam.position.y) / d.y); d.y *= -1; return p.addScaledVector(d, far); };
const mirrorOnly: THREE.Object3D[] = [], glowsM: { m: THREE.Mesh; b: Burst; k: number }[] = [];

/** 一整場煙火做成一堆點：每顆火花拖一小段尾巴；升空的那條也在裡面 */
function sparks(place: (b: Burst) => { c: THREE.Vector3; r: number }, size: number, gain: number) {
  const P: number[] = [], D: number[] = [], C: number[] = [], A: number[] = [], K = 8;
  for (const b of show?.bursts ?? BURSTS) {
    if (show) s0 = 1000 + Math.round(b[1] * 97 + b[2] * 31); const { c, r } = place(b), life = LIFE[b[6]], n = b[6] === 1 ? 90 : 120, c1 = cv(b[4]), c2 = cv(b[5]);
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996, core = b[6] === 2 ? i % 3 === 0 : i % 5 === 0; let d = V(Math.cos(a) * q, y, Math.sin(a) * q);
      if (b[6] === 2 && !core) { const t = i / n * Math.PI * 2 * 3; d = V(Math.cos(t), Math.sin(t) * 0.42, Math.sin(t) * 0.9).applyAxisAngle(V(0, 0, 1), 0.35); }
      d.multiplyScalar((core ? 0.52 : 1) * rr(0.93, 1.05)); const cc = core ? c2 : c1;
      for (let k = 0; k < K; k++) { P.push(c.x, c.y, c.z); D.push(d.x * r, d.y * r, d.z * r); C.push(cc.x, cc.y, cc.z); A.push(b[0] + k * (b[6] === 1 ? 0.060 : 0.042), life - k * 0.04, 1 - k / K, b[6] === 1 ? 1 : 0); }
    }
    for (let k = 0; k < 26; k++) { P.push(c.x, c.y, c.z); D.push(rr(-0.03, 0.03) * r, show ? -2.1 * r : -7.5 * (r / b[3]), 0); C.push(1, 0.80, 0.50); A.push(b[0] - 1.05 + k * 0.022, 1.05, 1 - k / 26, 2); }   // 升空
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
    if (show) {   // 橫式：兩邊各噴一把，之後從畫面上緣外面飄下來；中間的長彩帶落在屋頂上，不會掛到角色臉上
      const shot = !ribbon && i < 240, sd = i % 2 ? 1 : -1, sx = rr(-60, 1980), z = at(0, 0, FZ + (ribbon && sx > 300 && sx < 1610 ? rr(-1.4, 0.1) : ribbon || i % 4 ? rr(0.9, 2.1) : rr(2.8, 4.1))).z, o = shot ? at(sd * (i % 4 < 2 ? rr(1.15, 1.45) : rr(3.2, 3.7)), 1.0, FZ + rr(0.9, 1.6)) : onZ(sx, -45, z), t0 = shot ? rr(0, 0.10) : show.last * Math.pow(rnd(), show.pow), c = pal[i % pal.length];
      A.push(o.x, o.y, o.z, t0); B.push(shot ? -sd * rr(-0.7, 1.4) : 0, shot ? rr(3.0, 6.0) : 0, rr(0.42, 0.72) * (ribbon ? 0.85 : 1), rnd() * 6.283); C.push(c.x, c.y, c.z, rr(0.8, 1.25) * 1.15); continue;
    }
    const shot = !ribbon && i < n * 0.34, sd = i % 2 ? 1 : -1, o = shot ? at(sd * rr(1.0, 1.3), 1.0, FZ + rr(1.2, 1.8)) : at(ribbon ? sd * rr(0.45, 2.2) + 0.1 : rr(-2.1, 2.3), 0, FZ + (ribbon || i % 4 ? rr(0.9, 2.1) : rr(2.8, 4.1)));   // 彩帶只在角色後面飄，不蓋住臉
    A.push(o.x, shot ? o.y : rr(4.3, 5.2), o.z, shot ? 9.95 + rr(0, 0.10) : 10 + rr(0, 13.5)); B.push(shot ? -sd * rr(0.1, 1.5) : 0, shot ? rr(2.6, 5.2) : 0, rr(0.42, 0.72) * (ribbon ? 0.85 : 1), rnd() * 6.283); const c = pal[i % pal.length]; C.push(c.x, c.y, c.z, rr(0.8, 1.25));
  }
  ig.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); ig.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); ig.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(C), 4)); ig.instanceCount = n;
  const m = new THREE.Mesh(ig, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT, uE: { value: show?.end ?? 999 } }, vertexShader: `attribute vec4 aA,aB,aC; uniform float uT,uE; varying vec3 vC; varying float vL;
    mat3 rx(float a){ float s=sin(a),c=cos(a); return mat3(1.,0.,0.,0.,c,s,0.,-s,c); } mat3 ry(float a){ float s=sin(a),c=cos(a); return mat3(c,0.,-s,0.,1.,0.,s,0.,c); } mat3 rz(float a){ float s=sin(a),c=cos(a); return mat3(c,s,0.,-s,c,0.,0.,0.,1.); }
    void main(){ float t=uT-aA.w, ph=aB.w; vec3 q=position*aC.w, nn=vec3(0.,0.,1.); ${ribbon ? 'float w=q.y*24.+ph; q=vec3(q.x*cos(w)+.030*sin(w),q.y,q.x*sin(w)+.030*cos(w)); nn=vec3(-sin(w),0.,cos(w)); mat3 r=rz(.35*sin(t*1.3+ph))*ry(t*1.1+ph);' : 'mat3 r=ry(t*(1.6+fract(ph)*1.4)+ph)*rx(t*(2.2+fract(ph*3.)*1.8)+ph*2.);'}
      float dr=1.-exp(-2.1*max(t,0.)); vec3 p=aA.xyz; p.x+=aB.x*dr/1.1+.16*sin(t*1.5+ph)*dr; p.z+=.10*cos(t*1.2+ph)*dr; p.y+=aB.y*dr/2.1-aB.z*max(0.,t-(aB.y>0.?.35:0.))*(aB.y>0.?dr:1.);
      float ok=step(0.,t)*step(.03,p.y); q*=1.-smoothstep(uE-2.6,uE,uT); vC=aC.rgb; vL=abs((r*nn).z)*.55+.50; gl_Position=projectionMatrix*viewMatrix*vec4(p+r*q*ok,1.); if(ok<.5) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: 'varying vec3 vC; varying float vL; void main(){ gl_FragColor=vec4(vC*vL*.86,.15); }' }));
  m.frustumCulled = false; scene.add(m); return m;
}

export function nyBuild(hz?: Show) {
  if (hz) {
    show = hz; const z = at(0, 0, ZB).z, far = (b: Burst, dz = 0) => { const c = onZ(b[1], b[2], z + dz); return { c, r: b[3] * depth(c) / F() }; }, s = sparks((b) => far(b), 0.105, 2.2); hideInMirror.push(s);
    for (const b of hz.bursts) { const q = far(b, -0.5); hideInMirror.push(skyGlow(q.c, q.r * 2.2, b, 0.22)); }
    const near = (b: Burst) => { const c = onWater(b[1], 1012 + (170 - b[2]) * 0.10, 0.9); return { c, r: b[3] * 0.40 * depth(c) / F() }; }, w = sparks(near, 0.020, 0.62); mirrorOnly.push(w); for (const b of hz.bursts) { const q = near(b); mirrorOnly.push(skyGlow(q.c, q.r * 2.6, b, 0.12)); } for (const o of mirrorOnly) o.visible = false;
    if (hz.paper) { confetti(hz.paper, false); confetti(hz.ribbon, true); } return;
  }
  const s = sparks(([, x, y, r]) => ({ c: at(x, y, ZB), r }), 0.125, 2.3); for (const b of BURSTS) hideInMirror.push(skyGlow(at(b[1], b[2], ZB - 0.5), b[3] * 2.2, b, 0.24)); hideInMirror.push(s);
  // 積水裡的倒影：房子會擋住真的倒影，所以另外放一份小的在門前，只有鏡子看得到
  const near = (b: Burst) => ({ c: at(b[1] * 0.27, 0.62 + (b[2] - 8.7) * 0.17, FZ + 3.0), r: b[3] * 0.13 }), w = sparks(near, 0.024, 2.0); mirrorOnly.push(w); for (const b of BURSTS) { const q = near(b); mirrorOnly.push(skyGlow(q.c, q.r * 2.4, b, 0.17)); } for (const o of mirrorOnly) o.visible = false;
  confetti(300, false); confetti(64, true);
}
/** sec：第幾秒；lights：場景彩色燈（煙火亮的時候屋頂和地面跟著亮一點）。回傳切換「只給倒影看」的開關 */
export function nyTick(sec: number, lights: THREE.Vector3[]) {
  uT.value = sec; uPx.value = show ? R.domElement.height / 2 / Math.tan(cam.fov * Math.PI / 360) : R.domElement.height * 1.025; const sum = V(); for (const g of glowsM) { const e = env(sec - g.b[0], 2.4); (g.m.material as THREE.ShaderMaterial).uniforms.a.value = g.k * e; if (show ? g.k > 0.2 : g.k < 0.3) sum.addScaledVector(cv(g.b[4]), show ? 1.6 * e : e); }
  lights[4].addScaledVector(sum, 0.55); lights[3].addScaledVector(sum, 0.07); return (on: boolean) => { for (const o of mirrorOnly) o.visible = on; };
}
