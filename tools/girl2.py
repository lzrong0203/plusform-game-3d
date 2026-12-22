# 主角（圓滾滾版）：照 Codex 畫的 hero_cuteA／hero_cute_turn 量的比例（12/22 Steve：「請 Gemini or codex 生成可愛的 3D 版，然後你再想辦法去做出來」）
from kit import *
SKIN = lin('#ffceaa'); BLUSH = lin('#ff9a7c'); Y1, Y2, Y3 = lin('#ffb726'), lin('#dc8a1e'), lin('#ffc84c'); HA, HB, HL = lin('#4b2f22'), lin('#6e4835'), lin('#8a6249'); NAVY = lin('#36426b'); OLIVE, OLIVE2 = lin('#767c42'), lin('#8d9455')
HIP, NECK = .30, .765; HC = np.array([0, -.020, .955]); HH = np.array([0, .050, 1.000]); RH = np.array([.272, .245, .286])
FACE = uni(.07, ell((0, -.020, 1.010), (.212, .200, .235)), ell((0, -.024, .888), (.219, .192, .124)), *[ell((s * .120, -.107, .868), (.097, .096, .080)) for s in (-1, 1)])
K = Face(FACE, HC, .10, .36, .205); on, onv = K.on, K.onv
def blob(name, f, lo, hi, cell, col, pv, par, dec=.65, ao=.60): o = obj(name, surf(f, lo, hi, cell, col), pv, par, 180, dec, 2, .012); o['aomin'] = ao; return o
def head(body):
    h = empty('head', (0, 0, NECK), body); nose = on(0, -7.5)
    ears = [ell((s * .238, .000, .890), (.040, .030, .058), rot(0, s * 14, s * -26)) for s in (-1, 1)]; inner = [ell((s * .258, -.030, .888), (.020, .020, .036), rot(0, s * 14, s * -26)) for s in (-1, 1)]
    f = uni(.012, uni(.022, FACE, *ears), ell(nose + [0, .002, 0], (.0220, .0215, .0175))); f = sub(f, uni(.004, *inner), .012); f = uni(.03, f, cap((0, .010, NECK - .06), (0, .005, NECK + .04), .052))
    bl = [on(s * 43, -21) for s in (-1, 1)]
    def col(P):
        c = mix(SKIN, SKIN * [.90, .70, .60], sstep(.785, .745, P[:, 2]))
        for b in bl: c = mix(c, BLUSH, .92 * np.exp(-(np.linalg.norm((P - b) * [1, .8, 1.15], axis=1) / .062) ** 2))
        c = mix(c, lin('#f39a76'), .75 * np.exp(-(np.linalg.norm(P - nose, axis=1) / .021) ** 2)); return mix(c, lin('#f5a07e'), .60 * sstep(.232, .262, np.abs(P[:, 0])))
    o = obj('skull', surf(f, (-.32, -.27, .68), (.32, .23, 1.27), .0135, col), (0, 0, NECK), h, 180, .8, 1, .012); o['aomin'] = .82; o['ball'] = [0., -.005, .945 - NECK, .70, .235]
    ez = on(32, 2)[2]; g = Geo(); [K.eye(g, s, 33.5, .5, .0455, .0490, .0336, '#5b3626', '#24120c', False, 0, (.80, 1.14), False, .92, 1.05, .0, .92, 1.36, .17) for s in (-1, 1)]; flat(obj('eyes', g, (0, 0, ez), h, 180, paint=0))
    a = np.linspace(-1, 1, 19); g = Geo(); [line(g, onv(s * (33 + 11.5 * a), -2.5 + 9.0 * (1 - a * a), .0040), .0068, '#2a1510', 8, ta=.35) for s in (-1, 1)]; flat(obj('eyesHappy', g, (0, 0, ez), h, 180, paint=0))
    g = Geo(); [line(g, onv(s * (33 + 11.5 * a), 1.0 - 6.0 * (1 - a * a), .0040), .0064, '#2a1510', 8, ta=.35) for s in (-1, 1)]; flat(obj('eyesShut', g, (0, 0, ez), h, 180, paint=0))
    for s, n in ((-1, 'R'), (1, 'L')): g = Geo(); line(g, onv(s * (32 + 10.0 * a), 23.5 + 4.2 * (1 - (a + .1) ** 2), .0046), .0066, '#4d2f20', 8, ta=.30); flat(obj('brow' + n, g, on(s * 32, 25), h, 180, paint=0))
    g = Geo(); K.mouth(g, 13.4, lambda u: 2.4 * u * u, lambda u: -18.5 * (1 - np.abs(u) ** 2.0) ** .54 + 2.4 * u * u, False, -17.0, tong=(.80, .66), deep='#a23a34', pink='#ff8f8a', line_col='#8a3a30'); flat(obj('mouthOpen', g, (0, 0, NECK), h, 180, paint=0))
    g = Geo(); line(g, [on(u * 13.0, -25.0 + 5.0 * u * u, .0044) for u in np.linspace(-1, 1, 15)], .0056, '#9a4436', 8, ta=.35); flat(obj('mouthSoft', g, (0, 0, NECK), h, 180, paint=0))
    g = Geo(); K.mouth(g, 5.5, lambda u: 3.0 * (1 - u * u) ** .6, lambda u: -5.0 * (1 - np.abs(u) ** 2.2) ** .7, False, -23.5); flat(obj('mouthOh', g, (0, 0, NECK), h, 180, paint=0))
    hair(h); return h
# ---- 頭髮：上層幾大片花瓣、下層一圈圓胖的髮尾 ----
def pet(p0, p1, th1, k0=1.0, k1=1.0, th0=84, n=20):
    P = []
    for i in range(n): u = i / (n - 1); f = math.radians(p0 + (p1 - p0) * u ** .8); th = math.radians(th0 + (th1 - th0) * u ** 1.05); k = k0 + (k1 - k0) * u ** 2.6; P.append(HH + np.array([math.sin(f) * math.cos(th) * RH[0], -math.cos(f) * math.cos(th) * RH[1], math.sin(th) * RH[2]]) * k)
    return P
def low(phi, k, z1, n=16):
    f = math.radians(phi); d = np.array([math.sin(f) * RH[0], -math.cos(f) * RH[1], 0]); return [HH + d * r * k + [0, 0, z - HH[2]] for r, z in ((.84, 1.060), (1.0, .995), (1.15, .930), (1.20, z1 + .125), (1.11, z1 + .050), (.84, z1))]
def hair(h):
    pv = (0, 0, NECK); f = sub(ell(HH, (.262, .232, .262)), uni(.03, ell((0, -.215, .930), (.236, .200, .235)), rbox((0, 0, .60), (.5, .5, .290), .02)), .02); f = uni(.03, f, sub(ell((0, .085, .900), (.225, .160, .170)), rbox((0, -.20, .9), (.5, .225, .5), .02), .03))
    o = obj('hairbase', surf(f, (-.32, -.27, .68), (.32, .36, 1.32), .017, lambda P: HA * .95), pv, h, 180, .6, 1, .04)
    top = Geo(); c = HH + [0, 0, -.02]; q = lambda P, W, T, sd, **k: clump(top, P, W, T, c, HA, HB, HL, seed=sd, **k)
    for i, (phi, th, k1, W) in enumerate(((180, -9, 1.17, .086), (145, -8, 1.19, .084), (-145, -8, 1.19, .084), (111, -7, 1.25, .086), (-111, -7, 1.25, .086), (84, -7, 1.29, .080), (-84, -7, 1.29, .080))): q(pet(phi * .97, phi, th, 1.02, k1), W, .064, i, root=.24)
    for s in (1, -1): q(pet(s * 20, s * 66, -7, 1.045, 1.14), .088, .054, 10 + s, root=.40, tip=.62, end=.16)                             # 兩側蓋到耳朵上面的大片
    q(pet(-16, -34, 15, 1.05, 1.07), .056, .046, 20, root=.45, tip=.60, end=.12); q(pet(-3, -13, 11, 1.065, 1.095), .054, .046, 21, root=.50, tip=.60, end=.12); q(pet(10, 6, 11, 1.085, 1.095), .062, .046, 22, root=.50, tip=.60, end=.12)   # 瀏海三片
    obj('hairtop', top, pv, h, 180, paint=.02)
    grp = {'hairL': Geo(), 'hairR': Geo(), 'hairB': Geo()}
    for i, phi in enumerate((92, 112, 132, 151, 170, -170, -151, -132, -112, -92)): e = abs(phi); n = 'hairB' if e > 145 else 'hairL' if phi > 0 else 'hairR'; clump(grp[n], low(phi, np.interp(e, [96, 118, 139, 180], [1.11, 1.10, 1.05, .98]), np.interp(e, [92, 112, 132, 170], [.752, .722, .706, .704])), .053, .060, HH + [0, 0, -.1], HA, HB, HL, root=.75, tip=.60, seed=40 + i, sq=1., end=.15)
    for n, g in grp.items(): obj(n, g, HH + {'hairL': [.17, .02, .03], 'hairR': [-.17, .02, .03], 'hairB': [0, .17, .03]}[n], h, 180, paint=.02)
    r = np.array([0, .020, 1.285]); g = Geo(); P = crv([r + [0, 0, -.02], r + [.002, 0, .028], r + [.022, -.004, .062], r + [.058, -.008, .078], r + [.100, -.012, .064]], 18); g.add(tube(P, [.0150 * (1 - .55 * (i / 17) ** 3) if i < 17 else .004 for i in range(18)], 12), lambda V: mix(HB, HL, .25)); obj('ahoge', g, r, h, 180, paint=.02)
    g = Geo(); p = np.array([.318, -.105, 1.112]); Rn = rot(6, 0, 62)                                              # 紅色蝴蝶結：四顆胖胖的球
    red = lambda P: mix(lin('#ee3f2c'), lin('#b3271f'), sstep(.030, .006, np.linalg.norm(P - p, axis=1)) * .7)
    for s in (-1, 1): g.add(nets(uni(.010, ell(p + Rn @ np.array([s * .040, 0, .014]), (.033, .021, .030), Rn @ rot(0, s * -18, 0)), ell(p + Rn @ np.array([s * .016, 0, .002]), (.018, .014, .014), Rn)), p - .10, p + .10, .009), red); g.add(nets(cap(p + Rn @ np.array([s * .010, -.002, -.016]), p + Rn @ np.array([s * .024, -.002, -.052]), .011, .017), p - .10, p + .10, .009), red)
    g.add(ball(p + Rn @ np.array([0, -.014, 0]), .0150, 14), '#cf2e24'); g.xf(t=p * -.22, k=1.22); obj('ribbon', g, pv, h, 180, paint=.02)
# ---- 雨衣 ----
PZ = np.array([.742, .730, .708, .680, .640, .570, .480, .385, .300, .272]); PR = np.array([.078, .098, .118, .130, .140, .154, .170, .184, .194, .195])
def cpt(k, v, out=0.):
    z = PZ[0] + (PZ[-1] - PZ[0]) * v; r = np.interp(-z, -PZ, PR) + out; a = 13 + 5 * v + 26 * max(0, 1 - v / .20) ** 1.5; t = math.radians(-90 + a + (360 - 2 * a) * k); r += .0055 * math.sin(t * 4 + .6) * max(0, v - .3); return np.array([math.cos(t) * r * 1.10, math.sin(t) * r * .92, z]), t
def cfr(k, v, out): p = cpt(k, v, out)[0]; a = cpt(k + .004, v, out)[0] - cpt(k - .004, v, out)[0]; b = cpt(k, v - .01, out)[0] - cpt(k, v + .01, out)[0]; a /= np.linalg.norm(a); b = b - a * (a @ b); b /= np.linalg.norm(b); n = np.cross(a, b); n = n if n @ (p * [1, 1, 0]) > 0 else -n; return p, np.stack([np.cross(-n, b), -n, b], 1)
def coat(body):
    nu, nv = 72, 22; V, C = [], []
    for i in range(nu + 1):
        for j in range(nv + 1): v = j / nv; p, t = cpt(i / nu, v); V.append(p); C.append(mix(Y1, Y2, .30 * max(0, v - .45) + .22 * (.5 - .5 * math.sin(t * 4 + .6)) * v))
    m = nv + 1; g = Geo(); g.add((np.array(V), [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(nu) for j in range(nv)]), np.array(C)); o = obj('coat', g, (0, 0, .70), body, 180, solid=.020, paint=.02)
    g = Geo()
    for k in (0., 1.): g.add(tube([cpt(k, v, .008)[0] for v in np.linspace(.04, 1, 20)], .0145, 10), mix(Y1, Y3, .5))
    g.add(tube([cpt(k, 1, .008)[0] + [0, 0, .004] for k in np.linspace(0, 1, 60)], .0150, 10), mix(Y1, Y2, .30))
    for v in (.24, .50): p, R = cfr(.045, v, .024); g.add(ball(p, (.0165, .0085, .0165), 16, R), '#a39a8c'); g.add(ball(p + R @ np.array([-.003, -.006, .003]), (.0095, .0050, .0095), 12, R), '#dcd6ca')
    for k in (.840,): p, R = cfr(k, .705, .012); g.add(nets(rbox(p, (.050, .014, .048), .014, R), p - .1, p + .1, .011), Y1 * .97); p, R = cfr(k, .615, .022); g.add(nets(rbox(p, (.055, .012, .019), .011, R), p - .1, p + .1, .010), mix(Y1, Y3, .4))
    obj('coatbits', g, (0, 0, .70), o, 180, paint=.02)
    ts = np.linspace(-1.02, math.pi + 1.02, 17); rp = lambda t: np.array([.118 * math.cos(t), .016 + .100 * math.sin(t), .722 + .022 * math.sin(t)])      # 帽子：胖胖一圈堆在脖子後面
    f = uni(.024, *[cap(rp(a), rp(b), .0400) for a, b in zip(ts[:-1], ts[1:])], ell((0, .150, .668), (.150, .078, .092), rot(24, 0, 0))); f = sub(f, ell((0, .100, .800), (.086, .070, .078)), .025)
    obj('hood', surf(f, (-.22, -.16, .54), (.22, .27, .82), .0135, lambda P: mix(Y1, Y2, sstep(.70, .58, P[:, 2]) * .55)), (0, 0, .70), body, 180, .6, 2, .02)
    f = uni(.03, ell((0, -.004, .590), (.122, .118, .165)), ell((0, 0, .390), (.132, .122, .120))); obj('shirt', surf(f, (-.19, -.17, .24), (.19, .17, .79), .0190, lambda P: mix(mix(lin('#fff1da'), lin('#ecd5b4'), sstep(.55, .42, P[:, 2]) * .5), NAVY, sstep(.412, .404, P[:, 2]))), (0, 0, HIP), body, 180, .6, 1, .02)
    g = Geo(); g.add(tube([(.064 * math.cos(t), -.004 + .060 * math.sin(t), .728 + .012 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 31)], .0110, 10, False), '#f6e4c6'); g.add(tube([(.137 * math.cos(t), .127 * math.sin(t), .414) for t in np.linspace(math.radians(-140), math.radians(-40), 17)], .0085, 8), '#efdcbc'); obj('neckline', g, (0, 0, HIP), body, 180, paint=.02)
    kb, vb = .125, .705; p, R = cfr(kb, vb, .050); g = Geo(); g.add(nets(rbox(p, (.076, .040, .066), .030, R), p - .14, p + .14, .012), OLIVE); q = p + R @ np.array([0, -.012, .024]); g.add(nets(rbox(q, (.081, .038, .046), .028, R), q - .14, q + .14, .012), OLIVE2); q = p + R @ np.array([0, -.053, -.010]); g.add(ball(q, (.0140, .0085, .0140), 14, R), '#e3a93e'); g.xf(t=p * -.22, k=1.22)
    def strap(t0, t1, za, zb, n=24):
        O = []
        for i in range(n): u = i / (n - 1); t = math.radians(t0 + (t1 - t0) * u); z = za + (zb - za) * u; r = np.interp(-z, -PZ, PR) + .030; O.append(np.array([math.cos(t) * r * 1.10, math.sin(t) * r * .92, z]))
        return O
    A, B = strap(-142, -46, .690, .470), strap(150, 4, .705, .450); g.add(tube(crv([p + R @ np.array([.050, .020, .060])] + B[::-1] + [np.array([-.112, .030, .752]), np.array([-.112, -.030, .742])] + A + [p + R @ np.array([-.050, .010, .058])], 80), .0135, 8, False), OLIVE * .92)
    obj('bag', g, (0, 0, .70), body, 180, paint=.02)
def hero():
    reset(); PARTS.clear(); root = empty('root'); body = empty('body', (0, 0, HIP), root); head(body); coat(body)
    for s, n in ((-1, 'R'), (1, 'L')):
        sh, el, wr = np.array([s * .124, .004, .655]), np.array([s * .218, .000, .566]), np.array([s * .262, -.010, .490]); c = np.array([s * .272, -.018, .436]); up = empty('arm' + n, sh, body); lo = empty('fore' + n, el, up)
        blob('sleeve' + n, uni(.03, cap(sh, el, .062, .061)), np.minimum(sh, el) - .09, np.maximum(sh, el) + .09, .015, lambda P: mix(Y1, Y2, sstep(.62, .50, P[:, 2]) * .30), sh, up)
        ax = (wr - el) / np.linalg.norm(wr - el); e1 = np.cross(ax, [0, 1., 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1); m0 = el + ax * .040; ring = lambda o, R: [m0 + ax * o + (e1 * math.cos(t) + e2 * math.sin(t)) * R for t in np.linspace(0, 2 * math.pi, 15)]
        rr = [ring(o, .050) for o in (-.018, .016)]; f = uni(.012, *[uni(.01, *[cap(a, b, .0330) for a, b in zip(q[:-1], q[1:])]) for q in rr]); blob('cuff' + n, f, m0 - .11, m0 + .11, .0115, lambda P: mix(Y1, Y3, .35), el, lo)
        fc = lambda P: mix(SKIN, lin('#f8a683'), .45 * sstep(.425, .375, P[:, 2]))
        f = uni(.012, cap(el, wr, .036, .032), ell(c, (.044, .047, .052))) if s > 0 else uni(.012, cap(el, wr, .036, .032), ell(c + [-.004, 0, .004], (.036, .044, .042)))
        if s > 0: f = uni(.006, f, *[cap(c + [.004, -.030 + .020 * i, -.020], c + [-.006, -.028 + .019 * i, -.046 + (.006 if i in (0, 3) else 0)], .0165, .0145) for i in range(4)], cap(c + [-.012, -.036, .016], c + [-.028, -.050, -.012], .0155, .0135))
        else: q = c + [.022, 0, -.018]; f = uni(.006, f, *[uni(.004, cap(q + [-.022, y, .010], q + [-.016, y, -.022], .0150), cap(q + [-.016, y, -.022], q + [.012, y, -.026], .0145)) for y in (-.030, -.010, .010, .029)], cap(c + [.004, -.036, .016], q + [.014, -.030, .014], .0150, .0130))
        blob('hand' + n, f, np.minimum(el, c) - .10, np.maximum(el, c) + .08, .0100, fc, el, lo)
        x = s * .082; hp, kn, an = np.array([x, 0, HIP]), np.array([x, -.002, .175]), np.array([x, .004, .060]); th = empty('leg' + n, hp, body); sn = empty('shin' + n, kn, th)
        g = Geo(); g.add(lathe([(.062, .372), (.079, .340), (.082, .300), (.082, .262), (.081, .240)], 30, c=(x, 0, 0), sy=1.02), lambda P: mix(NAVY, NAVY * .75, sstep(.32, .24, P[:, 2]) * .5)); g.add(tube([(x + .084 * math.cos(t), .0857 * math.sin(t), .243) for t in np.linspace(0, 2 * math.pi, 31)], .0095, 8, False), NAVY * 1.12); obj('short' + n, g, hp, th, 180, solid=.012, paint=.02)
        kc = lambda P: mix(SKIN, lin('#f7a382'), .30 * np.exp(-(np.linalg.norm(P - kn - [0, -.054, .0], axis=1) / .036) ** 2) + .25 * sstep(.075, .03, P[:, 2]))
        blob('thigh' + n, cap(hp, kn, .058, .0560), hp - [.08, .08, .20], hp + [.08, .08, .08], .016, kc, hp, th)
        f = uni(.006, uni(.035, cap(kn, an, .0560, .0500), ell((x, -.030, .050), (.052, .080, .034))), *[ell((x + d, -.112 + abs(d) * .50, .044), (.0155, .0205, .0165)) for d in (-.044, -.022, 0, .022, .044)]); blob('calf' + n, f, (x - .09, -.16, .010), (x + .09, .09, .25), .0125, kc, kn, sn)
        sole = uni(.03, ell((x, -.060, .020), (.076, .088, .020)), ell((x, .035, .020), (.064, .066, .020))); g = Geo(); g.add(nets(sole, (x - .10, -.17, -.010), (x + .10, .12, .055), .0110), lambda P: np.where((P[:, 2] > .031)[:, None], lin('#eef0f2'), lin('#3f73bd')))
        for i, y in enumerate((-.104, -.087, -.070, -.053, -.036, -.019)): g.add(tube([(x + .0720 * math.cos(a), y, .026 + (.062 + .0065 * i) * math.sin(a) ** .8) for a in np.linspace(.02, math.pi - .02, 17)], .0118, 8), '#fbf8ee' if i in (1, 3) else '#3f73bd')
        obj('slipper' + n, g, kn, sn, 180, paint=.02)
