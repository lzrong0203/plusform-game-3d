// 進入點：把世界蓋好、接上按鈕、每一格更新和畫圖
import * as THREE from 'three';
import * as L from './land';
import * as A from './rig';
import { lightU } from './paint';
import { windU, gustAt } from './wind';
import { Q, S, calm, cast, el, go, gust, type Step } from './state';
import { R, applyMood, cam, getMood, getQuality, mood, post, render, resize, scene, setMood, watchSpeed } from './stage';
import { hint, talking } from './ui';
import { walk } from './actors';
import { build } from './build';
import { camera, follow, look, setCam } from './camera';
import { begin, logic, reset, talk0 } from './chapter';
import { initInput, input } from './input';
import { setMuted, windSound } from './sound';
import { joinWanglai, wang } from './beasts/wanglai';
import { joinPeanut, nut } from './beasts/peanut';

const tmp = new THREE.Vector3();
function frame(dt: number) {
  S.t += dt; windU.uTime.value = S.t; windU.uBreeze.value = 0.17 + mood.storm * 0.16; if (!(window as any).__freeze) logic(dt); camera(dt); applyMood(dt); scenery(dt); render(look, dt);
}
/** 不用玩也會動的東西：風箏、招牌、燈、雨、風聲 */
function scenery(dt: number) {
  const { hero, kite, tail, sign, fx } = cast, t = S.t, k = kite.root, x = look.x + 5.5 + 1.8 * Math.sin(t * 0.42), z = look.z - 7 + Math.cos(t * 0.33), g = gustAt(x, z, t);
  k.position.set(x, 5.1 + 0.5 * Math.sin(t * 0.9) + g * 0.7, z); k.rotation.set(-0.25 + 0.1 * Math.sin(t * 1.3), 0.35 + 0.25 * Math.sin(t * 0.5), 0.22 * Math.sin(t * 1.1) + g * 0.2); k.scale.setScalar(1.25); A.blink(kite, dt);
  tail.update(tmp.set(0, -0.52, 0).applyEuler(k.rotation).multiplyScalar(1.25).add(k.position), t, dt, g);
  sign.rotation.x = 0.05 * Math.sin(t * 2.6) + 0.22 * gustAt(-10, -3, t); const gu = Math.max(gustAt(look.x, look.z, t, false), 0);
  fx.eye.copy(cam.position); fx.tgt.set(hero.p.x, hero.p.y + 1, hero.p.z); fx.update(dt, t, tmp.set(look.x, 0, look.z), Math.max(gu, mood.storm * 0.35), calm, L.height); windSound(gu, S.open > 0.7 ? 1 : 0, fx.u.uRain.value);
  const lp = lightU.uLamps.value, n = mood.night, st = Math.max(n, mood.storm * 0.25); lp[0].set(-10.2, 1.5, -2.6, st); lp[1].set(10.2, 1.5, -2.8, st); lp[2].set(L.SHRINE.x, 1.1, L.SHRINE.z + 0.9, n * 0.8); lp[3].set(hero.p.x, hero.p.y + 1, hero.p.z + 0.5, n * 0.45);
}
let last = 0;
function loop(now: number) { const raw = (now - last) / 1000; last = now; if (document.visibilityState === 'visible') { frame(Math.min(0.05, raw)); watchSpeed(raw); } requestAnimationFrame(loop); }

void (async () => {
  performance.mark('程式開始'); initInput(); resize(); await build(); performance.mark('世界蓋好'); post.comp.uniforms.fade.value.w = 1; setMood(Q.get('mood') ?? 'morning');
  const b = el('go') as HTMLButtonElement; b.disabled = false; b.textContent = '開始'; b.onclick = begin;
  addEventListener('keydown', (e) => { if (S.step === 'title' && ['Enter', 'Space', 'KeyZ'].includes(e.code)) { e.preventDefault(); begin(); } });
  el('bM').onclick = () => { const o = ['morning', 'gather', 'dusk', 'storm', 'night']; S.swirl = S.eyes = 0; setMood(o[(o.indexOf(getMood()) + 1) % 5], 1.6); };
  let mu = false; el('bS').onclick = () => { mu = !mu; setMuted(mu); el('bS').setAttribute('aria-pressed', String(mu)); };
  el('again').onclick = () => { reset(); talk0(); }; el('roam').onclick = () => { el('end').classList.remove('on'); setMood('morning', 2); S.swirl = S.eyes = 0; go('free'); hint('右上角可以換時段', 5); };
  // 截圖和測試用：?step=段落&at=x,z&friend&cam=…
  if (Q.has('cam')) setCam(Q.get('cam')!.split(',').map(Number));
  if (Q.has('step')) {
    begin(); go(Q.get('step') as Step); const { hero, cat } = cast;
    if (Q.has('at')) { const [x, z] = Q.get('at')!.split(',').map(Number); hero.p.set(x, L.height(x, z), z); cat.p.set(x - 0.8, 0, z + 0.3); look.set(x, 1, z); }
    if (Q.has('friend')) joinWanglai(hero.p.x + 0.8, hero.p.z); if (Q.has('friend2')) joinPeanut(hero.p.x + 0.4, hero.p.z - 1);
  }
  (window as any).__p = {
    S, wang, nut, cast, R, scene, cam, input, windU, walk, frame, setMood, setCam, hero: cast.hero, wl: cast.wl, cat: cast.cat, pn: cast.pn, fx: cast.fx, gust: (l: number, p: number, ld = 0) => gust(l, p, cast.hero.p, ld),
    sim: (dt: number) => { S.t += dt; windU.uTime.value = S.t; logic(dt); follow(dt); },                                     // 只算不畫，測試跑得快
    get step() { return S.step; }, get open() { return S.open; }, get air() { return S.air; }, get talking() { return talking(); }, get busy() { return talking(); }, get q() { return getQuality(); },
    get tell() { return wang.tell; }, get roll() { return wang.roll; }, get follow() { return wang.follow; }, get trust() { return wang.trust; }, get hush() { return nut.hush; }, get pal() { return nut.pal; }, get pnUp() { return nut.up; }, get caught() { return nut.caught; },
  };
  if (Q.has('manual')) { frame(0.016); performance.mark('第一張畫面'); } else requestAnimationFrame((n) => { last = n; loop(n); });
})();
