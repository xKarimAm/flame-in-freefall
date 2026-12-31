# An Apollo command module on its pad at night, inside the service structure. Outside view only: the hatch is closed and a warm light shows in the windows. A drawing, not to scale.
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from lib import *; import lib
MODE = sys.argv[-1]; reset(); globals().update(std())
SKIN = mat('skin', (.50, .51, .53), .36, .55); SKIN2 = mat('skin2', (.40, .41, .43), .42, .5); SEAM = mat('seam', (.05, .05, .055), .6); TRUSS = mat('truss', (.33, .055, .035), .6); GRATE = mat('grate', (.17, .175, .18), .6, .3); LAMP = mat('lamp', (1, .93, .8), .5, 0, 10); CABIN = mat('cabin', (.30, .29, .26), .6)
B0, B1, R0, R1 = -2.75, 2.55, 3.3, .72
def rad(z): return R0 + (R1 - R0) * (z - B0) / (B1 - B0)
HOLES = [(-PI / 2, -.12, .60, .50), (-PI / 2 - .82, .1, .34, .30), (-PI / 2 + .82, .1, .34, .30)]   # angle, height, half width, half height
def cut(o, rings=True):
    for a, z, w_, h_ in HOLES:
        c = box((2 * w_, 2.2, 2 * h_), (math.cos(a) * rad(z), math.sin(a) * rad(z), z), SEAM, (0, 0, a + PI / 2), .12, 'tmp', 6); m = o.modifiers.new('h', 'BOOLEAN'); m.object = c; m.solver = 'EXACT'; c.hide_render = True
o = lathe([(R0 - .25, B0), (R0, B0 + .04), (R0, B0 + .2), (rad(B0 + .2), B0 + .22), (R1, B1), (R1 - .12, B1), (rad(B0 + .2) - .24, B0 + .3), (R0 - .25, B0)], (0, 0, 0), SKIN, 'Z', 160); cut(o)
box((3.0, .1, 3.0), (0, 1.0, -.4), CABIN); box((2.2, .08, .7), (0, .85, .35), GREY)
for i in range(9):
    for j in range(3): cyl(.035, .03, (-.8 + i * .2, .8, .15 + j * .17), R.choice((BLACK, STEEL, WHITE)), n=16)
# panel seams, rivets, hatch
for z in (-1.75, -.95, .95, 1.75): torus(rad(z) + .004, .012, (0, 0, z), SEAM, 'Z', 160, k=6)
for i in range(20):
    a = i * PI / 10 + PI / 20
    if min(abs(math.remainder(a - h[0], 2 * PI)) for h in HOLES) < .24: ends = ((B0 + .25, -.98), (.98, B1))
    else: ends = ((B0 + .25, B1),)
    for z0, z1 in ends: hose([(math.cos(a) * (rad(z) + .003), math.sin(a) * (rad(z) + .003), z) for z in (z0, (z0 + z1) / 2, z1)], .009, SEAM, bev=1)
    for k in range(26):
        z = B0 + .35 + k * .19; p = Vector((math.cos(a + .05 / rad(z)) * rad(z), math.sin(a + .05 / rad(z)) * rad(z), z))
        if len(ends) == 1 or abs(z) > .98: cyl(.014, .02, p, SKIN2, 'Z', 6, 0).rotation_euler = Vector((math.cos(a), math.sin(a), .48)).to_track_quat('Z', 'Y').to_euler()
def onskin(a, z, size, m, bev=.02, out=.0):
    n = Vector((math.cos(a), math.sin(a), (R0 - R1) / (B1 - B0))).normalized(); o = box(size, Vector((math.cos(a) * rad(z), math.sin(a) * rad(z), z)) + n * out, m, bevel=bev); x = Vector((-math.sin(a), math.cos(a), 0)); o.rotation_euler = Matrix((x, n.cross(x), n)).transposed().to_euler(); return o
def frame(a, z, w_, h_, t, m, out):
    for s_ in (-1, 1): onskin(a + s_ * w_ / rad(z), z, (t, 2 * h_ + t, .09), m, .02, out); onskin(a, z + s_ * h_ * .9, (2 * w_ + t, t, .09), m, .02, out)
for a, z, w_, h_ in HOLES: frame(a, z, w_ + .03, h_ + .03, .11, SKIN2, .02); [onskin(a + s_ * (w_ + .03) / rad(z), z + q * h_, (.05, .05, .06), STEEL, .01, .07) for s_ in (-1, 1) for q in (-.8, -.3, .3, .8)]
HA = -PI / 2; frame(HA, -.12, .98, 1.02, .07, SEAM, .0); frame(HA, -.12, .92, .97, .05, STEEL, .015)
for s_ in (-1, 1):
    for q in (-.8, -.4, 0, .4, .8): onskin(HA + s_ * .92 / rad(-.12), -.12 + q * .85, (.14, .10, .09), SKIN2, .02, .04)
hose([Vector((math.cos(HA + t), math.sin(HA + t), 0)) * (rad(-.95) + .12) + Vector((0, 0, -.98)) for t in (-.2, -.1, .1, .2)], .03, YELLOW)
for a in (-2.6, -.55, .6, 2.4): 
    for q in (-.07, .07): cyl(.05, .06, (math.cos(a + q) * rad(-1.35), math.sin(a + q) * rad(-1.35), -1.35), BLACK, 'Z', 24).rotation_euler = Vector((math.cos(a), math.sin(a), .48)).to_track_quat('Z', 'Y').to_euler()
# top: docking cover, launch escape legs
lathe([(R1, B1), (R1 + .03, B1 + .05), (R1 - .05, B1 + .3), (.5, B1 + .5), (0, B1 + .52)], (0, 0, 0), SKIN2, 'Z', 96, bevel=.01)
for i in range(4): a = PI / 4 + i * PI / 2; hose([(math.cos(a) * .98, math.sin(a) * .98, B1 - .5), (math.cos(a) * .5, math.sin(a) * .5, B1 + 3.2)], .055, TRUSS); hose([(math.cos(a) * .85, math.sin(a) * .85, B1 + .5), (math.cos(a + PI / 2) * .72, math.sin(a + PI / 2) * .72, B1 + 1.4)], .03, TRUSS)
# service module below
lathe([(R0 - .1, B0 - .02), (R0, B0 - .12), (R0, B0 - 5)], (0, 0, 0), WHITE, 'Z', 160); [box((.5, .06, 1.6), (math.cos(a) * R0, math.sin(a) * R0, B0 - 1.4), GREY, (0, 0, a + PI / 2), .02) for a in [i * PI / 6 + .2 for i in range(12)]]
# umbilical and hoses
hose([(rad(-2) * .93, -.9, -2.0), (3.6, -1.1, -1.9), (4.5, -.6, -1.2), (5.6, .6, -1.7)], .13, WHITE); hose([(rad(-1.7) * .93, -.7, -1.75), (3.5, -.9, -1.5), (4.4, -.3, -.7), (5.6, 1.0, -.9)], .07, BLACK); hose([(-2.7, -1.5, -1.9), (-3.7, -2.1, -2.3), (-4.8, -1.8, -2.62), (-6, -1, -2.6)], .06, YELLOW)
# ---- the structure around it
G2 = 'ground'
def beam(a, b, t=.16, m=TRUSS):
    a, b = Vector(a), Vector(b); d = b - a; o = box((t, t, d.length), (a + b) / 2, m, bevel=.012, group=G2); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
for x in (-8.6, -5.2, 5.2, 8.6):
    for y in (4.4, 7.8): beam((x, y, -8), (x, y, 12), .3)
for y in (4.4, 7.8):
    for z in (-2.9, .9, 4.7, 8.5):
        beam((-12, y, z), (12, y, z), .24)
        for x0, x1 in ((-8.6, -5.2), (-5.2, 0), (0, 5.2), (5.2, 8.6)): beam((x0, y, z), (x1, y, z + 3.8), .11); beam((x1, y, z), (x0, y, z + 3.8), .11)
for x in (-8.6, -5.2, 5.2, 8.6): [beam((x, 4.4, z), (x, 7.8, z), .2) for z in (-2.9, .9, 4.7)]
def deck(x0, x1, y0, y1, z):
    n = int((x1 - x0) / .16); [box((.03, y1 - y0, .07), (x0 + i * .16, (y0 + y1) / 2, z), GRATE, bevel=0, group=G2) for i in range(n + 1)]; [box((x1 - x0, .03, .05), ((x0 + x1) / 2, y0 + j * .3, z), GRATE, bevel=0, group=G2) for j in range(int((y1 - y0) / .3) + 1)]
    for y in (y0, y1): box((x1 - x0, .08, .2), ((x0 + x1) / 2, y, z - .04), TRUSS, group=G2)
    for x in (x0, x1): box((.08, y1 - y0, .2), (x, (y0 + y1) / 2, z - .04), TRUSS, group=G2)
def rail(pts, z):
    for a, b in zip(pts, pts[1:]):
        for h in (.55, 1.1): beam((*a, z + h), (*b, z + h), .055, YELLOW)
        L = (Vector((*b, 0)) - Vector((*a, 0))).length; n = max(1, round(L / 1.2)); [beam((*(Vector(a).lerp(Vector(b), k / n)), z), (*(Vector(a).lerp(Vector(b), k / n)), z + 1.1), .055, YELLOW) for k in range(n + 1)]
deck(-8.6, -3.45, -2.6, 4.4, -2.9); deck(3.45, 8.6, -2.6, 4.4, -2.9); deck(-3.45, 3.45, 3.4, 4.4, -2.9); deck(-8.6, 8.6, 4.4, 7.8, .9); rail([(-8.6, -2.6), (-3.6, -2.6)], -2.9); rail([(3.6, -2.6), (8.6, -2.6)], -2.9); rail([(-8.6, 4.4), (8.6, 4.4)], .9)
for x, y, z, s_ in ((5.2, 2.6, -2.5, .8), (6.3, 3.0, -2.35, 1.1), (-5.6, 3.0, -2.4, 1.0), (-6.8, 2.2, -2.6, .6)): box((s_, s_ * .7, s_ * .9), (x, y, z), R.choice((GREY, WHITE, NAVY)), (0, 0, R.uniform(-.3, .3)), .03, G2); box((s_ * .7, .03, s_ * .3), (x, y - s_ * .36, z + .1), BLACK, (0, 0, 0), .01, G2)
for x, y, z in ((-5.0, 4.2, 3.6), (5.0, 4.2, 3.6), (-5.0, 4.2, -.2), (5.0, 4.2, -.2), (0, 7.6, 4.2)): cyl(.16, .22, (x, y - .1, z), DARK, 'Y', 24, group=G2); cyl(.13, .02, (x, y - .23, z), LAMP, 'Y', 24, group=G2); area((x, y - .4, z), (x * .4, 0, z - 1), (.4, .4), 85, (1, .86, .66))
area((-9, -9, 7), (0, 0, 0), (2.5, 2.5), 900, (.62, .75, 1)); area((8, -3, 9), (0, 0, 0), (2, 2), 420, (1, .88, .7)); flame_light(110, (0, -.1, -.1), .35)
if MODE == 'look': lights('all'); camera((2.6, -21, .4), (0, 0, -.3), 32); shot('apollo', 96); lights('station'); shot('apollo_st', 48)
else:
    [setattr(o, 'hide_render', False) for o in bpy.data.objects if o.type == 'MESH' and o.get('g') == 'main']; bpy.context.view_layer.update(); probe('probe_pad', (0, -4.5, .5)); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'CAMERA']
    m_ = join('main'); m_.name = 'capsule'; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.get('g') == 'tmp']; join('ground'); m_.name = 'capsule'; bake(m_, 2048, 256, .5); bake(bpy.data.objects['ground'], 2048, 128, .6); export('apollo')
