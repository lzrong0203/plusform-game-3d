import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.ts') ? [`${d}/${e.name}`] : []));
it('畫面上的字都有包進字型（漏了就跑 npm run fonts）', () => { const have = new Set(readFileSync('public/fonts/chars.txt', 'utf8')), miss = new Set(); for (const f of [...walk('src'), 'index.html']) for (const c of readFileSync(f, 'utf8')) if (/[\u3000-\u9fff\uff00-\uffef]/.test(c) && !have.has(c)) miss.add(c); expect([...miss].join('')).toBe(''); });
