/* The interactive turret: a simplified copy of the SolidWorks model, in millimeters.
   Green dot = where the visitor points. Red dot = where the turret's laser lands. */
import * as T from '../vendor/three.module.min.js';

const stage = document.getElementById('stage');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let gl;
try { gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }); } catch { gl = null; }

if (gl) {
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFSoftShadowMap;
  stage.prepend(gl.domElement);

  const scene = new T.Scene();
  scene.background = new T.Color(0xe9ecec);
  const cam = new T.PerspectiveCamera(30, 1, 10, 3000);

  scene.add(new T.HemisphereLight(0xffffff, 0xb9c2c3, 2.1));
  const sun = new T.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-190, 330, 230);
  sun.target.position.set(30, 30, -60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -330, right: 330, top: 330, bottom: -330, near: 20, far: 1100 });
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0008;
  scene.add(sun, sun.target);

  const mat = (c) => new T.MeshLambertMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const LIGHT = mat(0xc3c8c9), MID = mat(0xadb3b5), DARK = mat(0x565d60), BLACK = mat(0x2b3133), BRASS = mat(0xb98a3b);
  const INK = new T.LineBasicMaterial({ color: 0x1a2224 });
  const add = (to, geo, m, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    o.add(new T.LineSegments(new T.EdgesGeometry(geo, 32), INK));
    to.add(o);
    return o;
  };
  const cylX = (r, len, seg = 56) => new T.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2);
  const cylZ = (r, len, seg = 32) => new T.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);

  /* Room */
  const WALL = -250;
  const wall = new T.Mesh(new T.PlaneGeometry(2600, 1200), new T.MeshLambertMaterial({ color: 0xf4f6f6 }));
  wall.position.set(0, 600, WALL); wall.receiveShadow = true;
  const floor = new T.Mesh(new T.PlaneGeometry(2600, 1400).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: 0xd9dede }));
  floor.position.set(0, 0, WALL + 700); floor.receiveShadow = true;
  scene.add(wall, floor);
  const grid = [];
  for (let x = -1200; x <= 1200; x += 50) grid.push(x, 0, 0, x, 900, 0);
  for (let y = 50; y <= 900; y += 50) grid.push(-1200, y, 0, 1200, y, 0);
  const gg = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(grid, 3));
  const gridLines = new T.LineSegments(gg, new T.LineBasicMaterial({ color: 0xd3dada }));
  gridLines.position.z = WALL + 0.4;
  scene.add(gridLines);

  /* Stand: a hub with five arched feet, like the CAD */
  const base = new T.Group(); scene.add(base);
  add(base, new T.CylinderGeometry(22, 25, 17, 64), LIGHT, 0, 17.5, 0);
  const foot = () => {
    const n = 14, p = [], ix = [];
    for (let i = 0; i <= n; i++) {
      const s = i / n, r = 14 + s * 62, w = 15 * Math.pow(1 - s, 0.8) + 1.4, hi = 25 * Math.pow(1 - s, 1.25) + 3.4, lo = i === n ? 0 : 11 * Math.sin(Math.PI * Math.min(1, s * 1.02)) * (1 - s * 0.55);
      p.push(-w, lo, r, w, lo, r, w * 0.62, hi, r, -w * 0.62, hi, r);
      if (i < n) { const a = i * 4, b = a + 4; for (const [u, v] of [[0, 1], [1, 2], [2, 3], [3, 0]]) ix.push(a + u, a + v, b + v, a + u, b + v, b + u); }
    }
    const e = n * 4; ix.push(e, e + 1, e + 2, e, e + 2, e + 3);
    const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    const flat = g.toNonIndexed(); flat.computeVertexNormals();
    return flat;
  };
  const fg = foot(), fm = LIGHT.clone(); fm.side = T.DoubleSide;
  for (let i = 0; i < 5; i++) add(base, fg, fm).rotation.y = i * Math.PI * 2 / 5 + 0.33;

  /* Pan motor */
  add(base, new T.CylinderGeometry(19, 19, 11, 64), DARK, 0, 31, 0);
  const pan = new T.Group(); scene.add(pan);
  add(pan, new T.CylinderGeometry(19, 19, 14, 64), DARK, 0, 44.5, 0);

  /* Pan plate and tilt tower */
  const PLATE = 51.5, H = PLATE + 7 + 31.75;
  const slot = new T.Shape();
  slot.absarc(0, 0, 21, Math.PI / 2, Math.PI * 1.5, false);
  slot.absarc(52, 0, 21, -Math.PI / 2, Math.PI / 2, false);
  slot.closePath();
  add(pan, new T.ExtrudeGeometry(slot, { depth: 7, bevelEnabled: false, curveSegments: 28 }).rotateX(-Math.PI / 2), LIGHT, 0, PLATE, 0);
  for (const a of [0.6, 2.2, 3.7, 5.3]) add(pan, new T.CylinderGeometry(2.1, 2.1, 0.8, 20), BLACK, Math.cos(a) * 11, PLATE + 7.2, Math.sin(a) * 11);
  const tw = new T.Shape();
  tw.moveTo(-17, 0); tw.lineTo(17, 0); tw.lineTo(19, 31.75); tw.absarc(0, 31.75, 19, 0, Math.PI, false); tw.closePath();
  add(pan, new T.ExtrudeGeometry(tw, { depth: 7, bevelEnabled: false, curveSegments: 32 }).rotateY(Math.PI / 2), LIGHT, 47, PLATE + 7, 0);
  add(pan, new T.BoxGeometry(15, 5, 30), LIGHT, 60, PLATE + 9.5, 0);
  add(pan, new T.CylinderGeometry(2.6, 2.6, 3, 24), BLACK, 61, PLATE + 13.4, 9);
  add(pan, new T.CylinderGeometry(2.6, 2.6, 3, 24), BLACK, 61, PLATE + 13.4, -9);
  add(pan, cylX(19, 15), DARK, 39.5, H, 0);

  /* Everything that tilts */
  const tilt = new T.Group(); tilt.position.y = H; pan.add(tilt);
  add(tilt, cylX(19, 14), DARK, 24.6, 0, 0);
  add(tilt, cylX(19, 3.4), MID, 15.6, 0, 0);
  add(tilt, new T.BoxGeometry(3, 25, 15), LIGHT, 12.6, 0, 0);
  for (const y of [-8, 8]) for (const z of [-5, 5]) add(tilt, cylX(1.7, 1, 16), BLACK, 10.8, y, z);
  add(tilt, new T.BoxGeometry(12, 12, 13), LIGHT, 6, 0, 0);
  add(tilt, cylZ(6.6, 20), LIGHT);
  add(tilt, cylZ(3.6, 24), BRASS);
  for (const y of [-3.4, 3.4]) add(tilt, new T.BoxGeometry(13, 5.6, 11), LIGHT, -11, y, 0);
  add(tilt, new T.CylinderGeometry(1.5, 1.5, 20, 16), BLACK, -13, -1, 0);
  add(tilt, new T.CylinderGeometry(2.9, 2.9, 3, 20), BLACK, -13, 7.6, 0);

  /* Axes, drawn the way SolidWorks draws them */
  const dash = new T.LineDashedMaterial({ color: 0x1c2bdc, dashSize: 7, gapSize: 3 });
  const axis = (to, a, b) => { const l = new T.Line(new T.BufferGeometry().setFromPoints([a, b]), dash); l.computeLineDistances(); to.add(l); };
  axis(scene, new T.Vector3(0, 0, 0), new T.Vector3(0, 150, 0));
  axis(pan, new T.Vector3(-62, H, 0), new T.Vector3(92, H, 0));

  /* Laser and dots */
  const beam = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 1, 8).translate(0, 0.5, 0).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xe32219, transparent: true, opacity: 0.8 }));
  tilt.add(beam);
  const dot = (c, r) => {
    const g = new T.Group();
    g.add(new T.Mesh(new T.CircleGeometry(r * 2.6, 40), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.22, depthWrite: false })));
    const core = new T.Mesh(new T.CircleGeometry(r, 40), new T.MeshBasicMaterial({ color: c })); core.position.z = 0.3; g.add(core);
    scene.add(g); return g;
  };
  const green = dot(0x12a150, 5.4), red = dot(0xe32219, 3.1);

  /* Framing: turret low and to one side, wall free for the pointer */
  let W = 0, Ht = 0, reach = null;
  const size = () => {
    W = stage.clientWidth; Ht = stage.clientHeight;
    gl.setSize(W, Ht, false);
    cam.aspect = W / Ht;
    const wide = cam.aspect > 1.05;
    cam.fov = wide ? 29 : 40;
    cam.position.set(-215, 205, wide ? 410 : 430);
    cam.lookAt(wide ? new T.Vector3(-22, 66, -90) : new T.Vector3(8, 128, -90));
    reach = wide ? { x: 0.42, dx: 0.42, y: 0.5, dy: 0.32 } : { x: 0, dx: 0.75, y: 0.24, dy: 0.16 };
    cam.updateProjectionMatrix();
  };
  new ResizeObserver(() => { size(); paint(); }).observe(stage);
  size();

  /* Pointer */
  const ray = new T.Raycaster(), ndc = new T.Vector2(), hit = new T.Vector3();
  const plane = new T.Plane(new T.Vector3(0, 0, 1), -WALL);
  const goal = new T.Vector3(110, 150, WALL);
  let touched = -1e9;
  const point = (e) => {
    const b = stage.getBoundingClientRect();
    ndc.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
    ray.setFromCamera(ndc, cam);
    if (ray.ray.intersectPlane(plane, hit)) { goal.set(T.MathUtils.clamp(hit.x, -420, 460), T.MathUtils.clamp(hit.y, 8, 380), WALL); touched = performance.now(); }
    if (calm.matches) wake();
  };
  stage.addEventListener('pointermove', point);
  stage.addEventListener('pointerdown', point);
  if (matchMedia('(hover: none)').matches) document.getElementById('hint').textContent = 'Tap or drag on the wall. The green dot is my laser pointer, and the turret puts its own red dot on top of it.';

  /* Motion: each axis is a well-damped spring, so it lags a little and settles */
  const s = { p: -0.4, t: 0.15, vp: 0, vt: 0 };
  const aim = new T.Vector3(), tip = new T.Vector3();
  const labels = [[document.getElementById('axPan'), new T.Vector3(0, 154, 0), null], [document.getElementById('axTilt'), new T.Vector3(-66, H, 0), pan]];
  const v = new T.Vector3();
  function paint() {
    pan.rotation.y = s.p; tilt.rotation.x = s.t;
    aim.set(-Math.sin(s.p) * Math.cos(s.t), Math.sin(s.t), -Math.cos(s.p) * Math.cos(s.t));
    const k = WALL / aim.z; tip.set(aim.x * k, H + aim.y * k, WALL + 1.6);
    beam.scale.z = k;
    red.position.copy(tip); green.position.set(goal.x, goal.y, WALL + 0.9);
    gl.render(scene, cam);
    for (const [el, p, par] of labels) {
      v.copy(p); if (par) par.localToWorld(v); v.project(cam);
      const w = el.offsetWidth, x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * Ht;
      el.style.transform = `translate(${Math.round(par ? x - w - 6 : x + 7)}px,${Math.round(y - 12)}px)`;
    }
  }
  const step = (dt) => {
    const wp = Math.atan2(-goal.x, -goal.z), wt = Math.atan2(goal.y - H, Math.hypot(goal.x, goal.z));
    if (calm.matches) { s.p = wp; s.t = wt; return; }
    for (let i = 0; i < 16; i++) {
      const h = dt / 16;
      s.vp += (95 * (wp - s.p) - 16 * s.vp) * h; s.p += s.vp * h;
      s.vt += (95 * (wt - s.t) - 16 * s.vt) * h; s.t += s.vt * h;
    }
  };
  let on = false, raf = 0, last = 0, clock = 0;
  const loop = (now) => {
    raf = 0;
    const dt = Math.min(0.2, (now - last) / 1000 || 0.016); last = now;
    if (!calm.matches && now - touched > 2600) {
      clock += dt;
      /* wander inside the part of the wall that is on screen and clear of the text */
      ndc.set(reach.x + reach.dx * Math.sin(clock * 0.62), reach.y + reach.dy * Math.sin(clock * 0.93 + 0.8));
      ray.setFromCamera(ndc, cam);
      if (ray.ray.intersectPlane(plane, hit)) goal.lerp(hit, 1 - Math.exp(-dt * 3));
    }
    step(dt); paint();
    if (on && !calm.matches) wake();
  };
  function wake() { if (!raf) raf = requestAnimationFrame(loop); }
  new IntersectionObserver((es) => { on = es[0].isIntersecting; if (on) { last = performance.now(); wake(); } }).observe(stage);
  calm.addEventListener('change', wake);
  step(0.016); paint();
  stage.classList.add('live');
}
