// 大家共用的狀態：現在演到哪一段、幾秒、風和傘的情況、場上有誰
import * as THREE from 'three';
import type { Rig } from './rig';
import type { Fx, Tail } from './fx';
import type { Water } from './water';
import { windU, WIND } from './wind';

export type Step = 'title' | 'intro' | 'talk0' | 'seek' | 'calm' | 'chase' | 'joined' | 'cross' | 'paper' | 'drain' | 'shop' | 'water' | 'waxed' | 'grove' | 'lift' | 'finale' | 'free';
export interface Actor { rig: Rig; p: THREE.Vector3; yaw: number; v: THREE.Vector3; sp: number; stuck?: number; hop?: number }

export const Q = new URLSearchParams(location.search);
export const el = (i: string) => document.getElementById(i)!;
/** 減少動態：系統開了，或是在選單裡開了 */
export const systemCalm = matchMedia('(prefers-reduced-motion: reduce)').matches; export let calm = systemCalm; export const setCalm = (v: boolean) => { calm = systemCalm || v; };

export const S = {
  step: 'title' as Step, t: 0, stepT: 0, busy: false,
  open: 0, openAt: -9,          // 傘撐開多少、什麼時候撐開的
  air: 0, flyT: 9,              // 主角飛到哪（0–1）、跟班飛了多久
  crossed: false, done: false,  // 過水圳了、這一章玩完了
  paper: false, drained: false, flood: 1,       // 作業紙撿到了、田埂的水退了、淹多深
  carry: false, bowl: 0, water: 0, guard: 0,    // 傘倒過來頂著：開始了嗎、姿勢做到多少、水有多滿、護住水多少
  grove: false, glide: false, vy: 0,            // 可以進竹林了；正在滑翔（自己控制收傘）、往上往下的速度
  soar: 0,                                      // 風吹仔拉著飛：第幾秒
  rain: 0,                                      // 這一段要下多大的雨
  gustNext: 4, gh: 0,           // 下一陣風還有幾秒、主角身上的風
  press: false,                 // 這一格按了 A（被對話用掉的不算）
  shake: 0, swirl: 0, eyes: 0, flash: 0,
  told: {} as Record<string, boolean>,
};

/** 場上的角色和東西，build() 蓋好以後才有 */
export const cast = {} as {
  hero: Actor; cat: Actor; granny: Actor; uncle: Actor; wl: Actor; pn: Actor; wax: Actor; water: Water;
  sky: THREE.Object3D; umb: Rig; kite: Rig; paper: THREE.Object3D; sheet: THREE.Object3D; sign: THREE.Object3D; mound: THREE.Mesh; fx: Fx; tail: Tail;
};

export const go = (s: Step) => { S.step = s; S.stepT = 0; };
/** 這件事第一次發生嗎 */
export const once = (k: string) => (S.told[k] ? false : (S.told[k] = true));

/** 起一陣風：len 幾秒、pow 多強、ref 誰先感覺到、lead 幾秒後到、rest 吹完休息多久 */
export function gust(len: number, pow: number, ref: THREE.Vector3, lead = 1.5, rest = 2.3) {
  windU.uGust.value.set(S.t + lead, len, pow, ref.x * WIND.x + ref.z * WIND.y);
  S.gustNext = lead + len + rest + Math.random() * 0.4;
}
