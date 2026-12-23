// The 12 V DC motor: follows the customer's narration. render(t) draws one frame; everything is a function of t.
import * as THREE from 'three';
import { clamp, lerp, seg, ss, eio, eo, track } from '/core/lib.js';
import * as TL from './timeline.js';
import { makeEngine, W, H } from './engine.js';
import { buildMotor, COL, NS, boxAt, MK, polar } from './motor.js';
import { buildPump, buildCoupling, buildUnit, buildSupply, buildFields, cable, flowTube } from './unit.js';
import { initOverlay, drawOverlay, overlayTexts } from './overlay.js';
const { S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, VO, LOGO, DUR, SPEED } = TL;
const Q = new URLSearchParams(location.search), NOGL = Q.has('nogl'), V = (x, y, z) => new THREE.Vector3(x, y, z);
const E = await makeEngine(Q), { scene, camera } = E;
const FLOOR = -75; E.floor.position.y = FLOOR;

// ---------- objects
const m = buildMotor(); scene.add(m.root);
const pump = buildPump(), coup = buildCoupling(), unit = buildUnit(), sup = buildSupply(), fld = buildFields();
scene.add(pump.grp, coup.grp, unit.grp, unit.start.grp, sup.bat.grp, sup.fuse.grp, sup.kon.grp);
for (const k of ['stator', 'front', 'back', 'rotor', 'force']) m.root.add(fld[k]);
sup.fuse.grp.position.set(-290, -58, 70); sup.kon.grp.position.set(-215, -42, 70);
const RED = '#b3141d', BLK = '#26272a', TP = V(-138, 77, 25), TM = V(-138, 77, -25);
// two supplies: A = battery straight to the motor (S07, S09), B = with fuse and contactor (S12)
const cA = { p: cable([V(-288, 68, 30), V(-274, 98, 34), V(-210, 112, 34), V(-152, 104, 28), TP], RED), n: cable([V(-392, 68, 30), V(-382, 104, 6), V(-280, 128, -34), V(-158, 112, -28), TM], BLK) };
const cB = { p1: cable([V(-368, 68, 30), V(-348, 88, 50), V(-326, 30, 70), V(-309, -46, 70)], RED), p2: cable([V(-271, -46, 70), V(-256, -20, 72), V(-246, 12, 72), V(-229, 5, 70)], RED), p3: cable([V(-201, 5, 70), V(-182, 34, 66), V(-156, 96, 40), TP], RED), n: cable([V(-472, 68, 30), V(-460, 106, 6), V(-300, 138, -40), V(-158, 114, -28), TM], BLK) };
for (const c of [...Object.values(cA), ...Object.values(cB)]) scene.add(c.grp);
const rev = c => new THREE.CatmullRomCurve3([...c.points].reverse(), false, 'centripetal');
const FT = (c, col) => { const f = flowTube(c, 5.7, col, { pitch: 26, base: .12, n: 90, rs: 10 }); scene.add(f); return f; };
const fA = { p: FT(cA.p.curve, COL.amber), n: FT(rev(cA.n.curve), COL.violet) }, fB = { p1: FT(cB.p1.curve, COL.amber), p2: FT(cB.p2.curve, COL.amber), p3: FT(cB.p3.curve, COL.amber), n: FT(rev(cB.n.curve), COL.violet) };
// current inside the motor: terminal → lead → brush → commutator, and back out below
const inP = flowTube([polar(66, 72 * Math.PI / 180, -138), polar(50, 78 * Math.PI / 180, -136), V(-131, 48, 6), V(-131, 34, 6), V(-131, 21, 6)], 2.3, COL.amber, { pitch: 9, depthTest: false, base: .5 });
const inN = flowTube([V(-131, -21, 6), V(-131, -34, 6), V(-131, -50, 6), polar(49, 235 * Math.PI / 180, -150), polar(48, 180 * Math.PI / 180, -152), polar(49, 125 * Math.PI / 180, -148), polar(66, 108 * Math.PI / 180, -138)], 2.3, COL.violet, { pitch: 9, base: .5 });
const brP = flowTube([V(-131, 92, 2), V(-131, 60, 2), V(-131, 40, 5), V(-131, 21, 5)], 1.5, COL.amber, { pitch: 10, depthTest: false, base: .5 }), brN = flowTube([V(-131, -21, 5), V(-131, -40, 5), V(-131, -60, 2), V(-131, -92, 2)], 1.5, COL.violet, { pitch: 10, depthTest: false, base: .5 });
m.root.add(inP, inN, brP, brN);
// the spanner that shorts the battery posts
const wr = new THREE.Group(); { const st = MK.steel(); st.transparent = true; wr.userData.m = st; wr.add(boxAt(112, 4, 11, 0, 0, 0, st)); for (const s of [1, -1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(11, 5, 10, 28, 5), st); h.rotation.x = Math.PI / 2; h.rotation.z = s > 0 ? .65 : .65 + Math.PI; h.position.x = s * 58; wr.add(h); } scene.add(wr); }
const flash = new THREE.PointLight('#cfe2ff', 0, 700, 1.4); scene.add(flash);
const spk = [...Array(26)].map((_, i) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(3), transparent: true })); scene.add(o); return o; });
const rnd = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
function sparks(on, t, at, scale) { const f = Math.floor(t * 24), burst = on > .01; spk.forEach((o, i) => { o.visible = burst; if (!burst) return; const life = .35 + .3 * rnd(i), ph = (t + rnd(i, 3) * 2) % life / life, c = Math.floor((t + rnd(i, 3) * 2) / life), a = rnd(i, c) * 6.283, v = (18 + 34 * rnd(i, c + 7)) * scale; o.position.set(at.x + (rnd(i, c + 2) - .5) * 10 * scale, at.y + Math.sin(a) * v * ph - 30 * scale * ph * ph, at.z + Math.cos(a) * v * ph); o.scale.setScalar(.75 * scale * (1 - ph)); o.material.opacity = on * (1 - ph) * (rnd(f, i) > .25 ? 1 : 0); }); }

// ---------- time helpers
const on = (t, w, a = .5, b = .5) => ss(seg(t, w[0], w[0] + a)) * (1 - ss(seg(t, w[1] - b, w[1])));
const up = (t, a, d = .6) => ss(seg(t, a, a + d));
const mv = (t, a, d) => eio(seg(t, a, a + d));
const DT = 1 / 240, TURN = new Float64Array(Math.ceil(DUR / DT) + 2);
{ const sp = t => { let i = 0; while (i < SPEED.length - 2 && SPEED[i + 1][0] <= t) i++; const [a, va] = SPEED[i], [b, vb] = SPEED[i + 1]; return lerp(va, vb, clamp((t - a) / Math.max(1e-6, b - a))); };
  for (let i = 1; i < SPEED.length; i++) if (SPEED[i][0] < SPEED[i - 1][0]) throw new Error('SPEED keys out of order at ' + i + ' ' + SPEED[i][0]);
  for (let i = 1; i < TURN.length; i++) TURN[i] = TURN[i - 1] + sp((i - .5) * DT) * DT * Math.PI * 2; }
const turns = t => { const x = clamp(t, 0, DUR) / DT, i = Math.floor(x); return lerp(TURN[i], TURN[Math.min(i + 1, TURN.length - 1)], x - i); };
window.SPD = t => (turns(t + .05) - turns(t - .05)) / .1 / 6.2832;
// S06, last sentence: no switching → the rotor swings into its rest position and stays there
const stuckA = t => { const u = t - S6.stuck; if (u < 0) return 0; const k = clamp(u / 9); return (Math.PI / 2) * (1 - Math.exp(-u * .75) * Math.cos(u * 3.1)); };
const theta = t => turns(t) + (t > S6.stuck && t < S7.close + 1.2 ? stuckA(t) : t >= S7.close + 1.2 ? Math.PI / 2 : 0);

// ---------- explosion (S02): offsets along the axis
const EX = { shieldR: -205, bearR: -165, brushGear: -112, rotor: -40, magnets: 122, housing: 268, bearF: 322, shieldF: 352 };
const ORDER = ['shieldR', 'bearR', 'brushGear', 'shieldF', 'bearF', 'housing', 'magnets', 'rotor'];
const ex = (t, k) => { const i = ORDER.indexOf(k); return mv(t, S2.ex + i * .16, 1.8) * (1 - mv(t, S2.back + (7 - i) * .1, 1.5)); };

// ---------- camera: [t, az°, el°, dist, target, shift x px, shift y px]; az 0 looks at the open window, + = shaft end
const MC = [-76, 0, 0];
const CAM = [
  [0, 34, 17, 1500, [100, 10, 0], 0, 0], [S1.pump[0], 28, 18, 1220, [100, 10, 0], 60, 0], [S1.motor, 12, 18, 1150, [70, 6, 0], 60, 0],
  [S1.apart + 2.6, -14, 17, 1330, [0, 10, 0], 0, 0], [S1.q, -12, 16, 1260, [0, 10, 0], 0, 0], [S1.q + 3, -30, 16, 620, [-90, 0, 0], 0, 0],
  [VO.S02 + .2, -30, 16, 560, MC, 0, 0], [S2.ex + 2.6, -24, 15, 1130, [15, -4, 0], 0, 0], [S2.back, -16, 14, 1120, [15, -4, 0], 0, 0], [S2.back + 2.6, -30, 15, 540, MC, 120, 0],
  [VO.S03 + 1.5, -44, 15, 520, [-70, 6, 0], 40, 0], [S3.field, -50, 13, 500, [-66, 6, 0], 40, 0], [S3.fw[0], -46, 13, 490, [-66, 6, 0], 40, 0], [S3.rot, -52, 13, 490, [-66, 6, 0], 40, 0], [VO.S04 - 1, -48, 13, 500, [-66, 6, 0], 40, 0],
  [VO.S04 + 1.6, -22, 15, 480, [-60, 4, 0], 60, 0], [S4.partsEnd, -14, 14, 470, [-60, 4, 0], 60, 0], [S4.rf[0], 48, 13, 480, [-40, 4, 0], 90, 0], [S4.inn + 1.6, 62, 11, 470, [-26, 4, 0], 90, 0], [S4.out - .3, 66, 10, 460, [-26, 4, 0], 90, 0],
  [S4.shaftL[0] + 1.2, 30, 14, 700, [10, 6, 0], 40, 0], [VO.S05 - .9, 26, 14, 690, [10, 6, 0], 40, 0],
  [VO.S05 + 1.4, -24, 13, 310, [-122, 10, 0], 60, 0], [S5.carbon[0], -20, 12, 285, [-126, 16, 0], 80, 0], [S5.holder[0], -14, 10, 240, [-128, 30, 0], 80, 0], [S5.contact[0], -20, 8, 215, [-128, 32, 0], 80, 0], [S5.wear0, -16, 8, 205, [-128, 34, 0], 80, 0], [S5.badL[0], -12, 9, 210, [-128, 34, 0], 80, 0], [VO.S06 - .8, -14, 10, 240, [-126, 20, 0], 80, 0],
  [VO.S06 + 1.4, -30, 13, 300, [-122, 6, 0], 20, 0], [S6.seg[0], -34, 14, 270, [-126, 6, 0], 20, 0], [S6.coil[0] + .5, -26, 14, 430, [-86, 6, 0], 110, 0], [S6.touch[0], -32, 13, 310, [-112, 8, 0], 90, 0], [S6.dir[0], 34, 14, 450, [-60, 5, 0], 130, 0], [S6.kom[0], 56, 12, 460, [-36, 5, 0], 130, 0], [S6.stuck, 62, 11, 455, [-30, 5, 0], 130, 0], [VO.S07 - 1.2, 60, 12, 460, [-34, 5, 0], 130, 0],
  [VO.S07 + 1.8, 2, 12, 900, [-180, 30, 0], 0, 0], [S7.on + .3, 2, 12, 900, [-180, 30, 0], 0, 0], [S7.inL[0] + 1, -6, 11, 600, [-92, 10, 0], 180, 0], [S7.rf, 14, 11, 540, [-84, 6, 0], 130, 0], [S7.force, 40, 11, 500, [-70, 5, 0], 120, 0], [S7.sw[0], 30, 11, 510, [-76, 5, 0], 120, 0], [S7.en[0], 4, 12, 900, [-150, 30, 0], 0, 0], [VO.S08 - .8, 0, 12, 900, [-150, 30, 0], 0, 0],
  [VO.S08 + 2.2, 58, 12, 680, [-60, 8, 0], 440, 0], [S8.circle[0], 56, 12, 670, [-60, 8, 0], 440, 0], [S8.out, 48, 13, 680, [-60, 8, 0], 440, 0],
  [VO.S09 + 1.6, -22, 15, 1080, [-170, 24, 0], -330, 0], [S9.loss, -14, 14, 1040, [-170, 24, 0], -330, 0], [S9.loss + 3, -8, 13, 560, [-76, 0, 0], -380, 0], [S9.out, 2, 13, 550, [-76, 0, 0], -380, 0],
  [VO.S10 + 1.4, 36, 15, 820, [-20, 8, 0], -20, 0], [S10.dock, 32, 15, 820, [-20, 8, 0], -20, 0], [S10.p, 24, 14, 990, [6, 14, 0], 80, 0], [S10.out, 18, 14, 980, [6, 14, 0], 80, 0],
  [VO.S11 + 1.6, -20, 14, 580, [-76, 6, 0], 60, 0], [S11.curve, -14, 13, 600, MC, -340, 0], [S11.over, -20, 13, 610, MC, -350, 0], [S11.out, -26, 13, 600, MC, -350, 0],
  [VO.S12 + 1.8, -14, 19, 1080, [-250, 44, 0], 0, 0], [S12.short, -20, 21, 860, [-310, 56, 0], 40, 0], [S12.fix - .4, -22, 20, 830, [-315, 56, 0], 40, 0], [S12.fix + 1.8, -8, 16, 980, [-260, 40, 0], 0, 0], [S12.cut - .6, -12, 17, 980, [-260, 44, 0], 0, 0], [VO.S13 - 1.2, -14, 17, 1000, [-255, 44, 0], 0, 0],
  [VO.S13 + 1.2, 10, 14, 1130, [-90, 34, 0], 0, 0], [S13.dep, 6, 13, 1080, [-104, 36, 0], 0, 0], [S13.out, 2, 13, 1080, [-104, 36, 0], 0, 0],
  [VO.S14 + 1.4, -20, 13, 560, [-76, 6, 0], 100, 0], [S14.partsEnd, -14, 13, 580, [-76, 6, 0], 100, 0], [S14.join, -8, 13, 700, [-40, 6, 0], 100, 0], [S14.unit + 1.8, 24, 17, 1180, [100, 10, 0], 40, 0], [LOGO, 31, 17, 1330, [100, 10, 0], 0, 0], [DUR, 36, 17, 1420, [100, 10, 0], 0, 0],
];
for (let i = 1; i < CAM.length; i++) if (CAM[i][0] <= CAM[i - 1][0]) throw new Error(`CAM keys out of order at ${i}: ${CAM[i - 1][0]} → ${CAM[i][0]}`);
const camAt = track(CAM.map(([t, az, el, d, tg, sx, sy]) => [t, [az, el, Math.log(d), ...tg, sx, sy]]));
const T3 = V(0, 0, 0);
function setCamera(t) {
  const [az, el, ld, tx, ty, tz, sx, sy] = camAt(t), a = az * Math.PI / 180, e = el * Math.PI / 180, d = Math.exp(ld);
  T3.set(tx, ty, tz); camera.position.set(tx + d * Math.cos(e) * Math.sin(a), ty + d * Math.sin(e), tz + d * Math.cos(e) * Math.cos(a)); camera.lookAt(T3);
  camera.setViewOffset(W, H, sx, sy, W, H); camera.updateProjectionMatrix();
  E.rig(camera.position, T3, clamp(d * .45, 130, 520));
}

// ---------- events for the mixer
const EV = []; const ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(3), type, ...o });
for (const k of TL.TAKES) ev(VO[k], 'vo', { id: k });
ev(.1, 'rise'); ev(S1.apart, 'launch', { pan: -.3 }); ev(S1.q + .2, 'dive'); ORDER.forEach((k, i) => { ev(S2.ex + i * .16, 'launch', { pan: clamp(EX[k] / 300, -1, 1) }); ev(S2.back + (7 - i) * .1 + 1.45, 'seat', { pan: 0 }); });
for (const i of S2.items) ev(i.t, 'label');
for (const [a, k] of [[S3.field, 'field'], [S4.rf[0], 'field'], [S4.sf[0], 'field'], [S7.rf, 'field'], [S7.sf, 'field'], [S14.field, 'field']]) ev(a, k);
for (const a of [S4.cur, S5.flow, S7.on, VO.S09 + .5]) ev(a, 'current');
ev(S4.slide, 'launch', { pan: .3 }); ev(S4.inn, 'launch', { pan: -.2 }); ev(S4.pump + 1.4, 'seat', { pan: .3 }); ev(S5.press[0], 'springs'); ev(S5.bad, 'spark', { d: S5.stop - S5.bad + .6 }); ev(S6.flip, 'switch'); ev(S6.stuck, 'stall');
ev(S7.bat, 'weight'); ev(S7.on - .5, 'clack'); ev(S7.force, 'thrust'); ev(S8.morph, 'morph'); ev(S9.f1, 'write'); ev(S9.f2, 'write'); ev(S9.c1, 'write'); ev(S9.c2, 'chime');
ev(S10.dock + 1.8, 'seat', { pan: .3 }); ev(S10.p, 'press', { d: 6 }); ev(S11.over, 'warn'); ev(S12.short, 'short'); ev(S12.short, 'spark', { d: S12.fix - S12.short }); ev(S12.cut, 'clack'); ev(S13.join + 2.2, 'seat', { pan: .2 }); ev(S13.e3, 'flow', { d: 3 }); ev(S14.unit + 1.2, 'seat', { pan: .3 }); ev(LOGO, 'card');
for (const w of [S1.pump[0], S1.motor, S1.shaft[0], S3.still[0], S3.fieldL[0], S3.pm[0], S3.fw[0], S3.noTurn[0], S4.turn[0], S4.core, S4.wind, S4.shaft, S4.shaftL[0], S5.brush[0], S5.carbon[0], S5.holder[0], S5.spring[0], S5.wearL[0], S5.badL[0], S6.comm[0], S6.seg[0], S6.coil[0], S6.touch[0], S6.kom[0], S7.inL[0], S7.comL[0], S7.winL[0], S8.M, S8.dc[0], S8.v12[0], S9.lp[0], S9.lu[0], S9.li[0], S10.k.p, S10.k.m, S10.k.i, S10.k.n, S11.s2, S11.s3, S12.cab[0], S12.kon[0], S12.fuse[0], S13.e1, S13.e2, S13.e3, S13.d1, S13.d2, S13.d3, S13.d4, S14.br, S14.ko, S14.n, S14.i, S14.w]) ev(w, 'label');
// motor sound: speed curve for the mixer, 5 values per second; closed = heard from outside
EV.push({ t: 0, type: 'speed', dt: .2, v: [...Array(Math.ceil(DUR * 5))].map((_, i) => +window.SPD(i * .2).toFixed(3)) });
EV.sort((a, b) => a.t - b.t); window.EV = EV; window.DUR = DUR;

// ---------- frame
const A = { ...m.A }; for (const [n2, o] of [['pump', pump], ['coup', coup], ['unit', unit], ['bat', sup.bat], ['fuse', sup.fuse], ['kon', sup.kon]]) for (const [k, v] of Object.entries(o.A)) A[n2 + '_' + k] = v;
await initOverlay();
export function heatAt(t) {   // motor temperature 0…1 in S11 (shape only), shared with the curve in the overlay
  if (t < S11.heat0 || t > VO.S12) return 0;
  const warm = .72 * ss(seg(t, S11.heat0, S11.curve - .5)), cool = 1 - ss(seg(t, S11.curve + .2, S11.s2)), over = ss(seg(t, S11.over, S11.overL + 1.2));
  const wave = .3 * ss(seg(t, S11.s3, S11.s3 + 1)) * (.5 + .5 * Math.sin((t - S11.s3) * 1.6)) * (1 - over);
  return Math.max(warm * cool, wave, over) * (1 - ss(seg(t, VO.S12 - .7, VO.S12)));
}
window.render = t => {
  const inS = k => t >= VO[k] - .6; const S = [...TL.TAKES].reverse().find(k => inS(k)) || 'S01';
  // ---- which parts are there
  const s3 = up(t, S3.still[0] - 1.2, 1.2) * (1 - up(t, S4.slide, .9)), s34 = up(t, S4.slide, .9);
  const inn = mv(t, S4.inn, 1.5) * (1 - up(t, S4.out + .2, .9)), slideOut = s34 * (1 - inn);
  const wOpen = clamp(up(t, S1.open, 1.2) * (1 - up(t, S2.ex + 0, .5)) + up(t, S2.back + 1.5, .8) * (1 - up(t, S4.out + .2, .8)) + up(t, S5.brush[0] - 1.5, .3) * (1 - up(t, S7.close + 8e9, 1)) * (t < VO.S08 - .8 ? 1 : 1 - up(t, VO.S08 - .8, 1))
    + up(t, S9.loss, 1.2) * (1 - up(t, VO.S10 - .8, 1)) + up(t, VO.S11 - .4, 1.4) * (1 - up(t, VO.S12 - .8, 1)) + up(t, VO.S14 - .6, 1.4) * (1 - up(t, S14.join, 1.2)));
  const win = 1 - wOpen;
  const rotorOnly = clamp(up(t, VO.S05 - .9, 1) * (1 - up(t, S7.close, 1.3)));                      // S05–S06: housing away
  const statorIn6 = up(t, S6.flip, 1.2) * (1 - up(t, S7.close + 1.3, .3));                          // S06: magnets come back for the forces
  let hou = 1, mag = 1, magW = 1, rot = 1, brg = 1, shl = 1, fw = 0, gear = 1;
  hou = Math.min(1 - s34 * (1 - inn) * (1 - up(t, S4.out + .3, 1)), 1 - rotorOnly); mag = Math.min(hou, 1); mag = Math.max(mag, statorIn6);
  rot = Math.max(1 - s3, 0); brg = shl = gear = Math.min(rot, 1 - up(t, S3.still[0] - 1.2, 1.2) * (1 - up(t, S4.out + .3, 1)), 1);
  shl *= 1 - rotorOnly; const bearK = Math.max(brg * (1 - .0 * rotorOnly), 0); gear = Math.max(gear, up(t, VO.S05 - .9, 1));
  rot = Math.max(rot, .28 * on(t, [S3.rot, S4.slide + 1], .8, .3));
  const fieldK = on(t, S3.fw, .8, .8); fw = fieldK; mag *= 1 - fieldK; magW = win * (1 - fieldK) * Math.min(1, hou);
  // ---- highlights
  const h = {}; const hl = (k, w, a = .35, b = .35) => { h[k] = Math.max(h[k] || 0, on(t, w, a, b)); };
  hl('housing', [S1.motor, S1.motorEnd]); hl('window', [S1.motor, S1.motorEnd]); hl('shaft', S1.shaft); hl('shaft', [S4.shaft, S4.partsEnd]); hl('core', [S4.core, S4.wind + .4]); hl('winding', [S4.wind, S4.shaft + .4]); hl('shaft', S4.shaftL);
  { const map = { housing: ['housing', 'window'], stator: ['magnets', 'magnetsWin'], rotor: ['core', 'shaft'], winding: ['winding'], comm: ['comm'], brush: ['brush'], holder: ['holder', 'spring'], bearing: ['bearR', 'bearF'], shaft: ['shaft'], term: ['terminals'] }; S2.items.forEach((it, i) => { const e = S2.items[i + 1]?.t ?? it.t + 1.6; for (const k of map[it.id]) hl(k, [it.t, Math.min(e + .2, it.t + 2)]); }); }
  hl('brush', S5.brush); hl('brush', S5.carbon); hl('holder', [S5.holder[0], S5.spring[0] + .3]); hl('spring', S5.spring); hl('comm', S6.comm); hl('winding', S6.coil); hl('brush', [S14.br, S14.br + 2]); hl('comm', [S14.ko, S14.ko + 2]);
  const ht = heatAt(t), hs = .22 * on(t, [S9.heat, S9.out], 1.2, .8), HT = Math.max(ht, hs);
  const st = (k, op, heat = 0) => m.set(k, op, h[k] || 0, heat);
  const bodyOp = hou;
  st('housing', bodyOp, .45 * HT); st('window', bodyOp * win, .45 * HT); st('terminals', bodyOp); st('leads', bodyOp);
  st('magnets', mag, .4 * HT); st('magnetsWin', magW * (mag > 0 ? 1 : 0), .4 * HT); st('field', fw);
  st('shaft', rot, .3 * HT); const gho = 1 - .9 * Math.max(on(t, [S5.carbon[0] - .6, S6.coil[0]], 1, 1), 0); st('core', rot * gho, .72 * HT); st('winding', rot * gho, HT); st('comm', rot, .6 * HT);
  st('brush', gear * rot, .4 * HT); st('holder', gear * rot, .2 * HT); st('spring', gear * rot, 0); st('bearR', bearK * rot * (1 - rotorOnly * .0)); st('bearF', bearK * rot * (1 - rotorOnly)); st('shieldR', shl); st('shieldRW', shl * win); 
  const frontOff = Math.max(on(t, [S4.rf[0] - 1, S4.out + .6], 1, 1), on(t, [S7.rf - 1.2, S7.fieldsOut + .8], 1.2, 1), on(t, [S6.flip - .5, S7.close + 1], 1, 1));
  st('shieldF', shl * (1 - frontOff)); st('shieldFW', shl * win * (1 - frontOff)); if (frontOff > .01) st('bearF', bearK * rot * (1 - rotorOnly) * (1 - frontOff));
  // the segment under the top brush lights up; in S06 every second segment lifts out of the crowd first
  const th = theta(t); m.spin.rotation.x = -th;
  const kt = on(t, S6.touch, .4, 1.2) + .7 * on(t, S6.seg, .5, .5) + .6 * on(t, S5.contact, .5, .5);
  if (kt > .01) m.segs.forEach((q, i) => { let a = ((i * Math.PI * 2 / NS + th) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; const under = Math.max(0, 1 - Math.abs(a) / .3), under2 = Math.max(0, 1 - Math.abs(Math.abs(a) - Math.PI) / .3);
    const sw = on(t, S6.seg, .5, .5) * (i % 2 ? .0 : .5); const k1 = on(t, S6.touch, .4, 1.2) + .6 * on(t, S5.contact, .5, .5); q.emissive.add(COL.amber.clone().multiplyScalar(.8 * under * k1)).add(COL.violet.clone().multiplyScalar(.8 * under2 * k1)).add(COL.acc.clone().multiplyScalar(sw)); });
  // ---- current in the windings
  const cur4 = on(t, [S4.cur, S4.out + .3], .8, .6), cur5 = up(t, S5.flow, 1) * (t < VO.S06 - .8 ? 1 : 1 - up(t, VO.S06 - .8, .5)) * (t > VO.S05 - 1 ? 1 : 0) * (1 - .9 * up(t, S5.stop, 1)) * (t > S5.bad ? (rnd(Math.floor(t * 12)) > .35 ? 1 : .35) : 1);
  const cur6a = on(t, [S6.flip, S6.kom[0] + .4], .6, .6), cur6 = on(t, [S6.kom[0], S7.close + .6], .6, .5), cur7 = on(t, [S7.on + 1.2, VO.S08 - .6], .8, .6), cur9 = on(t, [S9.loss + .3, S9.out], .8, .5) * .8, cur14 = on(t, [VO.S14 + .4, S14.join + .6], .8, .6);
  const thC = t > S6.stuck && t < S7.close + 1.2 ? turns(S6.stuck) : th;     // without switching the pattern turns with the rotor
  if (cur6a > .01 && cur6 < .99) m.setCurrent(thC, cur6a, 4);
  const cu = clamp(cur4 + cur5 * .9 + cur6 + cur7 + cur9 + cur14); if (cu > .01) m.setCurrent(thC, cu); else if (cur6a < .01) m.setCurrent(0, 0);
  if (cur6a > .01 && cur6 < .5) { const a = 4 * Math.PI * 2 / NS + th, s = Math.sin(a); m.ends[4].emissive.lerp(s > 0 ? COL.amber : COL.violet, .8 * cur6a); }
  // ---- explode / slide
  for (const k of Object.keys(EX)) m.P[k].grp.position.x = EX[k] * ex(t, k);
  m.P.rotor.grp.position.x += 26 * slideOut * (t > S4.slide && t < S4.inn + 2 ? (1 - inn) : 0) + 150 * (1 - s34) * 0 - 120 * Math.sin(Math.PI * seg(t, S4.slide, S4.slide + 1.6)) * 0;
  m.setWear(ss(seg(t, S5.wear0, S5.wear1 + .8)) * (t < VO.S06 - .2 ? 1 : 0) * (1 - mv(t, VO.S06 - .9, .7)));
  const chat = t > S5.bad && t < VO.S06 - .8 ? 1 : 0; m.brushes.forEach((b, i) => { b.position.y = b.userData.s * chat * .7 * (rnd(Math.floor(t * 24), i) > .5 ? 1 : 0); });
  // ---- motor position; unit, pump, coupling
  const uIn = up(t, S14.unit, 1.6), uK = clamp((1 - up(t, S1.q + .3, 1.6)) + uIn), apart = mv(t, S1.apart, 2.6) * (1 - up(t, S1.q + 6, .1));
  const mx = -140 * apart * (t < S2.ex ? 1 - mv(t, S1.q + .6, 2.4) : 0); m.root.position.x = mx;
  const gl = Math.max(up(t, S1.glass, 1.2) * (t < VO.S03 ? 1 : 0), 1 - up(t, S14.unit + 2.2, 1.2) * 0), gh = t < VO.S03 ? 1 - .55 * mv(t, S1.apart + .3, 1.5) : 1;
  unit.pose(uK * gh, gl); unit.start.set(uK * (1 - mv(t, S1.apart - .1, .7) * (t < VO.S03 ? 1 : 0)));
  const p4 = on(t, [S4.pump, VO.S05 - .4], .8, .6), p10 = up(t, S10.dock, .7) * (1 - up(t, S10.out, .6)), p13 = up(t, VO.S13 - .5, .8) * (1 - up(t, VO.S14 - .9, .8)), p14 = up(t, S14.join, 1);
  const pU = t < VO.S03 ? uK : 0, pk = clamp(pU + p4 + p10 + p13 + p14);
  const px = pU > 0 ? 56 : p14 > 0 ? lerp(62 + 130 * (1 - mv(t, S14.join, 1.6)), 56, uIn) : 62 + 130 * (p13 > 0 ? 1 - mv(t, S13.join, 1.8) : p10 > 0 ? 1 - mv(t, S10.dock, 1.8) : 1 - mv(t, S4.pump, 1.4));
  pump.grp.position.x = px; const ph = on(t, S1.pump, .5, .5) + on(t, S1.shaft, .5, .4) * .6; pump.pose(pk, 1 - .0 * ph, ph);
  const drive = t < VO.S03 || t > S4.pump ? th : 0; pump.gears(drive);
  const p13x = p13 > 0 ? 60 * (1 - mv(t, S13.join, 1.4)) : 0, cx = pU > 0 ? 0 : 1; coup.set(clamp((p4 + p10 + p13 + p14 * (1 - uIn)) * cx)); coup.grp.position.set(19 + (p13 > 0 ? p13x : (px - 62) * .5), 0, 0); coup.grp.rotation.x = -th;
  const oil = clamp(on(t, [S10.dock + 2.2, S10.out], .8, .5) + (t > S13.e3 ? on(t, [S13.e3, VO.S14 - .8], .8, .6) : 0) + up(t, S14.unit + 1.5, 1)), of = Math.max(seg(t, S13.e3, S13.e3 + 1.4), t < VO.S12 ? seg(t, S10.dock + 2.2, S10.dock + 3.6) : 0, t > S14.unit ? 1 : 0);
  pump.oilIn.userData.set(oil * pk * .95, th * 9, clamp(of * 2)); pump.oilOut.userData.set(oil * pk * .95, th * 9, clamp(of * 2 - 1));
  // ---- supply
  const supA = clamp(on(t, [S7.bat, VO.S08 - .5], .9, .7) * (1 - on(t, [S7.inL[0] - 1.1, S7.en[0] + .3], .9, 1)) + on(t, [VO.S09 - .4, S9.loss + 1], .9, .8)), supB = on(t, [VO.S12 - .6, VO.S13 - .4], 1, .8), s13 = on(t, [VO.S13 - .4, VO.S14 - .7], .8, .5);
  const bx = supB > 0 ? -420 : -340; sup.bat.grp.position.set(bx, -13, 10); sup.bat.set(Math.max(supA, supB, s13));
  for (const c of [cA.p, cA.n]) c.set(Math.max(supA * up(t, t < VO.S08 ? S7.bat + .7 : VO.S09 - .4, .8), s13)); for (const k of ['p1', 'p2', 'p3']) cB[k].set(supB); cB.n.set(supB);
  const cut = mv(t, S12.cut, 1); cB.n.grp.position.set(-10 * cut, 0, 0); cB.n.grp.rotation.z = 0; if (cB.n.lastCut !== cut) { cB.n.lastCut = cut; cB.n.grp.children.forEach((o, i) => { }); }
  cB.n.grp.position.y = 0; cutCable(cut);
  sup.fuse.set(supB, on(t, [S12.fuse[0], S12.cut], .4, .4)); sup.kon.set(supB, on(t, [S12.kon[0], S12.fuse[0] + .3], .4, .4)); const kc = 1 - up(t, S12.cut - .4, .25); sup.bridge.position.y = lerp(52, 46.5, supB > 0 ? kc : 0);
  const hc = on(t, [S12.cab[0], S12.kon[0] + .3], .4, .4); for (const c of [cB.p1, cB.p2, cB.p3]) c.mat.emissive.copy(COL.acc).multiplyScalar(.45 * hc); cB.n.mat.emissive.copy(COL.acc).multiplyScalar(.45 * hc);
  const flA = clamp(on(t, [S7.on, VO.S08 - .5], .3, .5) * (1 - on(t, [S7.inL[0] - 1.1, S7.en[0] + .3], .9, 1)) + on(t, [VO.S09 + .5, S9.loss + .9], .8, .7) + (t > S13.e1 ? on(t, [S13.e1, VO.S14 - .8], .6, .5) : 0)), fillA = t < VO.S08 ? seg(t, S7.on, S7.on + 1.1) : t < VO.S10 ? 1 : seg(t, S13.e1, S13.e1 + 1.1);
  fA.p.userData.set(flA, t * 60, eio(fillA)); fA.n.userData.set(flA * up(t, t < VO.S08 ? S7.on + 1.8 : t < VO.S10 ? 0 : S13.e1 + 1, .5), t * 60);
  const flB = on(t, [VO.S12 + .6, S12.short], .6, .15) + on(t, [S12.fix + .8, S12.cut], .8, .15); for (const f of Object.values(fB)) f.userData.set(flB, t * 60);
  inP.userData.set(on(t, [S7.on + 1, VO.S08 - .9], .3, .5), t * 34, eio(seg(t, S7.on + 1, S7.on + 1.7))); inN.userData.set(on(t, [S7.on + 2, VO.S08 - .9], .3, .5) * wOpen, t * 34);
  const c5 = on(t, [S5.flow, VO.S06 - .8], .4, .4) * (t > S5.bad ? cur5 : 1), c6 = on(t, [S6.touch[0], S6.kom[0]], .6, .6); brP.userData.set(Math.max(c5, c6), t * 30, t < S5.flow + 2 ? eio(seg(t, S5.flow, S5.flow + 1.2)) : 1); brN.userData.set(Math.max(c5 * up(t, S5.flow + 1.4, .5), c6), t * 30);
  // ---- fields and forces
  const f3 = on(t, [S3.field, S4.slide + .2], .8, .6), f4s = on(t, S4.sf, .8, .6), f4r = on(t, S4.rf, .8, .7), f6 = on(t, [S6.tq[0], S7.close], .8, .6), f7s = on(t, [S7.sf, S7.fieldsOut + .6], .8, .7), f7r = on(t, [S7.rf, S7.force + .4], .8, .7), f14 = on(t, [S14.field, S14.partsEnd + .4], .8, .7);
  const ph2 = t * 9; fld.stator.userData.set(f3, ph2, eio(seg(t, S3.field, S3.field + 1.3))); fld.back.userData.set(f3 * .9 * up(t, S3.field + 1, .8), ph2);
  fld.front.userData.set(clamp(f4s + f6 * .75 + f7s + f14 * .8), ph2, 1); fld.rotor.userData.set(clamp(f4r + f7r), ph2);
  const fo = clamp(on(t, S4.force, .5, .5) + on(t, [S6.tq[0] + .4, S6.stuck + .1], .5, .4) + on(t, [S7.force, S7.fieldsOut + .4], .5, .5)); const fk = t < VO.S05 ? up(t, S4.force[0], .7) : 1; fld.force.userData.set(fo, fk);
  // ---- short circuit, sparks
  const sh = t > S12.short - .5 && t < S12.fix + .8 ? 1 : 0; wr.visible = !!sh; const wa = seg(t, S12.short - .45, S12.short); wr.position.set(-420, 81 + 60 * (1 - eo(wa)) + 90 * eio(seg(t, S12.fix, S12.fix + .7)), 30); wr.userData.m.opacity = wa * (1 - up(t, S12.fix, .6)); wr.userData.m.emissive.copy(m.heatCol(ss(seg(t, S12.short, S12.heat + 1.5))));
  const fl = Math.exp(-Math.max(0, t - S12.short) * 5) * (t >= S12.short ? 1 : 0), arc = t > S12.short && t < S12.fix ? (rnd(Math.floor(t * 24)) > .55 ? 1 : .15) : 0; flash.position.set(-368, 100, 45); flash.intensity = 26000 * (fl + .16 * arc);
  const s5 = t > S5.bad && t < S5.stop + .8 ? 1 - seg(t, S5.stop, S5.stop + .8) : 0;
  if (s5) sparks(s5, t, V(-131, 21, 4), .28); else sparks(sh * (t > S12.short ? 1 - seg(t, S12.fix - .2, S12.fix) : 0), t, V(-368, 82, 34), 1.5);
  // ----
  E.post.fade.value = up(t, 0, 1.0); E.post.dim.value = 1 - .93 * up(t, LOGO - .3, 1.2);
  setCamera(t); scene.updateMatrixWorld(true);
  if (!NOGL) E.shoot();
  drawOverlay(t, camera, { A, W, H, th, S, spd: window.SPD(t), heat: heatAt, wear: 0, front: motorFront });
};
// the front shield's outline on screen, for the symbol
const motorFront = () => [...Array(64)].map((_, i) => { const v = polar(57, -Math.PI / 2 + i / 64 * Math.PI * 2, 0).applyMatrix4(m.root.matrixWorld).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; });
// disconnecting: the end of the minus cable lifts off the battery post
let cutLast = -1; function cutCable(k) { if (k === cutLast) return; cutLast = k; const c = cB.n, P0 = c.curve.points.map(p => p.clone()); P0[0].y += 46 * k; P0[0].x -= 16 * k; P0[1].y += 26 * k; P0[1].x -= 6 * k;
  const cv = new THREE.CatmullRomCurve3(P0, false, 'centripetal'), tb = c.grp.children[0]; tb.geometry.dispose(); tb.geometry = new THREE.TubeGeometry(cv, 80, 5, 12); c.grp.children[1].position.copy(P0[0]); }
window.TEXTS = () => overlayTexts();
await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;
