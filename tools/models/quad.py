# Shared skeleton for four-legged friends (Mochi, Stardust, Mochi's dragon form). Bones are named after the parts the
# game's animQuad code drives (body, head, leg_0..leg_3); every bone points straight up so its rest rotation is
# identity in three.js. Rigid parts (eyes, hat, horn, tail, wings) hang off bones or off pivots on them.
import math
from common import *
from face import eye_texture, decal_material, face_decal

def ss(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def mix(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))

def rig_quad(name, mesh, head_bone, legs, hip_y, head_w, leg_r):
    """head_w(p) -> 0..1 weight for the head bone; legs = [(x, z)] in leg_0..3 order (front-left, front-right, back-left, back-right)."""
    ad = bpy.data.armatures.new(name + '_rig'); arm = link(bpy.data.objects.new(name + '_rig', ad))
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    def bone(n, h, parent=None, length=0.15):
        b = ad.edit_bones.new(n); b.head = g2b(h); b.tail = g2b((h[0], h[1] + length, h[2])); b.roll = 0
        if parent: b.parent = ad.edit_bones[parent]
    bone('body', (0, 0, 0), length=0.3); bone('head', head_bone, 'body')
    for i, (x, z) in enumerate(legs): bone(f'leg_{i}', (x, hip_y, z), 'body')
    bpy.ops.object.mode_set(mode='OBJECT')
    groups = {n: mesh.vertex_groups.new(name=n) for n in ['body', 'head'] + [f'leg_{i}' for i in range(4)]}
    for v in mesh.data.vertices:
        p = Vector((v.co.x, v.co.z, -v.co.y)); w = {'head': head_w(p)}
        for i, (x, z) in enumerate(legs):
            w[f'leg_{i}'] = ss(leg_r * 1.6, leg_r, math.hypot(p.x - x, p.z - z)) * ss(hip_y + 0.02, hip_y - 0.14, p.y)
        w['body'] = max(0.0, 1.0 - sum(w.values())); tot = sum(w.values())
        for k, val in w.items():
            if val > 0.001: groups[k].add([v.index], val / tot, 'REPLACE')
    m = mesh.modifiers.new('rig', 'ARMATURE'); m.object = arm; mesh.parent = arm
    return arm

def on_bone(ob, arm, bone_name): keep_parent(ob, arm, bone_name)

def painted_eyes(tag, src_mesh, sdf, head_c, arm, eye_spec, spots):
    """spots: [(sx, direction)]; puts a painted-eye decal where each direction from head_c meets the surface,
    on pivots eye_l / eye_r riding the head bone."""
    mat = decal_material('eye_decal', eye_texture(f'{tag}_eye', eye_spec))
    for sx, d in spots:
        p, n = sdf_surface(sdf, head_c, d, 0.8); side = 'l' if sx > 0 else 'r'
        ep = link(bpy.data.objects.new(f'eye_{side}', None)); ep.location = g2b(p); on_bone(ep, arm, 'head')
        dec = face_decal(f'eyedecal_{side}', src_mesh, p, n, sx, mat, eye_spec['ext'])
        for vg in list(dec.vertex_groups): dec.vertex_groups.remove(vg)
        keep_parent(dec, ep)

def star_mesh(name, center, normal, size, mat, rgb):
    r_, u_, n_ = frame_from_normal(normal); bm = bmesh.new(); top, bot = [], []
    for k in range(10):
        a = k / 10 * math.tau + math.pi / 2; rr = size if k % 2 == 0 else size * 0.45
        q = center + (r_ * math.cos(a) + u_ * math.sin(a)) * rr; top.append(bm.verts.new(g2b(q + n_ * 0.006))); bot.append(bm.verts.new(g2b(q)))
    bm.faces.new(top); bm.faces.new(list(reversed(bot)))
    for k in range(10): bm.faces.new((bot[k], bot[(k + 1) % 10], top[(k + 1) % 10], top[k]))
    ob = obj_from_bm(name, bm, mat); flat_color(ob, rgb); return ob
