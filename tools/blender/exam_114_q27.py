# -*- coding: utf-8 -*-
"""
exam_114_q27.py — 114 學測自然科第 27 題《手機無線充電》專用 3D PBR 模型無頭建模、Cycles CPU 烘焙與 GLB 壓縮匯出腳本。
產出：assets/models/exam/114-q27.glb（目標 <= 180 KB，Meshopt + WebP，0 個 .wasm）

執行方式：
  1. 直接由 Python 啟動（自動檢查 Windows 原生 Commit < 85%，並以低優先權無視窗呼叫 Blender 5.3 `-b -t 3`）：
     python tools/blender/exam_114_q27.py
  2. 由 Blender 5.3 無頭載入：
     "G:\\Claude\\tools\\blender-5.3\\blender.exe" -b -t 3 --factory-startup -P tools/blender/exam_114_q27.py

節點階層（匯出 Y-up 後精確對齊 Three.js 舞台座標，由上而下五層合理物理次序）：
  - Exam114Q27Kit（根節點）
    - PhoneShell      ：第 1 層・圓角鈦金屬邊框＋深色玻璃背蓋智慧型手機外殼與內嵌鋰電池凹槽（原點位於機身中心）
    - ReceiverCoil    ：第 2 層・手機接收端 4 匝平面螺旋紫銅線圈＋上側深灰鐵氧體背磁片
    - FluxCage        ：第 3 層・穿過上下兩線圈之間的 6 瓣軸對稱立體閉合磁力線束環
    - TransmitterCoil ：第 4 層・充電座發射端 5 匝平面螺旋紫銅線圈＋下側深灰鐵氧體導磁片
    - ChargerPad      ：第 5 層・圓盤形拉絲鋁合金底座＋霧黑防滑充電盤面＋左側電源輸入插頭與導線
"""
import ctypes
from ctypes import wintypes
import json
import math
import os
import struct
import subprocess
import sys
import time


class _PERF_INFO(ctypes.Structure):
    _fields_ = [
        ("cb", wintypes.DWORD),
        ("CommitTotal", ctypes.c_size_t),
        ("CommitLimit", ctypes.c_size_t),
        ("CommitPeak", ctypes.c_size_t),
        ("PhysicalTotal", ctypes.c_size_t),
        ("PhysicalAvailable", ctypes.c_size_t),
        ("SystemCache", ctypes.c_size_t),
        ("KernelTotal", ctypes.c_size_t),
        ("KernelPaged", ctypes.c_size_t),
        ("KernelNonpaged", ctypes.c_size_t),
        ("PageSize", ctypes.c_size_t),
        ("HandleCount", wintypes.DWORD),
        ("ProcessCount", wintypes.DWORD),
        ("ThreadCount", wintypes.DWORD),
    ]


def _check_commit_and_run_blender():
    """在一般 Python 環境執行時，先驗證原生記憶體承諾量 < 85% 再以低優先權無視窗啟動 Blender 5.3。"""
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

    if os.name == "nt":
        pi = _PERF_INFO()
        pi.cb = ctypes.sizeof(_PERF_INFO)
        if not ctypes.windll.psapi.GetPerformanceInfo(ctypes.byref(pi), pi.cb) or pi.CommitLimit == 0:
            raise SystemExit("✗ 無法讀取 Windows 原生 Commit 狀態，中止烘焙")
        pct = 100.0 * pi.CommitTotal / pi.CommitLimit
        used_gb = (pi.CommitTotal * pi.PageSize) / (1024 ** 3)
        lim_gb = (pi.CommitLimit * pi.PageSize) / (1024 ** 3)
        if pct >= 85.0:
            raise SystemExit(f"✗ 原生 Commit {pct:.2f}%（{used_gb:.2f}/{lim_gb:.2f} GB）>= 85%，暫停烘焙")
        print(f"✓ 原生 Commit {pct:.2f}%（{used_gb:.2f}/{lim_gb:.2f} GB）< 85%，啟動 Blender 5.3 無頭 CPU 烘焙 (-t 3)")

    blender_exe = os.environ.get("BLENDER_53_EXE", r"G:\Claude\tools\blender-5.3\blender.exe")
    if not os.path.exists(blender_exe):
        raise SystemExit(f"✗ 找不到 Blender 5.3：{blender_exe}")

    here = os.path.dirname(os.path.abspath(__file__))
    repo_root = os.path.abspath(os.path.join(here, "..", ".."))
    flags = (0x08000000 | 0x00004000) if os.name == "nt" else 0  # CREATE_NO_WINDOW | BELOW_NORMAL_PRIORITY_CLASS
    cmd = [blender_exe, "-b", "-t", "3", "--factory-startup", "-P", os.path.abspath(__file__)]
    t0 = time.time()
    proc = subprocess.run(cmd, cwd=repo_root, capture_output=True, text=True, encoding="utf-8", errors="replace", creationflags=flags)
    if proc.returncode != 0:
        print(proc.stdout[-2500:])
        print(proc.stderr[-2500:], file=sys.stderr)
        raise SystemExit(f"✗ Blender 烘焙失敗（結束碼 {proc.returncode}）")

    out_glb = os.path.join(repo_root, "assets", "models", "exam", "114-q27.glb")
    with open(out_glb, "rb") as f:
        data = f.read()
    magic, ver, _, chunk_len, _ = struct.unpack_from("<IIIII", data, 0)
    if magic != 0x46546C67 or ver != 2:
        raise SystemExit("✗ 產出檔案不是有效的 glTF 2.0 GLB")
    gltf = json.loads(data[20 : 20 + chunk_len].decode("utf-8"))
    kb = len(data) / 1024.0
    if kb > 180.0:
        raise SystemExit(f"✗ 114-q27.glb 體積 {kb:.1f} KB 超過 180 KB 上限")
    nodes = [n.get("name", "") for n in gltf.get("nodes", []) if n.get("name")]
    required = {"PhoneShell", "ReceiverCoil", "FluxCage", "TransmitterCoil", "ChargerPad"}
    missing = sorted(required - set(nodes))
    if missing:
        raise SystemExit(f"✗ 114-q27.glb 缺少必要命名節點：{missing}")
    exts = gltf.get("extensionsUsed", [])
    print(f"✓ 114-q27.glb 建置成功：{kb:.1f} KB（{len(data)} bytes，耗時 {time.time() - t0:.1f}s，節點：{', '.join(nodes)}，擴充：{', '.join(exts)}）")


if "bpy" not in sys.modules:
    try:
        import bpy  # type: ignore
    except ImportError:
        if __name__ == "__main__":
            _check_commit_and_run_blender()
            sys.exit(0)
        raise

import bmesh  # type: ignore
import bpy  # type: ignore
from mathutils import Vector  # type: ignore

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common_bake as cb


def t2b(tx, ty, tz):
    """Three.js Y-up 座標 (tx, ty, tz) 轉為 Blender Z-up 座標 (bx, by, bz)。"""
    return (float(tx), float(-tz), float(ty))


def s_t2b(sx, sy, sz):
    """Three.js 尺寸 (sx, sy, sz) 對應 Blender 軸向縮放 (sx, sz, sy)。"""
    return (float(sx), float(sz), float(sy))


def set_origin_at(obj, tx=0.0, ty=0.0, tz=0.0):
    bpy.context.scene.cursor.location = t2b(tx, ty, tz)
    cb.select_only(obj)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)


def _rounded_rect_pts(cx, cz, w, d, r, corner_segs=5):
    """在 Three.js XZ 平面逆時針產生圓角矩形頂點列表（使底蓋朝 -Y、頂蓋朝 +Y）。"""
    hw = w * 0.5
    hd = d * 0.5
    cr = min(r, hw * 0.48, hd * 0.48)
    # 四個圓心與角度範圍（確保從 +Y 俯視時逆時針繞行，對應 Blender XY 平面逆時針）
    # 注意 Blender (bx, by) = (tx, -tz)，欲使 Blender XY 逆時針，(tx, tz) 應順時針繞行：
    # 右下(+x, +z) -> 左下(-x, +z) -> 左上(-x, -z) -> 右上(+x, -z)
    corners = [
        (cx + hw - cr, cz - hd + cr, -0.5 * math.pi, 0.0),           # (+x, -z)
        (cx - hw + cr, cz - hd + cr, -math.pi, -0.5 * math.pi),      # (-x, -z)
        (cx - hw + cr, cz + hd - cr, 0.5 * math.pi, math.pi),        # (-x, +z)
        (cx + hw - cr, cz + hd - cr, 0.0, 0.5 * math.pi),            # (+x, +z)
    ]
    # 轉換至 Blender XY 角度順序 0 -> 2pi 逆時針：
    pts = []
    for i in range(4 * corner_segs):
        ang_b = (2.0 * math.pi * i) / (4 * corner_segs)
        # 在 Blender XY 單位圓：cos(ang_b), sin(ang_b)，映射回圆角矩形象限
        qx = 1.0 if math.cos(ang_b) >= 0.0 else -1.0
        qy_b = 1.0 if math.sin(ang_b) >= 0.0 else -1.0
        # Blender y_b = -tz => tz_sign = -qy_b
        bx = cx + qx * (hw - cr) + cr * math.cos(ang_b)
        by = (-cz) + qy_b * (hd - cr) + cr * math.sin(ang_b)
        pts.append((bx, by))
    return pts


def make_rounded_slab(name, cx, cz, w, d, y0, y1, corner_r, mat, bevel_h=0.012, corner_segs=6):
    """建立上下帶微導角之精練圓角長方體板件。"""
    bm = bmesh.new()
    bh = min(bevel_h, (y1 - y0) * 0.32)
    profiles = [
        (y0, w - bh * 1.6, d - bh * 1.6, max(0.01, corner_r - bh * 0.8)),
        (y0 + bh, w, d, corner_r),
        (y1 - bh, w, d, corner_r),
        (y1, w - bh * 1.6, d - bh * 1.6, max(0.01, corner_r - bh * 0.8)),
    ]
    rings = []
    for py, pw, pd, pr in profiles:
        pts_b = _rounded_rect_pts(cx, cz, pw, pd, pr, corner_segs=corner_segs)
        rings.append([bm.verts.new((bx, by, float(py))) for (bx, by) in pts_b])

    n = len(rings[0])
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    for r_idx in range(len(rings) - 1):
        r_a = rings[r_idx]
        r_b = rings[r_idx + 1]
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new([r_a[i], r_a[j], r_b[j], r_b[i]])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    cb.select_only(obj)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(obj, scale=0.6)
    obj.data.materials.append(mat)
    return obj


def make_tube_along_points(name, pts_three, radius, mat, radial_segs=6, closed=True):
    """沿 Three.js 3D 座標折線生成低面數平滑圓管網格（供立體磁力線環與電源線使用）。"""
    pts = [Vector(t2b(*p)) for p in pts_three]
    m = len(pts)
    bm = bmesh.new()
    rings = []
    up_hint = Vector((0.0, 0.0, 1.0))

    for i in range(m):
        if closed:
            tangent = (pts[(i + 1) % m] - pts[(i - 1) % m]).normalized()
        else:
            if i == 0:
                tangent = (pts[1] - pts[0]).normalized()
            elif i == m - 1:
                tangent = (pts[-1] - pts[-2]).normalized()
            else:
                tangent = (pts[i + 1] - pts[i - 1]).normalized()

        ref = up_hint if abs(tangent.dot(up_hint)) < 0.92 else Vector((1.0, 0.0, 0.0))
        n1 = tangent.cross(ref).normalized()
        n2 = tangent.cross(n1).normalized()

        ring = []
        for k in range(radial_segs):
            ang = (2.0 * math.pi * k) / radial_segs
            v = pts[i] + (n1 * math.cos(ang) + n2 * math.sin(ang)) * radius
            ring.append(bm.verts.new(v))
        rings.append(ring)

    seg_count = m if closed else (m - 1)
    for i in range(seg_count):
        r_a = rings[i]
        r_b = rings[(i + 1) % m]
        for k in range(radial_segs):
            k2 = (k + 1) % radial_segs
            bm.faces.new([r_a[k], r_a[k2], r_b[k2], r_b[k]])

    if not closed:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    cb.select_only(obj)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(obj, scale=0.5)
    obj.data.materials.append(mat)
    return obj


def build_phone_shell():
    """
    第 1 層：圓角鈦金屬邊框＋深色霧透玻璃背蓋智慧型手機外殼與內嵌鋰電池槽（原點位於機身中心）。
    尺寸：X 寬 1.92、Y 厚 0.09（-0.045..+0.045）、Z 深 0.94。
    電池艙內槽中心：(x=+0.08, y=+0.048, z=0.0)，內槽寬 0.88、深 0.38，供 Three.js 嵌入動態電量條 BatteryFill。
    """
    titanium_mat = cb.make_solid_material("PhoneTitanium", (0.58, 0.65, 0.72, 1.0), metallic=0.86, roughness=0.24)
    back_glass = cb.make_solid_material("PhoneBackGlass", (0.11, 0.17, 0.24, 1.0), metallic=0.35, roughness=0.16)
    well_dark = cb.make_solid_material("BatteryWellDark", (0.04, 0.08, 0.12, 1.0), metallic=0.20, roughness=0.48)
    silver_rim = cb.make_solid_material("BatteryRimSilver", (0.76, 0.84, 0.90, 1.0), metallic=0.88, roughness=0.22)
    lens_dark = cb.make_solid_material("CameraLensBlue", (0.05, 0.10, 0.18, 1.0), metallic=0.65, roughness=0.12)

    parts = []
    # 1. 外圈鈦金屬圓角邊框主體
    parts.append(make_rounded_slab("PhoneFrame", 0.0, 0.0, 1.92, 0.94, -0.045, 0.045, 0.15, titanium_mat, bevel_h=0.014, corner_segs=6))
    # 2. 上下深色玻璃嵌板
    parts.append(make_rounded_slab("PhoneGlassPanel", 0.0, 0.0, 1.83, 0.85, -0.047, 0.047, 0.12, back_glass, bevel_h=0.004, corner_segs=5))

    # 3. 頂面內嵌鋰電池艙金屬外框與深色底槽（中心 x=+0.08, z=0.0）
    parts.append(make_rounded_slab("BatteryFrame", 0.08, 0.0, 0.96, 0.44, 0.044, 0.058, 0.05, silver_rim, bevel_h=0.003, corner_segs=4))
    parts.append(make_rounded_slab("BatteryWell", 0.08, 0.0, 0.88, 0.36, 0.046, 0.059, 0.035, well_dark, bevel_h=0.002, corner_segs=4))
    # 電池右側 (+X) 正極凸頭
    parts.append(make_rounded_slab("BatteryCap", 0.585, 0.0, 0.045, 0.16, 0.045, 0.058, 0.012, silver_rim, bevel_h=0.002, corner_segs=3))

    # 4. 左側雙鏡頭模組島（x=-0.68, z=-0.20）
    parts.append(make_rounded_slab("CamIsland", -0.68, -0.19, 0.32, 0.36, 0.044, 0.056, 0.07, titanium_mat, bevel_h=0.003, corner_segs=4))
    for lz in (-0.28, -0.10):
        bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.068, depth=0.018, location=t2b(-0.68, 0.056, lz))
        ring = bpy.context.active_object
        cb.apply_transforms(ring, location=False)
        bpy.ops.object.shade_smooth()
        cb.box_uv_project(ring, scale=0.2)
        ring.data.materials.append(silver_rim)
        parts.append(ring)

        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.050, depth=0.020, location=t2b(-0.68, 0.057, lz))
        lens = bpy.context.active_object
        cb.apply_transforms(lens, location=False)
        cb.box_uv_project(lens, scale=0.2)
        lens.data.materials.append(lens_dark)
        parts.append(lens)

    # 5. 右端側面 (+X) 空置未插線之 USB-C 充電孔凹槽（呼應選項 A：無導線連接手機）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.958, 0.0, 0.0))
    port = bpy.context.active_object
    port.scale = s_t2b(0.018, 0.028, 0.14)
    cb.apply_transforms(port, location=False)
    cb.box_uv_project(port, scale=0.1)
    port.data.materials.append(well_dark)
    parts.append(port)

    phone = cb.join_objects(parts, "PhoneShell")
    set_origin_at(phone, 0.0, 0.0, 0.0)
    cb.bake_object_to_pbr(phone, "PhoneShell_Baked", tex_size=256, metallic=0.58, roughness=0.22, ao_strength=0.62)
    return phone


def build_coil_assembly(name, radii, wire_r, coil_y, shield_r, shield_y, lead_dir_x):
    """建立多匝平面紫銅感應線圈＋深灰鐵氧體隔磁／導磁圓片組合。"""
    copper_mat = cb.make_solid_material(name + "_Copper", (0.88, 0.50, 0.24, 1.0), metallic=0.90, roughness=0.22)
    ferrite_mat = cb.make_solid_material(name + "_Ferrite", (0.16, 0.19, 0.23, 1.0), metallic=0.38, roughness=0.46)
    pad_gold = cb.make_solid_material(name + "_SolderGold", (0.92, 0.76, 0.34, 1.0), metallic=0.88, roughness=0.24)

    parts = []
    # 1. 鐵氧體圓形導磁／背磁片
    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=shield_r, depth=0.026, location=t2b(0.0, shield_y, 0.0))
    shield = bpy.context.active_object
    cb.apply_transforms(shield, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(shield, scale=0.8)
    shield.data.materials.append(ferrite_mat)
    parts.append(shield)

    # 2. 多匝同心紫銅漆包線環
    for r in radii:
        bpy.ops.mesh.primitive_torus_add(
            major_segments=24,
            minor_segments=6,
            major_radius=r,
            minor_radius=wire_r,
            location=t2b(0.0, coil_y, 0.0),
        )
        turn = bpy.context.active_object
        cb.apply_transforms(turn, location=False)
        bpy.ops.object.shade_smooth()
        cb.box_uv_project(turn, scale=0.5)
        turn.data.materials.append(copper_mat)
        parts.append(turn)

    # 3. 兩條引出銅接腳與金色焊盤端子
    for dz in (-0.055, 0.055):
        lx0 = lead_dir_x * radii[0]
        lx1 = lead_dir_x * (shield_r - 0.04)
        mid_x = 0.5 * (lx0 + lx1)
        length = abs(lx1 - lx0)
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=wire_r * 0.78, depth=length, location=t2b(mid_x, coil_y, dz))
        lead = bpy.context.active_object
        lead.rotation_euler = (0.0, math.radians(90.0), 0.0)
        cb.apply_transforms(lead, location=False)
        cb.box_uv_project(lead, scale=0.3)
        lead.data.materials.append(copper_mat)
        parts.append(lead)

        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.032, depth=0.032, location=t2b(lx1, (coil_y + shield_y) * 0.5, dz))
        pad = bpy.context.active_object
        cb.apply_transforms(pad, location=False)
        cb.box_uv_project(pad, scale=0.2)
        pad.data.materials.append(pad_gold)
        parts.append(pad)

    coil_obj = cb.join_objects(parts, name)
    set_origin_at(coil_obj, 0.0, 0.0, 0.0)
    cb.bake_object_to_pbr(coil_obj, name + "_Baked", tex_size=256, metallic=0.72, roughness=0.28, ao_strength=0.66)
    return coil_obj


def build_flux_cage():
    """
    第 3 層：穿過上下兩線圈之間的 6 瓣軸對稱立體閉合磁力線束環（原點位於兩線圈正中央）。
    中心束穿過線圈內孔 r=0.14，外圍回流半徑 r=0.68，總高約 y: -0.44..+0.44。
    """
    flux_mat = cb.make_solid_material("FluxCyan", (0.45, 0.86, 1.00, 1.0), metallic=0.22, roughness=0.16)
    loops = []

    # 在單一子午面 (r, y) 定義平滑閉合磁力線截面輪廓（16 個取樣點）
    r_mid = 0.41
    r_half = 0.27
    y_half = 0.42
    n_pts = 16
    profile_ry = []
    for k in range(n_pts):
        th = (2.0 * math.pi * k) / n_pts
        # 超橢圓平滑閉合環：內側貼近 r=0.14 鉛直穿過雙線圈，外側 r=0.68 圓潤回流
        ct = math.cos(th)
        st = math.sin(th)
        rr = r_mid + r_half * (1.0 if ct >= 0 else -1.0) * (abs(ct) ** 0.78)
        yy = y_half * (1.0 if st >= 0 else -1.0) * (abs(st) ** 0.82)
        profile_ry.append((rr, yy))

    for idx in range(6):
        phi = (2.0 * math.pi * idx) / 6.0
        cp = math.cos(phi)
        sp = math.sin(phi)
        pts_3d = [(rr * cp, yy, rr * sp) for (rr, yy) in profile_ry]
        loops.append(make_tube_along_points(f"FluxLoop_{idx}", pts_3d, radius=0.0155, mat=flux_mat, radial_segs=5, closed=True))

    cage = cb.join_objects(loops, "FluxCage")
    set_origin_at(cage, 0.0, 0.0, 0.0)
    cb.bake_object_to_pbr(cage, "FluxCage_Baked", tex_size=128, metallic=0.20, roughness=0.16, ao_strength=0.35)
    return cage


def build_charger_pad():
    """
    第 5 層：圓盤形拉絲鋁合金無線充電底座＋霧黑防滑矽膠盤面＋外圍導光槽＋左側電源輸入插頭與導線。
    頂面盤面位於 y=0.0，底座厚 y: -0.11..0.0，外徑半徑 1.12。
    """
    alu_mat = cb.make_solid_material("PadAluminum", (0.68, 0.74, 0.80, 1.0), metallic=0.86, roughness=0.26)
    matte_pad = cb.make_solid_material("PadMatteSilicone", (0.09, 0.12, 0.16, 1.0), metallic=0.12, roughness=0.68)
    cross_mark = cb.make_solid_material("PadAlignCross", (0.46, 0.56, 0.64, 1.0), metallic=0.45, roughness=0.35)
    cord_dark = cb.make_solid_material("PowerCordDark", (0.12, 0.15, 0.19, 1.0), metallic=0.18, roughness=0.58)

    parts = []
    # 1. 斜收圓台拉絲鋁合金底座殼（y: -0.11 .. 0.0）
    bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=1.02, radius2=1.12, depth=0.11, location=t2b(0.0, -0.055, 0.0))
    body = bpy.context.active_object
    cb.apply_transforms(body, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(body, scale=1.2)
    body.data.materials.append(alu_mat)
    parts.append(body)

    # 2. 頂面外框高光金屬倒角環
    bpy.ops.mesh.primitive_torus_add(major_segments=40, minor_segments=8, major_radius=1.08, minor_radius=0.036, location=t2b(0.0, -0.015, 0.0))
    rim = bpy.context.active_object
    cb.apply_transforms(rim, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(rim, scale=1.0)
    rim.data.materials.append(alu_mat)
    parts.append(rim)

    # 3. 中央霧黑防滑矽膠充電盤面（y: -0.004 .. +0.008）
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=1.02, depth=0.014, location=t2b(0.0, 0.001, 0.0))
    top_mat_obj = bpy.context.active_object
    cb.apply_transforms(top_mat_obj, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(top_mat_obj, scale=1.0)
    top_mat_obj.data.materials.append(matte_pad)
    parts.append(top_mat_obj)

    # 4. 中央對齊十字標記（呼應「兩線圈系統對齊靠近」）
    for sx, sz in ((0.28, 0.032), (0.032, 0.28)):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, 0.007, 0.0))
        bar = bpy.context.active_object
        bar.scale = s_t2b(sx, 0.006, sz)
        cb.apply_transforms(bar, location=False)
        cb.box_uv_project(bar, scale=0.2)
        bar.data.materials.append(cross_mark)
        parts.append(bar)

    # 5. 左側 (-X) 外部電源插頭與彎曲輸入電源線（呼應原卷圖 5 充電盤左側接線）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(-1.16, -0.055, 0.0))
    plug = bpy.context.active_object
    plug.scale = s_t2b(0.18, 0.055, 0.11)
    cb.apply_transforms(plug, location=False)
    cb.add_bevel(plug, width=0.010, segments=1)
    cb.box_uv_project(plug, scale=0.2)
    plug.data.materials.append(cord_dark)
    parts.append(plug)

    cord_pts = [
        (-1.24, -0.055, 0.0),
        (-1.42, -0.062, 0.02),
        (-1.60, -0.075, 0.08),
        (-1.78, -0.082, 0.18),
        (-1.94, -0.085, 0.30),
    ]
    parts.append(make_tube_along_points("PowerCord", cord_pts, radius=0.022, mat=cord_dark, radial_segs=8, closed=False))

    pad_obj = cb.join_objects(parts, "ChargerPad")
    set_origin_at(pad_obj, 0.0, 0.0, 0.0)
    cb.bake_object_to_pbr(pad_obj, "ChargerPad_Baked", tex_size=256, metallic=0.42, roughness=0.36, ao_strength=0.64)
    return pad_obj


def build():
    cb.reset_scene(samples=16)

    root = bpy.data.objects.new("Exam114Q27Kit", None)
    bpy.context.collection.objects.link(root)
    root.location = (0.0, 0.0, 0.0)

    phone = build_phone_shell()
    rx_coil = build_coil_assembly(
        name="ReceiverCoil",
        radii=(0.18, 0.29, 0.40, 0.51),
        wire_r=0.023,
        coil_y=-0.010,
        shield_r=0.58,
        shield_y=0.021,
        lead_dir_x=1.0,
    )
    flux = build_flux_cage()
    tx_coil = build_coil_assembly(
        name="TransmitterCoil",
        radii=(0.18, 0.29, 0.40, 0.51, 0.62),
        wire_r=0.026,
        coil_y=0.012,
        shield_r=0.70,
        shield_y=-0.020,
        lead_dir_x=-1.0,
    )
    pad = build_charger_pad()

    for part in (phone, rx_coil, flux, tx_coil, pad):
        part.parent = root

    out_path = os.path.join(cb.REPO_ROOT, "assets", "models", "exam", "114-q27.glb")
    cb.export_glb(out_path, image_quality=76)


if __name__ == "__main__":
    build()
