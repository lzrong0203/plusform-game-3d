// 舞台：畫布、相機、太陽、天氣和時段
import * as THREE from 'three';
import { MOODS, lightU, brushTexture, Post, type Mood } from './paint';
import { smooth as ss } from './wind';
import { skyU } from './world';
import { S, el } from './state';

export const canvas = el('c') as HTMLCanvasElement, R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.info.autoReset = false; R.outputColorSpace = THREE.LinearSRGBColorSpace;
export const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 0.3, 230), post = new Post(R);
lightU.uBrush.value = post.comp.uniforms.br.value = brushTexture();

export const phone = Math.min(screen.width, screen.height) < 600;
const sun = new THREE.DirectionalLight(0xffffff, 1), SH = phone ? 1536 : 2048;
sun.castShadow = true; sun.shadow.mapSize.set(SH, SH); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -13, near: 1, far: 70 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.2; scene.add(sun, sun.target);

let quality = 1, slow = 0; export const getQuality = () => quality;
export function resize() {
  const w = innerWidth, h = innerHeight, cap = phone ? 1.05e6 : 2.3e6, d = Math.min(devicePixelRatio || 1, 2, Math.sqrt((cap * quality) / (w * h)));
  R.setPixelRatio(d); R.setSize(w, h, false); post.size(Math.round(w * d), Math.round(h * d)); cam.aspect = w / h; cam.fov = w / h < 1 ? 52 : 36; cam.updateProjectionMatrix();
}
addEventListener('resize', resize);
/** 連續太慢就把畫布縮小一點 */
export function watchSpeed(raw: number) {
  if (raw > 0.026 && raw < 0.2) slow++; else slow = Math.max(0, slow - 0.5);
  if (slow > 45 && quality > 0.45) { quality *= 0.78; slow = -60; resize(); }
}

// ---- 天氣和時段 ----
export const MOOD_NAMES: Record<string, string> = { morning: '早上', gather: '變天', dusk: '傍晚', storm: '風雨', night: '夜裡' };
export const mood = { ...MOODS.morning, d: new THREE.Vector3(...MOODS.morning.dir) };
let from: Mood = MOODS.morning, to: Mood = MOODS.morning, mk = 1, msec = 1, cur = 'morning'; export const getMood = () => cur;
const mixC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k);
export function setMood(n: string, sec = 0) { from = sec ? { ...to } : MOODS[n]; to = MOODS[n]; mk = sec ? 0 : 1; msec = sec || 1; cur = n; el('bM').textContent = `天氣：${MOOD_NAMES[n] ?? n}`; }
export function applyMood(dt: number) {
  mk = Math.min(1, mk + dt / msec); const k = ss(0, 1, mk), n = (a: number, b: number) => a + (b - a) * k;
  lightU.uSun.value.copy(mixC(from.sun, to.sun, k)); lightU.uShade.value.copy(mixC(from.shade, to.shade, k)); lightU.uHaze.value.copy(mixC(from.haze, to.haze, k)); skyU.uSky.value.copy(mixC(from.sky, to.sky, k));
  lightU.uHazeAmt.value = n(from.hazeAmt, to.hazeAmt); lightU.uCloud.value = n(from.cloud, to.cloud);
  skyU.uStorm.value = mood.storm = n(from.storm, to.storm); mood.night = lightU.uNight.value = n(from.night, to.night);
  mood.d.set(...from.dir).lerp(new THREE.Vector3(...to.dir), k).normalize();
  const u = post.comp.uniforms; u.sat.value = n(from.sat, to.sat); u.ex.value = n(from.exp, to.exp); u.night.value = mood.night;
  skyU.uSwirl.value = S.swirl; skyU.uEyes.value = S.eyes; skyU.uFlash.value = S.flash;
}
/** 影子跟著鏡頭走，一次移一整格，影子邊緣才不會抖 */
export function render(look: THREE.Vector3, dt: number) {
  const g = 34 / SH, cx = Math.round(look.x / g / 8) * g * 8, cz = Math.round(look.z / g / 8) * g * 8;
  sun.target.position.set(cx, 0, cz - 1); sun.position.copy(sun.target.position).addScaledVector(mood.d, 36);
  const f = post.comp.uniforms.fade.value; f.w = Math.max(0, f.w - dt * 1.4); R.info.reset(); post.render(scene, cam);
}
