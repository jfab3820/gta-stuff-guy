"""Render a portrait still of a host: python3 stick/blender/still.py OUT.png [spp] [CS|RC]"""
import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from host import *

out = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].endswith('.png') else '/tmp/host.png'
spp = int(sys.argv[2]) if len(sys.argv) > 2 else 48
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
who = sys.argv[3] if len(sys.argv) > 3 else 'CS'
root, objs = build_host(RC if who == 'RC' else CS)
root.rotation_euler = (0, 0, -0.32 if who == 'RC' else 0.32)
# backdrop: curved wall
bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 6, 0), rotation=(math.pi / 2, 0, 0))
bpy.context.object.data.materials.append(mat('wall', '#16304d', rough=0.9))
def area(loc, energy, size, color, target=(0, 0, 2.6)):
    bpy.ops.object.light_add(type='AREA', location=loc); L = bpy.context.object
    L.data.energy = energy; L.data.size = size; L.data.color = color
    c = L.constraints.new('TRACK_TO'); e = bpy.data.objects.new('t', None); e.location = target
    bpy.context.collection.objects.link(e); c.target = e; return L
area((-4, -5, 5.5), 1500, 4, (1.0, 0.9, 0.8))
area((5, -4, 2.5), 350, 5, (0.75, 0.85, 1.0))
area((3, 4, 5), 1600, 1.5, (0.3, 0.9, 0.9))
area((-3.5, 3, 4), 900, 1.5, (1.0, 0.7, 0.4))
bpy.ops.object.light_add(type='POINT', location=(-2.5, 5.5, 3.2)); p = bpy.context.object; p.data.energy = 600; p.data.color = (0.25, 0.85, 0.85); p.data.shadow_soft_size = 1.5
bpy.ops.object.camera_add(location=(0.4, -8.2, 2.75)); cam = bpy.context.object; sc.camera = cam
cam.data.lens = 50; cam.data.dof.use_dof = True; cam.data.dof.focus_distance = 7.3; cam.data.dof.aperture_fstop = 2.8
c = cam.constraints.new('TRACK_TO'); e = bpy.data.objects.new('ct', None); e.location = (0, 0, 2.45); bpy.context.collection.objects.link(e); c.target = e
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = hexc('#0e1f33'); w.node_tree.nodes['Background'].inputs[1].default_value = 0.5
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = spp; sc.cycles.use_denoising = True
sc.render.resolution_x = 720; sc.render.resolution_y = 1280
try:
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception as ex:
    print('look', ex)
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
print('wrote', out)
