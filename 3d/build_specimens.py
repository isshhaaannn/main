"""Builds the live 3D models the site uses, one per kind of category.

  blender -b -P 3d/build_specimens.py                      every model
  blender -b -P 3d/build_specimens.py -- cactus terrarium  only these

Writes public/3d/<name>.glb. Then run 3d/measure.py (how wide each one is, for the titles).
The printed packets and label come from 3d/prints.py (run it first if you change them).
Posters are taken from the live models afterwards: node 3d/posters.mjs
Anthurium, calathea, fern, sorrel and moss are Poly Haven scans (CC0) from the Asset Library;
everything else is built here.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

R = np.random.default_rng


# ================================================================== materials
def m_clay(tone='#b5603a', name='clay', big_pot=False):
    h, w = (1024, 2048) if big_pot else (640, 1280)
    v, u = grid(h, w)
    big, mid, fine = fbm(h, w, 3, 5, 1), fbm(h, w, 14, 26, 2), fbm(h, w, 130, 260, 3, 2)
    wheel = fbm(h, w, 90, 2, 4, 3)                               # throwing lines run round the pot
    c = mix(hexc(tone) * .80, hexc(tone) * 1.12, big)
    c = mix(c, hexc('#d99a6c'), step(.5, .85, mid) * .35)
    c = c * (.90 + .16 * fine + .08 * (wheel - .5))[..., None]
    bloom = step(.52, .8, fbm(h, w, 5, 9, 6, 5)) * (.35 + .65 * step(.35, .8, np.abs(v - .45) * 2))
    c = mix(c, hexc('#e6d5c3'), bloom * .42)                       # salts drying through the clay
    pits = step(.90, .97, fbm(h, w, 130, 260, 8, 1)) * step(.5, .7, mid)
    c = c * (1 - .22 * pits)[..., None]
    ht = wheel * .38 + fine * .16 + mid * .25 - pits * .4
    return material(name, c, rough=np.clip(.78 + .16 * mid - .1 * big + bloom * .1, 0, 1)[::2, ::2], normal=normals(blur(ht), .55))


def m_soil():
    h = w = 640
    a, b, c3 = fbm(h, w, 12, 12, 1, 6, .62), fbm(h, w, 60, 60, 2, 3), fbm(h, w, 6, 6, 3)
    c = mix(hexc('#20150e'), hexc('#5a4130'), step(.3, .75, a))
    c = mix(c, hexc('#7a6048'), step(.72, .84, b) * .7) * (.8 + .4 * c3)[..., None]
    return material('soil', c, rough=np.clip(.95 - .1 * b, 0, 1)[::2, ::2], normal=normals(a + b * .5, 1.5))


def m_mossbed():
    """What shows between the moss strands: more moss, out of focus."""
    h = w = 512
    a, b = fbm(h, w, 40, 40, 4, 4, .6), fbm(h, w, 9, 9, 8)
    c = mix(mix(hexc('#2c3a14'), hexc('#7f8f3c'), step(.3, .75, a)), hexc('#4d5f22'), b * .5)
    return material('mossbed', c, rough=1, normal=normals(a, 1.6))


def m_brass(name='brass'):
    h, w = 512, 1024
    a, b, sm = fbm(h, w, 3, 5, 1), fbm(h, w, 10, 18, 2, 5), fbm(h, w, 160, 4, 3, 2)
    c = mix(hexc('#d8a35a'), hexc('#efcf94'), a)
    age = step(.5, .78, b)
    c = mix(c, hexc('#8a6a3a'), age * .6)
    r = .20 + .10 * a + age * .24 + (sm - .5) * .10
    return material(name, c, rough=r.astype(np.float32), metal=1.0, normal=normals(b * .5 + sm * .2, .12))


def m_steel():
    h, w = 512, 512
    a, b = fbm(h, w, 4, 4, 1), fbm(h, w, 3, 200, 2, 2)
    c = mix(hexc('#a9adab'), hexc('#d2d5d2'), b)
    return material('steel', c, rough=np.clip(.26 + .2 * b + .16 * a, 0, 1).astype(np.float32), metal=1.0, normal=normals(b, .08))


def m_wood(name='wood', dark='#8c5d36', light='#c8975f'):
    h, w = 1024, 512
    v, u = grid(h, w)
    warp = fbm(h, w, 4, 3, 1)
    rings = .5 + .5 * np.sin((u * 2 + warp * 1.6) * TAU * 4)
    grain = fbm(h, w, 5, 130, 2, 3)
    c = mix(hexc(dark), hexc(light), rings * .55 + grain * .45)
    c = c * (1 - .35 * step(.7, .85, fbm(h, w, 12, 150, 3, 2)))[..., None]
    return material(name, c, rough=np.clip(.5 + .2 * grain, 0, 1)[::2, ::2], normal=normals(grain * .6 + rings * .2, .35))


def m_glaze(name, top, body, line=.52, run=.10, speck='#5b4630'):
    h, w = 1024, 2048
    v, u = grid(h, w)
    edge = line + (fbm(h, w, 1, 14, 1, 4) - .5) * run * 2
    t = step(-.012, .03, v - edge)
    c = mix(hexc(body), hexc(top), t)
    pool = np.exp(-((v - edge) / .03) ** 2)
    c = mix(c, hexc(top) * .62, pool * .6 * t)
    sp = step(.80, .86, fbm(h, w, 150, 300, 3, 1)) * step(.4, .6, fbm(h, w, 20, 40, 4))
    c = mix(c, hexc(speck), sp * .75) * (.95 + .1 * fbm(h, w, 5, 9, 5))[..., None]
    matt = fbm(h, w, 160, 320, 6, 2)
    return material(name, c, rough=np.clip(.62 * (1 - t) + .14 * t + .08 * matt, 0, 1)[::2, ::2],
                    normal=normals(blur(matt * .35 * (1 - t) + t * .9 + fbm(h, w, 60, 3, 8, 2) * .2, 2), .4), coat=0)


def m_plastic(name, col, rough=.42):
    h = w = 512
    g = fbm(h, w, 120, 120, 2, 2)
    return material(name, np.ones((h, w, 3), np.float32) * hexc(col) * (.96 + .06 * fbm(h, w, 4, 4, 1))[..., None],
                    rough=np.clip(rough + .12 * g, 0, 1), normal=normals(g, .16))


def m_weave(name, a, b, nx=90, ny=70, rough=.95, depth=1.1):
    h = w = 1024
    v, u = grid(h, w)
    wob = (fbm(h, w, 8, 8, 1) - .5) * .5
    x, y = (u * nx + wob) % 2, (v * ny + wob) % 2
    over = ((x < 1) ^ (y < 1)).astype(np.float32)
    px, py = np.sin((x % 1) * math.pi), np.sin((y % 1) * math.pi)
    ht = over * px * (.55 + .45 * py) + (1 - over) * py * (.55 + .45 * px)
    thread = fbm(h, w, ny, 5, 2, 2) * (1 - over) + fbm(h, w, 5, nx, 3, 2) * over
    c = mix(hexc(a), hexc(b), np.clip(ht * .7 + (thread - .5) * .8, 0, 1)) * (.85 + .3 * fbm(h, w, 5, 5, 4))[..., None]
    return material(name, c, rough=rough, normal=normals(ht + thread * .4, depth * .35))


def m_coir():
    h, w = 1024, 1024
    ht = np.zeros((h, w), np.float32)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    for k in range(14):                                            # matted fibres, long and fine, in every direction
        a = k * math.pi / 14 + .13
        al = xx * math.cos(a) + yy * math.sin(a)
        n, gap = fbm(h, w, 4, 4, 20 + k, 2), fbm(h, w, 26, 26, 40 + k, 2)
        s = np.sin(al * (.34 + .05 * (k % 4)) + n * 16)
        ht = np.maximum(ht, step(.86, 1, s) * step(.40, .62, gap) * (.45 + .55 * ((k * 5) % 14) / 13))
    c = mix(hexc('#5a3820'), hexc('#cf9c63'), ht * .85 + fbm(h, w, 8, 8, 5) * .2)
    return material('coir', c, rough=.96, normal=normals(blur(ht, 1), 1.1))


def m_bark(name='bark', dark='#3d2f24', light='#8b7560'):
    h, w = 1024, 512
    f = fbm(h, w, 7, 18, 1, 5, .6)
    ridge = 1 - np.abs(f * 2 - 1)
    c = mix(hexc(dark), hexc(light), step(.45, .95, ridge)) * (.8 + .4 * fbm(h, w, 5, 4, 3))[..., None]
    c = mix(c, hexc('#6c7a4a'), step(.6, .8, fbm(h, w, 4, 3, 9)) * .3)
    return material(name, c, rough=.9, normal=normals(ridge, 1.0))


def leaf_px(base, light, vein, veins=9, slant=.5, edge=None, gloss=.42, seed=1, h=1024, w=512, blotch=.5, quilt=.8):
    """Colour, roughness and height of a simple leaf: midrib up the middle, side veins slanting to the tip."""
    v, u = grid(h, w)
    x = np.abs(u - .5) * 2
    s = v * veins - x * slant * veins * .28 - x ** 2 * .35
    f = np.abs((s % 1) - .5) * 2                                    # 1 on a vein, 0 between
    side, rib = step(.86, 1, f) * step(0, .12, x) * (1 - .6 * x), np.exp(-(x / .035) ** 2)
    n, fine = fbm(h, w, 6, 4, seed), fbm(h, w, 90, 50, seed + 1, 3)
    c = mix(hexc(base), hexc(light), np.clip(n * blotch + (1 - f) * .25 + .1, 0, 1)) * (.9 + .2 * fine)[..., None]
    c = mix(mix(c, hexc(vein), side * .55), hexc(vein), rib * .85)
    if edge:
        c = mix(c, hexc(edge), step(.9, 1, x) * .7)
    ht = (1 - f ** 2) * quilt * .5 - side * .35 - rib * .5 + fine * .12
    return c, np.clip(gloss + .16 * fine + .1 * side, 0, 1)[::2, ::2], normals(blur(ht, 2), .9)


def m_leaf(name, *a, **k):
    if 'leaf_' + name in MATS:
        return MATS['leaf_' + name]
    c, r, n = leaf_px(*a, **k)
    return material('leaf_' + name, c, rough=r, normal=n)


# ================================================================== shared pieces
def clay_pot(r=.12, h=.2, mat=None, saucer=False, z=0.0, name='pot'):
    mat = mat or m_clay()
    lip = h * .2
    pts = [(0, .004), (r * .60, .004), (r * .63, 0), (r * .70, 0), (r * .735, .010), (r * .965, h - lip - .004), (r * .985, h - lip), (r * 1.085, h - lip + .002),
           (r * 1.12, h - .006), (r * 1.10, h), (r * .985, h), (r * .96, h - .008), (r * .90, h - lip), (r * .66, .02), (0, .02)]
    dz = .012 if saucer else 0
    out = [lathe(name, [(a, b + dz + z) for a, b in pts], mat, 112, .0035)]
    if saucer:
        s = [(0, 0), (r * .86, 0), (r * 1.02, .006), (r * 1.17, .030), (r * 1.19, .034), (r * 1.15, .036), (r * 1.0, .014), (r * .9, .011), (0, .011)]
        out.append(lathe(name + '_saucer', [(a, b + z) for a, b in s], mat, 112, .003, reps=(1, .35)))
    return out


def soil_top(r, z, dome=.010, seed=1, perlite=26, name='soil'):
    rg = R(seed)
    off = rg.uniform(0, 99, 2)
    from mathutils import noise

    def f(u, v):
        a, q = u * TAU, v * r
        x, y = q * math.cos(a), q * math.sin(a)
        n = noise.noise(Vector((x * 70 + off[0], y * 70, 0))) * .0035 + noise.noise(Vector((x * 190, y * 190 + off[1], 3))) * .0025
        return (x, y, z + dome * (1 - v * v) + n * (1 if v < .98 else .3))
    s = sheet(name, f, 72, 22, m_soil(), wrap=True, uv=lambda u, v: (.5 + v * .5 * math.cos(u * TAU), .5 + v * .5 * math.sin(u * TAU)))
    if not perlite:
        return [s]
    bits = []
    stone = material('perlite', color='#d9d3c4', rough=.9)
    c = Cards()
    for _ in range(perlite):
        a, q, k = rg.uniform(0, TAU), r * math.sqrt(rg.uniform(.02, .9)), rg.uniform(.0018, .0042)
        p = Vector((q * math.cos(a), q * math.sin(a), z + dome * (1 - (q / r) ** 2) + k * .5))
        vs = [p + Vector(d) * k * rg.uniform(.7, 1.2) for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
        fs = [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)]
        c.add(vs, fs, [(0, 0)] * 6, [(v - p).normalized() for v in vs])
    return [s, c.build(name + '_bits', stone)]


def blade(name, mat, length, width, base, yaw, lean, cup=.3, twist=0.0, profile=None, thick=.06, nu=12, nv=40, bend=1.0, tip=1.0, v0=0.0, v1=1.0, wave=0.0, seed=0):
    """A leaf with real thickness, growing from `base` and bowing outwards as it rises.
    lean: 0 upright .. 1.5 lying down. profile(t): half width along the leaf."""
    prof = profile or (lambda t: (.55 + 1.3 * t) * (1 - t) ** .75 * 1.08)
    ph = R(seed).uniform(0, 9)
    # walk the midrib
    spine, d, p, ang = [], [], Vector((0, 0, 0)), lean * (1 - .55 * bend)
    for j in range(nv + 1):
        spine.append(p.copy())
        a = ang + lean * .55 * bend * 2 * (j / nv) ** 1.4
        dr = Vector((0, math.sin(a), math.cos(a)))
        d.append(dr)
        p = p + dr * (length / nv)

    def f(u, v):
        j = min(nv, round(v * nv))
        t = j / nv
        hw = max(width * prof(t) * tip, .0004)
        a = u * TAU
        x, n = math.cos(a), math.sin(a)                             # a closed lens, flat side up
        bowl = cup * hw * (1 - x * x) * 1.0
        off = n * hw * thick * (1 + .6 * (1 - x * x)) + bowl + wave * hw * math.sin(t * 16 + ph + (x > 0) * 1.3) * x * x
        tw = twist * t
        X, Y = x * hw * math.cos(tw) - off * math.sin(tw), x * hw * math.sin(tw) + off * math.cos(tw)
        nrm = Vector((1, 0, 0)).cross(d[j])
        return spine[j] + Vector((1, 0, 0)) * X + nrm * Y

    def uv(u, v):
        a = u * TAU
        return (.5 + .5 * math.cos(a), v0 + (v1 - v0) * v)
    ob = sheet(name, f, nu, nv, mat, uv=uv)
    outward(ob)
    weld_normals(ob)
    ob.location, ob.rotation_euler = base, (0, 0, yaw)
    return ob


def tree(trunk, boughs, bark, cards, pads, leaf, seed=0):
    """Tubes for the wood, then leaves over each pad (centre, radii, how many)."""
    rg = R(seed)
    obs = [tube('trunk', trunk[0], trunk[1], bark, 40, 14, reps=(1, 3))]
    for i, (c, r0, r1) in enumerate(boughs):
        obs.append(tube(f'bough{i}', c, lambda t, r0=r0, r1=r1: r0 + (r1 - r0) * t, bark, 16, 8, reps=(1, 1)))
    for (c, rad, n, size) in pads:
        c = Vector(c)
        for _ in range(n):
            d = Vector(rg.normal(size=3)).normalized()
            if d.z < -.25:
                d.z *= -.6
            p = c + Vector((d.x * rad[0], d.y * rad[1], d.z * rad[2])) * rg.uniform(.6, 1.0)
            out = (d + Vector(rg.normal(size=3)) * .45 + Vector((0, 0, .15))).normalized()
            s = size * rg.uniform(.75, 1.2)
            cards.leaf(p, out, d + Vector((0, 0, .7)), s, s * .52, rg.uniform(.1, .5), soft=d + Vector((0, 0, .35)))
    obs.append(cards.build('leaves', leaf))
    return obs


# ================================================================== the models
def sansevieria():
    h, w = 2048, 512
    v, u = grid(h, w)
    jag = (fbm(h, w, 70, 6, 1, 4) - .5) * .055 + (fbm(h, w, 14, 3, 2) - .5) * .06
    band = fbm(h, w, 34, 1, 3, 2)                                   # uneven spacing
    s = np.sin((v + jag) * TAU * 17 + band * 7)
    pale = step(-.15, .55, s) * (.55 + .45 * fbm(h, w, 60, 22, 4))
    vert = fbm(h, w, 4, 110, 5, 2)
    c = mix(hexc('#1c3d27'), hexc('#8fae86'), pale * .78)
    c = mix(c, hexc('#2f5236'), fbm(h, w, 8, 4, 6) * .35) * (.88 + .24 * vert)[..., None]
    x = np.abs(u - .5) * 2
    rim = .77 + (fbm(h, w, 12, 2, 7) - .5) * .16
    gold = mix(hexc('#cfae45'), hexc('#ead98a'), fbm(h, w, 5, 60, 8, 2))
    c = mix(c, np.broadcast_to(gold, c.shape), step(-.012, .02, x - rim))
    c = mix(c, hexc('#8a6a3c'), step(.985, 1, v) * .9)
    m = material('leaf_snake', c, rough=np.clip(.34 + .2 * vert + .08 * pale, 0, 1)[::4, ::2], normal=normals(blur(vert * .8 + pale * .25, 1), .30))
    rg = R(12)
    obs = clay_pot(.125, .2, saucer=True) + soil_top(.112, .182, seed=3)
    tints = {}
    for i in range(17):
        ring = 0 if i < 5 else 1 if i < 11 else 2
        a = i * 2.39996 + rg.uniform(-.2, .2)
        q = (.014, .044, .074)[ring] + rg.uniform(0, .012)
        L = (.80, .64, .42)[ring] * rg.uniform(.82, 1.08)
        o = blade(f'leaf_{i:02d}', m, L, rg.uniform(.037, .045) * (1 if ring < 2 else .9), (q * math.cos(a), q * math.sin(a), .178), a - math.pi / 2,
                  (.06, .20, .40)[ring] * rg.uniform(.7, 1.3), cup=.55, twist=rg.uniform(-1.1, 1.1), thick=.10, nu=16, nv=56,
                  profile=lambda t: min(1, .62 + 1.1 * t) * (1 - t ** 3.2) ** .9, v0=0, v1=rg.uniform(.86, 1.0), wave=.07, seed=i)
        tints[o.name] = np.array([1, 1, 1]) * rg.uniform(.86, 1.06)
        obs.append(o)
    return obs, dict(tints=tints)


def potted(asset, picks, pot_r=.14, pot_h=.2, mat=None, sat=1.0, val=1.0, soil_seed=2):
    mat_l = scan_material(asset, 2048, sat, val)
    obs = clay_pot(pot_r, pot_h, mat, saucer=True) + soil_top(pot_r * .9, pot_h - .012, seed=soil_seed)
    for pick, sc, x, y, yaw in picks:
        obs += scan(asset, pick, sc, (x, y, pot_h - .02), yaw, mat=mat_l)
    return obs


def anthurium():
    obs = potted('anthurium_botany_01', [('anthurium_botany_01_b', .80, 0, 0, .4), ('anthurium_botany_04_d', .74, .02, -.03, 2.4), ('anthurium_botany_05_e', .84, -.03, .02, 4.2)], .135, .2, val=1.08)
    h, w = 512, 512
    v, u = grid(h, w)
    x = np.abs(u - .5) * 2
    n, f = fbm(h, w, 4, 4, 3), fbm(h, w, 60, 60, 5, 2)
    vein = step(.90, 1, np.abs(((v * 5 - x * 1.6) % 1) - .5) * 2) * step(.05, .3, x) * .5 + np.exp(-(x / .03) ** 2) * .6
    red = material('leaf_spathe', mix(mix(hexc('#a3121f'), hexc('#dc2f35'), n), hexc('#8c0f1c'), vein * .5) * (.96 + .06 * f)[..., None], rough=.20, normal=normals(blur(f * .12 - vein * .6 + fbm(h, w, 14, 14, 8) * .5, 2), .9))
    bump = fbm(256, 256, 60, 34, 6, 2)
    spad = material('spadix', mix(hexc('#e9a93a'), hexc('#fbe6a0'), bump) , rough=.7, normal=normals(bump, 1.2))
    st = material('leaf_stalk', color='#6d8a45', rough=.5)
    rg = R(3)
    for i, (yaw, hgt, out, size) in enumerate(((-1.2, .60, .085, .125), (-2.3, .50, .135, .108), (-.25, .48, .145, .112), (1.5, .62, .07, .105), (2.9, .52, .12, .10))):
        d = Vector((math.cos(yaw), math.sin(yaw), 0))
        e = d * out + Vector((0, 0, hgt))
        obs.append(tube(f'stem{i}', bez((d.x * .02, d.y * .02, .185), (d.x * .02, d.y * .02, hgt * .72), tuple(e)), .0030, st, 22, 8))

        def spathe(u, v, size=size, i=i):
            a = u * TAU                                            # a heart, notched where it meets the stalk
            hx = math.sin(a) ** 3
            hy = (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)) / 17
            px, py = hx * v * .5, (-hy + .28) * v * .56
            z = .30 * (px * px * 2.2 + max(0, py) ** 2 * .35) - .55 * max(0, py - .25) ** 2 + .014 * math.sin(a * 5 + i) * v * v
            return (px * size * 1.05, py * size * 1.05, z * size * 1.6)
        o = sheet(f'leaf_spathe{i}', spathe, 48, 12, red, wrap=True, uv=lambda u, v: (.5 + .5 * math.sin(u * TAU) ** 3 * v, .4 - .4 * math.cos(u * TAU) * v))
        tilt = Matrix.Translation(e) @ Euler((0, 0, yaw - math.pi / 2)).to_matrix().to_4x4() @ Euler((math.radians(34 + 7 * (i % 3)), 0, 0)).to_matrix().to_4x4()
        o.data.transform(tilt)
        obs.append(o)
        k = tube(f'spadix{i}', bez((0, .002, 0), (0, .006, size * .34), (0, .022, size * .62)), lambda t: .0058 * (1 - .35 * t) * min(1, (1.02 - t) * 9) ** .5 + .0004, spad, 18, 14, reps=(1, 2))
        k.data.transform(tilt)
        obs.append(k)
    return obs, {}


def calathea():
    g = m_glaze('glaze_bone', '#e9e3d3', '#b98d68', .30, .05)
    return potted('calathea_orbifolia_01', [('calathea_orbifolia_01_a', 1.05, 0, 0, .3), ('calathea_orbifolia_01_b', .95, .03, .03, 2.6)], .145, .21, g), {}


def fern():
    return potted('fern_02', [('fern_02_b', .62, 0, 0, 0), ('fern_02_c', .60, .01, 0, 2.2), ('fern_02_a', .75, 0, .02, 4.0)], .13, .19, m_clay('#8d8577', 'stoneclay'), val=1.05), {}


def monstera():
    S = 2048
    v, u = grid(S, S)
    x, ax = (u - .5) * 2, np.abs(u - .5) * 2
    # heart outline, drawn as a signed distance so the edge stays clean
    t = np.clip((v - .02) / .97, 0, 1)
    half = .96 * np.sin(math.pi * t ** .72) ** .62 * (1 - .18 * t)
    d = half - ax
    notch = ((ax / .11) ** 2 + ((v - .0) / .20) ** 2)
    d = np.minimum(d, (notch - 1) * .08)
    rg = R(5)
    lines = np.zeros((S, S), np.float32)
    for s in (-1, 1):
        side = (x * s > 0)
        for k in range(9):
            v0 = .13 + k * .085 + rg.uniform(-.008, .008)
            vy = v0 + ax * .30 + ax ** 2 * .10                       # where this vein runs
            lines = np.maximum(lines, np.where(side, np.exp(-((v - vy) / .0035) ** 2) * (1 - .6 * ax), 0))
        for k in range(7):                                          # splits, widening to the margin
            v0 = .175 + k * .085 + rg.uniform(-.01, .01)
            vy = v0 + ax * .30 + ax ** 2 * .10
            start = rg.uniform(.34, .58)
            wide = np.clip(ax - start, 0, 1) ** .6 * rg.uniform(.034, .05)
            d = np.where(side & (ax > start), np.minimum(d, np.abs(v - vy) - wide), d)
        for k in range(5):                                          # holes beside the midrib
            cx, cv = rg.uniform(.13, .21), .25 + k * .10 + rg.uniform(-.012, .012)
            e = np.sqrt(((ax - cx) / .062) ** 2 + ((v - cv - (ax - cx) * .3) / .0135) ** 2)
            d = np.where(side, np.minimum(d, (e - 1) * .014), d)
    al = step(-.003, .003, d)
    rib, n, fine = np.exp(-(ax / .014) ** 2), fbm(S, S, 5, 5, 1), fbm(S, S, 140, 140, 2, 2)
    c = mix(hexc('#0f3a1e'), hexc('#2c6a34'), np.clip(n * .8, 0, 1)) * (.9 + .2 * fine)[..., None]
    c = mix(mix(c, hexc('#6d9a55'), lines * .45), hexc('#a3bf7a'), rib * .8)
    ht = blur(-lines * .6 - rib * .8 + fine * .08 + fbm(S, S, 22, 10, 3) * .35, 3)
    m = material('leaf_monstera', np.concatenate([c, al[..., None]], -1), rough=np.clip(.26 + .16 * fine + .1 * n, 0, 1)[::4, ::4],
                 normal=normals(ht, 1.3)[::2, ::2], alpha=True)
    stalk = material('leaf_stalk', color='#4d7a3c', rough=.45)
    pr, ph = .135, .2
    obs = clay_pot(pr, ph, saucer=True) + soil_top(pr * .9, ph - .012, seed=5)
    pole = tube('pole', lambda t: Vector((0, .02, .15 + .72 * t)), .019, m_coir(), 24, 16, reps=(1, 5))
    obs.append(pole)
    spec = [(.18, .1, .30, 1.1), (.24, 2.3, .33, 1.0), (.33, 4.3, .34, .95), (.42, 1.2, .36, .9), (.50, 3.2, .35, .8), (.57, 5.3, .35, .75), (.65, .4, .33, .55), (.71, 2.5, .29, .35), (.30, 5.5, .28, 1.05)]
    for i, (z, yaw, size, hang) in enumerate(spec):
        out = Vector((math.cos(yaw), math.sin(yaw), 0))
        a = Vector((0, .02, ph - .03 + z * .72)) + out * .018
        e = Vector((0, .02, ph + z)) + out * (.16 + .08 * hang)
        obs.append(tube(f'stem{i}', bez(a, a + out * .06 + Vector((0, 0, .12)), e + Vector((0, 0, .04)) - out * .05, e), lambda t: .0062 - .002 * t, stalk, 18, 8))

        def f(u, v, size=size, hang=hang, i=i):
            s = (u - .5)
            L = v - .06
            droop = hang * 1.0
            y = size * (math.sin(droop * L * 1.35 + .05) / max(droop * 1.35, .01) if droop else L)
            z = size * (.06 - (1 - math.cos(droop * L * 1.35)) / max(droop * 1.35, .01) * 1.0 + .10 * math.sin(L * 3.0))
            fold = size * (abs(s) ** 1.5) * .42
            rip = size * .016 * math.sin(v * 22 + i * 2 + (s > 0)) * abs(s) * 2
            return (s * size * 1.0, y, z + fold + rip)
        o = sheet(f'leaf_{i:02d}', f, 20, 26, m)
        o.location, o.rotation_euler = e, (0, 0, yaw - math.pi / 2)
        obs.append(o)
    # ties that hold the stems to the pole
    for z in (.34, .55):
        obs.append(lathe(f'tie{z}', [(.0215, z), (.0235, z + .002), (.0235, z + .006), (.0215, z + .008)], m_weave('jute', '#8f6a3c', '#d8b57e', 20, 8), 32, 0))
    for o in obs[-2:]:
        o.location.y = .02
    return obs, dict(reach=.28)


def cactus():
    h, w = 512, 1024
    n, f = fbm(h, w, 5, 8, 1), fbm(h, w, 120, 240, 2, 2)
    c = mix(hexc('#2f6240'), hexc('#7fa574'), n * .7 + .1) * (.92 + .14 * f)[..., None]
    v, _ = grid(h, w)
    c = mix(c, hexc('#8a7a55'), step(.12, 0, v) * .6)
    skin = material('leaf_skin', c, rough=np.clip(.5 + .2 * f, 0, 1), normal=normals(f, .2))
    wool = material('wool', color='#e8dcc0', rough=1)
    thorn = material('thorn', color='#caa46a', rough=.5)
    petal = m_leaf('petal', '#d94f78', '#f7a7b5', '#ffd9d2', 1, gloss=.5, quilt=0, blotch=.9)
    obs = clay_pot(.13, .19, saucer=True) + soil_top(.117, .172, seed=7, perlite=60)
    rg = R(4)
    spines, dots = Cards(), Cards()

    def body(name, r, H, ribs, at, lean=0.0, yaw=0.0):
        prof = [(0, 0)] + [(r * (.72 + .28 * math.sin(min(1, t * 2.2) * math.pi / 2)) * math.sqrt(max(0, 1 - max(0, (t - .72) / .28) ** 2.3)), t * H) for t in [i / 46 for i in range(47)]]
        rf = lambda a, rad, z: rad * (1 + .11 * (1 - abs(math.sin(a * ribs / 2)) ** .75 * 2))
        o = lathe(name, prof, skin, ribs * 12, 0, shape=rf)
        M = Matrix.Translation(at) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(lean, 4, 'Y')
        o.data.transform(M)
        rot = M.to_3x3()
        for k in range(ribs):
            a = TAU * k / ribs
            for j in range(int(H / .021)):
                z = .012 + j * .021 + (k % 2) * .0105
                if z > H * .985:
                    continue
                t = z / H
                q = np.interp(z, [p[1] for p in prof[1:]], [p[0] for p in prof[1:]]) * 1.11
                tilt = max(0, (t - .72) / .28) ** 2
                nn = Vector((math.cos(a) * (1 - .8 * tilt), math.sin(a) * (1 - .8 * tilt), tilt)).normalized()
                p = Vector((q * math.cos(a), q * math.sin(a), z))
                if q < .006:
                    continue
                e1 = nn.orthogonal().normalized()
                e2 = nn.cross(e1)
                ring = [p + (e1 * math.cos(b) + e2 * math.sin(b)) * .0036 for b in (0, 1.26, 2.51, 3.77, 5.03)]
                dots.add([M @ x for x in ring] + [M @ (p + nn * .0026)], [(i, (i + 1) % 5, 5) for i in range(5)], [(0, 0)] * 6, [rot @ nn] * 6)
                for s in range(8):
                    b = s * TAU / 7
                    d = nn if s == 7 else (nn * .55 + e1 * math.cos(b) + e2 * math.sin(b)).normalized()
                    L, k2 = (.026 if s == 7 else .015) * rg.uniform(.8, 1.25), .00075
                    g1 = d.orthogonal().normalized()
                    g2 = d.cross(g1)
                    vs = [p + (g1 * math.cos(q2) + g2 * math.sin(q2)) * k2 for q2 in (0, 2.1, 4.2)] + [p + d * L]
                    spines.add([M @ x for x in vs], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], [(0, 0)] * 4, [rot @ (x - p).normalized() for x in vs])
        return M
    M = body('body', .080, .40, 14, Vector((-.012, 0, .165)))
    body('arm', .042, .19, 11, Vector((.072, .025, .168)), .10, .3)
    body('pup', .034, .10, 10, Vector((-.066, -.055, .168)), .16, 3.9)
    obs += [bpy.data.objects[n] for n in ('body', 'arm', 'pup')]
    top = Vector((-.012, 0, .562))
    for i in range(26):
        ring = i // 9
        a = i * TAU / 9 + ring * .35
        o = blade(f'petal{i}', petal, (.062, .052, .038)[min(ring, 2)], .0105, top + Vector((math.cos(a), math.sin(a), 0)) * .004, a - math.pi / 2, (1.05, .72, .38)[min(ring, 2)], cup=.35, thick=.05, nu=8, nv=10,
                  profile=lambda t: math.sin(math.pi * min(1, .12 + t * .88) ** .8) ** .7)
        obs.append(o)
    ft = bpy.data.objects
    obs.append(join('petals', [obs.pop() for _ in range(26)]))
    obs += [spines.build('spines', thorn), dots.build('dots', wool)]
    return obs, dict(reach=.16)


def aloe():
    h, w = 1024, 512
    v, u = grid(h, w)
    n, f = fbm(h, w, 8, 4, 1), fbm(h, w, 4, 90, 2, 2)
    c = mix(hexc('#3e6b4a'), hexc('#8fb08a'), n * .6 + v * .2) * (.92 + .14 * f)[..., None]
    fl = step(.70, .78, fbm(h, w, 90, 16, 3, 2)) * (1 - .8 * v)
    c = mix(c, hexc('#dfe9d0'), fl * .8)
    x = np.abs(u - .5) * 2
    c = mix(c, hexc('#d8c99a'), step(.93, 1, x) * .7)
    c = mix(c, hexc('#a5613f'), step(.93, 1, v) * .7)
    m = material('leaf_aloe', c, rough=np.clip(.36 + .2 * f, 0, 1)[::2, ::2], normal=normals(blur(f * .5 + fl * .4), .35))
    tooth = material('tooth', color='#e6d3a0', rough=.6)
    obs = clay_pot(.135, .19, saucer=True) + soil_top(.12, .172, seed=9)
    rg, teeth, bl = R(6), Cards(), []
    for i in range(22):
        k = i / 21
        a = i * 2.39996
        L, lean = .30 + .17 * math.sin(k * 2.6 + .3), 1.0 - .85 * k
        o = blade(f'leaf_{i:02d}', m, L * rg.uniform(.92, 1.08), .034 - .010 * k, (.030 * (1 - k) * math.cos(a), .030 * (1 - k) * math.sin(a), .172 + .022 * k), a - math.pi / 2, lean * rg.uniform(.9, 1.1),
                  cup=.50, thick=.20, nu=14, nv=34, bend=-.55, profile=lambda t: (1 - t) ** .62 * (1 - .10 * math.exp(-t * 14)), seed=i)
        obs.append(o)
        mw = Matrix.Translation(o.location) @ Euler(o.rotation_euler).to_matrix().to_4x4()
        for side in (0, 7):
            for j in range(2, 30, 2):
                p, q = [mw @ o.data.vertices[(j + e) * 15 + side].co for e in (0, 1)]
                c0 = mw @ o.data.vertices[j * 15 + 7 - side].co
                out = (p - c0).normalized()
                d = (q - p) * .5
                teeth.add([p - d, p + d, p + out * .0065 + d * .7], [(0, 1, 2)], [(0, 0)] * 3, Vector((0, 0, 1)))
    obs.append(teeth.build('teeth', tooth))
    return obs, dict(reach=.22)


def airplant():
    m = m_leaf('silver', '#7c9480', '#b9c7b2', '#c9d3bf', 1, gloss=.7, quilt=0, blotch=.8, h=512, w=128)
    red = m_leaf('blush', '#b5566b', '#e39aa0', '#e9b9b0', 1, gloss=.6, quilt=0, h=512, w=128)
    obs = scan_rock()
    rg = R(3)
    for i in range(54):
        k = i / 53
        a = i * 2.39996
        L = rg.uniform(.26, .36) * (1 - .25 * k)
        obs.append(blade(f'leaf_{i:02d}', red if k > .86 else m, L, .0078 * (1 - .3 * k), (.016 * math.cos(a), .016 * math.sin(a), .118 + .02 * k), a - math.pi / 2, (1.5 - 1.25 * k) * rg.uniform(.85, 1.15),
                         cup=.8, thick=.16, nu=8, nv=26, bend=.7, profile=lambda t: (1 - t) ** .8, twist=rg.uniform(-1, 1), seed=i))
    return obs, dict(reach=.2)


def scan_rock():
    f = f'{LIB}/Models/rock_moss_set_01/rock_moss_set_01_2k.blend'
    with bpy.data.libraries.load(f) as (a, b):
        b.objects = [n for n in a.objects if 'rock0' in n][:1]
    o = b.objects[0]
    bpy.context.scene.collection.objects.link(o)
    o.modifiers.clear()
    while len(o.data.uv_layers) > 1:
        o.data.uv_layers.remove(o.data.uv_layers[-1])
    t = f'{LIB}/Models/rock_moss_set_01/textures/rock_moss_set_01'
    o.data.materials.clear()
    o.data.materials.append(material('rock', read(f'{t}_diff_2k.jpg', 1024)[..., :3], rough=.9, normal=read(f'{t}_nor_gl_2k.exr', 1024)[..., :3]))
    o.location, o.rotation_euler = (0, 0, 0), (0, 0, 0)
    k = .30 / max(o.dimensions)
    o.data.transform(Matrix.Scale(k, 4))
    c = [sum(v.co[i] for v in o.data.vertices) / len(o.data.vertices) for i in range(2)]
    top = max(v.co.z for v in o.data.vertices)
    low = min(v.co.z for v in o.data.vertices)
    sq = .125 / (top - low)
    o.data.transform(Matrix.Diagonal((1, 1, sq, 1)) @ Matrix.Translation((-c[0], -c[1], -low)))
    o.scale = (1, 1, 1)
    o.name = 'rock'
    if len(o.data.polygons) > 9000:
        d = o.modifiers.new('d', 'DECIMATE')
        d.ratio = 9000 / len(o.data.polygons)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier='d')
    return [o]


def bonsai():
    bark = m_bark()
    leaf = m_leaf('ficus', '#1f4a24', '#4f8a3c', '#9cc26a', 7, gloss=.34, h=256, w=128)
    g = m_glaze('glaze_teal', '#2f5f5a', '#7b5a42', .16, .03)
    tray = lathe('tray', [(0, .022), (.13, .022), (.14, .02), (.175, .060), (.196, .066), (.200, .074), (.194, .078), (.178, .074), (.160, .062), (0, .055)], g, 120, .003, shape=lambda a, r, z: r * (1 / (abs(math.cos(a)) ** 5 + abs(math.sin(a)) ** 5) ** .2) * .93)
    feet = [box(f'foot{i}', (.05, .035, .026), g, (sx * .105, sy * .105, .013), bevel=.006) for i, (sx, sy) in enumerate(((1, 1), (-1, 1), (1, -1), (-1, -1)))]
    soil = soil_top(.17, .064, .020, 4, 0)
    trunk = bez((-.03, 0, .06), (.11, .02, .19), (-.13, -.02, .28), (.035, 0, .50))
    at = lambda t: tuple(trunk(t))
    bh = [(bez(at(.34), (.12, .02, .22), (.18, .03, .255)), .011, .004), (bez(at(.5), (-.12, -.02, .30), (-.185, -.03, .315)), .010, .004), (bez(at(.66), (.06, .06, .36), (.115, .07, .375)), .008, .003),
          (bez(at(.62), (-.05, -.08, .36), (-.04, -.12, .37)), .007, .003)]
    pads = [((.185, .03, .275), (.095, .08, .036), 330, .026), ((-.19, -.03, .335), (.10, .082, .038), 340, .026), ((.11, .07, .40), (.085, .075, .036), 260, .025), ((-.04, -.115, .395), (.085, .07, .034), 250, .025), ((.03, 0, .490), (.115, .10, .058), 520, .026)]
    obs = [tray] + feet + soil + tree((trunk, lambda t: .034 * (1 - t) ** .8 + .006 + .016 * math.exp(-t * 18)), bh, bark, Cards(), pads, leaf, 2)
    ml = scan_material('moss_01', 512, val=1.1)
    obs += moss_patch(ml, lambda rg: (lambda a, q: Vector((q * math.cos(a), q * math.sin(a), .066 + .018 * (1 - (q / .17) ** 2))))(rg.uniform(0, TAU), .150 * math.sqrt(rg.uniform(.01, 1))), lambda p: Vector((p.x * .5, p.y * .5, 1)), 520, .55, 3)
    return obs, dict(reach=.14)


_strands = {}


def moss_patch(mat, where, facing, n, scale, seed, name='moss'):
    """Scatters scanned moss strands; their shading follows the surface under them, which reads as one soft pelt."""
    if 'data' not in _strands:
        f = f'{LIB}/Models/moss_01/moss_01_2k.blend'
        with bpy.data.libraries.load(f) as (a, b):
            b.objects = [x for x in a.objects if x.startswith('moss_01_') and x.endswith('LOD1')]
        _strands['data'] = []
        for o in b.objects:
            me = o.data
            uv = {}
            for l, d in zip(me.loops, me.uv_layers[0].data):
                uv[l.vertex_index] = tuple(d.uv)
            _strands['data'].append(([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons], [uv.get(i, (0, 0)) for i in range(len(me.vertices))]))
    c, rg = Cards(), R(seed)
    for _ in range(n):
        p = where(rg)
        nrm = facing(p).normalized()
        d = (nrm + Vector(rg.normal(size=3)) * .28).normalized()
        q = d.to_track_quat('Z', 'Y').to_matrix() @ Matrix.Rotation(rg.uniform(0, TAU), 3, 'Z')
        vs, fs, uv = _strands['data'][rg.integers(len(_strands['data']))]
        k = scale * rg.uniform(.75, 1.35)
        c.add([p - nrm * .003 + q @ (x * k) for x in vs], fs, uv, (nrm * 1.2 + d).normalized())
    return [c.build(name, mat)]


def kokedama():
    ml = scan_material('moss_01', 512, val=1.12)
    rad = .145
    core = lathe('core', [(rad * .985 * math.sin(t * math.pi) + 1e-5, rad * (1 - math.cos(t * math.pi))) for t in [i / 24 for i in range(25)]], m_mossbed(), 48, 0)

    def where(rg):
        d = Vector(rg.normal(size=3)).normalized()
        return Vector((0, 0, rad)) + d * rad
    obs = [core] + moss_patch(ml, where, lambda p: p - Vector((0, 0, rad)), 4600, 1.0, 1)
    tw = m_weave('jute', '#8f6a3c', '#d8b57e', 20, 8)
    for i, (a, b) in enumerate(((.35, .2), (1.4, -.35), (2.5, .28))):
        M = Euler((math.pi / 2 + b, 0, a)).to_matrix()
        obs.append(tube(f'twine{i}', lambda t, M=M: Vector((0, 0, rad)) + M @ Vector((math.cos(t * TAU), math.sin(t * TAU), 0)) * (rad + .010), .0017, tw, 72, 6, cap=False, reps=(1, 40)))
    m = scan_material('calathea_orbifolia_01', 1536)
    obs += scan('calathea_orbifolia_01', 'calathea_orbifolia_01_c', 1.05, (0, 0, 2 * rad - .012), .6, mat=m)
    obs += scan('calathea_orbifolia_01', 'calathea_orbifolia_01_d', .95, (.02, .02, 2 * rad - .012), 3.4, mat=m)
    return obs, dict(reach=.22)


def terrarium():
    ml = scan_material('moss_01', 512, val=1.12)
    glass = material('glass', color='#e8f2ea', rough=.03)
    r, H = .15, .30
    wall = [(0, .004), (r * .86, .002), (r * .97, .014), (r, .05), (r, H * .66), (r * .93, H * .80), (r * .66, H * .92), (r * .56, H * .965), (r * .56, H * 1.02), (r * .60, H * 1.04), (r * .56, H * 1.055), (r * .53, H * 1.03)]
    g = lathe('glass', wall, glass, 96, .006)
    cork = material('cork', mix(hexc('#a9794c'), hexc('#dcb283'), fbm(512, 512, 26, 26, 1, 4)) * (1 - .5 * step(.68, .8, fbm(512, 512, 34, 34, 5, 2)))[..., None], rough=.9, normal=normals(fbm(512, 512, 40, 40, 2, 3), .6))
    lid = lathe('cork', [(0, H * .985), (r * .515, H * .985), (r * .53, H * 1.05), (r * .60, H * 1.06), (r * .61, H * 1.15), (r * .58, H * 1.165), (0, H * 1.165)], cork, 72, .004)
    grav = material('gravel', mix(hexc('#6d6a63'), hexc('#cfc9bb'), step(.3, .7, fbm(512, 1024, 22, 60, 1, 3))), rough=.85, normal=normals(fbm(512, 1024, 22, 60, 1, 3), 1.2))
    layer = lathe('gravel', [(0, .010), (r * .92, .012), (r * .955, .022), (r * .965, .052), (0, .052)], grav, 72, .002, reps=(2, 2.2))
    earth = lathe('earth', [(r * .9, .050), (r * .968, .052), (r * .970, .086), (r * .95, .090)], m_soil(), 72, .002, reps=(4, .4))
    hill = lambda x, y: .088 + .034 * math.exp(-((x + .04) ** 2 + (y - .03) ** 2) / .004) + .006 * math.sin(x * 50) * math.cos(y * 44)
    top = sheet('top', lambda u, v: (v * r * .965 * math.cos(u * TAU), v * r * .965 * math.sin(u * TAU), hill(v * r * .965 * math.cos(u * TAU), v * r * .965 * math.sin(u * TAU))), 48, 14, m_mossbed(), wrap=True,
                uv=lambda u, v: (v * math.cos(u * TAU), v * math.sin(u * TAU)))

    def where(rg):
        a, q = rg.uniform(0, TAU), r * .94 * math.sqrt(rg.uniform(.0, 1))
        x, y = q * math.cos(a), q * math.sin(a)
        return Vector((x, y, hill(x, y)))
    moss = moss_patch(ml, where, lambda p: Vector((p.x * .6, p.y * .6, 1)), 1500, .62, 2)
    obs = [layer, earth, top, lid] + moss
    obs += scan('fern_02', 'fern_02_a', .30, (-.035, .03, .118), .5, mat=scan_material('fern_02', 1024, val=1.1))
    cm = scan_material('calathea_orbifolia_01', 1024)
    obs += scan('calathea_orbifolia_01', 'calathea_orbifolia_01_d', .52, (.055, -.02, .088), 1.4, mat=cm)
    obs += scan('calathea_orbifolia_01', 'calathea_orbifolia_01_e', .42, (.0, -.075, .086), 3.4, mat=cm)
    stone = scan_rock()[0]
    stone.data.transform(Matrix.Translation((.03, .062, .075)) @ Matrix.Scale(.30, 4))
    obs.append(stone)
    return obs + [g], dict(reach=.14, floor=.28)


def lotus():
    g = m_glaze('glaze_ink', '#1f3a36', '#6c5a48', .24, .03)
    obs = [lathe('bowl', [(0, .004), (.10, .004), (.105, 0), (.118, 0), (.125, .012), (.205, .075), (.232, .150), (.236, .160), (.228, .163), (.220, .150), (.195, .085), (0, .07)], g, 112, .004)]
    water = material('water', color='#16261c', rough=.04)
    obs.append(lathe('water', [(0, .142), (.10, .142), (.219, .142)], water, 72, 0))
    S = 1024
    v, u = grid(S, S)
    x, y = (u - .5) * 2, (v - .5) * 2
    q, a = np.hypot(x, y), np.arctan2(y, x)
    ve = np.abs(((a / TAU * 18) % 1) - .5) * 2
    line = step(.90, 1, ve) * step(.04, .2, q) * (1 - q * .5)
    n = fbm(S, S, 6, 6, 1)
    c = mix(hexc('#2b5f35'), hexc('#79a552'), n * .6 + q * .25)
    c = mix(mix(c, hexc('#b7cc86'), line * .6), hexc('#8a4a3a'), step(.93, 1, q) * .55)
    m = material('leaf_pad', c, rough=np.clip(.3 + .15 * n, 0, 1)[::2, ::2], normal=normals(blur(-line + fbm(S, S, 60, 60, 4, 2) * .2, 2), .7))
    for i, (px, py, pr, rot, tip) in enumerate(((.105, .06, .085, .3, .0), (-.09, .095, .078, 2.0, 0), (-.125, -.045, .070, 3.4, .05), (.02, -.135, .075, 4.9, 0), (.145, -.055, .060, 5.6, .22), (0, .16, .055, 1.2, .1))):
        o = sheet(f'leaf_pad{i}', lambda u, v, pr=pr, i=i: (v * pr * math.cos(.12 + u * (TAU - .30)), v * pr * math.sin(.12 + u * (TAU - .30)), .0015 + .010 * v ** 6 + .0022 * v * math.sin(u * 30 + i)), 56, 12, m,
                  uv=lambda u, v: (.5 + .49 * v * math.cos(.12 + u * (TAU - .30)), .5 + .49 * v * math.sin(.12 + u * (TAU - .30))))
        o.location, o.rotation_euler = (px, py, .1435), (tip, 0, rot)
        obs.append(o)
    pet = petal_mat('leaf_lotus', '#d9618a', '#fbe3e6', '#fff6ee')
    stem = material('leaf_stalk', color='#5b7d43', rough=.5)
    top = Vector((-.01, .005, .30))
    obs.append(tube('stem', bez((0, 0, .12), (.02, 0, .22), tuple(top)), .0055, stem, 16, 10))
    for ring, (cnt, L, w, lean) in enumerate(((9, .135, .036, 1.15), (8, .128, .034, .80), (7, .112, .030, .48), (5, .090, .024, .22))):
        for i in range(cnt):
            a = i * TAU / cnt + ring * .37
            obs.append(blade(f'leaf_p{ring}{i}', pet, L, w, top + Vector((math.cos(a), math.sin(a), 0)) * .010, a - math.pi / 2, lean, cup=-.62, thick=.035, nu=14, nv=20, bend=-.75, profile=lambda t: math.sin(math.pi * (.06 + .94 * t) ** .75) ** .72, seed=i))
    pod = material('pod', color='#d8c14a', rough=.6)
    obs.append(lathe('pod', [(0, .298), (.008, .300), (.019, .322), (.018, .326), (0, .327)], pod, 32, .002))
    st = Cards()
    for i in range(70):
        a = i * 2.39996
        st.leaf(top + Vector((math.cos(a), math.sin(a), 0)) * .012 + Vector((0, 0, .004)), (math.cos(a) * .7, math.sin(a) * .7, 1), (math.cos(a), math.sin(a), .2), .034, .0032, .3)
    obs.append(st.build('stamens', pod))
    bud = Vector((.12, .10, .27))
    obs.append(tube('stem2', bez((.04, .03, .12), (.09, .07, .20), tuple(bud)), .0042, stem, 14, 8))
    for i in range(6):
        a = i * TAU / 6
        obs.append(blade(f'leaf_b{i}', pet, .085, .026, bud + Vector((math.cos(a), math.sin(a), 0)) * .004, a - math.pi / 2, .42, cup=-.9, thick=.04, nu=12, nv=16, bend=-1.5, profile=lambda t: math.sin(math.pi * (.08 + .92 * t) ** .8) ** .8))
    return obs, dict(reach=.2, floor=.3)


def petal_mat(name, tip, mid, base, h=512, w=256):
    v, u = grid(h, w)
    x = np.abs(u - .5) * 2
    f = fbm(h, w, 3, 60, 2, 2)
    c = mix(mix(hexc(base), hexc(mid), step(0, .5, v)), hexc(tip), step(.35, 1.05, v + x * .12 + (f - .5) * .35))
    return material(name, c * (.95 + .08 * f)[..., None], rough=.55, normal=normals(blur(f), .25))


def winter():
    """Dahlias: rolled petals in a tight spiral, over dark leaves."""
    obs = clay_pot(.13, .19, m_clay('#7d7468', 'stoneclay2'), saucer=True) + soil_top(.117, .172, seed=8)
    lf = m_leaf('dahlia', '#1d4426', '#3f7436', '#8fb367', 8, gloss=.45)
    stem = material('leaf_stalk', color='#4a6d38', rough=.5)
    rg = R(2)
    pal = [petal_mat('leaf_p1', '#b3263a', '#d7485a', '#7c1526'), petal_mat('leaf_p2', '#e08a52', '#f3b78a', '#c25a34')]
    for i in range(26):
        a, k = i * 2.39996, i / 25
        obs.append(blade(f'leaf_{i:02d}', lf, rg.uniform(.15, .21), .036, (.03 * math.cos(a), .03 * math.sin(a), .18 + .14 * k), a - math.pi / 2, 1.25 - .5 * k, cup=.35, thick=.03, nu=10, nv=18, wave=.12, seed=i,
                         profile=lambda t: math.sin(math.pi * (.04 + .96 * t) ** .7) ** .9))
    for f, (x, y, z, k, p) in enumerate(((-.02, -.05, .47, 1.0, 0), (.13, .04, .40, .82, 1), (-.13, .06, .41, .85, 0), (.03, .12, .46, .8, 1))):
        c = Vector((x, y, z))
        lean = Vector((x, y, .42)).normalized()
        q = lean.to_track_quat('Z', 'Y')
        obs.append(tube(f'stem{f}', bez((x * .2, y * .2, .18), (x * .5, y * .5, .34), tuple(c)), .0045, stem, 16, 8))
        pts = []
        N = 64
        for i in range(N):
            t = i / N
            a = i * 2.39996
            o = blade(f'x{f}_{i}', pal[p], (.064 - .040 * t) * k, (.0135 - .006 * t) * k, (0, 0, 0), 0, 1.75 - 1.6 * t, cup=-1.1 - .6 * t, thick=.05, nu=6, nv=8, bend=-.35, profile=lambda t: math.sin(math.pi * (.10 + .88 * t) ** .8) ** .55)
            M = Matrix.Translation(c + lean * .012 * t * k) @ q.to_matrix().to_4x4() @ Matrix.Rotation(a - math.pi / 2, 4, 'Z')
            o.location, o.rotation_euler = (0, 0, 0), (0, 0, 0)
            o.data.transform(M)
            pts.append(o)
        obs.append(join(f'leaf_bloom{f}', pts))
    return obs, dict(reach=.12, floor=.2)


def citrus():
    bark = m_bark('bark2', '#5b4a38', '#9c8a70')
    leaf = m_leaf('citrus', '#1d4a22', '#3f8034', '#a8c66a', 8, gloss=.28, h=256, w=128)
    f = fbm(512, 1024, 70, 140, 1, 2)
    peel = material('peel', mix(hexc('#e07a12'), hexc('#f6a62c'), fbm(512, 1024, 3, 5, 2)) * (1 - .12 * step(.6, .75, f))[..., None], rough=np.clip(.34 + .1 * f, 0, 1), normal=normals(-step(.55, .8, f), .5))
    obs = clay_pot(.13, .2, saucer=True) + soil_top(.117, .182, seed=6)
    tr = bez((0, 0, .17), (.015, 0, .30), (-.012, .01, .40), (0, 0, .56))
    bh = [(bez(tuple(tr(t)), tuple(tr(t) + Vector((x * .5, y * .5, .03))), tuple(tr(t) + Vector((x, y, .09)))), .006, .003) for t, x, y in ((.7, .12, .03), (.75, -.11, .06), (.8, .0, -.12), (.85, .05, .11), (.82, -.07, -.09))]
    pads = [((0, 0, .60), (.165, .165, .150), 820, .050), ((0, 0, .60), (.11, .11, .10), 260, .046)]
    obs += tree((tr, lambda t: .013 - .006 * t), bh, bark, Cards(), pads, leaf, 5)
    rg = R(9)
    fr = []
    for i in range(13):
        a, z = i * 2.39996, -.75 + 1.4 * i / 12
        q = math.sqrt(1 - min(.98, z * z))
        p = Vector((0, 0, .59)) + Vector((q * math.cos(a) * .158, q * math.sin(a) * .158, z * .142))
        s = .027 * rg.uniform(.85, 1.1)
        o = lathe(f'fruit{i}', [(s * math.sin(t * math.pi) + 1e-5, -s * .95 * math.cos(t * math.pi)) for t in [j / 16 for j in range(17)]], peel, 28, 0)
        o.data.transform(Matrix.Translation(p) @ Euler(tuple(rg.uniform(-.5, .5, 3))).to_matrix().to_4x4())
        fr.append(o)
    obs.append(join('fruit', fr))
    return obs, dict(reach=.12)


def terracotta():
    a = clay_pot(.155, .27, m_clay(big_pot=True), saucer=True)
    b = clay_pot(.092, .155, m_clay(), name='small')
    for o in b:
        o.location = (.225, -.045, 0)
    c = clay_pot(.062, .102, m_clay(), name='tiny')
    for o in c:
        o.location, o.rotation_euler = (.075, -.165, .0695), (math.radians(86), 0, math.radians(34))
    tone = {o.name: t for part, t in ((b, (1.12, 1.16, 1.18)), (c, (.86, .82, .8))) for o in part}
    return a + b + c, dict(reach=.3, tints=tone)


def ceramic():
    g1 = m_glaze('glaze_blue', '#33566b', '#cbb79b', .40, .10)
    g2 = m_glaze('glaze_cream', '#ece6d6', '#b68a62', .24, .05)
    big = lathe('big', [(0, .006), (.085, .006), (.090, 0), (.105, 0), (.112, .010), (.165, .085), (.178, .160), (.160, .235), (.150, .262), (.154, .276), (.148, .282), (.140, .276), (.142, .250), (.165, .160), (.10, .03), (0, .02)], g1, 176, .004,
                shape=lambda a, r, z: r * (1 + .010 * abs(math.sin(a * 22)) * (1 if .02 < z < .25 else 0)))
    small = lathe('small', [(0, .004), (.060, .004), (.064, 0), (.074, 0), (.080, .008), (.100, .060), (.104, .130), (.101, .140), (.096, .142), (.091, .136), (.090, .07), (.06, .02), (0, .016)], g2, 112, .003)
    small.location = (.235, -.10, 0)
    m = scan_material('calathea_orbifolia_01', 1024)
    s = soil_top(.089, .122, .006, 3, 12)
    for o in s:
        o.location = (.235, -.10, 0)
    return [big, small] + s + scan('calathea_orbifolia_01', 'calathea_orbifolia_01_d', .95, (.235, -.10, .118), 1.1, mat=m), dict(reach=.3)


def nursery():
    """Nursery pots: a stack, and one standing alone."""
    out = []
    cols = [m_plastic('sage', '#5f7f68'), m_plastic('clayplastic', '#b9684a'), m_plastic('charcoal', '#2c302d')]

    def pot(nm, m, z=0.0, k=1.0):
        pts = [(0, .010), (.074, .010), (.078, 0), (.086, 0), (.090, .008), (.117, .165), (.119, .168), (.130, .168), (.133, .171), (.133, .190), (.130, .194), (.121, .194), (.118, .190), (.114, .165), (.086, .014), (0, .014)]
        return lathe(nm, [(a * k, b * k + z) for a, b in pts], m, 160, .0022, shape=lambda a, r, zz: r * (1 + (.012 * max(0, math.cos(a * 20)) ** 3 if .02 * k < zz - z < .155 * k else 0)))
    for i in range(3):
        out.append(pot(f'stack{i}', cols[(2, 0, 1)[i]], i * .042))
    o = pot('single', cols[0], 0, .74)
    o.location = (.235, -.07, 0)
    out.append(o)
    s = soil_top(.084, .125, .006, 3, 20)
    for x in s:
        x.location = o.location
    m = m_leaf('seedling', '#3b7a35', '#7cb552', '#c5dd93', 6, gloss=.4, h=256, w=128)
    st = material('leaf_stalk', color='#86a862', rough=.5)
    out += s
    base = Vector((.235, -.07, .125))
    out.append(tube('stem', bez(base, base + Vector((.004, 0, .03)), base + Vector((0, 0, .075))), .0028, st, 10, 8))
    for i in range(6):
        a = i * 2.39996
        out.append(blade(f'leaf_{i}', m, .085 - .006 * i, .020, base + Vector((0, 0, .035 + .009 * i)), a - math.pi / 2, 1.2 - .13 * i, cup=.3, thick=.03, nu=10, nv=14, profile=lambda t: math.sin(math.pi * (.05 + .95 * t) ** .8) ** .85))
    return out, dict(reach=.22)


def coir():
    m = m_coir()

    def pot(nm, k, loc):
        o = lathe(nm, [(0, .004), (.072, .004), (.082, 0), (.090, .008), (.122, .170), (.125, .178), (.118, .184), (.108, .178), (.080, .02), (0, .014)], m, 96, .006, reps=(3, 1.6), shape=lambda a, r, z: r * (1 + .012 * math.sin(a * 5 + z * 40) + .008 * math.sin(a * 17 + z * 90)))
        o.scale, o.location = (k, k, k), loc
        return o
    a, b = pot('a', 1.15, (0, 0, 0)), pot('b', .78, (.215, -.08, 0))
    s = soil_top(.122, .192, .008, 2)
    out = [a, b] + s
    out += scan('fern_02', 'fern_02_d', .62, (0, 0, .185), .4, mat=scan_material('fern_02', 1536, val=1.1))
    out += scan('fern_02', 'fern_02_a', .48, (0, .01, .185), 2.4, mat=scan_material('fern_02'))
    return out, dict(reach=.25)


def watering_can():
    br = m_brass()
    r, H = .105, .175
    body = lathe('body', [(0, .004), (r * .93, .004), (r * .95, 0), (r * 1.03, 0), (r * 1.05, .004), (r * 1.05, .010), (r * 1.01, .014), (r * .97, H * .5), (r * .93, H - .006), (r * .965, H - .002), (r * .965, H + .004), (r * .93, H + .008),
                          (r * .86, H + .020), (r * .60, H + .038), (r * .52, H + .042), (r * .50, H + .052), (r * .52, H + .056), (r * .48, H + .058), (r * .45, H + .050), (r * .44, H + .030), (r * .7, H - .02), (0, H - .03)], br, 128, .0022, reps=(1, 1))
    rings = [lathe(f'ring{i}', [(r * k, z), (r * k + .003, z + .0022), (r * k, z + .0044)], br, 96, .001) for i, (k, z) in enumerate(((1.005, .030), (.955, H - .030)))]
    sp = bez((r * .86, 0, .030), (.175, 0, .050), (.225, 0, .150), (.318, 0, .268))
    spout = tube('spout', sp, lambda t: .0195 - .0105 * t + .004 * math.exp(-((t - .02) / .04) ** 2), br, 48, 24)
    collar = lathe('collar', [(.016, 0), (.026, 0), (.027, .003), (.020, .010), (.018, .010)], br, 40, .001)
    collar.location, collar.rotation_euler = (r * .955, 0, .0355), (0, math.radians(82), 0)
    d = (sp(1) - sp(.97)).normalized()
    S = 512
    v, u = grid(S, S)
    x, y = (u - .5) * 2, (v - .5) * 2
    holes = np.zeros((S, S), np.float32)
    for ring in range(1, 7):
        for k in range(ring * 6):
            a = TAU * k / (ring * 6)
            q = ring * .142
            holes = np.maximum(holes, step(.030, .020, np.hypot(x - q * math.cos(a), y - q * math.sin(a))))
    face = material('rose', mix(np.ones((S, S, 3), np.float32) * hexc('#d6ab61'), hexc('#1c1209'), holes), rough=(.24 + .6 * holes).astype(np.float32), metal=1.0, normal=normals(blur(-holes), .5))
    rose = lathe('rose', [(.0085, -.012), (.0105, -.010), (.0105, 0), (.012, .004), (.034, .034), (.0365, .036), (.0365, .041), (.0345, .043)], br, 64, .0012)
    cap = sheet('cap', lambda u, v: (v * .0345 * math.cos(u * TAU), v * .0345 * math.sin(u * TAU), .043 + .0055 * (1 - v * v)), 48, 8, face, wrap=True, uv=lambda u, v: (.5 + .5 * v * math.cos(u * TAU), .5 + .5 * v * math.sin(u * TAU)))
    for o in (rose, cap):
        o.location, o.rotation_euler = sp(1) - d * .002, d.to_track_quat('Z', 'Y').to_euler()
    brace = tube('brace', bez((r * .55, 0, H + .038), (.15, 0, H + .055), tuple(sp(.80))), .0032, br, 20, 10)
    back = tube('back', bez((-r * .90, 0, .040), (-.215, 0, .035), (-.215, 0, .205), (-r * .82, 0, H + .006)), .0085, br, 40, 14, flat=.55)
    top = tube('top', bez((-.060, 0, H + .026), (-.085, 0, H + .155), (.070, 0, H + .165), (.062, 0, H + .026)), .0078, br, 44, 14, flat=.6)
    riv = [lathe(f'rivet{i}', [(0, .003), (.004, .0025), (.0055, 0)], br, 16, 0) for i in range(4)]
    for o, (p, e) in zip(riv, (((-r * 1.0, 0, .046), (0, -math.pi / 2, 0)), ((-r * .95, 0, H - .012), (0, -math.pi / 2, 0)), ((.067, .0, H + .026), (0, .5, 0)), ((-.066, 0, H + .026), (0, -.5, 0)))):
        o.location, o.rotation_euler = p, e
    return [body, spout, collar, rose, cap, brace, back, top] + rings + riv, dict(reach=.12, floor=.3)


def sprayer():
    """Pest control: an amber bottle of neem oil with a brass mister."""
    br = m_brass()
    amber = material('glass_amber', color='#6b3208', rough=.05)
    paper = read(os.path.join(ROOT, '3d', 'textures', 'label.png'))[..., :3]
    pm = material('label', paper, rough=.85, normal=normals(fbm(*paper.shape[:2], 60, 60, 3, 3), .15))
    r = .062
    b = lathe('glass_bottle', [(0, .004), (r * .82, .002), (r, .012), (r, .150), (r * .9, .172), (r * .42, .200), (r * .40, .222)], amber, 96, .006)
    oil = lathe('oil', [(0, .008), (r * .88, .010), (r * .95, .020), (r * .95, .132), (0, .132)], material('oil', color='#4a2204', rough=.2), 64, .004)
    lab = sheet('label', lambda u, v: ((r + .0006) * math.cos((u - .5) * 2.45 - math.pi / 2), (r + .0006) * math.sin((u - .5) * 2.45 - math.pi / 2), .034 + v * .096), 48, 2, pm)
    neck = lathe('neck', [(r * .40, .205), (r * .50, .206), (r * .52, .210), (r * .52, .232), (r * .48, .236), (r * .26, .240), (r * .24, .262), (0, .262)], br, 64, .0016, shape=lambda a, q, z: q * (1 + (.02 * math.cos(a * 36) if .21 < z < .232 else 0)))
    head = box('head', (.066, .028, .026), br, (.006, 0, .272), bevel=.008, seg=5)
    noz = lathe('nozzle', [(0, 0), (.0085, 0), (.0095, .002), (.0095, .016), (.007, .020), (.003, .020), (.0025, .016), (0, .016)], br, 40, .001)
    noz.location, noz.rotation_euler = (.037, 0, .274), (0, math.pi / 2, 0)
    trig = tube('trigger', bez((.028, 0, .262), (.052, 0, .248), (.040, 0, .212)), lambda t: .0058 - .0015 * t, br, 20, 12, flat=.6)
    dip = tube('dip', bez((0, 0, .21), (.002, 0, .12), (.010, 0, .02)), .0025, material('tube', color='#d9d4c4', rough=.4), 12, 8)
    return [oil, dip, lab, neck, head, noz, trig, b], dict(reach=.08, floor=.35)


def tools():
    """A hand trowel and fork standing in a clay pot."""
    st, wd = m_steel(), m_wood()
    obs = clay_pot(.10, .165) + soil_top(.088, .120, .004, 2, 14)

    def handle(nm):
        return [lathe(nm, [(0, 0), (.010, 0), (.0125, .004), (.0145, .03), (.0165, .075), (.0150, .112), (.0125, .128), (.0105, .132), (0, .132)], wd, 40, .003, reps=(1, 1)),
                lathe(nm + '_f', [(.0112, .128), (.0128, .129), (.0128, .152), (.0090, .158), (0, .158)], m_brass(), 32, .001),
                tube(nm + '_t', bez((0, 0, .150), (0, 0, .185), (0, .020, .198), (0, .012, .232)), .0052, st, 20, 12)]

    def put(parts, loc, rot):
        M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()
        for o in parts:
            o.matrix_world = M @ o.matrix_world
        return parts
    tr = handle('trowel')

    def scoop(u, v):
        w = .036 * min(1, (v * 5 + .25)) * (1 - max(0, (v - .55) / .45) ** 2.2) ** .5 if v < 1 else 0.0005
        a = (u - .5) * 2
        return (a * w, .012 - .020 * a * a * (w / .036) + .010 * v, .222 + .150 * v)
    s = sheet('scoop', scoop, 18, 28, st)
    so = s.modifiers.new('s', 'SOLIDIFY')
    so.thickness = .0018
    bpy.context.view_layer.update()
    bpy.context.view_layer.objects.active = s
    bpy.ops.object.modifier_apply(modifier='s')
    put(tr + [s], (-.030, .012, .085), (.10, -.20, .5))
    fk = handle('fork')
    bar = tube('bar', bez((-.030, .012, .240), (0, .008, .226), (.030, .012, .240)), .0048, st, 16, 10)
    tines = [tube(f'tine{i}', bez((x, .012, .238), (x * 1.05, .022, .290), (x * .92, .004, .355)), lambda t: .0044 * (1 - t) ** .5 + .0006, st, 18, 10, flat=.8) for i, x in enumerate((-.030, 0, .030))]
    put(fk + [bar] + tines, (.038, -.012, .080), (-.14, .17, -.35))
    return obs + tr + [s] + fk + [bar] + tines, dict(reach=.12, floor=.25)


def sack():
    """Potting mix: an open jute sack, heaped, with a trowel in it."""
    ju = m_weave('burlap', '#7d5d36', '#cfa871', 84, 64)
    H = .235
    prof = [(0, .004), (.085, 0), (.122, .010), (.142, .05), (.147, .11), (.134, .17), (.122, .205), (.128, .222), (.146, .230), (.153, .216), (.150, .198), (.140, .192)]

    def shp(a, r, z):
        fold = math.sin(a * 7 + 1.3 * math.sin(a * 3)) * .055 + math.sin(a * 13 + 2) * .022
        k = max(0, (z - .10) / .13)
        low = max(0, 1 - z / .06)
        return r * (1 + fold * (k * .9 + low * .35) + .03 * math.sin(a * 2 + 1))
    b = lathe('sack', prof, ju, 180, .010, reps=(3.2, 1.3), shape=shp)
    from mathutils import noise

    def heap(u, v):
        a, q = u * TAU, v * .128
        x, y = q * math.cos(a), q * math.sin(a)
        return (x, y, .186 + .058 * math.cos(v * math.pi / 2) ** 1.3 + noise.noise(Vector((x * 60, y * 60, 1))) * .006 + noise.noise(Vector((x * 170, y * 170, 5))) * .004)
    h = sheet('heap', heap, 84, 30, m_soil(), wrap=True, uv=lambda u, v: (.5 + v * .7 * math.cos(u * TAU), .5 + v * .7 * math.sin(u * TAU)))
    obs = [b, h]
    t = tools()[0]
    keep = [o for o in t if o.name.startswith('trowel') or o.name == 'scoop']
    for o in t:
        if o not in keep:
            bpy.data.objects.remove(o)
    bpy.context.view_layer.update()
    M = Matrix.Translation((.045, -.02, .47)) @ Euler((math.pi + .30, .42, 0)).to_matrix().to_4x4() @ Matrix.Translation((.03, -.012, -.085))
    for o in keep:
        o.matrix_world = M @ o.matrix_world
    tw = m_weave('jute', '#8f6a3c', '#d8b57e', 20, 8)
    st = scan('weed_plant_02', 'weed_plant_02_c_LOD1', .8, (-.055, .02, .222), .3, mat=scan_material('weed_plant_02', 1024, val=1.15))
    return obs + keep + st, dict(reach=.2, floor=.2)


def stand():
    wd = m_wood('ash', '#b98a57', '#e0bd8d')
    obs = []
    rr, top = .115, .215
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        obs.append(tube(f'leg{i}', bez((rr * 1.16 * math.cos(a), rr * 1.16 * math.sin(a), 0), (rr * 1.10 * math.cos(a), rr * 1.10 * math.sin(a), .16), (rr * 1.06 * math.cos(a), rr * 1.06 * math.sin(a), .315)), lambda t: .0085 + .003 * t, wd, 16, 18, reps=(1, 2)))
    for i in range(2):
        obs.append(box(f'bar{i}', (rr * 2.1, .020, .022), wd, (0, 0, .17 + i * .0005), (0, 0, math.pi / 4 + i * math.pi / 2), .004))
    g = m_glaze('glaze_moss', '#e6dfcc', '#8d9b78', .46, .02)
    pot = lathe('pot', [(0, .184), (.085, .184), (.096, .190), (.104, .21), (.108, .33), (.106, .338), (.100, .338), (.097, .332), (.094, .21), (0, .20)], g, 112, .004)
    obs += [pot] + soil_top(.095, .318, .006, 4)
    m = scan_material('anthurium_botany_01', 1536, val=1.08)
    obs += scan('anthurium_botany_01', 'anthurium_botany_04_d', 1.15, (0, 0, .315), .9, mat=m)
    obs += scan('anthurium_botany_01', 'anthurium_botany_05_e', 1.05, (.01, .01, .315), 3.6, mat=m)
    return obs, dict(reach=.25)


def seed_packet():
    obs = []
    H_, W_ = 1456, 1024
    cr = fbm(H_, W_, 5, 4, 8, 4)
    v, u = grid(H_, W_)
    crimp = (.5 + .5 * np.sin(v * TAU * 120)) * step(.945, .95, v)
    nm = normals(blur((1 - np.abs(cr * 2 - 1)) * .8 + crimp * .25 + fbm(H_, W_, 200, 150, 9, 2) * .06, 2), 1.0)

    def packet(i, loc, rot):
        m = material(f'packet{i}', read(os.path.join(ROOT, '3d', 'textures', f'packet{i}.png'))[..., :3], rough=.72, normal=nm)
        w, h = .155, .220
        out = []
        for side in (1, -1):
            def f(u, v, side=side):
                x, z = (u - .5) * w, v * h
                puff = (math.sin(u * math.pi) ** .6 * math.sin(min(1, v / .94) * math.pi) ** .5 if v < .94 else 0) * .0135
                puff += .0012 * math.sin(u * 9 + v * 13) * math.sin(u * math.pi) * (v < .94)
                return (x, -side * (puff + .0004), z)
            o = sheet(f'pack{i}{side}', f, 26, 36, m if side == 1 else material('kraft', mix(hexc('#c9ae84'), hexc('#dcc6a0'), fbm(512, 512, 60, 60, 2, 3)), rough=.9, normal=normals(fbm(512, 512, 8, 8, 2, 4), .6)), uv=lambda u, v, side=side: (u if side == 1 else 1 - u, v))
            if side == -1:
                o.data.flip_normals()
            o.location, o.rotation_euler = loc, rot
            out.append(o)
        return out
    obs += packet(1, (-.035, -.030, 0), (math.radians(-9), 0, math.radians(8)))
    obs += packet(2, (.060, .035, 0), (math.radians(-7), math.radians(3), math.radians(-13)))
    rg = R(3)
    s = material('seed', mix(hexc('#3a2a1c'), hexc('#8a6a45'), fbm(128, 256, 4, 20, 1, 3)), rough=.45)
    sd = []
    for i in range(34):
        k = rg.uniform(.0032, .0048)
        o = lathe(f's{i}', [(k * math.sin(t * math.pi) + 1e-5, -k * 1.5 * math.cos(t * math.pi)) for t in [j / 8 for j in range(9)]], s, 12, 0)
        a, q = rg.uniform(0, TAU), abs(rg.normal(0, .045))
        o.data.transform(Matrix.Translation((.085 + q * math.cos(a), -.105 + q * math.sin(a) * .6, k * .8)) @ Euler((math.pi / 2 + rg.uniform(-.2, .2), 0, rg.uniform(0, TAU))).to_matrix().to_4x4())
        sd.append(o)
    obs.append(join('seeds', sd))
    return obs, dict(reach=.12, floor=.3)


def bulbs():
    h, w = 1024, 1024
    v, u = grid(h, w)
    f = fbm(h, w, 2, 120, 1, 3)
    c = mix(hexc('#8a4f2a'), hexc('#c98a52'), fbm(h, w, 3, 10, 2) * .7 + f * .4)
    c = mix(c, hexc('#e8d7b4'), step(.56, .64, fbm(h, w, 2, 5, 3, 5)) * step(.15, .4, v) * .85)
    c = mix(c, hexc('#4c2d18'), step(.12, .02, v) * .8) * (1 - .25 * step(.6, .8, f))[..., None]
    m = material('tunic', c, rough=np.clip(.38 + .3 * f, 0, 1)[::2, ::2], normal=normals(f, .7))
    sh = m_leaf('shoot', '#6f9a45', '#b5cf7a', '#dbe8b0', 1, gloss=.5, quilt=0, h=256, w=128)
    root = material('root', color='#d8c7a0', rough=.8)
    obs, rg = [], R(4)
    for i, (x, y, k, lean, yaw) in enumerate(((0, .02, 1.25, 0, 0), (.175, -.03, 1.0, .10, .6), (-.155, -.055, .9, -.12, 2), (.055, -.150, .78, .22, 4))):
        p = [(0, .004), (.030, 0), (.058, .012), (.075, .042), (.072, .075), (.050, .110), (.024, .138), (.012, .165), (.005, .180), (0, .181)]
        M = Matrix.Translation((x, y, .012 * k)) @ Euler((lean, lean * .6, yaw)).to_matrix().to_4x4() @ Matrix.Scale(k, 4)
        b = lathe(f'bulb{i}', p, m, 96, .012, shape=lambda a, r, z, i=i: r * (1 + .025 * math.sin(a * 3 + i) + .012 * math.sin(a * 11 + z * 30)))
        b.data.transform(M)
        obs.append(b)
        for j in range(3 if i < 2 else 2):
            s = blade(f'leaf_{i}{j}', sh, (.15 - .03 * j) * (1 if i == 0 else .6), .012, (0, 0, .150), j * 2.2, .14, cup=.9, thick=.12, nu=12, nv=18, profile=lambda t: (1 - t ** 2.4) ** .8)
            s.data.transform(M @ Matrix.Translation(s.location) @ Euler(s.rotation_euler).to_matrix().to_4x4())
            s.location, s.rotation_euler = (0, 0, 0), (0, 0, 0)
            obs.append(s)
        rs = [tube(f'r{i}{j}', bez((.02 * math.cos(a), .02 * math.sin(a), .006), (.04 * math.cos(a), .04 * math.sin(a), -.006), (.058 * math.cos(a + .3), .058 * math.sin(a + .3), -.008)), .0011, root, 8, 5) for j, a in enumerate(rg.uniform(0, TAU, 16))]
        r = join(f'roots{i}', rs)
        r.data.transform(M)
        obs.append(r)
    return obs, dict(reach=.16)


def microgreens():
    wd = m_wood('crate', '#a9784a', '#d9b384')
    W, D, H = .34, .20, .075
    obs = [box('front', (W, .012, H), wd, (0, -D / 2, H / 2), bevel=.002), box('back', (W, .012, H), wd, (0, D / 2, H / 2), bevel=.002),
           box('l', (.012, D - .013, H), wd, (-W / 2 + .006, 0, H / 2), bevel=.002), box('r', (.012, D - .013, H), wd, (W / 2 - .006, 0, H / 2), bevel=.002), box('floor', (W - .02, D - .02, .008), wd, (0, 0, .008), bevel=.001)]
    s = sheet('soil', lambda u, v: ((u - .5) * (W - .022), (v - .5) * (D - .012), .058 + .003 * math.sin(u * 40) * math.cos(v * 31)), 36, 22, m_soil(), uv=lambda u, v: (u * 1.6, v))
    obs.append(s)
    leaf = m_leaf('sprout', '#4f9440', '#93c85f', '#d7eba6', 3, gloss=.42, h=256, w=128)
    purple = m_leaf('sprout2', '#5a3a5c', '#7f9a52', '#c996b4', 3, gloss=.42, h=256, w=128)
    stem = material('leaf_stem', color='#cfe0a8', rough=.5)
    stem2 = material('leaf_stem2', color='#c88bab', rough=.5)
    rg = R(8)
    A, B, SA, SB = Cards(), Cards(), Cards(), Cards()
    for i in range(760):
        x, y = rg.uniform(-.5, .5) * (W - .035), rg.uniform(-.5, .5) * (D - .03)
        two = x > .055 + .012 * math.sin(y * 60)
        hh = rg.uniform(.055, .10) * (1.0 if not two else .85)
        lean = Vector((x * .35 + rg.normal(0, .014), y * .45 + rg.normal(0, .014), 0))
        p, q = Vector((x, y, .058)), Vector((x, y, .058 + hh)) + lean * .5
        sd = Vector((1, 0, 0)) * .0013
        sf = Vector((0, 1, 0)) * .0013
        (SB if two else SA).add([p - sd, p + sd, q + sd * .7, q - sd * .7, p - sf, p + sf, q + sf * .7, q - sf * .7], [(0, 1, 2, 3), (4, 5, 6, 7)], [(0, 0)] * 8, Vector((0, -.5, .6)).normalized())
        a = rg.uniform(0, TAU)
        for s2 in (0, math.pi):
            d = Vector((math.cos(a + s2), math.sin(a + s2), rg.uniform(.25, .7)))
            L = rg.uniform(.017, .026)
            (B if two else A).leaf(q, d, (0, 0, 1), L, L * .78, rg.uniform(.2, .6), soft=(x * 1.5, y * 2, 1))
    return obs + [A.build('greens', leaf), B.build('purples', purple), SA.build('stems', stem), SB.build('stems2', stem2)], dict(reach=.09, floor=.14)


def brushes():
    """Accessories: bamboo toothbrushes in a stoneware cup, with a neem comb."""
    g = m_glaze('glaze_cup', '#e9e2d2', '#a87f5c', .30, .03)
    bam, neem = m_wood('bamboo', '#c79a5f', '#ebcf9c'), m_wood('neem', '#7c4d2c', '#b57d4c')
    obs = [lathe('cup', [(0, .004), (.044, .004), (.048, 0), (.054, 0), (.058, .006), (.061, .060), (.059, .112), (.056, .116), (.052, .112), (.053, .06), (.046, .014), (0, .012)], g, 112, .003)]
    bris = [material('bristle1', color='#efe9db', rough=.9), material('bristle2', color='#4e7358', rough=.9), material('bristle3', color='#b9603f', rough=.9)]
    for i, (a, lean) in enumerate(((.4, .17), (2.3, .19), (4.4, .15))):
        def f(u, v):
            t, b = v, u * TAU
            w = .0068 - .0026 * math.exp(-((t - .70) / .07) ** 2) + .0008 * (t > .78)
            e = min(1, t / .025, (1 - t) / .025) ** .5 if 0 < t < 1 else 0
            return (math.cos(b) * w * e, math.sin(b) * .0036 * e, t * .185)
        o = sheet(f'brush{i}', f, 16, 60, bam, wrap=True, uv=lambda u, v: (u * .4, v * 1.5))
        c, rg = Cards(), R(i)
        for r in range(9):
            for k in range(4):
                p = Vector(((k - 1.5) * .0030, .0030, .150 + r * .0036))
                for q in range(9):
                    b = q * .7
                    s = p + Vector((math.cos(b), 0, math.sin(b))) * .0009
                    e = s + Vector((rg.normal(0, .0003), .0105, rg.normal(0, .0003)))
                    x = Vector((.00022, 0, 0))
                    z = Vector((0, 0, .00022))
                    c.add([s - x - z, s + x - z, e + x + z, e - x + z], [(0, 1, 2, 3)], [(0, 0)] * 4, Vector((math.cos(b), .6, math.sin(b))).normalized())
        t = c.build(f'tuft{i}', bris[i])
        M = Matrix.Translation((.018 * math.cos(a), .018 * math.sin(a), .016)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(lean, 4, 'Y') @ Matrix.Rotation(1.2 + i, 4, 'Z')
        for x in (o, t):
            x.data.transform(M)
            obs.append(x)
    comb = [box('spine', (.150, .0075, .026), neem, (0, 0, .048), bevel=.0035, seg=4)]
    for i in range(27):
        x = -.066 + i * .0051
        comb.append(tube(f'tooth{i}', bez((x, 0, .040), (x, 0, .02), (x, 0, 0)), lambda t: .0019 - .0008 * t, neem, 6, 8))
    cb = join('comb', comb)
    cb.data.transform(cb.matrix_world)
    cb.matrix_world = Matrix.Identity(4)
    cb.data.transform(Matrix.Translation((.035, -.088, .004)) @ Matrix.Rotation(.25, 4, 'Z') @ Matrix.Rotation(math.radians(-82), 4, 'X') @ Matrix.Translation((0, 0, -.03)))
    low = min(v.co.z for v in cb.data.vertices)
    cb.data.transform(Matrix.Translation((0, 0, .0005 - low)))
    soap = box('soap', (.078, .052, .028), material('soap', mix(hexc('#93a97f'), hexc('#c4cfa9'), fbm(256, 256, 5, 5, 2, 5)), rough=.55, normal=normals(fbm(256, 256, 8, 8, 4, 4), .25)), (.118, .010, .015), (0, 0, .5), .010, 5)
    return obs + [cb, soap], dict(reach=.1, floor=.28)


def echeveria():
    """Three rosettes in a low glazed bowl."""
    g = m_glaze('glaze_sand', '#e7dcc6', '#a4714b', .42, .03)
    obs = [lathe('bowl', [(0, .006), (.085, .006), (.09, 0), (.105, 0), (.112, .008), (.160, .060), (.172, .105), (.171, .114), (.164, .116), (.158, .108), (.145, .06), (0, .05)], g, 112, .004)]
    obs += soil_top(.157, .098, .012, 5, 70)

    def skin(name, base, light, tip):
        h, w = 512, 256
        v, u = grid(h, w)
        n, f = fbm(h, w, 4, 3, 1), fbm(h, w, 70, 40, 2, 2)
        x = np.abs(u - .5) * 2
        c = mix(hexc(base), hexc(light), n * .6 + v * .3) * (.95 + .08 * f)[..., None]
        return material(name, mix(c, hexc(tip), np.maximum(step(.80, 1.0, v), step(.88, 1, x) * step(.3, .8, v)) * .8), rough=np.clip(.52 + .12 * f, 0, 1), normal=normals(f, .12))
    sk = [skin('leaf_e1', '#6f9a86', '#b8d2bd', '#c8607a'), skin('leaf_e2', '#7f7fa0', '#c3b7cc', '#b04a6a'), skin('leaf_e3', '#5f8a52', '#a9c784', '#b8573a')]
    for q, (x, y, k, n, lean) in enumerate(((-.030, -.012, 1.0, 46, 0), (.088, .034, .66, 34, .25), (.070, -.078, .52, 30, .35))):
        M = Matrix.Translation((x, y, .106)) @ Euler((-y * 3 * lean, x * 3 * lean, 0)).to_matrix().to_4x4() @ Matrix.Scale(k, 4)
        for i in range(n):
            t = i / (n - 1)
            a = i * 2.39996
            o = blade(f'leaf_{q}{i:02d}', sk[q], .112 * (1 - .72 * t), .026 * (1 - .5 * t), (.010 * (1 - t) * math.cos(a), .010 * (1 - t) * math.sin(a), .010 + .034 * t), a - math.pi / 2, 1.42 - 1.15 * t, cup=.30, thick=.26, nu=14, nv=14, bend=-.45,
                      profile=lambda s: (.42 + 1.0 * s ** .8) * max(0, 1 - s ** 5) ** .6 * .80)
            o.data.transform(M @ Matrix.Translation(o.location) @ Euler(o.rotation_euler).to_matrix().to_4x4())
            o.location, o.rotation_euler = (0, 0, 0), (0, 0, 0)
            obs.append(o)
    # one draw call each: these are stiff plants, they do not sway
    leaves = [[o for o in obs if o.name.startswith(f'leaf_{q}')] for q in range(3)]
    for q in range(3):
        join(f'rosette{q}', leaves[q])
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    return obs, dict(reach=.12, floor=.22)


def trailing():
    """A pothos on a tall stand, its vines hanging past the pot."""
    wd = m_wood('ash', '#b98a57', '#e0bd8d')
    obs, zt = [], .46
    for i in range(3):
        a = math.pi / 2 + i * TAU / 3
        obs.append(tube(f'leg{i}', bez((.150 * math.cos(a), .150 * math.sin(a), 0), (.105 * math.cos(a), .105 * math.sin(a), .24), (.085 * math.cos(a), .085 * math.sin(a), zt)), lambda t: .0085 + .002 * t, wd, 16, 16, reps=(1, 2)))
    obs.append(lathe('seat', [(0, zt - .006), (.112, zt - .006), (.118, zt), (.118, zt + .012), (.112, zt + .018), (0, zt + .018)], wd, 80, .003))
    g = m_glaze('glaze_moss', '#e6dfcc', '#8d9b78', .46, .02)
    obs.append(lathe('pot', [(0, zt + .018), (.080, zt + .018), (.092, zt + .026), (.108, zt + .15), (.106, zt + .160), (.099, zt + .160), (.096, zt + .15), (.08, zt + .03), (0, zt + .03)], g, 112, .004))
    obs += soil_top(.096, zt + .142, .012, 4, 10)
    h, w = 1024, 1024
    v, u = grid(h, w)
    ax = np.abs(u - .5) * 2
    c, r, n = leaf_px('#2f6e34', '#69a848', '#b9d58a', 6, gloss=.28, seed=4, h=h, w=w)
    marble = step(.60, .66, fbm(h, w, 3, 10, 9, 5)) * .75
    c = mix(c, hexc('#e6e2a0'), marble)
    t = np.clip((v - .01) / .98, 0, 1)
    d = .97 * np.sin(math.pi * t ** .60) ** .75 - ax
    d = np.minimum(d, ((ax / .16) ** 2 + (v / .13) ** 2 - 1) * .08)
    m = material('leaf_pothos', np.concatenate([c, step(-.004, .004, d)[..., None]], -1), rough=r, normal=n, alpha=True)
    st = material('leaf_stalk', color='#7f9a4a', rough=.5)
    rg, top = R(11), zt + .165

    def leaf(name, p, yaw, size, hang):
        def f(u, v):
            s, L = u - .5, v
            y = size * math.sin(hang * L) / hang
            z = -size * (1 - math.cos(hang * L)) / hang + size * abs(s) ** 1.4 * .5
            return (s * size * .86, y, z)
        o = sheet(name, f, 10, 12, m)
        o.location, o.rotation_euler = p, (0, 0, yaw - math.pi / 2)
        return o
    k = 0
    for i in range(15):
        a = i * 2.39996 + rg.uniform(-.2, .2)
        out = Vector((math.cos(a), math.sin(a), 0))
        drop = (.12, .26, .40, .20, .33)[i % 5] * rg.uniform(.85, 1.1)
        cv = bez(out * .05 + Vector((0, 0, zt + .15)), out * .12 + Vector((0, 0, top + .075)), out * rg.uniform(.16, .19) + Vector((0, 0, top - .02)), out * rg.uniform(.135, .18) + Vector((rg.uniform(-.03, .03), rg.uniform(-.03, .03), top - drop)))
        mine = [tube(f'vine{i}', cv, .0021, st, 22, 6)]
        for j in range(int(4 + drop * 17)):
            t = (j + .7) / int(4 + drop * 17)
            side = 1 if j % 2 else -1
            p = cv(min(1, t))
            mine.append(leaf(f'l{k}', p, a + side * rg.uniform(.35, .9), rg.uniform(.062, .085) * (1.1 - .35 * t), rg.uniform(.9, 1.6) + t * .5))
            k += 1
        obs.append(join(f'leaf_vine{i}', mine))                     # one piece: the vine sways whole
    mine = []
    for i in range(13):                                             # the crown
        a = i * 2.39996
        p = Vector((math.cos(a), math.sin(a), 0)) * rg.uniform(.01, .07) + Vector((0, 0, top + rg.uniform(.03, .11)))
        mine.append(tube(f'st{i}', bez((p.x * .3, p.y * .3, zt + .15), (p.x * .5, p.y * .5, p.z), tuple(p)), .0020, st, 10, 6))
        mine.append(leaf(f'l{k}', p, a, rg.uniform(.085, .11), rg.uniform(.7, 1.3)))
        k += 1
    obs.append(join('leaf_crown', mine))
    return obs, dict(reach=.2)


def mosswall():
    """A framed moss panel, leaning."""
    wd = m_wood('walnut', '#4e321f', '#8a5f3d')
    W, H, D = .36, .36, .032
    fr = [box('b', (W, D, .018), wd, (0, 0, .009), bevel=.002), box('t', (W, D, .018), wd, (0, 0, H - .009), bevel=.002), box('l', (.018, D, H - .036), wd, (-W / 2 + .009, 0, H / 2), bevel=.002), box('r', (.018, D, H - .036), wd, (W / 2 - .009, 0, H / 2), bevel=.002)]
    from mathutils import noise
    bump = lambda x, z: -.004 - .030 * max(0, noise.noise(Vector((x * 13 + 4, z * 13, 1.5))) + .25) ** .8
    back = sheet('back', lambda u, v: ((u - .5) * (W - .03), bump((u - .5) * W, v * H) * .9 + .003, .016 + v * (H - .032)), 50, 50, m_mossbed())
    ml = scan_material('moss_01', 512, val=1.12)

    def where(rg):
        x, z = rg.uniform(-.5, .5) * (W - .036), rg.uniform(.018, H - .018)
        return Vector((x, bump(x, z), z))

    def face(p):
        e = .006
        return Vector((-(bump(p.x - e, p.z) - bump(p.x + e, p.z)), -2 * e, -(bump(p.x, p.z - e) - bump(p.x, p.z + e))))
    obs = fr + [back] + moss_patch(ml, where, face, 4200, .80, 3)
    f = scan('fern_02', 'fern_02_d', .24, (.085, -.03, .20), 0, mat=scan_material('fern_02', 1024, val=1.1), split=False, prefix='spray')
    c = scan('calathea_orbifolia_01', 'calathea_orbifolia_01_e', .50, (-.09, -.028, .11), 0, mat=scan_material('calathea_orbifolia_01', 1024), split=False, prefix='spray')
    for o in f + c:
        o.rotation_euler = (math.radians(62), 0, 0)
    obs += f + c
    M = Matrix.Rotation(math.radians(-8), 4, 'X')
    bpy.context.view_layer.update()
    for o in obs:
        o.matrix_world = M @ o.matrix_world
    return obs, dict(reach=.08, floor=.2)


def pebbles():
    """A stoneware bowl of river pebbles, with a few spilled beside it."""
    g = m_glaze('glaze_ink', '#2c4a44', '#7b6450', .34, .03)
    obs = [lathe('bowl', [(0, .006), (.075, .006), (.08, 0), (.094, 0), (.102, .008), (.168, .075), (.182, .112), (.180, .120), (.173, .121), (.166, .112), (.150, .075), (0, .03)], g, 112, .004)]
    cols = ['#efeae0', '#d9d2c4', '#8f8a80', '#b98562', '#5f6a66', '#e7dcc4', '#a9a294', '#7a4f3c']
    ms = []
    for i, c in enumerate(cols):
        a, b = fbm(256, 512, 3, 5, i), fbm(256, 512, 40, 70, i + 9, 3)
        band = step(.60, .66, np.sin((fbm(256, 512, 3, 3, i + 3) + grid(256, 512)[0]) * 24) * .5 + .5) * (i % 3 == 0)
        ms.append(material(f'stone{i}', mix(hexc(c) * .82, np.minimum(hexc(c) * 1.10, 1), a) * (1 - .12 * b)[..., None] * (1 - .14 * band)[..., None], rough=np.clip(.30 + .25 * b, 0, 1), normal=normals(b, .12)))
    rg, piles = R(5), {}

    def stone(p, s):
        i = int(rg.integers(len(cols)))
        o = lathe('p', [(math.sin(t * math.pi) + 1e-5, -math.cos(t * math.pi)) for t in [j / 12 for j in range(13)]], ms[i], 20, 0)
        o.data.transform(Matrix.Translation(p) @ Euler(tuple(rg.uniform(-.45, .45, 2)) + (rg.uniform(0, TAU),)).to_matrix().to_4x4() @ Matrix.Diagonal((s, s * rg.uniform(.65, .9), s * rg.uniform(.42, .6), 1)))
        piles.setdefault(i, []).append(o)
    for layer, (z, r, n) in enumerate(((.085, .135, 26), (.106, .130, 30), (.126, .098, 18), (.146, .055, 8), (.163, .012, 1))):
        for k in range(n):
            a, q = k * 2.39996 + layer, r * math.sqrt((k + .5) / n)
            stone((q * math.cos(a), q * math.sin(a), z + rg.uniform(-.004, .004)), rg.uniform(.019, .027))
    for x, y, s in ((.205, -.075, .026), (.175, -.130, .020), (-.185, -.105, .023), (.235, -.020, .018)):
        stone((x, y, s * .5), s)
    for i, v in piles.items():
        obs.append(join(f'stones{i}', v))
    return obs, dict(reach=.1, floor=.18)


MODELS = {'sansevieria': sansevieria, 'anthurium': anthurium, 'calathea': calathea, 'fern': fern, 'monstera': monstera, 'cactus': cactus, 'aloe': aloe, 'airplant': airplant, 'bonsai': bonsai, 'lotus': lotus,
          'winter': winter, 'citrus': citrus, 'kokedama': kokedama, 'terrarium': terrarium, 'terracotta': terracotta, 'ceramic': ceramic, 'nursery': nursery, 'coir': coir, 'watering-can': watering_can,
          'sprayer': sprayer, 'tools': tools, 'sack': sack, 'stand': stand, 'seed-packet': seed_packet, 'bulbs': bulbs, 'microgreens': microgreens, 'brushes': brushes, 'echeveria': echeveria,
          'trailing': trailing, 'mosswall': mosswall, 'pebbles': pebbles}

if __name__ == '__main__':
    import time, traceback
    want = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for name, fn in MODELS.items():
        if want and name not in want:
            continue
        t = time.time()
        try:
            reset()
            _strands.clear()
            obs, opt = fn()
            shade(obs, **opt)
            export(name, obs)
            print('OK', name, round(time.time() - t), 's', flush=True)
        except Exception:
            print('FAIL', name)
            traceback.print_exc()
