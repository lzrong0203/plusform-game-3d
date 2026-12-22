"""Codex 畫的素材 → 遊戲貼圖：去洋紅底、切格、補邊、做無縫地面。"""
import numpy as np, os
from PIL import Image, ImageFilter
R = os.path.join(os.path.dirname(__file__), '..', 'art_raw'); O = os.path.join(os.path.dirname(__file__), '..', 'public', 'tex'); os.makedirs(O, exist_ok=True)
def load(n): return np.asarray(Image.open(f'{R}/{n}.png').convert('RGB')).astype(np.float32)
def key(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = np.minimum(r, b) - g; al = 1 - np.clip((m - 45) / 110, 0, 1); lim = g + 28; k = m > 0
    r2 = np.where(k, np.minimum(r, np.maximum(lim, r - m)), r); b2 = np.where(k, np.minimum(b, np.maximum(g * .9, b - m)), b); return np.dstack([r2, g, b2, al * 255])
def bleed(im, n=24):
    a = im.copy(); mask = a[..., 3] > 128
    for _ in range(n):
        s = np.zeros_like(a[..., :3]); c = np.zeros(mask.shape)
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)): m = np.roll(mask, (dy, dx), (0, 1)); s += np.roll(a[..., :3], (dy, dx), (0, 1)) * m[..., None]; c += m
        f = (~mask) & (c > 0); a[f, :3] = s[f] / c[f][:, None]; mask = mask | f
    a[~mask, :3] = im[im[..., 3] > 128][:, :3].mean(0); return a
def save(a, n, q=86): im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); im.save(f'{O}/{n}.webp', quality=q, method=6, exact=True); print(n, im.size, os.path.getsize(f'{O}/{n}.webp') // 1024, 'KB')
def cells(n, cols, rows, cw, ch, base=True):
    """每格裁到內容、等比縮到格子裡，底部置中（base）"""
    a = key(load(n)); H, W = a.shape[:2]; out = np.zeros((rows * ch, cols * cw, 4), np.float32)
    for r in range(rows):
        for c in range(cols):
            q = a[r * H // rows:(r + 1) * H // rows, c * W // cols:(c + 1) * W // cols]; ys, xs = np.nonzero(q[..., 3] > 100); q = q[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            pad = 6; k = min((cw - 2 * pad) / q.shape[1], (ch - pad - 2) / q.shape[0]); im = Image.fromarray(np.clip(bleed(q, 6), 0, 255).astype(np.uint8)).resize((max(1, int(q.shape[1] * k)), max(1, int(q.shape[0] * k))), Image.LANCZOS); d = np.asarray(im).astype(np.float32)
            y0 = r * ch + (ch - d.shape[0] - 1 if base else (ch - d.shape[0]) // 2); x0 = c * cw + (cw - d.shape[1]) // 2; out[y0:y0 + d.shape[0], x0:x0 + d.shape[1]] = d; print(n, r, c, 'aspect', round(q.shape[1] / q.shape[0], 3), 'size', d.shape[1], d.shape[0])
    return out
def seamless(a, size):
    im = np.asarray(Image.fromarray(a.astype(np.uint8)).resize((size + size // 6,) * 2, Image.LANCZOS)).astype(np.float32); f = size // 6; t = np.linspace(0, 1, f); t = t * t * (3 - 2 * t)
    im[:, :f] = im[:, :f] * t[None, :, None] + im[:, size:size + f] * (1 - t[None, :, None]); im = im[:, :size]; im[:f] = im[:f] * t[:, None, None] + im[size:size + f] * (1 - t[:, None, None]); im = im[:size]
    low = np.asarray(Image.fromarray(np.clip(np.tile(im, (3, 3, 1)), 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(size / 7))).astype(np.float32)[size:2 * size, size:2 * size]; return im - (low - low.mean((0, 1))) * .8   # 去掉大塊明暗，重複鋪時看不出來
save(bleed(np.concatenate([cells('grass', 3, 2, 256, 256), cells('rice', 3, 2, 256, 256)], 1)), 'blades')
save(bleed(cells('leaves', 3, 2, 256, 256, False)), 'leaves')
save(bleed(cells('plants', 3, 2, 384, 384)), 'plants')
save(bleed(cells('bamboo', 3, 2, 384, 384)), 'bamboo')
s = load('shop'); save(np.dstack([s[232:704, 62:1468], np.full((472, 1406), 255.)]), 'shop_wall', 88); save(s[52:212, 140:1396], 'shop_roof', 88); save(s[236:300, 494:1044], 'awning', 88)
bits = key(s[748:1000]); xs = [0, 226, 400, 612, 836, 1000, 1178, 1312, 1536]; out = np.zeros((256, 256 * 8, 4), np.float32)
for i in range(8):
    q = bits[:, xs[i]:xs[i + 1]]; yy, xx = np.nonzero(q[..., 3] > 100); q = q[yy.min():yy.max() + 1, xx.min():xx.max() + 1]; k = min(244 / q.shape[1], 250 / q.shape[0]); d = np.asarray(Image.fromarray(np.clip(bleed(q, 6), 0, 255).astype(np.uint8)).resize((int(q.shape[1] * k), int(q.shape[0] * k)), Image.LANCZOS)); out[256 - d.shape[0]:, i * 256 + (256 - d.shape[1]) // 2:i * 256 + (256 - d.shape[1]) // 2 + d.shape[1]] = d; print('bit', i, round(q.shape[1] / q.shape[0], 3))
save(bleed(out), 'bits')
h = load('house'); save(h[392:848, 58:1476], 'house_wall', 88); save(h[208:372, 120:1412], 'house_roof', 88)
save(s[330:560, 1330:1462], 'brick', 88); save(h[400:560, 300:470], 'plaster', 88)
save(seamless(load('ground'), 768), 'ground', 84); save(seamless(load('road'), 768), 'road', 84); save(load('sky'), 'sky', 86)
k = key(load('hills')); save(bleed(k[430:], 10), 'hills', 86)
