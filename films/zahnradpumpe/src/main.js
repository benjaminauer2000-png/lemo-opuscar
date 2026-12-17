// External gear pump, group 1 (form Q0), exploded and running. render(t) draws one frame; everything is a function of t.
// Units: mm. Pump axis = z, shaft end toward +z; y up. Drive gear on top (y = +10), driven gear below (y = −10), centre distance 20 mm.
// Outer dimensions from the supplier's Q0 drawing (ref/massblatt-q0.jpg); internals schematic (FACTS.md).
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from '/core/three/post.js';
import { clamp, lerp, seg, ss, eio, eo, track } from '/core/lib.js';
import { initOverlay, drawOverlay, overlayTexts } from './overlay.js';
import * as TL from './timeline.js';

const { T, DUR, UP, UPDUR, RET, RETDUR, FRONT_BACK, CAM, SIZES, SIZE_T, TOOTH_PER_S } = TL;
const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
const NOGL = Q.has('nogl');
const SS = Number(Q.get('ss') || 2);

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
renderer.domElement.style.width = W + 'px'; renderer.domElement.style.height = H + 'px';
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, W / H, 5, 3000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SS, ao: true, aoRadius: 3, aoThickness: 2.5, aoScale: 1.4, aoAmt: .55 });
post.bloom.strength = .3; post.bloom.radius = .45; post.bloom.threshold = 2.2;
post.vig.uniforms.amt.value = .34; post.vig.uniforms.contrast.value = .08; post.vig.uniforms.warm.value = .06;
{
  const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const g = c.getContext('2d');
  const gr = g.createRadialGradient(960, 470, 60, 960, 540, 1250);
  gr.addColorStop(0, '#34363a'); gr.addColorStop(.45, '#232528'); gr.addColorStop(1, '#0d0e10');
  g.fillStyle = gr; g.fillRect(0, 0, 1920, 1080);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
const hdr = await new RGBELoader().loadAsync('/core/assets/polyhaven/photo_studio_loft_hall_2k.hdr');
hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(hdr).texture;
scene.environmentIntensity = .36; scene.environmentRotation = new THREE.Euler(0, 1.9, 0);
RectAreaLightUniformsLib.init();
const key = new THREE.DirectionalLight('#fff1e2', 1.6);
key.castShadow = true; key.shadow.mapSize.set(4096, 4096);
Object.assign(key.shadow.camera, { left: -300, right: 300, top: 300, bottom: -300, near: 20, far: 1500 });
key.shadow.bias = -.0004; key.shadow.normalBias = .15; key.shadow.radius = 6; key.shadow.blurSamples = 16;
scene.add(key, key.target);
const rim = new THREE.RectAreaLight('#dfe9ff', 3.4, 300, 90); scene.add(rim);
const top = new THREE.RectAreaLight('#ffffff', .3, 300, 300); scene.add(top);
const inner = new THREE.PointLight('#fff4e6', 0, 0, 0); scene.add(inner);   // a little light into the open gear chamber
scene.add(new THREE.HemisphereLight('#c9d3e0', '#1a1712', .2));

// ---------- materials ----------
const M = {
  body: new THREE.MeshPhysicalMaterial({ color: '#b9bdc3', roughness: .5, metalness: .75, clearcoat: .1 }),
  cover: new THREE.MeshStandardMaterial({ color: '#a9adb3', roughness: .55, metalness: .8 }),
  coverF: new THREE.MeshStandardMaterial({ color: '#a9adb3', roughness: .55, metalness: .8 }),
  gear: new THREE.MeshStandardMaterial({ color: '#d4d7db', roughness: .36, metalness: .9 }),
  bush: new THREE.MeshStandardMaterial({ color: '#b48f5a', roughness: .34, metalness: 1 }),
  bushF: new THREE.MeshStandardMaterial({ color: '#b48f5a', roughness: .34, metalness: 1 }),
  rubber: new THREE.MeshStandardMaterial({ color: '#202022', roughness: .85 }),
  bolt: new THREE.MeshStandardMaterial({ color: '#8d9298', roughness: .3, metalness: 1 }),
  hole: new THREE.MeshBasicMaterial({ color: '#0a0b0c' }),
};
const FRONT_MATS = [M.coverF, M.bushF, M.rubber, M.bolt];
for (const m of [...FRONT_MATS, M.body, M.cover, M.bush, M.hole]) m.transparent = true;
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const extrude = (shape, depth, z0, m, bevel = .6) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 48 });
  g.translate(0, 0, z0 + bevel); return mesh(g, m);
};
const cylZ = (r, len, z0, m, seg = 48, x = 0, y = 0) => { const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateX(Math.PI / 2); g.translate(x, y, z0 + len / 2); return mesh(g, m); };
const circlePath = (x, y, r, cw = false) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, cw); return p; };

// ---------- profiles ----------
const HW = 33, HH = 35.5, CR = 12;            // housing 66 × 71 mm, rounded corners
const YD = 10, YN = -10, BORE = 11.9;          // gear centres, bore radius (tip radius + clearance)
const BOLTS = [[-21, 21], [21, -21], [21, 21], [-21, -21]];
function outline(extra = 0) {
  const s = new THREE.Shape(), w = HW + extra, h = HH + extra, r = CR;
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0);
  s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2);
  s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
const xi = Math.sqrt(BORE * BORE - YD * YD), a0 = Math.atan2(-YD, xi);
function figure8(r = BORE, asHole = true) {   // two overlapping circles (the gear chamber)
  const p = asHole ? new THREE.Path() : new THREE.Shape(), xr = Math.sqrt(r * r - YD * YD), a = Math.atan2(-YD, xr);
  p.moveTo(xr, 0); p.absarc(0, YD, r, a, Math.PI - a, false); p.absarc(0, YN, r, Math.PI + a, 2 * Math.PI - a, false);
  return p;
}

// ---------- gears (involute, z = 12, m = 20/12, schematic) ----------
const Z = 12, MOD = 20 / Z, RP = MOD * Z / 2, RB = RP * Math.cos(20 * Math.PI / 180), RA = RP + MOD, RF = RP - 1.25 * MOD;
const inv = a => Math.tan(a) - a;
const PSI = Math.PI / (2 * Z) - .012 + inv(20 * Math.PI / 180);
const flank = r => PSI - inv(Math.acos(Math.min(1, RB / Math.max(r, RB))));
const RADII = [...Array(14)].map((_, i) => RF + (RA - RF) * i / 13);
const pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
function gearShape() {
  const pts = [];
  for (let k = 0; k < Z; k++) {
    const g = k * 2 * Math.PI / Z;
    for (const r of RADII) pts.push(pol(r, g - flank(r)));
    for (let i = 1; i < 4; i++) pts.push(pol(RA, g - flank(RA) + 2 * flank(RA) * i / 4));
    for (const r of [...RADII].reverse()) pts.push(pol(r, g + flank(r)));
    const g2 = (k + 1) * 2 * Math.PI / Z;
    for (let i = 1; i < 5; i++) pts.push(pol(RF, g + flank(RF) + (g2 - flank(RF) - g - flank(RF)) * i / 5));
  }
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); s.holes.push(circlePath(0, 0, 4.75, true)); return s;
}
function gapShape(k) {   // the oil pocket between tooth k and k+1
  const g = k * 2 * Math.PI / Z, g2 = (k + 1) * 2 * Math.PI / Z, pts = [];
  for (const r of RADII) pts.push(pol(r, g + flank(r)));
  for (let i = 1; i < 6; i++) pts.push(pol(BORE - .1, g + flank(RA) + (g2 - flank(RA) - g - flank(RA)) * i / 6));
  for (const r of [...RADII].reverse()) pts.push(pol(r, g2 - flank(r)));
  for (let i = 1; i < 5; i++) pts.push(pol(RF, g2 - flank(RF) - (g2 - flank(RF) - g - flank(RF)) * i / 5));
  return new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
}
const B0 = 12;   // gear width for 3.2 cm³/rev (schematic)
const GEAR_C = new THREE.Color('#d4d7db'), GEAR_IN = new THREE.Color('#aeb4bb');   // darker steel in the axial view, against the light housing
const OIL_LO = new THREE.Color('#8fd0ff'), OIL_HI = new THREE.Color('#1f5fd6');
function makeGear(drive) {
  const grp = new THREE.Group(), spin = new THREE.Group(); grp.add(spin);
  const gw = mesh(new THREE.ExtrudeGeometry(gearShape(), { depth: B0 - .6, bevelEnabled: true, bevelThickness: .3, bevelSize: .25, bevelSegments: 1, curveSegments: 12 }), M.gear);
  gw.geometry.translate(0, 0, -B0 / 2 + .3); spin.add(gw);
  const shaft = cylZ(4.75, drive ? 66 : 44, -22, M.gear, 32); spin.add(shaft);   // journals run in the bushings
  if (drive) { const tang = mesh(new THREE.BoxGeometry(9.5, 5, 6), M.gear); tang.position.set(0, 0, 47); spin.add(tang); }
  // tracer dots on one tooth, as in the reference animation
  const dot = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, .6, 16), new THREE.MeshBasicMaterial({ color: '#ff5a3c' }));
  dot.rotation.x = Math.PI / 2; const da = drive ? -Math.PI / 2 + 2 * Math.PI / Z * 2 : Math.PI / 2 + 2 * Math.PI / Z * 2;   // on a tooth, local tooth centres are k · 30°
  dot.position.set((RA - 1.6) * Math.cos(da), (RA - 1.6) * Math.sin(da), B0 / 2 + .2); spin.add(dot);
  const pockets = [];
  for (let k = 0; k < Z; k++) {
    const m = new THREE.MeshBasicMaterial({ color: OIL_LO.clone(), transparent: true, opacity: 0, depthWrite: false });
    const g = new THREE.ExtrudeGeometry(gapShape(k), { depth: B0 - 1.2, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -B0 / 2 + .6);
    const o = new THREE.Mesh(g, m); o.renderOrder = 5; spin.add(o); pockets.push({ o, m, a: (k + .5) * 2 * Math.PI / Z });
  }
  grp.userData = { spin, gw, pockets, dot };
  return grp;
}

// ---------- parts ----------
const root = new THREE.Group(); scene.add(root);
const G = {};
const add = (k) => { G[k] = new THREE.Group(); root.add(G[k]); return G[k]; };
// housing (gear body): 66 × 71, chamber = figure-8 bore, through-holes for the bolts
const BODY_L = 44;
const hs = outline(); hs.holes.push(figure8()); for (const [x, y] of BOLTS) hs.holes.push(circlePath(x, y, 4.3));
const body = extrude(hs, BODY_L, -BODY_L / 2, M.body, .8); add('body').add(body);
// bushings (figure-8, two journal holes)
function bushing(z0, mat) {
  const s = figure8(BORE - .15, false); s.holes.push(circlePath(0, YD, 4.85, true)); s.holes.push(circlePath(0, YN, 4.85, true));
  return extrude(s, 16, z0, mat, .4);
}
add('rbush').add(bushing(-B0 / 2 - 16, M.bush));
add('fbush').add(bushing(B0 / 2, M.bushF));
// gears
const gearD = makeGear(true), gearN = makeGear(false);
gearD.position.y = YD; gearN.position.y = YN; add('gears').add(gearD, gearN);
// front cover (Q0: square cover with outlet, pilot Ø 32) and rear cover (inlet)
const cs = outline(); for (const [x, y] of BOLTS) cs.holes.push(circlePath(x, y, 4.3)); cs.holes.push(circlePath(0, YD, 5.2));
const front = add('front');
front.add(extrude(cs, 12, BODY_L / 2, M.coverF, .8));
{ const ps = new THREE.Shape(); ps.absarc(0, YD, 16, 0, Math.PI * 2); ps.holes.push(circlePath(0, YD, 5.2, true)); front.add(extrude(ps, 6.5, BODY_L / 2 + 12, M.coverF, .5)); }
const outlet = cylZ(6.35, .6, BODY_L / 2 + 12.05, M.hole, 32, 23, 0); front.add(outlet);
{ const ring = new THREE.Mesh(new THREE.RingGeometry(6.35, 8.2, 40), M.coverF); ring.position.set(23, 0, BODY_L / 2 + 12.1); front.add(ring); }
const seal = add('seal');
{ const r = new THREE.Mesh(new THREE.TorusGeometry(6.6, 1.6, 12, 40), M.rubber); r.position.set(0, YD, BODY_L / 2 + 16); r.castShadow = true; seal.add(r); }
const rear = add('rear');
const rs = outline(); for (const [x, y] of BOLTS) rs.holes.push(circlePath(x, y, 4.3));
rear.add(extrude(rs, 12, -BODY_L / 2 - 12, M.cover, .8));
rear.add(cylZ(6.35, .6, -BODY_L / 2 - 12.65, M.hole, 32, -12, 0));
// bolts M8 through the whole pack, heads on the front cover
const bolts = add('bolts');
for (const [x, y] of BOLTS) {
  const sh = cylZ(4, BODY_L + 24, -BODY_L / 2 - 12, M.bolt, 24, x, y); bolts.add(sh);
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.6, 5.5, 6), M.bolt); hd.rotation.x = Math.PI / 2; hd.position.set(x, y, BODY_L / 2 + 12 + 2.75); hd.castShadow = true; bolts.add(hd);
}
const floor = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShadowMaterial({ color: '#000000', opacity: .42 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -HH - .5; floor.receiveShadow = true; scene.add(floor);

// label anchors (in the groups, so they travel with the parts)
const A = {};
const anchor = (grp, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); grp.add(o); return o; };
A.front = anchor(front, -24, 28, BODY_L / 2 + 12);
A.seal = anchor(seal, 0, YD + 8.2, BODY_L / 2 + 16);
A.bush = anchor(G.fbush, 0, YD + BORE - 1, B0 / 2 + 16);
A.gears = anchor(G.gears, 0, YD + RA, 0);
A.body = anchor(G.body, -HW + 4, HH, 0);
A.rear = anchor(rear, -24, 28, -BODY_L / 2 - 12);
A.suction = anchor(root, -7.5, 0, B0 / 2);
A.pressure = anchor(root, 7.5, 0, B0 / 2);
A.inlet = anchor(root, -9, 0, B0 / 2);
A.outlet = anchor(root, 9, 0, B0 / 2);
A.gap = anchor(root, 0, 0, 0);    // follows one carried tooth gap (set each frame)

// ---------- ports (schematic section, axial view): suction channel left, pressure channel right ----------
// Drawn like a cut-away diagram: the channels lie on the housing face and run into the gear chamber; the chambers
// next to the mesh lie on the bushing face behind the gears, so the teeth cover them where they really are.
const PH = 5.5;                                   // channel half height
const boreX = y => Math.max(Math.sqrt(Math.max(0, BORE * BORE - (y - YD) ** 2)), Math.sqrt(Math.max(0, BORE * BORE - (y - YN) ** 2)));
function _channelShape(side) {                     // from the housing edge to the bore edge
  const sh = new THREE.Shape(), n = 12;
  sh.moveTo(side * (HW + .2), -PH); sh.lineTo(side * (HW + .2), PH);
  for (let i = 0; i <= n; i++) { const y = PH - 2 * PH * i / n; sh.lineTo(side * (boreX(y) - .3), y); }
  sh.closePath(); return sh;
}
function chamberShape(side) {                     // between the two bores, next to the mesh
  const sh = new THREE.Shape(), n = 24, Y = 8.5;
  sh.moveTo(0, Y);
  for (let i = 0; i <= n; i++) { const y = Y - 2 * Y * i / n; sh.lineTo(side * (boreX(y) - .05), y); }
  sh.lineTo(0, -Y); sh.closePath(); return sh;
}
const tubeMat = col => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uPhase: { value: 0 }, uA: { value: 0 }, uFill: { value: 0 }, uCol: { value: col.clone() }, uLen: { value: 60 } },
  vertexShader: 'varying vec2 vU; varying vec3 vN; void main(){ vU = uv; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `varying vec2 vU; varying vec3 vN; uniform float uPhase, uA, uFill, uLen; uniform vec3 uCol;
    void main(){
      if (vU.x > uFill) discard;                         // the oil front travels along the channel
      float x = vU.x * uLen / 7. - uPhase;
      float st = smoothstep(.35, .5, fract(x)) * (1. - smoothstep(.5, .65, fract(x)));
      float rim = pow(1. - abs(vN.z), 1.5);
      vec3 c = mix(uCol * .9, uCol * 1.3 + .1, st * .8) * (1. - .25 * rim);
      gl_FragColor = vec4(c, uA); }`,
});
// Q0: suction port in the end cover, pressure port in the front cover, both axial (parallel to the bolts)
const inCurveP = [[-12, 0, -78], [-12, 0, -34], [-11, 0, -18], [-8, 0, -7], [-4.5, 0, -2]];
const outCurveP = [[4.5, 0, 2], [8, 0, 7], [15, 0, 18], [23, 0, 34], [23, 0, 82]];
const PORT = {};
for (const [k, side, col, pts] of [['in', -1, OIL_LO, inCurveP], ['out', 1, OIL_HI, outCurveP]]) {
  const curve = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)), false, 'centripetal');
  const oil = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 3.1, 18, false), tubeMat(col));
  oil.material.uniforms.uLen.value = curve.getLength(); oil.renderOrder = 7;
  const ch = new THREE.Mesh(new THREE.ShapeGeometry(chamberShape(side)), new THREE.MeshBasicMaterial({ color: col.clone(), transparent: true, opacity: 0, depthWrite: false }));
  ch.position.z = -B0 / 2 + .3; ch.renderOrder = 3;
  // pipe stub outside the cover (connection to the suction line / pressure line)
  const z0 = side < 0 ? -BODY_L / 2 - 12 : BODY_L / 2 + 12, z1 = side < 0 ? -78 : 82, x = side < 0 ? -12 : 23;
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, Math.abs(z1 - z0), 32, 1, true), new THREE.MeshStandardMaterial({ color: '#9aa0a6', roughness: .4, metalness: .8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  pipe.rotation.x = Math.PI / 2; pipe.position.set(x, 0, (z0 + z1) / 2); pipe.renderOrder = 8;
  root.add(oil, ch, pipe); PORT[k] = { oil, ch, pipe };
}
A.inEnd = anchor(root, -12, 0, -78);
A.gD = anchor(gearD, 0, 0, B0 / 2 + .6); A.gN = anchor(gearN, 0, 0, B0 / 2 + .6);
A.meshPt = anchor(root, 0, 0, B0 / 2);
A.tip = anchor(root, BORE * Math.cos(2.5), YD + BORE * Math.sin(2.5), B0 / 2);
A.bushS = anchor(G.rbush, -BORE + 2, YN - 3, -B0 / 2 - 2);
A.shaft = anchor(root, 0, YD, BODY_L / 2 + 12 + 6.5 + 1);
// sealing: the line of contact at the mesh glows
const meshBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, B0), new THREE.MeshBasicMaterial({ color: '#ff9a4a', transparent: true, opacity: 0, depthWrite: false }));
meshBar.renderOrder = 9; root.add(meshBar);
A.outEnd = anchor(root, 23, 0, 82);

// ---------- oil streams: in through the rear cover to the suction side, out of the pressure side through the front ----------
const N_IN = 70, N_OUT = 70;
const pg = new THREE.SphereGeometry(1.05, 10, 8);
const inMat = new THREE.MeshBasicMaterial({ color: OIL_LO.clone().multiplyScalar(1.3), transparent: true, depthWrite: false });
const outMat = new THREE.MeshBasicMaterial({ color: OIL_HI.clone().multiplyScalar(1.5), transparent: true, depthWrite: false });
const inPts = new THREE.InstancedMesh(pg, inMat, N_IN), outPts = new THREE.InstancedMesh(pg, outMat, N_OUT);
inPts.renderOrder = outPts.renderOrder = 6; root.add(inPts, outPts);
const inCurve = new THREE.CatmullRomCurve3([[-12, 0, -60], [-12, 0, -34], [-11, 0, -16], [-8.5, 0, -4], [-7, 0, 4]].map(p => new THREE.Vector3(...p)));
const outCurve = new THREE.CatmullRomCurve3([[7, 0, -3], [8.5, 0, 6], [14, 0, 18], [23, 0, 34], [23, 0, 70]].map(p => new THREE.Vector3(...p)));
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const dummy = new THREE.Object3D();
function stream(im, curve, n, t, amt, speed) {
  for (let i = 0; i < n; i++) {
    const u = ((t * speed + i / n + rnd(i) * .02) % 1 + 1) % 1, p = curve.getPointAt(u);
    const j = (rnd(i + 9) - .5) * 4.5, k = (rnd(i + 21) - .5) * 4.5;
    dummy.position.set(p.x + j * .5, p.y + k, p.z + j * .3);
    dummy.scale.setScalar(amt * (u < .08 ? u / .08 : u > .9 ? (1 - u) / .1 : 1));
    dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
  }
  im.instanceMatrix.needsUpdate = true; im.material.opacity = .9 * Math.min(1, amt);
}

// ---------- motion ----------
const pop = x => 1 - Math.pow(1 - ss(x), 3);
const VEC = { bolts: [0, 0, 210], front: [0, 0, 140], seal: [0, 0, 175], fbush: [0, 0, 95], gears: [0, 0, 55], rear: [0, 0, -95], rbush: [0, 0, -58], body: [0, 0, 0] };
const SPREAD = 9;   // gears also move apart vertically when out of the housing
function layerE(k, t) {
  if (!(k in UP)) return 0;
  const a = pop(seg(t, UP[k], UP[k] + UPDUR));
  const back = k in RET ? eio(seg(t, RET[k], RET[k] + RETDUR)) : 0;
  const fb = k in FRONT_BACK ? eio(seg(t, FRONT_BACK[k], FRONT_BACK[k] + RETDUR)) : 0;
  return a * (1 - back) * (1 - fb);
}
// front parts while away: further out and faded during the inside view
const awayE = t => eio(seg(t, T.back, T.back + 1.2)) * (1 - eio(seg(t, T.size - .4, T.size + .2)));
const awayBolts = t => eio(seg(t, T.back, T.back + 1.2)) * (1 - eio(seg(t, T.close - .4, T.close + .2)));
// displacement: gear width b and the pack length follow the catalogue table
function widthAt(t) {
  const bw = i => 12 + SIZES[i][1] - 70;
  if (t < SIZE_T[0] || t > T.sizeBack + .7) return B0;
  let w = B0;
  for (let i = 0; i < SIZE_T.length; i++) if (t >= SIZE_T[i]) w = lerp(i ? bw(i - 1) : B0, bw(i), eo(seg(t, SIZE_T[i], SIZE_T[i] + .25)));
  if (t >= T.sizeBack) w = lerp(bw(6), B0, eio(seg(t, T.sizeBack, T.sizeBack + .7)));
  return w;
}
function sizeIdx(t) { let k = -1; for (let i = 0; i < SIZE_T.length; i++) if (t >= SIZE_T[i]) k = i; return t >= T.sizeBack ? -2 : k; }
// gear angle: start on T.run, one tooth per beat; slower while the pump closes, still turning at the end
const TH_ARRIVE_T = T.s1 + 1.1;   // suction oil reaches the gear chamber (port fill, see below)
// the first oil-filled gap reaches the mesh (travel 26° → 312°) and is pushed into the pressure port
const T_OUT = TH_ARRIVE_T + (312 - 26) / (360 / Z * TOOTH_PER_S);
function turns(t) {
  const w = 2 * Math.PI / Z * TOOTH_PER_S;
  const ramp = (a, d) => { const x = t - a; return x <= 0 ? 0 : x < d ? x * x / (2 * d) : x - d / 2; };
  return w * (ramp(T.run, 1.2) - .55 * ramp(T.close, 1.5));
}

// ---------- camera ----------
const camKeys = CAM.map(([t, az, el, dist, tg, fov, shift]) => {
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  return [t, [tg[0] + dist * Math.cos(e) * Math.sin(a), tg[1] + dist * Math.sin(e), tg[2] + dist * Math.cos(e) * Math.cos(a), ...tg, fov, shift]];
});
const camAt = track(camKeys);
function setCamera(t) {
  const [ex, ey, ez, tx, ty, tz, fov, shift] = camAt(t);
  camera.position.set(ex, ey, ez); camera.fov = fov; camera.lookAt(tx, ty, tz);
  camera.setViewOffset(W, H, shift, 0, W, H); camera.updateProjectionMatrix();
  const dist = Math.hypot(ex - tx, ey - ty, ez - tz);
  post.dof.focus = dist; post.dof.aper = 900; post.dof.maxCoc = 10;
  const Az = Math.atan2(ex - tx, ez - tz), la = Az - .9;
  key.position.set(-500 * Math.cos(la), 600, 500 * Math.sin(la) + 200); key.target.position.set(0, 0, 0);
  rim.position.set(320 * Math.sin(Az + 2.7), 160, 320 * Math.cos(Az + 2.7)); rim.lookAt(0, 0, 0);
  top.position.set(0, 400, 0); top.lookAt(0, 0, 0);
}

// ---------- events for the mixer ----------
const EV = [];
EV.push({ t: 0.1, type: 'rise' }, { t: T.title + .2, type: 'title' });
for (const k of Object.keys(UP)) EV.push({ t: UP[k], type: 'launch', part: k, pan: clamp(VEC[k][2] / 200, -1, 1) });
for (const k of Object.keys(RET)) EV.push({ t: +(RET[k] + RETDUR).toFixed(3), type: 'seat', part: k });
for (const k of Object.keys(FRONT_BACK)) EV.push({ t: +(FRONT_BACK[k] + RETDUR).toFixed(3), type: 'seat', part: k });
for (let i = 0; i < 6; i++) EV.push({ t: +(TL.LBL.parts.t0 + i * TL.LBL.parts.step).toFixed(3), type: 'label', id: 'part' + i });
EV.push({ t: T.hush1, type: 'hush' }, { t: T.hush2, type: 'hush' }, { t: T.front, type: 'dive' }, { t: T.run, type: 'run' });
for (const id of ['drive', 'zones', 's1', 's2', 's3', 'seal', 'pres', 'size', 'formula', 'rot']) EV.push({ t: TL.LBL[id][0], type: 'label', id });
EV.push({ t: T.s1 - .2, type: 'flow', d: 4.5 }, { t: +T_OUT.toFixed(3), type: 'flow', d: 4.2 }, { t: T.pres + 1.5, type: 'press', d: 3 });
SIZE_T.forEach((t, i) => EV.push({ t, type: 'size', i }));
EV.push({ t: T.sizeBack, type: 'sizeBack' }, { t: T.close, type: 'pull' }, { t: T.card, type: 'card' });
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR;

// ---------- frame ----------
await initOverlay();
window.render = t => {
  const w = widthAt(t), dz = (w - B0) / 2;
  // explode / return positions along z, plus the size offsets
  for (const k of Object.keys(G)) {
    const e = layerE(k, t), v = VEC[k] || [0, 0, 0];
    let z = v[2] * e, y = 0;
    if (k === 'bolts') z += 80 * awayBolts(t);
    G[k].position.set(0, y, z);
  }
  // sizes: the housing stays the same outside (customer); inside, the gears get wider and the bushings thinner
  const kb = (BODY_L / 2 - w / 2) / 16;
  G.rbush.scale.z = G.fbush.scale.z = kb;
  G.rbush.position.z += -BODY_L / 2 * (1 - kb); G.fbush.position.z += BODY_L / 2 * (1 - kb);
  for (const g of [gearD, gearN]) { g.userData.gw.scale.z = w / B0; g.userData.pockets.forEach(p => p.o.scale.z = w / B0); g.userData.dot.position.z = w / 2 + .2; }
  const sp = SPREAD * layerE('gears', t);
  gearD.position.y = YD + sp; gearN.position.y = YN - sp;
  // gear rotation: drive turns clockwise (seen on the shaft), driven counter-clockwise
  const th = turns(t), aD = -th, aN = Math.PI / Z + th, TH_ARRIVE = turns(TH_ARRIVE_T);
  gearD.userData.spin.rotation.z = aD; gearN.userData.spin.rotation.z = aN;
  // oil in the tooth gaps: fills on the suction side, is carried along the wall, darkens and empties into the pressure side
  const oil = 1 - seg(t, T.hush2 + .8, T.size + .6);
  const hiGap = seg(t, T.s2, T.s2 + .4) * (1 - seg(t, T.s3 - .2, T.s3 + .3));
  let carried = null;
  for (const [g, a, mesh0, dir] of [[gearD, aD, -Math.PI / 2, -1], [gearN, aN, Math.PI / 2, 1]]) {
    g.userData.pockets.forEach((p, i) => {
      const phi = p.a + a; let s = dir < 0 ? (mesh0 - phi) : (phi - mesh0); s = ((s % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); const deg = s * 180 / Math.PI;
      // a gap holds oil only if it passed the suction chamber after the suction oil arrived (so the first oil visibly
      // travels round and reaches the pressure side during step 2 → 3)
      const passed = th - (deg - 26) * Math.PI / 180 - TH_ARRIVE;
      const fill = ss(seg(deg, 10, 42)) * (1 - ss(seg(deg, 312, 342))) * (passed >= 0 ? 1 : 0);
      p.m.opacity = .97 * fill * oil; p.o.visible = p.m.opacity > .01;
      p.m.color.copy(OIL_LO).lerp(OIL_HI, ss(seg(deg, 150, 215)));
      if (g === gearD && hiGap > 0 && deg > 120 && deg < 150) carried = phi;
    });
  }
  if (carried !== null) A.gap.position.set(RP * Math.cos(carried), YD + RP * Math.sin(carried), w / 2);
  // streams
  const inAmt = seg(t, T.s1 - .4, T.s1 + .8) * (1 - seg(t, T.hush2 - .3, T.hush2 + .3));
  const outAmt = seg(t, T.s3 - .2, T.s3 + .9) * (1 - seg(t, T.hush2 - .3, T.hush2 + .3));
  // the 2D arrows carry the flow in the axial view; the 3D streams stay off (read as noise head-on)
  inPts.visible = outPts.visible = false;
  if (false && inAmt > 0) stream(inPts, inCurve, N_IN, t, inAmt, .32);
  if (false && outAmt > 0) stream(outPts, outCurve, N_OUT, t, outAmt, .32);
  // front parts fade while away; the housing goes see-through for the sizes
  // glass: from the dive inside to the close the housing, covers and bushings are see-through, the gears stay solid
  const fb = 1 - awayBolts(t);
  M.bolt.opacity = fb; M.bolt.depthWrite = fb > .98; G.bolts.visible = fb > .01;
  const glass = seg(t, T.front - .6, T.front + .6) * (1 - seg(t, T.close, T.close + .8));
  for (const [m, k] of [[M.body, .9], [M.cover, .88], [M.coverF, .9], [M.bush, .72], [M.bushF, .78], [M.rubber, .95]]) { m.opacity = 1 - k * glass; m.depthWrite = glass < .05; }
  M.hole.opacity = 1 - glass;

  // ports: grooves appear with the inside view; suction oil from step 1, pressure oil from step 3, flow speed follows the gears
  const ports = seg(t, T.front + .4, T.run) * (1 - seg(t, T.size + .2, T.size + .8));
  const fillIn = ss(seg(t, T.s1 - .2, T.s1 + 1.4)), fillOut = ss(seg(t, T_OUT, T_OUT + 1.8));
  const ph = turns(t) * Z / 6;    // stripes move with the tooth rate
  for (const [k, f] of [['in', fillIn], ['out', fillOut]]) {
    const P = PORT[k], vis = ports > .01;
    P.oil.visible = P.ch.visible = P.pipe.visible = vis; if (!vis) continue;
    const dimS = 1 - .8 * seg(t, T.seal, T.seal + .6) * (1 - seg(t, T.pres - .4, T.pres + .2));   // sealing: focus inside
    P.pipe.material.opacity = .35 * ports * dimS;
    P.oil.material.uniforms.uA.value = .95 * ports * (k === 'out' || k === 'in' ? lerp(.3, 1, dimS) : 1); P.oil.material.uniforms.uFill.value = f * 1.02; P.oil.material.uniforms.uPhase.value = ph;
    P.ch.material.opacity = .9 * ports * (k === 'in' ? ss(seg(f, .7, 1)) : ss(seg(t, T_OUT - .6, T_OUT + .2)));
  }
  const sealK = seg(t, T.seal + .4, T.seal + 1.2) * (1 - seg(t, T.pres - .3, T.pres + .3));
  meshBar.visible = sealK > .01; meshBar.material.opacity = sealK * (.75 + .25 * Math.sin(t * 6)); meshBar.scale.z = w / B0;
  for (const m of [M.bush, M.bushF]) m.opacity = lerp(m.opacity, .72, sealK);
  const kin = seg(t, T.front, T.run) * (1 - seg(t, T.hush2, T.size + .5));   // inside view: less mirror, more diffuse light
  inner.intensity = 2.2 * kin; inner.position.set(-120, 140, 260);
  M.body.metalness = lerp(.75, .35, kin); M.gear.metalness = lerp(.9, .55, kin); M.bush.metalness = lerp(1, .6, kin);
  M.gear.color.copy(GEAR_C).lerp(GEAR_IN, kin);
  post.vig.uniforms.fade.value = ss(seg(t, 0, .9));
  setCamera(t);
  if (!NOGL) post.composer.render();
  drawOverlay(t, camera, { A, W, H, w, sizeIdx: sizeIdx(t), carried: carried !== null });
};
window.TEXTS = () => overlayTexts();
window.DBG = t => ({ cam: camAt(t).map(v => +v.toFixed(1)) });
await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;
