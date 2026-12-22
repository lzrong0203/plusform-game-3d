// 第一章的流程：開場、阿嬤和阿伯、撿作業紙、颱風睜開眼睛
import * as L from './land';
import * as A from './rig';
import { windU, gustAt, smooth as ss } from './wind';
import { S, calm, cast, el, go, gust, once } from './state';
import { hint, say, talking, uiTick } from './ui';
import { dist, turn } from './actors';
import { mood, setMood } from './stage';
import { INTRO } from './camera';
import { input, readInput } from './input';
import { sfx, startSound } from './sound';
import { hero } from './hero';
import { cat } from './cat';
import { resetWanglai, wang, wanglai } from './beasts/wanglai';
import { nut, nutGust, peanut, resetPeanut } from './beasts/peanut';

let ring = 0, umbWas = false;

export function reset() {
  const { hero: h, cat: c, paper } = cast; S.told = {}; S.openAt = -9; S.flyT = 9; S.air = 0; S.crossed = S.done = false; S.swirl = S.eyes = 0; resetWanglai(); resetPeanut(); setMood('morning');
  h.p.set(7.6, L.height(7.6, -0.9), -0.9); h.yaw = 0.5; c.p.set(6.7, 0, -0.7); paper.visible = true; el('end').classList.remove('on'); hint('');
}
export function begin() { startSound(); document.body.classList.add('play'); el('title').classList.add('hide'); el('top').classList.remove('hide'); (document.activeElement as HTMLElement)?.blur(); go('intro'); }
export function talk0() {
  go('talk0');
  say([['阿嬤', '你的作業被風吹走了喔！飛過水圳，往土地公那邊去了。'], ['阿嬤', '傘帶著。草叢裡好像有什麼在發抖，你順路去看看。']], () => { go('seek'); hint(input.touch ? '拖左邊走路・按住「傘」撐傘' : '方向鍵走路・按住空白鍵撐傘', 7); S.gustNext = 3; });
}

export function logic(dt: number) {
  const i = readInput(); S.stepT += dt; uiTick(dt, i, umbWas);
  const busy = (S.busy = talking() || S.step === 'title' || S.step === 'intro' || S.step === 'finale'), want = (i.umb && !busy) || (S.step === 'joined' && talking());
  if (want && !umbWas) { sfx.open(); S.openAt = S.t; } if (!want && umbWas && !busy) sfx.close(); umbWas = i.umb;
  S.open += ((want || S.air > 0 ? 1 : 0) - S.open) * Math.min(1, dt * 11); if (S.step === 'intro' && S.stepT > (calm ? 0.2 : INTRO)) talk0();
  ring += ((S.open > 0.7 && S.step === 'calm' ? 1 : 0) - ring) * Math.min(1, dt * 8); windU.uShow.value = ring;
  weather(dt); hero(dt, i); cat(dt); wanglai(dt); peanut(dt); folks(dt, i.a); paper(i.a); finale(dt); push();
}

/** 陣風什麼時候來、多長多強，看現在演到哪 */
function weather(dt: number) {
  const { hero: h, wl, pn } = cast, st = S.step; if ((!S.busy || st === 'title') && st !== 'chase') S.gustNext -= dt; if (S.gustNext > 0) return;
  if (nut.hush) gust(nutGust(), 1, pn.p, 0.9, 0.35);
  else gust(st === 'calm' ? 2.2 : st === 'seek' ? 2.8 : 2.5, st === 'title' ? 0.6 : st === 'free' || st === 'cross' ? 1.05 : 0.95, st === 'calm' ? wl.p : h.p, 1.5, st === 'calm' ? 1.2 : 2.3);
}

function folks(dt: number, press: boolean) {
  const { hero: h, granny, uncle } = cast;
  for (const a of [granny, uncle]) {
    const d = dist(a.p, h.p), g = gustAt(a.p.x, a.p.z, S.t); if (d < 5) turn(a, Math.atan2(h.p.x - a.p.x, h.p.z - a.p.z), dt * 2.5);
    a.p.y = L.height(a.p.x, a.p.z); a.rig.root.position.copy(a.p); a.rig.root.rotation.y = a.yaw; windU.uFeet.value[a === granny ? 0 : 1].set(a.p.x, a.p.z, 0, 0);
    a.rig.look = g > 0.4 && S.step !== 'talk0' ? 'worry' : d < 3 ? (Math.sin(S.t * 0.9 + a.p.x) > 0.72 ? 'happy' : 'smile') : 'soft'; A.human(a.rig, dt, S.t + a.p.x, 0, 0, 0, g * 0.5);
    if (d < 1.7 && press && !S.busy) say(a === granny ? [['阿嬤', wang.follow ? '哎唷，旺來仔跟你作伴喔？你幫牠擋風，牠都記得。' : '草叢裡面那個小傢伙在怕風。看牠葉子豎起來，你就撐傘替牠擋。']]
      : [['阿伯', wang.follow ? '橋斷了，田埂也淹水。風大的時候撐傘，人都會飛起來，你自己小心喔。' : '這條田埂淹水了，過不去啦。你從草地那邊繞繞看。']]);
  }
}

const PAPER = { x: L.SHRINE.x + 0.3, z: L.SHRINE.z + 1.15 };
function paper(press: boolean) {
  const { hero: h, paper: p } = cast; if (!p.visible) return;
  p.rotation.z = 0.16 * Math.sin(S.t * 9) * (0.3 + gustAt(p.position.x, p.position.z, S.t));
  if (!S.busy && dist(h.p, p.position) < 1.0 && (S.step === 'paper' || (S.step === 'free' && press))) {
    sfx.paper(); hint('撿到作業紙了！', 2.2); if (S.step === 'free') p.visible = false; else { go('finale'); setMood('storm', 3.2); gust(5.5, 0.9, h.p, 2); }
  }
  if (S.step === 'finale') {
    const k = S.stepT / 1.6; p.position.set(h.p.x + 0.35, h.p.y + 1.1 + 1.0 * ss(0, 0.35, k), h.p.z + 0.25); p.rotation.set(1.2, S.stepT * 2.2, 0);
    if (k > 1) { p.visible = false; p.position.set(PAPER.x, L.height(PAPER.x, PAPER.z) + 0.06, PAPER.z); p.rotation.set(0, 0.4, 0); }
  }
}

function finale(dt: number) {
  const { hero: h, fx } = cast, rain = fx.u.uRain;
  if (S.step === 'finale') {
    S.swirl = ss(0.6, 3.4, S.stepT); S.eyes = ss(3.4, 4.1, S.stepT) * (S.stepT % 3.7 > 3.55 ? 0.1 : 1); rain.value = 0.75 * ss(1.0, 2.8, S.stepT);
    if (S.stepT > 4.7 && once('eye')) say([['', '（作業紙撿到了。可是，天上的雲……在看這邊。）'], ['旺來仔', '旺來！']], () => {
      el('endt').innerHTML = wang.follow ? `你替旺來仔擋了風${nut.pal ? '，跟土豆仔玩了木頭人' : ''}，牠${nut.pal ? '們' : ''}就跟來了。<br>沒有打架，沒有選單。` : '作業紙撿到了。';
      S.done = true; el('end').classList.add('on'); el('again').focus({ preventScroll: true });
    });
  } else rain.value += ((mood.storm > 0.6 ? 0.6 : 0) - rain.value) * dt;
  if (S.step === 'cross') {
    if (h.p.x < 1.4 && h.p.z > 9 && h.p.z < 14 && once('edge')) { hint('按住傘：旺來仔的葉子豎起來，風就到了', 6); S.gustNext = Math.min(S.gustNext, 1.2); }
    else if (h.p.z < 9 && h.p.x < 2 && once('south')) hint('斷橋在下面一點', 4);
    else if (!nut.hush && !nut.pal && S.stepT > 9 && !S.busy && once('bridge')) hint('水圳上的橋斷了：到圳邊撐傘，等風來', 7);
  }
  if (mood.night > 0.5 && Math.random() < dt * 0.06) S.flash = 0.5; S.flash = Math.max(0, S.flash - dt * 1.8);
}

/** 走過去草會撥開；旺來仔前面的草倒下來，看得到牠 */
function push() {
  const { hero: h, cat: c, wl, pn } = cast, u = windU.uPush.value, fly = wang.follow && S.flyT < 1.17;
  u[0].set(h.p.x, h.p.z, 0.85, S.air > 0 ? 0 : 0.95); u[1].set(c.p.x, c.p.z, 0.5, 0.7); u[2].set(wl.p.x, wl.p.z + 0.25, 1.25, fly ? 0 : 1.15); u[3].set(pn.p.x, pn.p.z, 0.6, 0.8); u[4].set(wl.p.x, wl.p.z + 1.3, 1.5, S.step === 'calm' || S.step === 'chase' ? 1.1 : 0);
}
