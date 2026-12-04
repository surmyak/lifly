// Rest timer: a classic sports stopwatch in 3D. Steel case, crown with a bow on top, a side pusher, dark dial with 60 ticks.
// The hand points at the time left (one turn = the whole rest) and a pale wedge fills the dial from 12 to the hand.
// Pressing the crown (tapping the watch) starts and pauses, with a short click-down of the crown.
// Our own geometry, no third-party models. Units: millimetres-ish, like plates3d.js.
import * as THREE from './vendor/three.module.min.js';
import { studioEnv } from './plates3d.js?v=5';

const R = 300, SEG = 240, EASE = t => 1 - Math.pow(1 - t, 3.2);

// dial face: dark, 60 ticks (every fifth longer), drawn once on a canvas
function dialTex(r) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), k = S / (2 * r);
  x.translate(S / 2, S / 2);
  const g = x.createRadialGradient(0, -S * 0.2, 0, 0, 0, S / 2); g.addColorStop(0, '#26262a'); g.addColorStop(1, '#131315');
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, S / 2, 0, Math.PI * 2); x.fill();
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0; x.save(); x.rotate((i / 60) * Math.PI * 2);
    x.fillStyle = big ? '#f2f2f3' : 'rgba(255,255,255,.45)'; const w = (big ? 7 : 3) , len = (big ? 34 : 16) * k * 0.9;
    x.fillRect(-w / 2, -S / 2 + 22 * k, w, len); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function mountTimer(host, onPress) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.environment = studioEnv(renderer);
  const cam = new THREE.PerspectiveCamera(24, 1, 50, 8000);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(500, 900, 700); scene.add(key);
  const rimL = new THREE.DirectionalLight(0xffffff, 0.9); rimL.position.set(-600, 300, -500); scene.add(rimL);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222224, 0.35));

  const steel = new THREE.MeshStandardMaterial({ color: 0xe8e8ec, metalness: 1, roughness: 0.2 });
  const brushed = new THREE.MeshStandardMaterial({ color: 0xbdbdc2, metalness: 1, roughness: 0.38 });
  const knurl = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 1, roughness: 0.3, flatShading: true });

  // the watch faces the viewer, turned a little so the case reads as solid; lowered so the crown fits above
  const rig = new THREE.Group(); rig.rotation.set(-0.22, 0.34, 0); rig.position.y = -55; scene.add(rig);

  // case: a turned profile (back, rounded side, bezel stepping in to the dial), lathe axis turned to face +z
  const h = 52, prof = [[0, -h], [R - 40, -h], [R - 12, -h + 8], [R + 4, -h + 26], [R + 8, 0], [R + 4, h - 22], [R - 6, h - 4], [R - 22, h + 2], [R - 34, h - 2], [R - 38, h - 14]];
  const caseGeo = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 160); caseGeo.rotateX(Math.PI / 2);
  rig.add(new THREE.Mesh(caseGeo, steel));
  const dialZ = h - 14;
  const dial = new THREE.Mesh(new THREE.CircleGeometry(R - 38, 128), new THREE.MeshStandardMaterial({ map: dialTex(R - 38), metalness: 0.2, roughness: 0.7 }));
  dial.position.z = dialZ; rig.add(dial);
  // time left: a pale wedge from 12 clockwise to the hand (circle sector mirrored); rebuilt every frame to the exact angle,
  // so its edge moves smoothly with the hand instead of stepping segment by segment
  const wedgeGeo = f => new THREE.CircleGeometry(R - 70, Math.max(2, Math.ceil(f * SEG)), Math.PI / 2, Math.max(1e-4, f) * Math.PI * 2);
  const wedge = new THREE.Mesh(wedgeGeo(1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.09, depthWrite: false }));
  wedge.scale.x = -1; wedge.position.z = dialZ + 0.6; rig.add(wedge);
  // hand with a short tail, and a centre cap
  const hand = new THREE.Group(); hand.position.z = dialZ + 6; rig.add(hand);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(7, R - 60, 3), steel); blade.position.y = (R - 60) / 2 - 40; hand.add(blade);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 4, 32), steel); tail.rotation.x = Math.PI / 2; tail.position.y = -52; hand.add(tail);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 12, 40), steel); hub.rotation.x = Math.PI / 2; hub.position.z = dialZ + 8; rig.add(hub);

  // crown on top: stem, knurled button, the bow (ring) above it; it moves down a little when pressed
  const crown = new THREE.Group(); crown.position.y = R + 4; rig.add(crown);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(20, 22, 34, 32), brushed); stem.position.y = 17; crown.add(stem);
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(42, 42, 44, 28), knurl); btn.position.y = 34 + 22; crown.add(btn);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(42, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), steel); cap.scale.y = 0.22; cap.position.y = 78; crown.add(cap);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(56, 11, 20, 64), steel); bow.position.y = 26; rig.add(bow); bow.position.y = R + 4 + 10;
  bow.scale.set(1.25, 1, 1); bow.position.z = 0; // the loop sits around the stem, in the watch's plane
  // side pusher at about 1 o'clock
  const push = new THREE.Group(); push.rotation.z = -Math.PI / 5.2; rig.add(push);
  const pStem = new THREE.Mesh(new THREE.CylinderGeometry(13, 15, 30, 24), brushed); pStem.position.y = R + 12; push.add(pStem);
  const pBtn = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 22, 24), knurl); pBtn.position.y = R + 36; push.add(pBtn);

  // soft contact shadow under the watch
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sx = sc.getContext('2d'), gr = sx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, -R - 70, 0); shadow.scale.set(R * 2.2, R * 0.7, 1); scene.add(shadow);

  let frac = 1, raf = 0, anims = [];
  const apply = f => {
    frac = Math.max(0, Math.min(1, f));
    hand.rotation.z = -frac * Math.PI * 2;
    wedge.geometry.dispose(); wedge.geometry = wedgeGeo(frac); wedge.visible = frac > 0.001;
  };
  const fit = () => {
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return;
    renderer.setSize(W, H); cam.aspect = W / H;
    // the whole watch (crown included) fits the stage with a margin
    const half = Math.tan((cam.fov * Math.PI) / 360), needH = (R + 150) / 0.98, needW = (R + 30) / 0.94;
    const d = Math.max(needH / half, needW / (half * cam.aspect));
    // when the stage is taller than the watch needs, sit the watch at its bottom edge, right above the time
    const bottom = -55 - R - 20, cy = Math.max(0, d * half + bottom - 10);
    cam.position.set(0, cy, d); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix();
  };
  const draw = () => renderer.render(scene, cam);
  const tick = now => {
    raf = 0;
    anims = anims.filter(a => { const p = Math.min(1, Math.max(0, (now - a.t0) / a.dur)); a.step(a.ease ? a.ease(p) : EASE(p)); return p < 1; });
    draw(); if (anims.length) raf = requestAnimationFrame(tick);
  };
  const run = () => { if (!raf) raf = requestAnimationFrame(tick); };

  // f: share of time left, 0..1. animate: sweep to it (preset change, reset); otherwise jump (the running timer)
  function set(f, animate = false) {
    anims = anims.filter(a => a.kind !== 'hand');
    if (animate) { const from = frac; anims.push({ kind: 'hand', t0: performance.now(), dur: 650, step: e => apply(from + (f - from) * e) }); run(); return; }
    apply(f); if (!raf) draw();
  }
  // the crown clicks down and springs back
  function press() {
    const y0 = R + 4;
    anims.push({ kind: 'press', t0: performance.now(), dur: 260, ease: p => p, step: p => { const d = p < 0.35 ? p / 0.35 : 1 - (p - 0.35) / 0.65; crown.position.y = y0 - 14 * Math.sin((d * Math.PI) / 2); } });
    run();
  }

  // tapping the watch presses the crown
  const ray = new THREE.Raycaster(), v = new THREE.Vector2();
  renderer.domElement.addEventListener('click', e => {
    const b = renderer.domElement.getBoundingClientRect(); v.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(v, cam); if (ray.intersectObject(rig, true).length) { press(); onPress?.(); }
  });
  renderer.domElement.style.cursor = 'pointer';

  fit(); apply(1); draw();
  const ro = new ResizeObserver(() => { fit(); draw(); }); ro.observe(host);
  return { set, press, dispose() { ro.disconnect(); cancelAnimationFrame(raf); renderer.dispose(); host.innerHTML = ''; } };
}
