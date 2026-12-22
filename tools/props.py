import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from common import *
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'models'); PV = os.environ.get('PV', '/tmp'); only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
WOOD = '#8f6236'
def banyan():
    """老榕樹的樹幹、板根、枝條、氣根。葉子在遊戲裡用手繪葉叢的卡片長出來（位置寫在 banyan.json）"""
    import json; reset(); rng = np.random.default_rng(5); prims = []; tips = []
    for i in range(9):                                                          # 互相纏繞的主幹
        a = 2 * math.pi * i / 9 + rng.uniform(-.2, .2); p = None
        for k in range(9):
            t = k / 8; an = a + 1.5 * t; r = .95 * (1 - t) ** 2.4 + .30 + .10 * math.sin(t * 7 + i); q = np.array([r * math.cos(an) * 1.15, r * math.sin(an) * .85, 3.0 * t - .12]); ra = .20 * (1 - .35 * t)
            if p is not None: prims.append(cap(p, q, pr, ra))
            p, pr = q, ra
    for i in range(13):                                                         # 板根
        a = 2 * math.pi * i / 13 + rng.uniform(-.15, .15); L = rng.uniform(1.3, 2.3); d = np.array([math.cos(a) * 1.15, math.sin(a) * .8, 0]); w = np.array([-d[1], d[0], 0]) * rng.uniform(-.25, .25); pts = [d * .55 + [0, 0, .62], d * .95 + w * .3 + [0, 0, .24], d * (.95 + (L - .95) * .5) + w * .7 + [0, 0, .09], d * L + w * 1.4 + [0, 0, -.02]]
        for u, v, ru, rv in zip(pts, pts[1:], (.20, .15, .11), (.15, .11, .05)): prims.append(cap(u, v, ru, rv))
    br = []
    for i, (az, L, up) in enumerate(((180, 3.7, .55), (150, 2.9, 1.0), (205, 2.6, .9), (0, 3.7, .6), (28, 2.9, 1.05), (-25, 2.6, .8), (90, 2.0, 1.2), (-90, 2.2, 1.0), (120, 1.6, 1.7), (60, 1.5, 1.75), (250, 1.5, 1.6))):
        a = math.radians(az); p = np.array([.25 * math.cos(a), .2 * math.sin(a), 2.6]); pr = .24
        for k in range(1, 6): t = k / 5; q = np.array([L * t * math.cos(a), L * t * .85 * math.sin(a), 2.6 + up * (t ** .7) * 1.35 + .12 * math.sin(k * 2.2 + i)]); ra = .24 * (1 - t) + .06; prims.append(cap(p, q, pr, ra)); p, pr = q, ra; br.append(q)
        tips.append(p.tolist())
    f = uni(.09, *prims); f = disp(f, lambda P: .022 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 17 + P[:, 2] * 3.1 + 2 * np.sin(P[:, 2] * 1.7)) * sstep(3.4, 1.0, P[:, 2]))
    def col(P):
        s = .5 + .5 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 17 + P[:, 2] * 3.1 + 2 * np.sin(P[:, 2] * 1.7)); c = mix(lin('#6d4a30'), lin('#b08659'), s); return mix(c, lin('#7d8a4a'), .45 * sstep(.5, .0, P[:, 2]) * (.4 + .6 * s))
    v, q = nets(f, (-4.1, -2.9, -.15), (4.1, 2.9, 4.8), .066); obj('trunk', Geo().add((v, q), col), (0, 0, 0), None, 180, .30, 1, .16, 3)
    g = Geo()
    for i in range(46):                                                         # 氣根
        b = br[rng.integers(8, len(br))] if i % 3 else br[rng.integers(0, len(br))]; x, y = b[0] + rng.uniform(-.25, .25), b[1] + rng.uniform(-.25, .25); L = rng.uniform(.8, 1.9)
        if abs(x) < 1.0: continue
        g.add(tube([(x + .03 * math.sin(k * 1.9 + i), y, b[2] - L * k / 5) for k in range(6)], np.linspace(.024, .007, 6), 5), '#8a5f3c')
    obj('roots', g, (0, 0, 0), None, 180, paint=.1)
    json.dump(dict(tips=tips), open(os.path.join(OUT, 'banyan.json'), 'w'))

def tileroof(g, w, run, rise, z, over, rng, cols=16, rows=7, tones=('#d9603a', '#c94f2e', '#e27a4c', '#b9472b')):
    ang = math.atan2(rise, run)
    for side in (-1, 1):
        for i in range(cols):
            x = -w / 2 + w * (i + .5) / cols
            for k in range(rows):
                t0, t1 = k / rows, (k + 1.12) / rows; r = w / cols * .52; y = lambda t: side * (run + over) * t; zz = lambda t: z + rise - (rise + over * rise / run) * t
                pts = [(x, y(t0), zz(t0) + .010), (x, y(t1), zz(t1) + .022)]; g.add(tube(pts, [r * .92, r], 8, True), rng.choice(tones), .08, rng)
        g.add(box((0, side * (run + over) / 2, z + rise / 2 - .5 * over * rise / run - .01), (w, math.hypot(run + over, rise * (1 + over / run)), .035), rot(-side * math.degrees(ang), 0, 0)), '#7a3420')

def shrine():
    reset(); rng = np.random.default_rng(1); g = Geo()
    g.add(box((0, 0, .11), (1.5, 1.35, .22)), '#b9b2a6').add(box((0, -.10, .27), (1.24, 1.0, .10)), '#cfc7b8')
    for x in (-.52, .52): g.add(box((x, .08, .72), (.10, .78, .82)), '#c9563a')
    g.add(box((0, .44, .72), (1.0, .08, .82)), '#d9694a').add(box((0, .30, .42), (.94, .34, .14)), '#e8b04a').add(box((0, .385, .82), (.80, .02, .52)), '#f0c04c')
    for x in (-.42, .42): g.add(tube([(x, -.42, .32), (x, -.42, 1.12)], .048, 12), '#c23a2a'); g.add(ball((x, -.42, .34), (.075, .075, .04), 12), '#a8a196')
    g.add(box((0, -.42, 1.14), (1.02, .09, .10)), '#3f7a68').add(box((0, -.47, 1.14), (.40, .03, .15)), '#2a4d7a')
    obj('base', g, sharp=30); g = Geo(); tileroof(g, 1.5, .62, .34, 1.20, .16, rng, 11, 4)
    v = [(x, 0, 1.53 + .16 * abs(x / .82) ** 2.6) for x in np.linspace(-.82, .82, 15)]; g.add(tube(v, .052, 8), '#e9dfca')
    for s in (-1, 1): g.add(tube([(s * .80, 0, 1.75), (s * .92, 0, 1.86), (s * 1.0, 0, 2.0)], [.045, .032, .008], 8), '#d95a38')
    for i in range(7): a = (i - 3) / 3; g.add(ball((a * .42, 0, 1.68 + .05 * (1 - a * a)), (.05, .035, .05), 8), ('#3f8f7a', '#e8b04a', '#d9503a')[i % 3])
    obj('roof', g, sharp=40); g = Geo()                                          # 香爐、紅燈籠、供品
    g.add(lathe([(.02, .32), (.10, .33), (.13, .40), (.12, .45), (.135, .47), (.10, .47), (.09, .43), (.0, .43)], 16, c=(0, -.30, 0)), '#b98a3a')
    for i in range(3): g.add(tube([(-.03 + .03 * i, -.30, .44), (-.035 + .035 * i, -.30, .62)], .006, 5), '#a8382a')
    for x in (-.62, .62): g.add(ball((x, -.40, .98), (.085, .085, .10), 14), '#e0402c'); g.add(box((x, -.40, 1.085), (.07, .07, .02)), '#e8b04a').add(box((x, -.40, .875), (.07, .07, .02)), '#e8b04a').add(tube([(x, -.40, .865), (x, -.40, .76)], [.012, .02], 6), '#e8b04a').add(tube([(x, -.40, 1.09), (x * .82, -.40, 1.17)], .006, 4), '#5a3a20')
    for i, p in enumerate(((-.2, .2, .53), (-.12, .22, .53), (-.16, .21, .60))): g.add(ball(p, .05, 10), '#f0902c')
    obj('bits', g, sharp=60)

def pole():
    def wood(P):                                                                 # 老木頭：直的木紋、裂縫、下半截刷過柏油、雨水痕
        a = np.arctan2(P[:, 1], P[:, 0]); z = P[:, 2]; g1 = .5 + .5 * np.sin(a * 11 + 1.6 * np.sin(z * 1.7) + .6 * np.sin(z * 6.1)); c = mix(lin('#6f543c'), lin('#b8987a'), g1); c = mix(c, lin('#3a2a20'), sstep(.93, .99, .5 + .5 * np.sin(a * 5 + .9 * np.sin(z * 1.1))) * .8); c = mix(c, lin('#3b302a'), sstep(.75, .25, z + .10 * np.sin(a * 6)) * .75); return mix(c, lin('#8f9a86'), sstep(.55, .95, .5 + .5 * np.sin(a * 3 + z * .8)) * .25)
    reset(); g = Geo(); zz = np.linspace(-.2, 5.2, 70); g.add(tube([(.02 * max(0, (z - 2.4) / 2.8), 0, z) for z in zz], [np.interp(z, (-.2, 2.4, 5.2), (.105, .09, .07)) for z in zz], 28), wood)
    for z in (4.72, 3.75): g.add(tube([(.012, 0, z - .015), (.012, 0, z + .015)], .092, 14, False), '#8e979b')
    g.add(box((0, -.098, 1.92), (.13, .012, .19)), '#f0e6cc'); g.add(box((0, -.105, 1.965), (.095, .006, .035)), '#c8432f')
    for z in (1.93, 1.905, 1.88): g.add(box((0, -.105, z), (.09, .006, .008)), '#8a7a66')
    for z, w in ((4.95, 1.25), (4.55, .9)):
        g.add(box((0, -.07, z), (w, .07, .09)), '#7d5c3e')
        for s in (-1, 1): g.add(ball((s * w * .44, -.07, z + .10), (.04, .04, .06), 10), '#f2eee4'); 
    g.add(tube([(0, -.05, 3.9), (.0, -.45, 4.12), (0, -.72, 4.10)], .022, 6), '#5c6a70'); g.add(lathe([(.02, 4.14), (.05, 4.12), (.17, 4.03), (.18, 4.01), (.02, 4.05)], 16, c=(0, -.74, 0)), '#4f7f74'); g.add(ball((0, -.74, 4.01), .055, 10), '#fff0b8')
    g.add(tube([(0, 0, z) for z in np.linspace(.95, 1.55, 37)], .103, 20, False), lambda P: mix(lin('#e8b32c'), lin('#2f2a26'), (np.sin(P[:, 2] * 32 + np.arctan2(P[:, 1], P[:, 0])) > 0).astype(float))); obj('pole', g, sharp=50)

def bench():
    reset(); g = Geo(); [g.add(box((0, y, .42), (1.35, .13, .05)), WOOD, .12) for y in (-.15, 0, .15)]; [g.add(box((x, 0, .20), (.09, .38, .40)), '#a59c8e') for x in (-.5, .5)]; obj('bench', g, sharp=30)
def bridge():
    """被大水沖斷的小水泥橋：兩邊各剩一截"""
    reset(); g = Geo(); rng = np.random.default_rng(3)
    for s in (-1, 1):
        g.add(box((s * 1.55, 0, .02), (.95, 1.5, .20), rot(0, s * 5, 0)), '#b7afa2'); g.add(box((s * 1.02, .12, -.12), (.40, 1.1, .16), rot(0, s * 32, 8)), '#a69e92')
        for y in (-.66, .66): g.add(box((s * 1.72, y, .32), (.10, .10, .46)), '#c4bcae'); g.add(box((s * 1.95, y, .50), (.55, .07, .07), rot(0, s * -4, 0)), '#c4bcae')
        for k in range(3): g.add(tube([(s * .95, -.4 + .4 * k, .02), (s * .72, -.38 + .4 * k, .07 + .05 * k)], .012, 5), '#8a4a2c')
    for i in range(7): g.add(box((rng.uniform(-.5, .5), rng.uniform(-.7, .7), -.55), rng.uniform(.16, .36, 3), rot(*rng.uniform(0, 90, 3))), '#a39b8f', .1, rng)
    obj('bridge', g, sharp=30)
def stones():
    """水圳邊、田埂用的石頭，五種形狀"""
    reset(); rng = np.random.default_rng(11)
    for i in range(5):
        r = np.array([.23, .19, .14]) * rng.uniform(.85, 1.15, 3); a = rng.uniform(0, 9, 3); f = disp(ell((0, 0, 0), r), lambda P, a=a: .020 * np.sin(P[:, 0] * 17 + a[0]) * np.sin(P[:, 1] * 19 + a[1]) + .012 * np.sin(P[:, 2] * 31 + a[2])); v, q = nets(f, (-.33, -.33, -.24), (.33, .33, .24), .034)
        obj(f'stone{i}', Geo().add((v, q), lambda P: mix(lin('#8f8a86'), lin('#c9c2b4'), sstep(-.08, .12, P[:, 2]))), dec=.45, sharp=180, paint=.14, pf=7)
    for o in PARTS: o['noao'] = 1
def farmhouse():
    """遠處的小農舍"""
    reset(); rng = np.random.default_rng(2); g = Geo(); g.add(box((0, 0, .9), (3.4, 2.2, 1.8)), '#efe4d0').add(box((0, 0, .2), (3.46, 2.26, .4)), '#c4694a'); [g.add(box((x, -1.11, 1.05), (.5, .05, .55)), '#5c6e74') for x in (-1.05, 1.05)]; g.add(box((0, -1.11, .75), (.6, .05, 1.2)), '#7a4a2c'); tileroof(g, 3.8, 1.15, .75, 1.8, .25, rng, 10, 4); obj('farm', g, sharp=30)
def paper():
    reset(); g = Geo(); g.add(sheet(lambda u, v: ((u - .5) * .42, (v - .5) * .56, .02 + .05 * (2 * u - 1) ** 2 + .03 * math.sin(v * 5)), 8, 8), '#fffaf0'); obj('paper', g, solid=.004, sharp=180)

ALL = dict(banyan=banyan, shrine=shrine, pole=pole, bench=bench, bridge=bridge, stones=stones, farmhouse=farmhouse, paper=paper)
CAM = dict(banyan=((3, -13, 4), (0, 0, 2.4)), shrine=((1.8, -4.6, 2.4), (0, 0, .9)), pole=((3, -11, 3), (0, 0, 2.6)), bench=((1, -3, 1.4), (0, 0, .2)), bridge=((2, -5.5, 3), (0, 0, 0)), stones=((.6, -1.6, .8), (0, 0, 0)), farmhouse=((4, -9, 4), (0, 0, 1)), paper=((.3, -1.2, .9), (0, 0, 0)))
for n, fn in ALL.items():
    if only and n not in only: continue
    fn(); big = n in ('banyan', 'farmhouse', 'pole'); finish(os.path.join(OUT, n + '.glb'), .9 if big else .4, 16 if n == 'banyan' else 24, n not in ('bridge', 'paper', 'stones')); preview(f'{PV}/pv_{n}.png', *CAM[n], size=(620, 760))
