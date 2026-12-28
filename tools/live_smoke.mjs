// 手機冒煙測試：像真的玩家一樣打開、按開始、走幾步、撐傘，再跳到最吃記憶體的飛行段。
// node tools/live_smoke.mjs [網址，預設線上版] [截圖資料夾] [iphone,iphone-直拿,android 挑幾台；不寫就全部]
// iPhone 用 Mac 上的 WebKit 模擬，量得到記憶體，但不等於真機：真機還是要人拿手機開一次。
import { chromium, webkit, devices } from 'playwright';
import { execSync, spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { launchQuiet } from './quiet.mjs';

const url = process.argv[2] ?? 'https://lzrong0203.github.io/plusform-game-3d/', out = process.argv[3];
if (out) mkdirSync(out, { recursive: true });
const GPU_LIMIT = 850, WEB_LIMIT = 450;   // MB，跟 2D 版的 live_smoke 同一組上限（12/06 iPhone 打不開時顯示記憶體是 1.2 GB）
const sh = (c) => { try { return execSync(c, { stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { return ''; } };
const footprint = (pid) => { const m = sh(`footprint ${pid}`).match(/Footprint:\s*([\d.]+)\s*(KB|MB|GB)/); return m ? +m[1] * (m[2] === 'GB' ? 1024 : m[2] === 'KB' ? 1 / 1024 : 1) : 0; };
const procs = () => sh('ps -axo pid=,command=').split('\n').filter((l) => /ms-playwright\/webkit/.test(l) && /WebKit\.(GPU|WebContent)/.test(l)).map((l) => { const [pid, ...c] = l.trim().split(/\s+/); return { pid: +pid, kind: /GPU/.test(c.join(' ')) ? 'gpu' : 'web' }; });
let failed = false; const only = process.argv[4]?.split(',');
// 沒指定就分兩組同時跑：兩台 iPhone 一前一後（同時開會分不出記憶體是誰的），Android 另外一組
if (!only) { const rc = await Promise.all(['iphone,iphone-直拿', 'android'].map((n) => new Promise((ok) => spawn(process.execPath, [process.argv[1], url, out ?? '', n], { stdio: 'inherit' }).on('close', ok)))); process.exit(rc.some(Boolean) ? 1 : 0); }

for (const [name, engine, dev] of [['iphone', webkit, devices['iPhone 13 landscape']], ['iphone-直拿', webkit, devices['iPhone 13']], ['android', chromium, devices['Pixel 7 landscape']]].filter(([n]) => only.includes(n))) {
  const before = new Set(procs().map((x) => x.pid)), b = await launchQuiet(engine, engine === chromium ? { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] } : {});
  const p = await (await b.newContext({ ...dev })).newPage(), problems = [], reqs = [], peak = { gpu: 0, web: 0 }; let navs = 0;
  p.setDefaultTimeout(6000); p.on('framenavigated', (f) => { if (f === p.mainFrame()) navs++; }); p.on('pageerror', (e) => problems.push(`程式錯誤 ${String(e).slice(0, 200)}`));
  p.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); }); p.on('requestfinished', (r) => reqs.push(r));
  const timer = engine === webkit ? setInterval(() => { for (const { pid, kind } of procs()) if (!before.has(pid)) peak[kind] = Math.max(peak[kind], footprint(pid)); }, 700) : null;
  const shot = (n) => out && p.screenshot({ path: `${out}/${name}_${n}.png` }), st = () => p.evaluate(() => ({ step: __p.step, talking: __p.talking, open: __p.open, x: __p.hero.p.x, y: __p.hero.p.y }));
  const until = async (f, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (await f().catch(() => false)) return true; await p.waitForTimeout(150); } return false; };
  let ready = '?';
  try {
    const t0 = Date.now(); await p.goto(url, { waitUntil: 'commit', timeout: 60000 });
    if (!(await until(() => p.evaluate(() => !!window.__p && !document.getElementById('go').disabled), 60000))) throw new Error('60 秒還按不到「開始」');
    ready = ((Date.now() - t0) / 1000).toFixed(1); await shot('1_title');
    await p.locator('#go').tap(); if (!(await until(async () => (await st()).talking, 15000))) throw new Error('按「開始」以後沒有對話');
    await shot('2_talk'); for (let i = 0; i < 30 && (await st()).talking; i++) { await p.locator('#talk').tap({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(260); }
    if (!(await until(async () => (await st()).step === 'seek', 8000))) problems.push(`對話點完沒有進到第一段（${(await st()).step}）`);
    const box = await p.locator('#bU').boundingBox(); if (!box) problems.push('看不到「傘」按鍵'); else { await p.locator('#bU').tap(); if (!(await until(async () => (await st()).open > 0.6, 4000))) problems.push('按「傘」沒有打開'); }
    await shot('3_play'); await p.waitForTimeout(1500); if (navs > 1) problems.push(`分頁自己重新載入 ${navs - 1} 次`);
    // 飛行段最吃記憶體：用測試網址直接跳過去飛一圈
    navs = 0; await p.goto(`${url}?step=lift&at=-55,0.9&friend&friend2&friend3`, { waitUntil: 'commit' }); if (!(await until(() => p.evaluate(() => !!window.__p), 60000))) throw new Error('飛行段打不開');
    await p.waitForTimeout(1000); const y0 = (await st()).y; await p.touchscreen.tap(p.viewportSize().width * 0.7, 120); await p.locator('#bU').tap();   // 按鍵要先碰過畫面才會出現
    if (!(await until(async () => (await st()).y > y0 + 3, 8000))) problems.push('飛行段沒有飛起來'); await p.waitForTimeout(5000); await shot('4_fly'); if (navs > 1) problems.push('飛行段分頁重新載入');
  } catch (e) { problems.push(String(e.message ?? e).slice(0, 300)); await shot('x_fail').catch(() => {}); }
  if (timer) { clearInterval(timer); if (!peak.gpu) problems.push('量不到 WebKit 的記憶體'); if (peak.gpu > GPU_LIMIT) problems.push(`顯示記憶體 ${peak.gpu | 0} MB 超過 ${GPU_LIMIT}`); if (peak.web > WEB_LIMIT) problems.push(`網頁記憶體 ${peak.web | 0} MB 超過 ${WEB_LIMIT}`); }
  let bytes = 0; for (const r of reqs) { const z = await r.sizes().catch(() => null); if (z) bytes += z.responseBodySize + z.responseHeadersSize; }
  const ver = await p.evaluate(() => document.getElementById('mVer').textContent).catch(() => '?');
  console.log(problems.length ? 'SMOKE_FAIL' : 'SMOKE_OK', name, ver, `能按開始 ${ready} 秒`, `下載 ${(bytes / 1048576).toFixed(1)} MB`, timer ? `顯示記憶體 ${peak.gpu | 0} MB、網頁 ${peak.web | 0} MB` : '', ...problems); if (problems.length) failed = true; await b.close();
}
process.exit(failed ? 1 : 0);
