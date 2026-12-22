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
export function loadFailed() { const b = btn(); b.disabled = false; b.textContent = '網路斷了，點一下重來'; b.onclick = () => location.reload(); b.focus({ preventScroll: true }); }
