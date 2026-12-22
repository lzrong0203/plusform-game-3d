# 主角：蓬鬆短髮、會笑、黃雨衣、藍白拖（12/22 Steve：「小女孩是主角，可以更可愛更棒一點」）
from kit import *
SKIN = lin('#f9c9a4'); BLUSH = lin('#ee7f68'); Y1, Y2, Y3 = lin('#f8b52e'), lin('#d3851a'), lin('#ffcf68'); rng = np.random.default_rng(5)
HIP, NECK = .52, .985; HC = np.array([0, -.004, 1.172]); HR = np.array([.146, .158, .170])
def ddir(yaw, pitch): y, p = math.radians(yaw), math.radians(pitch); return np.array([math.sin(y) * math.cos(p), -math.cos(y) * math.cos(p), math.sin(p)])
# ---- 頭：圓臉、臉頰鼓、下巴小 ----
CHEEK = [HC + [s * .058, -.076, -.052] for s in (-1, 1)]
FACE = uni(.06, ell(HC + [0, .006, .012], HR), *[ell(c, (.067, .068, .060)) for c in CHEEK], ell(HC + [0, -.068, -.114], (.046, .054, .042)))
K = Face(FACE, HC, .08, .26, .158); on, onv = K.on, K.onv
def one_eye(g, s): K.eye(g, s, 30.0, -3.0, .0335, .0290, .0238, '#9a5a2a', '#3a1c0e', True, 0, (.58, .68), True, .80, .80, .10, .86)
def mouth(g, *a, **k): K.mouth(g, *a, **k)
def head(body):
    h = empty('head', (0, 0, NECK), body)
    f = uni(.018, FACE, ell(on(0, -14.0) + [0, -.0015, 0], (.0145, .0125, .0112)), *[ell(HC + [s * .160, .004, -.036], (.027, .040, .046), rot(0, s * 17, s * -24)) for s in (-1, 1)]); f = sub(f, uni(.004, *[ell(HC + [s * .184, -.020, -.031], (.015, .024, .031), rot(0, s * 17, s * -24)) for s in (-1, 1)]), .008); f = uni(.03, f, cap((0, .012, NECK - .075), (0, .010, NECK + .06), .040))
    bl = [on(s * 43, -24) for s in (-1, 1)]; nose = on(0, -14.0)
    def col(P):
        c = mix(SKIN, SKIN * [.86, .62, .52], sstep(HC[2] - .118, HC[2] - .165, P[:, 2]) * sstep(-.125, -.085, P[:, 1]))
        for b in bl: c = mix(c, BLUSH, .62 * np.exp(-(np.linalg.norm((P - b) * [1, 1, 1.25], axis=1) / .040) ** 2))
        c = mix(c, BLUSH, .62 * np.exp(-(np.linalg.norm(P - nose, axis=1) / .017) ** 2)); c = mix(c, lin('#c9785a'), .75 * np.exp(-(np.linalg.norm((P - nose - [0, .004, -.0125]) * [.75, .6, 1.9], axis=1) / .0085) ** 2)); return mix(c, lin('#f2a184'), .55 * sstep(.146, .172, np.abs(P[:, 0])))
    o = obj('skull', surf(f, HC - [.24, .22, .30], HC + [.24, .22, .22], .0105, col), (0, 0, NECK), h, 180, .85, 1, .012); o['aomin'] = .80; o['ball'] = [0., float(HC[1]) + .015, float(HC[2] - NECK) - .010, .72, .185]
    g = Geo(); [one_eye(g, s) for s in (-1, 1)]; ez = on(30, -3)[2]; flat(obj('eyes', g, (0, 0, ez), h, 180, paint=0))
    g = Geo()
    for s in (-1, 1): line(g, onv(s * (30 + 12 * np.linspace(-1, 1, 17)), -6.5 + 7.0 * (1 - np.linspace(-1, 1, 17) ** 2), .0036), .0048, '#2a1510', ta=.35)
    flat(obj('eyesHappy', g, (0, 0, ez), h, 180, paint=0))
    g = Geo(); a = np.linspace(-1, 1, 17)
    for s in (-1, 1): line(g, onv(s * (30 + 11.5 * a), -4.5 - 4.0 * (1 - a * a), .0034), .0044, '#2a1510', ta=.35)
    flat(obj('eyesShut', g, (0, 0, ez), h, 180, paint=0))
    for s, n in ((-1, 'R'), (1, 'L')): g = Geo(); line(g, onv(s * (29 + 11 * a), 18.0 + 3.0 * (1 - (a + .15) ** 2), .0044), .0043, '#55331f', 8, ta=.22); flat(obj('brow' + n, g, on(s * 29, 19), h, 180, paint=0))
    g = Geo(); mouth(g, 20.0, lambda u: 4.6 * u * u, lambda u: -15.5 * (1 - np.abs(u) ** 2.3) ** .72 + 4.6 * u * u, True, -25.5, tz=1.35); flat(obj('mouthOpen', g, (0, 0, NECK), h, 180, paint=0))
    g = Geo(); line(g, [on(u * 16.0, -33.0 + 6.2 * u * u, .0040) for u in np.linspace(-1, 1, 13)], .0042, '#a2463a', ta=.35); flat(obj('mouthSoft', g, (0, 0, NECK), h, 180, paint=0))
    g = Geo(); mouth(g, 4.0, lambda u: 2.4 * (1 - u * u) ** .6, lambda u: -3.4 * (1 - np.abs(u) ** 2.2) ** .7, False, -33); flat(obj('mouthOh', g, (0, 0, NECK), h, 180, paint=0))
    hair(h); return h
# ---- 頭髮：一撮一撮 ----
HA, HB, HL = lin('#452a1f'), lin('#6e4731'), lin('#8f6649'); RH = np.array([.180, .186, .210])
def lock(g, pts, W, T=.42, seed=0, dark=0., ring=.42, tip=.30, c=None, bl=.16): strand(g, pts, W, HC + [0, .01, 0] if c is None else c, T, seed, dark, ring, tip, HA, HB, HL, K=14 if W > .038 else 9, blunt=bl)
def fall(phi, k=1., drop=.170, flick=.25, swirl=8, p0=78, tuck=.10, n=17, a=.46):
    """從頭頂的髮旋沿著頭往下，過了耳朵高度直直垂下，尾端往外翹"""
    P = []
    for i in range(n):
        u = i / (n - 1); f = phi + swirl * u + 4.5 * math.sin(phi * .9 + u * 5.2) * u * u
        if u < a: th = p0 * (1 - math.sin(u / a * math.pi / 2)); m, z = math.cos(math.radians(th)), RH[2] * k * math.sin(math.radians(th))
        else: v = (u - a) / (1 - a); m = 1 - tuck * math.sin(min(1, v * 1.35) * math.pi / 2) ** 2 + flick * v ** 3.2; z = -drop * v ** .95
        r = math.radians(f); P.append(HC + [math.sin(r) * RH[0] * k * m, -math.cos(r) * RH[1] * k * m + .012, z + .004])
    return P
def hair(h):
    pv = (0, 0, NECK); capf = sub(sub(ell(HC + [0, .012, .010], RH * [1.0, 1.0, 1.0]), ell(HC + [0, -.150, -.055], (.205, .185, .180)), .02), rbox(HC + [0, 0, -.36], (.5, .5, .235), .02), .03)
    o = obj('hairbase', surf(capf, HC - .26, HC + .26, .014, lambda P: mix(HA * .80, HA * 1.0, sstep(HC[2] - .1, HC[2] + .18, P[:, 2]))), pv, h, 180, .6, 1, .04)
    top = Geo(); grp = {'hairL': Geo(), 'hairR': Geo(), 'hairB': Geo()}; sd = 0
    for ly, (cnt, k, W, a0, dk) in enumerate(((13, .985, .056, 104, .18), (19, 1.050, .040, 100, .04), (19, 1.095, .030, 98, 0.), (12, 1.130, .018, 101, 0.))):       # 四層：裡面大塊，外面越來越細、不規則
        for i in range(cnt):
            j = rng.uniform(-1, 1); q = rng.uniform(-1, 1); phi = a0 + (360 - 2 * a0) * (i + (.30 * q if 0 < i < cnt - 1 else 0)) / (cnt - 1); sd += 1; side = 'hairL' if phi < 134 else 'hairR' if phi > 226 else 'hairB'; e = 1 if phi > 180 else -1; edge = abs(phi - 180) / 82
            lock(grp[side], fall(phi, k + .014 * j, (.158, .180, .172, .160)[ly] + .026 * q - .010 * edge, (-.20, -.24, -.22, -.10)[ly] + .06 * j, 8 * j - e * 6 * edge, tuck=-.33 - .05 * edge ** 2, n=20), W * (1 + .28 * q), .42, sd, dk, tip=.55, bl=(.5, .5, .42, .20)[ly])
    for s, sidek in ((-1, 'hairR'), (1, 'hairL')): lock(top, fall(s * 64, 1.04, .118, -.06, s * 5, tuck=-.10, n=18, a=.58), .030, .42, 50 + s, 0, .5, .3); lock(top, fall(s * 68, 1.07, .070, .02, s * 1, tuck=-.08, n=18, a=.60), .017, .42, 53 + s, 0, .5, .3)                    # 耳朵前面一小撮
    def bang(phi0, phi1, end, k, W, sd, lift=.0, p0=80):
        P = []
        for i in range(16): u = i / 15; f = math.radians(phi0 + (phi1 - phi0) * u ** 1.6); th = math.radians(p0 + (end - p0) * u ** .94); m = k + .050 * math.sin(u * math.pi) + lift * u ** 3; P.append(HC + [math.sin(f) * math.cos(th) * RH[0] * m, -math.cos(f) * math.cos(th) * RH[1] * m, math.sin(th) * RH[2] * m + .004])
        lock(top, P, W, .32, sd, 0, .46, .34, bl=.06)
    for i, q in enumerate(((-26, -50, 29, 1.02, .046, .0), (-16, -27, 31, 1.02, .046, .0), (-8, -4, 32, 1.02, .046, .0), (0, 18, 31, 1.02, .046, .0), (12, 42, 28, 1.02, .046, .0),                                      # 底層
        (-13, -17, 25, 1.045, .026, .03), (-14, -27, 21, 1.05, .024, .05), (-16, -38, 13, 1.06, .026, .05), (-20, -49, 17, 1.07, .022, .06), (-25, -60, 6, 1.05, .030, .04), (-32, -70, 1, 1.05, .032, .03),
        (-10, -3, 22, 1.06, .023, .06), (-8, 9, 14, 1.05, .027, .05), (-4, 19, 20, 1.07, .021, .07), (0, 29, 12, 1.055, .027, .05), (6, 39, 17, 1.07, .022, .07), (12, 49, 8, 1.055, .029, .05), (20, 59, 12, 1.07, .023, .05), (28, 68, 2, 1.05, .032, .03),
        (-13, -24, 17, 1.085, .0095, .07), (-18, -46, 10, 1.085, .0100, .08), (2, 21, 15, 1.085, .0100, .07), (9, 37, 10, 1.09, .0095, .08), (22, 54, 4, 1.09, .0100, .09),
        (46, 78, 6, 1.045, .042, .02), (-46, -78, 6, 1.045, .042, .02), (62, 95, 10, 1.055, .046, .03), (-62, -95, 10, 1.055, .046, .03))): bang(*q[:5], 80 + i, q[5])
    obj('hairtop', top, pv, h, 180, paint=.03)
    for n, c in grp.items(): obj(n, c, HC + {'hairL': [.03, .01, .215], 'hairR': [-.03, .01, .215], 'hairB': [0, .04, .215]}[n], h, 180, paint=.03)
    g = Geo(); r = HC + [.012, .010, RH[2] * 1.02]                                                             # 頭頂翹起來的一撮
    lock(g, crv([r + [.000, 0, -.01], r + [.004, -.004, .022], r + [.020, -.010, .044], r + [.044, -.016, .050], r + [.064, -.020, .038]]), .0115, .6, 7, ring=.5, tip=.2, c=r + [.05, 0, -.02]); lock(g, crv([r + [-.004, .004, -.01], r + [-.008, .006, .014], r + [-.020, .008, .026], r + [-.036, .010, .024]]), .0085, .6, 8, ring=.5, tip=.2, c=r + [-.05, 0, -.02]); obj('ahoge', g, r, h, 180, paint=.02)
    g = Geo(); p = HC + np.array([.166, -.112, .082]); Rn = rot(8, 0, 52)                                      # 紅色蝴蝶結
    for s in (-1, 1): g.add(nets(uni(.008, ell(p + Rn @ np.array([s * .026, 0, .004]), (.024, .013, .021), Rn @ rot(0, s * -16, 0)), ell(p + Rn @ np.array([s * .012, 0, 0]), (.014, .011, .011), Rn)), p - .075, p + .075, .0065), lambda P: mix(lin('#e8402f'), lin('#b3271f'), sstep(.018, .004, np.linalg.norm(P - p, axis=1)) * .8)); g.add(tube([p, p + Rn @ np.array([s * .012, -.002, -.024]), p + Rn @ np.array([s * .022, -.001, -.044])], [.006, .0095, .003], 6), '#d23427')
    g.add(ball(p + Rn @ np.array([0, -.010, 0]), .0098, 12), '#c22c22'); obj('ribbon', g, pv, h, 180, paint=.02)
# ---- 雨衣 ----
PZ = np.array([.972, .958, .936, .900, .840, .760, .660, .560, .470, .425]); PR = np.array([.074, .098, .124, .139, .148, .160, .178, .196, .210, .215])
def fold(t, v): return (.013 * math.sin(t * 5 + .8) + .008 * math.sin(t * 9 + 2.2)) * max(0, v - .22) ** 1.25 * 1.5
def cpt(k, v, out=0.):
    z = PZ[0] + (PZ[-1] - PZ[0]) * v; r = np.interp(-z, -PZ, PR) + out; a = 10 + 15 * v ** 1.2 + 28 * max(0, 1 - v / .22) ** 1.5; t = math.radians(-90 + a + (360 - 2 * a) * k); r += fold(t, v); return np.array([math.cos(t) * r * 1.10, math.sin(t) * r * .90, z + .010 * math.sin(t * 5 + .8) * v ** 3]), t
def cfr(k, v, out): p = cpt(k, v, out)[0]; a = cpt(k + .004, v, out)[0] - cpt(k - .004, v, out)[0]; b = cpt(k, v - .01, out)[0] - cpt(k, v + .01, out)[0]; a /= np.linalg.norm(a); b = b - a * (a @ b); b /= np.linalg.norm(b); n = np.cross(a, b); n = n if n @ (p * [1, 1, 0]) > 0 else -n; return p, np.stack([np.cross(-n, b), -n, b], 1)
def coat(body):
    nu, nv = 84, 30; V, C = [], []
    for i in range(nu + 1):
        for j in range(nv + 1): v = j / nv; p, t = cpt(i / nu, v); V.append(p); s = .5 + .5 * (.62 * math.sin(t * 5 + .8) + .38 * math.sin(t * 9 + 2.2)); d = max(0, v - .15) * (1 - s) ** 1.4; c = Y1 * (1 - d * .85) + Y2 * d * .85; c = c * (1 - .35 * s * v) + Y3 * .35 * s * v; C.append(c * (.80 if .925 < v < .95 else 1))
    m = nv + 1; g = Geo(); g.add((np.array(V), [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(nu) for j in range(nv)]), np.array(C)); o = obj('coat', g, (0, 0, .93), body, 180, solid=.011, paint=.03)
    g = Geo()
    for k in (0., 1.): g.add(tube([cpt(k, v, .004)[0] for v in np.linspace(.05, 1, 22)], .0085, 8), Y3 * .96)
    g.add(tube([cpt(k, 1, .001)[0] for k in np.linspace(0, 1, 70)], .0075, 6), Y2)
    for v in (.20, .36, .52, .68): p, R = cfr(.040, v, .011); g.add(ball(p, (.0095, .0050, .0095), 14, R), '#8b7f70'); g.add(ball(p + R @ np.array([0, -.004, 0]), (.0055, .0034, .0055), 10, R), '#b9ad9b')
    for k in (.155, .845): 
        p, R = cfr(k, .70, .004); g.add(nets(rbox(p, (.043, .008, .040), .007, R), p - .075, p + .075, .008), Y1 * .95); p, R = cfr(k, .605, .010); g.add(nets(rbox(p, (.048, .0085, .015), .007, R), p - .075, p + .075, .007), Y3 * .94)
    obj('coatbits', g, (0, 0, .93), o, 180, paint=.02)
    ts = np.linspace(-.92, math.pi + .92, 15); rp = lambda t: np.array([.100 * math.cos(t), .012 + .086 * math.sin(t), .960 + .026 * math.sin(t)])                       # 帽子：軟軟堆在背後
    f = uni(.022, *[cap(rp(a), rp(b), .0265) for a, b in zip(ts[:-1], ts[1:])], ell((0, .136, .918), (.138, .070, .105), rot(20, 0, 0))); f = sub(f, ell((0, .085, 1.030), (.072, .058, .070)), .02); f = disp(f, lambda P: .0045 * np.sin(P[:, 0] * 46) * sstep(.95, .88, P[:, 2]))
    obj('hood', surf(f, (-.2, -.13, .79), (.2, .24, 1.05), .011, lambda P: mix(Y1, Y2, sstep(.965, .86, P[:, 2]) * .75)), (0, 0, .93), body, 180, .6, 2, .03)
    f = uni(.035, ell((0, 0, .812), (.112, .086, .150)), ell((0, .004, .60), (.122, .094, .10))); obj('shirt', surf(f, (-.17, -.13, .49), (.17, .13, 1.0), .0165, lambda P: mix(mix(lin('#fff0d6'), lin('#ecd2ac'), sstep(.80, .62, P[:, 2]) * .5), lin('#333d63'), sstep(.612, .604, P[:, 2]))), (0, 0, HIP), body, 180, .6, 1, .03)
    g = Geo(); g.add(tube([(.056 * math.cos(t), -.004 + .050 * math.sin(t), .952 + .010 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 29)], .0070, 8, False), '#f6e2c2'); obj('neckline', g, (0, 0, HIP), body, 180, paint=.02)      # 圓領
    # 書包（背在左邊，右手拿傘）
    K, vb = .245, .66; p, R = cfr(K, vb, .032); g = Geo(); g.add(nets(rbox(p, (.070, .030, .055), .020, R), p - .115, p + .115, .010), '#7b8046'); q = p + R @ np.array([0, -.010, .019]); g.add(nets(rbox(q, (.075, .028, .040), .018, R), q - .115, q + .115, .010), '#9aa05c'); q = p + R @ np.array([0, -.041, -.014]); g.add(ball(q, (.0105, .006, .0105), 12, R), '#e3b54e')
    def strap(t0, t1, n=22):                                                                                       # 背帶貼著雨衣的表面繞
        O = []
        for i in range(n): u = i / (n - 1); t = math.radians(t0 + (t1 - t0) * u); z = .962 - .202 * u ** 1.15; r = np.interp(-z, -PZ, PR) + .0125 + max(0, fold(t, (PZ[0] - z) / (PZ[0] - PZ[-1]))); O.append(np.array([math.cos(t) * r * 1.10, math.sin(t) * r * .90, z]))
        return O
    A, B = strap(-158, -18), strap(158, 4); g.add(tube(crv([p + R @ np.array([.040, .012, .046])] + B[::-1] + [np.array([-.090, .014, .952]), np.array([-.090, -.016, .950])] + A + [p + R @ np.array([-.046, .012, .046])], 74), .0088, 8, False), '#6a6e3b')
    obj('bag', g, (0, 0, .93), body, 180, paint=.03)
def limb(name, f, lo, hi, cell, col, pv, par, dec=.65): o = obj(name, surf(f, lo, hi, cell, col), pv, par, 180, dec, 2, .012); o['aomin'] = .55; return o
def hero():
    reset(); PARTS.clear(); root = empty('root'); body = empty('body', (0, 0, HIP), root); head(body); coat(body)
    for s, n in ((-1, 'R'), (1, 'L')):
        sh = np.array([s * .134, .004, .896]); el = sh + [s * .078, .002, -.156]; ha = el + [s * .038, -.018, -.140]; up = empty('arm' + n, sh, body); lo = empty('fore' + n, el, up)
        sl = uni(.03, cap(sh + [-s * .012, 0, -.004], el, .060, .067)); sl = disp(sl, lambda P: .0040 * np.sin(P[:, 2] * 62 + P[:, 1] * 20)); yc = lambda P: mix(Y1, Y2, sstep(.86, .70, P[:, 2]) * .45 + .22 * sstep(.2, .9, np.sin(P[:, 2] * 62 + P[:, 1] * 20)))
        limb('sleeve' + n, sl, np.minimum(sh, el) - .085, np.maximum(sh, el) + .085, .012, yc, sh, up)
        w = el + (ha - el) * .44; g = Geo(); g.add(tube([el + (w - el) * t for t in (-.30, 0, .5, 1.)], [.058, .068, .073, .078], 22, False), lambda P: mix(Y1, Y2, .35)); g.add(tube([el + (w - el) * t for t in (.84, .88, 1.02, 1.06)], [.078, .0825, .0840, .0805], 22, False), Y3 * .95); obj('cuff' + n, g, el, lo, 180, solid=.010, paint=.02)
        c = ha + [0, -.004, -.030]; fs = [cap(c + [-s * .004 + .0125 * (i - 1.5) * .3, -.021 + .0140 * i, -.010], c + [-s * .013, -.024 + .0145 * i, -.040 + (.004 if i in (0, 3) else 0)], .0098, .0082) for i in range(4)]
        f = uni(.007, uni(.02, cap(el, ha, .031, .0215), ell(c, (.0205, .0295, .0310))), *fs, cap(c + [-s * .006, -.024, .012], c + [-s * .020, -.043, -.012], .0105, .0088));
        if s < 0:                                                                                                  # 右手握拳：一直拿著傘。傘柄從拳頭中間穿過去
            q = c + [.020, 0, -.022]; kn_ = lambda y, x, z: q + np.array([x, y, z]); fg = [uni(.004, cap(kn_(y, -.020, .006), kn_(y, -.014, -.018), .0098), cap(kn_(y, -.014, -.018), kn_(y, .010, -.021), .0095), cap(kn_(y, .010, -.021), kn_(y, .020, -.004), .0090)) for y in (-.024, -.008, .008, .023)]
            f = uni(.006, uni(.02, cap(el, ha, .031, .0215), ell(c + [-.002, 0, .004], (.0190, .0300, .0260))), *fg, cap(c + [.004, -.022, .010], q + [.016, -.020, .012], .0108, .0092))
        limb('hand' + n, f, np.minimum(el, ha) - .095, np.maximum(el, ha) + .055, .0078, lambda P: mix(SKIN, lin('#f7a98c'), .55 * sstep(ha[2] - .045, ha[2] - .075, P[:, 2])), el, lo)
        x = s * .068; hp, kn, an = np.array([x, 0, HIP]), np.array([x, -.006, .285]), np.array([x, .010, .062]); th = empty('leg' + n, hp, body); sn = empty('shin' + n, kn, th)
        g = Geo(); g.add(lathe([(.060, .585), (.079, .545), (.080, .47), (.079, .41), (.082, .372)], 30, c=(x, 0, 0), sy=.98, fn=lambda t, u: .004 * u * math.sin(t * 5)), lambda P: mix(lin('#3b4670'), lin('#262f50'), sstep(.50, .36, P[:, 2]) * .7)); g.add(lathe([(.0825, .396), (.0855, .392), (.0855, .370), (.0815, .367)], 30, c=(x, 0, 0), sy=.98), '#4b5786'); obj('short' + n, g, hp, th, 180, solid=.009, paint=.03)
        kc = lambda P: mix(SKIN, lin('#f7a48a'), .50 * np.exp(-(np.linalg.norm(P - kn - [0, -.040, .004], axis=1) / .034) ** 2) + .25 * sstep(.075, .03, P[:, 2])); f = cap(hp, kn, .050, .0395); limb('thigh' + n, f, np.minimum(hp, kn) - .075, np.maximum(hp, kn) + .075, .013, kc, hp, th)
        f = uni(.006, uni(.035, cap(kn, an, .0390, .0275), ell((x, -.020, .036), (.033, .062, .024)), ell((x, -.058, .032), (.040, .034, .018))), *[ell((x + d, -.093 + abs(d) * .45, .029), (.0112, .0150, .0112)) for d in (-.030, -.015, 0, .015, .030)]); limb('calf' + n, f, (x - .075, -.125, .006), (x + .075, .075, .345), .0110, kc, kn, sn)
        g = Geo(); g.add(nets(uni(.02, ell((x, -.052, .0125), (.050, .058, .0125)), ell((x, .024, .0125), (.041, .046, .0125))), (x - .07, -.13, -.006), (x + .07, .09, .035), .0085), lambda P: mix(lin('#f5f1e6'), lin('#3f6fc0'), sstep(.010, .012, P[:, 2]).astype(float) * 0 + (P[:, 2] < .0105)))
        for i, y in enumerate((-.084, -.072, -.060, -.048, -.036, -.024)): g.add(tube([(x + .0485 * math.cos(a), y, .016 + (.043 + .0032 * i) * math.sin(a)) for a in np.linspace(0, math.pi, 13)], .0080, 8), '#fbf8ee' if i in (1, 4) else '#3b6fc6')
        obj('slipper' + n, g, kn, sn, 180, paint=.02)
    def small(P):                                                                                                 # 約 3.6 頭身，脖子拉出來一點（Gemini、Codex 12/22 的意見＋設定圖量到的比例）
        z = P[:, 2]; m = np.interp(z, [-1, 0, .06, HIP, NECK - .004, NECK + .014, 3], [-1, 0, .060, .545, .970, 1.000, 1.000 + (2.986 - NECK) * 1.04]); a = np.interp(z, [0, .30, HIP, .90, NECK, NECK + .014], [1.0, 1.0, .98, .99, 1.0, 1.04]); return np.stack([P[:, 0] * a, P[:, 1] * a, m], 1)
    warp(small)
