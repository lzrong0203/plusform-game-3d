# 頭尾接縫的確認：python tools/lofi/seam.py <原圖資料夾> <a.mp4> …     check.py 說「頭尾差偏大」時用
# 為什麼要這支：影片第 0 格是關鍵格、最後一格不是，壓縮出來的差別會被算成接不起來。原圖先用
#   TAKE=2 FRAMES=0,1,1879,1883,1884 node tools/lofi/shot.mjs <原圖資料夾> still night
# 查兩件事：原圖 1884→0 跟平常相鄰兩格一樣小（1879→0＝故意少 5 格的對照，要明顯變大）；影片的頭尾格真的對到原圖第 0、1884 格
import subprocess, sys
import numpy as np
from PIL import Image
T, bad = sys.argv[1], 0
small = lambda im: np.asarray(im.convert('RGB').resize((960, 540), Image.BOX)).astype(np.float32)
diff = lambda a, b: float(np.abs(a - b).mean())
def frame(f, k):
    s = ['-sseof', '-1'] if k else []      # 最後一格：只解最後一秒，取最後一張
    b = subprocess.run(['nice', 'ffmpeg', '-v', 'error', *s, '-i', f, *([] if k else ['-frames:v', '1']), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    return small(Image.frombytes('RGB', (1920, 1080), b[-1920 * 1080 * 3:]))
for f in sys.argv[2:]:
    n = f.split('/')[-1][:-4]; r = {k: small(Image.open(f'{T}/{n}_{k}.png')) for k in (0, 1, 1879, 1883, 1884)}
    seam, near, ctl = diff(r[1884], r[0]), max(diff(r[0], r[1]), diff(r[1883], r[1884])), diff(r[1879], r[0])
    a, z = frame(f, 0), frame(f, 1); da, dz = {k: diff(a, r[k]) for k in r}, {k: diff(z, r[k]) for k in r}
    ok = seam <= near * 1.1 and ctl > near * 1.1 and min(da, key=da.get) == 0 and min(dz, key=dz.get) == 1884; bad += not ok
    print(f"{'過' if ok else '不過'} {n} 原圖頭尾 {seam:.2f}、平常相鄰 {near:.2f}、故意少 5 格 {ctl:.2f}；影片第一格最像原圖第 {min(da, key=da.get)} 格、最後一格最像第 {min(dz, key=dz.get)} 格")
sys.exit(bad)
