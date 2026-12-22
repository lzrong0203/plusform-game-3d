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

from girl2 import hero

from elders2 import grandma, uncle
from critters2 import wanglai, peanut, kite
from wax import wax
from cat2 import cat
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
    fu = empty('furled', (0, 0, 0), root); g = Geo(); pl = lambda t, u: np.abs(np.sin(t * 4 + u * 2.4))                       # 收傘：另外做一個完整的捲起來的樣子（傘面直接壓扁會像梳子）
    pr = [(.004, .305), (.018, .285), (.032, .220), (.046, .120), (.060, .0), (.073, -.14), (.084, -.28), (.092, -.40), (.094, -.46), (.084, -.500), (.050, -.518), (.018, -.505)]; uu = np.linspace(0, 11, 45); pr2 = [(np.interp(q, range(12), [a for a, _ in pr]), np.interp(q, range(12), [b for _, b in pr])) for q in uu]
    g.add(lathe(pr2, 72, fn=lambda t, u: .010 * pl(t, u) * min(1, u * 5) * min(1, (1 - u) * 8)), lambda P: mix(lin('#b52c18'), lin('#e8502a'), sstep(.05, .75, pl(np.arctan2(P[:, 1], P[:, 0]), np.interp(-P[:, 2], [-b for _, b in pr2[:-4]], np.linspace(0, 1, 45)[:-4])))))
    g.add(tube([(.094 * math.cos(t), .094 * math.sin(t), -.235) for t in np.linspace(0, 2 * math.pi, 41)], .0105, 8, False), '#fff0d2'); g.add(ball((0, -.105, -.235), (.018, .011, .018), 12), '#f2b233')
    o = obj('furledcloth', g, (0, 0, 0), fu, 180, solid=.008, paint=.06); o['aomin'] = .94      # 建模時被撐開的傘面罩住，陰影不能照算
    g = Geo()
    for i in range(N): a = 2 * math.pi * i / N; d = np.array([math.cos(a), math.sin(a), 0]); g.add(tube([d * R0 * u + [0, 0, prof(u) - .012] for u in (.03, .35, .7, 1.0)], .0065, 5), '#c08a48'); g.add(tube([np.array([0, 0, -.06]) + d * .03, d * R0 * .52 + [0, 0, prof(.52) - .016]], .005, 5), '#d8a660')
    obj('ribs', g, (0, 0, 0), can, 180)
    g = Geo(); g.add(tube([(0, 0, .31), (0, 0, 0), (0, 0, -.35), (0, 0, -.62), (0, -.02, -.69), (0, -.06, -.71), (0, -.095, -.68)], .0165, 10), '#c9964e'); g.add(ball((0, 0, .335), (.03, .03, .045), 10), '#6a3a22')
    for z in (-.18, -.36, -.54): g.add(lathe([(.017, z - .008), (.022, z), (.017, z + .008)], 10), '#a87434')
    g.add(lathe([(.02, -.085), (.036, -.075), (.036, -.05), (.02, -.04)], 12), '#a8743a'); obj('pole', g, (0, 0, 0), root, 60)

ALL = dict(hero=hero, cat=cat, grandma=grandma, uncle=uncle, wanglai=wanglai, peanut=peanut, wax=wax, kite=kite, umbrella=umbrella)
V4 = lambda n, z, d, face, fd: [((0, -d, z + .25), (0, 0, z), 60, f'{PV}/pv_{n}_a.png'), ((d * .62, -d * .78, z + .35), (0, 0, z), 60, f'{PV}/pv_{n}_b.png'), ((d * .55, d * .8, z + .45), (0, 0, z), 60, f'{PV}/pv_{n}_c.png'), ((fd * .28, -fd, face + .04), (0, 0, face), 75, f'{PV}/pv_{n}_d.png')]
CAM = dict(hero=(V4('hero', .66, 3.5, .97, 2.0), None), grandma=(V4('grandma', .66, 3.5, 1.08, 1.6), None), uncle=(V4('uncle', .77, 4.0, 1.28, 1.7), None), cat=(V4('cat', .30, 1.75, .43, 1.15), None), wanglai=(V4('wanglai', .42, 2.5, .38, 1.5), None), peanut=(V4('peanut', .40, 2.3, .52, 1.2), None), wax=(V4('wax', .36, 2.2, .36, 1.25), None), kite=(V4('kite', 0, 2.8, .02, 1.9), None), umbrella=((.6, -3.0, 1.2), (0, 0, -.1)))
for n, fn in ALL.items():
    if only and n not in only: continue
    fn(); finish(os.path.join(OUT, n + '.glb'), .30, 24, n not in ('kite', 'umbrella')); preview(f'{PV}/pv_{n}.png', *CAM[n], size=(620, 760))
