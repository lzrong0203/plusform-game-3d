// 載入時間：從按下網址到畫面真的畫完。node tools/load.mjs <chromium|webkit> [次數]
// 「程式說畫好了」不算：顯示卡可能還在編譯，所以再讀一個像素逼它做完。每次都開全新的瀏覽器。
import { chromium, webkit, devices } from 'playwright'; import { launchQuiet } from '../../tools/play/quiet.mjs'; const eng = process.argv[2] ?? 'webkit', N = Number(process.argv[3] ?? 3);
for (let i = 0; i < N; i++) {
  const b = await launchQuiet(eng === 'webkit' ? webkit : chromium, eng === 'chromium' ? { args: ['--use-angle=metal'] } : {}), p = await (await b.newContext({ ...devices['iPhone 14 Pro landscape'] })).newPage(); await p.goto('about:blank'); const t0 = Date.now();
  await p.goto(`${process.env.URL ?? 'http://127.0.0.1:5292/'}?mute${process.env.QS ?? ""}`, { waitUntil: 'commit' }); const c = Date.now() - t0; await p.waitForFunction('window.__p', null, { timeout: 40000 }); const w = Date.now() - t0;
  const r = await p.evaluate(async () => { const a = performance.now(); await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); const g = document.getElementById('c').getContext('webgl2'); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); return { marks: performance.getEntriesByType('mark').map((m) => `${m.name} ${Math.round(m.startTime)}`).join('｜'), wait: Math.round(performance.now() - a), now: Math.round(performance.now()) }; });
  console.log(`${eng} 第 ${i + 1} 次：連上 ${c}｜外面看到就緒 ${w}｜真的畫完 ${Date.now() - t0} ms ／ 網頁自己記的：${r.marks}｜逼顯示卡做完又等 ${r.wait}｜共 ${r.now}`); await b.close();
}
