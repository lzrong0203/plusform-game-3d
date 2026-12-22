"""字型只留遊戲用到的字。改了任何文字都要重跑：npm run fonts（來源字型在 2D 版的 art/fonts/，授權檔在 public/fonts/）"""
import subprocess, sys
from pathlib import Path
R = Path(__file__).resolve().parents[1]; SRC = R.parent / 'plusform-game/art/fonts/jf-openhuninn-2.1.ttf'; chars = set(map(chr, range(0x20, 0x7f))) | set('，。、！？：；「」『』（）…—～▶▼◀▲←→↑↓・％')
for f in [*R.glob('src/**/*.ts'), R / 'index.html']: chars |= set(f.read_text(encoding='utf-8'))
text = ''.join(sorted(c for c in chars if c.isprintable())); (R / 'public/fonts/chars.txt').write_text(text, encoding='utf-8')
subprocess.run([sys.executable, '-m', 'fontTools.subset', str(SRC), f'--text={text}', '--flavor=woff2', f'--output-file={R / "public/fonts/huninn.woff2"}', '--layout-features=*'], check=True); print('字型', len(text), '字', (R / 'public/fonts/huninn.woff2').stat().st_size, 'bytes')
