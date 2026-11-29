# -*- coding: utf-8 -*-
"""
common_bake.py — Astro Ni Lab 共用 Blender 5.3 無頭建模、Cycles CPU 光影烘焙與 GLB 壓縮匯出底座。

硬約束：
1. 一律在 `blender.exe -b` 無視窗背景執行。
2. 強制使用 Cycles `CPU` 裝置烘焙（compute_device_type = 'NONE'），絕不觸碰或搶佔 RTX 4070 顯示卡。
3. 重用 Poly Haven CC0 材質（若離線或缺檔則自動退回高品質程序紋理，確保 100% 可重製）。
4. 烘焙環境光遮蔽（AO）與漫反射紋理合成為單張輕量貼圖，搭配 WebP + Meshopt 匯出 .glb（單件目標 ≤ 300 KB）。
"""
import math
import os
import bmesh
import bpy

POLYHAVEN_ROOT = r"G:\Claude\projects\physics-gossip\anim3d\assets\polyhaven"
REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_COMMON_DIR = os.path.join(REPO_ROOT, "assets", "models", "common")


def reset_scene(samples=20):
    """清空場景並強制鎖定 Cycles CPU 算繪裝置（零 GPU 佔用）。"""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False

    # 強制關閉任何 CUDA / OPTIX / HIP / ONEAPI 裝置，確保 0% 觸碰獨立顯示卡
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "NONE"
        for dev in prefs.devices:
            dev.use = (dev.type == "CPU")
    except Exception:
        pass

    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    # 建立柔和均勻的實驗室環境光世界，供 AO 與漫反射烘焙使用
    world = bpy.data.worlds.new("LabStudioWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out_node = nt.nodes.new("ShaderNodeOutputWorld")
    bg_node = nt.nodes.new("ShaderNodeBackground")
    bg_node.inputs["Strength"].default_value = 1.0

    hdri_path = os.path.join(POLYHAVEN_ROOT, "hdris", "empty_warehouse_01", "empty_warehouse_01_2k.hdr")
    if os.path.exists(hdri_path):
        env_tex = nt.nodes.new("ShaderNodeTexEnvironment")
        env_tex.image = bpy.data.images.load(hdri_path, check_existing=True)
        nt.links.new(env_tex.outputs["Color"], bg_node.inputs["Color"])
    else:
        bg_node.inputs["Color"].default_value = (0.92, 0.94, 0.97, 1.0)
    nt.links.new(bg_node.outputs["Background"], out_node.inputs["Surface"])

    # 設定 AO 距離（讓 5mm~8cm 器材接縫產生自然柔和接觸陰影）
    world.light_settings.distance = 0.12
    return scene


def select_only(objs):
    bpy.ops.object.select_all(action="DESELECT")
    if not isinstance(objs, (list, tuple)):
        objs = [objs]
    for o in objs:
        o.select_set(True)
    if objs:
        bpy.context.view_layer.objects.active = objs[0]


def add_bevel(obj, width=0.002, segments=2, angle_deg=35.0):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(angle_deg)
    mod.miter_outer = "MITER_ARC"
    select_only(obj)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.ops.object.shade_smooth()


def apply_transforms(obj, location=True, rotation=True, scale=True):
    select_only(obj)
    bpy.ops.object.transform_apply(location=location, rotation=rotation, scale=scale)


def join_objects(objs, name):
    select_only(objs)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    res = bpy.context.view_layer.objects.active
    res.name = name
    if res.data:
        res.data.name = name + "_Mesh"
    return res


def box_uv_project(obj, scale=1.0):
    """對物件建立標準立方體投影 UV（供貼圖取樣）。"""
    me = obj.data
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    me.uv_layers.active = me.uv_layers[0]
    select_only(obj)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.cube_project(cube_size=scale)
    bpy.ops.object.mode_set(mode="OBJECT")


def make_polyhaven_wood_material(name, asset_id, uv_scale=2.0, tint=(1.0, 1.0, 1.0), roughness=0.52):
    """建立使用 Poly Haven CC0 木紋貼圖的材質（若缺檔自動退回程序木紋）。"""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    uv_node = nt.nodes.new("ShaderNodeUVMap")
    uv_node.uv_map = "UVMap"
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (uv_scale, uv_scale, uv_scale)
    nt.links.new(uv_node.outputs["UV"], mapping.inputs["Vector"])

    tex_dir = os.path.join(POLYHAVEN_ROOT, "textures", asset_id)
    diff_path = None
    for fn in ("diff_1k.jpg", "diff_2k.jpg", "diff_1k.png"):
        cand = os.path.join(tex_dir, fn)
        if os.path.exists(cand):
            diff_path = cand
            break

    if diff_path:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(diff_path, check_existing=True)
        nt.links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
        if tint != (1.0, 1.0, 1.0):
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 1.0
            mix.inputs["B"].default_value = (tint[0], tint[1], tint[2], 1.0)
            nt.links.new(tex.outputs["Color"], mix.inputs["A"])
            nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
        else:
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        # 離線退路：程序木紋
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 14.0
        noise.inputs["Detail"].default_value = 6.0
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = (0.45 * tint[0], 0.30 * tint[1], 0.17 * tint[2], 1.0)
        ramp.color_ramp.elements[1].color = (0.72 * tint[0], 0.53 * tint[1], 0.33 * tint[2], 1.0)
        nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
        nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    return mat


def make_solid_material(name, color_rgba, metallic=0.0, roughness=0.45):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color_rgba
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def make_image_material(name, img, metallic=0.0, roughness=0.42):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def bake_object_to_pbr(obj, out_mat_name, tex_size=512, metallic=0.0, roughness=0.48, ao_strength=0.68):
    """
    將任意多材質物件透過 Cycles CPU 烘焙成單張（漫反射色 × 真實環境光遮蔽 AO）貼圖，
    替換為乾淨單一 PBR 材質，兼顧真實縫隙陰影、即時金屬高光與極小檔案體積。
    """
    me = obj.data
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")

    bake_uv = me.uv_layers.get("BakeUV") or me.uv_layers.new(name="BakeUV")
    me.uv_layers.active = bake_uv
    bake_uv.active_render = False  # 讀取原材質時維持原 UVMap

    select_only(obj)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.025)
    bpy.ops.object.mode_set(mode="OBJECT")

    diff_img = bpy.data.images.new(out_mat_name + "_diff", width=tex_size, height=tex_size, alpha=False)
    ao_img = bpy.data.images.new(out_mat_name + "_ao", width=tex_size, height=tex_size, alpha=False)

    # 在每個既有材質中暫時放入未連接的目標 Image Texture 節點並設為 active
    temp_nodes = []
    if not obj.data.materials:
        obj.data.materials.append(make_solid_material(out_mat_name + "_tmp", (0.8, 0.8, 0.8, 1.0)))

    for mat in obj.data.materials:
        if not mat or not mat.use_nodes:
            continue
        nt = mat.node_tree
        # 暫時把金屬度記住並歸零以便 DIFFUSE COLOR 烘焙出純反照率（金屬在 Cycles 的 Diffuse 為黑）
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        orig_metal = bsdf.inputs["Metallic"].default_value if bsdf else 0.0
        if bsdf:
            bsdf.inputs["Metallic"].default_value = 0.0
        uv_target = nt.nodes.new("ShaderNodeUVMap")
        uv_target.uv_map = "BakeUV"
        t_node = nt.nodes.new("ShaderNodeTexImage")
        t_node.image = diff_img
        nt.links.new(uv_target.outputs["UV"], t_node.inputs["Vector"])
        for n in nt.nodes:
            n.select = False
        t_node.select = True
        nt.nodes.active = t_node
        temp_nodes.append((mat, bsdf, orig_metal, uv_target, t_node))

    select_only(obj)
    bpy.context.scene.render.bake.margin = 4
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, margin=4)

    for _mat, _bsdf, _orig_m, _uv, t_node in temp_nodes:
        t_node.image = ao_img
    bpy.ops.object.bake(type="AO", margin=4)

    # 還原並移除暫存節點
    for mat, bsdf, orig_m, uv_target, t_node in temp_nodes:
        if bsdf:
            bsdf.inputs["Metallic"].default_value = orig_m
        mat.node_tree.nodes.remove(t_node)
        mat.node_tree.nodes.remove(uv_target)

    # 在記憶體內將反照率乘上柔和 AO 光影
    dp = list(diff_img.pixels)
    ap = list(ao_img.pixels)
    n_px = tex_size * tex_size
    out_px = [1.0] * (n_px * 4)
    base_lift = 1.0 - ao_strength
    for i in range(n_px):
        idx = i * 4
        ao_val = max(0.0, min(1.0, ap[idx]))
        shade = base_lift + ao_strength * ao_val
        out_px[idx] = dp[idx] * shade
        out_px[idx + 1] = dp[idx + 1] * shade
        out_px[idx + 2] = dp[idx + 2] * shade
        out_px[idx + 3] = 1.0

    final_img = bpy.data.images.new(out_mat_name + "_BaseColor", width=tex_size, height=tex_size, alpha=False)
    final_img.pixels[:] = out_px
    final_img.pack()

    bpy.data.images.remove(diff_img)
    bpy.data.images.remove(ao_img)

    # 只保留 BakeUV 作為唯一主 UVMap，減少頂點屬性體積
    for layer in list(me.uv_layers):
        if layer.name != "BakeUV":
            me.uv_layers.remove(layer)
    me.uv_layers[0].name = "UVMap"
    me.uv_layers[0].active_render = True

    final_mat = make_image_material(out_mat_name, final_img, metallic=metallic, roughness=roughness)
    me.materials.clear()
    me.materials.append(final_mat)
    return final_mat


def export_glb(filepath, image_quality=82):
    """以 WebP 貼圖壓縮與 Meshopt 幾何壓縮匯出標準 Y-up .glb。"""
    os.makedirs(os.path.dirname(os.path.abspath(filepath)), exist_ok=True)
    kwargs = dict(
        filepath=filepath,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=image_quality,
        export_lights=False,
        export_cameras=False,
    )
    try:
        bpy.ops.export_scene.gltf(**kwargs, export_meshopt_compression_enable=True)
    except Exception as exc:
        print(f"Meshopt 內建匯出回退標準壓縮（{exc}）")
        bpy.ops.export_scene.gltf(**kwargs)
    size_kb = os.path.getsize(filepath) / 1024.0
    print(f"✓ 已匯出 {filepath}（{size_kb:.1f} KB）")
    return size_kb
