# -*- coding: utf-8 -*-
"""
protractor.py — 共用器材 3：半圓精密刻度量角器（含中心十字準星孔與 0°–180° 高對比刻度烘焙）
產出：assets/models/common/protractor.glb
尺寸：外半徑 0.10 m（直徑 20 cm）、內挖空半徑 0.052 m、厚 0.0035 m；量角圓心精確位於原點 (0, 0, 0)。
立於 X-Z 平面（匯出 Three.js Y-up 後立於 X-Y 平面，正面朝 +Z，圓心在 (0, 0, 0)）。
"""
import math
import os
import sys
import bmesh
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common_bake as cb

# 精巧 5x7 點陣數字字型（零外部字型依賴，100% 跨平台可重製）
FONT_5X7 = {
    "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
    "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
    "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
}


def draw_pixel(buf, size, px, py, rgba):
    if 0 <= px < size and 0 <= py < size:
        idx = (py * size + px) * 4
        buf[idx] = rgba[0]
        buf[idx + 1] = rgba[1]
        buf[idx + 2] = rgba[2]
        buf[idx + 3] = rgba[3]


def draw_line(buf, size, x0, y0, x1, y1, rgba, thickness=1):
    steps = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
    r = max(0, thickness - 1)
    for i in range(steps + 1):
        t = i / steps
        cx = int(round(x0 + (x1 - x0) * t))
        cy = int(round(y0 + (y1 - y0) * t))
        for dx in range(-r, r + 1):
            for dy in range(-r, r + 1):
                draw_pixel(buf, size, cx + dx, cy + dy, rgba)


def draw_text(buf, size, text, cx, cy, scale, rgba):
    total_w = len(text) * 6 * scale - scale
    start_x = int(round(cx - total_w * 0.5))
    start_y = int(round(cy + 3.5 * scale))  # OpenGL/Blender 影像 y 向上
    for ch_i, ch in enumerate(text):
        glyph = FONT_5X7.get(ch)
        if not glyph:
            continue
        ox = start_x + ch_i * 6 * scale
        for row_i, row in enumerate(glyph):
            for col_i, bit in enumerate(row):
                if bit == "1":
                    for sx in range(scale):
                        for sy in range(scale):
                            draw_pixel(buf, size, ox + col_i * scale + sx, start_y - row_i * scale - sy, rgba)


def make_protractor_dial_image(size=512):
    """在記憶體產生高對比半圓量角器刻度影像（映射 x: [-R, R] -> [0.05, 0.95], z: [-0.015, R] -> [0.08, 0.92]）。"""
    bg = (0.95, 0.96, 0.98, 1.0)
    ink = (0.10, 0.14, 0.22, 1.0)
    accent = (0.78, 0.16, 0.14, 1.0)
    buf = list(bg) * (size * size)

    def to_px(wx, wz):
        u = 0.5 + (wx / 0.105) * 0.45
        v = 0.14 + (wz / 0.105) * 0.78
        return u * size, v * size

    # 基準水平線與原點十字準星
    x_l, y_l = to_px(-0.088, 0.0)
    x_r, y_r = to_px(0.088, 0.0)
    draw_line(buf, size, x_l, y_l, x_r, y_r, ink, thickness=1)
    cx0, cy0 = to_px(0.0, 0.0)
    draw_line(buf, size, cx0, cy0 - 14, cx0, cy0 + 18, accent, thickness=2)
    draw_line(buf, size, cx0 - 16, cy0, cx0 + 16, cy0, accent, thickness=2)

    # 10° ~ 170° 放射刻度線（避開底部橫樑兩側邊緣）與每 30° 清晰數字
    r_outer = 0.0985
    for deg in range(5, 176):
        rad = math.radians(deg)
        c, s = math.cos(rad), math.sin(rad)
        if deg % 10 == 0:
            r_in = 0.085
            col = accent if deg == 90 else ink
            th = 2 if deg % 30 == 0 else 1
        elif deg % 5 == 0:
            r_in = 0.0905
            col = ink
            th = 1
        else:
            r_in = 0.0945
            col = ink
            th = 1
        p0x, p0y = to_px(r_in * c, r_in * s)
        p1x, p1y = to_px(r_outer * c, r_outer * s)
        draw_line(buf, size, p0x, p0y, p1x, p1y, col, thickness=th)

        if deg % 30 == 0:
            rt = 0.072
            tx, ty = to_px(rt * c, rt * s)
            draw_text(buf, size, str(deg), tx, ty, scale=3, rgba=(accent if deg == 90 else ink))

    img = bpy.data.images.new("ProtractorDialTex", width=size, height=size, alpha=False)
    img.pixels[:] = buf
    img.pack()
    return img


def build():
    cb.reset_scene(samples=16)

    R_OUT = 0.10
    R_IN = 0.052
    BAR_BOTTOM = -0.012
    BAR_TOP = 0.010
    HALF_T = 0.0018  # 厚度 3.6 mm（沿 Y，匯出 Y-up 後沿 Z）
    SEG = 72

    bm = bmesh.new()

    # 建立半圓弧帶（角度 0 ~ 180 度，R_IN ~ R_OUT）與底部直尺橫樑的乾淨 2D 截面再擠出厚度
    outer_verts_f = []
    inner_verts_f = []
    for i in range(SEG + 1):
        ang = math.pi * i / SEG
        c, s = math.cos(ang), math.sin(ang)
        z_in = max(BAR_TOP, R_IN * s)
        outer_verts_f.append(bm.verts.new((R_OUT * c, -HALF_T, R_OUT * s)))
        inner_verts_f.append(bm.verts.new((R_IN * c, -HALF_T, z_in)))

    faces_2d = []
    for i in range(SEG):
        f = bm.faces.new((outer_verts_f[i], outer_verts_f[i + 1], inner_verts_f[i + 1], inner_verts_f[i]))
        faces_2d.append(f)

    # 底部基準橫樑（x: -R_OUT ~ +R_OUT, z: BAR_BOTTOM ~ BAR_TOP，中央留小準星孔 r=0.003）
    b_tl = bm.verts.new((-R_OUT, -HALF_T, BAR_TOP))
    b_tr = bm.verts.new((R_OUT, -HALF_T, BAR_TOP))
    b_br = bm.verts.new((R_OUT, -HALF_T, BAR_BOTTOM))
    b_bl = bm.verts.new((-R_OUT, -HALF_T, BAR_BOTTOM))
    faces_2d.append(bm.faces.new((b_bl, b_br, b_tr, b_tl)))

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    # 沿 +Y 擠出厚度 2 * HALF_T
    ret = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    ext_verts = [ele for ele in ret["geom"] if isinstance(ele, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=ext_verts, vec=(0.0, HALF_T * 2.0, 0.0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    me = bpy.data.meshes.new("Protractor_Mesh")
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new("Protractor", me)
    bpy.context.collection.objects.link(obj)
    cb.add_bevel(obj, width=0.0006, segments=2)

    # 平面投影 UV：正背面直接對齊刻度影像座標，側面落在象牙白底色區
    uv_layer = obj.data.uv_layers.new(name="UVMap")
    for poly in obj.data.polygons:
        ny = abs(poly.normal.y)
        for loop_idx in poly.loop_indices:
            v = obj.data.vertices[obj.data.loops[loop_idx].vertex_index].co
            if ny > 0.6:
                u = 0.5 + (v.x / 0.105) * 0.45
                vv = 0.14 + (v.z / 0.105) * 0.78
                uv_layer.data[loop_idx].uv = (u, vv)
            else:
                uv_layer.data[loop_idx].uv = (0.02, 0.02)

    dial_img = make_protractor_dial_image(size=512)
    mat = cb.make_image_material("ProtractorDialMat", dial_img, metallic=0.05, roughness=0.32)
    obj.data.materials.append(mat)

    # 烘焙柔和邊緣 AO 提升立體厚度感（保留銳利刻度）
    cb.bake_object_to_pbr(obj, "Protractor_Baked", tex_size=512, metallic=0.05, roughness=0.32, ao_strength=0.32)

    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    cb.select_only(obj)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")

    out_path = os.path.join(cb.OUT_COMMON_DIR, "protractor.glb")
    cb.export_glb(out_path, image_quality=85)


if __name__ == "__main__":
    build()
