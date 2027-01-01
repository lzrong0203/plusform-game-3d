// 大榕樹下、固定鏡頭：女孩抬頭、笑、撐開紅傘（5 秒，畫面上沒有按鈕和提示）
// node tools/tree.mjs <輸出資料夾> <morning|dusk|night> <模型.glb…>   STILL=0,60,149 只拍那幾格；CAM、AT 可以換鏡頭和站的位置；STAND=happy 整段站著不動、只用這個表情（不抬頭、不撐傘）
import { chromium } from 'playwright'; import { launchQuiet } from './quiet.mjs'; import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'; import { basename } from 'node:path';
const [out, mood, ...glbs] = process.argv.slice(2), N = 150, still = process.env.STILL?.split(',').map(Number), AT = process.env.AT ?? '1.9,-4.0', CAM = process.env.CAM ?? '1.75,0.8,0.75,1.5,1.02,-4.0';
const b = await launchQuiet(chromium, { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const g of glbs) {
  const name = basename(g, '.glb'), dir = `${out}/${mood}_${name}`; mkdirSync(dir, { recursive: true }); const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }), p = await c.newPage(); p.on('pageerror', (e) => console.log(name, 'ERR', e.message));
  await p.route('**/models/hero.glb*', (r) => r.fulfill({ body: readFileSync(g), contentType: 'model/gltf-binary' })); await p.addInitScript(() => { let s = 7; Math.random = () => ((s = (s * 48271) % 2147483647) / 2147483647); });
  await p.goto(`${process.env.URL ?? 'http://127.0.0.1:5292/'}?mute&manual&step=free&mood=${mood}&at=${AT}&cam=${CAM}`); await p.waitForFunction('window.__p', null, { timeout: 40000 }); await p.addStyleTag({ content: '*{transition:none!important} canvas~*,#ui,#top,#hint,#talk,#ear,#leaf,#meter,#title,#end,.pad{visibility:hidden!important}' });
  await p.evaluate(([AT, STAND]) => {
    const P = window.__p, H = P.hero, [X, Z] = AT.split(',').map(Number), DT = 1 / 30, ss = (a, z, v) => { const k = Math.min(1, Math.max(0, (v - a) / (z - a))); return k * k * (3 - 2 * k); };
    for (const a of [P.cat, P.wl, P.pn]) a.rig.root.visible = false; const hide = new Set(P.scene.children.filter((o) => /^bow\d/.test(o.name) || (o.position.y > 4 && !o.isLight))); for (const o of hide) o.visible = false; let look = 'soft', i = -90; Object.defineProperty(H.rig, 'look', { get: () => look, set() {} });
    window.tick = () => {
      const s = i / 30, up = STAND ? 0 : ss(0.7, 1.5, s) - 0.35 * ss(3.4, 4.1, s);                    // 0.7 秒開始抬頭，傘開了以後慢慢看回來一點
      look = STAND || (s < 0.9 ? 'soft' : s < 3.3 ? 'smile' : 'happy'); if (!STAND && s > 1.9 && !window.held) { window.held = true; dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' })); } P.windU.uGust.value.x = -99;
      H.p.x = X; H.p.z = Z; H.v.x = H.v.z = 0; P.cat.p.set(X - 6, 0, 0); if (H.rig.blink < 0.2) H.rig.blink = 3;
      window.yaw0 ??= 0.10; H.yaw = window.yaw0 + (window.yawFix ?? 0); const hr = H.rig.n.head.rotation, k = 1 - Math.exp(-DT * 14); hr.x = -0.36 * up / (1 - k);
      P.frame(DT); window.yawFix = (window.yawFix ?? 0) + (window.yaw0 - H.yaw) * 0.5; i++;
    };
    for (let q = 0; q < 90; q++) window.tick();
  }, [AT, process.env.STAND ?? '']);
  const cdp = await c.newCDPSession(p); for (let f = 0; f < N; f++) { await p.evaluate(() => window.tick()); if (still && !still.includes(f)) continue; const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94 }); writeFileSync(`${dir}/${String(f).padStart(4, '0')}.jpg`, Buffer.from(data, 'base64')); }
  console.log('OK', mood, name, await p.evaluate(() => ({ open: +window.__p.open.toFixed(2), yaw: +window.__p.hero.yaw.toFixed(2), look: window.__p.hero.rig.look }))); await c.close();
}
await b.close();
