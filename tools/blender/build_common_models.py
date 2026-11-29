# -*- coding: utf-8 -*-
"""
build_common_models.py — 一鍵無頭建置與驗證 Astro Ni Lab 首批 5 件共用器材 GLB。

硬約束（對齊實驗室主串與小幫手規範）：
1. 每次啟動 Blender 烘焙前，透過 Windows 原生 GetPerformanceInfo 讀取即時記憶體承諾量（CommitTotal / CommitLimit），
   嚴格確認 CommitPercent < 85.0% 才執行；若 ≥ 85.0% 且帶 --wait，則每 20 秒靜默複查，絕不硬闖。
2. 子程序強制加上 CREATE_NO_WINDOW | BELOW_NORMAL_PRIORITY_CLASS，並帶 `-b -t 4`（無黑窗、低優先權、限制 4 執行緒、Cycles CPU）。
3. 產出後自動解析二進位 .glb 標頭、JSON 區塊與檔案體積（確認每件 ≤ 300 KB）。
"""
import argparse
import ctypes
from ctypes import wintypes
import json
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
OUT_DIR = os.path.join(REPO_ROOT, "assets", "models", "common")

JOBS = [
    ("wood_block.py", "wood-block.glb"),
    ("lab_table.py", "lab-table.glb"),
    ("protractor.py", "protractor.glb"),
    ("spring_scale.py", "spring-scale.glb"),
    ("pulley.py", "pulley.glb"),
]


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
    """以 Windows Psapi GetPerformanceInfo 讀取原生 CommitTotal / CommitLimit。"""
    if os.name != "nt":
        return 0.0, 0.0, 0.0
    pi = PERFORMANCE_INFORMATION()
    pi.cb = ctypes.sizeof(PERFORMANCE_INFORMATION)
    ok = ctypes.windll.psapi.GetPerformanceInfo(ctypes.byref(pi), pi.cb)
    if not ok or pi.CommitLimit == 0:
        raise RuntimeError("Commit unknown: native counter unavailable")
    used_gb = (pi.CommitTotal * pi.PageSize) / (1024 ** 3)
    lim_gb = (pi.CommitLimit * pi.PageSize) / (1024 ** 3)
    pct = 100.0 * pi.CommitTotal / pi.CommitLimit
    return pct, used_gb, lim_gb


def wait_for_commit_below(threshold=85.0, wait_sec=0):
    t0 = time.time()
    while True:
        pct, used_gb, lim_gb = get_native_commit()
        now_s = time.strftime("%H:%M:%S")
        if pct < threshold:
            print(f"[{now_s}] ✓ 原生 Commit {pct:.2f}%（{used_gb:.2f} / {lim_gb:.2f} GB）< {threshold:.1f}%，允許執行烘焙")
            return pct
        if wait_sec <= 0 or (time.time() - t0) >= wait_sec:
            raise SystemExit(
                f"[{now_s}] 暫停烘焙：目前原生 Commit {pct:.2f}%（{used_gb:.2f} / {lim_gb:.2f} GB）≥ {threshold:.1f}% 門檻"
            )
        print(f"[{now_s}] 等候記憶體降載：目前 Commit {pct:.2f}% ≥ {threshold:.1f}%，20 秒後複查…", flush=True)
        time.sleep(20)


def inspect_glb(path):
    with open(path, "rb") as f:
        data = f.read()
    if len(data) < 20:
        raise RuntimeError(f"{path} 檔案過小")
    magic, version, total_len, chunk_len, chunk_type = struct.unpack_from("<IIIII", data, 0)
    if magic != 0x46546C67 or version != 2 or chunk_type != 0x4E4F534A:
        raise RuntimeError(f"{path} 不是有效的 glTF 2.0 GLB")
    gltf = json.loads(data[20 : 20 + chunk_len].decode("utf-8"))
    nodes = [n.get("name", "") for n in gltf.get("nodes", [])]
    exts = gltf.get("extensionsUsed", [])
    return {
        "kb": round(len(data) / 1024.0, 1),
        "nodes": nodes,
        "extensions": exts,
        "meshes": len(gltf.get("meshes", [])),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--wait", type=int, default=0, help="若 Commit ≥ 85%% 時最多等待幾秒（0 表示不等待立即退出）")
    ap.add_argument("--threads", type=int, default=4, help="限制 Blender CPU 執行緒數（預設 4）")
    ap.add_argument("--only", type=str, default="", help="只建置指定檔名（逗號分隔）")
    args = ap.parse_args()

    if not os.path.exists(BLENDER_EXE):
        raise SystemExit(f"找不到 Blender 5.3 可攜版：{BLENDER_EXE}")

    only_set = {x.strip() for x in args.only.split(",") if x.strip()}
    creationflags = 0
    if os.name == "nt":
        # CREATE_NO_WINDOW (0x08000000) | BELOW_NORMAL_PRIORITY_CLASS (0x00004000)
        creationflags = 0x08000000 | 0x00004000

    summary = []
    for script_name, glb_name in JOBS:
        if only_set and script_name not in only_set and glb_name not in only_set:
            continue
        wait_for_commit_below(85.0, wait_sec=args.wait)
        script_path = os.path.join(HERE, script_name)
        cmd = [BLENDER_EXE, "-b", "-t", str(args.threads), "--factory-startup", "-P", script_path]
        t0 = time.time()
        proc = subprocess.run(cmd, cwd=REPO_ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace", creationflags=creationflags)
        dt = time.time() - t0
        if proc.returncode != 0:
            print(proc.stdout[-1500:])
            print(proc.stderr[-1500:], file=sys.stderr)
            raise SystemExit(f"✗ {script_name} 建置失敗（結束碼 {proc.returncode}）")
        out_glb = os.path.join(OUT_DIR, glb_name)
        info = inspect_glb(out_glb)
        if info["kb"] > 300.0:
            raise SystemExit(f"✗ {glb_name} 超過 300 KB 上限：{info['kb']} KB")
        print(f"  ✓ {glb_name:18s}  {info['kb']:6.1f} KB  （耗時 {dt:.1f}s，節點：{', '.join(n for n in info['nodes'] if n)}，擴充：{info['extensions']}）")
        summary.append((glb_name, info))

    print("\n全部共用器材 GLB 建置與核驗通過！")


if __name__ == "__main__":
    main()
