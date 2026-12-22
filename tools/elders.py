# 阿嬤、阿伯（12/22 重做：照 Codex 的設定圖 art_raw/grandma3d、uncle3d）
from kit import *
def limb(name, f, lo, hi, cell, col, pv, par, dec=.7, pf=12): o = obj(name, surf(f, lo, hi, cell, col), pv, par, 180, dec, 2, .02, pf); o['aomin'] = .5; return o
def flowers(u, v, seed=5, off=0.):
    """大朵的扶桑花布：u 是繞身體的長度、v 是高度（公尺）"""
    b = mix(lin('#f7e3c3'), lin('#eccfa6'), .5 + .5 * np.sin(v * 85 + 2.2 * np.sin(u * 30))); rg = np.random.default_rng(seed); it = []
    for r in range(-1, 9):
        for k in range(-7, 8): it.append((k * .118 + .059 * (r % 2) + rg.uniform(-.012, .012) + off, .40 + r * .088 + rg.uniform(-.010, .010), rg.uniform(0, 6), rg.choice(3, p=[.62, .22, .16]), rg.uniform(.9, 1.12)))
    for cu, cv, ph, kind, s in it:                                                                                # 先畫葉子
        for a in (ph, ph + 2.2, ph + 4.0):
            du, dv = u - cu, v - cv; x, y = du * math.cos(a) + dv * math.sin(a), -du * math.sin(a) + dv * math.cos(a); t = (x - .050 * s) / .024; w = .0125 * np.sqrt(np.clip(1 - t * t, 1e-4, 1)); m = sstep(1.15, .8, np.abs(y) / w) * (np.abs(t) < 1); b = mix(b, mix(lin('#8d9a62'), lin('#6e7f4c'), sstep(.0, .008, np.abs(y))), m * .92)
    cs = [('#d9504a', '#a52f36', .046), ('#e58a3c', '#b85f22', .024), ('#c9477a', '#8f2a55', .032)]
    for cu, cv, ph, kind, s in it:
        du, dv = u - cu, v - cv; d = np.hypot(du, dv); R = cs[kind][2] * s; near = d < R * 1.2
        if not near.any(): continue
        th = np.arctan2(dv, du) + ph; ed = R * (.70 + .30 * np.abs(np.cos(2.5 * th)) ** .55); c = mix(lin(cs[kind][0]), lin(cs[kind][1]), sstep(R * .60, R * .08, d)); c = mix(c, lin('#ffc2ae'), sstep(.24, .05, np.abs(np.sin(2.5 * th))) * sstep(R * .2, R * .4, d) * sstep(R * .85, R * .6, d) * .45); c = mix(c, lin('#ffd76a'), sstep(R * .22, R * .13, d)); b = mix(b, c, sstep(1.05, .93, d / ed))
    return b
def face_parts(K, h, pv, E, brow, brow_th, skin_line, wr=()):
    """E：眼睛(yaw, pitch, w, h, ir)、嘴巴 pitch。笑瞇眼、張開眼、眨眼、三種嘴"""
    y, p, w, hh, ir, mp, mw = E; DK = '#33201a'; z = K.on(y, p)[2]; fl = lambda n, g, q=None: flat(obj(n, g, pv if q is None else q, h, 180, paint=0)); g = Geo(); [K.eye(g, s, y, p, w, hh, ir, '#9a6236', '#3a2014', False, 0, (.60, .68), False) for s in (-1, 1)]; fl('eyes', g, (0, 0, z))
    g = Geo(); [K.lid(g, s, y, p - 3.0, 9.0, 6.2, .0050, DK) for s in (-1, 1)]; fl('eyesHappy', g, (0, 0, z)); g = Geo(); [K.lid(g, s, y, p, 9.0, -3.4, .0046, DK) for s in (-1, 1)]; fl('eyesShut', g, (0, 0, z))
    for s, n in ((-1, 'R'), (1, 'L')): g = Geo(); K.brow(g, s, y - 1, p + 19, 8.2, 3.0, brow_th, brow); fl('brow' + n, g, K.on(s * y, p + 20))
    g = Geo()
    for s in (-1, 1):
        for a0, p0, a1, p1, bend in wr: t = np.linspace(0, 1, 9); line(g, K.onv(s * (a0 + (a1 - a0) * t + bend * np.sin(t * math.pi)), p0 + (p1 - p0) * t, .0010), .0021, skin_line, ta=.2)
    fl('face', g)
    g = Geo(); K.mouth(g, mw, lambda u: 2.2 * u * u, lambda u: -9.5 * (1 - np.abs(u) ** 2.4) ** .72 + 2.2 * u * u, True, mp); fl('mouthOpen', g); g = Geo(); K.arc(g, mw * .95, lambda u: 5.0 * u * u, .0046, '#8f463a', mp - 4.5); fl('mouthSoft', g); g = Geo(); K.mouth(g, mw * .48, lambda u: 2.6 * (1 - u * u) ** .6, lambda u: -3.4 * (1 - np.abs(u) ** 2.2) ** .7, False, mp - 3); fl('mouthOh', g)
def skull(K, F, h, hc, neck, skin, blush, nose_p, ear_x, extra=None, rn=.040):
    bl = [K.on(s * 42, blush) for s in (-1, 1)]; ns = K.on(0, nose_p)
    def col(P):
        c = mix(skin, skin * [.94, .76, .68], sstep(neck + .035, neck - .02, P[:, 2])); R = lin('#f0806a')
        for b in bl: c = mix(c, R, .60 * np.exp(-(np.linalg.norm(P - b, axis=1) / rn) ** 2))
        c = mix(c, R, .38 * np.exp(-(np.linalg.norm(P - ns, axis=1) / .024) ** 2)); return mix(c, lin('#e98f74'), .5 * sstep(ear_x - .006, ear_x + .020, np.abs(P[:, 0])))
    o = obj('skull', surf(F, hc - [.26, .24, .30], hc + [.26, .24, .24], .0098, col), (0, 0, neck), h, 180, .85, 1, .02); o['aomin'] = .78; o['ball'] = [0., float(hc[1]) + .015, float(hc[2] - neck) - .010, .55, .185]
def arm(s, n, body, sh, el, ha, skin, r=(.042, .038, .028)):
    up = empty('arm' + n, sh, body); lo = empty('fore' + n, el, up); sk = lambda P: mix(np.broadcast_to(skin, P.shape), lin('#ec9676'), .45 * sstep(ha[2] - .045, ha[2] - .08, P[:, 2]) + .22 * np.exp(-(np.linalg.norm(P - el - [0, .035, 0], axis=1) / .035) ** 2))
    limb('upper' + n, cap(sh, el, r[0], r[1]), np.minimum(sh, el) - .07, np.maximum(sh, el) + .07, .012, sk, sh, up); c = ha + [0, -.004, -.032]
    fs = [cap(c + [-s * .004, -.023 + .0155 * i, -.010], c + [-s * .013, -.026 + .0160 * i, -.042 + (.005 if i in (0, 3) else 0)], .0112, .0096) for i in range(4)]; f = uni(.008, uni(.022, cap(el, ha, r[1], r[2]), ell(c, (.0230, .0335, .0340))), *fs, cap(c + [-s * .006, -.028, .012], c + [-s * .022, -.050, -.014], .0118, .0100)); limb('hand' + n, f, np.minimum(el, ha) - .11, np.maximum(el, ha) + .06, .0085, sk, el, lo); return up, lo
def foot(x, kn, an, skin, r=(.044, .034)):
    toes = [ell((x + d, -.108 + abs(d) * .45 + (.004 if d == 0 else 0), .030), (.0125, .017, .0125)) for d in (-.034, -.017, 0, .017, .034)]; return uni(.006, uni(.035, cap(kn, an, r[0], r[1]), ell((x, -.018, .040), (.040, .068, .028)), ell((x, -.070, .034), (.044, .036, .019))), *toes)
def elder(cfg, hip, knee): reset(); PARTS.clear(); root = empty('root'); body = empty('body', (0, 0, hip), root); return root, body
def squash(hip, neck, leg, torso, hk):
    def f(P):
        z = P[:, 2]; b = hip * leg + (neck - hip) * torso; m = np.interp(z, [-1, 0, .06, hip, neck - .004, neck + .014, 3], [-1, 0, .058, hip * leg, b, b + .045, b + .045 + (2.986 - neck) * hk]); a = np.interp(z, [0, .10, hip, neck - .06, neck, neck + .02], [1., 1.05, 1.04, 1., 1. + (hk - 1) * .5, hk]); k = a; return np.stack([P[:, 0] * k, P[:, 1] * k, m], 1)
    warp(f)
def grandma():
    HIP, KN, NK = .46, .25, .90; root, body = elder(None, HIP, KN); skin = lin('#f7c7a2'); hc = np.array([0, -.004, 1.080]); hr = np.array([.148, .156, .168]); h = empty('head', (0, 0, NK), body)
    F = uni(.06, ell(hc + [0, .004, .010], hr), *[ell(hc + [s * .062, -.074, -.060], (.074, .074, .066)) for s in (-1, 1)], ell(hc + [0, -.066, -.118], (.066, .062, .046))); K0 = Face(F, hc, .08, .28, .16); ns = K0.on(0, -17)
    F2 = uni(.014, F, ell(ns + [0, -.002, 0], (.0190, .0165, .0155)), *[ell(ns + [s * .0155, .005, -.003], (.0110, .0110, .0095)) for s in (-1, 1)]); F2 = uni(.018, F2, *[ell(hc + [s * .160, .002, -.032], (.024, .039, .050), rot(0, 0, s * -24)) for s in (-1, 1)]); F2 = uni(.03, F2, cap((0, .012, NK - .07), (0, .01, NK + .06), .052)); K = Face(F, hc, .08, .28, .16); skull(K, F2, h, hc, NK, skin, -25, -17, .154)
    face_parts(K, h, (0, 0, NK), (27, -6, .0245, .0255, .0188, -29, 13.0), '#9d918b', .0058, '#d58f6c', ((38, -12, 47, -8, 0), (38, -15, 48, -15, 0), (15, -21, 19, -32, 2.6)))
    g = Geo()                                                                                                     # 圓眼鏡
    for s in (-1, 1): a = np.linspace(0, 2 * math.pi, 33); g.add(tube(K.onv(s * 27 + 13.8 * np.cos(a), -6.0 + 12.6 * np.sin(a), .0150), .0040, 8, False), '#8d6a3c'); g.add(tube(np.vstack([K.onv([s * 40.8], [-4], .0150), K.onv([s * 60], [-3], .014), [hc + [s * .162, .008, .004]]]), .0036, 6), '#8d6a3c')
    g.add(tube(K.onv(np.linspace(-13.2, 13.2, 9), -4.0 + 3.0 * np.cos(np.linspace(-1.5, 1.5, 9)), .0165), .0038, 6), '#8d6a3c'); obj('glasses', g, (0, 0, NK), h, 180, paint=.02)
    HA, HB, HL = lin('#8d7d74'), lin('#c6b6ab'), lin('#f0e4d8'); RH = np.array([.186, .186, .200]); base = sub(ell(hc + [0, .018, .020], RH), ell(hc + [0, -.170, -.045], (.176, .185, .160)), .02); obj('hairbase', surf(base, hc - .26, hc + .28, .014, lambda P: mix(HA * 1.15, HB * .85, sstep(hc[2] - .1, hc[2] + .2, P[:, 2]))), (0, 0, NK), h, 180, .6, 1, .04)
    rg = np.random.default_rng(8); c0 = hc + [0, .018, .020]; it = []                                              # 燙過的捲髮：一團一團，前面往兩邊撥
    def sp(phi, th, k): f, t = math.radians(phi), math.radians(th); return c0 + np.array([math.sin(f) * math.cos(t) * RH[0], -math.cos(f) * math.cos(t) * RH[1], math.sin(t) * RH[2]]) * k
    for th, n, a0, q in ((-30, 7, 104, .050), (-8, 8, 92, .058), (16, 9, 78, .060), (40, 8, 66, .060), (62, 6, 30, .062)):
        for i in range(n): it.append((sp(a0 + (360 - 2 * a0) * i / (n - 1) + rg.uniform(-5, 5), th + rg.uniform(-3, 3), .88), q * rg.uniform(.90, 1.12) * np.array([1, 1, .92])))
    for phi, th, q in ((-64, 28, .047), (-38, 39, .052), (-9, 47, .055), (20, 45, .053), (46, 36, .050), (70, 23, .046)): it.append((sp(phi, th, .91), (q * 1.12, q, q * .82)))
    it.append((sp(0, 88, .88), (.075, .075, .055))); g = puffs(it, hc - .30, hc + .31, .0105, HA, HB, HL, seed=4)
    obj('hair', g, (0, 0, NK), h, 180, paint=.03)
    prof = [(.060, NK - .008), (.094, NK - .026), (.134, NK - .050), (.156, NK - .092), (.166, .74), (.176, .66), (.188, .56), (.198, .47), (.201, .435)]; uu = np.linspace(0, len(prof) - 1, 84); prof2 = [(np.interp(q, range(len(prof)), [a for a, _ in prof]), np.interp(q, range(len(prof)), [b for _, b in prof])) for q in uu]
    fn = lambda t, u: (.008 * math.sin(t * 6 + 1) + .005 * math.sin(t * 11)) * max(0, u - .25) ** 1.2 * 1.4
    def bl(P): t = np.arctan2(P[:, 1] / .93, P[:, 0]); c = flowers(((t + math.pi / 2 + math.pi) % (2 * math.pi) - math.pi) * .182, P[:, 2]); sh = .5 + .5 * np.sin(t * 6 + 1); c = c * (1 - .16 * (1 - sh) * sstep(.75, .45, P[:, 2]))[:, None]; return c * np.where(np.abs(P[:, 2] - .452) < .003, .72, 1.)[:, None]
    g = Geo(); g.add(lathe(prof2, 210, 1.08, .93, fn=fn), bl); obj('coat', g, (0, 0, NK - .06), body, 180, solid=.010, paint=.02)
    g = Geo(); rz = lambda z: np.interp(-z, [-q for _, q in prof], [q for q, _ in prof]); ft = lambda z, o=.0: np.array([0, -(rz(z) + fn(-math.pi / 2, (NK - z) / .465)) * .93 - o, z])
    g.add((np.array([ft(z, .0045) + [x, abs(x) * .06, 0] for z in np.linspace(NK - .045, .437, 24) for x in (-.017, 0, .017)]), [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(23) for j in range(2)]), lin('#f3dcb8'))
    for z in (.835, .745, .655, .565, .485): g.add(ball(ft(z, .009), (.0105, .0055, .0105), 14), '#b5803a'); g.add(ball(ft(z, .0135), (.0055, .0030, .0055), 10), '#8a5a22')
    for s in (-1, 1): a = np.linspace(0, 1, 10); V = np.array([[s * (.012 + .088 * u) * (1 - .10 * v), -(.074 + .050 * v) * math.cos(u * 1.35) - .010 * v, NK + .004 - .052 * v * (1 - (2 * u - 1) ** 6 * .5) - .012 * u * (1 - v)] for u in a for v in np.linspace(0, 1, 6)]); Fc = [(i * 6 + j, i * 6 + j + 1, (i + 1) * 6 + j + 1, (i + 1) * 6 + j) for i in range(9) for j in range(5)]; g.add((V, Fc if s < 0 else [tuple(reversed(q)) for q in Fc]), lin('#f8e6c8'))
    obj('coatbits', g, (0, 0, NK - .06), body, 180, solid=.007, paint=.02); obj('pelvis', surf(ell((0, 0, .47), (.178, .140, .10)), (-.21, -.17, .35), (.21, .17, .60), .018, lambda P: np.broadcast_to(lin('#6d4450'), P.shape)), (0, 0, HIP), body, 180, .6)
    TR = lambda P: mix(lin('#83545f'), lin('#5d3a47'), .5 + .32 * np.sin(np.arctan2(P[:, 1], np.abs(P[:, 0]) - .09) * 5 + P[:, 2] * 8) + .2 * sstep(.4, .15, P[:, 2]))
    for s, n in ((-1, 'R'), (1, 'L')):
        sh = np.array([s * .142, .004, .815]); el = sh + [s * .078, .004, -.135]; ha = el + [s * .040, -.020, -.125]; up, lo = arm(s, n, body, sh, el, ha, skin, (.046, .042, .030)); d = el - sh; ln = np.linalg.norm(d); q = np.linspace(0, 1, 26)
        g = Geo(); v, f = tube([sh + d * (-.16 + .92 * t) for t in q], .060 + .014 * q, 46, False); g.add((v, f), lambda P: flowers((np.arctan2(P[:, 1], P[:, 0] - sh[0]) * .070), P[:, 2] + .03 * s, 9 + s)); e = sh + d * .74; g.add(tube([sh + d * t for t in (.64, .67, .77, .80)], [.0725, .0770, .0785, .0745], 30, False), '#f3dcb8'); obj('sleeve' + n, g, sh, up, 180, solid=.010, paint=.02); obj('shoulder' + n, surf(ell(sh + [-s * .006, 0, .002], (.060, .062, .058)), sh - .08, sh + .08, .011, lambda P: flowers(np.arctan2(P[:, 1], P[:, 0] - sh[0]) * .07, P[:, 2] + .03 * s, 9 + s)), sh, up, 180, .8, 0, .02)
        x = s * .088; hp, kn, an = np.array([x, 0, HIP]), np.array([x, -.004, KN]), np.array([x, .010, .064]); th = empty('leg' + n, hp, body); sn = empty('shin' + n, kn, th); w = lambda t, u: .005 * math.sin(t * 5 + 2) * u
        g = Geo(); g.add(lathe([(.070, .53), (.093, .49), (.100, .42), (.099, .34), (.094, .26), (.088, .215)], 34, c=(x, 0, 0), sy=1.02, fn=w), TR); obj('pant' + n, g, hp, th, 180, solid=.008, paint=.05, pf=16); g = Geo(); g.add(lathe([(.082, .25), (.084, .215), (.080, .165), (.077, .135)], 34, c=(x, 0, 0), sy=1.02, fn=w), TR); g.add(lathe([(.078, .168), (.0865, .163), (.0875, .135), (.0850, .122), (.077, .120)], 34, c=(x, 0, 0), sy=1.02), '#8d5c68'); obj('cuff' + n, g, kn, sn, 180, solid=.008, paint=.05, pf=16)
        limb('calf' + n, foot(x, kn, an, skin, (.044, .036)), (x - .085, -.150, .006), (x + .085, .085, .29), .0090, lambda P: mix(np.broadcast_to(skin, P.shape), lin('#ee9b7c'), .45 * sstep(-.085, -.12, P[:, 1])), kn, sn)
        g = Geo(); g.add(nets(uni(.02, ell((x, -.055, .012), (.054, .068, .0125)), ell((x, .026, .012), (.044, .050, .0125))), (x - .08, -.15, -.006), (x + .08, .10, .035), .009), lambda P: mix(lin('#c74a40'), lin('#8f2f2c'), sstep(.012, .004, P[:, 2]))); V = np.array([(x + (.0505 - .002 * abs(j - 3)) * math.cos(a), -.092 + .0105 * j, .015 + (.040 + .0028 * j) * math.sin(a)) for j in range(7) for a in np.linspace(0, math.pi, 17)]); g.add((V, [(j * 17 + i, j * 17 + i + 1, (j + 1) * 17 + i + 1, (j + 1) * 17 + i) for j in range(6) for i in range(16)]), lambda P: mix(lin('#d65a4c'), lin('#b23c36'), .5 + .5 * np.sin(P[:, 1] * 260))); obj('slipper' + n, g, kn, sn, 180, solid=.007, paint=.03)
    squash(HIP, NK, .96, .96, 1.03)
def uncle():
    HIP, KN, NK = .56, .30, 1.06; root, body = elder(None, HIP, KN); skin = lin('#e6a678'); hc = np.array([0, -.004, 1.245]); hr = np.array([.150, .158, .178]); h = empty('head', (0, 0, NK), body)
    F = uni(.06, ell(hc + [0, .004, .012], hr), *[ell(hc + [s * .060, -.074, -.064], (.072, .072, .064)) for s in (-1, 1)], ell(hc + [0, -.062, -.128], (.074, .066, .046))); K = Face(F, hc, .08, .28, .16); ns = K.on(0, -17)
    F2 = uni(.016, F, ell(ns + [0, -.003, 0], (.0265, .0225, .0205)), *[ell(ns + [s * .0205, .006, -.004], (.0140, .0135, .0120)) for s in (-1, 1)]); F2 = uni(.018, F2, *[ell(hc + [s * .164, .002, -.030], (.028, .047, .060), rot(0, 0, s * -28)) for s in (-1, 1)]); F2 = sub(F2, uni(.004, *[ell(hc + [s * .191, -.022, -.026], (.015, .028, .039), rot(0, 0, s * -28)) for s in (-1, 1)]), .008); F2 = uni(.035, F2, cap((0, .014, NK - .07), (0, .012, NK + .06), .060)); skull(K, F2, h, hc, NK, skin, -24, -17, .158, rn=.036)
    face_parts(K, h, (0, 0, NK), (26, -5, .0235, .0245, .0178, -31, 14.0), '#a39c95', .0105, '#c97f55', ((37, -11, 47, -6, 0), (37, -14, 48, -14, 0), (17, -21, 21, -33, 3.0), (3, 33, 24, 33, 0), (3, 40, 20, 40, 0)))
    HA, HB, HL = lin('#958a82'), lin('#d2c8bf'), lin('#faf3ea'); g = Geo(); it = []; rg = np.random.default_rng(3); c0 = hc + [0, .010, .005]; sd = 0      # 兩側和後腦的亂髮，頭頂光光
    def sp(phi, th, k): f, t = math.radians(phi), math.radians(th); return c0 + np.array([math.sin(f) * math.cos(t) * hr[0], -math.cos(f) * math.cos(t) * hr[1], math.sin(t) * hr[2]]) * k
    for th, n, a0, q in ((-30, 6, 120, .038), (-8, 8, 99, .046), (13, 8, 88, .047), (31, 6, 98, .037)):
        for i in range(n): it.append((sp(a0 + (360 - 2 * a0) * i / (n - 1) + rg.uniform(-4, 4), th + rg.uniform(-3, 3), 1.02), q * rg.uniform(.88, 1.12) * np.array([1, 1, .92])))
    g = puffs(it, hc - .27, hc + .27, .0095, HA, HB, HL, seed=2)
    obj('hair', g, (0, 0, NK), h, 180, paint=.03)
    T = uni(.05, ell((0, .004, .930), (.146, .102, .150)), ell((0, -.030, .770), (.152, .138, .130)), ell((0, 0, .625), (.142, .112, .10)), *[ell((s * .128, .004, .985), (.056, .054, .052)) for s in (-1, 1)]); T = uni(.03, T, cap((0, .012, 1.0), (0, .014, NK + .02), .062)); limb('torso', T, (-.24, -.21, .50), (.24, .17, 1.12), .0125, lambda P: np.broadcast_to(skin, P.shape), (0, 0, HIP), body)
    folds = lambda P: .0045 * np.sin(P[:, 2] * 88 + 2.4 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 2)) * sstep(.76, .66, P[:, 2]); TS = disp(uni(.03, T, ell((0, -.012, .655), (.170, .148, .060))), lambda P: -.0125 + folds(P)); TS = sub(TS, ell((0, -.105, 1.055), (.082, .120, .125)), .006); TS = sub(TS, ell((0, .110, 1.075), (.076, .080, .080)), .006); TS = sub(TS, uni(0, *[ell((s * .222, .0, .990), (.082, .150, .118)) for s in (-1, 1)]), .006); TS = sub(TS, rbox((0, 0, .50), (.4, .4, .105), .01), .008)
    def tc(P): c = mix(lin('#fff7ea'), lin('#e6d6bd'), sstep(.80, .62, P[:, 2]) * .55 + .25 * (.5 + .5 * np.sin(P[:, 2] * 88 + 2.4 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 2))) * sstep(.76, .66, P[:, 2])); return c
    obj('tank', surf(TS, (-.24, -.22, .56), (.24, .18, 1.12), .0085, tc), (0, 0, HIP), body, 180, .8, 1, .02)
    g = Geo(); x0 = -.112                                                                                         # 肩上的毛巾
    for off, w, z0, z1 in ((0, .046, .842, .860), (.013, .040, .878, .905)): P_ = crv([(x0 + .004, -.168 - off, z0), (x0, -.156 - off, .930), (x0 - .002, -.108 - off, 1.018), (x0 - .004, -.030, 1.060 + off), (x0 - .004, .050, 1.040 + off), (x0, .112 + off, .985), (x0 + .004, .128 + off, z1)], 40); V = np.array([p + [x * w, .010 * math.sin(x * 5 + i * .12), -.012 * x * x] for i, p in enumerate(P_) for x in np.linspace(-1, 1, 9)]); g.add((V, [(i * 9 + j, (i + 1) * 9 + j, (i + 1) * 9 + j + 1, i * 9 + j + 1) for i in range(39) for j in range(8)]), lambda Q, z0=z0: mix(mix(lin('#fbf4e6'), lin('#dfd2bd'), .5 + .5 * np.sin(Q[:, 0] * 120)), lin('#5f93bf'), sstep(.0075, .005, np.abs(Q[:, 2] - z0 - .030)) + sstep(.0045, .003, np.abs(Q[:, 2] - z0 - .046))))
    obj('towel', g, (0, 0, HIP), body, 180, solid=.012, paint=.05, pf=40)
    obj('pelvis', surf(ell((0, 0, .575), (.165, .130, .095)), (-.20, -.16, .46), (.20, .16, .69), .018, lambda P: np.broadcast_to(lin('#7f7148'), P.shape)), (0, 0, HIP), body, 180, .6); SC = lambda P: mix(lin('#96875a'), lin('#6c5f3a'), .5 + .30 * np.sin(np.arctan2(P[:, 1], np.abs(P[:, 0]) - .09) * 5 + P[:, 2] * 9) + .25 * sstep(.5, .34, P[:, 2]))
    for s, n in ((-1, 'R'), (1, 'L')):
        sh = np.array([s * .150, .004, .985]); el = sh + [s * .082, .006, -.170]; ha = el + [s * .040, -.024, -.155]; arm(s, n, body, sh, el, ha, skin, (.049, .043, .031))
        x = s * .088; hp, kn, an = np.array([x, 0, HIP]), np.array([x, -.004, KN]), np.array([x, .010, .066]); th = empty('leg' + n, hp, body); sn = empty('shin' + n, kn, th)
        g = Geo(); g.add(lathe([(.072, .63), (.096, .59), (.104, .52), (.106, .44), (.109, .37), (.110, .345)], 36, c=(x, 0, 0), sy=1.0, fn=lambda t, u: .006 * u * math.sin(t * 5 + 1)), SC); g.add(lathe([(.1095, .368), (.1130, .364), (.1135, .346), (.1095, .342)], 36, c=(x, 0, 0)), '#8a7c50')
        q = np.array([x + s * .104, -.010, .455]); g.add(nets(rbox(q, (.017, .050, .055), .010), q - .08, q + .08, .0095), '#8e8054'); q = q + [s * .004, 0, .044]; g.add(nets(rbox(q, (.019, .055, .019), .008), q - .08, q + .08, .0095), '#a3945f'); g.add(ball(q + [s * .019, 0, -.006], (.004, .0075, .0075), 10), '#5a4c2c'); obj('short' + n, g, hp, th, 180, solid=.008, paint=.06, pf=16)
        limb('thigh' + n, cap(hp, kn, .060, .050), np.minimum(hp, kn) - .08, np.maximum(hp, kn) + .08, .014, lambda P: np.broadcast_to(skin, P.shape), hp, th); limb('calf' + n, foot(x, kn, an, skin, (.049, .036)), (x - .085, -.150, .006), (x + .085, .085, .36), .0092, lambda P: mix(np.broadcast_to(skin, P.shape), lin('#dd8f62'), .45 * sstep(-.085, -.12, P[:, 1]) + .3 * np.exp(-(np.linalg.norm(P - kn - [0, -.045, 0], axis=1) / .035) ** 2)), kn, sn)
        g = Geo(); g.add(nets(uni(.02, ell((x, -.055, .012), (.054, .070, .0125)), ell((x, .026, .012), (.045, .052, .0125))), (x - .08, -.15, -.006), (x + .08, .10, .035), .009), '#3f4654'); t0 = np.array([x, -.100, .046])
        for e in (-1, 1): g.add(tube(crv([t0 + [0, -.004, -.026], t0, [x + e * .030, -.066, .064], [x + e * .050, -.024, .034], [x + e * .050, -.006, .016]], 14), np.linspace(.0075, .0095, 14), 8), '#59606f')
        obj('slipper' + n, g, kn, sn, 180, paint=.03)
    squash(HIP, NK, .95, .95, 1.03)
