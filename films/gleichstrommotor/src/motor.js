// The DC motor, built in code (schematic inside, outer size from the catalogue: Ø 114 × 177 mm). Units mm.
// Axis = x: brush end −x, shaft end +x (x = 0 is the mounting face), y up. Angle α is measured from +z towards +y.
// Two poles (N top, S bottom), 16 slots, 16 commutator segments, brushes at top and bottom.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
export const NS = 16, RC = 41, RK = 20;
const TAU = Math.PI * 2, D = Math.PI / 180;
export const WIN = 66 * D;                     // the housing window: −66° … +66° round +z
export const polar = (r, a, x = 0) => new THREE.Vector3(x, r * Math.sin(a), r * Math.cos(a));

export const COL = { amber: new THREE.Color('#ffae3a'), violet: new THREE.Color('#a77bff'), field: new THREE.Color('#8fd0ff'), acc: new THREE.Color('#4aa3ff'), north: new THREE.Color('#c93a30'), south: new THREE.Color('#2f9a5c') };
const std = o => new THREE.MeshStandardMaterial(o);
export const MK = {
  zinc: () => std({ color: '#aeb3b9', roughness: .36, metalness: .95 }),
  cast: () => std({ color: '#a3a7ac', roughness: .58, metalness: .8 }),
  steel: () => std({ color: '#c9cdd2', roughness: .32, metalness: .95 }),
  lam: () => std({ color: '#7e858d', roughness: .5, metalness: .8 }),
  copper: () => std({ color: '#d07a42', roughness: .32, metalness: .92 }),
  brass: () => std({ color: '#c9a25a', roughness: .36, metalness: .95 }),
  carbon: () => std({ color: '#34363a', roughness: .72, metalness: .15 }),
  insul: () => std({ color: '#5a3a2a', roughness: .7 }),
  black: () => std({ color: '#2a2b2e', roughness: .55 }),
  red: () => std({ color: '#c3141f', roughness: .45 }),
  north: () => std({ color: '#c93a30', roughness: .55, metalness: .1 }),
  south: () => std({ color: '#2f9a5c', roughness: .55, metalness: .1 }),
  bolt: () => std({ color: '#979ca2', roughness: .3, metalness: 1 }),
};
export const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
export const cylX = (r, x0, x1, m, seg = 48, y = 0, z = 0, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, x1 - x0, seg); g.rotateZ(-Math.PI / 2); g.translate((x0 + x1) / 2, y, z); return mesh(g, m); };
export const boxAt = (sx, sy, sz, x, y, z, m) => { const o = mesh(new THREE.BoxGeometry(sx, sy, sz), m); o.position.set(x, y, z); return o; };
// extrude a (z,y) profile along x; pts are [z, y]
export function extX(shape, x0, x1, m, bevel = .4, cs = 24) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: x1 - x0 - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: cs });
  g.translate(0, 0, x0 + bevel); g.rotateY(Math.PI / 2); return mesh(toCreasedNormals(g, .5), m);
}
const S2 = pts => new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y)));
export function ringSector(r0, r1, a0, a1, n = 48) {
  const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([r1 * Math.cos(a), r1 * Math.sin(a)]); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; p.push([r0 * Math.cos(a), r0 * Math.sin(a)]); }
  return S2(p);
}
export const tube = (pts, r, m, n = 40, closed = false, type = 'centripetal', rs = 10) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, type), n, r, rs, closed), m);

export function buildMotor() {
  const root = new THREE.Group(), P = {}, A = {};
  const part = (k, parent = root) => { const grp = new THREE.Group(); parent.add(grp); P[k] = { grp, mats: [] }; return grp; };
  const M = (k, type) => { const m = MK[type](); m.transparent = true; m.userData.base = m.color.clone(); P[k].mats.push(m); return m; };
  const anc = (k, o, v) => { const a = new THREE.Object3D(); a.position.copy(v); o.add(a); A[k] = a; };

  // ---- housing (pole tube) with a window sector that fades for the section view
  const hou = part('housing'), mh = M('housing', 'zinc');
  hou.add(extX(ringSector(52.5, 57, WIN, TAU - WIN, 90), -160, -8, mh, 0));
  const win = part('window', hou), mw = M('window', 'zinc'); win.add(extX(ringSector(52.5, 57, -WIN, WIN, 60), -160, -8, mw, 0));
  // terminals (+ and −), insulated studs on top
  const ter = part('terminals', hou);
  { const cu = M('terminals', 'brass'), ins = M('terminals', 'black'), rd = M('terminals', 'red');
    for (const [a, m, k] of [[72 * D, rd, 'plus'], [108 * D, ins, 'minus']]) {
      const g = new THREE.Group(); g.rotation.x = Math.PI / 2 - a; ter.add(g);
      const cy = (r, y0, y1, mm, s = 24) => { const o = mesh(new THREE.CylinderGeometry(r, r, y1 - y0, s), mm); o.position.set(-138, (y0 + y1) / 2, 0); g.add(o); };
      cy(9, 56, 61, m); cy(4, 60, 80, cu); cy(8, 62, 66, cu, 6); cy(7.5, 70, 74.5, cu, 6);
      anc(k, g, new THREE.Vector3(-138, 78, 0));
    } }
  anc('housing', hou, polar(57, 78 * D, -60)); anc('housingMid', hou, polar(57, 20 * D, -70));

  // ---- stator: magnets (kept part + part inside the window) or wound poles
  const st = part('magnets'), stW = part('magnetsWin', st);
  const mg = [M('magnets', 'north'), M('magnets', 'south')], mgw = [M('magnetsWin', 'north'), M('magnetsWin', 'south')];
  const X0 = -106, X1 = -20;
  st.add(extX(ringSector(43.5, 52.3, WIN, 146 * D), X0, X1, mg[0])); st.add(extX(ringSector(43.5, 52.3, -146 * D, -WIN), X0, X1, mg[1]));
  stW.add(extX(ringSector(43.5, 52.3, 34 * D, WIN), X0, X1, mgw[0])); stW.add(extX(ringSector(43.5, 52.3, -WIN, -34 * D), X0, X1, mgw[1]));
  anc('magN', st, polar(48, 80 * D, X0)); anc('magS', st, polar(48, -80 * D, X0)); anc('stator', st, polar(52, 88 * D, -60));
  const fw = part('field');                        // wound-field variant: pole shoes + coils
  { const fe = M('field', 'lam'), cu = M('field', 'copper');
    for (const s of [1, -1]) {
      fw.add(extX(ringSector(43.5, 46, s * 90 * D - 52 * D, s * 90 * D + 52 * D), X0, X1, fe));
      fw.add(boxAt(X1 - X0 - 18, 8, 34, (X0 + X1) / 2, s * 48.5, 0, fe));
      for (let j = 0; j < 4; j++) for (let l = 0; l < 2; l++) {   // racetrack turns round the pole
        const zz = 20 + j * 3.1, xx = (X1 - X0) / 2 - 10 + j * 2.6, cx = (X0 + X1) / 2, c = 5, pts = [];
        const yy = z => s * Math.sqrt(Math.max(0, (50.4 - l * 3) ** 2 - z * z * .92));
        for (const [px, pz] of [[xx - c, zz], [0, zz], [-xx + c, zz], [-xx, zz - c], [-xx, 0], [-xx, -zz + c], [-xx + c, -zz], [0, -zz], [xx - c, -zz], [xx, -zz + c], [xx, 0], [xx, zz - c]]) pts.push(new THREE.Vector3(cx + px, yy(pz), pz));
        fw.add(tube(pts, 1.45, cu, 90, true, 'centripetal', 7));
      }
    } }
  anc('fieldW', fw, new THREE.Vector3(X0 + 4, 46, 18));

  // ---- rotor: shaft, laminated core, windings, commutator (all turn together)
  const rot = part('rotor'), spin = new THREE.Group(); rot.add(spin);
  const sh = part('shaft', spin), ms = M('shaft', 'steel');
  sh.add(cylX(8.5, -172, 26, ms, 40)); sh.add(boxAt(12, 6, 15, 31, 0, 0, ms));
  anc('shaft', sh, new THREE.Vector3(24, 8.5, 0)); anc('shaftTip', sh, new THREE.Vector3(36, 0, 0));
  const co = part('core', spin), mc = M('core', 'lam');
  { const sp = TAU / NS, w = 5.2 * D, pts = [];
    for (let k = 0; k < NS; k++) { const a = k * sp;   // slot centred on a; tooth between
      const L = (r, da) => pts.push([r * Math.cos(a + da), r * Math.sin(a + da)]);
      L(RC, -3.2 * D); L(38.5, -3.2 * D); L(37.5, -w); L(26, -w * 1.15); L(26, w * 1.15); L(37.5, w); L(38.5, 3.2 * D); L(RC, 3.2 * D);
      for (let i = 1; i < 6; i++) L(RC, 3.2 * D + (sp - 6.4 * D) * i / 6); }
    const s = S2(pts); const h = new THREE.Path(); h.absarc(0, 0, 8.4, 0, TAU, true); s.holes.push(h);
    // stacked laminations: thin grooves along the length
    const n = 9, L = (X1 - X0 - 4) / n; for (let i = 0; i < n; i++) co.add(extX(s, X0 + 2 + i * L + .15, X0 + 2 + (i + 1) * L - .15, mc, .35, 4)); }
  anc('core', co, polar(RC, 100 * D, -40));
  const wi = part('winding', spin); const bars = [], ends = [];
  for (let k = 0; k < NS; k++) {
    const a = k * TAU / NS, m = M('winding', 'copper'); bars.push(m);
    const s = S2([[26.5, -2.4], [37.4, -3.2], [38.6, -1.9], [40.2, -1.9], [40.2, 1.9], [38.6, 1.9], [37.4, 3.2], [26.5, 2.4]].map(([r, t]) => [r * Math.cos(a) - t * Math.sin(a), r * Math.sin(a) + t * Math.cos(a)]));
    wi.add(extX(s, X0 - 3, X1 + 3, m, .3, 3));
  }
  const coilEnd = (k, side) => { const pts = [], a0 = k * TAU / NS, x = side < 0 ? X0 - 2 : X1 + 2;
    for (let i = 0; i <= 12; i++) { const p = i / 12; pts.push(polar(36.5 - 10.5 * p, a0 + Math.PI * p, x + side * (1.5 + 10 * Math.sin(Math.PI * p) ** .7))); } return pts; };
  for (let k = 0; k < NS; k++) { const m = M('winding', 'copper'); ends.push(m); for (const side of [-1, 1]) wi.add(tube(coilEnd(k, side), 2.5, m, 44, false, 'centripetal', 8)); }
  anc('winding', wi, polar(37, 80 * D, X1 + 9)); anc('windingC', wi, polar(36, 85 * D, X0 - 8));
  const kom = part('comm', spin); const segs = [];
  { const ins = M('comm', 'insul'); kom.add(cylX(RK - 1.2, -143, -117, ins, 48));
    for (let k = 0; k < NS; k++) { const m = M('comm', 'copper'); segs.push(m); const a = k * TAU / NS + Math.PI / 2, h = TAU / NS / 2 - 1.5 * D;   // segment k feeds coil k at its middle (symmetrical leads)
      kom.add(extX(ringSector(RK - 4, RK, a - h, a + h, 6), -142, -120, m, .25)); kom.add(extX(ringSector(RK - 4, RK + 4, a - h, a + h, 6), -120, -116.5, m, .25));
      const am = a; kom.add(tube([polar(RK + 2.5, am, -118), polar(RK + 7, am, -117), polar(31, am, -117)], 1.6, m, 12, false, 'centripetal', 7)); } }
  anc('comm', kom, polar(RK, 60 * D, -131));

  // ---- brushes, holders, springs (stationary)
  const bg = part('brushGear'); part('brush', bg); part('holder', bg); part('spring', bg);
  const mb = M('brush', 'carbon'), mho = M('holder', 'brass'), min = M('holder', 'insul'), msp = M('spring', 'steel'), mpg = M('brush', 'copper');
  P.holder.grp.add(extX(ringSector(26, 50, 74 * D, TAU - 74 * D, 70), -150, -146, min));
  const brushes = [], springs = [];
  for (const s of [1, -1]) {
    const b = new THREE.Group(); P.brush.grp.add(b); brushes.push(b); b.userData.s = s;
    const bm = mesh(new THREE.BoxGeometry(19, 20, 9), mb); bm.position.set(-131, s * (RK + 10), 0); b.add(bm);
    b.userData.body = bm;
    const g = new THREE.Group(); P.holder.grp.add(g);   // holder: an open-front brass box
    g.add(boxAt(22.6, 15, 1.2, -131, s * 35.5, -5.6, mho), boxAt(1.2, 15, 12.4, -142, s * 35.5, 0, mho), boxAt(1.2, 15, 12.4, -120, s * 35.5, 0, mho));
    g.add(boxAt(22.6, 3, 1.2, -131, s * 29.6, 5.6, mho), boxAt(22.6, 3, 1.2, -131, s * 41.4, 5.6, mho), boxAt(6, 5, 14, -145, s * 36, 0, mho), boxAt(23.6, 1.4, 12.4, -131, s * 51, 0, mho));
    g.add(boxAt(1.2, 9, 3, -142, s * 46.5, -4, mho), boxAt(1.2, 9, 3, -120, s * 46.5, -4, mho));
    const pts = [], turns = 5; for (let i = 0; i <= turns * 14; i++) { const q = i / (turns * 14), an = q * turns * TAU; pts.push(new THREE.Vector3(-131 + 5 * Math.cos(an), q, 3.6 * Math.sin(an))); }
    const spg = new THREE.Group(); P.spring.grp.add(spg);
    springs.push({ grp: spg, pts, s, m: msp, mesh: null });
    anc(s > 0 ? 'brush' : 'brushB', b, new THREE.Vector3(-131, s * 27, 4.5)); anc(s > 0 ? 'holder' : 'holderB', g, new THREE.Vector3(-121, s * 40, 6)); anc(s > 0 ? 'spring' : 'springB', spg, new THREE.Vector3(-127, s * 46, 3));
  }
  // wear 0…1: the carbon gets shorter from the running face, the spring follows
  let lastWear = -1;
  const setWear = w => { if (Math.abs(w - lastWear) < 1e-4) return; lastWear = w;
    const L = 20 * (1 - .62 * w);
    for (const b of brushes) { const s = b.userData.s; b.userData.body.scale.y = L / 20; b.userData.body.position.y = s * (RK + L / 2); }
    for (const q of springs) { if (q.mesh) { q.grp.remove(q.mesh); q.mesh.geometry.dispose(); } const y0 = RK + L + .6, y1 = 50.2; q.mesh = tube(q.pts.map(p => new THREE.Vector3(p.x, q.s * (y0 + (y1 - y0) * p.y), p.z)), .75, q.m, 170, false, 'centripetal', 6); q.grp.add(q.mesh); } };
  setWear(0);

  // ---- bearings and end shields
  const brg = (k, x) => { const g = part(k), m = M(k, 'steel'); g.add(extX(ringSector(8.6, 11, 0, TAU - .0001, 40), x, x + 10, m, .4), extX(ringSector(15, 18, 0, TAU - .0001, 40), x, x + 10, m, .4));
    for (let i = 0; i < 9; i++) { const o = mesh(new THREE.SphereGeometry(2.9, 14, 10), m); o.position.copy(polar(13, i * TAU / 9, x + 5)); g.add(o); } anc(k, g, polar(18, 90 * D, x + 5)); };
  brg('bearR', -168); brg('bearF', -14);
  const shield = (k, kw, side) => { const g = part(k), gw = part(kw, g), m = M(k, 'cast'), mw2 = M(kw, 'cast');
    for (const [a0, a1, mm, gg] of [[WIN, TAU - WIN, m, g], [-WIN, WIN, mw2, gw]]) {
      if (side < 0) { gg.add(extX(ringSector(0.01, 55.5, a0, a1, 70), -177, -171, mm, 0), extX(ringSector(47, 57, a0, a1, 70), -172, -160, mm, 0), extX(ringSector(18.2, 24, a0, a1, 40), -171.5, -158, mm, 0)); }
      else { gg.add(extX(ringSector(12, 57, a0, a1, 70), -8, 0, mm, 0), extX(ringSector(18.2, 24, a0, a1, 40), -15, -7.5, mm, 0), extX(ringSector(48, 52.3, a0, a1, 70), -13, -7.5, mm, 0)); }
    }
    if (side < 0) { const mbt = M(k, 'bolt'); for (const a of [80, 100 + 180, 170, 190].map(v => v * D)) { const c = polar(44, a); g.add(cylX(4.4, -181, -176, mbt, 6, c.y, c.z)); } g.add(cylX(13, -180, -176.5, m, 40)); }
    anc(k, g, polar(50, 90 * D, side < 0 ? -174 : -4)); };
  shield('shieldR', 'shieldRW', -1); shield('shieldF', 'shieldFW', 1);
  // leads from the terminals to the brush holders
  const lead = part('leads', hou), ml = M('leads', 'copper');
  lead.add(tube([polar(57, 72 * D, -138), polar(50, 78 * D, -136), new THREE.Vector3(-131, 51, 5)], 1.8, ml, 16));
  lead.add(tube([polar(57, 108 * D, -138), polar(49, 125 * D, -148), polar(48, 180 * D, -152), polar(48, 235 * D, -150), new THREE.Vector3(-133, -51, -3)], 1.8, ml, 50));

  const all = Object.values(P);
  // state of a part: opacity, highlight (accent glow), heat 0…1
  const RAMP = [[0, new THREE.Color('#000000')], [.35, new THREE.Color('#3a0500')], [.7, new THREE.Color('#c42a08')], [1, new THREE.Color('#ff7a1c')]];
  const heatCol = h => { for (let i = 1; i < RAMP.length; i++) if (h <= RAMP[i][0]) return RAMP[i - 1][1].clone().lerp(RAMP[i][1], (h - RAMP[i - 1][0]) / (RAMP[i][0] - RAMP[i - 1][0])); return RAMP[3][1].clone(); };
  const set = (k, op, hi = 0, heat = 0) => { const p = P[k]; p.op = op; p.grp.visible = op > .004 || ['housing', 'rotor', 'magnets', 'brushGear'].includes(k);
    for (const m of p.mats) { m.opacity = op; m.depthWrite = op > .5; m.visible = op > .004; m.emissive.copy(COL.acc).multiplyScalar(.24 * hi); if (heat > 0) m.emissive.add(heatCol(heat)); } };
  // current in the windings: signed by position (top half +x = amber, bottom half −x = violet)
  const setCurrent = (theta, k, only = -1) => { for (let i = 0; i < NS; i++) { const a = i * TAU / NS + theta, s = Math.sin(a), on = only < 0 || i === only || i === (only + NS / 2) % NS;
      const f = Math.min(1, Math.abs(s) / .12) * k * (on ? 1 : 0); bars[i].emissive.lerp(COL.amber.clone().lerp(COL.violet, s > 0 ? 0 : 1).multiplyScalar(.95), f); if (f > 0) bars[i].color.copy(bars[i].userData.base).multiplyScalar(1 - .5 * f); else bars[i].color.copy(bars[i].userData.base); } };
  return { root, P, A, spin, set, setWear, setCurrent, bars, ends, segs, brushes, all, heatCol };
}
