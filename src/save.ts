// 存檔：記在瀏覽器裡（localStorage）。讀不懂的存檔就當作沒有，不會讓遊戲打不開。
export interface Save { v: 1; follow: boolean; pal: boolean; crossed: boolean; paper: boolean; drained: boolean; wax: boolean; grove: boolean; knots: number; done: boolean; x: number; z: number; mood: string }
export interface Settings { muted: boolean; reduce: boolean }
/** 風箏線有幾個結 */
export const KNOTS = 4;
const KEY = 'typhoon3d.save', SET = 'typhoon3d.settings', MOODS = ['morning', 'gather', 'rain', 'dusk', 'storm', 'night'];

/** 文字 → 存檔；格式不對、數字怪怪的都回 null */
export function parseSave(text: string | null): Save | null {
  if (!text) return null;
  try {
    const d = JSON.parse(text); if (d?.v !== 1 || !Number.isFinite(d.x) || !Number.isFinite(d.z)) return null;
    const follow = !!d.follow, pal = follow && !!d.pal, crossed = pal && !!d.crossed, paper = crossed && !!d.paper, drained = paper && !!d.drained, wax = drained && !!d.wax, grove = wax && !!d.grove, knots = !grove ? 0 : d.done ? KNOTS : Math.min(KNOTS, Math.max(0, Math.floor(Number(d.knots) || 0))); return { v: 1, follow, pal, crossed, paper, drained, wax, grove, knots, done: grove && !!d.done, x: d.x, z: d.z, mood: MOODS.includes(d.mood) ? d.mood : 'morning' };
  } catch { return null; }
}
export function parseSettings(text: string | null): Settings {
  try { const d = JSON.parse(text ?? '{}'); return { muted: !!d?.muted, reduce: !!d?.reduce }; } catch { return { muted: false, reduce: false }; }
}
// 無痕模式或空間滿了會丟錯：存不了就算了，照樣能玩
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const loadSave = () => parseSave(get(KEY));
export const writeSave = (s: Save) => put(KEY, s);
export const clearSave = () => { try { localStorage.removeItem(KEY); } catch { /* 沒有就算了 */ } };
export const loadSettings = () => parseSettings(get(SET));
export const writeSettings = (s: Settings) => put(SET, s);
