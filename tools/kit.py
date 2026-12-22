# 角色共用工具：貼在臉上的眼睛和嘴巴、髮束／毛束、會彎的線（12/22 Steve：「所有角色都要再更用心和細緻」）
from common import *
def surf(f, lo, hi, cell, col): g = Geo(); g.add(nets(f, lo, hi, cell), col); return g
def flat(o): o['flat'] = 1; o['noao'] = 1; return o
def crv(pts, n=16):
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); m = len(P) - 3; O = []
    for i in range(n):
        u = i / (n - 1) * m; k = min(int(u), m - 1); t = u - k; a, b, c, d = P[k:k + 4]; O.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(O)
def fr(N): x = np.cross(-N, [0, 0, 1.]); x /= np.linalg.norm(x); return np.stack([x, -N, np.cross(x, -N)], 1)
def line(g, pts, th, col, n=6, ta=.25):
    m = len(pts); g.add(tube(pts, [th * (ta + (1 - ta) * math.sin(math.pi * (i + .3) / (m - .4)) ** .7) for i in range(m)], n), col)
def strand(g, pts, W, c, T=.42, seed=0, dark=0., ring=.42, tip=.30, A=None, B=None, H=None, K=14, blunt=0., root=.70):
    """一撮頭髮或毛：扁扁的、中間寬、尾端尖，畫上一絲一絲的深淺。c 是頭（身體）的中心，用來決定哪一面朝外"""
    pts = np.array(pts, float); n = len(pts); tan = np.gradient(pts, axis=0); tan /= np.linalg.norm(tan, axis=1)[:, None]; V = []; C = []; rs = np.random.default_rng(seed); ph = rs.uniform(0, 6); tone = rs.uniform(.86, 1.12); ring = ring and ring + rs.uniform(-.07, .07)
    for i in range(n):
        u = i / (n - 1); N = (pts[i] - c) * [1, 1, .55]; N = N - tan[i] * (N @ tan[i]); N /= np.linalg.norm(N); S = np.cross(tan[i], N); q_ = max(0, (u - tip) / (1 - tip)); w = W * min(1, .45 + 1.5 * u) * ((1 - blunt) * (1 - q_ ** 2.3) ** .75 + blunt * (1 - .45 * q_) * (1 - q_ ** 7) ** .5) + .0006
        for k in range(K):
            a = 2 * math.pi * k / K; x, y = math.cos(a), math.sin(a); V.append(pts[i] + S * x * w + N * (y * w * T * (1.0 if y > 0 else .55)))
            st = .5 + .5 * math.sin(x * 9 + ph + u * 2.0); q = A * (1 - st * .55) + B * st * .55; q = q * (root + (1.12 - root) * min(1, u * 1.5)) * (1 - dark) * tone
            if ring > 0: hz = math.exp(-((u - ring) / .13) ** 2) * (.18 + .42 * st) * max(0, y) * (1 - dark); q = q * (1 - hz) + H * hz
            C.append(q * (.62 + .38 * (.5 + .5 * y)))
    F = [(i * K + k, i * K + (k + 1) % K, (i + 1) * K + (k + 1) % K, (i + 1) * K + k) for i in range(n - 1) for k in range(K)] + [tuple(range(K))[::-1], tuple((n - 1) * K + k for k in range(K))]
    a, b, d = (np.array(V[j]) for j in F[0][:3]); F = F if np.cross(b - a, d - a) @ (a - pts[0]) > 0 else [tuple(reversed(q)) for q in F]; g.add((np.array(V), F), np.array(C))
def clump(g, pts, W, T, c, A, B, H, root=.45, tip=.70, K=22, n=26, seed=0, sq=.86, end=0.):
    """一大塊圓滾滾的頭髮（像黏土捏的花瓣）：頭細、中間胖、尾巴收圓。W 半寬、T 半厚、c 決定哪面朝外；A 邊緣暗、B 主色、H 亮帶"""
    pts = crv(pts, n); tan = np.gradient(pts, axis=0); tan /= np.linalg.norm(tan, axis=1)[:, None]; u = np.linspace(0, 1, n); u = 1 - (1 - u) ** 1.35; pts = np.stack([np.interp(u, np.linspace(0, 1, n), pts[:, i]) for i in range(3)], 1); tan = np.stack([np.interp(u, np.linspace(0, 1, n), tan[:, i]) for i in range(3)], 1); rs = np.random.default_rng(seed); tone = rs.uniform(.95, 1.05); V, C = [], []
    for i in range(n):
        N = (pts[i] - c) * [1, 1, .55]; N = N - tan[i] * (N @ tan[i]); N /= np.linalg.norm(N); S = np.cross(tan[i], N); w = root + (1 - root) * sstep(0, .55, u[i]); q = max(0, (u[i] - tip) / (1 - tip)); w *= max(.02, (1 - q ** 2.2)) ** .5 * (1 - end * q)
        for k in range(K): a = 2 * math.pi * k / K; x, y = math.cos(a), math.sin(a); x, y = np.sign(x) * abs(x) ** sq, np.sign(y) * abs(y) ** sq; V.append(pts[i] + S * x * W * w + N * y * T * w * (1. if y > 0 else .6)); f = max(0, y); col = mix(A, B, sstep(.02, .75, f)); col = mix(col, H, .55 * math.exp(-((u[i] - .42) / .20) ** 2) * f ** 3); C.append(col * tone)
    F = [(i * K + k, i * K + (k + 1) % K, (i + 1) * K + (k + 1) % K, (i + 1) * K + k) for i in range(n - 1) for k in range(K)] + [tuple(range(K))[::-1], tuple((n - 1) * K + k for k in range(K))]
    a, b, d = (np.array(V[j]) for j in F[0][:3]); F = F if np.cross(b - a, d - a) @ (a - pts[0]) > 0 else [tuple(reversed(q)) for q in F]; g.add((np.array(V), F), np.array(C))
def fluff(g, f, V, n, flow, colf, L=.045, W=.007, seed=0, keep=None, lift=.25, K=4, m=5):
    """順著毛流長出細細的毛：V 是表面的點，flow(點) 是毛的方向。顏色照花紋、光影借用底下的身體，所以只在輪廓邊緣看得出蓬鬆（自己有陰影會變松果）"""
    rg = np.random.default_rng(seed); V = np.asarray(V); V = V[keep(V)] if keep else V; P = V[rg.permutation(len(V))[:n]]; e = .004; N = np.stack([f(P + np.eye(3)[i] * e) - f(P - np.eye(3)[i] * e) for i in range(3)], 1); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; g.N = getattr(g, 'N', None) or []; one = np.ones(3)
    for i, (p, nn) in enumerate(zip(P, N)):
        d = np.array(flow(p), float) + rg.uniform(-.22, .22, 3); d = d - nn * (d @ nn); q = np.linalg.norm(d)
        if q < .15: continue
        d /= q; l = L * rg.uniform(.7, 1.25); t = Geo(); strand(t, crv([p - nn * .003, p + d * l * .35 + nn * l * .06, p + d * l * .70 + nn * l * lift * .55, p + d * l + nn * l * lift], m), W * rg.uniform(.8, 1.2), p - nn * .2, .40, seed * 1000 + i, 0, 0, .10, one * .5, one * .5, one * .5, K, .0, .95)
        v = t.V[0]; u = np.repeat(np.linspace(0, 1, m), K); g.add((v, t.F), np.clip(colf(v) * ((.97 + .13 * u) * rg.uniform(.95, 1.05))[:, None], 0, 1)); g.N.append(np.broadcast_to(nn, (len(v), 3)).copy())
def fur(name, g, pv, par): o = obj(name, g, pv, par, 180, paint=.0); o['noao'] = 1; o['aomin'] = .90; return o
def puffs(items, lo, hi, cell, A, B, H, k=.014, sw=.0020, seed=0):
    """蓬鬆的捲髮：一團一團疊在一起，每一團有自己的髮流。items：[(中心, 半徑)…]"""
    Cn = np.array([c for c, _ in items], float); Rn = np.array([np.broadcast_to(np.asarray(q, float), 3) for _, q in items]); rg = np.random.default_rng(seed); X = rg.normal(size=(len(items), 3)); X /= np.linalg.norm(X, axis=1)[:, None]; Y = np.cross(X, rg.normal(size=(len(items), 3))); Y /= np.linalg.norm(Y, axis=1)[:, None]
    def near(P):
        O = []
        for a in range(0, len(P), 20000):                                                                          # 分段算，省記憶體
            p = P[a:a + 20000]; d = np.linalg.norm((p[:, None] - Cn[None]) / Rn[None], axis=2); j = np.argsort(d, 1)[:, :2]; n = np.arange(len(p)); q = p - Cn[j[:, 0]]; O.append(np.stack([d[n, j[:, 0]], d[n, j[:, 1]], np.sin((q * X[j[:, 0]]).sum(1) * 165 + 2.6 * np.sin((q * Y[j[:, 0]]).sum(1) * 55)), q[:, 2] / Rn[j[:, 0], 2]], 1))
        return np.concatenate(O)
    f = disp(uni(k, *[ell(c, q) for c, q in items]), lambda P: sw * near(P)[:, 2])
    def col(P): d0, d1, w, up = near(P).T; c = sstep(0, .26, d1 - d0); t = .5 - .5 * w; return mix(mix(A, B, c * (.62 + .38 * t)), H, .55 * t * c * sstep(-.3, .9, up))
    return surf(f, lo, hi, cell, col)
class Face:
    """f：臉的形狀；c：中心；t0–t1：從中心往外找表面的範圍；R：大約半徑；k：五官一層一層往外疊的間距"""
    def __init__(s, f, c, t0, t1, R, k=1.): s.f, s.c, s.t0, s.t1, s.deg, s.k = f, np.array(c, float), t0, t1, 180 / math.pi / R, k
    def onv(s, yaw, pitch, out=0.):
        y, p = np.radians(np.asarray(yaw, float)), np.radians(np.asarray(pitch, float)); y, p = np.broadcast_arrays(y, p); D = np.stack([np.sin(y) * np.cos(p), -np.cos(y) * np.cos(p), np.sin(p)], -1).reshape(-1, 3); t = np.linspace(s.t0, s.t1, 220)
        v = s.f((s.c + D[:, None] * t[None, :, None]).reshape(-1, 3)).reshape(len(D), -1) < 0; k = v.shape[1] - 1 - np.argmax(v[:, ::-1], 1); return s.c + D * (t[k] + np.broadcast_to(np.asarray(out) * s.k, len(D)).ravel())[:, None]
    def on(s, yaw, pitch, out=0.): return s.onv([yaw], [pitch], out)[0]
    def nrm(s, p, e=.004): g = np.array([s.f(np.array([p + np.eye(3)[i] * e, p - np.eye(3)[i] * e])) @ [1, -1] for i in range(3)]); return g / np.linalg.norm(g)
    def brow(s, g, sd, yaw, pitch, w, rise, th, col, out=.0044): a = np.linspace(-1, 1, 17); line(g, s.onv(sd * (yaw + w * a), pitch + rise * (1 - (a + .15) ** 2), out), th, col, 8, ta=.22)
    def lid(s, g, sd, yaw, pitch, w, rise, th, col, out=.0040): a = np.linspace(-1, 1, 17); line(g, s.onv(sd * (yaw + w * a), pitch + rise * (1 - a * a), out), th, col, ta=.35)
    def hatch(s, g, sd, yaw, pitch, col='#e8604a', n=3, L=3.4, th=.0030, gap=3.2):
        for i in range(n): a = np.linspace(-1, 1, 7); x = sd * yaw + (i - (n - 1) / 2) * gap; line(g, s.onv(x + a * L * .42, pitch + a * L, .0018), th, col, 6, ta=.3)
    def arc(s, g, W, top, th, col, pc=0, cy=0, n=17, out=.0034, ta=.35): a = np.linspace(-1, 1, n); line(g, s.onv(cy + a * W, pc + top(a), out), th, col, 6, ta=ta)
    def eye(s, g, sd, cy, cp, w, h, ir, light='#c27a40', dark='#4a2616', lash=True, rim=0., pup=(.50, .60), crease=True, hl=1., lw=1., iy=-.015, lo=.90, ia=1.12, ix_=.07):
        """眼睛直接貼在臉的曲面上（不是凸出來的球）：眼白、虹膜、瞳孔、反光、上眼皮的影子、睫毛"""
        cy = sd * cy; top = lambda x: h * (1 - np.abs(x / w * .985) ** 2.5) ** .55 + .10 * h * (x * sd / w); bot = lambda x: -h * lo * (1 - np.abs(x / w * .985) ** 2.2) ** .60 + .10 * h * (x * sd / w)
        def at(x, z, o): return s.onv(cy + np.asarray(x) * s.deg, cp + np.asarray(z) * s.deg, o)
        def disc(cx, cz, rx, rz, o, col, nr=6, na=28, clip=True):
            R, A = np.meshgrid(np.linspace(0, 1, nr + 1)[1:], np.linspace(0, 2 * math.pi, na, endpoint=False), indexing='ij'); x = np.r_[cx, (cx + R * np.cos(A) * rx).ravel()]; z = np.r_[cz, (cz + R * np.sin(A) * rz).ravel()]; q = (z - cz) / rz; rr = np.hypot((x - cx) / rx, q)
            if clip: x = np.clip(x, -w * .98, w * .98); z = np.clip(z, bot(x) + .0008, top(x) - .0008)
            F = [(0, 1 + k, 1 + (k + 1) % na) for k in range(na)] + [(1 + i * na + k, 1 + (i + 1) * na + k, 1 + (i + 1) * na + (k + 1) % na, 1 + i * na + (k + 1) % na) for i in range(nr - 1) for k in range(na)]
            g.add((at(x, z, o), F), col(q, rr) if callable(col) else np.broadcast_to(lin(col), (len(x), 3)))
        X, V = np.meshgrid(np.linspace(-w, w, 25), np.linspace(0, 1, 11), indexing='ij'); Z = bot(X) + (top(X) - bot(X)) * V; m = 11
        if rim: a = np.linspace(0, 2 * math.pi, 48, endpoint=False); ra = np.linspace(0, 1, 8)[1:]; q = 1 + 2.2 * rim / w; xr = np.clip(np.cos(a), -1, 1) * w; zr = np.where(np.sin(a) >= 0, top(xr) * np.abs(np.sin(a)) ** .35, bot(xr) * np.abs(np.sin(a)) ** .35); xx = np.r_[0, (ra[:, None] * xr * q).ravel()]; zz = np.r_[0, (ra[:, None] * zr * q).ravel()]; g.add((at(xx, zz, .0026), [(0, 1 + k, 1 + (k + 1) % 48) for k in range(48)] + [(1 + i * 48 + k, 1 + (i + 1) * 48 + k, 1 + (i + 1) * 48 + (k + 1) % 48, 1 + i * 48 + (k + 1) % 48) for i in range(6) for k in range(48)]), '#3a1d10')      # 深色眼眶：墊在眼白後面一整片，不會斷線
        g.add((at(X.ravel(), Z.ravel(), .0034), [(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1) for i in range(24) for j in range(10)]), mix(lin('#fffaf3'), lin('#cdb9b4'), sstep(.70, 1., V.ravel()) * .8))
        ix, iz, e = -sd * ix_ * w, iy * h, ir / .0242
        disc(ix, iz, ir * .96, ir * ia, .0044, lambda q, rr: mix(mix(lin(light), lin(dark), sstep(-.85, .45, q)), lin('#24110c'), np.maximum(sstep(.80, .98, rr) * .92, sstep(.62, .95, q) * .8)))
        disc(ix, iz + .0010 * e, ir * pup[0], ir * pup[1], .0053, '#190b08', 3, 20); disc(ix - .0076 * e, iz + .0098 * e, .0078 * e * hl, .0092 * e * hl, .0062, '#ffffff', 3, 18, False); disc(ix + .0088 * e, iz - .0112 * e, .0036 * e * hl, .0042 * e * hl, .0062, '#ffeeda', 2, 12, False)
        a = np.linspace(-1, 1, 21); x = a * w * 1.02 * sd; zt = top(np.clip(x, -w, w)); q = w / .030
        if rim: g.add(tube(at(x, zt + .0004, .0054), [q * (.0008 + .0030 * sstep(-1., .3, t)) for t in a], 8), '#3a1d10')
        else: g.add(tube(at(x, zt + .0008, .0054), [q * lw * (.0012 + .0046 * sstep(-1., .55, t) * (1 - .35 * sstep(.8, 1., t))) for t in a], 8), '#3a2016')      # 上睫毛：內細外粗
        if lash:
            for x0, L, up in ((.97, .0085 * q, .30),): b = np.array([x0 * w * sd, float(top(np.array(x0 * w * sd * .98))) + .001]); d = b + [sd * L, L * up]; c = (b + d) / 2 - [0, .0014]; g.add(tube(at([b[0], c[0], d[0]], [b[1], c[1], d[1]], [.0056, .0060, .0050]), [.0036 * q * lw, .0024 * q * lw, .0005], 6), '#2a1510')
        if crease: x = np.linspace(-.72, .80, 11) * w * sd; line(g, at(x, bot(x) - .0006, .0036), .0013, '#b06a50'); x = np.linspace(-.70, .92, 11) * w * sd; line(g, at(x, top(x) + .0092 * q, .0026), .0014, '#c98a6c')
    def mouth(s, g, W, top, bot, teeth=True, pc=-33, cy=0, fang=0, line_col='#8a3a30', tz=1., tong=(.66, .52), deep='#8a2f2b', pink='#f08a7c'):
        """張開的嘴：上緣、下緣是角度的函式。teeth 上排牙；fang 一顆小虎牙（在哪一邊）"""
        nu, nv = 30, 18; U, Vv = np.meshgrid(np.linspace(-1, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing='ij'); a, b = top(U), bot(U); pit = pc + a + (b - a) * Vv; q = np.broadcast_to(lin(deep), (U.size, 3)).copy(); dz = (pc + a - pit).ravel(); u, v = U.ravel(), Vv.ravel()
        q = mix(q, lin(pink), sstep(.10, -.10, (u / tong[0]) ** 2 + ((v - 1.05) / tong[1]) ** 2 - 1))
        if teeth: q = mix(q, lin('#fff9f0'), sstep(3.4 * tz, 2.7 * tz, dz) * sstep(.90, .82, np.abs(u)))
        if fang: q = mix(q, lin('#fff9f0'), sstep(.0, -.25, np.abs(u - .45 * fang) / .16 + v / .34 - 1))
        m = nv + 1; g.add((s.onv(cy + (U * W).ravel(), pit.ravel(), .0042), [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(nu) for j in range(nv)]), q)
        t = np.linspace(-1, 1, 21); line(g, s.onv(cy + t * W * 1.05, pc + top(t), .0052), .0032, line_col); line(g, s.onv(cy + t * W, pc + bot(t), .0046), .0024, '#c06a54')
