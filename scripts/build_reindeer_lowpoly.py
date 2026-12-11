import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_flat(obj):
    if obj.type != 'MESH':
        return
    for poly in obj.data.polygons:
        poly.use_smooth = False


def make_material(
    name,
    base_color,
    roughness=0.78,
    metallic=0.0,
    emission_color=None,
    emission_strength=0.0,
    use_vertex_color=False,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if use_vertex_color:
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Color"
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission_color is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission_color, 1.0)
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission_color, 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def paint_flat_face_colors(obj, face_color_fn):
    """
    Assign uniform per-polygon vertex colors so every low-poly facet renders
    with crisp geometric color planes and subtle hand-crafted tonal variation.
    """
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    col_layer = bm.loops.layers.color.get("Color") or bm.loops.layers.color.new("Color")
    mw = obj.matrix_world
    rot_m = mw.to_3x3()
    for f_idx, face in enumerate(bm.faces):
        center = mw @ face.calc_center_median()
        normal = (rot_m @ face.normal).normalized()
        r, g, b = face_color_fn(center, normal, f_idx)
        jitter = (((f_idx * 73 + int((center.x + center.y + center.z) * 19.0)) % 11) - 5) * 0.0045
        rgba = (
            max(0.0, min(1.0, r + jitter)),
            max(0.0, min(1.0, g + jitter)),
            max(0.0, min(1.0, b + jitter)),
            1.0,
        )
        for loop in face.loops:
            loop[col_layer] = rgba
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def bake_mesh_transform(obj):
    bpy.context.view_layer.update()
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.transform(bm, matrix=obj.matrix_world, verts=bm.verts)
    bm.to_mesh(obj.data)
    bm.free()
    obj.matrix_world.identity()
    obj.data.update()
    bpy.context.view_layer.update()


def create_lofted_lowpoly(
    name,
    rings,
    mat,
    cap_start=True,
    cap_end=True,
    face_color_fn=None,
    triangulate_quads=True,
    solidify_thickness=0.0,
):
    bm = bmesh.new()
    ring_verts = [[bm.verts.new(Vector(p)) for p in pts] for pts in rings]
    n_rings = len(ring_verts)
    n_seg = len(ring_verts[0])

    for i in range(n_rings - 1):
        r0 = ring_verts[i]
        r1 = ring_verts[i + 1]
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            try:
                bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))
            except ValueError:
                pass

    if cap_start and n_seg >= 3:
        c = sum((v.co for v in ring_verts[0]), Vector()) / n_seg
        vc = bm.verts.new(c)
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            try:
                bm.faces.new((ring_verts[0][jn], ring_verts[0][j], vc))
            except ValueError:
                pass

    if cap_end and n_seg >= 3:
        c = sum((v.co for v in ring_verts[-1]), Vector()) / n_seg
        vc = bm.verts.new(c)
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            try:
                bm.faces.new((ring_verts[-1][j], ring_verts[-1][jn], vc))
            except ValueError:
                pass

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if triangulate_quads and solidify_thickness <= 0.0:
        bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='SHORT_EDGE')

    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    set_flat(obj)

    if solidify_thickness > 0.0:
        sol = obj.modifiers.new(name="Solidify", type='SOLIDIFY')
        sol.thickness = solidify_thickness
        sol.offset = 1.0
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=sol.name)
        bm2 = bmesh.new()
        bm2.from_mesh(obj.data)
        bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces)
        if triangulate_quads:
            bmesh.ops.triangulate(bm2, faces=bm2.faces, quad_method='SHORT_EDGE')
        bm2.to_mesh(obj.data)
        bm2.free()
        set_flat(obj)

    if face_color_fn is not None:
        paint_flat_face_colors(obj, face_color_fn)
    return obj


def create_faceted_tube(
    name,
    points,
    radii,
    segs,
    mat,
    aspect_xy=(1.0, 1.0),
    face_color_fn=None,
    cap_start=True,
    cap_end=True,
    closed=False,
    triangulate_quads=True,
):
    rings = []
    n = len(points)
    prev_up = Vector((0, 0, 1))
    ax, ay = aspect_xy
    for i, p in enumerate(points):
        pos = Vector(p)
        if closed:
            p_prev = Vector(points[(i - 1) % n])
            p_next = Vector(points[(i + 1) % n])
            tangent = (p_next - p_prev).normalized()
        elif i == 0:
            tangent = (Vector(points[1]) - pos).normalized()
        elif i == n - 1:
            tangent = (pos - Vector(points[-2])).normalized()
        else:
            tangent = (Vector(points[i + 1]) - Vector(points[i - 1])).normalized()

        if abs(tangent.dot(prev_up)) > 0.94:
            prev_up = Vector((1, 0, 0))
        side = tangent.cross(prev_up).normalized()
        up = side.cross(tangent).normalized()
        prev_up = up

        r = radii[i]
        ring = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2.0
            offset = side * (math.cos(ang) * r * ax) + up * (math.sin(ang) * r * ay)
            ring.append(tuple(pos + offset))
        rings.append(ring)

    if closed:
        rings.append(list(rings[0]))
        return create_lofted_lowpoly(
            name,
            rings,
            mat,
            cap_start=False,
            cap_end=False,
            face_color_fn=face_color_fn,
            triangulate_quads=triangulate_quads,
        )

    return create_lofted_lowpoly(
        name,
        rings,
        mat,
        cap_start=cap_start,
        cap_end=cap_end,
        face_color_fn=face_color_fn,
        triangulate_quads=triangulate_quads,
    )


def create_lowpoly_gem(name, location, scale, rotation, mat, segs=6, rings=4, face_color_fn=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, 'XYZ')
    obj.scale = Vector(scale)
    bake_mesh_transform(obj)
    obj.data.materials.append(mat)
    set_flat(obj)
    if face_color_fn is not None:
        paint_flat_face_colors(obj, face_color_fn)
    return obj


def create_octa_star(name, radius, scale, location, rotation, mat):
    bm = bmesh.new()
    verts = [
        bm.verts.new(Vector((0, 0, radius))),
        bm.verts.new(Vector((0, 0, -radius))),
        bm.verts.new(Vector((radius, 0, 0))),
        bm.verts.new(Vector((-radius, 0, 0))),
        bm.verts.new(Vector((0, radius, 0))),
        bm.verts.new(Vector((0, -radius, 0))),
    ]
    for f in [
        (0, 2, 4), (0, 4, 3), (0, 3, 5), (0, 5, 2),
        (1, 4, 2), (1, 3, 4), (1, 5, 3), (1, 2, 5),
    ]:
        bm.faces.new([verts[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, 'XYZ')
    obj.scale = Vector(scale)
    bake_mesh_transform(obj)
    obj.data.materials.append(mat)
    set_flat(obj)
    return obj


def create_lowpoly_box(name, size, location, rotation, mat):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = size
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='SHORT_EDGE')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, 'XYZ')
    bake_mesh_transform(obj)
    obj.data.materials.append(mat)
    set_flat(obj)
    return obj


def assign_full_weight(obj, bone_name):
    vg = obj.vertex_groups.get(bone_name) or obj.vertex_groups.new(name=bone_name)
    indices = [v.index for v in obj.data.vertices]
    if indices:
        vg.add(indices, 1.0, 'REPLACE')


def assign_gradient_weights(obj, bone_segments, rigid_head_y=None):
    mesh = obj.data
    mat_world = obj.matrix_world
    vgroups = {
        bname: (obj.vertex_groups.get(bname) or obj.vertex_groups.new(name=bname))
        for bname, _, _, _ in bone_segments
    }
    for v in mesh.vertices:
        wco = mat_world @ v.co
        if rigid_head_y is not None and wco.y < rigid_head_y and "Head" in vgroups:
            vgroups["Head"].add([v.index], 1.0, 'REPLACE')
            continue

        weights = {}
        for bname, p0, p1, sharpness in bone_segments:
            ab = p1 - p0
            ab_len_sq = ab.length_squared
            if ab_len_sq < 1e-8:
                dist = (wco - p0).length
            else:
                t = max(0.0, min(1.0, (wco - p0).dot(ab) / ab_len_sq))
                closest = p0 + ab * t
                dist = (wco - closest).length
            weights[bname] = math.exp(-dist * sharpness)

        top4 = sorted(weights.items(), key=lambda kv: kv[1], reverse=True)[:4]
        total = sum(w for _, w in top4)
        if total > 1e-9:
            for bname, w in top4:
                nw = w / total
                if nw > 0.01:
                    vgroups[bname].add([v.index], nw, 'REPLACE')


def build_lowpoly_reindeer(variant="natural", output_path="rena_lowpoly_natural.glb"):
    clear_scene()
    is_rudolph = variant == "rudolph"

    # ---- 1. Reference-Matched Low-Poly Coat & Festive Tack Materials ----
    body_mat = make_material("LowPoly_Coat", (0.58, 0.43, 0.31), roughness=0.80, use_vertex_color=True)
    antler_mat = make_material("LowPoly_Antler", (0.76, 0.67, 0.54), roughness=0.68, use_vertex_color=True)
    hoof_mat = make_material("LowPoly_Hoof", (0.15, 0.095, 0.075), roughness=0.58)
    eye_mat = make_material("LowPoly_Eye", (0.035, 0.032, 0.035), roughness=0.14)
    eyelid_mat = make_material("LowPoly_Eyelid", (0.46, 0.32, 0.22), roughness=0.76)
    ear_inner_mat = make_material("LowPoly_EarInner", (0.86, 0.60, 0.63), roughness=0.82)

    # Tack materials (flat-shaded crisp low-poly PBR)
    leather_dark_mat = make_material("LowPoly_SaddleLeather", (0.14, 0.065, 0.035), roughness=0.44, metallic=0.06)
    saddle_seat_mat = make_material("LowPoly_SaddleSeat", (0.37, 0.14, 0.05), roughness=0.60, use_vertex_color=True)
    fleece_trim_mat = make_material("LowPoly_FleeceTrim", (0.88, 0.82, 0.72), roughness=0.88, use_vertex_color=True)
    brass_mat = make_material("LowPoly_Brass", (0.90, 0.66, 0.18), roughness=0.24, metallic=0.92)
    gold_star_mat = make_material(
        "LowPoly_GoldStar",
        (0.95, 0.72, 0.14),
        roughness=0.22,
        metallic=0.90,
        emission_color=(0.82, 0.44, 0.04),
        emission_strength=0.55,
    )
    holly_green_mat = make_material("LowPoly_HollyGreen", (0.06, 0.28, 0.12), roughness=0.62)
    holly_berry_mat = make_material("LowPoly_HollyBerry", (0.72, 0.04, 0.06), roughness=0.32)

    if is_rudolph:
        nose_mat = make_material(
            "LowPoly_NoseRudolph",
            (0.90, 0.05, 0.06),
            roughness=0.18,
            emission_color=(1.0, 0.08, 0.05),
            emission_strength=2.2,
        )
        harness_mat = make_material("LowPoly_HarnessCrimson", (0.60, 0.04, 0.06), roughness=0.45, metallic=0.05)
        blanket_mat = make_material("LowPoly_BlanketCrimson", (0.52, 0.032, 0.13), roughness=0.62, use_vertex_color=True)
    else:
        nose_mat = make_material("LowPoly_NoseDark", (0.12, 0.085, 0.075), roughness=0.44)
        harness_mat = make_material("LowPoly_HarnessEmerald", (0.04, 0.30, 0.125), roughness=0.48, metallic=0.05)
        blanket_mat = make_material("LowPoly_BlanketEmerald", (0.05, 0.25, 0.115), roughness=0.64, use_vertex_color=True)

    def lerp3(a, b, t):
        t = max(0.0, min(1.0, t))
        return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)

    TAUPE_DARK = (0.40, 0.27, 0.19)
    TAUPE_MID = (0.56, 0.40, 0.29)
    TAUPE_WARM = (0.66, 0.50, 0.37)
    CREAM_LIGHT = (0.86, 0.79, 0.69)
    CREAM_SHADOW = (0.76, 0.68, 0.57)
    LEG_BROWN = (0.45, 0.30, 0.21)

    def torso_neck_head_color(center, normal, _idx):
        y, z = center.y, center.z
        # Muzzle cream tip
        if y < -0.79:
            return CREAM_LIGHT if z < 1.38 else lerp3(CREAM_LIGHT, TAUPE_MID, 0.32)
        # Upper head / forehead / nasal bridge
        if y < -0.53 and z > 1.31:
            if z > 1.40 or normal.z > 0.35:
                return TAUPE_MID if y > -0.68 else TAUPE_WARM
            return TAUPE_WARM
        # Iconic diagonal cream chest & neck mantle from reference image
        cape_limit_y = -0.37 + max(0.0, (1.28 - z)) * 0.46
        if y < cape_limit_y:
            if normal.y > 0.35 and z > 1.15:
                return CREAM_SHADOW
            return CREAM_LIGHT if z > 0.88 else CREAM_SHADOW
        # Cream underbelly
        if normal.z < -0.42 and z < 0.90:
            return CREAM_LIGHT
        # Dorsal spine shading & sandy-taupe flanks
        dorsal = max(0.0, normal.z)
        return lerp3(TAUPE_WARM, TAUPE_DARK, dorsal * 0.68)

    def leg_color(center, normal, _idx):
        # Crisp cream coronet band right above hooves
        if center.z < 0.145:
            return CREAM_LIGHT
        if center.z > 0.72 and normal.z < -0.20:
            return CREAM_SHADOW
        t = max(0.0, min(1.0, (center.z - 0.15) / 0.70))
        base = lerp3(LEG_BROWN, TAUPE_MID, t * 0.65)
        if normal.y < -0.3 and center.z > 0.55 and center.y < 0.0:
            return lerp3(base, CREAM_SHADOW, 0.42)
        return base

    def ear_color(_center, normal, _idx):
        return TAUPE_DARK if normal.y > 0.0 or normal.z > 0.3 else TAUPE_MID

    def antler_color(center, _normal, _idx):
        t = max(0.0, min(1.0, (center.z - 1.50) / 0.75))
        return lerp3((0.63, 0.53, 0.41), (0.82, 0.74, 0.62), t)

    def blanket_color(center, _normal, _idx):
        base = (0.52, 0.032, 0.13) if is_rudolph else (0.05, 0.25, 0.115)
        edge = min(1.0, abs(center.x) / 0.24)
        mul = 1.08 - 0.22 * edge
        return (base[0] * mul, base[1] * mul, base[2] * mul)

    def seat_color(center, _normal, _idx):
        edge = min(1.0, abs(center.x) / 0.16 + abs(center.y + 0.03) / 0.20)
        mul = 1.14 - 0.30 * edge
        return (0.37 * mul, 0.14 * mul, 0.05 * mul)

    def fleece_color(_center, normal, _idx):
        ao = 0.86 + 0.14 * max(0.0, normal.z * 0.5 + 0.5)
        return (0.88 * ao, 0.82 * ao, 0.72 * ao)

    # ---- 2. Articulated Armature (Local +X = World +X, with Eyelid & Bells_Pivot Bones) ----
    arm_data = bpy.data.armatures.new("LowPolyReindeer_Armature")
    arm_obj = bpy.data.objects.new("Reindeer_Rig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode='EDIT')

    def add_bone(name, head, tail, parent_name=None, connect=False, align_x=True, roll_up=False):
        b = arm_data.edit_bones.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        y_dir = (b.tail - b.head).normalized()
        if align_x:
            desired_z = Vector((1.0, 0.0, 0.0)).cross(y_dir)
            if desired_z.length > 1e-4:
                b.align_roll(desired_z.normalized())
        elif roll_up:
            b.align_roll(Vector((0.0, 0.0, 1.0)))
        if parent_name:
            b.parent = arm_data.edit_bones[parent_name]
            b.use_connect = connect
        return b

    add_bone("Root", (0.0, 0.0, 0.0), (0.0, -0.25, 0.0))
    add_bone("Pelvis", (0.0, 0.38, 0.99), (0.0, 0.14, 0.98), "Root")
    add_bone("Spine", (0.0, 0.14, 0.98), (0.0, -0.14, 0.99), "Pelvis", True)
    add_bone("Chest", (0.0, -0.14, 0.99), (0.0, -0.38, 1.04), "Spine", True)
    add_bone("Neck", (0.0, -0.38, 1.04), (0.0, -0.57, 1.40), "Chest", True)
    add_bone("Head", (0.0, -0.57, 1.40), (0.0, -0.90, 1.31), "Neck", True)
    add_bone("Ear_L", (-0.095, -0.56, 1.48), (-0.23, -0.51, 1.56), "Head", align_x=False, roll_up=True)
    add_bone("Ear_R", (0.095, -0.56, 1.48), (0.23, -0.51, 1.56), "Head", align_x=False, roll_up=True)
    add_bone("Eyelid_L", (-0.095, -0.71, 1.425), (-0.095, -0.76, 1.425), "Head")
    add_bone("Eyelid_R", (0.095, -0.71, 1.425), (0.095, -0.76, 1.425), "Head")
    add_bone("Bells_Pivot", (0.0, -0.51, 0.97), (0.0, -0.53, 0.86), "Chest")
    add_bone("Tail", (0.0, 0.51, 1.05), (0.0, 0.62, 1.07), "Pelvis")

    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        fx = sx * 0.145
        add_bone(f"Shoulder_{side_tag}", (fx, -0.31, 0.96), (fx * 0.88, -0.33, 0.52), "Chest")
        add_bone(f"Forearm_{side_tag}", (fx * 0.88, -0.33, 0.52), (fx * 0.82, -0.36, 0.09), f"Shoulder_{side_tag}", True)
        add_bone(f"Hoof_F_{side_tag}", (fx * 0.82, -0.36, 0.09), (fx * 0.82, -0.43, 0.0), f"Forearm_{side_tag}", True)

        bx = sx * 0.155
        add_bone(f"Thigh_{side_tag}", (bx, 0.39, 0.98), (bx * 0.92, 0.49, 0.51), "Pelvis")
        add_bone(f"Shin_{side_tag}", (bx * 0.92, 0.49, 0.51), (bx * 0.86, 0.40, 0.09), f"Thigh_{side_tag}", True)
        add_bone(f"Hoof_B_{side_tag}", (bx * 0.86, 0.40, 0.09), (bx * 0.86, 0.33, 0.0), f"Shin_{side_tag}", True)

    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = 'XYZ'

    created_meshes = []

    def bind_part(obj):
        if (
            obj.location.length_squared > 1e-10
            or tuple(round(s, 6) for s in obj.scale) != (1.0, 1.0, 1.0)
            or tuple(round(r, 6) for r in obj.rotation_euler) != (0.0, 0.0, 0.0)
        ):
            bake_mesh_transform(obj)
        obj.parent = arm_obj
        mod = obj.modifiers.new(name="Armature", type='ARMATURE')
        mod.object = arm_obj
        created_meshes.append(obj)
        return obj

    # ---- 3. Continuous Low-Poly Torso -> Neck -> Sculpted Head -> Muzzle Mesh ----
    # Exact torso stations (y from +0.46 to -0.28) also drive eval_torso_point so tack fits flush!
    torso_stations = [
        # y,     z_mid, rx,     rz_top, rz_bot
        (0.46,   1.00,  0.155,  0.135,  0.155),
        (0.31,   0.99,  0.215,  0.175,  0.195),
        (0.12,   0.97,  0.205,  0.170,  0.195),
        (-0.09,  0.98,  0.220,  0.185,  0.230),
        (-0.28,  1.02,  0.210,  0.185,  0.245),
    ]

    def eval_torso_point(y_target, theta, offset=0.0):
        """Evaluate exact surface point + outward normal on the low-poly torso stations."""
        # Clamp within torso range
        if y_target >= torso_stations[0][0]:
            s0 = s1 = torso_stations[0]
            t = 0.0
        elif y_target <= torso_stations[-1][0]:
            s0 = s1 = torso_stations[-1]
            t = 0.0
        else:
            s0, s1, t = torso_stations[0], torso_stations[1], 0.0
            for idx in range(len(torso_stations) - 1):
                a, b = torso_stations[idx], torso_stations[idx + 1]
                if a[0] >= y_target >= b[0]:
                    s0, s1 = a, b
                    t = (a[0] - y_target) / max(1e-5, (a[0] - b[0]))
                    break

        z_mid = s0[1] + (s1[1] - s0[1]) * t
        rx = s0[2] + (s1[2] - s0[2]) * t
        rz_top = s0[3] + (s1[3] - s0[3]) * t
        rz_bot = s0[4] + (s1[4] - s0[4]) * t

        ca = math.sin(theta)  # theta = 0 -> top (+Z); +/- pi/2 -> flanks (+/- X)
        sa = math.cos(theta)
        rz = rz_top if sa >= 0 else rz_bot
        pinch = 1.0 - 0.12 * max(0.0, -sa)
        nx = ca / max(0.05, rx * pinch)
        nz = sa / max(0.05, rz)
        nlen = math.hypot(nx, nz) or 1.0
        nx /= nlen
        nz /= nlen
        px = ca * rx * pinch + nx * offset
        pz = z_mid + sa * rz + nz * offset
        return Vector((px, y_target, pz)), Vector((nx, 0.0, nz))

    body_frames = [
        ((0.0,  0.53, 1.02), (0.0, -1.0,  0.0),   0.055, 0.055, 0.055),  # tail root
        ((0.0,  0.46, 1.00), (0.0, -1.0,  0.0),   0.155, 0.135, 0.155),  # rear haunch
        ((0.0,  0.31, 0.99), (0.0, -1.0, -0.04),  0.215, 0.175, 0.195),  # hip / loin
        ((0.0,  0.12, 0.97), (0.0, -1.0,  0.0),   0.205, 0.170, 0.195),  # mid barrel
        ((0.0, -0.09, 0.98), (0.0, -1.0,  0.04),  0.220, 0.185, 0.230),  # ribcage
        ((0.0, -0.28, 1.02), (0.0, -0.92, 0.38),  0.210, 0.185, 0.245),  # shoulder / chest
        ((0.0, -0.40, 1.11), (0.0, -0.58, 0.81),  0.168, 0.155, 0.175),  # lower neck cape
        ((0.0, -0.49, 1.24), (0.0, -0.48, 0.88),  0.138, 0.128, 0.138),  # mid neck
        ((0.0, -0.56, 1.38), (0.0, -0.55, 0.83),  0.118, 0.112, 0.118),  # throat / nape
        ((0.0, -0.61, 1.43), (0.0, -0.96, -0.28), 0.118, 0.116, 0.104),  # cranium / jaw
        ((0.0, -0.71, 1.40), (0.0, -0.96, -0.28), 0.110, 0.098, 0.090),  # brow ridge / cheekbones
        ((0.0, -0.82, 1.35), (0.0, -0.96, -0.28), 0.070, 0.066, 0.062),  # nasal bridge
        ((0.0, -0.91, 1.31), (0.0, -0.96, -0.28), 0.056, 0.052, 0.048),  # squared cream muzzle tip
    ]

    n_seg = 10
    body_rings = []
    for f_i, (pos, tang, rx, rz_top, rz_bot) in enumerate(body_frames):
        c = Vector(pos)
        tvec = Vector(tang).normalized()
        side = Vector((1.0, 0.0, 0.0))
        up = tvec.cross(side).normalized()
        ring = []
        for j in range(n_seg):
            ang = ((j + 0.5) / n_seg) * math.pi * 2.0
            ca = math.cos(ang)
            sa = math.sin(ang)
            rz = rz_top if sa >= 0 else rz_bot
            pinch = 1.0 - 0.12 * max(0.0, -sa)
            # Brow flare & squared muzzle bevel on head frames (f_i >= 10)
            if f_i == 10 and 0.15 < sa < 0.72:
                rx_eff = rx * 1.08
            elif f_i >= 11 and sa > 0.3:
                rx_eff = rx * 0.84
            else:
                rx_eff = rx
            pt = c + side * (ca * rx_eff * pinch) + up * (sa * rz)
            ring.append(tuple(pt))
        body_rings.append(ring)

    body_obj = create_lofted_lowpoly(
        "LowPoly_Body", body_rings, body_mat, face_color_fn=torso_neck_head_color
    )
    spine_weights = [
        ("Pelvis", Vector((0, 0.38, 0.99)), Vector((0, 0.14, 0.98)), 6.2),
        ("Spine", Vector((0, 0.14, 0.98)), Vector((0, -0.14, 0.99)), 6.2),
        ("Chest", Vector((0, -0.14, 0.99)), Vector((0, -0.38, 1.04)), 6.2),
    ]
    bind_part(body_obj)
    assign_gradient_weights(
        body_obj,
        spine_weights
        + [
            ("Neck", Vector((0, -0.38, 1.04)), Vector((0, -0.57, 1.40)), 7.2),
            ("Head", Vector((0, -0.57, 1.40)), Vector((0, -0.90, 1.31)), 8.5),
        ],
        rigid_head_y=-0.60,
    )

    # Nose (dark velvet snout tip + nostrils on Natural, OR glowing ruby nose + forehead star on Rudolph)
    nose_obj = create_lowpoly_gem(
        "LowPoly_Nose",
        (0.0, -0.935, 1.315),
        (0.042 if is_rudolph else 0.032, 0.036 if is_rudolph else 0.026, 0.030 if is_rudolph else 0.024),
        (0.2, 0.0, 0.0),
        nose_mat,
        segs=6,
        rings=4,
    )
    bind_part(nose_obj)
    assign_full_weight(nose_obj, "Head")

    if is_rudolph:
        brow_star = create_octa_star(
            "Head_GoldStar", 0.032, (0.85, 0.42, 1.15), (0.0, -0.730, 1.525), (0.25, 0.0, 0.0), gold_star_mat
        )
        bind_part(brow_star)
        assign_full_weight(brow_star, "Head")

    # Dark faceted almond eyes + rigged blinking flat-shaded eyelids + cupped pink-lined ears
    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        ex, ey, ez = sx * 0.097, -0.71, 1.425
        eye_obj = create_lowpoly_gem(
            f"LowPoly_Eye_{side_tag}",
            (ex, ey, ez),
            (0.019, 0.027, 0.018),
            (0.15, sx * 0.25, 0.0),
            eye_mat,
            segs=6,
            rings=4,
        )
        bind_part(eye_obj)
        assign_full_weight(eye_obj, "Head")

        # Low-poly faceted blinking upper eyelid cap (tilted inward around Y when open; sweeps outward-downward over eye when blinking)
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=6, v_segments=4, radius=0.024)
        to_del = [v for v in bm.verts if v.co.z < -0.002]
        bmesh.ops.delete(bm, geom=to_del, context='VERTS')
        bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='SHORT_EDGE')
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        lid_mesh = bpy.data.meshes.new(f"LowPoly_Eyelid_{side_tag}_Mesh")
        bm.to_mesh(lid_mesh)
        bm.free()
        lid = bpy.data.objects.new(f"LowPoly_Eyelid_{side_tag}", lid_mesh)
        bpy.context.collection.objects.link(lid)
        lid.location = Vector((ex, ey, ez))
        lid.scale = Vector((1.05, 1.28, 1.0))
        lid.rotation_euler = Euler((0.0, -sx * 0.58, 0.0), 'XYZ')
        bake_mesh_transform(lid)
        lid.data.materials.append(eyelid_mat)
        set_flat(lid)
        bind_part(lid)
        assign_full_weight(lid, f"Eyelid_{side_tag}")

        # Cupped leaf-shaped low-poly ears with pink interior
        ear_outer = create_faceted_tube(
            f"LowPoly_Ear_{side_tag}",
            [
                (sx * 0.092, -0.56, 1.475),
                (sx * 0.155, -0.535, 1.525),
                (sx * 0.220, -0.505, 1.555),
                (sx * 0.255, -0.490, 1.568),
            ],
            [0.022, 0.040, 0.028, 0.006],
            5,
            body_mat,
            aspect_xy=(1.0, 0.55),
            face_color_fn=ear_color,
        )
        bind_part(ear_outer)
        assign_full_weight(ear_outer, f"Ear_{side_tag}")

        ear_in = create_faceted_tube(
            f"LowPoly_EarInner_{side_tag}",
            [
                (sx * 0.110, -0.576, 1.482),
                (sx * 0.172, -0.548, 1.525),
                (sx * 0.226, -0.518, 1.552),
            ],
            [0.014, 0.026, 0.008],
            4,
            ear_inner_mat,
            aspect_xy=(0.9, 0.45),
        )
        bind_part(ear_in)
        assign_full_weight(ear_in, f"Ear_{side_tag}")

    # Short faceted cream tail
    tail_obj = create_faceted_tube(
        "LowPoly_Tail",
        [
            (0.0, 0.50, 1.05),
            (0.0, 0.58, 1.07),
            (0.0, 0.63, 1.03),
        ],
        [0.042, 0.046, 0.014],
        6,
        body_mat,
        face_color_fn=lambda _c, _n, _i: CREAM_LIGHT,
    )
    bind_part(tail_obj)
    assign_full_weight(tail_obj, "Tail")

    # ---- 4. Tall Sweeping Faceted Antlers ----
    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        beam = create_faceted_tube(
            f"Antler_Beam_{side_tag}",
            [
                (sx * 0.055, -0.58, 1.495),
                (sx * 0.115, -0.52, 1.63),
                (sx * 0.190, -0.45, 1.79),
                (sx * 0.240, -0.44, 1.97),
                (sx * 0.248, -0.52, 2.14),
                (sx * 0.215, -0.62, 2.29),
                (sx * 0.185, -0.67, 2.36),
            ],
            [0.024, 0.021, 0.019, 0.017, 0.014, 0.009, 0.003],
            5,
            antler_mat,
            face_color_fn=antler_color,
        )
        bind_part(beam)
        assign_full_weight(beam, "Head")

        brow = create_faceted_tube(
            f"Antler_Brow_{side_tag}",
            [
                (sx * 0.105, -0.53, 1.60),
                (sx * 0.102, -0.64, 1.65),
                (sx * 0.095, -0.76, 1.70),
                (sx * 0.088, -0.82, 1.78),
            ],
            [0.016, 0.014, 0.011, 0.003],
            5,
            antler_mat,
            face_color_fn=antler_color,
        )
        bind_part(brow)
        assign_full_weight(brow, "Head")

        brow_sub = create_faceted_tube(
            f"Antler_BrowSub_{side_tag}",
            [(sx * 0.102, -0.64, 1.65), (sx * 0.055, -0.69, 1.73)],
            [0.011, 0.003],
            5,
            antler_mat,
            face_color_fn=antler_color,
        )
        bind_part(brow_sub)
        assign_full_weight(brow_sub, "Head")

        mid_tine = create_faceted_tube(
            f"Antler_MidTine_{side_tag}",
            [
                (sx * 0.190, -0.45, 1.80),
                (sx * 0.178, -0.58, 1.94),
                (sx * 0.155, -0.68, 2.09),
                (sx * 0.135, -0.74, 2.23),
            ],
            [0.015, 0.013, 0.009, 0.003],
            5,
            antler_mat,
            face_color_fn=antler_color,
        )
        bind_part(mid_tine)
        assign_full_weight(mid_tine, "Head")

        mid_sub = create_faceted_tube(
            f"Antler_MidSub_{side_tag}",
            [(sx * 0.165, -0.62, 2.00), (sx * 0.105, -0.67, 2.11)],
            [0.010, 0.003],
            5,
            antler_mat,
            face_color_fn=antler_color,
        )
        bind_part(mid_sub)
        assign_full_weight(mid_sub, "Head")

        crown_rear = create_faceted_tube(
            f"Antler_CrownRear_{side_tag}",
            [(sx * 0.242, -0.46, 2.02), (sx * 0.285, -0.45, 2.18), (sx * 0.275, -0.50, 2.31)],
            [0.013, 0.009, 0.003],
            5,
            antler_mat,
            face_color_fn=antler_color,
        )
        bind_part(crown_rear)
        assign_full_weight(crown_rear, "Head")

        back_spur = create_faceted_tube(
            f"Antler_BackSpur_{side_tag}",
            [(sx * 0.215, -0.44, 1.88), (sx * 0.245, -0.37, 1.95)],
            [0.011, 0.003],
            5,
            antler_mat,
            face_color_fn=antler_color,
        )
        bind_part(back_spur)
        assign_full_weight(back_spur, "Head")

    # ---- 5. Slender Low-Poly Limbs + Cream Ankle Bands + Cloven Twin-Toe Hooves & Dewclaws ----
    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        fx = sx * 0.145
        f_leg = create_faceted_tube(
            f"LowPoly_LegF_{side_tag}",
            [
                (fx, -0.31, 0.96),
                (fx * 0.93, -0.32, 0.74),
                (fx * 0.88, -0.33, 0.52),
                (fx * 0.84, -0.34, 0.30),
                (fx * 0.82, -0.36, 0.145),
                (fx * 0.82, -0.365, 0.068),
            ],
            [0.105, 0.066, 0.044, 0.036, 0.033, 0.036],
            6,
            body_mat,
            face_color_fn=leg_color,
        )
        bind_part(f_leg)
        assign_gradient_weights(
            f_leg,
            [
                (f"Shoulder_{side_tag}", Vector((fx, -0.31, 0.96)), Vector((fx * 0.88, -0.33, 0.52)), 16.0),
                (f"Forearm_{side_tag}", Vector((fx * 0.88, -0.33, 0.52)), Vector((fx * 0.82, -0.36, 0.09)), 16.0),
            ],
        )

        for toe_tag, tx in [("In", -0.019 * sx), ("Out", 0.019 * sx)]:
            f_toe = create_faceted_tube(
                f"LowPoly_HoofF_{side_tag}_{toe_tag}",
                [
                    (fx * 0.82 + tx * 0.7, -0.362, 0.072),
                    (fx * 0.82 + tx, -0.392, 0.032),
                    (fx * 0.82 + tx * 1.05, -0.418, 0.002),
                ],
                [0.022, 0.025, 0.020],
                5,
                hoof_mat,
            )
            bind_part(f_toe)
            assign_full_weight(f_toe, f"Hoof_F_{side_tag}")

        f_dew = create_lowpoly_gem(
            f"LowPoly_DewF_{side_tag}",
            (fx * 0.82, -0.318, 0.112),
            (0.011, 0.018, 0.013),
            (0.45, 0.0, 0.0),
            hoof_mat,
            segs=5,
            rings=3,
        )
        bind_part(f_dew)
        assign_full_weight(f_dew, f"Forearm_{side_tag}")

        bx = sx * 0.155
        b_leg = create_faceted_tube(
            f"LowPoly_LegB_{side_tag}",
            [
                (bx, 0.39, 0.98),
                (bx * 0.96, 0.36, 0.74),
                (bx * 0.92, 0.49, 0.51),
                (bx * 0.89, 0.44, 0.30),
                (bx * 0.86, 0.40, 0.145),
                (bx * 0.86, 0.395, 0.068),
            ],
            [0.132, 0.088, 0.052, 0.040, 0.034, 0.036],
            6,
            body_mat,
            face_color_fn=leg_color,
        )
        bind_part(b_leg)
        assign_gradient_weights(
            b_leg,
            [
                (f"Thigh_{side_tag}", Vector((bx, 0.39, 0.98)), Vector((bx * 0.92, 0.49, 0.51)), 16.0),
                (f"Shin_{side_tag}", Vector((bx * 0.92, 0.49, 0.51)), Vector((bx * 0.86, 0.40, 0.09)), 16.0),
            ],
        )

        for toe_tag, tx in [("In", -0.019 * sx), ("Out", 0.019 * sx)]:
            b_toe = create_faceted_tube(
                f"LowPoly_HoofB_{side_tag}_{toe_tag}",
                [
                    (bx * 0.86 + tx * 0.7, 0.398, 0.072),
                    (bx * 0.86 + tx, 0.368, 0.032),
                    (bx * 0.86 + tx * 1.05, 0.342, 0.002),
                ],
                [0.022, 0.025, 0.020],
                5,
                hoof_mat,
            )
            bind_part(b_toe)
            assign_full_weight(b_toe, f"Hoof_B_{side_tag}")

        b_dew = create_lowpoly_gem(
            f"LowPoly_DewB_{side_tag}",
            (bx * 0.86, 0.442, 0.112),
            (0.011, 0.018, 0.013),
            (0.45, 0.0, 0.0),
            hoof_mat,
            segs=5,
            rings=3,
        )
        bind_part(b_dew)
        assign_full_weight(b_dew, f"Shin_{side_tag}")

    # ---- 6. Low-Poly Fitted Headstall Bridle, Bit Rings & Reins ----
    noseband_pts = []
    snout_c = Vector((0.0, -0.785, 1.366))
    snout_t = Vector((0.0, -0.96, -0.28)).normalized()
    snout_up = snout_t.cross(Vector((1.0, 0.0, 0.0))).normalized()
    for k in range(10):
        ang = (k / 10) * math.pi * 2.0
        pt = snout_c + Vector((math.cos(ang) * 0.095, 0.0, 0.0)) + snout_up * (math.sin(ang) * 0.088)
        noseband_pts.append(tuple(pt))
    noseband = create_faceted_tube(
        "Acc_BridleNoseband", noseband_pts, [0.0095] * 10, 5, harness_mat, closed=True
    )
    bind_part(noseband)
    assign_full_weight(noseband, "Head")

    browband = create_faceted_tube(
        "Acc_BridleBrowband",
        [
            (-0.122, -0.62, 1.472),
            (-0.072, -0.69, 1.512),
            (0.0, -0.718, 1.522),
            (0.072, -0.69, 1.512),
            (0.122, -0.62, 1.472),
        ],
        [0.0095, 0.0105, 0.0115, 0.0105, 0.0095],
        5,
        harness_mat,
    )
    bind_part(browband)
    assign_full_weight(browband, "Head")

    crown_strap = create_faceted_tube(
        "Acc_BridleCrown",
        [
            (-0.122, -0.62, 1.472),
            (-0.085, -0.555, 1.530),
            (0.0, -0.545, 1.545),
            (0.085, -0.555, 1.530),
            (0.122, -0.62, 1.472),
        ],
        [0.0095] * 5,
        5,
        harness_mat,
    )
    bind_part(crown_strap)
    assign_full_weight(crown_strap, "Head")

    if not is_rudolph:
        brow_stud = create_octa_star(
            "Acc_BrowStud", 0.022, (0.9, 0.45, 1.0), (0.0, -0.728, 1.524), (0.2, 0.0, 0.0), brass_mat
        )
        bind_part(brow_stud)
        assign_full_weight(brow_stud, "Head")

    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        cheek_strap = create_faceted_tube(
            f"Acc_BridleCheek_{side_tag}",
            [
                (sx * 0.122, -0.62, 1.472),
                (sx * 0.114, -0.70, 1.412),
                (sx * 0.095, -0.785, 1.366),
            ],
            [0.0095, 0.0095, 0.0095],
            5,
            harness_mat,
        )
        bind_part(cheek_strap)
        assign_full_weight(cheek_strap, "Head")

        bit_pts = [
            (sx * 0.098, -0.795 + math.cos((k / 8) * math.pi * 2.0) * 0.018, 1.345 + math.sin((k / 8) * math.pi * 2.0) * 0.018)
            for k in range(8)
        ]
        bit_ring = create_faceted_tube(
            f"Acc_BitRing_{side_tag}", bit_pts, [0.005] * 8, 5, brass_mat, closed=True
        )
        bind_part(bit_ring)
        assign_full_weight(bit_ring, "Head")

        rein_pts = [
            (sx * 0.102, -0.795, 1.345),
            (sx * 0.145, -0.62, 1.245),
            (sx * 0.162, -0.42, 1.185),
            (sx * 0.132, -0.24, 1.210),
            (sx * 0.062, -0.14, 1.245),
        ]
        rein_obj = create_faceted_tube(
            f"Acc_Rein_{side_tag}", rein_pts, [0.008] * 5, 5, leather_dark_mat
        )
        bind_part(rein_obj)
        assign_gradient_weights(
            rein_obj,
            [
                ("Head", Vector((0, -0.57, 1.40)), Vector((0, -0.90, 1.31)), 6.0),
                ("Neck", Vector((0, -0.38, 1.04)), Vector((0, -0.57, 1.40)), 6.0),
                ("Chest", Vector((0, -0.14, 0.99)), Vector((0, -0.38, 1.04)), 6.0),
            ],
            rigid_head_y=-0.65,
        )

    # ---- 7. Low-Poly Velvet Saddle Blanket, Gold Piping, Fleece Trim, Saddle, Stirrups & Girth ----
    blanket_rings = []
    for y in [0.23, 0.10, -0.03, -0.16, -0.25]:
        ring = []
        for j in range(11):
            u = (j / 10) * 2.0 - 1.0
            p, _n = eval_torso_point(y, u * 1.42, offset=0.012)
            ring.append(tuple(p))
        blanket_rings.append(ring)
    blanket_obj = create_lofted_lowpoly(
        "Acc_SaddleBlanket",
        blanket_rings,
        blanket_mat,
        cap_start=False,
        cap_end=False,
        face_color_fn=blanket_color,
        solidify_thickness=0.016,
    )
    bind_part(blanket_obj)
    assign_gradient_weights(blanket_obj, spine_weights)

    # Crisp gold perimeter trim
    piping_pts = []
    for k in range(6):
        y = 0.23 - (k / 5) * 0.48
        piping_pts.append(tuple(eval_torso_point(y, 1.42, 0.027)[0]))
    for k in range(1, 6):
        th = 1.42 - (k / 5) * 2.84
        piping_pts.append(tuple(eval_torso_point(-0.25, th, 0.027)[0]))
    for k in range(1, 6):
        y = -0.25 + (k / 5) * 0.48
        piping_pts.append(tuple(eval_torso_point(y, -1.42, 0.027)[0]))
    for k in range(1, 5):
        th = -1.42 + (k / 5) * 2.84
        piping_pts.append(tuple(eval_torso_point(0.23, th, 0.027)[0]))
    piping = create_faceted_tube(
        "Acc_GoldPiping", piping_pts, [0.008] * len(piping_pts), 5, brass_mat, closed=True
    )
    bind_part(piping)
    assign_gradient_weights(piping, spine_weights)

    # Low-poly shearling fleece trim rolls
    for fname, fy, fr in [("Acc_FleeceRear", 0.21, 0.020), ("Acc_FleeceFront", -0.22, 0.022)]:
        fpts = [
            tuple(eval_torso_point(fy, (-1.0 + 2.0 * k / 8) * 0.72, 0.034)[0])
            for k in range(9)
        ]
        froll = create_faceted_tube(fname, fpts, [fr] * 9, 6, fleece_trim_mat, face_color_fn=fleece_color)
        bind_part(froll)
        assign_gradient_weights(froll, spine_weights)

    # Contoured low-poly cognac suede saddle seat + brass pommel & cantle arches
    seat_rings = []
    for y in [0.15, 0.06, -0.03, -0.11, -0.18]:
        ring = []
        for j in range(9):
            v = (j / 8) * 2.0 - 1.0
            lift = 0.036 + (0.048 * (1.0 - v * v) if y > 0.09 else 0.028 * (1.0 - v * v) if y < -0.12 else 0.0)
            p, _n = eval_torso_point(y, v * 0.74, offset=lift)
            ring.append(tuple(p))
        seat_rings.append(ring)
    seat_obj = create_lofted_lowpoly(
        "Acc_SaddleSeat",
        seat_rings,
        saddle_seat_mat,
        cap_start=False,
        cap_end=False,
        face_color_fn=seat_color,
        solidify_thickness=0.020,
    )
    bind_part(seat_obj)
    assign_gradient_weights(seat_obj, spine_weights)

    for arch_name, ay, amp in [("Acc_CantleBrass", 0.15, 0.065), ("Acc_PommelBrass", -0.18, 0.048)]:
        apts = []
        for k in range(7):
            v = (k / 6) * 2.0 - 1.0
            p, _n = eval_torso_point(ay, v * 0.72, offset=0.048 + amp * math.cos(v * math.pi * 0.5))
            apts.append(tuple(p))
        arch_obj = create_faceted_tube(arch_name, apts, [0.010] * 7, 5, brass_mat)
        bind_part(arch_obj)
        assign_full_weight(arch_obj, "Spine")

    # Side knee rolls, brass flap medallions, hanging stirrup leathers & brass stirrup irons
    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        kpts = []
        for k in range(6):
            t = k / 5
            y = -0.14 + t * 0.09
            th = sx * (0.52 + t * 0.45)
            kpts.append(tuple(eval_torso_point(y, th, 0.042)[0]))
        knee_roll = create_faceted_tube(
            f"Acc_KneeRoll_{side_tag}",
            kpts,
            [0.014 + math.sin((k / 5) * math.pi) * 0.010 for k in range(6)],
            5,
            leather_dark_mat,
        )
        bind_part(knee_roll)
        assign_full_weight(knee_roll, "Spine")

        med_p, _ = eval_torso_point(-0.02, sx * 0.98, 0.036)
        med = create_lowpoly_gem(
            f"Acc_FlapMedallion_{side_tag}", tuple(med_p), (0.011, 0.024, 0.024), (0, 0, 0), brass_mat, segs=6, rings=4
        )
        bind_part(med)
        assign_full_weight(med, "Spine")

        st_top = eval_torso_point(-0.03, sx * 0.76, 0.038)[0]
        st_mid = eval_torso_point(-0.02, sx * 1.18, 0.042)[0]
        st_bot = Vector((st_mid.x + sx * 0.022, 0.0, st_mid.z - 0.165))
        stirrup_strap = create_faceted_tube(
            f"Acc_StirrupStrap_{side_tag}",
            [tuple(st_top), tuple(st_mid), tuple(st_bot)],
            [0.010, 0.010, 0.009],
            5,
            leather_dark_mat,
        )
        bind_part(stirrup_strap)
        assign_full_weight(stirrup_strap, "Spine")

        iron_pts = [
            (st_bot.x, st_bot.y - 0.040, st_bot.z),
            (st_bot.x, st_bot.y, st_bot.z + 0.020),
            (st_bot.x, st_bot.y + 0.040, st_bot.z),
            (st_bot.x, st_bot.y + 0.036, st_bot.z - 0.058),
            (st_bot.x, st_bot.y - 0.036, st_bot.z - 0.058),
        ]
        iron = create_faceted_tube(
            f"Acc_StirrupIron_{side_tag}", iron_pts, [0.0075] * 5, 5, brass_mat, closed=True
        )
        bind_part(iron)
        assign_full_weight(iron, "Spine")

        tread = create_lowpoly_box(
            f"Acc_StirrupTread_{side_tag}",
            (0.022, 0.076, 0.011),
            (st_bot.x, st_bot.y, st_bot.z - 0.058),
            (0.0, 0.0, 0.0),
            leather_dark_mat,
        )
        bind_part(tread)
        assign_full_weight(tread, "Spine")

    # Belly girth + rolled bedroll + crupper strap
    girth_pts = [
        tuple(eval_torso_point(-0.05, 0.92 + (k / 12) * (math.pi * 2.0 - 1.84), 0.014)[0])
        for k in range(13)
    ]
    girth_obj = create_faceted_tube("Acc_Girth", girth_pts, [0.014] * 13, 5, leather_dark_mat)
    bind_part(girth_obj)
    assign_full_weight(girth_obj, "Spine")

    roll_c = eval_torso_point(0.25, 0.0, 0.054)[0]
    bedroll = create_faceted_tube(
        "Acc_Bedroll",
        [(-0.125, roll_c.y, roll_c.z), (0.0, roll_c.y, roll_c.z), (0.125, roll_c.y, roll_c.z)],
        [0.038, 0.040, 0.038],
        6,
        blanket_mat,
        face_color_fn=blanket_color,
    )
    bind_part(bedroll)
    assign_full_weight(bedroll, "Pelvis")

    crupper = create_faceted_tube(
        "Acc_Crupper",
        [
            tuple(eval_torso_point(0.20, 0.0, 0.036)[0]),
            tuple(eval_torso_point(0.27, 0.0, 0.025)[0]),
            tuple(eval_torso_point(0.34, 0.0, 0.022)[0]),
            tuple(eval_torso_point(0.41, 0.0, 0.020)[0]),
            tuple(eval_torso_point(0.46, 0.0, 0.018)[0]),
            (0.0, 0.50, 1.065),
        ],
        [0.009] * 6,
        5,
        leather_dark_mat,
    )
    bind_part(crupper)
    assign_full_weight(crupper, "Pelvis")

    # ---- 8. Low-Poly Festive Breastcollar, Holly Rosette & 5 Articulated Brass Sleigh Bells ----
    collar_pts = [
        (0.0, -0.29, 1.235),
        (-0.215, -0.37, 1.125),
        (-0.195, -0.48, 0.995),
        (0.0, -0.558, 0.945),
        (0.195, -0.48, 0.995),
        (0.215, -0.37, 1.125),
    ]
    collar_obj = create_faceted_tube(
        "Acc_HarnessCollar", collar_pts, [0.028] * 6, 6, harness_mat, closed=True
    )
    bind_part(collar_obj)
    assign_gradient_weights(
        collar_obj,
        [
            ("Chest", Vector((0, -0.14, 0.99)), Vector((0, -0.38, 1.04)), 5.5),
            ("Neck", Vector((0, -0.38, 1.04)), Vector((0, -0.57, 1.40)), 5.5),
        ],
    )

    rosette = create_lowpoly_gem(
        "Acc_Rosette", (0.0, -0.574, 0.955), (0.048, 0.020, 0.048), (0.0, 0.0, 0.0), brass_mat, segs=8, rings=4
    )
    bind_part(rosette)
    assign_full_weight(rosette, "Chest")

    rosette_star = create_octa_star(
        "Acc_RosetteStar", 0.036, (1.0, 0.42, 1.0), (0.0, -0.590, 0.955), (0.0, 0.0, 0.0), gold_star_mat
    )
    bind_part(rosette_star)
    assign_full_weight(rosette_star, "Chest")

    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        leaf = create_lowpoly_gem(
            f"Acc_HollyLeaf_{side_tag}",
            (sx * 0.038, -0.578, 0.988),
            (0.024, 0.011, 0.042),
            (0.0, sx * -0.55, 0.0),
            holly_green_mat,
            segs=5,
            rings=3,
        )
        bind_part(leaf)
        assign_full_weight(leaf, "Chest")

    berry = create_lowpoly_gem(
        "Acc_HollyBerry", (0.0, -0.592, 0.986), (0.017, 0.016, 0.017), (0.0, 0.0, 0.0), holly_berry_mat, segs=6, rings=4
    )
    bind_part(berry)
    assign_full_weight(berry, "Chest")

    bell_specs = [
        ("Bell_FarL", -0.17, -0.505, 0.972, 0.032),
        ("Bell_MidL", -0.082, -0.548, 0.915, 0.036),
        ("Bell_Center", 0.0, -0.568, 0.875, 0.043),
        ("Bell_MidR", 0.082, -0.548, 0.915, 0.036),
        ("Bell_FarR", 0.17, -0.505, 0.972, 0.032),
    ]
    for bname, bx, by, bz, br in bell_specs:
        bell_body = create_lowpoly_gem(
            bname, (bx, by, bz), (br, br, br), (0.0, 0.0, 0.0), brass_mat, segs=6, rings=4
        )
        bind_part(bell_body)
        assign_full_weight(bell_body, "Bells_Pivot")

        bell_slit = create_lowpoly_box(
            f"{bname}_Slit", (br * 0.82, br * 0.82, br * 0.24), (bx, by, bz - br * 0.54), (0, 0, 0), hoof_mat
        )
        bind_part(bell_slit)
        assign_full_weight(bell_slit, "Bells_Pivot")

    # ---- 9. 6 Smooth NLA Animations (with Blinking Eyelids & Swaying Sleigh Bells) ----
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode='POSE')
    all_bone_names = [pb.name for pb in arm_obj.pose.bones]

    def clear_pose():
        for pb in arm_obj.pose.bones:
            pb.location = (0.0, 0.0, 0.0)
            pb.rotation_euler = (0.0, 0.0, 0.0)
            pb.scale = (1.0, 1.0, 1.0)

    def key_bone(bname, frame, rot=None, loc=None):
        pb = arm_obj.pose.bones.get(bname)
        if not pb:
            return
        if rot is not None:
            pb.rotation_euler = Euler(rot, 'XYZ')
            pb.keyframe_insert(data_path="rotation_euler", frame=frame)
        if loc is not None:
            pb.location = Vector(loc)
            pb.keyframe_insert(data_path="location", frame=frame)

    def key_rest_remaining(active_bones, frames):
        for bname in all_bone_names:
            if bname not in active_bones:
                for f in frames:
                    key_bone(bname, f, rot=(0.0, 0.0, 0.0), loc=(0.0, 0.0, 0.0))

    def finalize_action_to_nla(action, frame_end):
        for fc in action.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = 'BEZIER'
                kp.handle_left_type = 'AUTO_CLAMPED'
                kp.handle_right_type = 'AUTO_CLAMPED'
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = action.name
        strip = track.strips.new(action.name, 1, action)
        strip.action_frame_start = 1
        strip.action_frame_end = frame_end
        strip.extrapolation = 'NOTHING'
        track.mute = True
        arm_obj.animation_data.action = None
        clear_pose()

    arm_obj.animation_data_create()

    # 1. Idle (breathing, look-around, ear flicks, sleigh bell sway, double-blink)
    idle_act = bpy.data.actions.new("Idle")
    arm_obj.animation_data.action = idle_act
    clear_pose()
    idle_bones = {"Chest", "Neck", "Head", "Ear_L", "Ear_R", "Eyelid_L", "Eyelid_R", "Bells_Pivot", "Tail"}
    key_rest_remaining(idle_bones, [1, 96])
    for i in range(17):
        t = i / 16.0
        f = 1 + i * 6
        a = t * math.pi * 2.0
        key_bone("Chest", f, rot=(math.sin(a * 2.0) * 0.012, 0.0, 0.0))
        key_bone("Neck", f, rot=(math.sin(a) * 0.04, 0.0, math.sin(a) * 0.055))
        key_bone("Head", f, rot=(math.sin(a * 2.0) * 0.03, math.sin(a) * 0.035, math.sin(a) * 0.14))
        key_bone("Ear_L", f, rot=(0.0, 0.0, math.sin(a * 3.0) * 0.11))
        key_bone("Ear_R", f, rot=(0.0, 0.0, -math.sin(a * 3.0 + 0.8) * 0.11))
        key_bone("Bells_Pivot", f, rot=(math.sin(a * 2.0) * 0.03, 0.0, math.sin(a) * 0.02))
        key_bone("Tail", f, rot=(0.0, 0.0, math.sin(a * 4.0) * 0.16))
    for f_open, f_shut, f_reopen in [(31, 34, 38), (71, 74, 78)]:
        key_bone("Eyelid_L", f_open, rot=(0.0, 0.0, 0.0))
        key_bone("Eyelid_R", f_open, rot=(0.0, 0.0, 0.0))
        key_bone("Eyelid_L", f_shut, rot=(0.0, 1.45, 0.0))
        key_bone("Eyelid_R", f_shut, rot=(0.0, -1.45, 0.0))
        key_bone("Eyelid_L", f_reopen, rot=(0.0, 0.0, 0.0))
        key_bone("Eyelid_R", f_reopen, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_L", 1, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_R", 1, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_L", 96, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_R", 96, rot=(0.0, 0.0, 0.0))
    finalize_action_to_nla(idle_act, 96)

    # 2. Walk
    walk_act = bpy.data.actions.new("Walk")
    arm_obj.animation_data.action = walk_act
    clear_pose()
    walk_bones = {
        "Pelvis", "Spine", "Chest", "Neck", "Head", "Bells_Pivot", "Tail",
        "Shoulder_L", "Forearm_L", "Hoof_F_L",
        "Shoulder_R", "Forearm_R", "Hoof_F_R",
        "Thigh_L", "Shin_L", "Hoof_B_L",
        "Thigh_R", "Shin_R", "Hoof_B_R",
    }
    key_rest_remaining(walk_bones, [1, 25])
    for i in range(13):
        t = i / 12.0
        f = 1 + i * 2
        a = t * math.pi * 2.0
        d1 = math.sin(a)
        d2 = math.sin(a + math.pi)
        bob = -0.015 + abs(math.cos(a)) * 0.030
        key_bone("Pelvis", f, loc=(0.0, 0.0, -bob), rot=(math.cos(a) * 0.02, 0.0, math.sin(a) * 0.025))
        key_bone("Spine", f, rot=(0.0, 0.0, -math.sin(a) * 0.025))
        key_bone("Chest", f, rot=(-math.cos(a) * 0.02, 0.0, 0.0))
        key_bone("Neck", f, rot=(0.11 + math.sin(a * 2.0) * 0.045, 0.0, 0.0))
        key_bone("Head", f, rot=(-0.09 - math.sin(a * 2.0) * 0.035, 0.0, 0.0))
        key_bone("Bells_Pivot", f, rot=(math.sin(a * 2.0) * 0.12, 0.0, math.cos(a) * 0.08))
        key_bone("Tail", f, rot=(0.15, 0.0, math.sin(a) * 0.15))

        fl_swing = max(0.0, -math.cos(a))
        fr_swing = max(0.0, math.cos(a))
        key_bone("Shoulder_L", f, rot=(d1 * 0.34, 0.0, 0.0))
        key_bone("Forearm_L", f, rot=(fl_swing * 0.78, 0.0, 0.0))
        key_bone("Hoof_F_L", f, rot=(fl_swing * 0.24, 0.0, 0.0))

        key_bone("Shoulder_R", f, rot=(d2 * 0.34, 0.0, 0.0))
        key_bone("Forearm_R", f, rot=(fr_swing * 0.78, 0.0, 0.0))
        key_bone("Hoof_F_R", f, rot=(fr_swing * 0.24, 0.0, 0.0))

        key_bone("Thigh_R", f, rot=(d1 * 0.32, 0.0, 0.0))
        key_bone("Shin_R", f, rot=(fl_swing * 0.44 - max(0.0, -d1) * 0.14, 0.0, 0.0))
        key_bone("Hoof_B_R", f, rot=(fl_swing * 0.18, 0.0, 0.0))

        key_bone("Thigh_L", f, rot=(d2 * 0.32, 0.0, 0.0))
        key_bone("Shin_L", f, rot=(fr_swing * 0.44 - max(0.0, -d2) * 0.14, 0.0, 0.0))
        key_bone("Hoof_B_L", f, rot=(fr_swing * 0.18, 0.0, 0.0))
    finalize_action_to_nla(walk_act, 25)

    # 3. Prance
    prance_act = bpy.data.actions.new("Prance")
    arm_obj.animation_data.action = prance_act
    clear_pose()
    prance_bones = {
        "Pelvis", "Spine", "Chest", "Neck", "Head", "Ear_L", "Ear_R", "Bells_Pivot", "Tail",
        "Shoulder_L", "Forearm_L", "Hoof_F_L",
        "Shoulder_R", "Forearm_R", "Hoof_F_R",
        "Thigh_L", "Shin_L", "Hoof_B_L",
        "Thigh_R", "Shin_R", "Hoof_B_R",
    }
    key_rest_remaining(prance_bones, [1, 29])
    for i in range(15):
        t = i / 14.0
        f = 1 + i * 2
        a = t * math.pi * 2.0
        d1 = math.sin(a)
        d2 = math.sin(a + math.pi)
        fl_lift = max(0.0, -d1)
        fr_lift = max(0.0, -d2)
        bounce = 0.02 + abs(math.sin(a)) * 0.065
        key_bone("Pelvis", f, loc=(0.0, 0.0, -bounce), rot=(math.cos(a) * 0.035, 0.0, 0.0))
        key_bone("Spine", f, rot=(-0.03, 0.0, 0.0))
        key_bone("Chest", f, rot=(-0.05 - math.cos(a) * 0.035, 0.0, 0.0))
        key_bone("Neck", f, rot=(-0.14 + math.sin(a * 2.0) * 0.05, 0.0, 0.0))
        key_bone("Head", f, rot=(0.18 - math.sin(a * 2.0) * 0.04, 0.0, 0.0))
        key_bone("Ear_L", f, rot=(0.0, 0.0, 0.12))
        key_bone("Ear_R", f, rot=(0.0, 0.0, -0.12))
        key_bone("Bells_Pivot", f, rot=(math.sin(a * 2.0) * 0.24, 0.0, math.cos(a) * 0.10))
        key_bone("Tail", f, rot=(0.40, 0.0, math.sin(a) * 0.18))

        key_bone("Shoulder_L", f, rot=(d1 * 0.46 - fl_lift * 0.22, 0.0, 0.0))
        key_bone("Forearm_L", f, rot=(fl_lift * 1.25, 0.0, 0.0))
        key_bone("Hoof_F_L", f, rot=(fl_lift * 0.36, 0.0, 0.0))

        key_bone("Shoulder_R", f, rot=(d2 * 0.46 - fr_lift * 0.22, 0.0, 0.0))
        key_bone("Forearm_R", f, rot=(fr_lift * 1.25, 0.0, 0.0))
        key_bone("Hoof_F_R", f, rot=(fr_lift * 0.36, 0.0, 0.0))

        key_bone("Thigh_R", f, rot=(d1 * 0.38, 0.0, 0.0))
        key_bone("Shin_R", f, rot=(fl_lift * 0.62 - max(0.0, d1) * 0.12, 0.0, 0.0))
        key_bone("Hoof_B_R", f, rot=(fl_lift * 0.22, 0.0, 0.0))

        key_bone("Thigh_L", f, rot=(d2 * 0.38, 0.0, 0.0))
        key_bone("Shin_L", f, rot=(fr_lift * 0.62 - max(0.0, d2) * 0.12, 0.0, 0.0))
        key_bone("Hoof_B_L", f, rot=(fr_lift * 0.22, 0.0, 0.0))
    finalize_action_to_nla(prance_act, 29)

    # 4. Gallop
    gallop_act = bpy.data.actions.new("Gallop")
    arm_obj.animation_data.action = gallop_act
    clear_pose()
    gallop_bones = {
        "Pelvis", "Spine", "Chest", "Neck", "Head", "Bells_Pivot", "Tail",
        "Shoulder_L", "Forearm_L", "Hoof_F_L",
        "Shoulder_R", "Forearm_R", "Hoof_F_R",
        "Thigh_L", "Shin_L", "Hoof_B_L",
        "Thigh_R", "Shin_R", "Hoof_B_R",
    }
    key_rest_remaining(gallop_bones, [1, 17])
    for i in range(9):
        t = i / 8.0
        f = 1 + i * 2
        a = t * math.pi * 2.0
        fl = math.sin(a)
        fr = math.sin(a + 0.42)
        bl = math.sin(a + math.pi + 0.15)
        br = math.sin(a + math.pi + 0.55)
        leap = 0.06 + max(0.0, -math.cos(a)) * 0.16
        key_bone("Pelvis", f, loc=(0.0, 0.0, -leap), rot=(math.cos(a) * 0.14, 0.0, 0.0))
        key_bone("Spine", f, rot=(-math.cos(a) * 0.10, 0.0, 0.0))
        key_bone("Chest", f, rot=(-math.cos(a) * 0.08, 0.0, 0.0))
        key_bone("Neck", f, rot=(0.24 + math.sin(a) * 0.15, 0.0, 0.0))
        key_bone("Head", f, rot=(-0.20 - math.sin(a) * 0.11, 0.0, 0.0))
        key_bone("Bells_Pivot", f, rot=(0.18 + math.sin(a) * 0.28, 0.0, 0.0))
        key_bone("Tail", f, rot=(0.40 + math.sin(a) * 0.18, 0.0, 0.0))

        key_bone("Shoulder_L", f, rot=(fl * 0.56, 0.0, 0.0))
        key_bone("Forearm_L", f, rot=(max(0.0, -fl) * 1.12, 0.0, 0.0))
        key_bone("Hoof_F_L", f, rot=(max(0.0, -fl) * 0.28, 0.0, 0.0))

        key_bone("Shoulder_R", f, rot=(fr * 0.56, 0.0, 0.0))
        key_bone("Forearm_R", f, rot=(max(0.0, -fr) * 1.12, 0.0, 0.0))
        key_bone("Hoof_F_R", f, rot=(max(0.0, -fr) * 0.28, 0.0, 0.0))

        key_bone("Thigh_L", f, rot=(bl * 0.52, 0.0, 0.0))
        key_bone("Shin_L", f, rot=(max(0.0, -bl) * 0.78 - max(0.0, bl) * 0.16, 0.0, 0.0))
        key_bone("Hoof_B_L", f, rot=(max(0.0, -bl) * 0.22, 0.0, 0.0))

        key_bone("Thigh_R", f, rot=(br * 0.52, 0.0, 0.0))
        key_bone("Shin_R", f, rot=(max(0.0, -br) * 0.78 - max(0.0, br) * 0.16, 0.0, 0.0))
        key_bone("Hoof_B_R", f, rot=(max(0.0, -br) * 0.22, 0.0, 0.0))
    finalize_action_to_nla(gallop_act, 17)

    # 5. Graze
    graze_act = bpy.data.actions.new("Graze")
    arm_obj.animation_data.action = graze_act
    clear_pose()
    graze_bones = {
        "Pelvis", "Chest", "Neck", "Head", "Ear_L", "Ear_R",
        "Eyelid_L", "Eyelid_R", "Shoulder_L", "Shoulder_R", "Bells_Pivot", "Tail",
    }
    key_rest_remaining(graze_bones, [1, 73])
    for f, dip, chew, yaw, blink in [
        (1, 0.0, 0.0, 0.0, 0.0),
        (15, 0.92, 0.0, -0.09, 0.0),
        (26, 1.0, 0.12, 0.06, 0.0),
        (35, 0.98, 0.02, 0.0, 1.45),
        (39, 0.96, -0.06, -0.06, 0.0),
        (49, 1.0, 0.12, 0.08, 0.0),
        (60, 0.88, -0.04, 0.0, 0.0),
        (73, 0.0, 0.0, 0.0, 0.0),
    ]:
        key_bone("Pelvis", f, loc=(0.0, 0.0, -dip * 0.03), rot=(dip * 0.02, 0.0, 0.0))
        key_bone("Chest", f, rot=(dip * 0.12, 0.0, 0.0))
        key_bone("Neck", f, rot=(dip * 1.72, 0.0, yaw))
        key_bone("Head", f, rot=(-dip * 0.36 + chew, 0.0, yaw * 0.5))
        key_bone("Ear_L", f, rot=(0.0, 0.0, dip * 0.16 + math.sin(f * 0.4) * 0.08))
        key_bone("Ear_R", f, rot=(0.0, 0.0, -dip * 0.16 - math.cos(f * 0.4) * 0.08))
        key_bone("Eyelid_L", f, rot=(0.0, blink, 0.0))
        key_bone("Eyelid_R", f, rot=(0.0, -blink, 0.0))
        key_bone("Shoulder_L", f, rot=(-dip * 0.22, 0.0, 0.0))
        key_bone("Shoulder_R", f, rot=(dip * 0.06, 0.0, 0.0))
        key_bone("Bells_Pivot", f, rot=(dip * 0.14, 0.0, yaw * 0.35))
        key_bone("Tail", f, rot=(0.0, 0.0, math.sin(f * 0.35) * 0.20))
    finalize_action_to_nla(graze_act, 73)

    # 6. Celebrate
    cel_act = bpy.data.actions.new("Celebrate")
    arm_obj.animation_data.action = cel_act
    clear_pose()
    cel_bones = {
        "Pelvis", "Spine", "Chest", "Neck", "Head", "Ear_L", "Ear_R", "Bells_Pivot", "Tail",
        "Shoulder_L", "Forearm_L", "Shoulder_R", "Forearm_R", "Thigh_L", "Shin_L", "Thigh_R", "Shin_R",
    }
    key_rest_remaining(cel_bones, [1, 41])
    for i in range(11):
        t = i / 10.0
        f = 1 + i * 4
        a = t * math.pi * 2.0
        rear = math.sin(t * math.pi)
        key_bone("Pelvis", f, loc=(0.0, 0.0, -rear * 0.14), rot=(-rear * 0.26, 0.0, 0.0))
        key_bone("Spine", f, rot=(-rear * 0.10, 0.0, math.sin(a) * 0.06))
        key_bone("Chest", f, rot=(-rear * 0.12, 0.0, 0.0))
        key_bone("Neck", f, rot=(-rear * 0.18, 0.0, math.sin(a) * 0.12))
        key_bone("Head", f, rot=(-rear * 0.10, 0.0, math.sin(a) * 0.16))
        key_bone("Ear_L", f, rot=(0.0, 0.0, 0.20 * rear))
        key_bone("Ear_R", f, rot=(0.0, 0.0, -0.20 * rear))
        key_bone("Bells_Pivot", f, rot=(rear * 0.32, 0.0, math.sin(a * 2.0) * 0.15))
        key_bone("Tail", f, rot=(0.40 * rear, 0.0, math.sin(a * 2.0) * 0.25))

        key_bone("Shoulder_L", f, rot=(-rear * 0.48, 0.0, 0.0))
        key_bone("Forearm_L", f, rot=(rear * 1.20, 0.0, 0.0))
        key_bone("Shoulder_R", f, rot=(-rear * 0.36, 0.0, 0.0))
        key_bone("Forearm_R", f, rot=(rear * 1.10, 0.0, 0.0))

        key_bone("Thigh_L", f, rot=(rear * 0.22, 0.0, 0.0))
        key_bone("Shin_L", f, rot=(rear * 0.08, 0.0, 0.0))
        key_bone("Thigh_R", f, rot=(rear * 0.22, 0.0, 0.0))
        key_bone("Shin_R", f, rot=(rear * 0.08, 0.0, 0.0))
    finalize_action_to_nla(cel_act, 41)

    for track in arm_obj.animation_data.nla_tracks:
        track.mute = False
    arm_obj.animation_data.action = None
    clear_pose()
    bpy.ops.object.mode_set(mode='OBJECT')

    # Consolidate meshes by material for minimal draw calls
    mat_buckets = {}
    for m in created_meshes:
        mat_key = m.data.materials[0].name if m.data.materials else "Default"
        mat_buckets.setdefault(mat_key, []).append(m)

    consolidated_meshes = []
    for mat_key, objs in mat_buckets.items():
        if len(objs) == 1:
            consolidated_meshes.append(objs[0])
            continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:
            o.select_set(True)
        target = objs[0]
        target.name = f"LowPoly_{mat_key}"
        bpy.context.view_layer.objects.active = target
        bpy.ops.object.join()
        set_flat(target)
        consolidated_meshes.append(target)

    bpy.ops.object.select_all(action='DESELECT')
    arm_obj.select_set(True)
    for m in consolidated_meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=output_path,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_animations=True,
        export_nla_strips=True,
        export_force_sampling=True,
        export_skins=True,
        export_def_bones=True,
        export_materials='EXPORT',
    )
    print(f"Exported outfitted low-poly reindeer ({variant}) -> {output_path}")


if __name__ == "__main__":
    out_dir = os.path.abspath("src/assets/models")
    build_lowpoly_reindeer("natural", os.path.join(out_dir, "rena_lowpoly_natural.glb"))
    build_lowpoly_reindeer("rudolph", os.path.join(out_dir, "rena_lowpoly_rudolph.glb"))
