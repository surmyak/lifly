// Plate calculator: one end of an Olympic bar in 3D. Cast-iron plates slide onto the sleeve when weight goes up and slide off when it goes down.
// Our own geometry (lathe profiles), no third-party models. Units: millimetres.
import * as THREE from './vendor/three.module.min.js';

// real-ish cast-iron plate sizes: diameter and thickness by weight
const SIZE = { 25: [450, 44], 20: [450, 36], 15: [400, 32], 10: [325, 28], 5: [250, 24], 2.5: [205, 19], 1.25: [165, 15], 0.5: [130, 11] };
const SLEEVE = 415, SLEEVE_R = 25, HOLE = 26.5, EASE = t => 1 - Math.pow(1 - t, 3.2);
const fmt = w => String(w).replace('.', ',');

// soft studio light baked into an environment map, so the iron and steel have something to reflect
export function studioEnv(renderer) {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
  const room = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: 0x18181a, side: THREE.BackSide })); room.scale.set(40, 20, 40); s.add(room);
  [[0, 9.5, 0, 14, .2, 10, 3.2], [-19.5, 4, 4, .2, 6, 16, 1.4], [19.5, 3, -2, .2, 8, 10, 2.2], [4, 2, 19.5, 18, 5, .2, .9]].forEach(([x, y, z, w, h, d, k]) => {
    const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k) })); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m);
  });
  const pm = new THREE.PMREMGenerator(renderer), tex = pm.fromScene(s, 0.04).texture; pm.dispose(); return tex;
}

// the plate's cross-section turned around the bar: hub, recessed face, raised rim with rounded edges
function plateGeo(w) {
  const [D, t] = SIZE[w], R = D / 2, h = t / 2, hub = Math.max(HOLE + 14, R * 0.3), rim = R - Math.max(12, R * 0.1), rec = Math.min(6, t * 0.2), e = 3.5;
  const p = [[HOLE, -h + 1], [HOLE + 1.5, -h], [hub - 2, -h], [hub + 3, -h + rec], [rim - 4, -h + rec], [rim, -h + 0.5], [R - e, -h], [R - e * 0.3, -h + e * 0.7], [R, -h + e],
    [R, h - e], [R - e * 0.3, h - e * 0.7], [R - e, h], [rim, h - 0.5], [rim - 4, h - rec], [hub + 3, h - rec], [hub - 2, h], [HOLE + 1.5, h], [HOLE, h - 1], [HOLE, -h + 1]];
  const g = new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 120);
  g.rotateZ(-Math.PI / 2); // lathe axis (y) becomes the bar axis (x)
  return { g, R, t, hub, rim, rec };
}

// raised lettering on the outer face: "20 KG" twice around the ring, cast in the same iron but catching more light
function labelTex(w, R, hub, rim) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), k = S / (2 * R), size = Math.min(Math.max(R * 0.16, 24) * k, (rim - hub) * k * 0.5, 120), mid = rim * k - size * 0.72;
  x.translate(S / 2, S / 2); x.fillStyle = '#fff'; x.font = `700 ${size}px Geologica, -apple-system, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  const arc = (txt, start, dir) => {
    const chars = [...txt], widths = chars.map(ch => x.measureText(ch).width + size * 0.08), total = widths.reduce((a, b) => a + b, 0);
    let a = start - dir * (total / mid) / 2;
    chars.forEach((ch, i) => { const da = widths[i] / mid; a += dir * da / 2; x.save(); x.rotate(a); x.translate(0, -mid); if (dir < 0) x.rotate(Math.PI); x.fillText(ch, 0, 0); x.restore(); a += dir * da / 2; });
  };
  arc(`${fmt(w)} KG`, 0, 1); arc(`${fmt(w)} KG`, Math.PI, -1);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function mountPlates(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.environment = studioEnv(renderer);
  const cam = new THREE.PerspectiveCamera(24, 1, 50, 6000);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(500, 900, 700); scene.add(key);
  const rimL = new THREE.DirectionalLight(0xffffff, 0.9); rimL.position.set(-600, 300, -500); scene.add(rimL);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222224, 0.35));

  // cast-iron grain: fine random speckle as a bump map
  const nc = document.createElement('canvas'); nc.width = nc.height = 256; const nx = nc.getContext('2d'), nd = nx.createImageData(256, 256);
  for (let i = 0; i < nd.data.length; i += 4) { const v = 110 + Math.random() * 90; nd.data[i] = nd.data[i + 1] = nd.data[i + 2] = v; nd.data[i + 3] = 255; }
  nx.putImageData(nd, 0, 0); const grain = new THREE.CanvasTexture(nc); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(6, 2);
  const iron = new THREE.MeshStandardMaterial({ color: 0x2b2b2e, metalness: 0.6, roughness: 0.55, envMapIntensity: 1.25, bumpMap: grain, bumpScale: 0.9 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xe2e2e6, metalness: 1, roughness: 0.26 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x8a8a90, metalness: 1, roughness: 0.4 });
  const rig = new THREE.Group(); scene.add(rig);
  const cyl = (r, len, mat, x0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 64), mat); m.rotation.z = Math.PI / 2; m.position.x = x0 + len / 2; rig.add(m); return m; };
  cyl(14, 420, dark, -440);                 // the shaft, running off to the left
  cyl(39, 22, steel, -22);                  // inner collar the plates rest against
  cyl(SLEEVE_R, SLEEVE, steel, 0);          // sleeve
  const cap = new THREE.Mesh(new THREE.CircleGeometry(SLEEVE_R - 3, 48), dark); cap.rotation.y = Math.PI / 2; cap.position.x = SLEEVE + 0.2; rig.add(cap);
  // a spring collar that rides just outside the last plate
  const clip = new THREE.Mesh(new THREE.TorusGeometry(SLEEVE_R + 5, 4.5, 16, 64), steel); clip.rotation.y = Math.PI / 2; rig.add(clip);
  const clip2 = clip.clone(); rig.add(clip2);
  // soft contact shadow on an unseen floor
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sx = sc.getContext('2d'), gr = sx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -226; rig.add(shadow);

  const cache = {};
  const makePlate = w => {
    const c = cache[w] ||= (() => { const pg = plateGeo(w); return { ...pg, tex: labelTex(w, pg.R, pg.hub, pg.rim) }; })();
    const grp = new THREE.Group(), mat = iron.clone(); mat.transparent = true;
    grp.add(new THREE.Mesh(c.g, mat));
    // lettering sits on the recessed outer face, facing the end of the sleeve
    const lm = new THREE.MeshStandardMaterial({ map: c.tex, transparent: true, color: 0xc8c8cd, metalness: 0.7, roughness: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(c.R * 2, c.R * 2), lm); label.rotation.y = Math.PI / 2; label.position.x = c.t / 2 - c.rec + 0.4;
    grp.add(label);
    grp.userData = { w, t: c.t, R: c.R, mats: [mat, lm] };
    rig.add(grp); return grp;
  };

  let plates = [], anims = [], raf = 0;
  const fit = () => {
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return;
    renderer.setSize(W, H); cam.aspect = W / H;
    // three-quarter view from the end of the bar, a little above: plate faces and their lettering read, the stack reads as depth
    cam.position.set(1000, 300, 900); cam.lookAt(120, -8, 0);
    cam.zoom = Math.min(1.1, cam.aspect / 1.38); cam.updateProjectionMatrix();
  };
  const draw = () => renderer.render(scene, cam);
  const tick = now => {
    raf = 0;
    anims = anims.filter(a => { const p = Math.min(1, Math.max(0, (now - a.t0) / a.dur)); a.step(EASE(p)); if (p >= 1) a.done?.(); return p < 1; });
    draw(); if (anims.length) raf = requestAnimationFrame(tick);
  };
  const run = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const tween = (from, to, dur, delay, apply, done) => { const t0 = performance.now() + delay; anims.push({ t0, dur, step: e => apply(from + (to - from) * e), done }); run(); };
  const setOpacity = (g, o) => g.userData.mats.forEach(m => { m.opacity = o; });
  const stackEnd = list => list.reduce((x, p) => x + p.userData.t + 1, 0);
  const moveClips = (x, animate) => {
    const to = Math.min(SLEEVE - 12, x + 10);
    if (!animate) { clip.position.x = to; clip2.position.x = to + 9; return; }
    tween(clip.position.x, to, 520, 0, v => { clip.position.x = v; clip2.position.x = v + 9; });
  };

  // per-side plates, heaviest first; keeps the plates that stay, slides the rest off and the new ones on
  function set(list, animate = true) {
    let keep = 0; while (keep < plates.length && keep < list.length && plates[keep].userData.w === list[keep]) keep++;
    const gone = plates.slice(keep); plates = plates.slice(0, keep);
    gone.reverse().forEach((g, i) => {
      if (!animate) { rig.remove(g); return; }
      tween(g.position.x, SLEEVE + 260, 420, i * 50, v => { g.position.x = v; setOpacity(g, Math.max(0, 1 - (v - SLEEVE) / 200)); }, () => rig.remove(g));
    });
    let x = stackEnd(plates);
    list.slice(keep).forEach((w, i) => {
      const g = makePlate(w), at = x + g.userData.t / 2; x += g.userData.t + 1; plates.push(g);
      if (!animate) { g.position.x = at; return; }
      g.position.x = SLEEVE + 320; setOpacity(g, 0);
      tween(SLEEVE + 320, at, 560, gone.length * 40 + i * 70, v => { g.position.x = v; setOpacity(g, Math.min(1, (SLEEVE + 320 - v) / 160)); });
    });
    const maxR = Math.max(150, ...list.map(w => SIZE[w][0] / 2));
    shadow.scale.set(Math.max(200, x + 120), maxR * 0.9, 1); shadow.position.set(Math.max(100, x / 2), -maxR - 1, 0);
    moveClips(x, animate);
    if (!animate) draw(); else run();
    return x <= SLEEVE - 30; // false: the plates don't fit on the sleeve
  }

  fit(); set([], false);
  const ro = new ResizeObserver(() => { fit(); draw(); }); ro.observe(host);
  return { set, fits: list => list.reduce((a, w) => a + SIZE[w][1] + 1, 0) <= SLEEVE - 30, dispose() { ro.disconnect(); cancelAnimationFrame(raf); renderer.dispose(); host.innerHTML = ''; } };
}
