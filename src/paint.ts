// 「立體的水彩畫」：所有材質共用同一套打光。受光／背光只有兩個顏色，交界用筆刷紋理打散，
// 再疊手繪的筆觸、環境遮蔽、遠處的空氣色。後製加鉛筆線、柔焦、紙紋。
import * as THREE from 'three';
import { windU, windGLSL } from './wind';

/** 一天的光線。遊戲裡照劇情慢慢從一個換到另一個 */
export interface Mood { sun: string; shade: string; haze: string; sky: string; dir: [number, number, number]; storm: number; night: number; sat: number; exp: number; hazeAmt: number; cloud: number }
export const MOODS: Record<string, Mood> = {
  morning: { sun: '#fff0d2', shade: '#7488c4', haze: '#c9e0ee', sky: '#ffffff', dir: [-0.55, 0.80, 0.52], storm: 0, night: 0, sat: 1.06, exp: 1.06, hazeAmt: 0.85, cloud: 0.62 },
  gather:  { sun: '#ffdcae', shade: '#66789f', haze: '#b9c6d6', sky: '#c3c9d8', dir: [-0.62, 0.66, 0.46], storm: 0.55, night: 0, sat: 0.98, exp: 1.0, hazeAmt: 1.05, cloud: 0.92 },
  dusk:    { sun: '#ffb06a', shade: '#7a6fb0', haze: '#f2b48c', sky: '#ffc9a0', dir: [-0.88, 0.36, 0.36], storm: 0.32, night: 0, sat: 1.12, exp: 1.0, hazeAmt: 1.0, cloud: 0.7 },
  rain:    { sun: '#dfdcc8', shade: '#6d82a6', haze: '#aebdca', sky: '#a9b5c6', dir: [-0.52, 0.78, 0.44], storm: 0.72, night: 0, sat: 0.97, exp: 1.02, hazeAmt: 1.15, cloud: 0.80 },
  storm:   { sun: '#b9c6cf', shade: '#5b6f92', haze: '#8c9db0', sky: '#8796ad', dir: [-0.40, 0.86, 0.40], storm: 0.95, night: 0, sat: 0.86, exp: 0.92, hazeAmt: 1.25, cloud: 0.5 },
  night:   { sun: '#6480c4', shade: '#232f5e', haze: '#263459', sky: '#33436f', dir: [0.45, 0.78, 0.35], storm: 0.8, night: 1, sat: 0.80, exp: 0.86, hazeAmt: 1.2, cloud: 0 },
};
export const lightU = {
  uSun: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uHazeAmt: { value: 1 },
  uNight: { value: 0 }, uBrush: { value: null as THREE.Texture | null }, uLamps: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -50, 0, 0)) }, uWet: { value: 0 }, uCloud: { value: 0.6 },
};

/** 筆觸貼圖（可以無縫重複）：很多半透明的短筆畫疊出來。R 粗筆觸、G 細紙紋 */
export function brushTexture() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!; g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) {
    const x = r() * S, y = r() * S, L = 14 + r() * 46, w = 4 + r() * 13, a = -0.5 + (r() - 0.5) * 1.3, v = r() > 0.5 ? 255 : 0;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (x + ox < -70 || x + ox > S + 70 || y + oy < -70 || y + oy > S + 70) continue;
      g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.fillStyle = `rgba(${v},${v},${v},${0.05 + (i % 7) * 0.011})`; g.beginPath(); g.ellipse(0, 0, L, w, 0, 0, 7); g.fill(); g.restore();
    }
  }
  const d = g.getImageData(0, 0, S, S); for (let i = 0; i < d.data.length; i += 4) d.data[i + 1] = 128 + (r() - 0.5) * 120; g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t;
}

export interface PaintOpt {
  map?: THREE.Texture | null; color?: THREE.ColorRepresentation; vertexColors?: boolean; side?: THREE.Side; alphaTest?: number;
  /** foliage：草、葉（用屬性 aFlex 擺動、法線不翻面、透光）；ground：地面 */
  kind?: 'solid' | 'foliage' | 'ground' | 'char';
  line?: number;            // 鉛筆線多濃（0–1）
  brush?: number;           // 筆觸多明顯
  brushScale?: number;
  ao?: boolean;             // 頂點顏色的 alpha 是環境遮蔽
  extraVert?: string; extraVertPars?: string; extraFrag?: string; extraFragPars?: string; uniforms?: Record<string, { value: unknown }>;
  glow?: number;            // 晚上會亮
  push?: boolean;           // false：人走過去不會被撥開（雨棚在頭上）
  face?: boolean;           // 眼睛、眉毛、嘴巴：不加筆觸，暗處也看得清楚
}
let uid = 0;
const flexVert = /* glsl */`
  { vec2 wv=windAt(wpos.xz); float f=aFlex; float m=length(wv);
    vec2 pv=vec2(0.); float tr=0.; for(int i=0;i<5;i++){ vec4 p=uPush[i]; vec2 dd=wpos.xz-p.xy; float l=length(dd); pv+=dd/max(l,.05)*(1.-smoothstep(p.z*.35,p.z,l))*p.w; tr=max(tr,(1.-smoothstep(p.z*.6,p.z*1.15,l))*min(p.w,1.)); }
    vec2 off=wv*f*1.05+pv*f*.85; float ol=length(off); off*=1./(1.+ol*.55);
    wpos.xz+=off; wpos.y-=min(ol*.52,.75)*f*.62; wpos.y-=tr*f*.34; vGust=m+frontAt(wpos.xz)*1.7; }`;

const noPush = (s: string, push?: boolean) => (push === false ? s.replace('i<5', 'i<0') : s);
export function paint(o: PaintOpt) {
  const kind = o.kind ?? 'solid', m = new THREE.MeshLambertMaterial({ map: o.map ?? null, color: o.color ?? 0xffffff, vertexColors: !!o.vertexColors, side: o.side ?? THREE.FrontSide, alphaTest: o.alphaTest ?? 0 });
  const flex = kind === 'foliage', id = `p${uid++}`;
  const uni = { ...windU, ...lightU, ...(o.uniforms ?? {}), uLine: { value: o.line ?? 1 }, uBrushAmt: { value: o.brush ?? 0.22 }, uBrushScale: { value: o.brushScale ?? 0.32 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${windGLSL}\nvarying vec3 vWP; varying float vGust; varying vec3 vWN; ${flex ? 'attribute float aFlex;' : ''}\n${o.extraVertPars ?? ''}`)
      .replace('#include <project_vertex>', /* glsl */`
        vec4 wpos=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wpos=instanceMatrix*wpos;
        #endif
        wpos=modelMatrix*wpos; vGust=0.;
        ${flex ? noPush(flexVert, o.push) : ''} ${o.extraVert ?? ''}
        vWP=wpos.xyz; vWN=normalize(inverseTransformDirection(transformedNormal,viewMatrix));
        vec4 mvPosition=viewMatrix*wpos; gl_Position=projectionMatrix*mvPosition;`)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition=wpos;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
        ${windGLSL}
        uniform vec3 uSun,uShade,uHaze; uniform float uHazeAmt,uNight,uLine,uBrushAmt,uBrushScale,uWet,uCloud; uniform sampler2D uBrush; uniform vec4 uLamps[4];
        varying vec3 vWP; varying float vGust; varying vec3 vWN; float gAO; vec3 gGlow;
        ${o.extraFragPars ?? ''}`)
      .replace('#include <color_fragment>', /* glsl */`
        gAO=1.; gGlow=vec3(0.);
        #if defined( USE_COLOR_ALPHA )
          diffuseColor.rgb*=vColor.rgb; gAO=${o.ao ? 'vColor.a' : '1.'};
        #elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
          diffuseColor.rgb*=vColor.rgb;
        #endif
        ${o.extraFrag ?? ''}`)
      .replace('#include <opaque_fragment>', /* glsl */`
        ${flex || kind === 'ground' ? 'for(int i=0;i<4;i++){ vec4 q=uPush[i]; if(q.w>.05) gAO*=mix(.26,1.,smoothstep(q.z*.10,q.z*.62,length(vWP.xz-q.xy))); }' : ''}
        ${kind === 'ground' ? 'for(int i=0;i<2;i++) gAO*=mix(.26,1.,smoothstep(.07,.44,length(vWP.xz-uFeet[i].xy)));' : ''}
        vec3 wn=normalize(vWN); vec3 bw=abs(wn); bw/=bw.x+bw.y+bw.z;
        vec2 bs=vec2(uBrushScale);
        vec3 br=texture2D(uBrush,vWP.zy*bs).rgb*bw.x+texture2D(uBrush,vWP.xz*bs).rgb*bw.y+texture2D(uBrush,vWP.xy*bs).rgb*bw.z;
        float bt=(br.r-.5)*2.;
        vec3 alb=diffuseColor.rgb; float sk=0.;
        ${kind === 'char' ? (o.face ? 'sk=1.;' : 'float rg=alb.g/max(alb.r,.01), rb=alb.b/max(alb.r,.01); sk=smoothstep(.12,.22,rb)*(1.-smoothstep(.56,.70,rb))*smoothstep(.20,.32,rg)*(1.-smoothstep(.76,.84,rg))*smoothstep(.34,.52,alb.r); sk=max(sk,.62*smoothstep(.50,.62,rb)*(1.-smoothstep(.93,.985,rb))*smoothstep(.76,.84,rg)*smoothstep(.55,.75,alb.r));') + ' bt*=1.-sk*.80;' : ''}   // 皮膚：筆觸淡一點
         alb*=1.+bt*uBrushAmt*.75; alb=mix(alb,alb*vec3(1.05,.99,.9),bt*uBrushAmt);
        float k=dot(reflectedLight.directDiffuse,vec3(1.))/max(dot(diffuseColor.rgb*RECIPROCAL_PI,vec3(1.)),1e-4)/3.; // N·L × 影子（燈是純白、強度 1）
        ${flex ? 'k=k*.8+.12;' : ''}
        float k0=k, kc=1.;
        { vec2 cp=vWP.xz*.021+vec2(.0332,-.0073)*uTime; float cn=texture2D(uBrush,cp).r*.65+texture2D(uBrush,cp*2.3+.4).r*.35; kc=1.-uCloud*smoothstep(.485,.56,cn); k*=kc; }   // 雲影一片一片跟著風走
        float edge=.16+.05*bt; float lit=smoothstep(edge-.14,edge+.20,k+bt*.10);
        lit*=mix(.55,1.,smoothstep(.2,.75,gAO));
        ${kind === 'char' ? 'float nl=dot(normalize(normal),directionalLights[0].direction), hs=pow(clamp(nl*.5+.5,0.,1.),1.25), shd=clamp(k0/max(nl,.06),0.,1.); lit=mix(lit,smoothstep(.20,.98,hs)*mix(.50,1.,shd)*mix(.80,1.,kc),max(sk,.78));' : ''}   // 皮膚：光繞過去（half-Lambert），影子的邊柔、淡
        float up=.5+.5*wn.y;
        vec3 shade=uShade*(.62+.55*up)+vec3(.05,.045,.03)*(1.-up);
        ${kind === 'char' ? 'float sl=dot(shade,vec3(.3,.5,.2)); shade=mix(mix(shade,vec3(sl)*vec3(1.22,1.02,.84),.72)*mix(1.24,1.10,uNight),uSun*1.12*mix(.70,.50,uNight)*vec3(1.04,.88,.80),sk*.85);' : ''}   // 皮膚的暗面最暗約亮面的七成、偏暖；衣服的暗面少一點藍（黃雨衣才不會變綠）
        vec3 light=mix(shade,uSun*mix(1.32,1.14,sk),lit); light+=sk*uSun*vec3(.20,.05,.02)*smoothstep(.02,.20,k)*(1.-smoothstep(.20,.55,k));
        light+=uSun*.10*smoothstep(.0,.18,k)*(1.-smoothstep(.18,.5,k))*vec3(1.3,.8,.6);   // 明暗交界透一點暖色
        light*=mix(mix(${kind === 'char' ? 'vec3(.66,.52,.48)' : 'vec3(.42,.40,.52)'},vec3(.88,.72,.66),sk),vec3(1.),smoothstep(.15,.95,gAO));
        ${flex ? 'vec3 vd=normalize(cameraPosition-vWP); light+=uSun*vec3(.42,.62,.20)*pow(max(0.,1.-abs(dot(vd,wn))),2.)*.22*lit;' : ''}
        ${kind === 'char' ? 'float ht=dot(gl_FragCoord.xy,vec2(.62,.78))*.42+br.b*5.; float hatch=smoothstep(.55,.95,sin(ht)*.5+.5)*(1.-lit)*smoothstep(-.25,.2,bt)*(1.-sk*.85); alb*=1.-hatch*.02; alb=mix(alb,alb*alb*1.25,smoothstep(.05,.5,-bt)*.04);' : ''}
        ${kind === 'char' ? 'vec3 vd=normalize(cameraPosition-vWP); float rim=pow(1.-max(0.,dot(vd,wn)),3.); light+=mix(uShade,uSun,.7)*rim*.36*(.4+.6*up); light+=(1.-lit)*mix(uShade,uSun,.55)*.42*(1.-sk*.9)*smoothstep(.2,.8,gAO);' : ''}
        for(int i=0;i<4;i++){ vec4 L=uLamps[i]; vec3 d=L.xyz-vWP; float l=length(d); light+=vec3(1.,.66,.30)*L.w*pow(max(0.,1.-l/7.),2.)*(.35+.65*max(0.,dot(d/max(l,.01),wn)))*1.5; }
        vec3 outc=alb*light+gGlow+alb*${(o.glow ?? 0).toFixed(2)}*uNight;
        float dist=length(vViewPosition); float hz=(1.-exp(-max(0.,dist-15.)*.0135*uHazeAmt)); hz*=1.-smoothstep(4.,26.,vWP.y)*.25;
        outc=mix(outc,uHaze,clamp(hz,0.,.93));
        gl_FragColor=vec4(outc,uLine*(1.-smoothstep(16.,34.,dist)));`)
      .replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '').replace('#include <premultiplied_alpha_fragment>', '');
    if (flex) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
    if (o.alphaTest) s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'if(diffuseColor.a<alphaTest) discard; diffuseColor.a=1.;');
  };
  m.customProgramCacheKey = () => id;
  return m;
}
/** 投影子用的材質：草、葉要跟著風動，貼圖要鏤空 */
export function shadowMat(o: { map?: THREE.Texture | null; alphaTest?: number; flex?: boolean; push?: boolean; extraVert?: string; extraVertPars?: string }) {
  const m = new THREE.MeshDepthMaterial({ map: o.map ?? null, alphaTest: o.alphaTest ?? 0, side: THREE.DoubleSide }), id = `d${uid++}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, windU);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${windGLSL}\nvarying float vGust; ${o.flex ? 'attribute float aFlex;' : ''}${o.extraVertPars ?? ''}`)
      .replace('#include <project_vertex>', `vec4 wpos=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wpos=instanceMatrix*wpos;
      #endif
      wpos=modelMatrix*wpos; ${o.flex ? noPush(flexVert, o.push) : 'vGust=0.;'} ${o.extraVert ?? ''} vec4 mvPosition=viewMatrix*wpos; gl_Position=projectionMatrix*mvPosition;`);
  };
  m.customProgramCacheKey = () => id; return m;
}

/** 後製：鉛筆線（深度邊緣）、遠近柔焦、亮處泛光、調色、紙紋、暗角 */
export class Post {
  rt: THREE.WebGLRenderTarget; b1: THREE.WebGLRenderTarget; b2: THREE.WebGLRenderTarget; quad: THREE.Mesh; cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); scene = new THREE.Scene();
  down: THREE.ShaderMaterial; blur: THREE.ShaderMaterial; comp: THREE.ShaderMaterial;
  constructor(readonly r: THREE.WebGLRenderer) {
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(4, 4, { ...opt, samples: 0 }); this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.b1 = new THREE.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false }); this.b2 = this.b1.clone();
    const vs = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
    this.down = new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false,
      fragmentShader: 'varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x+=2) for(int y=-1;y<=1;y+=2) c+=min(texture2D(t,vUv+vec2(x,y)*px).rgb,vec3(4.)); gl_FragColor=vec4(c*.25,1.); }' });
    this.blur = new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false,
      fragmentShader: 'varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,vUv).rgb*.227; c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316; c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }' });
    this.comp = new THREE.ShaderMaterial({ vertexShader: vs, depthTest: false, depthWrite: false,
      uniforms: { t: { value: null }, b: { value: null }, z: { value: null }, br: { value: null }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2(.1, 200) }, focus: { value: 9 }, sat: { value: 1 }, ex: { value: 1 }, dof: { value: 1 }, night: { value: 0 }, wob: { value: 0 }, asp: { value: 1 }, fade: { value: new THREE.Vector4(1, .97, .9, 0) }, line: { value: 1 }, ink: { value: new THREE.Color('#5a3a26') } },
      fragmentShader: /* glsl */`varying vec2 vUv; uniform sampler2D t,b,z,br; uniform vec2 px,nf; uniform float focus,sat,ex,dof,night,wob,asp,line; uniform vec4 fade; uniform vec3 ink;
      float ld(vec2 u){ float d=texture2D(z,u).r*2.-1.; return 2.*nf.x*nf.y/(nf.y+nf.x-d*(nf.y-nf.x)); }
      vec3 srgb(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); }
      float lu(vec2 u){ vec3 c=texture2D(t,u).rgb; c=c/(1.+c); return dot(c,vec3(.3,.59,.11)); }
      vec4 aa(vec2 u){ vec4 m=texture2D(t,u); float a=lu(u+px*vec2(-.5,-.5)),b=lu(u+px*vec2(.5,-.5)),c=lu(u+px*vec2(-.5,.5)),d=lu(u+px*vec2(.5,.5)),e=dot(m.rgb/(1.+m.rgb),vec3(.3,.59,.11));
        float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d))); if(hi-lo<max(.012,hi*.07)) return m;
        vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float q=1./(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03,.004)); g=clamp(g*q,-6.,6.)*px;
        vec4 A=.5*(texture2D(t,u+g*(1./3.-.5))+texture2D(t,u+g*(2./3.-.5))), B=A*.5+.25*(texture2D(t,u-g*.5)+texture2D(t,u+g*.5)); float y=dot(B.rgb/(1.+B.rgb),vec3(.3,.59,.11)); vec4 o=(y<lo||y>hi)?A:B; return vec4(o.rgb,m.a); }
      void main(){
        vec3 n=texture2D(br,vUv*vec2(asp,1.)*1.6).rgb-.5; vec2 u=vUv+n.r*px*1.6;
        vec4 c=aa(u); float d=ld(u);
        vec2 e=px*mix(1.35,.8,smoothstep(6.,22.,d)); float l=ld(u+vec2(e.x,0.)),r=ld(u-vec2(e.x,0.)),p=ld(u+vec2(0.,e.y)),q=ld(u-vec2(0.,e.y));
        float lap=abs(l+r-2.*d)+abs(p+q-2.*d); float ed=smoothstep(.022,.11,lap/d)*c.a*line*(.62+n.r*1.1);
        c.rgb=mix(c.rgb,c.rgb*ink*1.15,clamp(ed,0.,.78));
        vec3 bl=texture2D(b,vUv).rgb; float far=smoothstep(focus+9.,focus+42.,d)*.62, near=(1.-smoothstep(focus*.30,focus*.52,d))*.85;
        c.rgb=mix(c.rgb,bl,clamp(max(far,near)*dof,0.,1.));
        float bb=dot(bl,vec3(.3,.55,.15)); c.rgb+=bl*smoothstep(.62,1.5,bb)*(.17+.42*night);
        c.rgb*=ex; c.rgb=c.rgb/(1.+max(vec3(0.),c.rgb-.72)*.55);
        float y=dot(c.rgb,vec3(.3,.59,.11)); c.rgb=mix(vec3(y),c.rgb,sat);
        vec3 s=srgb(clamp(c.rgb,0.,1.)); s=mix(s,s*s*(3.-2.*s),.22);
        s*=1.+n.g*.055+n.r*.03;                                     // 紙紋
        vec2 v=vUv-.5; float vg=dot(v*vec2(1.,1.15),v*vec2(1.,1.15)); s=mix(s,s*vec3(.70,.66,.72),smoothstep(.16,.62,vg)*.75);
        s=mix(s,fade.rgb,fade.a); gl_FragColor=vec4(s,1.); }` });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.comp); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  size(w: number, h: number) { this.rt.setSize(w, h); const a = Math.max(2, w >> 2), b = Math.max(2, h >> 2); this.b1.setSize(a, b); this.b2.setSize(a, b); this.comp.uniforms.px.value.set(1 / w, 1 / h); this.comp.uniforms.asp.value = w / h; }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
    const r = this.r, w = this.b1.width, h = this.b1.height; r.setRenderTarget(this.rt); r.render(scene, cam);
    this.down.uniforms.t.value = this.rt.texture; this.down.uniforms.px.value.set(1 / this.rt.width, 1 / this.rt.height); this.pass(this.down, this.b1);
    for (let i = 0; i < 2; i++) { const s = 1 + i * 1.4; this.blur.uniforms.t.value = this.b1.texture; this.blur.uniforms.d.value.set(s / w, 0); this.pass(this.blur, this.b2); this.blur.uniforms.t.value = this.b2.texture; this.blur.uniforms.d.value.set(0, s / h); this.pass(this.blur, this.b1); }
    const u = this.comp.uniforms; u.t.value = this.rt.texture; u.b.value = this.b1.texture; u.z.value = this.rt.depthTexture; u.nf.value.set(cam.near, cam.far); this.pass(this.comp, null);
  }
}
