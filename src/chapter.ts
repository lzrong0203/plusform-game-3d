// 第一章的流程：開場、阿嬤和阿伯、撿作業紙、颱風睜開眼睛
import * as THREE from 'three';
import * as L from './land';
import * as A from './rig';
import { windU, gustAt, smooth as ss } from './wind';
import { S, calm, cast, el, go, gust, once } from './state';
import { hint, say, talking, uiTick } from './ui';
import { dist, turn, uncleBlock } from './actors';
import { cam, mood, setMood } from './stage';
import { INTRO } from './camera';
import { input, readInput } from './input';
import { sfx, startSound } from './sound';
import { hero } from './hero';
import { cat } from './cat';
import { resetWanglai, wang, wanglai } from './beasts/wanglai';
import { job, nut, nutGust, peanut, resetPeanut } from './beasts/peanut';
import { resetWax, startWater, wax, waxTick } from './beasts/wax';
import { cuddleTick, resetCuddle } from './cuddle';
import { groveStory, inGrove, kiteTick, resetKite } from './beasts/kite';

let ring = 0, umbWas = false; const ahead = new THREE.Vector3();

export function reset() {
  const { hero: h, cat: c, paper } = cast; S.told = {}; S.openAt = -9; S.flyT = 9; S.air = 0; S.crossed = S.done = false; S.swirl = S.eyes = 0; S.paper = S.drained = false; S.flood = 1; S.rain = 0; S.grove = S.glide = false; S.soar = 0; resetKite(); resetCuddle(); resetWanglai(); resetPeanut(); resetWax(); setMood('morning');
  h.p.set(7.6, L.height(7.6, -0.9), -0.9); h.yaw = 0.5; c.p.set(6.7, 0, -0.7); paper.visible = true; cast.uncle.p.set(-9.9, 0, 2.75); uncleBlock[0] = -9.9; uncleBlock[1] = 2.75; el('end').classList.remove('on'); hint('');
}
export function begin() { startSound(); document.body.classList.add('play'); el('title').classList.add('hide'); el('top').classList.remove('hide'); (document.activeElement as HTMLElement)?.blur(); go('intro'); }
export function talk0() {
  go('talk0');
  say([['阿嬤', '你的作業被風吹走了喔！飛過水圳，往土地公那邊去了。'], ['阿嬤', '傘帶著。草叢裡好像有什麼在發抖，你順路去看看。']], () => { go('seek'); hint(input.touch ? '拖左邊走路・按住「傘」撐傘' : '方向鍵走路・按住空白鍵撐傘', 7); S.gustNext = 3; });
}

export function logic(dt: number) {
  const i = readInput(); S.stepT += dt; uiTick(dt, i, umbWas);
  const busy = (S.busy = talking() || S.step === 'title' || S.step === 'intro' || S.step === 'finale'), grip = i.umb && !busy, want = (grip && !S.carry) || (S.step === 'joined' && talking());
  if (want && !umbWas) { sfx.open(); S.openAt = S.t; } if (!want && umbWas && !busy) sfx.close(); umbWas = i.umb;
  S.open += ((want || (S.air > 0 && !S.glide) ? 1 : 0) - S.open) * Math.min(1, dt * 11); S.bowl += ((S.carry ? 1 : 0) - S.bowl) * Math.min(1, dt * 9); S.guard += ((S.carry && grip && !wax.near ? 1 : 0) - S.guard) * Math.min(1, dt * 13);
  if (S.step === 'intro' && S.stepT > (calm ? 0.2 : INTRO)) talk0();
  ring += ((S.open > 0.7 && S.step === 'calm' ? 1 : 0) - ring) * Math.min(1, dt * 8); windU.uShow.value = ring;
  weather(dt); cuddleTick(dt); hero(dt, i); cat(dt); wanglai(dt); peanut(dt); waxTick(dt); folks(dt, i.a); paper(i.a); road(dt); groveStory(); lift(); kiteTick(dt); finale(dt); push();
}

/** 陣風什麼時候來、多長多強，看現在演到哪 */
function weather(dt: number) {
  const { hero: h, wl, pn } = cast, st = S.step; if ((!S.busy || st === 'title') && st !== 'chase') S.gustNext -= dt; if (S.gustNext > 0) return;
  if (nut.hush) gust(nutGust(), 1, pn.p, 0.9, 0.35);
  else if (inGrove() || st === 'lift') gust(2.0, 1.15, h.p, 1.1, 1.7);
  else if (S.carry) gust(1.8, 1.05, ahead.set(h.p.x - 2.6, 0, h.p.z), 1.0, 2.6);                       // 端著水走到一半，風剛好到
  else gust(st === 'calm' ? 2.2 : st === 'seek' ? 2.8 : 2.5, st === 'title' ? 0.6 : st === 'free' || st === 'cross' ? 1.05 : 0.95, st === 'calm' ? wl.p : h.p, 1.5, st === 'calm' ? 1.2 : 2.3);
}

function folks(dt: number, press: boolean) {
  const { hero: h, granny, uncle } = cast; let walkV = 0;
  if (S.told.uncle && !S.busy || S.step === 'water' || wax.follow) {                                    // 阿伯講完也去屋簷下躲雨，不站在路中間擋鏡頭
    const dx = AWNING.x - uncle.p.x, dz = AWNING.z - uncle.p.z, d = Math.hypot(dx, dz); if (d > 0.1) { walkV = Math.min(2.2, d * 3); const sx = d > 1.6 && uncle.p.z > -1 && Math.abs(uncle.p.x - h.p.x) < 0.8 && uncle.p.z > h.p.z ? -0.6 : 0; uncle.p.x += (dx / d * walkV + sx) * dt; uncle.p.z += dz / d * walkV * dt; turn(uncle, Math.atan2(dx, dz), dt * 7); uncleBlock[0] = uncle.p.x; uncleBlock[1] = uncle.p.z; }
  }
  for (const a of [granny, uncle]) {
    const d = dist(a.p, h.p), g = gustAt(a.p.x, a.p.z, S.t); const v = a === uncle ? walkV : 0; if (d < 5 && v < 0.2) turn(a, Math.atan2(h.p.x - a.p.x, h.p.z - a.p.z), dt * 2.5);
    a.p.y = L.height(a.p.x, a.p.z); a.rig.root.position.copy(a.p); a.rig.root.rotation.y = a.yaw; windU.uFeet.value[a === granny ? 0 : 1].set(a.p.x, a.p.z, 0, 0);
    a.rig.look = g > 0.4 && S.step !== 'talk0' ? 'worry' : d < 3 ? (Math.sin(S.t * 0.9 + a.p.x) > 0.72 ? 'happy' : 'smile') : 'soft'; A.human(a.rig, dt, S.t + (a === uncle ? -9.9 : a.p.x), v, 0, 0, g * 0.5);
    if (d < 1.7 && press && !S.busy) say(a === granny ? [['阿嬤', wang.follow ? '哎唷，旺來仔跟你作伴喔？你幫牠擋風，牠都記得。' : '草叢裡面那個小傢伙在怕風。看牠葉子豎起來，你就撐傘替牠擋。']]
      : [['阿伯', S.step === 'water' ? '屋簷那邊有水。傘倒過來接，端去左邊的小溝倒，牠就喝得到。' : wax.follow ? '蓮霧仔胖回來了！你們幾個，早點回家喔。' : '這條田埂淹水了，過不去啦。你從草地那邊繞繞看。']]);
  }
}

const AWNING = { x: -11.2, z: -2.55 };
const PAPER = { x: L.SHRINE.x + 0.3, z: L.SHRINE.z + 1.15 };
function paper(press: boolean) {
  const { hero: h, paper: p } = cast; if (!p.visible) return;
  p.rotation.z = 0.16 * Math.sin(S.t * 9) * (0.3 + gustAt(p.position.x, p.position.z, S.t));
  if (!S.busy && dist(h.p, p.position) < 1.0 && (S.step === 'paper' || (S.step === 'free' && press))) {
    sfx.paper(); hint('撿到作業紙了！', 2.2); if (S.step === 'free') p.visible = false; else { S.paper = true; S.rain = 0.5; setMood('rain', 7); go('drain'); }
  }
  if (S.step === 'drain') {
    const k = S.stepT / 1.6; p.position.set(h.p.x + 0.35, h.p.y + 1.1 + 1.0 * ss(0, 0.35, k), h.p.z + 0.25); p.rotation.set(1.2, S.stepT * 2.2, 0);
    if (k > 1) { p.visible = false; p.position.set(PAPER.x, L.height(PAPER.x, PAPER.z) + 0.06, PAPER.z); p.rotation.set(0, 0.4, 0); }
  }
}

/** 撿到作業以後：下雨 → 土豆仔把田埂的水放掉 → 柑仔店前面的阿伯 → 蓮霧仔 */
function road(dt: number) {
  const h = cast.hero, busy = S.busy;
  if (S.step === 'drain' && !busy) {
    if (S.stepT > 1.8 && once('rain')) say([['', '（下雨了。柑仔店在田埂那一頭，可是田埂淹水了。）']], () => hint('去左邊的田埂看看', 6));
    if (S.told.rain && h.p.x < -8.4 && h.p.z < 14.6 && h.p.z > 7.9 && once('dig')) { hint('土豆仔鑽進去了……', 3); job([[cast.pn.p.x, cast.pn.p.z], [-10.1, h.p.z], [-10.2, 5.0], [L.canalX(3.2) - 7.6, 3.2]], 2.6, (k) => { S.flood = 1 - ss(0.35, 1, k); if (k >= 1) { S.drained = true; go('shop'); hint('水退了！走田埂去柑仔店躲雨', 6); } }); }
  }
  if (S.step === 'shop' && !busy && ((h.p.z < 5.2 && h.p.x < -7) || dist(h.p, cast.uncle.p) < 2.4) && once('uncle')) say([['阿伯', '落雨囉！那邊棚子底下有一隻蓮霧仔，乾到走不動。'], ['阿伯', '屋簷在滴水，你把傘倒過來接，端去給牠喝。']], startWater);
  void dt;
}

/** 飛起來：看村子 → 第二張作業飄過來 → 颱風睜開眼睛 */
function lift() {
  const { hero: h, sheet: p } = cast; p.visible = S.soar > 4.6 && S.step === 'lift'; if (S.step !== 'lift' || S.soar <= 0) return; const s = S.soar;
  if (p.visible) { const k = ss(4.6, 6.6, s), a = 1.9 + 5 * (1 - k); p.position.set(h.p.x + 0.43 * a, h.p.y + 1.75 + 1.4 * (1 - k) + 0.10 * Math.sin(S.t * 2.6), h.p.z + 0.9 * a); p.quaternion.copy(cam.quaternion); p.rotateZ(0.16 + 0.10 * Math.sin(S.t * 2.1)); p.rotateY((1 - k) * 7 + 0.18 * Math.sin(S.t * 3)); }
  if (s > 7.0 && !talking() && once('second')) say([['', '（第二張作業！可是上面畫的……是一圈一圈的漩渦。）']], () => { go('finale'); setMood('storm', 3.2); gust(5.5, 0.9, h.p, 1.2); });
}

function finale(dt: number) {
  const { hero: h, fx } = cast, rain = fx.u.uRain;
  if (S.step === 'finale') {
    S.swirl = Math.max(S.swirl, ss(0.6, 3.4, S.stepT)); S.eyes = ss(3.4, 4.1, S.stepT) * (S.stepT % 3.7 > 3.55 ? 0.1 : 1); rain.value = Math.max(S.rain, 0.75 * ss(1.0, 2.8, S.stepT));
    if (S.stepT > 4.7 && once('eye')) say([['', '（風突然變大了。天上的雲……在看這邊。）'], ['旺來仔', '旺、旺來……']], () => {
      el('endt').innerHTML = '旺來仔、土豆仔、蓮霧仔、風吹仔，都跟你作伴了。<br>可是，颱風也看到你了。';
      S.done = true; el('end').classList.add('on'); el('again').focus({ preventScroll: true });
    });
  } else rain.value += (S.step === 'free' ? (mood.storm > 0.6 ? 0.6 : 0) : S.rain - rain.value) * dt;
  if (S.step !== 'finale' && S.step !== 'free') { const n = Number(wang.follow) + Number(nut.pal) + Number(wax.follow), want = S.step === 'lift' ? 0.26 : n * 0.05; S.swirl += (want - S.swirl) * Math.min(1, dt * 0.5); }          // 每多一個夥伴，天上的雲就多轉一點
  if (S.step === 'cross') {
    if (!nut.pal) { if (!nut.hush && !S.busy && h.p.x < 1.4 && h.p.z > 9 && h.p.z < 14 && once('wait')) say([['旺來仔', '旺來！旺來！'], ['', '（牠一直回頭看草地。那邊的土在動……）']], () => hint('草地上的土在動，回去看看', 6)); }
    else if (h.p.x < 1.4 && h.p.z > 9 && h.p.z < 14 && once('edge')) { hint('按住傘：旺來仔的葉子豎起來，風就到了', 6); S.gustNext = Math.min(S.gustNext, 1.2); }
    else if (h.p.z < 9 && h.p.x < 2 && once('south')) hint('斷橋在下面一點', 4);
    
  }
  if (mood.night > 0.5 && Math.random() < dt * 0.06) S.flash = 0.5; S.flash = Math.max(0, S.flash - dt * 1.8);
}

/** 走過去草會撥開；旺來仔前面的草倒下來，看得到牠 */
function push() {
  const { hero: h, cat: c, wl, pn } = cast, u = windU.uPush.value, fly = wang.follow && S.flyT < 1.17;
  u[0].set(h.p.x, h.p.z, 0.85, S.air > 0 ? 0 : 0.95); u[1].set(c.p.x, c.p.z, 0.5, 0.7); u[2].set(wl.p.x, wl.p.z + 0.25, 1.25, fly ? 0 : 1.15); u[3].set(pn.p.x, pn.p.z, 0.6, 0.8); u[4].set(wl.p.x, wl.p.z + 1.3, 1.5, S.step === 'calm' || S.step === 'chase' ? 1.1 : 0);
}
