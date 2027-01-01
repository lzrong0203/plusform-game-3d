// 影片用的整段錄影：一次錄好畫面，聲音照格算好，同時存「有配樂」「沒有配樂」兩份。電腦不出聲。
//   URL=http://127.0.0.1:5314/ node tools/film.mjs <輸出檔名，不含副檔名> <幾秒，0＝玩到結尾> [full|sound] [沒有介面=1]
//   full 畫面＋聲音；sound 只算聲音（不拍照，很快）。SCENE=檔案.mjs 可以換掉自動玩的人（export default (P, i) => {}，在網頁裡跑）；Q=網址參數
import { chromium } from 'playwright'; import { launchQuiet } from './quiet.mjs'; import { installBot } from './bot.mjs'; import { spawn, execFileSync } from 'node:child_process'; import { writeFileSync, readFileSync } from 'node:fs';
const [out, secs = '0', kind = 'full', noui = '0'] = process.argv.slice(2), FPS = 30, MAX = 260, [W, H] = (process.env.SIZE ?? '1920x1080').split('x').map(Number), URL_ = process.env.URL ?? 'http://127.0.0.1:5291/', BGM = process.env.BGM ?? new URL('../public/audio/bgm_village.mp3', import.meta.url).pathname;
const b = await launchQuiet(chromium, { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), p = await c.newPage(); p.on('pageerror', (e) => console.log('網頁錯誤', e.message));
await p.addInitScript(([FPS, MAX]) => {
  let s = 20261222; Math.random = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  // 遊戲的聲音改排進一段離線音軌，時鐘用影片的格數，所以跟畫面一格不差
  window.__f = 0; window.AudioContext = function () { const o = new OfflineAudioContext(2, MAX * 48000, 48000); Object.defineProperty(o, 'currentTime', { get: () => window.__f / FPS }); window.__ac = o; window.__ac0 = window.__f / FPS; o.resume = () => Promise.resolve(); return o; };
  window.Audio = function () { return { play: () => Promise.resolve(), pause() {}, loop: true, volume: 1, muted: false, set src(v) { window.__bgm = window.__f / FPS; } }; };
}, [FPS, MAX]);
await p.goto(`${URL_}?manual${process.env.Q ? '&' + process.env.Q : ''}`); await p.waitForFunction('window.__p', null, { timeout: 60000 }); await p.addStyleTag({ content: '*{transition:none!important}' + (noui === '1' ? '#ui,#menu,#lost{display:none!important}' : '') });
if (process.env.SCENE) { const src = readFileSync(process.env.SCENE, 'utf8').replace('export default', 'window.__scene ='); await p.addScriptTag({ content: src }); await p.evaluate(() => { let i = 0; window.__bot = () => { window.__scene(window.__p, i++); window.__p.frame(1 / 30); return window.__p.step; }; }); } else await p.evaluate(installBot, { mode: 'good', wait: 60 });
let ff = null; if (kind === 'full') ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '30', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p', '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', `${out}_畫面.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
const cdp = await c.newCDPSession(p), marks = []; let n = 0, last = '', endAt = 0; const lim = Number(secs) ? Math.round(Number(secs) * FPS) : MAX * FPS;
for (; n < lim; n++) { const st = await p.evaluate(() => { window.__f++; return window.__bot(true) + (window.__p.S.soar > 0 ? '（飛）' : window.__p.S.air > 0 ? '（撐傘飛）' : ''); }); if (st !== last) marks.push(`${(n / FPS).toFixed(1)}s ${(last = st)}`);
  if (ff) { const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96 }); if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r)); }
  if (!Number(secs)) { if (!endAt && await p.evaluate(() => document.getElementById('end')?.classList.contains('on') || window.__p.step === 'end')) endAt = n + 5 * FPS; if (endAt && n > endAt) break; } }
if (ff) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); }
const bgm = await p.evaluate(() => window.__bgm ?? -1), T = n / FPS, ok = await p.evaluate(() => !!window.__ac);
if (ok) { const parts = await p.evaluate(async (T) => { const a = await window.__ac.startRendering(), L = []; for (let ch = 0; ch < 2; ch++) { const u = new Uint8Array(a.getChannelData(ch).slice(0, Math.round(T * 48000)).buffer); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); L.push(btoa(t)); } return L; }, T);
  parts.forEach((s, i) => writeFileSync(`${out}.${i}.f32`, Buffer.from(s, 'base64'))); const run = (a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]); const IN = ['-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', `${out}.0.f32`, '-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', `${out}.1.f32`];
  run([...IN, '-filter_complex', '[0][1]join=inputs=2:channel_layout=stereo', '-c:a', 'pcm_s24le', `${out}_沒配樂.wav`]);
  if (bgm >= 0) run([...IN, '-stream_loop', '-1', '-i', BGM, '-filter_complex', `[0][1]join=inputs=2:channel_layout=stereo[a];[2]aresample=48000,volume=0.42,adelay=${Math.round(bgm * 1000)}:all=1[m];[a][m]amix=inputs=2:duration=first:normalize=0`, '-c:a', 'pcm_s24le', '-t', String(T), `${out}_有配樂.wav`]);
  if (ff) run(['-i', `${out}_畫面.mp4`, '-i', `${out}_${bgm >= 0 ? '有配樂' : '沒配樂'}.wav`, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', `${out}.mp4`]); }
writeFileSync(`${out}_秒數.txt`, marks.join('\n') + `\n共 ${T.toFixed(1)} 秒，配樂從 ${bgm} 秒開始\n`); console.log(marks.join('\n'), `\n共 ${T.toFixed(1)} 秒`, '配樂', bgm); await b.close();
