// 逐格紀錄：node tools/trace.mjs <輸出.json> [模式…]   亂數固定，記下每一格的段落和位置；改程式前後各跑一次，檔案一樣＝玩起來沒變
import { chromium } from 'playwright'; import { launchQuiet } from './quiet.mjs'; import { installBot } from './bot.mjs'; import { writeFileSync } from 'node:fs';
const [out, ...m] = process.argv.slice(2), modes = m.length ? m : ['good', 'stay', 'noumb', 'late', 'walk', 'greedy', 'skip'], b = await launchQuiet(chromium, { args: ['--use-angle=metal'] }), all = {};
await Promise.all(modes.map(async (mode) => {
  const c = await b.newContext({ viewport: { width: 480, height: 222 } }), p = await c.newPage(); p.on('pageerror', (e) => console.log(mode, 'ERR', e.message));
  await p.addInitScript(() => { Math.random = () => 0.5; localStorage.clear(); }); await p.goto(`${process.env.URL ?? 'http://127.0.0.1:5291/'}?mute&manual`); await p.waitForFunction('window.__p', null, { timeout: 60000 }); await p.evaluate(installBot, { mode, wait: 5 });
  all[mode] = await p.evaluate(() => { const P = window.__p, o = [], r = (v) => +v.toFixed(3), a = (q) => [r(q.p.x), r(q.p.y), r(q.p.z), r(q.yaw)]; for (let i = 0; i < 60 * 30; i++) { window.__bot(false); o.push([P.step, r(P.open), r(P.air), ...a(P.hero), ...a(P.cat), ...a(P.wl), ...a(P.pn), P.roll, +P.pal, document.getElementById('hint').textContent, document.getElementById('leaf').textContent, document.getElementById('txt').textContent.length].join(',')); } return o; }); await c.close();
}));
await b.close(); writeFileSync(out, JSON.stringify(all, Object.keys(all).sort(), 0)); for (const k of Object.keys(all).sort()) console.log(k, all[k].length, all[k].at(-1).slice(0, 60));
