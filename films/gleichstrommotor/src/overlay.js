// Marks layer: labels, headings, symbol, formulas, gauges, curves, energy flow, logo. Helpers as in the pump film.
// Every number on screen is in FACTS.md. The bottom 12 % stays free for the subtitles.
import * as THREE from 'three';
import { seg, ss, eo, eio, lerp, clamp } from '/core/lib.js';
import * as TL from './timeline.js';
const { S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, VO, LOGO, DUR } = TL;
const cv = document.getElementById('ov'), g = cv.getContext('2d');
const SANS = '"Inter", sans-serif', MONO = '"JBMono", monospace';
const INK = '#f1efe9', DIM = 'rgba(241,239,233,.66)', ACC = '#4aa3ff', LINE = 'rgba(241,239,233,.75)';
const AMB = '#ffae3a', VIO = '#a77bff', FLD = '#8fd0ff', WARN = '#ff5a3c', OIL = '#3d7cf0', PLATE = 'rgba(14,15,17,.82)';

let texts = [], logo = null;
export async function initOverlay() { logo = new Image(); logo.src = 'assets/auer-logo.png'; await logo.decode(); }
export const overlayTexts = () => texts;

const v3 = new THREE.Vector3();
let CAM, Wd, Hd;
const proj = v => { v3.copy(v).project(CAM); return [(v3.x + 1) / 2 * Wd, (1 - v3.y) / 2 * Hd, v3.z]; };
const wp = o => { const v = new THREE.Vector3(); o.getWorldPosition(v); return v; };
const P = o => proj(wp(o));
const fade = (t, a, d = .3) => ss(seg(t, a, a + d));
const win = (t, w, din = .35, dout = .3) => fade(t, w[0], din) * (1 - fade(t, w[1] - dout, dout));

// one text, registered for the readcheck once it is fully shown
function txt(t, id, s, x, y, font, col, a, align = 'left', pass = false) {
  if (a <= 0) return;
  g.globalAlpha = a; g.font = font; g.fillStyle = col; g.textAlign = align; g.fillText(s, x, y);
  const wdt = g.measureText(s).width, px = parseInt(font.match(/(\d+)px/)[1]);
  const x0 = align === 'left' ? x : align === 'center' ? x - wdt / 2 : x - wdt;
  if (a > .99) texts.push({ id, text: s, x0: Math.max(0, x0), y0: y - px, x1: Math.min(Wd, x0 + wdt), y1: y + px * .3, pass });
  g.textAlign = 'left';
}

function label(t, o) {
  const { t0, t1, a, lx, ly, idx, name, spec, id, align = 'left', pl } = o;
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
  if (pl) { g.font = `500 31px ${SANS}`; let w = g.measureText(name).width; if (spec) { g.font = `400 20px ${MONO}`; w = Math.max(w, g.measureText(spec).width); } plate(lx - 16, ly - 36, w + 34, spec ? 86 : 56, out * tx); g.globalAlpha = out * tx; }
  if (idx) { g.fillStyle = ACC; g.font = `500 16px ${MONO}`; g.fillText(idx, lx + dx, ly - 5); }
  g.fillStyle = INK; g.font = `500 31px ${SANS}`; g.fillText(name, nx + dx, ly + 5);
  let wdt = g.measureText(name).width;
  if (spec) { g.fillStyle = DIM; g.font = `400 20px ${MONO}`; g.fillText(spec, nx + dx, ly + 34); wdt = Math.max(wdt, g.measureText(spec).width); }
  g.textAlign = 'left';
  if (tx > .99 && out > .99) {
    const x0 = align === 'left' ? lx : lx - wdt - 4, x1 = align === 'left' ? nx + wdt + 4 : lx;
    texts.push({ id, text: name + (spec ? ' ' + spec : ''), x0: Math.max(0, x0), y0: ly - 26, x1: Math.min(Wd, x1), y1: ly + (spec ? 42 : 12) });
  }
}

// scene heading: accent number + one word, top left; an optional line under it from subT on
function heading(t, w, n, word, sub, subT) {
  const a = win(t, w); if (a <= 0) return;
  const y = 190 + (1 - a) * 10;
  g.globalAlpha = a;
  let x = 96;
  if (n) { g.fillStyle = ACC; g.font = `500 56px ${MONO}`; g.fillText(n, 96, y); x = 96 + g.measureText(n).width + 24; }
  txt(t, 'h-' + word, word, x, y, `500 48px ${SANS}`, INK, a);
  if (sub) txt(t, 'hs-' + word, sub, 98, y + 52, `400 26px ${SANS}`, 'rgba(241,239,233,.82)', a * fade(t, subT, .4));
}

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
const line = (pts, col, wid, a = 1, dash = null) => {
  if (a <= 0) return; g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = wid; g.lineCap = 'round'; g.lineJoin = 'round';
  if (dash) g.setLineDash(dash);
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.setLineDash([]); g.lineCap = 'butt';
};
// a polyline drawn up to fraction k of its length
function lineK(pts, col, wid, k, a = 1) {
  if (k <= 0 || a <= 0) return;
  const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
  let rest = tot * Math.min(1, k); const out = [pts[0]];
  for (let i = 1; i < pts.length && rest > 0; i++) { const f = Math.min(1, rest / L[i - 1]); out.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]); rest -= L[i - 1]; }
  line(out, col, wid, a);
}
// moving stripes along a polyline (oil flowing), phase in px
function flow(pts, col, wid, a, phase, dashL = 18, gap = 22) {
  if (a <= 0) return; g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = wid; g.setLineDash([dashL, gap]); g.lineDashOffset = -phase;
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
}


// centred label above / below its anchor with a vertical leader (exploded view)
function vlabel(t, o) { const { t0, t1, a, lx, ly, idx, name, spec, id } = o, dl = eo(seg(t, t0, t0 + .38)), tx = fade(t, t0 + .15, .3), out = 1 - fade(t, t1 - .4, .4); if (dl <= 0 || out <= 0) return;
  const [ax, ay] = a, dn = ly > ay, y1 = dn ? ly - 38 : ly + (spec ? 44 : 20);
  g.globalAlpha = out; g.fillStyle = INK; g.beginPath(); g.arc(ax, ay, 3.6, 0, 7); g.fill(); lineK([[ax, ay], [lx, lerp(ay, y1, .55)], [lx, y1]], LINE, 1.4, dl, out);
  if (tx <= 0) return; g.font = `500 29px ${SANS}`; const w = g.measureText(name).width, wi = 34; g.globalAlpha = out * tx; g.fillStyle = ACC; g.font = `500 17px ${MONO}`; g.fillText(idx, lx - (w + wi) / 2, ly - 3);
  g.fillStyle = INK; g.font = `500 29px ${SANS}`; g.fillText(name, lx - (w + wi) / 2 + wi, ly); if (spec) { g.fillStyle = DIM; g.font = `400 20px ${MONO}`; g.fillText(spec, lx - (w + wi) / 2 + wi, ly + 29); }
  if (tx > .99 && out > .99) texts.push({ id, text: name + ' ' + spec, x0: lx - (w + wi) / 2, y0: ly - 26, x1: lx + (w + wi) / 2, y1: ly + 34 }); }
// curved arrow round the motor axis, in perspective (rotation: clockwise seen from the shaft end)
function turnArc(x, r, a0, a1, k, col, wid = 5) { if (k <= 0) return; const n = 40, p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n * Math.min(1, k * 1.3); p.push(proj(new THREE.Vector3(x, r * Math.sin(a), r * Math.cos(a)))); }
  line(p.map(q => [q[0], q[1]]), col, wid, Math.min(1, k)); const e = p[n], q = p[n - 3], dx = e[0] - q[0], dy = e[1] - q[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L; g.globalAlpha = Math.min(1, k); g.fillStyle = col; g.beginPath(); g.moveTo(e[0] + ux * 16, e[1] + uy * 16); g.lineTo(e[0] - uy * 11, e[1] + ux * 11); g.lineTo(e[0] + uy * 11, e[1] - ux * 11); g.closePath(); g.fill(); }
const plate = (x, y, w, h, a, r = 10) => { if (a <= 0) return; g.globalAlpha = a; g.fillStyle = PLATE; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
function legend(t, a, x, y) { if (a <= 0) return; const L = [[AMB, 'Strom hin'], [VIO, 'Strom zurück']]; L.forEach(([c, s], i) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.roundRect(x, y - 13 + i * 36, 34, 12, 6); g.fill(); txt(t, 'lg' + i, s, x + 48, y + i * 36, `400 22px ${SANS}`, INK, a, 'left', true); }); }
function warnTri(x, y, s, a) { if (a <= 0) return; g.globalAlpha = a; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y - s * .9); g.lineTo(x + s, y + s * .82); g.lineTo(x - s, y + s * .82); g.closePath(); g.fillStyle = '#f6c21c'; g.fill(); g.strokeStyle = '#15130c'; g.lineWidth = s * .09; g.stroke();
  g.fillStyle = '#15130c'; g.beginPath(); const p = [[.12, -.5], [-.26, .2], [-.02, .2], [-.1, .66], [.28, -.06], [.03, -.06], [.24, -.5]]; p.forEach(([u, v], i) => i ? g.lineTo(x + u * s, y + v * s) : g.moveTo(x + u * s, y + v * s)); g.closePath(); g.fill(); }
function gauge(cx, cy, R, f, a, o = {}) { if (a <= 0) return; const a0 = Math.PI * .75, a1 = Math.PI * 2.25, an = lerp(a0, a1, clamp(f)); g.globalAlpha = a; g.fillStyle = PLATE; g.beginPath(); g.arc(cx, cy, R + 14, 0, 7); g.fill(); g.strokeStyle = 'rgba(241,239,233,.4)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R, a0, a1); g.stroke();
  const n = o.n || 10; for (let i = 0; i <= n; i++) { const q = lerp(a0, a1, i / n), l = R * .11; line([[cx + Math.cos(q) * (R - l), cy + Math.sin(q) * (R - l)], [cx + Math.cos(q) * R, cy + Math.sin(q) * R]], DIM, 2, a); }
  g.globalAlpha = a; g.strokeStyle = o.col || ACC; g.lineWidth = Math.max(5, R * .05); g.beginPath(); g.arc(cx, cy, R, a0, an); g.stroke(); line([[cx - Math.cos(an) * R * .12, cy - Math.sin(an) * R * .12], [cx + Math.cos(an) * R * .84, cy + Math.sin(an) * R * .84]], INK, Math.max(3, R * .028), a); g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, Math.max(5, R * .05), 0, 7); g.fill(); }
const trend = (x, y, s, dir, col, a) => { if (a <= 0) return; g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.moveTo(x, y - dir * s); g.lineTo(x + s * .8, y + dir * s * .1); g.lineTo(x + s * .3, y + dir * s * .1); g.lineTo(x + s * .3, y + dir * s); g.lineTo(x - s * .3, y + dir * s); g.lineTo(x - s * .3, y + dir * s * .1); g.lineTo(x - s * .8, y + dir * s * .1); g.closePath(); g.fill(); };

// ---------- S08 · the motor's outline becomes the circuit symbol
function symbol(t, ctx) {
  const a = fade(t, S8.morph, .3) * (1 - fade(t, S8.out - .1, .6)); if (a <= 0) return;
  const cx = 1290, cy = 500, R = 150, N = 64, m = eio(seg(t, S8.morph, S8.morph + 1.9)), hi = win(t, S8.circle, .3, .4);
  const circ = i => { const q = -Math.PI / 2 + i / N * 2 * Math.PI; return [cx + R * Math.cos(q), cy + R * Math.sin(q)]; }; let pts;
  if (m < 1) { const o = ctx.front(); let k0 = 0, area = 0; o.forEach((p, i) => { if (p[1] < o[k0][1]) k0 = i; const q = o[(i + 1) % N]; area += p[0] * q[1] - q[0] * p[1]; }); const d = area > 0 ? 1 : -1; pts = [...Array(N + 1)].map((_, i) => { const p = o[((k0 + d * i) % N + N) % N], c = circ(i); return [lerp(p[0], c[0], m), lerp(p[1], c[1], m)]; }); } else pts = [...Array(N + 1)].map((_, i) => circ(i));
  line(pts, hi > .01 ? ACC : INK, 4 + 2 * hi, a); if (hi > .01) line(pts, 'rgba(74,163,255,.22)', 16, a * hi);
  const kl = eo(seg(t, S8.morph + 1.7, S8.morph + 2.5)); lineK([[cx, cy - R], [cx, cy - R - 130]], INK, 4, kl, a); lineK([[cx, cy + R], [cx, cy + R + 130]], INK, 4, kl, a);
  const kM = fade(t, S8.M, .4), kd = fade(t, S8.dc[0], .4), yM = lerp(cy + 42, cy + 12, eio(seg(t, S8.dc[0] - .1, S8.dc[0] + .5)));
  txt(t, 'symM', 'M', cx, yM, `500 118px ${SANS}`, INK, a * kM, 'center', true);
  if (kd > 0) { line([[cx - 46, cy + 56], [cx + 46, cy + 56]], win(t, S8.dc) > .01 ? ACC : INK, 5, a * kd); for (const x of [-46, -14, 18]) line([[cx + x + 1, cy + 76], [cx + x + 27, cy + 76]], win(t, S8.dc) > .01 ? ACC : INK, 5, a * kd); }
  label(t, { id: 'y-c', t0: S8.circle[0], t1: S8.circle[1], a: [cx + R * .8, cy - R * .6], lx: 1570, ly: 330, name: 'Kreis mit M', spec: 'Elektromotor' });
  label(t, { id: 'y-d', t0: S8.dc[0], t1: S8.dc[1], a: [cx + 52, cy + 66], lx: 1570, ly: 640, name: 'Gleichstrom', spec: 'Linie + Strichlinie' });
  label(t, { id: 'y-u', t0: S8.v12[0], t1: S8.v12[1], a: [cx, cy - R - 80], lx: 1570, ly: 330, name: '12 V DC', spec: '12 Volt Gleichspannung' });
}
// ---------- S11 · load and temperature over time, one curve per duty type (shape only, no numbers)
const sim = f => { let T = 0; const o = []; for (let i = 0; i <= 200; i++) { const x = i / 200, on = f(x); T += (on ? 1.55 * (1.25 - T) : -2.3 * T) / 200 * 2.2; o.push([x, T, on]); } return o; };
const C1 = sim(() => 1), C2 = sim(x => x > .06 && x < .3), C3 = sim(x => (x * 5 % 1) < .4), C4 = sim(x => x < .17 ? 1 : x < .34 ? 0 : 1);
function duty(t) {
  const a = win(t, [S11.curve, S11.out], .6, .6); if (a <= 0) return; const x0 = 110, x1 = 850, yL = 400, hL = 60, yT = 780, hT = 270, X = u => lerp(x0, x1, u), lim = yT - hT * .82;
  txt(t, 'd-l', 'Belastung', x0, yL - hL - 18, `400 22px ${MONO}`, DIM, a, 'left', true); txt(t, 'd-t', 'Temperatur', x0, lim - 56, `400 22px ${MONO}`, DIM, a, 'left', true); txt(t, 'd-z', 'Zeit', x1, yT + 34, `400 20px ${MONO}`, DIM, a, 'right', true);
  line([[x0, yL], [x1, yL]], LINE, 2, a); line([[x0, yT], [x1, yT]], LINE, 2, a); line([[x0, lim], [x1, lim]], WARN, 2, a, [10, 8]); txt(t, 'd-lim', 'zulässig', x1, lim - 12, `400 20px ${MONO}`, WARN, a, 'right', true);
  const draw = (C, w0, t0, d, t1, col, bad) => { const k = win(t, [t0, t1], .3, .35) * a, p = seg(t, t0, t0 + d); if (k <= 0) return; const n = Math.max(1, Math.floor(p * 200)); g.globalAlpha = k * .85; g.fillStyle = col; for (let i = 0; i < n; i++) if (C[i][2]) g.fillRect(X(C[i][0]), yL - hL, (x1 - x0) / 200 + .6, hL);
    const P = C.slice(0, n + 1).map(q => [X(q[0]), yT - hT * Math.min(1.12, q[1])]); line(P, INK, 5, k); if (bad) { const H = P.filter(q => q[1] < lim); if (H.length > 1) line(H, WARN, 7, k); } const e = P[P.length - 1]; g.globalAlpha = k; g.fillStyle = bad && e[1] < lim ? WARN : INK; g.beginPath(); g.arc(e[0], e[1], 9, 0, 7); g.fill(); };
  draw(C1, 0, S11.curve + .3, S11.inst - S11.curve - .8, S11.inst, 'rgba(255,90,60,.55)', true); draw(C2, 0, S11.inst, S11.s3 - S11.inst - .3, S11.s3 + .4, ACC); draw(C3, 0, S11.s3 + .4, S11.choose[0] - S11.s3 + 1, S11.over, ACC); draw(C4, 0, S11.over, S11.overL - S11.over + 1.6, S11.out, 'rgba(255,90,60,.6)', true);
  const nm = (id, s, sp, w, c = INK) => { const k = win(t, w, .35, .3) * a; txt(t, id, s, x0, 285, `500 34px ${SANS}`, c, k); if (sp) txt(t, id + 's', sp, x1, 285, `400 22px ${MONO}`, DIM, k, 'right'); };
  nm('n1', 'Dauerbetrieb', 'hier nicht vorgesehen', [S11.curve + .3, S11.inst - .1]); nm('n2', 'Kurzzeitbetrieb', 'S2', [S11.inst, S11.s3 + .3]); nm('n3', 'Periodischer Aussetzbetrieb', 'S3', [S11.s3 + .4, S11.over - .1]); nm('n4', 'Zulässige Einschaltdauer überschritten', '', [S11.over + .1, S11.out], WARN);
}

export function drawOverlay(t, cam, ctx) {
  CAM = cam; Wd = ctx.W; Hd = ctx.H; texts = []; const { A } = ctx;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, Wd, Hd); g.textBaseline = 'alphabetic';
  const L = (id, w, a, lx, ly, name, spec, o = {}) => label(t, { id, t0: w[0], t1: w[1], a: Array.isArray(a) ? a : P(a), lx, ly, name, spec, ...o });
  { const a = win(t, S1.title, .6, .5); if (a > 0) { g.globalAlpha = a; g.fillStyle = ACC; g.fillRect(98, 118, 46 * eo(seg(t, S1.title[0], S1.title[0] + .6)), 4); } txt(t, 'title', 'Der 12-V-Gleichstrommotor', 96, 190, `500 50px ${SANS}`, INK, a); txt(t, 'title2', 'Aufbau · Funktion · Betrieb', 98, 232, `400 22px ${MONO}`, DIM, a); }
  for (const [n, s, w] of TL.H) heading(t, w, n, s);
  // S01
  L('a-p', S1.pump, A.pump_body, 1420, 300, 'Zahnradpumpe', 'braucht einen Antrieb');
  L('a-m', [S1.motor, S1.motorEnd], A.housingMid, 560, 860, '12-V-Gleichstrommotor', 'Antrieb der Pumpe');
  { const k = win(t, S1.shaft, .5, .4); if (k > 0) { const p0 = P(A.shaftTip), p1 = proj(new THREE.Vector3(52, 0, 0)); line([p0, p1], ACC, 3, k, [10, 9]); turnArc(wp(A.shaftTip).x - 6, 24, -.5, 3.6, k, ACC, 4); }
    const ke = win(t, S1.elec, .5, .4), km = win(t, S1.mech, .5, .4); const [ex, ey] = P(A.plus); arrow([ex - 130, ey - 90], [ex - 20, ey - 14], AMB, ke, 16); txt(t, 'e-1', 'elektrische Energie', ex - 150, ey - 112, `500 29px ${SANS}`, AMB, ke, 'center');
    L('a-w', [S1.mech[0] + .2, S1.shaft[1]], A.shaftTip, 860, 860, 'Rotationsenergie', 'über die Antriebswelle'); }
  // S02: slots above and below the exploded motor
  { const slot = { bearing: [205, 830, 'bearR'], holder: [420, 330, 'holder'], brush: [560, 900, 'brushB'], comm: [720, 240, 'comm'], winding: [930, 330, 'windingC'], rotor: [1010, 830, 'coreB'], shaft: [1160, 900, 'shaft'], stator: [1240, 240, 'stator'], housing: [1560, 330, 'housing'], term: [1420, 160, 'plus'] };
    const pos = { bearR: A.bearR, holder: A.holder, brushB: A.brushB, comm: A.comm, windingC: A.windingC, coreB: A.core, shaft: A.shaft, stator: A.stator, housing: A.housing, plus: A.plus };
    if (t > S2.items[0].t - .1 && t < S2.out + .1) S2.items.forEach((it, i) => { const [lx, ly, an] = slot[it.id]; let a = P(pos[an]); if (it.id === 'rotor') { const v = wp(A.core); a = proj(new THREE.Vector3(v.x, -30, 27)); } if (it.id === 'shaft') { const v = wp(A.shaftTip); a = proj(new THREE.Vector3(v.x - 6, 0, 6)); } if (it.id === 'bearing') { const v = wp(A.bearR); a = proj(new THREE.Vector3(v.x, -12, 14)); }
      vlabel(t, { id: 'p-' + it.id, t0: it.t, t1: S2.out, a, lx, ly, idx: String(i + 1).padStart(2, '0'), name: it.name, spec: it.spec }); }); }
  // S03
  L('st1', S3.still, A.stator, 1420, 300, 'Stator', 'steht fest'); L('st2', S3.fieldL, proj(new THREE.Vector3(-100, 8, 10)), 1420, 560, 'Magnetfeld', 'vom Nordpol zum Südpol');
  L('st3', S3.pm, A.magN, 1420, 300, 'Permanentmagnete', 'Bauart 1'); L('st4', S3.fw, A.fieldW, 1420, 300, 'Feldwicklungen', 'Bauart 2, elektrisch bestromt'); L('st5', S3.noTurn, A.stator, 1420, 300, 'Stator', 'dreht sich nicht');
  { const k = win(t, [S3.field + .4, S4.slide], .5, .4); for (const [s, q] of [['N', A.magN], ['S', A.magS]]) { const [x, y] = P(q); txt(t, 'pol' + s, s, x + 34, y + 14, `500 34px ${SANS}`, INK, k, 'center', true); } }
  // S04
  L('r0', S4.turn, A.core, 1400, 300, 'Rotor', 'drehbar gelagert'); L('r1', [S4.core, S4.partsEnd], A.core, 1560, 300, 'Eisenkern', 'aus Blechen'); L('r2', [S4.wind, S4.partsEnd], A.winding, 1560, 420, 'Kupferwicklungen'); L('r3', [S4.shaft, S4.partsEnd], A.shaftTip, 1560, 640, 'Welle');
  L('r4', [S4.rf[0] + .2, S4.sf[0]], proj(new THREE.Vector3(-5, 44, 0)), 1460, 300, 'Magnetfeld des Rotors', 'durch den Strom');
  L('r5', S4.sf, proj(new THREE.Vector3(-6, 20, -20)), 1460, 420, 'Magnetfeld des Stators', 'N → S'); L('r6', S4.force, proj(new THREE.Vector3(-4, 37, -24)), 1460, 260, 'Kraft auf die Leiter');
  { const k = Math.max(win(t, S4.torque, .5, .4), win(t, [S7.force + .8, S7.fieldsOut + .4], .5, .4), win(t, [S6.tq[0] + 1, S6.stuck], .5, .3)); turnArc(2, 72, 1.1, 2.6, k, ACC, 6); L('r7', S4.torque, proj(new THREE.Vector3(2, 50, -52)), 1460, 600, 'Drehmoment', 'der Rotor dreht sich'); }
  L('r8', S4.shaftL, A.shaftTip, 1130, 280, 'Motorwelle', 'treibt die Zahnradpumpe');
  legend(t, Math.max(win(t, [S4.cur + .4, S4.out], .5, .4), win(t, [S5.flow + .4, S5.carbon[0] - .2], .5, .4), win(t, [S6.dir[0], S6.stuck], .5, .4), win(t, [S7.on + .4, S7.en[0]], .5, .4)), 100, 270);
  // S05
  L('k1', S5.brush, A.brush, 1360, 330, 'Kohlebürste', 'bringt den Strom zum Rotor', { pl: 1 }); L('k2', S5.carbon, A.brush, 1360, 330, 'Kohlenstoff', 'elektrisch leitfähig', { pl: 1 }); L('k3', S5.holder, A.holder, 1360, 420, 'Bürstenhalter', 'steht fest', { pl: 1 }); L('k4', S5.spring, A.spring, 1360, 250, 'Druckfeder', 'drückt die Bürste an', { pl: 1 });
  { const k = win(t, S5.press, .4, .4), [x, y] = P(A.spring), [x2, y2] = P(A.brush); if (k > 0) arrow([x - 150, y], [x2 - 150, y2 - 6], ACC, k, 16); }
  L('k5', S5.contact, proj(new THREE.Vector3(-126, 20.5, 5)), 1360, 640, 'Kontakt bleibt bestehen', 'auch während der Drehung', { pl: 1 }); L('k6', S5.wearL, proj(new THREE.Vector3(-126, 21.5, 5)), 1360, 640, 'Verschleiß', 'mechanisch und elektrisch', { pl: 1 }); L('k7', S5.badL, proj(new THREE.Vector3(-126, 21, 5)), 1360, 640, 'Kontakt gestört', 'weniger Leistung oder Ausfall', { pl: 1 });
  // S06
  L('c1', S6.comm, A.comm, 1380, 330, 'Kommutator', 'sitzt auf der Rotorwelle', { pl: 1 }); L('c2', S6.seg, A.comm, 1380, 330, 'Kupfersegmente', 'voneinander isoliert', { pl: 1 }); L('c3', S6.coil, A.windingC, 1380, 330, 'Ankerwicklungen', 'mit den Segmenten verbunden', { pl: 1 }); L('c4', S6.touch, proj(new THREE.Vector3(-126, 20.5, 5)), 1380, 330, 'Kontakt', 'Segment für Segment', { pl: 1 });
  { const k = win(t, S6.dir, .4, .4); if (k > 0) { const q = 4 * Math.PI * 2 / 16 + ctx.th, up = Math.sin(q) > 0; L('c5', S6.dir, proj(new THREE.Vector3(-16, 38 * Math.sin(q), 38 * Math.cos(q))), 1380, 330, 'eine Wicklung', 'die Stromrichtung wechselt'); } }
  { const k = win(t, S6.kom, .4, .4); txt(t, 'komm', 'Kommutierung', 1380, 330, `500 40px ${SANS}`, INK, k); txt(t, 'komm2', 'Umschalten der Stromrichtung', 1380, 370, `400 22px ${MONO}`, DIM, k);
    const kn = win(t, [S6.kom[0] + .6, S6.stuck], .5, .4); if (kn > 0) { const p = proj(new THREE.Vector3(-4, 0, 66)), q = proj(new THREE.Vector3(-4, 0, -66)); line([p, q], ACC, 2.5, kn, [9, 8]); L('c6', [S6.kom[0] + .6, S6.stuck], q, 1380, 640, 'hier wird umgeschaltet'); } }
  L('c7', S6.stuckL, proj(new THREE.Vector3(-10, 6, 0)), 1380, 330, 'ohne Umschaltung', 'der Rotor bleibt stehen');
  // S07
  { const [x, y] = P(A.bat_face), k = Math.max(win(t, [S7.bat + .8, S7.inL[0] - .6], .5, .4), win(t, [S7.en[0], VO.S08 - .5], .4, .4), win(t, [VO.S09 + .3, S9.loss + .8], .5, .4), win(t, [VO.S12, VO.S13 - .5], .5, .4), win(t, [VO.S13, VO.S14 - .7], .5, .4)); txt(t, 'bv', '12 V', x, y + 14, `500 38px ${SANS}`, INK, k, 'center', true); }
  L('d0', S7.volt, A.bat_plus, 860, 250, '12 Volt', 'Gleichspannung'); L('d1', S7.inL, A.brush, 1440, 300, 'Kohlebürsten'); L('d2', S7.comL, A.comm, 1440, 440, 'Kommutator'); L('d3', S7.winL, A.winding, 1440, 580, 'Ankerwicklungen');
  L('d4', S7.sw, A.comm, 1440, 640, 'Kommutator', 'schaltet kontinuierlich um');
  { const k = win(t, S7.en, .4, .5), km = k * fade(t, S7.mech, .4), [bx, by] = P(A.bat_face), [sx, sy] = P(A.shaftTip); txt(t, 'en1', 'elektrische Energie', bx, 885, `500 32px ${SANS}`, AMB, k, 'center'); txt(t, 'en2', 'mechanische Energie', 1480, 885, `500 32px ${SANS}`, ACC, km, 'center'); if (km > 0) arrow([bx + 190, 875], [1290, 875], 'rgba(241,239,233,.8)', eo(seg(t, S7.mech, S7.mech + .7)) * km, 10); turnArc(26, 26, -.5, 3.6, km, ACC, 4); }
  symbol(t, ctx);
  // S09: formulas on the left
  { const x = 96, w = [S9.f1, S9.out], F = (id, s, y, px, col, w, al) => txt(t, id, s, x, y, `500 ${px}px ${MONO}`, col, win(t, w, .35, .4), al);
    txt(t, 'hi', 'hohe Stromaufnahme', x, 300, `500 40px ${SANS}`, INK, win(t, S9.big, .4, .3)); F('f1', 'P = U × I', 320, 64, INK, w); const D = (id, s, y, w) => txt(t, id, s, x + 2, y, `400 25px ${MONO}`, DIM, win(t, w)); D('lp', 'P   elektrische Leistung in Watt (W)', 395, S9.lp); D('lu', 'U   Spannung in Volt (V)', 437, S9.lu); D('li', 'I   Stromstärke in Ampere (A)', 479, S9.li);
    F('f2', 'I = P ÷ U', 420, 52, INK, [S9.f2, S9.out]); const gw = [S9.g1, S9.loss]; txt(t, 'g1', 'P = 2.000 W', x, 500, `400 28px ${MONO}`, DIM, win(t, gw)); txt(t, 'g2', 'U = 12 V', x + 260, 500, `400 28px ${MONO}`, DIM, win(t, [S9.g2, S9.loss])); F('c1', 'I = 2.000 W ÷ 12 V', 580, 34, INK, [S9.c1, S9.loss]); F('c2', 'I ≈ 166,7 A', 665, 56, ACC, [S9.c2, S9.loss]); txt(t, 'c3', 'rund 167 Ampere', x, 715, `400 28px ${SANS}`, INK, win(t, [S9.about, S9.loss]));
    // losses: electrical in = mechanical out + heat (widths schematic)
    const k = win(t, [S9.loss, S9.out], .5, .4); if (k > 0) { const y = 560, W = 640, kh = eio(seg(t, S9.heat, S9.heat + 1.2)), gr = eio(seg(t, S9.two + .4, S9.more + .4)), wIn = lerp(520, W, gr), mech = lerp(520, lerp(400, 500, gr), kh);
      txt(t, 'b1', 'aufgenommen (elektrisch)', x, y - 16, `400 24px ${SANS}`, INK, k); g.globalAlpha = k; g.fillStyle = AMB; g.fillRect(x, y, wIn, 34); const k2 = k * fade(t, S9.heat - .2, .5); g.globalAlpha = k2; g.fillStyle = ACC; g.fillRect(x, y + 110, mech, 34); g.fillStyle = WARN; g.fillRect(x + mech + 4, y + 110, Math.max(0, wIn - mech - 4), 34);
      txt(t, 'b2', 'abgegeben (mechanisch)', x, y + 94, `400 24px ${SANS}`, INK, k * fade(t, S9.mech - .3, .4)); txt(t, 'b3', 'Verluste', x + wIn, y + 178, `400 24px ${SANS}`, WARN, k2, 'right'); const kt = k * fade(t, S9.two, .4); txt(t, 'b4', '2 kW an der Welle', x, y + 178, `500 26px ${SANS}`, INK, kt); if (gr > 0) { txt(t, 'b5', 'mehr Strom nötig', x, y + 250, `500 34px ${SANS}`, AMB, k * fade(t, S9.more, .4)); } } }
  // S10: speed gauge left, three quantities right
  { const k = win(t, [S10.rpm, S10.out], .6, .5), dn = eio(seg(t, S10.k.n - .6, S10.k.n + 2.2)), upn = eo(seg(t, S10.rpm, S10.n3 + .6)), f = .75 * upn - .16 * dn; const cx = 260, cy = 480; gauge(cx, cy, 130, f, k, { n: 8 }); const kn = k * (1 - fade(t, S10.p, .4));
    const v = Math.round(3000 * upn / 10) * 10; txt(t, 'rpm', (v >= 1000 ? Math.floor(v / 1000) + '.' + String(v % 1000).padStart(3, '0') : String(v)) + ' U/min', cx, cy + 190, `500 36px ${MONO}`, INK, kn, 'center', upn < 1); txt(t, 'rpm2', 'Leerlaufdrehzahl', cx, cy + 228, `400 24px ${SANS}`, DIM, kn, 'center'); txt(t, 'rpm3', 'Drehzahl unter Last', cx, cy + 190, `400 26px ${SANS}`, INK, k * fade(t, S10.p + .5, .4), 'center');
    L('n0', S10.noLoad, A.shaftTip, 1340, 330, 'ohne Last', 'nichts angekuppelt'); L('n1', S10.torqueL, A.pump_body, 1400, 280, 'Drehmoment nötig', 'zum Antrieb der Pumpe');
    const X = 1400, rows = [['p', 'Hydraulischer Druck', 1, OIL, 'steigt'], ['m', 'Antriebsdrehmoment', 1, ACC, 'steigt'], ['i', 'Stromaufnahme', 1, AMB, 'steigt'], ['n', 'Motordrehzahl', -1, WARN, 'sinkt']]; const kp = win(t, [S10.p + .2, S10.out], .5, .5); plate(X - 40, 226, 470, 560, kp * .9);
    rows.forEach(([id, s, dir, col, wd], i) => { const y = 290 + i * 128, t0 = S10.k[id], q = kp * fade(t, t0, .4), e = eio(seg(t, t0, t0 + 2.6)); if (q <= 0) return; txt(t, 'q-' + id, s, X, y, `500 29px ${SANS}`, INK, q); txt(t, 'w-' + id, wd, X, y + 34, `400 21px ${MONO}`, col, q); trend(X + 362, y + 2, 24, dir, col, q * e); g.globalAlpha = q; g.fillStyle = 'rgba(241,239,233,.14)'; g.fillRect(X, y + 50, 390, 9); g.fillStyle = col; g.fillRect(X, y + 50, 390 * (dir > 0 ? lerp(.3, .82, e) : lerp(.8, .55, e)), 9); });
    L('n2', [S10.q, S10.sum], A.pump_out, 960, 260, 'weniger Volumenstrom', '', { align: 'right' }); }
  // S11
  L('h1', S11.loss, A.core, 1420, 330, 'Energieverluste', 'werden zu Wärme'); L('h2', S11.wind, A.winding, 1420, 330, 'Wicklungen', 'erwärmen sich stark'); duty(t);
  // S12
  L('g0', S12.volt, A.bat_face, 480, 900, 'nur 12 Volt', 'aber hohe Stromstärken');
  { const k = win(t, S12.warn, .25, .4), pu = 1 + .06 * Math.sin((t - S12.short) * 7) * Math.exp(-(t - S12.short) * .5); warnTri(1290, 200, 88 * pu, k); txt(t, 'ks', 'Kurzschluss', 1410, 205, `500 46px ${SANS}`, INK, k); txt(t, 'ks2', 'Hitze · Verbrennungen · Brand', 1411, 246, `400 22px ${MONO}`, DIM, k * fade(t, S12.heat, .4)); }
  L('g1', S12.cab, proj(new THREE.Vector3(-168, 66, 54)), 1380, 230, 'Leitungen', 'passender Querschnitt'); L('g2', S12.kon, A.kon_c, 1180, 900, 'Leistungsschütz', 'schaltet den Motorstrom'); L('g3', S12.fuse, A.fuse_c, 560, 900, 'Sicherung', 'trennt bei Überlast');
  L('g4', S12.cutL, A.bat_minus, 560, 385, 'sicher getrennt', 'keine Spannung am Motor'); { const k = win(t, S12.hyd, .5, .4), f = .62 * (1 - eio(seg(t, S12.hyd[0] + .4, S12.hyd[0] + 2.4))); gauge(1300, 200, 84, f, k, { col: OIL }); txt(t, 'hy1', 'Hydrauliksystem', 1425, 198, `500 34px ${SANS}`, INK, k); txt(t, 'hy2', 'in sicherem Zustand', 1426, 234, `400 22px ${MONO}`, DIM, k); }
  // S13: energy flow under the drive, then who influences what
  L('u1', S13.mL, A.housing, 1080, 250, 'Elektromotor'); L('u2', S13.pL, A.pump_body, 1480, 330, 'Zahnradpumpe');
  { const w = [S13.e1, S13.dep], k = win(t, w, .3, .4), B = [['elektrisch', AMB, S13.e1, 420], ['mechanisch', '#d7dade', S13.e2, 960], ['hydraulisch', OIL, S13.e3, 1500]]; B.forEach(([s, c, t0, x], i) => { const q = k * fade(t, t0, .4); plate(x - 150, 806, 300, 66, q); g.globalAlpha = q; g.fillStyle = c; g.fillRect(x - 150, 868, 300, 5); txt(t, 'en-' + i, s, x, 850, `500 32px ${SANS}`, INK, q, 'center'); if (i) arrow([B[i - 1][3] + 170, 840], [x - 170, 840], 'rgba(241,239,233,.8)', eo(seg(t, t0 - .3, t0 + .3)) * k, 10); });
    const kd = win(t, [S13.dep, S13.out], .4, .5), row = (id, y, L1, col) => L1.forEach(([s, t0, x], i) => { const q = kd * fade(t, t0, .35); txt(t, id + i, s, x, y, `500 31px ${SANS}`, INK, q, 'center'); if (i) { g.font = `500 31px ${SANS}`; const w0 = g.measureText(L1[i - 1][0]).width / 2, w1 = g.measureText(s).width / 2, d = Math.sign(x - L1[i - 1][2]); arrow([L1[i - 1][2] + d * (w0 + 18), y - 10], [x - d * (w1 + 22), y - 10], col, eo(seg(t, t0 - .2, t0 + .3)) * kd, 9); } });
    row('v', 800, [['Drehzahl', S13.dep, 480], ['Volumenstrom', S13.d1, 1440]], ACC); row('p', 875, [['Druck', S13.d2, 1440], ['Antriebsdrehmoment', S13.d3, 960], ['Belastung', S13.d4, 480]], '#7ea6ff'); }
  // S14
  L('z1', [S14.br, S14.partsEnd], A.brush, 1400, 280, 'Kohlebürsten', 'versorgen mit Strom'); L('z2', [S14.ko, S14.partsEnd], A.comm, 1400, 440, 'Kommutator', 'schaltet um'); L('z3', [VO.S14 + .5, S14.br - .1], A.magS, 1400, 640, 'Magnetfelder', 'erzeugen die Drehbewegung');
  { const w1 = S14.join + .2, k = i => win(t, [i, w1], .4, .4); txt(t, 'z4', 'Drehzahl', 1400, 330, `500 34px ${SANS}`, INK, k(S14.n)); txt(t, 'z5', 'Stromaufnahme', 1400, 400, `500 34px ${SANS}`, INK, k(S14.i)); txt(t, 'z6', 'Wärmeentwicklung', 1400, 470, `500 34px ${SANS}`, INK, k(S14.w)); txt(t, 'z7', 'abhängig von der Belastung', 1400, 540, `400 24px ${MONO}`, ACC, k(S14.l)); }
  { const a = fade(t, LOGO, .8); if (a > 0 && logo) { g.globalAlpha = a; const lw = 520, lh = lw * logo.height / logo.width; g.drawImage(logo, 960 - lw / 2, 400 - lh / 2 + (1 - a) * 10, lw, lh); txt(t, 'l1', 'Der 12-V-Gleichstrommotor · interne Schulung', 960, 630, `400 26px ${SANS}`, INK, fade(t, LOGO + .5, .6), 'center'); txt(t, 'l2', 'Darstellung schematisch', 960, 680, `400 20px ${MONO}`, DIM, fade(t, LOGO + .8, .6), 'center'); } }
  g.globalAlpha = 1;
}
