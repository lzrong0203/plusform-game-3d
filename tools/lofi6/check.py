# 檢查第六集錄好的一段：python3 tools/lofi6/check.py <a.mp4> <原圖資料夾> <格數>     preview.sh 會自己跑
# 查：格數、尺寸、色彩標記、沒有聲音軌；停格；頭尾接點（用原圖，跟同一個拍子位置的相鄰兩格比）；亮度一秒內忽亮忽暗幾次（整張、分成 8×5 塊都查）
import json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
f, d, N = sys.argv[1], sys.argv[2], int(sys.argv[3]); e = []
p = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-show_streams', '-of', 'json', f], capture_output=True, text=True).stdout)['streams']; v = p[0]
if len(p) != 1: e.append('有多餘的軌')
if (v['width'], v['height'], v['r_frame_rate']) != (1920, 1080, '30/1'): e.append('尺寸或格率不對')
if v.get('color_space') != 'bt709' or v.get('color_range') != 'tv': e.append('色彩標記不對')
if int(v['nb_read_packets']) != N: e.append(f"格數 {v['nb_read_packets']}")
import os
fs = sorted(os.listdir(d)); load = lambda n: np.asarray(Image.open(f'{d}/{n}').convert('RGB').resize((480, 270), Image.BOX))
with ThreadPoolExecutor(4) as ex: A = np.stack(list(ex.map(load, fs)))      # 存成 8 位元，1,920 格約 750 MB；算的時候一格一格來
D = np.array([np.abs(A[(i + 1) % N].astype(np.float32) - A[i]).mean() for i in range(N)])      # D[N-1]＝最後一格接回第一格
same = D[14:N - 1:15]; ctl = np.abs(A[N - 6].astype(np.float32) - A[0]).mean()                  # 每一拍最後一格接下一拍第一格
if D.min() < 0.02: e.append(f'停格 第 {D.argmin()} 格')
if D[-1] > same.max() * 1.15: e.append('頭尾接不起來')
if D.max() > np.median(D) * 4: e.append(f'跳動 第 {D.argmax()} 格')
lum = lambda a: ((a.astype(np.float32) / 255) ** 2.2) @ np.array([.2126, .7152, .0722], np.float32)       # 相對亮度
def swings(x, th):                                                           # 任何一秒內，亮度轉向（變亮或變暗超過 th）幾次；頭尾接起來看
    y = np.concatenate([x, x[:30]]); t = []; way = 0; lo = hi = y[0]
    for i, q in enumerate(y):
        lo, hi = min(lo, q), max(hi, q)
        if way <= 0 and q - lo > th: t.append(i); way, hi = 1, q
        elif way >= 0 and hi - q > th: t.append(i); way, lo = -1, q
        if way == 1: lo = hi
        if way == -1: hi = lo
    return max((sum(s <= w < s + 30 for w in t) for s in t), default=0)
B = np.stack([lum(A[i]).reshape(5, 54, 8, 60).mean((1, 3)).reshape(40) for i in range(N)]); g = B.mean(1)
whole = swings(g, 0.03 * g.mean()); tile = [swings(B[:, i], 0.10) for i in range(40)]   # 整張抓平均亮度的 3%；分塊抓 10%（閃光的常用門檻，一亮一暗算兩次）
if whole > 3: e.append(f'整體亮度一秒變 {whole} 次')
if max(tile) > 6: e.append(f'有一塊一秒明暗 {max(tile)} 次')
print(f"{'不過' if e else '過'} {f.split('/')[-1]} 格數 {N}；相鄰格差 中位 {np.median(D):.2f}（{D.min():.2f}–{D.max():.2f}）；頭尾 {D[-1]:.2f}、平常同一個拍子位置 {same.min():.2f}–{same.max():.2f}、故意少 5 格 {ctl:.2f}；整體亮度 {g.min():.4f}–{g.max():.4f}，一秒最多變 {whole} 次；分塊最大起伏 {np.ptp(B, 0).max():.3f}，一秒最多明暗 {max(tile)} 次", '；'.join(e))
sys.exit(bool(e))
