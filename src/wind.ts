// 風：整個原型的核心。畫面（草、樹、旗子、雨）和玩法（擋風、飛起來、島獸被吹走）讀同一個風場，
// 所以看得到的風就是真的會推你的風。JS 和著色器各有一份同樣的公式。
import * as THREE from 'three';

export const SEA = new THREE.Vector2(-1, 0.22).normalize();    // 平常從海那邊（右）吹向田（左）
export const WIND = SEA.clone();                                  // 現在的風向：會轉
export const FRONT = 8;                                          // 陣風的前緣每秒走幾公尺：看得到它從遠處的草掃過來

export const windU = {
  uTime: { value: 0 },
  uWind: { value: WIND },
  uBreeze: { value: 0.22 },
  uGust: { value: new THREE.Vector4(-99, 1, 0, 0) },              // 開始時間、長度、強度、參考點沿風向的距離
  uShelter: { value: new THREE.Vector4(0, 0, 0, 0) },             // 傘的位置 x、z、撐開多少、陸地高度（沒用）
  uShow: { value: 0 },                                            // 地上畫出傘擋得到的範圍
  uFeet: { value: [0, 1].map(() => new THREE.Vector4(0, -99, 0, 0)) },          // 阿嬤、阿伯腳下的影子：x、z
  uPush: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4(0, 0, 0, 0)) }, // 走過會撥開草的人：x、z、半徑
};

const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const smooth = ss;

/** (x,z) 現在的風力 0–1 多（不含微風的起伏）；shelter=false 就不算傘擋掉的 */
export function gustAt(x: number, z: number, t: number, shelter = true) {
  const g = windU.uGust.value, d = x * WIND.x + z * WIND.y - g.w, q = t - g.x - d / FRONT;
  let w = g.z * ss(0, 0.55, q) * (1 - ss(g.y - 0.9, g.y, q));
  if (shelter) w *= 1 - shelterAt(x, z);
  return w;
}
export function shelterAt(x: number, z: number) {
  const s = windU.uShelter.value, vx = x - s.x, vz = z - s.y, along = vx * WIND.x + vz * WIND.y, across = Math.abs(vx * WIND.y - vz * WIND.x);
  return s.z * ss(-0.35, 0.25, along) * (1 - ss(3.2, 5.2, along)) * (1 - ss(0.75, 1.35 + 0.12 * along, across));
}

export const windGLSL = /* glsl */`
uniform float uTime, uBreeze, uShow; uniform vec2 uWind; uniform vec4 uGust, uShelter; uniform vec4 uPush[5]; uniform vec4 uFeet[2];
float shelterAt(vec2 p){ vec2 v=p-uShelter.xy; float al=dot(v,uWind), ac=abs(v.x*uWind.y-v.y*uWind.x);
  return uShelter.z*smoothstep(-.35,.25,al)*(1.-smoothstep(3.2,5.2,al))*(1.-smoothstep(.75,1.35+.12*max(al,0.),ac)); }
vec2 markAt(vec2 p){ float sh=shelterAt(p)/max(uShelter.z,.01)*(1.-smoothstep(2.2,2.9,dot(p-uShelter.xy,uWind))); return vec2(smoothstep(.05,.18,sh)*(1.-smoothstep(.42,.70,sh)),sh)*uShow; }   // 傘擋得到的範圍：邊線、裡面
float gustAt(vec2 p){ float d=dot(p,uWind)-uGust.w, q=uTime-uGust.x-d/${FRONT.toFixed(1)};
  float wob=.35*sin(p.x*.9+p.y*1.7)+.25*sin(p.y*.7-p.x*.4); q+=wob*.35;
  return uGust.z*smoothstep(0.,.55,q)*(1.-smoothstep(uGust.y-.9,uGust.y,q)); }
float frontAt(vec2 p){ float q=uTime-uGust.x-(dot(p,uWind)-uGust.w)/8.+.12*sin(p.x*.9+p.y*1.7); return uGust.z*smoothstep(-.10,.12,q)*(1.-smoothstep(.12,.75,q)); }   // 陣風最前面那一道，看得到它掃過來
vec2 windAt(vec2 p){ float d=dot(p,uWind), c=dot(p,vec2(-uWind.y,uWind.x));
  float br=uBreeze*(.55+.45*sin(uTime*1.5-d*.55+sin(c*.35)*1.7)+.18*sin(uTime*4.1-d*2.1+c));
  float g=gustAt(p)*(.86+.22*sin(uTime*11.-d*2.4+c*1.3));
  float w=(br+g)*(1.-.94*shelterAt(p)); return uWind*w; }
`;
