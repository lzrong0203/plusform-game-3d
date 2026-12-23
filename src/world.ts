// 村子：地形、水、房子、老榕樹、草、田、電線、遠山和天空。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, shadowMat, lightU } from './paint';
import { windU, windGLSL } from './wind';
import * as L from './land';

export type Tex = Record<string, THREE.Texture>;
let seed = 12345; export const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647); const rr = (a: number, b: number) => a + (b - a) * rnd();
const col = (h: string) => new THREE.Color(h);

/** 很多簡單形狀合成一個網格（頂點顏色，alpha 當環境遮蔽） */
export class Batch {
  g: THREE.BufferGeometry[] = [];
  add(geo: THREE.BufferGeometry, c: string | THREE.Color, m?: THREE.Matrix4, ao: number | ((p: THREE.Vector3) => number) = 1, flex: (p: THREE.Vector3) => number = () => 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), p = g.attributes.position, n = p.count, C = new Float32Array(n * 4), F = new Float32Array(n), v = new THREE.Vector3(), cc = c instanceof THREE.Color ? c : col(c);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); C.set([cc.r, cc.g, cc.b, typeof ao === 'number' ? ao : ao(v)], i * 4); F[i] = flex(v); }
    g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.setAttribute('aFlex', new THREE.BufferAttribute(F, 1)); if (m) g.applyMatrix4(m); g.deleteAttribute('uv'); this.g.push(g); return this;
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: string, r: [number, number, number] = [0, 0, 0], ao: number | ((p: THREE.Vector3) => number) = 1) {
    return this.add(new THREE.BoxGeometry(w, h, d), c, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)), ao);
  }
  mesh(mat: THREE.Material, shadow = true) { const m = new THREE.Mesh(mergeGeometries(this.g), mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
}

/** 立著的手繪卡片（草、稻、樹叢、盆栽）：一種貼圖一次畫完。每張有自己的格子、大小、晃動程度 */
export interface Card { x: number; y: number; z: number; w: number; h: number; cell: number; yaw?: number; tint?: THREE.Color; flex?: number; lean?: number }
export function cards(list: Card[], tex: THREE.Texture, cols: number, rows: number, o: { cross?: boolean; ao?: number; brush?: number; alphaTest?: number; seg?: number; shadow?: boolean; centre?: boolean; up?: number; fade?: boolean }) {
  const seg = o.seg ?? 4, one = new THREE.PlaneGeometry(1, 1, 1, seg).translate(0, o.centre ? 0 : 0.5, 0), geos = [one];
  if (o.cross) geos.push(one.clone().rotateY(Math.PI / 2).scale(0.9, 0.97, 0.9)); const base = mergeGeometries(geos), n = base.attributes.position.count, fl = new Float32Array(n), N = base.attributes.normal, up = o.up ?? 0.8;
  for (let i = 0; i < n; i++) { const v = base.attributes.uv.getY(i); fl[i] = o.centre ? 0.5 : v * v; const nx = base.attributes.position.getX(i) * 0.9, nz = 0.5; const l = Math.hypot(nx, up, nz); N.setXYZ(i, nx / l, up / l, nz / l); }
  base.setAttribute('aFlex', new THREE.BufferAttribute(fl, 1));
  const m = new THREE.InstancedMesh(base, undefined, list.length), cell = new Float32Array(list.length * 3), q = new THREE.Quaternion(), e = new THREE.Euler(), M = new THREE.Matrix4();
  list.forEach((c, i) => { e.set(c.lean ?? 0, c.yaw ?? 0, 0, 'YXZ'); q.setFromEuler(e); M.compose(new THREE.Vector3(c.x, c.y, c.z), q, new THREE.Vector3(c.w, c.h, c.w)); m.setMatrixAt(i, M); m.setColorAt(i, c.tint ?? new THREE.Color(1, 1, 1)); cell.set([c.cell % cols, rows - 1 - Math.floor(c.cell / cols), c.flex ?? 1], i * 3); });
  base.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 3));
  const vp = 'attribute vec3 aCell; varying vec2 vCard; varying float vH;', at = o.alphaTest ?? 0.42;
  const cellV = `#ifdef USE_MAP\n vMapUv=(uv*vec2(.985,.99)+vec2(.0075,.004)+aCell.xy)/vec2(${cols}.,${rows}.);\n#endif\n`;
  const mat = paint({ map: tex, kind: 'foliage', side: THREE.DoubleSide, alphaTest: at, line: 0.0, brush: o.brush ?? 0.10, extraVertPars: vp, extraFragPars: 'varying vec2 vCard; varying float vH;',
    extraFrag: `gAO=mix(${(o.ao ?? 0.3).toFixed(2)},1.,smoothstep(0.,.75,vH)); diffuseColor.rgb*=1.+min(vGust,2.)*.20*vH; if(uShow>.01){ vec2 mk=markAt(vWP.xz); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.45,1.34,.95)+vec3(.08,.07,.0),smoothstep(.10,.4,mk.y)*.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.95,.72),mk.x*.88); } ${o.fade ? 'float nd=length(vViewPosition); if(nd<5.6&&fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)>smoothstep(3.6,5.6,nd)*1.14-.12) discard;' : ''}` });
  const patch = (mm: THREE.Material, color: boolean) => { const prev = mm.onBeforeCompile.bind(mm); mm.onBeforeCompile = (s, r) => { prev(s, r); s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n${cellV}${color ? 'vH=uv.y;' : ''}`).replace(/float f=aFlex;/, 'float f=aFlex*aCell.z;'); }; };
  patch(mat, true); m.material = mat; m.receiveShadow = true; m.castShadow = o.shadow ?? true;
  if (m.castShadow) { const d = shadowMat({ map: tex, alphaTest: at, flex: true, extraVertPars: 'attribute vec3 aCell;' }); patch(d, false); m.customDepthMaterial = d; }
  m.frustumCulled = false; return m;
}

export function terrain(t: Tex) {
  const NX = 330, NZ = 170, pos = new Float32Array((NX + 1) * (NZ + 1) * 3), C = new Float32Array((NX + 1) * (NZ + 1) * 4), idx: number[] = [], w = (u: number) => 0.5 * u + 0.5 * u * u * u;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const x = -12 + 66 * (0.72 * ((i / NX) * 2 - 1) + 0.28 * ((i / NX) * 2 - 1) ** 3), z = 5 + 42 * w((j / NZ) * 2 - 1), k = j * (NX + 1) + i, ox = Math.max(0, 3 - Math.min(i, NX - i)) / 3, oz = Math.max(0, 3 - Math.min(j, NZ - j)) / 3, o = Math.max(ox, oz), y = L.height(x, z) * (1 - o) - 1.2 * o; pos.set([x + Math.sign(i - 3) * 48 * ox, y, z + Math.sign(j - 3) * 52 * oz], k * 3);      // 最外三圈拉到遠山腳下：從空中看才不會看到世界的邊邊
    let ao = 1; for (const h of L.HOUSES) { const d = Math.max(Math.abs(x - h.x) - h.w / 2, Math.abs(z - h.z) - h.d / 2); ao = Math.min(ao, 0.35 + 0.65 * Math.min(1, Math.max(0, d / 1.0))); }
    ao = Math.min(ao, 0.35 + 0.65 * Math.min(1, Math.max(0, (Math.hypot(x - L.TREE.x, z - L.TREE.z) - 0.9) / 2.2))); ao = Math.min(ao, 0.45 + 0.55 * Math.min(1, Math.max(0, (Math.hypot(x - L.SHRINE.x, z - L.SHRINE.z) - 0.7) / 0.9)));
    const cd = L.canalDepth(x, z), pd = L.paddyAt(x, z, 0.05) ? 1 : 0, tall = L.inTall(x, z, 1.05) ? 1 : 0; ao = Math.min(ao, 1 - 0.5 * cd, tall ? 0.62 : 1);
    C.set([cd, pd, tall, ao], k * 4);
    if (i < NX && j < NZ) idx.push(k, k + NX + 1, k + 1, k + 1, k + NX + 1, k + NX + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aM', new THREE.BufferAttribute(C, 4)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, paint({ kind: 'ground', line: 0.25, brush: 0.16, brushScale: 0.21, uniforms: { tG: { value: t.ground }, tR: { value: t.road }, tS: { value: t.sky }, uSky: skyU.uSky, uStorm: skyU.uStorm }, extraVertPars: 'attribute vec4 aM; varying vec4 vM;', extraVert: 'vM=aM;',
    extraFragPars: 'varying vec4 vM; uniform sampler2D tG,tR,tS; uniform vec3 uSky; uniform float uStorm;', extraFrag: /* glsl */`
      vec2 p=vWP.xz; vec3 bn=texture2D(uBrush,p*.13).rgb-.5, bf=texture2D(uBrush,p*.55).rgb-.5; float n=bn.r*1.6+bf.r*.7;
      vec3 gr=texture2D(tG,p*.17).rgb; gr=mix(gr,texture2D(tG,p*.043+.3).rgb,.35); gr*=mix(vec3(.80,.92,.80),vec3(1.12,1.06,.90),smoothstep(-.45,.45,bn.r*1.5+sin(p.x*.21)*sin(p.y*.17)*.3));
      gr=mix(vec3(dot(gr,vec3(.3,.59,.11))),gr,.90)*vec3(.80,.92,.94); vec3 rd=texture2D(tR,p*.16).rgb*vec3(1.03,.98,.93);
      float rz=.9*sin(p.x*.11+.4), dR=abs(p.y-rz)+n*.55; float R=1.-smoothstep(1.42,1.72,dR+.55*(1.-smoothstep(-30.,-24.,p.x)));
      float px=-10.1+.5*sin(p.y*.35), dP=abs(p.x-px)+n*.4; R=max(R,(1.-smoothstep(.5,.78,dP))*step(rz,p.y)*(1.-smoothstep(19.,21.,p.y)));
      float yard=max(1.-smoothstep(.2,1.5,max(abs(p.x+10.2)-3.6,abs(p.y+2.6)-1.2)+n*.8),1.-smoothstep(.2,1.5,max(abs(p.x-10.2)-3.5,abs(p.y+2.8)-1.0)+n*.8)); R=max(R,yard*.92);
      float rut=smoothstep(.22,.05,abs(abs(p.y-rz)-.72)+bf.r*.12)*(1.-smoothstep(1.2,1.4,dR)); rd*=1.-rut*.09;
      float gv=1.-smoothstep(-29.,-24.5,p.x+n*2.); gr=mix(gr,gr*vec3(.86,.80,.62)+vec3(.035,.022,.0)+bf.r*.05,gv*.85); rd=mix(rd,rd*vec3(.74,.74,.54)+vec3(.02,.015,.0),gv*.9);   // 竹林底下：落葉多、暗一點
      vec3 c=mix(gr,rd,R); float em=smoothstep(.0,.5,R)*(1.-smoothstep(.5,1.,R)); c*=1.-em*.22;
      c=mix(c,vec3(.24,.27,.12)+bf.r*.05,vM.z*.55);                                 // 高草底下
      c=mix(c,vec3(.20,.17,.12)+bf.r*.05,smoothstep(.3,.8,vM.y));                   // 田土
      vec3 st=mix(vec3(.36,.34,.33),vec3(.56,.53,.48),smoothstep(-.3,.4,bf.r*2.+sin(vWP.y*17.+n)*.3)); c=mix(c,st,smoothstep(.04,.30,vM.x)); // 水圳石壁
      float pn=texture2D(uBrush,p*vec2(.052,.085)+.21).r-.5+.35*(texture2D(uBrush,p*vec2(.16,.24)).r-.5); float pud=smoothstep(.115,.150,pn)*smoothstep(.55,.9,R)*(1.-step(.02,vM.x+vM.y)); float wet=smoothstep(.045,.125,pn)*R*(1.-step(.02,vM.x+vM.y)); c*=1.-.34*wet;
      if(pud>.01){ vec3 V=normalize(vWP-cameraPosition); vec2 w=windAt(p); vec3 q=texture2D(uBrush,p*vec2(.5,1.2)-uTime*vec2(-.111408,.031831)).rgb-.5; vec2 rn=vec2(0.); if(uStorm>.4){ vec2 cl=floor(p*3.2), fr=fract(p*3.2)-.5; float h=fract(sin(dot(cl,vec2(12.9,78.2)))*43758.5), a=fract(uTime*1.400563+h), l=length(fr); rn=fr/max(l,.02)*smoothstep(.06,.0,abs(l-a*.5))*(1.-a)*.35; }
        vec3 rr=reflect(V,normalize(vec3(q.r*(.04+.5*length(w))+rn.x,1.,q.b*(.05+.5*length(w))+rn.y))); vec3 sk=texture2D(tS,vec2(.5+atan(rr.x,-rr.z)*.36,clamp(.10+rr.y*1.05,.02,.98))).rgb*uSky; sk=mix(sk,vec3(dot(sk,vec3(.33)))*vec3(.62,.70,.82),uStorm*.7); float f=mix(.34,1.,pow(1.-max(0.,-V.y),2.2))*pud; c=mix(c,c*.32,pud); sk=mix(sk,uHaze*1.5,uNight*.8); for(int i=0;i<4;i++){ vec4 L=uLamps[i]; vec2 m=vWP.xz+(cameraPosition.xz-vWP.xz)*-.18; sk+=vec3(1.,.60,.26)*L.w*pow(max(0.,1.-length(L.xz-m)/5.5),2.)*1.6; } gGlow=sk*f*.86; }
      c*=1.+frontAt(p)*.30;
      if(uShow>.01){ vec2 mk=markAt(p); c=mix(c,vec3(1.,.95,.72),min(.92,(mk.x*.95+mk.y*.22)*(.75+bf.r))); }   // 粉筆畫的範圍
      diffuseColor.rgb=c; gAO=vM.w;` }));
  m.receiveShadow = true; return m;
}

/** 水：映著手繪的天空，風吹過會起一片皺紋；水圳會流 */
export function waterMat(t: Tex, canal: boolean) {
  return new THREE.ShaderMaterial({ uniforms: { ...windU, ...lightU, tS: { value: t.sky }, uSky: skyU.uSky, uStorm: skyU.uStorm }, vertexShader: `varying vec3 vP; varying vec2 vU; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`${windGLSL} varying vec3 vP; varying vec2 vU; uniform sampler2D tS,uBrush; uniform vec3 uSun,uShade,uHaze,uSky; uniform float uHazeAmt,uStorm,uNight; uniform vec4 uLamps[4];
    void main(){ vec2 p=vP.xz; vec2 w=windAt(p); float g=length(w); vec2 fl=${canal ? 'vec2(sin(p.y*.8)*.03,uTime*-.32)' : 'uTime*vec2(-.018,.006)'};
      vec3 a=texture2D(uBrush,p*vec2(.22,.5)+fl).rgb-.5, b=texture2D(uBrush,p*vec2(.45,1.1)-fl*1.4+.37+uTime*vec2(.049,-.011)).rgb-.5; float rp=(a.r+b.r); vec3 V=normalize(vP-cameraPosition);
      vec3 n=normalize(vec3(rp*(.10+.45*g),1.,b.r*(.12+.55*g))); vec3 R=reflect(V,n);
      vec2 su=vec2(.5+atan(R.x,-R.z)*.36,clamp(.10+R.y*1.05,.02,.98)); vec3 sk=texture2D(tS,su).rgb*uSky; sk=mix(sk,vec3(dot(sk,vec3(.33)))*vec3(.62,.70,.82),uStorm*.7);
      vec3 deep=${canal ? 'vec3(.12,.27,.24)' : 'vec3(.22,.24,.17)'}*(uSun*.55+uShade*.45); float fr=mix(${canal ? '.16' : '.52'},1.,pow(1.-max(0.,-V.y),2.4)); vec3 c=mix(deep,sk*.94,clamp(fr,0.,1.));
      float ln=smoothstep(.18,.26,rp+g*.22)*(1.-smoothstep(.26,.44,rp+g*.22)); c+=uSun*ln*(.10+.38*g); 
      ${canal ? 'float ed=smoothstep(.36,.5,abs(vU.x-.5)+a.r*.06); c=mix(c,vec3(.92,.96,.95)*(uSun*.6+uShade*.4),ed*.55*(.5+.5*sin(vU.y*160.+uTime*3.+a.r*9.)));' : ''}
      for(int i=0;i<4;i++){ vec4 L=uLamps[i]; float l=length(L.xz-p); c+=vec3(1.,.62,.28)*L.w*pow(max(0.,1.-l/7.),2.)*.7; }
      float d=length(vP-cameraPosition), hz=(1.-exp(-max(0.,d-15.)*.0135*uHazeAmt)); c=mix(c,uHaze,clamp(hz,0.,.93)); gl_FragColor=vec4(c,.0); }` });
}
export function water(t: Tex) {
  const g = new THREE.Group(), P = waterMat(t, false);
  for (const p of L.PADDIES) { const m = new THREE.Mesh(new THREE.PlaneGeometry(p.x1 - p.x0 + 0.3, p.z1 - p.z0 + 0.3).rotateX(-Math.PI / 2), P); m.position.set((p.x0 + p.x1) / 2, -0.055, (p.z0 + p.z1) / 2); g.add(m); }
  const N = 60, v: number[] = [], u: number[] = [], id: number[] = []; for (let i = 0; i <= N; i++) { const z = 1.4 + (i / N) * 34, c = L.canalX(z); v.push(c - 1.35, -0.60, z, c + 1.35, -0.60, z); u.push(0, i / N, 1, i / N); if (i < N) id.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); cg.setIndex(id); g.add(new THREE.Mesh(cg, waterMat(t, true))); return g;
}

/** 水圳兩邊砌的石頭 */
export function canalWall() {
  const base = new THREE.IcosahedronGeometry(0.5, 2), P = base.attributes.position; for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i); const m = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)); v.multiplyScalar(0.5 * (0.42 / 0.5) / (m * 0.62 + 0.5 * 0.38)); P.setXYZ(i, v.x, v.y, v.z); } base.computeVertexNormals();
  const M: THREE.Matrix4[] = [], C: THREE.Color[] = []; for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let z = 2.35 + (r % 2) * 0.2; z < 27;) { const w = rr(0.42, 0.72), cx = L.canalX(z + w / 2), sl = Math.atan(0.7 * 0.28 * Math.cos((z + w / 2) * 0.28)); M.push(new THREE.Matrix4().compose(new THREE.Vector3(cx + s * (L.CANAL_W + 0.13 + r * 0.045 + rr(-0.03, 0.03)), -0.74 + r * 0.25, z + w / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(rr(-0.08, 0.08), sl + rr(-0.08, 0.08), rr(-0.1, 0.1))), new THREE.Vector3(0.52, rr(0.27, 0.33), w * 1.16))); const g = rr(0.50, 0.74); C.push(new THREE.Color(g * 1.03, g * 0.99, g * 0.90).lerp(new THREE.Color(0.34, 0.44, 0.24), r < 2 ? rr(0.1, 0.6) : rr(0, 0.25)).multiplyScalar(r === 0 ? 0.6 : 1)); z += w; }
  for (let x = -1.5; x < 1.5; x += 0.5) for (let r = 0; r < 4; r++) { M.push(new THREE.Matrix4().compose(new THREE.Vector3(L.canalX(2.4) + x + (r % 2) * 0.2, -0.74 + r * 0.25, 2.42), new THREE.Quaternion(), new THREE.Vector3(0.6, 0.31, 0.5))); const g = rr(0.45, 0.66); C.push(new THREE.Color(g, g * 0.98, g * 0.9)); }
  const m = new THREE.InstancedMesh(base, paint({ brush: 0.3, brushScale: 0.8, line: 0.9 }), M.length); M.forEach((q, i) => { m.setMatrixAt(i, q); m.setColorAt(i, C[i]); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
}

// ---- 天空與遠山 ----
export const skyU = { uSky: { value: new THREE.Color(1, 1, 1) }, uStorm: { value: 0 }, uSwirl: { value: 0 }, uEyes: { value: 0 }, uFlash: { value: 0 }, uTurn: { value: 0 } };          // uTurn 鏡頭轉了幾圈：圖跟著反方向捲，看起來就固定在世界上（左右鏡射的圖，轉一圈剛好接得起來）
export function sky(t: Tex) {
  t.sky.wrapS = t.sky.wrapT = THREE.MirroredRepeatWrapping; t.hills.wrapS = THREE.MirroredRepeatWrapping; const g = new THREE.Group(), arc = Math.PI * 1.2;
  const cyl = (r: number, h: number, y: number) => new THREE.CylinderGeometry(r, r, h, 48, 1, true, Math.PI - arc / 2, arc).translate(0, y, 0);
  const s = new THREE.Mesh(cyl(150, 130, 47), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...lightU, ...skyU, uTime: windU.uTime, tS: { value: t.sky } }, vertexShader: 'varying vec2 vU; void main(){ vU=vec2(1.-uv.x,uv.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`varying vec2 vU; uniform sampler2D tS,uBrush; uniform vec3 uSky,uHaze,uSun,uShade; uniform float uStorm,uSwirl,uEyes,uTime,uNight,uFlash,uTurn;
    void main(){ vec2 u=vec2((vU.x-.5)*2.15+.52,vU.y*1.28-.16); vec2 c=vec2(.66,.50), d=(u-c)*vec2(1.75,1.); float r=length(d);
      float a=uSwirl*(1.9/(r*3.2+.35)+uTime*.05/(r+.3)); float cs=cos(a),sn=sin(a); vec2 sw=c+mat2(cs,-sn,sn,cs)*d/vec2(1.75,1.); u=mix(u,sw,uSwirl);
      vec3 br=texture2D(uBrush,vU*vec2(5.,2.4)+uTime*.004).rgb-.5; u+=br.r*.010+vec2(uTime*.0016,0.);
      vec3 k=texture2D(tS,u-vec2(uTurn*4.,0.)).rgb; float y=dot(k,vec3(.3,.55,.15)); vec3 st=mix(vec3(.16,.20,.29),vec3(.70,.76,.84),y*y*1.15); k=mix(k*uSky,st*mix(vec3(1.),uSky,.55),uStorm*.88);
      if(uSwirl>.01){ float arm=.5+.5*sin(atan(d.y,d.x)*3.+log(r+.02)*7.5-uTime*.35); k=mix(k,k*mix(vec3(.62,.66,.78),vec3(1.18,1.14,1.08),arm),uSwirl*.75*smoothstep(.95,.25,r)); float ey=smoothstep(.115,.07,r); k=mix(k,vec3(.86,.90,.92)*mix(vec3(1.),uSky,.4),ey*uSwirl*.9);
        for(int i=0;i<2;i++){ vec2 q=d-vec2(float(i)*.062-.031,.006); q.y/=mix(.08,1.,uEyes); float e=smoothstep(.0145,.0105,length(q*vec2(1.,.78))); k=mix(k,vec3(.10,.09,.13),e*step(.02,uEyes)); float h=smoothstep(.005,.003,length(q-vec2(-.003,.005))); k=mix(k,vec3(1.),h*uEyes);} }
      k=mix(k,k*vec3(.30,.38,.70),uNight*.75); k+=uFlash*vec3(.5,.55,.7);
      k=mix(uHaze,k,smoothstep(.13,.36,vU.y+br.r*.03)); gl_FragColor=vec4(k,0.); }` }));
  s.renderOrder = -10; s.frustumCulled = false; g.add(s);
  const h = new THREE.Mesh(cyl(82, 21, 7.6), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: false, uniforms: { ...lightU, tH: { value: t.hills }, uStorm: skyU.uStorm, uTurn: skyU.uTurn }, vertexShader: 'varying vec2 vU; void main(){ vU=vec2(1.-uv.x,uv.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 vU; uniform sampler2D tH; uniform vec3 uHaze,uSun,uShade; uniform float uStorm,uNight,uHazeAmt,uTurn; void main(){ vec4 k=texture2D(tH,vec2((vU.x-.5)*2.5+.5-uTurn*4.,vU.y)); if(k.a<.5) discard; vec3 c=k.rgb*mix(uShade,uSun,.72); c=mix(c,uHaze,.16+.20*uStorm*uHazeAmt); gl_FragColor=vec4(c,0.); }' }));
  h.frustumCulled = false; g.add(h); return g;
}

// ---- 房子：手繪的牆貼到真的立體房子上 ----
function quad(a: number[], b: number[], c: number[], d: number[], uv = [0, 0, 1, 1]) { const inset = (v: number) => 0.010 + v * 0.980, insV = (v: number) => 0.012 + v * 0.958; uv = [inset(uv[0]), insV(uv[1]), inset(uv[2]), insV(uv[3])]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); const [u0, v0, u1, v1] = uv; g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2)); g.computeVertexNormals(); return g; }
export function houses(t: Tex) {
  const G = new THREE.Group(), add = (g: THREE.BufferGeometry | THREE.BufferGeometry[], map: THREE.Texture, p: THREE.Object3D, line = 0.8) => { const m = new THREE.Mesh(Array.isArray(g) ? mergeGeometries(g) : g, paint({ map, brush: 0.08, line, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  t.brick.wrapS = t.brick.wrapT = t.plaster.wrapS = t.plaster.wrapT = THREE.MirroredRepeatWrapping;
  const make = (i: number) => {
    const shop = i === 0, o = L.HOUSES[i], W = o.w, D = o.d, H = shop ? 2.42 : 2.25, rise = 1.25, ov = 0.42, g = new THREE.Group(), z = D / 2, x = W / 2, side = shop ? t.brick : t.plaster;
    g.position.set(o.x, 0.02, o.z); g.rotation.y = shop ? 0.05 : -0.06;
    if (shop) {                                                                     // 店門是真的凹進去的
      const X = (u: number) => -x + u * W, a = 0.330, b = 0.668, v = 0.575, f = (u0: number, v0: number, u1: number, v1: number) => quad([X(u0), v0 * H, z], [X(u1), v0 * H, z], [X(u1), v1 * H, z], [X(u0), v1 * H, z], [u0, v0, u1, v1]);
      add([f(0, 0, a, 1), f(b, 0, 1, 1), f(a, v, b, 1)], t.shop_wall, g); add(quad([X(a) - 0.1, 0, z - 0.95], [X(b) + 0.1, 0, z - 0.95], [X(b) + 0.1, v * H + 0.12, z - 0.95], [X(a) - 0.1, v * H + 0.12, z - 0.95], [a, 0, b, v]), t.shop_wall, g);
      const n = new Batch(); n.box(X(a) - 0.03, v * H / 2, z - 0.48, 0.06, v * H, 0.95, '#6b4630', [0, 0, 0], 0.5).box(X(b) + 0.03, v * H / 2, z - 0.48, 0.06, v * H, 0.95, '#6b4630', [0, 0, 0], 0.5).box(0, 0.03, z - 0.45, 2.6, 0.06, 1.0, '#a89a88').box((X(a) + X(b)) / 2, v * H + 0.05, z - 0.45, 2.5, 0.05, 0.95, '#4a3426', [0, 0, 0], 0.5); g.add(n.mesh(paint({ vertexColors: true, ao: true })));
      // 雨棚：條紋布，會被風掀
      const aw = new THREE.PlaneGeometry(2.95, 1, 24, 6).toNonIndexed(), P = aw.attributes.position, n2 = P.count, C = new Float32Array(n2 * 4), F = new Float32Array(n2), c1 = col('#3f7f63'), c2 = col('#f3ead2');
      for (let k = 0; k < n2; k++) { const px = P.getX(k), py = 0.5 - P.getY(k), tri = Math.floor(k / 3) * 3, cx = (P.getX(tri) + P.getX(tri + 1) + P.getX(tri + 2)) / 3, c = Math.floor((cx + 1.475) / (2.95 / 12)) % 2 ? c1 : c2; C.set([c.r, c.g, c.b, 1], k * 4); const drop = Math.max(0, py - 0.82); F[k] = py * py * 0.16 + drop * 1.0; }
      for (let k = 0; k < n2; k++) { const py = 0.5 - P.getY(k); const drop = Math.max(0, py - 0.82), run = Math.min(py, 0.82) / 0.82; P.setXYZ(k, P.getX(k), H * 0.93 - run * 0.42 - drop * 1.0 * (1 + 0.35 * Math.abs(Math.sin((P.getX(k) + 1.475) * Math.PI / (2.95 / 12)))), z + 0.03 + run * 0.95); }
      aw.setAttribute('color', new THREE.BufferAttribute(C, 4)); aw.setAttribute('aFlex', new THREE.BufferAttribute(F, 1)); aw.deleteAttribute('uv'); aw.computeVertexNormals();
      const am = new THREE.Mesh(aw, paint({ vertexColors: true, ao: true, kind: 'foliage', push: false, side: THREE.DoubleSide, line: 0.7 })); am.castShadow = am.receiveShadow = true; am.customDepthMaterial = shadowMat({ flex: true, push: false }); g.add(am);
    } else add(quad([-x, 0, z], [x, 0, z], [x, H, z], [-x, H, z]), t.house_wall, g);
    const s = side === t.brick ? 1.3 : 0.7;
    for (const q of [-1, 1]) { const wall = new THREE.BufferGeometry(), v = [q * x, 0, z, q * x, 0, -z, q * x, H, -z, q * x, 0, z, q * x, H, -z, q * x, H, z, q * x, H, z, q * x, H, -z, q * x, H + rise * 0.96, 0]; wall.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const uv: number[] = []; for (let k = 0; k < 9; k++) uv.push(v[k * 3 + 2] * s * 0.8, v[k * 3 + 1] * s * 0.55); wall.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); wall.computeVertexNormals(); add(wall, side, g); }
    const ey = H - ov * rise / (D / 2) + 0.06, ex = x + 0.30, ez = z + ov, roof = shop ? t.shop_roof : t.house_roof;
    add([quad([-ex, ey, ez], [ex, ey, ez], [ex, H + rise + 0.06, 0], [-ex, H + rise + 0.06, 0], [0, 0, 1, 0.975]), quad([ex, ey, -ez], [-ex, ey, -ez], [-ex, H + rise + 0.06, 0], [ex, H + rise + 0.06, 0], [0, 0, 1, 0.975])], roof, g, 1);
    const b = new Batch(), ang = Math.atan2(rise, D / 2);
    for (const q of [-1, 1]) b.box(0, (ey + H + rise) / 2 - 0.03, q * ez / 2, ex * 2 - 0.02, 0.05, Math.hypot(ez, H + rise - ey), '#5b4030', [q * ang, 0, 0], 0.55);
    if (shop) {                                                                     // 屋瓦的立體邊緣和屋脊
      for (const q of [-1, 1]) for (let k = 0; k < 27; k++) for (const [r, len, cs] of [[0.135, 0.42, ['#cf6a42', '#c05a36', '#d87f55', '#b24f30']], [0.092, 0.436, ['#a84a2c']]] as [number, number, string[]][]) b.add(new THREE.CylinderGeometry(r, r, len, 18), cs.length > 1 ? cs[Math.floor(rnd() * 4)] : cs[0], new THREE.Matrix4().compose(new THREE.Vector3(-ex + 0.14 + k * (ex * 2 - 0.28) / 26, ey + 0.11, q * (ez - 0.14)), new THREE.Quaternion().setFromEuler(new THREE.Euler(q * (ang + Math.PI / 2), 0, 0)), new THREE.Vector3(1, 1, 1)));
      for (const [w, y, h, d, c] of [[ex * 2 + 0.14, 0.11, 0.21, 0.28, '#e4d6bd'], [ex * 2 + 0.17, 0.135, 0.045, 0.31, '#6f9d92'], [ex * 2 + 0.28, 0.25, 0.08, 0.35, '#cf5a37']] as const) { const g = new THREE.BoxGeometry(w, h, d, 72, 1, 1), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const u = Math.abs(P.getX(k)) / ex; const up = 0.24 * u ** 3.5; P.setY(k, h > 0.2 && P.getY(k) < 0 ? P.getY(k) - 0.02 + up * 0.10 : P.getY(k) + up); } g.computeVertexNormals(); b.add(g, c, new THREE.Matrix4().makeTranslation(0, H + rise + y, 0)); }     // 屋脊：一條往兩頭翹的順曲線
    } else { b.box(0, H + rise + 0.09, 0, ex * 2 + 0.04, 0.10, 0.42, '#8fa0b2'); for (let k = 0; k < 9; k++) b.box(-x + 0.2 + k * (W - 0.4) / 8, H - 0.17, z + 0.17, 0.10, 0.11, 0.40, '#6d4a30', [ang, 0, 0], 0.7); }
    b.box(0, 0.02, z + 0.28, W + 0.3, 0.12, 0.62, '#c3b8a6'); g.add(b.mesh(paint({ vertexColors: true, ao: true }))); G.add(g); return g;
  };
  const shop = make(0), home = make(1);
  const label = (txt: string, w: number, h: number, bg: string, fg: string, vert = false, size = 0.72) => { const c = document.createElement('canvas'), k = 128; c.width = w * k; c.height = h * k; const x = c.getContext('2d')!; x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; const n = [...txt], s = (vert ? c.width : c.height) * size; x.font = `${s}px Huninn, sans-serif`; n.forEach((q, i) => x.fillText(q, vert ? c.width / 2 : (i + 0.5) * c.width / n.length, vert ? (i + 0.5) * c.height / n.length : c.height * 0.53)); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; };
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.52, 0.06), paint({ map: label('柑仔店', 1.5, 0.52, '#7a4c2a', '#fff0cf'), line: 1 })); sign.position.set(0.02, 2.66, L.HOUSES[0].d / 2 + 0.62); sign.castShadow = true; shop.add(sign);
  for (const [tx, dx, dy, w, h, v] of [['平安', -0.60, 0.98, 0.20, 0.95, true], ['順遂', 0.60, 0.98, 0.20, 0.95, true], ['好厝邊', 0, 1.78, 0.95, 0.20, false]] as const) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paint({ map: label(tx, w, h, '#c8321f', '#2a1610', v, 0.8), line: 0.6 })); m.position.set(1.62 / 7 * 7 * 0.985 - 0.72 + dx, dy, L.HOUSES[1].d / 2 + 0.03); home.add(m); }
  return { group: G, sign };
}

/** 老榕樹的葉子：手繪葉叢的卡片長在枝頭外圍，外亮內暗，風來一起晃，陽光從縫裡漏下來 */
export function banyanCrown(t: Tex, tips: number[][]) {
  const list: Card[] = [], blobs = [...tips.map((p) => [p[0], p[2] + 0.35, -p[1], rr(1.25, 1.6)]), [0, 6.0, 0, 1.7], [-1.9, 5.6, 0.5, 1.6], [2.0, 5.7, 0.4, 1.6], [0.2, 5.1, 1.7, 1.5], [-3.4, 4.6, 0.7, 1.3], [3.5, 4.6, 0.7, 1.3], [-1.6, 4.7, 1.7, 1.3], [1.8, 4.6, 1.8, 1.3]], C = new THREE.Vector3(0, 4.6, 0);
  for (const b of blobs) for (let i = 0; i < 30; i++) {
    const a = rr(0, 6.283), v = rr(-0.45, 1), s = Math.sqrt(1 - v * v), r = b[3] * rr(0.62, 1.0), p = new THREE.Vector3(b[0] + Math.cos(a) * s * r * 1.12, b[1] + v * r * 0.72, b[2] + Math.sin(a) * s * r * 0.9), top = (p.y - 3.4) / 3.6, out = p.distanceTo(C) / 4.2, w = rr(0.95, 1.5);
    const lit = top * 0.75 + out * 0.45 + rr(-0.18, 0.18) > 0.62; list.push({ x: p.x, y: p.y, z: p.z, w, h: w * 0.95, cell: Math.floor(rr(0, 3)) + (lit ? 0 : 3), yaw: rr(-0.7, 0.7) + (p.z < -0.6 ? Math.PI : 0), lean: rr(-0.5, 0.35), tint: new THREE.Color().setHSL(0.24 + rr(-0.02, 0.03), 0.35, 0.5).lerp(new THREE.Color(0.86, 1, 0.94), 0.70).multiplyScalar(0.72 + 0.42 * Math.min(1.05, Math.max(0, top * 0.7 + out * 0.35))), flex: rr(0.22, 0.5) });
  }
  return cards(list, t.leaves, 3, 2, { centre: true, ao: 0.62, up: 0.9, seg: 1, alphaTest: 0.4 });
}

export function plants(t: Tex) {
  const g = new THREE.Group(), y = L.height, tall: Card[] = [], low: Card[] = [], rice: Card[] = [], pl: Card[] = [];
  const free = (x: number, z: number, m = 0.2) => Math.abs(z - L.roadZ(x)) > L.ROAD_W + m && !(z > 2 && Math.abs(x - L.canalX(z)) < L.CANAL_W + 0.35 + m) && !L.paddyAt(x, z, 0.1) && !(z > 0 && Math.abs(x - L.pathX(z)) < 0.6 + m) && !L.HOUSES.some((h) => Math.abs(x - h.x) < h.w / 2 + 0.5 && Math.abs(z - h.z) < h.d / 2 + 1.5) && Math.hypot(x - L.SHRINE.x, z - L.SHRINE.z) > 1.35 && Math.hypot(x - L.TREE.x, z - L.TREE.z) > 1.3;
  for (const q of L.TALL) { const n = Math.round(q.a * q.b * 78); for (let i = 0; i < n; i++) { const a = rr(0, 6.283), r = Math.sqrt(rnd()) * (1 + 0.10 * Math.sin(a * 5 + q.x)), x = q.x + Math.cos(a) * q.a * r, z = q.z + Math.sin(a) * q.b * r, h = rr(0.72, 1.05) * (1.05 - 0.28 * r * r), e = rnd(); tall.push({ x, y: y(x, z) - 0.03, z, w: h * 1.12, h, cell: e > 0.90 ? 8 : Math.floor(rr(0, 3)), yaw: rr(-0.7, 0.7), tint: e > 0.90 ? new THREE.Color(1, 1.02, 0.98) : new THREE.Color(0.38, 0.76, 0.62).lerp(new THREE.Color(0.62, 0.90, 0.62), rnd() * 0.7).multiplyScalar(rr(0.86, 1.10)), flex: 1 }); } }
  for (let i = 0; i < 6800; i++) { const x = rr(-24, 24), z = rr(-10, 21); if (!free(x, z, 0.02)) continue; const cl = Math.sin(x * 1.3 + 2 * Math.sin(z * 0.7)) * Math.sin(z * 1.5 + Math.sin(x * 0.9)); if (cl < rr(-0.7, 0.75)) continue; const e = rnd(), h = e > 0.94 ? rr(0.34, 0.5) : rr(0.15, 0.24) + 0.14 * Math.max(0, cl); low.push({ x, y: y(x, z) - 0.02, z, w: h * 1.35, h, cell: e > 0.94 ? 6 + Math.floor(rr(0, 2)) : Math.floor(rr(0, 3)), yaw: rr(-0.8, 0.8), tint: new THREE.Color(0.58, 0.92, 0.60).lerp(new THREE.Color(0.80, 1.02, 0.60), rnd()).multiplyScalar(rr(0.92, 1.14)), flex: 0.42 }); }
  for (const p of L.PADDIES) for (let x = p.x0 + 0.3; x < p.x1 - 0.2; x += 0.46) for (let z = p.z0 + 0.3; z < p.z1 - 0.2; z += 0.42) { const X = x + rr(-0.06, 0.06), Z = z + rr(-0.06, 0.06), h = p.ripe ? rr(0.62, 0.78) : rr(0.40, 0.54); rice.push({ x: X, y: -0.14, z: Z, w: h * (p.ripe ? 1.05 : 0.9), h, cell: (p.ripe ? 9 : 3) + Math.floor(rr(0, 3)), yaw: rr(-0.6, 0.6), tint: (p.ripe ? new THREE.Color(1, 1, 1) : new THREE.Color(0.74, 1, 0.86)).multiplyScalar(rr(0.88, 1.08)), flex: 0.8 }); }
  for (let i = 0; i < 620; i++) { const x = rr(-34, 34), z = rr(-33, -15), h = rr(0.8, 1.1); rice.push({ x, y: y(x, z) - 0.05, z, w: h * 2.4, h, cell: 9 + Math.floor(rr(0, 3)), yaw: rr(-0.3, 0.3), flex: 0.7 }); }   // 遠處的稻田
  const P = (x: number, z: number, cell: number, h: number, asp: number, flex = 0.22) => pl.push({ x, y: y(x, z) - 0.05, z, w: h * asp, h, cell, yaw: rr(-0.35, 0.35), flex, tint: (cell === 3 ? new THREE.Color(0.98, 1, 1) : new THREE.Color(0.80, 0.96, 0.90)).multiplyScalar(rr(0.92, 1.08)) });
  // 0 檳榔 1 香蕉 2 闊葉樹 3 扶桑 4 灌木 5 芋葉
  for (const [x, z, h] of [[-15.6, -4.6, 6.6], [-16.8, -6.2, 5.8], [-14.9, -7.4, 6.2], [15.8, -8.4, 6.4], [17.2, -7.2, 5.7], [5.2, -10.4, 6.0], [-5.6, -10.6, 6.6], [-23.2, 6, 6.2], [-22.6, 12.5, 5.6]]) P(x, z, 0, h, 0.52, 0.34);
  for (const [x, z, h] of [[-14.6, -3.4, 2.5], [15.0, -4.4, 2.7], [16.3, -5.4, 2.4], [6.0, -7.6, 2.5], [-5.2, -7.8, 2.4], [-22.4, 2.6, 2.6]]) P(x, z, 1, h, 0.98, 0.3);
  for (const [x, z, h] of [[-19, -9, 4.6], [-8.5, -11, 4.4], [9.5, -11, 4.8], [20, -10, 4.7], [13.5, -13, 4.2], [-13, -13, 4.4], [2.5, -13.5, 4.2], [21, 4, 4.8], [22, 11, 4.6], [20, 17, 4.8], [-23, 18, 4.6], [24, -3, 4.4], [-27.5, -8.5, 4.8]]) P(x, z, 2, h, 0.95, 0.16);
  for (const [x, z, h] of [[5.7, -3.6, 1.25], [14.5, -2.7, 1.2], [-5.5, -3.5, 1.2], [-15, -2.4, 1.3], [1.1, 3.5, 0.9], [17.4, 2.9, 1.1], [-3.6, -3.0, 1.0]]) P(x, z, 3, h, 1.08, 0.16);
  for (const [x, z, h] of [[4.4, -8.6, 1.3], [-4.2, -9, 1.4], [18.5, 7.5, 1.3], [18.2, 9.4, 1.1], [8.2, 15.6, 1.3], [1.4, 16.2, 1.2], [18.6, 14.8, 1.4], [-3.9, 13.4, 0.9], [-21.8, 9.6, 1.2], [12.6, 17.4, 1.3], [5.6, 17.8, 1.3], [-9.6, -8.4, 1.4], [8, -8.6, 1.4], [16.2, 17, 1.2]]) P(x, z, 4, h, 1.32, 0.14);
  for (const [x, z, h] of [[0.0, 4.6, 0.75], [-3.65, 8.6, 0.7], [0.3, 9.8, 0.8], [-0.2, 14.5, 0.85], [-8.8, 12.6, 0.8], [-4.4, 11.0, 0.62]]) P(x, z, 5, h, 1.2, 0.3);
  // 南邊：從空中才看得到的樹和稻田（自己算亂數，不動到前面的排法）
  const hs = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  for (const [x, z, h] of [[25, 25, 4.8], [16, 27, 4.4], [8, 29, 4.9], [-2, 26.5, 4.3], [-13, 28, 4.8], [-24, 25, 4.5], [30, 14, 4.7], [-31, 14, 4.6], [31, 33, 4.9], [-34, 31, 4.8]]) pl.push({ x, y: y(x, z) - 0.05, z, w: h * 0.95, h, cell: 2, yaw: 0.6 * (hs(x + z) - 0.5), flex: 0.16, tint: new THREE.Color(0.80, 0.96, 0.90) });
  for (const [x, z, h] of [[20, 23, 6.2], [21.5, 24.6, 5.6], [-9, 25.5, 6.4], [-27, 21, 6.0]]) pl.push({ x, y: y(x, z) - 0.05, z, w: h * 0.52, h, cell: 0, yaw: 0, flex: 0.34, tint: new THREE.Color(0.80, 0.96, 0.90) });
  for (let i = 0; i < 700; i++) { const x = -36 + 74 * hs(i + 0.3), z = 30 + 13 * hs(i * 1.7 + 9.1), h = 0.8 + 0.3 * hs(i * 2.3); rice.push({ x, y: y(x, z) - 0.05, z, w: h * 2.4, h, cell: 9 + Math.floor(3 * hs(i * 3.1)), yaw: 0.6 * (hs(i * 4.7) - 0.5), flex: 0.7 }); }
  g.add(cards(tall, t.blades, 6, 2, { ao: 0.18, seg: 4, fade: true }), cards(low.filter((c) => !L.bare(c.x, c.z)), t.blades, 6, 2, { ao: 0.5, seg: 2, shadow: false, up: 1.2 }), cards(rice, t.blades, 6, 2, { ao: 0.32, seg: 3, shadow: false, up: 1.0, fade: true }), cards(pl, t.plants, 3, 2, { cross: true, ao: 0.4, seg: 4, fade: true }));
  const b: Card[] = [], B = (x: number, z: number, cell: number, h: number, a: number) => b.push({ x, y: Math.max(y(x, z), 0.06), z, w: h * a, h, cell, yaw: rr(-0.15, 0.15), flex: 0.02 });   // 0 繡球 1 白花 2 鳳梨箱 3 橘子箱 4 紅凳 5 藍凳 6 紅葉盆 7 綠葉盆
  B(-8.15, -2.85, 2, 0.66, 1.0); B(-7.35, -2.75, 3, 0.62, 1.06); B(-11.95, -2.72, 4, 0.52, 0.78); B(-12.55, -2.45, 5, 0.52, 0.82); B(-13.2, -2.95, 0, 0.75, 0.84); B(-6.85, -3.0, 7, 0.66, 0.80); B(6.95, -3.1, 0, 0.8, 0.84); B(13.35, -3.05, 6, 0.75, 0.72); B(12.75, -2.95, 1, 0.62, 0.70); B(7.6, -2.85, 1, 0.6, 0.70);
  B(L.SHED.x - 1.25, L.SHED.z + 0.75, 7, 0.60, 0.80); B(L.SHED.x + 0.95, L.SHED.z - 0.35, 4, 0.52, 0.78);
  g.add(cards(b, t.bits, 8, 1, { ao: 0.6, seg: 1, cross: false })); return g;
}

/** 竹林：北邊一整片高竹子（跟著風彎），路邊有竹筍、矮竹和落葉。南邊只放矮的，不擋鏡頭 */
export function bamboo(t: Tex) {
  const g = new THREE.Group(), SEG = 14, one = new THREE.CylinderGeometry(0.42, 1, 1, 7, SEG * 2).translate(0, 0.5, 0), P = one.attributes.position, n = P.count, C = new Float32Array(n * 4), F = new Float32Array(n);
  const flexAt = (h: number) => 1.15 * h * h;
  for (let i = 0; i < n; i++) { const h = P.getY(i), k = Math.round(h * SEG * 2), node = k % 2 === 0; if (node) { P.setX(i, P.getX(i) * 1.13); P.setZ(i, P.getZ(i) * 1.13); } const c = node ? 0.62 : 1; C.set([c, c, node ? c * 0.8 : c, 0.35 + 0.65 * Math.min(1, h * 5)], i * 4); F[i] = flexAt(h); }
  one.deleteAttribute('uv'); one.setAttribute('color', new THREE.BufferAttribute(C, 4)); one.setAttribute('aFlex', new THREE.BufferAttribute(F, 1)); one.computeVertexNormals();
  const M: THREE.Matrix4[] = [], T2: THREE.Color[] = [], sp: Card[] = [], low: Card[] = [], cs = ['#7f9f45', '#93ad4c', '#6c9142', '#a9b356', '#c0b25e'], q = new THREE.Quaternion(), e = new THREE.Euler(), top = new THREE.Vector3();
  const culm = (x: number, z: number, H: number, lx: number, lz: number, sprays: number) => {
    const y = L.height(x, z) - 0.1, r = 0.062 + 0.030 * rnd(); e.set(lz, rnd() * 6, -lx); q.setFromEuler(new THREE.Euler(lz, 0, -lx)); M.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(r, H, r))); const dark = Math.min(1, Math.max(0, (-z - 2.5) / 7)); T2.push(col(cs[Math.floor(rnd() * 5)]).multiplyScalar(1 - 0.45 * dark));
    for (let i = 0; i < sprays; i++) { const h = 0.40 + 0.60 * ((i + rnd() * 0.8) / sprays), s = rr(1.25, 2.0) * (1.12 - 0.35 * h), a = rr(-1, 1); top.set(0, h * H, 0).applyQuaternion(q); sp.push({ x: x + top.x + a * s * 0.36, y: y + top.y + rr(-0.1, 0.25), z: z + top.z + rr(-0.15, 0.5), w: s * 1.18, h: s, cell: rnd() < 0.36 ? 0 : rnd() < 0.7 ? 1 : 2, yaw: rr(-0.7, 0.7) + (rnd() < 0.5 ? Math.PI : 0), flex: 2 * flexAt(h), tint: new THREE.Color(1, 1, 1).multiplyScalar((0.80 + 0.30 * h) * (1 - 0.42 * dark)) }); }
  };
  for (let x = -23.2; x > -70; x -= 0.62) for (let r = 0; r < 4; r++) { const X = x + rr(-0.35, 0.35), z = L.groveZ(X) - 2.75 - r * 1.75 - rr(0, 1.2); if (Math.abs(X - L.GULLY.x) < 1.9 || (X > -26 && r < 2 && rnd() < 0.6)) continue; culm(X, z, rr(6.2, 9.4), rr(-0.07, 0.07), rr(-0.02, 0.10), r === 0 ? 6 : 4); }
  for (let x = -25; x > -69; x -= 0.75) { const X = x + rr(-0.3, 0.3); if (Math.abs(X - L.GULLY.x) < 1.7) continue; const u = rnd(), z = L.groveZ(X) + (u < 0.55 ? -rr(1.75, 2.6) : rr(1.7, 5.5)), h = u < 0.12 ? rr(0.42, 0.75) : rr(0.55, 0.95); low.push({ x: X, y: L.height(X, z) - 0.04, z, w: h * (u < 0.12 ? 0.62 : 1.05), h, cell: u < 0.12 ? 3 : 4, yaw: rr(-0.4, 0.4), flex: u < 0.12 ? 0.02 : 0.35 }); }
  for (let i = 0; i < 145; i++) { const X = rr(-68, -24), z = L.groveZ(X) + rr(-2.6, 5), h = rr(0.12, 0.2); if (Math.abs(X - L.GULLY.x) < 1.8) continue; low.push({ x: X, y: L.height(X, z) - 0.02, z, w: h * 3.4, h, cell: 5, yaw: rr(-0.5, 0.5), flex: 0.04 }); }
  for (let i = 0; i < 34; i++) { const a = rr(0, 6.283), r = Math.sqrt(rnd()) * 1.12, X = L.THICKET_X + Math.cos(a) * r, z = L.groveZ(L.THICKET_X) - 0.75 + Math.sin(a) * r, h = rr(0.62, 0.98); low.push({ x: X, y: L.height(X, z) - 0.05, z, w: h * 1.05, h, cell: 4, yaw: rr(-0.5, 0.5), flex: 0.3 }); }                         // 第二個結底下那一叢
  const gr: Card[] = []; for (let i = 0; i < 2050; i++) { const X = rr(-70, -23.6), z = L.groveZ(X) + rr(-7, 9); if (Math.abs(z - L.groveZ(X)) < 1.45 || Math.abs(X - L.GULLY.x) < 1.75 || Math.sin(X * 1.1 + 2 * Math.sin(z * 0.8)) < rr(-0.8, 0.6)) continue; const h = rr(0.16, 0.34); gr.push({ x: X, y: L.height(X, z) - 0.02, z, w: h * 1.35, h, cell: Math.floor(rr(0, 3)), yaw: rr(-0.7, 0.7), flex: 0.35, tint: new THREE.Color(0.82, 0.92, 0.72).multiplyScalar(rr(0.8, 1.1)) }); }
  g.add(cards(gr, t.blades, 6, 2, { ao: 0.5, seg: 2, shadow: false, up: 1.2 }));
  const wall: Card[] = []; for (let i = 0; i < 200; i++) { const X = rr(-75, -22), z = rr(-16, -10), h = rr(3.2, 5.2); wall.push({ x: X, y: L.height(X, z) + rr(-0.6, 4.6), z, w: h * 1.15, h, cell: 1, yaw: rr(-0.4, 0.4), flex: 0.5, tint: new THREE.Color(0.42, 0.52, 0.50).multiplyScalar(rr(0.8, 1.1)) }); }
  const m = new THREE.InstancedMesh(one, paint({ vertexColors: true, ao: true, kind: 'foliage', brush: 0.22, brushScale: 0.8, line: 0.7 }), M.length); M.forEach((k, i) => { m.setMatrixAt(i, k); m.setColorAt(i, T2[i]); }); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = shadowMat({ flex: true }); m.frustumCulled = false;
  g.add(m, cards(sp, t.bamboo, 3, 2, { centre: true, ao: 0.75, seg: 1, up: 0.9, alphaTest: 0.36 }), cards(low, t.bamboo, 3, 2, { cross: true, ao: 0.45, seg: 2, fade: true }), cards(wall, t.bamboo, 3, 2, { ao: 0.4, seg: 1, shadow: false }));
  const w = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 24, 1, 1).rotateX(-Math.PI / 2), waterMat(t, false)); w.position.set(L.GULLY.x, L.height(L.GULLY.x, L.groveZ(L.GULLY.x)) + 0.16, L.groveZ(L.GULLY.x) - 4); g.add(w); return g;
}

/** 第二張作業：作業紙上用蠟筆畫了一個漩渦，中間有兩個點 */
export function sheet() {
  const c = document.createElement('canvas'); c.width = 384; c.height = 288; const g = c.getContext('2d')!; g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, 384, 288); g.strokeStyle = '#c9d6e2'; g.lineWidth = 2; for (let y = 30; y < 288; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(384, y); g.stroke(); }
  g.lineCap = g.lineJoin = 'round'; for (const [col2, w, o] of [['#5c7fa8', 11, 0], ['#3f5f8a', 7, 1.6], ['#8fb0d0', 5, 3.4]] as const) { g.strokeStyle = col2; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 220; i++) { const a = i * 0.092 + o, r = 26 + i * 0.44 + 3 * Math.sin(i * 0.9 + o); g.lineTo(192 + Math.cos(a) * r * 1.22, 144 + Math.sin(a) * r * 0.98); } g.stroke(); }
  g.fillStyle = '#2f2a33'; for (const x of [182, 203]) { g.beginPath(); g.ellipse(x, 143, 4.5, 7, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const p = new THREE.PlaneGeometry(1.3, 0.975, 12, 6), P = p.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, 0.05 * Math.sin(P.getX(i) * 4.2)); p.computeVertexNormals();
  const m = new THREE.Mesh(p, paint({ map: t, side: THREE.DoubleSide, brush: 0.05, line: 0.8, extraFrag: 'gGlow=diffuseColor.rgb*.42;' })); m.visible = false; m.castShadow = true; return m;
}

/** 蓮霧仔躲的鐵皮棚：四根柱子、波浪鐵皮、舊輪胎和木箱。屋頂前高後低，看得到裡面 */
export function shed() {
  const b = new Batch(), W = 2.9, D = 2.1, rust = ['#8fa3ad', '#9db0b8', '#a9785a', '#86989f', '#b58a68', '#93a7b0'], hF = 1.92, hB = 1.52, tilt = Math.atan2(hF - hB, D);
  for (const sx of [-1, 1]) for (const [z, h] of [[D / 2 - 0.12, hF], [-D / 2 + 0.12, hB]] as const) b.box(sx * (W / 2 - 0.14), h / 2 - 0.05, z, 0.10, h + 0.1, 0.10, '#7a5638', [0, 0, sx * 0.015], 0.8);
  for (let i = 0; i < 24; i++) { const x = -W / 2 - 0.12 + (i + 0.5) * (W + 0.24) / 24; b.add(new THREE.CylinderGeometry(0.075, 0.075, D + 0.55, 7), rust[(i >> 2) % 6], new THREE.Matrix4().compose(new THREE.Vector3(x, (hF + hB) / 2 + 0.05 + (i % 2) * 0.03, 0.06), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - tilt, 0, 0)), new THREE.Vector3(1, 1, 0.55))); }
  b.box(0, hF - 0.06, D / 2 - 0.12, W, 0.08, 0.07, '#6b4a32').box(0, hB - 0.06, -D / 2 + 0.12, W, 0.08, 0.07, '#6b4a32'); for (let i = 0; i < 9; i++) b.box(-W / 2 + 0.2 + i * (W - 0.4) / 8, 0.62, -D / 2 + 0.06, 0.29, 1.24 + 0.08 * Math.sin(i * 2.3), 0.04, ['#8a6242', '#7c5638', '#946c49'][i % 3], [0, 0, 0.02 * Math.sin(i * 3)], 0.6);
  b.add(new THREE.TorusGeometry(0.24, 0.10, 10, 20), '#3d3a3d', new THREE.Matrix4().compose(new THREE.Vector3(W / 2 - 0.62, 0.30, -0.62), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.28, 0.2, 0)), new THREE.Vector3(1, 1, 1)), 0.8).box(-W / 2 + 0.55, 0.22, -0.55, 0.62, 0.42, 0.46, '#a07a50', [0, 0.2, 0], 0.8).box(-W / 2 + 0.50, 0.55, -0.58, 0.46, 0.26, 0.38, '#b48a5c', [0, -0.25, 0], 0.9);
  const m = b.mesh(paint({ vertexColors: true, ao: true, brush: 0.22, brushScale: 0.6 })); m.position.set(L.SHED.x, L.height(L.SHED.x, L.SHED.z) - 0.02, L.SHED.z); m.rotation.y = 0.06; return m;
}

/** 電線、曬衣繩：風大就晃 */
export function wires(poles: [number, number][]) {
  const b = new Batch(), strand = (a: THREE.Vector3, c: THREE.Vector3, sag: number, r: number, color: string, f: number) => { const p: THREE.Vector3[] = []; for (let i = 0; i <= 18; i++) { const k = i / 18; p.push(new THREE.Vector3().lerpVectors(a, c, k).add(new THREE.Vector3(0, -sag * 4 * k * (1 - k), 0))); } const L2 = a.distanceTo(c), dir = c.clone().sub(a).normalize(); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 26, r, 4), color, undefined, 1, (v) => { const k = Math.min(1, Math.max(0, v.clone().sub(a).dot(dir) / L2)); return f * 4 * k * (1 - k); }); };
  for (let i = 0; i + 1 < poles.length; i++) for (const [dx, yy] of [[-0.53, 5.08], [0.53, 5.08], [0.38, 4.68]]) { const [x, z] = poles[i], [X, Z] = poles[i + 1]; strand(new THREE.Vector3(x, yy, z + dx), new THREE.Vector3(X, yy, Z + dx), 0.62, 0.014, '#3a3230', 0.35); }
  const A = new THREE.Vector3(14.6, 1.75, -1.75), C = new THREE.Vector3(18.4, 1.75, -2.3); strand(A, C, 0.08, 0.012, '#e8e0d0', 0.05); for (const p of [A, C]) b.add(new THREE.CylinderGeometry(0.04, 0.05, 1.9, 8), '#a9824f', new THREE.Matrix4().makeTranslation(p.x, 0.9, p.z));
  ['#f2f0e6', '#7fb0cf', '#e8765a', '#f4d98a', '#f2f0e6'].forEach((c, i) => { const k = (i + 0.7) / 5.4, w = [0.62, 0.5, 0.55, 0.46, 0.5][i], h = [0.78, 0.6, 0.66, 0.5, 0.62][i], q = new THREE.PlaneGeometry(w, h, 4, 6).translate(0, -h / 2, 0); b.add(q, c, new THREE.Matrix4().makeTranslation(A.x + (C.x - A.x) * k, 1.68, A.z + (C.z - A.z) * k), 1, (v) => (-v.y / h) ** 1.5 * 0.75); });
  const m = b.mesh(paint({ vertexColors: true, ao: true, kind: 'foliage', side: THREE.DoubleSide, line: 0.5 })); m.customDepthMaterial = shadowMat({ flex: true }); m.frustumCulled = false; return m;
}
