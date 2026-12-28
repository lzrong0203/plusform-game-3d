// 進入點：把世界蓋好、接上按鈕、每一格更新和畫圖
import * as THREE from 'three';
import * as L from './land';
import * as A from './rig';
import { lightU } from './paint';
import { windU, gustAt } from './wind';
import { Q, S, calm, cast, go, gust, type Step } from './state';
import { R, applyMood, canvas, cam, getQuality, mood, post, render, resize, scene, setMood, watchSpeed } from './stage';
import { talking } from './ui';
import { walk } from './actors';
import { build } from './build';
import { camera, follow, look, setCam } from './camera';
import { begin, brella, logic } from './chapter';
import { autosave, initMenu, paused } from './menu';
import { initInput, input } from './input';
import { windSound } from './sound';
import { joinWanglai, wang } from './beasts/wanglai';
import { joinPeanut, nut } from './beasts/peanut';
import { joinWax, startWater, wax } from './beasts/wax';
import { loadFailed, watchLost } from './load';
import { calling } from './call';
import { sheet } from './soar';
import { ringSpots } from './rings';
import { fly } from './route';
import { kite, placeKite } from './beasts/kite';

const tmp = new THREE.Vector3();
function frame(dt: number) {
  S.t += dt; windU.uTime.value = S.t; windU.uBreeze.value = 0.17 + mood.storm * 0.16; if (!(window as any).__freeze) { logic(dt); autosave(); } camera(dt); applyMood(dt); scenery(dt); render(look, dt);
}
/** 不用玩也會動的東西：招牌、燈、雨、風聲 */
function scenery(dt: number) {
  const { hero, sign, fx } = cast, t = S.t;
  sign.rotation.x = 0.05 * Math.sin(t * 2.6) + 0.22 * gustAt(-10, -3, t); const gu = Math.max(gustAt(look.x, look.z, t, false), 0);
  fx.eye.copy(cam.position); fx.tgt.set(hero.p.x, hero.p.y + 1, hero.p.z); fx.update(dt, t, tmp.set(look.x, 0, look.z), Math.max(gu, mood.storm * 0.35), calm, L.height); windSound(gu, S.open > 0.7 ? 1 : 0, fx.u.uRain.value);
  cast.sky.position.x = Math.min(0, cam.position.x + 12);                                                          // 往左走進竹林時，天空和遠山跟著走
  const lp = lightU.uLamps.value, n = mood.night, st = Math.max(n, mood.storm * 0.25); lp[0].set(-10.2, 1.5, -2.6, st); lp[1].set(10.2, 1.5, -2.8, st); lp[2].set(L.SHRINE.x, 1.1, L.SHRINE.z + 0.9, n * 0.8); lp[3].set(hero.p.x, hero.p.y + 1, hero.p.z + 0.5, n * 0.45);
}
let last = 0, still = 0;
function loop(now: number) {
  const raw = (now - last) / 1000; last = now; requestAnimationFrame(loop); if (document.visibilityState !== 'visible') return;
  if (paused()) { if (still++ % 20 === 0) render(look, 0); return; }                       // 選單開著：時間停住，偶爾重畫（轉手機時才不會空白）
  still = 0; frame(Math.min(0.05, raw)); watchSpeed(raw);
}

void (async () => {
  performance.mark('程式開始'); initInput(); watchLost(canvas); resize(); try { await build(); } catch (e) { console.error(e); loadFailed(); return; } performance.mark('世界蓋好'); post.comp.uniforms.fade.value.w = 1; setMood(Q.get('mood') ?? 'morning');
  initMenu();
  // 截圖和測試用：?step=段落&at=x,z&friend&cam=…
  if (Q.has('cam')) setCam(Q.get('cam')!.split(',').map(Number));
  if (Q.has('step')) {
    begin(); go(Q.get('step') as Step); const { hero, cat } = cast;
    if (Q.has('at')) { const [x, z] = Q.get('at')!.split(',').map(Number); hero.p.set(x, L.height(x, z), z); cat.p.set(x - 0.8, 0, z + 0.3); look.set(x, 1, z); }
    if (Q.has('friend')) joinWanglai(hero.p.x + 0.8, hero.p.z); if (Q.has('friend2')) joinPeanut(hero.p.x + 0.4, hero.p.z - 1); if (Q.has('friend3')) joinWax(hero.p.x - 0.6, hero.p.z + 0.9);
    if (['drain', 'shop', 'water', 'waxed', 'grove', 'lift'].includes(S.step)) { S.crossed = S.paper = true; S.rain = ['grove', 'lift'].includes(S.step) ? 0 : 0.5; cast.paper.visible = false; } if (['shop', 'water', 'waxed', 'grove', 'lift'].includes(S.step)) { S.drained = true; S.flood = 0; } if (S.step === 'water') startWater(); if (S.step === 'grove') placeKite(Number(Q.get('knots') ?? 0)); if (S.step === 'lift') placeKite(3, true);
  }
  (window as any).__p = {
    S, brella, wang, nut, wax, kite, cast, R, scene, cam, input, windU, walk, frame, setMood, setCam, hero: cast.hero, wl: cast.wl, cat: cast.cat, pn: cast.pn, fx: cast.fx, gust: (l: number, p: number, ld = 0) => gust(l, p, cast.hero.p, ld),
    sim: (dt: number) => { S.t += dt; windU.uTime.value = S.t; logic(dt); follow(dt); },                                     // 只算不畫，測試跑得快
    get step() { return S.step; }, get open() { return S.open; }, get air() { return S.air; }, get talking() { return talking(); }, get busy() { return talking(); }, get q() { return getQuality(); },
    get call() { return calling.on; }, sheet, fly, get rings() { return ringSpots(); }, get tell() { return wang.tell; }, get roll() { return wang.roll; }, get follow() { return wang.follow; }, get trust() { return wang.trust; }, get hush() { return nut.hush; }, get pal() { return nut.pal; }, get pnUp() { return nut.up; }, get caught() { return nut.caught; },
  };
  if (Q.has('manual')) { frame(0.016); performance.mark('第一張畫面'); } else requestAnimationFrame((n) => { last = n; loop(n); });
})();
