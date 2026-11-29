# -*- coding: utf-8 -*-
"""
ac_generator.py — 交流發電機精密 PBR 器材組無頭建模、Cycles CPU 烘焙與 GLB 壓縮匯出腳本。
產出：assets/models/ac-generator.glb

執行方式：
  1. 直接由 Python 啟動（自動檢查 Windows 原生 Commit < 85%，並以低優先權無視窗呼叫 Blender 5.3 `-b -t 4`）：
     python tools/blender/ac_generator.py
  2. 由 Blender 5.3 無頭載入：
     "G:\\Claude\\tools\\blender-5.3\\blender.exe" -b -t 4 --factory-startup -P tools/blender/ac_generator.py

節點階層（匯出 Y-up 後與 js/ac-generator-3d.js 座標嚴絲合縫對齊）：
  - ACGeneratorKit（根節點）
    - BasePlatform    ：木紋實驗底座與壓鑄金屬邊框（1.0 × 0.34 × 1.0，頂面 y = 0）
    - PoleNorth       ：N 極紅漆定子磁鐵與內凹矽鋼極靴（1.4 × 2.0 × 2.0，極面朝 +X）
    - PoleSouth       ：S 極藍漆定子磁鐵與內凹矽鋼極靴（1.4 × 2.0 × 2.0，極面朝 -X）
    - ArmatureCoil    ：多股密繞漆包紫銅電樞線圈與絕緣骨架（YZ 平面半寬 1.0 × 半長 1.0）
    - SlipRing        ：車削黃銅集電滑環與內圈電木絕緣軸套（外徑 R=0.45，厚 0.25）
    - CommutatorHalf  ：半圓車削黃銅換向器片與絕緣襯套（外徑 R=0.45，厚 0.40，中心朝 +Y）
    - CarbonBrush     ：消光石墨碳刷、黃銅刷握架與壓緊螺絲（接觸端朝 +Y，原點距接觸面 0.18）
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
    flags = (0x08000000 | 0x00004000) if os.name == "nt" else 0  # CREATE_NO_WINDOW | BELOW_NORMAL_PRIORITY_CLASS
    cmd = [blender_exe, "-b", "-t", "4", "--factory-startup", "-P", os.path.abspath(__file__)]
    t0 = time.time()
    proc = subprocess.run(cmd, cwd=repo_root, capture_output=True, text=True, encoding="utf-8", errors="replace", creationflags=flags)
    if proc.returncode != 0:
        print(proc.stdout[-2000:])
        print(proc.stderr[-2000:], file=sys.stderr)
        raise SystemExit(f"✗ Blender 烘焙失敗（結束碼 {proc.returncode}）")

    out_glb = os.path.join(repo_root, "assets", "models", "ac-generator.glb")
    with open(out_glb, "rb") as f:
        data = f.read()
    magic, ver, _, chunk_len, _ = struct.unpack_from("<IIIII", data, 0)
    if magic != 0x46546C67 or ver != 2:
        raise SystemExit("✗ 產出檔案不是有效的 glTF 2.0 GLB")
    gltf = json.loads(data[20 : 20 + chunk_len].decode("utf-8"))
    kb = len(data) / 1024.0
    nodes = [n.get("name", "") for n in gltf.get("nodes", []) if n.get("name")]
    print(f"✓ ac-generator.glb 建置成功：{kb:.1f} KB（耗時 {time.time() - t0:.1f}s，節點：{', '.join(nodes)}）")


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


def build_tube_along_loop(name, pts_3d, radius, ring_segs=8, closed=False):
    """沿 Three.js 座標點列建立平滑圓管 bmesh。"""
    b_pts = [t2b(p[0], p[1], p[2]) for p in pts_3d]
    n = len(b_pts)
    bm = bmesh.new()
    rings = []
    for i in range(n):
        p_prev = b_pts[(i - 1) % n] if closed else b_pts[max(0, i - 1)]
        p_next = b_pts[(i + 1) % n] if closed else b_pts[min(n - 1, i + 1)]
        tx = p_next[0] - p_prev[0]
        ty = p_next[1] - p_prev[1]
        tz = p_next[2] - p_prev[2]
        tl = math.sqrt(tx * tx + ty * ty + tz * tz) or 1.0
        tx, ty, tz = tx / tl, ty / tl, tz / tl
        # 選一個不平行的參考軸求法向（線圈主要在 YZ 平面，即 Blender YZ 平面，故優先取 X 軸）
        ux, uy, uz = (1.0, 0.0, 0.0) if abs(tx) < 0.85 else (0.0, 0.0, 1.0)
        bx = ty * uz - tz * uy
        by = tz * ux - tx * uz
        bz = tx * uy - ty * ux
        bl = math.sqrt(bx * bx + by * by + bz * bz) or 1.0
        bx, by, bz = bx / bl, by / bl, bz / bl
        nx = by * tz - bz * ty
        ny = bz * tx - bx * tz
        nz = bx * ty - by * tx

        cx, cy, cz = b_pts[i]
        ring = []
        for j in range(ring_segs):
            ang = 2.0 * math.pi * j / ring_segs
            ca, sa = math.cos(ang), math.sin(ang)
            vx = cx + radius * (ca * nx + sa * bx)
            vy = cy + radius * (ca * ny + sa * by)
            vz = cz + radius * (ca * nz + sa * bz)
            ring.append(bm.verts.new((vx, vy, vz)))
        rings.append(ring)

    seg_count = n if closed else (n - 1)
    for i in range(seg_count):
        r0 = rings[i]
        r1 = rings[(i + 1) % n]
        for j in range(ring_segs):
            jn = (j + 1) % ring_segs
            bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))

    if not closed and len(rings) >= 2:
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
    return obj


def build_base_platform():
    """建立木紋實驗底座與壓鑄金屬包框（Three.js: 1.0 × 0.34 × 1.0，頂面 y = 0）。"""
    wood_mat = cb.make_polyhaven_wood_material("GenBaseWood", "wood_table_001", uv_scale=1.8, tint=(0.88, 0.78, 0.68), roughness=0.46)
    cast_mat = cb.make_solid_material("GenCastIron", (0.20, 0.23, 0.27, 1.0), metallic=0.62, roughness=0.44)
    foot_mat = cb.make_solid_material("GenRubber", (0.07, 0.07, 0.08, 1.0), metallic=0.0, roughness=0.88)

    parts = []
    # 木紋中心檯面（y: -0.26 .. 0.0）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, -0.13, 0.0))
    core = bpy.context.active_object
    core.scale = s_t2b(0.94, 0.26, 0.94)
    cb.apply_transforms(core, location=False)
    cb.add_bevel(core, width=0.012, segments=2)
    cb.box_uv_project(core, scale=0.8)
    core.data.materials.append(wood_mat)
    parts.append(core)

    # 下方壓鑄金屬底座裙邊（y: -0.31 .. -0.22）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, -0.265, 0.0))
    skirt = bpy.context.active_object
    skirt.scale = s_t2b(1.0, 0.09, 1.0)
    cb.apply_transforms(skirt, location=False)
    cb.add_bevel(skirt, width=0.014, segments=2)
    cb.box_uv_project(skirt, scale=0.8)
    skirt.data.materials.append(cast_mat)
    parts.append(skirt)

    # 四角橡膠腳墊
    for sx in (-0.42, 0.42):
        for sz in (-0.42, 0.42):
            bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.045, depth=0.04, location=t2b(sx, -0.32, sz))
            ft = bpy.context.active_object
            cb.apply_transforms(ft, location=False)
            ft.data.materials.append(foot_mat)
            parts.append(ft)

    base = cb.join_objects(parts, "BasePlatform")
    set_origin_zero(base)
    cb.bake_object_to_pbr(base, "GenBase_Baked", tex_size=256, metallic=0.18, roughness=0.48, ao_strength=0.62)
    return base


def build_magnet_pole(name, paint_rgba, is_north=True):
    """
    建立帶矽鋼內凹極靴與工業倒角的定子磁極：
    Three.js 基準外框：X [-0.7, +0.7]（寬 1.4），Y [-1.0, +1.0]（高 2.0），Z [-1.0, +1.0]（深 2.0）。
    is_north=True 時極靴朝向 +X（x = +0.70）；is_north=False 時極靴朝向 -X（x = -0.70）。
    """
    sgn = 1.0 if is_north else -1.0
    paint_mat = cb.make_solid_material(name + "_Paint", paint_rgba, metallic=0.22, roughness=0.38)
    shoe_mat = cb.make_solid_material(name + "_SteelShoe", (0.58, 0.62, 0.68, 1.0), metallic=0.82, roughness=0.30)
    bolt_mat = cb.make_solid_material(name + "_Bolt", (0.78, 0.81, 0.86, 1.0), metallic=0.90, roughness=0.22)

    parts = []
    # 1. 烤漆磁鐵主體（佔外半段 1.06 寬）
    body_cx = -sgn * 0.17
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(body_cx, 0.0, 0.0))
    body = bpy.context.active_object
    body.scale = s_t2b(1.06, 1.96, 1.96)
    cb.apply_transforms(body, location=False)
    cb.add_bevel(body, width=0.045, segments=2)
    cb.box_uv_project(body, scale=1.5)
    body.data.materials.append(paint_mat)
    parts.append(body)

    # 2. 內側矽鋼導磁極靴（x 從 +0.34 到 +0.70，內側帶微凹弧面貼合電樞掃掠區）
    bm = bmesh.new()
    ny_steps = 12
    x_outer = sgn * 0.34
    z_vals = [-0.98, 0.98]
    grid = []
    for zv in z_vals:
        col = []
        for k in range(ny_steps + 1):
            u = -1.0 + 2.0 * k / ny_steps
            yv = u * 0.99
            # 極面微凹弧形：中央 x = 0.70，上下邊緣略突至 0.70（或中央略退至 0.65 讓氣隙更像真實圓弧極靴，同時不碰電樞！）
            # 注意電樞半徑 hw，氣隙 GE.gap = hw + 0.6，所以極面絕不可超過 sgn * 0.70！中央凹進 0.63 最真實安全！
            arch = 0.07 * (u * u)
            x_inner = sgn * (0.63 + arch)
            col.append((bm.verts.new(t2b(x_outer, yv, zv)), bm.verts.new(t2b(x_inner, yv, zv))))
        grid.append(col)

    for k in range(ny_steps):
        o00, i00 = grid[0][k]
        o01, i01 = grid[0][k + 1]
        o10, i10 = grid[1][k]
        o11, i11 = grid[1][k + 1]
        # 前後端面、內弧極面、外貼合面
        bm.faces.new((o00, i00, i01, o01))
        bm.faces.new((o11, i11, i10, o10))
        bm.faces.new((i00, i10, i11, i01))
        bm.faces.new((o01, o11, o10, o00))
    # 上下封蓋
    bm.faces.new((grid[0][0][0], grid[1][0][0], grid[1][0][1], grid[0][0][1]))
    bm.faces.new((grid[0][-1][1], grid[1][-1][1], grid[1][-1][0], grid[0][-1][0]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name + "_ShoeMesh")
    bm.to_mesh(me)
    bm.free()
    shoe = bpy.data.objects.new(name + "_Shoe", me)
    bpy.context.collection.objects.link(shoe)
    cb.add_bevel(shoe, width=0.022, segments=2)
    cb.box_uv_project(shoe, scale=1.5)
    shoe.data.materials.append(shoe_mat)
    parts.append(shoe)

    # 3. 頂面兩顆固定內六角螺栓裝飾
    for sz in (-0.58, 0.58):
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.085, depth=0.06, location=t2b(body_cx, 0.99, sz))
        bt = bpy.context.active_object
        cb.apply_transforms(bt, location=False)
        bt.data.materials.append(bolt_mat)
        parts.append(bt)

    pole = cb.join_objects(parts, name)
    set_origin_zero(pole)
    cb.bake_object_to_pbr(pole, name + "_Baked", tex_size=256, metallic=0.30, roughness=0.38, ao_strength=0.58)
    return pole


def build_armature_coil():
    """
    建立多股密繞漆包紫銅電樞線圈與絕緣繞線骨架（Three.js YZ 平面：半寬 hw = 1.0，半長 hl = 1.0）。
    前端短邊（z = +1.0）在 y ∈ [-0.12, +0.12] 處留出引線開口，與動點路徑與引線完美接合。
    """
    copper_mat = cb.make_solid_material("ArmatureCopper", (0.83, 0.44, 0.17, 1.0), metallic=0.86, roughness=0.25)
    dark_cu_mat = cb.make_solid_material("ArmatureCopperInner", (0.68, 0.33, 0.12, 1.0), metallic=0.82, roughness=0.30)
    frame_mat = cb.make_solid_material("BobbinInsulator", (0.16, 0.18, 0.22, 1.0), metallic=0.10, roughness=0.62)

    parts = []

    def rounded_open_rect_pts(x_off, y_scale, z_scale, corner_r=0.12):
        """從前端下引線口 (y=-0.12, z=+1) 順著下長邊 -> 後短邊 -> 上長邊 -> 前端上引線口 (y=+0.12, z=+1)。"""
        pts = []
        # 起點：前短邊下段 (y: -0.12 -> -(y_scale - cr), z = +z_scale)
        pts.append((x_off, -0.12, z_scale))
        pts.append((x_off, -(y_scale - corner_r), z_scale))
        # 右下圓角 (y = -y_scale, z = +z_scale)
        for k in range(1, 5):
            a = math.pi * 0.5 * k / 5.0
            pts.append((x_off, -(y_scale - corner_r) - corner_r * math.sin(a), (z_scale - corner_r) + corner_r * math.cos(a)))
        # 下長邊往後 (z: + -> -)
        pts.append((x_off, -y_scale, -(z_scale - corner_r)))
        # 後下圓角
        for k in range(1, 6):
            a = math.pi * 0.5 * k / 5.0
            pts.append((x_off, -(y_scale - corner_r) - corner_r * math.cos(a), -(z_scale - corner_r) - corner_r * math.sin(a)))
        # 後短邊往上 (y: - -> +)
        pts.append((x_off, (y_scale - corner_r), -z_scale))
        # 後上圓角
        for k in range(1, 6):
            a = math.pi * 0.5 * k / 5.0
            pts.append((x_off, (y_scale - corner_r) + corner_r * math.sin(a), -(z_scale - corner_r) - corner_r * math.cos(a)))
        # 上長邊往前 (z: - -> +)
        pts.append((x_off, y_scale, (z_scale - corner_r)))
        # 前上圓角
        for k in range(1, 6):
            a = math.pi * 0.5 * k / 5.0
            pts.append((x_off, (y_scale - corner_r) + corner_r * math.cos(a), (z_scale - corner_r) + corner_r * math.sin(a)))
        # 終點：前短邊上段回到引線口 y = +0.12
        pts.append((x_off, 0.12, z_scale))
        return pts

    # 6 股多層密繞漆包銅線（3 排 X × 2 層徑向），呈現真實厚實的多匝線圈束
    wire_r = 0.042
    for ix, dx in enumerate((-0.068, 0.0, 0.068)):
        for ir, dr in enumerate((-0.036, 0.036)):
            pts = rounded_open_rect_pts(dx, 1.0 + dr, 1.0 + dr * 0.65, corner_r=0.11)
            strand = build_tube_along_loop(f"Strand_{ix}_{ir}", pts, radius=wire_r, ring_segs=8, closed=False)
            cb.box_uv_project(strand, scale=0.6)
            strand.data.materials.append(copper_mat if ir == 1 else dark_cu_mat)
            parts.append(strand)

    # 4 道黑色絕緣束線夾環（固定多股銅線束，轉動時視覺立體感極強）
    for sy, sz, rot_axis in [(1.0, -0.45, "Z"), (1.0, 0.45, "Z"), (-1.0, -0.45, "Z"), (-1.0, 0.45, "Z")]:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, sy, sz))
        clip = bpy.context.active_object
        clip.scale = s_t2b(0.24, 0.18, 0.09)
        cb.apply_transforms(clip, location=False)
        cb.add_bevel(clip, width=0.015, segments=2)
        cb.box_uv_project(clip, scale=0.3)
        clip.data.materials.append(frame_mat)
        parts.append(clip)

    # 前後端轉軸絕緣軸套支撐環（讓線圈物理上穩固安裝在轉軸上，而非懸空）
    for sz in (-1.0, 1.0):
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.16, depth=0.14, location=t2b(0.0, 0.0, sz), rotation=(math.pi * 0.5, 0.0, 0.0))
        hub = bpy.context.active_object
        cb.apply_transforms(hub, location=False)
        cb.box_uv_project(hub, scale=0.3)
        hub.data.materials.append(frame_mat)
        parts.append(hub)

    coil = cb.join_objects(parts, "ArmatureCoil")
    set_origin_zero(coil)
    cb.bake_object_to_pbr(coil, "ArmatureCoil_Baked", tex_size=512, metallic=0.78, roughness=0.28, ao_strength=0.62)
    return coil


def build_slip_ring():
    """車削黃銅集電滑環＋內圈黑色電木絕緣套（外徑 R=0.45，厚 0.25，中心在原點，軸線沿 Three.js Z）。"""
    brass_mat = cb.make_solid_material("SlipRingBrass", (0.86, 0.69, 0.30, 1.0), metallic=0.88, roughness=0.22)
    insul_mat = cb.make_solid_material("SlipRingBakelite", (0.12, 0.13, 0.15, 1.0), metallic=0.05, roughness=0.65)

    parts = []
    # 外圈黃銅環（R: 0.31 .. 0.45，Z 厚 0.25）
    bm = bmesh.new()
    segs = 44
    profile = [(0.31, -0.125), (0.435, -0.125), (0.45, -0.105), (0.45, 0.105), (0.435, 0.125), (0.31, 0.125)]
    rings = []
    for i in range(segs):
        a = 2.0 * math.pi * i / segs
        ca, sa = math.cos(a), math.sin(a)
        rings.append([bm.verts.new(t2b(r * ca, r * sa, tz)) for (r, tz) in profile])
    np = len(profile)
    for i in range(segs):
        r0, r1 = rings[i], rings[(i + 1) % segs]
        for j in range(np - 1):
            bm.faces.new((r0[j], r1[j], r1[j + 1], r0[j + 1]))
        bm.faces.new((r0[np - 1], r1[np - 1], r1[0], r0[0]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("SlipRingOuter_Mesh")
    bm.to_mesh(me)
    bm.free()
    outer = bpy.data.objects.new("SlipRingOuter", me)
    bpy.context.collection.objects.link(outer)
    cb.select_only(outer)
    bpy.ops.object.shade_smooth()
    cb.box_uv_project(outer, scale=0.4)
    outer.data.materials.append(brass_mat)
    parts.append(outer)

    # 內圈黑色電木絕緣套（R=0.315，厚 0.29，略凸出兩側防止短路）
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.315, depth=0.29, location=(0.0, 0.0, 0.0), rotation=(math.pi * 0.5, 0.0, 0.0))
    sleeve = bpy.context.active_object
    cb.apply_transforms(sleeve, location=False)
    cb.add_bevel(sleeve, width=0.012, segments=2)
    cb.box_uv_project(sleeve, scale=0.4)
    sleeve.data.materials.append(insul_mat)
    parts.append(sleeve)

    ring = cb.join_objects(parts, "SlipRing")
    set_origin_zero(ring)
    cb.bake_object_to_pbr(ring, "SlipRing_Baked", tex_size=256, metallic=0.72, roughness=0.28, ao_strength=0.52)
    return ring


def build_commutator_half():
    """
    半圓弧黃銅換向器片＋內圈絕緣襯套（外徑 R=0.45，厚 0.40，中心朝 Three.js +Y，缺口位於 ±X）。
    對齊 ac-generator-3d.js：θ = 0 時兩片中心在 ±Y，缺口沿 ±X 對準左右電刷。
    """
    brass_mat = cb.make_solid_material("CommBrass", (0.85, 0.67, 0.29, 1.0), metallic=0.88, roughness=0.24)
    insul_mat = cb.make_solid_material("CommInsul", (0.13, 0.14, 0.17, 1.0), metallic=0.05, roughness=0.65)

    gap_a = 0.22
    a0 = gap_a * 0.5
    a1 = math.pi - gap_a * 0.5
    steps = 24
    r_in, r_out, hz = 0.31, 0.45, 0.20

    bm = bmesh.new()
    slices = []
    for i in range(steps + 1):
        a = a0 + (a1 - a0) * i / steps
        ca, sa = math.cos(a), math.sin(a)
        # 在 Three.js XY 平面上，a ∈ (0, π) 對應 y = r*sin(a) > 0（上半圓片）
        pts_slice = [
            t2b(r_in * ca, r_in * sa, -hz),
            t2b(r_out * ca, r_out * sa, -hz),
            t2b(r_out * ca, r_out * sa, hz),
            t2b(r_in * ca, r_in * sa, hz),
        ]
        slices.append([bm.verts.new(p) for p in pts_slice])

    for i in range(steps):
        s0, s1 = slices[i], slices[i + 1]
        for j in range(4):
            jn = (j + 1) % 4
            bm.faces.new((s0[j], s1[j], s1[jn], s0[jn]))
    # 封閉左右切口端面
    bm.faces.new((slices[0][3], slices[0][2], slices[0][1], slices[0][0]))
    bm.faces.new((slices[-1][0], slices[-1][1], slices[-1][2], slices[-1][3]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("CommArc_Mesh")
    bm.to_mesh(me)
    bm.free()
    arc_obj = bpy.data.objects.new("CommArc", me)
    bpy.context.collection.objects.link(arc_obj)
    cb.add_bevel(arc_obj, width=0.012, segments=2)
    cb.box_uv_project(arc_obj, scale=0.4)
    arc_obj.data.materials.append(brass_mat)

    # 內圈半圓電木襯套
    bm2 = bmesh.new()
    s_ins = []
    for i in range(steps + 1):
        a = (a0 * 0.4) + (math.pi - a0 * 0.8) * i / steps
        ca, sa = math.cos(a), math.sin(a)
        pts_s = [
            t2b(0.13 * ca, 0.13 * sa, -hz * 1.08),
            t2b(0.312 * ca, 0.312 * sa, -hz * 1.08),
            t2b(0.312 * ca, 0.312 * sa, hz * 1.08),
            t2b(0.13 * ca, 0.13 * sa, hz * 1.08),
        ]
        s_ins.append([bm2.verts.new(p) for p in pts_s])
    for i in range(steps):
        s0, s1 = s_ins[i], s_ins[i + 1]
        for j in range(4):
            jn = (j + 1) % 4
            bm2.faces.new((s0[j], s1[j], s1[jn], s0[jn]))
    bm2.faces.new((s_ins[0][3], s_ins[0][2], s_ins[0][1], s_ins[0][0]))
    bm2.faces.new((s_ins[-1][0], s_ins[-1][1], s_ins[-1][2], s_ins[-1][3]))
    bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces)
    me2 = bpy.data.meshes.new("CommCore_Mesh")
    bm2.to_mesh(me2)
    bm2.free()
    core_obj = bpy.data.objects.new("CommCore", me2)
    bpy.context.collection.objects.link(core_obj)
    cb.box_uv_project(core_obj, scale=0.4)
    core_obj.data.materials.append(insul_mat)

    comm = cb.join_objects([arc_obj, core_obj], "CommutatorHalf")
    set_origin_zero(comm)
    cb.bake_object_to_pbr(comm, "CommHalf_Baked", tex_size=256, metallic=0.72, roughness=0.28, ao_strength=0.52)
    return comm


def build_carbon_brush():
    """
    消光石墨碳刷＋黃銅刷握方筒＋底部接線端子（接觸面位於 Three.js y = +0.18，朝 +Y 壓向滑環）。
    """
    carbon_mat = cb.make_solid_material("GraphiteCarbon", (0.16, 0.17, 0.19, 1.0), metallic=0.12, roughness=0.82)
    holder_mat = cb.make_solid_material("BrushHolderBrass", (0.80, 0.63, 0.27, 1.0), metallic=0.86, roughness=0.28)

    parts = []
    # 石墨碳刷本體（y: -0.06 .. +0.18）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, 0.06, 0.0))
    blk = bpy.context.active_object
    blk.scale = s_t2b(0.20, 0.24, 0.18)
    cb.apply_transforms(blk, location=False)
    cb.add_bevel(blk, width=0.012, segments=2)
    cb.box_uv_project(blk, scale=0.3)
    blk.data.materials.append(carbon_mat)
    parts.append(blk)

    # 黃銅刷握外套筒（y: -0.17 .. +0.04）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(0.0, -0.065, 0.0))
    sleeve = bpy.context.active_object
    sleeve.scale = s_t2b(0.26, 0.21, 0.23)
    cb.apply_transforms(sleeve, location=False)
    cb.add_bevel(sleeve, width=0.014, segments=2)
    cb.box_uv_project(sleeve, scale=0.3)
    sleeve.data.materials.append(holder_mat)
    parts.append(sleeve)

    # 底部滾花黃銅接線螺絲柱（y: -0.27 .. -0.17）
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.065, depth=0.11, location=t2b(0.0, -0.22, 0.0))
    term = bpy.context.active_object
    cb.apply_transforms(term, location=False)
    cb.box_uv_project(term, scale=0.3)
    term.data.materials.append(holder_mat)
    parts.append(term)

    brush = cb.join_objects(parts, "CarbonBrush")
    set_origin_zero(brush)
    cb.bake_object_to_pbr(brush, "CarbonBrush_Baked", tex_size=256, metallic=0.45, roughness=0.52, ao_strength=0.58)
    return brush


def build():
    cb.reset_scene(samples=16)

    root = bpy.data.objects.new("ACGeneratorKit", None)
    bpy.context.collection.objects.link(root)
    root.location = (0.0, 0.0, 0.0)

    base = build_base_platform()
    pole_n = build_magnet_pole("PoleNorth", (0.82, 0.19, 0.17, 1.0), is_north=True)
    pole_s = build_magnet_pole("PoleSouth", (0.16, 0.38, 0.78, 1.0), is_north=False)
    coil = build_armature_coil()
    slip = build_slip_ring()
    comm = build_commutator_half()
    brush = build_carbon_brush()

    for part in (base, pole_n, pole_s, coil, slip, comm, brush):
        part.parent = root

    out_path = os.path.join(cb.REPO_ROOT, "assets", "models", "ac-generator.glb")
    cb.export_glb(out_path, image_quality=80)


if __name__ == "__main__":
    build()
