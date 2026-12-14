"""Builds the Vriksh Valley 3D specimens in Blender and exports them for the web.

Run from the repo root:
  blender -b -P 3d/build_specimens.py -- [glb] [renders] [samples]

Writes public/3d/<name>.glb (live three.js models) and public/plates/<name>.webp
(transparent Cycles renders used as category plates). Everything is procedural:
no downloaded models or textures.
"""
import bpy, bmesh, math, os, sys, random
import numpy as np
from mathutils import Vector, Matrix, Euler

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_GLB = os.path.join(ROOT, "public", "3d")
OUT_PLATES = os.path.join(ROOT, "public", "plates")
TEX_DIR = os.path.join(ROOT, "3d", "textures")
for d in (OUT_GLB, OUT_PLATES, TEX_DIR):
    os.makedirs(d, exist_ok=True)

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
DO_GLB = not argv or "glb" in argv
DO_RENDERS = not argv or "renders" in argv
SAMPLES = next((int(a) for a in argv if a.isdigit()), 160)


# ---------------------------------------------------------------- helpers
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def rng(seed):
    return np.random.default_rng(seed)


def smooth_noise(h, w, scale, seed, octaves=4):
    """Tileable-enough value noise in [0,1], built from upsampled random grids."""
    r = rng(seed)
    out = np.zeros((h, w), np.float32)
    amp, total = 1.0, 0.0
    for o in range(octaves):
        gh, gw = max(2, int(h / scale * 2 ** o)), max(2, int(w / scale * 2 ** o))
        g = r.random((gh + 1, gw + 1)).astype(np.float32)
        ys = np.linspace(0, gh, h, endpoint=False)
        xs = np.linspace(0, gw, w, endpoint=False)
        y0, x0 = ys.astype(int), xs.astype(int)
        fy, fx = ys - y0, xs - x0
        fy = fy * fy * (3 - 2 * fy)
        fx = fx * fx * (3 - 2 * fx)
        a = g[y0][:, x0]
        b = g[y0][:, x0 + 1]
        c = g[y0 + 1][:, x0]
        d = g[y0 + 1][:, x0 + 1]
        top = a + (b - a) * fx[None, :]
        bot = c + (d - c) * fx[None, :]
        out += amp * (top + (bot - top) * fy[:, None])
        total += amp
        amp *= 0.5
    return out / total


def hexc(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def save_image(name, rgba):
    """rgba: HxWx4 float array, row 0 = top. Saves PNG and returns a bpy image."""
    h, w, _ = rgba.shape
    img = bpy.data.images.new(name, w, h, alpha=True)
    img.pixels.foreach_set(np.flipud(np.clip(rgba, 0, 1)).astype(np.float32).ravel())
    img.filepath_raw = os.path.join(TEX_DIR, name + ".png")
    img.file_format = "PNG"
    img.save()
    img.pack()
    return img


def material(name, img=None, color=(0.5, 0.5, 0.5), rough=0.7, alpha_clip=False, sheen=0.0, normal_from=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = rough
    if img is not None:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if alpha_clip:
            nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
            m.blend_method = "CLIP" if hasattr(m, "blend_method") else None
    else:
        bsdf.inputs["Base Color"].default_value = (*color, 1)
    if normal_from is not None:
        ntex = nt.nodes.new("ShaderNodeTexImage")
        ntex.image = normal_from
        ntex.image.colorspace_settings.name = "Non-Color"
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nt.links.new(ntex.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])
    m.use_backface_culling = False
    return m


def height_to_normal(hmap, strength=2.0):
    gy, gx = np.gradient(hmap)
    nx, ny = -gx * strength, gy * strength
    nz = np.ones_like(hmap)
    l = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2)
    n = np.stack([nx / l, ny / l, nz / l], -1) * 0.5 + 0.5
    return np.concatenate([n, np.ones_like(hmap)[..., None]], -1)


def mesh_object(name, verts, faces, uvs=None, mat=None, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    if uvs is not None:
        uvl = me.uv_layers.new(name="UVMap")
        for poly in me.polygons:
            for li in poly.loop_indices:
                uvl.data[li].uv = uvs[me.loops[li].vertex_index]
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if mat:
        me.materials.append(mat)
    return ob


def lathe(name, profile, segments=64, mat=None, v_scale=1.0):
    """profile: list of (radius, z) from bottom-centre outwards and up. UV u=angle, v=profile length."""
    verts, uvs, faces = [], [], []
    lengths = [0.0]
    for i in range(1, len(profile)):
        (r0, z0), (r1, z1) = profile[i - 1], profile[i]
        lengths.append(lengths[-1] + math.hypot(r1 - r0, z1 - z0))
    total = lengths[-1]
    for s in range(segments + 1):
        a = 2 * math.pi * s / segments
        for j, (r, z) in enumerate(profile):
            verts.append((r * math.cos(a), r * math.sin(a), z))
            uvs.append((s / segments, lengths[j] / total * v_scale))
    n = len(profile)
    for s in range(segments):
        for j in range(n - 1):
            a = s * n + j
            b = (s + 1) * n + j
            faces.append((a, b, b + 1, a + 1))
    ob = mesh_object(name, verts, faces, uvs, mat)
    # weld the seam so normals are continuous
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(ob.data)
    bm.free()
    return ob


# ---------------------------------------------------------------- textures
def terracotta_texture(seed=3, size=1024):
    n1 = smooth_noise(size, size, 64, seed)
    n2 = smooth_noise(size, size, 8, seed + 1, 3)
    speck = (rng(seed + 2).random((size, size)) > 0.996).astype(np.float32)
    base = hexc("#b4603c")
    light = hexc("#d08a5e")
    dark = hexc("#8e4428")
    t = np.clip(n1 * 1.4 - 0.2, 0, 1)[..., None]
    col = dark * (1 - t) + base * t
    col = col + (light - col) * np.clip(n2 - 0.55, 0, 1)[..., None] * 1.6
    # mineral bloom, the white salt stain terracotta gets near the rim
    v = np.linspace(1, 0, size)[:, None]
    bloom = np.clip((v - 0.78) * 4, 0, 1) * np.clip(smooth_noise(size, size, 20, seed + 4) * 1.6 - 0.5, 0, 1)
    col = col + (hexc("#e9dccb") - col) * (bloom[..., None] * 0.55)
    col = col * (1 - speck[..., None] * 0.35)
    rgba = np.concatenate([col, np.ones((size, size, 1), np.float32)], -1)
    hmap = n2 * 0.6 + n1 * 0.2 + speck * 0.4
    return rgba, height_to_normal(hmap, 3.0)


def soil_texture(seed=11, size=512):
    n = smooth_noise(size, size, 16, seed, 5)
    grains = rng(seed).random((size, size))
    col = hexc("#2b1d14") * (0.6 + 0.8 * n[..., None])
    col = np.where((grains > 0.985)[..., None], hexc("#9a8a72"), col)  # perlite flecks
    col = np.where((grains < 0.01)[..., None], hexc("#4a3020"), col)
    return np.concatenate([col, np.ones((size, size, 1), np.float32)], -1)


def snake_leaf_texture(seed=7, size=1024):
    """Sansevieria trifasciata 'Laurentii': dark green with wavy pale cross-bands, gold margins.
    u (x) runs across the blade, v (y) runs base (bottom row) to tip (top row)."""
    h = w = size
    y = np.linspace(1, 0, h)[:, None]  # 0 base .. 1 tip (row 0 = top = tip)
    x = np.linspace(0, 1, w)[None, :]
    wob = smooth_noise(h, w, 40, seed) - 0.5
    bands = np.sin((y * 46 + wob * 3.2 + np.sin(x * 9 + y * 13) * 0.35) * math.pi)
    bands = np.clip(bands * 1.8 - 0.6, 0, 1)
    fine = smooth_noise(h, w, 6, seed + 3, 3)
    dark = hexc("#18301d")
    mid = hexc("#2c4a2c")
    pale = hexc("#8fa47c")
    col = dark + (mid - dark) * fine[..., None]
    col = col + (pale - col) * (bands * 0.62)[..., None]
    edge = np.minimum(x, 1 - x)
    margin = np.clip((0.085 + (smooth_noise(h, w, 30, seed + 5) - 0.5) * 0.04 - edge) * 40, 0, 1)
    col = col + (hexc("#d9c35a") - col) * margin[..., None]
    # dried brown tip
    tip = np.clip((y - 0.965) * 30, 0, 1)
    col = col + (hexc("#7a5a35") - col) * tip[..., None] * 0.8
    rgba = np.concatenate([col, np.ones((h, w, 1), np.float32)], -1)
    return rgba, height_to_normal(bands * 0.4 + fine * 0.3, 2.0)


def monstera_leaf_texture(seed=21, size=1024):
    """Monstera deliciosa leaf with fenestrations, as RGBA with an alpha cut-out.
    Leaf midrib runs bottom (petiole) to top (tip) along x=0.5."""
    h = w = size
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = 1 - yy / (h - 1)          # 0 at petiole end, 1 at tip
    u = xx / (w - 1) - 0.5        # -0.5 .. 0.5 across
    # heart-shaped outline: half-width as a function of v
    half = 0.47 * np.sin(np.clip(v, 0, 1) * math.pi) ** 0.8 * (1 - 0.28 * v)
    lobe = np.clip(0.14 - v, 0, 1) * 2.2  # the sinus at the petiole
    inside = (np.abs(u) < half) & ~((np.abs(u) < lobe * 0.5) & (v < 0.14))
    side = np.sign(u)
    r = rng(seed)
    alpha = inside.astype(np.float32)
    # pinnate splits: slits from the margin toward the midrib
    n_splits = 5
    ang = np.arctan2(np.abs(u), 1e-3)
    for s in (-1, 1):
        for k in range(n_splits):
            v0 = 0.2 + k * 0.14 + r.uniform(-0.02, 0.02)
            depth = r.uniform(0.5, 0.8)
            # slit follows a vein curving up toward the tip
            vein_v = v0 + np.abs(u) * 0.55
            dist = np.abs(v - vein_v)
            width = 0.008 + 0.03 * (np.abs(u) / (half + 1e-4)) ** 1.5
            reach = np.abs(u) > half * (1 - depth)
            alpha = np.where((side == s) & reach & (dist < width), 0, alpha)
        # holes (true fenestrations) along the midrib
        for k in range(3):
            cv = 0.3 + k * 0.12 + r.uniform(-0.02, 0.02)
            cu = s * r.uniform(0.07, 0.12)
            ell = ((u - cu) / 0.03) ** 2 + ((v - cv - np.abs(u) * 0.3) / 0.016) ** 2
            alpha = np.where(ell < 1, 0, alpha)
    # colour: glossy deep green, lighter midrib and veins
    base = hexc("#0f3018")
    lite = hexc("#285c30")
    n = smooth_noise(h, w, 30, seed + 1)
    col = base + (lite - base) * (n * 0.5)[..., None]
    mid = np.clip(1 - np.abs(u) / 0.012, 0, 1)
    col = col + (hexc("#6f9455") - col) * mid[..., None] * 0.8
    veins = np.zeros_like(u)
    for k in range(14):
        vein_v = 0.1 + k * 0.062 + np.abs(u) * 0.55
        veins = np.maximum(veins, np.clip(1 - np.abs(v - vein_v) / 0.004, 0, 1))
    col = col + (hexc("#3f6e3a") - col) * (veins * 0.45)[..., None]
    # soften the alpha edge a touch
    rgba = np.concatenate([col, alpha[..., None]], -1)
    hmap = mid * 0.5 - veins * 0.25 + n * 0.2
    return rgba, height_to_normal(hmap, 2.5)


def packet_texture(size=1024):
    """Front of a kraft seed packet: kraft ground, a green botanical band, printed title block."""
    h, w = size, int(size * 0.68)
    col = np.ones((h, w, 3), np.float32) * hexc("#cdb38a")
    n = smooth_noise(h, w, 12, 5, 4)
    col *= (0.92 + 0.12 * n)[..., None]
    fib = (rng(9).random((h, w)) > 0.993)[..., None]
    col = np.where(fib, col * 0.8, col)
    # green band and a simple seedling glyph
    yy, xx = np.mgrid[0:h, 0:w]
    band = (yy > h * 0.16) & (yy < h * 0.62) & (xx > w * 0.08) & (xx < w * 0.92)
    col = np.where(band[..., None], hexc("#1f4a2c"), col)
    cx, cy = w * 0.5, h * 0.52
    stem = band & (np.abs(xx - cx) < w * 0.012) & (yy > h * 0.33)
    leafL = band & (((xx - (cx - w * 0.11)) / (w * 0.12)) ** 2 + ((yy - h * 0.34) / (h * 0.05)) ** 2 < 1)
    leafR = band & (((xx - (cx + w * 0.11)) / (w * 0.12)) ** 2 + ((yy - h * 0.30) / (h * 0.05)) ** 2 < 1)
    col = np.where((stem | leafL | leafR)[..., None], hexc("#e9e2cf"), col)
    # title bars (text-like blocks; real text lives in the page, not the texture)
    for i, (y0, y1, x1) in enumerate([(0.68, 0.73, 0.80), (0.76, 0.785, 0.62), (0.81, 0.835, 0.70)]):
        m = (yy > h * y0) & (yy < h * y1) & (xx > w * 0.1) & (xx < w * x1)
        col = np.where(m[..., None], hexc("#14321f") if i == 0 else hexc("#5b4a33"), col)
    return np.concatenate([col, np.ones((h, w, 1), np.float32)], -1)


# ---------------------------------------------------------------- objects
def pot(name="pot", radius=0.12, height=0.2, seed=3):
    rgba, nrm = terracotta_texture(seed)
    m = material("terracotta", save_image("terracotta", rgba), rough=0.85,
                 normal_from=save_image("terracotta_n", nrm))
    r, H = radius, height
    lip = H * 0.18
    profile = [
        (0.0, 0.0), (r * 0.70, 0.0), (r * 0.74, 0.006), (r * 0.76, 0.012),
        (r * 0.98, H - lip), (r * 1.0, H - lip + 0.002), (r * 1.08, H - lip + 0.006),
        (r * 1.09, H - 0.004), (r * 1.08, H), (r * 0.99, H), (r * 0.97, H - 0.01),
        (r * 0.93, H - lip), (r * 0.72, 0.03), (0.0, 0.03),
    ]
    ob = lathe(name, profile, 72, m)
    return ob


def soil(name="soil", radius=0.112, z=0.17, seed=11):
    m = material("soil", save_image("soil", soil_texture(seed)), rough=1.0)
    verts, uvs, faces = [(0, 0, z + 0.004)], [(0.5, 0.5)], []
    seg, rings = 48, 4
    r = rng(seed)
    for k in range(1, rings + 1):
        rr = radius * k / rings
        for s in range(seg):
            a = 2 * math.pi * s / seg
            bump = (r.random() - 0.5) * 0.006 * (1 - k / rings * 0.5)
            verts.append((rr * math.cos(a), rr * math.sin(a), z + bump + 0.004 * (1 - k / rings)))
            uvs.append((0.5 + 0.5 * k / rings * math.cos(a), 0.5 + 0.5 * k / rings * math.sin(a)))
    for s in range(seg):
        faces.append((0, 1 + s, 1 + (s + 1) % seg))
    for k in range(rings - 1):
        o0, o1 = 1 + k * seg, 1 + (k + 1) * seg
        for s in range(seg):
            faces.append((o0 + s, o1 + s, o1 + (s + 1) % seg, o0 + (s + 1) % seg))
    return mesh_object(name, verts, faces, uvs, m)


def snake_leaf(i, length, width, lean, yaw, twist, base_xy, mat, seed):
    """One sansevieria blade: cupped, tapered, twisting, bowing outward."""
    r = rng(seed)
    nu, nv = 7, 30
    verts, uvs, faces = [], [], []
    for j in range(nv + 1):
        t = j / nv
        # width profile: narrow base, widest ~35%, long taper to a point
        wprof = width * (0.45 + 1.4 * t) * (1 - t) ** 1.15 if t < 0.999 else 0.0
        wprof = min(wprof, width) if t < 0.3 else wprof
        cup = 0.32 * wprof
        tw = twist * t * t
        bow = lean * t * t * length * 0.5
        z = length * t * (1 - 0.06 * t)
        wave = math.sin(t * 7 + seed) * 0.004 * t
        for k in range(nu + 1):
            s = k / nu * 2 - 1  # -1..1 across
            x = s * wprof
            y = -cup * (1 - s * s)  # V/cup cross-section
            # twist around the blade axis
            ca, sa = math.cos(tw), math.sin(tw)
            x, y = x * ca - y * sa, x * sa + y * ca
            verts.append((x + wave, y - bow, z))
            uvs.append((k / nu, t))
    for j in range(nv):
        for k in range(nu):
            a = j * (nu + 1) + k
            faces.append((a, a + 1, a + nu + 2, a + nu + 1))
    ob = mesh_object(f"leaf_{i:02d}", verts, faces, uvs, mat)
    ob.rotation_euler = Euler((0, 0, yaw))
    ob.location = (base_xy[0], base_xy[1], 0.15)
    return ob


def snake_plant():
    rgba, nrm = snake_leaf_texture()
    m = material("sansevieria", save_image("sansevieria", rgba), rough=0.42,
                 normal_from=save_image("sansevieria_n", nrm))
    r = rng(42)
    leaves = []
    n = 17
    for i in range(n):
        ring = 0 if i < 5 else (1 if i < 11 else 2)
        a = i * 2.39996 + r.uniform(-0.25, 0.25)  # golden angle spread
        rad = (0.015, 0.045, 0.075)[ring] + r.uniform(0, 0.015)
        length = (0.8, 0.66, 0.46)[ring] * r.uniform(0.8, 1.05)
        width = r.uniform(0.05, 0.066)
        lean = (0.12, 0.34, 0.62)[ring] * r.uniform(0.7, 1.25)
        leaves.append(snake_leaf(i, length, width, lean, a + math.pi / 2,
                                 r.uniform(-0.9, 0.9), (rad * math.cos(a), rad * math.sin(a)), m, int(r.integers(1e6))))
    return leaves


def monstera_leaf(i, size, pos, yaw, pitch, mat, seed):
    """A leaf blade cupped along its midrib, lifted at the base where the stalk
    joins it, and arching down toward the tip, with a slight ripple at the margin."""
    r = rng(seed)
    nu, nv = 16, 22
    verts, uvs, faces = [], [], []
    fold = r.uniform(0.32, 0.46)
    droop = r.uniform(0.55, 0.85)
    for j in range(nv + 1):
        t = j / nv
        for k in range(nu + 1):
            s = k / nu - 0.5
            x = s * size * (1 - 0.06 * t)
            # the midrib arcs: up out of the stalk, then over and down to the tip
            y = t * size * (1 - 0.12 * droop * t)
            arch = 0.10 * size * math.sin(math.pi * min(t * 1.6, 1.0)) * (1 - t)
            z = (abs(s) ** 1.6) * size * fold * 0.9 + arch - droop * (t ** 2.2) * size * 0.55 \
                + math.sin(s * 11 + t * 5) * 0.005 * abs(s) * 2
            verts.append((x, y, z))
            uvs.append((k / nu, t))
    for j in range(nv):
        for k in range(nu):
            a = j * (nu + 1) + k
            faces.append((a, a + 1, a + nu + 2, a + nu + 1))
    ob = mesh_object(f"mleaf_{i:02d}", verts, faces, uvs, mat)
    ob.location = pos
    ob.rotation_euler = Euler((pitch, 0, yaw), "XYZ")
    return ob


def petiole(i, start, end, sag, mat, r0=0.0095, r1=0.0055, ctrl=None, name=None):
    """A tapering stalk as a small tube along a quadratic curve."""
    p0, p2 = Vector(start), Vector(end)
    p1 = Vector(ctrl) if ctrl else (p0 + p2) / 2 + Vector((0, 0, sag))
    seg, sides = 18, 6
    verts, faces = [], []
    for j in range(seg + 1):
        t = j / seg
        p = (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2
        d = (2 * (1 - t) * (p1 - p0) + 2 * t * (p2 - p1)).normalized()
        side = d.cross(Vector((0, 0, 1)))
        if side.length < 1e-4:
            side = Vector((1, 0, 0))
        side.normalize()
        up = side.cross(d).normalized()
        rad = r0 + (r1 - r0) * t
        for k in range(sides):
            a = 2 * math.pi * k / sides
            verts.append(tuple(p + (side * math.cos(a) + up * math.sin(a)) * rad))
    for j in range(seg):
        for k in range(sides):
            a = j * sides + k
            b = j * sides + (k + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    return mesh_object(name or f"petiole_{i:02d}", verts, faces, None, mat)


def monstera():
    rgba, nrm = monstera_leaf_texture()
    m = material("monstera", save_image("monstera", rgba), rough=0.5, alpha_clip=True,
                 normal_from=save_image("monstera_n", nrm))
    stalk = material("stalk", color=(0.07, 0.17, 0.07), rough=0.45)
    r = rng(8)
    parts = []
    specs = [  # (height of leaf base, yaw, size, outward reach, pitch)
        (0.52, 0.2, 0.46, 0.10, -0.45), (0.40, 2.3, 0.42, 0.14, -0.6), (0.62, 4.1, 0.48, 0.06, -0.3),
        (0.30, 5.3, 0.38, 0.16, -0.85), (0.46, 1.25, 0.42, 0.12, -0.6), (0.26, 3.3, 0.36, 0.16, -0.9),
        (0.68, 2.9, 0.40, 0.04, -0.2), (0.34, 0.75, 0.34, 0.15, -0.8),
    ]
    for i, (hgt, yaw, size, reach, pitch) in enumerate(specs):
        out = Vector((math.cos(yaw), math.sin(yaw), 0))
        reach += 0.07
        base = out * reach + Vector((0, 0, 0.17 + hgt))
        # the stalk leaves the soil near the centre, climbs, then bends outward so it
        # meets the leaf travelling sideways: an arch, not a straight stick
        start = out * 0.015 + Vector((0, 0, 0.17))
        ctrl = out * (reach * 0.15) + Vector((0, 0, 0.17 + hgt * 1.12 + 0.02 * r.random()))
        parts.append(petiole(i, tuple(start), tuple(base), 0, stalk, ctrl=tuple(ctrl)))
        leaf_pitch = pitch * 0.45 + 0.12   # the blade's own arch supplies the hang
        parts.append(monstera_leaf(i, size, tuple(base), yaw - math.pi / 2, leaf_pitch, m, int(r.integers(1e6))))
    return parts


def watering_can():
    brass = material("brass", color=(0.48, 0.34, 0.15), rough=0.38)
    bpy.data.materials["brass"].node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 1.0
    body = lathe("can_body", [(0, 0), (0.085, 0), (0.09, 0.008), (0.09, 0.17), (0.084, 0.182), (0.05, 0.2),
                              (0.032, 0.204), (0.03, 0.215), (0.0, 0.215)], 64, brass)
    spout = petiole(0, (0.07, 0, 0.035), (0.25, 0, 0.215), 0, brass, r0=0.016, r1=0.008,
                    ctrl=(0.17, 0, 0.07), name="can_spout")
    rose = lathe("can_rose", [(0, 0), (0.009, 0), (0.022, 0.028), (0.022, 0.032), (0, 0.033)], 32, brass)
    rose.location = (0.248, 0, 0.212)
    rose.rotation_euler = Euler((0, math.radians(48), 0))
    handle = petiole(1, (-0.035, 0, 0.198), (-0.089, 0, 0.085), 0, brass, r0=0.008, r1=0.008,
                     ctrl=(-0.15, 0, 0.25), name="can_handle")
    return [body, spout, rose, handle]


def seed_packet():
    m = material("packet", save_image("packet", packet_texture()), rough=0.9)
    w, h, d = 0.12, 0.18, 0.012
    verts, uvs, faces = [], [], []
    nu, nv = 6, 10
    for side, zoff in ((0, d / 2), (1, -d / 2)):
        for j in range(nv + 1):
            for k in range(nu + 1):
                x = (k / nu - 0.5) * w
                y = j / nv * h
                puff = math.sin(k / nu * math.pi) * math.sin(j / nv * math.pi) * d * 0.6
                verts.append((x, (zoff + (puff if side == 0 else -puff)), y))
                uvs.append((k / nu if side == 0 else 1 - k / nu, j / nv))
        off = side * (nu + 1) * (nv + 1)
        for j in range(nv):
            for k in range(nu):
                a = off + j * (nu + 1) + k
                f = (a, a + 1, a + nu + 2, a + nu + 1)
                faces.append(f if side == 0 else f[::-1])
    ob = mesh_object("seed_packet", verts, faces, uvs, m)
    ob.rotation_euler = Euler((math.radians(-8), 0, math.radians(18)))
    return [ob]


# ---------------------------------------------------------------- scenes
SPECIMENS = {
    "sansevieria": lambda: [pot(), soil()] + snake_plant(),
    "monstera": lambda: [pot("pot", 0.13, 0.21, 5), soil("soil", 0.122, 0.18)] + monstera(),
    "terracotta": lambda: [pot()],
    "watering-can": watering_can,
    "seed-packet": seed_packet,
}


def export_glb(name):
    path = os.path.join(OUT_GLB, name + ".glb")
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_apply=True,
        export_image_format="WEBP", export_image_quality=82, export_yup=True,
        export_materials="EXPORT", export_normals=True, export_texcoords=True,
    )
    print("GLB", path, os.path.getsize(path) // 1024, "KB")


def render_plate(name, objs):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for backend in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            for dv in prefs.devices:
                dv.use = True
            break
        except Exception:
            continue
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.resolution_x = 1000
    sc.render.resolution_y = 1250
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"

    world = bpy.data.worlds.new("w")
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.93, 0.91, 0.87, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.3

    # bounds of everything
    mins, maxs = Vector((9, 9, 9)), Vector((-9, -9, -9))
    for o in objs:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            mins = Vector(map(min, mins, w))
            maxs = Vector(map(max, maxs, w))
    center = (mins + maxs) / 2
    size = max((maxs - mins).length, 0.2)

    def light(nm, loc, energy, s):
        ld = bpy.data.lights.new(nm, "AREA")
        ld.energy = energy
        ld.size = s
        lo = bpy.data.objects.new(nm, ld)
        lo.location = loc
        sc.collection.objects.link(lo)
        d = center - Vector(loc)
        lo.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

    light("key", center + Vector((-1.2, -1.4, 1.6)) * size, 120 * size * size, 1.6 * size)
    light("fill", center + Vector((1.6, -0.6, 0.5)) * size, 38 * size * size, 2.4 * size)
    light("rim", center + Vector((0.6, 1.6, 1.2)) * size, 70 * size * size, 1.0 * size)

    # no floor: plates are clean cut-outs, the page draws its own ground

    cam_data = bpy.data.cameras.new("cam")
    cam_data.lens = 85
    cam = bpy.data.objects.new("cam", cam_data)
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.location = center + Vector((0.35, -2.6, 0.75)) * size
    cam.rotation_euler = (center + Vector((0, 0, -0.02 * size)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    # fit: frame the bounds with a margin
    cam_data.sensor_fit = "VERTICAL"
    dist = (cam.location - center).length
    half_h = (maxs.z - mins.z) * 0.56
    cam_data.lens = cam_data.sensor_height * dist / (2 * max(half_h, (maxs - mins).xy.length * 0.62) * 1.08)

    png = os.path.join(TEX_DIR, f"plate_{name}.png")
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    print("RENDER", png)
    os.system(f'ffmpeg -v error -y -i "{png}" -c:v libwebp -quality 86 "{os.path.join(OUT_PLATES, name + ".webp")}"')


def main():
    only = [a for a in argv if a in SPECIMENS]   # e.g. `-- glb renders monstera` rebuilds one
    for name, build in SPECIMENS.items():
        if only and name not in only:
            continue
        reset()
        objs = build()
        if DO_GLB:
            export_glb(name)
        if DO_RENDERS:
            render_plate(name, objs)


main()
