import { describe, expect, it } from 'vitest';
import { Brella } from '../src/brella';

const D = 1 / 60;
const run = (b: Brella, down: boolean, sec: number, busy = false, ground = true) => { for (let t = 0; t < sec; t += D) b.step(down, D, busy, ground); return b.on; };
describe('撐傘的按法', () => {
  it('按一下就一直開著，再按一下收起來', () => { const b = new Brella(); run(b, true, 0.1); expect(run(b, false, 3)).toBe(true); run(b, true, 0.1); expect(run(b, false, 1)).toBe(false); });
  it('只按到一格也算按一下', () => { const b = new Brella(); b.step(true, D, false, true); expect(b.step(false, D, false, true)).toBe(true); });
  it('一直按住，放開就收', () => { const b = new Brella(); expect(run(b, true, 1)).toBe(true); expect(run(b, false, 0.1)).toBe(false); });
  it('留著開的時候改成按住：繼續開，放開才收', () => { const b = new Brella(); run(b, true, 0.1); run(b, false, 1); for (let t = 0; t < 1; t += D) expect(b.step(true, D, false, false)).toBe(true); expect(run(b, false, 1)).toBe(false); });
  it('用空白鍵翻對話，對話結束傘不會自己打開', () => { const b = new Brella(); b.step(true, D, true, true); expect(run(b, true, 0.08)).toBe(false); expect(run(b, false, 1)).toBe(false); });
  it('對話一出來就收傘', () => { const b = new Brella(); run(b, true, 0.1); run(b, false, 1); expect(run(b, false, 0.1, true)).toBe(false); expect(run(b, false, 0.1)).toBe(false); });
  it('飛的時候按一下不會留著，放開就收', () => { const b = new Brella(); run(b, true, 0.1, false, false); expect(run(b, false, 0.1, false, false)).toBe(false); });
  it('開著飛起來，按一下就收', () => { const b = new Brella(); run(b, true, 0.1); run(b, false, 1); expect(run(b, false, 0.5, false, false)).toBe(true); run(b, true, 0.1, false, false); expect(run(b, false, 0.1, false, false)).toBe(false); });
  it('落地會收起留著開的傘，按住的不變', () => { const b = new Brella(); run(b, true, 0.1); run(b, false, 1); b.release(); expect(run(b, false, 0.1)).toBe(false); run(b, true, 1); b.release(); expect(run(b, true, 0.1)).toBe(true); });
});
