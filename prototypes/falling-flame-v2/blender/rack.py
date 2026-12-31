# The combustion rack at the end of an aisle of racks. Drawn from NASA photo GRC-2006-C-00540; the aisle from iss047e016355. Not to scale.
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from lib import *
MODE = sys.argv[-1]   # look | bake
reset(); globals().update(std())

# ---- backplate and frame
box((1.02, .02, 1.62), (0, .30, .05), BRUSHED, bevel=.001)
for sx in (-1, 1):
    box((.045, .5, 3.0), (sx * .515, .06, -.02), CREAM, bevel=.004); box((.022, .02, 1.55), (sx * .485, -.17, .05), DARK)
    for i in range(46): cyl(.0055, .004, (sx * .515, -.191, -1.42 + i * .062), BLACK, n=10, bevel=0)
    for i in range(9): z = -.52 + i * .14; box((.03, .045, .06), (sx * .478, -.185, z), GREY if i % 3 else WHITE); box((.012, .01, .02), (sx * .478, -.212, z), BLACK, bevel=.001)
    box((.03, .03, .1), (sx * .478, -.19, .08), BLUE)
def door(z, h, tilt, flip):
    # a cream door with three pressed pockets
    M4 = Matrix.Translation((0, -.2, z)) @ Matrix.Rotation(tilt, 4, 'X'); n0 = set(bpy.data.objects); c = flip * h / 2
    box((1.0, .022, h), (0, 0, c), CREAM, bevel=.006)
    for sx in (-1, 0, 1):
        for a, b in ((.31, .014), (.014, h * .62)): 
            for s in (-1, 1): box((a, .008, b), (sx * .305 + (s * .148 if a < .1 else 0), -.013, c + (s * h * .31 if a > .1 else 0)), CREAM, bevel=.003)
    for sx in (-1, 1): 
        box((.13, .003, .026), (sx * .33, -.0125, c + h * .43), TAG, bevel=.0005); box((.06, .02, .022), (sx * .46 * (1 if sx > 0 else .001) + (0 if sx > 0 else -.46), -.02, c + h * .42 * flip), BLACK)
        for i in range(4): cyl(.004, .003, (sx * .44 + (i % 2) * .018, -.013, c + h * .33 + (i // 2) * .018), BLACK, n=8, bevel=0)
    for o in set(bpy.data.objects) - n0: o.matrix_world = M4 @ Matrix.LocRotScale(o.location, o.rotation_euler, None)
    cyl(.009, .96, (0, -.2, z), STEEL, 'X', 16)
door(.83, .42, .0, 1); door(-.70, .37, .34, -1); door(-1.05, .30, -.18, -1)

# ---- gas bottles along the top
def bottle(x0, x1, z, r, y=.02):
    L = x1 - x0; p = [(0, 0), (.012, 0), (.012, .02)] + [(r * math.sin(t * PI / 16), .02 + r * .8 * (1 - math.cos(t * PI / 16))) for t in range(2, 9)]
    p += [(q, L - h) for q, h in reversed(p)]; o = lathe(p, (x0, y, z), STEEL, 'X', 40)
    for x, s in ((x0, -1), (x1, 1)): box((.03, .034, .034), (x + s * .016, y, z), BRUSHED); cyl(.009, .03, (x + s * .045, y, z), BRASS, 'X', 6); cyl(.016, .016, (x + s * .066, y, z), GREEN, 'X', 16)
bottle(-.33, -.13, .69, .052); bottle(.11, .31, .69, .052); bottle(-.33, .07, .567, .05); bottle(-.33, .32, .44, .05)
cyl(.036, .40, (0, .02, .325), STEEL, 'X', 40); 
for sx in (-1, 1): cyl(.042, .02, (sx * .2, .02, .325), BRUSHED, 'X', 40); bolts(6, .034, (sx * .213, .02, .325), STEEL, 'X', .004); box((.05, .05, .05), (sx * .26, .02, .325), BLACK); torus(.022, .005, (sx * .30, .02, .325), BLACK, 'X', 24)
for x in (-.185, -.065, .175): box((.014, .006, .42), (x, -.037, .55), BLACK); [box((.03, .012, .012), (x, -.036, z), STEEL) for z in (.375, .50, .628, .745)]
for x, z in ((-.2, .44), (0, .325), (.2, .565)): box((.024, .001, .022), (x, -.0335 if z > .4 else -.018, z), YELLOW, bevel=0)

# ---- chamber: open front, dark inside, ribs, six window ports
RY = -.10
lathe([(.232, .36), (.232, -.02), (.0, -.02), (.0, -.035), (.262, -.035), (.262, .36), (.232, .36)], (0, .26, 0), DARK, n=96)
pipe(.05, .085, .008, (0, .276, 0), STEEL, n=64); cyl(.05, .004, (0, .278, 0), BLACK, n=48); bolts(8, .068, (0, .272, 0), BRUSHED, r=.004, h=.004); [pipe(.012, .022, .01, (math.cos(a) * .15, .273, math.sin(a) * .15), BRUSHED, n=24) for a in (.6, 2.2, 3.9, 5.4)]
for y in (.0, .08, .16): torus(.231, .004, (0, y, 0), BRUSHED, n=96, k=8)
for i in range(8):
    a = PI / 8 + i * PI / 4; p = Vector((math.cos(a), 0, math.sin(a))); o = lathe([(.018, 0), (.043, 0), (.043, .012), (.036, .016), (.018, .016), (.018, 0)], p * .232 + Vector((0, .1, 0)), STEEL, 'Z', 32, bevel=.001); o.rotation_euler = (-p).to_track_quat('Z', 'Y').to_euler(); q = lathe([(0, .004), (.02, .004)], p * .232 + Vector((0, .1, 0)), BLACK, 'Z', 24); q.rotation_euler = o.rotation_euler
pipe(.236, .292, .035, (0, RY, 0), STEEL, n=120, bevel=.003); bolts(24, .278, (0, RY - .02, 0), BRUSHED, r=.0065); pipe(.262, .30, .06, (0, -.05, 0), BRUSHED, n=120)
for k in range(8): torus(.302, .0125, (0, RY - .012, 0), NAVY, n=20, arc=PI / 4 - .10, start=k * PI / 4 + .05); a = k * PI / 4; box((.03, .036, .03), (math.cos(a) * .302, RY - .014, math.sin(a) * .302), BLACK, (0, -a, 0))
# droplet holder: two needles meet at the flame
for sx in (-1, 1): cyl(.0022, .16, (sx * .098, 0, 0), STEEL, 'X', 12, .0005); cyl(.008, .05, (sx * .2, 0, 0), BRASS, 'X', 20); 
hose([(-.1, .12, -.2), (-.06, .08, -.12), (-.012, .01, -.028)], .0016, STEEL); hose([(.1, .12, -.2), (.06, .08, -.12), (.012, .01, -.028)], .0016, STEEL)

# ---- lid on its own hinge at the left; exported closed, the page swings it
hx = -.33
lathe([(0, -.075), (.07, -.074), (.13, -.066), (.19, -.045), (.236, -.012), (.25, 0), (.25, .014), (0, .014)], (0, RY - .022, 0), BLACK, 'Y', 96, 'lid').scale = (1, 1, -1)
for i in range(12): a = i * PI / 6; o = box((.05, .012, .02), (math.cos(a) * .222, RY - .05, math.sin(a) * .222), BLACK, (0, -a, 0), .004, 'lid')
box((.37, .035, .145), (-.155, RY - .108, 0), BLACK, bevel=.012, group='lid'); cyl(.075, .035, (.03, RY - .108, 0), BLACK, n=48, bevel=.006, group='lid'); torus(.052, .0025, (.03, RY - .126, 0), DARK, n=48, group='lid'); bolts(6, .062, (.03, RY - .128, 0), STEEL, r=.005, group='lid')
box((.05, .06, .15), (hx, RY - .09, 0), BLACK, bevel=.01, group='lid')
for z in (.022, -.022): 
    box((.075, .001, .036), (-.165, RY - .1263, z), YELLOW, bevel=0, group='lid')
    for i in range(5): box((.006, .0006, .012), (-.195 + i * .015, RY - .1272, z + .011), BLACK, (0, .6, 0), 0, 'lid')
    for i in range(3): box((.058, .0006, .0018), (-.165, RY - .1272, z - .002 - i * .0055), BLACK, bevel=0, group='lid')
torus(.158, .012, (0, RY - .105, 0), NAVY, n=24, arc=.85, start=-.42, group='lid')
for a in (-.42, .43): cyl(.012, .05, (math.cos(a) * .158, RY - .085, math.sin(a) * .158), NAVY, n=16, group='lid')

# the inside of the lid, seen once it swings open
lathe([(0, 0), (.218, 0), (.218, .008), (0, .008)], (0, RY - .002, 0), BRUSHED, 'Y', 96, 'lid'); lathe([(0, 0), (.13, 0), (.12, .012), (0, .012)], (0, RY - .0 + .004, 0), STEEL, 'Y', 72, 'lid'); torus(.226, .005, (0, RY - .004, 0), RUBBER, n=96, group='lid'); bolts(16, .2, (0, RY + .003, 0), STEEL, r=.006, group='lid'); torus(.165, .0025, (0, RY - .001, 0), DARK, n=72, group='lid')

# ---- right hand box, small bottles, valve blocks, connector panels
for z, h, w, x in ((-.22, .40, .20, .37), (-.345, .15, .26, .34)): box((w, .16, h), (x, .02, z), BRUSHED, bevel=.004)
for i in range(9): cyl(.004, .003, (.285 + (i % 2) * .17, -.062, -.05 - i * .042), STEEL, n=6, bevel=0)
for x, z0, z1 in ((-.405, -.36, -.09), (-.35, -.31, -.03)):
    r = .021; lathe([(0, 0), (.008, 0), (.008, .02), (r, .04), (r, z1 - z0 - .03), (.01, z1 - z0), (.01, z1 - z0 + .03), (0, z1 - z0 + .03)], (x, .0, z0), STEEL, 'Z', 28); box((.02, .001, .1), (x, -.0215, (z0 + z1) / 2), RED, bevel=0); torus(.013, .006, (x, -.03, z0 - .03), GREEN, 'Y', 20); cyl(.007, .05, (x, -.005, z0 - .03), BRASS)
for z in (.22, .275): 
    for x in (.33, .39): box((.052, .05, .046), (x, .0, z), WHITE); box((.03, .004, .012), (x, -.027, z), BLACK, bevel=.001); cyl(.005, .006, (x, -.027, z + .015), RED, n=10, bevel=0)
box((.09, .09, .1), (-.4, .0, .14), BLACK, bevel=.006); cyl(.022, .1, (-.4, .0, .22), BRUSHED, 'Z'); box((.05, .05, .05), (-.33, .02, .1), STEEL)
box((.44, .06, .19), (-.255, .0, -.57), WHITE); box((.25, .06, .19), (.11, .0, -.57), GREY); box((.21, .06, .19), (.36, .0, -.57), WHITE)
con = []
for r in range(2):
    for i in range(7): x = -.44 + i * .058; z = -.525 - r * .085; cyl(.018, .02, (x, -.036, z), BRUSHED, n=24); cyl(.014, .035, (x, -.05, z), BLACK if (i + r) % 3 == 0 else STEEL, n=20); con.append((x, -.07, z)) if (i * 3 + r) % 4 else None
for i in range(5): x = .29 + (i % 3) * .06; z = -.53 - (i // 3) * .07; cyl(.02, .024, (x, -.04, z), STEEL, n=24); con.append((x, -.07, z))
box((.11, .004, .02), (.11, -.033, -.53), YELLOW, bevel=.001); box((.11, .004, .02), (.11, -.033, -.565), YELLOW, bevel=.001); 
for i in range(4): cyl(.003, .004, (.03 + i * .014, -.033, -.61), [LEDG, LEDG, LEDA, LEDG][i], n=10, bevel=0)

# ---- cables: the thing that makes it read as a real machine
W = [WIRE, WIRE, BLACK, RUBBER, WIRE, RUBBER, NAVY]
for i, c in enumerate(con): cable(c, (R.uniform(-.3, .32), R.uniform(.05, .2), R.uniform(-.44, -.33)), R.uniform(.0035, .0075), R.choice(W), R.uniform(.03, .09), R.uniform(.04, .1), tags=R.choice([0, 1, 1, 2]), tagm=TAG)
for a, b, r in (((-.22, .0, -.24), (.16, .0, -.29), .014), ((.2, .0, -.2), (.07, -.02, -.44), .015), ((-.24, .0, -.2), (-.08, -.02, -.44), .015), ((.16, 0, -.28), (.31, -.01, -.42), .013)): cable(a, b, r, RUBBER, .03, .05, tags=2, tagm=TAG)
for i in range(46):
    s = R.choice((-1, 1)); a = (s * R.uniform(.26, .46), R.uniform(.02, .16), R.uniform(-.1, .72)); b = (a[0] + R.uniform(-.14, .14), R.uniform(.0, .2), a[2] + R.uniform(-.2, .12)); b = (max(-.46, min(.46, b[0])), b[1], b[2])
    if math.hypot(b[0], b[2]) > .31 and math.hypot(a[0], a[2]) > .31: cable(a, b, R.uniform(.0018, .0045), R.choice([WIRE, BLACK, RED, WIRE, BLACK, TAG]), R.uniform(0, .05), R.uniform(.02, .07), tags=R.choice([0, 0, 1]), tagm=TAG)
for i in range(16): x = R.uniform(-.46, .46); z = R.choice((.63, .505, .385)) + R.uniform(-.01, .01); hose([(x, .12, z), (x + R.uniform(-.05, .05), .04, z + .02), (x + R.uniform(-.12, .12), .1, z - .03)], .003, STEEL)
for i in range(60): x, z = R.uniform(-.46, .46), R.uniform(-.45, .75); (math.hypot(x, z) > .32) and cyl(R.uniform(.004, .009), .01, (x, .285, z), STEEL, n=6, bevel=.0005)

# ---- the aisle: racks on four sides, drawers, screens, rails, light strips
G = 'aisle'; w = 1.06
for i in range(4):
    for ax in 'LRUD': face(ax, 1, -.75 - i * 1.0)
for sx in (-1, 1):
    for sz in (-1, 1):
        box((.09, 4.2, .09), (sx * .95, -2.2, sz * .95), WHITE, (0, PI / 4, 0), .006, G)
        if sz > 0: [box((.05, .52, .014), (sx * .885, -.75 - i * 1.0, .885), STRIP, (0, sx * PI / 4, 0), .002, G) for i in range(4)]
    box((.62, .06, 2.2), (sx * .86, .04, 0), PANEL, group=G); 
    for i in range(6): box((.26, .02, .3), (sx * .72, -.0, -.85 + i * .34), R.choice((CREAM, GREY, WHITE)), bevel=.005, group=G)
laptop((-.82, -1.35, .25), .95); laptop((.84, -1.7, .05), -1.0); laptop((.8, -.62, .42), -.75); laptop((-.84, -2.7, .1), 1.1)

for i in range(4):
    for sx in (-1, 1): area((sx * .86, -.75 - i * 1.0, .86), (0, -.75 - i, -.2), (.05, .52), 5.5 if i else 9, (.93, .97, 1))
area((-.72, -1.4, .3), (.2, -.2, 0), (.3, .2), 2.2, (.6, .78, 1)); flame_light(3)
if MODE == 'look':
    lights('station'); camera((.35, -3.7, .18), (0, 0, .02), 32); shot('rack_far', 128); camera((.25, -1.9, .1), (0, 0, .02), 34, (900, 1100)); shot('rack_near', 160)
else:
    probe('probe_rack', (0, -.75, .1)); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'CAMERA']
    for n, res, sm in (('main', 2048, 384), ('aisle', 2048, 384), ('lid', 512, 256)):
        o = join(n)
        # the lid is baked closed; hide it while the chamber behind it is baked
    L = bpy.data.objects['lid']; L.hide_render = True; bake(bpy.data.objects['main'], 2048); bake(bpy.data.objects['aisle'], 2048); L.hide_render = False
    T = Matrix.Translation((-.33, -.2, 0)); W0 = L.matrix_world.copy(); L.matrix_world = T @ Matrix.Rotation(-1.65, 4, 'Z') @ T.inverted() @ W0; bpy.context.view_layer.update(); bake(L, 1024); L.matrix_world = W0; export('rack')
