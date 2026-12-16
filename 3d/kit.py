"""Shared tools for build_specimens.py: surfaces, procedural PBR textures, baked shading, GLB export."""
import bpy, bmesh, glob, math, os
import numpy as np
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
LIB = os.environ.get('VALLEY_LIB', os.path.expanduser('~/BKClaude/Asset Library/3D'))
OUT = os.path.join(ROOT, 'public', '3d')
os.makedirs(OUT, exist_ok=True)
TAU = 2 * math.pi


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()


MATS = {}


# ------------------------------------------------------------------ noise and colour
def hexc(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def fbm(h, w, fy, fx, seed=0, octaves=4, gain=0.5):
    """Value noise in [0,1], seamless left to right. fy, fx: cells of the first octave."""
    r = np.random.default_rng(seed)
    out, amp, total = np.zeros((h, w), np.float32), 1.0, 0.0
    for o in range(octaves):
        gy, gx = max(1, int(fy * 2 ** o)), max(1, int(fx * 2 ** o))
        if gy > h or gx > w:
            break
        g = r.random((gy + 2, gx)).astype(np.float32)
        ys, xs = np.linspace(0, gy, h, endpoint=False), np.linspace(0, gx, w, endpoint=False)
        y0, x0 = ys.astype(int), xs.astype(int)
        ty, tx = (ys - y0)[:, None], (xs - x0)[None]
        ty, tx = ty * ty * (3 - 2 * ty), tx * tx * (3 - 2 * tx)
        x1 = (x0 + 1) % gx
        a = g[y0][:, x0] * (1 - tx) + g[y0][:, x1] * tx
        b = g[y0 + 1][:, x0] * (1 - tx) + g[y0 + 1][:, x1] * tx
        out += amp * (a * (1 - ty) + b * ty)
        total += amp
        amp *= gain
    return out / total


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    t = np.asarray(t, np.float32)
    return a + (b - a) * (t[..., None] if t.ndim == 2 else t)


def grid(h, w):
    """v (0 bottom .. 1 top), u (0 .. 1), row 0 = top of the image."""
    return np.linspace(1, 0, h, dtype=np.float32)[:, None] * np.ones((1, w), np.float32), \
        np.ones((h, 1), np.float32) * np.linspace(0, 1, w, dtype=np.float32)[None]


def blur(a, n=1):
    for _ in range(n):
        a = (np.roll(a, 1, 0) + a * 2 + np.roll(a, -1, 0)) / 4
        a = (np.roll(a, 1, 1) + a * 2 + np.roll(a, -1, 1)) / 4
    return a


# ------------------------------------------------------------------ images and materials
def image(name, px, data=False):
    h, w = px.shape[:2]
    if px.ndim == 2:
        px = np.repeat(px[..., None], 3, -1)
    if px.shape[-1] == 3:
        px = np.concatenate([px, np.ones((h, w, 1), np.float32)], -1)
    im = bpy.data.images.new(name, w, h, alpha=True)
    if data:
        im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(np.flipud(np.clip(px, 0, 1)).astype(np.float32).ravel())
    im.pack()
    return im


def normals(height, strength):
    """Height (0..1) to a tangent-space normal map. strength is in texture widths."""
    gy, gx = np.gradient(height * strength * height.shape[1] / 100)
    n = np.stack([-gx, gy, np.ones_like(height)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * .5 + .5


def material(name, base=None, color=(.5, .5, .5), rough=.6, metal=0.0, normal=None, alpha=False, coat=0.0, coat_rough=.1):
    """base, normal: pixel arrays. rough: a number or an array. Names starting 'leaf' get translucency on the site."""
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt, b = m.node_tree, m.node_tree.nodes['Principled BSDF']

    def tex(px, suffix, data):
        n = nt.nodes.new('ShaderNodeTexImage')
        n.image = image(f'{name}_{suffix}', px, data)
        return n

    if base is not None:
        t = tex(base, 'c', False)
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if alpha:
            nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
    else:
        c = hexc(color) ** 2.2 if isinstance(color, str) else color
        b.inputs['Base Color'].default_value = (*map(float, c), 1)
    b.inputs['Metallic'].default_value = metal
    if isinstance(rough, np.ndarray):
        orm = np.stack([np.ones_like(rough), rough, np.full_like(rough, metal)], -1)
        t = tex(orm, 'r', True)
        s = nt.nodes.new('ShaderNodeSeparateColor')
        nt.links.new(t.outputs['Color'], s.inputs[0])
        nt.links.new(s.outputs['Green'], b.inputs['Roughness'])
        if metal:
            nt.links.new(s.outputs['Blue'], b.inputs['Metallic'])
    else:
        b.inputs['Roughness'].default_value = rough
    if normal is not None:
        t = tex(normal, 'n', True)
        n = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(t.outputs['Color'], n.inputs['Color'])
        nt.links.new(n.outputs['Normal'], b.inputs['Normal'])
    if coat:
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = coat_rough
    m.use_backface_culling = False
    MATS[name] = m
    return m


def read(path, size=None, data=True):
    im = bpy.data.images.load(path)
    im.colorspace_settings.name = 'Non-Color'      # raw file values
    w, h = im.size
    if size and w > size:
        im.scale(size, round(h * size / w))
        w, h = im.size
    px = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(px)
    bpy.data.images.remove(im)
    return np.flipud(px.reshape(h, w, 4)).copy()


def scan_material(asset, size=1536, sat=1.0, val=1.0):
    """A Poly Haven plant's own textures, repacked for the web."""
    t = f'{LIB}/Models/{asset}/textures/{asset}'
    col = read(f'{t}_diff_2k.jpg', size)[..., :3]
    grey = col.mean(-1, keepdims=True)
    col = np.clip((grey + (col - grey) * sat) * val, 0, 1) ** .80     # scans are lit flat and read dark on paper white
    a = read(f'{t}_alpha_2k.png', size)[..., :1] if os.path.exists(f'{t}_alpha_2k.png') else np.ones_like(col[..., :1])
    # bleed leaf colour outwards so mip-maps do not draw a pale edge round every leaf
    m = (a > .5).astype(np.float32)
    c, w = col * m, m.copy()
    for k in (1, 2, 4, 8, 16, 32):
        for ax in (0, 1):
            c = c + np.roll(c, k, ax) + np.roll(c, -k, ax)
            w = w + np.roll(w, k, ax) + np.roll(w, -k, ax)
        c, w = c / np.maximum(w, 1e-4), (w > 0).astype(np.float32)
    col = np.where(m > 0, col, c)
    return material('leaf_' + asset, np.concatenate([col, a], -1),
                    rough=np.clip(read(f'{t}_rough_2k.exr', 1024)[..., 0], .22, 1),
                    normal=read(f'{t}_nor_gl_2k.exr', 1024)[..., :3], alpha=True)


# ------------------------------------------------------------------ geometry
def mesh(name, verts, faces, uvs=None, mat=None, smooth=True, normals_=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    if uvs is not None:
        idx = np.empty(len(me.loops), np.int32)
        me.loops.foreach_get('vertex_index', idx)
        me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.asarray(uvs, np.float32)[idx].ravel())
    if smooth:
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    me.update()
    if normals_ is not None:
        me.normals_split_custom_set_from_vertices([tuple(n) for n in normals_])
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if mat:
        me.materials.append(mat)
    return ob


def sheet(name, fn, nu, nv, mat, wrap=False, uv=None):
    """A surface from fn(u, v) -> xyz. wrap joins u=1 back to u=0 (the uv seam keeps its own column)."""
    vs, uvs, fs = [], [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = i / nu, j / nv
            vs.append(fn(0 if wrap and i == nu else u, v))
            uvs.append(uv(u, v) if uv else (u, v))
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            fs.append((a, a + 1, a + nu + 2, a + nu + 1))
    ob = mesh(name, vs, fs, uvs, mat)
    if wrap:
        weld_normals(ob)
    return ob


def outward(ob):
    """Turns a closed skin right side out."""
    me = ob.data
    co = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    co = co - co.mean(0)
    tri = np.array([(p.vertices[0], p.vertices[i], p.vertices[i + 1]) for p in me.polygons for i in range(1, len(p.vertices) - 1)])
    if np.einsum('ij,ij->i', co[tri[:, 0]], np.cross(co[tri[:, 1]], co[tri[:, 2]])).sum() < 0:
        me.flip_normals()
        me.update()


def weld_normals(ob):
    """Average the normals of doubled-up vertices, so a uv seam does not show as a crease."""
    me = ob.data
    n = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('normal', n)
    n = n.reshape(-1, 3)
    key = {}
    for i, v in enumerate(me.vertices):
        key.setdefault(tuple(round(c, 5) for c in v.co), []).append(i)
    for ids in key.values():
        if len(ids) > 1:
            s = n[ids].sum(0)
            n[ids] = s / max(np.linalg.norm(s), 1e-6)
    me.normals_split_custom_set_from_vertices([tuple(x) for x in n])


def round_profile(pts, r=.004, n=4):
    """Softens the corners of a lathe profile, so every edge catches a line of light."""
    out = [pts[0]]
    for a, b, c in zip(pts, pts[1:], pts[2:]):
        a, b, c = Vector(a), Vector(b), Vector(c)
        k = min(r, (a - b).length * .45, (c - b).length * .45)
        p, q = b + (a - b).normalized() * k, b + (c - b).normalized() * k
        for i in range(n + 1):
            t = i / n
            out.append(tuple((1 - t) ** 2 * p + 2 * (1 - t) * t * b + t * t * q))
    return out + [pts[-1]]


def lathe(name, pts, mat, seg=96, r=.004, reps=(1, 1), shape=None):
    """Turns a (radius, height) profile. shape(angle, radius, z) -> radius bends the circle (ribs, dents)."""
    prof = round_profile(pts, r) if r else pts
    ln = [0.0]
    for a, b in zip(prof, prof[1:]):
        ln.append(ln[-1] + math.dist(a, b))
    vs, uvs, fs = [], [], []
    for s in range(seg + 1):
        a = TAU * (s % seg) / seg
        for (rad, z), l in zip(prof, ln):
            k = shape(a, rad, z) if shape else rad
            vs.append((k * math.cos(a), k * math.sin(a), z))
            uvs.append((s / seg * reps[0], l / ln[-1] * reps[1]))
    n = len(prof)
    for s in range(seg):
        for j in range(n - 1):
            a, b = s * n + j, (s + 1) * n + j
            fs.append((a, b, b + 1, a + 1))
    ob = mesh(name, vs, fs, uvs, mat)
    outward(ob)
    weld_normals(ob)
    return ob


def bez(p0, p1, p2, p3=None):
    P = [Vector(p) for p in (p0, p1, p2, p3) if p is not None]
    if len(P) == 3:
        return lambda t: (1 - t) ** 2 * P[0] + 2 * (1 - t) * t * P[1] + t * t * P[2]
    return lambda t: (1 - t) ** 3 * P[0] + 3 * (1 - t) ** 2 * t * P[1] + 3 * (1 - t) * t * t * P[2] + t ** 3 * P[3]


def tube(name, curve, rad, mat, seg=24, sides=12, flat=1.0, cap=True, reps=(1, 1)):
    """A pipe along curve(t). rad: number or fn(t). flat < 1 squashes it into a strap."""
    rf = rad if callable(rad) else (lambda t: rad)
    ts = [i / seg for i in range(seg + 1)]
    if cap:
        ts = [0, 0] + ts + [1, 1]
    pts = [curve(t) for t in ts]
    up = None
    vs, uvs, fs = [], [], []
    for j, t in enumerate(ts):
        d = (curve(min(1, t + .01)) - curve(max(0, t - .01))).normalized()
        if up is None:
            up = d.orthogonal().normalized()
            if abs(d.z) < .95:
                up = (Vector((0, 0, 1)) - d * d.z).normalized()
        up = (up - d * up.dot(d)).normalized()
        side = d.cross(up)
        k = rf(t) * ((0 if j in (0, len(ts) - 1) else .9 if j in (1, len(ts) - 2) else 1) if cap else 1)
        for i in range(sides + 1):
            a = TAU * (i % sides) / sides
            vs.append(pts[j] + side * math.cos(a) * k + up * math.sin(a) * k * flat)
            uvs.append((i / sides * reps[0], t * reps[1]))
    for j in range(len(ts) - 1):
        for i in range(sides):
            a = j * (sides + 1) + i
            fs.append((a, a + 1, a + sides + 2, a + sides + 1))
    ob = mesh(name, vs, fs, uvs, mat)
    outward(ob)
    weld_normals(ob)
    return ob


def box(name, size, mat, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.004, seg=3):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=bevel, segments=seg, affect='EDGES', profile=.6)
    uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        ax = max(range(3), key=lambda i: abs(f.normal[i]))
        i, j = [(1, 2), (0, 2), (0, 1)][ax]
        for l in f.loops:
            l[uv].uv = (l.vert.co[i] / size[i] + .5, l.vert.co[j] / size[j] + .5)
        f.smooth = True
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(mat)
    ob.location, ob.rotation_euler = loc, rot
    return ob


def join(name, obs):
    """Merge into one mesh (one draw call)."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join()
    obs[0].name = obs[0].data.name = name
    return obs[0]


class Cards:
    """Collects many small pieces into one mesh, with their own normals."""

    def __init__(self):
        self.v, self.n, self.uv, self.f = [], [], [], []

    def add(self, verts, faces, uvs, norm):
        b = len(self.v)
        self.v += verts
        self.uv += uvs
        self.n += norm if isinstance(norm, list) else [norm] * len(verts)
        self.f += [tuple(i + b for i in f) for f in faces]

    def leaf(self, pos, direction, normal, length, width, curl=.25, soft=None, rect=(0, 0, 1, 1)):
        """A folded, curling leaf. soft: shade it as part of a round canopy facing this way."""
        d = Vector(direction).normalized()
        n = Vector(normal)
        n = (n - d * n.dot(d)).normalized()
        s = d.cross(n)
        vs, uvs, ns = [], [], []
        for t, wide in ((0, .10), (.22, .78), (.50, 1.0), (.78, .66), (1, .02)):
            for k in (-1, 0, 1):
                vs.append(Vector(pos) + d * length * t * (1 - curl * .3 * t) - n * curl * length * t * t + s * width * wide * k * .5 + n * width * wide * .14 * abs(k))
                uvs.append((rect[0] + (k * .5 * wide + .5) * (rect[2] - rect[0]), rect[1] + t * (rect[3] - rect[1])))
                ns.append((n + d * curl * t * 1.2 - s * k * .25).normalized().lerp(Vector(soft).normalized(), .6) if soft else (n + d * curl * t * 1.2 - s * k * .25).normalized())
        fs = [(j * 3 + k, j * 3 + k + 1, j * 3 + k + 4, j * 3 + k + 3) for j in range(4) for k in range(2)]
        self.add(vs, fs, uvs, ns)

    def build(self, name, mat):
        return mesh(name, self.v, self.f, self.uv, mat, normals_=self.n)


# ------------------------------------------------------------------ scanned plants
def scan(asset, pick, scale=1.0, loc=(0, 0, 0), yaw=0.0, split=True, mat=None, prefix='leaf'):
    """Loads one scanned plant and splits it so each leaf can move on its own stalk."""
    f = glob.glob(f'{LIB}/Models/{asset}/*.blend')[0]
    with bpy.data.libraries.load(f) as (a, b):
        b.objects = [n for n in a.objects if n == pick]
    o = b.objects[0]
    bpy.context.scene.collection.objects.link(o)
    o.modifiers.clear()
    o.data.materials.clear()
    o.data.materials.append(mat or scan_material(asset))
    o.location, o.rotation_euler, o.scale = (0, 0, 0), (0, 0, yaw), [scale] * 3
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    while len(o.data.uv_layers) > 1:
        o.data.uv_layers.remove(o.data.uv_layers[-1])
    if split:
        bpy.ops.mesh.separate(type='LOOSE')
    parts = list(bpy.context.selected_objects)
    for i, p in enumerate(parts):
        low = min(p.data.vertices, key=lambda v: v.co.z).co.copy() if split else Vector((0, 0, 0))
        p.data.transform(Matrix.Translation(-low))
        p.location = low + Vector(loc)
        p.name = p.data.name = f'{prefix}_{asset[:4]}_{pick[-1]}{i:02d}'
    return parts


# ------------------------------------------------------------------ baked shading
def fib(n):
    """Directions spread evenly over a cosine-weighted hemisphere round +z."""
    i = np.arange(n) + .5
    r, a = np.sqrt(i / n), i * 2.399963
    return np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)], -1)


def shade(obs, reach=.35, rays=48, floor=.16, power=1.0, ground=True, tints=None):
    """Ray-casts how much open sky each vertex sees and stores it as the vertex colour.
    Thin leaves take the brighter of their two sides, since light also comes through them."""
    bpy.context.view_layer.update()
    vs, fs, base = [], [], 0
    clear = {o.name for o in obs if o.name.startswith(('glass', 'water'))}
    for o in obs:
        if o.name in clear:
            continue
        mw = o.matrix_world
        vs += [mw @ v.co for v in o.data.vertices]
        fs += [tuple(i + base for i in p.vertices) for p in o.data.polygons]
        base = len(vs)
    low = min(v.z for v in vs)
    if ground:
        g = 5
        fs.append((base, base + 1, base + 2, base + 3))
        vs += [Vector((x, y, low - .001)) for x, y in ((-g, -g), (g, -g), (g, g), (-g, g))]
    tree = BVHTree.FromPolygons(vs, fs)
    dirs = [Vector(d) for d in fib(rays)]
    for o in obs:
        me = o.data
        ca = me.color_attributes.new('Shade', 'FLOAT_COLOR', 'POINT')
        out = np.ones((len(me.vertices), 4), np.float32)
        if o.name not in clear:
            thin = o.data.materials[0].name.startswith('leaf')
            mw, rot = o.matrix_world, o.matrix_world.to_3x3()
            cn = [Vector((0, 0, 0)) for _ in me.vertices]
            for li, loop in enumerate(me.loops):
                cn[loop.vertex_index] += me.corner_normals[li].vector
            for i, v in enumerate(me.vertices):
                n = (rot @ (cn[i] if cn[i].length > 1e-6 else v.normal)).normalized()
                p = mw @ v.co

                def sky(n):
                    q = n.to_track_quat('Z', 'Y')
                    s = 0
                    for d in dirs:
                        hit = tree.ray_cast(p + n * .0025, q @ d, reach)
                        s += 1 if hit[0] is None else min(1, hit[3] / reach) ** 1.5 * .8
                    return s / rays
                k = sky(n)
                if thin:
                    k = max(k, sky(-n) * .92)
                out[i, :3] = floor + (1 - floor) * min(1, k * 1.12) ** power
            t = (tints or {}).get(o.name)
            if t is not None:
                out[:, :3] *= np.asarray(t, np.float32)
        ca.data.foreach_set('color', out.ravel())
        me.color_attributes.active_color = ca


# ------------------------------------------------------------------ out
def export(name, obs, quality=76):
    bpy.context.view_layer.update()
    path = os.path.join(OUT, f'{name}.glb')
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True,
                              export_image_format='WEBP', export_image_quality=quality, export_yup=True,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                              export_tangents=False)
    print(f'GLB {name} {os.path.getsize(path) // 1024} KB', sum(len(o.data.polygons) for o in obs), 'faces', flush=True)
