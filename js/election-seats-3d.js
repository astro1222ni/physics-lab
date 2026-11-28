/* The plan and the chamber use the same seat coordinates, party order and upholstery. */
(function () {
  'use strict';
  const K = window.ElectionSeats;
  const letter = i => String.fromCharCode(65 + i);
  function palette() {
    const css = getComputedStyle(document.querySelector('.es'));
    return Array.from({ length: 5 }, (_, i) => css.getPropertyValue('--ink-' + letter(i).toLowerCase()).trim());
  }
  function fabric(party, size, withLetter) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'), colors = palette(), step = size / (withLetter ? 6 : 2);
    g.fillStyle = colors[party]; g.fillRect(0, 0, size, size);
    g.strokeStyle = g.fillStyle = party === 2 || party === 3 ? '#514651' : '#cfc3c5';
    g.lineWidth = Math.max(1, size / 38);
    g.beginPath();
    for (let k = -size; k < size * 2; k += step) {
      if (party === 0) { g.moveTo(k, 0); g.lineTo(k - size, size); }
      if (party === 2 || party === 4) { g.moveTo(k, 0); g.lineTo(k, size); }
      if (party === 2 || party === 3) { g.moveTo(0, k); g.lineTo(size, k); }
      if (party === 1) for (let y = step / 2; y < size; y += step) {
        g.moveTo(k + step / 2 + step / 6, y); g.arc(k + step / 2, y, step / 6, 0, 2 * Math.PI);
      }
    }
    if (party === 1) g.fill(); else g.stroke();
    if (withLetter) {
      g.fillStyle = '#332d34'; g.beginPath(); g.arc(size / 2, size / 2, size * .32, 0, Math.PI * 2); g.fill();
      g.font = 'bold ' + Math.round(size * .48) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#f2ece3'; g.fillText(letter(party), size / 2, size * .51);
    }
    return c;
  }

  async function create(host, T, active) {
    const [THREE, { OrbitControls }] = await Promise.all([
      import('../vendor/three/three.module.min.js'), import('../vendor/three/OrbitControls.js')
    ]);
    if (!active()) return null;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(33, 1, .1, 100);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const canvas = renderer.domElement;
    canvas.tabIndex = 0; canvas.setAttribute('aria-label', T('可旋轉、平移的國會議場', 'Chamber with orbit and pan controls'));
    host.prepend(canvas);
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true; controls.dampingFactor = .16;
    controls.minDistance = 3; controls.maxDistance = 35; controls.maxPolarAngle = Math.PI * .49;
    const nav = LabView3DNav.attach({ THREE, controls, host, canvas, radius: 5, T });
    const hemisphere = new THREE.HemisphereLight(0xfff6e9, 0x5e5260, 2.05);
    const sun = new THREE.DirectionalLight(0xfff2e2, 2.8);
    sun.position.set(-4, 10, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); sun.shadow.normalBias = .025;
    scene.add(hemisphere, sun);
    const materials = [], textures = [], geometries = new Set();
    const mat = (color, metalness = 0) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness: .7, metalness }); materials.push(m); return m;
    };
    const wood = mat(0x9b8072), trim = mat(0x63544e), floor = mat(0xb2a69b), rib = mat(0x81716b);
    const base = mat(0x473e43), brass = mat(0x998c7d, .35);
    const grain = document.createElement('canvas'); grain.width = 192; grain.height = 96;
    const g = grain.getContext('2d');
    g.fillStyle = '#d8c5b6'; g.fillRect(0, 0, 192, 96);
    for (let y = 0; y < 96; y += 3) {
      g.strokeStyle = y % 12 ? '#a58e7d80' : '#eadcd0a8'; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= 192; x += 6) g.lineTo(x, y + 1.5 * Math.sin(x / 22 + y / 12));
      g.stroke();
    }
    const veneer = new THREE.CanvasTexture(grain); veneer.colorSpace = THREE.SRGBColorSpace;
    textures.push(veneer);
    const deskWood = mat(0xd7c7b9); deskWood.map = veneer;
    const fabrics = palette().map((color, i) => {
      const tex = new THREE.CanvasTexture(fabric(i, 128, true));
      tex.colorSpace = THREE.SRGBColorSpace; textures.push(tex);
      const m = mat(0xffffff); m.map = tex;
      return { plain: mat(color), marked: m };
    });
    const box = new THREE.BoxGeometry(1, 1, 1), post = new THREE.CylinderGeometry(1, 1, 1, 14);
    geometries.add(box); geometries.add(post);
    const padding = new THREE.Shape();
    padding.moveTo(-.37,-.48); padding.lineTo(.37,-.48); padding.quadraticCurveTo(.48,-.48,.48,-.36);
    padding.lineTo(.48,.34); padding.quadraticCurveTo(.48,.48,.34,.48); padding.lineTo(-.34,.48);
    padding.quadraticCurveTo(-.48,.48,-.48,.34); padding.lineTo(-.48,-.36); padding.quadraticCurveTo(-.48,-.48,-.37,-.48);
    const upholstered = new THREE.ExtrudeGeometry(padding, { depth:.9, bevelEnabled:true, bevelSegments:2,
      bevelSize:.025, bevelThickness:.05, curveSegments:4 });
    upholstered.center();
    const badgeFace = new THREE.PlaneGeometry(1,1);
    geometries.add(upholstered); geometries.add(badgeFace);
    function mesh(geo, material, parent, x, y, z, sx = 1, sy = 1, sz = 1) {
      const obj = new THREE.Mesh(geo, material); obj.position.set(x, y, z); obj.scale.set(sx, sy, sz);
      obj.castShadow = obj.receiveShadow = true; parent.add(obj); return obj;
    }
    function crescent(inner, outer, lo, hi, height, material, parent, y) {
      const shape = new THREE.Shape();
      shape.absarc(0, 0, outer, lo, hi, false);
      shape.lineTo(inner * Math.cos(hi), inner * Math.sin(hi));
      shape.absarc(0, 0, inner, hi, lo, true); shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 48 });
      geometries.add(geo);
      const obj = mesh(geo, material, parent, 0, y, 0); obj.rotation.x = -Math.PI / 2;
    }
    const dais = new THREE.Group(); scene.add(dais);
    mesh(post, wood, dais, 0, .14, .48, 1.28, .28, .64);
    mesh(box, trim, dais, 0, .47, .48, 1.3, .49, .52);
    mesh(box, deskWood, dais, 0, .74, .48, 1.55, .1, .65);
    mesh(box, brass, dais, 0, .81, .35, .45, .04, .21);
    mesh(box, base, dais, -.27, .86, .42, .035, .23, .035);
    mesh(box, base, dais, -.27, .99, .40, .05, .06, .10);
    const footprint = new THREE.Shape();
    footprint.absarc(0,0,5.65,0,Math.PI,false);
    footprint.quadraticCurveTo(-5.1,-1.55,0,-1.65); footprint.quadraticCurveTo(5.1,-1.55,5.65,0);
    const groundGeo = new THREE.ExtrudeGeometry(footprint,{depth:.18,bevelEnabled:true,bevelThickness:.055,bevelSize:.04,bevelSegments:2,curveSegments:56});
    geometries.add(groundGeo);
    const ground = mesh(groundGeo, floor, scene, 0, -.25, 0); ground.rotation.x = -Math.PI / 2;
    ground.castShadow = false;
    let chamber = null, seats = [], count = 0, frame = 0, disposed = false;
    function invalidate() {
      if (disposed || frame || document.hidden) return;
      frame = requestAnimationFrame(() => { frame = 0; controls.update(); renderer.render(scene, camera); });
    }
    function clearChamber() {
      if (!chamber) return;
      scene.remove(chamber);
      chamber.traverse(o => {
        if (o.geometry?.type === 'ExtrudeGeometry' && o.geometry !== upholstered) {
          o.geometry.dispose(); geometries.delete(o.geometry);
        }
      });
    }
    function build(n) {
      clearChamber(); chamber = new THREE.Group(); scene.add(chamber); seats = [];
      const points = K.layout(n), rows = [...new Map(points.map(p => [p.row, p.radius])).entries()].sort((a,b) => a[0]-b[0]);
      const size = Math.min(.78, 4.8 / Math.sqrt(n));
      rows.forEach(([row, radius]) => {
        const r = radius * 5, y = row * .28, half = rows.length > 1 ? Math.min(.54, (rows[1][1] - rows[0][1]) * 2.5) : .55;
        crescent(Math.max(.2, r - half), r + half, 0, Math.PI, .18 + y, wood, chamber, -.02);
        crescent(r - half, r - half + .045, 0, Math.PI, .026, brass, chamber, .16 + y);
        crescent(r + half - .04, r + half, 0, Math.PI, .05, rib, chamber, .16 + y);
      });
      for (const p of points) {
        const unit = new THREE.Group();
        unit.position.set(p.x * 5, .17 + p.row * .28, -p.z * 5);
        unit.rotation.y = Math.atan2(-p.x, p.z); unit.scale.setScalar(size); chamber.add(unit);
        mesh(post, base, unit, 0, .20, 0, .16, .40, .16);
        const cushion = mesh(upholstered, base, unit, 0, .41, 0, .8, .19, .65);
        const back = mesh(upholstered, base, unit, 0, .76, -.31, .85, .72, .16); back.rotation.x = -.10;
        const badge = mesh(badgeFace, base, unit, 0, .78, -.211, .70, .55, 1); badge.rotation.x = -.10;
        for (const side of [-1, 1]) mesh(box, trim, unit, side * .44, .53, -.025, .10, .18, .65);
        mesh(box, deskWood, unit, 0, .60, .50, .91, .10, .29);
        const plate = mesh(box, brass, unit, 0, .66, .5, .32, .025, .17);
        seats.push({ cushion, back, badge, plate });
      }
      count = n;
    }
    function set(allocation, focus) {
      const own = K.owners(allocation);
      if (count !== own.length) build(own.length);
      own.forEach((p, i) => {
        const seat = seats[i];
        seat.cushion.material = seat.back.material = fabrics[p].plain;
        seat.badge.material = fabrics[p].marked;
        seat.plate.material = p === focus ? brass : trim;
      });
      canvas.dataset.seats = allocation.join(','); invalidate();
    }
    function theme() {
      const dark = LabDraw.dark;
      scene.background = new THREE.Color(dark ? 0x282529 : 0xece7df);
      floor.color.setHex(dark ? 0x665e60 : 0xb2a69b); invalidate();
    }
    function fit() {
      const aspect = Math.max(.5, host.clientWidth / Math.max(1, host.clientHeight));
      camera.aspect = aspect; camera.updateProjectionMatrix();
      controls.target.set(0, .24, -1.85);
      const distance = Math.max(12, 19.8 / aspect);
      camera.position.copy(controls.target).add(new THREE.Vector3(.08, .76, .65).normalize().multiplyScalar(distance));
      controls.update(); nav.home(); invalidate();
    }
    function resize() {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); invalidate();
    }
    controls.addEventListener('change', invalidate);
    const observer = new ResizeObserver(resize); observer.observe(host);
    document.addEventListener('visibilitychange', invalidate);
    theme(); resize(); fit();
    return { set, fit, theme, dispose() {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect();
      document.removeEventListener('visibilitychange', invalidate); controls.removeEventListener('change', invalidate);
      nav.dispose(); controls.dispose(); clearChamber();
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
      sun.shadow.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    } };
  }
  window.ElectionChamber = { create, palette, fabric, letter };
})();
