// 各版主角、同一個鏡頭：node tools/versions.mjs <輸出資料夾> <pose|turn> <模型.glb…>   ONE=1 只拍一格；把遊戲要的 hero.glb 換成指定的版本，打光和場景都是現在的
import { chromium } from 'playwright'; import { launchQuiet } from '../../tools/play/quiet.mjs'; import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'; import { basename } from 'node:path';
const [out, mode, ...glbs] = process.argv.slice(2), b = await launchQuiet(chromium, { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), one = !!process.env.ONE, N = one ? 1 : mode === 'turn' ? 180 : 120;
for (const g of glbs) {
  const name = basename(g, '.glb'), dir = `${out}/${mode}_${name}`; mkdirSync(dir, { recursive: true }); const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }), p = await c.newPage(); p.on('pageerror', (e) => console.log(name, 'ERR', e.message));
  await p.route('**/models/hero.glb*', (r) => r.fulfill({ body: readFileSync(g), contentType: 'model/gltf-binary' })); await p.addInitScript(() => { let s = 7; Math.random = () => ((s = (s * 48271) % 2147483647) / 2147483647); });
  await p.goto(`${process.env.URL ?? 'http://127.0.0.1:5291/'}?mute&manual&step=free&at=1,3&cam=1.0,1.0,6.35,1.0,0.80,3.0`); await p.waitForFunction('window.__p', null, { timeout: 40000 }); await p.addStyleTag({ content: '*{transition:none!important} canvas~*,#ui,#top,#hint,#talk,#ear,#meter,#title,#end,.pad{visibility:hidden!important}' });
  await p.evaluate((turn) => { const P = window.__p; for (const a of [P.cat, P.wl, P.pn]) a.rig.root.visible = false; P.fx.leaves.visible = false; P.hero.yaw = 0.12; P.input.umb = false; window.keep = () => { P.hero.p.x = 1; P.hero.p.z = 3; P.cat.p.set(-6, 0, 0); P.windU.uGust.value.x < -50 || 0; }; let i = 0;
    if (turn) { let C; P.scene.traverse((o) => { if (!C && o.material?.color) C = o.material.color.clone(); }); P.scene.background = C.set('#dfe6dc'); for (const o of P.scene.children) if (o !== P.hero.rig.root && !o.isLight) o.traverse((q) => { if (q.isMesh || q.isInstancedMesh) q.layers.disableAll(); }); }
    for (let k = 0; k < 90; k++) { keep(); P.windU.uGust.value.x = -99; P.frame(1 / 30); }
    window.tick = () => { keep(); if (turn) { P.windU.uGust.value.x = -99; P.hero.yaw = 0.12 + (i / 180) * Math.PI * 2; } else if (i === 45) P.gust(1.9, 0.9, 0); i++; P.frame(1 / 30); }; }, mode === 'turn');
  const cdp = await c.newCDPSession(p); for (let f = 0; f < N; f++) { await p.evaluate(() => window.tick()); const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94 }); writeFileSync(`${dir}/${String(f).padStart(4, '0')}.jpg`, Buffer.from(data, 'base64')); } console.log('OK', mode, name, N); await c.close();
}
await b.close();
