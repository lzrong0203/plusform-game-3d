# 阿嬤、阿伯（圓滾滾版）：照 elders_cute_turn 量的比例。臉型、五官位置跟主角同一套，縮小搬過來，看起來才像同一家做的公仔
from kit import *
from girl2 import FACE as GF, blob
from elders import flowers
def curls(g, items, c, A, B, H, seed=1, turns=.80):
    """一球一球的大捲：每顆是胖胖的管子繞一圈多、往外收。items：[(位置, 半徑)]"""
    rg = np.random.default_rng(seed)
    for p, r in items:
        p = np.array(p, float); N = p - c; N /= np.linalg.norm(N); e1 = np.cross(N, [0, 0, 1.]); e1 = e1 / np.linalg.norm(e1) if np.linalg.norm(e1) > .1 else np.array([1., 0, 0]); e2 = np.cross(N, e1); a0 = rg.uniform(0, 6.28); d = rg.choice([-1, 1]); n = 26; u = np.linspace(0, 1, n); an = a0 + d * u * turns * 2 * math.pi; R = r * (.66 - .52 * u)
        P = [p + (e1 * math.cos(a) + e2 * math.sin(a)) * q + N * r * (.02 + .50 * v) for a, q, v in zip(an, R, u)]; tb = r * (.60 - .10 * u) * np.sqrt(np.clip(1 - (2 * np.clip(u, 0, .5) - .0 - 1) ** 6 * .6, .05, 1)); tone = rg.uniform(.96, 1.05)
        g.add(ball(p - N * r * .10, (r * .98,) * 3, 14), A * tone); g.add(tube(P, tb, 14), lambda V, p=p, N=N, r=r, tone=tone: mix(mix(A, B, sstep(-.30, .45, ((V - p) @ N) / r)), H, sstep(.55, 1.05, ((V - p) @ N) / r) * .75) * tone); g.add(ball(P[-1], (tb[-1],) * 3, 12), mix(B, H, .7) * tone)
class Person:
    def __init__(s, HIP, NECK, k, chin, skin, blush, bald=False, eye=1.):
        s.big = eye; s.bush = bald; s.HIP, s.NK, s.k, s.chin, s.skin, s.blush = HIP, NECK, k, chin, skin, blush; reset(); PARTS.clear(); s.root = empty('root'); s.body = empty('body', (0, 0, HIP), s.root); s.h = empty('head', (0, 0, NECK), s.body)
        G_ = uni(.05, GF, ell((0, .004, 1.060), (.228, .214, .182))) if bald else GF; s.F = lambda P: G_((P - [0, 0, chin]) / k + [0, 0, .764]) * k; s.K = Face(s.F, s.T((0, -.020, .955)), .10 * k, .36 * k, .205 * k)
    def T(s, p): return (np.array(p, float) - [0, 0, .764]) * s.k + [0, 0, s.chin]
    def head(s, brow, brow_th, ear=1., nose=1., iris='#a3643a', brow_dy=0.):
        k, T, K, h, NK, pv = s.k, s.T, s.K, s.h, s.NK, (0, 0, s.NK); no = K.on(0, -7.5); E = ear * k
        ears = [ell(T((q * .238, .0, .890)), np.array((.040, .030, .058)) * E, rot(0, q * 14, q * -26)) for q in (-1, 1)]; inner = [ell(T((q * .238, .0, .890)) + np.array([q * .020, -.030, -.002]) * E, np.array((.020, .020, .036)) * E, rot(0, q * 14, q * -26)) for q in (-1, 1)]
        f = uni(.012, uni(.022, s.F, *ears), ell(no + [0, .002, 0], np.array((.0200, .0175, .0160)) * k * nose)); f = sub(f, uni(.004, *inner), .010); f = uni(.03, f, cap((0, .010, NK - .06), (0, .005, NK + .05), .056)); bl = [K.on(q * 43, -21) for q in (-1, 1)]
        def col(P):
            c = mix(s.skin, s.skin * [.92, .74, .64], sstep(s.chin + .02, s.chin - .03, P[:, 2]))
            for b in bl: c = mix(c, s.blush, .92 * np.exp(-(np.linalg.norm((P - b) * [1, .8, 1.15], axis=1) / (.062 * k)) ** 2))
            c = mix(c, s.blush, .60 * np.exp(-(np.linalg.norm(P - no, axis=1) / (.024 * k)) ** 2)); return mix(c, s.blush, .45 * sstep(.232 * k, .262 * k, np.abs(P[:, 0])))
        c = T((0, -.02, 1.0)); o = obj('skull', surf(f, c - [.28, .25, .33], c + [.28, .23, .28], .0118, col), pv, h, 180, .8, 1, .012); o['aomin'] = .82; o['ball'] = [0., -.005, float(T((0, 0, .945))[2]) - NK, .70, .235 * k]
        fl = lambda n, g, q=pv: flat(obj(n, g, q, h, 180, paint=0)); ez = K.on(32, 2)[2]; a = np.linspace(-1, 1, 19); DK = '#2a1510'
        g = Geo(); [K.eye(g, q, 31.0, .5, .0385 * k * s.big, .0440 * k * s.big, .0285 * k * s.big, iris, '#4a2415', False, 0, (.62, .90), False, .92, 1.0, .0, .95, 1.34, .08) for q in (-1, 1)]; fl('eyes', g, (0, 0, ez))
        g = Geo(); [line(g, K.onv(q * (31 + 11 * a), -2.5 + 8.6 * (1 - a * a), .0040), .0066 * k, DK, 8, ta=.35) for q in (-1, 1)]; fl('eyesHappy', g, (0, 0, ez)); g = Geo(); [line(g, K.onv(q * (31 + 11 * a), 1.0 - 5.6 * (1 - a * a), .0040), .0062 * k, DK, 8, ta=.35) for q in (-1, 1)]; fl('eyesShut', g, (0, 0, ez))
        for q, n in ((-1, 'R'), (1, 'L')):
            if s.bush: B = K.onv(q * (30 + 10.5 * np.linspace(-1, 1, 7)), 25.5 + 4.0 * (1 - np.linspace(-1, 1, 7) ** 2), .006); obj('brow' + n, Geo().add(nets(uni(.010, *[ell(b, np.array([.0215, .0130, .0165]) * w) for b, w in zip(B, (.70, .95, 1.08, 1.12, 1.05, .90, .66))]), B.min(0) - .035, B.max(0) + .035, .0062), brow), K.on(q * 30, 25), h, 180, paint=0); continue
            g = Geo(); line(g, K.onv(q * (30 + 10.5 * a), 22.5 + brow_dy + 4.4 * (1 - (a + .1) ** 2), .0046 + brow_th * .35), brow_th, brow, 10, ta=.45); fl('brow' + n, g, K.on(q * 30, 25))
        g = Geo(); [line(g, K.onv(q * np.linspace(47, 54, 7), y0 + (y1 - y0) * np.linspace(0, 1, 7), .0010), .0022, s.skin * [.78, .55, .45], ta=.2) for q in (-1, 1) for y0, y1 in ((1, 4), (-3, -4))]; fl('face', g)
        P = dict(tong=(.80, .66), deep='#a23a34', pink='#ff8f8a'); g = Geo(); K.mouth(g, 15.2, lambda u: 2.4 * u * u, lambda u: -18.0 * (1 - np.abs(u) ** 2.3) ** .58 + 2.4 * u * u, False, -17.0, **P); fl('mouthOpen', g)
        g = Geo(); line(g, [K.on(u * 13.0, -25.0 + 5.0 * u * u, .0044) for u in np.linspace(-1, 1, 15)], .0056 * k, '#9a4436', 8, ta=.35); fl('mouthSoft', g); g = Geo(); K.mouth(g, 5.5, lambda u: 3.0 * (1 - u * u) ** .6, lambda u: -5.0 * (1 - np.abs(u) ** 2.2) ** .7, False, -23.5, **P); fl('mouthOh', g)
    def arm(s, q, n, sh, el, wr, r=(.055, .051, .043)):
        sh, el, wr = np.array(sh), np.array(el), np.array(wr); up = empty('arm' + n, sh, s.body); lo = empty('fore' + n, el, up); c = wr + [q * .008, -.006, -.050]; tip = s.skin * [.97, .84, .76]; fc = lambda P: mix(np.broadcast_to(s.skin, P.shape), tip, .5 * sstep(c[2], c[2] - .05, P[:, 2]))
        blob('upper' + n, cap(sh, el, r[0], r[1]), np.minimum(sh, el) - .08, np.maximum(sh, el) + .08, .015, fc, sh, up)
        f = uni(.006, uni(.014, cap(el, wr, r[1], r[2]), ell(c, (.047, .050, .054))), *[cap(c + [q * .004, -.030 + .020 * i, -.020], c + [-q * .006, -.028 + .019 * i, -.046 + (.006 if i in (0, 3) else 0)], .0165, .0145) for i in range(4)], cap(c + [-q * .012, -.036, .016], c + [-q * .028, -.050, -.012], .0155, .0135)); blob('hand' + n, f, np.minimum(el, c) - .10, np.maximum(el, c) + .09, .0105, fc, el, lo); return up, lo
    def leg(s, q, n, x, kz, r): hp, kn = np.array([x, 0, s.HIP]), np.array([x, -.002, kz]); th = empty('leg' + n, hp, s.body); sn = empty('shin' + n, kn, th); f = uni(.006, uni(.035, cap(kn, (x, .004, .060), r, r * .92), ell((x, -.030, .050), (.054, .084, .034))), *[ell((x + d, -.116 + abs(d) * .50, .044), (.0160, .0210, .0165)) for d in (-.045, -.0225, 0, .0225, .045)]); blob('calf' + n, f, (x - .10, -.165, .010), (x + .10, .09, kz + .09), .0125, lambda P: np.broadcast_to(s.skin, P.shape), kn, sn); return hp, kn, th, sn
def sole(g, x, top, side): g.add(nets(uni(.03, ell((x, -.062, .020), (.078, .092, .020)), ell((x, .035, .020), (.066, .068, .020))), (x - .10, -.18, -.010), (x + .10, .13, .055), .0110), lambda P: np.where((P[:, 2] > .031)[:, None], lin(top), lin(side)))
def grandma():
    s = Person(.50, .930, .80, .925, lin('#ffd0ac'), lin('#ff9a7c')); s.head('#a3968f', .0070); HIP, NK, h, body, K, T, k = s.HIP, s.NK, s.h, s.body, s.K, s.T, s.k; g = Geo()
    for q in (-1, 1): a = np.linspace(0, 2 * math.pi, 37); g.add(tube(K.onv(q * 31 + 17.0 * np.cos(a), .5 + 17.0 * np.sin(a), .020), .0037, 8, False), '#a8813f'); g.add(tube(np.vstack([K.onv([q * 48], [2], .020), K.onv([q * 62], [1], .018), [T((q * .232, .0, .930))]]), .0042, 6), '#a8813f')
    g.add(tube(K.onv(np.linspace(-14, 14, 9), 2.0 + 3.0 * np.cos(np.linspace(-1.5, 1.5, 9)), .021), .0044, 6), '#a8813f'); obj('glasses', g, (0, 0, NK), h, 180, paint=.0)
    HA, HB, HL = lin('#a2938e'), lin('#c2b5b1'), lin('#dcd3cd'); c0 = T((0, .045, 1.000)); RH = np.array([.278, .244, .262]) * k; base = sub(ell(c0, RH * .97), uni(.02, ell(T((0, -.215, .925)), (.205, .17, .185)), rbox(T((0, 0, .60)), (.5, .5, .24), .02)), .02); obj('hairbase', surf(base, c0 - .30, c0 + .30, .016, lambda P: HA * 1.05), (0, 0, NK), h, 180, .6, 1, .03)
    rg = np.random.default_rng(8); it = []
    def sp(phi, th, m): f, t = math.radians(phi), math.radians(th); return c0 + np.array([math.sin(f) * math.cos(t) * RH[0], -math.cos(f) * math.cos(t) * RH[1], math.sin(t) * RH[2]]) * m
    for th, n, a0, r in ((-34, 5, 106, .098), (0, 6, 94, .112), (34, 5, 90, .112), (62, 3, 90, .108)):
        for i in range(n): it.append((sp(a0 + (360 - 2 * a0) * i / (n - 1) + rg.uniform(-4, 4), th + rg.uniform(-3, 3), .96), r * rg.uniform(.94, 1.10) * np.array([1, 1, .94])))
    for phi, th, r in ((-66, 28, .078), (-34, 47, .084), (6, 54, .088), (44, 42, .082), (70, 22, .072)): it.append((sp(phi, th, 1.0), (r, r, r)))
    it += [(sp(-60, 68, .94), (.080, .080, .064)), (sp(60, 68, .94), (.080, .080, .064)), (sp(180, 78, .94), (.085, .085, .064))]; g = Geo(); curls(g, [(p, r[0]) for p, r in it], c0, HA, HB, HL, 4); obj('hair', g, (0, 0, NK), h, 180, .62, paint=.0)
    prof = [(.066, NK - .012), (.104, NK - .030), (.140, NK - .058), (.158, NK - .110), (.166, .760), (.176, .690), (.188, .610), (.196, .540), (.198, .505)]; uu = np.linspace(0, len(prof) - 1, 52); prof2 = [(np.interp(q, range(len(prof)), [a for a, _ in prof]), np.interp(q, range(len(prof)), [b for _, b in prof])) for q in uu]; fn = lambda t, u: .006 * math.sin(t * 5 + 1) * max(0, u - .35)
    fz = lambda U, V, sd=5: mix(flowers(U * .74, V * .74 + .10, sd), lin('#f3dfc4'), .13); wrap = lambda t: ((t + math.pi / 2 + math.pi) % (2 * math.pi) - math.pi)
    g = Geo(); g.add(lathe(prof2, 124, 1.08, .94, fn=fn), lambda P: fz(wrap(np.arctan2(P[:, 1] / .94, P[:, 0])) * .190, P[:, 2])); obj('coat', g, (0, 0, NK - .06), body, 180, solid=.016, paint=.0)
    CR = lin('#f7e6c8'); g = Geo(); rz = lambda z: np.interp(-z, [-q for _, q in prof], [q for q, _ in prof]); ft = lambda z, o=.0: np.array([0, -rz(z) * .94 - o, z]); g.add(tube([ft(z, .016) for z in np.linspace(NK - .05, .510, 16)], .0120, 8), CR); g.add(tube([(1.08 * .205 * math.cos(t), .94 * .205 * math.sin(t), .506) for t in np.linspace(0, 2 * math.pi, 48)], .0095, 8, False), lin('#ecd3aa'))
    for z in (.835, .740, .645, .555): g.add(ball(ft(z, .029), (.0145, .0080, .0145), 14), '#b07a34')
    for q in (-1, 1): g.add(nets(uni(.010, cap((q * .020, -.094, NK - .030), (q * .080, -.074, NK - .034), .024, .022), cap((q * .080, -.074, NK - .034), (q * .104, -.010, NK - .018), .022, .020), cap((q * .104, -.010, NK - .018), (q * .070, .070, NK - .006), .020, .019)), (-.16, -.15, NK - .10), (.16, .12, NK + .04), .0095), CR)
    obj('coatbits', g, (0, 0, NK - .06), body, 180, paint=.0); TR, TR2 = lin('#7d5563'), lin('#5f3e4c'); obj('pelvis', surf(ell((0, 0, .505), (.192, .160, .085)), (-.23, -.19, .40), (.23, .19, .61), .020, lambda P: np.broadcast_to(TR2, P.shape)), (0, 0, HIP), body, 180, .6)
    for q, n in ((-1, 'R'), (1, 'L')):
        sh, el, wr = np.array([q * .142, .004, .825]), np.array([q * .222, .002, .700]), np.array([q * .256, -.012, .590]); up, lo = s.arm(q, n, sh, el, wr); e = sh + (el - sh) * .72; ax = (el - sh) / np.linalg.norm(el - sh); e1 = np.cross(ax, [0, 1., 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1)
        g = Geo(); g.add(nets(cap(sh, e, .074, .080), np.minimum(sh, e) - .10, np.maximum(sh, e) + .10, .0085), lambda P: fz(np.arctan2(P[:, 1], P[:, 0] - sh[0]) * .080, P[:, 2] + .05 * q, 9 + q)); g.add(tube([e + ax * .050 + (e1 * math.cos(t) + e2 * math.sin(t)) * .062 for t in np.linspace(0, 2 * math.pi, 31)], .0165, 10, False), CR); obj('sleeve' + n, g, sh, up, 180, paint=.0)
        x = q * .100; hp, kn, th, sn = s.leg(q, n, x, .270, .048); g = Geo(); g.add(lathe([(.075, .575), (.098, .530), (.108, .460), (.108, .380), (.102, .300), (.098, .235)], 32, c=(x, 0, 0), sy=1.02), lambda P: mix(TR, TR2, .35 + .25 * np.sin(np.arctan2(P[:, 1], np.abs(P[:, 0]) - .1) * 4))); obj('pant' + n, g, hp, th, 180, solid=.012, paint=.0)
        g = Geo(); g.add(lathe([(.092, .290), (.094, .240), (.090, .185)], 32, c=(x, 0, 0), sy=1.02), TR); g.add(tube([(x + .096 * math.cos(t), .098 * math.sin(t), .190) for t in np.linspace(0, 2 * math.pi, 33)], .0190, 10, False), lin('#8d6572')); obj('cuff' + n, g, kn, sn, 180, solid=.010, paint=.0)
        g = Geo(); sole(g, x, '#e07a68', '#b8402f'); g.add(nets(sub(uni(.02, *[cap((x - .066, y, .026), (x + .066, y, .026), .012) for y in (-.09,)], ell((x, -.066, .034), (.080, .060, .066))), uni(.0, ell((x, -.066, .026), (.064, .10, .056)), rbox((x, -.06, -.02), (.2, .2, .040), .005)), .006), (x - .11, -.17, .0), (x + .11, .03, .13), .0085), '#d9513f'); obj('slipper' + n, g, kn, sn, 180, paint=.0)
    toon(NK, .09, .48, .045, .07, 1.20)
def toon(NK, z0, z1, dz, wide, big):
    """頭放大、腿縮短、身體寬一點，三個人站在一起才像同一套公仔"""
    warp(lambda P: np.stack([P[:, 0] * (1 + wide * sstep(.12, .35, P[:, 2]) * sstep(NK, NK - .12, P[:, 2])), P[:, 1], np.interp(P[:, 2], [-1, z0, z1, 3], [-1, z0, z1 - dz, 3 - dz])], 1)); grow('head', big)
def uncle():
    s = Person(.620, 1.060, .80, 1.050, lin('#f6c094'), lin('#f58d66'), True, 1.16); s.head('#e6ded6', .0180, 1.48, 1.35, brow_dy=3.6); HIP, NK, h, body, K, T, k = s.HIP, s.NK, s.h, s.body, s.K, s.T, s.k
    HA, HB, HL = lin('#c4b8ae'), lin('#ded5cc'), lin('#f1ebe3'); c0 = T((0, .030, .985)); RH = np.array([.232, .216, .240]) * k; it = []; rg = np.random.default_rng(3)
    def sp(phi, th, m): f, t = math.radians(phi), math.radians(th); return c0 + np.array([math.sin(f) * math.cos(t) * RH[0], -math.cos(f) * math.cos(t) * RH[1], math.sin(t) * RH[2]]) * m
    for th, n, a0, r in ((-32, 5, 114, .072), (2, 6, 100, .086), (36, 5, 104, .080)):
        for i in range(n): it.append((sp(a0 + (360 - 2 * a0) * i / (n - 1) + rg.uniform(-4, 4), th + rg.uniform(-3, 3), 1.04), r * rg.uniform(.94, 1.12) * np.array([1, 1, .94])))
    g = Geo(); curls(g, [(p, r[0]) for p, r in it], c0, HA, HB, HL, 2); obj('hair', g, (0, 0, NK), h, 180, paint=.0)
    TB = uni(.05, ell((0, .004, .905), (.158, .120, .150)), ell((0, -.046, .745), (.188, .182, .146)), ell((0, 0, .630), (.165, .135, .090)), *[ell((q * .146, .004, .960), (.062, .062, .058)) for q in (-1, 1)]); TB = uni(.03, TB, cap((0, .012, .98), (0, .010, NK + .01), .062)); blob('torso', TB, (-.26, -.28, .52), (.25, .19, 1.09), .0150, lambda P: np.broadcast_to(s.skin, P.shape), (0, 0, HIP), body, .7)
    TS = disp(uni(.03, TB, ell((0, -.016, .655), (.188, .166, .060))), lambda P: -.0150); TS = sub(TS, ell((0, -.130, 1.050), (.086, .120, .120)), .008); TS = sub(TS, ell((0, .115, 1.075), (.080, .080, .085)), .008); TS = sub(TS, uni(0, *[ell((q * .232, 0, .985), (.082, .160, .120)) for q in (-1, 1)]), .008); TS = sub(TS, rbox((0, 0, .50), (.4, .4, .112), .01), .010); obj('tank', surf(TS, (-.26, -.28, .58), (.25, .20, 1.10), .0105, lambda P: mix(lin('#fff8ec'), lin('#ead9c0'), sstep(.80, .62, P[:, 2]) * .5)), (0, 0, HIP), body, 180, .8, 1, .012)
    g = Geo(); x0 = -.118; P_ = crv([(x0 + .004, -.234, .770), (x0, -.226, .860), (x0 - .002, -.158, .975), (x0 - .004, -.040, 1.040), (x0 - .004, .060, 1.022), (x0, .135, .950), (x0 + .004, .150, .860)], 40); V = np.array([p + [x * .050, .010 * math.sin(x * 5 + i * .12), -.012 * x * x] for i, p in enumerate(P_) for x in np.linspace(-1, 1, 9)]); g.add((V, [(i * 9 + j, (i + 1) * 9 + j, (i + 1) * 9 + j + 1, i * 9 + j + 1) for i in range(39) for j in range(8)]), lambda Q: mix(lin('#fffaf0'), lin('#3d6cc2'), sstep(.0105, .008, np.abs(Q[:, 2] - .802)) + sstep(.0105, .008, np.abs(Q[:, 2] - .834)))); obj('towel', g, (0, 0, HIP), body, 180, solid=.028, paint=.0)
    S1, S2 = lin('#97895a'), lin('#776b42'); obj('pelvis', surf(ell((0, 0, .625), (.186, .156, .080)), (-.23, -.19, .52), (.23, .19, .73), .020, lambda P: np.broadcast_to(S2, P.shape)), (0, 0, HIP), body, 180, .6)
    for q, n in ((-1, 'R'), (1, 'L')):
        s.arm(q, n, (q * .160, .004, .945), (q * .232, .002, .795), (q * .262, -.014, .665), (.059, .055, .047)); x = q * .104; hp, kn, th, sn = s.leg(q, n, x, .330, .054); blob('thigh' + n, cap(hp, kn, .062, .056), hp - [.09, .09, .37], hp + [.09, .09, .08], .018, lambda P: np.broadcast_to(s.skin, P.shape), hp, th)
        g = Geo(); g.add(lathe([(.078, .695), (.104, .645), (.114, .560), (.119, .460), (.122, .375)], 34, c=(x, 0, 0)), lambda P: mix(S1, S2, .35 + .25 * np.sin(np.arctan2(P[:, 1], np.abs(P[:, 0]) - .1) * 4))); g.add(tube([(x + .124 * math.cos(t), .124 * math.sin(t), .376) for t in np.linspace(0, 2 * math.pi, 33)], .0150, 10, False), S1 * 1.12); p = np.array([x + q * .112, -.020, .500]); g.add(nets(rbox(p, (.024, .054, .058), .016), p - .10, p + .10, .011), S1 * 1.02); p = p + [q * .006, 0, .048]; g.add(nets(rbox(p, (.026, .060, .022), .012), p - .10, p + .10, .011), S1 * 1.15); obj('short' + n, g, hp, th, 180, solid=.012, paint=.0)
        g = Geo(); sole(g, x, '#5a6172', '#3c4250'); t0 = np.array([x, -.112, .062])
        for e in (-1, 1): g.add(tube(crv([t0 + [0, -.004, -.034], t0, [x + e * .040, -.074, .088], [x + e * .064, -.024, .050], [x + e * .066, .000, .024]], 16), np.linspace(.0105, .0130, 16), 8), '#4b5262')
        obj('slipper' + n, g, kn, sn, 180, paint=.0)
    toon(NK, .10, .60, .065, .06, 1.25)
