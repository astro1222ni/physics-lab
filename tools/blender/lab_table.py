# -*- coding: utf-8 -*-
"""
lab_table.py — 共用器材 2：光學／力學實驗桌（厚木紋檯面、防撞包邊、粉體塗裝鋼架與防滑調平腳墊）
產出：assets/models/common/lab-table.glb
尺寸：檯面 1.20 m (X) × 0.70 m (Y)，檯面頂面精確對齊 z = 0（匯出 Y-up 後 y = 0），桌高 0.75 m（向下至 -0.75 m）。
"""
import os
import sys
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common_bake as cb


def build():
    cb.reset_scene(samples=20)

    TW, TD, TH = 1.20, 0.70, 0.036
    TOTAL_H = 0.75

    # 1. 木紋桌面主體（頂面在 z = 0，中心在 z = -TH/2）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, -TH * 0.5))
    top = bpy.context.active_object
    top.name = "TableTopCore"
    top.scale = (TW - 0.008, TD - 0.008, TH)
    cb.apply_transforms(top, location=False)
    cb.add_bevel(top, width=0.002, segments=2)
    cb.box_uv_project(top, scale=0.65)
    top_mat = cb.make_polyhaven_wood_material("TableWoodMat", "wood_table_001", uv_scale=1.5, tint=(1.0, 0.97, 0.92), roughness=0.42)
    top.data.materials.append(top_mat)

    # 2. 四周深灰 PVC 防撞包邊框（外徑 TW × TD）
    edge_mat = cb.make_solid_material("EdgeBandingMat", (0.18, 0.20, 0.23, 1.0), metallic=0.05, roughness=0.55)
    bands = []
    for sx, sy, lx, ly in [
        (TW, 0.005, 0.0, TD * 0.5 - 0.0025),
        (TW, 0.005, 0.0, -TD * 0.5 + 0.0025),
        (0.005, TD - 0.010, TW * 0.5 - 0.0025, 0.0),
        (0.005, TD - 0.010, -TW * 0.5 + 0.0025, 0.0),
    ]:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(lx, ly, -TH * 0.5))
        b = bpy.context.active_object
        b.scale = (sx, sy, TH * 0.99)
        cb.apply_transforms(b, location=False)
        cb.add_bevel(b, width=0.0018, segments=2)
        cb.box_uv_project(b, scale=0.4)
        b.data.materials.append(edge_mat)
        bands.append(b)

    table_top = cb.join_objects([top] + bands, "TableTop")
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    cb.select_only(table_top)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    cb.bake_object_to_pbr(table_top, "TableTop_Baked", tex_size=512, metallic=0.0, roughness=0.44, ao_strength=0.60)

    # 3. 粉體塗裝金屬桌框、四支方管腳與底部橡膠防滑腳墊
    frame_mat = cb.make_solid_material("SteelFrameMat", (0.22, 0.25, 0.29, 1.0), metallic=0.72, roughness=0.36)
    foot_mat = cb.make_solid_material("RubberFootMat", (0.08, 0.08, 0.09, 1.0), metallic=0.0, roughness=0.88)

    frame_parts = []
    inset_x, inset_y = TW * 0.5 - 0.075, TD * 0.5 - 0.065
    apron_h = 0.042
    apron_z = -TH - apron_h * 0.5

    # 桌下橫樑框架
    for sx, sy, lx, ly in [
        (inset_x * 2.0, 0.026, 0.0, inset_y),
        (inset_x * 2.0, 0.026, 0.0, -inset_y),
        (0.026, inset_y * 2.0 - 0.052, inset_x, 0.0),
        (0.026, inset_y * 2.0 - 0.052, -inset_x, 0.0),
    ]:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(lx, ly, apron_z))
        ap = bpy.context.active_object
        ap.scale = (sx, sy, apron_h)
        cb.apply_transforms(ap, location=False)
        cb.add_bevel(ap, width=0.0015, segments=2)
        ap.data.materials.append(frame_mat)
        frame_parts.append(ap)

    # 四支桌腳與底部調平腳墊
    foot_h = 0.018
    leg_h = TOTAL_H - TH - foot_h
    leg_z = -TH - leg_h * 0.5
    feet_parts = []
    for lx in (-inset_x, inset_x):
        for ly in (-inset_y, inset_y):
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(lx, ly, leg_z))
            leg = bpy.context.active_object
            leg.scale = (0.038, 0.038, leg_h)
            cb.apply_transforms(leg, location=False)
            cb.add_bevel(leg, width=0.002, segments=2)
            leg.data.materials.append(frame_mat)
            frame_parts.append(leg)

            bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.024, depth=foot_h, location=(lx, ly, -TOTAL_H + foot_h * 0.5))
            ft = bpy.context.active_object
            cb.apply_transforms(ft, location=False)
            cb.add_bevel(ft, width=0.002, segments=2)
            ft.data.materials.append(foot_mat)
            feet_parts.append(ft)

    frame_obj = cb.join_objects(frame_parts, "SteelFrame")
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    cb.select_only(frame_obj)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    frame_obj.parent = table_top

    feet_obj = cb.join_objects(feet_parts, "LevelingFeet")
    cb.select_only(feet_obj)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    feet_obj.parent = table_top

    out_path = os.path.join(cb.OUT_COMMON_DIR, "lab-table.glb")
    cb.export_glb(out_path, image_quality=82)


if __name__ == "__main__":
    build()
