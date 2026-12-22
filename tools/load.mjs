// 載入時間拆開看：node tools/load.mjs <chromium|webkit>
import { chromium, webkit, devices } from 'playwright'; import { launchQuiet } from '../../tools/play/quiet.mjs'; const eng = process.argv[2] ?? 'webkit';
const b = await launchQuiet(eng === 'webkit' ? webkit : chromium, eng === 'chromium' ? { args: ['--use-angle=metal'] } : {}), p = await (await b.newContext({ ...devices['iPhone 14 Pro landscape'] })).newPage(); await p.goto(`${process.env.URL ?? 'http://127.0.0.1:5292/'}?mute&manual`); await p.waitForFunction('window.__p', null, { timeout: 40000 });
console.log(eng, await p.evaluate(() => performance.getEntriesByType('mark').map((m) => `${m.name} ${Math.round(m.startTime)}`).join('｜'))); await b.close();
