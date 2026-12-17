// Marks layer: anchored labels, step headings, flow arrows, counter, summary. Every number on screen is in FACTS.md.
import * as THREE from 'three';
import { seg, ss, eo } from '/core/lib.js';
import * as TL from './timeline.js';

const { T, LBL, SIZES } = TL;
const cv = document.getElementById('ov'), g = cv.getContext('2d');
const SANS = '"Inter", sans-serif', MONO = '"JBMono", monospace';
const INK = '#f1efe9', DIM = 'rgba(241,239,233,.62)', ACC = '#4aa3ff', LINE = 'rgba(241,239,233,.75)';
const LO = '#8fd0ff', HI = '#3d7cf0';
const RA = 20 / 12 + 10, BORE = 11.9;   // = main.js (tip radius, bore radius)
const de = s => s.replace(/(\d)\.(\d)/g, '$1,$2');

let texts = [];
export async function initOverlay() {}
export const overlayTexts = () => texts;

const v3 = new THREE.Vector3();
let CAM, Wd, Hd;
const proj = v => { v3.copy(v).project(CAM); return [(v3.x + 1) / 2 * Wd, (1 - v3.y) / 2 * Hd, v3.z]; };
const wp = o => { const v = new THREE.Vector3(); o.getWorldPosition(v); return v; };
const fade = (t, a, d = .3) => ss(seg(t, a, a + d));

function label(t, o) {
  const { t0, t1, a, lx, ly, idx, name, spec, id, align = 'left' } = o;
  const dl = eo(seg(t, t0, t0 + .38)), tx = fade(t, t0 + .18, .32), out = 1 - fade(t, t1 - .3, .3);
  if (dl <= 0 || out <= 0) return;
  const [ax, ay] = a, dir = align === 'left' ? 1 : -1, ex = lx - dir * 34;
  g.globalAlpha = out;
  g.fillStyle = INK; g.beginPath(); g.arc(ax, ay, 3.4, 0, 7); g.fill();
  g.strokeStyle = 'rgba(241,239,233,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(ax, ay, 3.4 + 6 * dl, 0, 7); g.stroke();
  const s1 = Math.hypot(ex - ax, ly - ay), s2 = Math.abs(lx - dir * 14 - ex), len = (s1 + s2) * dl;
  g.strokeStyle = LINE; g.lineWidth = 1.3; g.beginPath(); g.moveTo(ax, ay);
  if (len <= s1) g.lineTo(ax + (ex - ax) * len / s1, ay + (ly - ay) * len / s1);
  else { g.lineTo(ex, ly); g.lineTo(ex + dir * (len - s1), ly); }
  g.stroke();
  if (tx <= 0) return;
  g.globalAlpha = out * tx; const dx = (1 - tx) * 10 * dir;
  g.textAlign = align; g.textBaseline = 'alphabetic';
  const nx = align === 'left' ? lx + (idx ? 38 : 0) : lx;
  if (idx) { g.fillStyle = ACC; g.font = `500 16px ${MONO}`; g.fillText(idx, lx + dx, ly - 5); }
  g.fillStyle = INK; g.font = `500 31px ${SANS}`; g.fillText(name, nx + dx, ly + 5);
  let w = g.measureText(name).width;
  if (spec) { g.fillStyle = DIM; g.font = `400 18px ${MONO}`; g.fillText(spec, nx + dx, ly + 32); w = Math.max(w, g.measureText(spec).width); }
  g.textAlign = 'left';
  if (tx > .99 && out > .99) {
    const x0 = align === 'left' ? lx : lx - w - 4, x1 = align === 'left' ? nx + w + 4 : lx;
    texts.push({ id, text: name + (spec ? ' ' + spec : ''), x0: Math.max(0, x0), y0: ly - 26, x1: Math.min(Wd, x1), y1: ly + (spec ? 38 : 12) });
  }
}

// step heading: big accent number + one word, top left
function step(t, o) {
  const { t0, t1, n, word, sub, id } = o;
  const a = fade(t, t0, .35) * (1 - fade(t, t1 - .3, .3)); if (a <= 0) return;
  g.globalAlpha = a; const y = 210 + (1 - a) * 10;
  g.fillStyle = ACC; g.font = `500 64px ${MONO}`; g.fillText(n, 96, y);
  g.fillStyle = INK; g.font = `500 54px ${SANS}`; g.fillText(word, 161, y);
  const lines = sub ? [].concat(sub) : [];
  g.fillStyle = 'rgba(241,239,233,.78)'; g.font = `400 24px ${SANS}`;
  lines.forEach((l, i) => g.fillText(l, 98, y + 50 + i * 34));
  const wl = Math.max(0, ...lines.map(l => g.measureText(l).width));
  if (a > .99) texts.push({ id, text: [n, word, ...lines].join(' '), x0: 96, y0: y - 56, x1: Math.max(161 + 300, 98 + wl), y1: y + 58 + (lines.length - 1) * 34 });
}

// arc arrow round a world point in the plane z = const (gear axes are along world z); angles in rad, a0 → a1
function arc3(c, r, a0, a1, k, col, head = true, wid = 5) {
  if (k <= 0) return;
  const n = 40, pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n * Math.min(1, k * 1.4); pts.push(proj(new THREE.Vector3(c.x + r * Math.cos(a), c.y + r * Math.sin(a), c.z))); }
  g.globalAlpha = Math.min(1, k); g.strokeStyle = col; g.lineWidth = wid; g.lineCap = 'round';
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.lineCap = 'butt';
  if (!head) return;
  const e = pts[n], q = pts[n - 3], dx = e[0] - q[0], dy = e[1] - q[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  g.fillStyle = col; g.beginPath(); g.moveTo(e[0] + ux * 14, e[1] + uy * 14); g.lineTo(e[0] - uy * 10, e[1] + ux * 10); g.lineTo(e[0] + uy * 10, e[1] - ux * 10); g.closePath(); g.fill();
}

// fat arrow from a to b (screen px)
function arrow(a, b, col, k, wid = 22) {
  if (k <= 0) return;
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const e = [a[0] + dx * k, a[1] + dy * k], hl = Math.min(34, L * k * .5);
  g.fillStyle = col; g.beginPath();
  g.moveTo(a[0] + nx * wid / 2, a[1] + ny * wid / 2); g.lineTo(e[0] - ux * hl + nx * wid / 2, e[1] - uy * hl + ny * wid / 2);
  g.lineTo(e[0] - ux * hl + nx * wid, e[1] - uy * hl + ny * wid); g.lineTo(e[0], e[1]);
  g.lineTo(e[0] - ux * hl - nx * wid, e[1] - uy * hl - ny * wid); g.lineTo(e[0] - ux * hl - nx * wid / 2, e[1] - uy * hl - ny * wid / 2);
  g.lineTo(a[0] - nx * wid / 2, a[1] - ny * wid / 2); g.closePath(); g.fill();
}

export function drawOverlay(t, cam, ctx) {
  CAM = cam; Wd = ctx.W; Hd = ctx.H; texts = [];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, Wd, Hd);
  const { A } = ctx;
  // 1 · title, bottom left
  if (t > LBL.title[0] && t < LBL.title[1] + .1) {
    const a = fade(t, LBL.title[0], .5) * (1 - fade(t, LBL.title[1] - .4, .4));
    g.globalAlpha = a; g.fillStyle = ACC; g.fillRect(150, 846, 46 * eo(seg(t, LBL.title[0], LBL.title[0] + .6)), 4);
    g.fillStyle = INK; g.font = `500 50px ${SANS}`; g.fillText('Außenzahnradpumpe', 150, 914 + (1 - a) * 8);
    g.fillStyle = DIM; g.font = `400 20px ${MONO}`; g.fillText('Baugruppe 1 · Funktionsweise', 152, 952 + (1 - a) * 8);
    if (a > .99) texts.push({ id: 'title', text: 'Außenzahnradpumpe Baugruppe 1 · Funktionsweise', x0: 150, y0: 860, x1: 640, y1: 960 });
  }
  // 2 · the parts, right-hand column sorted by screen height
  const LP = LBL.parts;
  if (t > LP.t0 - .05 && t < LP.t1 + .1) {
    const items = [
      { id: 'front', a: A.front, name: 'Frontdeckel' }, { id: 'seal', a: A.seal, name: 'Wellendichtring' },
      { id: 'bush', a: A.bush, name: 'Lagerbuchsen' }, { id: 'gears', a: A.gears, name: 'Zahnradpaar' },
      { id: 'body', a: A.body, name: 'Gehäuse' }, { id: 'rear', a: A.rear, name: 'Enddeckel' },
    ];
    const pts = items.map(o => proj(wp(o.a)));
    const order = items.map((o, i) => i).sort((i, j) => pts[i][1] - pts[j][1]);
    const ys = [250, 345, 440, 535, 630, 725];
    order.forEach((i, r) => label(t, { id: 'p-' + items[i].id, t0: LP.t0 + i * LP.step, t1: LP.t1, a: pts[i], lx: 1440, ly: ys[r], idx: String(i + 1).padStart(2, '0'), name: items[i].name }));
  }
  // 3 · suction and pressure port (axial, Q0): names at the ends of the two pipe stubs
  const zin = fade(t, LBL.zones[0], .4) * (1 - fade(t, T.hush2 - .3, .3)) * (1 - fade(t, T.seal, .4) * (1 - fade(t, T.pres - .2, .4)));
  if (zin > 0) {
    const pi = proj(wp(A.inEnd)), po = proj(wp(A.outEnd));
    const L = [pi[0] - 34, pi[1]], R = [po[0] + 34, po[1]];
    const zr = 1 - fade(t, T.pres - .3, .3) * (1 - fade(t, T.hush2 - .6, .3));
    g.globalAlpha = zin; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(pi[0] - 8, pi[1]); g.lineTo(L[0], L[1]); g.moveTo(po[0] + 8, po[1]); g.lineTo(R[0], R[1]); g.stroke();
    g.font = `500 31px ${SANS}`; g.fillStyle = INK;
    g.textAlign = 'right'; g.fillText('Saugseite', L[0] - 10, L[1] - 4);
    g.globalAlpha = zin * zr; g.textAlign = 'left'; g.fillText('Druckseite', R[0] + 10, R[1] - 4);
    g.font = `400 18px ${MONO}`; g.fillStyle = DIM;
    g.globalAlpha = zin; g.textAlign = 'right'; g.fillText('vom Tank', L[0] - 10, L[1] + 26);
    g.globalAlpha = zin * zr; g.textAlign = 'left'; g.fillText('zum Verbraucher', R[0] + 10, R[1] + 26);
    g.globalAlpha = zin;
    if (zin > .99 && zr > .99) {
      g.font = `500 31px ${SANS}`; const ws = g.measureText('Saugseite').width, wd = g.measureText('Druckseite').width;
      texts.push({ id: 'zs', text: 'Saugseite vom Tank', x0: L[0] - 10 - ws, y0: L[1] - 34, x1: L[0] - 10, y1: L[1] + 32 });
      texts.push({ id: 'zd', text: 'Druckseite zum Verbraucher', x0: R[0] + 10, y0: R[1] - 34, x1: R[0] + 10 + wd, y1: R[1] + 32 });
    }
    g.textAlign = 'left';
  }
  // 4 · the working steps
  step(t, { id: 'drive', t0: LBL.drive[0], t1: LBL.drive[1], n: '1', word: 'Antrieb', sub: ['Die Welle dreht das obere Rad,', 'das untere dreht gegenläufig mit.'] });
  step(t, { id: 's1', t0: LBL.s1[0], t1: LBL.s1[1], n: '2', word: 'Saugen', sub: ['Zähne lösen sich: der Raum wird größer.', 'Unterdruck – Öl strömt vom Tank nach.'] });
  step(t, { id: 's2', t0: LBL.s2[0], t1: LBL.s2[1], n: '3', word: 'Fördern', sub: ['Das Öl sitzt in den Zahnlücken', 'und wandert außen an der Wand entlang.'] });
  step(t, { id: 's3', t0: LBL.s3[0], t1: LBL.s3[1], n: '4', word: 'Verdrängen', sub: ['Zähne greifen ein: der Raum wird kleiner.', 'Das Öl wird zum Ausgang gedrückt.'] });
  step(t, { id: 'seal', t0: LBL.seal[0], t1: LBL.seal[1], n: '5', word: 'Abdichten', sub: ['Der Zahneingriff trennt Druck- und Saugseite.', 'Enge Spalte halten das Öl zurück.'] });
  step(t, { id: 'pres', t0: LBL.pres[0], t1: LBL.pres[1], n: '6', word: 'Druck', sub: ['Die Pumpe erzeugt einen Förderstrom.', 'Druck entsteht am Widerstand im System.'] });
  // 1 · drive: rotation arrows round both gears + names
  const kd = fade(t, LBL.drive[0] + .5, .4) * (1 - fade(t, LBL.drive[1] - .4, .3));
  if (kd > 0) {
    for (const [o, cw, r] of [[A.gD, true, RA + 5], [A.gN, false, RA + 5]]) arc3(wp(o), r, cw ? 2.6 : -2.6, cw ? .5 : -.5, kd, ACC);
    const sh = (o, dy) => { const p = proj(wp(o)); return [p[0], p[1] + dy]; };
    label(t, { id: 'gd', t0: LBL.drive[0] + .7, t1: LBL.drive[1], a: sh(A.gD, 0), lx: 1380, ly: 290, name: 'treibendes Rad', spec: 'mit der Antriebswelle' });
    label(t, { id: 'gn', t0: LBL.drive[0] + 1.1, t1: LBL.drive[1], a: sh(A.gN, 0), lx: 1380, ly: 790, name: 'getriebenes Rad', spec: 'dreht gegenläufig' });
  }
  // 5 · sealing: mesh line, tip clearance along the bore, bushings
  if (t > LBL.seal[0] && t < LBL.seal[1] + .1) {
    const ks = fade(t, LBL.seal[0] + 1.2, .4) * (1 - fade(t, LBL.seal[1] - .4, .3));
    if (ks > 0) { arc3(wp(A.gD), BORE, .35, 2.8, ks, 'rgba(255,154,74,.9)', false, 3); arc3(wp(A.gN), BORE, -.35, -2.8, ks, 'rgba(255,154,74,.9)', false, 3); }
    label(t, { id: 'z1', t0: LBL.seal[0] + .9, t1: LBL.seal[1], a: proj(wp(A.meshPt)), lx: 1500, ly: 560, name: 'Zahneingriff', spec: 'trennt Druck- von Saugseite' });
    label(t, { id: 'z2', t0: LBL.seal[0] + 1.5, t1: LBL.seal[1], a: proj(wp(A.tip)), lx: 1500, ly: 300, name: 'Spalt am Zahnkopf', spec: 'Zahnrad – Gehäusewand' });
    label(t, { id: 'z3', t0: LBL.seal[0] + 2.1, t1: LBL.seal[1], a: proj(wp(A.bushS)), lx: 1500, ly: 820, name: 'Lagerbuchsen', spec: 'dichten die Stirnseiten ab' });
  }
  // 6 · pressure: resistance symbol and a gauge at the end of the pressure line
  if (t > LBL.pres[0] && t < LBL.pres[1] + .1) {
    const kp = fade(t, LBL.pres[0] + .8, .4) * (1 - fade(t, LBL.pres[1] - .4, .3));
    if (kp > 0) {
      const po = proj(wp(A.outEnd)), x0 = po[0] + 10, y0 = po[1], xs = x0 + 70;
      g.globalAlpha = kp; g.strokeStyle = INK; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + 150, y0); g.stroke();
      // throttle symbol (two arcs)
      g.beginPath(); g.arc(xs, y0 - 34, 30, Math.PI * .3, Math.PI * .7); g.stroke(); g.beginPath(); g.arc(xs, y0 + 34, 30, -Math.PI * .7, -Math.PI * .3); g.stroke();
      g.font = `500 26px ${SANS}`; g.fillStyle = INK; g.fillText('Widerstand', x0 + 20, y0 + 70);
      g.font = `400 18px ${MONO}`; g.fillStyle = DIM; g.fillText('Ventil, Zylinder, Leitung', x0 + 20, y0 + 98);
      // gauge
      const P = 200 * ss(seg(t, T.pres + 1.5, T.pres + 4.5)), cx = x0 + 70, cy = y0 - 170, R = 58, a0 = Math.PI * .75, a1 = Math.PI * 2.25;
      g.fillStyle = 'rgba(14,15,17,.8)'; g.beginPath(); g.arc(cx, cy, R + 10, 0, 7); g.fill();
      g.strokeStyle = 'rgba(241,239,233,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R, a0, a1); g.stroke();
      g.strokeStyle = ACC; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, R, a0, a0 + (a1 - a0) * P / 270); g.stroke();
      const an = a0 + (a1 - a0) * P / 270; g.strokeStyle = INK; g.lineWidth = 3;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an) * (R - 10), cy + Math.sin(an) * (R - 10)); g.stroke();
      g.textAlign = 'center'; g.font = `500 24px ${MONO}`; g.fillStyle = INK; g.fillText(`${Math.round(P)} bar`, cx, cy + 36);
      g.textAlign = 'left'; g.font = `400 18px ${MONO}`; g.fillStyle = DIM; g.fillText('max. 270 bar', cx + R + 22, cy + 6);
      g.lineWidth = 1;
      if (kp > .99) {
        texts.push({ id: 'wid', text: 'Widerstand Ventil, Zylinder, Leitung', x0: x0 + 20, y0: y0 + 44, x1: x0 + 260, y1: y0 + 104 });
        texts.push({ id: 'gauge', text: `${Math.round(P)} bar`, x0: cx - 50, y0: cy + 12, x1: cx + 50, y1: cy + 42, pass: true });
        texts.push({ id: 'gmax', text: 'max. 270 bar', x0: cx + R + 22, y0: cy - 12, x1: cx + R + 150, y1: cy + 10 });
      }
    }
  }
  // the carried gap: a ring around one tooth gap while it travels
  if (ctx.carried && t > LBL.s2[0] && t < LBL.s2[1]) {
    const k = fade(t, LBL.s2[0] + .2, .3) * (1 - fade(t, LBL.s2[1] - .5, .3));
    const [x, y] = proj(wp(A.gap)); g.globalAlpha = k; g.strokeStyle = INK; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, 30, 0, 7); g.stroke();
  }
  // 5 · displacement: counter on the pump, the gear width grows with it
  if (t > LBL.size[0] - .05 && t < LBL.size[1] + .1) {
    step(t, { id: 'size', t0: LBL.size[0], t1: LBL.size[1], n: '7', word: 'Fördermenge', sub: ['Breitere Zahnräder = mehr Hubvolumen.', 'Außenmaße bleiben gleich.'] });
    const i = ctx.sizeIdx, cc = i >= 0 ? SIZES[i][0] : 3.2, k = fade(t, LBL.size[0] + .4, .3) * (1 - fade(t, LBL.size[1] - .3, .3));
    if (k > 0) {
      const [px, py] = proj(wp(A.gears)), txt = `${de(cc.toFixed(1))} cm³/U`;
      g.globalAlpha = k; g.font = `500 30px ${MONO}`; const w = g.measureText(txt).width, x = px - w / 2, y = py - 130;
      g.fillStyle = 'rgba(14,15,17,.78)'; g.fillRect(x - 14, y - 34, w + 28, 46);
      g.fillStyle = ACC; g.fillRect(x - 14, y + 12, (w + 28) * Math.min(1, cc / 8), 3);
      g.fillStyle = INK; g.fillText(txt, x, y);
      if (k > .99) texts.push({ id: 'cc', text: txt, x0: x - 14, y0: y - 34, x1: x + w + 14, y1: y + 15, pass: true });
    }
  }
  if (t > LBL.formula[0] - .05 && t < LBL.formula[1] + .1) {
    const a = fade(t, LBL.formula[0], .4) * (1 - fade(t, LBL.formula[1] - .3, .3)); g.globalAlpha = a;
    g.fillStyle = INK; g.font = `500 44px ${MONO}`; g.fillText('Q = V × n', 1290, 860);
    g.fillStyle = DIM; g.font = `400 22px ${MONO}`; g.fillText('3,2 cm³/U × 1500 U/min ≈ 4,8 l/min', 1292, 906);
    if (a > .99) texts.push({ id: 'formula', text: 'Q = V × n 3,2 cm³/U × 1500 U/min ≈ 4,8 l/min', x0: 1290, y0: 820, x1: 1790, y1: 915 });
  }
  // 8 · direction of rotation, on the shaft
  if (t > LBL.rot[0] && t < LBL.rot[1] + .1) {
    step(t, { id: 'rot', t0: LBL.rot[0], t1: LBL.rot[1], n: '8', word: 'Drehrichtung', sub: ['Blick auf die Welle: rechtsdrehend (CW).', 'Linkslauf: Ein- und Ausgang getauscht.'] });
    const kr = fade(t, LBL.rot[0] + .6, .4) * (1 - fade(t, LBL.rot[1] - .4, .3));
    if (kr > 0) arc3(wp(A.shaft), 15, 2.4, -1.2, kr, ACC);
  }
  // 9 · summary, left
  if (t > T.card) {
    const k0 = T.card, x = 150, items = [
      { id: 'cA', font: `500 50px ${SANS}`, col: INK, text: 'Außenzahnradpumpe', y: 380, d: .1 },
      { id: 'cB', font: `500 34px ${SANS}`, col: INK, text: 'Antrieb · Saugen · Fördern · Verdrängen', y: 470, d: .5 },
      { id: 'cC', font: `400 20px ${MONO}`, col: DIM, text: 'Baugruppe 1 · 0,8 – 8 cm³/U · bis 270 bar', y: 540, d: .9 },
      { id: 'cD', font: `400 16px ${MONO}`, col: 'rgba(241,239,233,.45)', text: 'Darstellung schematisch', y: 600, d: 1.1 },
    ];
    g.fillStyle = ACC; g.globalAlpha = fade(t, k0 + .3, .4); g.fillRect(x, 412, 46 * eo(seg(t, k0 + .3, k0 + .9)), 4);
    for (const it of items) {
      const a = fade(t, k0 + it.d, .45); if (a <= 0) continue;
      g.globalAlpha = a; g.font = it.font; g.fillStyle = it.col; g.fillText(it.text, x, it.y + (1 - a) * 10);
      if (a > .99) texts.push({ id: it.id, text: it.text, x0: x, y0: it.y - 40, x1: x + g.measureText(it.text).width, y1: it.y + 10 });
    }
  }
  g.globalAlpha = 1;
}
