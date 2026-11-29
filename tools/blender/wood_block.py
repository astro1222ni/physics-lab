# -*- coding: utf-8 -*-
"""
wood_block.py — 共用器材 1：物理實驗橡木滑塊（附底面摩擦墊與前端黃銅圓環掛鉤）
產出：assets/models/common/wood-block.glb
尺寸：長 0.12 m (X) × 寬 0.07 m (Y) × 高 0.06 m (Z)，底部中心對齊原點 (0, 0, 0)。
匯出 Three.js Y-up 後：長 0.12 m (X) × 高 0.06 m (Y) × 深 0.07 m (Z)，底面貼齊 y = 0。
"""
import math
import os
import sys
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common_bake as cb


def build():
    cb.reset_scene(samples=20)

    L, W, H = 0.12, 0.07, 0.06
    pad_h = 0.004

    # 1. 底部深灰防滑／毛氈摩擦層（z: 0 ~ pad_h）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, pad_h * 0.5))
    pad = bpy.context.active_object
    pad.name = "FrictionPad"
    pad.scale = (L * 0.985, W * 0.985, pad_h)
    cb.apply_transforms(pad, location=False)
    cb.add_bevel(pad, width=0.001, segments=2)
    cb.box_uv_project(pad, scale=0.15)
    pad.data.materials.append(cb.make_solid_material("PadMat", (0.16, 0.17, 0.19, 1.0), metallic=0.0, roughness=0.88))

    # 2. 橡木主體（z: pad_h ~ H）
    body_h = H - pad_h
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, pad_h + body_h * 0.5))
    wood = bpy.context.active_object
    wood.name = "WoodBody"
    wood.scale = (L, W, body_h)
    cb.apply_transforms(wood, location=False)
    cb.add_bevel(wood, width=0.0025, segments=3)
    cb.box_uv_project(wood, scale=0.22)
    wood_mat = cb.make_polyhaven_wood_material("OakBlockMat", "oak_veneer_01", uv_scale=1.6, tint=(1.02, 0.96, 0.88), roughness=0.46)
    wood.data.materials.append(wood_mat)

    # 將木塊與底墊合併後設定原點於底部中心 (0, 0, 0) 並烘焙 AO 與木紋
    block = cb.join_objects([wood, pad], "WoodBlock")
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    cb.select_only(block)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    cb.bake_object_to_pbr(block, "WoodBlock_Baked", tex_size=512, metallic=0.0, roughness=0.48, ao_strength=0.65)

    # 3. 右端（+X）中心黃銅螺紋圓環掛鉤 HookEye（保留獨立金屬高光材質與精確節點名）
    hook_z = H * 0.5
    brass_mat = cb.make_solid_material("BrassHookMat", (0.83, 0.66, 0.28, 1.0), metallic=0.92, roughness=0.24)

    # 螺紋軸頸與墊片
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.0045, depth=0.003, location=(L * 0.5 + 0.001, 0.0, hook_z), rotation=(0.0, math.pi * 0.5, 0.0))
    collar = bpy.context.active_object
    cb.apply_transforms(collar, location=False)

    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.0022, depth=0.010, location=(L * 0.5 + 0.005, 0.0, hook_z), rotation=(0.0, math.pi * 0.5, 0.0))
    shank = bpy.context.active_object
    cb.apply_transforms(shank, location=False)

    # 圓環（環心在 x = L/2 + 0.016, y = 0, z = H/2）
    ring_x = L * 0.5 + 0.016
    bpy.ops.mesh.primitive_torus_add(major_radius=0.0075, minor_radius=0.0020, major_segments=28, minor_segments=12, location=(ring_x, 0.0, hook_z))
    ring = bpy.context.active_object
    cb.apply_transforms(ring, location=False)

    hook = cb.join_objects([ring, shank, collar], "HookEye")
    cb.select_only(hook)
    bpy.ops.object.shade_smooth()
    hook.data.materials.clear()
    hook.data.materials.append(brass_mat)
    bpy.context.scene.cursor.location = (ring_x, 0.0, hook_z)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    hook.parent = block
    hook.matrix_parent_inverse = block.matrix_world.inverted()

    out_path = os.path.join(cb.OUT_COMMON_DIR, "wood-block.glb")
    cb.export_glb(out_path, image_quality=82)


if __name__ == "__main__":
    build()
