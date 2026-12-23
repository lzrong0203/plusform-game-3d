# 檢查錄好的 LoFi 片段：python tools/lofi/check.py <a.mp4> [b.mp4 …]     要有 numpy；每支獨立，可以同時跑好幾份
# 查：格數、尺寸、色彩標記、沒有聲音軌；沒有黑格、停格、跳動；頭尾接得起來；分兩半錄的接縫（第 942→943 格）看不出來
import json, subprocess, sys
import numpy as np
W, H, N = 480, 270, 1885
bad = 0
for f in sys.argv[1:]:
    p = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-of', 'json', f], capture_output=True, text=True).stdout)['streams']
    v = p[0]; e = []
    if len(p) != 1: e.append('有多餘的軌')
    if (v['width'], v['height'], v['r_frame_rate']) != (1920, 1080, '30/1'): e.append('尺寸或格率不對')
    if v.get('color_space') != 'bt709' or v.get('color_range') != 'tv': e.append('色彩標記不對')
    q = subprocess.Popen(['nice', '-n', '10', 'ffmpeg', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H}:flags=area', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE)
    first = prev = None; d = []; lum = []
    while len(b := q.stdout.read(W * H * 3)) == W * H * 3:
        a = np.frombuffer(b, np.uint8).astype(np.int16); lum.append(a.mean())
        if prev is None: first = a
        else: d.append(np.abs(a - prev).mean())
        prev = a
    d = np.array(d); lum = np.array(lum); seam = np.abs(first - prev).mean(); med = np.median(d); mid = d[N // 2 - 1] if len(d) >= N // 2 else 0
    if len(lum) != N: e.append(f'格數 {len(lum)}')
    if d.min() < med * 0.4: e.append(f'疑似停格 第 {d.argmin() + 1} 格')
    if d.max() > med * 2.5: e.append(f'疑似跳動 第 {d.argmax() + 1} 格')
    if seam > d.max() * 1.1: e.append('頭尾差偏大（可能只是壓縮，用 seam.py 拿原圖確認）')
    if np.ptp(lum) > 6: e.append('亮度忽明忽暗')
    bad += bool(e)
    print(f"{'不過' if e else '過'} {f.split('/')[-1]} 格數 {len(lum)} 相鄰格差 中位 {med:.2f}（{d.min():.2f}–{d.max():.2f}）頭尾 {seam:.2f} 兩半接縫 {mid:.2f} 亮度差 {np.ptp(lum):.1f}", '；'.join(e))
sys.exit(bad)
