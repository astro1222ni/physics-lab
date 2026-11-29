// 3D GLB 載入退路、版本號快取防護、直橫鏡頭計算、傾斜微視差夾限與爆炸拆解狀態機單元測試
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const LabGLB = require('../js/lab-glb.js');
const LabView3DNav = require('../js/view3d-nav.js');

async function main() {
  let checks = 0;
  const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };
  const eq = (a, b, msg) => { assert.strictEqual(a, b, msg); checks++; };

  // 1. vendor/three 檔案完整性與嚴守「不改動 three.module.min.js / OrbitControls.js」
  for (const f of ['GLTFLoader.js', 'BufferGeometryUtils.js', 'meshopt_decoder.module.js']) {
    const p = path.join(ROOT, 'vendor/three', f);
    ok(fs.existsSync(p), '缺少 vendor/three/' + f);
    const txt = fs.readFileSync(p, 'utf8');
    ok(!/from\s+['"]three['"]/.test(txt), f + ' 不可殘留裸模組匯入 three');
    ok(!/from\s+['"]\.\.\//.test(txt), f + ' 不可殘留跨上層目錄相對匯入');
  }
  const vendorDiff = execFileSync('git', ['diff', '--name-only', '--', 'vendor/three/three.module.min.js', 'vendor/three/OrbitControls.js'], { cwd: ROOT, encoding: 'utf8' }).trim();
  eq(vendorDiff, '', 'three.module.min.js 與 OrbitControls.js 不可改動');
  const wasmFiles = fs.readdirSync(path.join(ROOT, 'vendor/three')).filter(f => f.endsWith('.wasm'));
  eq(wasmFiles.length, 0, 'meshopt 應內嵌 WASM，不另放 .wasm 檔');

  // 2. 版本號防快取網址
  eq(LabGLB.versionedUrl('assets/models/common/pulley.glb', '202611292100'), 'assets/models/common/pulley.glb?v=202611292100', '附加版本號');
  eq(LabGLB.versionedUrl('assets/models/common/pulley.glb?foo=1', '202611292100'), 'assets/models/common/pulley.glb?foo=1&v=202611292100', '保留既有參數');
  eq(LabGLB.versionedUrl('assets/models/common/pulley.glb?v=old', '202611292100'), 'assets/models/common/pulley.glb?v=old', '已有版本號不重複加');
  eq(LabGLB.versionedUrl('blob:http://127.0.0.1/abc', '202611292100'), 'blob:http://127.0.0.1/abc', 'blob 網址不加版本號');

  // 3. 退路環境判斷（?glb=0、省流 saveData、無 WebAssembly、停用旗標）
  eq(LabGLB.shouldSkipGLB({ window: { location: { search: '?mode=lab&glb=0' } }, WebAssembly: {} }), 'query-glb-0', '?glb=0 觸發退路');
  eq(LabGLB.shouldSkipGLB({ window: { __LAB_DISABLE_GLB: true }, WebAssembly: {} }), 'disabled-flag', '全域旗標觸發退路');
  eq(LabGLB.shouldSkipGLB({ navigator: { connection: { saveData: true } }, WebAssembly: {} }), 'save-data', '省流模式觸發退路');
  eq(LabGLB.shouldSkipGLB({ WebAssembly: undefined }), 'no-wasm', '無 WebAssembly 觸發退路');
  eq(LabGLB.shouldSkipGLB({ window: { location: { search: '' } }, navigator: {}, WebAssembly: {} }), '', '正常環境允許載入');

  // 4. LabGLB.load 無縫退路（404／拋錯／逾時／省電皆回傳程式幾何體、零例外）
  const fbRes1 = await LabGLB.load({
    url: 'assets/models/common/wood-block.glb',
    ver: '1',
    navigator: { connection: { saveData: true } },
    WebAssembly: {},
    fallback: reason => ({ type: 'ProceduralBox', reason })
  });
  eq(fbRes1.isFallback, true, '省流模式退回程式幾何體');
  eq(fbRes1.scene.type, 'ProceduralBox', '省流退路節點正確');
  eq(fbRes1.reason, 'save-data', '退路原因記錄正確');

  const fbRes2 = await LabGLB.load({
    url: 'assets/models/common/missing.glb',
    ver: '1',
    WebAssembly: {},
    loader: { load: (_u, _ok, _prog, onErr) => onErr(new Error('HTTP 404')) },
    fallback: reason => ({ type: 'ProceduralFallback', reason })
  });
  eq(fbRes2.isFallback, true, '404 失敗時無縫退回程式幾何體');
  eq(fbRes2.scene.type, 'ProceduralFallback', '404 退路節點正確');

  const fbRes3 = await LabGLB.load({
    url: 'assets/models/common/hang.glb',
    ver: '1',
    timeoutMs: 30,
    WebAssembly: {},
    loader: { load: () => { /* 模擬網路掛住不回呼 */ } },
    fallback: reason => ({ type: 'TimeoutFallback', reason })
  });
  eq(fbRes3.isFallback, true, '逾時無縫退回程式幾何體');
  eq(fbRes3.reason, 'glb-timeout', '逾時原因正確');

  // 成功載入與快取克隆
  let loadCalls = 0;
  const mockLoader = {
    load: (_u, onOk) => {
      loadCalls++;
      const proto = {
        name: 'MockWood',
        clone: function () { return { name: this.name, cloned: true, traverse: fn => fn({ isMesh: true, material: { map: {} } }) }; },
        traverse: fn => fn({ isMesh: true, material: { map: {} } })
      };
      onOk({ scene: proto, animations: ['clip1'] });
    }
  };
  LabGLB.clearCache();
  const ok1 = await LabGLB.load({ url: 'assets/models/common/wood-block.glb', ver: '99', WebAssembly: {}, loader: mockLoader, castShadow: true });
  const ok2 = await LabGLB.load({ url: 'assets/models/common/wood-block.glb', ver: '99', WebAssembly: {}, loader: mockLoader, castShadow: true });
  eq(ok1.isFallback, false, '正常載入成功');
  eq(ok1.scene.cloned, true, '回傳安全克隆實例');
  eq(ok2.isFallback, false, '第二次快取載入成功');
  eq(loadCalls, 1, '同一網址只請求一次，重用記憶體快取');

  // 5. 傾斜微視差角度夾限（嚴守 ±4° 以內，含橫直向旋轉轉換）
  const MAX_RAD = 4 * Math.PI / 180 + 1e-9;
  const tZero = LabView3DNav._calcTiltTarget(0, 0, 0);
  eq(tZero.az, 0, '零傾角方位偏移為 0');
  eq(tZero.pol, 0, '零傾角仰角偏移為 0');
  for (const ang of [0, 90, 180, 270, -90]) {
    const tExtreme = LabView3DNav._calcTiltTarget(75, -80, ang);
    ok(Math.abs(tExtreme.az) <= MAX_RAD && Math.abs(tExtreme.pol) <= MAX_RAD, '極端傾角仍夾在 ±4° 內（旋轉 ' + ang + '）');
  }
  const tHalf = LabView3DNav._calcTiltTarget(9, 9, 0);
  ok(tHalf.az > 0 && tHalf.az < MAX_RAD && tHalf.pol < 0 && Math.abs(tHalf.pol) < MAX_RAD, '中段傾角線性映射正確');

  // 6. 直拿／橫拿 3D 鏡頭自適應計算
  const land = LabGLB.computeResponsiveCamera({ baseDistance: 12, baseFov: 35, refAspect: 1.4 }, 1280 / 800);
  const port = LabGLB.computeResponsiveCamera({ baseDistance: 12, baseFov: 35, refAspect: 1.4 }, 390 / 520);
  eq(land.isPortrait, false, '1280x800 判為橫式');
  eq(land.distance, 12, '標準橫式維持原基準距離');
  eq(port.isPortrait, true, '390x520 判為直式');
  ok(port.distance > land.distance && port.distance <= 12 * 1.65, '直式合理拉開距離避免左右裁切');
  ok(port.fov >= 35 && port.fov <= 42, '直式微調垂直視角在安全範圍內');

  // 7. 一鍵爆炸拆解／組回控制器（含中途折返與 prefers-reduced-motion）
  const partA = { position: { x: 1, y: 2, z: 3 } };
  const labelA = { visible: false, material: { opacity: 0 } };
  const exp = LabGLB.createExploder({
    duration: 0.5,
    reducedMotion: false,
    parts: [{ object: partA, offset: [0, 4, -2], label: labelA }]
  });
  eq(exp.isExploded(), false, '預設不拆解');
  eq(partA.position.y, 2, '預設維持原座標');
  exp.toggle();
  eq(exp.isExploded(), true, '按一下進入拆解');
  exp.step(0.1);
  exp.step(0.1);
  ok(partA.position.y > 2 && partA.position.y < 6, '拆解中段平滑插值');
  // 中途反向再按一下，立即折返組回不卡頓
  exp.toggle();
  eq(exp.isExploded(), false, '中途再按立即切換為組回');
  for (let i = 0; i < 10; i++) exp.step(0.1);
  ok(Math.abs(partA.position.y - 2) < 1e-6 && Math.abs(partA.position.z - 3) < 1e-6, '完整組回原精確座標');
  eq(labelA.visible, false, '組回後隱藏構造引線標籤');

  // reducedMotion 模式：直接到位不播位移過程
  const partB = { position: { x: 0, y: 0, z: 0 } };
  const expReduced = LabGLB.createExploder({
    reducedMotion: true,
    parts: [{ object: partB, offset: [3, 0, 0] }]
  });
  expReduced.setExploded(true);
  eq(partB.position.x, 3, '減動模式拆解直接到位');
  expReduced.setExploded(false);
  eq(partB.position.x, 0, '減動模式組回直接歸位');

  // 8. 首批 5 件共用器材 GLB 二進位標頭、體積上限（≤ 300 KB）與關鍵關節節點檢查
  const expectedModels = [
    ['wood-block.glb', ['WoodBlock', 'HookEye']],
    ['lab-table.glb', ['TableTop', 'SteelFrame']],
    ['protractor.glb', ['Protractor']],
    ['spring-scale.glb', ['SpringScale', 'Body', 'SpringCoil', 'PlungerHook']],
    ['pulley.glb', ['PulleyAssembly', 'Wheel', 'Bracket']],
  ];
  const commonDir = path.join(ROOT, 'assets/models/common');
  if (fs.existsSync(commonDir)) {
    for (const [fname, reqNodes] of expectedModels) {
      const fp = path.join(commonDir, fname);
      ok(fs.existsSync(fp), '缺少共用器材模型 ' + fname);
      const buf = fs.readFileSync(fp);
      ok(buf.length > 100 && buf.length <= 300 * 1024, fname + ' 檔案大小需 ≤ 300 KB（實際 ' + (buf.length / 1024).toFixed(1) + ' KB）');
      eq(buf.readUInt32LE(0), 0x46546C67, fname + ' GLB 魔術標頭正確');
      eq(buf.readUInt32LE(4), 2, fname + ' glTF 版本為 2');
      const jsonLen = buf.readUInt32LE(12);
      const gltfJson = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
      const nodeNames = (gltfJson.nodes || []).map(n => n.name || '');
      for (const rn of reqNodes) {
        ok(nodeNames.includes(rn), fname + ' 應包含獨立節點 ' + rn + '（實際：' + nodeNames.join(',') + '）');
      }
    }
  }

  console.log(`✓ GLB 底座、退路、微視差與拆解狀態機 ${checks} 項通過`);
}

main().catch(err => { console.error(err); process.exit(1); });
