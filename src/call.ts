// 叫夥伴幫忙：到了用得上牠的地方，牠頭上出現「叫土豆仔挖洞」。按 A（鍵盤 Z）或直接點泡泡，牠才會去做
import { S, el } from './state';
import { bubble } from './ui';
import { actKey } from './input';
import type { Actor } from './state';

export const calling = { on: false };
const e = el('call'), key = e.querySelector('kbd')!, txt = e.querySelector('span')!, pad = el('bA'); let want = false, tapped = false;
e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); tapped = true; });

/** 這一格已經有人在等你叫了 */
export const asking = () => want;
/** 顯示「叫誰做什麼」；玩家叫了就回傳 true。up 泡泡離腳底多高 */
export function called(a: Actor, what: string, up = 1.35) {
  want = true; key.textContent = actKey(); if (txt.textContent !== what) txt.textContent = what;
  bubble(e, ' ', a.p.x, a.p.y + up, a.p.z, true); const hit = S.press || tapped; tapped = false; if (hit) want = false; return hit;
}
/** 每一格最後跑：沒有人要叫就收起來 */
export function callTick() { if (!want && calling.on) e.classList.remove('on'); calling.on = want; pad.classList.toggle('want', want); if (!want) tapped = false; want = false; }
