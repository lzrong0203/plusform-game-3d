// 標題畫面、選單、設定、存檔的時機
import { keyHelp, umbKey } from './input';
import * as L from './land';
import { S, cast, el, go, setCalm, systemCalm } from './state';
import { hint, talking } from './ui';
import { MOOD_NAMES, getMood, setMood } from './stage';
import { walk } from './actors';
import { look } from './camera';
import { begin, reset, talk0 } from './chapter';
import { clearSave, loadSave, loadSettings, writeSave, writeSettings, type Save } from './save';
import { setMuted } from './sound';
import { VERSION } from './version';
import { joinWanglai, wang } from './beasts/wanglai';
import { joinPeanut, nut } from './beasts/peanut';
import { joinWax, wax } from './beasts/wax';
import { ALL, kite, placeKite } from './beasts/kite';

const menu = el('menu') as HTMLDialogElement, btn = (i: string) => el(i) as HTMLButtonElement, set = loadSettings(); let sure = 0;
export const paused = () => menu.open;

/** 現在的進度。開場、對話、玩到一半都不記，只記「已經做到」的事 */
const snapshot = (): Save => ({ v: 1, follow: wang.follow, pal: nut.pal, crossed: S.crossed, paper: S.paper, drained: S.drained, wax: wax.follow, grove: S.grove, knots: kite.knots, done: S.done, x: cast.hero.p.x, z: cast.hero.p.z, mood: getMood() });
let lastKey = ''; const keyOf = (s: Save) => [s.follow, s.pal, s.crossed, s.paper, s.drained, s.wax, s.grove, s.knots, s.done].join();
/** 每收服一隻、每到新地方就存；keep=true 是切出去的時候，位置也要存 */
export function autosave(keep = false) {
  if (['title', 'intro', 'talk0'].includes(S.step) || ((S.air > 0 || S.step === 'finale') && !S.done)) return;
  const s = snapshot(), key = keyOf(s); if (key === lastKey && !keep) return;
  if (writeSave(s) && key !== lastKey && lastKey) flashSaved(); lastKey = key;
}
let timer = 0; function flashSaved() { const e = el('saved'); e.classList.add('on'); clearTimeout(timer); timer = window.setTimeout(() => e.classList.remove('on'), 1600); }

/** 從存檔接著玩 */
export function resume(s: Save) {
  begin(); const { hero, cat } = cast; let { x, z } = s; S.drained = s.drained; S.grove = s.grove; if (!walk(x, z)) [x, z] = s.grove ? [-25, 0.6] : s.drained ? [-9, 0.5] : s.crossed ? [-5.0, 13.2] : [7.6, -0.9];
  hero.p.set(x, L.height(x, z), z); cat.p.set(x - 0.8, 0, z); look.set(x, 1, z); S.crossed = s.crossed; S.paper = s.paper; S.drained = s.drained; S.flood = s.drained ? 0 : 1; S.rain = s.paper && !s.grove ? 0.5 : 0; if (s.grove) placeKite(s.knots, s.knots === ALL); S.done = s.done; cast.paper.visible = !s.paper; if (s.wax) joinWax(x - 0.6, z + 0.9); if (s.follow) joinWanglai(x + 0.9, z); if (s.pal) joinPeanut(x + 0.3, z - 1);
  setMood(s.mood); go(s.done ? 'free' : s.knots === ALL ? 'lift' : s.grove ? 'grove' : s.wax ? 'waxed' : s.drained ? 'shop' : s.paper ? 'drain' : s.crossed ? 'paper' : s.follow ? 'cross' : 'seek'); S.gustNext = 3; lastKey = keyOf(s);
  hint(s.done ? '可以到處走走，選單裡能換時段' : s.knots === ALL ? `按${umbKey()}撐傘，抓緊風吹仔` : s.grove ? '風來的時候撐傘，飛起來碰結' : s.wax ? '' : s.drained ? '去柑仔店找阿伯' : s.paper ? '去左邊的田埂看看' : s.crossed ? '作業紙在土地公廟前面' : s.pal ? '水圳上的橋斷了：到圳邊撐傘，等風來' : s.follow ? '草地上的土在動，去看看' : '草叢裡好像有什麼在發抖，去看看', 6);
}
function restart() { clearSave(); lastKey = ''; reset(); talk0(); }

function openMenu() { if (menu.open || S.step === 'title') return; sure = 0; btn('mNew').textContent = '從頭開始'; el('mMood').hidden = !S.done; paint(); autosave(true); menu.showModal(); }
function paint() {
  el('mKeys').textContent = keyHelp();
  btn('mSound').textContent = `聲音：${set.muted ? '關' : '開'}`; btn('mCalm').textContent = `減少動態：${set.reduce || systemCalm ? '開' : '關'}`; btn('mCalm').disabled = systemCalm; btn('mMood').textContent = `時段：${MOOD_NAMES[getMood()]}`;
}
function apply() { setMuted(set.muted); setCalm(set.reduce); document.body.classList.toggle('calm', set.reduce); }

export function initMenu() {
  apply(); const old = loadSave(), go1 = btn('go'), cont = btn('cont'); el('mVer').textContent = `試玩版 ${VERSION}`;
  go1.disabled = false; go1.textContent = old ? '從頭開始' : '開始'; go1.onclick = () => { clearSave(); begin(); };
  if (old) { cont.hidden = false; go1.classList.add('sub'); cont.onclick = () => resume(old); cont.focus({ preventScroll: true }); }
  addEventListener('keydown', (e) => {
    if (S.step === 'title') { if (['Enter', 'Space', 'KeyZ'].includes(e.code) && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); (old ? cont : go1).click(); } return; }
    if ((e.code === 'Escape' || e.code === 'KeyM') && !menu.open) { e.preventDefault(); openMenu(); }
  });
  btn('bM').onclick = openMenu; btn('mGo').onclick = () => menu.close(); menu.addEventListener('close', () => { (document.activeElement as HTMLElement)?.blur(); });
  btn('mSound').onclick = () => { set.muted = !set.muted; writeSettings(set); apply(); paint(); };
  btn('mCalm').onclick = () => { set.reduce = !set.reduce; writeSettings(set); apply(); paint(); };
  btn('mMood').onclick = () => { const o = Object.keys(MOOD_NAMES); S.swirl = S.eyes = 0; setMood(o[(o.indexOf(getMood()) + 1) % o.length]); paint(); };
  btn('mNew').onclick = () => { if (!sure++) { btn('mNew').textContent = '真的要從頭開始？再按一次'; return; } menu.close(); restart(); };
  btn('again').onclick = restart; btn('roam').onclick = () => { el('end').classList.remove('on'); if (S.soar > 0) { const { hero } = cast; S.soar = 0; S.air = 0; hero.p.set(0.5, L.height(0.5, 0), 0); look.copy(hero.p); S.flyT = 9; } setMood('morning', 2); S.swirl = S.eyes = 0; go('free'); hint('選單裡可以換時段', 5); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && !talking()) autosave(true); }); addEventListener('pagehide', () => autosave(true));
}
