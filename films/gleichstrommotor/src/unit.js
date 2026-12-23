// Everything round the motor: the AUER power unit (outer sizes from the catalogue), the schematic gear pump, coupling,
// battery, fuse, contactor, cables with running current, field lines, force arrows. Axis x as in motor.js, units mm.
import * as THREE from 'three';
import { MK, mesh, cylX, boxAt, extX, tube, polar, COL } from './motor.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);

// moving dashes along a tube: fill 0…1 = how far the current / oil has arrived
export function flowTube(pts, r, col, o = {}) {
  const curve = Array.isArray(pts) ? new THREE.CatmullRomCurve3(pts, !!o.closed, o.type || 'centripetal') : pts, len = curve.getLength();
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: o.depthTest ?? true,
    uniforms: { uPhase: { value: 0 }, uA: { value: 0 }, uFill: { value: 1 }, uCol: { value: col.clone() }, uLen: { value: len }, uP: { value: o.pitch || 16 }, uBase: { value: o.base ?? .35 } },
    vertexShader: 'varying vec2 vU; varying vec3 vN; void main(){ vU = uv; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec2 vU; varying vec3 vN; uniform float uPhase,uA,uFill,uLen,uP,uBase; uniform vec3 uCol; void main(){ if (vU.x > uFill) discard;
      float f = fract((vU.x*uLen - uPhase)/uP); float st = smoothstep(.0,.12,f)*(1.-smoothstep(.45,.57,f)); float k = mix(uBase,1.,st);
      gl_FragColor = vec4(uCol*(.7+.75*st)*(.75+.25*vN.z), uA*k); }` });
  const mm = new THREE.Mesh(new THREE.TubeGeometry(curve, o.n || Math.ceil(len / 3), r, o.rs || 8, !!o.closed), m); mm.renderOrder = o.ro || 6; mm.visible = false;
  mm.userData.set = (a, phase = 0, fill = 1) => { mm.visible = a > .004 && fill > .001; m.uniforms.uA.value = a; m.uniforms.uPhase.value = phase; m.uniforms.uFill.value = fill * 1.001; };
  return mm;
}
class Fader { constructor() { this.mats = []; this.grp = new THREE.Group(); this.A = {}; }
  m(type, k = 1) { const m = typeof type === 'string' ? MK[type]() : type; m.transparent = true; m.userData.k = k; this.mats.push(m); return m; }
  set(op, hi = 0) { this.grp.visible = op > .004; for (const m of this.mats) { m.opacity = op * m.userData.k; m.depthWrite = m.opacity > .5; m.emissive.copy(COL.acc).multiplyScalar(.4 * hi); } }
  anc(k, v, o = this.grp) { const a = new THREE.Object3D(); a.position.copy(v); o.add(a); this.A[k] = a; } }

// ---------- gear pump (as in the pump film): glass housing, two gears. Local x = 0 is the front cover's face, body toward +x
const Z = 12, MOD = 20 / Z, RP = 10, RB = RP * Math.cos(20 * Math.PI / 180), RA = RP + MOD, RF = RP - 1.25 * MOD;
const inv = a => Math.tan(a) - a, PSI = Math.PI / (2 * Z) - .012 + inv(20 * Math.PI / 180), flank = r => PSI - inv(Math.acos(Math.min(1, RB / Math.max(r, RB))));
function gearShape() { const R = [...Array(9)].map((_, i) => RF + (RA - RF) * i / 8), p = [], L = (r, a) => p.push(new THREE.Vector2(r * Math.cos(a), r * Math.sin(a)));
  for (let k = 0; k < Z; k++) { const g = k * TAU / Z; for (const r of R) L(r, g - flank(r)); for (const r of [...R].reverse()) L(r, g + flank(r)); } return new THREE.Shape(p); }
const rrect = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5); return s; };
export function buildPump() {
  const f = new Fader(), g = f.grp, b = f.m('cast'), b2 = f.m('cast'), st = f.m('steel'), bo = f.m('bolt'), inner = new THREE.Group(); f.glassMats = [b, b2];
  g.add(inner); inner.position.y = -10;
  inner.add(extX(rrect(33, 35.5, 12), 0, 16, b, .8), extX(rrect(33, 35.5, 12), 16.6, 66, b2, .8), extX(rrect(33, 35.5, 12), 66.6, 80, b, .8));
  inner.add(cylX(16, -6, 0, b, 40, 10));
  for (const [y, z] of [[21, 21], [21, -21], [-21, 21], [-21, -21]]) inner.add(cylX(6.2, 80, 85, bo, 6, y, z));
  const dr = new THREE.Group(), dn = new THREE.Group(); dr.position.y = 10; dn.position.y = -10; inner.add(dr, dn);
  for (const [q, x0] of [[dr, -24], [dn, 18]]) { q.add(extX(gearShape(), 34, 48, st, .3, 6), cylX(4.75, x0, 64, st, 28)); }
  f.gears = th => { dr.rotation.x = -th; dn.rotation.x = Math.PI / Z + th; };
  f.oilIn = flowTube([V(140, -10, 14), V(84, -10, 14), V(60, -10, 14), V(46, -10, 11), V(41, -10, 3)], 4, new THREE.Color('#8fd0ff'), { pitch: 14 });
  f.oilOut = flowTube([V(41, -10, -3), V(41, -10, -14), V(41, 0, -20), V(41, 30, -20), V(41, 96, -20)], 4, new THREE.Color('#2f6fe6'), { pitch: 14 });
  g.add(f.oilIn, f.oilOut);
  f.anc('body', V(30, 25, 10)); f.anc('out', V(41, 92, -20)); f.anc('in', V(132, -10, 14)); f.anc('gears', V(41, 8, 10));
  const s0 = f.set.bind(f); f.pose = (op, glass, hi = 0) => { s0(op, hi); for (const m of f.glassMats) { m.opacity = op * (1 - .84 * glass); m.depthWrite = m.opacity > .5; } bo.opacity = op * (1 - .5 * glass); };
  return f;
}
export function buildCoupling() { const f = new Fader(), m = f.m('steel'); f.grp.add(cylX(13, 0, 30, m, 40)); const d = f.m('bolt'); f.grp.add(cylX(13.6, 13, 17, d, 40)); f.grp.add(boxAt(20, 3, 6, 15, 13, 0, d)); f.anc('c', V(15, 13, 0)); return f; }

// ---------- the power unit without the motor: block at x = 0…49, tank behind it, pump and pipes in the tank
function loft(secs, m, n = 72) { const pos = [], idx = [];
  secs.forEach(([x, w, y0, y1, r]) => { const h = (y1 - y0) / 2, cy = (y0 + y1) / 2, p = rrect(w, h, Math.min(r, w - .01, h - .01)).getSpacedPoints(n); for (let i = 0; i < n; i++) pos.push(x, cy + p[i].y, p[i].x); });
  for (let s = 0; s < secs.length - 1; s++) for (let i = 0; i < n; i++) { const a = s * n + i, b = s * n + (i + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
  const cap = (s, fl) => { const [x, , y0, y1] = secs[s], c = pos.length / 3; pos.push(x, (y0 + y1) / 2, 0); for (let i = 0; i < n; i++) { const a = s * n + i, b = s * n + (i + 1) % n; fl ? idx.push(c, a, b) : idx.push(c, b, a); } };
  cap(0, true); cap(secs.length - 1, false);
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = toCreasedNormals(g, .55); return mesh(g, m); }
export function buildUnit() {
  const f = new Fader(), g = f.grp;
  const hd = f.m(new THREE.MeshPhysicalMaterial({ color: '#e4e2dc', roughness: .5, side: THREE.DoubleSide })), al = f.m('steel'), bk = f.m('black'), rd = f.m('red'), bo = f.m('bolt'), zn = f.m('zinc'), gn = f.m('south'), cu = f.m('brass');
  f.hdpe = hd; al.color.set('#c4c8cd'); al.roughness = .42;
  // manifold block 49 × 133 × 133 with ports
  g.add(extX(rrect(66.5, 66.5, 3), 0, 49, al, 1)); g.children[0].position.y = 6;
  for (const [x, z, r, m] of [[24, -34, 10, bo], [24, 4, 9, gn], [24, 40, 5, bo]]) { const o = mesh(new THREE.CylinderGeometry(r, r, 6, r > 8 ? 24 : 6), m); o.position.set(x, 75, z); g.add(o); }
  for (const [y, z] of [[60, 58], [60, -58], [-48, 58]]) g.add(cylX(5, -3, 0, bo, 6, y, z));
  // tank 335 long, 180 × 180, shoulder toward the block, belt seam, filler and breather
  const y0 = -72, y1 = 108;
  g.add(loft([[49, 62, -54, 66, 58], [58, 62, -54, 66, 58], [60, 76, -66, 72, 30], [74, 86, y0 + 1, 84, 26], [98, 90, y0, y1 - 2, 24], [110, 90, y0, y1, 22], [205, 90, y0, y1, 22]], hd));
  g.add(loft([[205, 90, y0, y1, 22], [206, 94, y0 - 3, y1 + 4, 24], [212, 94, y0 - 3, y1 + 4, 24], [213, 90, y0, y1, 22], [368, 90, y0, y1, 22], [380, 87, y0 + 3, y1 - 3, 20], [384, 80, y0 + 10, y1 - 10, 16]], hd));
  const cap = (x, y, z, tilt, r) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.z = tilt; g.add(q); const a = mesh(new THREE.CylinderGeometry(r, r, 14, 36), rd); a.position.y = 9; const b = mesh(new THREE.CylinderGeometry(r * .8, r * .8, 6, 30), bk); b.position.y = 0; q.add(a, b); for (let i = 0; i < 14; i++) { const n = boxAt(2.4, 12, 2.4, r * Math.cos(i / 14 * TAU), 9, r * Math.sin(i / 14 * TAU), rd); q.add(n); } };
  cap(330, 109, 0, 0, 19); cap(82, 94, 20, .8, 15);
  // solenoid valve with plug, start contactor under the motor with the red pole caps
  const sv = new THREE.Group(); sv.position.set(24, -2, 66); sv.rotation.set(0, 0, .5); g.add(sv);
  { const c = mesh(new THREE.CylinderGeometry(11, 11, 48, 28), zn); c.rotation.x = Math.PI / 2; c.position.z = 24; sv.add(c, boxAt(36, 40, 34, 0, 4, 26, bk), boxAt(24, 26, 26, -6, 34, 24, bk)); const n = mesh(new THREE.CylinderGeometry(9, 9, 8, 6), bo); n.rotation.x = Math.PI / 2; n.position.z = 50; sv.add(n); }
  const F2 = f.start = new Fader(), sw = new THREE.Group(); { sw.position.set(-70, -34, 72); F2.grp.add(sw); }
  const bk2 = F2.m('black'), zn2 = F2.m('zinc'), cu2 = F2.m('brass'), rd2 = F2.m('red');
  sw.add(cylX(23, -28, 28, bk2, 40), cylX(24.5, 26, 34, zn2, 40), cylX(18, -36, -28, bk2, 40));
  for (const dy of [9, -9]) { sw.add(cylX(4, -50, -34, cu2, 16, dy, 4)); sw.add(cylX(8, -58, -40, rd2, 20, dy, 4)); }
  F2.grp.add(tube([V(-126, -25, 76), V(-146, -20, 72), V(-150, 20, 50), V(-140, 58, 28), V(-138, 72, 24)], 5, bk2, 40));
  // pipes in the tank: suction with strainer, return
  g.add(tube([V(133, -18, 12), V(190, -18, 12), V(206, -24, 12), V(210, -50, 12)], 7, zn, 40)); { const s = mesh(new THREE.CylinderGeometry(24, 26, 6, 36), bo); s.position.set(210, -56, 12); g.add(s); }
  g.add(tube([V(49, 34, -20), V(150, 34, -20), V(160, 28, -20), V(162, -40, -20)], 5, zn, 40));
  g.add(cylX(60, 49, 56, al, 60, 6));
  f.anc('tank', V(280, 108, 40)); f.anc('block', V(24, 72, 40));
  f.pose = (op, glass, tint = 0) => { f.set(op, 0); hd.opacity = op * (1 - .86 * glass); hd.depthWrite = glass < .05 && op > .9; };
  return f;
}

// ---------- supply: battery, fuse, contactor, cables
export function buildSupply() {
  const f = { };
  const bat = f.bat = new Fader(); { const bk = bat.m('black'), lid = bat.m('black'), rd = bat.m('red'), pb = bat.m('zinc'), bl = bat.m(new THREE.MeshStandardMaterial({ color: '#123a6b', roughness: .5 })); lid.color.set('#1c1d20'); bk.color.set('#34363b');
    bat.grp.add(loft([[-85, 48, -60, 50, 6], [-83, 52, -62, 52, 7], [83, 52, -62, 52, 7], [85, 48, -60, 50, 6]], bk), boxAt(172, 12, 106, 0, 57, 0, lid), boxAt(110, 44, 1.2, 0, -4, 52.6, bl), boxAt(60, 5, 18, 0, 65, 0, bk));
    for (const [x, m, k] of [[52, rd, 'plus'], [-52, bk, 'minus']]) { const c = mesh(new THREE.CylinderGeometry(9, 10, 5, 28), m), p = mesh(new THREE.CylinderGeometry(6.4, 7, 14, 28), pb); c.position.set(x, 65, 20); p.position.set(x, 72, 20); bat.grp.add(c, p); bat.anc(k, V(x, 79, 20)); } bat.anc('face', V(0, -4, 54)); }
  const fu = f.fuse = new Fader(); { const bk = fu.m('black'), cu = fu.m('brass'), gl = fu.m('red', .7); fu.grp.add(boxAt(58, 8, 26, 0, -8, 0, bk), boxAt(50, 2.4, 9, 0, 4, 0, cu)); for (const x of [-19, 19]) { const n = mesh(new THREE.CylinderGeometry(6, 6, 5, 6), cu); n.position.set(x, 7.5, 0); fu.grp.add(n); const p = mesh(new THREE.CylinderGeometry(3, 3, 16, 14), cu); p.position.set(x, 4, 0); fu.grp.add(p); } fu.grp.add(boxAt(18, 9, 15, 0, 5, 0, gl)); fu.anc('c', V(0, 10, 7)); fu.anc('a', V(-19, 11, 0)); fu.anc('b', V(19, 11, 0)); }
  const k = f.kon = new Fader(); { const bk = k.m('black'), zn = k.m('zinc'), cu = k.m('brass'); const c = mesh(new THREE.CylinderGeometry(25, 25, 46, 44), zn); c.position.y = -6; const t = mesh(new THREE.CylinderGeometry(26, 26, 14, 44), bk); t.position.y = 24; k.grp.add(c, t, boxAt(76, 3, 30, 0, -30, 0, zn));
    for (const x of [-14, 14]) { const p = mesh(new THREE.CylinderGeometry(4, 4, 18, 18), cu), n = mesh(new THREE.CylinderGeometry(7.4, 7.4, 5, 6), cu); p.position.set(x, 38, 0); n.position.set(x, 35, 0); k.grp.add(p, n); }
    f.bridge = boxAt(38, 3, 9, 0, 52, 0, cu); k.grp.add(f.bridge); k.anc('c', V(14, 20, 22)); k.anc('a', V(-14, 45, 0)); k.anc('b', V(14, 45, 0)); }
  return f;
}
export function cable(pts, col, r = 5) { const f = new Fader(), m = f.m(new THREE.MeshStandardMaterial({ color: col, roughness: .6 })), cu = f.m('brass'); const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  f.grp.add(mesh(new THREE.TubeGeometry(curve, 80, r, 12), m)); for (const p of [pts[0], pts[pts.length - 1]]) { const c = mesh(new THREE.CylinderGeometry(7.5, 7.5, 3.4, 20), cu); c.position.copy(p); f.grp.add(c); } f.curve = curve; f.mat = m; return f; }

// ---------- magnetic field: straight lines N → S at three planes, return round the outside; the rotor's own field
export function buildFields() {
  const f = {}, mk = () => { const g = new THREE.Group(); g.userData.L = []; return g; };
  const cone = (p, dir, m, r = 2.4, h = 7) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), m); c.position.copy(p); c.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); c.renderOrder = 7; return c; };
  const bm = col => new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.1), transparent: true, opacity: 0, depthWrite: false });
  const make = (list, col, r) => { const g = mk(), m = bm(col); for (const { pts, arrows = [], w = 1 } of list) { const t = flowTube(pts, r, col, { pitch: 11, base: .45, n: 50 }); t.userData.w = w; g.add(t); g.userData.L.push(t); const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); for (const u of arrows) g.add(cone(c.getPointAt(u), c.getTangentAt(u), m, r * 3, r * 8)); }
    g.userData.set = (a, ph, fill = 1) => { g.visible = a > .004; m.opacity = a * (fill >= .99 ? 1 : 0) * .95; for (const t of g.userData.L) t.userData.set(a * t.userData.w, ph, fill); }; return g; };
  const straight = xs => xs.flatMap(x => [-30, -20, -10, 0, 10, 20, 30].map(z => { const y = Math.sqrt(43 * 43 - z * z), b = z * .1; return { pts: [V(x, y, z), V(x, y * .4, z + b), V(x, -y * .4, z + b), V(x, -y, z)], arrows: [.3, .74] }; }));
  f.stator = make(straight([-100, -63, -26]), COL.field, .8);
  f.front = make(straight([-6]), COL.field, .85);
  f.back = make([-63].flatMap(x => [1, -1].flatMap(s => [59.5, 64].map(r => ({ w: .6, arrows: [.5], pts: [...Array(15)].map((_, i) => polar(r, -Math.PI / 2 + s * (.12 + (Math.PI - .24) * i / 14), x)) })))), COL.field, .8);
  // rotor field: along −z inside, back round the top and the bottom
  const loop = (x, s, k) => { const a = 30 + k * 9, h = 14 + k * 10, y0 = 5 + k * 4, p = []; for (let i = 0; i <= 28; i++) { const q = i / 28 * TAU; p.push(V(x, s * (y0 + h - h * Math.cos(q)), -a * Math.sin(q))); } return p; };
  f.rotor = make([1, -1].flatMap(s => [0, 1, 2].map(k => ({ pts: loop(-5, s, k), arrows: [.5, .985], w: 1 - k * .22 }))), COL.field, .9);
  // force arrows on the top and bottom conductors
  f.force = new THREE.Group(); const fm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }); f.force.userData.arr = [];
  for (const s of [1, -1]) { const g = new THREE.Group(); g.position.set(-4, s * 37, 0); const sh = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 26, 16), fm), hd = new THREE.Mesh(new THREE.ConeGeometry(5.4, 13, 20), fm); sh.position.y = 13; hd.position.y = 32; g.add(sh, hd); g.rotation.x = s > 0 ? -Math.PI / 2 : Math.PI / 2; f.force.add(g); f.force.userData.arr.push(g); for (const o of [sh, hd]) o.renderOrder = 9; }
  f.force.userData.set = (a, k = 1) => { f.force.visible = a > .004; fm.opacity = a; for (const g of f.force.userData.arr) g.scale.set(1, .2 + .8 * k, 1); };
  return f;
}
