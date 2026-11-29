# -*- coding: utf-8 -*-
"""
spring_scale.py — 共用器材 4：圓筒開窗牛頓彈簧秤（0–5 N 精密刻度＋可真實伸縮螺旋彈簧＋可動指針掛鉤）
產出：assets/models/common/spring-scale.glb
階層設計（嚴守「倪的眼睛」：用真彈簧，伸長 ∝ 力，不可畫不會變形的死筒子）：
  - SpringScale（根節點，頂部吊環中心位於原點 (0, 0, 0)，向下沿 -Z 延伸，匯出 Y-up 後沿 -Y 延伸）
    - Body（拉絲鋁合金外殼、0–5 N 刻度面板與頂端吊環）
    - SpringCoil（獨立 3D 螺旋鋼絲彈簧，原點設於彈簧頂部固定端，Three.js 中直接調 scale.y 即可真實伸長！）
    - PlungerHook（鮮紅讀數指針片＋不鏽鋼中心拉桿＋底部圓弧掛鉤，Three.js 中平移 position.y 即同步指到對應牛頓數！）
"""
import math
import os
import sys
import bmesh
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common_bake as cb
from protractor import draw_line, draw_text


def make_scale_plate_image(size=512):
    """繪製 0–5 N 高對比純淨鋁質拉絲刻度面板貼圖（左右面板各自獨立 UV 區，無黑底塊）。"""
    bg = (0.94, 0.95, 0.97, 1.0)
    ink = (0.10, 0.14, 0.22, 1.0)
    red = (0.82, 0.15, 0.14, 1.0)
    buf = list(bg) * (size * size)

    # 左面板區 u: [0.08, 0.44]（刻度靠右緣 0.44 朝開槽），右面板區 u: [0.56, 0.92]（刻度靠左緣 0.56 朝開槽）
    lx_edge = int(size * 0.43)
    rx_edge = int(size * 0.57)
    y_top, y_bot = int(size * 0.86), int(size * 0.16)

    for step in range(0, 26):
        t = step / 25.0
        py = int(round(y_top - t * (y_top - y_bot)))
        is_major = (step % 5 == 0)
        tick_len = int(size * (0.13 if is_major else 0.07))
        th = 3 if is_major else 1
        col = red if step == 0 else ink
        draw_line(buf, size, lx_edge - tick_len, py, lx_edge, py, col, thickness=th)
        draw_line(buf, size, rx_edge, py, rx_edge + tick_len, py, col, thickness=th)
        if is_major:
            n_val = str(step // 5)
            draw_text(buf, size, n_val, int(size * 0.19), py, scale=4, rgba=(red if step == 0 else ink))
            draw_text(buf, size, n_val, int(size * 0.81), py, scale=4, rgba=(red if step == 0 else ink))

    img = bpy.data.images.new("SpringScalePlateTex", width=size, height=size, alpha=False)
    img.pixels[:] = buf
    img.pack()
    return img


def build_helical_spring(name, r_coil=0.0068, r_wire=0.00105, turns=13, length=0.048, top_z=-0.028):
    """建立真實 3D 螺旋鋼絲彈簧網格，局部原點設於頂端 (0, 0, top_z)，伸長時沿軸縮放即可。"""
    bm = bmesh.new()
    steps_per_turn = 18
    total_steps = int(turns * steps_per_turn)
    ring_segs = 8

    rings = []
    for i in range(total_steps + 1):
        u = i / total_steps
        ang = u * turns * 2.0 * math.pi
        cx = r_coil * math.cos(ang)
        cy = r_coil * math.sin(ang)
        cz = top_z - u * length

        # 切線方向與法向截面
        tx = -r_coil * math.sin(ang) * turns * 2.0 * math.pi
        ty = r_coil * math.cos(ang) * turns * 2.0 * math.pi
        tz = -length
        t_len = math.sqrt(tx * tx + ty * ty + tz * tz)
        tx, ty, tz = tx / t_len, ty / t_len, tz / t_len

        nx, ny, nz = math.cos(ang), math.sin(ang), 0.0
        bx = ty * nz - tz * ny
        by = tz * nx - tx * nz
        bz = tx * ny - ty * nx

        ring = []
        for j in range(ring_segs):
            phi = j * 2.0 * math.pi / ring_segs
            cp, sp = math.cos(phi), math.sin(phi)
            vx = cx + r_wire * (cp * nx + sp * bx)
            vy = cy + r_wire * (cp * ny + sp * by)
            vz = cz + r_wire * (cp * nz + sp * bz)
            ring.append(bm.verts.new((vx, vy, vz)))
        rings.append(ring)

    for i in range(total_steps):
        r0, r1 = rings[i], rings[i + 1]
        for j in range(ring_segs):
            jn = (j + 1) % ring_segs
            bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    cb.select_only(obj)
    bpy.ops.object.shade_smooth()
    bpy.context.scene.cursor.location = (0.0, 0.0, top_z)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return obj


def build():
    cb.reset_scene(samples=18)

    root = bpy.data.objects.new("SpringScale", None)
    bpy.context.collection.objects.link(root)
    root.location = (0.0, 0.0, 0.0)

    steel_mat = cb.make_solid_material("StainlessSteel", (0.78, 0.81, 0.85, 1.0), metallic=0.90, roughness=0.24)
    spring_mat = cb.make_solid_material("SpringTemperedSteel", (0.55, 0.59, 0.65, 1.0), metallic=0.92, roughness=0.28)
    cap_mat = cb.make_solid_material("AnodizedBlueCap", (0.14, 0.34, 0.62, 1.0), metallic=0.55, roughness=0.35)
    red_mat = cb.make_solid_material("PointerRed", (0.86, 0.16, 0.14, 1.0), metallic=0.15, roughness=0.32)

    # 1. 外殼主體 Body（頂端吊環中心在 (0,0,0)，外殼高度 z: -0.020 ~ -0.165）
    body_parts = []
    bpy.ops.mesh.primitive_torus_add(major_radius=0.011, minor_radius=0.0024, major_segments=28, minor_segments=12, location=(0.0, 0.0, 0.0), rotation=(math.pi * 0.5, 0.0, 0.0))
    top_ring = bpy.context.active_object
    cb.apply_transforms(top_ring, location=False)
    top_ring.data.materials.append(steel_mat)
    body_parts.append(top_ring)

    # 頂蓋與底蓋
    for cz, h in [(-0.018, 0.010), (-0.162, 0.010)]:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, cz))
        cap = bpy.context.active_object
        cap.scale = (0.030, 0.022, h)
        cb.apply_transforms(cap, location=False)
        cb.add_bevel(cap, width=0.002, segments=2)
        cb.box_uv_project(cap, scale=0.08)
        cap.data.materials.append(cap_mat)
        body_parts.append(cap)

    # 左右兩側鋁合金立柱與背板（形成正面開窗結構，一眼看得到裡面的真螺旋彈簧！）
    case_z0, case_z1 = -0.023, -0.157
    case_h = case_z0 - case_z1
    case_cz = (case_z0 + case_z1) * 0.5

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0085, case_cz))
    back_plate = bpy.context.active_object
    back_plate.scale = (0.028, 0.003, case_h)
    cb.apply_transforms(back_plate, location=False)
    cb.box_uv_project(back_plate, scale=0.1)
    back_plate.data.materials.append(steel_mat)
    body_parts.append(back_plate)

    # 正面雙側刻度面板（中間留 8mm 開槽露出內部彈簧與指針桿）
    plate_img = make_scale_plate_image(size=512)
    plate_mat = cb.make_image_material("ScaleFaceMat", plate_img, metallic=0.15, roughness=0.36)

    for side_x, u0, u1 in [(-0.009, 0.06, 0.44), (0.009, 0.56, 0.94)]:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side_x, -0.0085, case_cz))
        fp = bpy.context.active_object
        fp.scale = (0.010, 0.0025, case_h)
        cb.apply_transforms(fp, location=False)
        uv = fp.data.uv_layers.new(name="UVMap")
        for poly in fp.data.polygons:
            is_front = (poly.normal.y < -0.7)
            for li in poly.loop_indices:
                v = fp.data.vertices[fp.data.loops[li].vertex_index].co
                if is_front:
                    un = u0 + (v.x - (side_x - 0.005)) / 0.010 * (u1 - u0)
                    vn = (v.z - case_z1) / case_h
                    uv.data[li].uv = (un, vn)
                else:
                    uv.data[li].uv = (0.02, 0.02)
        fp.data.materials.append(plate_mat)
        body_parts.append(fp)

    body = cb.join_objects(body_parts, "Body")
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    cb.select_only(body)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    cb.bake_object_to_pbr(body, "SpringScaleBody_Baked", tex_size=512, metallic=0.22, roughness=0.38, ao_strength=0.45)
    body.parent = root

    # 2. 真實 3D 螺旋彈簧 SpringCoil（零位長度 0.046m，頂端固定於 z = -0.026）
    spring = build_helical_spring("SpringCoil", r_coil=0.0055, r_wire=0.00095, turns=12, length=0.046, top_z=-0.026)
    spring.data.materials.append(spring_mat)
    spring.parent = root

    # 3. 讀數指針與底部彎鉤 PlungerHook（0 N 零位對齊面板頂刻度 z_zero = -0.042）
    z_zero = -0.042
    hook_parts = []

    # 鮮紅雙翼讀數指針（突出於正面開槽）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, -0.006, z_zero))
    ptr = bpy.context.active_object
    ptr.scale = (0.020, 0.006, 0.0032)
    cb.apply_transforms(ptr, location=False)
    cb.add_bevel(ptr, width=0.0006, segments=2)
    ptr.data.materials.append(red_mat)
    hook_parts.append(ptr)

    # 中心不鏽鋼拉桿（從彈簧底端 z=-0.072 穿過底蓋延伸至 z=-0.186）
    rod_top = -0.072
    rod_bot = -0.186
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.0018, depth=(rod_top - rod_bot), location=(0.0, 0.0, (rod_top + rod_bot) * 0.5))
    rod = bpy.context.active_object
    cb.apply_transforms(rod, location=False)
    rod.data.materials.append(steel_mat)
    hook_parts.append(rod)

    # 底部 J 型掛鉤（局部半圓環）
    bpy.ops.mesh.primitive_torus_add(major_radius=0.0085, minor_radius=0.0020, major_segments=28, minor_segments=12, location=(0.0, 0.0, rod_bot - 0.0085), rotation=(math.pi * 0.5, 0.0, 0.0))
    jhook = bpy.context.active_object
    cb.apply_transforms(jhook, location=False)
    # 切除右上一角形成真實開口掛鉤
    bm = bmesh.new()
    bm.from_mesh(jhook.data)
    to_del = [f for f in bm.faces if f.calc_center_median().x > 0.0025 and f.calc_center_median().z > (rod_bot - 0.0075)]
    bmesh.ops.delete(bm, geom=to_del, context="FACES")
    bm.to_mesh(jhook.data)
    bm.free()
    jhook.data.materials.append(steel_mat)
    hook_parts.append(jhook)

    plunger = cb.join_objects(hook_parts, "PlungerHook")
    cb.select_only(plunger)
    bpy.ops.object.shade_smooth()
    bpy.context.scene.cursor.location = (0.0, 0.0, z_zero)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    plunger.parent = root

    out_path = os.path.join(cb.OUT_COMMON_DIR, "spring-scale.glb")
    cb.export_glb(out_path, image_quality=84)


if __name__ == "__main__":
    build()
