import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from common import *
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'models'); PV = os.environ.get('PV', '/tmp'); os.makedirs(OUT, exist_ok=True)
only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []

def surf(f, lo, hi, cell, col): g = Geo(); v, q = nets(f, lo, hi, cell); g.add((v, q), col); return g
def on_ell(c, r, yaw, pitch, out=0):
    """橢圓球面上的一點和法線（yaw 左右、pitch 上下，正面是 -Y）"""
    y, p = math.radians(yaw), math.radians(pitch); d = np.array([math.sin(y) * math.cos(p), -math.cos(y) * math.cos(p), math.sin(p)]); r = np.array(r)
    t = 1 / np.linalg.norm(d / r); P = d * t; N = P / (r * r); N /= np.linalg.norm(N); return np.array(c) + P + N * out, N
def frame(N):
    z = np.array([0, 0, 1.]); x = np.cross(z, -N); x /= np.linalg.norm(x); y = np.cross(-N, x); return np.stack([x, -N * -1, y], 1) if False else np.stack([x, -N, y], 1)

def eye(g, c, r, yaw, pitch, w, h, iris='#3a2418', hl=True, white=False):
    P, N = on_ell(c, r, yaw, pitch, -.002); R = frame(N)
    if white: g.add(ball(P, (w * 1.28, .010, h * 1.16), 16, R), '#fffaf0'); P = P + N * .006
    g.add(ball(P, (w, .012, h), 16, R), iris)
    if hl: g.add(ball(P + R @ np.array([-w * .35, 0, h * .42]) + N * .011, (w * .36, .005, h * .28), 10, R), '#ffffff'); g.add(ball(P + R @ np.array([w * .3, 0, -h * .45]) + N * .011, (w * .2, .004, h * .14), 8, R), '#ffe9cf')
def on_sdf(f, c, r, yaw, pitch, out):
    """臉不是正橢圓（下巴、嘴鼓出來）：沿同一個方向找真的表面，五官才不會埋進去"""
    P, N = on_ell(c, r, yaw, pitch); d = P - np.array(c); t = np.linspace(.6, 1.6, 200); v = f(np.array(c) + t[:, None] * d); i = np.nonzero(v < 0)[0]; return np.array(c) + d * t[i[-1]] + N * out
def arc(g, c, r, yaw0, yaw1, pf, th, col, n=9, out=.004, f=None):
    g.add(tube([(on_sdf(f, c, r, yaw0 + (yaw1 - yaw0) * i / (n - 1), pf(i / (n - 1) * 2 - 1), out) if f else on_ell(c, r, yaw0 + (yaw1 - yaw0) * i / (n - 1), pf(i / (n - 1) * 2 - 1), out)[0]) for i in range(n)], [th * (.45 + .55 * math.sin(math.pi * i / (n - 1))) for i in range(n)], 6), col)

SKIN = '#f6cfa8'
def human(name, H):
    """一個人：頭、頭髮、身體、手腳分開，關節位置固定，走路在遊戲裡擺。H 是設定"""
    reset(); root = empty('root')
    hipz, hem = H['hip'], H['hem']; neck = H['neck']; hr = np.array(H['head']); hc = np.array([0, -.005, neck + hr[2] * .92]); skin = lin(H.get('skin', SKIN))
    body = empty('body', (0, 0, hipz), root)
    # 頭
    head = empty('head', (0, 0, neck), body)
    f = uni(.05, ell(hc, hr), ell(hc + [0, -.03, -hr[2] * .45], hr * [.72, .72, .5]), cap((0, .01, neck - .06), (0, .01, neck + .05), .062))
    f = uni(.02, f, ell(hc + [0, -hr[1] - .002, -.03], (.017, .016, .014)), *[ell(hc + [s * hr[0] * .98, .015, -.03], (.028, .035, .045)) for s in (-1, 1)])
    blush = [on_ell(hc, hr, s * 42, -20)[0] for s in (-1, 1)]
    def skinc(P):
        c = mix(skin, skin * [.93, .80, .74], sstep(hc[2] - .1, neck - .03, P[:, 2]))
        for b in blush: c = mix(c, lin('#ee8a72'), .62 * np.exp(-(np.linalg.norm(P - b, axis=1) / .047) ** 2))
        return c
    obj('skull', surf(f, hc - hr - [.05, .05, .2], hc + hr + .05, .0135, skinc), (0, 0, neck), head, 180, .5, 1, .03)
    g = Geo()
    if H.get('smile'):
        for s in (-1, 1): arc(g, hc, hr, s * 14, s * 33, lambda t: 3 + 7 * (1 - t * t), .0085, '#4a3024')
    else:
        for s in (-1, 1): eye(g, hc, hr, s * 23, -3, .031, .044)
    eo = obj('eyes', g, (0, 0, hc[2]), head, 180, paint=0); eo['noao'] = 1
    g = Geo()
    for s in (-1, 1): arc(g, hc, hr, s * 13, s * 32, lambda t: 21 + 3 * (1 - t * t), .0065, H['brow'], out=.006)
    arc(g, hc, hr, -11, 11, lambda t: -30 + 6 * t * t, .0075, '#a2473a', out=.003, f=f)
    H.get('face', lambda g, hc, hr: 0)(g, hc, hr); o = obj('face', g, (0, 0, neck), head, 180, paint=0); o['noao'] = 1
    H['hair'](head, hc, hr, neck)
    # 身體
    H['torso'](body, hipz, hem, neck)
    # 手
    shz = neck - .085; sx = H['shoulder']
    for s, nme in ((-1, 'R'), (1, 'L')):
        sh = np.array([s * sx, .005, shz]); el = sh + [s * .055, 0, -.155]; ha = el + [s * .012, -.012, -.15]
        up = empty('arm' + nme, sh, body); g = Geo(); sl = H['sleeve']
        if sl: 
            v, q = tube([sh + (el - sh) * t for t in (-.12, .0, .25, .5, .75, 1, sl[1])], np.array([.03, .058, .064, .068, .073, .080, .086]) * sl[2], 16, False); g.add((v, q), lambda P: mix(lin(sl[0]), lin(sl[0]) * .8, sstep(el[2] + .02, el[2] - .06, P[:, 2])) if not H.get('pattern') else H['pattern'](P))
        obj('sleeve' + nme, g, sh, up, 180, solid=.012) if sl else 0
        obj('upper' + nme, surf(cap(sh, el, .036, .032), np.minimum(sh, el) - .05, np.maximum(sh, el) + .05, .016, lambda P: np.broadcast_to(skin, P.shape).copy()), sh, up, 180, .5)
        lo = empty('fore' + nme, el, up)
        hand = uni(.02, cap(el, ha, .031, .025), ell(ha + [0, -.006, -.032], (.030, .034, .042)), cap(ha + [-s * .01, -.03, -.015], ha + [-s * .024, -.05, -.032], .012))
        obj('hand' + nme, surf(hand, np.minimum(el, ha) - .09, np.maximum(el, ha) + .06, .012, lambda P: mix(skin, skin * [1, .88, .82], .5 * sstep(ha[2], ha[2] - .06, P[:, 2]))), el, lo, 180, .6)
    # 腳
    lx = H.get('legx', .072); knee = hipz * .52
    for s, nme in ((-1, 'R'), (1, 'L')):
        hp = np.array([s * lx, 0, hipz]); kn = np.array([s * lx, -.008, knee]); an = np.array([s * lx, .008, .055])
        th = empty('leg' + nme, hp, body); g = Geo(); pc = H['pants']; pl = pc[1]
        prof = [(pc[2] * .8, hipz + .05), (pc[2], hipz - .02), (pc[2] * 1.02, (hipz + pl) / 2), (pc[2] * .98, max(pl, knee - .02))]
        g.add(lathe(prof, 18, c=(s * lx, 0, 0)), lambda P: mix(lin(pc[0]), lin(pc[0]) * .75, sstep(hipz, pl, P[:, 2]))); obj('thighcloth' + nme, g, hp, th, 180, solid=.01)
        obj('thigh' + nme, surf(cap(hp, kn, .05, .041), np.minimum(hp, kn) - .06, np.maximum(hp, kn) + .06, .017, lambda P: np.broadcast_to(skin, P.shape).copy()), hp, th, 180, .5)
        sn = empty('shin' + nme, kn, th)
        fo = uni(.03, cap(kn, an, .040, .030), ell((s * lx, -.028, .034), (.040, .070, .026)))
        long = pl < knee
        def lc(P, long=long):
            c = np.broadcast_to(skin, P.shape).copy()
            return mix(c, lin(pc[0]) * .85, (P[:, 2] > pl).astype(float)) if long else c
        obj('shinm' + nme, surf(fo, (s * lx - .07, -.13, -.005), (s * lx + .07, .07, knee + .05), .013, lc), kn, sn, 180, .55)
        if long: obj('cuff' + nme, Geo().add(lathe([(pc[2] * .98, knee + .03), (pc[2] * 1.02, pl)], 18, c=(s * lx, 0, 0)), pc[0]), kn, sn, 180, solid=.01)
        g = Geo(); sc = H['shoe']; g.add(ball((s * lx, -.026, .012), (.050, .084, .014), 16), sc[0])
        for y in (-.062, -.022): g.add(tube([(s * lx + .047 * math.cos(a), y, .018 + .050 * math.sin(a)) for a in np.linspace(0, math.pi, 9)], .011, 6), sc[1])
        obj('shoe' + nme, g, kn, sn, 180)

def bob(head, hc, hr, neck):
    a = [ell(hc + [0, .022, .035], hr * 1.13), ell(hc + [0, .055, -.075], hr * [1.10, .98, .82])]
    a += [ell(hc + [s * hr[0] * 1.0, -.03, -.085], (.055, .10, .155), rot(0, s * 6, 0)) for s in (-1, 1)]
    f = uni(.05, *a)
    f = sub(f, ell(hc + [0, -.215, -.055], (.178, .19, .148)), .02)            # 臉
    f = sub(f, rbox(hc + [0, 0, -.33], (.5, .5, .115), .02), .03)              # 髮尾剪齊
    bangs = [ell(hc + [x, -hr[1] * .99 + abs(x) * .42, .085 - abs(x) * .10], (.050, .030, .078), rot(-14, x * 70, 0)) for x in (-.165, -.098, -.032, .034, .1, .165)]
    f = uni(.016, f, *bangs)
    f = disp(f, lambda P: .0045 * np.sin(np.arctan2(P[:, 0], -(P[:, 1] - hc[1]) + 1e-6) * 26 + 3 * np.sin(P[:, 2] * 9)) * sstep(hc[2] + .24, hc[2] + .05, P[:, 2]))
    def hc_(P):
        an = np.arctan2(P[:, 0], P[:, 1] - hc[1]); st = .5 + .5 * np.sin(an * 21 + 2 * np.sin(an * 7)); up = sstep(hc[2] - .16, hc[2] + .22, P[:, 2])
        c = mix(lin('#4a2a1c'), lin('#7a4a2e'), st * .55 + .15); ring = np.exp(-((P[:, 2] - hc[2] - .125) / .035) ** 2); return mix(c * (.72 + .4 * up)[:, None], lin('#c08a5c'), ring * (.35 + .3 * st))
    obj('hair', surf(f, hc - [.34, .32, .34], hc + [.34, .34, .32], .0115, hc_), (0, 0, neck), head, 180, .42, 1, .05)
    g = Geo(); p = hc + np.array([.205, -.075, .165])                             # 紅色蝴蝶結
    for s in (-1, 1): v, q = nets(uni(.01, ell(p + [s * .02 + .01, 0, s * .040], (.026, .022, .042), rot(0, s * 28 + 15, 0))), p - .12, p + .12, .010); g.add((v, q), '#d8392b')
    g.add(ball(p + [.012, 0, 0], .019, 10), '#b52a20')
    for s in (-1, 1): g.add(tube([p + [.01, .0, 0], p + [.03, .01 * s, -.05], p + [.022, .022 * s, -.095]], [.009, .013, .004], 6), '#cf3427')
    obj('ribbon', g, (0, 0, neck), head, 180)

def raincoat(body, hipz, hem, neck):
    Y = '#f7c531'
    def fold(t, u): return (.010 * math.sin(t * 9 + 1) + .006 * math.sin(t * 17)) * u ** 1.4
    prof = [(.058, neck + .012), (.088, neck - .012), (.135, neck - .045), (.156, neck - .085), (.162, neck - .15), (.176, neck - .25), (.196, neck - .35), (.215, hem + .03), (.222, hem)]
    g = Geo(); a = 11
    def col(P):
        t = sstep(neck, hem, P[:, 2]); an = np.arctan2(P[:, 1], P[:, 0]); s = .5 + .5 * np.sin(an * 9 + 1); c = mix(lin(Y), lin('#e39a1c'), .30 * t + .35 * t * (1 - s)); return mix(c, lin('#d98f1e'), (P[:, 2] < hem + .022) * .8)
    g.add(lathe(prof, 44, 1.12, .86, -90 + a, 270 - a, fold), col)
    obj('coat', g, (0, 0, hipz), body, 180, solid=.012)
    g = Geo()                                                                  # 門襟、鈕扣、口袋
    for i, z in enumerate((neck - .11, neck - .20, neck - .29)): g.add(ball((.052 + .006 * i, -.148 - .013 * i, z), (.0135, .008, .0135), 10), '#8a5a1e')
    for s in (-1, 1): g.add(box((s * .125, -.137, hem + .115), (.082, .012, .070), rot(-9, 0, s * 38)), '#eeb423'); g.add(box((s * .125, -.143, hem + .152), (.090, .014, .020), rot(-9, 0, s * 38)), '#d9961f')
    obj('coatbits', g, (0, 0, hipz), body, 40)
    f = uni(.03, ell((0, 0, neck - .16), (.125, .088, .17)), ell((0, 0, hipz + .01), (.128, .092, .085)))
    obj('shirt', surf(f, (-.2, -.15, hipz - .1), (.2, .15, neck + .04), .02, lambda P: mix(lin('#fbf0dc'), lin('#3d4470'), (P[:, 2] < hipz + .085).astype(float))), (0, 0, hipz), body, 180, .6)
    # 帽子披在背後
    ring = [cap((.085 * math.cos(t), .012 + .078 * math.sin(t), neck + .006 + .02 * math.sin(t)), (.085 * math.cos(t2), .012 + .078 * math.sin(t2), neck + .006 + .02 * math.sin(t2)), .030) for t, t2 in zip(np.linspace(-1.05, math.pi + 1.05, 13)[:-1], np.linspace(-1.05, math.pi + 1.05, 13)[1:])]
    f = uni(.02, *ring, ell((0, .115, neck - .045), (.115, .058, .088), rot(18, 0, 0)))
    obj('hood', surf(f, (-.2, -.14, neck - .2), (.2, .24, neck + .1), .0125, lambda P: mix(lin('#f9cd3f'), lin('#dc971f'), sstep(neck + .02, neck - .12, P[:, 2]) * .8)), (0, 0, hipz), body, 180, .5, 1)
    # 書包
    g = Geo(); v, q = nets(uni(.01, rbox((-.225, .03, hem + .13), (.035, .088, .068), .022), rbox((-.243, .03, hem + .158), (.024, .094, .046), .018)), (-.32, -.12, hem), (-.12, .18, hem + .26), .011)
    g.add((v, q), lambda P: mix(lin('#6f7440'), lin('#8b8f55'), sstep(hem + .11, hem + .19, P[:, 2]))); g.add(ball((-.27, .03, hem + .12), .011, 8), '#d6a94a')
    N = 40; pts = []; pz = np.array([q[1] for q in prof])[::-1]; pr = np.array([q[0] for q in prof])[::-1]
    for i in range(N + 1):                                                     # 背帶貼著雨衣繞一圈
        t = 2 * math.pi * i / N; x = -.055 + .175 * math.cos(t); z = (neck - .035 + hem + .17) / 2 + ((neck - .035) - (hem + .17)) / 2 * math.cos(t)
        r = np.interp(z, pz, pr) + .020; q = max(0, 1 - (x / (1.12 * r)) ** 2); pts.append((x, -math.copysign(math.sqrt(q) * r * .86, math.sin(t)) if abs(math.sin(t)) > 1e-6 else 0, z))
    g.add(tube(pts, .0105, 6, False), '#5d6136'); obj('bag', g, (0, 0, hipz), body, 60)

def hero():
    human('hero', dict(hip=.50, hem=.455, neck=.965, head=(.222, .205, .212), brow='#5a3524', shoulder=.150, sleeve=('#f4c02c', 1.28, 1.0), pants=('#3d4470', .36, .078), shoe=('#5c6a9a', '#7f8fc4'), hair=bob, torso=raincoat))

def cloth_torso(col, w=1, bottom=0, extra=None):
    def f(body, hipz, hem, neck):
        prof = [(.055, neck + .008), (.10, neck - .03), (.150 * w, neck - .075), (.168 * w, neck - .16), (.178 * w, neck - .27), (.182 * w, hem + .02), (.178 * w, hem)]
        if callable(col): prof = [(np.interp(u, np.linspace(0, 1, len(prof)), [q[0] for q in prof]), np.interp(u, np.linspace(0, 1, len(prof)), [q[1] for q in prof])) for u in np.linspace(0, 1, 62)]
        obj('coat', Geo().add(lathe(prof, 168 if callable(col) else 36, 1.1, .88, fn=lambda t, u: .006 * math.sin(t * 8) * u), col), (0, 0, hipz), body, 180, solid=.01)
        obj('belly', surf(ell((0, 0, hipz + .04), (.150 * w, .125 * w, .10)), (-.3, -.3, hipz - .1), (.3, .3, hipz + .2), .024, lambda P: np.broadcast_to(lin(extra['pants']), P.shape).copy()), (0, 0, hipz), body, 180, .6)
        if extra.get('fn'): extra['fn'](body, hipz, hem, neck)
    return f

def flowers(P):
    """花布：花真的長在布的表面，五片花瓣＋黃花心，旁邊兩片葉子，間隔排開不重疊"""
    base = mix(lin('#f3e2c4'), lin('#ead2b0'), .5 + .5 * np.sin(P[:, 2] * 70 + 2 * np.sin(P[:, 0] * 25)))
    a = np.arctan2(P[:, 1] / .88, P[:, 0]); r = np.hypot(P[:, 0], P[:, 1] / .88); u = a * .172; v = P[:, 2]; W = 2 * math.pi * .172; rng = np.random.default_rng(5); cols = ('#d2402f', '#e8765a', '#c9527a', '#4f7fae')
    n = 0
    for row in range(14):
        for k in range(13):
            cu = -W / 2 + W * (k + .5 * (row % 2) + rng.uniform(-.12, .12)) / 13; cv = .42 + row * .052 + rng.uniform(-.006, .006); du = (u - cu + W / 2) % W - W / 2; dv = v - cv; d = np.hypot(du, dv); n += 1
            if d.min() > .05: continue
            th = np.arctan2(dv, du) + rng.uniform(0, 6); big = (n % 3) != 0; R = .027 if big else .017
            for s2 in (-1, 1): e = np.hypot((du * .8 + s2 * dv * .6 - R * 1.25) / 1.9, (-s2 * du * .6 + dv * .8)); base = mix(base, lin('#5f8a4c'), sstep(.0085, .0050, e) * .9)
            base = mix(base, lin(cols[n % 4]), sstep(1.05, .88, d / (R * (.74 + .26 * np.cos(5 * th)))) * .95); base = mix(base, lin('#f2b233'), sstep(.0085, .0055, d) * (1 if big else 0))
    return base
def curls(head, hc, hr, neck):
    rng = np.random.default_rng(3); a = [ell(hc + [0, .03, .045], hr * 1.05)]
    for i in range(46):
        y, p = rng.uniform(-180, 180), rng.uniform(-18, 88)
        if abs(y) < 58 and p < 38: continue
        a.append(ell(on_ell(hc + [0, .015, .02], hr * 1.08, y, p)[0], rng.uniform(.042, .060)))
    f = sub(uni(.012, *a), ell(hc + [0, -.21, -.045], (.168, .19, .150)), .015)
    obj('hair', surf(f, hc - .36, hc + .36, .0125, lambda P: mix(lin('#8d8a88'), lin('#e6e1da'), sstep(hc[2] - .1, hc[2] + .25, P[:, 2]))), (0, 0, neck), head, 180, .4, 1)
    obj('bun', surf(ell(hc + [0, .20, .13], .075), hc + [-.1, .1, .03], hc + [.1, .3, .23], .016, lambda P: np.broadcast_to(lin('#c9c4be'), P.shape).copy()), (0, 0, neck), head, 180, .6)
def glasses(g, hc, hr):
    for s in (-1, 1):
        P, N = on_ell(hc, hr, s * 23, -1, .022); R = frame(N); g.add(tube([P + R @ np.array([.047 * math.cos(t), 0, .043 * math.sin(t)]) for t in np.linspace(0, 2 * math.pi, 17)], .0052, 6, False), '#8a5b36')
    a, b = on_ell(hc, hr, -9, 1, .026)[0], on_ell(hc, hr, 9, 1, .026)[0]; g.add(tube([a, (a + b) / 2 + [0, -.006, .008], b], .0048, 6), '#8a5b36')
def fan(body, hipz, hem, neck):
    pass
def grandma():
    human('grandma', dict(hip=.44, hem=.43, neck=.86, head=(.205, .19, .195), brow='#b9b2aa', shoulder=.158, sleeve=('#f3e2c4', 1.0, 1.05), pattern=flowers, smile=True, face=glasses, pants=('#7a4650', .10, .078), legx=.078, shoe=('#a8433c', '#c4564c'), hair=curls, torso=cloth_torso(flowers, 1.12, extra=dict(pants='#7a4650')), skin='#efc29a'))
def bald(head, hc, hr, neck):
    """阿伯：頭頂光光，後腦和兩側一圈短短的灰髮（貼著頭皮的薄殼，前面切開露出臉）"""
    shell = sub(ell(hc, hr * 1.075), ell(hc, hr * .97), .008); low = rbox(hc + [0, .10, -.035], [.30, .175, .085], .05)
    f0 = lambda P: np.maximum(shell(P), low(P)); f = disp(f0, lambda P: .006 * np.sin(P[:, 2] * 95 + 3 * np.sin(P[:, 0] * 30)) + .004 * np.sin(P[:, 0] * 80 + P[:, 1] * 70))
    obj('hair', surf(f, hc - .30, hc + .30, .0105, lambda P: mix(lin('#8f8b87'), lin('#dcd7d0'), sstep(hc[2] - .12, hc[2] + .05, P[:, 2]))), (0, 0, neck), head, 180, .4, 1)

def towel(body, hipz, hem, neck):
    pts = [(.13 * math.cos(t), .015 + .105 * math.sin(t), neck - .02) for t in np.linspace(-.3, math.pi + .3, 13)]; g = Geo(); w = '#a9cbe2'
    g.add(tube([(.105, -.15, neck - .30), (.112, -.152, neck - .20), (.128, -.115, neck - .09)] + pts + [(-.128, -.115, neck - .09), (-.112, -.152, neck - .20), (-.105, -.15, neck - .30)], .030, 10), lambda P: mix(lin(w), lin('#ffffff'), (np.abs(P[:, 2] - neck + .27) < .012).astype(float)))
    obj('towel', g, (0, 0, hipz), body, 180)
def uncle():
    human('uncle', dict(hip=.50, hem=.47, neck=.97, head=(.205, .19, .205), brow='#8a847d', shoulder=.168, sleeve=None, smile=True, pants=('#7d7148', .30, .088), legx=.08, shoe=('#5a4a3a', '#7a6248'), hair=bald, torso=cloth_torso('#efe6cf', 1.12, extra=dict(pants='#7d7148', fn=towel)), skin='#dba274'))

def cat():
    reset(); root = empty('root'); O, D, W = lin('#f08a2a'), lin('#c25a14'), lin('#fff1da')
    bz = .235; body = empty('body', (0, 0, bz), root)
    def stripes(P, f=30, ph=0): return sstep(.25, .75, .5 + .5 * np.sin(P[:, 1] * f + ph + 1.4 * np.cos(P[:, 0] * 9)))
    def bc(P):
        c = mix(O, D, stripes(P) * sstep(bz - .06, bz + .05, P[:, 2]) * .85); return mix(c, W, sstep(bz - .02, bz - .085, P[:, 2] + .25 * np.maximum(0, -P[:, 1] - .14)))
    f = uni(.07, ell((0, .07, bz), (.115, .17, .112)), ell((0, -.10, bz + .012), (.102, .125, .110)), ell((0, -.17, bz + .06), (.075, .075, .085)))
    obj('torso', surf(f, (-.17, -.3, .08), (.17, .3, .45), .013, bc), (0, 0, bz), body, 180, .5, 1, .04)
    hp = (0, -.185, bz + .085); head = empty('head', hp, body); hc = np.array([0, -.235, bz + .165]); hr = np.array([.135, .115, .115])
    ears = [uni(.0, sub(ell(hc + [s * .083, .012, .105], (.047, .028, .078), rot(0, s * 24, 0)), ell(hc + [s * .083, -.02, .10], (.027, .022, .052), rot(0, s * 24, 0)), .008)) for s in (-1, 1)]
    f = uni(.03, ell(hc, hr), ell(hc + [0, -.085, -.038], (.062, .048, .042)), *[ell(hc + [s * .075, -.035, -.035], (.062, .06, .055)) for s in (-1, 1)]); f = uni(.02, f, *ears)
    def fc(P):
        q = P - hc; c = np.broadcast_to(O, P.shape).copy()
        fore = (q[:, 2] > .035) & (np.abs(q[:, 0]) < .075); c = mix(c, D, fore * sstep(.4, .8, .5 + .5 * np.cos(q[:, 0] * 115)) * .9)
        side = np.abs(q[:, 0]) > .085; c = mix(c, D, side * sstep(.5, .85, .5 + .5 * np.sin(q[:, 2] * 85 + 1)) * (q[:, 2] < .05) * .8)
        c = mix(c, W, sstep(.075, .055, np.sqrt(q[:, 0] ** 2 + (q[:, 2] + .045) ** 2 * 1.4)) * (q[:, 1] < -.03)); 
        for s in (-1, 1): c = mix(c, lin('#f39b8a'), .5 * np.exp(-(np.linalg.norm(q - [s * .088, -.075, -.022], axis=1) / .026) ** 2)); c = mix(c, lin('#f3b79c'), sstep(.022, .010, np.linalg.norm((q - [s * .083, -.014, .10]) * [1, .8, .55], axis=1)))
        return c
    obj('skull', surf(f, hc - [.2, .2, .17], hc + [.2, .16, .24], .0095, fc), hp, head, 180, .5, 1, .03)
    g = Geo()
    for s in (-1, 1): eye(g, hc, hr, s * 27, 3, .0205, .027, '#3a2a16')
    o = obj('eyes', g, (0, hc[1], hc[2] + .003), head, 180, paint=0); o['noao'] = 1
    g = Geo(); n = hc + [0, -.131, -.022]; g.add(ball(n, (.012, .008, .008), 8), '#d9645a')
    for s in (-1, 1):
        g.add(tube([n + [0, -.001, -.008], n + [s * .008, 0, -.022], n + [s * .022, .006, -.020]], .0028, 5), '#8a4030')
        for k in (-1, 0, 1): g.add(tube([hc + [s * .06, -.112, -.04 + k * .012], hc + [s * .16, -.10, -.045 + k * .026]], [.0022, .0008], 4), '#fffdf5')
    o = obj('face', g, hp, head, 180, paint=0); o['noao'] = 1
    g = Geo(); b = np.array([0, -.262, bz + .042])                               # 領結
    for s in (-1, 1): v, q = nets(ell(b + [s * .036, 0, 0], (.034, .016, .027), rot(0, 0, 0)), b - .09, b + .09, .009); g.add((v, q), '#34507e')
    g.add(ball(b + [0, -.008, 0], .013, 8), '#26406a'); g.add(tube([(.075 * math.sin(t), -.185 - .068 * math.cos(t), bz + .055 + .012 * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 21)], .009, 6, False), '#2f4a76'); obj('bow', g, (0, 0, bz), body, 180)
    for nme, x, y in (('FR', -.062, -.14), ('FL', .062, -.14), ('BR', -.068, .15), ('BL', .068, .15)):
        t = np.array([x, y, bz - .02]); foot = np.array([x, y - .008, .030]); f = uni(.03, cap(t, foot, .044, .031), ell((x, y - .022, .024), (.035, .045, .024)))
        def lc(P): c = mix(O, D, sstep(.4, .8, .5 + .5 * np.sin(P[:, 2] * 70)) * (P[:, 2] > .085) * .8); return mix(c, W, sstep(.075, .055, P[:, 2]))
        obj('leg' + nme, surf(f, (x - .07, y - .09, -.005), (x + .07, y + .07, bz + .05), .012, lc), t, body, 180, .55)
    par = body; p0 = np.array([0, .215, bz + .045])                              # 尾巴五節
    for i in range(6):
        p1 = p0 + [0, .055, .012]; r0, r1 = .034 - .002 * i, .032 - .002 * i
        e = empty(f'tail{i}', p0, par); obj(f'tailm{i}', surf(uni(0, cap(p0, p1, r0, r1)), p0 - .05, p1 + .05, .0125, lambda P, i=i: mix(O, W if i == 5 else D, (.9 if i == 5 else .8 * (i % 2)) * np.ones(len(P)))), p0, e, 180, .5); par = e; p0 = p1

def big_eye(g, c, r, yaw, pitch, w, h): eye(g, c, r, yaw, pitch, w, h, '#4a2412', True, True)
def leafblade(L, w, bend, thick=.0, base='#4f8a2e', tip='#a9c552', cup=.25):
    """一片葉子：從原點往 +Z 長、往 -Y 彎"""
    def fn(u, v):
        t = u; a = bend * t; y = -L * (1 - math.cos(a)) / max(bend, 1e-3); z = L * math.sin(a) / max(bend, 1e-3); ww = w * (math.sin(math.pi * min(1, .18 + t * .82)) ** .75) * (1 - t ** 5); s = v * 2 - 1
        return (s * ww, y - cup * ww * (1 - s * s) * -1 * math.cos(a), z + cup * ww * (1 - s * s) * math.sin(a))
    v, f = sheet(fn, 9, 4); t = np.repeat(np.linspace(0, 1, 10), 5); s = np.tile(np.abs(np.linspace(-1, 1, 5)), 10)
    return v, f, mix(mix(lin(base), lin(tip), t), lin('#dfe39a'), (1 - s) * .25)
def crown(center, layers, name, parent, seed=2):
    g = Geo(); rng = np.random.default_rng(seed)
    for n, L, w, lean, bend, z in layers:
        for i in range(n):
            v, f, c = leafblade(L * rng.uniform(.9, 1.1), w, bend * rng.uniform(.85, 1.15), base=rng.choice(['#4c8530', '#5a9438', '#437a2c'])); R = rot(0, 0, 360 * i / n + rng.uniform(-9, 9) + z * 400) @ rot(lean, 0, 0)
            g.add((v @ R.T + np.array(center) + [0, 0, z], f), c)
    return obj(name, g, center, parent, 180, solid=.008)

def wanglai():
    reset(); root = empty('root'); c = np.array([0, 0, .36]); r = np.array([.27, .255, .30]); body = empty('body', (0, 0, .07), root)
    def lat(P):
        q = P - c; a = np.arctan2(q[:, 0], -q[:, 1]); z = q[:, 2] / r[2]; u = a * 11 / (2 * math.pi) * 1.0; v = np.arcsin(np.clip(z, -1, 1)) * 2.5
        A, B = np.abs(((u + v) % 1) - .5) * 2, np.abs(((u - v) % 1) - .5) * 2; return A, B
    face = lambda P: np.exp(-((np.linalg.norm((P - (c + [0, -r[1], .02])) / [.19, .2, .13], axis=1)) ** 4))
    def bump(P): A, B = lat(P); e = np.maximum(A, B); return (.018 * sstep(.70, 1, e) - .006) * (1 - .92 * face(P))
    base = uni(.05, ell(c, r), ell(c + [0, 0, -.12], r * [1.0, 1.0, .62]))
    def col(P):
        A, B = lat(P); e = np.maximum(A, B); k = 1 - .9 * face(P); cc = mix(lin('#ffc83a'), lin('#f0a01e'), sstep(.55, .05, (P[:, 2] - .06) / .6)); cc = mix(cc, lin('#c9781a'), sstep(.74, .97, e) * k * .85); cc = mix(cc, lin('#9a5a16'), sstep(.20, .10, np.maximum(A, B)) * k * .75)
        for s in (-1, 1): cc = mix(cc, lin('#ee6f4a'), .7 * np.exp(-(np.linalg.norm(P - on_ell(c, r, s * 36, -5)[0], axis=1) / .045) ** 2))
        return cc
    obj('torso', surf(disp(base, bump), (-.36, -.36, .02), (.36, .36, .74), .0125, col), (0, 0, .07), body, 180, .5, 0, .04)
    crown((0, 0, .635), [(7, .30, .046, 62, .9, 0), (6, .33, .044, 38, .7, .015), (5, .33, .040, 16, .5, .03)], 'crown', body)
    g = Geo()
    for s in (-1, 1): big_eye(g, c, r * 1.01, s * 21, 9, .034, .046)
    o = obj('eyes', g, (0, 0, c[2] + .05), body, 180, paint=0); o['noao'] = 1
    g = Geo(); m, N = on_ell(c, r, 0, -5, -.004); R = frame(N); g.add(ball(m, (.036, .012, .030), 14, R), '#8a2a1e'); g.add(ball(m + R @ np.array([0, 0, -.012]) + N * .006, (.022, .008, .014), 10, R), '#ee7f6a')
    for s in (-1, 1): arc(g, c, r, s * 13, s * 28, lambda t: 25 + 2 * (1 - t * t), .0075, '#7a4312', out=.006)
    o = obj('face', g, (0, 0, .07), body, 180, paint=0); o['noao'] = 1
    for s, n in ((-1, 'R'), (1, 'L')):
        p, _ = on_ell(c, r, s * 74, -10, -.01); v, f, cc = leafblade(.17, .045, .5); obj('arm' + n, Geo().add((v @ (rot(0, s * 105, 0)).T + p, f), cc), p, body, 180, solid=.012)
        fp = np.array([s * .10, -.05, .07]); obj('foot' + n, surf(ell((s * .10, -.075, .036), (.060, .080, .036)), (s * .1 - .08, -.18, -.005), (s * .1 + .08, .03, .09), .012, lambda P: np.broadcast_to(lin('#f0a42c'), P.shape).copy()), fp, body, 180, .5)

def peanut():
    reset(); root = empty('root'); body = empty('body', (0, 0, .05), root); c2 = np.array([0, 0, .52]); r2 = np.array([.155, .145, .165])
    base = uni(.045, ell((0, 0, .215), (.205, .19, .195)), ell(c2, r2)); face = lambda P: np.exp(-((np.linalg.norm((P - (c2 + [0, -r2[1], .0])) / [.13, .2, .085], axis=1)) ** 4))
    def ridge(P): a = np.arctan2(P[:, 0], -P[:, 1]); z = P[:, 2]; u = np.abs(np.sin(a * 5 + .7 * np.sin(z * 16))); v = np.abs(np.sin(z * 24 + 1.3 * np.sin(a * 5))); return sstep(.45, .05, np.minimum(u, v + .12))
    def col(P): k = ridge(P) * (1 - .85 * face(P)); cc = mix(lin('#dda25a'), lin('#f6d08e'), k); return mix(mix(cc, lin('#c98a44'), .5 * sstep(.25, .03, P[:, 2])), lin('#ee8563'), sum(.6 * np.exp(-(np.linalg.norm(P - on_ell(c2, r2, s * 38, -14)[0], axis=1) / .032) ** 2) for s in (-1, 1)))
    obj('torso', surf(disp(base, lambda P: -.011 * ridge(P) * (1 - .9 * face(P))), (-.27, -.27, .01), (.27, .27, .74), .0115, col), (0, 0, .05), body, 180, .5, 0, .05)
    g = Geo()
    for s in (-1, 1): arc(g, c2, r2, s * 13, s * 34, lambda t: 2 - 6 * (1 - t * t), .0075, '#5a3416')
    o = obj('eyes', g, (0, 0, c2[2]), body, 180, paint=0); o['noao'] = 1; g = Geo(); arc(g, c2, r2, -9, 9, lambda t: -19 + 5 * t * t, .006, '#8a3f28'); o = obj('face', g, (0, 0, .05), body, 180, paint=0); o['noao'] = 1
    g = Geo(); g.add(tube([(0, 0, .67), (0, .005, .73), (.03, .0, .775), (.075, 0, .775), (.095, 0, .74), (.072, 0, .715), (.052, 0, .735)], [.016, .014, .013, .012, .010, .008, .005], 8), '#7fa63c'); obj('crown', g, (0, 0, .67), body, 180)
    for s, n in ((-1, 'R'), (1, 'L')):
        p = np.array([s * .155, -.06, .345]); obj('arm' + n, surf(cap(p, p + [s * .055, -.03, -.045], .030, .034), p - .11, p + .11, .012, lambda P: np.broadcast_to(lin('#e4ad66'), P.shape).copy()), p, body, 180, .5)
        fp = np.array([s * .085, -.03, .05]); obj('foot' + n, surf(ell((s * .085, -.05, .032), (.055, .070, .032)), (s * .085 - .08, -.15, -.005), (s * .085 + .08, .04, .08), .012, lambda P: np.broadcast_to(lin('#d99c52'), P.shape).copy()), fp, body, 180, .5)

def kite():
    reset(); root = empty('root'); W, Hh = .36, .44
    def pt(u, v): x, z = u * W, v * Hh; return np.array([x, .05 * (abs(u) ** 1.5) + .02 * v * v, z])
    g = Geo(); T, B, L, R_, O = (0, 1), (0, -1.15), (-1, .12), (1, .12), (0, .12); quad = [((T, L, O), '#f6e3b0'), ((T, O, R_), '#5f9ed0'), ((L, B, O), '#7db4da'), ((O, B, R_), '#f8e8bc')]
    for tri, cl in quad:
        n = 26; V, F, ids = [], [], {}
        for i in range(n + 1):
            for j in range(n + 1 - i): k = n - i - j; q = (np.array(tri[0]) * i + np.array(tri[1]) * j + np.array(tri[2]) * k) / n; ids[i, j] = len(V); V.append(pt(*q))
        for i in range(n):
            for j in range(n - i):
                F.append((ids[i, j], ids[i + 1, j], ids[i, j + 1]))
                if i + j < n - 1: F.append((ids[i + 1, j], ids[i + 1, j + 1], ids[i, j + 1]))
        rng = np.random.default_rng(len(cl) + int(tri[0][0] * 3 + tri[1][0] * 5)); 
        def pc(P, cl=cl):
            c = np.broadcast_to(lin(cl), P.shape).copy(); return mix(c, lin('#e0573f') if cl[1] == 'f' else lin('#ffffff'), .75 * (np.sin(P[:, 0] * 31 + 1) * np.sin(P[:, 2] * 27) > .72))
        g.add((np.array(V), F), pc)
    obj('sail', g, (0, 0, 0), root, 180, solid=.008)
    g = Geo(); bam = '#c99a52'
    for a, b in ((T, B), (L, R_), (T, L), (T, R_), (B, L), (B, R_)): g.add(tube([pt(*(np.array(a) + (np.array(b) - np.array(a)) * t)) + [0, -.012, 0] for t in np.linspace(0, 1, 7)], .011, 6), bam)
    for p in (T, B, L, R_): g.add(ball(pt(*p) + [0, -.012, 0], .024, 10), '#d23f31')
    obj('frame', g, (0, 0, 0), root, 180)
    g = Geo(); fr = np.eye(3)
    for s in (-1, 1): p = pt(s * .33, .30) + [0, -.020, 0]; g.add(ball(p, (.058, .010, .066), 16, rot(0, s * 6, 0)), '#fffaf0'); g.add(ball(p + [s * -.008, -.008, -.004], (.036, .008, .046), 14), '#4a2412'); g.add(ball(p + [-.012, -.015, .018], (.013, .005, .015), 8), '#ffffff')
    o = obj('eyes', g, (0, -.02, .13), root, 180, paint=0); o['noao'] = 1
    g = Geo(); g.add(ball(pt(0, -.12) + [0, -.022, 0], (.060, .010, .036), 14), '#a83226'); g.add(ball(pt(0, -.15) + [0, -.028, 0], (.036, .007, .016), 10), '#f08a74')
    for s in (-1, 1): g.add(tube([pt(s * .47, .56) + [0, -.03, 0], pt(s * .33, .58) + [0, -.03, 0], pt(s * .2, .47) + [0, -.03, 0]], [.006, .011, .006], 6), '#4a2412'); g.add(tube([pt(s * .56 + .05 * t / 6 * math.cos(t), .02 + .05 * t / 6 * math.sin(t)) + [0, -.022, 0] for t in np.linspace(0, 11, 22)], .006, 5), '#e0573f')
    o = obj('face', g, (0, 0, 0), root, 180, paint=0); o['noao'] = 1

def umbrella():
    reset(); root = empty('root'); R0, Hh, N = .86, .30, 20; can = empty('canopy', (0, 0, 0), root)
    def prof(u): return Hh * (1 - u ** 1.75)
    def dome(off):
        def fn(u, v):
            a = 2 * math.pi * v; rib = abs(math.sin(a * N / 2)); r = u * R0 * (1 - .035 * rib * u); return (r * math.cos(a), r * math.sin(a), prof(u) - .028 * rib * u * u + off)
        return sheet(fn, 14, N * 6)
    def col(P):
        r = np.hypot(P[:, 0], P[:, 1]) / R0; a = np.arctan2(P[:, 1], P[:, 0]); s = np.abs(np.sin(a * N / 2)); c = mix(lin('#ec5a28'), lin('#d43a1e'), .5 * (1 - s) + .3 * r); c = mix(c, lin('#f58a45'), .35 * sstep(.55, .1, r)); return mix(c, lin('#b32c18'), sstep(.955, .985, r))
    o = obj('cloth', Geo().add(dome(0), col), (0, 0, 0), can, 180, solid=.006, paint=.12, pf=6)
    g = Geo()
    for i in range(N):                                                          # 傘緣白花、傘骨
        a = 2 * math.pi * (i + .5) / N; u = .80; r = u * R0 * .97; q = np.array([r * math.cos(a), r * math.sin(a), prof(u) - .010]); nrm = np.array([math.cos(a) * .62, math.sin(a) * .62, .78]); t = np.array([-math.sin(a), math.cos(a), 0]); b = np.cross(nrm, t)
        for k in range(5): th = 2 * math.pi * k / 5; g.add(ball(q + (t * math.cos(th) + b * math.sin(th)) * .021 + nrm * .010, (.0155, .0155, .005), 8, np.stack([t, b, nrm], 1)), '#fff3dc')
        g.add(ball(q + nrm * .013, (.010, .010, .005), 6, np.stack([t, b, nrm], 1)), '#f2b233')
    obj('blossom', g, (0, 0, 0), can, 180)
    g = Geo()
    for i in range(N): a = 2 * math.pi * i / N; d = np.array([math.cos(a), math.sin(a), 0]); g.add(tube([d * R0 * u + [0, 0, prof(u) - .012] for u in (.03, .35, .7, 1.0)], .0065, 5), '#c08a48'); g.add(tube([np.array([0, 0, -.06]) + d * .03, d * R0 * .52 + [0, 0, prof(.52) - .016]], .005, 5), '#d8a660')
    obj('ribs', g, (0, 0, 0), can, 180)
    g = Geo(); g.add(tube([(0, 0, .31), (0, 0, 0), (0, 0, -.35), (0, 0, -.62), (0, -.02, -.69), (0, -.06, -.71), (0, -.095, -.68)], .0165, 10), '#c9964e'); g.add(ball((0, 0, .335), (.03, .03, .045), 10), '#6a3a22')
    for z in (-.18, -.36, -.54): g.add(lathe([(.017, z - .008), (.022, z), (.017, z + .008)], 10), '#a87434')
    g.add(lathe([(.02, -.085), (.036, -.075), (.036, -.05), (.02, -.04)], 12), '#a8743a'); obj('pole', g, (0, 0, 0), root, 60)

ALL = dict(hero=hero, cat=cat, grandma=grandma, uncle=uncle, wanglai=wanglai, peanut=peanut, kite=kite, umbrella=umbrella)
CAM = dict(hero=((1.0, -3.2, 1.35), (0, 0, .72)), grandma=((1.0, -3.2, 1.35), (0, 0, .65)), uncle=((1.0, -3.2, 1.35), (0, 0, .72)), cat=((1.0, -1.35, .75), (0, 0, .25)), wanglai=((.8, -2.2, .95), (0, 0, .45)), peanut=((.7, -2.0, .85), (0, 0, .4)), kite=((.5, -2.2, .2), (0, 0, 0)), umbrella=((.6, -3.0, 1.2), (0, 0, -.1)))
for n, fn in ALL.items():
    if only and n not in only: continue
    fn(); finish(os.path.join(OUT, n + '.glb'), .30, 24, n not in ('kite', 'umbrella')); preview(f'{PV}/pv_{n}.png', *CAM[n], size=(620, 760))
