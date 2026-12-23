// LoFi 柑仔店：定格或錄一段。要先開著 npx vite（預設 5291）
// 定格：node tools/lofi/shot.mjs <輸出資料夾> still <day,dusk,night> [第幾格]
// 挑幾格：TAKE=2 FRAMES=0,300,900 node tools/lofi/shot.mjs <輸出資料夾> still night        TAKE＝第幾版小動作（1、2、3）
// 錄影：node tools/lofi/shot.mjs <輸出資料夾> rec <day|dusk|night> <起格> <迄格>     一圈 1885 格（62.83 秒），第 1885 格＝第 0 格
import { chromium } from 'playwright'; import { launchQuiet } from '../quiet.mjs'; import { mkdirSync, writeFileSync } from 'node:fs';
const [out, mode, moods, a = '0', z] = process.argv.slice(2), VIEW = (process.env.CAM ?? '-7.75,1.45,4.65,-9.85,1.42,-3').split(',').map(Number), SS = Number(process.env.SS ?? 2), JS = process.env.JS, TAKE = Number(process.env.TAKE ?? 1), FR = process.env.FRAMES?.split(',').map(Number); mkdirSync(out, { recursive: true });
const b = await launchQuiet(chromium, { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const m of moods.split(',')) {
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }), p = await c.newPage(); p.on('pageerror', (e) => console.log(m, 'ERR', e.message)); p.on('console', (q) => { if (q.type() === 'error') console.log(m, q.text().slice(0, 900)); });
  await p.addInitScript(() => { let s = 7; Math.random = () => ((s = (s * 48271) % 2147483647) / 2147483647); });
  await p.goto(`${process.env.URL ?? 'http://127.0.0.1:5291/'}?mute&manual&step=free&friend&friend2&friend3&at=-9,-1&mood=rain`); await p.waitForFunction('window.__p', null, { timeout: 40000 }); await p.addStyleTag({ content: 'body>*:not(#c){visibility:hidden!important} #c{width:1920px!important;height:1080px!important;visibility:visible!important}' });
  await p.evaluate(async ([m, v, ss, js, take]) => { const s = await import('/tools/lofi/scene.ts'); window.L5 = s; if (js) new Function('P', js)(s.P); s.setup(m, v, ss, take); s.tick(0); }, [m, VIEW, SS, JS, TAKE]);
  const cdp = await c.newCDPSession(p), f0 = Number(a), f1 = z ? Number(z) : f0 + 1;
  if (FR) { for (const f of FR) { await p.evaluate((f) => window.L5.tick(f), f); const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${out}/${m}_${TAKE}_${f}.png`, Buffer.from(data, 'base64')); } console.log('OK', m, TAKE, FR.length); await c.close(); continue; }
  for (let f = f0; f < f1; f++) { await p.evaluate((f) => window.L5.tick(f), f); const png = mode === 'still', { data } = await cdp.send('Page.captureScreenshot', png ? { format: 'png' } : { format: 'jpeg', quality: 95 }); writeFileSync(png ? `${out}/${m}.png` : `${out}/${String(f).padStart(5, '0')}.jpg`, Buffer.from(data, 'base64')); }
  console.log('OK', m, f0, f1); await c.close();
}
await b.close();
