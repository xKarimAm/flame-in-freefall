# NASA's station model, made light enough for a web page: one mesh per material, smaller pictures, compressed.
import bpy, os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath='E:/caches/firebreak3d/raw/iss.glb')
ms = [o for o in bpy.data.objects if o.type == 'MESH']; d = next(o for o in ms if 'Destiny' in o.name); c = sum((d.matrix_world @ Vector(v) for v in d.bound_box), Vector()) / 8
print('ISS destiny centre', [round(x, 2) for x in c], 'images', len(bpy.data.images), 'materials', len(bpy.data.materials))
for o in ms: mw = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy(); o.data.transform(mw); o.matrix_world.identity()
for o in list(bpy.data.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o)
seen = {}
for i in bpy.data.images:
    if not i.size[0]: continue
    if max(i.size) > 1024: i.scale(1024, 1024 * i.size[1] // i.size[0])
bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = 'iss'
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
n = [o for o in bpy.data.objects if o.type == 'MESH']; print('ISS meshes now', len(n))
f = 'E:/caches/firebreak3d/out/iss.glb'; bpy.ops.export_scene.gltf(filepath=f, export_image_format='WEBP', export_image_quality=80, export_draco_mesh_compression_enable=True, export_yup=True); print('ISS MB', round(os.path.getsize(f) / 1e6, 1))
