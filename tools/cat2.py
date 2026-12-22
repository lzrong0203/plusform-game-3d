# 橘貓（圓滾滾版）：照 cat_cute_turn 量的比例。頭寬過身體、短腿白襪、粗尾巴；毛用幾團軟軟的大塊，不做一根一根
from kit import *
def tri(P, x): return np.abs((x % 1) - .5) * 2
def cat():
    reset(); PARTS.clear(); root = empty('root'); O, O2, D, W = lin('#f7a548'), lin('#ffc67c'), lin('#d57631'), lin('#fff3e0'); bz = .215; body = empty('body', (0, 0, bz), root); DK = '#2a1510'
    soft = lambda c, P: c * (1 + .035 * np.sin(P[:, 2] * 160 + 4 * np.sin(P[:, 0] * 60)) * np.sin(P[:, 1] * 130))[:, None]
    def stripe(c, m): return mix(c, D, np.clip(m, 0, 1) * .80)
    # 身體
    f = uni(.09, ell((0, .110, bz), (.166, .160, .128)), ell((0, -.065, bz), (.156, .150, .128)), ell((0, -.165, bz + .040), (.105, .080, .085)))
    def bc(P):
        a = np.arctan2(np.abs(P[:, 0]), P[:, 2] - bz + .03); y = P[:, 1] + .012 * np.sin(a * 2.2) + .01 * a; s = tri(P, y / .078 + .1); wd = .46 * np.clip(1 - a / 2.15, 0, 1) ** .6; c = mix(O2, O, sstep(bz - .07, bz + .06, P[:, 2])); c = stripe(c, sstep(wd + .07, wd - .07, s) * (a < 2.1) * sstep(-.13, -.08, P[:, 1]))
        return soft(mix(c, W, sstep(bz - .052, bz - .092, P[:, 2] + .006 * np.sin(P[:, 1] * 60))), P)
    obj('torso', surf(f, (-.21, -.29, .04), (.21, .31, .40), .0125, bc), (0, 0, bz), body, 180, .75, 1, .02)
    ch = [ell((x, -.198 - .012 * math.cos(x * 14) + (z < .20) * .012, z), (r, .042, r * .95)) for x, z, r in ((0, .205, .074), (0, .245, .060), (-.050, .245, .046), (.050, .245, .046), (-.086, .218, .036), (.086, .218, .036), (-.064, .180, .038), (.064, .180, .038), (-.024, .160, .038), (.024, .160, .038))]
    obj('chest', surf(uni(.010, *ch), (-.15, -.27, .10), (.15, -.12, .32), .0095, lambda P: soft(np.broadcast_to(W, P.shape), P)), (0, 0, bz), body, 180, .8, 1, .02)
    # 頭
    hp = np.array([0, -.150, .285]); head = empty('head', hp, body); hc = np.array([0, -.225, .405])
    F = uni(.06, ell(hc + [0, 0, .016], (.176, .162, .150)), ell(hc + [0, -.004, -.038], (.186, .158, .104))); base = F; F = uni(.055, F, *[ell(hc + [s * x, .024, z], (.052, .064, .046), rot(0, s * r, 0)) for s in (-1, 1) for x, z, r in ((.140, -.034, 10), (.132, -.064, 24))]); F = uni(.022, F, *[ell(hc + [s * .028, -.142, -.040], (.040, .036, .030)) for s in (-1, 1)], ell(hc + [0, -.128, -.082], (.040, .036, .026))); K = Face(F, hc, .08, .30, .165)
    def fc(P):
        q = P - hc; c = mix(O, O2, sstep(.02, -.05, q[:, 2]) * .6); ax, up = np.abs(q[:, 0]), q[:, 2]
        for x0, z0, wd, L in ((0, .118, .0165, .044), (.050, .113, .0150, .036)): t = (up - z0) / L; c = stripe(c, sstep(1.12, .80, np.abs(ax - x0 - .010 * t) / (wd * np.sqrt(np.clip(1 - t * t, 1e-4, 1)))) * (np.abs(t) < 1) * (q[:, 1] < .06))
        for z0, sl, wd, L in ((.012, -.10, .0125, .044), (-.030, .10, .0120, .040)): t = (ax - .152) / L; c = stripe(c, sstep(1.15, .80, np.abs(up - z0 - sl * (ax - .152)) / (wd * np.sqrt(np.clip(1 - t * t, 1e-4, 1)))) * (np.abs(t) < 1))
        c = stripe(c, sstep(.44, .30, tri(P, q[:, 1] / .070 + .1)) * sstep(.03, .06, q[:, 1]) * sstep(.0, .05, up))
        mz = np.sqrt((q[:, 0] / .150) ** 2 + ((up + .088) / .078) ** 2); c = mix(c, W, sstep(1.06, .90, mz) * (q[:, 1] < .03)); br = sstep(.034, .012, ax + .30 * np.maximum(0, up)) * sstep(.066, .010, up) * (up > -.06) * (q[:, 1] < -.05); c = mix(c, W, br * .9)
        for s in (-1, 1): c = mix(c, lin('#ff9f84'), .60 * np.exp(-(np.linalg.norm(P - K.on(s * 44, -17), axis=1) / .030) ** 2))
        return soft(c, P)
    o = obj('skull', surf(F, hc - [.25, .21, .17], hc + [.25, .20, .18], .0098, fc), hp, head, 180, .8, 1, .02); o['aomin'] = .78
    sg = lambda x: 1. if x > 0 else -1.
    for s, n in ((-1, 'R'), (1, 'L')):
        b = hc + [s * .112, .014, .100]; R = rot(-8, s * 24, s * -12); q_ = lambda P: ((P - b) @ R) * [1, 1.6, 1]; outer = lambda P: cap((0, 0, 0), (s * .008, 0, .092), .076, .028)(q_(P)) / 1.3; inner = lambda P: cap((0, -.078, .006), (s * .006, -.054, .068), .052, .016)(q_(P)) / 1.3
        def ec(P): e = (P - b) @ R; k = sstep(.004, -.006, inner(P) - .006) * (e[:, 1] < .004); return mix(O, lin('#ff9d8e'), k)
        eo = obj('ear' + n, surf(sub(outer, inner, .008), b - [.10, .09, .06], b + [.11, .10, .16], .0085, ec), b, head, 180, .8, 1, .02); T = lambda x, y, z: b + R @ np.array([x, y, z])
        g = Geo(); [g.add(ball(T(-s * x, -.026, z), (r, r * .6, r * 1.5), 12), W) for x, z, r in ((.022, .004, .012), (.010, .016, .013), (-.004, .010, .012), (.018, .024, .009))]; obj('earfur' + n, g, b, eo, 180, paint=.0)
    # 五官
    ey, ep = 25.0, 5.5; ez = K.on(ey, ep)[2]; g = Geo(); [K.eye(g, s, ey, ep, .0325, .0340, .0262, '#a3643a', '#4a2415', False, .0012, (.62, .74), False, .95, 1., .0, 1., 1.10, .14) for s in (-1, 1)]; flat(obj('eyes', g, (0, 0, ez), head, 180, paint=0))
    g = Geo(); [K.lid(g, s, ey, ep - 3, 12, 8.0, .0062, DK) for s in (-1, 1)]; flat(obj('eyesHappy', g, (0, 0, ez), head, 180, paint=0)); g = Geo(); [K.lid(g, s, ey, ep, 12, -5, .0058, DK) for s in (-1, 1)]; flat(obj('eyesShut', g, (0, 0, ez), head, 180, paint=0))
    for s, n in ((-1, 'R'), (1, 'L')): g = Geo(); K.brow(g, s, 22, 25.0, 3.8, 1.4, .0072, '#b9551c'); flat(obj('brow' + n, g, K.on(s * 22, 25), head, 180, paint=0))
    g = Geo(); p = K.on(0, -6.5, .000); g.add(nets(uni(.007, ell(p + [0, 0, .003], (.0185, .0115, .0092)), ell(p + [0, 0, -.006], (.0090, .0100, .0085))), p - .04, p + .04, .0038), '#f47c78'); g.add(ball(p + [-.005, -.0108, .0060], (.0055, .0020, .0028), 8), '#ffd0c8')
    line(g, K.onv([0, 0, 0], [-10, -12, -13.5], .003), .0026, '#8a4030', ta=.8)
    for s in (-1, 1):
        a = np.linspace(0, 1, 13); line(g, K.onv(s * 12.0 * a, -13.5 - 4.6 * np.sin(a * math.pi * .86), .0030), .0034, '#8a4030', ta=.55)
        for k in (-.5, .5): b = K.on(s * 40, -12 - 7 * k); g.add(tube(crv([b, b + [s * .048, -.016, .008 - .010 * k], b + [s * .098, -.004, .002 - .026 * k]], 9), np.linspace(.0026, .0007, 9), 6), '#fffdf6')
    flat(obj('face', g, hp, head, 180, paint=0))
    dip = lambda u: -3.0 * np.sin(np.abs(u) * math.pi * .9); g = Geo(); K.mouth(g, 11.8, dip, lambda u: -17.5 * (1 - np.abs(u) ** 2.2) ** .62 + dip(u) * np.abs(u), False, -14.0, tong=(.80, .62), deep='#a23a34', pink='#ff8f8a'); flat(obj('mouthOpen', g, hp, head, 180, paint=0))
    g = Geo(); K.mouth(g, 4.4, lambda u: 2.4 * (1 - u * u) ** .6, lambda u: -5.4 * (1 - np.abs(u) ** 2.2) ** .7, False, -21, deep='#a23a34', pink='#ff8f8a'); flat(obj('mouthOh', g, hp, head, 180, paint=0))
    # 領結
    g = Geo(); b = np.array([0, -.282, .246]); NV, NV2 = lin('#33589a'), lin('#1f3b70')
    for s in (-1, 1): Rw = rot(6, s * 6, s * 10); wing = uni(.012, ell(b + [s * .052, .008, .012], (.034, .021, .022), Rw), ell(b + [s * .052, .008, -.012], (.034, .021, .022), Rw), ell(b + [s * .020, 0, 0], (.022, .016, .017))); g.add(nets(wing, b - [.12, .07, .07], b + [.12, .07, .07], .0080), lambda P: mix(NV, NV2, sstep(.036, .014, np.abs(P[:, 0]))))
    g.add(nets(rbox(b + [0, -.010, 0], (.0170, .0145, .0190), .011), b - .045, b + .045, .0065), '#2fa39c'); obj('bow', g, (0, 0, bz), body, 180, paint=.0)
    # 腿：短短的，白襪子
    for n, x, y in (('FR', -.078, -.130), ('FL', .078, -.130), ('BR', -.100, .165), ('BL', .100, .165)):
        t = np.array([x, y, bz - .035]); hd = n[0] == 'B'; f = uni(.03, cap(t, (x, y, .062), .072 if hd else .062, .054), ell((x, y - .024, .042), (.069, .076, .043))); f = uni(.008, f, *[ell((x + d, y - .074 + abs(d) * .35, .032), (.0250, .027, .029)) for d in (-.041, 0, .041)])
        def lc(P): z = P[:, 2] + .004 * np.sin(np.arctan2(P[:, 1] - y, P[:, 0] - x) * 5); c = mix(O2, O, sstep(.09, .17, z)); c = stripe(c, sstep(.014, .009, np.abs(z - .142)) * (np.abs(P[:, 0]) > abs(x) - .01)); return soft(mix(c, W, sstep(.106, .092, z)), P)
        obj('leg' + n, surf(f, (x - .10, y - .13, -.004), (x + .10, y + .10, bz + .055), .0115, lc), t, body, 180, .75, 1, .02)
    par = body; p0 = np.array([0, .232, .275]); L = .062                                                          # 尾巴：粗粗一條，環紋、奶油色尾端
    for i in range(6):
        p1 = p0 + [0, L, .006]; r0, r1 = .0600 + .0030 * i, .0630 + .0030 * i; r1 = .0740 if i == 5 else r1
        def tc(P, i=i, p0=p0): u = i + (P[:, 1] - p0[1]) / L; c = stripe(np.broadcast_to(O, P.shape), sstep(.10, .22, np.sin((u - .15) * math.pi / 1.0) * .5)); return soft(mix(c, W, sstep(4.75, 5.05, u + .10 * np.sin(np.arctan2(P[:, 0], P[:, 2] - p0[2]) * 5))), P)
        e = empty(f'tail{i}', p0, par); obj(f'tailm{i}', surf(cap(p0, p1, r0, r1), p0 - .105, p1 + .105, .0125, tc), p0, e, 180, .75, 0, .02); par = e; p0 = p1
    iy, iz = lambda y: np.interp(y, [-1, -.05, .23, 1.5], [-1, -.05, .192, 1.462]), lambda z: np.interp(z, [-1, .055, .140, 1.5], [-1, .055, .118, 1.478])     # 身體短一點、腿短一點，頭放大：幼貓的比例
    warp(lambda P: np.stack([P[:, 0] * (1 + .06 * sstep(.05, .14, P[:, 2]) * sstep(-.12, .02, P[:, 1])), iy(P[:, 1]), iz(P[:, 2])], 1)); grow('head', 1.10); grow('bow', 1.15)
