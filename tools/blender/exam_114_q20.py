# -*- coding: utf-8 -*-
"""
exam_114_q20.py — 114 學測自然科第 20 題《比特幣融冰山》專用 3D PBR 模型無頭建模、Cycles CPU 烘焙與 GLB 壓縮匯出腳本。
產出：assets/models/exam/114-q20.glb（目標 <= 180 KB，Meshopt + WebP，0 個 .wasm）

執行方式：
  1. 直接由 Python 啟動（自動檢查 Windows 原生 Commit < 85%，並以低優先權無視窗呼叫 Blender 5.3 `-b -t 3`）：
     python tools/blender/exam_114_q20.py
  2. 由 Blender 5.3 無頭載入：
     "G:\\Claude\\tools\\blender-5.3\\blender.exe" -b -t 3 --factory-startup -P tools/blender/exam_114_q20.py

節點階層（匯出 Y-up 後精確對齊 Three.js 舞台座標）：
  - Exam114Q20Kit（根節點）
    - Taipei101    ：精密立體臺北 101 摩天大樓（裙樓底座＋八節倒梯形竹節帷幕＋塔尖，底面 y=0、頂尖 y=1.0 代表 508 m）
    - IcebergCube  ：晶面微切角＋內部冰晶裂紋烘焙正方體大冰山（基準邊長 1.0，底面中心位於原點 (0,0,0)，y: 0..1）
    - SeaPlatform  ：深海圓形展示基座與海平面同心刻度環（海平面位於 y=0，半徑 2.35，y: -0.16..0）
    - MiningRack   ：三聯立體比特幣 ASIC 礦機機櫃陣列（含雙風扇護網與散熱槽，中心位於原點）
    - UnitGate     ：立體熱功當量／卡路里單位轉換閥門底座（左右雙端子台）
      - GateArm    ：可繞樞軸 (-0.38, 0.06, 0) 旋轉開闔之紫銅導電閘刀臂（rotation.z=0 導通、>0 彈開斷路）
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

    out_glb = os.path.join(repo_root, "assets", "models", "exam", "114-q20.glb")
    with open(out_glb, "rb") as f:
        data = f.read()
    magic, ver, _, chunk_len, _ = struct.unpack_from("<IIIII", data, 0)
    if magic != 0x46546C67 or ver != 2:
        raise SystemExit("✗ 產出檔案不是有效的 glTF 2.0 GLB")
    gltf = json.loads(data[20 : 20 + chunk_len].decode("utf-8"))
    kb = len(data) / 1024.0
    if kb > 180.0:
        raise SystemExit(f"✗ 114-q20.glb 體積 {kb:.1f} KB 超過 180 KB 上限")
    nodes = [n.get("name", "") for n in gltf.get("nodes", []) if n.get("name")]
    exts = gltf.get("extensionsUsed", [])
    print(f"✓ 114-q20.glb 建置成功：{kb:.1f} KB（{len(data)} bytes，耗時 {time.time() - t0:.1f}s，節點：{', '.join(nodes)}，擴充：{', '.join(exts)}）")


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


def make_frustum_box(name, y0, y1, w0, w1, mat, chamfer=0.012):
    """在 Three.js 座標 y0..y1 建立四角切角之倒梯形／正梯形四稜台（供 101 裙樓與八節竹節使用）。"""
    bm = bmesh.new()
    rings = []
    for y, w in ((y0, w0), (y1, w1)):
        hw = w * 0.5
        c = min(chamfer, hw * 0.28)
        pts_xz = [
            (-hw + c, -hw), (hw - c, -hw),
            (hw, -hw + c), (hw, hw - c),
            (hw - c, hw), (-hw + c, hw),
            (-hw, hw - c), (-hw, -hw + c),
        ]
        ring = [bm.verts.new(t2b(px, y, pz)) for (px, pz) in pts_xz]
        rings.append(ring)

    n = len(rings[0])
    # 底蓋與頂蓋
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[1])
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([rings[0][i], rings[0][j], rings[1][j], rings[1][i]])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    cb.box_uv_project(obj, scale=0.35)
    obj.data.materials.append(mat)
    return obj


def build_taipei_101():
    """
    精密立體臺北 101 摩天大樓（底面 y=0.0，頂端避雷球頂 y=1.000 代表 508 m）。
    包含：斜收方形裙樓、四角傳統雲紋圓盤飾、八節倒梯形翡翠玻璃帷幕＋銀灰屋簷框、雙層觀景塔頂與通訊尖塔。
    """
    glass_main = cb.make_solid_material("T101_GlassTeal", (0.20, 0.52, 0.58, 1.0), metallic=0.55, roughness=0.18)
    glass_alt = cb.make_solid_material("T101_GlassLight", (0.28, 0.64, 0.69, 1.0), metallic=0.50, roughness=0.20)
    frame_silver = cb.make_solid_material("T101_FrameSilver", (0.64, 0.72, 0.76, 1.0), metallic=0.82, roughness=0.26)
    podium_mat = cb.make_solid_material("T101_Podium", (0.16, 0.36, 0.42, 1.0), metallic=0.42, roughness=0.32)
    gold_coin = cb.make_solid_material("T101_RuyiGold", (0.78, 0.66, 0.36, 1.0), metallic=0.85, roughness=0.28)

    parts = []
    # 1. 裙樓基座台階與斜收塔基（y: 0.000 .. 0.168）
    parts.append(make_frustum_box("PodiumStep", 0.0, 0.022, 0.245, 0.235, frame_silver, chamfer=0.015))
    parts.append(make_frustum_box("PodiumMain", 0.022, 0.168, 0.215, 0.162, podium_mat, chamfer=0.016))

    # 裙樓四面傳統古錢／如意圓形浮雕徽飾
    for ang in (0.0, 0.5 * math.pi, math.pi, 1.5 * math.pi):
        px = math.sin(ang) * 0.091
        pz = math.cos(ang) * 0.091
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.022, depth=0.012, location=t2b(px, 0.145, pz))
        med = bpy.context.active_object
        # 圓柱預設沿 Blender Z（即 Three Y），轉為朝外法向
        med.rotation_euler = (math.radians(90.0), 0.0, -ang)
        cb.apply_transforms(med, location=False)
        cb.box_uv_project(med, scale=0.2)
        med.data.materials.append(gold_coin)
        parts.append(med)

    # 2. 八節「節節高升」倒梯形玻璃帷幕塔身（y: 0.168 .. 0.816）
    y_base = 0.168
    seg_h = (0.816 - y_base) / 8.0
    for i in range(8):
        ya = y_base + i * seg_h
        yb = ya + seg_h * 0.90
        yc = ya + seg_h
        # 隨樓層微幅收斂，重現真實建築比例
        taper = 1.0 - i * 0.018
        w_bot = 0.128 * taper
        w_top = 0.162 * taper
        parts.append(make_frustum_box(f"BambooSeg_{i}", ya, yb, w_bot, w_top, glass_main if i % 2 == 0 else glass_alt, chamfer=0.014))
        parts.append(make_frustum_box(f"BambooRim_{i}", yb, yc, w_top * 1.02, w_top * 0.96, frame_silver, chamfer=0.014))

    # 3. 頂部觀景台縮塔與通訊尖塔（y: 0.816 .. 1.000）
    parts.append(make_frustum_box("SpireBase1", 0.816, 0.862, 0.092, 0.082, glass_alt, chamfer=0.010))
    parts.append(make_frustum_box("SpireBase2", 0.862, 0.896, 0.062, 0.052, frame_silver, chamfer=0.008))

    # 尖塔圓柱（y: 0.896 .. 0.990，Blender 圓柱預設軸向為 Z 即 Three.js Y）
    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=0.014, radius2=0.0045, depth=0.094, location=t2b(0.0, 0.943, 0.0))
    needle = bpy.context.active_object
    cb.apply_transforms(needle, location=False)
    cb.box_uv_project(needle, scale=0.2)
    needle.data.materials.append(frame_silver)
    parts.append(needle)

    # 頂端標定球（中心 y=0.993, 半徑 0.007 → 最高點精確 y=1.000）
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.007, location=t2b(0.0, 0.993, 0.0))
    tip = bpy.context.active_object
    cb.apply_transforms(tip, location=False)
    cb.box_uv_project(tip, scale=0.1)
    tip.data.materials.append(gold_coin)
    parts.append(tip)

    t101 = cb.join_objects(parts, "Taipei101")
    set_origin_at(t101, 0.0, 0.0, 0.0)
    cb.bake_object_to_pbr(t101, "Taipei101_Baked", tex_size=256, metallic=0.52, roughness=0.22, ao_strength=0.65)
    return t101


def make_ice_procedural_material():
    """建立含內部冰晶裂紋（Voronoi 邊界）與深度冷藍漸層的程序冰川材質供 Cycles 烘焙。"""
    mat = bpy.data.materials.new(name="GlacierIceProc")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.14
    bsdf.inputs["Metallic"].default_value = 0.05
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tex_coord.outputs["Object"], sep.inputs["Vector"])

    # 高度漸層（Blender Z 即 Three.js Y：0..1 由深冰藍過渡至冰白）
    ramp_h = nt.nodes.new("ShaderNodeValToRGB")
    ramp_h.color_ramp.elements[0].position = 0.0
    ramp_h.color_ramp.elements[0].color = (0.36, 0.72, 0.92, 1.0)
    ramp_h.color_ramp.elements[1].position = 0.92
    ramp_h.color_ramp.elements[1].color = (0.88, 0.97, 1.00, 1.0)
    nt.links.new(sep.outputs["Z"], ramp_h.inputs["Fac"])

    # 冰晶微裂紋網格
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.feature = "DISTANCE_TO_EDGE"
    vor.inputs["Scale"].default_value = 4.6
    nt.links.new(tex_coord.outputs["Object"], vor.inputs["Vector"])

    ramp_v = nt.nodes.new("ShaderNodeValToRGB")
    ramp_v.color_ramp.elements[0].position = 0.0
    ramp_v.color_ramp.elements[0].color = (0.96, 0.99, 1.00, 1.0)
    ramp_v.color_ramp.elements[1].position = 0.08
    ramp_v.color_ramp.elements[1].color = (0.62, 0.86, 0.97, 1.0)
    nt.links.new(vor.outputs["Distance"], ramp_v.inputs["Fac"])

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MIX"
    mix.inputs["Factor"].default_value = 0.35
    nt.links.new(ramp_h.outputs["Color"], mix.inputs["A"])
    nt.links.new(ramp_v.outputs["Color"], mix.inputs["B"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    return mat


def build_iceberg_cube():
    """
    基準邊長 1.0 之晶面微切角正方體大冰山（x: -0.5..0.5, y: 0.0..1.0, z: -0.5..0.5，原點位於底面中心 (0,0,0)）。
    """
    ice_mat = make_ice_procedural_material()
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, 0.5, 0.0))
    cube = bpy.context.active_object
    cube.name = "IcebergCube"
    cb.apply_transforms(cube, location=True, rotation=True, scale=True)

    # 兩段微切角讓冰山稜線捕捉真實攝影棚高光，同時保持嚴格 1×1×1 正方體量感
    mod = cube.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = 0.032
    mod.segments = 2
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(30.0)
    cb.select_only(cube)
    bpy.ops.object.modifier_apply(modifier=mod.name)

    # 對頂點做極輕微晶面切角擾動（只動內部細分，保持外包尺寸 ≈ 1.0）
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(cube, scale=1.0)
    cube.data.materials.append(ice_mat)
    set_origin_at(cube, 0.0, 0.0, 0.0)
    cb.bake_object_to_pbr(cube, "IcebergCube_Baked", tex_size=256, metallic=0.06, roughness=0.14, ao_strength=0.45)
    return cube


def make_sea_procedural_material():
    """建立深海波紋漸層程序材質。"""
    mat = bpy.data.materials.new(name="DeepSeaProc")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.22
    bsdf.inputs["Metallic"].default_value = 0.25
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 9.5
    noise.inputs["Detail"].default_value = 5.0
    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.04, 0.16, 0.26, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.10, 0.34, 0.48, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def build_sea_platform():
    """
    深海圓形展示基座與海平面同心刻度環（頂面海平面 y=0.0，半徑 2.35）。
    """
    sea_mat = make_sea_procedural_material()
    rim_mat = cb.make_solid_material("SeaRimTitanium", (0.18, 0.26, 0.33, 1.0), metallic=0.72, roughness=0.34)
    ring_mat = cb.make_solid_material("SeaScaleCyan", (0.34, 0.78, 0.88, 1.0), metallic=0.45, roughness=0.25)

    parts = []
    # 主海面圓盤（y: -0.14 .. 0.0）
    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=2.22, depth=0.14, location=t2b(0.0, -0.07, 0.0))
    sea = bpy.context.active_object
    cb.apply_transforms(sea, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(sea, scale=2.0)
    sea.data.materials.append(sea_mat)
    parts.append(sea)

    # 外圈金屬斜角底座環（y: -0.16 .. -0.005）
    bpy.ops.mesh.primitive_torus_add(major_segments=36, minor_segments=8, major_radius=2.26, minor_radius=0.09, location=t2b(0.0, -0.08, 0.0))
    rim = bpy.context.active_object
    rim.scale = s_t2b(1.0, 0.85, 1.0)
    cb.apply_transforms(rim, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(rim, scale=1.5)
    rim.data.materials.append(rim_mat)
    parts.append(rim)

    # 海面兩道同心比例刻度細環（供旋轉時參照空間距離）
    for rad in (0.95, 1.75):
        bpy.ops.mesh.primitive_torus_add(major_segments=36, minor_segments=6, major_radius=rad, minor_radius=0.012, location=t2b(0.0, 0.002, 0.0))
        rg = bpy.context.active_object
        cb.apply_transforms(rg, location=False)
        bpy.ops.object.shade_smooth()
        cb.box_uv_project(rg, scale=1.0)
        rg.data.materials.append(ring_mat)
        parts.append(rg)

    plat = cb.join_objects(parts, "SeaPlatform")
    set_origin_at(plat, 0.0, 0.0, 0.0)
    cb.bake_object_to_pbr(plat, "SeaPlatform_Baked", tex_size=256, metallic=0.35, roughness=0.26, ao_strength=0.60)
    return plat


def build_mining_rack():
    """
    三聯立體比特幣 ASIC 礦機伺服器機櫃陣列（中心位於 (0,0,0)，寬 ~1.62，高 ~0.46，深 ~0.52）。
    """
    chassis_mat = cb.make_solid_material("AsicChassis", (0.14, 0.19, 0.25, 1.0), metallic=0.72, roughness=0.36)
    fan_ring_mat = cb.make_solid_material("AsicFanSilver", (0.58, 0.66, 0.74, 1.0), metallic=0.84, roughness=0.26)
    fan_dark_mat = cb.make_solid_material("AsicIntakeDark", (0.06, 0.08, 0.11, 1.0), metallic=0.30, roughness=0.65)
    bus_copper = cb.make_solid_material("AsicBusCopper", (0.86, 0.52, 0.24, 1.0), metallic=0.88, roughness=0.25)

    parts = []
    for idx, cx in enumerate((-0.54, 0.0, 0.54)):
        # 機箱主體
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(cx, 0.0, 0.0))
        box = bpy.context.active_object
        box.scale = s_t2b(0.44, 0.38, 0.48)
        cb.apply_transforms(box, location=False)
        cb.add_bevel(box, width=0.018, segments=1)
        cb.box_uv_project(box, scale=0.4)
        box.data.materials.append(chassis_mat)
        parts.append(box)

        # 正面 (+Z) 上下雙散熱風扇進氣口（Three.js +Z 對應 Blender -Y）
        for fy in (-0.085, 0.085):
            bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.072, depth=0.024, location=t2b(cx - 0.04, fy, 0.245))
            intake = bpy.context.active_object
            intake.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            cb.apply_transforms(intake, location=False)
            cb.box_uv_project(intake, scale=0.2)
            intake.data.materials.append(fan_dark_mat)
            parts.append(intake)

            bpy.ops.mesh.primitive_torus_add(major_segments=14, minor_segments=6, major_radius=0.074, minor_radius=0.012, location=t2b(cx - 0.04, fy, 0.252))
            ring = bpy.context.active_object
            ring.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            cb.apply_transforms(ring, location=False)
            bpy.ops.object.shade_smooth()
            cb.box_uv_project(ring, scale=0.2)
            ring.data.materials.append(fan_ring_mat)
            parts.append(ring)

        # 頂部銅製電源匯流排端子
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(cx, 0.21, -0.06))
        bus = bpy.context.active_object
        bus.scale = s_t2b(0.28, 0.045, 0.09)
        cb.apply_transforms(bus, location=False)
        cb.add_bevel(bus, width=0.008, segments=1)
        cb.box_uv_project(bus, scale=0.2)
        bus.data.materials.append(bus_copper)
        parts.append(bus)

    # 橫向連接電源母線管
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.022, depth=1.36, location=t2b(0.0, 0.22, -0.06))
    bar = bpy.context.active_object
    bar.rotation_euler = (0.0, math.radians(90.0), 0.0)
    cb.apply_transforms(bar, location=False)
    cb.box_uv_project(bar, scale=0.3)
    bar.data.materials.append(bus_copper)
    parts.append(bar)

    rack = cb.join_objects(parts, "MiningRack")
    set_origin_at(rack, 0.0, 0.0, 0.0)
    cb.bake_object_to_pbr(rack, "MiningRack_Baked", tex_size=256, metallic=0.68, roughness=0.34, ao_strength=0.68)
    return rack


def build_unit_gate():
    """
    立體熱功當量／卡路里單位轉換閥門底座（UnitGate）與可繞左樞軸旋轉之導電閘刀臂（GateArm）。
    """
    base_slate = cb.make_solid_material("GateBaseSlate", (0.13, 0.20, 0.26, 1.0), metallic=0.55, roughness=0.40)
    post_brass = cb.make_solid_material("GatePostBrass", (0.84, 0.68, 0.30, 1.0), metallic=0.86, roughness=0.26)
    arm_copper = cb.make_solid_material("GateArmCopper", (0.88, 0.54, 0.26, 1.0), metallic=0.88, roughness=0.24)
    handle_dark = cb.make_solid_material("GateHandleInsul", (0.20, 0.24, 0.28, 1.0), metallic=0.20, roughness=0.62)

    base_parts = []
    # 絕緣底板（y: -0.11 .. -0.01）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, -0.06, 0.0))
    plate = bpy.context.active_object
    plate.scale = s_t2b(1.32, 0.10, 0.46)
    cb.apply_transforms(plate, location=False)
    cb.add_bevel(plate, width=0.018, segments=2)
    cb.box_uv_project(plate, scale=0.4)
    plate.data.materials.append(base_slate)
    base_parts.append(plate)

    # 左側樞軸端子台 (-0.38) 與右側夾口端子台 (+0.38)
    for px in (-0.38, 0.38):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(px, 0.035, 0.0))
        post = bpy.context.active_object
        post.scale = s_t2b(0.14, 0.11, 0.18)
        cb.apply_transforms(post, location=False)
        cb.add_bevel(post, width=0.010, segments=2)
        cb.box_uv_project(post, scale=0.25)
        post.data.materials.append(post_brass)
        base_parts.append(post)

        # 兩端接線螺帽柱
        bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.042, depth=0.08, location=t2b(px * 1.38, 0.02, 0.0))
        lug = bpy.context.active_object
        cb.apply_transforms(lug, location=False)
        cb.box_uv_project(lug, scale=0.2)
        lug.data.materials.append(post_brass)
        base_parts.append(lug)

    gate_base = cb.join_objects(base_parts, "UnitGate")
    set_origin_at(gate_base, 0.0, 0.0, 0.0)
    cb.bake_object_to_pbr(gate_base, "UnitGate_Baked", tex_size=128, metallic=0.62, roughness=0.34, ao_strength=0.62)

    # 可旋轉導電閘刀臂 GateArm（樞軸位於 Three.js (-0.38, 0.06, 0.0)）
    arm_parts = []
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, 0.06, 0.0))
    blade = bpy.context.active_object
    blade.scale = s_t2b(0.78, 0.055, 0.075)
    cb.apply_transforms(blade, location=False)
    cb.add_bevel(blade, width=0.008, segments=1)
    cb.box_uv_project(blade, scale=0.3)
    blade.data.materials.append(arm_copper)
    arm_parts.append(blade)

    # 右端絕緣握柄頭
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.046, depth=0.14, location=t2b(0.44, 0.06, 0.0))
    grip = bpy.context.active_object
    grip.rotation_euler = (0.0, math.radians(90.0), 0.0)
    cb.apply_transforms(grip, location=False)
    cb.box_uv_project(grip, scale=0.2)
    grip.data.materials.append(handle_dark)
    arm_parts.append(grip)

    gate_arm = cb.join_objects(arm_parts, "GateArm")
    set_origin_at(gate_arm, -0.38, 0.06, 0.0)
    cb.bake_object_to_pbr(gate_arm, "GateArm_Baked", tex_size=128, metallic=0.78, roughness=0.28, ao_strength=0.55)
    gate_arm.parent = gate_base
    return gate_base


def build():
    cb.reset_scene(samples=16)

    root = bpy.data.objects.new("Exam114Q20Kit", None)
    bpy.context.collection.objects.link(root)
    root.location = (0.0, 0.0, 0.0)

    t101 = build_taipei_101()
    ice = build_iceberg_cube()
    sea = build_sea_platform()
    rack = build_mining_rack()
    gate = build_unit_gate()

    for part in (t101, ice, sea, rack, gate):
        part.parent = root

    out_path = os.path.join(cb.REPO_ROOT, "assets", "models", "exam", "114-q20.glb")
    cb.export_glb(out_path, image_quality=80)


if __name__ == "__main__":
    build()
