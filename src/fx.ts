// 看得見的風：風線、飛葉、雨、揚塵。
import * as THREE from 'three';
import { windU, WIND, gustAt } from './wind';
import { lightU, paint } from './paint';
const R = Math.random;
/** 粉筆記號：幫島獸擋風要站的位置。白圈沿著圓周補滿＝風到的時間；站對而且傘撐開就變黃；外面的箭頭是風吹來的方向 */
export class Spot {
  u = { uP: { value: 0 }, uOk: { value: 0 }, uA: { value: 0 }, uD: { value: new THREE.Vector2(1, 0) } };
  mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
    vertexShader: 'varying vec2 vP; void main(){ vP=position.xz; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; m.xyz*=1.-1.7/length(m.xyz); vec4 b=projectionMatrix*m; gl_Position.z=b.z/b.w*gl_Position.w; }',   // 深度往鏡頭挪 1.7 公尺：不被前面的長草蓋住
    fragmentShader: `varying vec2 vP; uniform float uP,uOk,uA; uniform vec2 uD; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
      void main(){ float r=length(vP), al=dot(vP,uD), ac=dot(vP,vec2(-uD.y,uD.x)), th=acos(clamp(-al/max(r,.001),-1.,1.))/3.14159, d=abs(r-.56);
        float base=smoothstep(.050,.022,d)*step(.42,fract(atan(vP.y,vP.x)*2.2282))*.60, arc=smoothstep(.085,.055,d)*step(th,uP), disc=smoothstep(.56,.50,r)*(.08+.16*uOk);
        float s=al+.86+.42*(1.-uP)+abs(ac)*.75, arr=smoothstep(.070,.040,abs(s))*step(abs(ac),.24)*step(.62,r);
        float a=max(max(base,arc),max(disc,arr))*uA*(.74+.26*h(floor(vP*52.))); if(a<.01) discard; gl_FragColor=vec4(mix(vec3(1.,.97,.88),vec3(1.,.80,.22),uOk),a); }` }));
  constructor() { this.mesh.renderOrder = 3; this.mesh.visible = false; }
}
export class Fx {
  eye = new THREE.Vector3(0, 90, 0); tgt = new THREE.Vector3(); group = new THREE.Group(); streak: THREE.Mesh; rain: THREE.Mesh; leaves: THREE.InstancedMesh; lp: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; s: number; w: number }[] = []; puffs: THREE.InstancedMesh; pp: { p: THREE.Vector3; v: THREE.Vector3; a: number; s: number }[] = []; pi = 0;
  u = { uC: { value: new THREE.Vector3() }, uRain: { value: 0 }, uG: { value: 0 } };
  constructor(leafTex: THREE.Texture) {
    // 風線：很長的筆觸，順著風繞一個小圈
    const N = 26, S = 26, pos: number[] = [], a: number[] = [], idx: number[] = []; for (let i = 0; i < N; i++) { const q = [R(), R(), R(), R()]; for (let k = 0; k <= S; k++) for (const s of [-1, 1]) { pos.push(k / S, s, i); a.push(...q); } for (let k = 0; k < S; k++) { const b = i * (S + 1) * 2 + k * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(a, 4)); g.setIndex(idx);
    this.streak = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...windU, ...lightU, ...this.u }, vertexShader: /* glsl */`attribute vec4 aR; uniform float uTime,uG; uniform vec2 uWind; uniform vec3 uC; varying float vA; varying vec2 vQ;
      vec3 at(float k){ float sp=9.+5.*aR.y, L=26.; float d=mod(aR.x*L+uTime*sp,L)-L*.5+k*4.2; float c=(aR.z-.5)*15.; float y=.35+aR.w*2.9+.18*sin(d*.9+aR.x*20.); float loop=smoothstep(.72,.9,aR.y)*smoothstep(.45,.6,k)*(1.-smoothstep(.92,1.,k)); float an=(k-.45)*12.; d-=loop*(k-.45)*2.6; d+=loop*sin(an)*.42; y+=loop*(1.-cos(an))*.42; vec2 w=uWind, n=vec2(-w.y,w.x); return vec3(uC.x+w.x*d+n.x*c,uC.y+y,uC.z+w.y*d+n.y*c); }
      void main(){ float k=position.x; vec3 p=at(k),q=at(k+.02); vec3 t=normalize(q-p),v=normalize(cameraPosition-p),s=normalize(cross(t,v)); float w=.017*(.5+.9*aR.x)*sin(3.1416*k); vA=uG*sin(3.1416*k)*(.35+.65*aR.w); vQ=vec2(k,position.y); gl_Position=projectionMatrix*viewMatrix*vec4(p+s*w*position.y,1.); }`,
      fragmentShader: 'varying float vA; varying vec2 vQ; uniform vec3 uSun; void main(){ gl_FragColor=vec4(mix(vec3(1.),uSun,.3)*1.15,vA*.50*(1.-vQ.y*vQ.y)*(.55+.45*sin(vQ.x*23.+vQ.y*2.))); }' })); this.streak.frustumCulled = false; this.group.add(this.streak);
    const M = 1500, rp: number[] = [], ra: number[] = [], ri: number[] = []; for (let i = 0; i < M; i++) { const q = [R(), R(), R()]; for (const s of [0, 1, 2, 3]) { rp.push(s & 1, s >> 1, 0); ra.push(...q); } const b = i * 4; ri.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('aR', new THREE.Float32BufferAttribute(ra, 3)); rg.setIndex(ri);
    this.rain = new THREE.Mesh(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...windU, ...lightU, ...this.u }, vertexShader: 'attribute vec3 aR; uniform float uTime,uRain,uG; uniform vec2 uWind; uniform vec3 uC; varying float vA; void main(){ vec3 B=vec3(22.,11.,20.); vec3 d=normalize(vec3(uWind.x*(.35+uG*.5),-1.,uWind.y*(.35+uG*.5))); vec3 p=vec3(aR.x*B.x+d.x*uTime*15.,aR.y*B.y-uTime*15.*(.8+.4*aR.z),aR.z*B.z+d.z*uTime*15.); p=mod(p-uC,B)-vec3(B.x*.5,1.,B.z*.35)+uC; p+=d*position.y*.55; vec3 s=normalize(cross(d,normalize(cameraPosition-p))); float cd=length(cameraPosition-p); p+=s*(position.x-.5)*(.006+.0013*cd); vA=step(aR.y*.999,uRain)*(.22+.30*aR.x)*smoothstep(2.5,6.,cd); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'varying float vA; void main(){ if(vA<.01) discard; gl_FragColor=vec4(.86,.92,1.,vA); }' })); this.rain.frustumCulled = false; this.group.add(this.rain);
    const lg = new THREE.PlaneGeometry(0.13, 0.07, 2, 1), P = lg.attributes.position; for (let i = 0; i < P.count; i++) { P.setZ(i, Math.abs(P.getX(i)) * 0.35); if (Math.abs(P.getX(i)) > 0.04) P.setY(i, P.getY(i) * 0.2); } lg.computeVertexNormals();
    const NL = 90; this.leaves = new THREE.InstancedMesh(lg, paint({ side: THREE.DoubleSide, line: 0, brush: 0.1 }), NL); const cs = ['#8fae3a', '#b8c24e', '#d9a53c', '#6f9a34', '#e7b8b0']; for (let i = 0; i < NL; i++) { this.lp.push({ p: new THREE.Vector3((R() - 0.5) * 24, R() * 4, (R() - 0.5) * 18), v: new THREE.Vector3(), r: new THREE.Euler(R() * 6, R() * 6, R() * 6), s: 0.7 + R() * 0.8, w: R() * 6 }); this.leaves.setColorAt(i, new THREE.Color(cs[i % 5])); } this.leaves.frustumCulled = false; this.group.add(this.leaves);
    this.puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), paint({ color: '#efe4d2', line: 0.2, brush: 0.1 }), 40); for (let i = 0; i < 40; i++) this.pp.push({ p: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), a: 9, s: 0.1 }); this.puffs.frustumCulled = false; this.group.add(this.puffs); void leafTex;
  }
  puff(p: THREE.Vector3, n = 4, s = 0.09, up = 0.6) { for (let i = 0; i < n; i++) { const q = this.pp[this.pi++ % 40]; q.p.copy(p).add(new THREE.Vector3((R() - 0.5) * 0.2, 0.04, (R() - 0.5) * 0.2)); q.v.set((R() - 0.5) * 1.2, up * (0.5 + R()), (R() - 0.5) * 1.2); q.a = 0; q.s = s * (0.6 + R() * 0.8); } }
  /** 飛葉太靠近鏡頭、或正好擋在鏡頭跟主角中間就縮到不見：不要遮到臉 */
  clear(p: THREE.Vector3) { const e = this.eye, dx = this.tgt.x - e.x, dy = this.tgt.y - e.y, dz = this.tgt.z - e.z, D = Math.hypot(dx, dy, dz) || 1, x = p.x - e.x, y = p.y - e.y, z = p.z - e.z, s = (x * dx + y * dy + z * dz) / D, off = Math.sqrt(Math.max(0, x * x + y * y + z * z - s * s)), sm = THREE.MathUtils.smoothstep; return sm(Math.hypot(x, y, z), 2.4, 4.6) * (s < D + 0.1 ? sm(off, 0.4, 0.8) : 1); }
  update(dt: number, t: number, c: THREE.Vector3, gust: number, calm: boolean, ground: (x: number, z: number) => number) {
    this.u.uC.value.copy(c); this.u.uG.value = calm ? 0 : gust; this.streak.visible = this.u.uG.value > 0.02; this.rain.visible = this.u.uRain.value > 0.01; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), S = new THREE.Vector3();
    this.lp.forEach((l, i) => { const g = calm ? 0 : gustAt(l.p.x, l.p.z, t), w = 0.5 + g * 9; l.v.x += (WIND.x * w - l.v.x) * dt * 2.4; l.v.z += (WIND.y * w + Math.sin(t * 1.7 + l.w) * 0.5 - l.v.z) * dt * 2.4; l.v.y += ((g * 1.6 * Math.sin(t * 3 + l.w * 2) - 0.75) - l.v.y) * dt * 2; const gy = ground(l.p.x, l.p.z) + 0.04; if (l.p.y <= gy && g < 0.2) { l.v.multiplyScalar(0.02); l.p.y = gy; } else if (l.p.y < gy) { l.p.y = gy; l.v.y = 1.4 + R(); } l.p.addScaledVector(l.v, dt);
      if (l.p.x < c.x - 13) l.p.x += 26; if (l.p.x > c.x + 13) l.p.x -= 26; if (l.p.z < c.z - 11) l.p.z += 18; if (l.p.z > c.z + 4) l.p.z -= 15; if (l.p.y > 7) l.p.y = 1; const sp = l.v.length(); l.r.x += dt * sp * 1.3; l.r.y += dt * sp * 0.9; if (sp < 0.1) l.r.x += (Math.PI / 2 - (l.r.x % Math.PI)) * dt; M.compose(l.p, q.setFromEuler(l.r), S.setScalar(l.s * this.clear(l.p))); this.leaves.setMatrixAt(i, M); }); this.leaves.instanceMatrix.needsUpdate = true;
    this.pp.forEach((p, i) => { p.a += dt * 1.9; p.v.multiplyScalar(1 - dt * 2.5); p.p.addScaledVector(p.v, dt); const s = p.a < 1 ? p.s * Math.sin(Math.min(1, p.a * 1.15 + 0.15) * Math.PI) * 1.5 : 0; M.compose(p.p, q.identity(), S.setScalar(Math.max(1e-4, s))); this.puffs.setMatrixAt(i, M); }); this.puffs.instanceMatrix.needsUpdate = true;
  }
}
/** 風吹仔的尾巴：一條會拖在後面的布帶 */
export class Tail {
  pts: THREE.Vector3[] = []; mesh: THREE.Mesh; bows: THREE.Object3D[] = []; N = 13;
  constructor() { for (let i = 0; i < this.N; i++) this.pts.push(new THREE.Vector3()); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.N * 6), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.N * 6).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); const id: number[] = []; for (let i = 0; i < this.N - 1; i++) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(id); this.mesh = new THREE.Mesh(g, paint({ color: '#f7ecd2', side: THREE.DoubleSide, line: 0.6 })); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
  }
  update(from: THREE.Vector3, t: number, dt: number, w: number) { const p = this.pts; if (p[0].distanceTo(from) > 6) p.forEach((q) => q.copy(from)); p[0].copy(from); for (let i = 1; i < this.N; i++) { p[i].x += WIND.x * dt * (0.9 + w * 4); p[i].z += WIND.y * dt * (0.9 + w * 4) + Math.sin(t * 5 - i * 0.8) * dt * 0.9; p[i].y += (Math.sin(t * 6 - i * 0.9) * 0.9 - 0.5) * dt; const d = p[i].clone().sub(p[i - 1]), l = d.length() || 1; p[i].copy(p[i - 1]).addScaledVector(d, 0.15 / l); }
    const a = this.mesh.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < this.N; i++) { a.setXYZ(i * 2, p[i].x, p[i].y + 0.035, p[i].z); a.setXYZ(i * 2 + 1, p[i].x, p[i].y - 0.035, p[i].z); } a.needsUpdate = true; this.bows.forEach((b, i) => { b.position.copy(p[2 + i * 2]); b.rotation.set(0, 0.2, 0.35 * Math.sin(t * 4 - i)); b.scale.setScalar(1.5); }); }
}
