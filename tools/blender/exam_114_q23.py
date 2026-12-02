# -*- coding: utf-8 -*-
"""
exam_114_q23.py — 114 學測自然第 23 題《太空船的訊號》專用 3D 資產無頭建模、Cycles CPU 烘焙與 GLB 壓縮腳本。
產出：assets/models/exam/114-q23.glb（目標體積 <= 180 KB，Meshopt + WebP 壓縮，0 個 .wasm）

執行方式：
  1. 直接由 Python 啟動（自動檢查 Windows 原生 Commit < 85%，並以低優先權無視窗呼叫 Blender 5.3 `-b -t 3`）：
     python tools/blender/exam_114_q23.py
  2. 由 Blender 5.3 無頭載入：
     "G:\\Claude\\tools\\blender-5.3\\blender.exe" -b -t 3 --factory-startup -P tools/blender/exam_114_q23.py

節點階層（匯出 Y-up 後與 Three.js 座標嚴絲合縫對齊，原點皆在 (0,0,0)）：
  - Exam114Q23Kit（根節點）
    - EarthStation   ：蔚藍立體地球（含海陸雲帶紋理）＋ 地表朝 +X 指向探測船之白色深空監測拋物面接收天線座
    - RecedingProbe  ：持續朝 +X 遠離地球之火星探測太空船（金色隔熱箔六角主艙、深藍太陽能電池雙翼、朝 -X 對準地球之白色高增益發射碟盤、+X 登陸防熱鼻錐與離子推進噴嘴）
    - WaveCrestRing  ：立體同軸圓弧電磁波波前環基準件（供 Three.js 於探測船與地球間依即時 1/(f/f0) 間距實例化排列）
    - SpectrumBar    ：立體光譜紅移基準尺台座（含左藍紫高頻 → 右橙紅低頻連續彩虹光譜帶與 f0 白色基準門柱刻槽）
    - FreqStageGraph ：立體三階段「加速｜等速｜減速」f/f0 - t 展台底座（含兩道階段分隔柱與頂部 f/f0 = 1.0 金色基準橫樑）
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
    "EarthStation",
    "RecedingProbe",
    "WaveCrestRing",
    "SpectrumBar",
    "FreqStageGraph",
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

    out_glb = os.path.join(repo_root, "assets", "models", "exam", "114-q23.glb")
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
        raise SystemExit(f"✗ 114-q23.glb 體積 {kb:.1f} KB 超過 180 KB 上限！")
    print(f"✓ 114-q23.glb 建置成功：{kb:.1f} KB <= 180 KB（耗時 {time.time() - t0:.1f}s，節點：{', '.join(nodes)}）")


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


def _lerp_rgb(c0, c1, t):
    t = max(0.0, min(1.0, t))
    return (
        c0[0] + (c1[0] - c0[0]) * t,
        c0[1] + (c1[1] - c0[1]) * t,
        c0[2] + (c1[2] - c0[2]) * t,
    )


def _make_parabolic_dish(name, radius, depth, dir_sign_x, center_three, mat, rings=7, segs=22):
    """
    建立沿 Three.js X 軸開口之雙面厚度拋物面通訊碟盤：
    dir_sign_x = +1 表示凹面朝向 +X（地球接收站朝向探測船）
    dir_sign_x = -1 表示凹面朝向 -X（探測船發射碟朝向地球）
    """
    cx, cy, cz = center_three
    bm = bmesh.new()
    thick = 0.018
    front_rings = []
    back_rings = []
    for ir in range(rings + 1):
        u = ir / rings
        rr = radius * u
        dx = dir_sign_x * depth * (u * u)
        f_ring = []
        b_ring = []
        for iseg in range(segs):
            ang = 2.0 * math.pi * iseg / segs
            yy = cy + rr * math.cos(ang)
            zz = cz + rr * math.sin(ang)
            f_ring.append(bm.verts.new(t2b(cx + dx, yy, zz)))
            b_ring.append(bm.verts.new(t2b(cx + dx - dir_sign_x * thick, yy, zz)))
        front_rings.append(f_ring)
        back_rings.append(b_ring)

    for ir in range(rings):
        for iseg in range(segs):
            inext = (iseg + 1) % segs
            if ir == 0:
                # 中心頂點扇形避免零面積退化四邊形
                pass
            f00, f01 = front_rings[ir][iseg], front_rings[ir][inext]
            f11, f10 = front_rings[ir + 1][inext], front_rings[ir + 1][iseg]
            b00, b01 = back_rings[ir][iseg], back_rings[ir][inext]
            b11, b10 = back_rings[ir + 1][inext], back_rings[ir + 1][iseg]
            if dir_sign_x > 0:
                bm.faces.new((f00, f01, f11, f10))
                bm.faces.new((b00, b10, b11, b01))
            else:
                bm.faces.new((f00, f10, f11, f01))
                bm.faces.new((b00, b01, b11, b10))

    # 外緣封口環
    for iseg in range(segs):
        inext = (iseg + 1) % segs
        f0, f1 = front_rings[rings][iseg], front_rings[rings][inext]
        b0, b1 = back_rings[rings][iseg], back_rings[rings][inext]
        if dir_sign_x > 0:
            bm.faces.new((f0, b0, b1, f1))
        else:
            bm.faces.new((f0, f1, b1, b0))

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    cb.select_only(obj)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(obj, scale=max(0.25, radius * 2.0))
    obj.data.materials.append(mat)
    return obj


def build_earth_station():
    """建立 EarthStation：蔚藍海陸雲帶地球（半徑 0.52）＋ 地表朝 +X 深空監測拋物面接收天線座。"""
    # 1. 建立地球球體與程序海陸雲紋貼圖
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=0.52, location=t2b(0.0, 0.0, 0.0))
    earth = bpy.context.active_object
    cb.select_only(earth)
    bpy.ops.object.shade_smooth()

    tw, th = 160, 128
    px = [1.0] * (tw * th * 4)
    for py in range(th):
        v = (py + 0.5) / th
        lat = (v - 0.5) * math.pi
        clat = math.cos(lat)
        for px_i in range(tw):
            u = (px_i + 0.5) / tw
            lon = (u - 0.5) * 2.0 * math.pi
            # 多頻大陸輪廓場
            c_val = (
                0.52 * math.sin(2.1 * lon + 0.4) * math.cos(1.8 * lat - 0.2)
                + 0.34 * math.cos(3.7 * lon - 1.1) * math.cos(2.6 * lat + 0.5)
                + 0.22 * math.sin(6.2 * lon + 2.3 * lat)
            ) * clat
            polar = _smoothstep(1.12, 1.42, abs(lat))
            land = _smoothstep(0.08, 0.24, c_val)
            cloud = _smoothstep(0.55, 0.88, 0.5 + 0.5 * math.sin(5.0 * lon - 3.2 * lat + math.sin(3.0 * lon)))

            ocean_col = _lerp_rgb((0.05, 0.26, 0.52), (0.14, 0.54, 0.78), 0.5 + 0.5 * clat)
            land_col = _lerp_rgb((0.20, 0.58, 0.36), (0.56, 0.64, 0.38), _smoothstep(0.22, 0.55, c_val))
            col = _lerp_rgb(ocean_col, land_col, land)
            col = _lerp_rgb(col, (0.93, 0.97, 0.99), max(polar * 0.88, cloud * 0.34))

            idx = (py * tw + px_i) * 4
            px[idx], px[idx + 1], px[idx + 2], px[idx + 3] = col[0], col[1], col[2], 1.0

    e_img = bpy.data.images.new("EarthStation_Src", width=tw, height=th, alpha=False)
    e_img.pixels[:] = px
    e_mat = cb.make_image_material("EarthGlobe_Mat", e_img, metallic=0.06, roughness=0.45)
    earth.data.materials.append(e_mat)

    dish_white = cb.make_solid_material("DSN_DishWhite", (0.94, 0.97, 0.99, 1.0), metallic=0.18, roughness=0.28)
    truss_steel = cb.make_solid_material("DSN_Truss", (0.68, 0.76, 0.84, 1.0), metallic=0.72, roughness=0.30)
    feed_teal = cb.make_solid_material("DSN_Feed", (0.18, 0.88, 0.78, 1.0), metallic=0.35, roughness=0.22)

    parts = [earth]

    # 2. 地表 +X 側深空監控站基座與白色拋物面接收天線（精準朝向 +X 探測船）
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=14, radius=0.085, depth=0.18, location=t2b(0.50, 0.12, 0.0), rotation=(0.0, math.radians(74.0), 0.0)
    )
    pedestal = bpy.context.active_object
    cb.apply_transforms(pedestal, location=False)
    cb.box_uv_project(pedestal, scale=0.25)
    pedestal.data.materials.append(truss_steel)
    parts.append(pedestal)

    dsn_dish = _make_parabolic_dish("DSN_Dish", radius=0.22, depth=0.085, dir_sign_x=1.0, center_three=(0.57, 0.15, 0.0), mat=dish_white)
    parts.append(dsn_dish)

    # 接收饋源支桿與青色高靈敏度饋源頭
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=10, radius=0.016, depth=0.18, location=t2b(0.66, 0.15, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
    )
    feed_rod = bpy.context.active_object
    cb.apply_transforms(feed_rod, location=False)
    cb.box_uv_project(feed_rod, scale=0.2)
    feed_rod.data.materials.append(truss_steel)
    parts.append(feed_rod)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.038, location=t2b(0.75, 0.15, 0.0))
    feed_tip = bpy.context.active_object
    cb.box_uv_project(feed_tip, scale=0.15)
    feed_tip.data.materials.append(feed_teal)
    parts.append(feed_tip)

    station = cb.join_objects(parts, "EarthStation")
    set_origin_zero(station)
    cb.bake_object_to_pbr(station, "EarthStation_Baked", tex_size=160, metallic=0.14, roughness=0.40, ao_strength=0.64)
    bpy.data.images.remove(e_img)
    station.name = "EarthStation"
    station.data.name = "EarthStation_Mesh"
    return station


def build_receding_probe():
    """
    建立 RecedingProbe：持續朝 +X 遠離地球之火星探測太空船
    - 中央金色隔熱箔（MLI）六角主艙
    - +X 船首：火星進入防熱鈍錐鼻罩（標明前進方向朝 +X）
    - -X 船尾：朝向地球接收站之大型潔白高增益拋物面發射天線與雙離子推進器噴口
    - ±Z 雙翼：展開式深藍光澤太陽能電池陣列與銀白金屬桁架
    """
    gold_foil = cb.make_solid_material("ProbeGoldMLI", (0.94, 0.74, 0.26, 1.0), metallic=0.82, roughness=0.26)
    nose_shield = cb.make_solid_material("ProbeHeatShield", (0.28, 0.33, 0.40, 1.0), metallic=0.52, roughness=0.38)
    dish_white = cb.make_solid_material("ProbeDishWhite", (0.95, 0.98, 1.00, 1.0), metallic=0.20, roughness=0.26)
    strut_silver = cb.make_solid_material("ProbeSilver", (0.78, 0.84, 0.90, 1.0), metallic=0.80, roughness=0.25)
    ion_cyan = cb.make_solid_material("ProbeIonGlow", (0.26, 0.92, 0.86, 1.0), metallic=0.25, roughness=0.18)

    # 太陽能板格線程序貼圖
    sw, sh = 64, 64
    spx = [1.0] * (sw * sh * 4)
    for py in range(sh):
        vp = (py + 0.5) / sh
        for px_i in range(sw):
            up = (px_i + 0.5) / sw
            gx = abs((up * 4.0) % 1.0 - 0.5)
            gy = abs((vp * 8.0) % 1.0 - 0.5)
            grid = 1.0 if (gx > 0.44 or gy > 0.43) else 0.0
            col = _lerp_rgb((0.08, 0.26, 0.64), (0.62, 0.80, 0.96), grid * 0.78)
            idx = (py * sw + px_i) * 4
            spx[idx], spx[idx + 1], spx[idx + 2], spx[idx + 3] = col[0], col[1], col[2], 1.0
    sol_img = bpy.data.images.new("SolarCell_Src", width=sw, height=sh, alpha=False)
    sol_img.pixels[:] = spx
    solar_mat = cb.make_image_material("ProbeSolar_Mat", sol_img, metallic=0.45, roughness=0.20)

    parts = []

    # 1. 六角主艙體（沿 X 軸 -0.20 .. +0.22）
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=6, radius=0.18, depth=0.42, location=t2b(0.01, 0.0, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
    )
    bus = bpy.context.active_object
    cb.apply_transforms(bus, location=False)
    cb.add_bevel(bus, width=0.014, segments=1)
    cb.box_uv_project(bus, scale=0.4)
    bus.data.materials.append(gold_foil)
    parts.append(bus)

    # 2. +X 船首火星登陸器隔熱鈍錐罩（朝 +X 前進方向）
    bpy.ops.mesh.primitive_cone_add(
        vertices=18, radius1=0.175, radius2=0.045, depth=0.22, location=t2b(0.33, 0.0, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
    )
    nose = bpy.context.active_object
    cb.apply_transforms(nose, location=False)
    cb.add_bevel(nose, width=0.01, segments=1)
    cb.box_uv_project(nose, scale=0.3)
    nose.data.materials.append(nose_shield)
    parts.append(nose)

    # 3. -X 船尾高增益拋物面發射天線（凹面精準朝向 -X 地球接收站！）
    hga_dish = _make_parabolic_dish("Probe_HGA", radius=0.26, depth=0.095, dir_sign_x=-1.0, center_three=(-0.22, 0.0, 0.0), mat=dish_white)
    parts.append(hga_dish)

    bpy.ops.mesh.primitive_cylinder_add(
        vertices=10, radius=0.018, depth=0.20, location=t2b(-0.32, 0.0, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
    )
    hga_rod = bpy.context.active_object
    cb.apply_transforms(hga_rod, location=False)
    cb.box_uv_project(hga_rod, scale=0.2)
    hga_rod.data.materials.append(strut_silver)
    parts.append(hga_rod)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.036, location=t2b(-0.42, 0.0, 0.0))
    hga_feed = bpy.context.active_object
    cb.box_uv_project(hga_feed, scale=0.15)
    hga_feed.data.materials.append(ion_cyan)
    parts.append(hga_feed)

    # 4. 上下兩具離子推進器噴口（朝 -X 噴射推進，使太空船朝 +X 遠離地球）
    for sy_i in (-0.14, 0.14):
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=12, radius=0.046, depth=0.09, location=t2b(-0.21, sy_i, 0.0), rotation=(0.0, math.pi * 0.5, 0.0)
        )
        thr = bpy.context.active_object
        cb.apply_transforms(thr, location=False)
        cb.box_uv_project(thr, scale=0.15)
        thr.data.materials.append(ion_cyan)
        parts.append(thr)

    # 5. ±Z 對稱展開太陽能電池翼與支撐橫樑
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=10, radius=0.022, depth=1.56, location=t2b(0.02, 0.0, 0.0), rotation=(math.pi * 0.5, 0.0, 0.0)
    )
    boom = bpy.context.active_object
    cb.apply_transforms(boom, location=False)
    cb.box_uv_project(boom, scale=0.5)
    boom.data.materials.append(strut_silver)
    parts.append(boom)

    for sz_w in (-0.52, 0.52):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.02, 0.0, sz_w))
        wing = bpy.context.active_object
        wing.scale = s_t2b(0.24, 0.022, 0.56)
        wing.rotation_euler = (0.0, math.radians(14.0), 0.0)
        cb.apply_transforms(wing, location=False)
        cb.box_uv_project(wing, scale=0.56)
        wing.data.materials.append(solar_mat)
        parts.append(wing)

    probe = cb.join_objects(parts, "RecedingProbe")
    set_origin_zero(probe)
    cb.bake_object_to_pbr(probe, "RecedingProbe_Baked", tex_size=160, metallic=0.54, roughness=0.28, ao_strength=0.66)
    bpy.data.images.remove(sol_img)
    probe.name = "RecedingProbe"
    probe.data.name = "RecedingProbe_Mesh"
    return probe


def build_wave_crest_ring():
    """建立 WaveCrestRing：法線沿 X 軸之立體微拱電磁波波前環基準件（360° 全視角立體可見）。"""
    n_maj, n_min = 28, 10
    r_maj, r_min = 0.32, 0.028
    bm = bmesh.new()
    rings = []
    for i in range(n_maj):
        th = 2.0 * math.pi * i / n_maj
        cy = r_maj * math.cos(th)
        cz = r_maj * math.sin(th)
        # 微朝 -X 地球方向拱起，強化波前傳播立體感
        arch_x = -0.045 * math.cos(th * 0.5) ** 2
        loop_v = []
        for j in range(n_min):
            ph = 2.0 * math.pi * j / n_min
            rr = r_maj + r_min * math.cos(ph)
            vx = arch_x + r_min * math.sin(ph)
            vy = rr * math.cos(th)
            vz = rr * math.sin(th)
            loop_v.append(bm.verts.new(t2b(vx, vy, vz)))
        rings.append(loop_v)

    for i in range(n_maj):
        inext = (i + 1) % n_maj
        for j in range(n_min):
            jnext = (j + 1) % n_min
            bm.faces.new((rings[i][j], rings[inext][j], rings[inext][jnext], rings[i][jnext]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("WaveCrestRing_Mesh")
    bm.to_mesh(me)
    bm.free()

    ring_obj = bpy.data.objects.new("WaveCrestRing", me)
    bpy.context.collection.objects.link(ring_obj)
    cb.select_only(ring_obj)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(ring_obj, scale=0.65)
    set_origin_zero(ring_obj)

    wave_mat = cb.make_solid_material("WaveCrest_SrcMat", (0.52, 0.95, 0.90, 1.0), metallic=0.16, roughness=0.20)
    ring_obj.data.materials.append(wave_mat)
    cb.bake_object_to_pbr(ring_obj, "WaveCrestRing_Baked", tex_size=64, metallic=0.16, roughness=0.20, ao_strength=0.38)
    ring_obj.name = "WaveCrestRing"
    ring_obj.data.name = "WaveCrestRing_Mesh"
    return ring_obj


def build_spectrum_bar():
    """
    建立 SpectrumBar：立體光譜紅移基準尺台座（寬 2.10）
    - 左端 (-X) 藍紫高頻 → 右端 (+X) 橙紅低頻（紅移方向與 2D 詳解圖 100% 一致）
    - 包含靜止發射頻率 f0 白色立體基準門柱槽位（x = -0.22）
    """
    base_metal = cb.make_solid_material("SpecBaseMetal", (0.14, 0.20, 0.28, 1.0), metallic=0.68, roughness=0.34)
    f0_white = cb.make_solid_material("SpecF0Marker", (0.96, 0.98, 1.00, 1.0), metallic=0.25, roughness=0.26)

    # 連續光譜漸層貼圖（左藍紫 → 青 → 綠 → 黃 → 橙 → 右紅）
    stops = [
        (0.00, (0.38, 0.36, 0.82)),
        (0.22, (0.24, 0.62, 0.86)),
        (0.45, (0.22, 0.78, 0.68)),
        (0.66, (0.92, 0.84, 0.34)),
        (0.84, (0.95, 0.56, 0.28)),
        (1.00, (0.90, 0.28, 0.26)),
    ]
    gw, gh = 128, 32
    gpx = [1.0] * (gw * gh * 4)
    for py in range(gh):
        for px_i in range(gw):
            u = (px_i + 0.5) / gw
            c = stops[-1][1]
            for k in range(len(stops) - 1):
                u0, c0 = stops[k]
                u1, c1 = stops[k + 1]
                if u <= u1:
                    c = _lerp_rgb(c0, c1, (u - u0) / (u1 - u0))
                    break
            idx = (py * gw + px_i) * 4
            gpx[idx], gpx[idx + 1], gpx[idx + 2], gpx[idx + 3] = c[0], c[1], c[2], 1.0

    sp_img = bpy.data.images.new("SpectrumStrip_Src", width=gw, height=gh, alpha=False)
    sp_img.pixels[:] = gpx
    sp_mat = cb.make_image_material("SpectrumStrip_Mat", sp_img, metallic=0.12, roughness=0.24)

    parts = []

    # 1. 斜角金屬儀表底座（x: -1.05 .. +1.05, y: -0.09 .. +0.05, z: -0.20 .. +0.20）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, -0.02, 0.0))
    tray = bpy.context.active_object
    tray.scale = s_t2b(2.10, 0.14, 0.40)
    cb.apply_transforms(tray, location=False)
    cb.add_bevel(tray, width=0.018, segments=2)
    cb.box_uv_project(tray, scale=1.0)
    tray.data.materials.append(base_metal)
    parts.append(tray)

    # 2. 立體彩虹光譜長條（直接指定 X 軸線性 UV 對應 0..1 彩虹色帶）
    bm = bmesh.new()
    uv_l = bm.loops.layers.uv.new("UVMap")
    x0, x1 = -0.96, 0.96
    y0, y1 = 0.04, 0.11
    z0, z1 = -0.13, 0.13
    v_corners = [
        bm.verts.new(t2b(x0, y0, z0)),
        bm.verts.new(t2b(x1, y0, z0)),
        bm.verts.new(t2b(x1, y0, z1)),
        bm.verts.new(t2b(x0, y0, z1)),
        bm.verts.new(t2b(x0, y1, z0)),
        bm.verts.new(t2b(x1, y1, z0)),
        bm.verts.new(t2b(x1, y1, z1)),
        bm.verts.new(t2b(x0, y1, z1)),
    ]
    quads = [
        (4, 7, 6, 5),  # 頂面
        (3, 2, 6, 7),  # 前面 (+Z)
        (0, 4, 5, 1),  # 後面 (-Z)
        (0, 3, 7, 4),  # 左端
        (1, 5, 6, 2),  # 右端
    ]
    x_vals = [x0, x1, x1, x0, x0, x1, x1, x0]
    for q in quads:
        f = bm.faces.new([v_corners[idx] for idx in q])
        for lp, vi in zip(f.loops, q):
            u_coord = (x_vals[vi] - x0) / (x1 - x0)
            lp[uv_l].uv = (max(0.02, min(0.98, u_coord)), 0.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me_s = bpy.data.meshes.new("SpecRibbon_Mesh")
    bm.to_mesh(me_s)
    bm.free()
    ribbon = bpy.data.objects.new("SpecRibbon", me_s)
    bpy.context.collection.objects.link(ribbon)
    ribbon.data.materials.append(sp_mat)
    parts.append(ribbon)

    # 3. 靜止頻率 f0 白色基準門框槽位（x = -0.22，對應靜止參考線）
    for sz_m in (-0.155, 0.155):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(-0.22, 0.12, sz_m))
        p_f0 = bpy.context.active_object
        p_f0.scale = s_t2b(0.042, 0.16, 0.042)
        cb.apply_transforms(p_f0, location=False)
        cb.box_uv_project(p_f0, scale=0.2)
        p_f0.data.materials.append(f0_white)
        parts.append(p_f0)

    spec_obj = cb.join_objects(parts, "SpectrumBar")
    set_origin_zero(spec_obj)
    cb.bake_object_to_pbr(spec_obj, "SpectrumBar_Baked", tex_size=144, metallic=0.28, roughness=0.32, ao_strength=0.58)
    bpy.data.images.remove(sp_img)
    spec_obj.name = "SpectrumBar"
    spec_obj.data.name = "SpectrumBar_Mesh"
    return spec_obj


def build_freq_stage_graph():
    """
    建立 FreqStageGraph：立體三階段「加速｜等速｜減速」f/f0 - t 展台底座（寬 3.00）
    - x: -1.50 .. -0.50（第 1 段・加速）、-0.50 .. +0.50（第 2 段・等速）、+0.50 .. +1.50（第 3 段・減速）
    - 兩道階段分隔柱（x = -0.50, +0.50）與左右邊柱
    - 頂部 y = +0.86 金色基準橫樑（代表 f/f0 = 1.0，即靜止頻率 f = f0）
    """
    plinth_dark = cb.make_solid_material("GraphPlinth", (0.12, 0.19, 0.27, 1.0), metallic=0.65, roughness=0.35)
    stage_tile_a = cb.make_solid_material("GraphTileA", (0.09, 0.24, 0.34, 1.0), metallic=0.42, roughness=0.40)
    stage_tile_b = cb.make_solid_material("GraphTileB", (0.11, 0.29, 0.39, 1.0), metallic=0.42, roughness=0.38)
    pillar_steel = cb.make_solid_material("GraphPillar", (0.66, 0.75, 0.84, 1.0), metallic=0.78, roughness=0.28)
    beam_gold = cb.make_solid_material("GraphF0Beam", (0.96, 0.78, 0.30, 1.0), metallic=0.82, roughness=0.24)

    parts = []

    # 1. 展台金屬基座（x: -1.54 .. +1.54, y: -0.09 .. 0.0, z: -0.22 .. +0.22）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, -0.045, 0.0))
    plinth = bpy.context.active_object
    plinth.scale = s_t2b(3.08, 0.09, 0.44)
    cb.apply_transforms(plinth, location=False)
    cb.add_bevel(plinth, width=0.016, segments=2)
    cb.box_uv_project(plinth, scale=1.2)
    plinth.data.materials.append(plinth_dark)
    parts.append(plinth)

    # 2. 三階段檯面分區板與後側微立背板
    for idx_s, (cx_s, mat_s) in enumerate(((-1.0, stage_tile_a), (0.0, stage_tile_b), (1.0, stage_tile_a))):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(cx_s, 0.015, 0.0))
        pad = bpy.context.active_object
        pad.scale = s_t2b(0.95, 0.03, 0.36)
        cb.apply_transforms(pad, location=False)
        cb.box_uv_project(pad, scale=0.6)
        pad.data.materials.append(mat_s)
        parts.append(pad)

    # 3. 左右外框柱與兩道階段分隔柱（x = -1.50, -0.50, +0.50, +1.50）
    for px_s, rad_s in ((-1.50, 0.026), (-0.50, 0.020), (0.50, 0.020), (1.50, 0.026)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=rad_s, depth=0.88, location=t2b(px_s, 0.44, -0.14))
        post = bpy.context.active_object
        cb.apply_transforms(post, location=False)
        cb.box_uv_project(post, scale=0.4)
        post.data.materials.append(pillar_steel)
        parts.append(post)

    # 4. 頂部 y = 0.86 金色 f/f0 = 1.0 基準橫樑（飛行全程青色曲線皆低於此樑！）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, 0.86, -0.06))
    f0_bar = bpy.context.active_object
    f0_bar.scale = s_t2b(3.04, 0.034, 0.18)
    cb.apply_transforms(f0_bar, location=False)
    cb.box_uv_project(f0_bar, scale=0.8)
    f0_bar.data.materials.append(beam_gold)
    parts.append(f0_bar)

    graph_obj = cb.join_objects(parts, "FreqStageGraph")
    set_origin_zero(graph_obj)
    cb.bake_object_to_pbr(graph_obj, "FreqStageGraph_Baked", tex_size=144, metallic=0.56, roughness=0.32, ao_strength=0.62)
    graph_obj.name = "FreqStageGraph"
    graph_obj.data.name = "FreqStageGraph_Mesh"
    return graph_obj


def build():
    cb.reset_scene(samples=16)

    root = bpy.data.objects.new("Exam114Q23Kit", None)
    bpy.context.collection.objects.link(root)
    root.location = (0.0, 0.0, 0.0)

    earth_st = build_earth_station()
    probe = build_receding_probe()
    crest = build_wave_crest_ring()
    spec = build_spectrum_bar()
    graph = build_freq_stage_graph()

    for part in (earth_st, probe, crest, spec, graph):
        part.parent = root

    out_path = os.path.join(cb.REPO_ROOT, "assets", "models", "exam", "114-q23.glb")
    cb.export_glb(out_path, image_quality=74)

    with open(out_path, "rb") as f:
        raw = f.read()
    _, _, _, chunk_len, _ = struct.unpack_from("<IIIII", raw, 0)
    gltf = json.loads(raw[20 : 20 + chunk_len].decode("utf-8"))
    node_names = {n.get("name", "") for n in gltf.get("nodes", []) if n.get("name")}
    assert REQUIRED_NODES.issubset(node_names), f"缺少節點：{REQUIRED_NODES - node_names}"
    print(f"✓ 114-q23.glb 內部節點驗證通過：{sorted(node_names)}")


if __name__ == "__main__":
    build()
