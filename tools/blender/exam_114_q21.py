# -*- coding: utf-8 -*-
"""
exam_114_q21.py — 114 學測自然第 21 題《把水庫抬上玉山》專用 3D 資產無頭建模、Cycles CPU 烘焙與 GLB 壓縮腳本。
產出：assets/models/exam/114-q21.glb（目標體積 <= 180 KB，Meshopt + WebP 壓縮，0 個 .wasm）

執行方式：
  1. 直接由 Python 啟動（自動檢查 Windows 原生 Commit < 85%，並以低優先權無視窗呼叫 Blender 5.3 `-b -t 3`）：
     python tools/blender/exam_114_q21.py
  2. 由 Blender 5.3 無頭載入：
     "G:\\Claude\\tools\\blender-5.3\\blender.exe" -b -t 3 --factory-startup -P tools/blender/exam_114_q21.py

節點階層（匯出 Y-up 後與 Three.js 座標嚴絲合縫對齊，原點皆在 (0,0,0)）：
  - Exam114Q21Kit（根節點）
    - YushanTerrain ：台灣第一高峰玉山主峰（4,000 m）立體地形塊體（海岸基座 y=0、翠綠森林帶、板岩陡峭主稜線、山頂雪白霜冠，主峰頂位於 (0.38, 2.20, -0.08)，Cycles AO 烘焙）
    - ReservoirDam  ：山腳海平面烏山頭水庫弧形大壩、溢洪道與湛藍蓄水池模型（原點在底面中心）
    - WaterCube     ：晶瑩圓角水藍立方體單元（邊長 1.0，供 Three.js 於玉山山頂平台與拆解層陣列實例化堆疊）
    - DensityValve  ：體積 V → 質量 m 密度換算工業法蘭閘門（含左右法蘭管、八角閥體與頂部手輪，Cycles AO 烘焙）
    - EnergyGauge   ：立體雙柱能量比較台底座與 100% 滿載基準龍門刻度框（左座 x=-0.34 對齊比特幣年電能柱，右座 x=+0.34 對齊 N 座需求動態液位柱）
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

    out_glb = os.path.join(repo_root, "assets", "models", "exam", "114-q21.glb")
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
    required = {"YushanTerrain", "ReservoirDam", "WaterCube", "DensityValve", "EnergyGauge"}
    missing = sorted(required - set(nodes))
    if missing:
        raise SystemExit(f"✗ GLB 缺少必要命名節點：{missing}")
    if kb > 180.0:
        raise SystemExit(f"✗ 114-q21.glb 體積 {kb:.1f} KB 超過 180 KB 上限！")
    print(f"✓ 114-q21.glb 建置成功：{kb:.1f} KB <= 180 KB（耗時 {time.time() - t0:.1f}s，節點：{', '.join(nodes)}）")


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
    """Three.js Y-up 座標 (tx, ty, tz) 轉為 Blender Z-up 座標 (bx, by, bz)，匯出 export_yup=True 後精準還原。"""
    return (float(tx), float(-tz), float(ty))


def s_t2b(sx, sy, sz):
    """Three.js 尺寸 (sx, sy, sz) 對應 Blender 軸向縮放 (sx, sz, sy)。"""
    return (float(sx), float(sz), float(sy))


def set_origin_zero(obj):
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    cb.select_only(obj)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")


def _smoothstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0) if e1 != e0 else 0.0))
    return t * t * (3.0 - 2.0 * t)


def _yushan_height(tx, tz):
    """
    計算玉山連峰地形高度 y(tx, tz)（Three.js 座標）：
    - 左前側 (-0.82, +0.28) 為嘉南平原與烏山頭水庫海平面平緩盆地（y ≈ 0.02）
    - 右中側 (+0.38, -0.08) 為玉山主峰（y ≈ 2.20，對應 4,000 m）並帶微平緩峰頂台地供放置水立方
    - 周圍伴隨東峰、北峰、西峰與陡峭板岩稜脊溝谷
    """
    # 邊界平滑歸零包絡，確保四周裙座貼齊海平面 y = 0
    bx = _smoothstep(1.46, 1.02, abs(tx))
    bz = _smoothstep(1.22, 0.84, abs(tz))
    env = bx * bz
    if env <= 0.0001:
        return 0.0

    # 主峰與副峰群
    d_main2 = ((tx - 0.38) / 0.56) ** 2 + ((tz + 0.08) / 0.52) ** 2
    h_main = 2.24 * math.exp(-0.92 * d_main2)
    # 主峰頂微台地柔化，方便水庫水塊穩固落座
    if d_main2 < 0.055:
        h_main = 2.18 + 0.04 * (1.0 - d_main2 / 0.055)

    d_east2 = ((tx - 0.88) / 0.36) ** 2 + ((tz + 0.18) / 0.36) ** 2
    h_east = 1.48 * math.exp(-1.1 * d_east2)

    d_north2 = ((tx - 0.20) / 0.38) ** 2 + ((tz + 0.62) / 0.34) ** 2
    h_north = 1.36 * math.exp(-1.15 * d_north2)

    d_west2 = ((tx + 0.14) / 0.42) ** 2 + ((tz - 0.10) / 0.40) ** 2
    h_west = 0.96 * math.exp(-1.1 * d_west2)

    # 陡峭山脊摺皺細節（確定性三角波，營造玉山板岩峭壁稜線）
    ridge = (
        0.11 * math.cos(5.8 * tx - 4.4 * tz) * math.sin(4.6 * tz + 3.2 * tx)
        + 0.055 * math.sin(11.5 * tx + 9.2 * tz)
    ) * _smoothstep(0.25, 1.35, h_main + h_east)

    raw_h = max(h_main, 0.82 * h_east + 0.25 * h_main, 0.80 * h_north + 0.22 * h_main, h_west) + ridge

    # 左前山腳水庫盆地壓平（讓 (-0.82, +0.26) 附近保持海平面平坦谷地與海岸）
    d_basin = math.sqrt(((tx + 0.82) / 0.52) ** 2 + ((tz - 0.26) / 0.48) ** 2)
    basin_mask = _smoothstep(0.45, 1.05, d_basin)

    return max(0.0, raw_h * env * basin_mask)


def build_yushan_terrain():
    """建立玉山主峰（4,000 m）與海岸平原立體地形塊體，並以 Cycles CPU 烘焙山谷 AO 與海拔分層色彩。"""
    nx, nz = 36, 30
    x_min, x_max = -1.46, 1.46
    z_min, z_max = -1.22, 1.22
    y_bot = -0.18

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    top_grid = []
    h_grid = []
    for j in range(nz + 1):
        vz = j / nz
        tz = z_min + (z_max - z_min) * vz
        row_v = []
        row_h = []
        for i in range(nx + 1):
            ux = i / nx
            tx = x_min + (x_max - x_min) * ux
            ty = _yushan_height(tx, tz)
            row_v.append(bm.verts.new(t2b(tx, ty, tz)))
            row_h.append(ty)
        top_grid.append(row_v)
        h_grid.append(row_h)

    # 頂部地形面
    for j in range(nz):
        for i in range(nx):
            f = bm.faces.new((top_grid[j][i], top_grid[j + 1][i], top_grid[j + 1][i + 1], top_grid[j][i + 1]))
            f.smooth = True
            f.loops[0][uv_layer].uv = (i / nx, j / nz)
            f.loops[1][uv_layer].uv = (i / nx, (j + 1) / nz)
            f.loops[2][uv_layer].uv = ((i + 1) / nx, (j + 1) / nz)
            f.loops[3][uv_layer].uv = ((i + 1) / nx, j / nz)

    # 四周地層側面裙邊與封底，構成厚實地景標本台
    bot_j0 = [bm.verts.new(t2b(x_min + (x_max - x_min) * (i / nx), y_bot, z_min)) for i in range(nx + 1)]
    bot_j1 = [bm.verts.new(t2b(x_min + (x_max - x_min) * (i / nx), y_bot, z_max)) for i in range(nx + 1)]
    bot_i0 = [bot_j0[0]] + [bm.verts.new(t2b(x_min, y_bot, z_min + (z_max - z_min) * (j / nz))) for j in range(1, nz)] + [bot_j1[0]]
    bot_i1 = [bot_j0[nx]] + [bm.verts.new(t2b(x_max, y_bot, z_min + (z_max - z_min) * (j / nz))) for j in range(1, nz)] + [bot_j1[nx]]

    for i in range(nx):
        # 北側 z = z_min
        f1 = bm.faces.new((top_grid[0][i], top_grid[0][i + 1], bot_j0[i + 1], bot_j0[i]))
        for lp in f1.loops:
            lp[uv_layer].uv = (0.04, 0.04)
        # 南側 z = z_max
        f2 = bm.faces.new((top_grid[nz][i + 1], top_grid[nz][i], bot_j1[i], bot_j1[i + 1]))
        for lp in f2.loops:
            lp[uv_layer].uv = (0.04, 0.04)

    for j in range(nz):
        # 西側 x = x_min
        f3 = bm.faces.new((top_grid[j + 1][0], top_grid[j][0], bot_i0[j], bot_i0[j + 1]))
        for lp in f3.loops:
            lp[uv_layer].uv = (0.04, 0.04)
        # 東側 x = x_max
        f4 = bm.faces.new((top_grid[j][nx], top_grid[j + 1][nx], bot_i1[j + 1], bot_i1[j]))
        for lp in f4.loops:
            lp[uv_layer].uv = (0.04, 0.04)

    # 底蓋四邊形
    f_bot = bm.faces.new((bot_j0[0], bot_j0[nx], bot_j1[nx], bot_j1[0]))
    for lp in f_bot.loops:
        lp[uv_layer].uv = (0.02, 0.02)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("YushanTerrain_Mesh")
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new("YushanTerrain", me)
    bpy.context.collection.objects.link(obj)
    set_origin_zero(obj)

    # 建立高辨識度海拔植被／板岩／雪線程序貼圖，再交由 Cycles CPU 乘上真實山谷 AO！
    tw, th = 192, 192
    px = [1.0] * (tw * th * 4)
    for py in range(th):
        vz = (py + 0.5) / th
        tz = z_min + (z_max - z_min) * vz
        for px_i in range(tw):
            ux = (px_i + 0.5) / tw
            tx = x_min + (x_max - x_min) * ux
            elev = _yushan_height(tx, tz)
            detail = 0.05 * math.sin(18.0 * tx - 14.0 * tz) * math.cos(15.0 * tz + 11.0 * tx)

            if py < 10 or px_i < 10:
                # 側面深海岩盤基座色
                pass

            if elev < 0.035:
                # 台灣海峽蔚藍海岸與嘉南水岸基座
                coast = _smoothstep(0.0, 0.035, elev)
                r = 0.07 + 0.14 * coast
                g = 0.27 + 0.24 * coast
                b = 0.46 + 0.14 * coast
            elif elev < 0.88:
                # 低中海拔闊葉林至柳杉林翠綠漸層
                t_f = _smoothstep(0.035, 0.88, elev)
                r = 0.16 + 0.05 * (1.0 - t_f) + detail * 0.4
                g = 0.46 - 0.11 * t_f + detail * 0.5
                b = 0.24 - 0.04 * t_f + detail * 0.2
            elif elev < 1.80:
                # 高海拔冷杉墨綠過渡至玉山陡峭灰青板岩稜線
                t_r = _smoothstep(0.88, 1.80, elev)
                r = 0.21 * (1.0 - t_r) + 0.44 * t_r + detail * 0.5
                g = 0.35 * (1.0 - t_r) + 0.50 * t_r + detail * 0.5
                b = 0.22 * (1.0 - t_r) + 0.54 * t_r + detail * 0.5
            else:
                # 玉山 4,000 m 主峰寒原雪白霜冠
                t_s = _smoothstep(1.78, 2.04, elev + detail * 0.6)
                r = 0.44 * (1.0 - t_s) + 0.94 * t_s
                g = 0.50 * (1.0 - t_s) + 0.97 * t_s
                b = 0.54 * (1.0 - t_s) + 0.99 * t_s

            idx = (py * tw + px_i) * 4
            px[idx] = max(0.02, min(1.0, r))
            px[idx + 1] = max(0.02, min(1.0, g))
            px[idx + 2] = max(0.02, min(1.0, b))
            px[idx + 3] = 1.0

    src_img = bpy.data.images.new("YushanElev_Src", width=tw, height=th, alpha=False)
    src_img.pixels[:] = px
    src_mat = cb.make_image_material("YushanElev_Mat", src_img, metallic=0.04, roughness=0.62)
    me.materials.append(src_mat)

    cb.bake_object_to_pbr(obj, "YushanTerrain_Baked", tex_size=192, metallic=0.05, roughness=0.58, ao_strength=0.72)
    bpy.data.images.remove(src_img)
    return obj


def build_reservoir_dam():
    """建立山腳海平面烏山頭水庫弧形大壩與湛藍蓄水池模型（原點在底面中心 (0,0,0)）。"""
    dam_concrete = cb.make_solid_material("DamWall", (0.72, 0.76, 0.79, 1.0), metallic=0.15, roughness=0.52)
    dam_grass = cb.make_solid_material("DamSlope", (0.28, 0.54, 0.34, 1.0), metallic=0.04, roughness=0.68)
    lake_blue = cb.make_solid_material("ReservoirWater", (0.14, 0.58, 0.88, 1.0), metallic=0.18, roughness=0.16)

    parts = []

    # 1. 湛藍蓄水池主水體圓盤（半徑 0.38，高 0.14）
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.38, depth=0.14, location=t2b(0.0, 0.07, 0.0))
    water_pool = bpy.context.active_object
    cb.apply_transforms(water_pool, location=False)
    cb.box_uv_project(water_pool, scale=0.4)
    water_pool.data.materials.append(lake_blue)
    parts.append(water_pool)

    # 2. 外圍土石與混凝土複合壩堤環（外徑 0.45，內徑 0.36，高 0.18）
    n_seg = 24
    bm = bmesh.new()
    r_in, r_out_top, r_out_bot, h_dam = 0.35, 0.42, 0.48, 0.18
    rings = []
    for rad, yy in ((r_in, 0.0), (r_out_bot, 0.0), (r_out_top, h_dam), (r_in, h_dam)):
        ring = [bm.verts.new(t2b(rad * math.cos(2.0 * math.pi * i / n_seg), yy, rad * math.sin(2.0 * math.pi * i / n_seg))) for i in range(n_seg)]
        rings.append(ring)
    for k in range(4):
        r0, r1 = rings[k], rings[(k + 1) % 4]
        for i in range(n_seg):
            inext = (i + 1) % n_seg
            bm.faces.new((r0[i], r0[inext], r1[inext], r1[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me_d = bpy.data.meshes.new("DamRing_Mesh")
    bm.to_mesh(me_d)
    bm.free()
    dam_ring = bpy.data.objects.new("DamRing", me_d)
    bpy.context.collection.objects.link(dam_ring)
    cb.select_only(dam_ring)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(dam_ring, scale=0.5)
    dam_ring.data.materials.append(dam_concrete)
    parts.append(dam_ring)

    # 3. 前側溢洪道導流斜槽
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.42, 0.08, 0.08))
    spill = bpy.context.active_object
    spill.scale = s_t2b(0.16, 0.12, 0.14)
    spill.rotation_euler = (0.0, math.radians(18.0), 0.0)
    cb.apply_transforms(spill, location=False)
    cb.box_uv_project(spill, scale=0.2)
    spill.data.materials.append(dam_grass)
    parts.append(spill)

    dam = cb.join_objects(parts, "ReservoirDam")
    set_origin_zero(dam)
    cb.bake_object_to_pbr(dam, "ReservoirDam_Baked", tex_size=128, metallic=0.14, roughness=0.34, ao_strength=0.64)
    return dam


def build_water_cube():
    """建立邊長 1.0、原點置中之晶瑩圓角水藍立方體單元（供山頂陣列實例化堆疊，保留明確節點名稱 WaterCube）。"""
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, 0.0, 0.0))
    cube_obj = bpy.context.active_object
    cube_obj.name = "WaterCube"
    cube_obj.data.name = "WaterCube_Mesh"
    cb.apply_transforms(cube_obj, location=False)
    cb.add_bevel(cube_obj, width=0.075, segments=2)
    cb.box_uv_project(cube_obj, scale=1.0)
    set_origin_zero(cube_obj)
    cube_obj.name = "WaterCube"
    cube_obj.data.name = "WaterCube_Mesh"

    sz = 64
    px = [1.0] * (sz * sz * 4)
    for py in range(sz):
        vp = (py + 0.5) / sz
        for px_i in range(sz):
            up = (px_i + 0.5) / sz
            rip = 0.5 + 0.5 * math.sin(up * math.pi * 4.0) * math.cos(vp * math.pi * 4.0)
            edge = max(abs(up - 0.5), abs(vp - 0.5)) * 2.0
            rim = _smoothstep(0.72, 0.98, edge)
            r = 0.18 + 0.22 * rip + 0.38 * rim
            g = 0.64 + 0.18 * rip + 0.24 * rim
            b = 0.94 + 0.05 * rip
            idx = (py * sz + px_i) * 4
            px[idx] = min(1.0, r)
            px[idx + 1] = min(1.0, g)
            px[idx + 2] = min(1.0, b)
            px[idx + 3] = 1.0

    src_img = bpy.data.images.new("WaterCube_Src", width=sz, height=sz, alpha=False)
    src_img.pixels[:] = px
    src_mat = cb.make_image_material("WaterCube_SrcMat", src_img, metallic=0.10, roughness=0.14)
    cube_obj.data.materials.clear()
    cube_obj.data.materials.append(src_mat)
    cb.bake_object_to_pbr(cube_obj, "WaterCube_Baked", tex_size=64, metallic=0.10, roughness=0.14, ao_strength=0.42)
    bpy.data.images.remove(src_img)
    cube_obj.name = "WaterCube"
    cube_obj.data.name = "WaterCube_Mesh"
    return cube_obj


def build_density_valve():
    """建立體積 V → 質量 m（× 1000 kg/m³）工業密度換算閘門模型（原點在閥體中心 (0,0,0)）。"""
    pipe_blue = cb.make_solid_material("ValvePipeIn", (0.18, 0.52, 0.82, 1.0), metallic=0.58, roughness=0.30)
    valve_brass = cb.make_solid_material("ValveBodyBrass", (0.86, 0.66, 0.24, 1.0), metallic=0.78, roughness=0.26)
    steel_flange = cb.make_solid_material("ValveSteel", (0.74, 0.79, 0.85, 1.0), metallic=0.82, roughness=0.26)
    wheel_teal = cb.make_solid_material("ValveWheel", (0.12, 0.72, 0.64, 1.0), metallic=0.45, roughness=0.32)

    parts = []

    # 1. 左右進出水主管（沿 Three.js X 軸 -0.72 .. +0.72）
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=16, radius=0.14, depth=1.44, location=t2b(0.0, 0.0, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
    )
    pipe = bpy.context.active_object
    cb.apply_transforms(pipe, location=False)
    cb.box_uv_project(pipe, scale=0.5)
    pipe.data.materials.append(pipe_blue)
    parts.append(pipe)

    # 2. 四片工業連接法蘭盤
    for fx in (-0.68, -0.28, 0.28, 0.68):
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=16, radius=0.21, depth=0.055, location=t2b(fx, 0.0, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
        )
        fl = bpy.context.active_object
        cb.apply_transforms(fl, location=False)
        cb.box_uv_project(fl, scale=0.3)
        fl.data.materials.append(steel_flange)
        parts.append(fl)

    # 3. 中央八角黃銅轉換閥腔與頂部閥桿手輪
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.25, depth=0.48, location=t2b(0.0, 0.02, 0.0))
    body = bpy.context.active_object
    cb.apply_transforms(body, location=False)
    cb.add_bevel(body, width=0.015, segments=1)
    cb.box_uv_project(body, scale=0.4)
    body.data.materials.append(valve_brass)
    parts.append(body)

    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.048, depth=0.22, location=t2b(0.0, 0.32, 0.0))
    stem = bpy.context.active_object
    cb.apply_transforms(stem, location=False)
    cb.box_uv_project(stem, scale=0.2)
    stem.data.materials.append(steel_flange)
    parts.append(stem)

    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.19, minor_radius=0.032, major_segments=18, minor_segments=8, location=t2b(0.0, 0.42, 0.0)
    )
    wheel = bpy.context.active_object
    cb.apply_transforms(wheel, location=False)
    cb.box_uv_project(wheel, scale=0.3)
    wheel.data.materials.append(wheel_teal)
    parts.append(wheel)

    valve = cb.join_objects(parts, "DensityValve")
    set_origin_zero(valve)
    cb.bake_object_to_pbr(valve, "DensityValve_Baked", tex_size=160, metallic=0.64, roughness=0.28, ao_strength=0.66)
    return valve


def build_energy_gauge():
    """建立立體雙柱能量比較台底座與 100% 滿載基準刻度龍門框（左座 x=-0.34，右座 x=+0.34，頂面 y=0）。"""
    base_dark = cb.make_solid_material("GaugeBase", (0.16, 0.22, 0.29, 1.0), metallic=0.68, roughness=0.34)
    frame_steel = cb.make_solid_material("GaugeFrame", (0.58, 0.66, 0.74, 1.0), metallic=0.78, roughness=0.28)
    gold_ring = cb.make_solid_material("GaugeGold", (0.94, 0.72, 0.22, 1.0), metallic=0.82, roughness=0.24)
    teal_ring = cb.make_solid_material("GaugeTeal", (0.16, 0.78, 0.70, 1.0), metallic=0.62, roughness=0.26)

    parts = []

    # 1. 儀表金屬底座（y: -0.10 .. 0.0）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, -0.05, 0.0))
    plinth = bpy.context.active_object
    plinth.scale = s_t2b(1.36, 0.10, 0.68)
    cb.apply_transforms(plinth, location=False)
    cb.add_bevel(plinth, width=0.018, segments=2)
    cb.box_uv_project(plinth, scale=0.6)
    plinth.data.materials.append(base_dark)
    parts.append(plinth)

    # 2. 左右能量柱定位環座（左：比特幣一年電能基準 x=-0.34；右：抬 N 座需求能量 x=+0.34）
    for cx_r, mat_r in ((-0.34, gold_ring), (0.34, teal_ring)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.21, depth=0.04, location=t2b(cx_r, 0.02, 0.04))
        pad = bpy.context.active_object
        cb.apply_transforms(pad, location=False)
        cb.box_uv_project(pad, scale=0.3)
        pad.data.materials.append(mat_r)
        parts.append(pad)

    # 3. 後側立體龍門刻度立柱與 y = 1.00 滿載金色基準橫樑
    for sx_p in (-0.60, 0.60):
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.026, depth=1.18, location=t2b(sx_p, 0.59, -0.20))
        post = bpy.context.active_object
        cb.apply_transforms(post, location=False)
        cb.box_uv_project(post, scale=0.3)
        post.data.materials.append(frame_steel)
        parts.append(post)

    # y = 1.00（100% 比特幣年電能基準線）橫樑
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, 1.00, -0.20))
    bar100 = bpy.context.active_object
    bar100.scale = s_t2b(1.26, 0.032, 0.04)
    cb.apply_transforms(bar100, location=False)
    cb.box_uv_project(bar100, scale=0.4)
    bar100.data.materials.append(gold_ring)
    parts.append(bar100)

    gauge = cb.join_objects(parts, "EnergyGauge")
    set_origin_zero(gauge)
    cb.bake_object_to_pbr(gauge, "EnergyGauge_Baked", tex_size=128, metallic=0.62, roughness=0.30, ao_strength=0.62)
    return gauge


def build():
    cb.reset_scene(samples=16)

    root = bpy.data.objects.new("Exam114Q21Kit", None)
    bpy.context.collection.objects.link(root)
    root.location = (0.0, 0.0, 0.0)

    terrain = build_yushan_terrain()
    dam = build_reservoir_dam()
    cube_w = build_water_cube()
    valve = build_density_valve()
    gauge = build_energy_gauge()

    for part in (terrain, dam, cube_w, valve, gauge):
        part.parent = root

    out_path = os.path.join(cb.REPO_ROOT, "assets", "models", "exam", "114-q21.glb")
    cb.export_glb(out_path, image_quality=74)

    with open(out_path, "rb") as f:
        raw = f.read()
    _, _, _, chunk_len, _ = struct.unpack_from("<IIIII", raw, 0)
    gltf = json.loads(raw[20 : 20 + chunk_len].decode("utf-8"))
    node_names = {n.get("name", "") for n in gltf.get("nodes", []) if n.get("name")}
    expected = {"YushanTerrain", "ReservoirDam", "WaterCube", "DensityValve", "EnergyGauge"}
    assert "WaterCube" in node_names and expected.issubset(node_names), f"缺少節點：{expected - node_names}"
    print(f"✓ GLB 內部節點驗證通過：{sorted(node_names)}")


if __name__ == "__main__":
    build()
