// 旺來仔：怕風的鳳梨。兩拍：
// 一、葉子豎起來＝風要來了，撐傘，牠自己躲到你背後；
// 二、牠高興得跳出傘外，被大風吹得一路滾，撐傘順風追（先學會「風會推傘」，後面才飛得過斷橋）
// 加入以後：風要來之前，葉子會豎起來
import * as THREE from 'three';
import * as L from '../land';
import * as A from '../rig';
import { windU, WIND, gustAt, shelterAt } from '../wind';
import { S, cast, el, go, gust, once } from '../state';
import { bubble, hint, say, talking } from '../ui';
import { dist, heel, move, trail, turn } from '../actors';
import { setMood } from '../stage';
import { sfx } from '../sound';
import { nut } from './peanut';
import { cuddle, cuddleWord, nuzzle } from '../cuddle';

export const HOME = { x: 12.3, z: 8.95 };      // 躲的地方：草叢前緣，臉看得到
export const wang = {
  miss: 0,                              // 沒擋到幾次：越多次風吹得越久，太晚撐傘也來得及
  follow: false, trust: 0, fear: 1, happy: 0, hug: 0,
  roll: 0, rollT: 0, rollV: 0, rollA: 0,       // roll：1 跳出去 2 滾 3 停下來頭暈
  tell: false,                                  // 葉子豎起來了：風快到
  cover: 0, raw: 0,                             // 傘擋到多少、風多大
};
let blocked = 0, wasGust = 0, perfect = false, telling = false, dig = 0; const tmp = new THREE.Vector3(), leafEl = el('leaf');

export function resetWanglai() { Object.assign(wang, { miss: 0, follow: false, trust: 0, fear: 1, happy: 0, roll: 0, rollV: 0 }); blocked = wasGust = 0; perfect = false; cast.wl.p.set(HOME.x, 0, HOME.z); }
/** 接著玩：已經是朋友了 */
export function joinWanglai(x: number, z: number) { wang.follow = true; wang.trust = 3; wang.fear = 0; cast.wl.p.set(x, 0, z); }

export function wanglai(dt: number) {
  const { hero: h, wl, fx } = cast, wd = dist(wl.p, h.p), gw = gustAt(wl.p.x, wl.p.z, S.t), raw = (wang.raw = gustAt(wl.p.x, wl.p.z, S.t, false)), cover = (wang.cover = shelterAt(wl.p.x, wl.p.z)), fly = wang.follow && S.flyT < 1.17; let ws = 0;
  if (S.step === 'seek' && !S.busy && wd < 3.6) {
    go('calm'); S.gustNext = Math.max(S.gustNext, 1.6);
    if (once('see')) say([['', '（是旺來仔。風一來，牠就縮成一團。）']], () => { hint('看牠的葉子：豎起來就撐傘，替牠擋風', 9); S.gustNext = 1.0; });
  }
  if (S.step === 'calm' && !S.busy) {
    if (S.open > 0.6 && wd < 3.4) {                                                       // 傘一開，牠自己躲到你背後
      const dx = h.p.x + WIND.x * 0.95 - wl.p.x, dz = h.p.z + WIND.y * 0.95 + 0.12 - wl.p.z, d = Math.hypot(dx, dz);
      if (d > 0.12) { ws = Math.min(4.6, d * 4.5); move(wl, dx / d * ws * dt, dz / d * ws * dt); turn(wl, Math.atan2(dx, dz + 0.4), dt * 8); } else turn(wl, 0.35, dt * 5);
    } else {
      const nx = HOME.x - wl.p.x, nz = HOME.z - wl.p.z, nd = Math.hypot(nx, nz);
      if (raw > 0.35) { if (nd < 3) { ws = 1.5; move(wl, WIND.x * gw * 1.7 * dt, WIND.y * gw * 1.7 * dt); } } else if (raw < 0.08 && nd > 0.4) { ws = 1.3; move(wl, nx / nd * 1.3 * dt, nz / nd * 1.3 * dt); }
      turn(wl, Math.atan2(h.p.x - wl.p.x, h.p.z - wl.p.z + 1.6), dt * 3);
    }
    if (raw > 0.3 && wasGust === 0 && cover > 0.5 && S.t - S.openAt < 1.2) { perfect = true; sfx.lift(); fx.puff(h.p, 6, 0.07, 1); }
    if (raw > 0.3) { wasGust = raw; if (cover > 0.5) blocked += dt; }
    if (raw < 0.1 && wasGust > 0) {
      if (blocked > 0.8) {
        wang.trust = 1; go('chase'); wang.roll = 1; wang.rollT = 0; wang.fear = 0.3; wang.happy = 1.4; sfx.heart(1); fx.puff(tmp.set(wl.p.x, wl.p.y + 0.9, wl.p.z).clone(), 4, 0.06, 1);
        hint(`${perfect ? '剛剛好' : '擋住了'}！牠高興得跳出傘外……`, 2.4); gust(2.7, 1.25, wl.p, 1.5, 9);
      } else if (++wang.miss) hint('沒擋到：站在牠旁邊，葉子豎起來就撐傘', 6);
      blocked = wasGust = 0; perfect = false;
    }
    if (wd > 8) go('seek');
  }
  if (S.step === 'chase' && !S.busy) ws = chase(dt, wd, raw, ws);

  wang.hug += ((S.step === 'joined' ? 1 : 0) - wang.hug) * Math.min(1, dt * 9);
  if (S.step === 'joined') {                                                              // 接住了：抱起來
    const c = Math.cos(h.yaw), n = Math.sin(h.yaw); turn(h, 0.25, dt * 8); tmp.set(h.p.x + n * 0.34 - c * 0.42, h.p.y + 0.34 + 0.05 * Math.abs(Math.sin(S.t * 9)), h.p.z + c * 0.34 + n * 0.42);
    wl.p.lerp(tmp, 1 - Math.exp(-dt * 12)); turn(wl, h.yaw - 0.1, dt * 10); wang.happy = Math.max(wang.happy, 0.7);
  } else if (fly) { trail(wl, 0.17, 0.16, -0.16, 0.06, 0.95, 0.15, dt); wang.happy = 1; }
  else if (cuddle.who === 'wl') { ws = nuzzle(wl, dt); if (cuddle.t > 0.5) wang.happy = 1; }
  else if (wang.follow) ws = heel(wl, S.carry ? 0.2 : 1.0, S.carry ? 1.5 : 0.4, 0.35, [0.9, 0], dt);
  if (!fly && S.step !== 'joined') wl.p.y += (L.height(wl.p.x, wl.p.z) - wl.p.y) * Math.min(1, dt * 14);
  wang.happy = Math.max(0, wang.happy - dt * 0.6);

  pose(dt, fly); A.beast(wl.rig, dt, S.t, { fear: S.step === 'finale' ? 0.6 : wang.roll > 1 ? 1 : wang.fear * (0.35 + 0.65 * Math.min(1, raw * 2 + 0.2)) * (1 - cover * 0.5), walk: ws / 3, happy: S.step === 'finale' ? 0 : Math.min(1, wang.happy), wind: gw });
  leaves(dt, fly);
}

/** 第二拍：跳出去 → 被吹得一路滾 → 追上去接住 */
function chase(dt: number, wd: number, raw: number, ws: number) {
  const { hero: h, wl, fx } = cast; wang.rollT += dt;
  if (wang.roll === 1) {
    if (wang.rollT < 1.1) { ws = 2; move(wl, WIND.x * 0.9 * dt, WIND.y * 0.9 * dt); } turn(wl, Math.atan2(WIND.x, 0.6), dt * 8); wang.happy = Math.max(wang.happy, 0.5);
    if (raw > 0.3) { wang.roll = 2; wang.rollT = 0; wang.rollV = 3; wang.rollA = 0; S.shake = 1; sfx.roll(); fx.puff(wl.p, 8, 0.09, 1); hint('大風把牠吹走了！撐傘，順著風追！', 6); }
  } else if (wang.roll === 2) {
    wang.rollV += ((raw > 0.2 ? Math.max(2.9, 5.1 - 0.9 * wang.rollT) : 0) - wang.rollV) * Math.min(1, dt * (raw > 0.2 ? 5 : 1.5));
    const a = Math.atan2(WIND.y, WIND.x) + 0.55 * Math.sin(wang.rollT * 2.3) + (wl.p.z - 10.6) * 0.16, dx = Math.cos(a), dz = Math.sin(a), v = wang.rollV * dt; move(wl, dx * v, dz * v); turn(wl, Math.atan2(dx, dz), dt * 7);
    if ((dig += v) > 0.9) { dig = 0; fx.puff(wl.p, 2, 0.06, 0.5); sfx.step(); }
    if (wl.p.x < 1.5 || (wang.rollV < 0.6 && wang.rollT > 1)) { wang.roll = 3; wang.rollT = 0; fx.puff(wl.p, 6, 0.09, 0.8); sfx.step(); hint(wl.p.x < 3 ? '差一點掉進水圳！快去看看牠' : '牠停下來了，快去看看牠', 6); }
  }
  if (wang.roll > 1 && wd < (wang.roll === 2 ? 1.05 : 1.35)) {
    const caught = wang.roll === 2; wang.roll = 0; wang.trust = 3; wang.follow = true; wang.fear = 0; wang.happy = 1.6; S.shake = 0; setMood('gather', 9); sfx.join();
    fx.puff(tmp.set(wl.p.x, wl.p.y + 0.8, wl.p.z).clone(), 10, 0.08, 1.1); go('joined'); hint(caught ? '接住了！' : '', 2.5);
    say([['旺來仔', caught ? '旺……旺來！旺來！' : '……旺、旺來？']], () => { hint('旺來仔跟來了。牠的葉子豎起來，就是風要來了', 6); go('cross'); S.gustNext = 5; });
  }
  void h; return ws;
}

/** 滾的時候繞著肚子轉，不是繞著腳 */
function pose(dt: number, fly: boolean) {
  const { wl } = cast, o = wl.rig.root, dizzy = wang.roll === 3 ? 0.16 * Math.sin(S.t * 6) : 0;
  if (wang.roll === 2) wang.rollA += wang.rollV * dt / 0.46; else wang.rollA += (Math.round(wang.rollA / 6.2832) * 6.2832 - wang.rollA) * Math.min(1, dt * 8);
  o.rotation.set(wang.rollA, wl.yaw, dizzy + (fly ? 0.22 * Math.sin(S.t * 5) : 0), 'YXZ'); tmp.set(0, 0.46, 0).applyEuler(o.rotation);
  o.position.set(wl.p.x - tmp.x, wl.p.y + 0.46 - tmp.y + (wang.roll === 2 ? 0.16 * Math.abs(Math.sin(wang.rollT * 8)) : 0), wl.p.z - tmp.z);
}

/** 風快到，葉子先豎起來；玩木頭人的時候幫忙喊 */
function leaves(dt: number, fly: boolean) {
  const { wl } = cast, G = windU.uGust.value, left = G.x - S.t, rest = left + G.y, cr = wl.rig.n.crown;
  const word = talking() || S.flyT < 1 ? '' : nut.hush && !nut.pal ? (nut.dive > 0 ? '' : left > 0 && left < 1 ? '準備……' : nut.go ? '走！' : left < 0 && rest > -0.6 ? '停！' : '') : wang.tell ? '← 風！' : cuddleWord('wl');
  bubble(leafEl, word, wl.p.x, wl.p.y + 1.35, wl.p.z); if (word) leafEl.className = `paper on ${word === '走！' ? 'run' : word === '準備……' || cuddle.who ? 'ready' : ''}`;
  wang.tell = (wang.follow || S.step === 'calm') && left > 0 && left < 1.0 && S.step !== 'finale'; if (wang.tell && !telling && !S.busy) sfx.tell(); telling = wang.tell;
  if (!cr) return;
  const k = Math.min(1, dt * 14), w = fly ? 1.4 : wang.tell ? 1.18 : 1;
  cr.scale.y += ((fly ? 0.75 : wang.tell ? 2.0 + 0.12 * Math.sin(S.t * 40) : 1) - cr.scale.y) * k; cr.scale.x = cr.scale.z += (w - cr.scale.z) * k; cr.rotation.y = fly ? cr.rotation.y + dt * 26 : 0;
  if (wang.tell && !wang.roll) wl.rig.root.position.y += 0.10 * Math.abs(Math.sin(S.t * 16));
}
