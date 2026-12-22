// External gear pump, group 1 (form Q0), v4: follows the customer's narration. The AUER unit (customer CAD) opens,
// the schematic pump takes its pump's place. render(t) draws one frame; everything is a function of t.
// Units: mm. Pump axis = z, shaft end toward +z; y up. Drive gear on top (y = +10), driven gear below (y = −10), centre distance 20 mm.
// Outer dimensions from the supplier's Q0 drawing (ref/massblatt-q0.jpg); internals schematic (FACTS.md).
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from '/core/three/post.js';
import { clamp, lerp, seg, ss, eio, eo, track } from '/core/lib.js';
import { initOverlay, drawOverlay, overlayTexts } from './overlay.js';
import * as TL from './timeline.js';

const { T, DUR, UP, UPDUR, RET, RETDUR, FRONT_BACK, CAM, SPEED, LBL, P6, TH_ARRIVE_T } = TL;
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
const camera = new THREE.PerspectiveCamera(26, W / H, 5, 6000);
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
Object.assign(key.shadow.camera, { left: -300, right: 300, top: 300, bottom: -300, near: 20, far: 4000 });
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
  shaft: new THREE.MeshStandardMaterial({ color: '#d4d7db', roughness: .36, metalness: .9 }),
};
const FRONT_MATS = [M.coverF, M.bushF, M.rubber, M.bolt];
for (const m of Object.values(M)) m.transparent = true;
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
  const shaft = cylZ(4.75, drive ? 66 : 44, -22, drive ? M.shaft : M.gear, 32); spin.add(shaft);   // journals run in the bushings
  if (drive) { const tang = mesh(new THREE.BoxGeometry(9.5, 5, 6), M.shaft); tang.position.set(0, 0, 47); spin.add(tang); }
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
const FLOOR_Y = -60;   // the unit's tank stands on it (the pump floats above while it is alone)
const floor = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.ShadowMaterial({ color: '#000000', opacity: .42 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR_Y; floor.receiveShadow = true; scene.add(floor);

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
A.gap = anchor(root, 0, 0, 0);
A.shaftTip = anchor(gearD, 0, 0, 47);
A.inHole = anchor(rear, -12, 0, -BODY_L / 2 - 12.7);
A.outHole = anchor(front, 23, 0, BODY_L / 2 + 12.1);
A.bodyTop = anchor(G.body, 14, HH, 6);    // follows one carried tooth gap (set each frame)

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

// ---------- the AUER unit (customer CAD, films/auer-aggregat/cad → data/parts.*), rotated so its pump lies on the pump axis ----------
// unit coordinates: x = main axis (motor +x, tank −x), y up. Here: unit x → pump z, so the CAD pump's mounting flange
// (x = −16.3) meets the schematic flange (z = 40.5) and its shaft (y ≈ 72) the schematic drive shaft (y = +10).
const agg = new THREE.Group(); agg.rotation.y = -Math.PI / 2; agg.position.set(-3.5, FLOOR_Y, 56.8); scene.add(agg);
const AM = {
  hdpe: new THREE.MeshPhysicalMaterial({ color: '#e9e7e1', roughness: .5, sheen: .4, sheenRoughness: .6, sheenColor: '#ffffff', clearcoat: .15, clearcoatRoughness: .5 }),
  zinc: new THREE.MeshPhysicalMaterial({ color: '#b9bdc2', roughness: .34, metalness: 1, clearcoat: .2, clearcoatRoughness: .3 }),
  alu: new THREE.MeshPhysicalMaterial({ color: '#d7dade', roughness: .3, metalness: 1, clearcoat: .1 }),
  pumpBody: new THREE.MeshStandardMaterial({ color: '#a4a8ad', roughness: .45, metalness: .9 }),
  steel: new THREE.MeshStandardMaterial({ color: '#c4c7cb', roughness: .34, metalness: 1 }),
  bolt: new THREE.MeshStandardMaterial({ color: '#8d9298', roughness: .3, metalness: 1 }),
  black: new THREE.MeshPhysicalMaterial({ color: '#2a2b2e', roughness: .45, clearcoat: .2 }),
  rubber: new THREE.MeshStandardMaterial({ color: '#232325', roughness: .85 }),
  red: new THREE.MeshPhysicalMaterial({ color: '#c3141f', roughness: .45, clearcoat: .3, clearcoatRoughness: .4 }),
  redSoft: new THREE.MeshPhysicalMaterial({ color: '#c01a22', roughness: .7, sheen: .3 }),
  mesh: new THREE.MeshStandardMaterial({ color: '#7f858c', roughness: .5, metalness: .8 }),
  copper: new THREE.MeshStandardMaterial({ color: '#b87333', roughness: .35, metalness: 1 }),
};
for (const m of Object.values(AM)) m.transparent = true;
AM.motor = AM.zinc.clone();   // the motor glows warm for "mechanical energy"
const META = await (await fetch('../auer-aggregat/data/parts.json')).json();
const BUF = await (await fetch('../auer-aggregat/data/parts.bin')).arrayBuffer();
const AMAT = i => {
  const p = META[i], n = p.name;
  if (p.part.startsWith('500208')) return AM.alu;
  if (p.part.includes('Kunststofftank')) return AM.hdpe;
  if (p.part.startsWith('Belüftungsfilter') || p.part.startsWith('Verschlussschraube')) return AM.red;
  if (p.part.startsWith('M6x12') || p.part.startsWith('M8x80') || n.startsWith('Schraube')) return AM.bolt;
  if (p.part === 'CBT-F20') return i === 27 ? AM.pumpBody : AM.steel;
  if (p.part === 'Ansaugfilter') return AM.mesh;
  if (p.part.startsWith('Dichtungsring')) return AM.rubber;
  if (n.startsWith('DC12V')) return AM.motor;
  if (n === 'Relais') return AM.zinc;
  if (n.startsWith('16FC')) return AM.redSoft;
  if (n.startsWith('Kabel') || n.startsWith('Abdeckung')) return AM.rubber;
  if (p.part.startsWith('12V')) return AM.copper;
  if (n === 'Magnetspule EW' || n === 'Magnetschalter') return AM.black;
  if (p.part.startsWith('Druckbegrenzung')) return i === 5 ? AM.zinc : AM.steel;
  return AM.steel;
};
const AMESH = [];
META.forEach((p, i) => {
  const P = new Float32Array(BUF, p.off, p.nv * 3), N = new Float32Array(BUF, p.off + p.nv * 12, p.nv * 3), I = new Uint32Array(BUF, p.off + p.nv * 24, p.ni);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
  let mat = AMAT(i);
  // the pump's own parts get their own materials, so the unit can fade round them
  if ([25, 26, 27, 31, 32].includes(i)) { mat = mat.clone(); mat.userData.pump = true; }
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; agg.add(m); AMESH[i] = m;
});
const PUMP_IDS = [25, 26, 27, 31, 32];
const AA = {};
AA.pump = anchor(agg, -60, 99, -10); AA.motor = anchor(agg, 120, 129, -6); AA.P = anchor(agg, 1.2, 138.5, -11.1);
AA.shaft = anchor(agg, 10, 72, -2);
// oil from the pump up through the block to P (catalogue p. 24, circuit A101)
const AACC = new THREE.Color('#4aa3ff');
const aOil = (() => {
  const pts = [[-60, 58, -4], [-20, 58, -4], [-4, 52, -20], [1, 49, -42], [1, 80, -30], [1.2, 118, -11.1], [1.2, 138.5, -11.1], [1.2, 250, -11.1]];
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .1);
  const g = new THREE.TubeGeometry(curve, 200, 3.0, 10);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: AACC.clone().multiplyScalar(2.2), transparent: true, depthWrite: false, depthTest: false }));
  m.renderOrder = 10; m.userData.n = g.index.count; agg.add(m); return m;
})();

// ---------- motion ----------
const pop = x => 1 - Math.pow(1 - ss(x), 3);
const VEC = { bolts: [0, 0, 210], front: [0, 0, 140], seal: [0, 0, 175], fbush: [0, 0, 95], gears: [0, 0, 55], rear: [0, 0, -95], rbush: [0, 0, -58], body: [0, 0, 0] };
const SPREAD = 9;
function layerE(k, t) {
  if (!(k in UP)) return 0;
  const a = pop(seg(t, UP[k], UP[k] + UPDUR));
  const back = k in RET ? eio(seg(t, RET[k], RET[k] + RETDUR)) : 0;
  return a * (1 - back);
}
const awayBolts = t => eio(seg(t, T.back, T.back + 1.2));
// gear angle = integral of the speed keys (teeth/s), tabulated
const DT = 1 / 240, TURN = new Float64Array(Math.ceil(DUR / DT) + 2);
{
  const sp = t => { let i = 0; while (i < SPEED.length - 2 && SPEED[i + 1][0] <= t) i++; const [a, va] = SPEED[i], [b2, vb] = SPEED[i + 1]; return lerp(va, vb, clamp((t - a) / Math.max(1e-6, b2 - a))); };
  for (let i = 1; i < TURN.length; i++) TURN[i] = TURN[i - 1] + sp((i - .5) * DT) * DT * 2 * Math.PI / Z;
}
const turns = t => { const x = clamp(t, 0, DUR) / DT, i = Math.floor(x); return lerp(TURN[i], TURN[Math.min(i + 1, TURN.length - 1)], x - i); };
// the first oil-filled gap reaches the mesh (travel 26° → 312°) and is pushed into the pressure port
const T_OUT = (() => { const goal = turns(TH_ARRIVE_T) + (312 - 26) * Math.PI / 180; for (let t = TH_ARRIVE_T; t < DUR; t += .01) if (turns(t) >= goal) return t; return DUR; })();

// visibility: the unit (aggregate) and the schematic pump cross-fade three times
const aggK = t => clamp(1 - seg(t, T.swap, T.swap + 2.2) + seg(t, T.aggBack, T.aggBack + 2.3) - seg(t, T.aggOut, T.aggOut + 2.4));
const schK = t => (1 - aggK(t)) * (1 - .85 * ss(seg(t, T.logo - .2, T.logo + 1.2)));

// ---------- camera ----------
const camKeys = CAM.map(([t, az, el, dist, tg, fov, shift]) => {
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  return [t, [tg[0] + dist * Math.cos(e) * Math.sin(a), tg[1] + dist * Math.sin(e), tg[2] + dist * Math.cos(e) * Math.cos(a), ...tg, fov, shift]];
});
const camAt = track(camKeys);
function setCamera(t, ak) {
  const [ex, ey, ez, tx, ty, tz, fov, shift] = camAt(t);
  camera.position.set(ex, ey, ez); camera.fov = fov; camera.lookAt(tx, ty, tz);
  camera.setViewOffset(W, H, shift, 0, W, H); camera.updateProjectionMatrix();
  const dist = Math.hypot(ex - tx, ey - ty, ez - tz);
  post.dof.focus = dist; post.dof.aper = lerp(900, 2600, ak); post.dof.maxCoc = 10;
  const Az = Math.atan2(ex - tx, ez - tz), la = Az - .9, R = lerp(1, 2.4, ak);
  key.position.set(-500 * R * Math.cos(la), 600 * R, 500 * R * Math.sin(la) + 200 * R); key.target.position.set(0, 0, 0);
  const ext = lerp(300, 1300, ak);
  Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext }); key.shadow.camera.updateProjectionMatrix();
  rim.position.set(320 * R * Math.sin(Az + 2.7), 160 * R, 320 * R * Math.cos(Az + 2.7)); rim.lookAt(0, 0, 0);
  rim.width = 300 * R; rim.height = 90 * R; top.width = top.height = 300 * R;
  top.position.set(0, 400 * R, 0); top.lookAt(0, 0, 0);
}

// ---------- events for the mixer ----------
const EV = [];
for (const [k, t] of Object.entries(TL.VO)) EV.push({ t, type: 'vo', id: k });
EV.push({ t: 0.1, type: 'rise' }, { t: T.swap, type: 'dive' }, { t: T.aggBack, type: 'pull' }, { t: T.aggOut, type: 'dive' });
for (const k of Object.keys(UP)) EV.push({ t: UP[k], type: 'launch', part: k, pan: clamp(VEC[k][2] / 200, -1, 1) });
for (const k of Object.keys(RET)) EV.push({ t: +(RET[k] + RETDUR).toFixed(3), type: 'seat', part: k });
for (const k of ['body', 'gears', 'shaft', 'bush', 'inlet', 'outlet']) EV.push({ t: LBL.parts[k], type: 'label', id: 'p-' + k });
for (const id of ['pumpAgg', 'motorAgg', 'pumpHyd', 'gd', 'gn', 'circle', 'tri', 'filled', 'outward', 'lines', 'shaftS', 'constV', 'oneDir', 'func',
  'leave', 'bigger', 'wall', 'notMid', 'meshL', 'engage', 'smaller', 'toSys', 'disp', 'qLbl', 'dbv', 'formula', 'legQ', 'legV', 'legN',
  'motor7', 'pump7', 'rpm', 'calc1', 'calc2', 'calc3', 'more', 'real1', 'real2', 'real3', 'sum1', 'sum2', 'sum3', 'sumQ', 'sumP']) EV.push({ t: LBL[id][0], type: 'label', id });
EV.push({ t: T.sym, type: 'morph' }, { t: T.run, type: 'run' }, { t: w3('S3', 1.4), type: 'run' });
EV.push({ t: T.fillIn, type: 'flow', d: 4.5 }, { t: +T_OUT.toFixed(3), type: 'flow', d: 4.2 }, { t: LBL.circuit[0], type: 'draw' });
for (const k of ['w1', 'w2', 'w3']) EV.push({ t: P6[k], type: 'weight', id: k });
EV.push({ t: P6.open, type: 'valve' }, { t: P6.ret, type: 'flow', d: 3 }, { t: LBL.apps[0], type: 'apps' }, { t: T.logo, type: 'card' });
EV.sort((a, b) => a.t - b.t);
function w3(k, s) { return TL.w(k, s); }
window.EV = EV; window.DUR = DUR;

// ---------- frame ----------
const ACCC = new THREE.Color('#4aa3ff'), WARM = new THREE.Color('#ff9a4a');
const SCH_MATS = [[M.body, .9], [M.cover, .88], [M.coverF, .9], [M.bush, .72], [M.bushF, .78], [M.rubber, .95]];
await initOverlay();
window.render = t => {
  const ak = aggK(t), sk = schK(t);
  // ---- the unit
  agg.visible = ak > .005; root.visible = sk > .005;
  const tankG = t < T.swap + 3 ? ss(seg(t, T.tankGlass, T.tankGlass + 1.2)) : 1;
  for (const [k, m] of Object.entries(AM)) { m.opacity = ak * (k === 'hdpe' ? lerp(1, .16, tankG) : 1); m.depthWrite = m.opacity > .97; }
  AM.hdpe.depthWrite = tankG < .05 && ak > .97;
  const hiP = ss(seg(t, LBL.pumpAgg[0], LBL.pumpAgg[0] + .5)) * (1 - ss(seg(t, T.dive, T.dive + .8))) + ss(seg(t, LBL.pump7[0], LBL.pump7[0] + .5)) * (1 - ss(seg(t, LBL.pump7[1] - .5, LBL.pump7[1])));
  const hiM = ss(seg(t, LBL.motorAgg[0], LBL.motorAgg[0] + .5)) * (1 - ss(seg(t, T.dive, T.dive + .8))) + ss(seg(t, LBL.motor7[0], LBL.motor7[0] + .5)) * (1 - ss(seg(t, LBL.motor7[1] - .5, LBL.motor7[1])));
  for (const i of PUMP_IDS) { const m = AMESH[i].material; m.opacity = ak; m.depthWrite = ak > .97; m.emissive.copy(ACCC); m.emissiveIntensity = .28 * hiP; }
  AM.motor.emissive.copy(WARM); AM.motor.emissiveIntensity = .16 * hiM;
  for (const m of AMESH) m.castShadow = m.material.opacity > .5;
  const up = eio(seg(t, T.oilUp, T.oilUp + 1.6)) * (1 - ss(seg(t, T.dive, T.dive + .8)));
  aOil.visible = up > 0 && ak > .01; aOil.geometry.setDrawRange(0, Math.floor(up * aOil.userData.n / 6) * 6); aOil.material.opacity = .95 * ak;

  // ---- the schematic pump: explode, return, glass
  for (const k of Object.keys(G)) { const e = layerE(k, t), v = VEC[k] || [0, 0, 0]; G[k].position.set(0, 0, v[2] * e + (k === 'bolts' ? 80 * awayBolts(t) : 0)); }
  const sp = SPREAD * layerE('gears', t);
  gearD.position.y = YD + sp; gearN.position.y = YN - sp;
  const th = turns(t), aD = -th, aN = Math.PI / Z + th, TH_ARRIVE = turns(TH_ARRIVE_T);
  gearD.userData.spin.rotation.z = aD; gearN.userData.spin.rotation.z = aN;
  // oil in the tooth gaps: fills on the suction side, is carried along the wall, darkens and empties into the pressure side
  let lead = null, leadDeg = -1;
  for (const [g, a, mesh0, dir] of [[gearD, aD, -Math.PI / 2, -1], [gearN, aN, Math.PI / 2, 1]]) {
    g.userData.pockets.forEach(p => {
      const phi = p.a + a; let s = dir < 0 ? (mesh0 - phi) : (phi - mesh0); s = ((s % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); const deg = s * 180 / Math.PI;
      const passed = th - (deg - 26) * Math.PI / 180 - TH_ARRIVE;
      const fill = ss(seg(deg, 10, 42)) * (1 - ss(seg(deg, 312, 342))) * (passed >= 0 ? 1 : 0);
      p.m.opacity = .97 * fill * sk; p.o.visible = p.m.opacity > .01;
      p.m.color.copy(OIL_LO).lerp(OIL_HI, ss(seg(deg, 150, 215)));
      if (g === gearD && fill > .5 && deg > leadDeg && deg < 300) { leadDeg = deg; lead = phi; }
    });
  }
  if (lead !== null) A.gap.position.set(RP * Math.cos(lead), YD + RP * Math.sin(lead), B0 / 2);
  M.bolt.opacity = (1 - awayBolts(t)) * sk; G.bolts.visible = M.bolt.opacity > .01;
  const glass = seg(t, T.front - .6, T.front + .6);
  for (const [m, k] of SCH_MATS) { m.opacity = (1 - k * glass) * sk; m.depthWrite = glass < .05 && sk > .97; }
  M.hole.opacity = (1 - glass) * sk;
  M.gear.opacity = M.shaft.opacity = sk; M.gear.depthWrite = M.shaft.depthWrite = sk > .5;
  for (const g of [gearD, gearN]) g.userData.dot.material.opacity = sk, g.userData.dot.material.transparent = true;
  // ports: stubs from the glass phase on; suction oil from take 3, pressure oil when the first gap arrives
  const ports = seg(t, T.front + .4, T.front + 1.4) * sk;
  const fillIn = ss(seg(t, T.fillIn, T.fillIn + 1.4)), fillOut = ss(seg(t, T_OUT, T_OUT + 1.8));
  const ph = th * Z / 6;
  const meshK = seg(t, LBL.meshL[0], LBL.meshL[0] + .6) * (1 - seg(t, LBL.meshL[1] - .4, LBL.meshL[1]));
  const dimS = 1 - .75 * meshK;
  const hiLines = ss(seg(t, LBL.lines[0], LBL.lines[0] + .4)) * (1 - ss(seg(t, LBL.lines[1] - .4, LBL.lines[1])));
  for (const [k, f] of [['in', fillIn], ['out', fillOut]]) {
    const P = PORT[k], vis = ports > .01;
    P.oil.visible = P.ch.visible = P.pipe.visible = vis; if (!vis) continue;
    P.pipe.material.opacity = lerp(.35, .8, hiLines) * ports * dimS;
    P.pipe.material.emissive.copy(ACCC); P.pipe.material.emissiveIntensity = .6 * hiLines;
    P.oil.material.uniforms.uA.value = .95 * ports * lerp(.3, 1, dimS); P.oil.material.uniforms.uFill.value = f * 1.02; P.oil.material.uniforms.uPhase.value = ph;
    P.ch.material.opacity = .9 * ports * (k === 'in' ? ss(seg(f, .7, 1)) : ss(seg(t, T_OUT - .6, T_OUT + .2)));
  }
  meshBar.visible = meshK > .01; meshBar.material.opacity = meshK * (.75 + .25 * Math.sin(t * 6)) * sk;
  for (const m of [M.bush, M.bushF]) m.opacity = lerp(m.opacity, .72 * sk, meshK);
  const hiShaft = ss(seg(t, LBL.shaftS[0], LBL.shaftS[0] + .4)) * (1 - ss(seg(t, LBL.shaftS[1] - .4, LBL.shaftS[1])))
    + ss(seg(t, LBL.parts.shaft, LBL.parts.shaft + .4)) * (1 - ss(seg(t, LBL.parts.t1 - .4, LBL.parts.t1)));
  M.shaft.emissive.copy(ACCC); M.shaft.emissiveIntensity = .5 * hiShaft;
  const kin = seg(t, T.front, T.front + 1.5);
  inner.intensity = 2.2 * kin * sk; inner.position.set(-120, 140, 260);
  M.body.metalness = lerp(.75, .35, kin); M.gear.metalness = M.shaft.metalness = lerp(.9, .55, kin); M.bush.metalness = lerp(1, .6, kin);
  M.gear.color.copy(GEAR_C).lerp(GEAR_IN, kin); M.shaft.color.copy(M.gear.color);
  for (const o of [body, ...G.gears.children]) o.traverse(q => { if (q.isMesh) q.castShadow = sk > .5; });
  post.vig.uniforms.fade.value = ss(seg(t, 0, .9));
  setCamera(t, ak); scene.updateMatrixWorld();
  if (!NOGL) post.composer.render();
  // the housing's front face outline on screen (for the symbol morph)
  let outl = null;
  if (t > T.sym - .1 && t < T.sym + 3) {
    const sh = outline(), pts = sh.getSpacedPoints(64); outl = pts.map(p => { const v = new THREE.Vector3(p.x, p.y, BODY_L / 2); v.applyMatrix4(G.body.matrixWorld); v.project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; });
  }
  drawOverlay(t, camera, { A, AA, W, H, outl, lead: lead !== null, th, sk, ak, T_OUT });
};
window.TEXTS = () => overlayTexts();
window.DBG = t => ({ cam: camAt(t).map(v => +v.toFixed(1)), T_OUT });
await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;
