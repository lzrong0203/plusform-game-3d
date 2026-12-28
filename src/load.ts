// 載入檔案：斷了自動再試（最多四次，間隔越來越長），按鈕上顯示載到第幾個；真的不行就請人點一下重來
import { el } from './state';

let done = 0, all = 0; const btn = () => el('go') as HTMLButtonElement;
const show = () => { btn().textContent = `載入中 ${Math.round((done / Math.max(all, 1)) * 100)}%`; };
export async function fetchRetry<T>(get: () => Promise<T>): Promise<T> {
  all++;
  for (let k = 0; ; k++) {
    try { const r = await get(); done++; show(); return r; } catch (e) { if (k >= 3) throw e; await new Promise((ok) => setTimeout(ok, 500 * 2 ** k)); }
  }
}
/** 手機切去別的 App 太久，瀏覽器會把畫面收走。等一下看它自己回不回得來，回不來就請人點一下，從存檔接著玩 */
export function watchLost(c: HTMLCanvasElement) {
  let t = 0; const box = el('lost'), b = el('lostb') as HTMLButtonElement; b.onclick = () => location.reload();
  c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); clearTimeout(t); t = window.setTimeout(() => { box.hidden = false; b.focus({ preventScroll: true }); }, 1500); });
  c.addEventListener('webglcontextrestored', () => { clearTimeout(t); box.hidden = true; });
}
export function loadFailed() { const b = btn(); b.disabled = false; b.textContent = '網路斷了，點一下重來'; b.onclick = () => location.reload(); b.focus({ preventScroll: true }); }
