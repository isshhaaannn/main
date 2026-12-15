"""The valley: one mossy world the landing camera travels through.

  blender -b -P 3d/build_valley.py -- test  <outdir> t0 t1 ...      stills along the path
  blender -b -P 3d/build_valley.py -- seq   <outdir> <n> wide|tall   the scroll sequence
  blender -b -P 3d/build_valley.py -- still <outdir> [names]         studio stills for the quiet pages
Scans: Poly Haven (CC0), read from the Asset Library (VALLEY_LIB overrides the path).
"""
import bpy, math, os, sys, random
import numpy as np
from mathutils import Vector, Euler, noise
from mathutils.bvhtree import BVHTree

LIB = os.environ.get('VALLEY_LIB', 'C:/Users/iamth/BKClaude/Asset Library/3D')
argv = sys.argv[sys.argv.index('--') + 1:]
MODE, OUT = argv[0], argv[1]
REST = argv[2:]
os.makedirs(OUT, exist_ok=True)
random.seed(4)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
PARTS = {}


def load(asset, pred):
    f = f'{LIB}/Models/{asset}/{asset}_2k.blend'
    with bpy.data.libraries.load(f) as (a, b):
        b.objects = [n for n in a.objects if pred(n)]
    obs = [o for o in b.objects if o and o.type == 'MESH']
    for o in obs:
        o.location = (0, 0, 0)
        for m in [m for m in o.modifiers if m.type == 'SUBSURF']:
            m.levels = m.render_levels = 1
    return sorted(obs, key=lambda o: o.name)


def collection(name, obs, link=False):
    c = bpy.data.collections.new(name)
    for o in obs:
        c.objects.link(o)
    if link:
        sc.collection.children.link(c)
    return c


moss_src = load('moss_01', lambda n: n.startswith('moss_01_') and n.endswith('LOD0'))
MOSS = collection('moss_src', moss_src)
trunk = load('dead_tree_trunk_02', lambda n: n.endswith('LOD0'))[0]
stump = load('tree_stump_01', lambda n: True)[0]
rocks = load('rock_moss_set_01', lambda n: 'rock0' in n)
PARTS['fern'] = load('fern_02', lambda n: True)
PARTS['sorrel'] = [o for o in load('shrub_sorrel_01', lambda n: True) if o.name[-1] in 'abcde']
PARTS['anth'] = load('anthurium_botany_01', lambda n: True)
PARTS['cal'] = load('calathea_orbifolia_01', lambda n: True)
PARTS['weed'] = load('weed_plant_02', lambda n: n.endswith('LOD0'))


def tint(obs, sat, val, hue=0.5):
    """A gentle HSV push on a scan's base colour."""
    for m in {s.material for o in obs for s in o.material_slots if s.material}:
        nt = m.node_tree
        for b in [n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED']:
            inp = b.inputs['Base Color']
            if not inp.links:
                continue
            src = inp.links[0].from_socket
            h = nt.nodes.new('ShaderNodeHueSaturation')
            h.inputs['Hue'].default_value = hue
            h.inputs['Saturation'].default_value = sat
            h.inputs['Value'].default_value = val
            nt.links.new(src, h.inputs['Color'])
            nt.links.new(h.outputs['Color'], inp)


tint(moss_src, 1.12, 4.3, 0.468)
for m in {s.material for o in moss_src for s in o.material_slots if s.material}:
    for b in [n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED']:
        for k in ('Specular IOR Level', 'Coat Weight', 'Sheen Weight'):
            for l in list(b.inputs[k].links): m.node_tree.links.remove(l)
            b.inputs[k].default_value = 0
        for l in list(b.inputs['Roughness'].links): m.node_tree.links.remove(l)
        b.inputs['Roughness'].default_value = 1
tint(PARTS['fern'], 1.1, 1.7, 0.485)
tint(PARTS['anth'], 1.15, 1.6, .49)
tint(PARTS['cal'], 1.2, 1.35, .485)
tint([trunk], 1.08, 1.75)
tint(rocks, 1.0, 1.4)
tint([stump], 1.0, 1.4)


def soil_mat():
    m = bpy.data.materials.new('soil')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 1
    b.inputs['Specular IOR Level'].default_value = 0
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 14
    n.inputs['Detail'].default_value = 8
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = (0.012, 0.016, 0.006, 1)
    r.color_ramp.elements[1].color = (0.05, 0.06, 0.018, 1)
    nt.links.new(n.outputs['Fac'], r.inputs['Fac'])
    nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    return m


def setmm(node, lo, hi):
    """Set min/max on whichever sockets the node's data type has switched on."""
    for s in node.inputs:
        if s.enabled and s.name in ('Min', 'Max'):
            s.default_value = lo if s.name == 'Min' else hi


def live(node):
    return next(s for s in node.outputs if s.enabled)


def mossify(ob, density, mask, scale=1.0, puff=0.0, seed=0):
    """Cover ob with moss where mask(world co, world normal) > 0."""
    me = ob.data
    mw = ob.matrix_world
    rot = mw.to_3x3().normalized()
    vals = np.zeros(len(me.vertices), dtype=np.float32)
    nrm = [v.normal.copy() for v in me.vertices]
    for i, v in enumerate(me.vertices):
        vals[i] = max(0.0, min(1.0, mask(mw @ v.co, rot @ nrm[i])))
    if puff:
        s = mw.to_scale()[0]
        for i, v in enumerate(me.vertices):
            if vals[i] > 0:
                v.co += nrm[i] * (puff * vals[i] / s) * (0.6 + 0.8 * noise.noise(mw @ v.co * 9))
    a = me.attributes.new('moss', 'FLOAT', 'POINT')
    a.data.foreach_set('value', vals)
    ng = bpy.data.node_groups.new('mossify', 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N, L = ng.nodes, ng.links
    gi, go = N.new('NodeGroupInput'), N.new('NodeGroupOutput')
    d = N.new('GeometryNodeDistributePointsOnFaces')
    at = N.new('GeometryNodeInputNamedAttribute'); at.data_type = 'FLOAT'; at.inputs['Name'].default_value = 'moss'
    mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = density
    L.new(at.outputs['Attribute'], mu.inputs[0]); L.new(mu.outputs[0], d.inputs['Density'])
    d.inputs['Seed'].default_value = seed
    ci = N.new('GeometryNodeCollectionInfo'); ci.inputs['Collection'].default_value = MOSS
    ci.inputs['Separate Children'].default_value = True; ci.inputs['Reset Children'].default_value = True
    ip = N.new('GeometryNodeInstanceOnPoints'); ip.inputs['Pick Instance'].default_value = True
    rs = N.new('FunctionNodeRandomValue'); setmm(rs, 0.7 * scale, 1.6 * scale)
    ri = N.new('GeometryNodeRotateInstances')
    rr = N.new('FunctionNodeRandomValue'); rr.data_type = 'FLOAT_VECTOR'
    setmm(rr, (-0.5, -0.5, 0), (0.5, 0.5, 6.283))
    j = N.new('GeometryNodeJoinGeometry')
    L.new(gi.outputs[0], d.inputs['Mesh']); L.new(d.outputs['Points'], ip.inputs['Points'])
    L.new(d.outputs['Rotation'], ip.inputs['Rotation']); L.new(ci.outputs[0], ip.inputs['Instance'])
    L.new(live(rs), ip.inputs['Scale']); L.new(ip.outputs[0], ri.inputs['Instances'])
    L.new(live(rr), ri.inputs['Rotation'])
    L.new(gi.outputs[0], j.inputs[0]); L.new(ri.outputs[0], j.inputs[0]); L.new(j.outputs[0], go.inputs[0])
    ob.modifiers.new('moss', 'NODES').node_group = ng


def place(ob, loc, scale=1, rot=(0, 0, 0), parent_link=True):
    c = ob.copy()
    c.location, c.rotation_euler, c.scale = loc, rot, (scale,) * 3
    sc.collection.objects.link(c)
    return c


def bvh(ob):
    mw = ob.matrix_world
    return BVHTree.FromPolygons([mw @ v.co for v in ob.data.vertices], [p.vertices[:] for p in ob.data.polygons])


def drop(tree, x, y):
    return tree.ray_cast(Vector((x, y, 9)), Vector((0, 0, -1)))


def plant(kind, tree, x, y, scale, which=None, tilt=0.25, yaw=None, sink=0.01):
    loc, n, *_ = drop(tree, x, y)
    if loc is None:
        return
    src = PARTS[kind][which] if which is not None else random.choice(PARTS[kind])
    e = (Vector((0, 0, 1)).lerp(n, tilt)).to_track_quat('Z', 'Y').to_euler()
    q = e.to_quaternion() @ Euler((0, 0, random.uniform(0, 6.28) if yaw is None else yaw)).to_quaternion()
    o = place(src, loc - Vector((0, 0, sink)), scale)
    o.rotation_euler = q.to_euler()
    return o


def build_valley():
    sc.collection.objects.link(trunk)
    trunk.scale = (1.42, 1.75, 1.75)
    trunk.rotation_euler = (math.radians(6), math.radians(-4), math.radians(4))
    trunk.location = (0, 0, .92)
    bpy.context.view_layer.update()

    def tm(p, n):
        f = noise.fractal(p * 1.7 + Vector((3, 1, 0)), 1.0, 2.0, 4)
        return (n.z * 1.1 - 0.42 + f * 1.25) * 2.6
    mossify(trunk, 30000, tm, 1.25, puff=0.05, seed=1)
    t = bvh(trunk)
    for x, y, s, w in [(-1.75, .02, .5, 1), (-1.35, .1, .36, 3), (-.35, .12, .42, 2), (.62, .06, .62, 1), (.95, .12, .4, 0),
                       (1.7, .05, .5, 2), (2.15, .1, .42, 1), (-2.2, .05, .5, 2)]:
        plant('fern', t, x, y, s, w)
    for _ in range(70):
        plant('sorrel', t, random.uniform(-2.4, 2.4), random.uniform(-.2, .25), random.uniform(1.5, 2.8))
    for _ in range(16):
        plant('weed', t, random.uniform(-2.3, 2.3), random.uniform(-.15, .25), random.uniform(.8, 1.3))

    # the nursery bed behind the trunk
    nx, ny = 220, 250
    X, Y = np.linspace(-9, 9, nx), np.linspace(-5.5, 16, ny)
    verts = []
    for y in Y:
        for x in X:
            p = Vector((x, y, 0))
            h = .42 * noise.noise(p * .55) + .2 * noise.noise(p * 1.3 + Vector((5, 5, 5))) + .05 * noise.noise(p * 4)
            h += .09 * abs(x) ** 1.35 + .03 * max(0, y - 6) ** 1.3 - .25
            verts.append((x, y, h))
    faces = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]
    me = bpy.data.meshes.new('bed'); me.from_pydata(verts, [], faces)
    me.polygons.foreach_set('use_smooth', [True] * len(faces))
    bed = bpy.data.objects.new('bed', me); sc.collection.objects.link(bed); me.materials.append(soil_mat())
    bpy.context.view_layer.update()

    def bm(p, n):
        f = noise.fractal(p * .9, 1.0, 2.0, 4)
        near = max(.12, 1 - max(0, p.y - 4.5) / 6) * (.45 if p.y < .6 else 1)
        side = max(.15, 1 - max(0, abs(p.x) - 3.2) / 3)
        return (1.15 + f * 1.2) * near * side
    mossify(bed, 5200, bm, 2.0, puff=.08, seed=2)
    b = bvh(bed)
    for r, x, y, s, z in [(0, -2.7, 5.2, .62, 1), (3, 2.9, 6.4, .7, 2.2), (4, 1.5, 4.1, .24, .4), (1, -4.6, 8.5, .9, 3), (5, 5, 9.5, 1., 4), (2, -1.2, 3.6, .17, 5)]:
        loc, *_ = drop(b, x, y)
        o = place(rocks[r], loc - Vector((0, 0, .12 * s)), s, (0, 0, z)); o.data = o.data.copy()
        bpy.context.view_layer.update()
        mossify(o, 4200, lambda p, n: (n.z - .55 + noise.noise(p * 2) * .7) * 2.5, 1.7, puff=.03, seed=r)
    for k, x, y, s, w, yaw in [('anth', -1.05, 4.6, 1.35, 1, .4), ('anth', .95, 5.3, 1.5, 0, 2), ('cal', .25, 4.25, 1.15, 3, 1), ('cal', 1.75, 3.5, 1.1, 0, 3.4),
                               ('anth', -2., 3.7, 1.1, 2, 1), ('fern', -1.7, 5.6, 1.4, 1, 0), ('fern', 2.4, 4.9, 1.3, 2, 2), ('fern', -.25, 6.6, 1.5, 1, 4),
                               ('cal', -.6, 3.4, .8, 1, 2.2), ('fern', .7, 3.1, .6, 0, 1)]:
        plant(k, b, x, y, s, w, yaw=yaw)
    for _ in range(90):
        k = random.choice(['fern', 'fern', 'anth', 'cal'])
        x, y = random.uniform(-7, 7), random.uniform(5.6, 13)
        plant(k, b, x, y, random.uniform(1., 2.))
    for _ in range(260):
        plant(random.choice(['sorrel', 'sorrel', 'weed']), b, random.gauss(0, 2), random.uniform(2, 7), random.uniform(1.6, 2.8))


def ease(t):
    return t * t * (3 - 2 * t)


# time, camera, target, focus distance, lens
PATH = [
    (0.00, (0.10, -4.30, 1.62), (0.05, 0.0, 1.72), 4.2, 35),
    (0.40, (0.42, -1.75, 2.12), (0.40, 0.2, 1.98), 1.8, 35),
    (0.62, (0.46, -0.42, 2.62), (0.36, 1.9, 1.75), 1.6, 32),
    (0.80, (0.34, 0.95, 2.05), (0.15, 4.4, 0.75), 3.2, 30),
    (1.00, (0.10, 1.75, 1.22), (0.05, 5.0, 0.62), 2.9, 30),
]


def cam_at(t, cam, tall):
    def catmull(p0, p1, p2, p3, u):
        return .5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)
    P = [np.array([*a, *b, f, l], float) for _, a, b, f, l in PATH]
    T = [p[0] for p in PATH]
    i = max(0, min(len(T) - 2, next((k for k in range(len(T) - 1) if t <= T[k + 1]), len(T) - 2)))
    u = (t - T[i]) / (T[i + 1] - T[i])
    v = catmull(P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)], u)
    pos, tgt = Vector(v[:3]), Vector(v[3:6])
    if tall:
        tgt.x += .55 * ease(max(0, (t - .6) / .4))
    cam.location = pos
    cam.rotation_euler = (tgt - pos).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = v[7] * (1.18 if tall else 1)
    cam.data.dof.focus_distance = v[6]


def setup_render(w, h, spp, fog=True):
    sc.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices:
        d.use = d.type == 'OPTIX'
    c = sc.cycles
    c.device = 'GPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_use_gpu = True
    c.max_bounces = 6; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 4
    sc.render.use_persistent_data = True
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True
    nt = wd.node_tree
    e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{LIB}/HDRIs/mossy_forest_2k.hdr')
    nt.links.new(e.outputs[0], nt.nodes['Background'].inputs[0])
    nt.nodes['Background'].inputs[1].default_value = 1.5
    if fog:
        vl = sc.view_layers[0]; vl.use_pass_mist = True
        wd.mist_settings.start = 5.2; wd.mist_settings.depth = 9; wd.mist_settings.falloff = 'LINEAR'
        g = bpy.data.node_groups.new('comp', 'CompositorNodeTree'); sc.compositing_node_group = g
        g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        rl = g.nodes.new('CompositorNodeRLayers'); out = g.nodes.new('NodeGroupOutput')
        inv = g.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1
        mul = g.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'
        sa = g.nodes.new('CompositorNodeSetAlpha')
        g.links.new(rl.outputs['Mist'], inv.inputs[1]); g.links.new(inv.outputs[0], mul.inputs[0])
        g.links.new(rl.outputs['Alpha'], mul.inputs[1])
        sa.inputs['Type'].default_value = 'Apply Mask'
        g.links.new(rl.outputs['Image'], sa.inputs['Image']); g.links.new(inv.outputs[0], sa.inputs['Alpha'])
        g.links.new(sa.outputs[0], out.inputs[0])


def light(kind, loc, tgt, energy, size, col):
    l = bpy.data.lights.new('l', kind); l.energy = energy; l.color = col
    if kind == 'SUN': l.angle = size
    else: l.size = size
    o = bpy.data.objects.new('l', l); o.location = loc
    o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(o)


def camera():
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o
    c.clip_start = .02; c.dof.use_dof = True; c.dof.aperture_fstop = 2.8
    return o


def shoot(path):
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print('SHOT', path, flush=True)


if MODE in ('test', 'seq'):
    build_valley()
    light('SUN', (-5, 2.2, 6.5), (0, 0, 1), 9, .05, (1, .9, .72))
    light('AREA', (-2.5, -4.5, 4.2), (0, 0, 1.5), 420, 2.5, (1, .95, .86))
    cam = camera()
    if MODE == 'test':
        tall = REST[0] == 'tall'
        setup_render(*((450, 800) if tall else (800, 450)), 40)
        for t in map(float, REST[tall:]):
            cam_at(t, cam, tall); shoot(f'{OUT}/t{int(t * 100):03d}.png')
    else:
        n, tall = int(REST[0]), REST[1] == 'tall'
        setup_render(*((720, 1280) if tall else (1600, 900)), 110)
        for i in range(n):
            f = f'{OUT}/{i:03d}.png'
            if os.path.exists(f): continue
            cam_at(i / (n - 1), cam, tall); shoot(f)


# ---- studio stills: the same moss, wood and stone on an empty ground (alpha + soft shadow) ----
def ball(r, z, seed):
    me = bpy.data.meshes.new('ball')
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=6, radius=r)
    for v in bm.verts:
        v.co *= 1 + .10 * noise.noise(v.co * (2.2 / r) * .45 + Vector((seed, 0, 0)))
        v.co.z *= .88
    bm.to_mesh(me); bm.free()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new('ball', me); o.location = (0, 0, z); sc.collection.objects.link(o); me.materials.append(soil_mat())
    bpy.context.view_layer.update()
    t = bvh(o)
    mossify(o, 26000, lambda p, n: 1, 1.15, puff=.008, seed=seed)
    return t


def s_kokedama():
    t = ball(.27, .23, 3)
    plant('anth', t, 0, 0, 1.05, 0, tilt=0, yaw=2.5, sink=.02)
    plant('fern', t, .1, -.12, .42, 3, tilt=.6); plant('sorrel', t, -.14, -.12, 1.8); plant('sorrel', t, .16, -.1, 1.8)
    return (0, -2.6, .62), (0, 0, .42), 62, (1200, 1500)


def s_calathea():
    t = ball(.24, .2, 8)
    plant('cal', t, 0, 0, 1.15, 0, tilt=0, yaw=.6, sink=.02)
    plant('sorrel', t, -.13, -.12, 1.8); plant('weed', t, .12, -.14, .7)
    return (0, -2.6, .55), (0, 0, .36), 66, (1200, 1500)


def s_stump():
    sc.collection.objects.link(stump); stump.rotation_euler = (0, 0, 2.2)
    bpy.context.view_layer.update()
    mossify(stump, 15000, lambda p, n: (n.z * .9 - .45 + noise.fractal(p * 2.4, 1, 2, 4) * 1.4) * 2.4, 1.3, puff=.025, seed=3)
    t = bvh(stump)
    for k, x, y, s, w in [('fern', .05, .05, .62, 1), ('fern', -.42, -.2, .42, 0), ('anth', .4, -.3, .55, 2), ('cal', -.1, -.55, .55, 1), ('fern', .55, .1, .45, 2)]:
        plant(k, t, x, y, s, w, tilt=.4)
    for _ in range(26): plant('sorrel', t, random.uniform(-.6, .6), random.uniform(-.65, .4), random.uniform(1.2, 2))
    return (0, -3.6, 1.15), (0, 0, .4), 58, (1400, 1400)


def s_stone():
    out = []
    for r, loc, s, rot in [(3, (0, 0, 0), .3, (0, 0, .5)), (0, (-.03, .02, .28), .2, (0, .1, 2)), (4, (.04, 0, .5), .15, (.1, 0, 4))]:
        o = place(rocks[r], loc, s, rot); o.data = o.data.copy(); bpy.context.view_layer.update()
        out.append(bvh(o))
        mossify(o, 26000, lambda p, n: (n.z * 1.2 - .5 + noise.noise(p * 5) * 1.1) * 2.4, 1.0, puff=.012, seed=r)
    plant('fern', out[2], .05, 0, .5, 1, tilt=.1); plant('fern', out[0], -.24, -.08, .34, 2, tilt=.5)
    plant('cal', out[1], .16, -.05, .45, 1, tilt=.5); plant('anth', out[0], .25, -.1, .42, 3, tilt=.4)
    return (0, -3.2, .62), (0, 0, .4), 84, (1200, 1500)


def s_branch():
    sc.collection.objects.link(trunk)
    trunk.rotation_euler = (math.radians(4), math.radians(2), math.radians(-3)); trunk.location = (0, 0, 0)
    bpy.context.view_layer.update()
    mossify(trunk, 24000, lambda p, n: (n.z * 1.1 - .55 + noise.fractal(p * 1.5 + Vector((9, 2, 0)), 1, 2, 4) * 1.5) * 2.6, 1.15, puff=.05, seed=5)
    t = bvh(trunk)
    for k, x, s, w in [('fern', -1.2, .6, 1), ('fern', .2, .5, 2), ('cal', .75, .6, 1), ('anth', 1.35, .62, 2), ('fern', -.45, .4, 0)]:
        plant(k, t, x, .03, s, w)
    for _ in range(40): plant('sorrel', t, random.uniform(-1.8, 1.8), random.uniform(-.15, .2), random.uniform(1.4, 2.4))
    return (0, -6.2, 1.15), (0, 0, .30), 52, (1800, 760)


if MODE == 'still':
    from functools import reduce
    name = REST[0]
    pos, tgt, lens, size = globals()['s_' + name]()
    if name != 'branch':
        bpy.ops.mesh.primitive_plane_add(size=14); bpy.context.object.is_shadow_catcher = True
        low = min((o.matrix_world @ v.co).z for o in sc.objects if o.type == 'MESH' and o.name.split('.')[0] in ('ball', 'tree_stump_01') for v in o.data.vertices) if name != 'stone' else .03
        bpy.context.object.location.z = low + .01
    light('AREA', (-2.4, -1.8, 3.4), (0, 0, .4), 430, 1.3, (1, .95, .87))
    light('AREA', (2.6, 1.6, 2.4), (0, 0, .4), 160, 1.2, (.95, 1, .95))
    cam = camera()
    cam.location = pos; cam.rotation_euler = (Vector(tgt) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = lens; cam.data.dof.focus_distance = -pos[1] - .12; cam.data.dof.aperture_fstop = 5.6
    k = float(REST[1]) if len(REST) > 1 else 1
    setup_render(int(size[0] * k), int(size[1] * k), 220 if k == 1 else 50, fog=False)
    shoot(f'{OUT}/{name}.png')

if MODE == 'mids':  # the in-between frames: <outdir> <n> wide|tall gives n-1 frames, numbered for a doubled sequence
    build_valley()
    light('SUN', (-5, 2.2, 6.5), (0, 0, 1), 9, .05, (1, .9, .72))
    light('AREA', (-2.5, -4.5, 4.2), (0, 0, 1.5), 420, 2.5, (1, .95, .86))
    cam = camera()
    n, tall = int(REST[0]), REST[1] == 'tall'
    setup_render(*((720, 1280) if tall else (1600, 900)), 110)
    for i in range(n - 1):
        cam_at((i + .5) / (n - 1), cam, tall); shoot(f'{OUT}/{2 * i + 1:03d}.png')
