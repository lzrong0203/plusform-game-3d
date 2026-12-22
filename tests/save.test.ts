import { describe, expect, it } from 'vitest';
import { parseSave, parseSettings } from '../src/save';

const good = { v: 1, follow: true, pal: true, crossed: false, paper: false, drained: false, wax: false, grove: false, knots: 0, done: false, x: 3.2, z: 9.1, mood: 'gather' };
describe('存檔', () => {
  it('存進去的讀得回來', () => expect(parseSave(JSON.stringify(good))).toEqual(good));
  it('沒有存檔、壞掉的存檔、舊格式都當作沒有', () => { for (const t of [null, '', '{', 'null', '[]', '{"v":2,"x":1,"z":1}', '{"v":1,"x":"a","z":1}', '{"v":1}']) expect(parseSave(t)).toBeNull(); });
  it('不認識的時段換成早上', () => expect(parseSave(JSON.stringify({ ...good, mood: 'snow' }))?.mood).toBe('morning'));
  it('沒有旺來仔就不會有土豆仔', () => expect(parseSave(JSON.stringify({ ...good, follow: false }))?.pal).toBe(false));
  it('順序不對的進度會退回合理的地方', () => { const s = parseSave(JSON.stringify({ ...good, crossed: false, paper: true, wax: true, done: true })); expect([s?.paper, s?.wax, s?.done]).toEqual([false, false, false]); });
  it('設定讀不懂就用預設', () => { expect(parseSettings('{')).toEqual({ muted: false, reduce: false }); expect(parseSettings('{"muted":true}')).toEqual({ muted: true, reduce: false }); });
});
