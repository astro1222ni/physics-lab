# -*- coding: utf-8 -*-
"""
exam_114_q22.py — 114 學測自然科第 22 題《飛到火星的平均速率》專用 3D PBR 模型無頭建模、Cycles CPU 烘焙與 GLB 壓縮匯出腳本。
產出：assets/models/exam/114-q22.glb（目標 <= 180 KB，Meshopt + WebP，0 個 .wasm）

執行方式：
  1. 直接由 Python 啟動（自動檢查 Windows 原生 Commit < 85%，並以低優先權無視窗呼叫 Blender 5.3 `-b -t 3`）：
     python tools/blender/exam_114_q22.py
  2. 由 Blender 5.3 無頭載入：
     "G:\\Claude\\tools\\blender-5.3\\blender.exe" -b -t 3 --factory-startup -P tools/blender/exam_114_q22.py

節點階層（匯出 Y-up 後精確對齊 Three.js 舞台座標，五個構件均保留明確節點名稱）：
  - Exam114Q22Kit（根節點）
    - EarthGlobe  ：立體海洋大陸地球與表面深空監控碟形接收天線（半徑 ~0.34，原點位於球心）
    - MarsGlobe   ：橘紅氧化鐵峽谷起伏與南北白色極冠立體火星球體（半徑 ~0.24，原點位於球心）
    - MarsProbe   ：金箔隔熱六角主艙體＋雙翼深藍太陽能電池板＋朝後高增益碟形天線之火星探測太空船（船頭朝向 +X）
    - SignalBeam  ：地球與火星間筆直青色光速電磁波導軌與等距波前脈衝環（沿 X 軸單位長度 -0.5..+0.5，供動態縮放）
    - SpeedScale  ：立體數量級比較對數尺底座（刻度 10^2..10^9 m/s，含左側 10^3 m/s 黃銅步槍子彈與右側 3×10^8 m/s 光速燈塔信標）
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

    out_glb = os.path.join(repo_root, "assets", "models", "exam", "114-q22.glb")
    with open(out_glb, "rb") as f:
        data = f.read()
    magic, ver, _, chunk_len, _ = struct.unpack_from("<IIIII", data, 0)
    if magic != 0x46546C67 or ver != 2:
        raise SystemExit("✗ 產出檔案不是有效的 glTF 2.0 GLB")
    gltf = json.loads(data[20 : 20 + chunk_len].decode("utf-8"))
    kb = len(data) / 1024.0
    if kb > 180.0:
        raise SystemExit(f"✗ 114-q22.glb 體積 {kb:.1f} KB 超過 180 KB 上限")
    nodes = [n.get("name", "") for n in gltf.get("nodes", []) if n.get("name")]
    required = {"EarthGlobe", "MarsGlobe", "MarsProbe", "SignalBeam", "SpeedScale"}
    missing = sorted(required - set(nodes))
    if missing:
        raise SystemExit(f"✗ 114-q22.glb 缺少必要命名節點：{missing}（現有節點：{nodes}）")
    exts = gltf.get("extensionsUsed", [])
    print(f"✓ 114-q22.glb 建置成功：{kb:.1f} KB（{len(data)} bytes，耗時 {time.time() - t0:.1f}s，節點：{', '.join(nodes)}，擴充：{', '.join(exts)}）")


if "bpy" not in sys.modules:
    try:
        import bpy  # type: ignore
    except ImportError:
        if __name__ == "__main__":
            _check_commit_and_run_blender()
            sys.exit(0)
        raise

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


def make_earth_procedural_mat():
    """建立含深藍海洋、翠綠大陸塊與極地薄冰的程序材質供 Cycles 烘焙。"""
    mat = bpy.data.materials.new(name="EarthProc")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.28
    bsdf.inputs["Metallic"].default_value = 0.08
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 2.6
    noise.inputs["Detail"].default_value = 5.5
    noise.inputs["Roughness"].default_value = 0.58
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    ramp_land = nt.nodes.new("ShaderNodeValToRGB")
    ramp_land.color_ramp.elements[0].position = 0.46
    ramp_land.color_ramp.elements[0].color = (0.05, 0.26, 0.54, 1.0)
    el_coast = ramp_land.color_ramp.elements.new(0.50)
    el_coast.color = (0.14, 0.52, 0.68, 1.0)
    ramp_land.color_ramp.elements[1].position = 0.56
    ramp_land.color_ramp.elements[1].color = (0.22, 0.60, 0.36, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp_land.inputs["Fac"])

    # 南北極冰帽混合（依 |Z|）
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    polar = nt.nodes.new("ShaderNodeValToRGB")
    polar.color_ramp.elements[0].position = 0.08
    polar.color_ramp.elements[0].color = (1.0, 1.0, 1.0, 1.0)
    el_mid = polar.color_ramp.elements.new(0.18)
    el_mid.color = (0.0, 0.0, 0.0, 1.0)
    el_mid2 = polar.color_ramp.elements.new(0.82)
    el_mid2.color = (0.0, 0.0, 0.0, 1.0)
    polar.color_ramp.elements[-1].position = 0.92
    polar.color_ramp.elements[-1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(sep.outputs["Z"], polar.inputs["Fac"])

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    nt.links.new(polar.outputs["Color"], mix.inputs["Factor"])
    nt.links.new(ramp_land.outputs["Color"], mix.inputs["A"])
    mix.inputs["B"].default_value = (0.90, 0.96, 1.00, 1.0)
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    return mat


def build_earth_globe():
    """1. EarthGlobe：立體海洋大陸地球與赤道傾角環＋深空監控碟形接收天線（半徑 ~0.34）。"""
    earth_mat = make_earth_procedural_mat()
    dish_mat = cb.make_solid_material("DishWhite", (0.86, 0.91, 0.95, 1.0), metallic=0.65, roughness=0.26)
    ring_mat = cb.make_solid_material("EarthOrbitRing", (0.38, 0.80, 0.88, 1.0), metallic=0.55, roughness=0.28)

    parts = []
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=0.34, location=t2b(0.0, 0.0, 0.0))
    sph = bpy.context.active_object
    cb.apply_transforms(sph, location=False)
    bpy.ops.object.shade_smooth()
    sph.data.materials.append(earth_mat)
    parts.append(sph)

    # 23.5 度傾角薄赤道座標環
    bpy.ops.mesh.primitive_torus_add(major_segments=28, minor_segments=6, major_radius=0.41, minor_radius=0.009, location=t2b(0.0, 0.0, 0.0))
    eq_ring = bpy.context.active_object
    eq_ring.rotation_euler = (math.radians(18.0), math.radians(12.0), 0.0)
    cb.apply_transforms(eq_ring, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(eq_ring, scale=0.5)
    eq_ring.data.materials.append(ring_mat)
    parts.append(eq_ring)

    # 地表朝向 +X（火星方向）之深空監控站拋物面碟形天線與饋源針
    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=0.075, radius2=0.015, depth=0.045, location=t2b(0.355, 0.11, 0.06))
    dish = bpy.context.active_object
    dish.rotation_euler = (0.0, math.radians(-72.0), 0.0)
    cb.apply_transforms(dish, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(dish, scale=0.2)
    dish.data.materials.append(dish_mat)
    parts.append(dish)

    earth = cb.join_objects(parts, "EarthGlobe")
    earth.name = "EarthGlobe"
    earth.data.name = "EarthGlobe_Mesh"
    set_origin_at(earth, 0.0, 0.0, 0.0)
    cb.bake_object_to_pbr(earth, "EarthGlobe_Baked", tex_size=256, metallic=0.14, roughness=0.30, ao_strength=0.45)
    earth.name = "EarthGlobe"
    return earth


def make_mars_procedural_mat():
    """建立含橘紅氧化鐵平原、深褐玄武岩峽谷（水手號峽谷風）與南北極白色冰冠的程序火星材質。"""
    mat = bpy.data.materials.new(name="MarsProc")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.56
    bsdf.inputs["Metallic"].default_value = 0.06
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 3.4
    noise.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.30
    ramp.color_ramp.elements[0].color = (0.34, 0.11, 0.06, 1.0)
    el_mid = ramp.color_ramp.elements.new(0.55)
    el_mid.color = (0.78, 0.32, 0.16, 1.0)
    ramp.color_ramp.elements[-1].position = 0.82
    ramp.color_ramp.elements[-1].color = (0.94, 0.56, 0.34, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    polar = nt.nodes.new("ShaderNodeValToRGB")
    polar.color_ramp.elements[0].position = 0.07
    polar.color_ramp.elements[0].color = (1.0, 1.0, 1.0, 1.0)
    el_p1 = polar.color_ramp.elements.new(0.15)
    el_p1.color = (0.0, 0.0, 0.0, 1.0)
    el_p2 = polar.color_ramp.elements.new(0.85)
    el_p2.color = (0.0, 0.0, 0.0, 1.0)
    polar.color_ramp.elements[-1].position = 0.93
    polar.color_ramp.elements[-1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(sep.outputs["Z"], polar.inputs["Fac"])

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    nt.links.new(polar.outputs["Color"], mix.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix.inputs["A"])
    mix.inputs["B"].default_value = (0.96, 0.95, 0.93, 1.0)
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    return mat


def build_mars_globe():
    """2. MarsGlobe：橘紅鏽色立體火星球體、火山隆起與白色極冠（半徑 ~0.25）。"""
    mars_mat = make_mars_procedural_mat()
    parts = []
    bpy.ops.mesh.primitive_uv_sphere_add(segments=26, ring_count=14, radius=0.25, location=t2b(0.0, 0.0, 0.0))
    sph = bpy.context.active_object
    cb.apply_transforms(sph, location=False)
    bpy.ops.object.shade_smooth()
    sph.data.materials.append(mars_mat)
    parts.append(sph)

    # 奧林帕斯山微隆起火口環特徵
    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=0.065, radius2=0.022, depth=0.028, location=t2b(-0.18, 0.09, 0.14))
    volc = bpy.context.active_object
    volc.rotation_euler = (math.radians(-30.0), math.radians(-50.0), 0.0)
    cb.apply_transforms(volc, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(volc, scale=0.2)
    volc.data.materials.append(mars_mat)
    parts.append(volc)

    mars = cb.join_objects(parts, "MarsGlobe")
    mars.name = "MarsGlobe"
    mars.data.name = "MarsGlobe_Mesh"
    set_origin_at(mars, 0.0, 0.0, 0.0)
    cb.bake_object_to_pbr(mars, "MarsGlobe_Baked", tex_size=256, metallic=0.08, roughness=0.52, ao_strength=0.50)
    mars.name = "MarsGlobe"
    return mars


def build_mars_probe():
    """
    3. MarsProbe：火星探測太空船（嚴格將船頭導航錐朝向 Three.js +X 飛行切線正方向！）。
    包含：六角金箔隔熱（MLI）主艙體、船頭 +X 探測整流罩、船尾 -X 離子推進噴嘴＋回望地球碟形高增益天線、南北雙翼深藍太陽能陣列（沿 ±Z 展開）。
    """
    gold_foil = cb.make_solid_material("ProbeGoldMLI", (0.92, 0.72, 0.24, 1.0), metallic=0.88, roughness=0.24)
    solar_blue = cb.make_solid_material("ProbeSolarBlue", (0.10, 0.30, 0.68, 1.0), metallic=0.62, roughness=0.20)
    strut_silver = cb.make_solid_material("ProbeStrutSilver", (0.76, 0.82, 0.88, 1.0), metallic=0.86, roughness=0.26)
    nozzle_dark = cb.make_solid_material("ProbeNozzleDark", (0.16, 0.20, 0.25, 1.0), metallic=0.75, roughness=0.35)

    parts = []
    # 六角主艙體（沿 X 軸長 0.28，半徑 0.11）
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.115, depth=0.26, location=t2b(0.0, 0.0, 0.0))
    bus = bpy.context.active_object
    bus.rotation_euler = (0.0, math.radians(90.0), 0.0)
    cb.apply_transforms(bus, location=False)
    cb.add_bevel(bus, width=0.010, segments=1)
    cb.box_uv_project(bus, scale=0.3)
    bus.data.materials.append(gold_foil)
    parts.append(bus)

    # 船頭 (+X) 火星進入探測器整流前錐（朝向 +X！）
    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=0.105, radius2=0.018, depth=0.13, location=t2b(0.19, 0.0, 0.0))
    nose = bpy.context.active_object
    nose.rotation_euler = (0.0, math.radians(90.0), 0.0)
    cb.apply_transforms(nose, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(nose, scale=0.2)
    nose.data.materials.append(strut_silver)
    parts.append(nose)

    # 船尾 (-X) 主推進噴嘴
    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=0.072, radius2=0.036, depth=0.09, location=t2b(-0.165, 0.0, 0.0))
    noz = bpy.context.active_object
    noz.rotation_euler = (0.0, math.radians(90.0), 0.0)
    cb.apply_transforms(noz, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(noz, scale=0.2)
    noz.data.materials.append(nozzle_dark)
    parts.append(noz)

    # 背部偏後朝 -X（回望地球發送監測電磁波！）之高增益拋物面碟形天線
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.11, radius2=0.016, depth=0.055, location=t2b(-0.06, 0.145, 0.0))
    hga = bpy.context.active_object
    hga.rotation_euler = (0.0, math.radians(78.0), 0.0)
    cb.apply_transforms(hga, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(hga, scale=0.2)
    hga.data.materials.append(strut_silver)
    parts.append(hga)

    # 雙翼太陽能板橫樑與電池翼（沿 Three.js ±Z 軸對稱展開）
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.014, depth=0.96, location=t2b(-0.01, 0.0, 0.0))
    boom = bpy.context.active_object
    boom.rotation_euler = (math.radians(90.0), 0.0, 0.0)
    cb.apply_transforms(boom, location=False)
    cb.box_uv_project(boom, scale=0.3)
    boom.data.materials.append(strut_silver)
    parts.append(boom)

    for sgn in (-1.0, 1.0):
        for seg_z in (0.24, 0.42):
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(-0.01, 0.0, sgn * seg_z))
            panel = bpy.context.active_object
            panel.scale = s_t2b(0.16, 0.014, 0.155)
            cb.apply_transforms(panel, location=False)
            cb.add_bevel(panel, width=0.004, segments=1)
            cb.box_uv_project(panel, scale=0.25)
            panel.data.materials.append(solar_blue)
            parts.append(panel)

    probe = cb.join_objects(parts, "MarsProbe")
    probe.name = "MarsProbe"
    probe.data.name = "MarsProbe_Mesh"
    set_origin_at(probe, 0.0, 0.0, 0.0)
    cb.bake_object_to_pbr(probe, "MarsProbe_Baked", tex_size=256, metallic=0.72, roughness=0.25, ao_strength=0.58)
    probe.name = "MarsProbe"
    return probe


def build_signal_beam():
    """
    4. SignalBeam：地球與火星間筆直青色光速電磁波導軌與等距波前脈衝環（沿 X 軸基準長度 1.0：x = -0.5..+0.5）。
    """
    beam_cyan = cb.make_solid_material("SignalBeamCyan", (0.36, 0.90, 0.96, 1.0), metallic=0.28, roughness=0.16)
    pulse_bright = cb.make_solid_material("SignalPulseBright", (0.76, 0.98, 1.00, 1.0), metallic=0.20, roughness=0.14)

    parts = []
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.014, depth=1.0, location=t2b(0.0, 0.0, 0.0))
    core = bpy.context.active_object
    core.rotation_euler = (0.0, math.radians(90.0), 0.0)
    cb.apply_transforms(core, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(core, scale=0.4)
    core.data.materials.append(beam_cyan)
    parts.append(core)

    # 沿 X 軸配置 5 道電磁波波前圓環與右端指向箭頭錐
    for px in (-0.36, -0.18, 0.0, 0.18, 0.36):
        bpy.ops.mesh.primitive_torus_add(major_segments=16, minor_segments=6, major_radius=0.052, minor_radius=0.009, location=t2b(px, 0.0, 0.0))
        ring = bpy.context.active_object
        ring.rotation_euler = (0.0, math.radians(90.0), 0.0)
        cb.apply_transforms(ring, location=False)
        bpy.ops.object.shade_smooth()
        cb.box_uv_project(ring, scale=0.2)
        ring.data.materials.append(pulse_bright)
        parts.append(ring)

    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.042, radius2=0.004, depth=0.09, location=t2b(0.47, 0.0, 0.0))
    tip = bpy.context.active_object
    tip.rotation_euler = (0.0, math.radians(90.0), 0.0)
    cb.apply_transforms(tip, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(tip, scale=0.2)
    tip.data.materials.append(pulse_bright)
    parts.append(tip)

    beam = cb.join_objects(parts, "SignalBeam")
    beam.name = "SignalBeam"
    beam.data.name = "SignalBeam_Mesh"
    set_origin_at(beam, 0.0, 0.0, 0.0)
    cb.bake_object_to_pbr(beam, "SignalBeam_Baked", tex_size=128, metallic=0.25, roughness=0.18, ao_strength=0.35)
    beam.name = "SignalBeam"
    return beam


def build_speed_scale():
    """
    5. SpeedScale：立體宇宙速率數量級對數尺底座（總長沿 X 軸 2.80：x = -1.40..+1.40 對應 10^2..10^9 m/s，每數量級間距 0.40）。
      - e = 2..9 刻度位置 x = -1.40 + (e - 2) * 0.40：
        * 10^3 m/s（步槍子彈）：x = -1.00（嵌入立體黃銅步槍子彈模型）
        * 10^4 m/s（正解 C 探測船標記座）：x = -0.60（嵌入翠綠高亮標記台座）
        * 3×10^8 m/s（log10 ≈ 8.477 光速信標）：x = +1.19（嵌入冰青立體光速燈塔棱柱）
    """
    rail_slate = cb.make_solid_material("ScaleSlate", (0.11, 0.18, 0.25, 1.0), metallic=0.65, roughness=0.36)
    tick_silver = cb.make_solid_material("ScaleTickSilver", (0.72, 0.80, 0.88, 1.0), metallic=0.80, roughness=0.28)
    brass_bullet = cb.make_solid_material("BulletBrass", (0.88, 0.68, 0.26, 1.0), metallic=0.88, roughness=0.24)
    copper_tip = cb.make_solid_material("BulletCopper", (0.86, 0.46, 0.22, 1.0), metallic=0.86, roughness=0.24)
    c_target_green = cb.make_solid_material("TargetC_Green", (0.28, 0.84, 0.58, 1.0), metallic=0.45, roughness=0.26)
    light_beacon = cb.make_solid_material("LightBeaconCyan", (0.44, 0.92, 0.98, 1.0), metallic=0.35, roughness=0.18)

    parts = []
    # 主刻度導軌基座（寬 3.04，高 0.08，深 0.36，中心 y=0）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, -0.02, 0.0))
    rail = bpy.context.active_object
    rail.scale = s_t2b(3.04, 0.075, 0.34)
    cb.apply_transforms(rail, location=False)
    cb.add_bevel(rail, width=0.014, segments=1)
    cb.box_uv_project(rail, scale=0.6)
    rail.data.materials.append(rail_slate)
    parts.append(rail)

    # 8 道整數次方刻度凸脊（10^2 .. 10^9，間距 0.40）
    for e in range(2, 10):
        tx = -1.40 + (e - 2) * 0.40
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(tx, 0.028, 0.0))
        tk = bpy.context.active_object
        tk.scale = s_t2b(0.022, 0.024, 0.28 if e in (3, 4, 6, 8) else 0.18)
        cb.apply_transforms(tk, location=False)
        cb.box_uv_project(tk, scale=0.15)
        tk.data.materials.append(c_target_green if e == 4 else tick_silver)
        parts.append(tk)

    # 10^3 m/s（x = -1.00）：立體黃銅步槍子彈模型（朝向 +X）
    bx_bullet = -1.00
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.032, depth=0.11, location=t2b(bx_bullet - 0.03, 0.10, -0.06))
    casing = bpy.context.active_object
    casing.rotation_euler = (0.0, math.radians(90.0), 0.0)
    cb.apply_transforms(casing, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(casing, scale=0.15)
    casing.data.materials.append(brass_bullet)
    parts.append(casing)

    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.031, radius2=0.004, depth=0.075, location=t2b(bx_bullet + 0.062, 0.10, -0.06))
    ogive = bpy.context.active_object
    ogive.rotation_euler = (0.0, math.radians(90.0), 0.0)
    cb.apply_transforms(ogive, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(ogive, scale=0.15)
    ogive.data.materials.append(copper_tip)
    parts.append(ogive)

    # 10^4 m/s（x = -0.60）：正解 C 探測船數量級專屬翠綠拱門標記座
    bpy.ops.mesh.primitive_torus_add(major_segments=16, minor_segments=6, major_radius=0.085, minor_radius=0.012, location=t2b(-0.60, 0.04, 0.0))
    pad_c = bpy.context.active_object
    cb.apply_transforms(pad_c, location=False)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(pad_c, scale=0.2)
    pad_c.data.materials.append(c_target_green)
    parts.append(pad_c)

    # 3×10^8 m/s（x = -1.40 + 6.477 * 0.40 = +1.191）：立體光速燈塔八角信標塔
    lx = 1.191
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.055, radius2=0.026, depth=0.18, location=t2b(lx, 0.11, -0.05))
    tower = bpy.context.active_object
    cb.apply_transforms(tower, location=False)
    cb.box_uv_project(tower, scale=0.2)
    tower.data.materials.append(light_beacon)
    parts.append(tower)

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.042, location=t2b(lx, 0.22, -0.05))
    lamp = bpy.context.active_object
    cb.apply_transforms(lamp, location=False)
    cb.box_uv_project(lamp, scale=0.15)
    lamp.data.materials.append(light_beacon)
    parts.append(lamp)

    scale_obj = cb.join_objects(parts, "SpeedScale")
    scale_obj.name = "SpeedScale"
    scale_obj.data.name = "SpeedScale_Mesh"
    set_origin_at(scale_obj, 0.0, 0.0, 0.0)
    cb.bake_object_to_pbr(scale_obj, "SpeedScale_Baked", tex_size=256, metallic=0.60, roughness=0.30, ao_strength=0.60)
    scale_obj.name = "SpeedScale"
    return scale_obj


def build():
    cb.reset_scene(samples=16)

    root = bpy.data.objects.new("Exam114Q22Kit", None)
    bpy.context.collection.objects.link(root)
    root.location = (0.0, 0.0, 0.0)

    earth = build_earth_globe()
    mars = build_mars_globe()
    probe = build_mars_probe()
    beam = build_signal_beam()
    scale_bar = build_speed_scale()

    for part in (earth, mars, probe, beam, scale_bar):
        part.parent = root

    out_path = os.path.join(cb.REPO_ROOT, "assets", "models", "exam", "114-q22.glb")
    cb.export_glb(out_path, image_quality=78)


if __name__ == "__main__":
    build()
