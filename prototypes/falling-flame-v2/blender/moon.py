# The Moon: NASA's Apollo 15 terrain as the mountains, our own ground close up, and a small base we drew. Low sun from the left. Not to scale.
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from lib import *; import lib
MODE = sys.argv[-1]; ROT = int(os.environ.get('ROT', 1)); reset(); globals().update(std())
from mathutils import noise
DUST = mat('dust', (.165, .158, .15), .95); ROCK = mat('rock', (.21, .20, .19), .92); FAR = mat('farm', (.17, .163, .155), .95); SHELL = mat('shell', (.66, .66, .65), .55); LINER = mat('liner', (.50, .49, .46), .7); LAMP = mat('lamp', (1, .80, .52), .5, 0, 6); CELL = mat('cell', (.015, .02, .05), .22, .3)
Z0 = -1.75
CR = [(R.uniform(-28, 28), R.uniform(-13, 40), R.uniform(.25, 1.1) ** 2 * 3.2) for _ in range(110)] + [(-7.5, 7, 4.2), (13, 13, 5.5), (-17, 20, 7), (6.5, -4.5, 1.5), (-5, -5.5, 1.1)]
def height(x, y):
    h = noise.fractal(Vector((x * .07, y * .07, 1.3)), 1, 2, 5) * .55 + noise.fractal(Vector((x * .55, y * .55, 7)), .9, 2, 5) * .075
    for cx, cy, r in CR:
        d = math.hypot(x - cx, y - cy) / r
        if d < 2: h += r * (.22 * (d * d - 1) if d < 1 else 0) * .62 + r * .085 * math.exp(-((d - 1) / .28) ** 2)
    f = math.exp(-((x / 6) ** 2 + ((y - 1.5) / 5) ** 2) ** 2); return h * (1 - .9 * f)
n = 330; bm = bmesh.new(); X = [-30 + 60 * i / n for i in range(n + 1)]; Yv = [-15 + 60 * (i / n) ** 1.45 for i in range(n + 1)]
V = [[bm.verts.new((x, y, Z0 + height(x, y))) for x in X] for y in Yv]
for j in range(n):
    for i in range(n): bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
me = bpy.data.meshes.new('land'); bm.to_mesh(me); bm.free(); done(new('land', me), DUST, 0, group='land', angle=180)
nt = DUST.node_tree; bp = nt.nodes.new('ShaderNodeBump'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 5; nz.inputs['Detail'].default_value = 12; nz.inputs['Roughness'].default_value = .72; tc = nt.nodes.new('ShaderNodeTexCoord'); bp.inputs['Distance'].default_value = .14; bp.inputs['Strength'].default_value = .75
nt.links.new(tc.outputs['Object'], nz.inputs['Vector']); nt.links.new(nz.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], nt.nodes['Principled BSDF'].inputs['Normal'])
def rock(x, y, r):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r); s_ = Vector((R.uniform(-99, 99), R.uniform(-99, 99), 0)); q = Vector((R.uniform(.8, 1.3), R.uniform(.8, 1.3), R.uniform(.55, .9)))
    for v in bm.verts: v.co *= 1 + .55 * noise.noise(v.co / r * .9 + s_) + .22 * noise.noise(v.co / r * 2.6 + s_) + .09 * noise.noise(v.co / r * 7 + s_); v.co = Vector((v.co.x * q.x, v.co.y * q.y, v.co.z * q.z))
    m_ = bpy.data.meshes.new('r'); bm.to_mesh(m_); bm.free(); o = new('r', m_); o.location = (x, y, Z0 + height(x, y) + r * .12); o.rotation_euler = (0, 0, R.uniform(0, 6)); done(o, ROCK, 0, group='land', angle=60)
for _ in range(330):
    x, y = R.uniform(-22, 22), R.uniform(-13, 24)
    if math.hypot(x / 5.5, (y - 1.5) / 4) > 1: rock(x, y, R.uniform(.03, .16) if R.random() < .9 else R.uniform(.25, .6))
# far terrain
bpy.ops.wm.stl_import(filepath='E:/caches/firebreak3d/raw/ap15.stl'); f = bpy.context.selected_objects[0]; bpy.ops.object.transform_apply(); c = [v.co.copy() for v in f.data.vertices]; lo = Vector([min(v[i] for v in c) for i in range(3)]); hi = Vector([max(v[i] for v in c) for i in range(3)]); print('INFO', lo, hi)
bm = bmesh.new(); bm.from_mesh(f.data); ax = min(range(3), key=lambda i: hi[i] - lo[i])
for v in bm.verts: q = v.co - (lo + hi) / 2; u = [q[i] for i in range(3) if i != ax]; v.co = Vector((u[0], u[1], (v.co[ax] - lo[ax])))
edge = [v for v in bm.verts if max(abs(v.co.x), abs(v.co.y)) > 126.8 or v.co.z < .5]; bmesh.ops.delete(bm, geom=edge, context='VERTS'); bm.normal_update(); base = min(v.co.z for v in bm.verts); print('INFO base', base, len(bm.verts))
for v in bm.verts: v.co = Matrix.Rotation(PI / 2 * ROT, 4, 'Z') @ v.co; v.co = Vector((v.co.x * 1.5, v.co.y * 1.3 + 175, (v.co.z - base) * 1.35 - 11))
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < 38], context='VERTS'); bm.to_mesh(f.data); bm.free(); f.name = 'far'; done(f, FAR, 0, group='far', angle=180); dc = f.modifiers.new('d', 'DECIMATE'); dc.ratio = .55
# ---- the base: a round-ended module with a big window, airlock, tank, array, lamps
H = 'hab'; CZ = 0.0
def P(*a, **k): k['group'] = H; return box(*a, **k)
Yc = 3.1; RM = 2.15
lathe([(1.02, -.03), (1.5, 0), (1.95, .28), (RM, .75), (RM, 5.4), (1.7, 6.0), (0, 6.2)], (0, Yc - 2.4, 0), SHELL, 'Y', 128, H).scale = (1, 1, -1)
for y in (1.0, 2.1, 3.2, 4.3, 5.2): torus(RM + .01, .055, (0, Yc - 2.4 + y, 0), LINER, 'Y', 128, H, k=8)
for i in range(20): a = i * PI / 10; P((.05, 4.3, .05), (math.cos(a) * (RM + .02), Yc + .7, math.sin(a) * (RM + .02)), LINER, (0, -a, 0), .012)
pipe(.98, 1.22, .22, (0, Yc - 2.46, 0), STEEL, 'Y', 128, group=H); bolts(28, 1.13, (0, Yc - 2.58, 0), BRUSHED, 'Y', .03, .03, H); pipe(1.22, 1.32, .14, (0, Yc - 2.42, 0), LINER, 'Y', 128, group=H)
# the lit, empty room behind the window
lathe([(1.0, 0), (1.55, .3), (1.55, 2.6), (0, 2.6)], (0, Yc - 2.4, 0), LINER, 'Y', 96, H).scale = (1, 1, -1)
P((2.6, .7, .07), (0, Yc - .7, -.62), WHITE); P((2.7, 2.4, .05), (0, Yc - 1.1, -1.05), GREY)
for i in range(4): P((.55, .3, .62), (-.95 + i * .63, Yc + .02, .42), R.choice((WHITE, PANEL)), bevel=.02); P((.16, .02, .02), (-.95 + i * .63, Yc - .14, .2), STEEL)
P((.5, .03, .32), (-.55, Yc - .5, -.36), BLACK, (-.15, 0, 0)); P((.45, .01, .27), (-.55, Yc - .52, -.36), SCREEN, (-.15, 0, 0)); cyl(.09, .16, (.35, Yc - .7, -.5), STEEL, 'Z', 32, group=H); P((.22, .22, .2), (.75, Yc - .65, -.49), BLUE, bevel=.02)
P((1.5, .1, .04), (0, Yc - 1.0, 1.28), LAMP)
# legs, steps, side airlock
for x in (-1.5, 1.5):
    for y in (1.5, 4.6): cyl(.07, 1.3, (x, y, -1.45), STEEL, 'Z', 20, group=H); cyl(.34, .06, (x, y, Z0 - .02 + .06), BRUSHED, 'Z', 40, .015, H); hose([(x, y, -1.3), (x * .55, y + .3, -1.95 + .1)], .035, STEEL, H)
lathe([(0, 0), (.92, 0), (1.0, .1), (1.0, 1.5)], (3.35, 3.4, -.35), SHELL, 'X', 96, H).scale = (1, 1, -1); torus(1.0, .05, (2.7, 3.4, -.35), LINER, 'X', 96, H); P((.06, .9, 1.45), (3.39, 3.4, -.4), PANEL, bevel=.14); P((.05, .3, .3), (3.44, 3.4, .0), BLACK, bevel=.05); hose([(3.5, 3.15, -.75), (3.58, 3.4, -.72), (3.5, 3.65, -.75)], .025, YELLOW, H)
for i in range(4): P((.34, 1.1, .05), (3.7 + i * .3, 3.4, -1.1 - i * .2), GRATE if False else BRUSHED)
for i in range(3): cyl(.42, 1.5, (4.6 + i * .95, 6.2, -.95), (SHELL, SHELL, STEEL)[i], 'Z', 64, .12, H); torus(.425, .02, (4.6 + i * .95, 6.2, -.6), LINER, 'Z', 64, H)
hose([(4.6, 6, -.2), (4.2, 5.7, .1), (3, 5.4, .1), (2.1, 5.2, .1)], .05, WIRE, H)
for k, x in enumerate((-8.6, -6.2)):
    cyl(.06, 3.2, (x, 8, -.2), STEEL, 'Z', 20, group=H)
    for i in range(4):
        for j in range(3): o = P((.52, .02, .50), (x - .81 + i * .54, 8, .75 + j * .52), CELL, bevel=.004)
    P((2.25, .05, 1.65), (x, 8.03, 1.27), STEEL)
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.2; sun.angle = .0093; o = new('sun', sun); o['light'] = 'station'; o.rotation_euler = Vector((.86, .30, -.235)).to_track_quat('-Z', 'Y').to_euler()
a = area((0, Yc - 1.0, 1.2), (0, Yc - 1, -1), (1.5, .3), 46, (1, .84, .62)); a['light'] = 'flame'
if MODE == 'look': lights('all'); camera((-3.5, -19, 1.5), (0, 0, 1.2), 32); shot('moon%d' % ROT, 24)
else: join('land'); join('far'); join('hab'); O_ = bpy.data.objects; bake(O_['land'], 4096, 48, 1.5); bake(O_['far'], 1024, 48, 20); bake(O_['hab'], 2048, 128, 1); export('moon')
