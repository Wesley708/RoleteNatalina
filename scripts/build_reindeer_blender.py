import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_smooth(obj):
    if obj.type != 'MESH':
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def make_material(
    name,
    base_color,
    roughness=0.65,
    metallic=0.0,
    emission_color=None,
    emission_strength=0.0,
    clearcoat=0.0,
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
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = clearcoat
    elif "Clearcoat" in bsdf.inputs:
        bsdf.inputs["Clearcoat"].default_value = clearcoat
    if emission_color is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission_color, 1.0)
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission_color, 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def paint_vertex_colors(obj, color_fn):
    """Paint smooth per-loop linear RGBA vertex colors before subdivision."""
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    col_layer = bm.loops.layers.color.get("Color") or bm.loops.layers.color.new("Color")
    mw = obj.matrix_world
    for face in bm.faces:
        for loop in face.loops:
            wco = mw @ loop.vert.co
            wnorm = (mw.to_3x3() @ loop.vert.normal).normalized()
            r, g, b = color_fn(wco, wnorm)
            loop[col_layer] = (
                max(0.0, min(1.0, r)),
                max(0.0, min(1.0, g)),
                max(0.0, min(1.0, b)),
                1.0,
            )
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def bake_mesh_transform(obj):
    """Bake object location/rotation/scale into mesh vertices so skinned meshes share Armature origin."""
    bpy.context.view_layer.update()
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.transform(bm, matrix=obj.matrix_world, verts=bm.verts)
    bm.to_mesh(obj.data)
    bm.free()
    obj.matrix_world.identity()
    obj.data.update()
    bpy.context.view_layer.update()


def create_lofted_mesh(
    name,
    rings,
    mat,
    cap_start=True,
    cap_end=True,
    subdiv=1,
    color_fn=None,
):
    bm = bmesh.new()
    ring_verts = []
    for pts in rings:
        row = [bm.verts.new(Vector(p)) for p in pts]
        ring_verts.append(row)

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
        center_s = Vector((0, 0, 0))
        for v in ring_verts[0]:
            center_s += v.co
        center_s /= n_seg
        vc = bm.verts.new(center_s)
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            try:
                bm.faces.new((ring_verts[0][jn], ring_verts[0][j], vc))
            except ValueError:
                pass

    if cap_end and n_seg >= 3:
        center_e = Vector((0, 0, 0))
        for v in ring_verts[-1]:
            center_e += v.co
        center_e /= n_seg
        vc = bm.verts.new(center_e)
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            try:
                bm.faces.new((ring_verts[-1][j], ring_verts[-1][jn], vc))
            except ValueError:
                pass

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    set_smooth(obj)
    if color_fn is not None:
        paint_vertex_colors(obj, color_fn)

    if subdiv > 0:
        mod = obj.modifiers.new(name="Subsurf", type='SUBSURF')
        mod.levels = subdiv
        mod.render_levels = subdiv
    return obj


def create_tapered_tube(
    name,
    points,
    radii,
    segs,
    mat,
    subdiv=1,
    closed=False,
    color_fn=None,
    aspect_xy=(1.0, 1.0),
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

        if abs(tangent.dot(prev_up)) > 0.95:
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
        return create_lofted_mesh(
            name,
            rings,
            mat,
            cap_start=False,
            cap_end=False,
            subdiv=subdiv,
            color_fn=color_fn,
        )

    return create_lofted_mesh(
        name,
        rings,
        mat,
        cap_start=True,
        cap_end=True,
        subdiv=subdiv,
        color_fn=color_fn,
    )


def create_uv_sphere(
    name,
    location,
    scale,
    radius,
    mat,
    segs=18,
    rings=12,
    rotation=(0.0, 0.0, 0.0),
    color_fn=None,
):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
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
    set_smooth(obj)
    if color_fn is not None:
        paint_vertex_colors(obj, color_fn)
    return obj


def create_box_mesh(name, size, location, rotation, mat, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = size
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=bm.edges, offset=bevel, segments=2, affect='EDGES')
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
    set_smooth(obj)
    return obj


def create_octa_gem(name, radius, scale, location, rotation, mat):
    bm = bmesh.new()
    verts = [
        bm.verts.new(Vector((0, 0, radius))),
        bm.verts.new(Vector((0, 0, -radius))),
        bm.verts.new(Vector((radius, 0, 0))),
        bm.verts.new(Vector((-radius, 0, 0))),
        bm.verts.new(Vector((0, radius, 0))),
        bm.verts.new(Vector((0, -radius, 0))),
    ]
    faces = [
        (0, 2, 4), (0, 4, 3), (0, 3, 5), (0, 5, 2),
        (1, 4, 2), (1, 3, 4), (1, 5, 3), (1, 2, 5),
    ]
    for f in faces:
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
    return obj


def assign_full_weight(obj, bone_name):
    vg = obj.vertex_groups.get(bone_name) or obj.vertex_groups.new(name=bone_name)
    indices = [v.index for v in obj.data.vertices]
    if indices:
        vg.add(indices, 1.0, 'REPLACE')


def assign_gradient_weights(obj, bone_segments):
    mesh = obj.data
    mat_world = obj.matrix_world
    vgroups = {
        bname: (obj.vertex_groups.get(bname) or obj.vertex_groups.new(name=bname))
        for bname, _, _, _ in bone_segments
    }
    for v in mesh.vertices:
        wco = mat_world @ v.co
        weights = {}
        total = 0.0
        for bname, p0, p1, sharpness in bone_segments:
            ab = p1 - p0
            ab_len_sq = ab.length_squared
            if ab_len_sq < 1e-8:
                dist = (wco - p0).length
            else:
                t = max(0.0, min(1.0, (wco - p0).dot(ab) / ab_len_sq))
                closest = p0 + ab * t
                dist = (wco - closest).length
            w = math.exp(-dist * sharpness)
            weights[bname] = w
            total += w

        if total > 1e-9:
            for bname, w in weights.items():
                nw = w / total
                if nw > 0.01:
                    vgroups[bname].add([v.index], nw, 'REPLACE')


def eval_torso_point(y, theta, offset=0.0):
    """
    Evaluate an approximate anatomical surface point & outward normal on the sculpted torso.
    y goes from +0.52 (croup) to -0.54 (brisket).
    theta = 0 is top spine (+Z); +/- pi/2 are flanks (+/- X).
    """
    # Spine height z_mid & radii interpolated smoothly along y
    u = max(0.0, min(1.0, (0.50 - y) / 1.02))  # 0 at rear -> 1 at brisket
    z_mid = 0.99 - 0.05 * math.sin(u * math.pi) + 0.03 * u
    rx = 0.22 + 0.038 * math.sin(u * math.pi * 0.9) - 0.025 * (u - 0.5) ** 2
    rz_top = 0.195 + 0.028 * u
    rz_bot = 0.215 + 0.058 * (u ** 1.15)

    sx = math.sin(theta)
    cz = math.cos(theta)
    rz = rz_top if cz >= 0 else rz_bot
    sternum_pinch = 1.0 - 0.14 * max(0.0, -cz)
    nx = sx / max(0.08, rx * sternum_pinch)
    nz = cz / max(0.08, rz)
    nlen = math.hypot(nx, nz) or 1.0
    nx /= nlen
    nz /= nlen
    px = sx * rx * sternum_pinch + nx * offset
    pz = z_mid + cz * rz + nz * offset
    return Vector((px, y, pz)), Vector((nx, 0.0, nz))


def build_reindeer(variant="rudolph", output_path="rena_blender.glb"):
    clear_scene()
    is_rudolph = variant == "rudolph"

    # ---- 1. Site-Aligned Warm Storybook PBR Materials + Rich Vertex Coat Shading ----
    coat_base = (0.38, 0.19, 0.095) if is_rudolph else (0.28, 0.165, 0.105)
    coat_mat = make_material(
        "Coat_Fur", coat_base, roughness=0.70, metallic=0.02, use_vertex_color=True
    )
    cream_mat = make_material(
        "Fur_Cream", (0.78, 0.67, 0.51), roughness=0.86, metallic=0.0, use_vertex_color=True
    )
    muzzle_mat = make_material(
        "Muzzle_Velvet", (0.12, 0.068, 0.044), roughness=0.56, metallic=0.02
    )
    hoof_mat = make_material("Hoof_Dark", (0.04, 0.044, 0.055), roughness=0.42, metallic=0.14)
    antler_mat = make_material(
        "Antler_Bone", (0.82, 0.73, 0.59), roughness=0.46, metallic=0.04, use_vertex_color=True
    )
    eye_mat = make_material(
        "Eye_Gloss", (0.015, 0.014, 0.018), roughness=0.05, metallic=0.05, clearcoat=1.0
    )
    eye_iris_mat = make_material(
        "Eye_Amber", (0.19, 0.08, 0.025), roughness=0.12, metallic=0.02, clearcoat=0.8
    )
    eye_glint_mat = make_material(
        "Eye_Glint",
        (1.0, 0.98, 0.94),
        roughness=0.08,
        emission_color=(1.0, 0.98, 0.94),
        emission_strength=1.1,
    )
    eyelid_mat = make_material(
        "Eyelid_Skin",
        tuple(c * 0.78 for c in coat_base),
        roughness=0.64,
        metallic=0.02,
    )
    ear_inner_mat = make_material("Ear_Inner", (0.68, 0.44, 0.36), roughness=0.78, metallic=0.0)
    holly_green_mat = make_material("Holly_Green", (0.05, 0.25, 0.11), roughness=0.55, metallic=0.03)
    holly_berry_mat = make_material("Holly_Berry", (0.68, 0.03, 0.05), roughness=0.28, clearcoat=0.6)

    if is_rudolph:
        nose_mat = make_material(
            "Nose_Rudolph",
            (0.88, 0.04, 0.05),
            roughness=0.15,
            metallic=0.05,
            emission_color=(1.0, 0.08, 0.05),
            emission_strength=2.2,
            clearcoat=1.0,
        )
        harness_mat = make_material("Harness_Crimson", (0.58, 0.035, 0.055), roughness=0.38, metallic=0.06)
        blanket_mat = make_material("Blanket_Crimson", (0.50, 0.028, 0.13), roughness=0.52, metallic=0.04)
    else:
        nose_mat = make_material(
            "Nose_Dark", (0.045, 0.028, 0.024), roughness=0.25, metallic=0.04, clearcoat=0.5
        )
        harness_mat = make_material("Harness_Emerald", (0.035, 0.28, 0.115), roughness=0.42, metallic=0.05)
        blanket_mat = make_material("Blanket_Emerald", (0.045, 0.23, 0.105), roughness=0.54, metallic=0.04)

    leather_dark_mat = make_material("Saddle_Leather", (0.14, 0.06, 0.032), roughness=0.34, metallic=0.08)
    saddle_seat_mat = make_material(
        "Saddle_Seat", (0.36, 0.13, 0.045), roughness=0.54, metallic=0.04, use_vertex_color=True
    )
    brass_mat = make_material("Brass_Polished", (0.90, 0.66, 0.18), roughness=0.19, metallic=0.94)
    gold_star_mat = make_material(
        "Gold_Star",
        (0.95, 0.72, 0.14),
        roughness=0.18,
        metallic=0.92,
        emission_color=(0.85, 0.45, 0.04),
        emission_strength=0.65,
    )

    # Coat vertex color gradient helpers
    def coat_color_fn(wco, wnorm):
        # Richer darker dorsal spine ridge + darker lower stockings + warm chest flanks
        dorsal = max(0.0, wnorm.z)
        stocking = max(0.0, min(1.0, (0.52 - wco.z) / 0.40)) if wco.z < 0.56 else 0.0
        tone_mul = (1.0 - 0.22 * (dorsal ** 1.4)) * (1.0 - 0.30 * stocking)
        # Subtle warm flank lift
        flank = abs(wnorm.x) * 0.12
        mul = tone_mul + flank
        return (coat_base[0] * mul, coat_base[1] * mul, coat_base[2] * mul)

    def cream_color_fn(wco, wnorm):
        ao = 0.84 + 0.18 * max(0.0, wnorm.z * 0.5 + 0.5)
        return (0.78 * ao, 0.67 * ao, 0.51 * ao)

    def antler_color_fn(wco, _wnorm):
        # Darker weathered brown near skull pedicle (z=1.50), warm ivory at tips (z=2.22)
        t = max(0.0, min(1.0, (wco.z - 1.50) / 0.68))
        r = 0.46 + (0.86 - 0.46) * t
        g = 0.34 + (0.77 - 0.34) * t
        b = 0.23 + (0.63 - 0.23) * t
        return (r, g, b)

    def seat_color_fn(wco, wnorm):
        # Warm cognac center highlight vs darker stitched border
        edge = min(1.0, abs(wco.x) / 0.18 + abs(wco.y + 0.04) / 0.24)
        mul = 1.15 - 0.32 * edge
        return (0.38 * mul, 0.14 * mul, 0.05 * mul)

    # ---- 2. Articulated Armature Skeleton (with Eyelid Blink + Bell Sway Bones) ----
    arm_data = bpy.data.armatures.new("Reindeer_Armature")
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
            # In Blender, align_roll aligns local +Z. To make local +X = (+1,0,0),
            # align local +Z with (+1,0,0) x bone_Y.
            desired_z = Vector((1.0, 0.0, 0.0)).cross(y_dir)
            if desired_z.length > 1e-4:
                b.align_roll(desired_z.normalized())
        elif roll_up:
            b.align_roll(Vector((0.0, 0.0, 1.0)))
        if parent_name:
            b.parent = arm_data.edit_bones[parent_name]
            b.use_connect = connect
        return b

    # Spine & Head Chain
    add_bone("Root", (0.0, 0.0, 0.0), (0.0, -0.25, 0.0))
    add_bone("Pelvis", (0.0, 0.34, 0.96), (0.0, 0.10, 0.98), "Root")
    add_bone("Spine", (0.0, 0.10, 0.98), (0.0, -0.18, 0.99), "Pelvis", True)
    add_bone("Chest", (0.0, -0.18, 0.99), (0.0, -0.44, 1.03), "Spine", True)
    add_bone("Neck", (0.0, -0.44, 1.03), (0.0, -0.68, 1.40), "Chest", True)
    add_bone("Head", (0.0, -0.68, 1.40), (0.0, -1.00, 1.35), "Neck", True)
    add_bone("Ear_L", (-0.115, -0.66, 1.49), (-0.25, -0.58, 1.58), "Head", align_x=False, roll_up=True)
    add_bone("Ear_R", (0.115, -0.66, 1.49), (0.25, -0.58, 1.58), "Head", align_x=False, roll_up=True)
    add_bone("Eyelid_L", (-0.104, -0.785, 1.455), (-0.104, -0.84, 1.455), "Head")
    add_bone("Eyelid_R", (0.104, -0.785, 1.455), (0.104, -0.84, 1.455), "Head")
    add_bone("Bells_Pivot", (0.0, -0.61, 0.99), (0.0, -0.64, 0.87), "Chest")
    add_bone("Tail", (0.0, 0.50, 1.05), (0.0, 0.66, 1.11), "Pelvis")

    # Four Legs (Front + Hind)
    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        hx = sx * 0.175
        add_bone(f"Shoulder_{side_tag}", (hx, -0.37, 0.98), (hx * 0.95, -0.35, 0.54), "Chest")
        add_bone(f"Forearm_{side_tag}", (hx * 0.95, -0.35, 0.54), (hx * 0.93, -0.39, 0.12), f"Shoulder_{side_tag}", True)
        add_bone(f"Hoof_F_{side_tag}", (hx * 0.93, -0.39, 0.12), (hx * 0.93, -0.46, 0.0), f"Forearm_{side_tag}", True)

        px = sx * 0.185
        add_bone(f"Thigh_{side_tag}", (px, 0.36, 0.99), (px * 0.94, 0.47, 0.52), "Pelvis")
        add_bone(f"Shin_{side_tag}", (px * 0.94, 0.47, 0.52), (px * 0.92, 0.39, 0.12), f"Thigh_{side_tag}", True)
        add_bone(f"Hoof_B_{side_tag}", (px * 0.92, 0.39, 0.12), (px * 0.92, 0.32, 0.0), f"Shin_{side_tag}", True)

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

    spine_weights = [
        ("Pelvis", Vector((0, 0.34, 0.96)), Vector((0, 0.10, 0.98)), 5.8),
        ("Spine", Vector((0, 0.10, 0.98)), Vector((0, -0.18, 0.99)), 5.8),
        ("Chest", Vector((0, -0.18, 0.99)), Vector((0, -0.44, 1.03)), 5.8),
    ]

    # ---- 3. Sculpted Torso, Underbelly & Lush Winter Fleece Ruff ----
    torso_stations = [
        # y,     z_mid, rx,     rz_top, rz_bot
        (0.54,   1.03,  0.045,  0.045,  0.045),
        (0.47,   1.02,  0.175,  0.145,  0.165),
        (0.35,   0.99,  0.248,  0.205,  0.228),
        (0.18,   0.97,  0.238,  0.192,  0.220),
        (0.00,   0.95,  0.226,  0.186,  0.225),
        (-0.20,  0.97,  0.256,  0.208,  0.268),
        (-0.37,  1.01,  0.252,  0.224,  0.278),
        (-0.49,  1.04,  0.195,  0.175,  0.215),
        (-0.56,  1.07,  0.095,  0.095,  0.105),
    ]
    n_seg = 20
    torso_rings = []
    for y, z_mid, rx, rz_top, rz_bot in torso_stations:
        ring = []
        for j in range(n_seg):
            ang = (j / n_seg) * math.pi * 2.0
            ca, sa = math.cos(ang), math.sin(ang)
            rz = rz_top if sa >= 0 else rz_bot
            width_mod = 1.0 - 0.14 * max(0.0, -sa)
            ring.append((ca * rx * width_mod, y, z_mid + sa * rz))
        torso_rings.append(ring)

    torso_obj = create_lofted_mesh(
        "Reindeer_Torso", torso_rings, coat_mat, subdiv=1, color_fn=coat_color_fn
    )
    bind_part(torso_obj)
    assign_gradient_weights(torso_obj, spine_weights)

    # Smooth flush cream underbelly hugging sternum and flank
    belly_rings = []
    for y, z_mid, rx, _rz_top, rz_bot in torso_stations[2:-1]:
        ring = []
        for j in range(12):
            t = (j / 12) * math.pi * 2.0
            x = math.cos(t) * (rx * 0.60)
            z = (z_mid - rz_bot * 0.72) + math.sin(t) * 0.082
            ring.append((x, y, z))
        belly_rings.append(ring)
    belly_obj = create_lofted_mesh(
        "Reindeer_Underbelly", belly_rings, cream_mat, subdiv=1, color_fn=cream_color_fn
    )
    bind_part(belly_obj)
    assign_gradient_weights(belly_obj, spine_weights)

    # Lush sculpted winter chest ruff bib + side shoulder fleece tufts
    ruff_pts = [
        (0.0, -0.44, 0.77),
        (0.0, -0.52, 0.90),
        (0.0, -0.58, 1.06),
        (0.0, -0.63, 1.24),
        (0.0, -0.67, 1.38),
    ]
    ruff_obj = create_tapered_tube(
        "Reindeer_ChestRuff",
        ruff_pts,
        [0.095, 0.195, 0.225, 0.165, 0.095],
        16,
        cream_mat,
        subdiv=1,
        aspect_xy=(0.88, 1.05),
        color_fn=cream_color_fn,
    )
    bind_part(ruff_obj)
    assign_gradient_weights(
        ruff_obj,
        [
            ("Chest", Vector((0, -0.18, 0.99)), Vector((0, -0.44, 1.03)), 5.0),
            ("Neck", Vector((0, -0.44, 1.03)), Vector((0, -0.68, 1.40)), 5.5),
        ],
    )

    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        flank_tuft = create_uv_sphere(
            f"ChestRuff_Flank_{side_tag}",
            (sx * 0.15, -0.47, 0.95),
            (0.072, 0.105, 0.135),
            1.0,
            cream_mat,
            segs=14,
            rings=10,
            color_fn=cream_color_fn,
        )
        bind_part(flank_tuft)
        assign_full_weight(flank_tuft, "Chest")

    # ---- 4. Sculpted S-Curved Neck, Noble Head, Glossy Eyes & Blinking Eyelids ----
    neck_pts = [
        (0.0, -0.41, 1.02),
        (0.0, -0.50, 1.15),
        (0.0, -0.59, 1.29),
        (0.0, -0.66, 1.41),
        (0.0, -0.71, 1.46),
    ]
    neck_obj = create_tapered_tube(
        "Reindeer_Neck",
        neck_pts,
        [0.19, 0.168, 0.146, 0.132, 0.118],
        16,
        coat_mat,
        subdiv=1,
        aspect_xy=(0.86, 1.04),
        color_fn=coat_color_fn,
    )
    bind_part(neck_obj)
    assign_gradient_weights(
        neck_obj,
        [
            ("Chest", Vector((0, -0.18, 0.99)), Vector((0, -0.44, 1.03)), 5.5),
            ("Neck", Vector((0, -0.44, 1.03)), Vector((0, -0.68, 1.40)), 6.0),
            ("Head", Vector((0, -0.68, 1.40)), Vector((0, -1.00, 1.35)), 5.5),
        ],
    )

    # Sculpted Noble Head (cranium -> orbital brow -> nasal bridge -> velvety snout)
    head_stations = [
        # y,      z_mid, rx,    rz
        (-0.61,  1.45,  0.092, 0.092),
        (-0.70,  1.46,  0.148, 0.142),
        (-0.79,  1.44,  0.138, 0.132),
        (-0.88,  1.39,  0.100, 0.098),
        (-0.98,  1.35,  0.086, 0.084),
        (-1.06,  1.33,  0.070, 0.066),
    ]
    head_rings = []
    for y, z_mid, rx, rz in head_stations:
        ring = []
        for j in range(16):
            ang = (j / 16) * math.pi * 2.0
            ca, sa = math.cos(ang), math.sin(ang)
            x = ca * rx
            z = z_mid + sa * rz * (0.94 if sa > 0 else 1.04)
            ring.append((x, y, z))
        head_rings.append(ring)

    head_obj = create_lofted_mesh(
        "Reindeer_Head", head_rings, coat_mat, subdiv=1, color_fn=coat_color_fn
    )
    bind_part(head_obj)
    assign_full_weight(head_obj, "Head")

    # Velvety darker muzzle + distinctive cream caribou muzzle halo + cream chin
    muzzle_obj = create_uv_sphere(
        "Reindeer_MuzzlePad",
        (0.0, -0.99, 1.335),
        (0.085, 0.095, 0.078),
        1.0,
        muzzle_mat,
        segs=14,
        rings=10,
    )
    bind_part(muzzle_obj)
    assign_full_weight(muzzle_obj, "Head")

    muzzle_halo_pts = []
    for k in range(14):
        ang = (k / 14) * math.pi * 2.0
        mx = math.cos(ang) * 0.082
        mz = 1.332 + math.sin(ang) * 0.068
        muzzle_halo_pts.append((mx, -0.985, mz))
    muzzle_halo = create_tapered_tube(
        "Reindeer_MuzzleHalo",
        muzzle_halo_pts,
        [0.017] * len(muzzle_halo_pts),
        6,
        cream_mat,
        subdiv=0,
        closed=True,
        color_fn=cream_color_fn,
    )
    bind_part(muzzle_halo)
    assign_full_weight(muzzle_halo, "Head")

    chin_obj = create_uv_sphere(
        "Reindeer_Chin",
        (0.0, -0.94, 1.275),
        (0.056, 0.092, 0.042),
        1.0,
        cream_mat,
        segs=14,
        rings=10,
        color_fn=cream_color_fn,
    )
    bind_part(chin_obj)
    assign_full_weight(chin_obj, "Head")

    # Nose: Glowing Ruby (Rudolph) OR Velvet Dark + Nostrils (Classica)
    nose_obj = create_uv_sphere(
        "Reindeer_Nose",
        (0.0, -1.075, 1.350),
        (0.054 if is_rudolph else 0.048, 0.048, 0.044),
        1.0,
        nose_mat,
        segs=18,
        rings=12,
    )
    bind_part(nose_obj)
    assign_full_weight(nose_obj, "Head")

    if is_rudolph:
        brow_star = create_octa_gem(
            "Head_GoldStar",
            0.036,
            (0.85, 0.45, 1.15),
            (0.0, -0.84, 1.54),
            (0.22, 0.0, 0.0),
            gold_star_mat,
        )
        bind_part(brow_star)
        assign_full_weight(brow_star, "Head")
    else:
        for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
            nostril = create_uv_sphere(
                f"Reindeer_Nostril_{side_tag}",
                (sx * 0.028, -1.09, 1.345),
                (0.014, 0.014, 0.012),
                1.0,
                coat_mat,
                segs=10,
                rings=8,
                color_fn=coat_color_fn,
            )
            bind_part(nostril)
            assign_full_weight(nostril, "Head")

    # Eyes (amber outer iris + deep glossy pupil + specular catchlight glint + animated eyelids + brow ridge)
    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        ex, ey, ez = sx * 0.104, -0.785, 1.455
        iris = create_uv_sphere(
            f"Reindeer_EyeIris_{side_tag}",
            (ex, ey, ez),
            (0.028, 0.033, 0.033),
            1.0,
            eye_iris_mat,
            segs=14,
            rings=10,
        )
        bind_part(iris)
        assign_full_weight(iris, "Head")

        pupil = create_uv_sphere(
            f"Reindeer_EyePupil_{side_tag}",
            (ex + sx * 0.008, ey - 0.006, ez),
            (0.023, 0.026, 0.028),
            1.0,
            eye_mat,
            segs=14,
            rings=10,
        )
        bind_part(pupil)
        assign_full_weight(pupil, "Head")

        glint = create_uv_sphere(
            f"Reindeer_EyeGlint_{side_tag}",
            (ex + sx * 0.022, ey - 0.016, ez + 0.012),
            (0.007, 0.007, 0.007),
            1.0,
            eye_glint_mat,
            segs=8,
            rings=6,
        )
        bind_part(glint)
        assign_full_weight(glint, "Head")

        # Animated upper eyelid dome (rotates down around Eyelid_L/R bone to blink!)
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=0.035)
        # Keep upper hemisphere as lid cap
        to_del = [v for v in bm.verts if v.co.z < -0.003]
        bmesh.ops.delete(bm, geom=to_del, context='VERTS')
        mesh = bpy.data.meshes.new(f"Eyelid_{side_tag}_Mesh")
        bm.to_mesh(mesh)
        bm.free()
        lid = bpy.data.objects.new(f"Reindeer_Eyelid_{side_tag}", mesh)
        bpy.context.collection.objects.link(lid)
        lid.location = Vector((ex, ey, ez))
        lid.rotation_euler = Euler((-0.95, 0.0, 0.0), 'XYZ')  # Open position resting above eye
        bake_mesh_transform(lid)
        lid.data.materials.append(eyelid_mat)
        set_smooth(lid)
        bind_part(lid)
        assign_full_weight(lid, f"Eyelid_{side_tag}")

        # Soft cream cheek highlight
        cheek = create_uv_sphere(
            f"Reindeer_Cheek_{side_tag}",
            (sx * 0.092, -0.76, 1.38),
            (0.052, 0.068, 0.044),
            1.0,
            cream_mat,
            segs=12,
            rings=8,
            color_fn=cream_color_fn,
        )
        bind_part(cheek)
        assign_full_weight(cheek, "Head")

    # Cupped Articulated Ears
    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        ear_obj = create_tapered_tube(
            f"Reindeer_Ear_{side_tag}",
            [
                (sx * 0.115, -0.66, 1.49),
                (sx * 0.175, -0.62, 1.535),
                (sx * 0.235, -0.585, 1.568),
                (sx * 0.275, -0.565, 1.585),
            ],
            [0.028, 0.044, 0.034, 0.010],
            10,
            coat_mat,
            subdiv=0,
            aspect_xy=(1.0, 0.65),
            color_fn=coat_color_fn,
        )
        bind_part(ear_obj)
        assign_full_weight(ear_obj, f"Ear_{side_tag}")

        ear_in = create_tapered_tube(
            f"Reindeer_EarInner_{side_tag}",
            [
                (sx * 0.128, -0.672, 1.49),
                (sx * 0.188, -0.635, 1.534),
                (sx * 0.240, -0.602, 1.565),
            ],
            [0.018, 0.028, 0.013],
            8,
            ear_inner_mat,
            subdiv=0,
        )
        bind_part(ear_in)
        assign_full_weight(ear_in, f"Ear_{side_tag}")

    # ---- 5. Fitted Artisan Leather Headstall Bridle & Reins ----
    noseband_pts = []
    for k in range(20):
        ang = (k / 20) * math.pi * 2.0
        nx = math.cos(ang) * 0.095
        nz = 1.36 + math.sin(ang) * 0.088
        noseband_pts.append((nx, -0.905, nz))
    noseband = create_tapered_tube(
        "Bridle_Noseband", noseband_pts, [0.012] * len(noseband_pts), 8, harness_mat, subdiv=0, closed=True
    )
    bind_part(noseband)
    assign_full_weight(noseband, "Head")

    browband = create_tapered_tube(
        "Bridle_Browband",
        [
            (-0.132, -0.71, 1.495),
            (-0.07, -0.78, 1.532),
            (0.0, -0.805, 1.542),
            (0.07, -0.78, 1.532),
            (0.132, -0.71, 1.495),
        ],
        [0.012, 0.013, 0.014, 0.013, 0.012],
        8,
        harness_mat,
        subdiv=0,
    )
    bind_part(browband)
    assign_full_weight(browband, "Head")

    crown_strap = create_tapered_tube(
        "Bridle_CrownStrap",
        [
            (-0.132, -0.71, 1.495),
            (-0.085, -0.64, 1.555),
            (0.0, -0.625, 1.568),
            (0.085, -0.64, 1.555),
            (0.132, -0.71, 1.495),
        ],
        [0.011] * 5,
        8,
        harness_mat,
        subdiv=0,
    )
    bind_part(crown_strap)
    assign_full_weight(crown_strap, "Head")

    if not is_rudolph:
        brow_stud = create_octa_gem(
            "Bridle_BrowStud",
            0.024,
            (0.9, 0.5, 1.0),
            (0.0, -0.812, 1.542),
            (0.2, 0.0, 0.0),
            brass_mat,
        )
        bind_part(brow_stud)
        assign_full_weight(brow_stud, "Head")

    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        cheek_strap = create_tapered_tube(
            f"Bridle_Cheek_{side_tag}",
            [
                (sx * 0.132, -0.71, 1.495),
                (sx * 0.118, -0.81, 1.425),
                (sx * 0.095, -0.905, 1.365),
            ],
            [0.011, 0.011, 0.011],
            8,
            harness_mat,
            subdiv=0,
        )
        bind_part(cheek_strap)
        assign_full_weight(cheek_strap, "Head")

        bit_ring_pts = []
        for k in range(12):
            ang = (k / 12) * math.pi * 2.0
            bit_ring_pts.append((sx * 0.098, -0.915 + math.cos(ang) * 0.022, 1.34 + math.sin(ang) * 0.022))
        bit_ring = create_tapered_tube(
            f"Bridle_BitRing_{side_tag}", bit_ring_pts, [0.006] * len(bit_ring_pts), 6, brass_mat, subdiv=0, closed=True
        )
        bind_part(bit_ring)
        assign_full_weight(bit_ring, "Head")

        # Leather reins draped gracefully from bit ring over neck toward saddle pommel
        rein_pts = [
            (sx * 0.102, -0.915, 1.34),
            (sx * 0.145, -0.74, 1.24),
            (sx * 0.165, -0.53, 1.18),
            (sx * 0.125, -0.30, 1.20),
            (sx * 0.055, -0.18, 1.24),
        ]
        rein_obj = create_tapered_tube(
            f"Bridle_Rein_{side_tag}", rein_pts, [0.009] * 5, 6, leather_dark_mat, subdiv=0
        )
        bind_part(rein_obj)
        assign_gradient_weights(
            rein_obj,
            [
                ("Head", Vector((0, -0.68, 1.40)), Vector((0, -1.00, 1.35)), 5.5),
                ("Neck", Vector((0, -0.44, 1.03)), Vector((0, -0.68, 1.40)), 5.5),
                ("Chest", Vector((0, -0.18, 0.99)), Vector((0, -0.44, 1.03)), 5.5),
            ],
        )

    # ---- 6. Majestic Palmate Caribou Antlers (Burr + Beam + Shovel Brow + Bez + Crown Tines) ----
    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        # Basal pedicle burr
        burr = create_uv_sphere(
            f"Antler_Burr_{side_tag}",
            (sx * 0.058, -0.675, 1.54),
            (0.036, 0.036, 0.022),
            1.0,
            antler_mat,
            segs=12,
            rings=8,
            color_fn=antler_color_fn,
        )
        bind_part(burr)
        assign_full_weight(burr, "Head")

        # Main sweeping beam
        beam = create_tapered_tube(
            f"Antler_Beam_{side_tag}",
            [
                (sx * 0.058, -0.67, 1.545),
                (sx * 0.115, -0.59, 1.68),
                (sx * 0.185, -0.51, 1.83),
                (sx * 0.230, -0.49, 1.99),
                (sx * 0.215, -0.58, 2.13),
                (sx * 0.160, -0.73, 2.22),
            ],
            [0.025, 0.023, 0.021, 0.018, 0.014, 0.007],
            8,
            antler_mat,
            subdiv=0,
            color_fn=antler_color_fn,
        )
        bind_part(beam)
        assign_full_weight(beam, "Head")

        # Palmate caribou brow shovel (flattened broad forward blade)
        brow = create_tapered_tube(
            f"Antler_BrowShovel_{side_tag}",
            [
                (sx * 0.095, -0.61, 1.65),
                (sx * 0.088, -0.74, 1.71),
                (sx * 0.062, -0.87, 1.75),
                (sx * 0.045, -0.94, 1.77),
            ],
            [0.017, 0.021, 0.025, 0.008],
            8,
            antler_mat,
            subdiv=0,
            aspect_xy=(0.55, 1.35),
            color_fn=antler_color_fn,
        )
        bind_part(brow)
        assign_full_weight(brow, "Head")

        # Bez tine
        bez = create_tapered_tube(
            f"Antler_BezTine_{side_tag}",
            [
                (sx * 0.155, -0.54, 1.78),
                (sx * 0.178, -0.69, 1.85),
                (sx * 0.158, -0.81, 1.92),
            ],
            [0.016, 0.013, 0.006],
            8,
            antler_mat,
            subdiv=0,
            color_fn=antler_color_fn,
        )
        bind_part(bez)
        assign_full_weight(bez, "Head")

        # Upper crown tines + back point
        crown_a = create_tapered_tube(
            f"Antler_CrownA_{side_tag}",
            [
                (sx * 0.222, -0.50, 1.97),
                (sx * 0.278, -0.57, 2.09),
                (sx * 0.262, -0.66, 2.20),
            ],
            [0.015, 0.012, 0.005],
            8,
            antler_mat,
            subdiv=0,
            color_fn=antler_color_fn,
        )
        bind_part(crown_a)
        assign_full_weight(crown_a, "Head")

        crown_b = create_tapered_tube(
            f"Antler_CrownB_{side_tag}",
            [
                (sx * 0.198, -0.62, 2.14),
                (sx * 0.190, -0.71, 2.26),
            ],
            [0.013, 0.005],
            8,
            antler_mat,
            subdiv=0,
            color_fn=antler_color_fn,
        )
        bind_part(crown_b)
        assign_full_weight(crown_b, "Head")

        back_tine = create_tapered_tube(
            f"Antler_BackTine_{side_tag}",
            [
                (sx * 0.200, -0.50, 1.88),
                (sx * 0.220, -0.40, 1.94),
            ],
            [0.013, 0.005],
            8,
            antler_mat,
            subdiv=0,
            color_fn=antler_color_fn,
        )
        bind_part(back_tine)
        assign_full_weight(back_tine, "Head")

    # ---- 7. Plush Two-Tone Tail ----
    tail_white = create_uv_sphere(
        "Reindeer_TailWhite",
        (0.0, 0.575, 1.075),
        (0.068, 0.105, 0.072),
        1.0,
        cream_mat,
        segs=14,
        rings=10,
        rotation=(-0.42, 0.0, 0.0),
        color_fn=cream_color_fn,
    )
    bind_part(tail_white)
    assign_full_weight(tail_white, "Tail")

    tail_top = create_uv_sphere(
        "Reindeer_TailTop",
        (0.0, 0.565, 1.110),
        (0.048, 0.088, 0.034),
        1.0,
        coat_mat,
        segs=12,
        rings=8,
        rotation=(-0.42, 0.0, 0.0),
        color_fn=coat_color_fn,
    )
    bind_part(tail_top)
    assign_full_weight(tail_top, "Tail")

    # ---- 8. Four Articulated Legs + Fur Socks + Cleft Cloven Hooves + Dewclaws ----
    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        # Front Leg
        hx = sx * 0.175
        f_leg = create_tapered_tube(
            f"Leg_Front_{side_tag}",
            [
                (hx, -0.37, 0.99),
                (hx * 0.97, -0.36, 0.76),
                (hx * 0.95, -0.35, 0.54),
                (hx * 0.94, -0.37, 0.34),
                (hx * 0.93, -0.39, 0.125),
                (hx * 0.93, -0.40, 0.09),
            ],
            [0.132, 0.086, 0.056, 0.048, 0.045, 0.047],
            14,
            coat_mat,
            subdiv=1,
            color_fn=coat_color_fn,
        )
        bind_part(f_leg)
        assign_gradient_weights(
            f_leg,
            [
                (f"Shoulder_{side_tag}", Vector((hx, -0.37, 0.98)), Vector((hx * 0.95, -0.35, 0.54)), 14.0),
                (f"Forearm_{side_tag}", Vector((hx * 0.95, -0.35, 0.54)), Vector((hx * 0.93, -0.39, 0.12)), 14.0),
                (f"Hoof_F_{side_tag}", Vector((hx * 0.93, -0.39, 0.12)), Vector((hx * 0.93, -0.46, 0.0)), 14.0),
            ],
        )

        f_sock = create_uv_sphere(
            f"Sock_Front_{side_tag}",
            (hx * 0.93, -0.395, 0.115),
            (0.056, 0.062, 0.036),
            1.0,
            cream_mat,
            segs=12,
            rings=8,
            color_fn=cream_color_fn,
        )
        bind_part(f_sock)
        assign_full_weight(f_sock, f"Forearm_{side_tag}")

        # Cloven twin-toe front hoof + rear dewclaw
        for toe_tag, tx in [("In", -0.025 * sx), ("Out", 0.025 * sx)]:
            toe = create_tapered_tube(
                f"Hoof_Front_{side_tag}_{toe_tag}",
                [
                    (hx * 0.93 + tx * 0.7, -0.392, 0.095),
                    (hx * 0.93 + tx, -0.430, 0.044),
                    (hx * 0.93 + tx * 1.05, -0.455, 0.008),
                ],
                [0.032, 0.034, 0.026],
                8,
                hoof_mat,
                subdiv=0,
            )
            bind_part(toe)
            assign_full_weight(toe, f"Hoof_F_{side_tag}")

        f_dew = create_uv_sphere(
            f"Dewclaw_F_{side_tag}",
            (hx * 0.93, -0.34, 0.135),
            (0.014, 0.022, 0.016),
            1.0,
            hoof_mat,
            segs=8,
            rings=6,
            rotation=(0.45, 0.0, 0.0),
        )
        bind_part(f_dew)
        assign_full_weight(f_dew, f"Forearm_{side_tag}")

        # Hind Leg
        px = sx * 0.185
        b_leg = create_tapered_tube(
            f"Leg_Hind_{side_tag}",
            [
                (px, 0.36, 1.00),
                (px * 0.96, 0.42, 0.75),
                (px * 0.94, 0.47, 0.52),
                (px * 0.93, 0.43, 0.32),
                (px * 0.92, 0.39, 0.125),
                (px * 0.92, 0.38, 0.09),
            ],
            [0.158, 0.104, 0.064, 0.052, 0.046, 0.048],
            14,
            coat_mat,
            subdiv=1,
            color_fn=coat_color_fn,
        )
        bind_part(b_leg)
        assign_gradient_weights(
            b_leg,
            [
                (f"Thigh_{side_tag}", Vector((px, 0.36, 0.99)), Vector((px * 0.94, 0.47, 0.52)), 14.0),
                (f"Shin_{side_tag}", Vector((px * 0.94, 0.47, 0.52)), Vector((px * 0.92, 0.39, 0.12)), 14.0),
                (f"Hoof_B_{side_tag}", Vector((px * 0.92, 0.39, 0.12)), Vector((px * 0.92, 0.32, 0.0)), 14.0),
            ],
        )

        b_sock = create_uv_sphere(
            f"Sock_Hind_{side_tag}",
            (px * 0.92, 0.385, 0.115),
            (0.056, 0.062, 0.036),
            1.0,
            cream_mat,
            segs=12,
            rings=8,
            color_fn=cream_color_fn,
        )
        bind_part(b_sock)
        assign_full_weight(b_sock, f"Shin_{side_tag}")

        for toe_tag, tx in [("In", -0.025 * sx), ("Out", 0.025 * sx)]:
            b_toe = create_tapered_tube(
                f"Hoof_Hind_{side_tag}_{toe_tag}",
                [
                    (px * 0.92 + tx * 0.7, 0.385, 0.095),
                    (px * 0.92 + tx, 0.350, 0.044),
                    (px * 0.92 + tx * 1.05, 0.325, 0.008),
                ],
                [0.032, 0.034, 0.026],
                8,
                hoof_mat,
                subdiv=0,
            )
            bind_part(b_toe)
            assign_full_weight(b_toe, f"Hoof_B_{side_tag}")

        b_dew = create_uv_sphere(
            f"Dewclaw_B_{side_tag}",
            (px * 0.92, 0.435, 0.135),
            (0.014, 0.022, 0.016),
            1.0,
            hoof_mat,
            segs=8,
            rings=6,
            rotation=(0.45, 0.0, 0.0),
        )
        bind_part(b_dew)
        assign_full_weight(b_dew, f"Shin_{side_tag}")

    # ---- 9. Artisan Velvet Blanket, Quilted Leather Riding Saddle & Stirrups ----
    # Conformal velvet saddle blanket
    blanket_rings = []
    for y in [0.22, 0.08, -0.06, -0.20, -0.31]:
        ring = []
        for j in range(13):
            u = (j / 12) * 2.0 - 1.0
            p, _n = eval_torso_point(y, u * 1.44, offset=0.016)
            ring.append(tuple(p))
        blanket_rings.append(ring)
    blanket_obj = create_lofted_mesh(
        "Saddle_Blanket", blanket_rings, blanket_mat, cap_start=False, cap_end=False, subdiv=1
    )
    sol_mod = blanket_obj.modifiers.new(name="Solidify", type='SOLIDIFY')
    sol_mod.thickness = 0.018
    sol_mod.offset = 1.0
    bind_part(blanket_obj)
    assign_gradient_weights(blanket_obj, spine_weights)

    # Gold brocade piping tracing blanket perimeter
    piping_pts = []
    for k in range(7):
        y = 0.22 - (k / 6) * 0.53
        piping_pts.append(tuple(eval_torso_point(y, 1.44, 0.032)[0]))
    for k in range(1, 7):
        th = 1.44 - (k / 6) * 2.88
        piping_pts.append(tuple(eval_torso_point(-0.31, th, 0.032)[0]))
    for k in range(1, 7):
        y = -0.31 + (k / 6) * 0.53
        piping_pts.append(tuple(eval_torso_point(y, -1.44, 0.032)[0]))
    for k in range(1, 6):
        th = -1.44 + (k / 6) * 2.88
        piping_pts.append(tuple(eval_torso_point(0.22, th, 0.032)[0]))
    piping = create_tapered_tube(
        "Saddle_GoldPiping", piping_pts, [0.009] * len(piping_pts), 6, brass_mat, subdiv=0, closed=True
    )
    bind_part(piping)
    assign_gradient_weights(piping, spine_weights)

    # Shearling fleece trim rolls front & rear
    for fname, fy, fr in [("FleeceRoll_Rear", 0.20, 0.022), ("FleeceRoll_Front", -0.28, 0.024)]:
        fpts = [
            tuple(eval_torso_point(fy, (-1.0 + 2.0 * k / 10) * 0.72, 0.038)[0])
            for k in range(11)
        ]
        froll = create_tapered_tube(
            fname, fpts, [fr] * len(fpts), 8, cream_mat, subdiv=0, color_fn=cream_color_fn
        )
        bind_part(froll)
        assign_gradient_weights(froll, spine_weights)

    # Quilted Cognac Suede Saddle Seat + Leather Shell + Brass Pommel & Cantle Arches
    seat_rings = []
    for y in [0.14, 0.04, -0.05, -0.14, -0.22]:
        ring = []
        for j in range(9):
            v = (j / 8) * 2.0 - 1.0
            # Cantle rises at rear (y=+0.14), pommel rises slightly at front (y=-0.22)
            lift = 0.042 + (0.055 * (1.0 - v * v) if y > 0.08 else 0.032 * (1.0 - v * v) if y < -0.16 else 0.0)
            p, _n = eval_torso_point(y, v * 0.76, offset=lift)
            ring.append(tuple(p))
        seat_rings.append(ring)
    seat_obj = create_lofted_mesh(
        "Saddle_Seat",
        seat_rings,
        saddle_seat_mat,
        cap_start=False,
        cap_end=False,
        subdiv=1,
        color_fn=seat_color_fn,
    )
    seat_sol = seat_obj.modifiers.new(name="Solidify", type='SOLIDIFY')
    seat_sol.thickness = 0.022
    seat_sol.offset = 1.0
    bind_part(seat_obj)
    assign_gradient_weights(seat_obj, spine_weights)

    # Brass Pommel & Cantle Crest Arches
    for arch_name, ay, amp in [("Saddle_CantleBrass", 0.14, 0.075), ("Saddle_PommelBrass", -0.22, 0.055)]:
        apts = []
        for k in range(9):
            v = (k / 8) * 2.0 - 1.0
            p, _n = eval_torso_point(ay, v * 0.74, offset=0.055 + amp * math.cos(v * math.pi * 0.5))
            apts.append(tuple(p))
        arch_obj = create_tapered_tube(arch_name, apts, [0.011] * 9, 8, brass_mat, subdiv=0)
        bind_part(arch_obj)
        assign_full_weight(arch_obj, "Spine")

    # Side Saddle Flaps, Knee Rolls, Stirrup Leathers & Brass Stirrup Irons
    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        kpts = []
        for k in range(7):
            t = k / 6
            y = -0.18 + t * 0.10
            th = sx * (0.55 + t * 0.45)
            kpts.append(tuple(eval_torso_point(y, th, 0.048)[0]))
        knee_roll = create_tapered_tube(
            f"Saddle_KneeRoll_{side_tag}",
            kpts,
            [0.016 + math.sin((k / 6) * math.pi) * 0.012 for k in range(7)],
            8,
            leather_dark_mat,
            subdiv=0,
        )
        bind_part(knee_roll)
        assign_full_weight(knee_roll, "Spine")

        # Brass crest medallion on saddle flap
        med_p, med_n = eval_torso_point(-0.04, sx * 0.98, 0.042)
        med = create_uv_sphere(
            f"Saddle_Medallion_{side_tag}",
            tuple(med_p),
            (0.012, 0.026, 0.026),
            1.0,
            brass_mat,
            segs=10,
            rings=8,
        )
        bind_part(med)
        assign_full_weight(med, "Spine")

        # Stirrup Leather & Brass Stirrup Iron hanging cleanly on flank
        st_top = eval_torso_point(-0.05, sx * 0.78, 0.045)[0]
        st_mid = eval_torso_point(-0.04, sx * 1.18, 0.048)[0]
        st_bot = Vector((st_mid.x + sx * 0.026, -0.02, st_mid.z - 0.18))
        stirrup_strap = create_tapered_tube(
            f"Saddle_StirrupStrap_{side_tag}",
            [tuple(st_top), tuple(st_mid), tuple(st_bot)],
            [0.011, 0.011, 0.010],
            6,
            leather_dark_mat,
            subdiv=0,
        )
        bind_part(stirrup_strap)
        assign_full_weight(stirrup_strap, "Spine")

        iron_pts = [
            (st_bot.x, st_bot.y - 0.044, st_bot.z),
            (st_bot.x, st_bot.y, st_bot.z + 0.022),
            (st_bot.x, st_bot.y + 0.044, st_bot.z),
            (st_bot.x, st_bot.y + 0.040, st_bot.z - 0.065),
            (st_bot.x, st_bot.y - 0.040, st_bot.z - 0.065),
        ]
        iron = create_tapered_tube(
            f"Saddle_StirrupIron_{side_tag}", iron_pts, [0.0085] * 5, 6, brass_mat, subdiv=0, closed=True
        )
        bind_part(iron)
        assign_full_weight(iron, "Spine")

        tread = create_box_mesh(
            f"Saddle_StirrupTread_{side_tag}",
            (0.024, 0.084, 0.012),
            (st_bot.x, st_bot.y, st_bot.z - 0.065),
            (0.0, 0.0, 0.0),
            leather_dark_mat,
        )
        bind_part(tread)
        assign_full_weight(tread, "Spine")

    # Leather belly girth strap + cozy rolled fleece bedroll behind cantle + crupper
    girth_pts = [
        tuple(eval_torso_point(-0.07, 0.95 + (k / 14) * (math.pi * 2.0 - 1.90), 0.018)[0])
        for k in range(15)
    ]
    girth_obj = create_tapered_tube(
        "Saddle_Girth", girth_pts, [0.016] * len(girth_pts), 8, leather_dark_mat, subdiv=0
    )
    bind_part(girth_obj)
    assign_full_weight(girth_obj, "Spine")

    roll_c = eval_torso_point(0.245, 0.0, 0.065)[0]
    bedroll = create_tapered_tube(
        "Saddle_Bedroll",
        [(-0.135, roll_c.y, roll_c.z), (0.0, roll_c.y, roll_c.z), (0.135, roll_c.y, roll_c.z)],
        [0.042, 0.044, 0.042],
        10,
        blanket_mat,
        subdiv=0,
    )
    bind_part(bedroll)
    assign_full_weight(bedroll, "Pelvis")

    crupper = create_tapered_tube(
        "Saddle_Crupper",
        [
            tuple(eval_torso_point(0.20, 0.0, 0.042)[0]),
            tuple(eval_torso_point(0.36, 0.0, 0.022)[0]),
            (0.0, 0.51, 1.075),
        ],
        [0.010, 0.010, 0.010],
        6,
        leather_dark_mat,
        subdiv=0,
    )
    bind_part(crupper)
    assign_full_weight(crupper, "Pelvis")

    # ---- 10. Festive Breastcollar, Central Holly Rosette & 5 Brass Sleigh Bells ----
    collar_pts = [
        (0.0, -0.34, 1.24),
        (-0.22, -0.45, 1.12),
        (-0.19, -0.56, 0.99),
        (0.0, -0.62, 0.94),
        (0.19, -0.56, 0.99),
        (0.22, -0.45, 1.12),
    ]
    collar_obj = create_tapered_tube(
        "Harness_Collar", collar_pts, [0.036] * 6, 8, harness_mat, subdiv=0, closed=True
    )
    bind_part(collar_obj)
    assign_gradient_weights(
        collar_obj,
        [
            ("Chest", Vector((0, -0.18, 0.99)), Vector((0, -0.44, 1.03)), 5.0),
            ("Neck", Vector((0, -0.44, 1.03)), Vector((0, -0.68, 1.40)), 5.0),
        ],
    )

    # Ornate center chest brass rosette + holly leaves + berry
    rosette = create_uv_sphere(
        "Harness_Rosette", (0.0, -0.635, 0.955), (0.056, 0.022, 0.056), 1.0, brass_mat, segs=16, rings=10
    )
    bind_part(rosette)
    assign_full_weight(rosette, "Chest")

    rosette_star = create_octa_gem(
        "Harness_RosetteStar", 0.042, (1.0, 0.45, 1.0), (0.0, -0.652, 0.955), (0.0, 0.0, 0.0), gold_star_mat
    )
    bind_part(rosette_star)
    assign_full_weight(rosette_star, "Chest")

    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        leaf = create_uv_sphere(
            f"Harness_HollyLeaf_{side_tag}",
            (sx * 0.042, -0.642, 0.99),
            (0.026, 0.012, 0.048),
            1.0,
            holly_green_mat,
            segs=10,
            rings=8,
            rotation=(0.0, sx * -0.55, 0.0),
        )
        bind_part(leaf)
        assign_full_weight(leaf, "Chest")

    berry = create_uv_sphere(
        "Harness_HollyBerry", (0.0, -0.656, 0.988), (0.020, 0.018, 0.020), 1.0, holly_berry_mat, segs=10, rings=8
    )
    bind_part(berry)
    assign_full_weight(berry, "Chest")

    # Five Artisan Brass Sleigh Bells rigged to Bells_Pivot for subtle lively sway
    bell_specs = [
        ("Bell_FarL", -0.17, -0.575, 0.975, 0.036),
        ("Bell_MidL", -0.08, -0.615, 0.915, 0.040),
        ("Bell_Center", 0.0, -0.635, 0.875, 0.048),
        ("Bell_MidR", 0.08, -0.615, 0.915, 0.040),
        ("Bell_FarR", 0.17, -0.575, 0.975, 0.036),
    ]
    for bname, bx, by, bz, br in bell_specs:
        bell_body = create_uv_sphere(
            bname, (bx, by, bz), (br, br, br), 1.0, brass_mat, segs=14, rings=10
        )
        bind_part(bell_body)
        assign_full_weight(bell_body, "Bells_Pivot")

        bell_slit = create_box_mesh(
            f"{bname}_Slit", (br * 0.85, br * 0.85, br * 0.24), (bx, by, bz - br * 0.56), (0, 0, 0), hoof_mat
        )
        bind_part(bell_slit)
        assign_full_weight(bell_slit, "Bells_Pivot")

    # ---- 11. Author 6 Smooth, Lifelike Blender NLA Animation Clips ----
    # Order intentionally starts with Idle, then Walk, Prance, Gallop, Graze, Celebrate!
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

    # Clip 1: Idle (frames 1..96 @ 24fps = 4.0s — breathing, blink, ear flicks, alert look-around)
    idle_act = bpy.data.actions.new("Idle")
    arm_obj.animation_data.action = idle_act
    clear_pose()
    idle_bones = {"Chest", "Neck", "Head", "Ear_L", "Ear_R", "Eyelid_L", "Eyelid_R", "Bells_Pivot", "Tail"}
    key_rest_remaining(idle_bones, [1, 96])
    for i in range(17):
        t = i / 16.0
        f = 1 + i * 6
        a = t * math.pi * 2.0
        breath = math.sin(a * 2.0) * 0.012
        key_bone("Chest", f, rot=(breath, 0.0, 0.0))
        key_bone("Neck", f, rot=(math.sin(a) * 0.045, 0.0, math.sin(a) * 0.055))
        key_bone("Head", f, rot=(math.sin(a * 2.0) * 0.035, math.sin(a) * 0.04, math.sin(a) * 0.14))
        key_bone("Ear_L", f, rot=(0.0, 0.0, math.sin(a * 3.0) * 0.11))
        key_bone("Ear_R", f, rot=(0.0, 0.0, -math.sin(a * 3.0 + 0.7) * 0.11))
        key_bone("Bells_Pivot", f, rot=(math.sin(a * 2.0) * 0.03, 0.0, math.sin(a) * 0.02))
        key_bone("Tail", f, rot=(0.0, 0.0, math.sin(a * 4.0) * 0.18))
    # Crisp realistic double-blink around frames 34 & 74 (+rot.x closes upper lid down over pupil)
    for f_open, f_shut, f_reopen in [(31, 34, 38), (71, 74, 78)]:
        key_bone("Eyelid_L", f_open, rot=(0.0, 0.0, 0.0))
        key_bone("Eyelid_R", f_open, rot=(0.0, 0.0, 0.0))
        key_bone("Eyelid_L", f_shut, rot=(1.65, 0.0, 0.0))
        key_bone("Eyelid_R", f_shut, rot=(1.65, 0.0, 0.0))
        key_bone("Eyelid_L", f_reopen, rot=(0.0, 0.0, 0.0))
        key_bone("Eyelid_R", f_reopen, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_L", 1, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_R", 1, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_L", 96, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_R", 96, rot=(0.0, 0.0, 0.0))
    finalize_action_to_nla(idle_act, 96)

    # Clip 2: Walk (frames 1..25 @ 24fps = 1.0s — grounded diagonal caribou walk with natural knee fold)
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
        # Pelvis local +Z points world -Z, so negative local Z lifts the body upward
        bob = -0.015 + abs(math.cos(a)) * 0.030
        key_bone("Pelvis", f, loc=(0.0, 0.0, -bob), rot=(math.cos(a) * 0.02, 0.0, math.sin(a) * 0.025))
        key_bone("Spine", f, rot=(0.0, 0.0, -math.sin(a) * 0.025))
        key_bone("Chest", f, rot=(-math.cos(a) * 0.02, 0.0, 0.0))
        key_bone("Neck", f, rot=(0.12 + math.sin(a * 2.0) * 0.045, 0.0, 0.0))
        key_bone("Head", f, rot=(-0.10 - math.sin(a * 2.0) * 0.035, 0.0, 0.0))
        key_bone("Bells_Pivot", f, rot=(math.sin(a * 2.0) * 0.12, 0.0, math.cos(a) * 0.08))
        key_bone("Tail", f, rot=(0.18, 0.0, math.sin(a) * 0.16))

        # +rot.x = backward; -rot.x = forward reach; Forearm +rot.x folds knee backward during protraction
        fl_swing = max(0.0, -math.cos(a))
        fr_swing = max(0.0, math.cos(a))
        key_bone("Shoulder_L", f, rot=(d1 * 0.34, 0.0, 0.0))
        key_bone("Forearm_L", f, rot=(fl_swing * 0.78, 0.0, 0.0))
        key_bone("Hoof_F_L", f, rot=(fl_swing * 0.25, 0.0, 0.0))

        key_bone("Shoulder_R", f, rot=(d2 * 0.34, 0.0, 0.0))
        key_bone("Forearm_R", f, rot=(fr_swing * 0.78, 0.0, 0.0))
        key_bone("Hoof_F_R", f, rot=(fr_swing * 0.25, 0.0, 0.0))

        key_bone("Thigh_R", f, rot=(d1 * 0.32, 0.0, 0.0))
        key_bone("Shin_R", f, rot=(fl_swing * 0.45 - max(0.0, -d1) * 0.14, 0.0, 0.0))
        key_bone("Hoof_B_R", f, rot=(fl_swing * 0.18, 0.0, 0.0))

        key_bone("Thigh_L", f, rot=(d2 * 0.32, 0.0, 0.0))
        key_bone("Shin_L", f, rot=(fr_swing * 0.45 - max(0.0, -d2) * 0.14, 0.0, 0.0))
        key_bone("Hoof_B_L", f, rot=(fr_swing * 0.18, 0.0, 0.0))
    finalize_action_to_nla(walk_act, 25)

    # Clip 3: Prance (frames 1..29 @ 24fps = 1.17s — high-stepping festive North Pole dressage trot!)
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
        # Proud arched neck & chin tucked majestically
        key_bone("Neck", f, rot=(-0.15 + math.sin(a * 2.0) * 0.05, 0.0, 0.0))
        key_bone("Head", f, rot=(0.20 - math.sin(a * 2.0) * 0.04, 0.0, 0.0))
        key_bone("Ear_L", f, rot=(0.0, 0.0, 0.12))
        key_bone("Ear_R", f, rot=(0.0, 0.0, -0.12))
        key_bone("Bells_Pivot", f, rot=(math.sin(a * 2.0) * 0.24, 0.0, math.cos(a) * 0.10))
        key_bone("Tail", f, rot=(0.48, 0.0, math.sin(a) * 0.20))

        # Elevated dressage knee lift on front protraction
        key_bone("Shoulder_L", f, rot=(d1 * 0.48 - fl_lift * 0.24, 0.0, 0.0))
        key_bone("Forearm_L", f, rot=(fl_lift * 1.28, 0.0, 0.0))
        key_bone("Hoof_F_L", f, rot=(fl_lift * 0.38, 0.0, 0.0))

        key_bone("Shoulder_R", f, rot=(d2 * 0.48 - fr_lift * 0.24, 0.0, 0.0))
        key_bone("Forearm_R", f, rot=(fr_lift * 1.28, 0.0, 0.0))
        key_bone("Hoof_F_R", f, rot=(fr_lift * 0.38, 0.0, 0.0))

        key_bone("Thigh_R", f, rot=(d1 * 0.38, 0.0, 0.0))
        key_bone("Shin_R", f, rot=(fl_lift * 0.65 - max(0.0, d1) * 0.12, 0.0, 0.0))
        key_bone("Hoof_B_R", f, rot=(fl_lift * 0.22, 0.0, 0.0))

        key_bone("Thigh_L", f, rot=(d2 * 0.38, 0.0, 0.0))
        key_bone("Shin_L", f, rot=(fr_lift * 0.65 - max(0.0, d2) * 0.12, 0.0, 0.0))
        key_bone("Hoof_B_L", f, rot=(fr_lift * 0.22, 0.0, 0.0))
    finalize_action_to_nla(prance_act, 29)

    # Clip 4: Gallop (frames 1..17 @ 24fps = 0.67s — bounding Santa-sleigh gallop with suspension phase)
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
        key_bone("Neck", f, rot=(0.24 + math.sin(a) * 0.16, 0.0, 0.0))
        key_bone("Head", f, rot=(-0.20 - math.sin(a) * 0.12, 0.0, 0.0))
        key_bone("Bells_Pivot", f, rot=(0.18 + math.sin(a) * 0.28, 0.0, 0.0))
        key_bone("Tail", f, rot=(0.45 + math.sin(a) * 0.20, 0.0, 0.0))

        key_bone("Shoulder_L", f, rot=(fl * 0.58, 0.0, 0.0))
        key_bone("Forearm_L", f, rot=(max(0.0, -fl) * 1.15, 0.0, 0.0))
        key_bone("Hoof_F_L", f, rot=(max(0.0, -fl) * 0.30, 0.0, 0.0))

        key_bone("Shoulder_R", f, rot=(fr * 0.58, 0.0, 0.0))
        key_bone("Forearm_R", f, rot=(max(0.0, -fr) * 1.15, 0.0, 0.0))
        key_bone("Hoof_F_R", f, rot=(max(0.0, -fr) * 0.30, 0.0, 0.0))

        key_bone("Thigh_L", f, rot=(bl * 0.54, 0.0, 0.0))
        key_bone("Shin_L", f, rot=(max(0.0, -bl) * 0.80 - max(0.0, bl) * 0.16, 0.0, 0.0))
        key_bone("Hoof_B_L", f, rot=(max(0.0, -bl) * 0.24, 0.0, 0.0))

        key_bone("Thigh_R", f, rot=(br * 0.54, 0.0, 0.0))
        key_bone("Shin_R", f, rot=(max(0.0, -br) * 0.80 - max(0.0, br) * 0.16, 0.0, 0.0))
        key_bone("Hoof_B_R", f, rot=(max(0.0, -br) * 0.24, 0.0, 0.0))
    finalize_action_to_nla(gallop_act, 17)

    # Clip 5: Graze (frames 1..73 @ 24fps = 3.0s — graceful bow all the way down toward snow)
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
        (35, 0.98, 0.02, 0.0, 1.65),
        (39, 0.96, -0.06, -0.06, 0.0),
        (49, 1.0, 0.12, 0.08, 0.0),
        (60, 0.88, -0.04, 0.0, 0.0),
        (73, 0.0, 0.0, 0.0, 0.0),
    ]:
        # Lift Pelvis slightly (+0.03 world Z = -0.03 local Z) to compensate forward Chest pitch
        key_bone("Pelvis", f, loc=(0.0, 0.0, -dip * 0.03), rot=(dip * 0.02, 0.0, 0.0))
        key_bone("Chest", f, rot=(dip * 0.12, 0.0, 0.0))
        key_bone("Neck", f, rot=(dip * 1.72, 0.0, yaw))
        key_bone("Head", f, rot=(-dip * 0.36 + chew, 0.0, yaw * 0.5))
        key_bone("Ear_L", f, rot=(0.0, 0.0, dip * 0.16 + math.sin(f * 0.4) * 0.08))
        key_bone("Ear_R", f, rot=(0.0, 0.0, -dip * 0.16 - math.cos(f * 0.4) * 0.08))
        key_bone("Eyelid_L", f, rot=(blink, 0.0, 0.0))
        key_bone("Eyelid_R", f, rot=(blink, 0.0, 0.0))
        key_bone("Shoulder_L", f, rot=(-dip * 0.24, 0.0, 0.0))
        key_bone("Shoulder_R", f, rot=(dip * 0.06, 0.0, 0.0))
        key_bone("Bells_Pivot", f, rot=(dip * 0.14, 0.0, yaw * 0.35))
        key_bone("Tail", f, rot=(0.0, 0.0, math.sin(f * 0.35) * 0.22))
    finalize_action_to_nla(graze_act, 73)

    # Clip 6: Celebrate (frames 1..41 @ 24fps = 1.67s — playful festive rear/hop & proud antler toss)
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
        key_bone("Tail", f, rot=(0.45 * rear, 0.0, math.sin(a * 2.0) * 0.28))

        key_bone("Shoulder_L", f, rot=(-rear * 0.48, 0.0, 0.0))
        key_bone("Forearm_L", f, rot=(rear * 1.22, 0.0, 0.0))
        key_bone("Shoulder_R", f, rot=(-rear * 0.36, 0.0, 0.0))
        key_bone("Forearm_R", f, rot=(rear * 1.12, 0.0, 0.0))

        # Keep hind legs grounded while torso rears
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

    # Consolidate meshes by material after applying Subsurf/Solidify so vertex colors & bone weights stay intact
    # and draw calls drop from ~107 down to ~19 (one per material)!
    mat_buckets = {}
    for m in created_meshes:
        bpy.ops.object.select_all(action='DESELECT')
        m.select_set(True)
        bpy.context.view_layer.objects.active = m
        for mod in list(m.modifiers):
            if mod.type in ('SUBSURF', 'SOLIDIFY'):
                bpy.ops.object.modifier_apply(modifier=mod.name)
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
        target.name = f"Reindeer_{mat_key}"
        bpy.context.view_layer.objects.active = target
        bpy.ops.object.join()
        consolidated_meshes.append(target)

    # Select Armature + consolidated meshes for clean GLB export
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
    print(f"Exported upgraded Blender reindeer ({variant}) -> {output_path}")


if __name__ == "__main__":
    out_dir = os.path.abspath("src/assets/models")
    build_reindeer("rudolph", os.path.join(out_dir, "rena_blender_rudolph.glb"))
    build_reindeer("classica", os.path.join(out_dir, "rena_blender_classica.glb"))
