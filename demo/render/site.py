"""Renders the health centre with Blender Cycles (pip install bpy). An illustration, not a survey of the real building.
   python site.py <out dir> hero|top|far [scale] [samples]     x = east, y = north, z = up, metres."""
import sys, math, json, os
import numpy as np, bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as w2c
OUT, WHAT = sys.argv[1], sys.argv[2]; SC = float(sys.argv[3]) if len(sys.argv) > 3 else 1; SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 96
HERE = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(7); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; COL = bpy.context.collection
def mat(name, c, rough=.8, noise=None, metal=0., spec=.3, bump=0., alpha=None):
    """noise = [(scale, colour2, amount), ...] mixes a second colour in by world position."""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; n, l = t.nodes, t.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); L = lambda c: (*[(v / 255) ** 2.2 for v in c], 1)
    b.inputs['Base Color'].default_value = L(c); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec; last = None; geo = n.new('ShaderNodeNewGeometry')
    for sc, c2, am, *st in noise or []:
        mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = st[0] if st else (1, 1, 1); l.new(geo.outputs['Position'], mp.inputs[0]); x = n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = sc; x.inputs['Detail'].default_value = 9; x.inputs['Roughness'].default_value = .62; l.new(mp.outputs[0], x.inputs['Vector'])
        r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .42; r.inputs['From Max'].default_value = .66; r.inputs['To Max'].default_value = am; l.new(x.outputs[0], r.inputs['Value']); k = n.new('ShaderNodeMix'); k.data_type = 'RGBA'; l.new(r.outputs[0], k.inputs[0]); k.inputs[7].default_value = L(c2)
        if last: l.new(last, k.inputs[6])
        else: k.inputs[6].default_value = L(c)
        last = k.outputs[2]
    if last: l.new(last, b.inputs['Base Color'])
    if bump: x = n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = bump; x.inputs['Detail'].default_value = 8; l.new(geo.outputs['Position'], x.inputs['Vector']); u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .5; u.inputs['Distance'].default_value = .08; l.new(x.outputs[0], u.inputs['Height']); l.new(u.outputs[0], b.inputs['Normal'])
    return m
def obj(name, v, f, m):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.materials.append(m); o = bpy.data.objects.new(name, me); COL.objects.link(o); return o
def box(x0, x1, y0, y1, z0, z1, m, bev=.03, rot=0, name='b'):
    cx, cy, cz = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2; a, b, c = (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2
    o = obj(name, [(i * a, j * b, k * c) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m); o.location = (cx, cy, cz); o.rotation_euler[2] = rot
    if bev: k = o.modifiers.new('b', 'BEVEL'); k.width = bev; k.segments = 2
    return o
def cyl(x, y, z0, z1, r, m, v=32): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=z1 - z0, location=(x, y, (z0 + z1) / 2), vertices=v); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_auto_smooth(); return o
wall = mat('wall', (226, 219, 200), .9, [(.35, (206, 196, 172), .55), (1.6, (176, 164, 140), .30, (1, 1, .16))], bump=14)
trim = mat('trim', (244, 243, 238), .75, [(.9, (214, 210, 198), .5)]); blue = mat('blue', (52, 96, 142), .7, [(.8, (72, 112, 150), .5)]); roof = mat('roof', (178, 174, 164), .95, [(.22, (128, 124, 114), .75), (1.7, (200, 196, 186), .5)], bump=6)
glass = mat('glass', (26, 38, 46), .06, spec=.9); frame = mat('frame', (236, 238, 238), .45); dark = mat('dark', (28, 28, 30), .6); steel = mat('steel', (150, 154, 158), .35, metal=.9); tank = mat('tank', (30, 31, 34), .45); pv = mat('pv', (14, 24, 48), .12, spec=.8); white = mat('white', (240, 242, 243), .28, spec=.6); red = mat('red', (176, 34, 38), .4); rubber = mat('rubber', (20, 20, 21), .8)
pave = mat('pave', (190, 182, 166), .95, [(.3, (160, 150, 132), .7), (3., (206, 199, 184), .5)], bump=5); road = mat('road', (92, 90, 88), .92, [(.16, (120, 115, 106), .7), (2., (74, 73, 72), .5)], bump=8)
lawn = mat('lawn', (104, 112, 66), 1, [(.05, (152, 140, 98), .9), (.4, (84, 98, 54), .8), (3., (134, 134, 88), .55)], bump=9); earth = mat('earth', (156, 134, 102), 1, [(.12, (128, 118, 78), .8), (1.5, (176, 154, 120), .5)], bump=5); bark = mat('bark', (92, 74, 56), 1, bump=12)
crops = [mat('c%d' % i, a, 1, [(.05, b, .7), (.9, c, .65)], bump=4) for i, (a, b, c) in enumerate([((116, 126, 74), (140, 142, 92), (92, 108, 58)), ((172, 158, 112), (188, 174, 130), (148, 138, 94)), ((132, 136, 86), (114, 124, 72), (154, 152, 104)), ((150, 130, 102), (134, 116, 90), (164, 146, 118)), ((102, 118, 68), (122, 132, 80), (84, 102, 54))])]
sign = mat('sign', (255, 255, 255), .5); n, l = sign.node_tree.nodes, sign.node_tree.links; im = n.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(HERE, 'sign.png')); l.new(im.outputs[0], next(x for x in n if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
# ground
def quad(x0, x1, y0, y1, z, m): return obj('q', [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], m)
quad(-4000, 4000, -3000, 6000, -.12, crops[2]); xs = np.cumsum([0, 62, 48, 80, 56, 70, 44, 90, 60, 75, 50, 66, 85, 58, 72, 60]) - 500; k = 0
for i in range(len(xs) - 1):
    y = -420 + rng.uniform(-20, 20)
    while y < 900:
        h = rng.uniform(34, 95); quad(xs[i] + .9, xs[i + 1] - .9, y + .9, y + h - .9, -.06, crops[rng.integers(5)]); y += h
quad(-62, 62, -62, 60, -.02, earth); quad(-58, 58, -58, 56, .0, lawn); quad(-1500, 1500, -71, -63.5, .02, road); quad(-3.6, 3.6, -64, -24, .03, road)
for a, b in ((-3.95, -3.6), (3.6, 3.95)): box(a, b, -58, -24, 0, .16, trim, 0)
quad(-26, 25, -24, -9.2, .035, pave); quad(26, 52, -40, -14, .03, pave); quad(20, 27, -23, -15, .032, pave)
# building
def windows(axis, fix, a, b, z0, n, out, w=1.5, h=1.45):
    """n windows between a and b on a wall; out = +-1 outward along the other axis."""
    for c in np.linspace(a, b, n * 2 + 1)[1::2]:
        def P(d0, d1, e0, e1, f0, f1, m, bev=.01):
            lo, hi = sorted((fix + out * d0, fix + out * d1)); box(*((c + e0, c + e1, lo, hi) if axis == 'x' else (lo, hi, c + e0, c + e1)), z0 + f0, z0 + f1, m, bev)
        P(-.02, .025, -w / 2, w / 2, 0, h, glass, 0)
        for e in (-w / 2, 0, w / 2): P(.0, .07, e - .04, e + .04, 0, h, frame, 0)
        P(.0, .07, -w / 2, w / 2, -.05, .05, frame, 0); P(.0, .07, -w / 2, w / 2, h - .05, h + .05, frame, 0); P(-.05, .18, -w / 2 - .12, w / 2 + .12, -.14, -.05, trim); P(-.05, .62, -w / 2 - .3, w / 2 + .3, h + .22, h + .32, trim)
def block(x0, x1, y0, y1, H, fl):
    box(x0, x1, y0, y1, 0, H, wall); box(x0 - .06, x1 + .06, y0 - .06, y1 + .06, 0, .75, blue)
    for z in fl: box(x0 - .1, x1 + .1, y0 - .1, y1 + .1, z, z + .22, trim)
    t = .22
    for a in ((x0, x1, y0, y0 + t), (x0, x1, y1 - t, y1), (x0, x0 + t, y0 + t, y1 - t), (x1 - t, x1, y0 + t, y1 - t)): box(*a, H, H + .95, wall)
    for a in ((x0, x1, y0, y0 + t), (x0, x1, y1 - t, y1), (x0, x0 + t, y0, y1), (x1 - t, x1, y0, y1)): box(a[0] - .07, a[1] + .07, a[2] - .07, a[3] + .07, H + .95, H + 1.05, trim)
    box(x0 + t, x1 - t, y0 + t, y1 - t, H, H + .04, roof, 0)
block(-21, 19, 1.5, 13, 7.2, (3.45, 6.98)); block(-21, -10, -10, 1.5, 7.2, (3.45, 6.98)); block(8, 19, -10, 1.5, 7.2, (3.45, 6.98)); block(-5.6, 3.6, -1.6, 6, 10.4, (3.45, 6.98, 10.18))
for z in (1.25, 4.75):
    windows('x', -10, -21, -10, z, 3, -1); windows('x', -10, 8, 19, z, 3, -1); windows('y', 19, -10, 13, z, 6, 1); windows('y', -21, -10, 13, z, 6, -1); windows('x', 13, -21, 19, z, 10, 1); windows('y', -10, -9.4, -1.6, z, 2, 1); windows('y', 8, -9.4, -1.6, z, 2, -1)
windows('x', 1.5, -10, -5.6, 1.25, 1, -1); windows('x', 1.5, 3.6, 8, 1.25, 1, -1); windows('x', -1.6, -5.6, 3.6, 4.75, 3, -1); windows('x', -1.6, -5.6, 3.6, 7.9, 3, -1, h=1.3)
box(-3.4, 1.4, -1.72, -1.55, 0, 2.9, frame, 0); [box(a, a + 1.08, -1.78, -1.7, .12, 2.75, glass, 0) for a in (-3.28, -2.12, -.96, .2)]
box(-7.2, 5.2, -8.4, -1.6, 3.3, 3.62, trim, .05); [box(a, a + .42, b, b + .42, 0, 3.3, wall) for a in (-6.9, 4.5) for b in (-8.1,)]; [box(a - .06, a + .48, -8.16, -7.62, 0, .7, blue) for a in (-6.9, 4.5)]
o = obj('sign', [(-6.6, -8.46, 3.55), (4.6, -8.46, 3.55), (4.6, -8.46, 5.3), (-6.6, -8.46, 5.3)], [(0, 1, 2, 3)], sign); u = o.data.uv_layers.new(name='u'); u.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); box(-6.68, 4.68, -8.44, -8.3, 3.5, 5.36, frame)
for i in range(3): box(-6 - i * .35, 4 + i * .35, -8.6 - i * .35, -1.6, 0, .36 - i * .12, trim)
box(-1.75, -.25, -1.78, -1.62, 9.55, 10.02, red, 0); box(-1.235, -.765, -1.78, -1.62, 9.04, 10.53, red, 0)
for x, y in ((-18.5, 10.4), (-16.2, 10.4), (15.8, 9.8)): cyl(x, y, 7.25, 7.7, .5, dark); cyl(x, y, 7.7, 9.3, .82, tank); cyl(x, y, 9.3, 9.5, .35, tank)
for i in range(6):
    for j in range(2): o = box(-14.6 + i * 1.75, -13 + i * 1.75, 4 + j * 3.1, 6.6 + j * 3.1, 7.95, 8.0, pv, 0); o.rotation_euler[0] = .38
for i in range(6): [box(-13.9 + i * 1.75, -13.82 + i * 1.75, 6 + j * 3.1, 6.08 + j * 3.1, 7.2, 8.35, steel, 0) for j in range(2)]
for x, y in ((11, 4), (13.4, 4), (10, -5), (-18, -5)): box(x, x + 1.0, y, y + .5, 7.3, 8.1, white)
box(12, 15.2, 7.4, 11, 7.2, 9.7, wall); box(11.8, 15.4, 7.2, 11.2, 9.7, 9.86, trim); cyl(17.6, 12.2, 7.2, 13.2, .05, steel, 12)
box(-46, -33, 22, 34, 0, 3.6, wall); box(-46.4, -32.6, 21.6, 34.4, 3.6, 3.8, roof); windows('x', 22, -46, -33, 1.2, 3, -1); box(30, 40, 24, 34, 0, 3.4, wall); box(29.6, 40.4, 23.6, 34.4, 3.4, 3.6, roof); windows('x', 24, 30, 40, 1.2, 2, -1); box(5, 9.4, -57, -53.6, 0, 3, wall); box(4.6, 9.8, -57.4, -53.2, 3, 3.2, trim)
[box(a, b, -58.2, -58, 0, 1.7, wall) for a, b in ((-58, -4.6), (4.6, 58))]; [box(a, b, -58.3, -57.9, 1.7, 1.82, trim) for a, b in ((-58, -4.6), (4.6, 58))]; [box(a, a + .2, -58, 56, 0, 1.7, wall) for a in (-58.2, 58)]; box(-58, 58, 56, 56.2, 0, 1.7, wall); [box(a, a + .7, -58.5, -57.8, 0, 2.9, blue) for a in (-4.9, 4.2)]
# vehicles
def van(x, y, r, body, amb=False):
    e = bpy.data.objects.new('v', None); COL.objects.link(e); parts = []
    p = [(-2.5, .45), (-2.5, 2.15), (-2.3, 2.35), (.75, 2.35), (1.65, 1.35), (2.45, 1.12), (2.55, .45)]; w = .92; N = len(p); v = [(a, s * w, b) for s in (-1, 1) for a, b in p]; f = [tuple(range(N)), tuple(range(2 * N - 1, N - 1, -1))] + [(i, i + N, (i + 1) % N + N, (i + 1) % N) for i in range(N)]
    o = obj('van', v, f, body); k = o.modifiers.new('b', 'BEVEL'); k.width = .1; k.segments = 4; bpy.context.view_layer.objects.active = o; parts.append(o)
    for s in (-1, 1): parts += [box(-2.1, .55, s * .925 - .01, s * .925 + .01, 1.45, 2.05, glass, 0), box(-2.5, 2.4, s * .93 - .008, s * .93 + .008, .95, 1.12, red if amb else dark, 0)]
    o = obj('ws', [(.83, -.8, 2.27), (1.66, -.8, 1.40), (1.66, .8, 1.40), (.83, .8, 2.27)], [(0, 1, 2, 3)], glass); o.location = (.03, 0, .03); parts.append(o)
    for a in (-1.6, 1.65):
        for s in (-1, 1): c = cyl(a, s * .85, 0, .22, .36, rubber); c.rotation_euler[0] = math.pi / 2; c.location = (a, s * .84, .36); parts.append(c)
    if amb: parts += [box(-.2, .1, -.6, .6, 2.36, 2.5, blue)]
    for q in parts: q.parent = e
    e.location = (x, y, .04); e.rotation_euler[2] = r
van(13.4, -14.6, 3.05, white, True); [van(x, -36, 1.57, mat('car%d' % x, c, .22, spec=.7)) for x, c in ((30, (188, 190, 194)), (34.5, (236, 236, 234)), (43, (62, 72, 88)))]
# trees: thousands of leaf cards gathered in lobes, instanced
leafs = []
for i, c in enumerate(((58, 82, 34), (74, 96, 40), (48, 74, 34), (88, 104, 46))):
    m = mat('leaf%d' % i, c, .55, [(1.3, tuple(int(q * 1.35) for q in c), .7)], spec=.35); b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Transmission Weight'].default_value = 0; b.inputs['Subsurface Weight'].default_value = 0; leafs.append(m)
TREES = []
def mktree(i, H, R, nl):
    r = np.random.default_rng(100 + i); lobes = [(0, 0, H * .68, R)] + [(math.cos(a) * R * .62 * r.uniform(.7, 1.2), math.sin(a) * R * .62 * r.uniform(.7, 1.2), H * r.uniform(.5, .86), R * r.uniform(.26, .5)) for a in np.linspace(0, 6.28, 9)[:-1]]; lobes += [(x + r.normal(0, R * .34), y + r.normal(0, R * .34), z + r.normal(0, R * .26), R * r.uniform(.14, .34)) for x, y, z, _ in lobes for _ in range(3)]; lobes[0] = (0, 0, H * .68, R * .72); vol = np.array([q[3] for q in lobes]) ** 2; vol /= vol.sum(); V, F = [], []
    for k in range(nl):
        x, y, z, q = lobes[r.choice(len(lobes), p=vol)]; d = r.normal(size=3); d /= np.linalg.norm(d); c = np.array((x, y, z)) + d * q * np.array((1, 1, .78)) * r.uniform(.45, 1.12) ** .7; a = r.normal(size=3) * .55 + d; a /= np.linalg.norm(a); t = np.cross(a, r.normal(size=3)); t /= np.linalg.norm(t) + 1e-9; b = np.cross(a, t); s = r.uniform(.07, .15) * (H / 8) ** .4; j = len(V)
        V += [tuple(c - t * s), tuple(c + b * s * .55), tuple(c + t * s * 1.2), tuple(c - b * s * .55)]; F.append((j, j + 1, j + 2, j + 3))
    me = bpy.data.meshes.new('leaf'); me.from_pydata(V, [], F); me.materials.append(leafs[i % 4]); tv, tf = [], []
    def limb(p, q, r0, r1):
        p, q = np.array(p), np.array(q); d = (q - p) / np.linalg.norm(q - p); u = np.cross(d, (1, 0, .2)); u /= np.linalg.norm(u); w = np.cross(d, u); j = len(tv); tv.extend([tuple(c + (u * math.cos(a) + w * math.sin(a)) * rr) for c, rr in ((p, r0), (q, r1)) for a in np.linspace(0, 6.28, 9)[:-1]]); tf.extend([(j + k, j + (k + 1) % 8, j + 8 + (k + 1) % 8, j + 8 + k) for k in range(8)])
    limb((0, 0, -.2), (0, 0, H * .48), .035 * H, .024 * H); [limb((0, 0, H * .36), l_[:3], .02 * H, .006 * H) for l_ in lobes[1:9]]; tm = bpy.data.meshes.new('trunk'); tm.from_pydata(tv, [], tf); tm.materials.append(bark); TREES.append((me, tm))
for i in range(4): mktree(i, 9, (3.1, 3.7, 2.7, 3.4)[i], 34000)
def tree(x, y, s=1.):
    k = rng.integers(4); a = rng.uniform(0, 6.28); sc = (s * rng.uniform(.92, 1.1), s * rng.uniform(.92, 1.1), s * rng.uniform(.88, 1.15))
    for me in TREES[k]: o = bpy.data.objects.new('t', me); o.location = (x, y, 0); o.rotation_euler[2] = a; o.scale = sc; COL.objects.link(o)
for x, y, s in [(-34, -22, .95), (-43, -8, 1.1), (-40, 8, .9), (-30, -40, .85), (-46, -44, 1.05), (-12, -45, .7), (13, -46, .75), (38, 4, 1.), (46, -4, .9), (33, 14, .85), (50, 40, 1.1), (18, 36, 1.05), (-4, 32, 1.1), (-22, 42, 1.2), (4, 47, 1.), (-52, 46, 1.), (52, -50, .9), (30, -52, .7), (-54, -26, .8), (28, 44, .9), (-14, 24, .8)]: tree(x, y, s)
for _ in range(170):
    x = rng.uniform(-430, 430); y = rng.uniform(70, 620) if rng.random() < .72 else rng.uniform(-260, -76)
    if WHAT == 'hero' and y < 0: continue
    for _ in range(rng.integers(1, 5)): tree(x + rng.normal(0, 7), y + rng.normal(0, 5), rng.uniform(.7, 1.45))
DONE = []
SH = []
for i in range(3):
    r = np.random.default_rng(i); V, F = [], []
    for k in range(2600): d = r.normal(size=3); d /= np.linalg.norm(d); d[2] = abs(d[2]); c = d * r.uniform(.6, 1) * np.array((.75, .75, .85)); t, b = r.normal(size=(2, 3)) * .05; j = len(V); V += [tuple(c - t), tuple(c - b), tuple(c + t), tuple(c + b)]; F.append((j, j + 1, j + 2, j + 3))
    me = bpy.data.meshes.new('s'); me.from_pydata(V, [], F); me.materials.append(leafs[i]); SH.append(me)
def shrub(x, y, s): o = bpy.data.objects.new('s', SH[rng.integers(3)]); o.location = (x, y, 0); o.scale = (s, s, s * rng.uniform(.7, 1.1)); o.rotation_euler[2] = rng.uniform(0, 6); COL.objects.link(o)
for x in np.arange(-56, 57, 2.6):
    if abs(x) > 7: shrub(x, -56.2 + rng.normal(0, .3), rng.uniform(.7, 1.3))
for y in np.arange(-24, -56, -2.2): [shrub(q + rng.normal(0, .1), y, rng.uniform(.55, .8)) for q in (-5.4, 5.4)]
for x in np.arange(-20, 19, 1.7):
    if x < -10.5 or x > 8.5: shrub(x, -10.9, rng.uniform(.5, .75))
for _ in range(60): shrub(rng.uniform(-56, 56), rng.uniform(16, 54), rng.uniform(.4, 1.2))
quad(-3.2, -1.2, 56, 420, -.03, earth); quad(-420, -62, 61, 63.4, -.03, earth); quad(62, 420, 44, 46.4, -.03, earth)
hw = [mat('h%d' % i, c, .9, [(.5, tuple(int(v * .8) for v in c), .6)]) for i, c in enumerate(((206, 192, 168), (188, 158, 138), (214, 212, 204), (170, 186, 190)))]
for x0, x1, y0, y1, nn in ((-190, -80, -58, 40, 24), (85, 230, -60, 60, 26), (-220, 230, 150, 260, 34), (-200, 200, -190, -80, 26)):
    for _ in range(nn):
        x, y = rng.uniform(x0, x1), rng.uniform(y0, y1)
        if any(abs(x - p) < 14 and abs(y - q) < 14 for p, q in DONE): continue
        DONE.append((x, y)); a, b, h = rng.uniform(6, 12), rng.uniform(6, 11), rng.choice([3.4, 3.4, 6.6]); r = rng.normal(0, .1); box(x, x + a, y, y + b, 0, h, hw[rng.integers(4)], 0, r); box(x - .3, x + a + .3, y - .3, y + b + .3, h, h + .18, roof, 0, r); box(x + a * .6, x + a * .9, y + b * .5, y + b * .9, h, h + 2.3, hw[rng.integers(4)], 0, r)
# light
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; nn, ll = w.node_tree.nodes, w.node_tree.links; sky = nn.new('ShaderNodeTexSky'); sky.sun_disc = False; sky.sun_elevation = math.radians(34); sky.sun_rotation = math.radians(128)
for k, v_ in (('air_density', 1.1), ('dust_density', 2.2), ('aerosol_density', 2.2)):
    if hasattr(sky, k): setattr(sky, k, v_)
ll.new(sky.outputs[0], nn['Background'].inputs[0]); nn['Background'].inputs[1].default_value = .17
d = bpy.data.lights.new('sun', 'SUN'); d.energy = 4.2; d.angle = .012; d.color = (1, .93, .82); o = bpy.data.objects.new('sun', d); COL.objects.link(o); o.rotation_euler = Vector((-.62, .55, -.60) if WHAT == 'hero' else (-.42, .50, -.76)).to_track_quat('-Z', 'Y').to_euler()
S.render.engine = 'CYCLES'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .03; S.cycles.max_bounces = 6; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .15
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); COL.objects.link(co); S.camera = co; c.clip_end = 9000
if WHAT in ('top', 'far'):
    c.type = 'ORTHO'; c.ortho_scale = 220 if WHAT == 'top' else 520; co.location = (0, 0, 300); W, H = (1200, 1200) if WHAT == 'top' else (900, 900)
else:
    c.lens = 40; co.location = (62, -104, 47); co.rotation_euler = (Vector((-5, 4, 6.5)) - co.location).to_track_quat('-Z', 'Y').to_euler(); W, H = 2200, 1180; c.shift_y = .02
S.render.resolution_x, S.render.resolution_y = int(W * SC), int(H * SC); S.render.filepath = os.path.join(OUT, WHAT + '.png'); bpy.context.view_layer.update()
if WHAT == 'hero':
    dg = bpy.context.evaluated_depsgraph_get()
    def pr(x, y, z=.1): p = Vector((x, y, z)); q = w2c(S, co, p); v_ = p - co.location; h = S.ray_cast(dg, co.location, v_.normalized(), distance=v_.length - .6); return [round(q.x * 1000, 1), round((1 - q.y) * 1000 * H / W, 1), 0 if h[0] else 1]
    legs = [(34, -67.2), (2, -67.2), (0, -62), (0, -14)]; path = []
    for a, b in zip(legs, legs[1:]): n_ = max(2, int(math.dist(a, b) / 1.6)); path += [(a[0] + (b[0] - a[0]) * i / n_, a[1] + (b[1] - a[1]) * i / n_) for i in range(n_)]
    json.dump({'path': [pr(x, y)[:2] + [round(math.hypot(x, y))] for x, y in path + [legs[-1]]], 'ring': [pr(50 * math.sin(a), 50 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 181)[:-1]], 'pts': {k: pr(*v_) for k, v_ in {'centre': (-1, -9.5), 'a': (-14, -16), 'b': (6, -20), 'c': (22, -19), 'd': (-26, -30), 'e': (-6, -34), 'gate': (0, -50), 'out': (30, -67)}.items()}}, open(os.path.join(OUT, 'hero.json'), 'w'))
bpy.ops.render.render(write_still=True)
