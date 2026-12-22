# 貓、旺來仔、花生、風箏（12/22 重做：照 Codex 的設定圖 art_raw/cat3d、beasts3d）
from kit import *
def tri(P, x): return np.abs((x % 1) - .5) * 2
def cat():
    reset(); PARTS.clear(); root = empty('root'); O, O2, D, W, W2 = lin('#ec9a49'), lin('#ffbf74'), lin('#ab4c1d'), lin('#fff4e2'), lin('#f2d9b8'); bz = .230; body = empty('body', (0, 0, bz), root); DK = '#2a1510'
    coatc = lambda c, P, a=.10: c * (1 + a * np.sin(P[:, 2] * 210 + 5 * np.sin(P[:, 0] * 70) + 4 * np.sin(P[:, 1] * 55)))[:, None]
    f = uni(.085, ell((0, .075, bz), (.160, .165, .140)), ell((0, -.080, bz + .010), (.146, .130, .134)), ell((0, -.145, bz + .075), (.100, .078, .085)))
    def bc(P):
        a = np.arctan2(np.abs(P[:, 0]), P[:, 2] - bz + .02); y = P[:, 1] + .018 * np.sin(a * 2.4) - .02 * a; s = tri(P, y / .072 + .15); wd = .50 * np.clip(1 - a / 2.0, 0, 1) ** .7; c = mix(mix(O2, O, sstep(bz - .05, bz + .09, P[:, 2])), D, sstep(wd + .10, wd - .10, s) * (a < 2.05) * sstep(-.17, -.11, P[:, 1]) * .92)
        belly = sstep(bz - .045, bz - .085, P[:, 2] + .012 * np.sin(P[:, 1] * 95)); chest = sstep(.090, .068, np.abs(P[:, 0]) + .010 * np.sin(P[:, 2] * 120)) * sstep(-.115, -.150, P[:, 1]) * sstep(bz + .10, bz + .06, P[:, 2]); return coatc(mix(c, W, np.maximum(belly, chest)), P, .05)
    gt = surf(f, (-.20, -.30, .05), (.20, .29, .45), .0098, bc); obj('torso', gt, (0, 0, bz), body, 180, .7, 1, .05, 24)
    g = Geo(); fluff(g, f, gt.V[0], 760, lambda p: (p[0] * 1.5, 1, -.75) if p[1] > -.13 else (p[0] * 2, -.05, -1), bc, .040, .0062, 1, lambda V: V[:, 2] > .085); fur('furbody', g, (0, 0, bz), body)
    # 頭
    hp = np.array([0, -.150, bz + .100]); head = empty('head', hp, body); hc = np.array([0, -.215, bz + .200]); hr = np.array([.156, .128, .126])
    F = uni(.035, ell(hc, hr), *[ell(hc + [s * .080, -.028, -.042], (.080, .080, .066)) for s in (-1, 1)]); F = uni(.018, F, *[ell(hc + [s * .024, -.112, -.040], (.034, .032, .026)) for s in (-1, 1)], ell(hc + [0, -.098, -.070], (.030, .032, .020))); K = Face(F, hc, .07, .24, .140)
    def fc(P):
        q = P - hc; c = mix(O, O2, sstep(.02, -.06, q[:, 2])); ax = np.abs(q[:, 0]); up = q[:, 2]
        for x0, z0, wd, L in ((0, .098, .013, .048), (.036, .092, .0115, .040), (.068, .080, .010, .030)): t = (up - z0) / L; c = mix(c, D, sstep(1.1, .75, np.abs(ax - x0 - .012 * t) / (wd * np.sqrt(np.clip(1 - t * t, 1e-4, 1)))) * (np.abs(t) < 1) * (q[:, 1] < .07) * .95)      # 額頭三條
        for z0, sl, wd in ((-.004, .30, .0095), (-.042, .10, .0095)): t = (ax - .135) / .052; c = mix(c, D, sstep(1.15, .75, np.abs(up - z0 - sl * (ax - .135)) / (wd * np.sqrt(np.clip(1 - t * t, 1e-4, 1)))) * (np.abs(t) < 1) * .92)                       # 臉頰兩條
        b = tri(P, q[:, 1] / .062 + .1); c = mix(c, D, sstep(.42, .24, b) * sstep(.02, .06, q[:, 1]) * sstep(.02, .07, up) * .85)
        mz = np.sqrt((q[:, 0] / .098) ** 2 + ((up + .070) / .062) ** 2) + .045 * np.sin(np.arctan2(up + .07, q[:, 0]) * 15); c = mix(c, W, sstep(1.04, .90, mz) * (q[:, 1] < .02)); br = sstep(.016, .009, np.abs(ax - .0)) * sstep(.045, .0, up) * (up > -.03) * (q[:, 1] < -.06); c = mix(c, W, br * .85)
        for s in (-1, 1): c = mix(c, lin('#ffa58c'), .55 * np.exp(-(np.linalg.norm(P - K.on(s * 45, -22), axis=1) / .024) ** 2))
        return coatc(c, P, .05)
    gs = surf(F, hc - [.21, .20, .16], hc + [.21, .17, .16], .0072, fc); o = obj('skull', gs, hp, head, 180, .85, 1, .03, 26); o['aomin'] = .6; sg = lambda x: 1. if x > 0 else -1.
    g = Geo(); fluff(g, F, gs.V[0], 420, lambda p: (sg(p[0]) * .7, .9, -.6), fc, .032, .0058, 2, lambda V: V[:, 1] > hc[1] - .02, .20)
    fluff(g, F, gs.V[0], 170, lambda p: (sg(p[0]), .30, -.50), fc, .050, .0075, 3, lambda V: (np.abs(V[:, 0]) > .118) & (V[:, 2] < hc[2] + .02) & (V[:, 2] > hc[2] - .10) & (V[:, 1] > hc[1] - .075), .30); fur('furhead', g, hp, head)          # 兩頰的毛長一點、往外翹
    g = Geo()                                                                                                     # 臉頰、胸口、頭頂的毛
    for s in (-1, 1):
        for i, (z, L, up) in enumerate(((-.030, .040, -.014), (-.058, .048, -.030), (-.084, .036, -.034))): p = hc + [s * (.118 - .012 * i), -.016, z + .012]; strand(g, crv([p, p + [s * L * .62, .000, up * .35], p + [s * L, .006, up]], 9), .034, hc + [0, .02, z], .5, i, 0, 0, .30, O, O2 if i < 2 else W, W, 14, .30)
    for i, (x, z) in enumerate(((0, 0), (-.030, .012), (.030, .012), (-.018, -.028), (.018, -.028), (0, -.050))): p = np.array([x, -.205 + abs(x) * .4 + (z < -.02) * .012, bz + .052 + z]); strand(g, crv([p + [0, .014, .030], p + [0, -.012, 0], p + [x * .15, -.018, -.034]], 8), .030, (0, 0, bz), .45, 20 + i, 0, 0, .3, W2, W, W, 14, .35)
    obj('tufts', g, hp, head, 180, paint=.03)
    for s, n in ((-1, 'R'), (1, 'L')):                                                                             # 耳朵：會抖
        b = hc + [s * .098, .012, .070]; R = rot(-6, s * 27, s * -14); q_ = lambda P: ((P - b) @ R) * [1, 1.75, 1]; outer = lambda P: cap((0, 0, 0), (s * .010, 0, .078), .064, .025)(q_(P)) / 1.35; inner = lambda P: cap((0, -.075, .006), (s * .008, -.050, .056), .044, .014)(q_(P)) / 1.35
        def ec(P): e = (P - b) @ R; k = sstep(.004, -.006, inner(P) - .006) * (e[:, 1] < .004); return mix(mix(O, D, sstep(.050, .090, e[:, 2]) * .40), mix(lin('#ffc4b2'), lin('#f59c8b'), sstep(.0, .05, e[:, 2])), k)
        eo = obj('ear' + n, surf(sub(outer, inner, .006), b - [.09, .08, .05], b + [.09, .08, .13], .0062, ec), b, head, 180, .8, 1, .02)
        g = Geo(); T = lambda x, y, z: b + R @ np.array([x, y, z]); [strand(g, crv([T(x, -.012, -.004), T(x * .8, -.030, .018), T(x * .45 + s * .004, -.032, .040 + .008 * (j % 2))], 7), .0095, b + R @ np.array([0, .10, 0]), .45, 40 + j, 0, 0, .25, W, W, W, 6, .05, .95) for j, x in enumerate((-.030, -.017, -.004, .009, .022, .033))]; obj('earfur' + n, g, b, eo, 180, paint=.02)      # 耳朵裡的白毛
    # 五官
    g = Geo(); [K.eye(g, s, 27, 0, .0280, .0305, .0268, '#f5a42c', '#9a5212', False, .0018, (.66, .80), False, .92, 1., .06) for s in (-1, 1)]; ez = K.on(28, .5)[2]; flat(obj('eyes', g, (0, 0, ez), head, 180, paint=0))
    g = Geo(); [K.lid(g, s, 28, -2, 11, 6.0, .0046, DK) for s in (-1, 1)]; flat(obj('eyesHappy', g, (0, 0, ez), head, 180, paint=0)); g = Geo(); [K.lid(g, s, 28, 0, 11, -4, .0044, DK) for s in (-1, 1)]; flat(obj('eyesShut', g, (0, 0, ez), head, 180, paint=0))
    for s, n in ((-1, 'R'), (1, 'L')): g = Geo(); K.brow(g, s, 24, 21.5, 3.6, 1.0, .0060, '#a84a18'); flat(obj('brow' + n, g, K.on(s * 24, 22), head, 180, paint=0))
    g = Geo(); p = K.on(0, -9.5, -.001); g.add(nets(uni(.006, ell(p + [0, 0, .002], (.0135, .0085, .0068)), ell(p + [0, 0, -.004], (.0065, .0075, .0065))), p - .03, p + .03, .0028), '#f0776e'); g.add(ball(p + [-.004, -.0078, .0045], (.0040, .0015, .0020), 8), '#ffc9bf')
    line(g, K.onv([0, 0, 0], [-13, -16, -18.5], .003), .0022, '#8a4030', ta=.8); K.arc(g, 9.5, lambda u: -18.5 + 0 * u, .0001, '#8a4030', n=5)
    for s in (-1, 1):
        a = np.linspace(0, 1, 13); line(g, K.onv(s * 10.5 * a, -18.5 - 4.4 * np.sin(a * math.pi * .86), .0030), .0028, '#8a4030', ta=.55)
        for k in (-1, 0, 1): b = K.on(s * 27, -17 - 4.5 * k); g.add(tube(crv([b, b + [s * .055, -.012, .004 - .010 * k], b + [s * .108, .002, -.004 - .022 * k]], 9), np.linspace(.0016, .0004, 9), 5), '#fffdf6')
        for j in range(3): g.add(ball(K.on(s * (12 + 5 * j), -14.5 - (j == 1) * 3.4, .0004), .0016, 6), '#c98a62')
    flat(obj('face', g, hp, head, 180, paint=0))
    g = Geo(); K.mouth(g, 9.0, lambda u: -2.6 * np.sin(np.abs(u) * math.pi * .9), lambda u: -13.0 * (1 - np.abs(u) ** 2.4) ** .7 - 2.6 * np.sin(np.abs(u) * math.pi * .9) * np.abs(u), False, -18.8); flat(obj('mouthOpen', g, hp, head, 180, paint=0))
    g = Geo(); K.mouth(g, 3.4, lambda u: 2.2 * (1 - u * u) ** .6, lambda u: -4.6 * (1 - np.abs(u) ** 2.2) ** .7, False, -26); flat(obj('mouthOh', g, hp, head, 180, paint=0))
    # 領結
    g = Geo(); b = np.array([0, -.258, bz + .036])
    for s in (-1, 1): Rw = rot(8, s * 6, s * 10); wing = lambda P: uni(.006, ell(b + [s * .043, .008, 0], (.034, .018, .028), Rw), ell(b + [s * .016, 0, 0], (.018, .012, .014)))(P) + .0022 * np.sin((P[:, 2] - b[2]) * 190) * sstep(.05, .015, np.abs(P[:, 0])); g.add(nets(wing, b - [.11, .06, .06], b + [.11, .06, .06], .0062), lambda P: mix(lin('#2f4d80'), lin('#1c3158'), sstep(.030, .010, np.abs(P[:, 0]))))
    g.add(nets(rbox(b + [0, -.008, 0], (.0125, .011, .0145), .008), b - .035, b + .035, .005), '#2f9a94'); g.add(tube([(.094 * math.sin(t), -.160 - .086 * math.cos(t), bz + .088 + .018 * math.cos(t) * -1) for t in np.linspace(0, 2 * math.pi, 33)], .0085, 8, False), '#27406e'); obj('bow', g, (0, 0, bz), body, 180, paint=.03)
    for n, x, y in (('FR', -.072, -.115), ('FL', .072, -.115), ('BR', -.086, .120), ('BL', .086, .120)):
        t = np.array([x, y, bz - .015]); an = np.array([x, y - .004, .062]); hd = n[0] == 'B'; f = uni(.035, cap(t, an, .068 if hd else .062, .048), ell((x, y - .020, .036), (.054, .064, .036))); f = uni(.007, f, *[ell((x + d, y - .066 + abs(d) * .35, .026), (.0180, .021, .023)) for d in (-.031, 0, .031)])
        def lc(P): z = P[:, 2] + .006 * np.sin(np.arctan2(P[:, 1] - y, P[:, 0] - x) * 6); c = mix(O2, O, sstep(.09, .18, z)); c = mix(c, D, np.maximum(sstep(.010, .006, np.abs(z - .118)), sstep(.011, .007, np.abs(z - .158))) * sstep(.0, .6, np.abs(np.sin(np.arctan2(P[:, 1] - y, P[:, 0] - x) * .5 + .8))) * .9); return coatc(mix(mix(c, W, sstep(.092, .078, z)), lin('#f2b8a0'), sstep(.006, .001, P[:, 2]) * .6), P, .04)
        obj('leg' + n, surf(f, (x - .09, y - .12, -.004), (x + .09, y + .095, bz + .065), .0088, lc), t, body, 180, .7, 1, .04, 24); g = Geo(); fluff(g, f, surf(f, (x - .09, y - .12, -.004), (x + .09, y + .095, bz + .065), .012, lc).V[0], 80, lambda p: (0, .25, -1), lc, .030, .0058, 7, lambda V: (V[:, 2] > .085) & (V[:, 2] < bz)); fur('furleg' + n, g, t, bpy.data.objects['leg' + n])
    par = body; p0 = np.array([0, .212, bz + .060]); L = .058                                                     # 尾巴：粗粗的，有環，尾端深色
    for i in range(6):
        p1 = p0 + [0, L * .97, .012]; r0, r1 = .0420 + .0030 * i, .0450 + .0030 * i; r1 = .046 if i == 5 else r1
        def tc(P, i=i, p0=p0): u = i + (P[:, 1] - p0[1]) / L; k = np.maximum(sstep(.30, .18, np.abs(((u + .5) % 1.6) - .8)), sstep(3.95, 4.15, u)); return coatc(mix(O, D, k * .94), P, .06)
        e = empty(f'tail{i}', p0, par); ft = cap(p0, p1, r0, r1); gt = surf(ft, p0 - .075, p1 + .075, .0100, tc); obj(f'tailm{i}', gt, p0, e, 180, .7, 0, .04, 24); g = Geo(); fluff(g, ft, gt.V[0], 95, lambda p: (0, 1, .1), tc, .044, .0065, 10 + i, lambda V, p0=p0, p1=p1: (V[:, 1] > p0[1] - .01) & (V[:, 1] < p1[1] + .04), .32); fur(f'furtail{i}', g, p0, e); par = e; p0 = p1
    def small(P): z = P[:, 2]; return np.stack([P[:, 0], np.where(P[:, 1] > 0, P[:, 1] * .84, P[:, 1]), np.interp(z, [-1, 0, .05, .17, 1], [-1, 0, .046, .105, .935])], 1)      # 腿短、身體短
    warp(small)
def leaf(L, w, bend, base, mid, tip, cup=.30, nu=14, nv=8):
    """一片厚葉子：中脈凹下去、邊緣亮、葉尖彎。從原點往 +Z 長、往 -Y 彎"""
    V, C = [], []
    for i in range(nu + 1):
        for j in range(nv + 1): t = i / nu; s = j / nv * 2 - 1; a = bend * t ** 1.25; y = -L * (1 - math.cos(a)) / max(bend, 1e-3); z = L * math.sin(a) / max(bend, 1e-3); ww = w * (math.sin(math.pi * min(1, .20 + t * .80)) ** .7) * (1 - t ** 4) ** .8 + .0008; h = cup * ww * (s * s) + .10 * ww * math.exp(-(s / .16) ** 2) * -1; V.append((s * ww, y - h * math.cos(a) * -1 * -1, z - h * math.sin(a) * -1)); c = lin(base) * (1 - t) + lin(mid) * t if t < .7 else lin(mid) * (1 - (t - .7) / .3) + lin(tip) * (t - .7) / .3; c = c * (1 - .20 * math.exp(-(s / .13) ** 2)) * (1 + .10 * math.sin(s * 14)); C.append(c * (1 - abs(s) ** 6 * .35) + lin('#dfe58f') * abs(s) ** 6 * .35)
    m = nv + 1; return np.array(V), [(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1) for i in range(nu) for j in range(nv)], np.array(C)
def wanglai():
    reset(); PARTS.clear(); root = empty('root'); body = empty('body', (0, 0, .07), root); c = np.array([0, 0, .345]); r = np.array([.272, .256, .285]); base = uni(.07, ell(c, r), ell(c + [0, -.004, -.085], r * [1.12, 1.09, .72])); fy = c + [0, -.262, -.012]
    def lat(P): q = P - c; a = np.arctan2(q[:, 0], -q[:, 1]); u = a * 10 / (2 * math.pi); v = np.arcsin(np.clip(q[:, 2] / (r[2] * 1.02), -1, 1)) * 2.35; return (u + v), (u - v)
    face = lambda P: np.exp(-((np.linalg.norm((P - fy) / [.225, .24, .140], axis=1)) ** 5))
    def pads(P): A, B = lat(P); da, db = np.abs((A % 1) - .5) * 2, np.abs((B % 1) - .5) * 2; return da, db, np.maximum(da, db)
    def bump(P): da, db, e = pads(P); return (.0165 * sstep(.62, 1.0, e) + .006 * e - .010) * (1 - .93 * face(P))                                       # 一格一格鼓起來，中間是溝
    F = disp(base, bump); K = Face(F, c, .16, .36, .262, 1.15)
    def col(P):
        da, db, e = pads(P); k = 1 - .86 * face(P); h = sstep(.06, .60, P[:, 2]); cc = mix(lin('#f09a1c'), lin('#ffd04a'), h); cc = mix(cc, lin('#ffe489'), sstep(.55, .10, e) * .35 * k); cc = mix(cc, lin('#b5651a'), sstep(.76, .98, e) * k * .88); cc = mix(cc, lin('#8fae3c'), sstep(.56, .66, P[:, 2]) * .35 * k)
        for s in (-1, 1): cc = mix(cc, lin('#ff7a52'), .72 * np.exp(-(np.linalg.norm((P - K.on(s * 41, -15)) * [1, 1, 1.3], axis=1) / .040) ** 2))
        return cc
    obj('torso', surf(F, (-.34, -.34, .02), (.34, .34, .70), .0098, col), (0, 0, .07), body, 180, .8, 0, .04, 14)
    g = Geo()                                                                                                     # 每一格中間的小刺
    for n in range(-14, 15):
        for m in range(-14, 15):
            u, v = (n + m) / 2 + .5 * 0, (n - m) / 2; A, B = n + .5, m + .5; u, v = (A + B) / 2, (A - B) / 2; a = u * 2 * math.pi / 10; q = v / 2.35
            if abs(a) > math.pi or abs(q) > 1.12: continue
            yaw, z = math.degrees(a), math.sin(q); pit = math.degrees(math.atan2(z * r[2], math.sqrt(max(0, 1 - z * z)) * .262)); p = K.on(yaw, pit, -.004)
            if face(p[None])[0] > .06 or p[2] < .085 or p[2] > .575: continue
            N = K.nrm(p); t = np.array([0, 0, 1.]) - N * N[2]; t /= np.linalg.norm(t) + 1e-9; g.add(tube([p, p + N * .007 + t * .003, p + N * .010 + t * .009], [.0095, .0070, .0022], 6), '#a45a1c')
    obj('spikes', g, (0, 0, .07), body, 180, paint=.03)
    g = Geo(); rg = np.random.default_rng(4)                                                                     # 葉冠：四層
    for n, L, w, lean, bend, z, a0 in ((7, .190, .058, 74, 1.15, -.012, 0), (7, .225, .062, 54, 1.05, .004, 22), (6, .240, .058, 32, .85, .018, 8), (4, .250, .052, 12, .55, .030, 40)):
        for i in range(n): v, f, cc = leaf(L * rg.uniform(.90, 1.10), w * rg.uniform(.92, 1.08), bend * rg.uniform(.85, 1.2), rg.choice(['#3c7430', '#44802f', '#356a2f']), rg.choice(['#6fa83c', '#7ab342', '#639c3a']), '#c3d765'); R = rot(0, 0, 360 * i / n + a0 + rg.uniform(-8, 8)) @ rot(lean, 0, 0); g.add((v @ R.T + np.array([0, 0, .608 + z]) + (R @ np.array([0, 0, .018])) * [1, 1, 0], f), cc)
    obj('crown', g, (0, 0, .61), body, 180, solid=.0085, paint=.05, pf=20)
    g = Geo(); [K.eye(g, s, 22, -2.0, .0410, .0480, .0395, '#b56a30', '#3a1c10', False, 0, (.55, .66), False) for s in (-1, 1)]; ez = K.on(22, -2)[2]; flat(obj('eyes', g, (0, 0, ez), body, 180, paint=0))
    g = Geo(); [K.lid(g, s, 22, -5.0, 9.5, 7.2, .0072, '#3a1c10') for s in (-1, 1)]; flat(obj('eyesHappy', g, (0, 0, ez), body, 180, paint=0)); g = Geo(); [K.lid(g, s, 22, -3.0, 9.5, -4.4, .0068, '#3a1c10') for s in (-1, 1)]; flat(obj('eyesShut', g, (0, 0, ez), body, 180, paint=0))
    for s, n in ((-1, 'R'), (1, 'L')): g = Geo(); K.brow(g, s, 21, 12.5, 5.6, 2.0, .0074, '#6b3514'); flat(obj('brow' + n, g, K.on(s * 21, 13), body, 180, paint=0))
    g = Geo(); [K.hatch(g, s, 41, -15, '#e8553a', 3, 2.6, .0034, 3.0) for s in (-1, 1)]; flat(obj('face', g, (0, 0, .07), body, 180, paint=0))
    g = Geo(); K.mouth(g, 6.4, lambda u: 1.2 * u * u, lambda u: -7.6 * (1 - np.abs(u) ** 2.4) ** .75 + 1.2 * u * u, False, -10.5, line_col='#7a2a1c'); flat(obj('mouthOpen', g, (0, 0, .07), body, 180, paint=0))
    g = Geo(); K.arc(g, 5.0, lambda u: 2.6 * u * u, .0052, '#7a2a1c', -14.0); flat(obj('mouthSoft', g, (0, 0, .07), body, 180, paint=0))
    g = Geo(); K.mouth(g, 4.4, lambda u: 2.6 * (1 - u * u) ** .6, lambda u: -3.6 * (1 - np.abs(u) ** 2.2) ** .7 + .5 * np.cos(u * 9), False, -12.5, line_col='#7a2a1c'); flat(obj('mouthOh', g, (0, 0, .07), body, 180, paint=0))
    for s, n in ((-1, 'R'), (1, 'L')):
        p = K.on(s * 78, -16, -.012); v, f, cc = leaf(.185, .062, .60, '#4a8632', '#79b043', '#c3d765', .22); obj('arm' + n, Geo().add((v @ (rot(0, s * 112, 0) @ rot(0, 0, s * 20)).T + p, f), cc), p, body, 180, solid=.016, paint=.05, pf=20); x = s * .108
        f = uni(.012, ell((x, -.076, .046), (.074, .096, .046)), *[ell((x + d, -.142 + abs(d) * .35, .030), (.020, .020, .022)) for d in (-.034, 0, .034)]); obj('foot' + n, surf(f, (x - .09, -.19, -.004), (x + .09, .04, .095), .0095, lambda P: mix(lin('#f7b13a'), lin('#d9851f'), sstep(.05, .01, P[:, 2]))), (x, -.05, .07), body, 180, .7, 1, .05, 18)
def peanut():
    reset(); PARTS.clear(); root = empty('root'); body = empty('body', (0, 0, .05), root); c2 = np.array([0, 0, .530]); r2 = np.array([.168, .158, .172]); base = uni(.050, ell((0, 0, .220), (.215, .202, .200)), ell(c2, r2)); fy = c2 + [0, -.158, -.004]; face = lambda P: np.exp(-((np.linalg.norm((P - fy) / [.138, .20, .092], axis=1)) ** 5))
    S = []; ga = math.pi * (3 - math.sqrt(5)); rg = np.random.default_rng(2)                                      # 花生殼：一個一個凹洞
    for cc, rr, n in ((np.array([0, 0, .22]), np.array([.215, .202, .20]), 95), (c2, r2, 70)):
        for i in range(n): z = 1 - 2 * (i + .5) / n; q = math.sqrt(1 - z * z); S.append(cc + rr * [q * math.cos(ga * i), q * math.sin(ga * i), z] + rg.normal(0, .006, 3))
    S = np.array(S); S = S[np.abs(base(S)) < .02]; SC = np.array([1.12, 1.12, .78])
    def pits(P):
        o = np.empty(len(P))
        for i in range(0, len(P), 20000): d = np.sort(np.linalg.norm((P[i:i + 20000, None] - S[None]) * SC, axis=2), axis=1); o[i:i + 20000] = sstep(.002, .017, d[:, 1] - d[:, 0])
        return o
    def bump(P): return .0130 * pits(P) * (1 - .97 * face(P)) - .004
    F = disp(base, bump); K = Face(F, c2, .08, .24, .162)
    def col(P):
        k = pits(P) * (1 - .92 * face(P)); cc = mix(lin('#fbdca0'), lin('#c98d48'), k * .92); cc = mix(cc, lin('#b87c3e'), .45 * sstep(.22, .03, P[:, 2]))
        for s in (-1, 1): cc = mix(cc, lin('#ff8f6e'), .62 * np.exp(-(np.linalg.norm(P - K.on(s * 40, -13), axis=1) / .030) ** 2))
        return cc
    obj('torso', surf(F, (-.25, -.25, .01), (.25, .25, .73), .0088, col), (0, 0, .05), body, 180, .8, 0, .05, 18)
    g = Geo(); [K.lid(g, s, 24, 1.5, 11, -5.5, .0058, '#4a2612') for s in (-1, 1)]; flat(obj('eyes', g, (0, 0, c2[2]), body, 180, paint=0)); g = Geo(); [K.brow(g, s, 23, 16, 6, 2.4, .0052, '#7a4420') for s in (-1, 1)]; [K.hatch(g, s, 40, -13, '#e8604a', 3, 3.4, .0030, 4.2) for s in (-1, 1)]; K.arc(g, 8.5, lambda u: 5 * u * u, .0048, '#8a3f28', -17); flat(obj('face', g, (0, 0, .05), body, 180, paint=0))
    g = Geo(); P_ = crv([(0, 0, .672), (0, .003, .735), (.022, 0, .795), (.072, 0, .822), (.112, 0, .795), (.108, 0, .752), (.074, 0, .744), (.066, 0, .772), (.084, 0, .780)], 34); g.add(tube(P_, np.linspace(.0185, .0085, 34), 12), lambda P: mix(lin('#5f8f30'), lin('#a5c850'), sstep(.68, .80, P[:, 2])))
    for a in range(5): v, f, cc = leaf(.075, .019, 1.3, '#a9713a', '#c08a48', '#d9a860', .2, 7, 4); g.add((v @ (rot(0, 0, 72 * a) @ rot(78, 0, 0)).T + [0, 0, .690], f), cc)
    obj('crown', g, (0, 0, .67), body, 180, solid=.004, paint=.04)
    for s, n in ((-1, 'R'), (1, 'L')):
        p = np.array([s * .165, -.070, .365]); q = p + [s * .030, -.036, -.014]; arm = lambda P: mix(lin('#f0c684'), lin('#d09a55'), sstep(.02, -.03, P[:, 2] - q[2])); obj('arm' + n, surf(uni(.02, cap(p, q, .034, .040), ell(q + [s * .012, -.012, 0], (.043, .040, .034))), p - .14, p + .14, .0095, arm), p, body, 180, .7, 1, .06, 20)
        x = s * .092; obj('foot' + n, surf(uni(.01, ell((x, -.055, .035), (.062, .078, .035)), ell((x, -.075, .030), (.050, .066, .030))), (x - .09, -.17, -.004), (x + .09, .05, .09), .0095, lambda P: mix(lin('#ecc07c'), lin('#c08a48'), sstep(.045, .01, P[:, 2]))), (x, -.03, .05), body, 180, .7, 1, .06, 20)
def kite():
    reset(); PARTS.clear(); root = empty('root'); Wd, Hh = .38, .45
    def pt(u, v, o=0.): u, v = np.asarray(u, float), np.asarray(v, float); return np.stack(np.broadcast_arrays(u * Wd, .055 * np.abs(u) ** 1.5 + .022 * v * v - o, v * Hh), -1)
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
        n = 96; V, F, ids = [], [], {}
        for i in range(n + 1):
            for j in range(n + 1 - i): ids[i, j] = len(V); V.append((tr[0] * i + tr[1] * j + tr[2] * (n - i - j)) / n)
        for i in range(n):
            for j in range(n - i):
                F.append((ids[i, j], ids[i + 1, j], ids[i, j + 1]))
                if i + j < n - 1: F.append((ids[i + 1, j], ids[i + 1, j + 1], ids[i, j + 1]))
        V = np.array(V); x, z = V[:, 0] * Wd, V[:, 1] * Hh; pap = .5 + .5 * np.sin(x * 60 + 3 * np.sin(z * 34))
        if kind == 'c': c = mix(lin('#fbe9bd'), lin('#f0cf86'), pap * .4 + .25 * sstep(.2, .5, np.hypot(x, z - .045) / .4))
        else: c = mix(lin('#dcecf0'), lin('#3f86c8'), sstep(.04, .20, np.hypot(x, z - .045)) * .95); c = c * (1 + .06 * (pap - .5))[:, None]
        if q == 0: c = leaves(flower(c, x, z, -.150, .230, .056, .3), x, z, -.150, .230, .056, 3.7)
        if q == 3: c = leaves(flower(c, x, z, .120, -.180, .056, .9), x, z, .120, -.180, .056, .9)
        if q == 1: c = cloud(c, x, z, .150, .215, .072)
        if q == 2: c = cloud(c, x, z, -.120, -.170, .066)
        g.add((pt(V[:, 0], V[:, 1]), F), c)
    obj('sail', g, (0, 0, 0), root, 180, solid=.007, paint=.03)
    g = Geo()
    def bam(a, b, r, o=.012, k=3): t = np.linspace(0, 1, 25); P = pt(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, o); g.add(tube(P, r, 8), lambda Q: mix(lin('#dcb468'), lin('#b98a42'), .5 + .5 * np.sin(Q[:, 0] * 90 + Q[:, 2] * 70))); [g.add(tube([P[i] - (P[i + 1] - P[i]) * .22, P[i], P[i] + (P[i + 1] - P[i]) * .22], [r * 1.05, r * 1.32, r * 1.05], 8), '#c99a50') for i in np.linspace(3, 21, k).astype(int)]
    bam(T + [0, .05], B - [0, .03], .0125); bam(L - [.05, 0], R_ + [.05, 0], .0115, .016); [bam(a, b, .0092, .008, 2) for a, b in ((T, L), (T, R_), (B, L), (B, R_))]
    for p in (T, B, L, R_, O):
        q = pt(p[0], p[1], .014)
        for k in range(4): e = (k - 1.5) * .0085; g.add(tube([q + [.019 * math.cos(a), .017 * math.sin(a), e + .006 * math.sin(a * 2 + k)] for a in np.linspace(0, 2 * math.pi, 13)], .0052, 6, False), '#d8402f' if p is not O else '#e3c07a')
    obj('frame', g, (0, 0, 0), root, 180, paint=.04)
    g = Geo()                                                                                                     # 兩側的布條
    for s in (-1, 1):
        for k, (cl, dz, ln) in enumerate((('#fbf0d8', .01, .20), ('#d8402f', -.05, .17))): a = pt(s * 1.04, .10, .0); P = crv([a, a + [s * .05, .012, -.02 + dz], a + [s * .09, -.010, -.085 + dz], a + [s * (.13 + .03 * k), .016, -ln]], 14); W_ = np.array([.55 * s, 0, .83]) * .5; V = np.concatenate([P - W_ * (.020 + .030 * np.linspace(0, 1, 14)[:, None]), P + W_ * (.020 + .030 * np.linspace(0, 1, 14)[:, None])]); g.add((V, [(i, i + 1, 14 + i + 1, 14 + i) for i in range(13)]), cl)
    obj('ribbons', g, (0, 0, 0), root, 180, solid=.005, paint=.05)
    def onk(u, v, o): return pt(np.asarray(u) / Wd, np.asarray(v) / Hh, .020 + o)
    class KF(Face):                                                                                               # 紙面不是球：直接用平面座標（公尺 → 假角度）
        def onv(s, yaw, pitch, out=0.): y, p = np.broadcast_arrays(np.asarray(yaw, float), np.asarray(pitch, float)); return onk(y.ravel() / 200, p.ravel() / 200 + .045, np.broadcast_to(np.asarray(out), y.shape).ravel())
    K = KF(None, (0, 0, 0), 0, 1, .286); K.deg = 200
    g = Geo(); [K.eye(g, s, 23, 11, .0480, .0500, .0430, '#a8602c', '#3a1c10', False, 0, (.52, .62), False) for s in (-1, 1)]; flat(obj('eyes', g, (0, -.02, .10), root, 180, paint=0))
    g = Geo(); [line(g, onk(s * np.linspace(.070, .160, 9), .045 + .055 + .064 + .016 * np.linspace(0, 1, 9) + .008 * np.sin(np.linspace(0, 3.1, 9)), .006), .0088, '#4a2412', 8, .3) for s in (-1, 1)]; K.mouth(g, 14, lambda u: 2.0 * u * u + 1.2 * u, lambda u: -15 * (1 - np.abs(u) ** 2.2) ** .75 + 2.0 * u * u, False, -14, fang=1, line_col='#6a2018')
    for s in (-1, 1): a = np.linspace(0, 10.5, 34); line(g, onk(s * .165 + .0030 * a * np.cos(a), .012 + .0030 * a * np.sin(a), .002), .0050, '#e0483a', ta=.7)
    flat(obj('face', g, (0, 0, 0), root, 180, paint=0))
