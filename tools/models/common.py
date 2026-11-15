# Shared helpers for building Bramblemoon models with Blender's Python module (bpy) and exporting glTF.
# Coordinates in these scripts are GAME coordinates (Y up, +Z forward). Blender is Z up, so points go into
# Blender as (x, -z, y); the glTF exporter's Y-up conversion turns them back into game coordinates.
import math, os
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'models')

def g2b(p):
    x, y, z = p
    return Vector((x, -z, y))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------- signed distance fields (numpy, game coordinates) ----------
def sd_ellipsoid(P, c, r):
    q = (P - np.array(c)) / np.array(r)
    k = np.linalg.norm(q, axis=-1)
    return (k - 1.0) * min(r)

def sd_capsule(P, a, b, r):
    a, b = np.array(a, float), np.array(b, float)
    pa, ba = P - a, b - a
    h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return np.linalg.norm(pa - h[..., None] * ba, axis=-1) - r

def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)

def sdf_mesh(fn, lo, hi, step):
    """Polygonize the zero level of fn(P) over the box lo..hi; returns (verts in game coords, faces)."""
    from skimage.measure import marching_cubes
    lo, hi = np.array(lo, float), np.array(hi, float)
    n = np.ceil((hi - lo) / step).astype(int) + 1
    axes = [lo[i] + np.arange(n[i]) * step for i in range(3)]
    P = np.stack(np.meshgrid(*axes, indexing='ij'), axis=-1)
    vol = fn(P)
    verts, faces, _, _ = marching_cubes(vol, 0.0, spacing=(step, step, step))
    return verts + lo, faces

def mesh_from(name, verts, faces, mat=None):
    """Build a Blender object from game-coordinate verts."""
    me = bpy.data.meshes.new(name)
    bv = [tuple(g2b(v)) for v in verts]
    me.from_pydata(bv, [], [tuple(int(i) for i in f) for f in faces])
    me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.update()   # outward-facing
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if mat: ob.data.materials.append(mat)
    return ob

def material(name, rgb=(0.8, 0.8, 0.8), vcol=False):
    """A plain material; the game swaps it for its own toon material by name. vcol shows the painted
    vertex colours in Blender previews (and marks the colours for export)."""
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = (*rgb, 1.0); bsdf.inputs['Roughness'].default_value = 0.8
        if vcol: ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'; nt.links.new(ca.outputs['Color'], bsdf.inputs['Base Color'])
    return m

def smooth(ob, angle=None):
    for p in ob.data.polygons: p.use_smooth = True
    if angle is not None and hasattr(ob.data, 'set_sharp_from_angle'): ob.data.set_sharp_from_angle(angle=math.radians(angle))

def apply_modifiers(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear(); old = ob.data; ob.data = me; bpy.data.meshes.remove(old)

def decimate(ob, ratio):
    m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = ratio; apply_modifiers(ob)

def relax(ob, iterations=4, factor=0.5):
    """Even out a mesh's surface (removes marching-cubes stair steps and decimation facets)."""
    m = ob.modifiers.new('relax', 'SMOOTH'); m.iterations = iterations; m.factor = factor; apply_modifiers(ob)

def box_uv(ob, per_unit=0.5):
    """Box-project UVs so textures keep the game's world scale (0.5 UV per unit, like boxGeo)."""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            co = l.vert.co
            if ax == 0: u, v = co.y, co.z
            elif ax == 1: u, v = co.x, co.z
            else: u, v = co.x, co.y
            l[uv].uv = (u * per_unit, v * per_unit)
    bm.to_mesh(ob.data); bm.free()

def vertex_colors(ob, fn, name='Col'):
    """fn(game_pos, game_normal) -> (r, g, b) in 0..1 (sRGB). Stored per corner as a byte colour attribute."""
    me = ob.data
    attr = me.color_attributes.new(name, 'BYTE_COLOR', 'CORNER')
    for poly in me.polygons:
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index]
            p = Vector((v.co.x, v.co.z, -v.co.y)); n = Vector((v.normal.x, v.normal.z, -v.normal.y))
            r, g, b = fn(p, n)
            attr.data[li].color_srgb = (r, g, b, 1.0)
    me.color_attributes.active_color = attr

def export(path, objects=None):
    bpy.ops.object.select_all(action='DESELECT')
    for ob in (objects or bpy.context.scene.objects): ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_skins=True, export_animations=False, export_normals=True, export_texcoords=True,
                              export_vertex_color='ACTIVE', export_materials='EXPORT', export_extras=True)
    slim(path)

def slim(path):
    """The scripts subdivide heavily so the painted vertex colours have detail to sit on; the exported file is then
    slimmed to the game's triangle budget (about 20,000 per friend) by tools/models/slim_glb.mjs, which keeps the
    painted patterns, node names and bones. Needs `npm install` in tools/ once."""
    import os, subprocess
    here = os.path.dirname(os.path.abspath(__file__))
    try:
        subprocess.run(['node', os.path.join(here, 'slim_glb.mjs'), path, path], check=True)
    except Exception as e:
        print('!! NOT SLIMMED:', path, '(' + str(e) + '). Run: node tools/models/slim_glb.mjs', path, path)

def preview(path, target=(0, 0.5, 0), dist=3.2, size=640, yaw=35, pitch=22, lens=50):
    """Cycles CPU render for checking a model before it goes in the game."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48; sc.cycles.use_denoising = False
    sc.render.resolution_x = sc.render.resolution_y = size; sc.render.film_transparent = False
    if 'preview_cam' not in bpy.data.objects:   # set the stage once, reuse it for later shots
        world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
        world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.62, 0.72, 0.9, 1); world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
        sun = bpy.data.objects.new('preview_sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.2; sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(35)); sc.collection.objects.link(sun)
        cam = bpy.data.objects.new('preview_cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
        rim = bpy.data.objects.new('preview_rim', bpy.data.lights.new('rim', 'SUN')); rim.data.energy = 2.5; rim.data.color = (1.0, 0.93, 0.85)
        rim.rotation_euler = (math.radians(-60), math.radians(0), math.radians(200)); sc.collection.objects.link(rim)
    cam = bpy.data.objects['preview_cam']; cam.data.lens = lens
    t = g2b(target); yr, pr = math.radians(yaw), math.radians(pitch)
    eye = g2b((target[0] + math.sin(yr) * math.cos(pr) * dist, target[1] + math.sin(pr) * dist, target[2] + math.cos(yr) * math.cos(pr) * dist))
    cam.location = eye; cam.rotation_euler = (t - eye).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)

# ---------- building blocks for characters ----------
def link(ob):
    bpy.context.scene.collection.objects.link(ob); return ob

def keep_parent(child, parent, bone_name=None):
    """Re-parent while keeping the child's world position (Blender needs an update to know it)."""
    bpy.context.view_layer.update(); mw = child.matrix_world.copy()
    child.parent = parent
    if bone_name: child.parent_type = 'BONE'; child.parent_bone = bone_name
    bpy.context.view_layer.update(); child.matrix_world = mw

def pivot(name, pos, parent=None):
    """An empty node the game animates (its rest rotation is identity)."""
    ob = link(bpy.data.objects.new(name, None)); ob.location = g2b(pos)
    if parent: keep_parent(ob, parent)
    return ob

def obj_from_bm(name, bm, mat):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(name, me))
    if mat: ob.data.materials.append(mat)
    return ob

def frame_from_normal(n, up=Vector((0, 1, 0))):
    """Right/up/normal axes (game coords) for something lying on a surface facing n."""
    n = Vector(n).normalized(); r = up.cross(n)
    if r.length < 1e-4: r = Vector((1, 0, 0))
    r.normalize(); u = n.cross(r).normalized()
    return r, u, n

def ellipsoid(name, center, radii, mat, segs=20, axes=None):
    """Ellipsoid in game coords; axes=(right, up, normal) orients its local x/y/z."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=max(6, segs // 2 + 2), radius=1.0)
    c = Vector(center); r, u, n = axes if axes else (Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))
    for v in bm.verts:
        x, y, z = v.co.x * radii[0], v.co.y * radii[1], v.co.z * radii[2]
        v.co = g2b(c + r * x + u * y + n * z)
    ob = obj_from_bm(name, bm, mat); smooth(ob); return ob

def tube(name, pts, radii, mat, segs=8, caps=True, closed=False):
    """A tube through game-coordinate points with a radius per point (parallel-transport frames)."""
    pts = [Vector(p) for p in pts]; n = len(pts)
    if isinstance(radii, (int, float)): radii = [radii] * n
    tans = []
    for i in range(n):
        a = pts[(i - 1) % n] if (closed or i > 0) else pts[i]; b = pts[(i + 1) % n] if (closed or i < n - 1) else pts[i]
        tans.append((b - a).normalized())
    nor = tans[0].orthogonal().normalized(); frames = []
    for i in range(n):
        if i:
            axis = tans[i - 1].cross(tans[i])
            if axis.length > 1e-6: nor.rotate(Matrix.Rotation(tans[i - 1].angle(tans[i]), 3, axis.normalized()))
        frames.append((nor.copy(), tans[i].cross(nor).normalized()))
    bm = bmesh.new(); rings = []
    for i, p in enumerate(pts):
        a, b = frames[i]; ring = []
        for k in range(segs):
            t = k / segs * math.tau; ring.append(bm.verts.new(g2b(p + (a * math.cos(t) + b * math.sin(t)) * radii[i])))
        rings.append(ring)
    for i in range(n if closed else n - 1):
        r0, r1 = rings[i], rings[(i + 1) % n]
        for k in range(segs): bm.faces.new((r0[k], r0[(k + 1) % segs], r1[(k + 1) % segs], r1[k]))
    if caps and not closed:
        for ring, p in ((rings[0], pts[0]), (rings[-1], pts[-1])):
            c = bm.verts.new(g2b(p))
            for k in range(segs): bm.faces.new((ring[k], ring[(k + 1) % segs], c))
    ob = obj_from_bm(name, bm, mat); smooth(ob); return ob

def grid(name, nu, nv, fn, mat, cap_start=False, cap_end=False):
    """A surface wrapped around in u: fn(u, v) -> game point, u in [0,1), v in [0,1]."""
    bm = bmesh.new(); rows = [[bm.verts.new(g2b(fn(i / nu, j / nv))) for i in range(nu)] for j in range(nv + 1)]
    for j in range(nv):
        for i in range(nu): bm.faces.new((rows[j][i], rows[j][(i + 1) % nu], rows[j + 1][(i + 1) % nu], rows[j + 1][i]))
    for flag, row in ((cap_start, rows[0]), (cap_end, rows[-1])):
        if flag:
            c = bm.verts.new(sum((v.co for v in row), Vector()) / len(row))
            for i in range(nu): bm.faces.new((row[i], row[(i + 1) % nu], c))
    ob = obj_from_bm(name, bm, mat); smooth(ob); return ob

def solidify(ob, thickness):
    m = ob.modifiers.new('solid', 'SOLIDIFY'); m.thickness = thickness; m.offset = -1; apply_modifiers(ob)

def flat_color(ob, rgb):
    vertex_colors(ob, lambda p, n: rgb)

def join(objs, name):
    objs = [o for o in objs if o]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join(); ob = bpy.context.view_layer.objects.active; ob.name = name; ob.data.name = name
    return ob

def hexc(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))

def sdf_surface(fn, origin, direction, far=1.0):
    """March from origin along direction to where fn crosses zero; returns (point, outward normal)."""
    o, d = np.array(origin, float), np.array(direction, float); d /= np.linalg.norm(d)
    lo, hi = 0.0, far
    for _ in range(40):
        mid = (lo + hi) / 2
        if fn((o + d * mid)[None, :])[0] < 0: lo = mid
        else: hi = mid
    p = o + d * lo; e = 1e-3
    g = np.array([fn((p + np.eye(3)[i] * e)[None, :])[0] - fn((p - np.eye(3)[i] * e)[None, :])[0] for i in range(3)])
    return Vector(p), Vector(g / np.linalg.norm(g))
