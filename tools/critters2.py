# 旺來仔、土豆仔、風吹仔（圓滾滾版）：照 Codex 的 wanglai/peanut/kite_cute_turn 量的比例。花紋收成幾大塊、臉留一片乾淨的
from kit import *
import critters as old
DK = '#2a1510'
def paths(p, d, up, L, bend, n=8):
    """從 p 往 d 長、慢慢往 up 彎的弧線"""
    P = [np.array(p, float)]; d = np.array(d, float) / np.linalg.norm(d); up = np.array(up, float)
    for i in range(n): d = d + up * bend / n; d /= np.linalg.norm(d); P.append(P[-1] + d * L / n)
    return P
def eyes_set(K, ey, ep, w, h, ir, pup, ez_pv, par, lid=(11, 8.5)):
    ez = K.on(ey, ep)[2]; g = Geo(); [K.eye(g, s, ey, ep, w, h, ir, '#a3643a', '#4a2415', False, 0, pup, False, .92, 1., .0, .95, 1.30, .08) for s in (-1, 1)]; flat(obj('eyes', g, (0, 0, ez), par, 180, paint=0))
    g = Geo(); [K.lid(g, s, ey, ep - 3, lid[0], lid[1], .0080, DK) for s in (-1, 1)]; flat(obj('eyesHappy', g, (0, 0, ez), par, 180, paint=0)); g = Geo(); [K.lid(g, s, ey, ep - 2, lid[0], -lid[1] * .6, .0076, DK) for s in (-1, 1)]; flat(obj('eyesShut', g, (0, 0, ez), par, 180, paint=0))
def wanglai():
    reset(); PARTS.clear(); root = empty('root'); pv = (0, 0, .07); body = empty('body', pv, root); c = np.array([0, 0, .330]); r = np.array([.304, .280, .278]); base = uni(.08, ell(c + [0, 0, .010], r * [.96, .96, 1.]), ell(c + [0, -.004, -.055], r * [1.03, 1.03, .80])); fy = c + [0, -.30, -.030]; N = 7
    def lat(P): q = P - c; u = (np.arctan2(q[:, 0], -q[:, 1]) + math.pi) * N / (2 * math.pi); v = np.arcsin(np.clip(q[:, 2] / (r[2] * 1.03), -1, 1)) * 1.22; return u + v, u - v
    face = lambda P: np.exp(-((np.linalg.norm((P - fy) / [.268, .26, .205], axis=1)) ** 5))
    def edge(P): A, B = lat(P); return np.maximum(np.abs((A % 1) - .5) * 2, np.abs((B % 1) - .5) * 2)
    F = disp(base, lambda P: (.036 * edge(P) ** 2.8 * (1 - .85 * sstep(.80, .97, np.abs(P[:, 2] - c[2]) / r[2])) - .015) * (1 - face(P)) - .004 * face(P)); K = Face(F, c, .16, .44, .30, 1.)          # 一格一格像小枕頭；臉那一塊是平滑的
    bl = [K.on(s * 39, -10) for s in (-1, 1)]
    def col(P):
        e, k = edge(P), 1 - face(P); cc = mix(lin('#f5a81e'), lin('#ffcf40'), sstep(.08, .46, P[:, 2])); cc = mix(cc, lin('#ffdf78'), sstep(.60, .10, e) * .35 * k); cc = mix(cc, lin('#c96f12'), sstep(.70, 1., e) * k * .82)
        for b in bl: cc = mix(cc, lin('#ff8148'), .85 * np.exp(-(np.linalg.norm((P - b) * [1, .8, 1.25], axis=1) / .058) ** 2))
        return cc
    o = obj('torso', surf(F, (-.37, -.36, .02), (.37, .36, .66), .0105, col), pv, body, 180, .8, 1, .012); o['aomin'] = .74
    g = Geo(); rg = np.random.default_rng(6)                                                                      # 側面和背後少少幾顆小點
    for i in range(N * 2):
        for j in range(-4, 5):
            u = (i * .5 + .5 * (j % 2) * .5) ; a = u * 2 * math.pi / N - math.pi; z = math.sin(np.clip(j * .5 / 1.22, -1.5, 1.5)); p = K.on(math.degrees(a), math.degrees(math.atan2(z * r[2], math.sqrt(max(1e-6, 1 - z * z)) * .30)))
            if rg.random() > .30 or face(p[None])[0] > .02 or not .12 < p[2] < .50 or edge(p[None])[0] > .55: continue
            n_ = K.nrm(p); t = np.cross(n_, [0, 0, 1.]); t /= np.linalg.norm(t); g.add(ball(p + n_ * .001, (.0100, .0140, .0060), 10, np.stack([t, np.cross(n_, t), n_], 1)), '#a9601f')
    if g.n: obj('spikes', g, pv, body, 180, paint=.0)
    g = Geo(); G1, G2, G3 = lin('#5a9630'), lin('#7dba3a'), lin('#c8dc52'); top = np.array([0, 0, .592])            # 葉冠：十片胖葉子，兩層
    for n, L, W, el, bend, a0, h in ((7, .250, .070, 32, .35, 0, .000), (5, .330, .076, 60, -.75, 30, .016)):
        for i in range(n): a = math.radians(360 * i / n + a0 + rg.uniform(-6, 6)); e = math.radians(el); d = np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)]); clump(g, paths(top + d * .015 + [0, 0, h], d, [math.sin(a) * .2, -math.cos(a) * .2, bend], L * rg.uniform(.92, 1.08), 1.), W, .032, top + [0, 0, -.25] + d * .02, G1, G2, G3, root=.66, tip=.38, K=18, n=20, seed=i, sq=1., end=.38)
    obj('crown', g, (0, 0, .59), body, 180, paint=.0)
    eyes_set(K, 24.0, 4.0, .0485, .0575, .0400, (.60, .80), pv, body)
    a = np.linspace(-1, 1, 17)
    for s, n in ((-1, 'R'), (1, 'L')): g = Geo(); line(g, K.onv(s * (23 + 8.5 * a), 21.5 + (3.4 * (1 - a * a) + 4.0 if s < 0 else 2.2 * (1 - a * a) + 1.8 * a + .8), .0060), .0076, '#5a3018', 10, ta=.35); flat(obj('brow' + n, g, K.on(s * 23, 22), body, 180, paint=0))
    M = dict(tong=(.80, .62), deep='#9c3a2c', pink='#ff8f80'); g = Geo(); K.mouth(g, 9.0, lambda u: 1.6 * u * u, lambda u: -14.5 * (1 - np.abs(u) ** 2.1) ** .56 + 1.6 * u * u, False, -7.5, **M); flat(obj('mouthOpen', g, pv, body, 180, paint=0))
    g = Geo(); K.arc(g, 7.5, lambda u: 3.4 * u * u, .0064, '#7a2a1c', -13.0); flat(obj('mouthSoft', g, pv, body, 180, paint=0)); g = Geo(); K.mouth(g, 5.4, lambda u: 3.0 * (1 - u * u) ** .6, lambda u: -4.6 * (1 - np.abs(u) ** 2.2) ** .7, False, -12.0, **M); flat(obj('mouthOh', g, pv, body, 180, paint=0))
    for s, n in ((-1, 'R'), (1, 'L')):
        p = K.on(s * 74, -12, -.020); g = Geo(); clump(g, paths(p, [s * .92, -.34, .16], [0, 0, .55], .180, 1.), .064, .030, p + [0, .3, 0], G1, G2, G3, root=.52, tip=.42, K=18, n=20, seed=9, sq=1., end=.25); obj('arm' + n, g, p, body, 180, paint=.0)
        x = s * .118; obj('foot' + n, surf(ell((x, -.075, .044), (.084, .104, .046)), (x - .11, -.20, -.012), (x + .11, .05, .105), .0105, lambda P: mix(lin('#ffc23a'), lin('#e2921f'), sstep(.055, .01, P[:, 2]))), (x, -.05, .07), body, 180, .7, 1, .012)
def peanut():
    reset(); PARTS.clear(); root = empty('root'); pv = (0, 0, .05); body = empty('body', pv, root); c2 = np.array([0, 0, .560]); r2 = np.array([.190, .174, .164]); base = uni(.075, ell((0, 0, .232), (.218, .206, .196)), ell(c2, r2), cap((0, 0, .33), (0, 0, .46), .152)); fy = c2 + [0, -.170, -.012]; face = lambda P: np.exp(-((np.linalg.norm((P - fy) / [.158, .20, .128], axis=1)) ** 6)); S = []; ga = math.pi * (3 - math.sqrt(5)); rg = np.random.default_rng(2)
    for cc, rr, n in ((np.array([0, 0, .232]), np.array([.216, .204, .196]), 42), (c2, r2, 28)):
        for i in range(n): z = 1 - 2 * (i + .5) / n; q = math.sqrt(1 - z * z); S.append(cc + rr * [q * math.cos(ga * i), q * math.sin(ga * i), z] + rg.normal(0, .010, 3))
    S = np.array(S); S = S[np.abs(base(S)) < .035]; SC = np.array([1.10, 1.10, .80])
    def pits(P):
        o = np.empty(len(P))
        for i in range(0, len(P), 20000): d = np.sort(np.linalg.norm((P[i:i + 20000, None] - S[None]) * SC, axis=2), axis=1); o[i:i + 20000] = sstep(.004, .042, d[:, 1] - d[:, 0])
        return o
    F = disp(base, lambda P: .0135 * pits(P) * (1 - face(P)) - .005); K = Face(F, c2, .08, .28, .172); bl = [K.on(s * 40, -15) for s in (-1, 1)]
    def col(P):
        k = pits(P) * (1 - face(P)); cc = mix(lin('#fbd698'), lin('#cb8a45'), k * .80); cc = mix(cc, lin('#cf924c'), .35 * sstep(.22, .03, P[:, 2]))
        for b in bl: cc = mix(cc, lin('#ff8a66'), .80 * np.exp(-(np.linalg.norm((P - b) * [1, .8, 1.2], axis=1) / .038) ** 2))
        return cc
    o = obj('torso', surf(F, (-.25, -.25, .01), (.25, .25, .75), .0092, col), pv, body, 180, .8, 1, .012); o['aomin'] = .74
    eyes_set(K, 25, 2.0, .0310, .0395, .0282, (.66, .86), pv, body, (12.5, 7.5)); a = np.linspace(-1, 1, 15)
    for s, n in ((-1, 'R'), (1, 'L')): g = Geo(); line(g, K.onv(s * (26 + 9 * a), 23 + 3.4 * (1 - a * a), .0044), .0058, '#7a4420', 8, ta=.35); flat(obj('brow' + n, g, K.on(s * 26, 24), body, 180, paint=0))
    M = dict(tong=(.80, .62), deep='#9c3a2c', pink='#ff8f80'); g = Geo(); K.mouth(g, 9.5, lambda u: 1.8 * u * u, lambda u: -13.5 * (1 - np.abs(u) ** 2.1) ** .56 + 1.8 * u * u, False, -13, **M); flat(obj('mouthOpen', g, pv, body, 180, paint=0)); g = Geo(); K.arc(g, 9.0, lambda u: 5 * u * u, .0050, '#8a3f28', -20); flat(obj('mouthSoft', g, pv, body, 180, paint=0)); g = Geo(); K.mouth(g, 5.5, lambda u: 3.0 * (1 - u * u) ** .6, lambda u: -4.6 * (1 - np.abs(u) ** 2.2) ** .7, False, -18, **M); flat(obj('mouthOh', g, pv, body, 180, paint=0))
    g = Geo(); an = np.linspace(0, 1, 40); t0 = np.array([0, 0, .700]); arc = [t0 + [.004, 0, .000], t0 + [.004, 0, .050], t0 + [.016, 0, .092]]; cn = t0 + [.066, 0, .088]; P_ = crv(arc + [cn + np.array([math.cos(q), 0, math.sin(q)]) * R for q, R in zip(np.linspace(2.75, -4.2, 16), np.linspace(.046, .012, 16))], 60); g.add(tube(P_, np.linspace(.0235, .0125, 60), 14), lambda P: mix(lin('#6c9c33'), lin('#b2d356'), sstep(.71, .82, P[:, 2]))); obj('crown', g, (0, 0, .69), body, 180, paint=.0)
    sk = lambda P: mix(lin('#f8cb88'), lin('#dda058'), sstep(.020, -.040, P[:, 2] - .345))
    for s, n in ((-1, 'R'), (1, 'L')):
        p, q = np.array([s * .176, -.075, .372]), np.array([s * .150, -.168, .338]); obj('arm' + n, surf(uni(.03, cap(p, q, .036, .040), ell(q, (.045, .040, .038))), np.minimum(p, q) - .08, np.maximum(p, q) + .08, .0095, sk), p, body, 180, .7, 1, .012)
        x = s * .096; obj('foot' + n, surf(ell((x, -.068, .040), (.072, .092, .042)), (x - .10, -.18, -.012), (x + .10, .05, .10), .0100, lambda P: mix(lin('#f8cb88'), lin('#d3954d'), sstep(.055, .01, P[:, 2]))), (x, -.03, .05), body, 180, .7, 1, .012)
def bow(col, r=1.):
    """蝴蝶結：四顆胖球加一個結，風箏尾巴用"""
    g = Geo(); [g.add(nets(uni(.012, ell((s * .058, 0, .016), (.040, .022, .030)), ell((s * .058, 0, -.016), (.040, .022, .030)), ell((s * .022, 0, 0), (.024, .017, .018))), (-.12, -.05, -.07), (.12, .05, .07), .0085), lin(col)) for s in (-1, 1)]; g.add(ball((0, -.004, 0), (.022, .024, .024), 12), lin(col) * .82); return g.xf(k=r)
def kite():
    reset(); PARTS.clear(); root = empty('root'); Wd, Hh = .44, .45; BU = .13          # BU：邊往外鼓，像塞了棉花
    def pt(u, v, o=0.): u, v = np.asarray(u, float), np.asarray(v, float); return np.stack(np.broadcast_arrays(u * Wd, .055 * np.abs(u) ** 1.5 + .022 * v * v - o, v * Hh), -1)
    puff = lambda w1, w2, a, b: 4 * w1 * w2 * BU * (a + b) / np.linalg.norm(a + b)
    T, B, L, R_, O = map(np.array, ((0, 1.), (0, -1.12), (-1, .10), (1, .10), (0, .10))); g = Geo()
    def flower(c, x, z, x0, z0, R, ph=0.):
        dx, dz = x - x0, z - z0; d = np.hypot(dx, dz); th = np.arctan2(dz, dx) + ph; ed = R * (.66 + .34 * np.abs(np.cos(2.5 * th)) ** .6); c = mix(c, mix(lin('#e2473a'), lin('#a8242a'), sstep(R * .55, R * .1, d)), sstep(1.04, .94, d / ed)); c = mix(c, lin('#ffb8a0'), sstep(.9, .5, np.abs(np.sin(2.5 * th)) / .16) * sstep(R * .25, R * .45, d) * sstep(R * .8, R * .6, d) * .5); return mix(c, lin('#ffd35a'), sstep(R * .20, R * .12, d))
    def leaves(c, x, z, x0, z0, R, a0):
        for k in range(3): a = a0 + (k - 1) * .55; dx, dz = x - x0, z - z0; u = (dx * math.cos(a) + dz * math.sin(a)) / R; w = np.abs(-dx * math.sin(a) + dz * math.cos(a)) / R; t = (u - .95) / .72; c = mix(c, mix(lin('#4f8a3a'), lin('#8fb84a'), sstep(.0, .06, w)), sstep(1.1, .85, w / (.17 * np.sqrt(np.clip(1 - t * t, 1e-4, 1)))) * (np.abs(t) < 1))
        return c
    def cloud(c, x, z, x0, z0, R):
        k = 0
        for dx, dz, r in ((0, 0, .50), (.55, -.10, .40), (-.52, -.12, .38), (.98, -.22, .26), (-.92, -.24, .24)): k = np.maximum(k, sstep(1.08, .94, np.hypot(x - x0 - dx * R, z - z0 - dz * R) / (r * R)))
        k = k * sstep(-.34 * R, -.28 * R, z - z0); c = mix(c, lin('#fdf8ea'), k); d = np.hypot(x - x0 - .06 * R, z - z0 - .02 * R) / R; th = np.arctan2(z - z0, x - x0); return mix(c, lin('#8fbfe0'), sstep(.055, .030, np.abs(((d - th * .045) % .22) - .11)) * (d < .40) * k * .8)
    for q, (tr, kind) in enumerate((((T, L, O), 'c'), ((T, O, R_), 'b'), ((L, B, O), 'b'), ((O, B, R_), 'c'))):
        n = 74; V, F, ids = [], [], {}
        for i in range(n + 1):
            for j in range(n + 1 - i): ids[i, j] = len(V); A3 = [q for q in tr if q is not O]; w = [k_ / n for k_, q in zip((i, j, n - i - j), tr) if q is not O]; V.append((tr[0] * i + tr[1] * j + tr[2] * (n - i - j)) / n + puff(w[0], w[1], A3[0] - O, A3[1] - O))
        for i in range(n):
            for j in range(n - i):
                F.append((ids[i, j], ids[i + 1, j], ids[i, j + 1]))
                if i + j < n - 1: F.append((ids[i + 1, j], ids[i + 1, j + 1], ids[i, j + 1]))
        V = np.array(V); x, z = V[:, 0] * Wd, V[:, 1] * Hh; pap = .5 + .5 * np.sin(x * 60 + 3 * np.sin(z * 34))
        if kind == 'c': c = mix(lin('#fbe9bd'), lin('#f0cf86'), pap * .4 + .25 * sstep(.2, .5, np.hypot(x, z - .045) / .4))
        else: c = mix(lin('#f6ecd2'), lin('#4f95d6'), sstep(.10, .27, np.hypot(x, z - .035)) * .92); c = c * (1 + .06 * (pap - .5))[:, None]
        if q == 0: c = leaves(flower(c, x, z, -.150, .230, .056, .3), x, z, -.150, .230, .056, 3.7)
        if q == 3: c = leaves(flower(c, x, z, .120, -.180, .056, .9), x, z, .120, -.180, .056, .9)
        if q == 1: c = cloud(c, x, z, .150, .215, .072)
        if q == 2: c = cloud(c, x, z, -.120, -.170, .066)
        g.add((pt(V[:, 0], V[:, 1]), F), c)
    obj('sail', g, (0, 0, 0), root, 180, solid=.007, paint=.03)
    g = Geo()
    def bam(a, b, r, o=.012, k=3, e=0): t = np.linspace(0, 1, 25); bu = puff(1, 1, a - O, b - O) * e if e else np.zeros(2); w = t * (1 - t); P = pt(a[0] + (b[0] - a[0]) * t + bu[0] * w, a[1] + (b[1] - a[1]) * t + bu[1] * w, o); g.add(tube(P, r, 8), lambda Q: mix(lin('#dcb468'), lin('#b98a42'), .5 + .5 * np.sin(Q[:, 0] * 90 + Q[:, 2] * 70))); [g.add(tube([P[i] - (P[i + 1] - P[i]) * .22, P[i], P[i] + (P[i + 1] - P[i]) * .22], [r * 1.05, r * 1.32, r * 1.05], 8), '#c99a50') for i in np.linspace(3, 21, k).astype(int)]
    [bam(a, b, .0190, .006, 3, 1) for a, b in ((T, L), (T, R_), (B, L), (B, R_))]
    for p in (T, B, L, R_):
        q = pt(p[0], p[1], .014)
        for k in range(4): e = (k - 1.5) * .0085; g.add(tube([q + [*(.0290 * math.cos(a), .0270 * math.sin(a)), e*1.5 + .006 * math.sin(a * 2 + k)] for a in np.linspace(0, 2 * math.pi, 13)], .0090, 8, False), '#e0483a')
    obj('frame', g, (0, 0, 0), root, 180, paint=.04)
    g = Geo()                                                                                                     # 兩側的布條
    for s in (-1, 1):
        for k, (cl, dz, ln) in enumerate((('#fbf0d8', .01, .20), ('#d8402f', -.05, .17))): a = pt(s * 1.04, .10, .0); P = crv([a, a + [s * .05, .012, -.02 + dz], a + [s * .09, -.010, -.085 + dz], a + [s * (.13 + .03 * k), .016, -ln]], 14); W_ = np.array([.55 * s, 0, .83]) * .5; V = np.concatenate([P - W_ * (.030 + .036 * np.linspace(0, 1, 14)[:, None]), P + W_ * (.030 + .036 * np.linspace(0, 1, 14)[:, None])]); g.add((V, [(i, i + 1, 14 + i + 1, 14 + i) for i in range(13)]), cl)
    obj('ribbons', g, (0, 0, 0), root, 180, solid=.014, paint=.0)
    def onk(u, v, o): return pt(np.asarray(u) / Wd, np.asarray(v) / Hh, .020 + o)
    class KF(Face):                                                                                               # 紙面不是球：直接用平面座標（公尺 → 假角度）
        def onv(s, yaw, pitch, out=0.): y, p = np.broadcast_arrays(np.asarray(yaw, float), np.asarray(pitch, float)); return onk(y.ravel() / 200, p.ravel() / 200 + .045, np.broadcast_to(np.asarray(out), y.shape).ravel())
    K = KF(None, (0, 0, 0), 0, 1, .286); K.deg = 200
    g = Geo(); [K.eye(g, s, 23.5, 9, .0610, .0640, .0460, '#a3643a', '#4a2415', False, 0, (.60, .80), False, .92, 1., .0, .95, 1.30, .08) for s in (-1, 1)]; flat(obj('eyes', g, (0, -.02, .10), root, 180, paint=0))
    g = Geo(); [line(g, onk(s * np.linspace(.070, .160, 9), .045 + .055 + .064 + .016 * np.linspace(0, 1, 9) + .008 * np.sin(np.linspace(0, 3.1, 9)), .006), .0084, '#4a2412', 8, .3) for s in (-1, 1)]; K.mouth(g, 15.5, lambda u: 2.6 * u * u, lambda u: -20 * (1 - np.abs(u) ** 2.1) ** .56 + 2.6 * u * u, False, -9, tong=(.80, .62), deep='#9c3a2c', pink='#ff8f80')
    for s in (-1, 1): a = np.linspace(0, 10.5, 34); line(g, onk(s * .165 + .0030 * a * np.cos(a), .012 + .0030 * a * np.sin(a), .002), .0074, '#f0604a', ta=.7)
    flat(obj('face', g, (0, 0, 0), root, 180, paint=0))
    for i, c_ in enumerate(('#7fa03f', '#e0483a', '#3f86d0', '#f0b52e', '#9a78c4')): b_ = (.03 * math.sin(i * 1.7), .02, -.60 - .13 * i); e_ = empty(f'bow{i}', b_, root); obj(f'bowm{i}', bow(c_).xf(t=b_), b_, e_, 180, paint=.0)
