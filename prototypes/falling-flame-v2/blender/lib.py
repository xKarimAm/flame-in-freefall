# Shared tools for the draft 2 models. Units are metres, Z up, camera looks along +Y. The flame sits at the origin.
import bpy, bmesh, math, random, os, sys, numpy as np
from mathutils import Vector, Matrix, Euler
OUT = 'E:/caches/firebreak3d/out/'; os.makedirs(OUT, exist_ok=True)
PI = math.pi; R = random.Random(7)
MATS = {}   # name -> (rgb, roughness, metalness, emission)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
    s = bpy.context.scene; s.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    s.cycles.device = 'GPU'; s.cycles.use_denoising = True; s.cycles.sample_clamp_indirect = 4; s.view_settings.view_transform = 'AgX'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
def mat(name, rgb, rough=.5, metal=0., emit=0.):
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*rgb, 1); b.inputs['Emission Strength'].default_value = emit
    MATS[name] = (rgb, rough, metal, emit); return m
def std():
    m = dict(cream=mat('cream', (.62, .59, .50), .42), white=mat('white', (.72, .73, .74), .5), steel=mat('steel', (.62, .61, .59), .24, 1), brushed=mat('brushed', (.40, .39, .37), .42, 1),
        black=mat('black', (.018, .018, .02), .38), rubber=mat('rubber', (.03, .033, .04), .7), navy=mat('navy', (.02, .05, .12), .45), grey=mat('grey', (.22, .23, .25), .5), dark=mat('dark', (.06, .063, .07), .55),
        tag=mat('tag', (.8, .8, .78), .7), yellow=mat('yellow', (.85, .55, .02), .5), red=mat('red', (.5, .03, .03), .5), green=mat('green', (.02, .22, .1), .4), blue=mat('blue', (.03, .14, .42), .45),
        brass=mat('brass', (.6, .42, .16), .3, 1), wire=mat('wire', (.35, .36, .37), .6), orange=mat('orange', (.6, .2, .03), .6))
    g = globals(); g.update({k.upper(): v for k, v in m.items()})
    g['STRIP'] = mat('strip', (.9, .95, 1), .5, 0, 14)
    g['SCREEN'] = mat('screen', (.10, .19, .36), .4, 0, 5)
    g['LEDG'] = mat('ledg', (.1, 1, .35), .4, 0, 12)
    g['LEDA'] = mat('leda', (1, .5, .08), .4, 0, 12)
    g['PANEL'] = mat('panel', (.34, .36, .38), .5)
    g['W'] = [WIRE, WIRE, BLACK, RUBBER, WIRE, RUBBER, NAVY]
    return {k: v for k, v in g.items() if k.isupper() and isinstance(v, bpy.types.Material)} | {'W': g['W']}
def done(o, m, bevel=0, seg=2, group='main', angle=40):
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.material_index = 0
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(35); b.harden_normals = True
    bpy.context.view_layer.objects.active = o; o['g'] = group
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(angle)); return o
def new(name, me): o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def box(size, loc, m, rot=(0, 0, 0), bevel=.003, group='main', seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts); me = bpy.data.meshes.new('box'); bm.to_mesh(me); bm.free()
    o = new('box', me); o.location = loc; o.rotation_euler = rot; return done(o, m, min(bevel, min(size) * .45), seg, group)
def lathe(profile, loc, m, axis='Y', n=48, group='main', bevel=0, arc=2 * PI, start=0):
    # profile: list of (radius, height along axis)
    bm = bmesh.new(); rings = []; full = arc > 2 * PI - 1e-4; k = n if full else n + 1
    for r, h in profile:
        rings.append([bm.verts.new((r * math.cos(start + arc * i / n), r * math.sin(start + arc * i / n), h)) for i in range(k)] if r > 1e-6 else [bm.verts.new((0, 0, h))])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % k; q = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]; q = list(dict.fromkeys(q))
            if len(q) > 2: bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('lathe'); bm.to_mesh(me); bm.free(); o = new('lathe', me)
    o.location = loc; o.rotation_euler = {'Z': (0, 0, 0), 'Y': (PI / 2, 0, 0), 'X': (0, PI / 2, 0)}[axis]; return done(o, m, bevel, 2, group)
def cyl(r, h, loc, m, axis='Y', n=24, bevel=.002, group='main'): return lathe([(0, -h / 2), (r, -h / 2), (r, h / 2), (0, h / 2)], loc, m, axis, n, group, min(bevel, r * .3, h * .3))
def pipe(r0, r1, h, loc, m, axis='Y', n=64, bevel=.002, group='main'):
    return lathe([(r0, -h / 2), (r1, -h / 2), (r1, h / 2), (r0, h / 2), (r0, -h / 2)], loc, m, axis, n, group, bevel)
def torus(rr, r, loc, m, axis='Y', n=72, group='main', arc=2 * PI, start=0, k=12): return lathe([(rr + r * math.cos(t * 2 * PI / k), r * math.sin(t * 2 * PI / k)) for t in range(k + 1)], loc, m, axis, n, group, 0, arc, start)
def hose(pts, r, m, group='main', res=5, bev=3):
    c = bpy.data.curves.new('hose', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = bev; c.resolution_u = res; c.use_fill_caps = True; s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for b, p in zip(s.bezier_points, pts): b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'
    t = new('t', c); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(t.evaluated_get(dg)); bpy.data.objects.remove(t); return done(new('hose', me), m, 0, 2, group, 60)
def cable(a, b, r, m, sag=.05, out=.06, group='main', tags=1, tagm=None):
    a, b = Vector(a), Vector(b); mid = (a + b) / 2 + Vector((R.uniform(-.03, .03), -out * R.uniform(.6, 1.3), -sag * R.uniform(.5, 1.4)))
    hose([a, a.lerp(mid, .5) + Vector((R.uniform(-.015, .015), -out * .5, R.uniform(-.01, .02))), mid, b.lerp(mid, .5) + Vector((R.uniform(-.015, .015), -out * .5, 0)), b], r, m, group)
    if tagm:
        for _ in range(tags):
            p = a.lerp(mid, R.uniform(.5, 1)); box((.022, .0008, .014), p + Vector((0, -out * .35 - r, 0)), tagm, (R.uniform(-.5, .5), R.uniform(-.7, .7), R.uniform(-.5, .5)), 0, group)
def bolts(n, rr, loc, m, axis='Y', r=.006, h=.008, group='main', start=0):
    for i in range(n):
        a = start + 2 * PI * i / n; d = {'Y': (math.cos(a) * rr, 0, math.sin(a) * rr), 'X': (0, math.cos(a) * rr, math.sin(a) * rr), 'Z': (math.cos(a) * rr, math.sin(a) * rr, 0)}[axis]
        cyl(r, h, Vector(loc) + Vector(d), m, axis, 6, .001, group)
def area(loc, target, size, power, rgb=(1, 1, 1), tag='station'):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.color = rgb; l.shape = 'RECTANGLE'; l.size, l.size_y = size; o = new('light', l); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o['light'] = tag; return o
def flame_light(power=4, loc=(0, 0, 0), r=.03):
    l = bpy.data.lights.new('f', 'POINT'); l.energy = power; l.shadow_soft_size = r; o = new('flame', l); o.location = loc; o['light'] = 'flame'; return o
def lights(tag):
    for o in bpy.data.objects:
        if 'light' in o: o.hide_render = o['light'] != tag and tag != 'all'
def camera(loc, target, fov=32, size=(1280, 800)):
    c = bpy.data.cameras.new('c'); c.angle = math.radians(fov * size[0] / size[1]); o = new('cam', c); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); s = bpy.context.scene; s.camera = o; s.render.resolution_x, s.render.resolution_y = size; return o
def shot(name, samples=96):
    s = bpy.context.scene; s.cycles.samples = samples; s.render.image_settings.file_format = 'JPEG'; s.render.filepath = OUT + name + '.jpg'; bpy.ops.render.render(write_still=True)
def probe(name, loc, tag='station'):
    s = bpy.context.scene; c = bpy.data.cameras.new('p'); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; o = new('p', c); o.location = loc; o.rotation_euler = (PI / 2, 0, 0); s.camera = o; lights(tag)
    s.render.resolution_x, s.render.resolution_y = 512, 256; s.cycles.samples = 256; s.render.image_settings.file_format = 'HDR'; s.render.filepath = OUT + name + '.hdr'; bpy.ops.render.render(write_still=True)
def join(group):
    bpy.context.view_layer.update()
    # one mesh per group. uv0 = (roughness, metalness, or 2 for something that glows); vertex colour = base colour; uv1 = light atlas
    os_ = [o for o in bpy.data.objects if o.type == 'MESH' and o.get('g') == group]; dg = bpy.context.evaluated_depsgraph_get(); out = []
    for o in os_:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(o.matrix_world); o.matrix_world.determinant() < 0 and me.flip_normals(); rgb, ro, mt, em = MATS[me.materials[0].name]
        while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
        while me.color_attributes: me.color_attributes.remove(me.color_attributes[0])
        n = len(me.loops); u = me.uv_layers.new(name='pbr'); u.data.foreach_set('uv', np.tile(np.array([ro, 2. if em else mt], 'f'), n)); c = me.color_attributes.new('col', 'FLOAT_COLOR', 'CORNER'); c.data.foreach_set('color', np.tile(np.array([*rgb, 1], 'f'), n)); me.uv_layers.new(name='atlas')
        out.append(new(group, me))
    for o in os_: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in out: o.select_set(True)
    bpy.context.view_layer.objects.active = out[0]
    if len(out) > 1: bpy.ops.object.join()
    o = out[0]; o.name = group; o['g'] = group; print('GROUP', group, len(os_), 'parts', len(o.data.polygons), 'faces'); return o
def bake(o, res, samples=384, ao_dist=.35):
    # one picture for all light: red = station light, green = flame light, blue = how open the spot is. Square-root coded; the scale is printed.
    s = bpy.context.scene; me = o.data; me.uv_layers.active = me.uv_layers['atlas']; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=1.6 / res, area_weight=0, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new('bake_' + o.name, res, res, float_buffer=True, alpha=False)
    for m in {m.name: m for m in me.materials}.values():
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t; t.select = True
    s.cycles.samples = samples; s.render.bake.margin = 6; s.render.bake.use_pass_color = False; s.render.bake.use_pass_direct = s.render.bake.use_pass_indirect = True; ch = []; sc = []
    s.world.light_settings.distance = ao_dist
    for tag in ('station', 'flame', 'ao'):
        lights('all' if tag == 'ao' else tag); bpy.ops.object.bake(type='AO' if tag == 'ao' else 'DIFFUSE'); a = np.empty(res * res * 4, 'f'); img.pixels.foreach_get(a); a = a.reshape(-1, 4)[:, :3].mean(1); k = 1. if tag == 'ao' else max(float(np.percentile(a[a > 0], 99.7)) if (a > 0).any() else 1, 1e-4)
        ch.append(np.sqrt(np.clip(a / k, 0, 1))); sc.append(round(k, 4))
    px = np.ones((res * res, 4), 'f'); px[:, 0], px[:, 1], px[:, 2] = ch
    r = bpy.data.images.new('lm', res, res, alpha=False); r.colorspace_settings.name = 'Non-Color'; r.pixels.foreach_set(px.ravel()); r.filepath_raw = OUT + 'lm_' + o.name + '.png'; r.file_format = 'PNG'; r.save(); print('BAKED', o.name, res, 'scale station, flame', sc[:2])
    open(OUT + 'scale_%s.json' % o.name, 'w').write(str(sc[:2]))   # the page multiplies by this, so every mesh ends up at its true brightness
def export(name):
    bpy.ops.object.select_all(action='DESELECT'); keep = [o for o in bpy.data.objects if o.type == 'MESH']
    m = bpy.data.materials.new('x'); 
    for o in keep: o.select_set(True); o.data.materials.clear(); o.data.materials.append(m); o.data.color_attributes.active_color_index = 0
    bpy.ops.export_scene.gltf(filepath=OUT + name + '.glb', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='PLACEHOLDER', export_tangents=False, export_apply=False, export_draco_mesh_compression_enable=True, export_draco_texcoord_quantization=14, export_draco_position_quantization=15); print('EXPORTED', name, round(os.path.getsize(OUT + name + '.glb') / 1e6, 1), 'MB')

G = 'aisle'; w = 1.06
def face(ax, sgn, y0):
    # one rack front, 1 m along the aisle, built flat then turned onto its wall
    n0 = set(bpy.data.objects); z = -.98; box((.97, .05, 1.98), (0, .03, 0), PANEL if R.random() < .5 else CREAM, group=G, bevel=.006)
    while z < .9:
        h = R.choice((.16, .22, .30, .42)); h = min(h, .97 - z); k = R.random(); m = R.choice((WHITE, CREAM, GREY, PANEL)); split = R.random() < .4 and h < .4
        for x, ww in (((-.235, .455), (.235, .455)) if split else ((0, .93),)):
            box((ww, .03, h - .012), (x, -.012, z + h / 2), m, bevel=.005, group=G)
            if k < .45: box((.12, .02, .018), (x, -.035, z + h / 2), STEEL, bevel=.004, group=G); 
            elif k < .65: [box((ww * .8, .004, .006), (x, -.029, z + .03 + j * .018), BLACK, bevel=0, group=G) for j in range(int((h - .05) / .018))]
            elif k < .8: [cyl(.016, .03, (x - .15 + j * .06, -.035, z + h * .5), STEEL, n=16, group=G) for j in range(5)]
            for sx in (-1, 1): [cyl(.005, .004, (x + sx * (ww / 2 - .018), -.029, z + q), BLACK, n=8, bevel=0, group=G) for q in (.02, h - .032)]
            if R.random() < .5: cyl(.004, .006, (x + ww * .4, -.03, z + h * .7), R.choice((LEDG, LEDG, LEDA)), n=8, bevel=0, group=G)
            if R.random() < .5: box((.06, .001, .03), (x + R.uniform(-.1, .1), -.0285, z + h * .8), TAG, bevel=0, group=G)
        z += h
    for sx in (-1, 1): hose([(sx * .47, -.02, -.8), (sx * .47, -.075, -.76), (sx * .47, -.075, .0), (sx * .47, -.075, .3), (sx * .47, -.02, .34)], .011, R.choice((BLUE, YELLOW)), G)
    for _ in range(4): x = R.uniform(-.4, .4); cable((x, -.03, R.uniform(-.7, .8)), (R.uniform(-.45, .45), -.03, R.uniform(-.7, .8)), R.uniform(.004, .008), R.choice(W), .08, .1, G, 1, TAG)
    turn = {'L': Matrix.Translation((-w, y0, 0)) @ Matrix.Rotation(PI / 2, 4, 'Z'), 'R': Matrix.Translation((w, y0, 0)) @ Matrix.Rotation(-PI / 2, 4, 'Z'), 'U': Matrix.Translation((0, y0, w)) @ Matrix.Rotation(PI / 2, 4, 'Z') @ Matrix.Rotation(PI / 2, 4, 'Y') @ Matrix.Rotation(-PI / 2, 4, 'Z') , 'D': Matrix.Translation((0, y0, -w)) @ Matrix.Rotation(PI / 2, 4, 'Z') @ Matrix.Rotation(-PI / 2, 4, 'Y') @ Matrix.Rotation(-PI / 2, 4, 'Z')}[ax]
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - n0: o.matrix_world = turn @ o.matrix_world
def laptop(loc, rz, tilt=.15):
    n0 = set(bpy.data.objects); box((.34, .016, .24), (0, 0, 0), BLACK, bevel=.006, group=G); box((.31, .002, .2), (0, -.009, 0), SCREEN, bevel=0, group=G); box((.34, .22, .016), (0, -.12, -.125), BLACK, bevel=.006, group=G); bpy.context.view_layer.update(); T = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X')
    for o in set(bpy.data.objects) - n0: o.matrix_world = T @ o.matrix_world
