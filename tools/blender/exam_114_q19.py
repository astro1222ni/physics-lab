# -*- coding: utf-8 -*-
"""
exam_114_q19.py — 114 學測自然第 19 題《衛星的軌道（ISS 與同步衛星）》專用 3D 資產無頭建模、Cycles CPU 烘焙與 GLB 壓縮腳本。
產出：assets/models/exam/114-q19.glb（目標體積 <= 180 KB，Meshopt + WebP 壓縮，0 個 .wasm）

執行方式：
  1. 直接由 Python 啟動（自動檢查 Windows 原生 Commit < 85%，並以低優先權無視窗呼叫 Blender 5.3 `-b -t 3`）：
     python tools/blender/exam_114_q19.py
  2. 由 Blender 5.3 無頭載入：
     "G:\\Claude\\tools\\blender-5.3\\blender.exe" -b -t 3 --factory-startup -P tools/blender/exam_114_q19.py

節點階層（匯出 Y-up 後與 Three.js 座標嚴絲合縫對齊，原點皆在 (0,0,0)）：
  - Exam114Q19Kit（根節點）
    - EarthSphere      ：半徑 1.0 之立體地球（深淺海洋、大陸山脈綠棕地形、南北極冰冠、輕柔雲帶與球面柔和陰影）
    - EarthCoreCutaway ：拆解態底層展示之地球內部階梯剖面半球（外殼海洋地殼、上下地函、液態外核、發光固態內核，Cycles AO 烘焙）
    - ISS              ：國際太空站精密模型（橫向主桁架、SARJ 接頭、十字增壓實驗艙群、左右四組八片雙面光電翼、白色散熱翼）
    - GeoSat           ：地球同步通訊衛星模型（金色多層隔熱箔機身、朝向 -X 地心之白色拋物面高增益碟形天線與饋源、南北向雙翼太陽能陣列）
    - GravityWell      ：U(r) ∝ -1/r 漏斗狀重力位能井曲面網格（外圈貼齊 y=0 零位能基準面，往中心急遽深陷，含等位能環格紋貼圖）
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

    out_glb = os.path.join(repo_root, "assets", "models", "exam", "114-q19.glb")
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
    required = {"EarthSphere", "EarthCoreCutaway", "ISS", "GeoSat", "GravityWell"}
    missing = sorted(required - set(nodes))
    if missing:
        raise SystemExit(f"✗ GLB 缺少必要命名節點：{missing}")
    if kb > 180.0:
        raise SystemExit(f"✗ 114-q19.glb 體積 {kb:.1f} KB 超過 180 KB 上限！")
    print(f"✓ 114-q19.glb 建置成功：{kb:.1f} KB <= 180 KB（耗時 {time.time() - t0:.1f}s，節點：{', '.join(nodes)}）")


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


def _smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0) if edge1 != edge0 else 0.0))
    return t * t * (3.0 - 2.0 * t)


def _fbm3(x, y, z):
    """輕量確定性三維多頻率碎形波，無接縫產生真實海岸線、山脈與大氣雲帶細節。"""
    v = 0.0
    v += 0.50 * math.sin(2.3 * x + 1.7 * y - 1.9 * z) * math.cos(1.8 * y + 2.5 * z - 1.1 * x)
    v += 0.27 * math.sin(5.1 * x - 4.3 * z + 2.9 * y) * math.cos(4.7 * y + 3.8 * x + 2.2 * z)
    v += 0.14 * math.sin(10.7 * z + 8.9 * x - 7.3 * y)
    v += 0.09 * math.cos(19.3 * x - 16.1 * y + 14.7 * z)
    return v


def _continent_field(lon_deg, lat_deg, nx, ny, nz):
    """結合真實地球主要大陸經緯高斯核與球面碎形擾動，合成高辨識度大陸地形高程。"""
    # (中心經度, 中心緯度, 經度半徑, 緯度半徑, 權重)
    blobs = (
        (-102.0, 44.0, 32.0, 22.0, 1.05),   # 北美洲主體
        (-82.0, 22.0, 14.0, 10.0, 0.55),    # 中美洲
        (-60.0, -16.0, 18.0, 26.0, 1.02),   # 南美洲主體
        (-68.0, -42.0, 9.0, 15.0, 0.72),    # 巴塔哥尼亞
        (-42.0, 72.0, 22.0, 10.0, 0.88),    # 格陵蘭
        (16.0, 50.0, 24.0, 14.0, 0.88),     # 歐洲
        (20.0, 8.0, 22.0, 26.0, 1.08),      # 非洲北中部
        (24.0, -18.0, 14.0, 16.0, 0.86),    # 非洲南部
        (82.0, 54.0, 52.0, 18.0, 1.12),     # 西伯利亞與中亞
        (104.0, 32.0, 26.0, 16.0, 1.04),    # 東亞與青藏高原
        (78.0, 20.0, 12.0, 12.0, 0.76),     # 印度半島
        (106.0, 4.0, 16.0, 11.0, 0.58),     # 東南亞群島
        (134.0, -25.0, 20.0, 13.0, 0.96),   # 澳洲大陸
    )
    h = -0.34
    for clon, clat, slon, slat, w in blobs:
        dlon = ((lon_deg - clon + 180.0) % 360.0) - 180.0
        d2 = (dlon / slon) ** 2 + ((lat_deg - clat) / slat) ** 2
        if d2 < 4.5:
            h += w * math.exp(-0.85 * d2)
    # 南極洲大陸環
    if lat_deg < -64.0:
        h += 0.95 * _smoothstep(-65.0, -78.0, lat_deg)
    h += 0.34 * _fbm3(nx * 1.4, ny * 1.4, nz * 1.4)
    return h


def build_earth_sphere():
    """建立半徑 1.0 之立體地球球體（等距經緯度無縫 UV + 海洋大陸山脈極冠雲帶貼圖）。"""
    n_lon, n_lat = 36, 18
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    grid_verts = []
    for j in range(n_lat + 1):
        v_param = j / n_lat
        lat = (v_param - 0.5) * math.pi
        clat, slat = math.cos(lat), math.sin(lat)
        row = []
        for i in range(n_lon + 1):
            u_param = i / n_lon
            lon = (u_param - 0.5) * 2.0 * math.pi
            # Three.js: Y 為北極，X/Z 為赤道面；對齊相同頂點使接縫完全閉合
            if i == n_lon:
                row.append(row[0])
            elif j == 0 or j == n_lat:
                if i == 0:
                    row.append(bm.verts.new(t2b(0.0, slat, 0.0)))
                else:
                    row.append(row[0])
            else:
                tx = clat * math.cos(lon)
                ty = slat
                tz = clat * math.sin(lon)
                row.append(bm.verts.new(t2b(tx, ty, tz)))
        grid_verts.append(row)

    for j in range(n_lat):
        for i in range(n_lon):
            v00 = grid_verts[j][i]
            v10 = grid_verts[j][i + 1]
            v11 = grid_verts[j + 1][i + 1]
            v01 = grid_verts[j + 1][i]
            u0, u1 = i / n_lon, (i + 1) / n_lon
            vv0, vv1 = j / n_lat, (j + 1) / n_lat
            if j == 0:
                f = bm.faces.new((v00, v11, v01))
                f.loops[0][uv_layer].uv = (0.5 * (u0 + u1), vv0)
                f.loops[1][uv_layer].uv = (u1, vv1)
                f.loops[2][uv_layer].uv = (u0, vv1)
            elif j == n_lat - 1:
                f = bm.faces.new((v00, v10, v01))
                f.loops[0][uv_layer].uv = (u0, vv0)
                f.loops[1][uv_layer].uv = (u1, vv0)
                f.loops[2][uv_layer].uv = (0.5 * (u0 + u1), vv1)
            else:
                f = bm.faces.new((v00, v10, v11, v01))
                f.loops[0][uv_layer].uv = (u0, vv0)
                f.loops[1][uv_layer].uv = (u1, vv0)
                f.loops[2][uv_layer].uv = (u1, vv1)
                f.loops[3][uv_layer].uv = (u0, vv1)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("EarthSphere_Mesh")
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new("EarthSphere", me)
    bpy.context.collection.objects.link(obj)
    cb.select_only(obj)
    bpy.ops.object.shade_smooth()
    set_origin_zero(obj)

    # 合成 320x160 高辨識度地球貼圖（含深淺海、大陸植被、高原山脈、極冠白與柔和雲系光影）
    w, h = 320, 160
    px = [1.0] * (w * h * 4)
    for py in range(h):
        v_p = (py + 0.5) / h
        lat = (v_p - 0.5) * math.pi
        lat_deg = math.degrees(lat)
        clat, slat = math.cos(lat), math.sin(lat)
        polar = _smoothstep(64.0, 79.0, abs(lat_deg) + 4.5 * math.sin(lat * 5.0))
        arid_band = math.exp(-((abs(lat_deg) - 24.0) / 11.0) ** 2)
        for px_i in range(w):
            u_p = (px_i + 0.5) / w
            lon = (u_p - 0.5) * 2.0 * math.pi
            lon_deg = math.degrees(lon)
            nx, ny, nz = clat * math.cos(lon), slat, clat * math.sin(lon)
            elev = _continent_field(lon_deg, lat_deg, nx, ny, nz)

            if elev < 0.0:
                # 深海海溝 -> 大陸棚蔚藍
                shelf = _smoothstep(-0.42, 0.0, elev)
                r = 0.03 + 0.13 * shelf
                g = 0.14 + 0.42 * shelf
                b = 0.34 + 0.44 * shelf
            else:
                # 海岸平原翡翠綠 -> 乾燥內陸黃綠棕 -> 高聳山脈岩灰與雪線
                mtn = _smoothstep(0.28, 0.78, elev)
                snow_pk = _smoothstep(0.68, 0.95, elev)
                r = 0.16 + 0.34 * arid_band + 0.24 * mtn
                g = 0.46 - 0.06 * arid_band + 0.04 * mtn
                b = 0.20 - 0.04 * arid_band + 0.12 * mtn
                r = r * (1.0 - snow_pk) + 0.90 * snow_pk
                g = g * (1.0 - snow_pk) + 0.92 * snow_pk
                b = b * (1.0 - snow_pk) + 0.95 * snow_pk

            # 極冠冰雪覆蓋
            if polar > 0.001:
                r = r * (1.0 - polar) + 0.93 * polar
                g = g * (1.0 - polar) + 0.96 * polar
                b = b * (1.0 - polar) + 0.99 * polar

            # 輕柔行星鋒面螺旋雲系
            swirl = _fbm3(nx * 2.2 + 0.6 * ny, ny * 3.1, nz * 2.2 - 0.5 * nx)
            cloud = _smoothstep(0.18, 0.56, swirl) * 0.42 * (1.0 - 0.45 * polar)
            r = r * (1.0 - cloud) + 0.97 * cloud
            g = g * (1.0 - cloud) + 0.98 * cloud
            b = b * (1.0 - cloud) + 1.00 * cloud

            # 柔和球面天頂環境光遮蔽（保留暗部高可讀性）
            ao = 0.76 + 0.24 * (0.5 + 0.5 * (0.35 * nx + 0.75 * ny + 0.55 * nz))
            idx = (py * w + px_i) * 4
            px[idx] = min(1.0, r * ao)
            px[idx + 1] = min(1.0, g * ao)
            px[idx + 2] = min(1.0, b * ao)
            px[idx + 3] = 1.0

    img = bpy.data.images.new("EarthSphere_BaseColor", width=w, height=h, alpha=False)
    img.pixels[:] = px
    img.pack()
    mat = cb.make_image_material("EarthSphere_Mat", img, metallic=0.05, roughness=0.38)
    me.materials.append(mat)
    return obj


def _make_hemisphere_shell(name, r_outer, r_inner, y_top_offset, mat):
    """建立下半球碗狀同心球殼（Three.js y <= y_top_offset），展現階梯式地球內部剖面。"""
    n_seg, n_ring = 28, 7
    bm = bmesh.new()
    outer_rings = []
    inner_rings = []
    for j in range(n_ring + 1):
        # 緯度從南極 -pi/2 到赤道 0
        lat = -0.5 * math.pi * (1.0 - j / n_ring)
        clat, slat = math.cos(lat), math.sin(lat)
        ro_ring = []
        ri_ring = []
        for i in range(n_seg):
            lon = 2.0 * math.pi * i / n_seg
            ca, sa = math.cos(lon), math.sin(lon)
            if j == 0:
                if i == 0:
                    vo = bm.verts.new(t2b(0.0, y_top_offset + r_outer * slat, 0.0))
                    vi = bm.verts.new(t2b(0.0, y_top_offset + r_inner * slat, 0.0)) if r_inner > 0 else None
                ro_ring.append(vo)
                if r_inner > 0:
                    ri_ring.append(vi)
            else:
                ro_ring.append(bm.verts.new(t2b(r_outer * clat * ca, y_top_offset + r_outer * slat, r_outer * clat * sa)))
                if r_inner > 0:
                    ri_ring.append(bm.verts.new(t2b(r_inner * clat * ca, y_top_offset + r_inner * slat, r_inner * clat * sa)))
        outer_rings.append(ro_ring)
        if r_inner > 0:
            inner_rings.append(ri_ring)

    # 外球殼面
    for j in range(n_ring):
        for i in range(n_seg):
            inext = (i + 1) % n_seg
            if j == 0:
                bm.faces.new((outer_rings[0][0], outer_rings[1][inext], outer_rings[1][i]))
            else:
                bm.faces.new((outer_rings[j][i], outer_rings[j][inext], outer_rings[j + 1][inext], outer_rings[j + 1][i]))

    if r_inner > 0:
        # 內球殼面（法向朝內）
        for j in range(n_ring):
            for i in range(n_seg):
                inext = (i + 1) % n_seg
                if j == 0:
                    bm.faces.new((inner_rings[0][0], inner_rings[1][i], inner_rings[1][inext]))
                else:
                    bm.faces.new((inner_rings[j][i], inner_rings[j + 1][i], inner_rings[j + 1][inext], inner_rings[j][inext]))
        # 頂部水平環狀剖面封口
        top_o = outer_rings[n_ring]
        top_i = inner_rings[n_ring]
        for i in range(n_seg):
            inext = (i + 1) % n_seg
            bm.faces.new((top_o[i], top_o[inext], top_i[inext], top_i[i]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    cb.select_only(obj)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(obj, scale=1.0)
    obj.data.materials.append(mat)
    return obj


def build_earth_core_cutaway():
    """建立階梯式地球內部結構剖面半球（海洋地殼、上部地函、下部地函、液態外核、發光固態內核），Cycles CPU 烘焙 AO。"""
    crust_mat = cb.make_solid_material("CutCrust", (0.14, 0.54, 0.78, 1.0), metallic=0.08, roughness=0.40)
    umantle_mat = cb.make_solid_material("CutUpperMantle", (0.76, 0.24, 0.09, 1.0), metallic=0.06, roughness=0.48)
    lmantle_mat = cb.make_solid_material("CutLowerMantle", (0.94, 0.43, 0.12, 1.0), metallic=0.10, roughness=0.42)
    ocore_mat = cb.make_solid_material("CutOuterCore", (0.98, 0.72, 0.16, 1.0), metallic=0.28, roughness=0.32)
    icore_mat = cb.make_solid_material("CutInnerCore", (1.00, 0.95, 0.68, 1.0), metallic=0.35, roughness=0.22)

    parts = [
        _make_hemisphere_shell("CrustShell", 1.00, 0.86, 0.00, crust_mat),
        _make_hemisphere_shell("UpperMantleShell", 0.855, 0.66, 0.045, umantle_mat),
        _make_hemisphere_shell("LowerMantleShell", 0.655, 0.45, 0.090, lmantle_mat),
        _make_hemisphere_shell("OuterCoreShell", 0.445, 0.24, 0.135, ocore_mat),
    ]

    # 中央凸起熾亮固態內核球體
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=10, radius=0.245, location=t2b(0.0, 0.16, 0.0))
    icore = bpy.context.active_object
    cb.select_only(icore)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(icore, scale=0.5)
    icore.data.materials.append(icore_mat)
    parts.append(icore)

    cutaway = cb.join_objects(parts, "EarthCoreCutaway")
    set_origin_zero(cutaway)
    cb.bake_object_to_pbr(cutaway, "EarthCoreCutaway_Baked", tex_size=192, metallic=0.16, roughness=0.36, ao_strength=0.68)
    return cutaway


def build_iss():
    """建立精密國際太空站模型（橫向主桁架、十字增壓艙模組群、左右八片雙面太陽能翼與白色散熱翼）。"""
    alu_mat = cb.make_solid_material("ISSAlu", (0.86, 0.89, 0.93, 1.0), metallic=0.65, roughness=0.28)
    truss_mat = cb.make_solid_material("ISSTruss", (0.66, 0.71, 0.77, 1.0), metallic=0.75, roughness=0.32)
    dock_mat = cb.make_solid_material("ISSDock", (0.36, 0.41, 0.48, 1.0), metallic=0.70, roughness=0.35)
    solar_cell = cb.make_solid_material("ISSSolarBlue", (0.10, 0.30, 0.68, 1.0), metallic=0.45, roughness=0.20)
    gold_frame = cb.make_solid_material("ISSGoldKapton", (0.88, 0.64, 0.18, 1.0), metallic=0.78, roughness=0.26)
    rad_white = cb.make_solid_material("ISSRadiator", (0.95, 0.97, 0.99, 1.0), metallic=0.15, roughness=0.34)

    parts = []

    # 1. 橫向整合主桁架（Integrated Truss Structure，沿 Three.js X 軸 -0.92 .. +0.92）
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=8, radius=0.042, depth=1.84, location=t2b(0.0, 0.05, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
    )
    truss = bpy.context.active_object
    cb.apply_transforms(truss, location=False)
    cb.box_uv_project(truss, scale=0.4)
    truss.data.materials.append(truss_mat)
    parts.append(truss)

    # 左右 SARJ 太陽能旋轉接頭金環
    for sx in (-0.42, 0.42):
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=14, radius=0.068, depth=0.045, location=t2b(sx, 0.05, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
        )
        sarj = bpy.context.active_object
        cb.apply_transforms(sarj, location=False)
        cb.box_uv_project(sarj, scale=0.2)
        sarj.data.materials.append(gold_frame)
        parts.append(sarj)

    # 2. 中央縱向加壓艙群（Zvezda / Unity / Destiny / Harmony，沿 Three.js Z 軸 = Blender Y 軸）
    for cz, rad, ln, mat in (
        (-0.27, 0.072, 0.28, alu_mat),
        (-0.08, 0.055, 0.12, dock_mat),
        (0.11, 0.078, 0.30, alu_mat),
        (0.32, 0.066, 0.16, alu_mat),
    ):
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=16, radius=rad, depth=ln, location=t2b(0.0, -0.02, cz), rotation=(math.pi * 0.5, 0.0, 0.0)
        )
        mod = bpy.context.active_object
        cb.apply_transforms(mod, location=False)
        cb.add_bevel(mod, width=0.006, segments=1)
        cb.box_uv_project(mod, scale=0.3)
        mod.data.materials.append(mat)
        parts.append(mod)

    # 橫向 Columbus 與日本希望號（Kibo）實驗艙（沿 X 軸）
    for cx_m, ln_m in ((-0.17, 0.22), (0.19, 0.26)):
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=14, radius=0.062, depth=ln_m, location=t2b(cx_m, -0.02, 0.26), rotation=(0.0, math.pi * 0.5, 0.0)
        )
        lab_m = bpy.context.active_object
        cb.apply_transforms(lab_m, location=False)
        cb.add_bevel(lab_m, width=0.005, segments=1)
        cb.box_uv_project(lab_m, scale=0.3)
        lab_m.data.materials.append(alu_mat)
        parts.append(lab_m)

    # 3. 左右四組雙翼太陽能光電板陣列（SAW，共 8 片翼板，帶金色桅桿框與深藍電池面）
    for wx in (-0.84, -0.58, 0.58, 0.84):
        for sgn_z in (-1.0, 1.0):
            zc = sgn_z * 0.47
            # 金銅支撐底框與展開桅桿
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(wx, 0.05, zc))
            frame = bpy.context.active_object
            frame.scale = s_t2b(0.17, 0.012, 0.68)
            frame.rotation_euler = (0.0, math.radians(14.0), 0.0)
            cb.apply_transforms(frame, location=False)
            cb.box_uv_project(frame, scale=0.5)
            frame.data.materials.append(gold_frame)
            parts.append(frame)

            # 正反雙面深藍光電晶圓面
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(wx, 0.05, zc))
            panel = bpy.context.active_object
            panel.scale = s_t2b(0.148, 0.018, 0.64)
            panel.rotation_euler = (0.0, math.radians(14.0), 0.0)
            cb.apply_transforms(panel, location=False)
            cb.box_uv_project(panel, scale=0.5)
            panel.data.materials.append(solar_cell)
            parts.append(panel)

    # 4. 後側白色散熱器翼板（Radiators）
    for rx in (-0.28, 0.28):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(rx, 0.04, -0.28))
        rad_p = bpy.context.active_object
        rad_p.scale = s_t2b(0.09, 0.010, 0.36)
        cb.apply_transforms(rad_p, location=False)
        cb.box_uv_project(rad_p, scale=0.3)
        rad_p.data.materials.append(rad_white)
        parts.append(rad_p)

    iss = cb.join_objects(parts, "ISS")
    set_origin_zero(iss)
    cb.bake_object_to_pbr(iss, "ISS_Baked", tex_size=192, metallic=0.56, roughness=0.28, ao_strength=0.66)
    return iss


def _make_parabolic_dish(name, center_t, radius, depth, mat_front):
    """建立開口朝向 Three.js -X（指向地心）的高增益拋物面碟形天線碗。"""
    cx, cy, cz = center_t
    n_seg, n_ring = 20, 5
    bm = bmesh.new()
    thick = 0.016
    front_rings = []
    back_rings = []
    for j in range(n_ring + 1):
        u = j / n_ring
        rr = radius * u
        dx = -depth * (1.0 - u * u)  # 頂點在最右側，開口邊緣伸向 -X（dx=0 在邊緣，中心凹入 +depth：故 dx = +depth*(1 - u^2)）
        dx = depth * (1.0 - u * u)
        fr, br = [], []
        for i in range(n_seg):
            ang = 2.0 * math.pi * i / n_seg
            ca, sa = math.cos(ang), math.sin(ang)
            if j == 0:
                if i == 0:
                    vf = bm.verts.new(t2b(cx + dx, cy, cz))
                    vb = bm.verts.new(t2b(cx + dx + thick, cy, cz))
                fr.append(vf)
                br.append(vb)
            else:
                fr.append(bm.verts.new(t2b(cx + dx, cy + rr * ca, cz + rr * sa)))
                br.append(bm.verts.new(t2b(cx + dx + thick, cy + rr * ca, cz + rr * sa)))
        front_rings.append(fr)
        back_rings.append(br)

    for j in range(n_ring):
        for i in range(n_seg):
            inext = (i + 1) % n_seg
            if j == 0:
                bm.faces.new((front_rings[0][0], front_rings[1][inext], front_rings[1][i]))
                bm.faces.new((back_rings[0][0], back_rings[1][i], back_rings[1][inext]))
            else:
                bm.faces.new((front_rings[j][i], front_rings[j][inext], front_rings[j + 1][inext], front_rings[j + 1][i]))
                bm.faces.new((back_rings[j][i], back_rings[j + 1][i], back_rings[j + 1][inext], back_rings[j][inext]))

    rim_f = front_rings[n_ring]
    rim_b = back_rings[n_ring]
    for i in range(n_seg):
        inext = (i + 1) % n_seg
        bm.faces.new((rim_f[i], rim_f[inext], rim_b[inext], rim_b[i]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    cb.select_only(obj)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(obj, scale=0.4)
    obj.data.materials.append(mat_front)
    return obj


def build_geosat():
    """建立地球同步通訊衛星模型（金色多層隔熱箔機身、朝向 -X 地心之白色拋物面碟形天線、南北向 Y 軸雙翼太陽能板）。"""
    gold_mli = cb.make_solid_material("GeoGoldMLI", (0.94, 0.70, 0.16, 1.0), metallic=0.82, roughness=0.26)
    dish_wht = cb.make_solid_material("GeoDishWhite", (0.94, 0.96, 0.99, 1.0), metallic=0.18, roughness=0.30)
    strut_mat = cb.make_solid_material("GeoStrut", (0.72, 0.77, 0.84, 1.0), metallic=0.80, roughness=0.28)
    solar_mat = cb.make_solid_material("GeoSolar", (0.09, 0.28, 0.66, 1.0), metallic=0.48, roughness=0.20)

    parts = []

    # 1. 金色多層隔熱箔（MLI）六角／方體複合主機身
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.04, 0.0, 0.0))
    bus = bpy.context.active_object
    bus.scale = s_t2b(0.34, 0.36, 0.34)
    cb.apply_transforms(bus, location=False)
    cb.add_bevel(bus, width=0.028, segments=2)
    cb.box_uv_project(bus, scale=0.4)
    bus.data.materials.append(gold_mli)
    parts.append(bus)

    # 背向地心（+X 端）遠地點推進器噴嘴
    bpy.ops.mesh.primitive_cone_add(
        vertices=16, radius1=0.075, radius2=0.035, depth=0.11, location=t2b(0.25, 0.0, 0.0), rotation=(0.0, -math.pi * 0.5, 0.0)
    )
    nozzle = bpy.context.active_object
    cb.apply_transforms(nozzle, location=False)
    cb.box_uv_project(nozzle, scale=0.2)
    nozzle.data.materials.append(strut_mat)
    parts.append(nozzle)

    # 2. 朝向 -X（地心方向）的高增益白色拋物面碟形天線與三腳饋源支桿
    dish = _make_parabolic_dish("GeoMainDish", (-0.28, 0.0, 0.0), radius=0.25, depth=0.10, mat_front=dish_wht)
    parts.append(dish)

    # 焦點金色饋源喇叭與三根斜撐桿
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=12, radius=0.032, depth=0.06, location=t2b(-0.42, 0.0, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
    )
    feed = bpy.context.active_object
    cb.apply_transforms(feed, location=False)
    cb.box_uv_project(feed, scale=0.2)
    feed.data.materials.append(gold_mli)
    parts.append(feed)

    for k in range(3):
        ang = 2.0 * math.pi * k / 3.0
        pts = [(-0.26, 0.20 * math.cos(ang), 0.20 * math.sin(ang)), (-0.41, 0.015 * math.cos(ang), 0.015 * math.sin(ang))]
        # 以細長圓柱連線
        p0, p1 = t2b(*pts[0]), t2b(*pts[1])
        mx, my, mz = 0.5 * (p0[0] + p1[0]), 0.5 * (p0[1] + p1[1]), 0.5 * (p0[2] + p1[2])
        dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        ln = math.sqrt(dx * dx + dy * dy + dz * dz)
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.009, depth=ln, location=(mx, my, mz))
        st = bpy.context.active_object
        # 對齊方向
        st.rotation_mode = "QUATERNION"
        from mathutils import Vector  # type: ignore

        st.rotation_quaternion = Vector((0.0, 0.0, 1.0)).rotation_difference(Vector((dx, dy, dz)).normalized())
        st.rotation_mode = "XYZ"
        cb.apply_transforms(st, location=False)
        cb.box_uv_project(st, scale=0.2)
        st.data.materials.append(strut_mat)
        parts.append(st)

    # 側面點波束副碟形天線
    sub_dish = _make_parabolic_dish("GeoSubDish", (-0.14, 0.0, 0.25), radius=0.11, depth=0.045, mat_front=dish_wht)
    parts.append(sub_dish)

    # 3. 南北向（Three.js Y 軸）對稱展開雙翼太陽能電池板
    for sgn_y in (-1.0, 1.0):
        # 展開軸桿
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.016, depth=0.78, location=t2b(0.04, sgn_y * 0.56, 0.0))
        boom = bpy.context.active_object
        cb.apply_transforms(boom, location=False)
        cb.box_uv_project(boom, scale=0.3)
        boom.data.materials.append(strut_mat)
        parts.append(boom)

        # 金色邊框底板
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.04, sgn_y * 0.62, 0.0))
        pf = bpy.context.active_object
        pf.scale = s_t2b(0.016, 0.68, 0.26)
        cb.apply_transforms(pf, location=False)
        cb.box_uv_project(pf, scale=0.4)
        pf.data.materials.append(gold_mli)
        parts.append(pf)

        # 深藍太陽能電池陣列面
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.04, sgn_y * 0.62, 0.0))
        pc = bpy.context.active_object
        pc.scale = s_t2b(0.022, 0.64, 0.23)
        cb.apply_transforms(pc, location=False)
        cb.box_uv_project(pc, scale=0.4)
        pc.data.materials.append(solar_mat)
        parts.append(pc)

    geosat = cb.join_objects(parts, "GeoSat")
    set_origin_zero(geosat)
    cb.bake_object_to_pbr(geosat, "GeoSat_Baked", tex_size=192, metallic=0.64, roughness=0.26, ao_strength=0.64)
    return geosat


def build_gravity_well():
    """建立 U(r) ∝ -1/r 漏斗狀重力位能井曲面網格（外圈貼齊 y=0，內圈急遽深陷，附等位能亮環與經線格網貼圖）。"""
    r_min, r_max = 0.24, 1.55
    n_seg, n_rad = 28, 14
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    rings = []
    for j in range(n_rad + 1):
        v_p = j / n_rad
        # 內密外疏以精準描繪 -1/r 陡峭井壁
        r = r_min + (r_max - r_min) * (v_p ** 1.35)
        y = -0.84 * (r_min / r) + 0.84 * (r_min / r_max)  # 使 r=r_max 時 y = 0.0，r=r_min 時 y ≈ -0.71
        ring = []
        for i in range(n_seg + 1):
            if i == n_seg:
                ring.append(ring[0])
            else:
                ang = 2.0 * math.pi * i / n_seg
                ring.append(bm.verts.new(t2b(r * math.cos(ang), y, r * math.sin(ang))))
        rings.append(ring)

    for j in range(n_rad):
        vv0, vv1 = j / n_rad, (j + 1) / n_rad
        for i in range(n_seg):
            u0, u1 = i / n_seg, (i + 1) / n_seg
            f = bm.faces.new((rings[j][i], rings[j][i + 1], rings[j + 1][i + 1], rings[j + 1][i]))
            f.loops[0][uv_layer].uv = (u0, vv0)
            f.loops[1][uv_layer].uv = (u1, vv0)
            f.loops[2][uv_layer].uv = (u1, vv1)
            f.loops[3][uv_layer].uv = (u0, vv1)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("GravityWell_Mesh")
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new("GravityWell", me)
    bpy.context.collection.objects.link(obj)
    cb.select_only(obj)
    bpy.ops.object.shade_smooth()
    set_origin_zero(obj)

    # 產生 96x96 重力位能井等位能環與經線光柵漸層貼圖
    sz = 96
    px = [1.0] * (sz * sz * 4)
    for py in range(sz):
        vp = (py + 0.5) / sz  # 0 = 井底深處, 1 = 外圈零位能邊緣
        # 井底洋紅電光紫 -> 中段亮青藍 -> 外圈深海藍青
        r_c = 0.72 * ((1.0 - vp) ** 2.2) + 0.08 * vp
        g_c = 0.22 * (1.0 - vp) + 0.58 * math.sin(vp * math.pi * 0.85)
        b_c = 0.92 - 0.18 * vp
        ring_line = math.exp(-(((vp * 7.0) % 1.0 - 0.5) / 0.085) ** 2)
        for px_i in range(sz):
            up = (px_i + 0.5) / sz
            spoke_line = math.exp(-(((up * 12.0) % 1.0 - 0.5) / 0.075) ** 2)
            grid = max(ring_line, 0.65 * spoke_line) * 0.55
            idx = (py * sz + px_i) * 4
            px[idx] = min(1.0, r_c + grid * 0.55)
            px[idx + 1] = min(1.0, g_c + grid * 0.85)
            px[idx + 2] = min(1.0, b_c + grid * 0.95)
            px[idx + 3] = 1.0

    img = bpy.data.images.new("GravityWell_BaseColor", width=sz, height=sz, alpha=False)
    img.pixels[:] = px
    img.pack()
    mat = cb.make_image_material("GravityWell_Mat", img, metallic=0.12, roughness=0.32)
    me.materials.append(mat)
    return obj


def build():
    cb.reset_scene(samples=16)

    root = bpy.data.objects.new("Exam114Q19Kit", None)
    bpy.context.collection.objects.link(root)
    root.location = (0.0, 0.0, 0.0)

    earth = build_earth_sphere()
    cutaway = build_earth_core_cutaway()
    iss = build_iss()
    geosat = build_geosat()
    well = build_gravity_well()

    for part in (earth, cutaway, iss, geosat, well):
        part.parent = root

    out_path = os.path.join(cb.REPO_ROOT, "assets", "models", "exam", "114-q19.glb")
    cb.export_glb(out_path, image_quality=72)


if __name__ == "__main__":
    build()
