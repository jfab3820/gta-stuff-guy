"""Common Sense hosts built in Blender (bpy). Lessons 2 and 3 of school/3D.

Shapes are fused primitives (voxel remesh) for a soft vinyl-toy look,
then smoothed. Run with: python3 stick/blender/still.py
"""
import bpy, math
from mathutils import Vector, Matrix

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
    m1 = N.new("ShaderNodeMix"); m1.data_type = 'RGBA'; m1.inputs[6].default_value = hexc(top); m1.inputs[7].default_value = hexc(top)
    L.new(lap.outputs[0], m1.inputs[0])
    m2 = N.new("ShaderNodeMix"); m2.data_type = 'RGBA'; m2.inputs[7].default_value = hexc('#f2f0ea')
    L.new(m1.outputs[2], m2.inputs[6]); L.new(v.outputs[0], m2.inputs[0])
    m3 = N.new("ShaderNodeMix"); m3.data_type = 'RGBA'; m3.inputs[7].default_value = hexc('#f2f0ea')
    L.new(m2.outputs[2], m3.inputs[6]); L.new(t.outputs[0], m3.inputs[0])
    L.new(m3.outputs[2], b.inputs["Base Color"])
    return m


def taper_curve(name, pts):
    """Taper profile: x runs 0..1 along the clump, y is the radius factor."""
    cu = bpy.data.curves.new(name, 'CURVE'); sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for bp, (x, y) in zip(sp.bezier_points, pts):
        bp.co = (x, y, 0); bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); o.hide_render = True; o.hide_viewport = True
    return o

def ellipse_curve(name, w, t, n=16):
    cu = bpy.data.curves.new(name, 'CURVE'); sp = cu.splines.new('POLY'); sp.points.add(n - 1)
    for i, pt in enumerate(sp.points):
        a = 2 * math.pi * i / n; pt.co = (w * math.cos(a), t * math.sin(a), 0, 1)
    sp.use_cyclic_u = True
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); o.hide_render = True; o.hide_viewport = True
    return o

def hair_clumps(H, m):
    """Stylized hair: a cap plus tapered, flattened clumps laid on the skull (lesson 3)."""
    objs = []
    C = H + Vector((0, 0.08, 0.2)); R = Vector((1.04, 1.06, 1.0))
    def S(az, el, lift=0.0):
        a, e = math.radians(az), math.radians(el)
        d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
        return C + Vector((d.x * R.x, d.y * R.y, d.z * R.z)) * (1.0 + lift)
    tap = taper_curve('hair_taper', [(0, 0.55), (0.3, 1.0), (0.75, 0.7), (1.0, 0.0)])
    prof = ellipse_curve('hair_prof', 0.2, 0.085)
    paths = []
    # top mass, right of the part: from the crown forward, tips flick to screen right
    for i, az in enumerate([-22, -6, 10, 26, 42, 58]):
        q = 0.16 if i < 3 else 0.09
        paths.append([S(170 + 12 * i, 74, 0.02), S(az - 10, 84, q * 0.6), S(az, 52, q), S(az + 14, 32, q * 0.7), S(az + 26, 24, 0.03)])
    # left of the part: sweeps down toward the ear
    for az in (-48, -62, -76):
        paths.append([S(-30, 80, 0.03), S(az, 62, 0.08), S(az - 10, 40, 0.06), S(az - 16, 22, 0.02)])
    # front-left: covers the forehead corner left of the part
    paths.append([S(-28, 78, 0.03), S(-34, 56, 0.08), S(-48, 36, 0.05), S(-62, 26, 0.02)])
    paths.append([S(-38, 74, 0.03), S(-52, 52, 0.07), S(-70, 34, 0.04), S(-86, 22, 0.02)])
    paths.append([S(-60, 70, 0.03), S(-80, 48, 0.06), S(-96, 30, 0.03), S(-104, 16, 0.02)])
    # sides
    for sx in (1, -1):
        for az in (88, 100, 112, 124):
            paths.append([S(sx * az, 66, 0.04), S(sx * (az - 4), 40, 0.05), S(sx * (az - 10), 14, 0.02)])
    # back
    for off in (-56, -28, 0, 28, 56):
        paths.append([S(180 + off * 0.5, 80, 0.03), S(180 + off, 45, 0.05), S(180 + off * 1.1, 5, 0.03)])
    for i, pts in enumerate(paths):
        o = curve('clump%d' % i, pts, 0.0, m)
        o.data.bevel_mode = 'OBJECT'; o.data.bevel_object = prof; o.data.taper_object = tap
        o.data.twist_mode = 'MINIMUM'; o.data.use_fill_caps = True; o.data.resolution_u = 16
        objs.append(o)
    return objs

def strip(name, inner, outer, m, target, thick=0.035, gap=0.012):
    """A flat panel between two edge lines, projected onto the target along Y (lapels, tie)."""
    me = bpy.data.meshes.new(name); n = len(inner)
    me.from_pydata([tuple(v) for v in inner] + [tuple(v) for v in outer], [],
                   [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)])
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    s = o.modifiers.new('sd', 'SUBSURF'); s.subdivision_type = 'SIMPLE'; s.levels = s.render_levels = 3
    w = o.modifiers.new('sw', 'SHRINKWRAP'); w.wrap_method = 'PROJECT'; w.use_project_y = True
    w.use_negative_direction = True; w.use_positive_direction = True; w.target = target; w.offset = gap + thick / 2
    so = o.modifiers.new('so', 'SOLIDIFY'); so.thickness = thick; so.offset = 0
    b = o.modifiers.new('sm', 'SUBSURF'); b.levels = b.render_levels = 1
    o.data.materials.append(m); select_only([o]); bpy.ops.object.shade_smooth()
    return o

def mitten(wrist, fwd, skin):
    """Mitten hand: palm, finger mass and a thumb, fused. Local +Y is the finger direction, +Z the thumb side."""
    parts = [sph((0, 0.15, 0), (0.085, 0.17, 0.15)),
             sph((0.0, 0.31, -0.01), (0.075, 0.13, 0.135), rot=(0.25, 0, 0))]
    parts += capsule((0.0, 0.08, 0.08), (-0.02, 0.2, 0.2), 0.052)
    h = fuse(parts, 'hand', voxel=0.01, smooth=10)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    h.modifiers.new('sub', 'SUBSURF').levels = 1
    h.rotation_mode = 'QUATERNION'; h.rotation_quaternion = Vector(fwd).normalized().to_track_quat('Y', 'Z')
    h.location = wrist; h.data.materials.append(skin)
    return h

CS = dict(skin='#e9b48f', top='#1B3A5C', hair='#2b2230', iris='#5a3a22', tie='#e0392f', glasses='#14161c', lid=0.72)
# Reality Check: original character, teal blazer, warm brown bob, open eyes with lashes
RC = dict(skin='#c98d6b', top='#2fa3a3', hair='#5a2e1e', iris='#3b6b4a', tie=None, glasses=None,
          hair_style='bob', lashes=True, lid=0.82, eye_r=0.215, jaw=(0.46, 0.38, 0.3), cheek=(0.33, 0.28, 0.28),
          nose=(0.12, 0.12, 0.13), lip='#b4474f', brow_w=0.032, brow_arch=0.05, sw=0.9, earrings='#e8c25a')

def hair_bob(H, m):
    """Chin-length bob: cap, side-swept bangs, and clumps that fall to the jaw and curl in (lesson 4)."""
    objs = []
    C = H + Vector((0, 0.08, 0.2)); R = Vector((1.05, 1.07, 1.0))
    def S(az, el, lift=0.0):
        a, e = math.radians(az), math.radians(el)
        d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
        return C + Vector((d.x * R.x, d.y * R.y, d.z * R.z)) * (1.0 + lift)
    tap = taper_curve('bob_taper', [(0, 0.6), (0.3, 1.0), (0.85, 0.95), (1.0, 0.2)])
    prof = ellipse_curve('bob_prof', 0.22, 0.09)
    paths = []
    # bangs: from a part on screen right, swept to screen left across the forehead
    for i, az in enumerate([30, 14, -2, -18, -34]):
        paths.append([S(40, 82, 0.03), S(az + 8, 64, 0.1), S(az, 40, 0.08), S(az - 12, 20, 0.04)])
    # sides and back: fall to the jaw, tips curl in under the chin line
    for sx in (1, -1):
        for az in (62, 76, 92, 110, 130, 152, 172):
            a = sx * az
            paths.append([S(a * 0.5 + (0 if sx > 0 else 0), 84, 0.03), S(a, 46, 0.07), S(a, 4, 0.13),
                          S(a, -32, 0.17), S(a * 0.96, -50, 0.08)])
    for i, pts in enumerate(paths):
        o = curve('bob%d' % i, pts, 0.0, m)
        o.data.bevel_mode = 'OBJECT'; o.data.bevel_object = prof; o.data.taper_object = tap
        o.data.twist_mode = 'MINIMUM'; o.data.use_fill_caps = True; o.data.resolution_u = 16
        objs.append(o)
    return objs

def build_host(P, origin=(0, 0, 0)):
    """Returns the list of objects, parented to an empty at origin. Head center is at z=3."""
    skin = mat('skin', P['skin'], rough=0.45, sss=0.25)
    hairm = mat('hair', P['hair'], rough=0.55, sheen=0.25)
    dark = mat('lip', P.get('lip', '#7a3a34'), rough=0.35, coat=0.3)
    er = P.get('eye_r', 0.2)
    objs = []
    H = Vector((0, 0, 3))
    # head
    parts = [sph(H + Vector((0, 0.05, 0.12)), (1.0, 1.02, 1.05)),
             sph(H + Vector((0, -0.18, -0.28)), (0.9, 0.82, 0.78)),
             sph(H + Vector((0, -0.42, -0.66)), P.get('jaw', (0.52, 0.42, 0.34))),
             sph(H + Vector((0.44, -0.5, -0.3)), P.get('cheek', (0.36, 0.3, 0.3))),
             sph(H + Vector((-0.44, -0.5, -0.3)), P.get('cheek', (0.36, 0.3, 0.3))),
             sph(H + Vector((0, -0.98, -0.16)), P.get('nose', (0.15, 0.15, 0.17))),
             sph(H + Vector((0.97, 0.05, -0.08)), (0.13, 0.2, 0.26)),
             sph(H + Vector((-0.97, 0.05, -0.08)), (0.13, 0.2, 0.26)),
             cyl(H + Vector((0, 0.08, -1.25)), 0.27, 0.9)]
    head = fuse(parts, 'head', voxel=0.016, smooth=14); head.modifiers.new('sub', 'SUBSURF').levels = 1
    head.data.materials.append(skin); objs.append(head)
    # eyes
    em = eye_mat('eye', P['iris'])
    for sx in (1, -1):
        e = sph(H + Vector((0.36 * sx, -0.83, 0.04)), (er, er, er), seg=48)
        bpy.ops.object.shade_smooth(); e.rotation_euler = (0, 0, -0.12 * sx); e.data.materials.append(em); objs.append(e)
        # upper lid: a cap of a slightly bigger sphere
        lr = er + 0.015; cut = P.get('lid', 0.38)
        lid = sph(H + Vector((0.36 * sx, -0.83, 0.04)), (lr, lr, lr), rot=(0.28, 0, -0.12 * sx), seg=48)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
        for v in lid.data.vertices: v.select = v.co.z < cut
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='VERT'); bpy.ops.object.mode_set(mode='OBJECT')
        s = lid.modifiers.new('t', 'SOLIDIFY'); s.thickness = 0.02
        bpy.ops.object.shade_smooth(); lid.data.materials.append(skin); objs.append(lid)
        if P.get('lashes'):
            # lash line along the lid edge, plus two flicks at the outer corner
            E = H + Vector((0.36 * sx, -0.83, 0.04)); ce = math.sqrt(1 - cut * cut)
            rx = Matrix.Rotation(0.28, 3, 'X'); rz = Matrix.Rotation(-0.12 * sx, 3, 'Z')
            def edge(phi, out=1.0):
                v = Vector((math.sin(phi) * ce, -math.cos(phi) * ce, cut)) * (lr + 0.006) * out
                return E + rz @ (rx @ v)
            lash = mat('lash', '#141016', rough=0.5)
            objs.append(curve('lashline', [edge(math.radians(a)) for a in range(-70, 71, 20)], 0.016, lash))
            for a, ln in ((62 * sx, 0.07), (78 * sx, 0.08)):
                p0 = edge(math.radians(a)); p1 = p0 + (p0 - E).normalized() * ln + Vector((0.03 * sx, 0, 0.03))
                bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.016, radius2=0.002, depth=ln, location=(p0 + p1) / 2)
                c = bpy.context.object; c.rotation_mode = 'QUATERNION'; c.rotation_quaternion = (p1 - p0).to_track_quat('Z', 'Y')
                c.data.materials.append(lash); objs.append(c)
        # brow
        bw = P.get('brow_w', 0.045); ba = P.get('brow_arch', 0.0)
        b = curve('brow', [H + Vector((0.16 * sx, -0.98, 0.38 + ba * 0.3)), H + Vector((0.38 * sx, -0.99, 0.47 + ba)), H + Vector((0.58 * sx, -0.88, 0.42 + ba * 0.5))], bw, hairm)
        objs.append(b)
    # mouth: a smile line
    objs.append(curve('mouth', [H + Vector((-0.2, -0.93, -0.47)), H + Vector((0, -0.99, -0.55)), H + Vector((0.2, -0.93, -0.47))], 0.022, dark))
    # hair: a snug cap under tapered clumps (lesson 3)
    hp = [sph(H + Vector((0, 0.12, 0.36)), (1.03, 1.05, 0.86)),
          sph(H + Vector((0, 0.6, 0.0)), (0.93, 0.5, 0.8)),
          sph(H + Vector((0.9, 0.2, 0.36)), (0.16, 0.46, 0.3)),
          sph(H + Vector((-0.9, 0.2, 0.36)), (0.16, 0.46, 0.3))]
    if P.get('hair_style') == 'bob':
        hp.append(sph(H + Vector((0, 0.35, -0.15)), (1.1, 0.86, 0.62)))
    hair = fuse(hp, 'hair', voxel=0.012, smooth=40, factor=0.8)
    hair.modifiers.new('sub', 'SUBSURF').levels = 2
    hair.data.materials.append(hairm); objs.append(hair)
    objs += (hair_bob(H, hairm) if P.get('hair_style') == 'bob' else hair_clumps(H, hairm))
    # body (bust): torso, shoulders and upper arms in one piece
    sw = P.get('sw', 1.0)
    bp = [sph((0, 0.12, 0.95), (0.98 * sw, 0.56, 1.15)), cyl((0, 0.12, 0.2), 0.9, 1.0)]
    bp[1].scale = (sw, 0.6, 1)
    EL = {1: Vector((1.1 * sw, -0.12, 0.8)), -1: Vector((-1.1 * sw, -0.12, 0.8))}
    WR = {1: Vector((0.5 * sw, -1.0, 0.86)), -1: Vector((-0.5 * sw, -1.0, 0.86))}
    for sx in (1, -1):
        bp += capsule((0.25 * sx, 0.1, 1.85), (1.02 * sw * sx, 0.12, 1.62), 0.27 * sw)
        bp += capsule((1.04 * sw * sx, 0.12, 1.55), EL[sx], 0.25 * sw)
    body = fuse(bp, 'body', voxel=0.022, smooth=14); body.modifiers.new('sub', 'SUBSURF').levels = 1
    suit = suit_mat('suit', P['top'], P['tie'])
    body.data.materials.append(suit); objs.append(body)
    shirt = mat('shirt', '#f2f0ea', rough=0.6, sheen=0.3)
    jacket = mat('jacket', P['top'], rough=0.55, sheen=0.4)
    # forearms bent forward, white cuffs, mitten hands
    for sx in (1, -1):
        d = WR[sx] - EL[sx]
        fa = fuse([sph(EL[sx], (0.25, 0.25, 0.25)), rod(EL[sx], WR[sx] - d.normalized() * 0.02, 0.21, jacket, verts=32)], 'forearm', voxel=0.02, smooth=8)
        fa.modifiers.new('sub', 'SUBSURF').levels = 1; fa.data.materials.clear(); fa.data.materials.append(jacket); objs.append(fa)
        cf = rod(WR[sx] - d.normalized() * 0.05, WR[sx] + d.normalized() * 0.05, 0.175, shirt, verts=32)
        bv = cf.modifiers.new('b', 'BEVEL'); bv.width = 0.02; bv.segments = 3; objs.append(cf)
        objs.append(mitten(WR[sx] + d.normalized() * 0.04, (-0.55 * sx, -0.8, 0.15), skin))
    # lapels: real panels along the V, widest at the notch
    bpy.context.view_layer.update()
    for sx in (1, -1):
        inner, outer = [], []
        for i in range(9):
            t = i / 8; z = 0.8 + t * 0.98
            xi = (z - 0.8) * 0.55; w = 0.04 + 0.27 * t ** 1.3
            inner.append(Vector((sx * xi, -1.4, z))); outer.append(Vector((sx * (xi + w), -1.4, z - 0.06 * t)))
        objs.append(strip('lapel', inner, outer, jacket, body, thick=0.04))
    # jacket collar: a band around the back of the neck, open at the front
    cv, cf_ = [], []
    n = 14
    for i in range(n + 1):
        a = math.radians(55 + (360 - 110) * i / n)
        for r, z in ((0.4, 1.9), (0.36, 2.14)):
            cv.append((r * math.sin(a), 0.1 - r * math.cos(a), z))
    for i in range(n):
        cf_.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    me = bpy.data.meshes.new('collar'); me.from_pydata(cv, [], cf_)
    col = bpy.data.objects.new('collar', me); bpy.context.collection.objects.link(col)
    so = col.modifiers.new('so', 'SOLIDIFY'); so.thickness = 0.05; so.offset = 0
    sb = col.modifiers.new('sm', 'SUBSURF'); sb.levels = sb.render_levels = 2
    col.data.materials.append(jacket); select_only([col]); bpy.ops.object.shade_smooth(); objs.append(col)
    for sx in ((1, -1) if P.get('tie') else ()):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0.16 * sx, -0.32, 1.98), rotation=(0.45, 0.0, 0.55 * sx))
        c = bpy.context.object; c.scale = (0.24, 0.05, 0.16)
        bv = c.modifiers.new('b', 'BEVEL'); bv.width = 0.03; bv.segments = 3; c.data.materials.append(shirt); objs.append(c)
    if P.get('tie'):
        tm = mat('tie', P['tie'], rough=0.45, sheen=0.3)
        # tie blade: narrow under the knot, widest near the bottom, then a point
        zs = [1.86, 1.6, 1.3, 1.05, 0.92, 0.86]; ws = [0.06, 0.08, 0.11, 0.13, 0.13, 0.0]
        inner = [Vector((-w, -1.4, z)) for z, w in zip(zs, ws)]; outer = [Vector((w, -1.4, z)) for z, w in zip(zs, ws)]
        inner[-1] = outer[-1] = Vector((0, -1.4, 0.8))
        objs.append(strip('tie', inner, outer, tm, body, thick=0.03, gap=0.02))
        bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.065, radius2=0.11, depth=0.15, location=(0, -0.36, 1.9), rotation=(0.3, 0, 0))
        k = bpy.context.object; k.scale = (1, 0.6, 1)
        bv = k.modifiers.new('b', 'BEVEL'); bv.width = 0.025; bv.segments = 3
        k.modifiers.new('sub', 'SUBSURF').levels = 1; k.data.materials.append(tm)
        bpy.ops.object.shade_smooth(); objs.append(k)
    if P.get('earrings'):
        gold = mat('gold', P['earrings'], rough=0.2, metal=1.0)
        for sx in (1, -1):
            e = sph(H + Vector((1.0 * sx, 0.02, -0.36)), (0.06, 0.06, 0.06), seg=24); bpy.ops.object.shade_smooth()
            e.data.materials.append(gold); objs.append(e)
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
