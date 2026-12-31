# The Cygnus cargo ship after NASA photo iss047e152988: white cylinder, foil service end, two orange twelve-sided fans. Inside, a flow duct with a cloth sheet. Not to scale.
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from lib import *; import lib
MODE = sys.argv[-1]; reset(); globals().update(std())
FOIL = mat('foil', (.16, .15, .15), .22, 1); BLANKET = mat('blanket', (.74, .75, .77), .62); GOLD = mat('gold', (.62, .23, .035), .38, .25); CELL = mat('cell', (.018, .012, .016), .25, .2); CLOTH = mat('cloth', (.62, .60, .52), .9); BAG = mat('bag', (.55, .56, .57), .85)
H = 'hull'; RR = 1.95
def skin(prof, m, n=96, loc=(0, 0, 0)): return lathe(prof, loc, m, 'X', n, H)
skin([(1.0, -4.3), (1.55, -4.2), (1.85, -3.95), (RR, -3.6), (RR, 3.3), (RR - .05, 3.4), (RR - .05, 3.3), (RR - .06, -3.6), (1.5, -4.1), (.9, -4.2), (1.0, -4.3)], BLANKET)
for i in range(9): torus(RR + .004, .018, (-3.4 + i * .82, 0, 0), WHITE, 'X', 96, H, k=8)
for i in range(16):
    a = i * PI / 8
    for j in range(8): x = -2.99 + j * .82; o = box((.76, .70, .012), (x, math.cos(a) * (RR + .004), math.sin(a) * (RR + .004)), BLANKET, (a + PI / 2, 0, 0), .006, H); o.rotation_euler = (a + PI / 2, 0, 0)
    for j in range(30): cyl(.012, .01, (-3.3 + j * .22, math.cos(a + .19) * (RR + .012), math.sin(a + .19) * (RR + .012)), GREY, 'Z', 6, 0, H)
pipe(.72, 1.0, .22, (-4.36, 0, 0), STEEL, 'X', 72, group=H); bolts(24, .86, (-4.48, 0, 0), BRUSHED, 'X', .03, .03, H); cyl(.72, .05, (-4.3, 0, 0), WHITE, 'X', 64, .01, H); box((.03, .7, .7), (-4.36, 0, 0), GREY, (0, 0, 0), .02, H)
skin([(1.75, 3.4), (1.8, 3.45), (1.8, 4.7), (1.65, 4.85), (0, 4.75), (0, 3.4), (1.75, 3.4)], FOIL); pipe(1.72, 1.86, .10, (4.72, 0, 0), WHITE, 'X', 96, group=H)
for i in range(70): a = R.uniform(0, 2 * PI); x = R.uniform(3.55, 4.6); o = box((R.uniform(.15, .5), R.uniform(.15, .45), .03), (x, math.cos(a) * 1.8, math.sin(a) * 1.8), R.choice((FOIL, FOIL, BLACK, BLANKET)), (a + PI / 2 + R.uniform(-.14, .14), R.uniform(-.14, .14), R.uniform(-.4, .4)), .012, H)
lathe([(.12, 4.7), (.16, 4.9), (.42, 5.35), (.40, 5.35), (.12, 4.92)], (0, 0, 0), DARK, 'X', 48, H); pipe(.36, .52, .06, (4.86, -.9, .75), WHITE, 'X', 48, group=H)
for i in range(8): a = i * PI / 4 + .3; box((.22, .16, .16), (4.4, math.cos(a) * 1.9, math.sin(a) * 1.9), WHITE, (a, 0, 0), .02, H); [lathe([(.02, 0), (.045, .10), (.035, .10), (.01, 0)], (4.4 + q, math.cos(a) * 1.99, math.sin(a) * 1.99), STEEL, 'Z', 16, H) for q in (-.06, .06)]
# fans
N = 12; F = 2.45
for sz in (-1, 1):
    C = Vector((4.1, -.35, sz * 4.55)); n0 = set(bpy.data.objects)
    for i in range(N):
        a0, a1 = 2 * PI * i / N, 2 * PI * (i + 1) / N; am = (a0 + a1) / 2; apo = F * math.cos(PI / N)
        for k in range(9):
            r0 = .30 + k * (apo - .34) / 9; r1 = r0 + (apo - .34) / 9 - .03; t = math.tan(PI / N) * .93; me = bpy.data.meshes.new('c'); q = [(r0, -r0 * t), (r1, -r1 * t), (r1, r1 * t), (r0, r0 * t)]; V = [(math.cos(am) * u - math.sin(am) * v, y, math.sin(am) * u + math.cos(am) * v) for y in (-.012, .012) for u, v in q]
            me.from_pydata(V, [], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]); me.update(); done(new('c', me), GOLD if k % 3 == 2 or k == 0 else CELL, 0, group='wing')
        sp = lathe([(0, .1), (.018, .1), (.012, F), (0, F)], (0, 0, 0), GOLD, 'Z', 8, 'wing'); sp.rotation_euler = Vector((math.cos(a0), 0, math.sin(a0))).to_track_quat('Z', 'Y').to_euler()
        cyl(.05, .05, (math.cos(a0) * F * .97, 0, math.sin(a0) * F * .97), WHITE, 'Y', 12, .01, 'wing'); cyl(.028, .04, (math.cos(a0) * F * .55, -.01, math.sin(a0) * F * .55), WHITE, 'Y', 10, .005, 'wing')
    cyl(.26, .12, (0, 0, 0), WHITE, 'Y', 36, .02, 'wing'); cyl(.12, .2, (0, 0, 0), STEEL, 'Y', 24, .01, 'wing'); bpy.context.view_layer.update(); T = Matrix.Translation(C) @ Matrix.Rotation(.38, 4, 'Z') @ Matrix.Rotation(.22 * sz, 4, 'X')
    for o in set(bpy.data.objects) - n0: o.matrix_world = T @ o.matrix_world
    hose([(4.1, 0, sz * 1.75), (4.1, -.15, sz * 3), (4.1, -.35, sz * 4.4)], .07, WHITE, 'wing'); hose([(3.8, 0, sz * 1.75), (4.05, -.2, sz * 3.4)], .03, STEEL, 'wing')
# inside: the duct, the cloth sheet on its frame, fans, cargo bags behind
Y = 'bay'
box((7.0, .06, 2.5), (-.3, 1.35, 0), DARK, group=Y); [box((7.0, 1.5, .05), (-.3, .55, s_ * 1.5), DARK, group=Y) for s_ in (-1, 1)]
for i in range(8):
    for j in range(3): o = box((R.uniform(.72, .84), .5, R.uniform(.86, .98)), (-3.35 + i * .87, 1.0, -.98 + j * .98), R.choice((BAG, BAG, WHITE, CLOTH)), (R.uniform(-.05, .05), R.uniform(-.05, .05), R.uniform(-.05, .05)), .12, Y, 4); box((.05, .52, 1.0), (-3.35 + i * .87, .99, -1.02 + j * 1.02), R.choice((NAVY, BLACK)), group=Y)
for sy in (-.55, .55):
    for sz in (-1, 1): box((5.6, .05, .05), (-.2, sy, sz * 1.28), STEEL, group=Y)
for x in (-3.0, -1.6, 1.3, 2.6): [box((.05, .05, 2.56), (x, sy, 0), STEEL, group=Y) for sy in (-.55, .55)]; [box((.05, 1.1, .05), (x, 0, sz * 1.28), STEEL, group=Y) for sz in (-1, 1)]
box((5.6, .02, 2.5), (-.2, .57, 0), BLACK, group=Y, bevel=0)
box((2.7, .012, 1.72), (-1.15, .02, 0), CLOTH, group=Y, bevel=0); [box((4.2, .05, .06), (-.45, .02, s_ * .89), BRUSHED, group=Y) for s_ in (-1, 1)]; [box((.06, .05, 1.84), (x, .02, 0), BRUSHED, group=Y) for x in (-2.5, 1.6)]
box((.34, 1.1, 2.5), (-3.2, 0, 0), GREY, group=Y, bevel=.03)
for y in (-.27, .27):
    for z in (-.8, 0, .8): pipe(.18, .25, .06, (-3.0, y, z), BLACK, 'X', 32, group=Y); [box((.02, .06, .32), (-3.0, y, z), STEEL, (k * PI / 3, 0, 0), .004, Y) for k in range(3)]
for i in range(6): box((.3, .1, .3), (2.9, -.4, -1.0 + i * .4), R.choice((WHITE, GREY, BLACK)), group=Y); cyl(.02, .02, (2.8, -.46, -1.0 + i * .4), LEDG if i % 2 else LEDA, n=10, bevel=0, group=Y)
for i in range(6): cable((2.9, -.45, R.uniform(-1, 1)), (R.uniform(2.3, 2.7), -.5, R.choice((-1.28, 1.28))), .018, R.choice(W), .1, .12, Y)
SKY = [area((0, 0, -14), (0, 0, 0), (40, 40), 2600, (.45, .66, 1))]; a = area((-1, -3, 1.4), (-1, 0, 0), (4, 1), 40, (.9, .95, 1)); flame_light(26, (.05, -.25, 0), .5); flame_light(26, (.05, .3, 0), .5)
if MODE == 'look':
    area((-22, -15, 16), (0, 0, 0), (2, 2), 26000, (1, .96, .9)); lights('station'); camera((7, -26, 2.5), (0, 0, 0), 32); shot('cygnus', 96); [setattr(o, 'hide_render', True) for o in bpy.data.objects if o.get('g') == 'hull']; lights('all'); shot('cygnus_in', 64)
else:
    for o in list(bpy.data.objects):
        if o.get('light') == 'station' and o.data.size < 10: o['light'] = 'bay'
    # reflections in space: bright blue Earth below, black above
    n = bpy.data.objects.new('hold', None); [setattr(o, 'hide_render', True) for o in bpy.data.objects if o.type == 'MESH']; e = box((60, 60, .1), (0, 0, -9), mat('sky', (.32, .52, .95), 1, 0, .8), bevel=0, group='tmp'); c_ = box((9, 1, 9), (-26, -14, 18), mat('sunny', (1, .95, .88), 1, 0, 9), bevel=0, group='tmp'); probe('probe_space', (0, 0, 0)); [bpy.data.objects.remove(o) for o in (e, c_)]; [setattr(o, 'hide_render', False) for o in bpy.data.objects if o.type == 'MESH']; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'CAMERA']
    h, wg, b = join('hull'), join('wing'), join('bay'); b.hide_render = True; bake(h, 2048, 256, 1.2); bake(wg, 1024, 256, .6); b.hide_render = False; h.hide_render = True
    for o in bpy.data.objects:
        if 'light' in o: o['light'] = {'station': 'off', 'bay': 'station'}.get(o['light'], o['light'])
    bake(b, 2048, 256, .8); h.hide_render = False; export('cygnus')
