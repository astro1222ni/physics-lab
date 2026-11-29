# -*- coding: utf-8 -*-
"""
pulley.py — 共用器材 5：桌邊 C 型夾具精密定滑輪組（轉軸中心精確對齊原點 (0, 0, 0)）
產出：assets/models/common/pulley.glb
階層設計：
  - PulleyAssembly（根節點，滑輪軸心在 (0, 0, 0)）
    - Wheel（獨立可轉動車削鋁合金／黃銅繩槽滑輪盤，半徑 0.035 m，附 6 處輻條特徵供肉眼清楚觀察轉動）
    - Bracket（U 型粉體塗裝鋼製叉架、中心轉軸螺栓、桌邊 C 型夾與 T 型手轉迫緊螺桿）
"""
import math
import os
import sys
import bmesh
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common_bake as cb


def build_grooved_wheel(name, r_outer=0.036, r_groove=0.031, half_w=0.0065, segs=48):
    """使用車削截面旋轉建立帶 V 型深繩槽、軸轂與雙側輪輻標記的精密滑輪。"""
    bm = bmesh.new()
    # 右半截面輪廓 (x = radius, y = axial offset)，繞 Y 軸（匯出 Y-up 後為繞 Z 軸旋轉！）
    profile = [
        (0.004, -half_w * 0.95),
        (0.011, -half_w * 0.95),
        (0.011, -half_w * 0.55),
        (r_groove - 0.003, -half_w * 0.55),
        (r_outer, -half_w),
        (r_outer, -half_w * 0.65),
        (r_groove, 0.0),
        (r_outer, half_w * 0.65),
        (r_outer, half_w),
        (r_groove - 0.003, half_w * 0.55),
        (0.011, half_w * 0.55),
        (0.011, half_w * 0.95),
        (0.004, half_w * 0.95),
    ]
    n_p = len(profile)
    rings = []
    for i in range(segs):
        ang = 2.0 * math.pi * i / segs
        ca, sa = math.cos(ang), math.sin(ang)
        ring = [bm.verts.new((rad * ca, axial_y, rad * sa)) for (rad, axial_y) in profile]
        rings.append(ring)

    for i in range(segs):
        r0 = rings[i]
        r1 = rings[(i + 1) % segs]
        for j in range(n_p - 1):
            bm.faces.new((r0[j], r1[j], r1[j + 1], r0[j + 1]))
        # 封閉內軸孔壁
        bm.faces.new((r0[n_p - 1], r1[n_p - 1], r1[0], r0[0]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(me)
    bm.free()

    wheel = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(wheel)
    brass_mat = cb.make_solid_material("WheelBrassMat", (0.84, 0.68, 0.30, 1.0), metallic=0.88, roughness=0.25)
    spoke_mat = cb.make_solid_material("WheelSpokeDark", (0.20, 0.22, 0.26, 1.0), metallic=0.55, roughness=0.42)
    wheel.data.materials.append(brass_mat)

    # 加入 6 顆放射狀深色鉚釘／減重視覺圓鈕，讓滑輪轉動時角速度一目了然
    wheel_parts = [wheel]
    for k in range(6):
        ang = k * math.pi / 3.0
        px, pz = 0.020 * math.cos(ang), 0.020 * math.sin(ang)
        bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.0034, depth=half_w * 1.28, location=(px, 0.0, pz), rotation=(math.pi * 0.5, 0.0, 0.0))
        pin = bpy.context.active_object
        cb.apply_transforms(pin, location=False)
        pin.data.materials.append(spoke_mat)
        wheel_parts.append(pin)

    merged = cb.join_objects(wheel_parts, name)
    cb.select_only(merged)
    bpy.ops.object.shade_smooth()
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return merged


def build():
    cb.reset_scene(samples=18)

    root = bpy.data.objects.new("PulleyAssembly", None)
    bpy.context.collection.objects.link(root)
    root.location = (0.0, 0.0, 0.0)

    # 1. 可旋轉滑輪盤 Wheel（軸線沿 Blender Y → 匯出 Three.js Y-up 後軸線沿 Z，直接調 Wheel.rotation.z 即可轉動！）
    wheel = build_grooved_wheel("Wheel", r_outer=0.035, r_groove=0.030, half_w=0.0065, segs=48)
    wheel.parent = root

    # 2. U 型叉架＋轉軸螺栓＋桌邊 C 型夾具 Bracket
    coat_mat = cb.make_solid_material("ClampCoatMat", (0.19, 0.24, 0.31, 1.0), metallic=0.65, roughness=0.38)
    chrome_mat = cb.make_solid_material("AxleChromeMat", (0.82, 0.85, 0.89, 1.0), metallic=0.94, roughness=0.18)

    b_parts = []
    # 中心轉軸銷與兩端六角螺帽
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.0038, depth=0.026, location=(0.0, 0.0, 0.0), rotation=(math.pi * 0.5, 0.0, 0.0))
    axle = bpy.context.active_object
    cb.apply_transforms(axle, location=False)
    axle.data.materials.append(chrome_mat)
    b_parts.append(axle)

    for ny in (-0.012, 0.012):
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.0065, depth=0.0035, location=(0.0, ny, 0.0), rotation=(math.pi * 0.5, 0.0, 0.0))
        nut = bpy.context.active_object
        cb.apply_transforms(nut, location=False)
        nut.data.materials.append(chrome_mat)
        b_parts.append(nut)

    # U 型雙側叉臂（精準由軸心 (0, sy, 0) 斜向下連至桌夾頂端 (-0.032, sy, -0.046)）
    dx, dz = -0.032, -0.046
    arm_len = math.hypot(dx, dz) + 0.014
    arm_ang = math.atan2(-dx, -dz)
    for sy in (-0.0092, 0.0092):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(dx * 0.5, sy, dz * 0.5), rotation=(0.0, arm_ang, 0.0))
        arm = bpy.context.active_object
        arm.scale = (0.012, 0.0034, arm_len)
        cb.apply_transforms(arm, location=False, rotation=True, scale=True)
        cb.add_bevel(arm, width=0.0008, segments=2)
        cb.box_uv_project(arm, scale=0.08)
        arm.data.materials.append(coat_mat)
        b_parts.append(arm)

    # C 型桌邊夾（上顎貼桌面 z=-0.048，開口容納 4cm 厚桌面 z=-0.048 ~ -0.092，下顎在 z=-0.098）
    clamp_boxes = [
        ((-0.032, 0.0, -0.048), (0.022, 0.022, 0.008)),   # 叉架底座／上顎前段
        ((-0.046, 0.0, -0.048), (0.038, 0.020, 0.008)),   # 上顎夾板
        ((-0.061, 0.0, -0.073), (0.010, 0.020, 0.058)),   # C 夾背脊
        ((-0.046, 0.0, -0.098), (0.038, 0.020, 0.008)),   # 下顎夾板
    ]
    for loc, scl in clamp_boxes:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
        cbox = bpy.context.active_object
        cbox.scale = scl
        cb.apply_transforms(cbox, location=False)
        cb.add_bevel(cbox, width=0.0012, segments=2)
        cb.box_uv_project(cbox, scale=0.10)
        cbox.data.materials.append(coat_mat)
        b_parts.append(cbox)

    # 下方迫緊螺桿與 T 型手轉橫桿
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.0032, depth=0.036, location=(-0.038, 0.0, -0.102))
    screw = bpy.context.active_object
    cb.apply_transforms(screw, location=False)
    screw.data.materials.append(chrome_mat)
    b_parts.append(screw)

    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.0065, depth=0.003, location=(-0.038, 0.0, -0.084))
    pad = bpy.context.active_object
    cb.apply_transforms(pad, location=False)
    pad.data.materials.append(chrome_mat)
    b_parts.append(pad)

    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.0024, depth=0.032, location=(-0.038, 0.0, -0.118), rotation=(math.pi * 0.5, 0.0, 0.0))
    tbar = bpy.context.active_object
    cb.apply_transforms(tbar, location=False)
    tbar.data.materials.append(chrome_mat)
    b_parts.append(tbar)

    bracket = cb.join_objects(b_parts, "Bracket")
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    cb.select_only(bracket)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    cb.bake_object_to_pbr(bracket, "PulleyBracket_Baked", tex_size=512, metallic=0.68, roughness=0.34, ao_strength=0.58)
    bracket.parent = root

    out_path = os.path.join(cb.OUT_COMMON_DIR, "pulley.glb")
    cb.export_glb(out_path, image_quality=82)


if __name__ == "__main__":
    build()
