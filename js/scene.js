// RAC Native: the "route" scene.
// A toon-shaded star system: the engine is a gear-core at the centre, each game a planet
// on its own orbit, with loose bolts drifting through. Scrolling flies the camera from
// the hero to a map view at the end of the page, and leans toward the game card under the pointer.
// Built for modest integrated GPUs: low-poly meshes, one shadowless light, capped pixel
// ratio that drops further if frames run slow, and no rendering while the tab is hidden.
import * as THREE from './three.module.min.js';

const canvas = document.getElementById('space');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const COLORS = {
  void: 0x0d0b26, ink: 0x140f38, chrome: 0xaebde6, chromeDark: 0x7084b8, plasma: 0x8a7dff, flare: 0xff5fae,
  rac1: 0xa184ff, rac2: 0x4fa3ff, rac3: 0xff8f40, dl: 0xff4f6d,
};

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
} catch (e) {
  canvas.remove(); // no WebGL: the page still reads fine on its own background
  throw e;
}
let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
renderer.setPixelRatio(pixelRatio);
renderer.setClearColor(COLORS.void, 1);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(COLORS.void, 40, 120);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);

// three-step toon ramp shared by every lit material
const ramp = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]), 3, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;
const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...extra });

// cartoon outline: the same mesh, a little bigger, back faces only, in ink
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x07051a, side: THREE.BackSide });
function withOutline(mesh, scale = 1.05) {
  const o = new THREE.Mesh(mesh.geometry, outlineMat);
  o.scale.setScalar(scale);
  mesh.add(o);
  return mesh;
}

// lights
scene.add(new THREE.AmbientLight(0x6a5cc0, 0.9));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
sun.position.set(-30, 25, 20);
scene.add(sun);
const coreLight = new THREE.PointLight(COLORS.plasma, 18, 30, 1.6);
scene.add(coreLight);

// stars
{
  const n = 1400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = 90 + Math.random() * 120, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.6, r * Math.sin(ph) * Math.sin(th)], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd8d0ff, size: 0.55, sizeAttenuation: true, fog: false })));
}

// engine core: a gear around a plasma heart
const core = new THREE.Group();
scene.add(core);
function gearShape(teeth, rOut, rIn, hole) {
  const s = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts = [[rIn, a], [rOut, a + step * 0.12], [rOut, a + step * 0.42], [rIn, a + step * 0.54]];
    pts.forEach(([r, t], j) => (i === 0 && j === 0 ? s.moveTo : s.lineTo).call(s, r * Math.cos(t), r * Math.sin(t)));
  }
  s.closePath();
  const h = new THREE.Path();
  h.absarc(0, 0, hole, 0, Math.PI * 2, true);
  s.holes.push(h);
  return s;
}
const gearGeo = new THREE.ExtrudeGeometry(gearShape(14, 3.6, 3.0, 2.0), { depth: 0.7, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1, curveSegments: 24 });
gearGeo.center();
const gearA = withOutline(new THREE.Mesh(gearGeo, toon(COLORS.chrome)), 1.03);
const gearB = withOutline(new THREE.Mesh(gearGeo, toon(COLORS.chromeDark)), 1.03);
gearB.scale.setScalar(0.62);
gearB.rotation.x = Math.PI / 2;
core.add(gearA, gearB);
const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), new THREE.MeshBasicMaterial({ color: COLORS.plasma }));
core.add(heart);
const heartGlow = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 16), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { color: { value: new THREE.Color(COLORS.plasma) } },
  vertexShader: 'varying float f; void main(){ vec3 n=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); f=pow(1.-abs(dot(n,normalize(-mv.xyz))),2.); gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform vec3 color; varying float f; void main(){ gl_FragColor=vec4(color*f*1.4,f); }',
}));
core.add(heartGlow);

// planets
const atmoMat = (color) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
  uniforms: { color: { value: new THREE.Color(color) } },
  vertexShader: 'varying float f; void main(){ vec3 n=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); f=pow(max(dot(n,normalize(mv.xyz)),0.),3.); gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform vec3 color; varying float f; void main(){ gl_FragColor=vec4(color,f*.9); }',
});

function planetGeometry(radius, seed, bumps) {
  const g = new THREE.IcosahedronGeometry(radius, 5);
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const h =
      Math.sin(v.x * 3.1 + seed) * Math.sin(v.y * 2.7 - seed * 0.7) * 0.5 +
      Math.sin(v.z * 5.3 + seed * 1.9 + v.x * 2.0) * 0.3 +
      Math.sin((v.x + v.y) * 9.0 + seed * 3.1) * 0.12;
    const step = h > 0.28 ? 2 : h > -0.05 ? 1 : 0; // terraces, so the toon look holds
    const k = 1 + step * bumps;
    p.setXYZ(i, v.x * radius * k, v.y * radius * k, v.z * radius * k);
    const shade = [0.55, 0.82, 1.08][step];
    c.set([shade, shade, shade], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}

const ORBIT_TILT = 0.18;
// one shared speed: neighbours are wide enough to touch (rac3's ring above all), so they must never line up
const planetDefs = [
  { key: 'rac1', color: COLORS.rac1, r: 1.9, orbit: 10, angle: 2.3, speed: 0.012, seed: 1.2 },
  { key: 'rac2', color: COLORS.rac2, r: 2.2, orbit: 15, angle: 0.4, speed: 0.012, seed: 4.1 },
  { key: 'rac3', color: COLORS.rac3, r: 2.6, orbit: 20.5, angle: 4.75, speed: 0.012, seed: 2.6, ring: true },
  { key: 'dl', color: COLORS.dl, r: 2.3, orbit: 26, angle: 5.4, speed: 0.012, seed: 7.3, station: true },
];
const orbitRoot = new THREE.Group();
orbitRoot.rotation.x = ORBIT_TILT;
scene.add(orbitRoot);

const planets = {};
for (const d of planetDefs) {
  // orbit path
  const pts = [];
  for (let i = 0; i <= 128; i++) { const a = (i / 128) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * d.orbit, 0, Math.sin(a) * d.orbit)); }
  const path = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: d.color, dashSize: 0.6, gapSize: 0.9, transparent: true, opacity: 0.35 }));
  path.computeLineDistances();
  orbitRoot.add(path);

  const pivot = new THREE.Group();
  orbitRoot.add(pivot);
  const body = withOutline(new THREE.Mesh(planetGeometry(d.r, d.seed, 0.045), toon(d.color, { vertexColors: true })), 1.045);
  body.position.x = d.orbit;
  pivot.add(body);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(d.r * 1.32, 32, 20), atmoMat(d.color));
  body.add(atmo);
  if (d.ring) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(d.r * 1.5, d.r * 2.25, 64, 1), new THREE.MeshBasicMaterial({ color: 0xd9ccff, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }));
    ring.rotation.x = Math.PI / 2.4;
    body.add(ring);
  }
  if (d.station) {
    const st = withOutline(new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.16, 8, 6), toon(0xcfc8e8)), 1.12);
    st.position.set(d.r * 1.9, d.r * 0.5, 0);
    body.add(st);
    body.userData.station = st;
  }
  pivot.rotation.y = d.angle;
  planets[d.key] = { def: d, pivot, body, world: new THREE.Vector3() };
}

// loose bolts: hex nuts with a hole, one instanced draw call
const nutShape = new THREE.Shape();
for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; (i ? nutShape.lineTo : nutShape.moveTo).call(nutShape, Math.cos(a) * 0.5, Math.sin(a) * 0.5); }
nutShape.closePath();
{ const h = new THREE.Path(); h.absarc(0, 0, 0.22, 0, Math.PI * 2, true); nutShape.holes.push(h); }
const nutGeo = new THREE.ExtrudeGeometry(nutShape, { depth: 0.28, bevelEnabled: false, curveSegments: 10 });
nutGeo.center();
const NUTS = 110;
const nuts = new THREE.InstancedMesh(nutGeo, toon(0xc3cbe6), NUTS);
const nutData = [];
for (let i = 0; i < NUTS; i++) {
  const r = 6 + Math.random() * 34, a = Math.random() * Math.PI * 2;
  nutData.push({
    pos: new THREE.Vector3(Math.cos(a) * r, (Math.random() - 0.5) * 9, Math.sin(a) * r),
    rot: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
    spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.6),
    scale: 0.35 + Math.random() * 0.75, bob: Math.random() * 6,
  });
}
orbitRoot.add(nuts);

// keep the bolts out of the planets: near one, a bolt is pushed outwards, smoothly, to stay clear of its
// surface, ring or station. The widest (the ring) goes first, so that a planet's own body has the last word.
const clearings = planetDefs.map((d) => {
  const reach = d.ring ? d.r * 2.25 : d.station ? Math.hypot(d.r * 1.9, d.r * 0.5) + 0.8 : d.r * 1.14;
  const inner = reach + 0.75; // 0.75: the largest bolt, with its thickness
  return { d, inner, outer: inner * 1.6, x: 0, z: 0 };
}).sort((a, b) => b.inner - a.inner);
function keepClear(p) {
  for (const c of clearings) {
    const x = p.x - c.x, z = p.z - c.z, dist = Math.hypot(x, p.y, z) || 0.001;
    if (dist >= c.outer) continue;
    const k = (c.inner + dist * (1 - c.inner / c.outer)) / dist;
    p.set(c.x + x * k, p.y * k, c.z + z * k);
  }
}

// network arcs between planets (shown at the online stop)
const netPairs = [['rac1', 'rac2'], ['rac2', 'rac3'], ['rac3', 'dl'], ['rac1', 'rac3'], ['rac2', 'dl'], ['dl', 'rac1']];
const netMat = new THREE.LineDashedMaterial({ color: COLORS.plasma, dashSize: 0.8, gapSize: 0.5, transparent: true, opacity: 0, depthWrite: false });
const netLines = netPairs.map(() => {
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new Array(33).fill(0).map(() => new THREE.Vector3())), netMat);
  line.frustumCulled = false;
  scene.add(line);
  return line;
});
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpM = new THREE.Vector3();
function updateNet(strength, t) {
  netMat.opacity = strength * 0.85;
  netMat.visible = strength > 0.01;
  if (!netMat.visible) return;
  netPairs.forEach(([a, b], i) => {
    tmpA.copy(planets[a].world); tmpB.copy(planets[b].world);
    tmpM.addVectors(tmpA, tmpB).multiplyScalar(0.5); tmpM.y += 6 + tmpA.distanceTo(tmpB) * 0.25;
    const curve = new THREE.QuadraticBezierCurve3(tmpA, tmpM, tmpB);
    const attr = netLines[i].geometry.attributes.position;
    for (let k = 0; k <= 32; k++) { const p = curve.getPoint(k / 32); attr.setXYZ(k, p.x, p.y, p.z); }
    attr.needsUpdate = true;
    netLines[i].computeLineDistances();
  });
  netMat.dashOffset = -t * 2;
}

// camera: a gentle drift driven by page progress, plus a lean toward whichever
// game card the pointer (or keyboard focus) is on.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SHOT_TOP = { pos: V(4, 15, 46), look: V(-15, -3, 0) };   // hero: system sits right of the title
const SHOT_END = { pos: V(-6, 40, 26), look: V(0, 0, 0) };      // end of page: map view from above
let focus = null, focusW = 0, netW = 0, netOn = false;
document.querySelectorAll('[data-planet]').forEach((el) => {
  const on = () => { focus = el.dataset.planet; };
  const off = () => { if (focus === el.dataset.planet) focus = null; };
  el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off);
  el.addEventListener('focusin', on); el.addEventListener('focusout', off);
});
const online = document.getElementById('online');
if (online) {
  online.addEventListener('pointerenter', () => (netOn = true));
  online.addEventListener('pointerleave', () => (netOn = false));
}
const smooth = (t) => t * t * (3 - 2 * t);
let lastFocus = 'rac1';
function target(dt) {
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const t = smooth(THREE.MathUtils.clamp(scrollY / max, 0, 1));
  const pos = SHOT_TOP.pos.clone().lerp(SHOT_END.pos, t);
  const look = SHOT_TOP.look.clone().lerp(SHOT_END.look, t);
  // card hover: lean the camera toward that planet without flying all the way there
  if (focus && planets[focus]) lastFocus = focus;
  focusW = THREE.MathUtils.damp(focusW, focus ? 1 : 0, 4, dt);
  if (focusW > 0.001) {
    const p = planets[lastFocus].world;
    pos.lerp(V(p.x * 0.8, p.y + 9, p.z + 18), focusW * 0.55);
    look.lerp(p, focusW * 0.7);
  }
  netW = THREE.MathUtils.damp(netW, netOn ? 1 : 0, 5, dt);
  return { pos, look, net: netW };
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  if (w <= 620 || w / h <= 0.8) {
    // Frame the gear above the title on narrow and portrait screens.
    camera.fov = 85;
    camera.setViewOffset(w, h, h * 0.16, h * 0.27, w, h);
  } else {
    camera.clearViewOffset();
    camera.fov = THREE.MathUtils.clamp(80 * h / w, 50, 68);
  }
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const mouse = new THREE.Vector2();
addEventListener('pointermove', (e) => { mouse.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); }, { passive: true });

let lastScroll = scrollY, scrollVel = 0, nutTime = 0;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const nutM = new THREE.Matrix4(), nutQ = new THREE.Quaternion(), nutS = new THREE.Vector3(), nutE = new THREE.Euler();

function place(time, dt) {
  const tt = reduceMotion ? 0 : time;
  for (const k in planets) {
    const p = planets[k];
    p.pivot.rotation.y = p.def.angle + tt * p.def.speed;
    p.body.rotation.y = tt * 0.12;
    if (p.body.userData.station) p.body.userData.station.rotation.set(tt * 0.6, tt * 0.9, 0);
    p.body.getWorldPosition(p.world);
  }
  gearA.rotation.z = tt * 0.25 + scrollY * 0.0012;
  gearB.rotation.y = -tt * 0.4 - scrollY * 0.002;
  heart.rotation.set(tt * 0.3, tt * 0.5, 0);
  const pulse = 1 + Math.sin(tt * 2.2) * 0.04;
  heart.scale.setScalar(pulse);

  for (const c of clearings) {
    const a = c.d.angle + tt * c.d.speed;
    c.x = Math.cos(a) * c.d.orbit; c.z = -Math.sin(a) * c.d.orbit;
  }
  // the bolts have their own clock: scrolling makes it run a little faster, so they never jump
  if (!reduceMotion) nutTime += dt * (1 + Math.min(Math.abs(scrollVel) * 0.005, 0.5));
  for (let i = 0; i < NUTS; i++) {
    const n = nutData[i];
    nutE.set(n.rot.x + nutTime * n.spin.x, n.rot.y + nutTime * n.spin.y, n.rot.z + nutTime * n.spin.z);
    nutQ.setFromEuler(nutE);
    nutS.setScalar(n.scale);
    tmpM.copy(n.pos); tmpM.y += Math.sin(tt * 0.5 + n.bob) * 0.6;
    keepClear(tmpM);
    nutM.compose(tmpM, nutQ, nutS);
    nuts.setMatrixAt(i, nutM);
  }
  nuts.instanceMatrix.needsUpdate = true;
}

// render loop with a simple frame-time governor
let last = performance.now(), slow = 0, first = true;
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  const time = now / 1000;
  scrollVel = THREE.MathUtils.lerp(scrollVel, (scrollY - lastScroll) / Math.max(dt, 0.001) / 60, 0.1);
  lastScroll = scrollY;

  place(time, dt);
  const T = target(dt);
  if (!reduceMotion) { T.pos.x += mouse.x * 2.2; T.pos.y -= mouse.y * 1.4; }
  if (first || reduceMotion) { camPos.copy(T.pos); camLook.copy(T.look); first = false; }
  else { const k = 1 - Math.exp(-dt * 3.2); camPos.lerp(T.pos, k); camLook.lerp(T.look, k); }
  camera.position.copy(camPos);
  camera.lookAt(camLook);
  updateNet(T.net, time);

  renderer.render(scene, camera);

  // drop resolution if this machine struggles (sustained frames over ~22 ms)
  slow = dt > 0.022 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 45 && pixelRatio > 0.75) {
    pixelRatio = Math.max(0.75, pixelRatio - 0.25);
    renderer.setPixelRatio(pixelRatio);
    resize();
    slow = 0;
  }
  if (!window.__RAC_MANUAL) requestAnimationFrame(frame);
}
window.__racFrame = frame; // lets a test render single frames
requestAnimationFrame(frame);
document.documentElement.classList.add('webgl');
