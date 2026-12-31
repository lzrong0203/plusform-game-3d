// LoFi 第六集（晚會）：定格或錄一段。要先開著 npx vite（預設 5291）
// 定格：node tools/lofi6/shot.mjs <輸出資料夾> still <格,格,…>        BARS=8（一圈幾小節）SS=2 PART=A1（正式版哪一段，一定是 32 小節）CAM=x,y,z,tx,ty,tz JS='P.key=.5'
// 錄影：node tools/lofi6/shot.mjs <輸出資料夾> rec <起格> <迄格>       一拍 15 格、一小節 60 格
import { chromium } from 'playwright'; import { launchQuiet } from '../quiet.mjs'; import { mkdirSync, writeFileSync } from 'node:fs';
const [out, mode, a = '0', z] = process.argv.slice(2), VIEW = (process.env.CAM ?? '-9.78,1.62,4.70,-10.08,1.30,-3').split(',').map(Number), SS = Number(process.env.SS ?? 2), BARS = Number(process.env.BARS ?? 8), JS = process.env.JS, PART = process.env.PART ?? ''; mkdirSync(out, { recursive: true });
const b = await launchQuiet(chromium, { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }), p = await c.newPage(); let bad = 0;
p.on('pageerror', (e) => { bad++; console.log('ERR', e.message); }); p.on('console', (q) => { if (q.type() === 'error') { bad++; console.log(q.text().slice(0, 1200)); } });
await p.addInitScript(() => { let s = 7; Math.random = () => ((s = (s * 48271) % 2147483647) / 2147483647); });
await p.goto(`${process.env.URL ?? 'http://127.0.0.1:5291/'}?mute&manual&step=free&friend&friend2&friend3&at=-9,-1&mood=rain`); await p.waitForFunction('window.__p', null, { timeout: 40000 }); await p.addStyleTag({ content: 'body>*:not(#c){visibility:hidden!important} #c{width:1920px!important;height:1080px!important;visibility:visible!important}' });
await p.evaluate(async ([v, bars, ss, js, part]) => { const s = await import('/tools/lofi6/scene.ts'); window.L6 = s; if (js) new Function('P', js)(s.P); s.setup(v, bars, ss, part); s.tick(0); }, [VIEW, BARS, SS, JS, PART]);
const cdp = await c.newCDPSession(p), grab = async (f, o, name) => { await p.evaluate((f) => window.L6.tick(f), f); const { data } = await cdp.send('Page.captureScreenshot', o); writeFileSync(`${out}/${name}`, Buffer.from(data, 'base64')); };
if (mode === 'still') { for (const f of a.split(',').map(Number)) await grab(f, { format: 'png' }, `f${String(f).padStart(4, '0')}.png`); console.log('手腳離目標幾公尺', JSON.stringify(await p.evaluate(() => Object.fromEntries(Object.entries(window.L6.miss).map(([k, v]) => [k, +v.toFixed(3)]))))); }
else for (let f = Number(a); f < Number(z); f++) await grab(f, { format: 'jpeg', quality: 95 }, `${String(f).padStart(5, '0')}.jpg`);
console.log(bad ? `有 ${bad} 個錯誤` : 'OK', mode, a, z ?? ''); await b.close(); process.exit(bad ? 1 : 0);
