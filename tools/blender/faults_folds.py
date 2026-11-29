# -*- coding: utf-8 -*-
"""
faults_folds.py — 「地質構造：斷層、褶皺與應力」寫實岩層、斷層擦痕與標本台座 Blender 5.3 無頭烘焙腳本。

產出：assets/models/faults-folds.glb（單檔目標 ≤ 500 KB，遠低於單站 1.5 MB 上限，Meshopt + WebP 壓縮）

硬約束（對齊實驗室主串與小幫手規範）：
1. 每次執行烘焙前，先以 Windows 原生 Psapi GetPerformanceInfo 查驗 CommitTotal / CommitLimit < 85.0% 才放行。
2. 一律以 `G:\\Claude\\tools\\blender-5.3\\blender.exe -b -t 4` 無視窗背景模式 + 低優先權（BELOW_NORMAL_PRIORITY_CLASS）執行。
3. 強制鎖定 Cycles `CPU` 裝置（compute_device_type = 'NONE'），0% 觸碰獨立顯示卡 RTX 4070。
4. 模型階層（匯出標準 glTF Y-up，於 Three.js Z-up 場景繞 X 軸轉 +90° 即可 1:1 對齊東 +X、北 +Y、上 +Z）：
   - FaultsFoldsAssets（根節點）
     - SpecimenPlinth  ：地質博物館斜切深色玄武岩標本台座（含四角金屬護角與岩塊底部接觸陰影 AO 烘焙）
     - CompassRose     ：立體雙色指北羅盤徽章（紅銅指北劍針 + 銀灰指南針 + 方位刻度環）
     - ArrowShaft      ：單位尺寸精密立體應力箭頭軸桿（底 z=0 至頂 z=1，半徑 1）
     - ArrowHead       ：單位尺寸流線倒角立體應力箭頭錐頭（底 z=0 至頂 z=1，底半徑 1）
     - StrataSpecimen  ：承載 Cycles CPU 烘焙之 16 帶寫實地層岩性柱貼圖（14 層軟硬互層沉積岩 + 花崗片麻岩基盤 + 火成岩脈，含層界差異風化凹槽 AO）
     - SlickensideSpec ：承載 Cycles CPU 烘焙之寫實斷層擦痕（slickensides）、階步溝槽與摩擦方解石線理貼圖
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

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

BLENDER_EXE = os.environ.get("BLENDER_53_EXE", r"G:\Claude\tools\blender-5.3\blender.exe")
HERE = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT_GLB = os.path.join(REPO_ROOT, "assets", "models", "faults-folds.glb")


class PERFORMANCE_INFORMATION(ctypes.Structure):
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


def get_native_commit():
    """以 Windows Psapi GetPerformanceInfo 讀取原生記憶體承諾量百分比。"""
    if os.name != "nt":
        return 0.0, 0.0, 0.0
    pi = PERFORMANCE_INFORMATION()
    pi.cb = ctypes.sizeof(PERFORMANCE_INFORMATION)
    ok = ctypes.windll.psapi.GetPerformanceInfo(ctypes.byref(pi), pi.cb)
    if not ok or pi.CommitLimit == 0:
        raise RuntimeError("無法讀取 Windows 原生 GetPerformanceInfo Commit 指標")
    used_gb = (pi.CommitTotal * pi.PageSize) / (1024 ** 3)
    lim_gb = (pi.CommitLimit * pi.PageSize) / (1024 ** 3)
    pct = 100.0 * pi.CommitTotal / pi.CommitLimit
    return pct, used_gb, lim_gb


def enforce_low_priority_and_commit_guard(threshold=85.0):
    """確認原生 Commit < 85% 並將目前處理序設為 BELOW_NORMAL_PRIORITY_CLASS。"""
    pct, used_gb, lim_gb = get_native_commit()
    now_s = time.strftime("%H:%M:%S")
    if pct >= threshold:
        raise SystemExit(
            f"[{now_s}] 暫停烘焙：原生 Commit {pct:.2f}%（{used_gb:.2f}/{lim_gb:.2f} GB）≥ {threshold:.1f}% 安全門檻"
        )
    print(f"[{now_s}] ✓ 原生 Commit {pct:.2f}%（{used_gb:.2f}/{lim_gb:.2f} GB）< {threshold:.1f}%，通過安全預檢", flush=True)
    if os.name == "nt":
        try:
            handle = ctypes.windll.kernel32.GetCurrentProcess()
            ctypes.windll.kernel32.SetPriorityClass(handle, 0x00004000)  # BELOW_NORMAL_PRIORITY_CLASS
        except Exception:
            pass


def srgb_to_linear(c):
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def hex_to_linear_rgba(h, scale=1.0):
    h = h.strip().lstrip("#")
    r = int(h[0:2], 16) / 255.0
    g = int(h[2:4], 16) / 255.0
    b = int(h[4:6], 16) / 255.0
    return (
        min(1.0, srgb_to_linear(min(1.0, r * scale))),
        min(1.0, srgb_to_linear(min(1.0, g * scale))),
        min(1.0, srgb_to_linear(min(1.0, b * scale))),
        1.0,
    )


def build_in_blender():
    import bmesh
    import bpy

    sys.path.insert(0, HERE)
    import common_bake as cb

    enforce_low_priority_and_commit_guard(85.0)
    scene = cb.reset_scene(samples=24)
    # 調整 AO 距離以凸顯岩層層界凹槽、擦痕溝槽與底座接觸陰影
    scene.world.light_settings.distance = 0.22

    root = bpy.data.objects.new("FaultsFoldsAssets", None)
    bpy.context.collection.objects.link(root)
    root.location = (0.0, 0.0, 0.0)

    # 檢查 Poly Haven CC0 礦物顆粒材質（若離線則自動退回純程序節點）
    concrete_diff = os.path.join(cb.POLYHAVEN_ROOT, "textures", "concrete_floor_02", "diff_1k.jpg")
    if not os.path.exists(concrete_diff):
        concrete_diff = os.path.join(cb.POLYHAVEN_ROOT, "textures", "concrete_floor_02", "diff_2k.jpg")
    ph_img = bpy.data.images.load(concrete_diff, check_existing=True) if os.path.exists(concrete_diff) else None

    # =========================================================================
    # 1. 16 帶寫實地質岩性柱烘焙板（0..13 沉積岩層、14 花崗片麻岩基盤、15 火成岩脈）
    #    對齊 faults-folds-core.js 與圖例色票，烘焙真實差異風化層階 AO 與沉積紋理
    # =========================================================================
    LAYER_HEX = [
        "#f2dfae",  # 0  細粒石英砂岩（交錯層理）
        "#c7b088",  # 1  鈣質粉砂岩（水平薄層理）
        "#e6c592",  # 2  中粒長石砂岩（厚層塊狀）
        "#9db497",  # 3  海相灰綠頁岩（緻密頁理）
        "#efd3a2",  # 4  淺海生物碎屑灰岩／鈣質砂岩
        "#b79f7c",  # 5  泥質粉砂岩（微韻律互層）
        "#d8bf8b",  # 6  含礫粗砂岩（河道沉積顆粒）
        "#a2b6a6",  # 7  深水綠泥石頁岩（細薄紋層）
        "#e5cb9b",  # 8  風成／濱海交錯層石英砂岩
        "#b09776",  # 9  暗褐炭質泥岩／頁岩
        "#dac291",  # 10 白雲質灰岩／砂質灰岩（垂直微節理）
        "#97ab9a",  # 11 矽質灰綠泥岩（薄互層）
        "#e1c08b",  # 12 底部粗粒長石砂岩
        "#a68f74",  # 13 基底礫質泥砂岩
        "#c79aa0",  # 14 BASE 深部花崗片麻岩結晶基盤
        "#9f1239",  # 15 DIKE 年輕侵入輝綠／玄武斑岩脈（含冷凝邊與柱狀節理）
    ]

    def make_rock_band_material(idx, hex_col):
        mat = bpy.data.materials.new(name=f"RockBandMat_{idx:02d}")
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.inputs["Metallic"].default_value = 0.0
        bsdf.inputs["Roughness"].default_value = 0.86
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

        uv_node = nt.nodes.new("ShaderNodeUVMap")
        uv_node.uv_map = "UVMap"

        # X 方向做圓柱週期映射（cos(2πu), sin(2πu), v）確保左右無縫銜接（Seamless Horizontal Tile）！
        # 我們直接以高頻多尺度 3D 紋理搭配週期 X 縮放，讓水平沉積層理自然延伸
        mapping = nt.nodes.new("ShaderNodeMapping")
        if idx < 14:
            is_shale = (idx % 2 == 1)
            # 沉積岩：水平拉長形成清晰沉積紋層（lamination）與微交錯層理
            mapping.inputs["Scale"].default_value = (3.5, 28.0 if is_shale else 13.0, 1.0)
            mapping.inputs["Location"].default_value = (idx * 3.17, idx * 1.73, 0.0)
        elif idx == 14:
            # 花崗片麻岩基盤：等向偏斜結晶片麻理
            mapping.inputs["Scale"].default_value = (9.0, 11.0, 1.0)
            mapping.inputs["Rotation"].default_value = (0.0, 0.0, 0.38)
        else:
            # 火成岩脈：緻密斑晶與橫向冷卻節理
            mapping.inputs["Scale"].default_value = (12.0, 9.0, 1.0)
        nt.links.new(uv_node.outputs["UV"], mapping.inputs["Vector"])

        # 主層理波紋 + 礦物顆粒雜訊
        wave = nt.nodes.new("ShaderNodeTexWave")
        wave.wave_type = "BANDS"
        wave.bands_direction = "Y"
        wave.wave_profile = "SIN"
        wave.inputs["Scale"].default_value = 4.2 if (idx < 14 and idx % 2 == 1) else (2.4 if idx < 14 else 1.6)
        wave.inputs["Distortion"].default_value = 2.6 if idx < 14 else (6.5 if idx == 14 else 3.2)
        wave.inputs["Detail"].default_value = 5.0
        wave.inputs["Detail Scale"].default_value = 3.0
        nt.links.new(mapping.outputs["Vector"], wave.inputs["Vector"])

        grain_map = nt.nodes.new("ShaderNodeMapping")
        grain_map.inputs["Scale"].default_value = (22.0, 22.0, 22.0)
        grain_map.inputs["Location"].default_value = (idx * 5.1, idx * 2.9, 0.0)
        nt.links.new(uv_node.outputs["UV"], grain_map.inputs["Vector"])

        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 18.0 if idx != 6 else 11.0
        noise.inputs["Detail"].default_value = 8.0
        noise.inputs["Roughness"].default_value = 0.68
        nt.links.new(grain_map.outputs["Vector"], noise.inputs["Vector"])

        vor = nt.nodes.new("ShaderNodeTexVoronoi")
        vor.feature = "DISTANCE_TO_EDGE"
        vor.inputs["Scale"].default_value = 14.0 if idx >= 14 else (9.0 if idx % 2 == 0 else 16.0)
        nt.links.new(grain_map.outputs["Vector"], vor.inputs["Vector"])

        # 混合層紋、礦物顆粒與微節理裂隙成單一明暗調變因子 [0.76 ~ 1.16]
        mix1 = nt.nodes.new("ShaderNodeMix")
        mix1.data_type = "FLOAT"
        mix1.inputs["Factor"].default_value = 0.45 if idx < 14 else 0.72
        nt.links.new(wave.outputs["Fac"], mix1.inputs["A"])
        nt.links.new(noise.outputs["Fac"], mix1.inputs["B"])

        # 節理細暗線：Voronoi 邊緣距離很小時壓暗
        crack_ramp = nt.nodes.new("ShaderNodeValToRGB")
        crack_ramp.color_ramp.elements[0].position = 0.0
        crack_ramp.color_ramp.elements[0].color = (0.58, 0.58, 0.58, 1.0)
        crack_ramp.color_ramp.elements[1].position = 0.09 if idx != 15 else 0.14
        crack_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
        nt.links.new(vor.outputs["Distance"], crack_ramp.inputs["Fac"])

        # 將調變因子映射至深淺雙色（嚴格以圖例色為中心，保留自然礦物色差）
        col_ramp = nt.nodes.new("ShaderNodeValToRGB")
        c_dark = hex_to_linear_rgba(hex_col, 0.80 if idx < 15 else 0.72)
        c_light = hex_to_linear_rgba(hex_col, 1.12 if idx < 15 else 1.18)
        col_ramp.color_ramp.elements[0].position = 0.12
        col_ramp.color_ramp.elements[0].color = c_dark
        col_ramp.color_ramp.elements[1].position = 0.88
        col_ramp.color_ramp.elements[1].color = c_light
        nt.links.new(mix1.outputs["Result"], col_ramp.inputs["Fac"])

        # 若有 Poly Haven 真實礦物孔隙貼圖，輕量疊加細節（不破壞色相）
        base_out = col_ramp.outputs["Color"]
        if ph_img is not None:
            ph_map = nt.nodes.new("ShaderNodeMapping")
            ph_map.inputs["Scale"].default_value = (4.0, 1.5, 1.0)
            ph_map.inputs["Location"].default_value = (idx * 0.37, idx * 0.19, 0.0)
            nt.links.new(uv_node.outputs["UV"], ph_map.inputs["Vector"])
            ph_tex = nt.nodes.new("ShaderNodeTexImage")
            ph_tex.image = ph_img
            nt.links.new(ph_map.outputs["Vector"], ph_tex.inputs["Vector"])

            ph_mix = nt.nodes.new("ShaderNodeMix")
            ph_mix.data_type = "RGBA"
            ph_mix.blend_type = "OVERLAY"
            ph_mix.inputs["Factor"].default_value = 0.24
            nt.links.new(base_out, ph_mix.inputs["A"])
            nt.links.new(ph_tex.outputs["Color"], ph_mix.inputs["B"])
            base_out = ph_mix.outputs["Result"]

        # 乘上微節理裂隙暗紋
        crack_mul = nt.nodes.new("ShaderNodeMix")
        crack_mul.data_type = "RGBA"
        crack_mul.blend_type = "MULTIPLY"
        crack_mul.inputs["Factor"].default_value = 0.65 if idx % 2 == 0 or idx >= 14 else 0.32
        nt.links.new(base_out, crack_mul.inputs["A"])
        nt.links.new(crack_ramp.outputs["Color"], crack_mul.inputs["B"])
        nt.links.new(crack_mul.outputs["Result"], bsdf.inputs["Base Color"])
        return mat

    # 建立真實具凹凸層階的 16 帶立體岩壁供烘焙（烘焙目標 UV 1:1 滿版覆蓋 [0,1]×[0,1]）
    # 為讓 BakeUV 精準落在每一條水平帶 v ∈ [1-(idx+1)/16, 1-idx/16] 且完全零歪斜，
    # 我們建立一個細分平面並在 Z 方向刻出真實軟硬岩層凹凸階梯與層間縫隙溝槽，讓 Cycles AO 烘出真實立體層界陰影！
    bm_s = bmesh.new()
    nx_s = 64
    ny_per_band = 8
    ny_s = 16 * ny_per_band
    W_S, H_S = 4.0, 4.0

    verts_grid = []
    for j in range(ny_s + 1):
        v_norm = j / ny_s  # 0 (bottom, idx=15) -> 1 (top, idx=0)
        band_f = (1.0 - v_norm) * 16.0
        band_idx = min(15, max(0, int(band_f)))
        local_t = band_f - band_idx  # 0 ~ 1 within band
        # 計算真實幾何層階高度 dz：硬砂岩微凸，軟頁岩微凹，每層上下交界刻出深縫溝槽供 Cycles AO 烘焙！
        edge_dist = min(local_t, 1.0 - local_t)
        groove = -0.026 * max(0.0, 1.0 - edge_dist / 0.14) if band_idx < 15 else 0.0
        ledge = 0.016 if (band_idx < 14 and band_idx % 2 == 0) else (-0.010 if band_idx < 14 else 0.012)
        sub_rib = 0.005 * math.sin(local_t * math.pi * (8.0 if band_idx % 2 == 1 else 4.0))
        row = []
        for i in range(nx_s + 1):
            u_norm = i / nx_s
            # 垂直節理凹痕（週期性 cos/sin 保證 u=0 與 u=1 高度完全相同！）
            joint = -0.010 * (0.5 + 0.5 * math.cos(2.0 * math.pi * (u_norm * 5.0 + band_idx * 0.31))) ** 8
            x = (u_norm - 0.5) * W_S
            y = (v_norm - 0.5) * H_S
            z = ledge + groove + sub_rib + joint
            row.append(bm_s.verts.new((x, y, z)))
        verts_grid.append(row)

    uv_layer_s = bm_s.loops.layers.uv.new("UVMap")
    bake_uv_s = bm_s.loops.layers.uv.new("BakeUV")

    for j in range(ny_s):
        v_mid = (j + 0.5) / ny_s
        band_idx = min(15, max(0, int((1.0 - v_mid) * 16.0)))
        for i in range(nx_s):
            v00 = verts_grid[j][i]
            v10 = verts_grid[j][i + 1]
            v11 = verts_grid[j + 1][i + 1]
            v01 = verts_grid[j + 1][i]
            f = bm_s.faces.new((v00, v10, v11, v01))
            f.material_index = band_idx
            f.smooth = True
            u0, u1 = i / nx_s, (i + 1) / nx_s
            vv0, vv1 = j / ny_s, (j + 1) / ny_s
            for lp, (uu, vv) in zip(f.loops, [(u0, vv0), (u1, vv0), (u1, vv1), (u0, vv1)]):
                lp[uv_layer_s].uv = (uu, vv)
                lp[bake_uv_s].uv = (uu, vv)

    bmesh.ops.recalc_face_normals(bm_s, faces=bm_s.faces)
    me_s = bpy.data.meshes.new("StrataBakeSource_Mesh")
    bm_s.to_mesh(me_s)
    bm_s.free()

    strata_src = bpy.data.objects.new("StrataBakeSource", me_s)
    bpy.context.collection.objects.link(strata_src)
    strata_src.location = (0.0, 0.0, 20.0)  # 移開避免與底座互相遮擋 AO
    for idx, hx in enumerate(LAYER_HEX):
        strata_src.data.materials.append(make_rock_band_material(idx, hx))

    # 自訂精準滿版烘焙（保留我們設定的無縫正交 [0,1]×[0,1] BakeUV，不被 smart_project 打亂！）
    def bake_grid_preserve_uv(obj, out_mat_name, tex_size=1024, roughness=0.88, ao_strength=0.62):
        me = obj.data
        bake_uv = me.uv_layers.get("BakeUV")
        me.uv_layers.active = bake_uv
        bake_uv.active_render = False

        diff_img = bpy.data.images.new(out_mat_name + "_diff", width=tex_size, height=tex_size, alpha=False)
        ao_img = bpy.data.images.new(out_mat_name + "_ao", width=tex_size, height=tex_size, alpha=False)

        temp_nodes = []
        for mat in me.materials:
            if not mat or not mat.use_nodes:
                continue
            nt = mat.node_tree
            uv_t = nt.nodes.new("ShaderNodeUVMap")
            uv_t.uv_map = "BakeUV"
            t_node = nt.nodes.new("ShaderNodeTexImage")
            t_node.image = diff_img
            nt.links.new(uv_t.outputs["UV"], t_node.inputs["Vector"])
            for n in nt.nodes:
                n.select = False
            t_node.select = True
            nt.nodes.active = t_node
            temp_nodes.append((mat, uv_t, t_node))

        cb.select_only(obj)
        bpy.context.scene.render.bake.margin = 2
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, margin=2)

        for _mat, _uv, t_node in temp_nodes:
            t_node.image = ao_img
        bpy.ops.object.bake(type="AO", margin=2)

        for mat, uv_t, t_node in temp_nodes:
            mat.node_tree.nodes.remove(t_node)
            mat.node_tree.nodes.remove(uv_t)

        dp = list(diff_img.pixels)
        ap = list(ao_img.pixels)
        n_px = tex_size * tex_size
        out_px = [1.0] * (n_px * 4)
        base_lift = 1.0 - ao_strength
        for i in range(n_px):
            k = i * 4
            ao_v = max(0.0, min(1.0, ap[k]))
            shade = base_lift + ao_strength * ao_v
            out_px[k] = dp[k] * shade
            out_px[k + 1] = dp[k + 1] * shade
            out_px[k + 2] = dp[k + 2] * shade
            out_px[k + 3] = 1.0

        final_img = bpy.data.images.new(out_mat_name + "_BaseColor", width=tex_size, height=tex_size, alpha=False)
        final_img.pixels[:] = out_px
        final_img.pack()
        bpy.data.images.remove(diff_img)
        bpy.data.images.remove(ao_img)
        return cb.make_image_material(out_mat_name, final_img, metallic=0.0, roughness=roughness)

    strata_baked_mat = bake_grid_preserve_uv(strata_src, "StrataAtlas_Baked", tex_size=1024, roughness=0.88, ao_strength=0.58)
    bpy.data.objects.remove(strata_src, do_unlink=True)
    bpy.data.meshes.remove(me_s, do_unlink=True)

    # =========================================================================
    # 2. 寫實斷層擦痕（Slickensides）與階步溝槽板烘焙（512×512 WebP）
    #    擦痕嚴格平行於 U 軸（水平向右 +U 為滑移方向），含刮槽、階步與方解石纖維亮條
    # =========================================================================
    slick_mat_src = bpy.data.materials.new(name="SlickensideSrcMat")
    slick_mat_src.use_nodes = True
    nt_k = slick_mat_src.node_tree
    nt_k.nodes.clear()
    out_k = nt_k.nodes.new("ShaderNodeOutputMaterial")
    bsdf_k = nt_k.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf_k.inputs["Roughness"].default_value = 0.65
    nt_k.links.new(bsdf_k.outputs["BSDF"], out_k.inputs["Surface"])

    uv_k = nt_k.nodes.new("ShaderNodeUVMap")
    uv_k.uv_map = "UVMap"
    map_k = nt_k.nodes.new("ShaderNodeMapping")
    map_k.inputs["Scale"].default_value = (1.8, 36.0, 1.0)  # 沿 U 方向強烈拉長成平行擦痕纖維！
    nt_k.links.new(uv_k.outputs["UV"], map_k.inputs["Vector"])

    noise_k = nt_k.nodes.new("ShaderNodeTexNoise")
    noise_k.inputs["Scale"].default_value = 9.0
    noise_k.inputs["Detail"].default_value = 10.0
    noise_k.inputs["Roughness"].default_value = 0.72
    nt_k.links.new(map_k.outputs["Vector"], noise_k.inputs["Vector"])

    # 階步橫向張裂細紋
    step_map = nt_k.nodes.new("ShaderNodeMapping")
    step_map.inputs["Scale"].default_value = (14.0, 3.0, 1.0)
    nt_k.links.new(uv_k.outputs["UV"], step_map.inputs["Vector"])
    step_wave = nt_k.nodes.new("ShaderNodeTexWave")
    step_wave.wave_type = "BANDS"
    step_wave.bands_direction = "X"
    step_wave.wave_profile = "SAW"
    step_wave.inputs["Scale"].default_value = 2.2
    step_wave.inputs["Distortion"].default_value = 3.5
    nt_k.links.new(step_map.outputs["Vector"], step_wave.inputs["Vector"])

    mix_k = nt_k.nodes.new("ShaderNodeMix")
    mix_k.data_type = "FLOAT"
    mix_k.inputs["Factor"].default_value = 0.28
    nt_k.links.new(noise_k.outputs["Fac"], mix_k.inputs["A"])
    nt_k.links.new(step_wave.outputs["Fac"], mix_k.inputs["B"])

    ramp_k = nt_k.nodes.new("ShaderNodeValToRGB")
    ramp_k.color_ramp.elements[0].position = 0.18
    ramp_k.color_ramp.elements[0].color = (0.28, 0.27, 0.26, 1.0)  # 斷層泥深溝
    el_mid = ramp_k.color_ramp.elements.new(0.55)
    el_mid.color = (0.58, 0.56, 0.53, 1.0)                         # 摩擦岩面中性灰
    ramp_k.color_ramp.elements[2].position = 0.86
    ramp_k.color_ramp.elements[2].color = (0.90, 0.89, 0.85, 1.0)  # 方解石／石英擦痕纖維亮脊
    nt_k.links.new(mix_k.outputs["Result"], ramp_k.inputs["Fac"])
    nt_k.links.new(ramp_k.outputs["Color"], bsdf_k.inputs["Base Color"])

    bm_k = bmesh.new()
    nx_k, ny_k = 64, 64
    verts_k = []
    for j in range(ny_k + 1):
        vn = j / ny_k
        # 多頻平行刮擦溝槽（週期性確保無縫）
        groove_y = (
            0.022 * math.sin(2.0 * math.pi * vn * 7.0)
            + 0.014 * math.cos(2.0 * math.pi * vn * 17.0 + 0.7)
            + 0.008 * math.sin(2.0 * math.pi * vn * 31.0 + 1.9)
        )
        row = []
        for i in range(nx_k + 1):
            un = i / nx_k
            # 沿滑移方向的不對稱斷層階步（鋸齒狀陡坎朝滑移方向降落）
            saw = (un * 6.0 + 0.15 * math.sin(2.0 * math.pi * vn * 3.0)) % 1.0
            step_z = 0.016 * (saw if saw < 0.82 else (1.0 - saw) * 4.5)
            row.append(bm_k.verts.new(((un - 0.5) * 3.0, (vn - 0.5) * 3.0, groove_y + step_z)))
        verts_k.append(row)

    uv_lk = bm_k.loops.layers.uv.new("UVMap")
    bk_lk = bm_k.loops.layers.uv.new("BakeUV")
    for j in range(ny_k):
        for i in range(nx_k):
            f = bm_k.faces.new((verts_k[j][i], verts_k[j][i + 1], verts_k[j + 1][i + 1], verts_k[j + 1][i]))
            f.smooth = True
            u0, u1 = i / nx_k, (i + 1) / nx_k
            v0, v1 = j / ny_k, (j + 1) / ny_k
            for lp, (uu, vv) in zip(f.loops, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]):
                lp[uv_lk].uv = (uu, vv)
                lp[bk_lk].uv = (uu, vv)
    bmesh.ops.recalc_face_normals(bm_k, faces=bm_k.faces)
    me_k = bpy.data.meshes.new("SlickBakeSource_Mesh")
    bm_k.to_mesh(me_k)
    bm_k.free()

    slick_src = bpy.data.objects.new("SlickBakeSource", me_k)
    bpy.context.collection.objects.link(slick_src)
    slick_src.location = (0.0, 0.0, 35.0)
    slick_src.data.materials.append(slick_mat_src)
    slick_baked_mat = bake_grid_preserve_uv(slick_src, "Slickenside_Baked", tex_size=512, roughness=0.68, ao_strength=0.66)
    bpy.data.objects.remove(slick_src, do_unlink=True)
    bpy.data.meshes.remove(me_k, do_unlink=True)

    # 建立輕量材質承載標本節點（供 Three.js 直接擷取烘焙貼圖，亦可於 glTF 檢視器單獨檢視）
    def make_carrier_quad(name, mat, loc_z):
        bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0.0, 0.0, loc_z))
        q = bpy.context.active_object
        q.name = name
        q.data.name = name + "_Mesh"
        cb.apply_transforms(q, location=False)
        q.data.materials.clear()
        q.data.materials.append(mat)
        q.parent = root
        return q

    make_carrier_quad("StrataSpecimen", strata_baked_mat, -6.72)
    make_carrier_quad("SlickensideSpec", slick_baked_mat, -6.74)

    # =========================================================================
    # 3. 博物館級斜切玄武岩展示底座 SpecimenPlinth（對齊 10.0×10.0 方塊底部 z = -6.6667）
    # =========================================================================
    plinth_parts = []
    # 主托盤：頂面 z = -6.672，厚 0.26（底面 z = -6.932），寬 10.34 × 10.34，精密斜切邊緣
    z_top_p = -6.672
    h_p = 0.26
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, z_top_p - h_p * 0.5))
    tray = bpy.context.active_object
    tray.scale = (10.32, 10.32, h_p)
    cb.apply_transforms(tray, location=False)
    cb.add_bevel(tray, width=0.045, segments=2)
    cb.box_uv_project(tray, scale=2.5)

    basalt_mat = bpy.data.materials.new("BasaltPlinthSrc")
    basalt_mat.use_nodes = True
    nt_p = basalt_mat.node_tree
    bsdf_p = nt_p.nodes.get("Principled BSDF")
    bsdf_p.inputs["Roughness"].default_value = 0.52
    bsdf_p.inputs["Metallic"].default_value = 0.12
    if ph_img is not None:
        uv_p = nt_p.nodes.new("ShaderNodeUVMap")
        uv_p.uv_map = "UVMap"
        mp_p = nt_p.nodes.new("ShaderNodeMapping")
        mp_p.inputs["Scale"].default_value = (2.2, 2.2, 2.2)
        nt_p.links.new(uv_p.outputs["UV"], mp_p.inputs["Vector"])
        tx_p = nt_p.nodes.new("ShaderNodeTexImage")
        tx_p.image = ph_img
        nt_p.links.new(mp_p.outputs["Vector"], tx_p.inputs["Vector"])
        mx_p = nt_p.nodes.new("ShaderNodeMix")
        mx_p.data_type = "RGBA"
        mx_p.blend_type = "MULTIPLY"
        mx_p.inputs["Factor"].default_value = 1.0
        mx_p.inputs["B"].default_value = (0.16, 0.18, 0.22, 1.0)
        nt_p.links.new(tx_p.outputs["Color"], mx_p.inputs["A"])
        nt_p.links.new(mx_p.outputs["Result"], bsdf_p.inputs["Base Color"])
    else:
        bsdf_p.inputs["Base Color"].default_value = (0.11, 0.13, 0.16, 1.0)
    tray.data.materials.append(basalt_mat)
    plinth_parts.append(tray)

    # 四角消光古銅金屬鑲嵌包角（增添精密科學教具質感）
    brass_trim = cb.make_solid_material("BronzeCornerMat", (0.58, 0.45, 0.26, 1.0), metallic=0.75, roughness=0.34)
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            for dx, dy, lx, ly in [(0.38, 0.07, 0.82, 0.12), (0.07, 0.38, 0.12, 0.82)]:
                bpy.ops.mesh.primitive_cube_add(
                    size=1.0,
                    location=(sx * (5.17 - dx), sy * (5.17 - dy), z_top_p - h_p * 0.42),
                )
                c_bar = bpy.context.active_object
                c_bar.scale = (lx, ly, h_p * 0.72)
                cb.apply_transforms(c_bar, location=False)
                cb.add_bevel(c_bar, width=0.015, segments=1)
                cb.box_uv_project(c_bar, scale=1.0)
                c_bar.data.materials.append(brass_trim)
                plinth_parts.append(c_bar)

    plinth = cb.join_objects(plinth_parts, "SpecimenPlinth")
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    cb.select_only(plinth)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")

    # 放一個臨時 10×10 岩塊遮蔽體於 z ∈ [-6.6667, -2.0] 讓底座頂面烘焙出真實接觸陰影（Contact AO）！
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, -4.6667))
    occ_box = bpy.context.active_object
    occ_box.scale = (10.0, 10.0, 4.0)
    cb.apply_transforms(occ_box, location=False)

    cb.bake_object_to_pbr(plinth, "SpecimenPlinth_Baked", tex_size=512, metallic=0.18, roughness=0.46, ao_strength=0.72)
    bpy.data.objects.remove(occ_box, do_unlink=True)
    plinth.parent = root

    # =========================================================================
    # 4. 立體雙色指北羅盤 CompassRose（原點在 (0,0,0)，+Y 指北，半徑約 0.65）
    # =========================================================================
    comp_parts = []
    ring_mat = cb.make_solid_material("CompassRingMat", (0.24, 0.28, 0.34, 1.0), metallic=0.72, roughness=0.32)
    north_mat = cb.make_solid_material("CompassNorthMat", (0.86, 0.22, 0.18, 1.0), metallic=0.35, roughness=0.28)
    south_mat = cb.make_solid_material("CompassSouthMat", (0.86, 0.89, 0.93, 1.0), metallic=0.65, roughness=0.28)
    gold_pin = cb.make_solid_material("CompassPinMat", (0.88, 0.72, 0.30, 1.0), metallic=0.88, roughness=0.22)

    # 方位圓環與底盤
    bpy.ops.mesh.primitive_torus_add(major_radius=0.52, minor_radius=0.042, major_segments=32, minor_segments=10, location=(0.0, 0.0, 0.02))
    c_ring = bpy.context.active_object
    cb.apply_transforms(c_ring, location=False)
    c_ring.data.materials.append(ring_mat)
    comp_parts.append(c_ring)

    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.49, depth=0.024, location=(0.0, 0.0, 0.0))
    c_disk = bpy.context.active_object
    cb.apply_transforms(c_disk, location=False)
    c_disk.data.materials.append(ring_mat)
    comp_parts.append(c_disk)

    # 立體四稜劍形指針輔助函式（從原點指向 (dx, dy)，長 length，寬 width，脊高 ridge_h）
    def make_diamond_needle(name, angle_z, length, half_w, ridge_h, mat):
        bm_n = bmesh.new()
        v_base_l = bm_n.verts.new((-half_w, 0.0, 0.02))
        v_base_r = bm_n.verts.new((half_w, 0.0, 0.02))
        v_tip = bm_n.verts.new((0.0, length, 0.02))
        v_top = bm_n.verts.new((0.0, length * 0.28, 0.02 + ridge_h))
        bm_n.faces.new((v_base_r, v_tip, v_top))
        bm_n.faces.new((v_tip, v_base_l, v_top))
        bm_n.faces.new((v_base_l, v_base_r, v_top))
        bm_n.faces.new((v_base_l, v_tip, v_base_r))
        bmesh.ops.recalc_face_normals(bm_n, faces=bm_n.faces)
        me_n = bpy.data.meshes.new(name + "_Mesh")
        bm_n.to_mesh(me_n)
        bm_n.free()
        o_n = bpy.data.objects.new(name, me_n)
        bpy.context.collection.objects.link(o_n)
        o_n.rotation_euler = (0.0, 0.0, angle_z)
        cb.apply_transforms(o_n, location=False)
        o_n.data.materials.append(mat)
        return o_n

    comp_parts.append(make_diamond_needle("NeedleN", 0.0, 0.88, 0.14, 0.11, north_mat))
    comp_parts.append(make_diamond_needle("NeedleS", math.pi, 0.62, 0.12, 0.08, south_mat))
    comp_parts.append(make_diamond_needle("NeedleE", -math.pi * 0.5, 0.44, 0.08, 0.06, south_mat))
    comp_parts.append(make_diamond_needle("NeedleW", math.pi * 0.5, 0.44, 0.08, 0.06, south_mat))

    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.075, location=(0.0, 0.0, 0.09))
    pin = bpy.context.active_object
    cb.apply_transforms(pin, location=False)
    pin.data.materials.append(gold_pin)
    comp_parts.append(pin)

    compass = cb.join_objects(comp_parts, "CompassRose")
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    cb.select_only(compass)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    compass.parent = root

    # =========================================================================
    # 5. 精密導角立體應力箭頭組件 ArrowShaft & ArrowHead（沿 +Y 軸單位化，方便 Three.js 對齊 Vector3(0,1,0)）
    #    注意：匯出 Y-up 時 Blender 的 +Z 會變成 Three.js 的 +Y！
    #    所以我們在 Blender 沿 +Z 建立 [0, 1] 單位軸桿與錐頭，匯入 Three.js 後自然就是沿 +Y [0, 1]（不用轉動即可與既有 quaternion 相容）！
    # =========================================================================
    arrow_mat = cb.make_solid_material("ArrowTemplateMat", (0.90, 0.90, 0.92, 1.0), metallic=0.18, roughness=0.34)

    # ArrowShaft：底 z=0，頂 z=1，半徑 1.0，兩端附精緻立體環箍法蘭
    shaft_parts = []
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=1.0, depth=1.0, location=(0.0, 0.0, 0.5))
    sh_main = bpy.context.active_object
    cb.apply_transforms(sh_main, location=False)
    shaft_parts.append(sh_main)

    bpy.ops.mesh.primitive_torus_add(major_radius=1.08, minor_radius=0.14, major_segments=20, minor_segments=8, location=(0.0, 0.0, 0.08))
    sh_collar = bpy.context.active_object
    cb.apply_transforms(sh_collar, location=False)
    shaft_parts.append(sh_collar)

    arrow_shaft = cb.join_objects(shaft_parts, "ArrowShaft")
    cb.select_only(arrow_shaft)
    bpy.ops.object.shade_smooth()
    arrow_shaft.data.materials.clear()
    arrow_shaft.data.materials.append(arrow_mat)
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    arrow_shaft.parent = root

    # ArrowHead：底 z=0，頂尖 z=1，底半徑 1.0，底部帶精密內縮導角裙邊
    head_parts = []
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=1.0, radius2=0.0, depth=0.88, location=(0.0, 0.0, 0.12 + 0.44))
    hd_cone = bpy.context.active_object
    cb.apply_transforms(hd_cone, location=False)
    head_parts.append(hd_cone)

    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.72, radius2=1.0, depth=0.12, location=(0.0, 0.0, 0.06))
    hd_base = bpy.context.active_object
    cb.apply_transforms(hd_base, location=False)
    head_parts.append(hd_base)

    arrow_head = cb.join_objects(head_parts, "ArrowHead")
    cb.select_only(arrow_head)
    bpy.ops.object.shade_smooth()
    arrow_head.data.materials.clear()
    arrow_head.data.materials.append(arrow_mat)
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    arrow_head.parent = root

    size_kb = cb.export_glb(OUT_GLB, image_quality=84)
    if size_kb > 1536.0:
        raise SystemExit(f"✗ 匯出檔案超過 1.5 MB 上限：{size_kb:.1f} KB")


def inspect_glb(path):
    with open(path, "rb") as f:
        data = f.read()
    if len(data) < 20:
        raise RuntimeError(f"{path} 檔案過小")
    magic, version, _total_len, chunk_len, chunk_type = struct.unpack_from("<IIIII", data, 0)
    if magic != 0x46546C67 or version != 2 or chunk_type != 0x4E4F534A:
        raise RuntimeError(f"{path} 不是有效的 glTF 2.0 GLB")
    gltf = json.loads(data[20 : 20 + chunk_len].decode("utf-8"))
    nodes = [n.get("name", "") for n in gltf.get("nodes", []) if n.get("name")]
    exts = gltf.get("extensionsUsed", [])
    mimes = [img.get("mimeType", "") for img in gltf.get("images", [])]
    return {
        "kb": round(len(data) / 1024.0, 1),
        "nodes": nodes,
        "extensions": exts,
        "mimes": mimes,
        "meshes": len(gltf.get("meshes", [])),
    }


def run_host():
    if not os.path.exists(BLENDER_EXE):
        raise SystemExit(f"找不到 Blender 5.3 可攜版：{BLENDER_EXE}")
    enforce_low_priority_and_commit_guard(85.0)
    creationflags = (0x08000000 | 0x00004000) if os.name == "nt" else 0
    cmd = [
        BLENDER_EXE,
        "-b",
        "-t",
        "4",
        "--factory-startup",
        "-P",
        os.path.abspath(__file__),
        "--",
        "--inside-blender",
    ]
    t0 = time.time()
    proc = subprocess.run(
        cmd,
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        creationflags=creationflags,
    )
    dt = time.time() - t0
    if proc.returncode != 0:
        print(proc.stdout[-2500:])
        print(proc.stderr[-2500:], file=sys.stderr)
        raise SystemExit(f"✗ Blender 烘焙失敗（結束碼 {proc.returncode}）")
    info = inspect_glb(OUT_GLB)
    if info["kb"] > 1536.0:
        raise SystemExit(f"✗ {OUT_GLB} 超過 1.5 MB 上限：{info['kb']} KB")
    print(proc.stdout.strip())
    print(
        f"✓ faults-folds.glb 建置與核驗通過：{info['kb']} KB（耗時 {dt:.1f}s，節點：{info['nodes']}，貼圖：{info['mimes']}，擴充：{info['extensions']}）"
    )


if __name__ == "__main__":
    try:
        import bpy as _bpy  # noqa: F401
        in_blender = True
    except ImportError:
        in_blender = False

    if in_blender:
        build_in_blender()
    else:
        run_host()
