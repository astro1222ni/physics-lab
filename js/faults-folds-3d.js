/*
 * faults-folds-3d.js — 「地質構造：斷層、褶皺與應力」的 3D 方塊圖（three.js + Blender 5.3 Cycles 烘焙 GLB）
 *
 * 由 js/faults-folds.js 在使用者按「3D」時才載入；切回 2D 時整個釋放。
 * 用法：window.Faults3D.create({ THREE, OrbitControls }, 容器, bridge) → { active, frame, busy, onShow, onTheme, rebuild, resetCamera, camTo, dispose }
 *
 * 幾何與科學對齊（100% 吻合 FaultsCore，比例 1:1 零垂直誇大）：
 * - 斷層：方塊先用斷層面切成上盤、下盤兩個凸多面體，上盤沿華勒斯－博特滑動方向剛體平移，再切回方塊範圍（侵蝕時切掉侵蝕面以上）。
 *   每一個面的地層歸屬皆逐點呼叫 FaultsCore.faultLayerAt 算出，地層、基盤與火成岩脈的錯動和 2D 剖面、地質圖完全一致。
 * - 褶皺：頂面是高度場 min(侵蝕面, 褶皺面)，四面牆從底部一直到頂面，逐點查 FaultsCore.foldLayerAt。
 * - 寫實烘焙升級（透過 window.LabGLB.load 載入 assets/models/faults-folds.glb）：
 *   套用 Cycles CPU 烘焙之 14 層軟硬互層沉積岩紋理與層界風化凹槽 AO、花崗片麻岩基盤、具冷凝邊之火成岩脈、
 *   沿滑移向量定向之斷層擦痕（slickensides）與階步凹凸貼圖，以及博物館玄武岩標本台座、立體指北羅盤與精密立體施力箭頭。
 * - 無縫退路：當 ?glb=0、saveData、無 WebAssembly、離線／404／逾時時，自動無縫退回原有純程式幾何體（零白屏、零 pageerror）。
 */
(function () {
  'use strict';
  const SC = 1 / 300;           // 場景單位：300 m = 1
  const GLB_URL = 'assets/models/faults-folds.glb';
  const LAYERS = ['#f2dfae', '#c7b088', '#e6c592', '#9db497', '#efd3a2', '#b79f7c', '#d8bf8b', '#a2b6a6', '#e5cb9b', '#b09776', '#dac291', '#97ab9a', '#e1c08b', '#a68f74'];

  // 跨開關 3D 檢視重用已解碼之烘焙圖集像素，避免重複解碼
  let cachedBaked = null;

  function ensureLabGLB() {
    if (window.LabGLB && typeof window.LabGLB.load === 'function') return Promise.resolve(window.LabGLB);
    return new Promise(function (resolve) {
      let ver = '';
      const els = document.querySelectorAll('script[src*="?v="],link[href*="?v="]');
      for (let i = 0; i < els.length; i++) {
        const raw = els[i].getAttribute('src') || els[i].getAttribute('href') || '';
        const m = raw.match(/[?&]v=([\w.-]+)/);
        if (m) { ver = m[1]; break; }
      }
      const s = document.createElement('script');
      s.src = new URL('js/lab-glb.js' + (ver ? '?v=' + encodeURIComponent(ver) : ''), document.baseURI).href;
      s.onload = function () { resolve(window.LabGLB || null); };
      s.onerror = function () { s.remove(); resolve(null); };
      document.head.appendChild(s);
    });
  }

  function extractImagePixels(meshNode) {
    if (!meshNode || !meshNode.material || !meshNode.material.map || !meshNode.material.map.image) return null;
    const img = meshNode.material.map.image;
    const w = img.width || img.videoWidth || 0;
    const h = img.height || img.videoHeight || 0;
    if (!(w > 0 && h > 0)) return null;
    try {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, w, h);
      const data = g.getImageData(0, 0, w, h).data;
      return { w: w, h: h, data: data };
    } catch (e) {
      return null;
    }
  }

  function parseBakedAssets(rootScene) {
    if (!rootScene) return null;
    let strataMesh = null, slickMesh = null, plinthNode = null, compassNode = null, shaftNode = null, headNode = null;
    rootScene.traverse(function (n) {
      if (!n || !n.name) return;
      if (n.name === 'StrataSpecimen' && n.isMesh) strataMesh = n;
      else if (n.name === 'SlickensideSpec' && n.isMesh) slickMesh = n;
      else if (n.name === 'SpecimenPlinth') plinthNode = n;
      else if (n.name === 'CompassRose') compassNode = n;
      else if (n.name === 'ArrowShaft' && n.isMesh) shaftNode = n;
      else if (n.name === 'ArrowHead' && n.isMesh) headNode = n;
    });
    const strataPx = cachedBaked && cachedBaked.strataPx ? cachedBaked.strataPx : extractImagePixels(strataMesh);
    const slickPx = cachedBaked && cachedBaked.slickPx ? cachedBaked.slickPx : extractImagePixels(slickMesh);
    if (!strataPx) return null;
    cachedBaked = { strataPx: strataPx, slickPx: slickPx };
    return {
      strataPx: strataPx,
      slickPx: slickPx,
      plinthNode: plinthNode,
      compassNode: compassNode,
      shaftGeo: shaftNode ? shaftNode.geometry : null,
      headGeo: headNode ? headNode.geometry : null
    };
  }

  function create(lib, host, B) {
    const THREE = lib.THREE;
    const K = B.K, T = B.T, D = B.D;
    let C = B.colors();

    // ---------- 畫布與 HUD ----------
    const wrap = document.createElement('div');
    wrap.className = 'c3-wrap';
    wrap.dataset.glb = 'loading';
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-label', T('3D 地質方塊圖：可以看到地層、斷層與褶皺的立體形狀，可拖曳旋轉、縮放',
      '3D geologic block diagram showing the layers, fault and folds in three dimensions; drag to rotate, pinch or scroll to zoom'));
    wrap.appendChild(canvas);
    const hud = document.createElement('div');
    hud.className = 'c3-hud';
    hud.setAttribute('aria-hidden', 'true');
    hud.innerHTML = '<div class="tl"><span data-k="a"></span><span class="m" data-k="b"></span></div>' +
      '<div class="br"><span class="m" data-k="note"></span></div>';
    wrap.appendChild(hud);
    host.appendChild(wrap);
    const hudEl = {}, hudLast = {};
    hud.querySelectorAll('[data-k]').forEach(function (e) { hudEl[e.getAttribute('data-k')] = e; });
    function setHud(k, html) { if (hudLast[k] !== html) { hudLast[k] = html; hudEl[k].innerHTML = html; } }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    } catch (e) {
      wrap.remove();
      throw e;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1.6, 0.05, 500);
    camera.up.set(0, 0, 1);
    const controls = new lib.OrbitControls(camera, canvas);
    const nav = window.LabView3DNav ? LabView3DNav.attach({ THREE, controls, canvas, host: wrap, radius: K.L * SC, T }) : null;
    controls.enableDamping = true;
    controls.dampingFactor = 0.12;
    controls.rotateSpeed = 0.7;
    controls.minDistance = 8;
    controls.maxDistance = 80;
    controls.target.set(0, 0, -2.4);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7f72, 1.85);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.05);
    keyLight.position.set(-9, -13, 17);
    scene.add(keyLight);
    const fill = new THREE.DirectionalLight(0xc4dbff, 0.68);
    fill.position.set(11, 7, 7);
    scene.add(fill);

    function markSharedTree(rootObj) {
      if (!rootObj) return rootObj;
      rootObj.traverse(function (o) {
        o.userData = o.userData || {};
        o.userData.sharedGlb = true;
      });
      return rootObj;
    }

    function disposeObject(obj) {
      obj.traverse(function (o) {
        if (o.userData && o.userData.sharedGlb) {
          // GLB 共用幾何與烘焙貼圖由 LabGLB 快取管理，僅釋放動態建立之獨立材質實例
          if (o.userData.ownMaterial && o.material) {
            (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { m.dispose(); });
          }
          return;
        }
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
            if (m.map) m.map.dispose();
            if (m.bumpMap) m.bumpMap.dispose();
            m.dispose();
          });
        }
      });
    }
    function col(c) { return new THREE.Color(c || '#888888'); }

    // ---------- GLB 烘焙資產狀態 ----------
    let glbAssets = null;
    let glbFallback = false;

    // ---------- 文字標籤（Sprite，固定像素大小） ----------
    const RES = 3;
    let cw = 600, ch = 460;
    function makeLabelCanvas(text, color) {
      const font = '700 ' + 12 * RES + 'px ' + D.FONT;
      const c = document.createElement('canvas');
      let g = c.getContext('2d');
      g.font = font;
      const tw = g.measureText(text).width;
      c.width = Math.ceil(tw + 12 * RES); c.height = Math.ceil(19 * RES);
      g = c.getContext('2d');
      g.beginPath();
      const r = c.height / 2 - RES;
      g.moveTo(r + RES, RES); g.arcTo(c.width - RES, RES, c.width - RES, c.height - RES, r); g.arcTo(c.width - RES, c.height - RES, RES, c.height - RES, r);
      g.arcTo(RES, c.height - RES, RES, RES, r); g.arcTo(RES, RES, c.width - RES, RES, r); g.closePath();
      g.fillStyle = D.dark ? 'rgba(8,12,26,0.82)' : 'rgba(255,255,255,0.9)'; g.fill();
      g.strokeStyle = color; g.globalAlpha = 0.8; g.lineWidth = RES; g.stroke(); g.globalAlpha = 1;
      g.font = font; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, 6 * RES, c.height / 2 + RES * 0.5);
      return c;
    }
    function fitLabel(sp) {
      const k = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, ch);
      sp.scale.set(sp.userData.lw * k, sp.userData.lh * k, 1);
    }
    function label(text, color) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false }));
      sp.userData = { isLabel: true };
      sp.renderOrder = 30;
      const c = makeLabelCanvas(text, color);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
      sp.material.map = tex;
      sp.userData.lw = c.width / RES; sp.userData.lh = c.height / RES;
      fitLabel(sp);
      return sp;
    }

    // ---------- 地層顏色（程式幾何體退路與圖例基準色） ----------
    let PAL = [];
    function hexRGB(h) {
      h = h.trim(); if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
      return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    }
    function readPal() {
      PAL = [];
      for (let c = 0; c <= K.DIKE; c++) {
        const rgb = hexRGB(c === K.BASE ? '#c79aa0' : c === K.DIKE ? (D.dark ? '#e11d48' : '#9f1239') : LAYERS[c]);
        const k = D.dark && c !== K.DIKE ? 0.86 : 1;   // 3D 有打光，深色模式只稍微調暗
        PAL[c] = [rgb[0] * k, rgb[1] * k, rgb[2] * k];
      }
    }
    readPal();

    // 退路專用：純色逐點貼圖（?glb=0 或離線失敗時 100% 維持原貌）
    function fallbackTexture(pw, ph, fn) {
      const c = document.createElement('canvas');
      c.width = pw; c.height = ph;
      const g = c.getContext('2d'), id = g.createImageData(pw, ph), d = id.data;
      const codes = new Int16Array(pw * ph);
      for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) codes[j * pw + i] = fn(i, j);
      for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
        const q = j * pw + i, c0 = codes[q], o = q * 4;
        let cc = c0;
        if (cc === K.AIR) {
          cc = (i > 0 && codes[q - 1] !== K.AIR) ? codes[q - 1] : (j > 0 && codes[q - pw] !== K.AIR) ? codes[q - pw] : (j < ph - 1 && codes[q + pw] !== K.AIR) ? codes[q + pw] : 0;
        }
        const p = PAL[cc] || PAL[0];
        let k = 1;
        if ((i > 0 && codes[q - 1] !== c0 && codes[q - 1] !== K.AIR && c0 !== K.AIR) || (j > 0 && codes[q - pw] !== c0 && codes[q - pw] !== K.AIR && c0 !== K.AIR)) k = 0.7;
        d[o] = p[0] * k; d[o + 1] = p[1] * k; d[o + 2] = p[2] * k; d[o + 3] = 255;
      }
      g.putImageData(id, 0, 0);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return tex;
    }

    function posMod1(v) {
      const r = v - Math.floor(v);
      return r < 0 ? r + 1 : r;
    }

    // 32-bit 整數微砂粒雜湊：無方向性、零週期、零三角函數相位折疊（徹底杜絕同心圓旋紋與摩爾波紋）
    function fineSandGrain(ix, iy) {
      let h = Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296.0 - 0.5;
    }

    function applyMipmapAniso(tex, maxAniso) {
      if (!tex) return tex;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      if (maxAniso > 0) tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      return tex;
    }

    /**
     * 寫實烘焙岩石表面貼圖合成器（同步輸出 BaseColor + BumpMap）：
     * pointFn(i, j, outInfo) 填入：
     *   outInfo.code: FaultsCore 地層代號 (0..13, BASE=14, DIKE=15, AIR=-1)
     *   outInfo.x0, y0, z0: 變形／錯動前的原始岩層三維座標 (m)
     *   outInfo.su, sv: 若為斷層面（slickMode=true），沿斷層走向垂直軸與滑移向量方向之局部座標 (m)
     */
    function bakedRockTextures(pw, ph, opts, pointFn) {
      const spx = glbAssets.strataPx;
      const kpx = glbAssets.slickPx;
      const sw = spx.w, sh = spx.h, sdata = spx.data;
      const bandH = sh / 16;
      const slickOn = !!(opts && opts.slick && kpx);
      const flatTop = !!(opts && opts.flatTop);
      const darkMul = D.dark ? 0.88 : 1.0;

      const cCol = document.createElement('canvas'); cCol.width = pw; cCol.height = ph;
      const gCol = cCol.getContext('2d'), idCol = gCol.createImageData(pw, ph), dCol = idCol.data;

      const cBmp = document.createElement('canvas'); cBmp.width = pw; cBmp.height = ph;
      const gBmp = cBmp.getContext('2d'), idBmp = gBmp.createImageData(pw, ph), dBmp = idBmp.data;

      const nTot = pw * ph;
      const codes = new Int16Array(nTot);
      const x0Arr = new Float32Array(nTot);
      const y0Arr = new Float32Array(nTot);
      const z0Arr = new Float32Array(nTot);
      const suArr = slickOn ? new Float32Array(nTot) : null;
      const svArr = slickOn ? new Float32Array(nTot) : null;
      const info = { code: 0, x0: 0, y0: 0, z0: 0, su: 0, sv: 0 };

      for (let j = 0; j < ph; j++) {
        const row = j * pw;
        for (let i = 0; i < pw; i++) {
          const q = row + i;
          pointFn(i, j, info);
          codes[q] = info.code;
          x0Arr[q] = info.x0;
          y0Arr[q] = info.y0;
          z0Arr[q] = info.z0;
          if (slickOn) { suArr[q] = info.su; svArr[q] = info.sv; }
        }
      }

      const kw = slickOn ? kpx.w : 0, kh = slickOn ? kpx.h : 0, kdata = slickOn ? kpx.data : null;

      for (let j = 0; j < ph; j++) {
        const row = j * pw;
        // 邊框微環境遮蔽（模擬立體岩塊稜角微磨損與接觸陰影）
        const edgeV = Math.min(j, ph - 1 - j) / Math.max(1, ph * 0.035);
        for (let i = 0; i < pw; i++) {
          const q = row + i, o = q * 4;
          const c0 = codes[q];
          let cc = c0;
          let srcQ = q;
          if (cc === K.AIR) {
            if (i > 0 && codes[q - 1] !== K.AIR) { cc = codes[q - 1]; srcQ = q - 1; }
            else if (j > 0 && codes[q - pw] !== K.AIR) { cc = codes[q - pw]; srcQ = q - pw; }
            else if (j < ph - 1 && codes[q + pw] !== K.AIR) { cc = codes[q + pw]; srcQ = q + pw; }
            else if (i < pw - 1 && codes[q + 1] !== K.AIR) { cc = codes[q + 1]; srcQ = q + 1; }
            else cc = 0;
          }
          const band = cc >= 0 && cc <= 15 ? cc : 0;
          const x0 = x0Arr[srcQ], y0 = y0Arr[srcQ], z0 = z0Arr[srcQ];

          // 三維連續岩石座標映射至 Cycles 烘焙 16 帶乾淨沉積岩圖集
          let uNorm = 0.5, tBand = 0.5, grainMul = 1.0;
          if (flatTop && !slickOn) {
            // 平頂層面與褶皺地質圖頂面：取該地層中央純淨細砂岩區並疊加低對比無方向性微砂粒，保持層界色帶清晰無波紋
            uNorm = posMod1(x0 / 1200.0);
            tBand = 0.22 + 0.56 * posMod1(y0 / 1200.0);
            const gVal = fineSandGrain(Math.floor(x0 / 11.0), Math.floor(y0 / 11.0));
            grainMul = 1.0 + gVal * 0.032;
          } else {
            uNorm = posMod1((x0 * 0.743 + y0 * 0.669) / 1100.0);
            if (band < 14) {
              const rawT = (-z0 - band * K.H) / K.H;
              tBand = rawT < 0 ? 0 : rawT > 0.999 ? 0.999 : rawT;
            } else if (band === K.BASE) {
              tBand = 0.18 + 0.64 * posMod1((-z0 - K.NL * K.H) / 600.0);
            } else {
              const dt = (y0 + K.DIKE_W * 0.5) / K.DIKE_W;
              tBand = 0.15 + 0.70 * (dt < 0 ? 0 : dt > 0.999 ? 0.999 : dt);
              uNorm = posMod1((x0 * 0.85 - z0 * 0.52) / 720.0);
            }
            const gSide = fineSandGrain(Math.floor((x0 + y0) / 13.0), Math.floor(z0 / 13.0));
            grainMul = 1.0 + gSide * 0.028;
          }
          const sx = Math.min(sw - 1, Math.floor(uNorm * sw));
          const sy = Math.min(sh - 1, Math.floor(band * bandH + 2.0 + tBand * (bandH - 4.0)));
          const sIdx = (sy * sw + sx) * 4;
          let r = sdata[sIdx] * grainMul, g = sdata[sIdx + 1] * grainMul, b = sdata[sIdx + 2] * grainMul;

          // 深色模式下岩脈加亮對齊 #e11d48，一般地層柔和微壓避免刺眼
          if (D.dark) {
            if (band === K.DIKE) {
              r = Math.min(255, r * 1.36 + 18);
              g = Math.min(255, g * 1.15 + 4);
              b = Math.min(255, b * 1.24 + 10);
            } else {
              r *= darkMul; g *= darkMul; b *= darkMul;
            }
          }

          // 層界與岩脈侵入接觸面立體壓暗（強化地質判讀清晰度）
          let seam = 1.0;
          const diffLeft = (i > 0 && codes[q - 1] !== c0 && codes[q - 1] !== K.AIR && c0 !== K.AIR);
          const diffUp = (j > 0 && codes[q - pw] !== c0 && codes[q - pw] !== K.AIR && c0 !== K.AIR);
          if (diffLeft || diffUp) seam = 0.68;

          const edgeU = Math.min(i, pw - 1 - i) / Math.max(1, pw * 0.035);
          const edgeShade = 0.91 + 0.09 * Math.min(1.0, Math.min(edgeU, edgeV));

          // 凹凸高度（砂岩硬層微凸、頁岩軟層微凹、岩脈凸出、層界凹槽）
          const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255.0;
          let bump = (band === K.DIKE ? 0.72 : band === K.BASE ? 0.58 : (band % 2 === 0 ? 0.60 : 0.36)) + (lum - 0.5) * 0.38;
          if (diffLeft || diffUp) bump -= 0.22;

          // 若為已滑動之斷層崖／斷層擦痕面：沿真實滑移向量 F.rs.slip 疊加 Cycles 烘焙斷層擦痕與階步溝槽！
          // （img_0.webp 縱軸 Y 為平行刮擦擦痕方向，橫軸 X 為垂直滑移之階步張裂紋方向）
          if (slickOn) {
            const ku = posMod1(suArr[srcQ] / 420.0);
            const kv = posMod1(svArr[srcQ] / 360.0);
            const kx = Math.min(kw - 1, Math.floor(ku * kw));
            const ky = Math.min(kh - 1, Math.floor(kv * kh));
            const kIdx = (ky * kw + kx) * 4;
            const kVal = kdata[kIdx] / 255.0; // 約 0.32 ~ 0.92，均值約 0.68
            const slickMod = 0.74 + 0.42 * kVal;
            // 保留地層與岩脈色彩同時浮現擦痕石英纖維亮脊與斷層泥深溝
            const sheen = Math.max(0, kVal - 0.76) * 115.0;
            r = r * slickMod + sheen;
            g = g * slickMod + sheen * 0.98;
            b = b * slickMod + sheen * 0.94;
            bump = bump * 0.45 + kVal * 0.65;
          }

          const mulAll = seam * edgeShade;
          dCol[o] = Math.max(0, Math.min(255, r * mulAll));
          dCol[o + 1] = Math.max(0, Math.min(255, g * mulAll));
          dCol[o + 2] = Math.max(0, Math.min(255, b * mulAll));
          dCol[o + 3] = 255;

          const bv = Math.max(0, Math.min(255, Math.round(bump * 255)));
          dBmp[o] = bv; dBmp[o + 1] = bv; dBmp[o + 2] = bv; dBmp[o + 3] = 255;
        }
      }

      gCol.putImageData(idCol, 0, 0);
      gBmp.putImageData(idBmp, 0, 0);
      const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const mapTex = new THREE.CanvasTexture(cCol);
      mapTex.colorSpace = THREE.SRGBColorSpace;
      applyMipmapAniso(mapTex, maxAniso);
      const bumpTex = new THREE.CanvasTexture(cBmp);
      applyMipmapAniso(bumpTex, Math.min(4, maxAniso));
      return { map: mapTex, bumpMap: bumpTex, flatTop: flatTop };
    }

    function rockMat(texOrPair, isSlickFault) {
      if (texOrPair && texOrPair.bumpMap) {
        const flat = !!texOrPair.flatTop && !isSlickFault;
        return new THREE.MeshStandardMaterial({
          map: texOrPair.map,
          bumpMap: texOrPair.bumpMap,
          bumpScale: isSlickFault ? 0.085 : (flat ? 0.012 : 0.034),
          roughness: isSlickFault ? 0.66 : (flat ? 0.90 : 0.86),
          metalness: isSlickFault ? 0.05 : 0.01,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1
        });
      }
      return new THREE.MeshStandardMaterial({
        map: texOrPair,
        roughness: 0.92,
        metalness: 0,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1
      });
    }

    // ---------- 凸多面體（面＝頂點陣列，單位 m）與平面切割 ----------
    function V(x, y, z) { return [x, y, z]; }
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function addv(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
    function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
    function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function nrm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
    function box(x0, x1, y0, y1, z0, z1) {
      const p = function (i, j, k) { return V(i ? x1 : x0, j ? y1 : y0, k ? z1 : z0); };
      return [
        [p(0, 0, 0), p(0, 1, 0), p(1, 1, 0), p(1, 0, 0)], [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)],
        [p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)], [p(0, 1, 0), p(0, 1, 1), p(1, 1, 1), p(1, 1, 0)],
        [p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0)], [p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)]
      ];
    }
    // 保留 n·p ≤ d 的部分；切口補上一個面（標記 tag）
    function clip(poly, n, d, tag) {
      const out = [], cap = [];
      const EPS = 1e-6;
      poly.forEach(function (f) {
        const pts = f.pts || f, res = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length], da = dot(n, a) - d, db = dot(n, b) - d;
          if (da <= EPS) res.push(a);
          if ((da < -EPS && db > EPS) || (da > EPS && db < -EPS)) {
            const t = da / (da - db), p = addv(a, mul(sub(b, a), t));
            res.push(p); cap.push(p);
          }
          if (Math.abs(da) <= EPS) cap.push(a);
        }
        if (res.length >= 3) out.push({ pts: res, tag: f.tag || 'box' });
      });
      if (cap.length >= 3) {
        const c = mul(cap.reduce(addv, [0, 0, 0]), 1 / cap.length);
        const ref = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
        const eu = nrm(cross(ref, n)), ev = cross(n, eu);
        const uniq = [];
        cap.forEach(function (p) { if (!uniq.some(function (q) { return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-3; })) uniq.push(p); });
        uniq.sort(function (a, b) { return Math.atan2(dot(sub(a, c), ev), dot(sub(a, c), eu)) - Math.atan2(dot(sub(b, c), ev), dot(sub(b, c), eu)); });
        if (uniq.length >= 3) out.push({ pts: uniq, tag: tag });
      }
      return out;
    }
    function translate(poly, u) { return poly.map(function (f) { return { pts: f.pts.map(function (p) { return addv(p, u); }), tag: f.tag }; }); }
    function clipBox(poly, ztop) {
      const L = K.L;
      poly = clip(poly, [1, 0, 0], L, 'box'); poly = clip(poly, [-1, 0, 0], L, 'box');
      poly = clip(poly, [0, 1, 0], L, 'box'); poly = clip(poly, [0, -1, 0], L, 'box');
      poly = clip(poly, [0, 0, -1], K.DEPTH, 'box');
      if (ztop != null) poly = clip(poly, [0, 0, 1], ztop, 'top');
      return poly;
    }

    // 把一個平面多邊形做成貼了地層貼圖的網格；sample(p) 傳回該點的地層代號
    function faceMesh(pts, outward, texel, sample, faceOpts) {
      const n = outward, ref = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0];
      const eu = nrm(cross(ref, n)), ev = cross(n, eu);
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      pts.forEach(function (p) { const u = dot(p, eu), v = dot(p, ev); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); });
      const du = Math.max(1, u1 - u0), dv = Math.max(1, v1 - v0);
      const pw = Math.max(2, Math.min(512, Math.ceil(du / texel))), ph = Math.max(2, Math.min(512, Math.ceil(dv / texel)));
      const base = mul(n, dot(pts[0], n));   // 平面上的一點（沿法線）
      const inward = mul(n, -1.5);

      let texPair, isSlick = false;
      if (glbAssets) {
        const fo = faceOpts || {};
        isSlick = !!(fo.tag === 'fault' && fo.slipDist > 0 && fo.slipDir);
        const eSlip = isSlick ? nrm(fo.slipDir) : null;
        const ePerp = isSlick ? nrm(cross(n, eSlip)) : null;
        const uShift = fo.isHW && fo.uVec ? fo.uVec : null;
        const flatTop = Math.abs(n[2]) > 0.78;
        texPair = bakedRockTextures(pw, ph, { slick: isSlick, flatTop: flatTop }, function (i, j, out) {
          const u = u0 + (i + 0.5) / pw * du, v = v1 - (j + 0.5) / ph * dv;
          const p = addv(addv(addv(base, mul(eu, u)), mul(ev, v)), inward);
          out.code = sample(p);
          const x0 = uShift ? p[0] - uShift[0] : p[0];
          const y0 = uShift ? p[1] - uShift[1] : p[1];
          const z0 = uShift ? p[2] - uShift[2] : p[2];
          out.x0 = x0; out.y0 = y0; out.z0 = z0;
          if (isSlick) {
            out.su = x0 * ePerp[0] + y0 * ePerp[1] + z0 * ePerp[2];
            out.sv = x0 * eSlip[0] + y0 * eSlip[1] + z0 * eSlip[2];
          }
        });
      } else {
        texPair = fallbackTexture(pw, ph, function (i, j) {
          const u = u0 + (i + 0.5) / pw * du, v = v1 - (j + 0.5) / ph * dv;
          return sample(addv(addv(addv(base, mul(eu, u)), mul(ev, v)), inward));
        });
      }

      const pos = [], uv = [], idx = [];
      pts.forEach(function (p) {
        pos.push(p[0] * SC, p[1] * SC, p[2] * SC);
        uv.push((dot(p, eu) - u0) / du, (dot(p, ev) - v0) / dv);
      });
      for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      // 法線一律朝外（三角形方向可能反了）
      const nn = geo.getAttribute('normal');
      if (nn.count && dot([nn.getX(0), nn.getY(0), nn.getZ(0)], n) < 0) {
        for (let i = 0; i < nn.count; i++) nn.setXYZ(i, n[0], n[1], n[2]);
      }
      return new THREE.Mesh(geo, rockMat(texPair, isSlick));
    }

    function polyMeshes(group, poly, texel, sample, blockOpts) {
      const c = mul(poly.reduce(function (s, f) { return addv(s, f.pts.reduce(addv, [0, 0, 0])); }, [0, 0, 0]),
        1 / poly.reduce(function (s, f) { return s + f.pts.length; }, 0));
      const bo = blockOpts || {};
      poly.forEach(function (f) {
        let n = nrm(cross(sub(f.pts[1], f.pts[0]), sub(f.pts[2], f.pts[0])));
        for (let i = 2; i < f.pts.length && Math.hypot(n[0], n[1], n[2]) < 0.5; i++) n = nrm(cross(sub(f.pts[1], f.pts[0]), sub(f.pts[i], f.pts[0])));
        const fc = mul(f.pts.reduce(addv, [0, 0, 0]), 1 / f.pts.length);
        if (dot(n, sub(fc, c)) < 0) n = mul(n, -1);
        const m = faceMesh(f.pts, n, texel, sample, {
          tag: f.tag,
          isHW: !!bo.isHW,
          uVec: bo.uVec,
          slipDir: bo.slipDir,
          slipDist: bo.slipDist
        });
        m.userData.tag = f.tag; m.userData.pts = f.pts;
        group.add(m);
      });
    }

    // ---------- 箭頭（有 GLB 時套用精密導角立體箭頭網格，退路時維持原生圓柱＋圓錐） ----------
    function arrow(from, dir, len, color, thick) {
      const g = new THREE.Group();
      const hl = Math.min(len * 0.45, 0.9), r = thick || 0.12;
      const shaftLen = Math.max(0.01, len - hl);
      if (glbAssets && glbAssets.shaftGeo && glbAssets.headGeo) {
        const m = new THREE.MeshStandardMaterial({
          color: col(color),
          roughness: 0.34,
          metalness: 0.18,
          emissive: col(color),
          emissiveIntensity: 0.22
        });
        const shaft = new THREE.Mesh(glbAssets.shaftGeo, m);
        shaft.scale.set(r, shaftLen, r);
        shaft.userData = { sharedGlb: true, ownMaterial: true };
        const head = new THREE.Mesh(glbAssets.headGeo, m);
        head.scale.set(r * 2.55, hl, r * 2.55);
        head.position.y = shaftLen;
        head.userData = { sharedGlb: true, ownMaterial: false };
        g.add(shaft); g.add(head);
      } else {
        const m = new THREE.MeshStandardMaterial({ color: col(color), roughness: 0.45, metalness: 0.05, emissive: col(color), emissiveIntensity: 0.25 });
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, shaftLen, 14), m);
        shaft.position.y = shaftLen / 2;
        const head = new THREE.Mesh(new THREE.ConeGeometry(r * 2.6, hl, 18), m);
        head.position.y = len - hl / 2;
        g.add(shaft); g.add(head);
      }
      g.position.set(from[0], from[1], from[2]);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dir[0], dir[1], dir[2]).normalize());
      return g;
    }

    // ---------- 場景 ----------
    const world = new THREE.Group();
    scene.add(world);
    const plinthGroup = new THREE.Group();
    world.add(plinthGroup);
    let rock = new THREE.Group(), deco = new THREE.Group();
    world.add(rock); world.add(deco);
    let builtKey = '', fineTimer = 0;

    function attachPlinthIfReady() {
      while (plinthGroup.children.length) plinthGroup.remove(plinthGroup.children[0]);
      if (glbAssets && glbAssets.plinthNode) {
        const plClone = markSharedTree(glbAssets.plinthNode.clone(true));
        plClone.rotation.x = Math.PI * 0.5;
        plinthGroup.add(plClone);
      }
    }

    function keyOf() {
      const s = B.state, F = B.fault(), Fo = B.fold();
      const gFlag = glbAssets ? 'G1' : 'G0';
      return s.mode === 'fault'
        ? ['f', gFlag, F.pl.strike.toFixed(3), F.pl.dip.toFixed(3), F.u.map(function (v) { return v.toFixed(2); }).join(','), F.erode ? 1 : 0, F.st.crit ? 1 : 0, F.st.regime, F.st.SH.toFixed(1), F.st.Sh.toFixed(1), (F.st.eH[0]).toFixed(4), D.dark ? 1 : 0].join('|')
        : ['o', gFlag, Fo.lam, Fo.A, Fo.plunge, Fo.e, Fo.eH[0].toFixed(4), Fo.eH[1].toFixed(4), D.dark ? 1 : 0].join('|');
    }
    function clearGroup(g) { world.remove(g); disposeObject(g); }
    function build(fine) {
      const key = keyOf();
      if (builtKey === key + '*' || (!fine && builtKey === key)) return;
      clearGroup(rock); clearGroup(deco);
      rock = new THREE.Group(); deco = new THREE.Group();
      world.add(rock); world.add(deco);
      const texel = fine ? (glbAssets ? 7 : 9) : 24;
      if (B.state.mode === 'fault') buildFault(texel); else buildFold(texel);
      builtKey = key + (fine ? '*' : '');
      if (!fine) {
        clearTimeout(fineTimer);
        fineTimer = setTimeout(function () { if (api.active && keyOf() === key) { build(true); render(); B.request(); } }, 220);
      }
    }
    function buildFault(texel) {
      const F = B.fault(), pl = F.pl, n = pl.n, L = K.L, u = F.u;
      const ext = Math.hypot(u[0], u[1], u[2]) + 50;
      const sample = function (p) { return K.faultLayerAt(F, p[0], p[1], p[2]); };
      const zcut = F.erode ? F.e : null;
      // 下盤：方塊 ∩ {n·p ≤ 0}
      let fw = box(-L, L, -L, L, -K.DEPTH, 0);
      fw = clip(fw, n, 0, 'fault');
      fw = clipBox(fw, zcut);
      // 上盤：放大的方塊 ∩ {n·p ≥ 0}，平移 u，再切回方塊
      let hw = box(-L - ext, L + ext, -L - ext, L + ext, -K.DEPTH - ext, 0);
      hw = clip(hw, mul(n, -1), 0, 'fault');
      hw = translate(hw, u);
      hw = clipBox(hw, zcut);
      polyMeshes(rock, fw, texel, sample, { isHW: false, uVec: u, slipDir: F.rs.slip, slipDist: F.d });
      polyMeshes(rock, hw, texel, sample, { isHW: true, uVec: u, slipDir: F.rs.slip, slipDist: F.d });
      // 斷層面的輪廓（下盤切口）：會滑動＝實線，鎖住＝虛線
      const fc = fw.filter(function (f) { return f.tag === 'fault'; })[0];
      if (fc) {
        const pts = fc.pts.concat([fc.pts[0]]).map(function (p) { const q = addv(p, mul(n, 4)); return new THREE.Vector3(q[0] * SC, q[1] * SC, q[2] * SC); });
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const mat = F.st.crit ? new THREE.LineBasicMaterial({ color: col(C['ff-fault']) })
          : new THREE.LineDashedMaterial({ color: col(C['ff-fault']), dashSize: 0.35, gapSize: 0.25 });
        const line = new THREE.Line(geo, mat);
        if (!F.st.crit) line.computeLineDistances();
        line.renderOrder = 5;
        deco.add(line);
        // 斷層面淡淡上色（只在還沒錯開時看得到）
        if (F.d === 0) {
          const g2 = new THREE.BufferGeometry().setFromPoints(fc.pts.map(function (p) { const q = addv(p, mul(n, 2)); return new THREE.Vector3(q[0] * SC, q[1] * SC, q[2] * SC); }));
          const idx = []; for (let i = 1; i < fc.pts.length - 1; i++) idx.push(0, i, i + 1); g2.setIndex(idx);
          deco.add(new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ color: col(C['ff-fault']), transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })));
        }
      }
      // 應力箭頭：水平兩對放在方塊外，Sv 在上方
      const st = F.st, zc = -1000 * SC, R0 = L * SC + 0.5;
      const roleCol = function (v) { return v === st.s1 ? C['ff-s1'] : v === st.s3 ? C['ff-s3'] : C.muted; };
      const lenOf = function (v) { return 0.8 + 1.4 * Math.min(2.6, v / st.Sv); };
      [[st.eH, st.SH, 'SH'], [st.eh, st.Sh, 'Sh']].forEach(function (q) {
        const e = q[0], len = lenOf(q[1]), c = roleCol(q[1]);
        // 方塊是正方形：沿 e 方向到邊界的距離
        const reach = L * SC / Math.max(Math.abs(e[0]), Math.abs(e[1])) + 0.4;
        [1, -1].forEach(function (s) {
          const tip = [e[0] * s * reach, e[1] * s * reach, zc];
          deco.add(arrow([tip[0] + e[0] * s * len, tip[1] + e[1] * s * len, zc], [-e[0] * s, -e[1] * s, 0], len, c));
        });
        const lp = new THREE.Vector3(e[0] * (reach + len + 0.5), e[1] * (reach + len + 0.5), zc + 0.6);
        const sp = label(q[2] + (q[1] === st.s1 ? ' = σ1' : q[1] === st.s3 ? ' = σ3' : ' = σ2'), c); sp.position.copy(lp); deco.add(sp);
      });
      const top = Math.max(0, u[2]) * SC, lv = lenOf(st.Sv);
      deco.add(arrow([0.6 * L * SC, -0.6 * L * SC, top + 0.4 + lv], [0, 0, -1], lv, roleCol(st.Sv)));
      const sv = label('Sv' + (st.Sv === st.s1 ? ' = σ1' : st.Sv === st.s3 ? ' = σ3' : ' = σ2'), roleCol(st.Sv));
      sv.position.set(0.6 * L * SC, -0.6 * L * SC, top + 0.8 + lv); deco.add(sv);
      void R0;
      // 上盤、下盤
      const hd = pl.hd, zt = (F.erode ? F.e : 0) * SC;
      const DZ = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'], DE = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
      const dn = function (a) { const i = Math.round((((a % 360) + 360) % 360) / 45) % 8; return [DZ[i], DE[i]]; };
      const ahd = Math.atan2(hd[0], hd[1]) * 180 / Math.PI, vert = pl.dip > 85;
      const nh = vert ? T(dn(ahd)[0] + '側', dn(ahd)[1] + ' side') : T('上盤', 'Hanging wall');
      const nf = vert ? T(dn(ahd + 180)[0] + '側', dn(ahd + 180)[1] + ' side') : T('下盤', 'Footwall');
      const lh = label(nh, C.text); lh.position.set(hd[0] * 1150 * SC, hd[1] * 1150 * SC, (F.erode ? F.e : u[2]) * SC + 0.3); deco.add(lh);
      const lf = label(nf, C.text); lf.position.set(-hd[0] * 1150 * SC, -hd[1] * 1150 * SC, zt + 0.3); deco.add(lf);
      // 滑動方向（上盤的相對位移）
      if (F.d > 0) {
        const s = F.rs.slip, p0 = [hd[0] * 260, hd[1] * 260, -300];
        const q = addv(addv(p0, mul(pl.sv, 0)), u);
        deco.add(arrow([q[0] * SC - s[0] * 0.9, q[1] * SC - s[1] * 0.9, q[2] * SC - s[2] * 0.9], s, 1.8, C['ff-fault'], 0.09));
      }
      northArrow(top);
    }

    function buildFold(texel) {
      const Fo = B.fold(), L = K.L, N = 120;
      const topZ = function (x, y) { return K.foldTop(Fo, x, y); };
      // 頂面：高度場網格，貼圖＝地質圖
      const pos = [], uv = [], idx = [];
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const x = -L + 2 * L * i / N, y = -L + 2 * L * j / N;
        pos.push(x * SC, y * SC, topZ(x, y) * SC); uv.push(i / N, j / N);
      }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i, b = a + 1, c2 = a + N + 1, d2 = c2 + 1;
        idx.push(a, b, d2, a, d2, c2);
      }
      const tp = Math.max(2, Math.min(512, Math.ceil(2 * L / texel)));
      const topTex = glbAssets
        ? bakedRockTextures(tp, tp, { slick: false, flatTop: true }, function (i, j, out) {
            const x = -L + (i + 0.5) / tp * 2 * L, y = L - (j + 0.5) / tp * 2 * L;
            const z = topZ(x, y) - 0.5;
            out.code = K.foldLayerAt(Fo, x, y, z);
            out.x0 = x; out.y0 = y; out.z0 = z - K.foldW(Fo, x, y);
          })
        : fallbackTexture(tp, tp, function (i, j) {
            const x = -L + (i + 0.5) / tp * 2 * L, y = L - (j + 0.5) / tp * 2 * L;
            return K.foldLayerAt(Fo, x, y, topZ(x, y) - 0.5);
          });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      rock.add(new THREE.Mesh(g, rockMat(topTex, false)));

      // 四面牆：底部 −DEPTH 到頂面；貼圖用 (s, z)
      let zmax = -K.DEPTH;
      for (let i = 0; i <= N; i++) { const s = -L + 2 * L * i / N; zmax = Math.max(zmax, topZ(s, -L), topZ(s, L), topZ(-L, s), topZ(L, s)); }
      [[[1, 0], [0, -1]], [[0, 1], [1, 0]], [[-1, 0], [0, 1]], [[0, -1], [-1, 0]]].forEach(function (w) {
        const t = w[0], o = w[1];
        const P = function (s) { return [o[0] * L + t[0] * s, o[1] * L + t[1] * s]; };
        const wp = [], wu = [], wi = [];
        for (let i = 0; i <= N; i++) {
          const s = -L + 2 * L * i / N, p = P(s), zt = topZ(p[0], p[1]);
          wp.push(p[0] * SC, p[1] * SC, zt * SC, p[0] * SC, p[1] * SC, -K.DEPTH * SC);
          wu.push(i / N, (zt + K.DEPTH) / (zmax + K.DEPTH), i / N, 0);
        }
        for (let i = 0; i < N; i++) { const a = 2 * i; wi.push(a, a + 1, a + 3, a, a + 3, a + 2); }
        const pw = Math.max(2, Math.min(512, Math.ceil(2 * L / texel))), ph = Math.max(2, Math.min(512, Math.ceil((zmax + K.DEPTH) / texel)));
        const wallTex = glbAssets
          ? bakedRockTextures(pw, ph, { slick: false, flatTop: false }, function (i, j, out) {
              const s = -L + (i + 0.5) / pw * 2 * L, z = zmax - (j + 0.5) / ph * (zmax + K.DEPTH), p = P(s);
              const px = p[0] - o[0] * 1.5, py = p[1] - o[1] * 1.5, pz = Math.min(z, topZ(p[0], p[1]) - 0.5);
              out.code = K.foldLayerAt(Fo, px, py, pz);
              out.x0 = px; out.y0 = py; out.z0 = pz - K.foldW(Fo, px, py);
            })
          : fallbackTexture(pw, ph, function (i, j) {
              const s = -L + (i + 0.5) / pw * 2 * L, z = zmax - (j + 0.5) / ph * (zmax + K.DEPTH), p = P(s);
              return K.foldLayerAt(Fo, p[0] - o[0] * 1.5, p[1] - o[1] * 1.5, Math.min(z, topZ(p[0], p[1]) - 0.5));
            });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(wu, 2));
        geo.setIndex(wi);
        const nn = []; for (let i = 0; i < wp.length / 3; i++) nn.push(o[0], o[1], 0);
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
        rock.add(new THREE.Mesh(geo, rockMat(wallTex, false)));
      });
      // 底面
      const bot = new THREE.Mesh(new THREE.PlaneGeometry(2 * L * SC, 2 * L * SC), new THREE.MeshStandardMaterial({ color: col('#c79aa0'), roughness: 0.95, side: THREE.DoubleSide }));
      bot.position.z = -K.DEPTH * SC; rock.add(bot);
      // 褶皺軸跡（背斜、向斜）沿頂面畫線
      const ex = Fo.eAx, eh = Fo.eH;
      for (let k = -6; k <= 6; k++) {
        const xp = k * Fo.lam / 2;
        const pts = [];
        for (let i = -60; i <= 60; i++) {
          const s = i / 60 * L * 1.5, x = eh[0] * xp + ex[0] * s, y = eh[1] * xp + ex[1] * s;
          if (Math.abs(x) > L || Math.abs(y) > L) continue;
          pts.push(new THREE.Vector3(x * SC, y * SC, (topZ(x, y) + 6) * SC));
        }
        if (pts.length < 2 || Fo.A < 20) continue;
        const anti = k % 2 === 0;
        deco.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: col(anti ? C['ff-s1'] : C['ff-s3']) })));
        const mid = pts[Math.floor(pts.length / 2)];
        const sp = label(anti ? T('背斜', 'Anticline') : T('向斜', 'Syncline'), anti ? C['ff-s1'] : C['ff-s3']);
        sp.position.set(mid.x, mid.y, mid.z + 0.5); deco.add(sp);
      }
      // σ1 擠壓
      const reach = L * SC / Math.max(Math.abs(eh[0]), Math.abs(eh[1])) + 0.4, zc = -1000 * SC;
      [1, -1].forEach(function (s) {
        deco.add(arrow([eh[0] * s * (reach + 2), eh[1] * s * (reach + 2), zc], [-eh[0] * s, -eh[1] * s, 0], 2, C['ff-s1']));
      });
      const sl = label('σ1', C['ff-s1']); sl.position.set(eh[0] * (reach + 2.6), eh[1] * (reach + 2.6), zc + 0.6); deco.add(sl);
      northArrow(Math.max(0, zmax) * SC);
    }

    function northArrow(top) {
      const L = K.L * SC;
      if (glbAssets && glbAssets.compassNode) {
        const comp = markSharedTree(glbAssets.compassNode.clone(true));
        comp.rotation.x = Math.PI * 0.5;
        comp.scale.set(0.88, 0.88, 0.88);
        comp.position.set(L - 0.5, L + 1.15, top + 0.15);
        deco.add(comp);
        const n = label(T('北', 'N'), C.text);
        n.position.set(L - 0.5, L + 2.45, top + 0.25);
        deco.add(n);
      } else {
        deco.add(arrow([L - 0.5, L + 0.6, top + 0.15], [0, 1, 0], 1.4, C.text, 0.07));
        const n = label(T('北', 'N'), C.text);
        n.position.set(L - 0.5, L + 2.4, top + 0.15);
        deco.add(n);
      }
    }

    // ---------- HUD ----------
    const regimeName = function (r) { return r === 'normal' ? T('正斷層', 'Normal fault') : r === 'reverse' ? T('逆斷層', 'Reverse fault') : T('平移斷層', 'Strike-slip fault'); };
    function updateHud() {
      const nar = cw < 560;
      if (B.state.mode === 'fault') {
        const F = B.fault();
        setHud('a', regimeName(F.st.regime) + (F.st.crit ? T('：會滑動', ': slipping') : T('：還鎖住', ': locked')));
        setHud('b', T('累積滑移 ', 'Total slip ') + B.num(F.d, 0) + ' m' + (F.erode ? T('・已侵蝕成平地', ' · eroded flat') : ''));
        setHud('note', nar ? T('拖曳旋轉；輪廓線＝斷層面', 'Drag to rotate; outline = fault plane')
          : T('拖曳可旋轉。斷層面畫成輪廓線（實線＝會滑動、虛線＝鎖住）；看側面上的地層和紅色岩脈怎麼被錯開。', 'Drag to rotate. The fault plane is outlined (solid = slipping, dashed = locked); watch how the layers and the red dike are offset on the sides.'));
      } else {
        const Fo = B.fold();
        setHud('a', T('翼部傾角 ', 'Limb dip ') + B.num(Fo.limbDip, 1) + '°');
        setHud('b', T('縮短 ', 'Shortened ') + B.num(Fo.shortening * 100, 1) + '%');
        setHud('note', nar ? T('拖曳旋轉；把侵蝕面往下調看看', 'Drag to rotate; try lowering the erosion level')
          : T('拖曳可旋轉。把侵蝕面往下調：頂面露出的地層排成條帶，有傾沒時會變成 V 字形或馬蹄形。', 'Drag to rotate. Lower the erosion level: the layers show up as bands on top, and as V or horseshoe shapes when the fold plunges.'));
      }
    }

    // ---------- 相機 ----------
    function presetFor(kind) {
      const dir = kind === 'top' ? new THREE.Vector3(0, -0.02, 1) : kind === 'side' ? new THREE.Vector3(0.02, -1, 0.06) : new THREE.Vector3(0.75, -1, 0.7);
      dir.normalize();
      const fitD = 7.8 / Math.tan(camera.fov * Math.PI / 360) / Math.min(1, camera.aspect * 0.95);
      const tgt = new THREE.Vector3(0, 0, kind === 'top' ? -1 : (B.state.mode === 'fold' ? -1.6 : -2.6));
      return { pos: tgt.clone().add(dir.multiplyScalar(Math.min(controls.maxDistance, fitD))), tgt: tgt };
    }
    let camAnim = null;
    function camTo(kind, animate) {
      const Pp = presetFor(kind);
      if (!animate || B.reducedMotion) {
        camAnim = null;
        camera.position.copy(Pp.pos); controls.target.copy(Pp.tgt);
        if (nav) nav.home();
        controls.update(); render();
        return;
      }
      camAnim = { t0: performance.now(), dur: 800, p0: camera.position.clone(), t0v: controls.target.clone(), p1: Pp.pos, t1: Pp.tgt };
      B.request();
    }
    controls.addEventListener('start', function () { camAnim = null; });
    function stepCam() {
      if (!camAnim) return;
      const A = camAnim;
      const u = Math.min(1, (performance.now() - A.t0) / A.dur), e = 1 - Math.pow(1 - u, 3);
      const tg = A.t0v.clone().lerp(A.t1, e);
      const d0 = A.p0.clone().sub(A.t0v), d1 = A.p1.clone().sub(A.t1);
      const len = d0.length() * (1 - e) + d1.length() * e;
      const dir = d0.normalize().lerp(d1.normalize(), e);
      if (dir.lengthSq() < 1e-6) dir.copy(d1).normalize();
      controls.target.copy(tg);
      camera.position.copy(tg).add(dir.normalize().multiplyScalar(len));
      if (nav) nav.home();
      if (u >= 1) camAnim = null;
    }

    let moving = false;
    function render() {
      if (!api.active || document.hidden) return;
      const want = Math.min(window.devicePixelRatio || 1, 2);
      if (renderer.getPixelRatio() !== want) { renderer.setPixelRatio(want); renderer.setSize(cw, ch, false); }
      stepCam();
      moving = controls.update();
      const sh = B.reducedMotion ? 0 : B.shake();
      world.position.set((Math.random() - 0.5) * 0.25 * sh, (Math.random() - 0.5) * 0.25 * sh, (Math.random() - 0.5) * 0.12 * sh);
      renderer.render(scene, camera);
    }
    function sizeOf(w) {
      const natural = w < 560 ? 420 : 500;
      return matchMedia('(orientation: landscape) and (max-height: 600px)').matches
        ? Math.min(natural, Math.max(130, innerHeight - 178)) : natural;
    }
    function resize3() {
      const w = wrap.clientWidth;
      if (!w) return;
      const h = sizeOf(w);
      if (canvas.style.height !== h + 'px') canvas.style.height = h + 'px';
      if (cw !== w) Object.keys(hudLast).forEach(function (k) { delete hudLast[k]; });
      cw = w; ch = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      scene.traverse(function (o) { if (o.userData && o.userData.isLabel) fitLabel(o); });
      render();
    }
    function setBg() {
      scene.background = col(C['canvas-bg'] || (D.dark ? '#0b1220' : '#f8fafc'));
      hemi.intensity = D.dark ? 1.5 : 1.85;
    }
    setBg();
    const ro = window.ResizeObserver ? new ResizeObserver(function () { resize3(); }) : null;
    if (ro) ro.observe(wrap); else window.addEventListener('resize', resize3);
    controls.addEventListener('change', function () { B.request(); });
    canvas.addEventListener('webglcontextlost', function (ev) {
      ev.preventDefault();
      if (api.active && B.onContextLost) B.onContextLost();
    });

    function update() { build(false); updateHud(); }
    const api = {
      active: true,
      isFallback: function () { return glbFallback; },
      glbReady: function () { return !!glbAssets; },
      frame: function () { update(); render(); },
      busy: function () { return !!camAnim || moving || B.shake() > 0; },
      onShow: function () { resize3(); update(); camTo('tilt', false); },
      onTheme: function () {
        C = B.colors(); readPal(); setBg();
        Object.keys(hudLast).forEach(function (k) { delete hudLast[k]; });
        builtKey = '';
        update(); render();
      },
      rebuild: function () { builtKey = ''; update(); render(); },
      resetCamera: function () { camTo('tilt', true); },
      camTo: function (kind) { camTo(kind, true); },
      dispose: function () {
        api.active = false;
        clearTimeout(fineTimer);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', resize3);
        if (nav) nav.dispose();
        controls.dispose();
        while (plinthGroup.children.length) plinthGroup.remove(plinthGroup.children[0]);
        disposeObject(scene);
        renderer.dispose();
        renderer.forceContextLoss();
        wrap.remove();
      }
    };

    const w0 = wrap.clientWidth;
    if (w0) {
      cw = w0; ch = sizeOf(w0);
      canvas.style.height = ch + 'px';
      renderer.setSize(cw, ch, false);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
    }
    // 首幀先立即呈現零延遲幾何體，隨後無縫掛入烘焙 GLB 資產（若 ?glb=0／斷網／逾時則維持退路）
    update();
    camTo('tilt', false);

    ensureLabGLB().then(function (labGlb) {
      if (!api.active) return;
      if (!labGlb) {
        glbFallback = true;
        wrap.dataset.glb = 'fallback';
        wrap.dataset.glbReason = 'no-lab-glb';
        return;
      }
      return labGlb.load({
        url: GLB_URL,
        renderer: renderer,
        fallback: function (reason) {
          glbFallback = true;
          wrap.dataset.glb = 'fallback';
          wrap.dataset.glbReason = reason || 'fallback';
          return null;
        }
      });
    }).then(function (res) {
      if (!api.active || !res) return;
      if (res.isFallback || !res.scene) {
        glbFallback = true;
        wrap.dataset.glb = 'fallback';
        if (res.reason) wrap.dataset.glbReason = res.reason;
        return;
      }
      const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      res.scene.traverse(function (node) {
        if (!node || !node.isMesh || !node.material) return;
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        for (let i = 0; i < mats.length; i++) {
          const m = mats[i];
          if (!m) continue;
          applyMipmapAniso(m.map, maxAniso);
          applyMipmapAniso(m.bumpMap, maxAniso);
          applyMipmapAniso(m.normalMap, maxAniso);
          applyMipmapAniso(m.roughnessMap, maxAniso);
          applyMipmapAniso(m.aoMap, maxAniso);
        }
      });
      const parsed = parseBakedAssets(res.scene);
      if (!parsed) {
        glbFallback = true;
        wrap.dataset.glb = 'fallback';
        wrap.dataset.glbReason = 'invalid-glb-nodes';
        return;
      }
      glbAssets = parsed;
      glbFallback = false;
      wrap.dataset.glb = 'ready';
      attachPlinthIfReady();
      builtKey = '';
      build(true);
      render();
      B.request();
    }).catch(function () {
      if (!api.active) return;
      glbFallback = true;
      wrap.dataset.glb = 'fallback';
    });

    return api;
  }

  window.Faults3D = { create: create };
})();
