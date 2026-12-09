# -*- coding: utf-8 -*-
"""
exam_114_q25.py — 114 學測自然第 25 題《電子雙狹縫》專用 3D 資產無頭建模、Cycles CPU 烘焙與 GLB 壓縮腳本。
產出：assets/models/exam/114-q25.glb（目標體積 <= 180 KB，Meshopt + WebP 壓縮，0 個 .wasm）

節點階層（匯出 Y-up 後與 Three.js 座標嚴絲合縫對齊，原點皆在 (0,0,0)）：
  - Exam114Q25Kit（根節點）
    - ElectronGun     ：精密藍銀金屬圓筒電子槍、琥珀陰極燈絲窗、三段加速陽極環與亮青準直噴嘴（噴嘴朝 +X）
    - DoubleSlitPlate ：立體金屬雙狹縫擋板框架，中央真實鏤空兩道平行直立狹縫（沿單一水平方向並排）
    - MatterWaveFront ：通過雙縫後兩道同相波源向外擴展交疊之立體圓弧物質波干涉浮雕扇盤（λ = h/p）
    - DetectorScreen  ：深黑穿透式螢光／CMOS 偵測屏立體金屬外框與底座（正面朝 +Z，寬對應 u ∈ [-4.6, +4.6]）
    - Diffraction2DSet：立體三合一二維繞射錯選對照標本台（左 A 晶格點陣、中 B 十字方格、右 C 同心圓環）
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


REQUIRED_NODES = {
    "ElectronGun",
    "DoubleSlitPlate",
    "MatterWaveFront",
    "DetectorScreen",
    "Diffraction2DSet",
}


def _check_commit_and_run_blender():
    """在一般 Python 環境執行時，先驗證 Windows 原生 Commit < 85% 再以低優先權無視窗啟動 Blender 5.3（-b -t 3）。"""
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
        print(f"✓ 原生 Commit {pct:.2f}%（{used_gb:.2f}/{lim_gb:.2f} GB）< 85%，啟動 Blender 5.3 無頭 CPU 烘焙（-b -t 3）")

    blender_exe = os.environ.get("BLENDER_53_EXE", r"G:\Claude\tools\blender-5.3\blender.exe")
    if not os.path.exists(blender_exe):
        raise SystemExit(f"✗ 找不到 Blender 5.3：{blender_exe}")

    here = os.path.dirname(os.path.abspath(__file__))
    repo_root = os.path.abspath(os.path.join(here, "..", ".."))
    flags = (0x08000000 | 0x00004000) if os.name == "nt" else 0  # CREATE_NO_WINDOW | BELOW_NORMAL_PRIORITY_CLASS
    cmd = [blender_exe, "-b", "-t", "3", "--factory-startup", "-P", os.path.abspath(__file__)]
    t0 = time.time()
    proc = subprocess.run(
        cmd,
        cwd=repo_root,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        creationflags=flags,
    )
    if proc.returncode != 0:
        print(proc.stdout[-2500:])
        print(proc.stderr[-2500:], file=sys.stderr)
        raise SystemExit(f"✗ Blender 烘焙失敗（結束碼 {proc.returncode}）")

    out_glb = os.path.join(repo_root, "assets", "models", "exam", "114-q25.glb")
    if not os.path.exists(out_glb):
        raise SystemExit(f"✗ 找不到產出檔案：{out_glb}")

    with open(out_glb, "rb") as f:
        data = f.read()
    magic, ver, _, chunk_len, _ = struct.unpack_from("<IIIII", data, 0)
    if magic != 0x46546C67 or ver != 2:
        raise SystemExit("✗ 產出檔案不是有效的 glTF 2.0 GLB")
    gltf = json.loads(data[20 : 20 + chunk_len].decode("utf-8"))
    kb = len(data) / 1024.0
    nodes = [n.get("name", "") for n in gltf.get("nodes", []) if n.get("name")]
    missing = sorted(REQUIRED_NODES - set(nodes))
    if missing:
        raise SystemExit(f"✗ GLB 缺少必要命名節點：{missing}")
    if kb > 180.0:
        raise SystemExit(f"✗ 114-q25.glb 體積 {kb:.1f} KB 超過 180 KB 上限！")
    print(f"✓ 114-q25.glb 建置成功：{kb:.1f} KB <= 180 KB（耗時 {time.time() - t0:.1f}s，節點：{', '.join(nodes)}）")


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
    return (float(tx), float(-tz), float(ty))


def s_t2b(sx, sy, sz):
    return (float(sx), float(sz), float(sy))


def set_origin_zero(obj):
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    cb.select_only(obj)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")


def _smoothstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0) if e1 != e0 else 0.0))
    return t * t * (3.0 - 2.0 * t)


def _lerp_rgb(c0, c1, t):
    t = max(0.0, min(1.0, t))
    return (
        c0[0] + (c1[0] - c0[0]) * t,
        c0[1] + (c1[1] - c0[1]) * t,
        c0[2] + (c1[2] - c0[2]) * t,
    )


def build_electron_gun():
    housing_blue = cb.make_solid_material("GunHousingBlue", (0.16, 0.42, 0.72, 1.0), metallic=0.68, roughness=0.28)
    steel_silver = cb.make_solid_material("GunAnodeSteel", (0.78, 0.84, 0.90, 1.0), metallic=0.84, roughness=0.24)
    cathode_gold = cb.make_solid_material("GunCathodeGlow", (0.98, 0.78, 0.28, 1.0), metallic=0.35, roughness=0.20)
    nozzle_cyan = cb.make_solid_material("GunNozzleCyan", (0.32, 0.92, 0.88, 1.0), metallic=0.32, roughness=0.20)
    mount_dark = cb.make_solid_material("GunMountDark", (0.14, 0.20, 0.27, 1.0), metallic=0.62, roughness=0.36)

    parts = []
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=20, radius=0.165, depth=0.58, location=t2b(-0.14, 0.0, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
    )
    barrel = bpy.context.active_object
    cb.apply_transforms(barrel, location=False)
    cb.add_bevel(barrel, width=0.012, segments=1)
    cb.box_uv_project(barrel, scale=0.5)
    barrel.data.materials.append(housing_blue)
    parts.append(barrel)

    bpy.ops.mesh.primitive_cylinder_add(
        vertices=16, radius=0.135, depth=0.10, location=t2b(-0.46, 0.0, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
    )
    cap = bpy.context.active_object
    cb.apply_transforms(cap, location=False)
    cb.box_uv_project(cap, scale=0.3)
    cap.data.materials.append(mount_dark)
    parts.append(cap)

    bpy.ops.mesh.primitive_cylinder_add(
        vertices=20, radius=0.178, depth=0.065, location=t2b(-0.30, 0.0, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
    )
    fil_ring = bpy.context.active_object
    cb.apply_transforms(fil_ring, location=False)
    cb.box_uv_project(fil_ring, scale=0.3)
    fil_ring.data.materials.append(cathode_gold)
    parts.append(fil_ring)

    for fx in (-0.12, 0.02, 0.14):
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=20, radius=0.195, depth=0.036, location=t2b(fx, 0.0, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
        )
        fl = bpy.context.active_object
        cb.apply_transforms(fl, location=False)
        cb.box_uv_project(fl, scale=0.3)
        fl.data.materials.append(steel_silver)
        parts.append(fl)

    bpy.ops.mesh.primitive_cone_add(
        vertices=18, radius1=0.155, radius2=0.072, depth=0.14, location=t2b(0.22, 0.0, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
    )
    cone = bpy.context.active_object
    cb.apply_transforms(cone, location=False)
    cb.box_uv_project(cone, scale=0.25)
    cone.data.materials.append(steel_silver)
    parts.append(cone)

    bpy.ops.mesh.primitive_cylinder_add(
        vertices=16, radius=0.058, depth=0.10, location=t2b(0.33, 0.0, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
    )
    noz = bpy.context.active_object
    cb.apply_transforms(noz, location=False)
    cb.box_uv_project(noz, scale=0.2)
    noz.data.materials.append(nozzle_cyan)
    parts.append(noz)

    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.045, depth=0.18, location=t2b(-0.12, -0.21, 0.0))
    stem = bpy.context.active_object
    cb.apply_transforms(stem, location=False)
    cb.box_uv_project(stem, scale=0.2)
    stem.data.materials.append(steel_silver)
    parts.append(stem)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(-0.12, -0.31, 0.0))
    foot = bpy.context.active_object
    foot.scale = s_t2b(0.36, 0.06, 0.28)
    cb.apply_transforms(foot, location=False)
    cb.add_bevel(foot, width=0.01, segments=1)
    cb.box_uv_project(foot, scale=0.35)
    foot.data.materials.append(mount_dark)
    parts.append(foot)

    gun_obj = cb.join_objects(parts, "ElectronGun")
    set_origin_zero(gun_obj)
    cb.bake_object_to_pbr(gun_obj, "ElectronGun_Baked", tex_size=144, metallic=0.62, roughness=0.28, ao_strength=0.64)
    gun_obj.name = "ElectronGun"
    gun_obj.data.name = "ElectronGun_Mesh"
    return gun_obj


def build_double_slit_plate():
    frame_dark = cb.make_solid_material("SlitFrameDark", (0.16, 0.23, 0.31, 1.0), metallic=0.68, roughness=0.34)
    foil_silver = cb.make_solid_material("SlitFoilSilver", (0.72, 0.83, 0.90, 1.0), metallic=0.78, roughness=0.25)
    edge_teal = cb.make_solid_material("SlitEdgeGlow", (0.34, 0.94, 0.86, 1.0), metallic=0.28, roughness=0.22)

    parts = []
    for yc_bar, h_bar in ((0.39, 0.14), (-0.39, 0.14)):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, yc_bar, 0.0))
        hbar = bpy.context.active_object
        hbar.scale = s_t2b(1.28, h_bar, 0.075)
        cb.apply_transforms(hbar, location=False)
        cb.add_bevel(hbar, width=0.01, segments=1)
        cb.box_uv_project(hbar, scale=0.6)
        hbar.data.materials.append(frame_dark)
        parts.append(hbar)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, -0.49, 0.0))
    base = bpy.context.active_object
    base.scale = s_t2b(1.36, 0.06, 0.22)
    cb.apply_transforms(base, location=False)
    cb.add_bevel(base, width=0.01, segments=1)
    cb.box_uv_project(base, scale=0.6)
    base.data.materials.append(frame_dark)
    parts.append(base)

    for xc_f, w_f in ((-0.4125, 0.455), (0.0, 0.210), (0.4125, 0.455)):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(xc_f, 0.0, 0.0))
        fp = bpy.context.active_object
        fp.scale = s_t2b(w_f, 0.64, 0.046)
        cb.apply_transforms(fp, location=False)
        cb.add_bevel(fp, width=0.006, segments=1)
        cb.box_uv_project(fp, scale=0.5)
        fp.data.materials.append(foil_silver)
        parts.append(fp)

    for sx_edge in (-0.188, -0.102, 0.102, 0.188):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(sx_edge, 0.0, 0.026))
        ed = bpy.context.active_object
        ed.scale = s_t2b(0.012, 0.62, 0.012)
        cb.apply_transforms(ed, location=False)
        cb.box_uv_project(ed, scale=0.2)
        ed.data.materials.append(edge_teal)
        parts.append(ed)

    slit_obj = cb.join_objects(parts, "DoubleSlitPlate")
    set_origin_zero(slit_obj)
    cb.bake_object_to_pbr(slit_obj, "DoubleSlitPlate_Baked", tex_size=144, metallic=0.66, roughness=0.28, ao_strength=0.64)
    slit_obj.name = "DoubleSlitPlate"
    slit_obj.data.name = "DoubleSlitPlate_Mesh"
    return slit_obj


def _matter_wave_field(tx, tz):
    d_half = 0.145
    k_wave = 26.0
    r1 = math.sqrt((tx + d_half) ** 2 + (tz + 0.06) ** 2)
    r2 = math.sqrt((tx - d_half) ** 2 + (tz + 0.06) ** 2)
    w1 = math.cos(k_wave * r1) / math.sqrt(0.18 + r1)
    w2 = math.cos(k_wave * r2) / math.sqrt(0.18 + r2)
    wave_sum = (w1 + w2) * 0.5
    fringe = math.cos(0.5 * k_wave * (r1 - r2)) ** 2
    env = _smoothstep(0.96, 0.68, abs(tx)) * _smoothstep(0.0, 0.08, tz) * _smoothstep(1.12, 0.94, tz)
    return 0.052 * wave_sum * env, fringe, wave_sum


def build_matter_wave_front():
    nx, nz = 36, 28
    x_min, x_max = -0.92, 0.92
    z_min, z_max = 0.0, 1.08
    y_bot = -0.045

    bm = bmesh.new()
    uv_l = bm.loops.layers.uv.new("UVMap")

    top_v = []
    for j in range(nz + 1):
        tz = z_min + (z_max - z_min) * (j / nz)
        row = []
        for i in range(nx + 1):
            tx = x_min + (x_max - x_min) * (i / nx)
            dy, _, _ = _matter_wave_field(tx, tz)
            row.append(bm.verts.new(t2b(tx, dy, tz)))
        top_v.append(row)

    for j in range(nz):
        for i in range(nx):
            f = bm.faces.new((top_v[j][i], top_v[j][i + 1], top_v[j + 1][i + 1], top_v[j + 1][i]))
            f.smooth = True
            f.loops[0][uv_l].uv = (i / nx, j / nz)
            f.loops[1][uv_l].uv = ((i + 1) / nx, j / nz)
            f.loops[2][uv_l].uv = ((i + 1) / nx, (j + 1) / nz)
            f.loops[3][uv_l].uv = (i / nx, (j + 1) / nz)

    bot_j0 = [bm.verts.new(t2b(x_min + (x_max - x_min) * (i / nx), y_bot, z_min)) for i in range(nx + 1)]
    bot_j1 = [bm.verts.new(t2b(x_min + (x_max - x_min) * (i / nx), y_bot, z_max)) for i in range(nx + 1)]
    bot_i0 = [bot_j0[0]] + [bm.verts.new(t2b(x_min, y_bot, z_min + (z_max - z_min) * (j / nz))) for j in range(1, nz)] + [bot_j1[0]]
    bot_i1 = [bot_j0[nx]] + [bm.verts.new(t2b(x_max, y_bot, z_min + (z_max - z_min) * (j / nz))) for j in range(1, nz)] + [bot_j1[nx]]

    for i in range(nx):
        f1 = bm.faces.new((top_v[0][i + 1], top_v[0][i], bot_j0[i], bot_j0[i + 1]))
        for lp in f1.loops:
            lp[uv_l].uv = (0.02, 0.02)
        f2 = bm.faces.new((top_v[nz][i], top_v[nz][i + 1], bot_j1[i + 1], bot_j1[i]))
        for lp in f2.loops:
            lp[uv_l].uv = (0.02, 0.02)
    for j in range(nz):
        f3 = bm.faces.new((top_v[j][0], top_v[j + 1][0], bot_i0[j + 1], bot_i0[j]))
        for lp in f3.loops:
            lp[uv_l].uv = (0.02, 0.02)
        f4 = bm.faces.new((top_v[j + 1][nx], top_v[j][nx], bot_i1[j], bot_i1[j + 1]))
        for lp in f4.loops:
            lp[uv_l].uv = (0.02, 0.02)
    fb = bm.faces.new((bot_j0[0], bot_j1[0], bot_j1[nx], bot_j0[nx]))
    for lp in fb.loops:
        lp[uv_l].uv = (0.02, 0.02)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("MatterWaveFront_Mesh")
    bm.to_mesh(me)
    bm.free()

    wf_obj = bpy.data.objects.new("MatterWaveFront", me)
    bpy.context.collection.objects.link(wf_obj)
    set_origin_zero(wf_obj)

    tw, th = 160, 128
    px = [1.0] * (tw * th * 4)
    for py in range(th):
        tz = z_min + (z_max - z_min) * ((py + 0.5) / th)
        for px_i in range(tw):
            tx = x_min + (x_max - x_min) * ((px_i + 0.5) / tw)
            _, fringe, wsum = _matter_wave_field(tx, tz)
            crest = max(0.0, min(1.0, 0.5 + 0.65 * wsum))
            c_base = _lerp_rgb((0.04, 0.13, 0.22), (0.10, 0.46, 0.68), fringe)
            col = _lerp_rgb(c_base, (0.62, 0.98, 0.92), fringe * (crest ** 1.6))
            idx = (py * tw + px_i) * 4
            px[idx], px[idx + 1], px[idx + 2], px[idx + 3] = col[0], col[1], col[2], 1.0

    w_img = bpy.data.images.new("MatterWave_Src", width=tw, height=th, alpha=False)
    w_img.pixels[:] = px
    w_mat = cb.make_image_material("MatterWave_SrcMat", w_img, metallic=0.14, roughness=0.24)
    me.materials.append(w_mat)

    cb.bake_object_to_pbr(wf_obj, "MatterWaveFront_Baked", tex_size=144, metallic=0.14, roughness=0.26, ao_strength=0.52)
    bpy.data.images.remove(w_img)
    wf_obj.name = "MatterWaveFront"
    wf_obj.data.name = "MatterWaveFront_Mesh"
    return wf_obj


def build_detector_screen():
    bezel_steel = cb.make_solid_material("ScreenBezelSteel", (0.20, 0.28, 0.37, 1.0), metallic=0.72, roughness=0.30)
    trim_teal = cb.make_solid_material("ScreenTrimTeal", (0.24, 0.78, 0.74, 1.0), metallic=0.45, roughness=0.28)
    phosphor_dark = cb.make_solid_material("ScreenPhosphorBlack", (0.025, 0.045, 0.070, 1.0), metallic=0.08, roughness=0.22)

    parts = []
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, 0.0, -0.01))
    casing = bpy.context.active_object
    casing.scale = s_t2b(2.00, 1.24, 0.06)
    cb.apply_transforms(casing, location=False)
    cb.add_bevel(casing, width=0.016, segments=2)
    cb.box_uv_project(casing, scale=1.0)
    casing.data.materials.append(bezel_steel)
    parts.append(casing)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, 0.0, 0.022))
    panel = bpy.context.active_object
    panel.scale = s_t2b(1.84, 1.08, 0.024)
    cb.apply_transforms(panel, location=False)
    cb.box_uv_project(panel, scale=1.0)
    panel.data.materials.append(phosphor_dark)
    parts.append(panel)

    for yc_t in (-0.555, 0.555):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, yc_t, 0.032))
        tb = bpy.context.active_object
        tb.scale = s_t2b(1.88, 0.022, 0.018)
        cb.apply_transforms(tb, location=False)
        cb.box_uv_project(tb, scale=0.5)
        tb.data.materials.append(trim_teal)
        parts.append(tb)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, -0.66, 0.0))
    foot = bpy.context.active_object
    foot.scale = s_t2b(2.08, 0.07, 0.26)
    cb.apply_transforms(foot, location=False)
    cb.add_bevel(foot, width=0.012, segments=1)
    cb.box_uv_project(foot, scale=0.8)
    foot.data.materials.append(bezel_steel)
    parts.append(foot)

    scr_obj = cb.join_objects(parts, "DetectorScreen")
    set_origin_zero(scr_obj)
    cb.bake_object_to_pbr(scr_obj, "DetectorScreen_Baked", tex_size=128, metallic=0.35, roughness=0.28, ao_strength=0.58)
    scr_obj.name = "DetectorScreen"
    scr_obj.data.name = "DetectorScreen_Mesh"
    return scr_obj


def build_diffraction_2d_set():
    tray_metal = cb.make_solid_material("Diff2DTray", (0.18, 0.16, 0.24, 1.0), metallic=0.62, roughness=0.36)
    warn_coral = cb.make_solid_material("Diff2DWarn", (0.94, 0.42, 0.40, 1.0), metallic=0.35, roughness=0.30)

    tw, th = 192, 64
    px = [0.0] * (tw * th * 4)
    for py in range(th):
        v = (py + 0.5) / 64.0 - 0.5
        for px_i in range(tw):
            cell = px_i // 64
            u = ((px_i % 64) + 0.5) / 64.0 - 0.5
            r_dist = math.hypot(u, v)
            lum = 0.04

            if abs(u) > 0.45 or abs(v) > 0.45:
                col = (0.55, 0.24, 0.26)
            else:
                if cell == 0:
                    best_d = 9.0
                    for ia in range(-3, 4):
                        for ib in range(-3, 4):
                            if ia == 0 and ib == 0:
                                continue
                            pu = ia * 0.115 + ib * 0.052
                            pv = -ia * 0.052 + ib * 0.120
                            best_d = min(best_d, math.hypot(u - pu, v - pv))
                    spot = _smoothstep(0.036, 0.008, best_d) * _smoothstep(0.48, 0.10, r_dist)
                    lum = 0.05 + 0.90 * spot
                    if r_dist < 0.055 or (u > 0 and v < 0 and abs(v + 0.75 * u) < 0.025):
                        lum *= 0.12
                elif cell == 1:
                    gu = round(u / 0.085) * 0.085
                    gv = round(v / 0.085) * 0.085
                    d_grid = math.hypot(u - gu, v - gv)
                    on_cross = 1.0 if (abs(gu) < 0.095 or abs(gv) < 0.095) else 0.38
                    spot = _smoothstep(0.032, 0.008, d_grid) * on_cross * _smoothstep(0.48, 0.08, r_dist)
                    center_glow = _smoothstep(0.11, 0.0, r_dist) * 0.85
                    lum = 0.05 + min(0.95, spot + center_glow)
                else:
                    rings = (0.14, 0.23, 0.31, 0.39)
                    ring_v = max(_smoothstep(0.024, 0.004, abs(r_dist - rr)) for rr in rings)
                    center_glow = _smoothstep(0.085, 0.0, r_dist) * 0.90
                    lum = 0.05 + min(0.95, 0.85 * ring_v + center_glow)

                col = (lum * 0.94, lum * 0.97, min(1.0, lum * 1.02))

            idx = (py * tw + px_i) * 4
            px[idx], px[idx + 1], px[idx + 2], px[idx + 3] = col[0], col[1], col[2], 1.0

    d_img = bpy.data.images.new("Diff2D_Src", width=tw, height=th, alpha=False)
    d_img.pixels[:] = px
    d_mat = cb.make_image_material("Diff2D_FaceMat", d_img, metallic=0.10, roughness=0.25)

    parts = []
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, -0.02, -0.015))
    stand = bpy.context.active_object
    stand.scale = s_t2b(2.08, 0.68, 0.07)
    cb.apply_transforms(stand, location=False)
    cb.add_bevel(stand, width=0.015, segments=2)
    cb.box_uv_project(stand, scale=1.0)
    stand.data.materials.append(tray_metal)
    parts.append(stand)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, -0.34, 0.025))
    warn_bar = bpy.context.active_object
    warn_bar.scale = s_t2b(2.04, 0.045, 0.03)
    cb.apply_transforms(warn_bar, location=False)
    cb.box_uv_project(warn_bar, scale=0.6)
    warn_bar.data.materials.append(warn_coral)
    parts.append(warn_bar)

    bm = bmesh.new()
    uv_l = bm.loops.layers.uv.new("UVMap")
    for idx_c, xc in enumerate((-0.66, 0.0, 0.66)):
        hw, hh, zf = 0.28, 0.26, 0.028
        v0 = bm.verts.new(t2b(xc - hw, -hh, zf))
        v1 = bm.verts.new(t2b(xc + hw, -hh, zf))
        v2 = bm.verts.new(t2b(xc + hw, hh, zf))
        v3 = bm.verts.new(t2b(xc - hw, hh, zf))
        f = bm.faces.new((v0, v1, v2, v3))
        u_a, u_b = (idx_c + 0.03) / 3.0, (idx_c + 0.97) / 3.0
        f.loops[0][uv_l].uv = (u_a, 0.03)
        f.loops[1][uv_l].uv = (u_b, 0.03)
        f.loops[2][uv_l].uv = (u_b, 0.97)
        f.loops[3][uv_l].uv = (u_a, 0.97)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me_t = bpy.data.meshes.new("Diff2DTiles_Mesh")
    bm.to_mesh(me_t)
    bm.free()
    tiles = bpy.data.objects.new("Diff2DTiles", me_t)
    bpy.context.collection.objects.link(tiles)
    tiles.data.materials.append(d_mat)
    parts.append(tiles)

    dset_obj = cb.join_objects(parts, "Diffraction2DSet")
    set_origin_zero(dset_obj)
    cb.bake_object_to_pbr(dset_obj, "Diffraction2DSet_Baked", tex_size=160, metallic=0.26, roughness=0.30, ao_strength=0.52)
    bpy.data.images.remove(d_img)
    dset_obj.name = "Diffraction2DSet"
    dset_obj.data.name = "Diffraction2DSet_Mesh"
    return dset_obj


def build():
    cb.reset_scene(samples=16)

    root = bpy.data.objects.new("Exam114Q25Kit", None)
    bpy.context.collection.objects.link(root)
    root.location = (0.0, 0.0, 0.0)

    gun = build_electron_gun()
    slit = build_double_slit_plate()
    wave = build_matter_wave_front()
    screen = build_detector_screen()
    diff2d = build_diffraction_2d_set()

    for part in (gun, slit, wave, screen, diff2d):
        part.parent = root

    out_path = os.path.join(cb.REPO_ROOT, "assets", "models", "exam", "114-q25.glb")
    cb.export_glb(out_path, image_quality=75)

    with open(out_path, "rb") as f:
        raw = f.read()
    _, _, _, chunk_len, _ = struct.unpack_from("<IIIII", raw, 0)
    gltf = json.loads(raw[20 : 20 + chunk_len].decode("utf-8"))
    node_names = {n.get("name", "") for n in gltf.get("nodes", []) if n.get("name")}
    assert REQUIRED_NODES.issubset(node_names), f"缺少節點：{REQUIRED_NODES - node_names}"
    print(f"✓ 114-q25.glb 內部節點驗證通過：{sorted(node_names)}")


if __name__ == "__main__":
    build()
