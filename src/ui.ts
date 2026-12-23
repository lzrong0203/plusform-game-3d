// 對話框、提示、角色頭上的泡泡
import * as THREE from 'three';
import { el } from './state';
import { cam } from './stage';
import { sfx } from './sound';
import { input } from './input';

export type Line = [who: string, text: string];
const talkEl = el('talk'), txt = el('txt'), who = talkEl.querySelector('b')!, hintEl = el('hint'), more = talkEl.querySelector('i')!;
let queue: Line[] = [], done: (() => void) | null = null, typed = 0, full = '', gate = 0, hintT = 0;

export const talking = () => full !== '';
export function say(lines: Line[], then?: () => void) { queue = [...lines]; done = then ?? null; next(); }
function next() {
  const l = queue.shift();
  if (!l) { talkEl.classList.remove('on'); document.body.classList.remove('talking'); full = ''; const d = done; done = null; d?.(); return; }
  who.textContent = l[0]; who.style.display = l[0] ? '' : 'none'; full = l[1]; typed = 0; gate = 0.18; txt.textContent = ''; more.textContent = input.touch ? '點一下繼續' : '空白鍵 繼續';
  talkEl.classList.add('on'); document.body.classList.add('talking');
}
function advance() { if (gate > 0) return; if (typed < full.length) { typed = full.length; gate = 0.12; } else next(); }
talkEl.addEventListener('pointerup', advance);

/** 上面那一行提示；sec 至少留幾秒，字多的會自動留久一點；0 就一直留著。收掉以後左上角還有一行小字（goal.ts） */
export function hint(s: string, sec = 0) { if (s) hintEl.textContent = s; hintEl.classList.toggle('on', !!s); hintT = sec && Math.max(sec, 2.5 + s.length * 0.28); }
export const hinting = () => hintEl.classList.contains('on');

/** 每一格：打字、翻頁、提示倒數。回傳按鍵有沒有被對話用掉 */
export function uiTick(dt: number, i: { a: boolean; umb: boolean }, umbWas: boolean) {
  gate -= dt; if (!talking() && hintT > 0 && (hintT -= dt) <= 0) hint('');
  if (!talking()) return;
  const o = Math.floor(typed); typed = Math.min(full.length, typed + dt * 34);
  if (Math.floor(typed) > o && Math.floor(typed) % 3 === 0) sfx.talk();
  txt.textContent = full.slice(0, Math.floor(typed));
  if (i.a || (i.umb && !umbWas && gate < -0.2)) advance();
  i.a = false;
}

const q = new THREE.Vector3();
/** 泡泡貼在世界裡的某一點上面 */
export function bubble(e: HTMLElement, text: string, x: number, y: number, z: number, icon = false) {
  e.classList.toggle('on', !!text); if (!text) return;
  if (!icon) e.textContent = text; q.set(x, y, z).project(cam);
  const px = ((q.x + 1) / 2) * innerWidth, half = e.offsetWidth / 2 + 6;                 // 不讓泡泡跑出畫面左右
  e.style.transform = `translate(${Math.min(innerWidth - half, Math.max(half, px))}px,${Math.max(icon ? 122 : 40, ((1 - q.y) / 2) * innerHeight)}px) translate(-50%,-100%)`;
}
