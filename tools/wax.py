# 蓮霧仔：照 wax_cute_turn 量的比例。梨形、下面五瓣、臉在中間一塊奶油色、頭頂一根梗一片葉子、額頭一滴水
# 乾掉的樣子（crowndry 垂下來的枯葉）也在同一個模型裡，縮小和褪色由遊戲做（src/beasts/wax.ts）
from kit import *
from critters2 import eyes_set
DK = '#5a2a22'
def wax():
    reset(); PARTS.clear(); root = empty('root'); pv = (0, 0, .05); body = empty('body', pv, root)
    base = uni(.13, ell((0, 0, .218), (.240, .212, .166)), ell((0, 0, .400), (.160, .150, .204)))
    def crease(P):                                                              # 五瓣：正面中間一道溝，往下越深，往上慢慢不見
        a = np.arctan2(P[:, 0], -P[:, 1]); c = (1 - np.abs(np.sin(a * 2.5))) ** 1.5; return c * sstep(.36, .12, P[:, 2])
    rib = lambda P: .5 + .5 * np.cos(np.arctan2(P[:, 0], -P[:, 1]) * 15)
    face = lambda P: np.exp(-(((P[:, 0] / .128) ** 2 + ((P[:, 2] - .345) / .082) ** 2) ** 1.3)) * (P[:, 1] < 0)
    F = disp(base, lambda P: .072 * crease(P) + .0030 * rib(P) * (1 - face(P)) * sstep(.10, .25, P[:, 2]))
    K = Face(F, (0, 0, .36), .06, .30, .176); bl = [K.on(s * 41, -13) for s in (-1, 1)]
    def col(P):
        z = P[:, 2]; c = mix(lin('#e23a55'), lin('#c9243f'), sstep(.24, .05, z)); c = mix(c, lin('#f0607a'), .55 * sstep(.42, .56, z)); c = mix(c, lin('#d8cf62'), sstep(.552, .606, z) * .95)
        c = mix(c, lin('#b01c36'), .75 * crease(P)); c = mix(c, lin('#ffd9b4'), np.clip(face(P) * 1.12, 0, 1) * .97); c = mix(c, lin('#f4798c'), .16 * rib(P) * (1 - face(P)))
        for b in bl: c = mix(c, lin('#ff7a72'), .75 * np.exp(-(np.linalg.norm((P - b) * [1, .8, 1.2], axis=1) / .036) ** 2))
        return c
    o = obj('torso', surf(F, (-.29, -.27, .02), (.29, .27, .66), .0092, col), pv, body, 180, .8, 1, .010); o['aomin'] = .76
    eyes_set(K, 27, 0, .0305, .0385, .0280, (.66, .86), pv, body, (11.5, 7.5)); a = np.linspace(-1, 1, 15)
    for s, n in ((-1, 'R'), (1, 'L')): g = Geo(); line(g, K.onv(s * (27 + 8 * a), 24 - 4.0 * a + 1.5 * (1 - a * a), .0044), .0058, '#8a3428', 8, ta=.35); flat(obj('brow' + n, g, K.on(s * 27, 24), body, 180, paint=0))
    g = Geo(); [K.hatch(g, s, 42, -14, '#e2473f', 3, 3.2, .0030, 3.4) for s in (-1, 1)]; flat(obj('hatch', g, pv, body, 180, paint=0))
    M = dict(tong=(.80, .62), deep='#9c2c34', pink='#ff8f90')
    g = Geo(); K.mouth(g, 8.0, lambda u: 1.6 * u * u, lambda u: -9.5 * (1 - np.abs(u) ** 2.1) ** .56 + 1.6 * u * u, False, -15, **M); flat(obj('mouthOpen', g, pv, body, 180, paint=0))
    g = Geo(); K.arc(g, 9.5, lambda u: 5.5 * u * u, .0052, '#8a3428', -19); flat(obj('mouthSoft', g, pv, body, 180, paint=0))
    g = Geo(); K.mouth(g, 5.0, lambda u: 3.0 * (1 - u * u) ** .6, lambda u: -4.4 * (1 - np.abs(u) ** 2.2) ** .7, False, -18, **M); flat(obj('mouthOh', g, pv, body, 180, paint=0))
    # 額頭那滴水：半透明做不出來，用淡粉加一點反光
    d = K.on(0, 52, .001); N = K.nrm(d); X = fr(N); g = Geo(); dr = lathe([(.0004, .047), (.0065, .031), (.0160, .009), (.0205, -.009), (.0170, -.024), (.0085, -.0320), (.0004, -.0335)], 22, 1, .55); U = np.array([0, 0, 1.]) - N * N[2]; U /= np.linalg.norm(U); R_ = np.stack([np.cross(U, -N) * -1, N, U], 1)
    if np.linalg.det(R_) < 0: R_[:, 0] *= -1
    g.add(dr, lambda P: mix(lin('#ffc9d4'), lin('#fff1f3'), sstep(-.02, .035, P[:, 2]))); g.add(ball((-.0075, .0105, -.004), (.0042, .0025, .0070), 10), '#ffffff'); g.xf(R_, d); flat(obj('drop', g, d, body, 180, paint=0))
    # 梗和葉子：新鮮的（crown）往旁邊翹，枯的（crowndry）垂下來
    top = np.array([0, 0, .592])
    def leaf(g, base, D, up, L, W, bend, c0, c1, vein):
        D = np.array(D, float); D /= np.linalg.norm(D); S = np.cross(D, up); S /= np.linalg.norm(S); Uu = np.cross(S, D)
        def fn(u, v): w = W * math.sin(math.pi * min(1, u ** .82)) ** .85 * (1 - .15 * u); q = (v - .5) * 2; return base + D * L * u + S * w * q + Uu * (bend * u * u * L + .16 * w * q * q)
        V, Fc = sheet(fn, 18, 8); uv = np.array([(i / 18, j / 8) for i in range(19) for j in range(9)]); q = np.abs(uv[:, 1] - .5) * 2; k = sstep(.16, .03, q) + .45 * sstep(.82, 1., np.cos((uv[:, 0] * 7 - q * 1.6) * 2 * math.pi)) * (q < .92); cc = mix(mix(lin(c0), lin(c1), q * .8), lin(vein), np.clip(k, 0, 1) * .75)
        g.add((V, Fc), lambda P: cc); g.add(tube([fn(u, .5) + Uu * .0006 for u in np.linspace(0, .97, 12)], np.linspace(.0062, .0014, 12), 7), vein)
    g = Geo(); st = crv([top, top + [0, 0, .045], top + [.004, 0, .086], top + [.005, 0, .118]], 24); g.add(tube(st, np.linspace(.0235, .0200, 24), 14), lambda P: mix(lin('#8a9a36'), lin('#6f9a3a'), sstep(.60, .66, P[:, 2]))); g.add(ball(top + [.005, 0, .118], (.0205, .0205, .008), 14), '#8fb052')
    leaf(g, top + [.016, -.004, .058], (1, -.10, .34), (.05, -1, .30), .205, .070, -.10, '#8dbb3c', '#6d9f2f', '#b9d873'); obj('crown', g, top, body, 180, paint=.0, solid=.004)
    g = Geo(); st = crv([top, top + [0, 0, .040], top + [.022, 0, .082], top + [.060, 0, .088], top + [.086, 0, .062]], 26); g.add(tube(st, np.linspace(.0210, .0120, 26), 12), lambda P: mix(lin('#8d8142'), lin('#7a6a34'), sstep(.60, .68, P[:, 2])))
    leaf(g, top + [.084, 0, .064], (.42, -.20, -1), (.9, -.4, .4), .165, .046, .20, '#b99343', '#94702f', '#d8bb74'); obj('crowndry', g, top, body, 180, paint=.0, solid=.004)
    red = lambda P: mix(lin('#ea4560'), lin('#cf2b46'), sstep(.10, .0, P[:, 2]))
    for s, n in ((-1, 'R'), (1, 'L')):
        p, q = np.array([s * .128, -.176, .226]), np.array([s * .066, -.226, .218]); obj('arm' + n, surf(uni(.03, cap(p, q, .034, .038), ell(q, (.042, .038, .037))), np.minimum(p, q) - .08, np.maximum(p, q) + .08, .0090, lambda P: np.broadcast_to(lin('#ec4a64'), (len(P), 3))), p, body, 180, .7, 1, .010)
        x = s * .088; obj('foot' + n, surf(ell((x, -.046, .050), (.062, .078, .052)), (x - .09, -.15, -.012), (x + .09, .06, .12), .0095, red), (x, -.02, .05), body, 180, .7, 1, .010)
