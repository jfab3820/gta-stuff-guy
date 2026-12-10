"""Common Sense hosts built in Blender (bpy). Lesson 2 of school/3D.

Shapes are fused primitives (voxel remesh) for a soft vinyl-toy look,
then smoothed. Run with: python3 stick/blender/still.py
"""
import bpy, math
from mathutils import Vector

def hexc(h, a=1.0):
    h = h.lstrip('#'); r, g, b = (int(h[i:i+2], 16) / 255 for i in (0, 2, 4))
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b), a)

def mat(name, color, rough=0.5, sss=0.0, coat=0.0, sheen=0.0, metal=0.0, emit=None, es=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = hexc(color) if isinstance(color, str) else color
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (1.0, 0.35, 0.2)
        b.inputs["Subsurface Scale"].default_value = 0.08
    if coat: b.inputs["Coat Weight"].default_value = coat
    if sheen: b.inputs["Sheen Weight"].default_value = sheen
    if emit:
        b.inputs["Emission Color"].default_value = hexc(emit); b.inputs["Emission Strength"].default_value = es
    return m

def sph(loc, scale, rot=(0, 0, 0), seg=40):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = scale; return o

def cyl(loc, r, depth, rot=(0, 0, 0), verts=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    return bpy.context.object

def rod(p1, p2, r, m, verts=16):
    p1, p2 = Vector(p1), Vector(p2); d = p2 - p1
    o = cyl((p1 + p2) / 2, r, d.length, verts=verts)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    o.data.materials.append(m); return o

def capsule(p1, p2, r):
    """Fusable capsule: cylinder plus end spheres."""
    p1, p2 = Vector(p1), Vector(p2); d = p2 - p1
    o = cyl((p1 + p2) / 2, r, d.length, verts=32)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    return [o, sph(p1, (r, r, r)), sph(p2, (r, r, r))]

def select_only(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

def fuse(objs, name, voxel=0.02, smooth=10, factor=0.6):
    select_only(objs); bpy.ops.object.join()
    o = bpy.context.object; o.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel
    bpy.ops.object.modifier_apply(modifier='r')
    m = o.modifiers.new('s', 'SMOOTH'); m.factor = factor; m.iterations = smooth
    bpy.ops.object.modifier_apply(modifier='s')
    bpy.ops.object.shade_smooth()
    return o

def curve(name, pts, bevel, m, flat=1.0):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    cu.bevel_depth = bevel; cu.bevel_resolution = 4; cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o)
    o.data.materials.append(m); o.scale = (1, 1, flat)
    return o

def eye_mat(name, iris):
    """Sphere eye: pupil, iris ring and white, by distance from the eye's forward (-Y) axis."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.08; b.inputs["Coat Weight"].default_value = 1.0
    tc = N.new("ShaderNodeTexCoord"); sx = N.new("ShaderNodeSeparateXYZ")
    L.new(tc.outputs["Object"], sx.inputs[0])
    # radial distance in the X/Z plane, only on the front half
    cx = N.new("ShaderNodeCombineXYZ"); L.new(sx.outputs[0], cx.inputs[0]); L.new(sx.outputs[2], cx.inputs[2])
    ln = N.new("ShaderNodeVectorMath"); ln.operation = 'LENGTH'; L.new(cx.outputs[0], ln.inputs[0])
    front = N.new("ShaderNodeMath"); front.operation = 'LESS_THAN'; front.inputs[1].default_value = 0.0
    L.new(sx.outputs[1], front.inputs[0])
    d = N.new("ShaderNodeMath"); d.operation = 'ADD'; L.new(ln.outputs[1], d.inputs[0])
    inv = N.new("ShaderNodeMath"); inv.operation = 'MULTIPLY'; inv.inputs[1].default_value = 2.0
    one = N.new("ShaderNodeMath"); one.operation = 'SUBTRACT'; one.inputs[0].default_value = 1.0
    L.new(front.outputs[0], one.inputs[1]); L.new(one.outputs[0], inv.inputs[0]); L.new(inv.outputs[0], d.inputs[1])
    cr = N.new("ShaderNodeValToRGB"); ramp = cr.color_ramp; ramp.interpolation = 'EASE'
    ramp.elements[0].position = 0.0; ramp.elements[0].color = hexc('#0a0605')
    ramp.elements[1].position = 0.30; ramp.elements[1].color = hexc(iris)
    e = ramp.elements.new(0.52); e.color = hexc(iris)
    e2 = ramp.elements.new(0.56); e2.color = hexc('#1a1210')
    e3 = ramp.elements.new(0.60); e3.color = hexc('#f4f1ec')
    e4 = ramp.elements.new(1.0); e4.color = hexc('#f4f1ec')
    pe = ramp.elements.new(0.17); pe.color = hexc('#0a0605')
    L.new(d.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], b.inputs["Base Color"])
    return m

def suit_mat(name, top, tie):
    """Jacket with a white shirt V and a tie, drawn by object coordinates on the torso."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.62; b.inputs["Sheen Weight"].default_value = 0.4
    tc = N.new("ShaderNodeTexCoord"); sx = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Object"], sx.inputs[0])
    ax = N.new("ShaderNodeMath"); ax.operation = 'ABSOLUTE'; L.new(sx.outputs[0], ax.inputs[0])
    # V opening: |x| < (z - z0) * k, front only
    zz = N.new("ShaderNodeMath"); zz.operation = 'SUBTRACT'; zz.inputs[1].default_value = -0.15; L.new(sx.outputs[2], zz.inputs[0])
    k = N.new("ShaderNodeMath"); k.operation = 'MULTIPLY'; k.inputs[1].default_value = 0.55; L.new(zz.outputs[0], k.inputs[0])
    inV = N.new("ShaderNodeMath"); inV.operation = 'LESS_THAN'; L.new(ax.outputs[0], inV.inputs[0]); L.new(k.outputs[0], inV.inputs[1])
    fr = N.new("ShaderNodeMath"); fr.operation = 'LESS_THAN'; fr.inputs[1].default_value = -0.1; L.new(sx.outputs[1], fr.inputs[0])
    v = N.new("ShaderNodeMath"); v.operation = 'MULTIPLY'; L.new(inV.outputs[0], v.inputs[0]); L.new(fr.outputs[0], v.inputs[1])
    # lapel band just outside the V
    k2 = N.new("ShaderNodeMath"); k2.operation = 'ADD'; k2.inputs[1].default_value = 0.13; L.new(k.outputs[0], k2.inputs[0])
    inL = N.new("ShaderNodeMath"); inL.operation = 'LESS_THAN'; L.new(ax.outputs[0], inL.inputs[0]); L.new(k2.outputs[0], inL.inputs[1])
    lap = N.new("ShaderNodeMath"); lap.operation = 'MULTIPLY'; L.new(inL.outputs[0], lap.inputs[0]); L.new(fr.outputs[0], lap.inputs[1])
    # tie: narrow band inside the V
    tw = N.new("ShaderNodeMath"); tw.operation = 'LESS_THAN'; tw.inputs[1].default_value = 0.1; L.new(ax.outputs[0], tw.inputs[0])
    t = N.new("ShaderNodeMath"); t.operation = 'MULTIPLY'; L.new(tw.outputs[0], t.inputs[0]); L.new(v.outputs[0], t.inputs[1])
    m1 = N.new("ShaderNodeMix"); m1.data_type = 'RGBA'; m1.inputs[6].default_value = hexc(top); m1.inputs[7].default_value = hexc('#122843')
    L.new(lap.outputs[0], m1.inputs[0])
    m2 = N.new("ShaderNodeMix"); m2.data_type = 'RGBA'; m2.inputs[7].default_value = hexc('#f2f0ea')
    L.new(m1.outputs[2], m2.inputs[6]); L.new(v.outputs[0], m2.inputs[0])
    m3 = N.new("ShaderNodeMix"); m3.data_type = 'RGBA'; m3.inputs[7].default_value = hexc(tie)
    L.new(m2.outputs[2], m3.inputs[6]); L.new(t.outputs[0], m3.inputs[0])
    L.new(m3.outputs[2], b.inputs["Base Color"])
    return m

CS = dict(skin='#e9b48f', top='#1B3A5C', hair='#2b2230', iris='#5a3a22', tie='#e0392f', glasses='#14161c')

def build_host(P, origin=(0, 0, 0)):
    """Returns the list of objects, parented to an empty at origin. Head center is at z=3."""
    skin = mat('skin', P['skin'], rough=0.45, sss=0.25)
    hairm = mat('hair', P['hair'], rough=0.55, sheen=0.25)
    dark = mat('lip', '#7a3a34', rough=0.4)
    objs = []
    H = Vector((0, 0, 3))
    # head
    parts = [sph(H + Vector((0, 0.05, 0.12)), (1.0, 1.02, 1.05)),
             sph(H + Vector((0, -0.18, -0.28)), (0.9, 0.82, 0.78)),
             sph(H + Vector((0, -0.42, -0.66)), (0.52, 0.42, 0.34)),
             sph(H + Vector((0.44, -0.5, -0.3)), (0.36, 0.3, 0.3)),
             sph(H + Vector((-0.44, -0.5, -0.3)), (0.36, 0.3, 0.3)),
             sph(H + Vector((0, -0.98, -0.16)), (0.15, 0.15, 0.17)),
             sph(H + Vector((0.97, 0.05, -0.08)), (0.13, 0.2, 0.26)),
             sph(H + Vector((-0.97, 0.05, -0.08)), (0.13, 0.2, 0.26)),
             cyl(H + Vector((0, 0.08, -1.25)), 0.27, 0.9)]
    head = fuse(parts, 'head', voxel=0.016, smooth=14); head.modifiers.new('sub', 'SUBSURF').levels = 1
    head.data.materials.append(skin); objs.append(head)
    # eyes
    em = eye_mat('eye', P['iris'])
    for sx in (1, -1):
        e = sph(H + Vector((0.36 * sx, -0.83, 0.04)), (0.2, 0.2, 0.2), seg=48)
        bpy.ops.object.shade_smooth(); e.rotation_euler = (0, 0, -0.12 * sx); e.data.materials.append(em); objs.append(e)
        # upper lid: a cap of a slightly bigger sphere
        lid = sph(H + Vector((0.36 * sx, -0.83, 0.04)), (0.215, 0.215, 0.215), rot=(0.28, 0, -0.12 * sx), seg=48)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
        for v in lid.data.vertices: v.select = v.co.z < 0.38
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='VERT'); bpy.ops.object.mode_set(mode='OBJECT')
        s = lid.modifiers.new('t', 'SOLIDIFY'); s.thickness = 0.02
        bpy.ops.object.shade_smooth(); lid.data.materials.append(skin); objs.append(lid)
        # brow
        b = curve('brow', [H + Vector((0.16 * sx, -0.98, 0.38)), H + Vector((0.38 * sx, -0.99, 0.47)), H + Vector((0.58 * sx, -0.88, 0.42))], 0.045, hairm)
        objs.append(b)
    # mouth: a smile line
    objs.append(curve('mouth', [H + Vector((-0.2, -0.93, -0.47)), H + Vector((0, -0.99, -0.55)), H + Vector((0.2, -0.93, -0.47))], 0.022, dark))
    # hair volume
    hp = [sph(H + Vector((0, 0.14, 0.5)), (1.05, 1.06, 0.8)),
          sph(H + Vector((0, 0.62, 0.02)), (0.94, 0.52, 0.82)),
          sph(H + Vector((0.92, 0.22, 0.4)), (0.16, 0.48, 0.3)),
          sph(H + Vector((-0.92, 0.22, 0.4)), (0.16, 0.48, 0.3)),
          # one big front swoop from the part (screen left) across the forehead
          sph(H + Vector((0.12, -0.6, 0.78)), (0.82, 0.4, 0.3), rot=(0.42, -0.18, 0.12)),
          sph(H + Vector((-0.52, -0.5, 0.86)), (0.42, 0.42, 0.26), rot=(0.2, 0.3, 0.0))]
    hair = fuse(hp, 'hair', voxel=0.014, smooth=12, factor=0.6)
    d = hair.modifiers.new('d', 'DISPLACE'); tx = bpy.data.textures.new('clump', 'CLOUDS'); tx.noise_scale = 0.6; d.texture = tx; d.strength = 0.012
    hair.modifiers.new('sub', 'SUBSURF').levels = 1
    hair.data.materials.append(hairm); objs.append(hair)
    # body (bust)
    bp = [sph((0, 0.12, 0.95), (0.96, 0.55, 1.15)), cyl((0, 0.12, 0.2), 0.9, 1.0)]
    bp[1].scale = (1, 0.6, 1)
    for sx in (1, -1):
        bp += capsule((0.25 * sx, 0.1, 1.85), (1.02 * sx, 0.12, 1.62), 0.26)
        bp += capsule((1.02 * sx, 0.12, 1.55), (1.1 * sx, 0.0, 0.3), 0.27)
    body = fuse(bp, 'body', voxel=0.022, smooth=14); body.modifiers.new('sub', 'SUBSURF').levels = 1
    body.data.materials.append(suit_mat('suit', P['top'], P['tie'])); objs.append(body)
    shirt = mat('shirt', '#f2f0ea', rough=0.6, sheen=0.3)
    for sx in (1, -1):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0.16 * sx, -0.32, 1.98), rotation=(0.45, 0.0, 0.55 * sx))
        c = bpy.context.object; c.scale = (0.24, 0.05, 0.16)
        bv = c.modifiers.new('b', 'BEVEL'); bv.width = 0.03; bv.segments = 3; c.data.materials.append(shirt); objs.append(c)
    if P.get('tie'):
        tm = mat('tie', P['tie'], rough=0.45, sheen=0.3)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -0.42, 1.86), rotation=(0.35, 0, 0))
        k = bpy.context.object; k.scale = (0.13, 0.08, 0.12)
        bv = k.modifiers.new('b', 'BEVEL'); bv.width = 0.04; bv.segments = 3; k.data.materials.append(tm); objs.append(k)
    # glasses
    if P.get('glasses'):
        gm = mat('glasses', P['glasses'], rough=0.25, coat=0.6)
        for sx in (1, -1):
            bpy.ops.mesh.primitive_torus_add(major_radius=0.25, minor_radius=0.022, location=H + Vector((0.37 * sx, -1.0, 0.05)), rotation=(math.pi / 2, 0, 0))
            r = bpy.context.object; r.scale = (1.05, 1, 0.85); r.data.materials.append(gm); objs.append(r)
            objs.append(rod(H + Vector((0.62 * sx, -0.98, 0.1)), H + Vector((0.93 * sx, -0.1, 0.02)), 0.018, gm))
        br = cyl(H + Vector((0, -1.02, 0.1)), 0.02, 0.24, rot=(0, math.pi / 2, 0)); br.data.materials.append(gm); objs.append(br)
    root = bpy.data.objects.new('host_root', None); bpy.context.collection.objects.link(root)
    for o in objs: o.parent = root
    root.location = origin
    return root, objs
