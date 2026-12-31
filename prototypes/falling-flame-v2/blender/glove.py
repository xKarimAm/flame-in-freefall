# A glovebox work volume with a small wind tunnel inside; a plastic rod burns in the tunnel. Generic drawing, not a copy of one unit.
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from lib import *; import lib
MODE = sys.argv[-1]; reset(); globals().update(std())
def B(*a, **k): k.setdefault('group', 'box'); return box(*a, **k)
WX, WZ, D = .47, .33, .56
B((1.0, .02, .72), (0, .36, 0), BRUSHED)
for s_ in (-1, 1): B((.02, D, .72), (s_ * WX, .08, 0), BRUSHED); B((1.0, D, .02), (0, .08, s_ * WZ), BRUSHED if s_ < 0 else WHITE)
for i in range(9):
    for j in range(5): cyl(.004, .004, (-.4 + i * .1, .348, -.24 + j * .12), STEEL, n=6, bevel=0, group='box')
# front frame, heavy and rounded, with bolts and clamps
for s_ in (-1, 1): B((.10, .07, .86), (s_ * (WX + .03), -.21, 0), WHITE, bevel=.012); B((1.10, .07, .10), (0, -.21, s_ * (WZ + .04)), WHITE, bevel=.012); B((.024, .05, .60), (s_ * (WX - .025), -.215, 0), BLACK, bevel=.006); B((.90, .05, .024), (0, -.215, s_ * (WZ - .015)), BLACK, bevel=.006)
for i in range(12): [cyl(.008, .012, (-.47 + i * .0855, -.25, s_ * (WZ + .052)), STEEL, n=6, group='box') for s_ in (-1, 1)]
for i in range(7): [cyl(.008, .012, (s_ * (WX + .045), -.25, -.27 + i * .09), STEEL, n=6, group='box') for s_ in (-1, 1)]
for x in (-.3, .3): [B((.05, .03, .05), (x, -.255, s_ * (WZ + .01)), BLACK, bevel=.006) for s_ in (-1, 1)]
B((.12, .002, .03), (.38, -.247, WZ + .045), YELLOW, bevel=0); B((.09, .002, .03), (-.4, -.247, WZ + .03), TAG, bevel=0)
# side ports with gloves reaching in
for s_ in (-1, 1):
    pipe(.082, .115, .03, (s_ * (WX - .02), .04, -.13), STEEL, 'X', 64, group='box'); bolts(12, .1, (s_ * (WX - .038), .04, -.13), BRUSHED, 'X', .005, .006, 'box')
    P = [Vector((s_ * (WX - .02), .04, -.13)), Vector((s_ * .38, .03, -.16)), Vector((s_ * .30, .0, -.20)), Vector((s_ * .235, -.02, -.225))]
    for k in range(17):
        t = k / 16 * 3; i = min(int(t), 2); p = P[i].lerp(P[i + 1], t - i); d = (P[i + 1] - P[i]).normalized(); r = .078 - .034 * k / 16; o = torus(r - .006, .0095, p, GREY, 'Z', 36, 'box', k=8); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    o = lathe([(0, -.05), (.036, -.046), (.043, 0), (.04, .05), (0, .056)], P[3] + Vector((-s_ * .03, -.004, -.006)), GREY, 'Z', 24, 'box'); o.rotation_euler = Vector((-s_, -.2, -.25)).to_track_quat('Z', 'Y').to_euler()
    for f in range(4): a = P[3] + Vector((-s_ * .06, -.03 + f * .02, -.012)); hose([a, a + Vector((-s_ * .035, -.002, -.006)), a + Vector((-s_ * .062, 0, -.028))], .0105, GREY, 'box')
# the wind tunnel: open frame, honeycomb and fan at the left, rails
X0, X1, H = -.235, .20, .150
for sy in (-1, 1):
    for sz in (-1, 1): B((X1 - X0, .010, .010), ((X0 + X1) / 2, sy * .115, sz * H), STEEL, bevel=.0015)
    for x in (X0, X1): B((.012, .012, 2 * H), (x, sy * .115, 0), STEEL, bevel=.0015)
B((X1 - X0, .24, .006), ((X0 + X1) / 2, 0, -H), BLACK); B((X1 - X0, .24, .006), ((X0 + X1) / 2, 0, H), BLACK); B((X1 - X0, .004, 2 * H), ((X0 + X1) / 2, .117, 0), BLACK, bevel=0)
B((.10, .25, .32), (X0 - .05, 0, 0), DARK, bevel=.008); pipe(.10, .118, .02, (X0 - .102, 0, 0), STEEL, 'X', 64, group='box'); [B((.10, .003, .012), (X0 - .05, -.127, -.10 + i * .022), BLACK, bevel=0) for i in range(6)]
B((.055, .004, .03), (X0 - .05, -.128, .10), SCREEN, bevel=0); [cyl(.004, .005, (X0 - .08 + i * .015, -.128, .055), [LEDG, LEDA, LEDG][i], n=10, bevel=0, group='box') for i in range(3)]
for i in range(5): B((.004, .004, .006 if i % 2 else .012), (X0 + .06 + i * .07, -.122, -H + .012), TAG, bevel=0)
# the sample: a rod in a clamp, charred at the tip
lathe([(0, -.25), (.030, -.25), (.030, .02), (.026, .045), (.016, .06), (0, .066)], (0, 0, 0), BLACK, 'X', 40, 'box'); cyl(.036, .03, (-.2, 0, 0), STEEL, 'X', 32, group='box'); B((.02, .02, .12), (-.2, 0, -.085), STEEL)
hose([(.16, .02, -H), (.15, .01, -.09), (.105, 0, -.045), (.085, 0, -.035)], .002, BRASS, 'box')
# cables, camera, clamps, loose tools on the floor
cyl(.03, .12, (.33, .10, .16), BLACK, 'X', 32, group='box'); cyl(.036, .02, (.265, .10, .16), STEEL, 'X', 32, group='box'); B((.05, .05, .05), (.40, .10, .16), DARK)
for a, b, r in (((X0 - .05, 0, .16), (-.38, .3, .24), .007), ((X0 - .06, .05, .16), (-.2, .33, .27), .005), ((.42, .1, .16), (.40, .33, -.1), .006), ((.2, .11, -.15), (.36, .33, -.22), .005), ((-.3, .1, -.16), (-.43, .3, -.26), .006), ((.1, .33, .27), (.4, .33, .2), .005)): cable(a, b, r, R.choice(W), .06, .05, 'box', 1, TAG)
B((.13, .09, .05), (.06, .24, -.29), WHITE); B((.09, .07, .03), (-.12, .22, -.30), BLUE); B((.05, .05, .07), (.22, .26, -.28), YELLOW)
for x in (-.3, 0, .3): B((.24, .04, .012), (x, .02, WZ - .012), STRIP)
lib.G = 'aisle2'
for y in (.02, -.98, -1.98):
    for ax in 'LRUD': face(ax, 1, y)
for s_ in (-1, 1): B((.5, .05, 2.2), (s_ * .82, -.17, 0), PANEL, group='aisle2'); B((1.2, .05, .66), (0, -.17, s_ * .76), CREAM if s_ > 0 else WHITE, group='aisle2')
for i in range(5): B((.17, .02, .10), (-.42 + i * .21, -.2, .60), R.choice((WHITE, GREY, PANEL)), group='aisle2'); B((.17, .02, .12), (-.42 + i * .21, -.2, -.62), R.choice((WHITE, GREY, PANEL)), group='aisle2'); [cyl(.012, .02, (-.42 + i * .21 + q, -.216, -.62), R.choice((BLACK, STEEL)), n=16, group='aisle2') for q in (-.04, 0, .04)]
for s_ in (-1, 1):
    for i in range(6): B((.2, .02, .26), (s_ * .76, -.2, -.8 + i * .31), R.choice((WHITE, CREAM, GREY)), group='aisle2'); B((.08, .02, .012), (s_ * .76, -.222, -.8 + i * .31), STEEL, group='aisle2')
    hose([(s_ * .6, -.2, -.45), (s_ * .6, -.26, -.42), (s_ * .6, -.26, .42), (s_ * .6, -.2, .45)], .012, BLUE, 'aisle2')
for i in range(12): s_ = R.choice((-1, 1)); cable((s_ * R.uniform(.5, .9), -.2, R.uniform(-.8, .8)), (s_ * R.uniform(.5, .9), -.2, R.uniform(-.8, .8)), R.uniform(.004, .009), R.choice(W), .1, .08, 'aisle2', 1, TAG)
laptop((-.80, -.55, .28), .75); laptop((.86, -.9, .1), -1.0)
area((0, .02, WZ - .03), (0, .02, -1), (.8, .05), 1.4, (.95, .97, 1)); area((0, -1.6, .95), (0, -.4, 0), (1.2, .3), 7, (.93, .97, 1)); flame_light(1.2)
if MODE == 'look': lights('all'); camera((.12, -1.8, .09), (0, 0, 0), 32); shot('glove', 96)
else: probe('probe_glove', (0, -.05, .1)); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'CAMERA']; join('box'); join('aisle2'); bake(bpy.data.objects['box'], 2048); bake(bpy.data.objects['aisle2'], 1024); export('glove')
