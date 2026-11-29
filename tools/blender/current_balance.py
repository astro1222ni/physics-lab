# -*- coding: utf-8 -*-
"""
current_balance.py — 電流天平精密 PBR 器材組無頭建模、Cycles CPU 烘焙與 GLB 壓縮匯出腳本。
產出：assets/models/current-balance.glb

單位制：標準 SI 公尺（1 unit = 1 m），與 common_bake.py 真實 AO 光影尺度完全一致；
匯出 Y-up 後在 js/current-balance-3d.js 乘上 CM = 100 即與所有物理公分座標 1:1 零誤差對齊。

節點階層：
  - CurrentBalanceKit（根節點）
    - SolenoidStation  ：剖開前半部的 1000 匝多層密繞漆包銅線螺線管、電木管筒、噴砂鋁端板與紅黑接線柱
    - StandAndStops    ：重型鑄鐵支架底座、雙黃銅立柱、V 形刀口軸承槽、刻度板立柱底座與上下限位擋桿
    - BalanceBeam      ：FR-4 玻纖絕緣板、ㄈ字形紫銅導電條、黃銅刀口轉軸銷、配重螺桿與指針尖（原點在支點）
    - ZeroNut          ：滾花六角黃銅歸零螺母（原點在中心，沿配重螺桿移動）
    - PowerSupplyBody  ：實驗室直流電源供應器立體金屬機殼（含提把、旋鈕、輸出端子座；正面留給動態七段面板）
    - ScaleBody        ：精密毫克電子秤機殼與不鏽鋼圓形秤盤（正面留給動態七段面板）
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
    """在一般 Python 環境執行時，先驗證原生記憶體承諾量 < 85% 再以低優先權啟動 Blender 5.3。"""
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
        print(f"✓ 原生 Commit {pct:.2f}%（{used_gb:.2f}/{lim_gb:.2f} GB）< 85%，啟動 Blender 5.3 無頭 CPU 烘焙")

    blender_exe = os.environ.get("BLENDER_53_EXE", r"G:\Claude\tools\blender-5.3\blender.exe")
    if not os.path.exists(blender_exe):
        raise SystemExit(f"✗ 找不到 Blender 5.3：{blender_exe}")

    here = os.path.dirname(os.path.abspath(__file__))
    repo_root = os.path.abspath(os.path.join(here, "..", ".."))
    flags = (0x08000000 | 0x00004000) if os.name == "nt" else 0
    cmd = [blender_exe, "-b", "-t", "4", "--factory-startup", "-P", os.path.abspath(__file__)]
    t0 = time.time()
    proc = subprocess.run(cmd, cwd=repo_root, capture_output=True, text=True, encoding="utf-8", errors="replace", creationflags=flags)
    if proc.returncode != 0:
        print(proc.stdout[-2000:])
        print(proc.stderr[-2000:], file=sys.stderr)
        raise SystemExit(f"✗ Blender 烘焙失敗（結束碼 {proc.returncode}）")

    out_glb = os.path.join(repo_root, "assets", "models", "current-balance.glb")
    with open(out_glb, "rb") as f:
        data = f.read()
    magic, ver, _, chunk_len, _ = struct.unpack_from("<IIIII", data, 0)
    if magic != 0x46546C67 or ver != 2:
        raise SystemExit("✗ 產出檔案不是有效的 glTF 2.0 GLB")
    gltf = json.loads(data[20 : 20 + chunk_len].decode("utf-8"))
    kb = len(data) / 1024.0
    nodes = [n.get("name", "") for n in gltf.get("nodes", []) if n.get("name")]
    print(f"✓ current-balance.glb 建置成功：{kb:.1f} KB（耗時 {time.time() - t0:.1f}s，節點：{', '.join(nodes)}）")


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


# 所有參數皆為 SI 公尺（1 m = 100 cm）
ZP = 0.015
YT = -0.050
LEN = 0.250
RIN = 0.0250
RFO = 0.0265
ROUT = 0.0310
PT = 0.0050
PH = 0.0400
PXW = 0.0400
BWH = 0.0180
BT = 0.0015
UBC = -0.1400
U0 = -0.1470
U1 = 0.1450
UTIP = 0.1700
ARM = 0.0150
SW = 0.0016
POSTX = 0.0245
POSTR = 0.0028
CARD_X = ZP + 0.1720
CARD_Z = -0.0100
CARD_Y0 = -0.0230
STOPY = (0.168 * math.sin(0.105) + 0.0022)


def t2b(tx, ty, tz):
    """Three.js Y-up 公尺座標 (tx, ty, tz) -> Blender Z-up 座標 (tx, -tz, ty)。"""
    return (float(tx), float(-tz), float(ty))


def s_t2b(sx, sy, sz):
    return (float(sx), float(sz), float(sy))


def set_origin_zero(obj):
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    cb.select_only(obj)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")


def add_box_t(parts, mat, cx, cy, cz, sx, sy, sz, bevel=0.0008, uv_scale=0.12):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(cx, cy, cz))
    o = bpy.context.active_object
    o.scale = s_t2b(sx, sy, sz)
    cb.apply_transforms(o, location=False)
    if bevel > 0:
        cb.add_bevel(o, width=bevel, segments=2)
    cb.box_uv_project(o, scale=uv_scale)
    o.data.materials.append(mat)
    parts.append(o)
    return o


def add_cyl_t(parts, mat, axis, cx, cy, cz, radius, length, verts=24, bevel=0.0):
    rot = (0.0, 0.0, 0.0)
    if axis == "X":
        rot = (0.0, math.pi * 0.5, 0.0)
    elif axis == "Z":
        rot = (math.pi * 0.5, 0.0, 0.0)
    # axis == "Y" in Three.js is Z in Blender (default cylinder axis)
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=length, location=t2b(cx, cy, cz), rotation=rot)
    o = bpy.context.active_object
    cb.apply_transforms(o, location=False)
    if bevel > 0:
        cb.add_bevel(o, width=bevel, segments=2)
    cb.box_uv_project(o, scale=0.10)
    o.data.materials.append(mat)
    parts.append(o)
    return o


def build_solenoid_station():
    """
    建立剖開前半部（Three.js Z <= 0）的 1000 匝螺線管總成：
    - 後半半圓筒：內層米白電木管壁（RIN..RFO）＋外層波浪起伏漆包銅線繞組（RFO..ROUT）
    - 上下水平剖切端面：清楚呈現管壁與銅線繞組層次
    - 左右噴砂鋁合金半圓孔支撐端板（X = -LEN-PT..-LEN 與 0..+PT）與底部固定腳
    - 左端板上方紅、黑香蕉插座接線柱
    """
    copper_mat = cb.make_solid_material("SolCopper", (0.76, 0.43, 0.19, 1.0), metallic=0.84, roughness=0.27)
    dark_cu_mat = cb.make_solid_material("SolCopperGroove", (0.48, 0.25, 0.10, 1.0), metallic=0.78, roughness=0.35)
    tube_mat = cb.make_solid_material("SolPhenolicTube", (0.89, 0.84, 0.74, 1.0), metallic=0.0, roughness=0.72)
    plate_mat = cb.make_solid_material("SolAlumPlate", (0.64, 0.68, 0.72, 1.0), metallic=0.65, roughness=0.38)
    brass_mat = cb.make_solid_material("SolBrass", (0.82, 0.65, 0.28, 1.0), metallic=0.88, roughness=0.25)
    red_mat = cb.make_solid_material("SolTermRed", (0.83, 0.22, 0.18, 1.0), metallic=0.08, roughness=0.42)
    blk_mat = cb.make_solid_material("SolTermBlack", (0.15, 0.17, 0.19, 1.0), metallic=0.08, roughness=0.46)

    parts = []

    # 1. 電木內管後半半圓殼（X: -LEN .. 0, 半徑 RIN .. RFO, 角度 φ ∈ [-π/2, +π/2] 使 y = R sinφ, z = -R cosφ <= 0）
    bm_tube = bmesh.new()
    n_ang = 32
    x_ends = [-LEN, 0.0]
    t_rings = []
    for xv in x_ends:
        ring = []
        for k in range(n_ang + 1):
            phi = -math.pi * 0.5 + math.pi * k / n_ang
            sp, cp = math.sin(phi), math.cos(phi)
            ring.append((
                bm_tube.verts.new(t2b(xv, RIN * sp, -RIN * cp)),
                bm_tube.verts.new(t2b(xv, RFO * sp, -RFO * cp)),
            ))
        t_rings.append(ring)
    for k in range(n_ang):
        i00, o00 = t_rings[0][k]
        i01, o01 = t_rings[0][k + 1]
        i10, o10 = t_rings[1][k]
        i11, o11 = t_rings[1][k + 1]
        bm_tube.faces.new((i00, i10, i11, i01))  # 內管壁（法向朝管心）
        bm_tube.faces.new((o01, o11, o10, o00))  # 外管壁
        bm_tube.faces.new((i01, o01, o00, i00))  # 左端面
        bm_tube.faces.new((i10, o10, o11, i11))  # 右端面
    # 上下 Z=0 剖切面（管壁層）
    bm_tube.faces.new((t_rings[0][0][0], t_rings[0][0][1], t_rings[1][0][1], t_rings[1][0][0]))
    bm_tube.faces.new((t_rings[0][-1][1], t_rings[0][-1][0], t_rings[1][-1][0], t_rings[1][-1][1]))
    bmesh.ops.recalc_face_normals(bm_tube, faces=bm_tube.faces)
    me_tube = bpy.data.meshes.new("SolTube_Mesh")
    bm_tube.to_mesh(me_tube)
    bm_tube.free()
    obj_tube = bpy.data.objects.new("SolTube", me_tube)
    bpy.context.collection.objects.link(obj_tube)
    cb.select_only(obj_tube)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(obj_tube, scale=0.20)
    obj_tube.data.materials.append(tube_mat)
    parts.append(obj_tube)

    # 2. 外層密繞漆包銅線半圓殼（帶真實週期波紋溝槽，共 64 道視覺線圈束代表 1000 匝密繞）
    bm_cu = bmesh.new()
    bm_cu.materials if hasattr(bm_cu, "materials") else None
    n_ribs = 68
    nx = n_ribs * 2
    cu_cols = []
    for ix in range(nx + 1):
        u = ix / nx
        xv = -LEN + LEN * u
        is_crest = (ix % 2 == 1)
        r_ext = ROUT if is_crest else (ROUT - 0.00085)
        col = []
        for k in range(n_ang + 1):
            phi = -math.pi * 0.5 + math.pi * k / n_ang
            sp, cp = math.sin(phi), math.cos(phi)
            col.append((
                bm_cu.verts.new(t2b(xv, RFO * sp, -RFO * cp)),
                bm_cu.verts.new(t2b(xv, r_ext * sp, -r_ext * cp)),
            ))
        cu_cols.append((col, is_crest))

    for ix in range(nx):
        c0, crest0 = cu_cols[ix]
        c1, crest1 = cu_cols[ix + 1]
        mat_idx = 0 if (crest0 or crest1) else 1
        for k in range(n_ang):
            o0 = c0[k][1]
            o1 = c0[k + 1][1]
            p0 = c1[k][1]
            p1 = c1[k + 1][1]
            f = bm_cu.faces.new((o0, o1, p1, p0))
            f.material_index = mat_idx
        # 上下 Z=0 剖切面（銅線截面層）
        fb = bm_cu.faces.new((c0[0][0], c0[0][1], c1[0][1], c1[0][0]))
        fb.material_index = 0
        ft = bm_cu.faces.new((c0[-1][1], c0[-1][0], c1[-1][0], c1[-1][1]))
        ft.material_index = 0

    # 左右端封口
    for end_idx, rev in [(0, False), (-1, True)]:
        c_end = cu_cols[end_idx][0]
        for k in range(n_ang):
            verts_q = (c_end[k][0], c_end[k + 1][0], c_end[k + 1][1], c_end[k][1])
            f = bm_cu.faces.new(list(reversed(verts_q)) if rev else verts_q)
            f.material_index = 0

    bmesh.ops.recalc_face_normals(bm_cu, faces=bm_cu.faces)
    me_cu = bpy.data.meshes.new("SolCopper_Mesh")
    bm_cu.to_mesh(me_cu)
    bm_cu.free()
    obj_cu = bpy.data.objects.new("SolCopper", me_cu)
    bpy.context.collection.objects.link(obj_cu)
    cb.select_only(obj_cu)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(obj_cu, scale=0.20)
    obj_cu.data.materials.append(copper_mat)
    obj_cu.data.materials.append(dark_cu_mat)
    parts.append(obj_cu)

    # 3. 左右兩片挖掉半圓管孔的鋁合金端板（Three.js X: [-LEN-PT, -LEN] 與 [0, +PT], Y: [YT, PH], Z: [-PXW, 0]）
    for x0 in (-LEN - PT, 0.0):
        x1 = x0 + PT
        bm_p = bmesh.new()
        # 2D 輪廓在 (Y, Z) 平面（Z <= 0）：從 (YT, 0) -> (YT, -PXW) -> (PH, -PXW) -> (PH, 0) -> 沿半圓 (RIN, 0) 繞回 (-RIN, 0) -> (YT, 0)
        prof_yz = [(YT, 0.0), (YT, -PXW), (PH, -PXW), (PH, 0.0)]
        for k in range(25):
            phi = math.pi * 0.5 - math.pi * k / 24.0
            prof_yz.append((RIN * math.sin(phi), -RIN * math.cos(phi)))

        v_left = [bm_p.verts.new(t2b(x0, py, pz)) for (py, pz) in prof_yz]
        v_right = [bm_p.verts.new(t2b(x1, py, pz)) for (py, pz) in prof_yz]
        bm_p.faces.new(list(reversed(v_left)))
        bm_p.faces.new(v_right)
        m_len = len(prof_yz)
        for k in range(m_len):
            kn = (k + 1) % m_len
            bm_p.faces.new((v_left[k], v_left[kn], v_right[kn], v_right[k]))
        bmesh.ops.recalc_face_normals(bm_p, faces=bm_p.faces)
        me_p = bpy.data.meshes.new(f"EndPlate_{x0:.3f}_Mesh")
        bm_p.to_mesh(me_p)
        bm_p.free()
        obj_p = bpy.data.objects.new(f"EndPlate_{x0:.3f}", me_p)
        bpy.context.collection.objects.link(obj_p)
        cb.add_bevel(obj_p, width=0.0006, segments=2)
        cb.box_uv_project(obj_p, scale=0.12)
        obj_p.data.materials.append(plate_mat)
        parts.append(obj_p)

        # 端板底部 L 型加固腳座（貼在 YT 桌面上，Z: -PXW .. -0.004）
        foot_x = x0 - 0.003 if x0 < -0.1 else x1 + 0.003
        add_box_t(parts, plate_mat, foot_x, YT + 0.002, -PXW * 0.52, 0.008, 0.004, PXW * 0.92, bevel=0.0006)

    # 4. 左端板頂面紅、黑香蕉插座接線柱（X = -LEN - PT/2, Z = -0.012 紅、-0.029 黑）
    tx = -LEN - PT * 0.5
    for tz, cap_mat in [(-0.012, red_mat), (-0.029, blk_mat)]:
        add_cyl_t(parts, brass_mat, "Y", tx, PH + 0.0020, tz, 0.0032, 0.0040, verts=18)
        add_cyl_t(parts, cap_mat, "Y", tx, PH + 0.0065, tz, 0.0038, 0.0052, verts=18, bevel=0.0005)
        add_cyl_t(parts, brass_mat, "Y", tx, PH + 0.0093, tz, 0.0016, 0.0012, verts=14)

    sol = cb.join_objects(parts, "SolenoidStation")
    set_origin_zero(sol)
    cb.bake_object_to_pbr(sol, "SolenoidStation_Baked", tex_size=512, metallic=0.62, roughness=0.34, ao_strength=0.58)
    return sol


def build_stand_and_stops():
    """重型鑄鐵支架底座、雙導電立柱、V 形刀口軸承槽、側面接線旋鈕，以及右側刻度板底座立柱與限位擋桿。"""
    cast_mat = cb.make_solid_material("StandCast", (0.24, 0.28, 0.31, 1.0), metallic=0.62, roughness=0.44)
    chrome_mat = cb.make_solid_material("StandPost", (0.72, 0.77, 0.81, 1.0), metallic=0.88, roughness=0.24)
    brass_mat = cb.make_solid_material("StandBrass", (0.82, 0.65, 0.29, 1.0), metallic=0.88, roughness=0.25)

    parts = []
    # 主支架底座（Three.js: x = ZP + 0.0055, y = YT + 0.003, z = 0; 尺寸 0.029 × 0.006 × 0.068）
    add_box_t(parts, cast_mat, ZP + 0.0055, YT + 0.003, 0.0, 0.029, 0.006, 0.068, bevel=0.0010)

    # 前後兩根金屬立柱（Z = ±POSTX）、頂端 V 形刀口槽座、側面黃銅接線端子
    post_h = (-0.0026) - (YT + 0.006)
    post_cy = ((YT + 0.006) + (-0.0026)) * 0.5
    for sz in (POSTX, -POSTX):
        add_cyl_t(parts, chrome_mat, "Y", ZP, post_cy, sz, POSTR, post_h, verts=20)
        # V 形槽黃銅承座（頂面在 y = -0.0016，中央切出 V 溝承托 y=0 轉軸銷）
        add_box_t(parts, brass_mat, ZP - 0.0022, -0.0022, sz, 0.0024, 0.0030, 0.0072, bevel=0.0004)
        add_box_t(parts, brass_mat, ZP + 0.0022, -0.0022, sz, 0.0024, 0.0030, 0.0072, bevel=0.0004)
        add_box_t(parts, brass_mat, ZP, -0.0036, sz, 0.0070, 0.0018, 0.0072, bevel=0.0004)
        # 側面滾花接線端子（連接天平電源導線）
        tz_term = sz + (POSTR + 0.0018 if sz > 0 else -POSTR - 0.0018)
        add_cyl_t(parts, brass_mat, "Z", ZP, YT + 0.013, tz_term, 0.0022, 0.0038, verts=16, bevel=0.0004)

    # 水平刻度板立柱與鑄鐵底座（X = CARD_X, Z = CARD_Z - 0.002）
    add_box_t(parts, cast_mat, CARD_X, YT + 0.002, CARD_Z - 0.002, 0.024, 0.004, 0.016, bevel=0.0008)
    cp_h = CARD_Y0 - (YT + 0.004)
    cp_cy = (CARD_Y0 + YT + 0.004) * 0.5
    add_cyl_t(parts, chrome_mat, "Y", CARD_X, cp_cy, CARD_Z - 0.002, 0.0016, cp_h, verts=16)

    # 上下限位擋桿（X = ZP + 0.168, Y = ±STOPY, Z: CARD_Z .. +0.004）
    stop_len = 0.004 - CARD_Z
    stop_cz = (0.004 + CARD_Z) * 0.5
    for sy in (STOPY, -STOPY):
        add_cyl_t(parts, brass_mat, "Z", ZP + 0.168, sy, stop_cz, 0.0010, stop_len, verts=14)

    stand = cb.join_objects(parts, "StandAndStops")
    set_origin_zero(stand)
    cb.bake_object_to_pbr(stand, "StandAndStops_Baked", tex_size=256, metallic=0.68, roughness=0.34, ao_strength=0.58)
    return stand


def build_balance_beam_and_nut():
    """
    建立等臂電流天平轉動橫樑 BalanceBeam（原點精確設於支點 (0,0,0)）與獨立歸零螺母 ZeroNut。
    """
    fr4_mat = cb.make_solid_material("BeamFR4", (0.13, 0.43, 0.32, 1.0), metallic=0.06, roughness=0.48)
    cu_mat = cb.make_solid_material("BeamCopper", (0.84, 0.49, 0.25, 1.0), metallic=0.88, roughness=0.24)
    brass_mat = cb.make_solid_material("BeamBrass", (0.84, 0.67, 0.30, 1.0), metallic=0.90, roughness=0.24)
    steel_mat = cb.make_solid_material("BeamSteel", (0.76, 0.80, 0.84, 1.0), metallic=0.88, roughness=0.25)

    parts = []
    # 1. FR-4 綠色玻纖絕緣板（U0 .. U1, 厚 2*BT, 寬 2*BWH）
    add_box_t(parts, fr4_mat, (U0 + U1) * 0.5, 0.0, 0.0, U1 - U0, 2.0 * BT, 2.0 * BWH, bevel=0.0004, uv_scale=0.15)

    # 2. ㄈ字形紫銅導電扁條（兩支平行側臂 + 前端 bc 段橫條）
    arm_len = -UBC + SW + 0.003
    arm_cx = UBC - SW + arm_len * 0.5
    for sz in (ARM, -ARM):
        add_box_t(parts, cu_mat, arm_cx, BT + 0.00025, sz, arm_len, 0.0005, 2.0 * SW, bevel=0.00015, uv_scale=0.10)
    add_box_t(parts, cu_mat, UBC, BT + 0.00025, 0.0, 2.0 * SW, 0.0005, 2.0 * (ARM + SW), bevel=0.00015, uv_scale=0.10)

    # 3. 支點橫軸黃銅導電刀口銷（Z: -(POSTX+0.002) .. +(POSTX+0.002)）與銅條連接片
    add_cyl_t(parts, brass_mat, "Z", 0.0, 0.0, 0.0, 0.0013, 2.0 * (POSTX + 0.002), verts=18)
    for sz in (ARM, -ARM):
        add_box_t(parts, brass_mat, 0.0, BT * 0.5, sz, 0.0040, BT + 0.0008, 0.0038, bevel=0.0002)

    # 4. 右端細螺桿與水平指針尖（U1 .. UTIP）
    rod_len = (UTIP - 0.003) - U1
    add_cyl_t(parts, steel_mat, "X", U1 + rod_len * 0.5, 0.0, 0.0, 0.0012, rod_len, verts=16)
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.0012, radius2=0.0, depth=0.0030, location=t2b(UTIP - 0.0015, 0.0, 0.0), rotation=(0.0, math.pi * 0.5, 0.0))
    tip = bpy.context.active_object
    cb.apply_transforms(tip, location=False)
    cb.box_uv_project(tip, scale=0.05)
    tip.data.materials.append(steel_mat)
    parts.append(tip)

    beam = cb.join_objects(parts, "BalanceBeam")
    set_origin_zero(beam)
    cb.bake_object_to_pbr(beam, "BalanceBeam_Baked", tex_size=256, metallic=0.42, roughness=0.38, ao_strength=0.48)

    # 5. 獨立六角滾花黃銅歸零螺母 ZeroNut（中心在原點，軸線沿 X）
    nut_parts = []
    add_cyl_t(nut_parts, brass_mat, "X", 0.0, 0.0, 0.0, 0.0034, 0.0040, verts=6, bevel=0.0005)
    add_cyl_t(nut_parts, brass_mat, "X", 0.0, 0.0, 0.0, 0.0036, 0.0016, verts=20, bevel=0.0003)
    nut = cb.join_objects(nut_parts, "ZeroNut")
    set_origin_zero(nut)
    cb.bake_object_to_pbr(nut, "ZeroNut_Baked", tex_size=128, metallic=0.88, roughness=0.25, ao_strength=0.45)

    return beam, nut


def build_instruments():
    """
    建立直流電源供應器機殼 PowerSupplyBody（0.090 × 0.046 × 0.070 m）
    與精密毫克電子秤機殼 ScaleBody（0.080 × 0.022 × 0.070 m，含頂部不鏽鋼秤盤）。
    注意正面 z = +d/2 平整留給動態 CanvasTexture 七段 LED 面板貼合。
    """
    case_mat = cb.make_solid_material("InstCase", (0.16, 0.20, 0.23, 1.0), metallic=0.45, roughness=0.46)
    trim_mat = cb.make_solid_material("InstTrim", (0.28, 0.33, 0.37, 1.0), metallic=0.55, roughness=0.38)
    metal_mat = cb.make_solid_material("InstSteel", (0.76, 0.80, 0.84, 1.0), metallic=0.88, roughness=0.24)
    red_mat = cb.make_solid_material("InstRed", (0.83, 0.22, 0.18, 1.0), metallic=0.10, roughness=0.42)
    blk_mat = cb.make_solid_material("InstBlack", (0.11, 0.12, 0.14, 1.0), metallic=0.10, roughness=0.55)

    # --- 電源供應器機殼 (w=0.090, h=0.046, d=0.070)，中心在 (0, 0, 0) ---
    ps_parts = []
    w, h, d = 0.090, 0.046, 0.070
    add_box_t(ps_parts, case_mat, 0.0, 0.0, -0.001, w, h, d - 0.002, bevel=0.0018, uv_scale=0.12)
    # 正面前框護邊（z = +d/2 - 0.001）
    add_box_t(ps_parts, trim_mat, 0.0, h * 0.5 - 0.0018, d * 0.5 - 0.0015, w + 0.0015, 0.0032, 0.003, bevel=0.0006)
    add_box_t(ps_parts, trim_mat, 0.0, -h * 0.5 + 0.0018, d * 0.5 - 0.0015, w + 0.0015, 0.0032, 0.003, bevel=0.0006)
    # 頂部提把
    add_box_t(ps_parts, blk_mat, -0.024, h * 0.5 + 0.003, 0.0, 0.005, 0.006, 0.010, bevel=0.0008)
    add_box_t(ps_parts, blk_mat, 0.024, h * 0.5 + 0.003, 0.0, 0.005, 0.006, 0.010, bevel=0.0008)
    add_box_t(ps_parts, trim_mat, 0.0, h * 0.5 + 0.0055, 0.0, 0.054, 0.0026, 0.008, bevel=0.0008)
    # 背面接線插座（對齊導線終點 y_world = YT + 2.8 cm => y_local = 0.028 - 0.023 = +0.005, z_local = -d/2）
    add_cyl_t(ps_parts, red_mat, "Z", -0.015, 0.005, -d * 0.5 - 0.002, 0.0032, 0.004, verts=16)
    add_cyl_t(ps_parts, blk_mat, "Z", 0.015, 0.005, -d * 0.5 - 0.002, 0.0032, 0.004, verts=16)
    # 右側壁精密調流旋鈕（不遮擋正面七段 LED 讀數螢幕）
    add_cyl_t(ps_parts, trim_mat, "X", w * 0.5 + 0.0022, -h * 0.12, d * 0.18, 0.0052, 0.0045, verts=20, bevel=0.0006)

    ps_body = cb.join_objects(ps_parts, "PowerSupplyBody")
    set_origin_zero(ps_body)
    cb.bake_object_to_pbr(ps_body, "PowerSupplyBody_Baked", tex_size=256, metallic=0.45, roughness=0.44, ao_strength=0.55)

    # --- 精密電子秤機殼與秤盤 (w=0.080, h=0.022, d=0.070)，中心在 (0, 0, 0) ---
    sc_parts = []
    sw, sh, sd = 0.080, 0.022, 0.070
    add_box_t(sc_parts, case_mat, 0.0, 0.0, -0.001, sw, sh, sd - 0.002, bevel=0.0016, uv_scale=0.12)
    # 秤盤支撐頸與不鏽鋼圓形秤盤（對齊 pan: y_local = sh/2 + 0.0013, z_local = -0.006, r = 0.028）
    add_cyl_t(sc_parts, trim_mat, "Y", 0.0, sh * 0.5 + 0.0006, -0.006, 0.012, 0.0016, verts=24)
    add_cyl_t(sc_parts, metal_mat, "Y", 0.0, sh * 0.5 + 0.0020, -0.006, 0.028, 0.0026, verts=36, bevel=0.0005)

    sc_body = cb.join_objects(sc_parts, "ScaleBody")
    set_origin_zero(sc_body)
    cb.bake_object_to_pbr(sc_body, "ScaleBody_Baked", tex_size=256, metallic=0.52, roughness=0.38, ao_strength=0.52)

    return ps_body, sc_body


def build():
    cb.reset_scene(samples=16)

    root = bpy.data.objects.new("CurrentBalanceKit", None)
    bpy.context.collection.objects.link(root)
    root.location = (0.0, 0.0, 0.0)

    sol = build_solenoid_station()
    stand = build_stand_and_stops()
    beam, nut = build_balance_beam_and_nut()
    ps_body, sc_body = build_instruments()

    for part in (sol, stand, beam, nut, ps_body, sc_body):
        part.parent = root

    out_path = os.path.join(cb.REPO_ROOT, "assets", "models", "current-balance.glb")
    cb.export_glb(out_path, image_quality=80)


if __name__ == "__main__":
    build()
