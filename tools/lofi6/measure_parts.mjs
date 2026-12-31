// 量正式版每一段的動作（不存圖）：node tools/lofi6/measure_parts.mjs [A1,A2,…]     腳有沒有踩在拍子上、手有沒有碰到該碰的、貓有沒有陷進喇叭、風吹仔有沒有飛出畫面
import { chromium } from 'playwright'; import { launchQuiet } from '../quiet.mjs';
const parts = (process.argv[2] ?? 'A1,A2,A3,A4,A5,A6,A7,B1,B2').split(','), mm = (v) => (v * 1000).toFixed(0), b = await launchQuiet(chromium, { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }); let bad = 0;
const one = async (part) => {
  const c = await b.newContext({ viewport: { width: 480, height: 270 } }), p = await c.newPage(); p.on('pageerror', (e) => { bad++; console.log('ERR', part, e.message); }); p.on('console', (q) => { if (q.type() === 'error') { bad++; console.log(part, q.text().slice(0, 300)); } });
  await p.goto(`${process.env.URL ?? 'http://127.0.0.1:5291/'}?mute&manual&step=free&friend&friend2&friend3&at=-9,-1&mood=rain`); await p.waitForFunction('window.__p', null, { timeout: 60000 });
  const r = await p.evaluate(async (part) => { const s = await import('/tools/lofi6/scene.ts'); s.setup([-9.78, 1.62, 4.7, -10.08, 1.3, -3], 32, 0.25, part); const o = []; s.tick(0, true); for (let f = 0; f < 1920; f++) if ([0, 4, 7, 11].includes(f % 15)) { s.tick(f, false); o.push({ f, ...s.measure() }); } return o; }, part); await c.close();
  const out = [], say = (ok, t) => { bad += !ok; out.push((ok ? '' : '✗ ') + t); }, on = r.filter((q) => q.f % 15 === 0), lo = (v) => Math.min(...v), hi = (v) => Math.max(...v), at = (v) => r[v.indexOf(hi(v))].f;
  for (const k of ['旺來仔', '土豆仔', '蓮霧仔', '女孩左腳', '女孩右腳']) { const v = on.map((q) => q[k]), up = hi(r.map((q) => q[k])); say(hi(v) < 0.02 && lo(v) > -0.035, `${k} 正拍離地 ${mm(lo(v))}～${mm(hi(v))}、最高 ${mm(up)}`); }
  for (const k of ['gapR', 'gapL']) { const v = r.map((q) => q[k]); say(lo(v) > -0.005 && hi(v) < 0.007, `阿伯${k === 'gapR' ? '右' : '左'}手離檯面 ${mm(lo(v))}～${mm(hi(v))}`); }
  const cl = on.filter((q) => q.f % 30 === 15 && q.安靜 < 0.01), g = cl.filter((q) => q.阿嬤舉手 < 0.001).map((q) => q.阿嬤兩手), h = cl.filter((q) => q.拍手 > 0.999).map((q) => q.女孩兩手); say(hi(g) < 0.005 && lo(g) > -0.02, `阿嬤拍手 ${mm(lo(g))}～${mm(hi(g))}`); say(hi(h) < 0.010 && lo(h) > -0.03, `女孩拍手 ${mm(lo(h))}～${mm(hi(h))}（${h.length} 次）`);
  const cat = r.map((q) => q.貓離喇叭); say(lo(cat) > -0.036 && hi(cat) < 0.03, `貓離喇叭 ${mm(lo(cat))}～${mm(hi(cat))}（第 ${at(cat)} 格最高）`); const kx = r.map((q) => q.風吹仔左右), ky = r.map((q) => q.風吹仔上下); say(hi(kx) < 0.93 && hi(ky) < 0.88, `風吹仔最靠邊 ${hi(kx).toFixed(2)}（第 ${at(kx)} 格）、最高 ${hi(ky).toFixed(2)}`);
  console.log(`== ${part}\n  ` + out.join('\n  '));
};
for (let i = 0; i < parts.length; i += 3) await Promise.all(parts.slice(i, i + 3).map(one)); await b.close(); console.log(bad ? `${bad} 項不過` : '全部通過（單位：公釐）'); process.exit(bad ? 1 : 0);
