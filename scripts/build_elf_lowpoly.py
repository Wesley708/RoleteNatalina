"""
Builds and exports crisp flat-shaded low-poly Christmas Elf models matching
the attached reference character silhouette, complete with:
  - Faceted chibi proportions (~1.72m tall), pointed ears, button nose, eyebrows
  - Blinking flat-shaded eyelids (Eyelid_L / Eyelid_R)
  - Slouchy pointed elf hat with folded band & dangling gold bell (Hat_Mid / Hat_Tip)
  - Jagged flared elf collar, 2 chest buttons, brown belt + hollow gold buckle
  - Red-and-green horizontally striped stockings & curled-toe elf boots with bells
  - 3 Variants:
      1. classic  -> Matching reference image (green tunic, red hat w/ green band,
                     mismatched brown + red boots, chestnut hair)
      2. crimson  -> Festive berry-red tunic, green hat w/ red band, blonde hair
      3. elder    -> Workshop elder with sculpted low-poly white beard, emerald tunic,
                     berry hat & hazel eyes
  - 6 NLA Animations: Idle, Walk, Run, Wave, Work, Celebrate
"""

import math
import os
import bmesh
import bpy
from mathutils import Euler, Matrix, Vector


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_flat(obj):
    if obj.type != 'MESH':
        return
    for poly in obj.data.polygons:
        poly.use_smooth = False


def bake_mesh_transform(obj):
    bpy.context.view_layer.update()
    mat = obj.matrix_world.copy()
    obj.data.transform(mat)
    obj.location = (0.0, 0.0, 0.0)
    obj.rotation_euler = (0.0, 0.0, 0.0)
    obj.scale = (1.0, 1.0, 1.0)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()
    bpy.context.view_layer.update()


def make_material(
    name,
    base_color,
    roughness=0.72,
    metallic=0.0,
    emission_color=None,
    emission_strength=0.0,
    use_vertex_color=False,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Specular" in bsdf.inputs:
        bsdf.inputs["Specular"].default_value = 0.25 if metallic == 0.0 else 0.55

    if use_vertex_color:
        vcol = nt.nodes.new("ShaderNodeVertexColor")
        vcol.layer_name = "Col"
        nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)

    if emission_color is not None and emission_strength > 0.0:
        if "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission_color, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        elif "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission_color, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def paint_flat_face_colors(obj, face_color_fn):
    bpy.context.view_layer.update()
    mesh = obj.data
    if "Col" in mesh.vertex_colors:
        vcol = mesh.vertex_colors["Col"]
    else:
        vcol = mesh.vertex_colors.new(name="Col")

    for poly in mesh.polygons:
        col = face_color_fn(poly.center, poly.normal, poly.index)
        jitter = (((poly.index * 73 + int((poly.center.x + poly.center.y + poly.center.z) * 19.0)) % 11) - 5) * 0.0045
        rgba = (
            max(0.0, min(1.0, col[0] + jitter)),
            max(0.0, min(1.0, col[1] + jitter)),
            max(0.0, min(1.0, col[2] + jitter)),
            1.0,
        )
        for li in poly.loop_indices:
            vcol.data[li].color = rgba
    mesh.update()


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
    ring_verts = []
    for ring in rings:
        ring_verts.append([bm.verts.new(Vector(p)) for p in ring])

    n_seg = len(rings[0])
    for r_idx in range(len(ring_verts) - 1):
        r0 = ring_verts[r_idx]
        r1 = ring_verts[r_idx + 1]
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            v00, v01 = r0[j], r0[jn]
            v10, v11 = r1[j], r1[jn]
            if (v00.co - v01.co).length < 1e-6 and (v10.co - v11.co).length < 1e-6:
                continue
            try:
                bm.faces.new((v00, v01, v11, v10))
            except ValueError:
                pass

    if cap_start and len(ring_verts) >= 1 and n_seg >= 3:
        center = sum((v.co for v in ring_verts[0]), Vector()) / n_seg
        vc = bm.verts.new(center)
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            try:
                bm.faces.new((ring_verts[0][jn], ring_verts[0][j], vc))
            except ValueError:
                pass

    if cap_end and len(ring_verts) >= 1 and n_seg >= 3:
        last = ring_verts[-1]
        center = sum((v.co for v in last), Vector()) / n_seg
        vc = bm.verts.new(center)
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            try:
                bm.faces.new((last[j], last[jn], vc))
            except ValueError:
                pass

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if triangulate_quads and solidify_thickness <= 0.0:
        bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='SHORT_EDGE')
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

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
    phase=0.5,
):
    rings = []
    n = len(points)
    prev_up = Vector((0, -1, 0))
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
            ang = ((s + phase) / segs) * math.pi * 2.0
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
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='SHORT_EDGE')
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
    if face_color_fn is not None:
        paint_flat_face_colors(obj, face_color_fn)
    return obj


def create_lowpoly_box(name, size, location, rotation, mat, face_color_fn=None):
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
    if face_color_fn is not None:
        paint_flat_face_colors(obj, face_color_fn)
    return obj


def create_buckle_frame(name, width, height, bar, depth, location, mat):
    """Creates a crisp faceted hollow rectangular belt buckle."""
    objs = []
    hw = width * 0.5
    hh = height * 0.5
    objs.append(create_lowpoly_box(name + "_Top", (width, depth, bar), (location[0], location[1], location[2] + hh - bar * 0.5), (0, 0, 0), mat))
    objs.append(create_lowpoly_box(name + "_Bot", (width, depth, bar), (location[0], location[1], location[2] - hh + bar * 0.5), (0, 0, 0), mat))
    objs.append(create_lowpoly_box(name + "_L", (bar, depth, height - bar * 2.0), (location[0] - hw + bar * 0.5, location[1], location[2]), (0, 0, 0), mat))
    objs.append(create_lowpoly_box(name + "_R", (bar, depth, height - bar * 2.0), (location[0] + hw - bar * 0.5, location[1], location[2]), (0, 0, 0), mat))
    # Prong tongue across left-to-center
    objs.append(create_lowpoly_box(name + "_Prong", (width * 0.45, depth * 0.85, bar * 0.65), (location[0] + width * 0.14, location[1] - depth * 0.12, location[2]), (0, 0, 0), mat))
    return objs


def assign_full_weight(obj, bone_name):
    vg = obj.vertex_groups.get(bone_name) or obj.vertex_groups.new(name=bone_name)
    vg.add([v.index for v in obj.data.vertices], 1.0, 'REPLACE')


def assign_gradient_weights(obj, bone_segments):
    """Assign top-4 normalized bone weights along (bone_name, head, tail, sharpness)."""
    vgroups = {
        bname: (obj.vertex_groups.get(bname) or obj.vertex_groups.new(name=bname))
        for bname, _, _, _ in bone_segments
    }
    for v in obj.data.vertices:
        wco = obj.matrix_world @ v.co
        weights = {}
        for bname, head, tail, sharpness in bone_segments:
            seg = tail - head
            seg_len_sq = seg.length_squared
            if seg_len_sq < 1e-8:
                dist = (wco - head).length
            else:
                t = max(0.0, min(1.0, (wco - head).dot(seg) / seg_len_sq))
                closest = head + seg * t
                dist = (wco - closest).length
            weights[bname] = math.exp(-dist * sharpness)
        top4 = sorted(weights.items(), key=lambda kv: kv[1], reverse=True)[:4]
        total = sum(w for _, w in top4)
        if total > 1e-9:
            for bname, w in top4:
                nw = w / total
                if nw > 0.01:
                    vgroups[bname].add([v.index], nw, 'REPLACE')


def build_lowpoly_elf(variant="classic", output_path="duende_lowpoly_classic.glb"):
    clear_scene()
    is_crimson = variant == "crimson"
    is_elder = variant == "elder"

    def lerp3(a, b, t):
        t = max(0.0, min(1.0, t))
        return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)

    # ---- 1. Crisp Reference-Matched Low-Poly Materials ----
    SKIN_LIGHT = (0.91, 0.72, 0.60)
    SKIN_MID = (0.85, 0.64, 0.51)
    SKIN_SHADOW = (0.76, 0.54, 0.42)
    CHEEK_ROSY = (0.89, 0.57, 0.49)

    TUNIC_GREEN_BRIGHT = (0.21, 0.56, 0.25)
    TUNIC_GREEN_MID = (0.16, 0.47, 0.20)
    TUNIC_GREEN_DARK = (0.11, 0.36, 0.15)

    RED_BRIGHT = (0.82, 0.20, 0.20)
    RED_MID = (0.70, 0.14, 0.15)
    RED_DARK = (0.52, 0.09, 0.11)

    BERRY_BRIGHT = (0.64, 0.11, 0.19)
    BERRY_MID = (0.51, 0.08, 0.15)
    BERRY_DARK = (0.37, 0.05, 0.11)

    BOOT_BROWN_MID = (0.33, 0.17, 0.11)
    BOOT_BROWN_DARK = (0.23, 0.11, 0.07)

    BEARD_WHITE = (0.90, 0.90, 0.92)
    BEARD_SHADOW = (0.76, 0.78, 0.82)

    if is_crimson:
        tunic_hi, tunic_mid, tunic_lo = RED_BRIGHT, RED_MID, RED_DARK
        accent_hi, accent_mid, accent_lo = TUNIC_GREEN_BRIGHT, TUNIC_GREEN_MID, TUNIC_GREEN_DARK
        hat_hi, hat_mid, hat_lo = TUNIC_GREEN_BRIGHT, TUNIC_GREEN_MID, TUNIC_GREEN_DARK
        brim_color = RED_MID
        hair_color = (0.76, 0.55, 0.25)  # blonde
        button_color = (0.90, 0.68, 0.16)
        stripe_a, stripe_b = RED_MID, (0.86, 0.85, 0.82)
        boot_l_body, boot_l_cuff = BOOT_BROWN_MID, RED_MID
        boot_r_body, boot_r_cuff = BOOT_BROWN_MID, RED_MID
        eye_mat_col = (0.04, 0.16, 0.08)
    elif is_elder:
        tunic_hi, tunic_mid, tunic_lo = TUNIC_GREEN_BRIGHT, TUNIC_GREEN_MID, TUNIC_GREEN_DARK
        accent_hi, accent_mid, accent_lo = BERRY_BRIGHT, BERRY_MID, BERRY_DARK
        hat_hi, hat_mid, hat_lo = BERRY_BRIGHT, BERRY_MID, BERRY_DARK
        brim_color = TUNIC_GREEN_MID
        hair_color = (0.82, 0.83, 0.86)  # silver-white
        button_color = (0.88, 0.65, 0.16)
        stripe_a, stripe_b = BERRY_MID, TUNIC_GREEN_MID
        boot_l_body, boot_l_cuff = BOOT_BROWN_MID, BERRY_MID
        boot_r_body, boot_r_cuff = BOOT_BROWN_MID, BERRY_MID
        eye_mat_col = (0.14, 0.09, 0.04)
    else:  # classic (exact match to attached image)
        tunic_hi, tunic_mid, tunic_lo = TUNIC_GREEN_BRIGHT, TUNIC_GREEN_MID, TUNIC_GREEN_DARK
        accent_hi, accent_mid, accent_lo = RED_BRIGHT, RED_MID, RED_DARK
        hat_hi, hat_mid, hat_lo = RED_BRIGHT, RED_MID, RED_DARK
        brim_color = TUNIC_GREEN_MID
        hair_color = (0.38, 0.22, 0.12)
        button_color = RED_BRIGHT
        stripe_a, stripe_b = RED_MID, TUNIC_GREEN_MID
        # Classic image has playful brown left boot + festive red right boot
        boot_l_body, boot_l_cuff = BOOT_BROWN_MID, BOOT_BROWN_DARK
        boot_r_body, boot_r_cuff = RED_MID, BOOT_BROWN_DARK
        eye_mat_col = (0.045, 0.045, 0.05)

    skin_mat = make_material("Elf_Skin", SKIN_MID, roughness=0.72, use_vertex_color=True)
    cloth_mat = make_material("Elf_Cloth", tunic_mid, roughness=0.76, use_vertex_color=True)
    hair_mat = make_material("Elf_Hair", hair_color, roughness=0.78)
    eye_mat = make_material("Elf_Eye", eye_mat_col, roughness=0.16)
    eyelid_mat = make_material("Elf_Eyelid", SKIN_SHADOW, roughness=0.74)
    leather_mat = make_material("Elf_Leather", (0.28, 0.15, 0.08), roughness=0.56)
    gold_mat = make_material("Elf_Gold", (0.91, 0.69, 0.16), roughness=0.28, metallic=0.88)
    button_mat = make_material("Elf_Button", button_color, roughness=0.42)
    beard_mat = make_material("Elf_Beard", BEARD_WHITE, roughness=0.82, use_vertex_color=True)

    # ---- 2. Articulated Armature (Local +X = World +X) ----
    arm_data = bpy.data.armatures.new("LowPolyElf_Armature")
    arm_obj = bpy.data.objects.new("Elf_Rig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode='EDIT')

    def add_bone(name, head, tail, parent_name=None, connect=False, align_x=True):
        b = arm_data.edit_bones.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        y_dir = (b.tail - b.head).normalized()
        if align_x:
            desired_z = Vector((1.0, 0.0, 0.0)).cross(y_dir)
            if desired_z.length > 1e-4:
                b.align_roll(desired_z.normalized())
        if parent_name:
            b.parent = arm_data.edit_bones[parent_name]
            b.use_connect = connect
        return b

    add_bone("Root", (0.0, 0.0, 0.0), (0.0, -0.20, 0.0))
    add_bone("Pelvis", (0.0, 0.0, 0.54), (0.0, 0.0, 0.67), "Root")
    add_bone("Spine", (0.0, 0.0, 0.67), (0.0, 0.0, 0.80), "Pelvis", True)
    add_bone("Chest", (0.0, 0.0, 0.80), (0.0, 0.0, 0.94), "Spine", True)
    add_bone("Neck", (0.0, 0.0, 0.94), (0.0, 0.0, 1.02), "Chest", True)
    add_bone("Head", (0.0, 0.0, 1.02), (0.0, 0.0, 1.30), "Neck", True)

    # Eyelid bones pointing forward (-Y) so local +X = world +X -> rot_x > 0 sweeps cap down over front eye
    add_bone("Eyelid_L", (-0.072, -0.194, 1.168), (-0.072, -0.244, 1.168), "Head")
    add_bone("Eyelid_R", (0.072, -0.194, 1.168), (0.072, -0.244, 1.168), "Head")

    # Slouchy Hat Rig
    add_bone("Hat_Mid", (0.0, 0.0, 1.34), (0.11, 0.01, 1.54), "Head")
    add_bone("Hat_Tip", (0.11, 0.01, 1.54), (0.34, 0.03, 1.32), "Hat_Mid", True)

    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        add_bone(f"Arm_{side_tag}", (sx * 0.165, 0.0, 0.87), (sx * 0.255, 0.01, 0.72), "Chest")
        add_bone(f"Forearm_{side_tag}", (sx * 0.255, 0.01, 0.72), (sx * 0.235, -0.075, 0.57), f"Arm_{side_tag}", True)
        add_bone(f"Hand_{side_tag}", (sx * 0.235, -0.075, 0.57), (sx * 0.215, -0.11, 0.49), f"Forearm_{side_tag}", True)

        add_bone(f"Thigh_{side_tag}", (sx * 0.088, 0.0, 0.52), (sx * 0.092, -0.01, 0.30), "Pelvis")
        add_bone(f"Shin_{side_tag}", (sx * 0.092, -0.01, 0.30), (sx * 0.096, 0.0, 0.09), f"Thigh_{side_tag}", True)
        add_bone(f"Foot_{side_tag}", (sx * 0.096, 0.0, 0.09), (sx * 0.096, -0.12, 0.02), f"Shin_{side_tag}", True)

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

    # ---- 3. Head, Button Nose, Almond Eyes, Blinking Eyelids, Brows, Hair & Pointed Ears ----
    # Faceted stylized head (low-poly sphere sculpted into chibi jaw & rounded brow)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=7, radius=0.205)
    for v in bm.verts:
        v.co.x *= 1.08
        v.co.y *= 1.02
        v.co.z *= 0.94
        if v.co.z < -0.04:
            t = min(1.0, (-v.co.z - 0.04) / 0.15)
            v.co.x *= (1.0 - 0.14 * t)
            v.co.y *= (1.0 - 0.08 * t)
        if v.co.y < -0.05 and v.co.z < 0.02 and v.co.z > -0.11:
            # Subtle cute puffy cheeks
            v.co.x *= 1.04
        v.co.z += 1.15
        v.co.y -= 0.008
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='SHORT_EDGE')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    head_mesh = bpy.data.meshes.new("Elf_Head_Mesh")
    bm.to_mesh(head_mesh)
    bm.free()
    head_obj = bpy.data.objects.new("Elf_Head", head_mesh)
    bpy.context.collection.objects.link(head_obj)
    head_obj.data.materials.append(skin_mat)
    set_flat(head_obj)

    def head_face_color(center, normal, _idx):
        if normal.z < -0.35 and center.z < 1.04:
            return SKIN_SHADOW
        if center.y < -0.12 and 1.06 < center.z < 1.16 and 0.06 < abs(center.x) < 0.16:
            return lerp3(SKIN_MID, CHEEK_ROSY, 0.42)
        if center.z > 1.15 or normal.y < -0.3:
            return SKIN_LIGHT
        return SKIN_MID

    paint_flat_face_colors(head_obj, head_face_color)
    bind_part(head_obj)
    assign_full_weight(head_obj, "Head")

    # Cute Neck cylinder
    neck_obj = create_faceted_tube(
        "Elf_Neck",
        [(0.0, 0.0, 0.89), (0.0, 0.0, 1.01)],
        [0.066, 0.062],
        7,
        skin_mat,
        face_color_fn=lambda _c, _n, _i: SKIN_SHADOW,
    )
    bind_part(neck_obj)
    assign_gradient_weights(
        neck_obj,
        [
            ("Chest", Vector((0, 0, 0.80)), Vector((0, 0, 0.94)), 14.0),
            ("Neck", Vector((0, 0, 0.94)), Vector((0, 0, 1.02)), 14.0),
            ("Head", Vector((0, 0, 1.02)), Vector((0, 0, 1.30)), 14.0),
        ],
    )

    # Button Nose
    nose_obj = create_lowpoly_gem(
        "Elf_Nose",
        (0.0, -0.222, 1.132),
        (0.028, 0.028, 0.022),
        (0.15, 0.0, 0.0),
        skin_mat,
        segs=6,
        rings=4,
        face_color_fn=lambda _c, _n, _i: CHEEK_ROSY,
    )
    bind_part(nose_obj)
    assign_full_weight(nose_obj, "Head")

    # Eyes, Forward-Blinking Eyelids, Eyebrows & Pointed Ears
    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        ex, ey, ez = sx * 0.072, -0.194, 1.168
        eye = create_lowpoly_gem(
            f"Elf_Eye_{side_tag}",
            (ex, ey, ez),
            (0.020, 0.017, 0.026),
            (0.0, sx * -0.15, 0.0),
            eye_mat,
            segs=6,
            rings=4,
        )
        bind_part(eye)
        assign_full_weight(eye, "Head")

        # Forward-facing blinking upper eyelid cap (tilted back when open; rot_x = +1.45 closes down over -Y eye)
        bm_lid = bmesh.new()
        bmesh.ops.create_uvsphere(bm_lid, u_segments=6, v_segments=4, radius=0.028)
        to_del = [v for v in bm_lid.verts if v.co.z < -0.002]
        bmesh.ops.delete(bm_lid, geom=to_del, context='VERTS')
        bmesh.ops.triangulate(bm_lid, faces=bm_lid.faces, quad_method='SHORT_EDGE')
        bmesh.ops.recalc_face_normals(bm_lid, faces=bm_lid.faces)
        lid_mesh = bpy.data.meshes.new(f"Elf_Eyelid_{side_tag}_Mesh")
        bm_lid.to_mesh(lid_mesh)
        bm_lid.free()
        lid = bpy.data.objects.new(f"Elf_Eyelid_{side_tag}", lid_mesh)
        bpy.context.collection.objects.link(lid)
        lid.location = Vector((ex, ey, ez))
        lid.scale = Vector((0.88, 0.84, 1.05))
        lid.rotation_euler = Euler((-0.78, 0.0, 0.0), 'XYZ')
        bake_mesh_transform(lid)
        lid.data.materials.append(eyelid_mat)
        set_flat(lid)
        bind_part(lid)
        assign_full_weight(lid, f"Eyelid_{side_tag}")

        brow = create_lowpoly_box(
            f"Elf_Brow_{side_tag}",
            (0.044, 0.018, 0.015),
            (sx * 0.073, -0.205, 1.214),
            (0.10, 0.0, sx * -0.14),
            hair_mat,
        )
        bind_part(brow)
        assign_full_weight(brow, "Head")

        # Pointed low-poly elf ear flaring outward & slightly upward/back
        ear = create_faceted_tube(
            f"Elf_Ear_{side_tag}",
            [
                (sx * 0.195, 0.005, 1.148),
                (sx * 0.255, 0.025, 1.182),
                (sx * 0.315, 0.042, 1.212),
                (sx * 0.360, 0.052, 1.236),
            ],
            [0.036, 0.030, 0.018, 0.003],
            5,
            skin_mat,
            aspect_xy=(0.55, 1.0),
            face_color_fn=lambda c, n, _i: SKIN_SHADOW if n.y < -0.2 and abs(c.x) > 0.22 else SKIN_MID,
        )
        bind_part(ear)
        assign_full_weight(ear, "Head")

        # Sideburn / temple hair wedge peeking below hat brim
        sideburn = create_lowpoly_box(
            f"Elf_Sideburn_{side_tag}",
            (0.045, 0.095, 0.090),
            (sx * 0.188, 0.025, 1.205),
            (0.18, sx * -0.16, 0.0),
            hair_mat,
        )
        bind_part(sideburn)
        assign_full_weight(sideburn, "Head")

    # Rear hair cap peeking under hat band at nape
    back_hair = create_lowpoly_gem(
        "Elf_BackHair",
        (0.0, 0.125, 1.20),
        (0.175, 0.095, 0.105),
        (0.25, 0.0, 0.0),
        hair_mat,
        segs=7,
        rings=4,
    )
    bind_part(back_hair)
    assign_full_weight(back_hair, "Head")

    if is_elder:
        # Crisp faceted white beard + curved mustache for Workshop Elder variant
        beard = create_faceted_tube(
            "Elf_Beard",
            [
                (0.0, -0.145, 1.06),
                (0.0, -0.165, 0.99),
                (0.0, -0.150, 0.89),
                (0.0, -0.125, 0.81),
            ],
            [0.105, 0.115, 0.075, 0.018],
            6,
            beard_mat,
            aspect_xy=(1.25, 0.58),
            face_color_fn=lambda c, _n, _i: BEARD_WHITE if c.y < -0.14 else BEARD_SHADOW,
        )
        bind_part(beard)
        assign_full_weight(beard, "Head")

        for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
            stache = create_faceted_tube(
                f"Elf_Mustache_{side_tag}",
                [
                    (0.0, -0.214, 1.098),
                    (sx * 0.048, -0.205, 1.092),
                    (sx * 0.092, -0.185, 1.078),
                ],
                [0.022, 0.024, 0.008],
                5,
                beard_mat,
                face_color_fn=lambda _c, _n, _i: BEARD_WHITE,
            )
            bind_part(stache)
            assign_full_weight(stache, "Head")

    # ---- 4. Slouchy Elf Hat, Green Brim Band & Dangling Gold Bell ----
    # Green folded brim band wrapping around crown (tilted slightly back for character)
    brim_pts = []
    for k in range(10):
        ang = (k / 10) * math.pi * 2.0
        # Elliptical ring snugly around upper head
        x = math.cos(ang) * 0.218
        y = -0.008 + math.sin(ang) * 0.212
        z = 1.275 + math.sin(ang) * 0.032  # sits lower in back, higher in front
        brim_pts.append((x, y, z))
    hat_brim = create_faceted_tube(
        "Elf_HatBrim",
        brim_pts,
        [0.044] * 10,
        5,
        cloth_mat,
        aspect_xy=(0.68, 1.25),
        closed=True,
        face_color_fn=lambda c, n, _i: lerp3(brim_color, (brim_color[0] * 0.78, brim_color[1] * 0.78, brim_color[2] * 0.78), max(0.0, n.y * 0.5 + 0.5) * 0.45),
    )
    bind_part(hat_brim)
    assign_full_weight(hat_brim, "Head")

    # Iconic slouchy drooping pointed cone arching to character's left (+X)
    hat_rings = []
    hat_spine = [
        ((0.00, -0.005, 1.29), (0.00, 0.04, 1.0), 0.195),
        ((0.02,  0.005, 1.42), (0.14, 0.05, 0.99), 0.158),
        ((0.07,  0.015, 1.54), (0.50, 0.06, 0.86), 0.118),
        ((0.16,  0.022, 1.61), (0.94, 0.05, 0.34), 0.084),
        ((0.26,  0.028, 1.56), (0.78, 0.04, -0.62), 0.054),
        ((0.32,  0.032, 1.43), (0.34, 0.03, -0.94), 0.030),
        ((0.35,  0.034, 1.32), (0.16, 0.02, -0.98), 0.014),
    ]
    for pos, tang, rad in hat_spine:
        c = Vector(pos)
        tv = Vector(tang).normalized()
        ref = Vector((0.0, -1.0, 0.0))
        side = tv.cross(ref).normalized()
        up = side.cross(tv).normalized()
        ring = []
        for s in range(9):
            ang = ((s + 0.5) / 9) * math.pi * 2.0
            pt = c + side * (math.cos(ang) * rad) + up * (math.sin(ang) * rad)
            ring.append(tuple(pt))
        hat_rings.append(ring)

    hat_cone = create_lofted_lowpoly(
        "Elf_HatCone",
        hat_rings,
        cloth_mat,
        face_color_fn=lambda c, n, _i: hat_lo if (n.z < -0.25 or c.x > 0.25) else (hat_hi if n.z > 0.3 else hat_mid),
    )
    bind_part(hat_cone)
    assign_gradient_weights(
        hat_cone,
        [
            ("Head", Vector((0.0, 0.0, 1.02)), Vector((0.0, 0.0, 1.34)), 14.0),
            ("Hat_Mid", Vector((0.0, 0.0, 1.34)), Vector((0.14, 0.02, 1.58)), 14.0),
            ("Hat_Tip", Vector((0.14, 0.02, 1.58)), Vector((0.35, 0.03, 1.32)), 14.0),
        ],
    )

    # Gold bell/pom-pom at drooping hat tip
    hat_bell = create_lowpoly_gem(
        "Elf_HatBell",
        (0.356, 0.034, 1.298),
        (0.030, 0.030, 0.030),
        (0.0, 0.0, 0.0),
        gold_mat,
        segs=6,
        rings=4,
    )
    bind_part(hat_bell)
    assign_full_weight(hat_bell, "Hat_Tip")

    # ---- 5. Tunic Body, Flared Skirt, Jagged Elf Collar, Belt & Buttons ----
    tunic_frames = [
        (0.45, 0.195, 0.165),  # flared skirt hem
        (0.55, 0.165, 0.140),  # mid skirt
        (0.64, 0.132, 0.115),  # belted waist
        (0.76, 0.148, 0.125),  # ribcage
        (0.88, 0.156, 0.122),  # shoulders
        (0.94, 0.082, 0.076),  # collar neck ring
    ]
    tunic_rings = []
    for z, rx, ry in tunic_frames:
        ring = []
        for s in range(10):
            ang = ((s + 0.5) / 10) * math.pi * 2.0
            ring.append((math.cos(ang) * rx, math.sin(ang) * ry, z))
        tunic_rings.append(ring)

    tunic_obj = create_lofted_lowpoly(
        "Elf_Tunic",
        tunic_rings,
        cloth_mat,
        face_color_fn=lambda c, n, _i: tunic_lo if (n.z < -0.2 or c.z < 0.53) else (tunic_hi if n.y < -0.35 else tunic_mid),
    )
    torso_weights = [
        ("Pelvis", Vector((0, 0, 0.52)), Vector((0, 0, 0.67)), 12.0),
        ("Spine", Vector((0, 0, 0.67)), Vector((0, 0, 0.80)), 12.0),
        ("Chest", Vector((0, 0, 0.80)), Vector((0, 0, 0.94)), 12.0),
    ]
    bind_part(tunic_obj)
    assign_gradient_weights(tunic_obj, torso_weights)

    # Flared 6-pointed Jagged Elf Collar around shoulders & upper chest
    collar_inner = []
    collar_outer = []
    n_col = 12
    for s in range(n_col):
        ang = (s / n_col) * math.pi * 2.0 - math.pi * 0.5
        ca, sa = math.cos(ang), math.sin(ang)
        is_point = (s % 2 == 0)
        r_out = 0.235 if is_point else 0.145
        z_out = 0.835 if is_point else 0.915
        # Inner ring hugs neck base cleanly
        collar_inner.append((ca * 0.072, sa * 0.070, 0.945))
        collar_outer.append((ca * r_out, sa * r_out * 0.82, z_out))

    collar_obj = create_lofted_lowpoly(
        "Elf_Collar",
        [collar_inner, collar_outer],
        cloth_mat,
        cap_start=False,
        cap_end=False,
        face_color_fn=lambda _c, n, _i: tunic_hi if n.z > 0.2 else tunic_mid,
        solidify_thickness=0.014,
    )
    bind_part(collar_obj)
    assign_full_weight(collar_obj, "Chest")

    # 2 Festive Buttons down chest front
    for b_idx, bz in enumerate([0.745, 0.810]):
        btn = create_lowpoly_gem(
            f"Elf_Button_{b_idx}",
            (0.0, -0.130, bz),
            (0.017, 0.012, 0.017),
            (0.0, 0.0, 0.0),
            button_mat,
            segs=6,
            rings=4,
        )
        bind_part(btn)
        assign_full_weight(btn, "Spine" if b_idx == 0 else "Chest")

    # Brown Leather Belt + Hollow Gold Buckle
    belt_rings = []
    for bz in [0.618, 0.682]:
        ring = []
        for s in range(10):
            ang = ((s + 0.5) / 10) * math.pi * 2.0
            ring.append((math.cos(ang) * 0.152, math.sin(ang) * 0.134, bz))
        belt_rings.append(ring)
    belt_obj = create_lofted_lowpoly("Elf_Belt", belt_rings, leather_mat, cap_start=True, cap_end=True)
    bind_part(belt_obj)
    assign_full_weight(belt_obj, "Pelvis")

    for bp in create_buckle_frame("Elf_Buckle", 0.090, 0.076, 0.018, 0.022, (0.0, -0.142, 0.650), gold_mat):
        bind_part(bp)
        assign_full_weight(bp, "Pelvis")

    # ---- 6. Arms, Red Folded Cuffs & Chunky Faceted Hands ----
    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        arm_pts = [
            (sx * 0.145, 0.0, 0.88),
            (sx * 0.210, 0.005, 0.80),
            (sx * 0.255, 0.01, 0.72),
            (sx * 0.245, -0.04, 0.64),
            (sx * 0.235, -0.075, 0.58),
        ]
        sleeve = create_faceted_tube(
            f"Elf_Sleeve_{side_tag}",
            arm_pts,
            [0.056, 0.050, 0.046, 0.044, 0.042],
            6,
            cloth_mat,
            face_color_fn=lambda _c, n, _i: tunic_lo if n.z < -0.3 else (tunic_hi if n.y < -0.2 else tunic_mid),
        )
        arm_weights = [
            (f"Arm_{side_tag}", Vector((sx * 0.165, 0.0, 0.87)), Vector((sx * 0.255, 0.01, 0.72)), 16.0),
            (f"Forearm_{side_tag}", Vector((sx * 0.255, 0.01, 0.72)), Vector((sx * 0.235, -0.075, 0.57)), 16.0),
        ]
        bind_part(sleeve)
        assign_gradient_weights(sleeve, arm_weights)

        # Red folded cuff around wrist
        cuff = create_faceted_tube(
            f"Elf_Cuff_{side_tag}",
            [(sx * 0.242, -0.052, 0.625), (sx * 0.234, -0.078, 0.572)],
            [0.054, 0.058],
            6,
            cloth_mat,
            face_color_fn=lambda _c, n, _i: accent_lo if n.z < -0.2 else accent_mid,
        )
        bind_part(cuff)
        assign_full_weight(cuff, f"Forearm_{side_tag}")

        # Chunky low-poly palm + thumb + curved finger cluster
        palm = create_lowpoly_gem(
            f"Elf_HandPalm_{side_tag}",
            (sx * 0.225, -0.095, 0.535),
            (0.036, 0.042, 0.044),
            (0.25, 0.0, sx * -0.15),
            skin_mat,
            segs=6,
            rings=4,
            face_color_fn=lambda _c, n, _i: SKIN_LIGHT if n.y < 0.0 else SKIN_MID,
        )
        bind_part(palm)
        assign_full_weight(palm, f"Hand_{side_tag}")

        thumb = create_faceted_tube(
            f"Elf_Thumb_{side_tag}",
            [(sx * 0.198, -0.105, 0.545), (sx * 0.178, -0.125, 0.515)],
            [0.016, 0.012],
            5,
            skin_mat,
            face_color_fn=lambda _c, _n, _i: SKIN_LIGHT,
        )
        bind_part(thumb)
        assign_full_weight(thumb, f"Hand_{side_tag}")

        fingers = create_faceted_tube(
            f"Elf_Fingers_{side_tag}",
            [(sx * 0.228, -0.100, 0.505), (sx * 0.215, -0.115, 0.470)],
            [0.030, 0.022],
            5,
            skin_mat,
            aspect_xy=(0.8, 1.15),
            face_color_fn=lambda _c, _n, _i: SKIN_MID,
        )
        bind_part(fingers)
        assign_full_weight(fingers, f"Hand_{side_tag}")

    # ---- 7. Red-and-Green Striped Stockings & Curled-Toe Elf Boots ----
    def striped_leg_color(center, normal, _idx):
        # Sharp horizontal bands every ~5.8 cm along Z
        band = int(math.floor((center.z - 0.10) / 0.058))
        base = stripe_a if (band % 2 == 0) else stripe_b
        if normal.y > 0.35:
            return (base[0] * 0.80, base[1] * 0.80, base[2] * 0.80)
        return base

    for side_tag, sx in [("L", -1.0), ("R", 1.0)]:
        lx = sx * 0.092
        leg = create_faceted_tube(
            f"Elf_Leg_{side_tag}",
            [
                (lx, 0.0, 0.50),
                (lx, -0.006, 0.40),
                (lx, -0.010, 0.30),
                (lx, -0.005, 0.20),
                (lx, 0.0, 0.10),
            ],
            [0.056, 0.048, 0.043, 0.039, 0.036],
            6,
            cloth_mat,
            face_color_fn=striped_leg_color,
        )
        bind_part(leg)
        assign_gradient_weights(
            leg,
            [
                (f"Thigh_{side_tag}", Vector((lx, 0.0, 0.52)), Vector((lx, -0.01, 0.30)), 16.0),
                (f"Shin_{side_tag}", Vector((lx, -0.01, 0.30)), Vector((lx, 0.0, 0.09)), 16.0),
            ],
        )

        # Boot body + curled pointed toe + ankle cuff + toe bell
        b_body_col = boot_l_body if sx < 0 else boot_r_body
        b_cuff_col = boot_l_cuff if sx < 0 else boot_r_cuff

        boot_cuff = create_faceted_tube(
            f"Elf_BootCuff_{side_tag}",
            [(lx, 0.0, 0.145), (lx, 0.0, 0.095)],
            [0.054, 0.048],
            6,
            cloth_mat,
            face_color_fn=lambda _c, n, _i, col=b_cuff_col: (col[0] * 0.82, col[1] * 0.82, col[2] * 0.82) if n.y > 0.3 else col,
        )
        bind_part(boot_cuff)
        assign_full_weight(boot_cuff, f"Shin_{side_tag}")

        # Boot foot from heel to upturned curled pointed toe
        boot_foot = create_faceted_tube(
            f"Elf_BootFoot_{side_tag}",
            [
                (lx, 0.048, 0.036),   # heel
                (lx, -0.025, 0.040),  # arch / ankle
                (lx, -0.105, 0.032),  # ball of foot
                (lx, -0.165, 0.052),  # upward curl start
                (lx, -0.195, 0.105),  # curled tip
            ],
            [0.048, 0.050, 0.045, 0.028, 0.008],
            6,
            cloth_mat,
            aspect_xy=(1.0, 0.78),
            face_color_fn=lambda c, n, _i, col=b_body_col: (col[0] * 0.65, col[1] * 0.65, col[2] * 0.65) if (n.z < -0.45 or c.z < 0.012) else col,
        )
        bind_part(boot_foot)
        assign_full_weight(boot_foot, f"Foot_{side_tag}")

        # Flat sole pad so minZ sits flush at 0.0
        sole = create_lowpoly_box(
            f"Elf_BootSole_{side_tag}",
            (0.084, 0.180, 0.016),
            (lx, -0.040, 0.008),
            (0.0, 0.0, 0.0),
            leather_mat,
        )
        bind_part(sole)
        assign_full_weight(sole, f"Foot_{side_tag}")

        # Little brass bell on curled boot tip
        toe_bell = create_lowpoly_gem(
            f"Elf_BootBell_{side_tag}",
            (lx, -0.198, 0.120),
            (0.017, 0.017, 0.017),
            (0.0, 0.0, 0.0),
            gold_mat,
            segs=5,
            rings=3,
        )
        bind_part(toe_bell)
        assign_full_weight(toe_bell, f"Foot_{side_tag}")

    # ---- 8. 6 Expressive NLA Animations (Idle, Walk, Run, Wave, Work, Celebrate) ----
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

    # 1. Idle (relaxed hand-near-hip stance, breathing, look around, hat sway, double-blink)
    idle_act = bpy.data.actions.new("Idle")
    arm_obj.animation_data.action = idle_act
    clear_pose()
    idle_bones = {
        "Pelvis", "Spine", "Chest", "Head", "Eyelid_L", "Eyelid_R",
        "Hat_Mid", "Hat_Tip", "Arm_L", "Forearm_L", "Arm_R", "Forearm_R",
    }
    key_rest_remaining(idle_bones, [1, 96])
    for i in range(17):
        t = i / 16.0
        f = 1 + i * 6
        a = t * math.pi * 2.0
        sway = math.sin(a)
        breath = math.sin(a * 2.0)
        key_bone("Pelvis", f, loc=(sway * 0.012, breath * 0.008, 0.0), rot=(0.0, sway * 0.03, 0.0))
        key_bone("Spine", f, rot=(breath * 0.025, 0.0, sway * 0.04))
        key_bone("Chest", f, rot=(breath * 0.02, 0.0, sway * 0.03))
        key_bone("Head", f, rot=(math.sin(a * 2.0) * 0.04, math.sin(a) * 0.06, math.sin(a) * 0.18))
        key_bone("Hat_Mid", f, rot=(breath * 0.04, 0.0, sway * 0.05))
        key_bone("Hat_Tip", f, rot=(math.sin(a * 2.0 + 0.6) * 0.08, 0.0, math.sin(a + 0.5) * 0.09))
        # Subtle cheerful stance like the reference image: right arm relaxed, left arm slightly akimbo
        key_bone("Arm_L", f, rot=(-0.08 - breath * 0.02, 0.0, 0.24 + sway * 0.03))
        key_bone("Forearm_L", f, rot=(-0.48 + breath * 0.03, 0.0, -0.26))
        key_bone("Arm_R", f, rot=(-0.06 + breath * 0.02, 0.0, -0.14 - sway * 0.03))
        key_bone("Forearm_R", f, rot=(-0.22 + breath * 0.03, 0.0, 0.06))
    for f_open, f_shut, f_reopen in [(31, 34, 38), (71, 74, 78)]:
        key_bone("Eyelid_L", f_open, rot=(0.0, 0.0, 0.0))
        key_bone("Eyelid_R", f_open, rot=(0.0, 0.0, 0.0))
        key_bone("Eyelid_L", f_shut, rot=(1.45, 0.0, 0.0))
        key_bone("Eyelid_R", f_shut, rot=(1.45, 0.0, 0.0))
        key_bone("Eyelid_L", f_reopen, rot=(0.0, 0.0, 0.0))
        key_bone("Eyelid_R", f_reopen, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_L", 1, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_R", 1, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_L", 96, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_R", 96, rot=(0.0, 0.0, 0.0))
    finalize_action_to_nla(idle_act, 96)

    # 2. Walk (jaunty brisk workshop stride; Pelvis local +Y = world +Z)
    walk_act = bpy.data.actions.new("Walk")
    arm_obj.animation_data.action = walk_act
    clear_pose()
    walk_bones = {
        "Pelvis", "Spine", "Chest", "Head", "Hat_Mid", "Hat_Tip",
        "Arm_L", "Forearm_L", "Arm_R", "Forearm_R",
        "Thigh_L", "Shin_L", "Foot_L", "Thigh_R", "Shin_R", "Foot_R",
    }
    key_rest_remaining(walk_bones, [1, 25])
    for i in range(13):
        t = i / 12.0
        f = 1 + i * 2
        a = t * math.pi * 2.0
        s = math.sin(a)
        c = math.cos(a)
        bob = -0.02 + abs(c) * 0.036
        key_bone("Pelvis", f, loc=(0.0, bob, 0.0), rot=(0.04, 0.0, s * 0.07))
        key_bone("Spine", f, rot=(0.04, 0.0, -s * 0.06))
        key_bone("Chest", f, rot=(0.03, 0.0, -s * 0.08))
        key_bone("Head", f, rot=(-0.06 + math.sin(a * 2.0) * 0.03, 0.0, s * 0.06))
        key_bone("Hat_Mid", f, rot=(-0.08 - abs(s) * 0.06, 0.0, s * 0.06))
        key_bone("Hat_Tip", f, rot=(-0.10 - math.sin(a * 2.0) * 0.14, 0.0, math.cos(a * 2.0) * 0.10))

        # Opposite arm swing (negative X swings arm forward)
        key_bone("Arm_L", f, rot=(-s * 0.50, 0.0, 0.10))
        key_bone("Forearm_L", f, rot=(-0.38 - max(0.0, s) * 0.25, 0.0, 0.0))
        key_bone("Arm_R", f, rot=(s * 0.50, 0.0, -0.10))
        key_bone("Forearm_R", f, rot=(-0.38 - max(0.0, -s) * 0.25, 0.0, 0.0))

        # Stride legs (negative X swings thigh forward, positive X bends knee backward)
        l_lift = max(0.0, -c)
        r_lift = max(0.0, c)
        key_bone("Thigh_L", f, rot=(s * 0.52, 0.0, 0.0))
        key_bone("Shin_L", f, rot=(l_lift * 0.72, 0.0, 0.0))
        key_bone("Foot_L", f, rot=(-l_lift * 0.28 + s * 0.10, 0.0, 0.0))

        key_bone("Thigh_R", f, rot=(-s * 0.52, 0.0, 0.0))
        key_bone("Shin_R", f, rot=(r_lift * 0.72, 0.0, 0.0))
        key_bone("Foot_R", f, rot=(-r_lift * 0.28 - s * 0.10, 0.0, 0.0))
    finalize_action_to_nla(walk_act, 25)

    # 3. Run (energetic elf dash)
    run_act = bpy.data.actions.new("Run")
    arm_obj.animation_data.action = run_act
    clear_pose()
    key_rest_remaining(walk_bones, [1, 17])
    for i in range(9):
        t = i / 8.0
        f = 1 + i * 2
        a = t * math.pi * 2.0
        s = math.sin(a)
        c = math.cos(a)
        leap = -0.03 + abs(c) * 0.085
        key_bone("Pelvis", f, loc=(0.0, leap, 0.0), rot=(0.16, 0.0, s * 0.10))
        key_bone("Spine", f, rot=(0.12, 0.0, -s * 0.08))
        key_bone("Chest", f, rot=(0.10, 0.0, -s * 0.12))
        key_bone("Head", f, rot=(-0.22 + math.sin(a * 2.0) * 0.05, 0.0, s * 0.08))
        key_bone("Hat_Mid", f, rot=(-0.22, 0.0, -0.05))
        key_bone("Hat_Tip", f, rot=(-0.28 - math.sin(a * 2.0) * 0.22, 0.0, math.cos(a * 2.0) * 0.14))

        key_bone("Arm_L", f, rot=(-s * 0.85, 0.0, 0.14))
        key_bone("Forearm_L", f, rot=(-0.95, 0.0, 0.0))
        key_bone("Arm_R", f, rot=(s * 0.85, 0.0, -0.14))
        key_bone("Forearm_R", f, rot=(-0.95, 0.0, 0.0))

        l_lift = max(0.0, -c)
        r_lift = max(0.0, c)
        key_bone("Thigh_L", f, rot=(s * 0.82, 0.0, 0.0))
        key_bone("Shin_L", f, rot=(l_lift * 1.15 + 0.12, 0.0, 0.0))
        key_bone("Foot_L", f, rot=(-l_lift * 0.35, 0.0, 0.0))

        key_bone("Thigh_R", f, rot=(-s * 0.82, 0.0, 0.0))
        key_bone("Shin_R", f, rot=(r_lift * 1.15 + 0.12, 0.0, 0.0))
        key_bone("Foot_R", f, rot=(-r_lift * 0.35, 0.0, 0.0))
    finalize_action_to_nla(run_act, 17)

    # 4. Wave (friendly greeting wave with head tilt & blink)
    wave_act = bpy.data.actions.new("Wave")
    arm_obj.animation_data.action = wave_act
    clear_pose()
    wave_bones = {
        "Pelvis", "Spine", "Chest", "Head", "Eyelid_L", "Eyelid_R",
        "Hat_Mid", "Hat_Tip", "Arm_L", "Forearm_L", "Arm_R", "Forearm_R", "Hand_R",
    }
    key_rest_remaining(wave_bones, [1, 49])
    for i in range(13):
        t = i / 12.0
        f = 1 + i * 4
        lift = math.sin(t * math.pi)
        wiggle = math.sin(t * math.pi * 6.0) * lift
        key_bone("Pelvis", f, loc=(0.0, lift * 0.015, 0.0), rot=(0.0, -lift * 0.04, 0.0))
        key_bone("Spine", f, rot=(-lift * 0.04, -lift * 0.05, 0.0))
        key_bone("Chest", f, rot=(-lift * 0.04, 0.0, -lift * 0.08))
        key_bone("Head", f, rot=(-lift * 0.08, -lift * 0.10, lift * 0.12))
        key_bone("Hat_Mid", f, rot=(0.0, -lift * 0.08, 0.0))
        key_bone("Hat_Tip", f, rot=(wiggle * 0.08, -lift * 0.12, 0.0))
        key_bone("Arm_L", f, rot=(-0.10, 0.0, 0.24 * lift))
        key_bone("Forearm_L", f, rot=(-0.45, 0.0, -0.25 * lift))
        key_bone("Arm_R", f, rot=(-lift * 0.35, 0.0, -lift * 2.15 + wiggle * 0.24))
        key_bone("Forearm_R", f, rot=(-0.35 * lift, 0.0, 0.30 * lift + wiggle * 0.28))
        key_bone("Hand_R", f, rot=(0.0, 0.0, wiggle * 0.22))
    for f_open, f_shut, f_reopen in [(21, 24, 28)]:
        key_bone("Eyelid_L", f_open, rot=(0.0, 0.0, 0.0))
        key_bone("Eyelid_R", f_open, rot=(0.0, 0.0, 0.0))
        key_bone("Eyelid_L", f_shut, rot=(1.45, 0.0, 0.0))
        key_bone("Eyelid_R", f_shut, rot=(1.45, 0.0, 0.0))
        key_bone("Eyelid_L", f_reopen, rot=(0.0, 0.0, 0.0))
        key_bone("Eyelid_R", f_reopen, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_L", 1, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_R", 1, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_L", 49, rot=(0.0, 0.0, 0.0))
    key_bone("Eyelid_R", 49, rot=(0.0, 0.0, 0.0))
    finalize_action_to_nla(wave_act, 49)

    # 5. Work (toy-maker crafting / hammering rhythm)
    work_act = bpy.data.actions.new("Work")
    arm_obj.animation_data.action = work_act
    clear_pose()
    work_bones = {
        "Pelvis", "Spine", "Chest", "Head", "Hat_Mid", "Hat_Tip",
        "Arm_L", "Forearm_L", "Arm_R", "Forearm_R", "Hand_R",
        "Thigh_L", "Shin_L", "Thigh_R", "Shin_R",
    }
    key_rest_remaining(work_bones, [1, 33])
    for i in range(9):
        t = i / 8.0
        f = 1 + i * 4
        a = t * math.pi * 2.0
        hit = math.sin(a)
        key_bone("Pelvis", f, loc=(0.0, -0.03 + hit * 0.018, 0.0), rot=(0.10, 0.0, 0.0))
        key_bone("Spine", f, rot=(0.14 + hit * 0.08, 0.0, 0.0))
        key_bone("Chest", f, rot=(0.10 + hit * 0.10, 0.0, -0.06))
        key_bone("Head", f, rot=(0.12 - hit * 0.08, 0.0, 0.04))
        key_bone("Hat_Mid", f, rot=(0.10 + hit * 0.08, 0.0, 0.0))
        key_bone("Hat_Tip", f, rot=(0.12 + math.sin(a + 0.7) * 0.18, 0.0, 0.0))
        # Left hand steady holding toy forward (-X rot), right hand hammering
        key_bone("Arm_L", f, rot=(-0.55, 0.0, -0.14))
        key_bone("Forearm_L", f, rot=(-0.75, 0.0, -0.20))
        key_bone("Arm_R", f, rot=(-0.75 - hit * 0.55, 0.0, 0.10))
        key_bone("Forearm_R", f, rot=(-0.80 - hit * 0.50, 0.0, 0.15))
        key_bone("Hand_R", f, rot=(-hit * 0.25, 0.0, 0.0))
        # Slight knee crouch (-X thigh forward, +X shin backward)
        key_bone("Thigh_L", f, rot=(-0.18, 0.0, 0.0))
        key_bone("Shin_L", f, rot=(0.30, 0.0, 0.0))
        key_bone("Thigh_R", f, rot=(-0.18, 0.0, 0.0))
        key_bone("Shin_R", f, rot=(0.30, 0.0, 0.0))
    finalize_action_to_nla(work_act, 33)

    # 6. Celebrate (joyful jump cheer with high arms & kicked heels)
    cel_act = bpy.data.actions.new("Celebrate")
    arm_obj.animation_data.action = cel_act
    clear_pose()
    cel_bones = {
        "Pelvis", "Spine", "Chest", "Head", "Hat_Mid", "Hat_Tip",
        "Arm_L", "Forearm_L", "Arm_R", "Forearm_R",
        "Thigh_L", "Shin_L", "Foot_L", "Thigh_R", "Shin_R", "Foot_R",
    }
    key_rest_remaining(cel_bones, [1, 37])
    for i in range(10):
        t = i / 9.0
        f = 1 + i * 4
        jump = math.sin(t * math.pi)
        cheer = math.sin(t * math.pi * 2.0) * jump
        key_bone("Pelvis", f, loc=(0.0, jump * 0.24, 0.0), rot=(-jump * 0.08, 0.0, cheer * 0.06))
        key_bone("Spine", f, rot=(-jump * 0.08, 0.0, 0.0))
        key_bone("Chest", f, rot=(-jump * 0.08, 0.0, 0.0))
        key_bone("Head", f, rot=(-jump * 0.18, 0.0, cheer * 0.10))
        key_bone("Hat_Mid", f, rot=(-jump * 0.16, 0.0, 0.0))
        key_bone("Hat_Tip", f, rot=(-jump * 0.28 + math.sin(t * math.pi * 3.0) * 0.18, 0.0, 0.0))

        key_bone("Arm_L", f, rot=(-jump * 0.35, 0.0, jump * 2.35 + cheer * 0.15))
        key_bone("Forearm_L", f, rot=(-0.25 * jump, 0.0, 0.0))
        key_bone("Arm_R", f, rot=(-jump * 0.35, 0.0, -jump * 2.35 - cheer * 0.15))
        key_bone("Forearm_R", f, rot=(-0.25 * jump, 0.0, 0.0))

        key_bone("Thigh_L", f, rot=(-jump * 0.22, 0.0, jump * 0.20))
        key_bone("Shin_L", f, rot=(jump * 0.72, 0.0, 0.0))
        key_bone("Foot_L", f, rot=(jump * 0.25, 0.0, 0.0))

        key_bone("Thigh_R", f, rot=(-jump * 0.22, 0.0, -jump * 0.20))
        key_bone("Shin_R", f, rot=(jump * 0.72, 0.0, 0.0))
        key_bone("Foot_R", f, rot=(jump * 0.25, 0.0, 0.0))
    finalize_action_to_nla(cel_act, 37)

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
        target.name = f"Elf_{mat_key}"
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
    print(f"Exported low-poly elf ({variant}) -> {output_path}")


if __name__ == "__main__":
    out_dir = os.path.abspath("src/assets/models")
    build_lowpoly_elf("classic", os.path.join(out_dir, "duende_lowpoly_classic.glb"))
    build_lowpoly_elf("crimson", os.path.join(out_dir, "duende_lowpoly_crimson.glb"))
    build_lowpoly_elf("elder", os.path.join(out_dir, "duende_lowpoly_elder.glb"))
