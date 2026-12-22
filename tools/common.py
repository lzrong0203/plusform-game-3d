# 原型建模共用工具（Blender 5.2 背景執行）：SDF 融合 → 網格、上色、陰影烘焙、輸出 glb。
import bpy, math, numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

def lin(h):
    h = h.lstrip('#'); c = np.array([int(h[i:i+2], 16) / 255 for i in (0, 2, 4)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def mix(a, b, t):
    t = np.clip(np.asarray(t, float), 0, 1)[..., None]; return np.asarray(a) * (1 - t) + np.asarray(b) * t
def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rot(rx=0, ry=0, rz=0):
    rx, ry, rz = map(math.radians, (rx, ry, rz)); cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    return np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])

# ---- SDF ----
def ell(c, r, R=None):
    c = np.array(c, float); r = np.array(r if hasattr(r, '__len__') else (r,) * 3, float)
    def f(P):
        q = P - c
        if R is not None: q = q @ R
        k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1)
        return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
    return f
def cap(a, b, ra, rb=None):
    a, b = np.array(a, float), np.array(b, float); rb = ra if rb is None else rb
    def f(P):
        ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
        return np.linalg.norm(P - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)
    return f
def rbox(c, h, r, R=None):
    c, h = np.array(c, float), np.array(h, float)
    def f(P):
        q = P - c
        if R is not None: q = q @ R
        q = np.abs(q) - h + r
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
    return f
def uni(k, *fs):
    def f(P):
        d = fs[0](P)
        for g in fs[1:]:
            e = g(P)
            if k <= 0: d = np.minimum(d, e)
            else:
                h = np.clip(.5 + .5 * (e - d) / k, 0, 1); d = e * (1 - h) + d * h - k * h * (1 - h)
        return d
    return f
def sub(a, b, k=.01):
    def f(P):
        d, e = a(P), -b(P); h = np.clip(.5 - .5 * (d - e) / k, 0, 1)
        return d * (1 - h) + e * h + k * h * (1 - h)
    return f
def disp(a, g): return lambda P: a(P) + g(P)

def nets(f, lo, hi, cell):
    """表面網：把 SDF 變成四邊形網格"""
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / cell).astype(int) + 1
    ax = [lo[i] + np.arange(n[i]) * cell for i in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    V = np.concatenate([f(G[i:i + 200000]) for i in range(0, len(G), 200000)]).reshape(n)
    c = n - 1; acc = np.zeros((*c, 3)); cnt = np.zeros(c)
    corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    def cv(o): return V[o[0]:o[0] + c[0], o[1]:o[1] + c[1], o[2]:o[2] + c[2]]
    for o in corners:
        for d in range(3):
            if o[d]: continue
            q = list(o); q[d] = 1; a, b = cv(o), cv(q); m = (a < 0) != (b < 0)
            t = np.where(m, a / np.where(a - b == 0, 1, a - b), 0)
            p = np.zeros((*c, 3)); p[...] = o; p[..., d] = t
            acc += p * m[..., None]; cnt += m
    act = cnt > 0; idx = -np.ones(c, int); idx[act] = np.arange(act.sum())
    cellpos = np.stack(np.nonzero(act), -1); verts = lo + (cellpos + acc[act] / cnt[act][:, None]) * cell
    faces = []
    for d in range(3):
        u, w = (d + 1) % 3, (d + 2) % 3
        s = [slice(None)] * 3; s[d] = slice(0, -1); e = [slice(None)] * 3; e[d] = slice(1, None)
        a, b = V[tuple(s)], V[tuple(e)]
        for flip, m in ((False, (a < 0) & (b >= 0)), (True, (a >= 0) & (b < 0))):
            I = np.stack(np.nonzero(m), -1); I = I[(I[:, u] > 0) & (I[:, w] > 0) & (I[:, u] < c[u]) & (I[:, w] < c[w])]
            def at(du, dw):
                J = I.copy(); J[:, u] -= du; J[:, w] -= dw; return idx[J[:, 0], J[:, 1], J[:, 2]]
            q = np.stack([at(1, 1), at(0, 1), at(0, 0), at(1, 0)], -1)
            faces.append(q[:, ::-1] if flip else q)
    return verts, [tuple(map(int, q)) for q in np.concatenate(faces) if min(q) >= 0]

# ---- 一般形狀（回傳 verts, faces）----
def box(c, s, R=None):
    v = np.array([(x, y, z) for x in (-.5, .5) for y in (-.5, .5) for z in (-.5, .5)]) * np.array(s)
    if R is not None: v = v @ R.T
    return v + np.array(c), [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
def tube(pts, rad, seg=8, caps=True):
    pts = np.array(pts, float); n = len(pts); rad = np.broadcast_to(np.array(rad, float), (n,)); T = np.gradient(pts, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
    a = np.array([0, 0, 1.]) if abs(T[0][2]) < .9 else np.array([1., 0, 0]); u = np.cross(T[0], a); u /= np.linalg.norm(u); V = []
    for i in range(n):
        u = u - T[i] * (u @ T[i]); u /= np.linalg.norm(u); w = np.cross(T[i], u)
        for k in range(seg):
            t = 2 * math.pi * k / seg; V.append(pts[i] + rad[i] * (math.cos(t) * u + math.sin(t) * w))
    F = [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for i in range(n - 1) for k in range(seg)]
    if caps: F += [tuple(range(seg))[::-1], tuple((n - 1) * seg + k for k in range(seg))]
    return np.array(V), F
def lathe(prof, seg=32, sx=1, sy=1, a0=0, a1=360, fn=None, c=(0, 0, 0)):
    full = abs(a1 - a0 - 360) < 1e-6; m = seg if full else seg + 1; V = []
    for i, (r, z) in enumerate(prof):
        for k in range(m):
            t = math.radians(a0 + (a1 - a0) * k / seg); rr = r + (fn(t, i / (len(prof) - 1)) if fn else 0)
            V.append((c[0] + rr * math.cos(t) * sx, c[1] + rr * math.sin(t) * sy, c[2] + z))
    F = [(i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k) for i in range(len(prof) - 1) for k in range(seg)]
    return np.array(V), F
def sheet(fn, nu, nv):
    """參數曲面 fn(u,v)->xyz，u、v 0–1"""
    V = np.array([fn(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)]); m = nv + 1
    return V, [(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1) for i in range(nu) for j in range(nv)]
def ball(c, r, seg=12, R=None):
    r = np.array(r if hasattr(r, '__len__') else (r,) * 3, float); V, F = lathe([(math.sin(math.pi * i / (seg // 2)) + 1e-5, -math.cos(math.pi * i / (seg // 2))) for i in range(seg // 2 + 1)], seg)
    V = V * r
    if R is not None:
        V = V @ R.T
        if np.linalg.det(R) < 0: F = [tuple(reversed(q)) for q in F]   # 座標軸是左手系時面會朝裡，遊戲裡會看不見（12/22 眼珠消失）
    return V + np.array(c), F

class Geo:
    """收集多個形狀：每個形狀一個顏色（sRGB 十六進位、線性陣列，或函式 P->顏色）"""
    def __init__(s): s.V, s.F, s.C, s.n = [], [], [], 0
    def add(s, vf, col, jitter=0.0, rnd=None):
        v, f = vf; v = np.asarray(v, float)
        c = np.broadcast_to(col(v), (len(v), 3)).copy() if callable(col) else np.broadcast_to(lin(col) if isinstance(col, str) else np.asarray(col), (len(v), 3)).copy()
        if jitter: c = c * (1 + (rnd or np.random).uniform(-jitter, jitter))
        s.V.append(v); s.C.append(np.clip(c, 0, 1)); s.F += [tuple(i + s.n for i in q) for q in f]; s.n += len(v); return s
    def xf(s, R=None, t=(0, 0, 0), k=1):
        s.V = [((v * k) @ R.T if R is not None else v * k) + np.array(t) for v in s.V]; return s
    def merge(s, o):
        s.V += o.V; s.C += o.C; s.F += [tuple(i + s.n for i in q) for q in o.F]; s.n += o.n; return s

PARTS = []
def obj(name, geo, pivot=(0, 0, 0), parent=None, sharp=40, dec=None, smooth=0, paint=.06, pf=9, solid=0):
    """geo 的座標是整體座標；pivot 是關節位置（整體座標）"""
    V = np.concatenate(geo.V); C = np.concatenate(geo.C); me = bpy.data.meshes.new(name); me.from_pydata((V - np.array(pivot)).tolist(), [], geo.F); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].ravel())
    me.color_attributes.active_color = a
    if getattr(geo, 'N', None): me.attributes.new('sn', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.concatenate(geo.N).astype(np.float32).ravel())   # 毛：借用底下身體的法線
    mods = []
    if smooth: m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = smooth; mods.append(m)
    if solid: m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = solid; m.offset = -1; mods.append(m)
    if dec: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = dec; mods.append(m)
    if mods:
        dg = bpy.context.evaluated_depsgraph_get(); nm = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = nm; me = nm
    me.shade_smooth()
    if sharp < 180: me.set_sharp_from_angle(angle=math.radians(sharp))
    o['pivot'] = list(map(float, pivot)); o['paint'] = paint; o['pf'] = pf
    if parent:
        o.parent = parent; o.location = Vector(pivot) - Vector(parent['pivot'])
    else: o.location = pivot
    PARTS.append(o); return o

def empty(name, pivot=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o['pivot'] = list(map(float, pivot))
    if parent: o.parent = parent; o.location = Vector(pivot) - Vector(parent['pivot'])
    else: o.location = pivot
    return o

def finish(path, ao_dist=.35, rays=28, ground=True, ao_min=.25, extra=None):
    """算每個頂點的環境遮蔽（存在顏色的 alpha），加手繪的顏色起伏，輸出 glb"""
    allV, allF, n = [], [], 0
    for o in PARTS:
        p = Vector(o['pivot'])
        if o.get('noao'): continue
        allV += [v.co + p for v in o.data.vertices]; allF += [tuple(i + n for i in q.vertices) for q in o.data.polygons]; n = len(allV)
    if ground: allV += [Vector(v) for v in ((-50, -50, 0), (50, -50, 0), (50, 50, 0), (-50, 50, 0))]; allF.append((n, n + 1, n + 2, n + 3))
    bvh = BVHTree.FromPolygons(allV, allF); rng = np.random.default_rng(1); D = rng.normal(size=(rays, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; tris = 0
    for o in PARTS:
        me = o.data; p = Vector(o['pivot']); a = me.color_attributes['Col'].data; tris += sum(len(q.vertices) - 2 for q in me.polygons)
        if o.get('flat'): continue                                             # 眼睛、嘴巴：不加陰影也不加髒髒的筆觸
        for v, c in zip(me.vertices, a):
            P = v.co + p; N = v.normal; hit = 0.; tot = 0.
            for d in D:
                d = Vector(d); k = d.dot(N)
                if k < 0: d, k = -d, -k
                tot += k; h = bvh.ray_cast(P + N * .006, d, ao_dist)
                if h[0] is not None: hit += k * (1 - h[3] / ao_dist) ** .6
            ao = max(o.get('aomin', ao_min), 1 - 1.15 * hit / max(tot, 1e-6)); col = c.color; amp = o['paint']; f = o['pf']
            s = 1 + amp * (noise.noise(P * f) + .6 * noise.noise(P * f * 2.7))
            w = amp * .5 * noise.noise(P * f * .6 + Vector((9, 3, 5)))
            c.color = (min(1, col[0] * s * (1 + w)), min(1, col[1] * s), min(1, col[2] * s * (1 - w)), ao)
    for o in PARTS:                                                            # 臉：法線往圓球靠，鼻子和臉頰不會切出碎碎的陰影
        if 'ball' not in o: continue
        me = o.data; bx, by, bz, amt, R = o['ball']; c = Vector((bx, by, bz)); L = []
        for v in me.vertices: d = v.co - c; t = min(1, max(0, (R * 1.18 - d.length) / (R * .22))); L.append(tuple((v.normal * (1 - amt * t) + d.normalized() * amt * t).normalized()))
        me.normals_split_custom_set_from_vertices(L)
    for o in PARTS:
        if 'sn' in o.data.attributes: n = len(o.data.vertices); A = np.empty(n * 3, np.float32); o.data.attributes['sn'].data.foreach_get('vector', A); o.data.normals_split_custom_set_from_vertices(A.reshape(n, 3).tolist())
    m = bpy.data.materials.new('paint')
    for o in PARTS: o.data.materials.clear(); o.data.materials.append(m)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_vertex_color='ACTIVE', export_yup=True, export_apply=False, export_animations=False, export_texcoords=False, export_materials='EXPORT', export_extras=False)
    print('EXPORTED', path, 'parts', len(PARTS), 'tris', tris)

def grow(name, k):
    """某個關節以下整組等比例放大（頭、領結）：以那個關節為中心，子物件的關節也跟著移"""
    r = next(o for o in bpy.data.objects if o.name.split('.')[0] == name); a = np.array(r['pivot'], float); sub_ = [r]
    for o in sub_: sub_ += list(o.children)
    new = {o.name: a + (np.array(o['pivot'], float) - a) * k for o in sub_}
    for o in sub_:
        if o.type == 'MESH': V = np.array([v.co for v in o.data.vertices]) * k; o.data.vertices.foreach_set('co', V.ravel()); o.data.update()
        if 'ball' in o: b = list(o['ball']); o['ball'] = [b[0] * k, b[1] * k, b[2] * k, b[3], b[4] * k]
    for o in sub_: q = new[o.name]; o['pivot'] = list(map(float, q)); o.location = Vector(q) - Vector(o.parent['pivot'] if o.parent else (0, 0, 0))
def warp(fn):
    """整隻一起變形（改頭身比例）：fn(整體座標 Nx3) -> 新座標。關節位置跟著走"""
    obs = [o for o in bpy.data.objects if 'pivot' in o]; new = {}
    for o in obs:
        p = np.array(o['pivot'], float); q = fn(p[None])[0]; new[o.name] = q
        if o.type == 'MESH': V = np.array([v.co for v in o.data.vertices]) + p; o.data.vertices.foreach_set('co', (fn(V) - q).ravel()); o.data.update()
    for o in obs: q = new[o.name]; o['pivot'] = list(map(float, q)); o.location = Vector(q) - (Vector(new[o.parent.name]) if o.parent else Vector((0, 0, 0)))
def reset():
    PARTS.clear(); bpy.ops.wm.read_factory_settings(use_empty=True)

def preview(path, cam, look, size=(900, 900), lens=60, sun=(50, 0, -40)):
    """快速看一眼（EEVEE，不是遊戲裡的樣子）"""
    sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.45, .55, .7, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
    for o in PARTS:
        for m in o.data.materials:
            m.use_nodes = True; nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
            if b and not b.inputs['Base Color'].is_linked:
                a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .9
    l = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); l.data.energy = 3.2; l.data.color = (1, .92, .8); l.rotation_euler = [math.radians(a) for a in sun]; bpy.context.collection.objects.link(l)
    for o in PARTS: o.hide_render = o.name in ('eyesHappy', 'eyesShut', 'mouthSoft', 'mouthOh', 'mouthWorry')   # 表情一次只看一種
    shots = cam if isinstance(cam, list) else [(cam, look, lens, path)]; c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); c.data.lens = lens; bpy.context.collection.objects.link(c); sc.camera = c; cam = shots[0][0]; look = shots[0][1]; c.location = cam; c.rotation_euler = (Vector(look) - Vector(cam)).to_track_quat('-Z', 'Y').to_euler()
    sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in type(sc.render).bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
    sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x, sc.render.resolution_y = size; 
    for cam, look, lens, path in shots: c.data.lens = lens; c.location = cam; c.rotation_euler = (Vector(look) - Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = path; bpy.ops.render.render(write_still=True)
