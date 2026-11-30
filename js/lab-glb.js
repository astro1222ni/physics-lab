/**
 * lab-glb.js — Astro Ni Lab 共用 3D GLB 載入退路、直橫鏡頭自適應與爆炸拆解控制器底座。
 *
 * 設計硬約束：
 * 1. 按需動態載入 vendor/three/GLTFLoader.js 與內嵌 WASM 的 meshopt_decoder.module.js（嚴格對齊 r160），
 *    首頁與 2D 頁面零額外下載負擔，且不需額外 .wasm 檔。
 * 2. 無縫退路（Zero-crash fallback）：當 ?glb=0、省流／省電模式（saveData）、不支援 WebAssembly、
 *    離線／404／逾時或模型解析失敗時，一律捕捉錯誤並呼叫 fallback(reason) 回傳原有程式幾何體，零白屏、零 pageerror。
 * 3. 逾時真實取消請求：透過 AbortController 在逾時瞬間中止底層 fetch 與回應串流，不在退回幾何體後繼續背景下載。
 * 4. 版本號防快取：自動讀取頁面既有 ?v= 版本號附加到 .glb 與載入器網址後，避開 GitHub Pages 快取。
 * 5. 直拿／橫拿 3D 鏡頭自適應採明確呼叫（opt-in），不影響全站既有 3D 頁面預設取景。
 * 6. 共用一鍵「爆炸拆解／組回」動畫狀態機：支援中途反向平順折返與 prefers-reduced-motion 瞬時／淡入淡出模式。
 */
(function () {
  'use strict';

  const modelCache = new Map();
  let loaderPromise = null;

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  /** 從目前頁面 script/link 擷取 stamp.py 產生的版本號，避免讀到 GitHub Pages 舊快取 */
  function detectVersion(doc) {
    const d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d || !d.querySelectorAll) return '';
    const els = d.querySelectorAll('script[src*="?v="],link[href*="?v="]');
    for (let i = 0; i < els.length; i++) {
      const raw = els[i].getAttribute('src') || els[i].getAttribute('href') || '';
      const m = raw.match(/[?&]v=([\w.-]+)/);
      if (m) return m[1];
    }
    return '';
  }

  /** 為靜態資源網址補上 ?v= 版本號（已有 v= 則保留原值） */
  function versionedUrl(url, ver, doc) {
    if (!url || typeof url !== 'string') return '';
    if (/^(?:blob:|data:)/i.test(url)) return url;
    if (/[?&]v=/.test(url)) return url;
    const v = ver != null ? String(ver) : detectVersion(doc);
    if (!v) return url;
    const hashIdx = url.indexOf('#');
    const main = hashIdx >= 0 ? url.slice(0, hashIdx) : url;
    const hash = hashIdx >= 0 ? url.slice(hashIdx) : '';
    return main + (main.indexOf('?') >= 0 ? '&' : '?') + 'v=' + encodeURIComponent(v) + hash;
  }

  /** 判斷是否應直接跳過 GLB、改用程式幾何體退路 */
  function shouldSkipGLB(opts) {
    const o = opts || {};
    if (o.forceFallback) return 'forced';
    const win = o.window || (typeof window !== 'undefined' ? window : null);
    if (win) {
      if (win.__LAB_DISABLE_GLB) return 'disabled-flag';
      try {
        const q = win.location && win.location.search || '';
        if (/[?&]glb=0(?:&|$)/.test(q)) return 'query-glb-0';
      } catch (e) { /* 忽略 */ }
    }
    const nav = o.navigator || (typeof navigator !== 'undefined' ? navigator : null);
    if (o.saveDataFallback !== false && nav && nav.connection && nav.connection.saveData) {
      return 'save-data';
    }
    const wasmObj = Object.prototype.hasOwnProperty.call(o, 'WebAssembly') ? o.WebAssembly : (typeof WebAssembly !== 'undefined' ? WebAssembly : undefined);
    if (o.requireWasm !== false && typeof wasmObj !== 'object') {
      return 'no-wasm';
    }
    return '';
  }

  /** 動態載入 r160 同版 GLTFLoader 與內嵌 WASM 的 MeshoptDecoder */
  function ensureLoader(opts) {
    const o = opts || {};
    if (o.loader) return Promise.resolve(o.loader);
    if (loaderPromise && !o.forceReload) return loaderPromise;
    const ver = o.ver != null ? o.ver : detectVersion();
    const baseHref = o.vendorBase || (typeof document !== 'undefined' ? new URL('vendor/three/', document.baseURI).href : 'vendor/three/');
    const gltfUrl = versionedUrl(baseHref + 'GLTFLoader.js', ver);
    const meshoptUrl = versionedUrl(baseHref + 'meshopt_decoder.module.js', ver);
    const importer = o.importer || function (u) { return import(u); };
    loaderPromise = Promise.all([importer(gltfUrl), importer(meshoptUrl)]).then(function (mods) {
      const GLTFLoader = mods[0] && mods[0].GLTFLoader;
      const MeshoptDecoder = mods[1] && (mods[1].MeshoptDecoder || mods[1].default);
      if (typeof GLTFLoader !== 'function') throw new Error('GLTFLoader unavailable');
      const ready = MeshoptDecoder && MeshoptDecoder.ready ? MeshoptDecoder.ready : Promise.resolve();
      return ready.then(function () {
        const loader = new GLTFLoader();
        if (MeshoptDecoder && MeshoptDecoder.supported !== false) {
          loader.setMeshoptDecoder(MeshoptDecoder);
        }
        return loader;
      });
    }).catch(function (err) {
      loaderPromise = null;
      throw err;
    });
    return loaderPromise;
  }

  function applySceneProps(root, opts) {
    if (!root || typeof root.traverse !== 'function') return root;
    const o = opts || {};
    const maxAniso = o.renderer && o.renderer.capabilities && typeof o.renderer.capabilities.getMaxAnisotropy === 'function'
      ? Math.min(4, o.renderer.capabilities.getMaxAnisotropy())
      : 0;
    root.traverse(function (node) {
      if (!node || !node.isMesh) return;
      if (o.castShadow !== undefined) node.castShadow = !!o.castShadow;
      if (o.receiveShadow !== undefined) node.receiveShadow = !!o.receiveShadow;
      const mats = Array.isArray(node.material) ? node.material : (node.material ? [node.material] : []);
      for (let i = 0; i < mats.length; i++) {
        const m = mats[i];
        if (m && m.map && maxAniso > 0) m.map.anisotropy = maxAniso;
      }
    });
    return root;
  }

  function cloneGltfScene(scene) {
    if (!scene || typeof scene.clone !== 'function') return scene;
    return scene.clone(true);
  }

  function disposeTreeResources(root) {
    if (!root || typeof root.traverse !== 'function') return;
    root.traverse(function (node) {
      if (node.geometry && typeof node.geometry.dispose === 'function') node.geometry.dispose();
      const mats = Array.isArray(node.material) ? node.material : (node.material ? [node.material] : []);
      for (let i = 0; i < mats.length; i++) {
        const m = mats[i];
        if (!m) continue;
        if (m.map && typeof m.map.dispose === 'function') m.map.dispose();
        if (typeof m.dispose === 'function') m.dispose();
      }
    });
  }

  function extractBasePath(url) {
    const clean = String(url || '').split(/[?#]/)[0];
    const idx = clean.lastIndexOf('/');
    return idx >= 0 ? clean.slice(0, idx + 1) : '';
  }

  function runFallback(fallback, reason) {
    const node = typeof fallback === 'function' ? fallback(reason) : null;
    return { scene: node, animations: [], isFallback: true, reason: reason || 'fallback' };
  }

  /**
   * 載入壓縮 .glb 模型；若遇到任何環境限制、逾時或錯誤，立即中止底層請求並無縫退回 fallback 程式幾何體。
   * @param {Object} opts - { url, fallback, timeoutMs, renderer, castShadow, receiveShadow, ver, noCache, loader }
   * @returns {Promise<{scene: any, animations: Array, isFallback: boolean, reason: string}>}
   */
  function load(opts) {
    const o = opts || {};
    const skip = shouldSkipGLB(o);
    if (skip) return Promise.resolve(runFallback(o.fallback, skip));
    if (!o.url) return Promise.resolve(runFallback(o.fallback, 'empty-url'));

    const fullUrl = versionedUrl(o.url, o.ver);
    if (!o.noCache && modelCache.has(fullUrl)) {
      const cached = modelCache.get(fullUrl);
      const cloned = applySceneProps(cloneGltfScene(cached.scene), o);
      return Promise.resolve({ scene: cloned, animations: (cached.animations || []).slice(), isFallback: false, reason: '' });
    }

    const timeoutMs = o.timeoutMs > 0 ? o.timeoutMs : 8000;
    const AbortCtor = o.AbortController || (typeof AbortController !== 'undefined' ? AbortController : null);
    const controller = AbortCtor ? new AbortCtor() : null;
    const fetchFn = o.fetch || (typeof fetch === 'function' ? fetch : null);

    return new Promise(function (resolve, reject) {
      let settled = false;
      let activeLoader = null;
      const timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        if (controller) {
          try { controller.abort(); } catch (e) { /* 忽略 */ }
        }
        if (activeLoader && typeof activeLoader.abort === 'function') {
          try { activeLoader.abort(); } catch (e) { /* 忽略 */ }
        }
        reject(new Error('glb-timeout'));
      }, timeoutMs);

      function finishOk(gltf) {
        if (settled) {
          if (gltf && gltf.scene) disposeTreeResources(gltf.scene);
          return;
        }
        settled = true;
        clearTimeout(timer);
        if (!gltf || !gltf.scene) { reject(new Error('empty-gltf-scene')); return; }
        if (!o.noCache) modelCache.set(fullUrl, { scene: gltf.scene, animations: gltf.animations || [] });
        const outScene = applySceneProps(cloneGltfScene(gltf.scene), o);
        resolve({ scene: outScene, animations: (gltf.animations || []).slice(), isFallback: false, reason: '' });
      }

      function finishErr(err) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err || new Error('glb-load-error'));
      }

      ensureLoader(o).then(function (loader) {
        if (settled) return;
        activeLoader = loader;
        // 優先使用可受 AbortController 真實中斷的 fetch + loader.parse 管線
        if (fetchFn && loader && typeof loader.parse === 'function') {
          const fetchOpts = {};
          if (controller) fetchOpts.signal = controller.signal;
          if (loader.withCredentials) fetchOpts.credentials = 'include';
          fetchFn(fullUrl, fetchOpts).then(function (res) {
            if (settled) return null;
            if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : 0));
            return res.arrayBuffer();
          }).then(function (buf) {
            if (settled || !buf) return;
            const resPath = loader.resourcePath || loader.path || extractBasePath(fullUrl);
            try {
              loader.parse(buf, resPath, finishOk, finishErr);
            } catch (err) {
              finishErr(err);
            }
          }).catch(finishErr);
          return;
        }
        // 相容未實作 parse 的自訂測試 loader
        try {
          loader.load(fullUrl, finishOk, undefined, finishErr);
        } catch (err) {
          finishErr(err);
        }
      }).catch(finishErr);
    }).catch(function (err) {
      const msg = err && err.message ? String(err.message) : 'load-failed';
      return runFallback(o.fallback, msg);
    });
  }

  /** 選配（opt-in）直拿／橫拿 3D 舞台鏡頭距離與 FOV 計算 */
  function computeResponsiveCamera(cfg, aspect) {
    if (typeof window !== 'undefined' && window.LabView3DNav && window.LabView3DNav._calcResponsiveCam) {
      return window.LabView3DNav._calcResponsiveCam(cfg || {}, aspect);
    }
    const c = cfg || {};
    const baseDist = c.baseDistance > 0 ? c.baseDistance : 10;
    const baseFov = c.baseFov > 0 ? c.baseFov : 35;
    const refAspect = c.refAspect > 0 ? c.refAspect : 1.35;
    const a = aspect > 0.2 ? aspect : refAspect;
    if (a >= 1) {
      const wideScale = a > 2.1 ? Math.min(1.18, a / 2.1) : 1;
      return { distance: baseDist * wideScale, fov: baseFov, isPortrait: false };
    }
    const power = typeof c.portraitPower === 'number' ? c.portraitPower : 0.58;
    const zoom = typeof c.portraitZoom === 'number' ? c.portraitZoom : 1;
    const ratio = Math.pow(refAspect / Math.max(0.45, a), power) / Math.max(0.5, zoom);
    const maxScale = c.maxDistanceScale > 1 ? c.maxDistanceScale : 1.65;
    const distance = baseDist * clamp(ratio, 0.78, maxScale);
    const fovBoost = clamp((1 - a) * 10, 0, 6);
    const fov = clamp(baseFov + fovBoost, c.minFov || 24, c.maxFov || 52);
    return { distance: distance, fov: fov, isPortrait: true };
  }

  /** 綁定畫布尺寸變化，僅在頁面明確呼叫時自動微調直拿／橫拿 3D 鏡頭 */
  function attachResponsiveCamera(opts) {
    const o = opts || {};
    const camera = o.camera, controls = o.controls, host = o.host;
    if (!camera || !host) return { update: function () {}, dispose: function () {} };
    function update() {
      const rect = host.getBoundingClientRect ? host.getBoundingClientRect() : null;
      const w = rect && rect.width || host.clientWidth || 0;
      const h = rect && rect.height || host.clientHeight || 0;
      if (!(w > 0 && h > 0)) return null;
      const r = computeResponsiveCamera(o, w / h);
      if (camera.isPerspectiveCamera && Math.abs(camera.fov - r.fov) > 0.05) {
        camera.fov = r.fov;
        if (typeof camera.updateProjectionMatrix === 'function') camera.updateProjectionMatrix();
      }
      if (controls) {
        if (r.isPortrait && o.portraitTarget && controls.target) controls.target.copy(o.portraitTarget);
        else if (!r.isPortrait && o.landscapeTarget && controls.target) controls.target.copy(o.landscapeTarget);
        if (controls.target && camera.position) {
          const off = camera.position.clone().sub(controls.target);
          if (off.lengthSq() > 1e-8) {
            const d = clamp(r.distance, controls.minDistance || 0.1, controls.maxDistance || 1e6);
            camera.position.copy(controls.target).add(off.setLength(d));
            if (typeof controls.update === 'function') controls.update();
          }
        }
      }
      if (typeof o.onUpdate === 'function') o.onUpdate(r);
      return r;
    }
    update();
    let ro = null, onWin = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(update);
      ro.observe(host);
    } else if (typeof window !== 'undefined') {
      onWin = update;
      window.addEventListener('resize', onWin);
    }
    return {
      update: update,
      dispose: function () {
        if (ro) ro.disconnect();
        if (onWin && typeof window !== 'undefined') window.removeEventListener('resize', onWin);
      }
    };
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /**
   * 建立一鍵「拆解構造／組回運轉」動畫狀態機（支援中途反向點按立即折返與 reducedMotion）
   * parts: [{ object, offset: [dx, dy, dz], base?: [x, y, z] }]
   */
  function createExploder(opts) {
    const o = opts || {};
    const duration = o.duration > 0 ? o.duration : 0.65;
    let parts = [];
    let progress = 0;   // 0 = 組回，1 = 拆解到位
    let target = 0;
    let reduced = !!o.reducedMotion;
    try {
      if (o.reducedMotion === undefined && typeof window !== 'undefined' && window.matchMedia) {
        reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      }
    } catch (e) { /* 忽略 */ }

    function setParts(list) {
      parts = (list || []).map(function (item) {
        const obj = item.object;
        const base = item.base
          ? [item.base[0], item.base[1], item.base[2]]
          : (obj && obj.position ? [obj.position.x, obj.position.y, obj.position.z] : [0, 0, 0]);
        const off = item.offset || [0, 0, 0];
        return { object: obj, base: base, offset: [off[0] || 0, off[1] || 0, off[2] || 0], label: item.label || null };
      });
      applyProgress();
    }

    function applyProgress() {
      const k = reduced ? target : easeInOutCubic(progress);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (p.object && p.object.position) {
          p.object.position.x = p.base[0] + p.offset[0] * k;
          p.object.position.y = p.base[1] + p.offset[1] * k;
          p.object.position.z = p.base[2] + p.offset[2] * k;
        }
        if (p.label) {
          p.label.visible = k > 0.15;
          if (p.label.material && typeof p.label.material.opacity === 'number') {
            p.label.material.opacity = clamp((k - 0.15) / 0.85, 0, 1);
          }
        }
      }
      if (typeof o.onApply === 'function') o.onApply(k, target === 1);
    }

    function setExploded(flag, immediate) {
      target = flag ? 1 : 0;
      if (immediate || reduced) {
        progress = target;
      }
      applyProgress();
      return target === 1;
    }

    function toggle() { return setExploded(target < 0.5, false); }

    function step(dt) {
      const d = dt > 0 ? Math.min(dt, 0.1) : 0;
      if (reduced) {
        if (progress !== target) { progress = target; applyProgress(); return true; }
        return false;
      }
      if (Math.abs(progress - target) < 1e-4) {
        if (progress !== target) { progress = target; applyProgress(); return true; }
        return false;
      }
      const dir = target > progress ? 1 : -1;
      progress = clamp(progress + dir * (d / duration), 0, 1);
      applyProgress();
      return true;
    }

    if (o.parts) setParts(o.parts);

    return {
      setParts: setParts,
      setExploded: setExploded,
      toggle: toggle,
      step: step,
      isExploded: function () { return target === 1; },
      progress: function () { return progress; },
      eased: function () { return reduced ? target : easeInOutCubic(progress); }
    };
  }

  function clearCache() { modelCache.clear(); }

  /**
   * 使用 Three.js 內建 PMREMGenerator 純程式碼產生柔和物理攝影棚環境反光貼圖（0 KB 外部下載、零 .hdr 檔）
   * @param {Object} THREE - Three.js 命名空間
   * @param {Object} scene - 目標 THREE.Scene（僅設定 scene.environment，不改動 scene.background）
   * @param {Object} renderer - THREE.WebGLRenderer 實例
   * @param {Object} [opts] - { intensity, sigma, domeColor }
   * @returns {{ texture: any, dispose: Function }}
   */
  function applyStudioEnvironment(THREE, scene, renderer, opts) {
    const noop = { texture: null, dispose: function () {} };
    if (!THREE || !scene || !renderer || typeof THREE.PMREMGenerator !== 'function') return noop;
    const o = opts || {};
    const intensity = typeof o.intensity === 'number' && o.intensity > 0 ? o.intensity : 1;
    const sigma = typeof o.sigma === 'number' && o.sigma >= 0 ? o.sigma : 0.04;
    let pmrem = null;
    let envScene = null;
    try {
      pmrem = new THREE.PMREMGenerator(renderer);
      envScene = new THREE.Scene();

      function makeLightPanel(w, h, hex, mult, pos, rotX) {
        const geo = new THREE.PlaneGeometry(w, h);
        let mat;
        if (typeof THREE.MeshStandardMaterial === 'function') {
          mat = new THREE.MeshStandardMaterial({
            color: 0x000000,
            emissive: new THREE.Color(hex),
            emissiveIntensity: mult * intensity,
            roughness: 1,
            metalness: 0,
            side: THREE.DoubleSide
          });
        } else {
          const c = new THREE.Color(hex);
          if (typeof c.multiplyScalar === 'function') c.multiplyScalar(mult * intensity);
          mat = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
        }
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(pos[0], pos[1], pos[2]);
        if (typeof rotX === 'number') {
          mesh.rotation.x = rotX;
        } else if (typeof mesh.lookAt === 'function') {
          mesh.lookAt(0, 0, 0);
        }
        envScene.add(mesh);
      }

      // 1. 柔和漸層天頂穹頂球
      if (typeof THREE.SphereGeometry === 'function') {
        const domeGeo = new THREE.SphereGeometry(85, 24, 16);
        const domeMat = new THREE.MeshBasicMaterial({
          color: o.domeColor != null ? o.domeColor : 0x1c2b3a,
          side: THREE.BackSide
        });
        envScene.add(new THREE.Mesh(domeGeo, domeMat));
      }

      // 2. 上方暖白主柔光板、左前冷青補光板、右後琥珀輪廓反光板、正面眼神光帶
      makeLightPanel(48, 48, 0xfff8ee, 2.35, [0, 42, 8]);
      makeLightPanel(32, 36, 0x7ee8fa, 1.35, [-38, 14, 24]);
      makeLightPanel(28, 34, 0xffb86c, 1.15, [36, 12, -26]);
      makeLightPanel(42, 14, 0xeef6ff, 0.85, [0, 8, 44]);

      // 3. 深色微反光地面圓盤
      const floorGeo = typeof THREE.CircleGeometry === 'function'
        ? new THREE.CircleGeometry(64, 32)
        : new THREE.PlaneGeometry(96, 96);
      let floorMat;
      if (typeof THREE.MeshStandardMaterial === 'function') {
        floorMat = new THREE.MeshStandardMaterial({
          color: 0x0b1520,
          emissive: new THREE.Color(0x162636),
          emissiveIntensity: 0.55 * intensity,
          roughness: 0.85,
          metalness: 0.1,
          side: THREE.DoubleSide
        });
      } else {
        floorMat = new THREE.MeshBasicMaterial({ color: 0x132230, side: THREE.DoubleSide });
      }
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.position.set(0, -24, 0);
      floor.rotation.x = -Math.PI / 2;
      envScene.add(floor);

      const envRT = pmrem.fromScene(envScene, sigma);
      disposeTreeResources(envScene);
      envScene = null;
      if (typeof pmrem.dispose === 'function') pmrem.dispose();
      pmrem = null;

      if (!envRT || !envRT.texture) return noop;
      scene.environment = envRT.texture;
      let disposed = false;
      return {
        texture: envRT.texture,
        dispose: function () {
          if (disposed) return;
          disposed = true;
          if (scene && scene.environment === envRT.texture) scene.environment = null;
          if (typeof envRT.dispose === 'function') envRT.dispose();
        }
      };
    } catch (e) {
      if (envScene) { try { disposeTreeResources(envScene); } catch (_e) { /* 忽略 */ } }
      if (pmrem && typeof pmrem.dispose === 'function') { try { pmrem.dispose(); } catch (_e2) { /* 忽略 */ } }
      return noop;
    }
  }

  const api = {
    COMMON_MODELS: {
      woodBlock: 'assets/models/common/wood-block.glb',
      labTable: 'assets/models/common/lab-table.glb',
      protractor: 'assets/models/common/protractor.glb',
      springScale: 'assets/models/common/spring-scale.glb',
      pulley: 'assets/models/common/pulley.glb'
    },
    detectVersion: detectVersion,
    versionedUrl: versionedUrl,
    shouldSkipGLB: shouldSkipGLB,
    ensureLoader: ensureLoader,
    load: load,
    clearCache: clearCache,
    computeResponsiveCamera: computeResponsiveCamera,
    attachResponsiveCamera: attachResponsiveCamera,
    createExploder: createExploder,
    applyStudioEnvironment: applyStudioEnvironment
  };

  if (typeof window !== 'undefined') window.LabGLB = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
