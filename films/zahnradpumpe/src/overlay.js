// Marks layer, v4: anchored labels, scene headings, the ISO symbol, the pressure circuit, the formula, applications, logo.
// Every number on screen is in FACTS.md. Bottom 12 % stays free for the subtitles (burned in afterwards).
import * as THREE from 'three';
import { seg, ss, eo, eio, lerp, clamp } from '/core/lib.js';
import * as TL from './timeline.js';

const { T, LBL, P6 } = TL;
const cv = document.getElementById('ov'), g = cv.getContext('2d');
const SANS = '"Inter", sans-serif', MONO = '"JBMono", monospace';
const INK = '#f1efe9', DIM = 'rgba(241,239,233,.62)', ACC = '#4aa3ff', LINE = 'rgba(241,239,233,.75)';
const LO = '#8fd0ff', HI = '#3d7cf0', WARN = '#ff9a4a', STEEL = '#8c939b';
const RA = 20 / 12 + 10, BORE = 11.9;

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
  let wdt = g.measureText(name).width;
  if (spec) { g.fillStyle = DIM; g.font = `400 18px ${MONO}`; g.fillText(spec, nx + dx, ly + 32); wdt = Math.max(wdt, g.measureText(spec).width); }
  g.textAlign = 'left';
  if (tx > .99 && out > .99) {
    const x0 = align === 'left' ? lx : lx - wdt - 4, x1 = align === 'left' ? nx + wdt + 4 : lx;
    texts.push({ id, text: name + (spec ? ' ' + spec : ''), x0: Math.max(0, x0), y0: ly - 26, x1: Math.min(Wd, x1), y1: ly + (spec ? 38 : 12) });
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

// ---------- 2,5 · the ISO 1219 symbol ----------
const SYM = { x: 1180, y: 470, R: 132 };
function symbol(t, ctx) {
  const a = fade(t, T.sym, .3) * (1 - fade(t, T.symOut, 1.2)); if (a <= 0) return;
  const mv = eio(seg(t, T.symAlone, T.symAlone + 2.2));
  const cx = lerp(SYM.x, 960, mv), cy = SYM.y, R = SYM.R;
  const hi = w => win(t, w, .3, .3);
  const kC = hi(LBL.circle) + hi(LBL.constV) * .6, kT = Math.max(hi(LBL.tri), hi(LBL.filled), hi(LBL.oneDir) * .7), kO = hi(LBL.outward), kL = hi(LBL.lines), kS = hi(LBL.shaftS);
  // morph: the housing's front outline (from the 3D) becomes the circle
  const m = eio(seg(t, T.sym, T.sym + 1.8)), N = 64;
  const circ = i => { const an = -Math.PI / 2 + i / N * 2 * Math.PI; return [cx + R * Math.cos(an), cy + R * Math.sin(an)]; };
  let pts;
  if (m < 1 && ctx.outl) {
    // start the outline at its top point so the morph does not twist
    const o = ctx.outl; let k0 = 0; o.forEach((p, i) => { if (p[1] < o[k0][1]) k0 = i; });
    pts = [...Array(N + 1)].map((_, i) => { const p = o[(k0 + i) % o.length], c = circ(i); return [lerp(p[0], c[0], m), lerp(p[1], c[1], m)]; });
  } else pts = [...Array(N + 1)].map((_, i) => circ(i));
  g.globalAlpha = a;
  line(pts, kC > .01 ? ACC : INK, 4 + 2 * kC, a);
  if (kC > .01) line(pts, 'rgba(74,163,255,.25)', 16, a * kC);
  // triangle: inside the circle, apex on the circle at the top (pressure side), pointing outward
  const kt = eo(seg(t, T.sym + 1.5, T.sym + 2.1)), th = R * .5, tw = R * .34;
  if (kt > 0) {
    const ay = cy - R, by = ay + th * kt;
    g.globalAlpha = a; g.fillStyle = kT > .01 ? ACC : INK;
    g.beginPath(); g.moveTo(cx, ay); g.lineTo(cx - tw * kt, by); g.lineTo(cx + tw * kt, by); g.closePath(); g.fill();
    if (kT > .01) { g.globalAlpha = a * kT * .35; g.strokeStyle = ACC; g.lineWidth = 12; g.stroke(); }
  }
  // port lines: pressure up, suction down
  const kl = eo(seg(t, T.sym + 1.9, T.sym + 2.7)), Lp = 150;
  const top = [[cx, cy - R], [cx, cy - R - Lp]], bot = [[cx, cy + R], [cx, cy + R + Lp]];
  lineK(top, kL > .01 ? ACC : INK, 4 + 2 * kL, kl, a); lineK(bot, kL > .01 ? ACC : INK, 4 + 2 * kL, kl, a);
  // outward: oil runs from the triangle out along the pressure line
  if (kO > 0) { flow([[cx, cy - R + 10], [cx, cy - R - Lp]], LO, 8, a * kO, t * 60); arrow([cx + 34, cy - R - 30], [cx + 34, cy - R - 120], 'rgba(143,208,255,.9)', kO, 10); }
  // drive shaft: two parallel lines to the right, rotation arrow
  const ks = eo(seg(t, T.sym + 2.5, T.sym + 3.1)), x0 = cx + R, x1 = cx + R + 150 * ks, col = kS > .01 ? ACC : INK;
  if (ks > 0) {
    line([[x0, cy - 6], [x1, cy - 6]], col, 3 + 2 * kS, a); line([[x0, cy + 6], [x1, cy + 6]], col, 3 + 2 * kS, a);
    const ax = x0 + 80; g.globalAlpha = a * ks; g.strokeStyle = col; g.lineWidth = 3 + kS;
    g.beginPath(); g.ellipse(ax, cy, 12, 30, 0, Math.PI * .65, Math.PI * 2.1); g.stroke();
    const ex = ax + 12 * Math.cos(Math.PI * 2.1), ey = cy + 30 * Math.sin(Math.PI * 2.1);
    g.fillStyle = col; g.beginPath(); g.moveTo(ex + 9, ey + 2); g.lineTo(ex - 6, ey - 8); g.lineTo(ex - 4, ey + 10); g.closePath(); g.fill();
  }
  // links from the 3D pump to the symbol parts
  const link = (from, to, k) => { if (k <= 0) return; line([from, to], 'rgba(74,163,255,.7)', 2, a * k, [6, 8]); g.globalAlpha = a * k; g.fillStyle = ACC; g.beginPath(); g.arc(from[0], from[1], 5, 0, 7); g.fill(); };
  if (kL > 0) { link(P(ctx.A.outEnd), [cx - 4, cy - R - Lp + 4], kL); link(P(ctx.A.inEnd), [cx - 4, cy + R + Lp - 4], kL); }
  if (kS > 0) link(P(ctx.A.shaft), [x0 + 140, cy], kS);
  // labels, right column
  const LX = 1530;
  label(t, { id: 'sy-c', t0: LBL.circle[0], t1: LBL.circle[1], a: [cx + R * Math.cos(.5), cy + R * Math.sin(.5)], lx: LX, ly: 640, name: 'Kreis', spec: 'Grundform für Pumpe und Motor' });
  label(t, { id: 'sy-t', t0: LBL.tri[0], t1: LBL.tri[1], a: [cx + tw * .4, cy - R + th * .6], lx: LX, ly: 330, name: 'Dreieck', spec: 'nach außen' });
  label(t, { id: 'sy-f', t0: LBL.filled[0], t1: LBL.filled[1], a: [cx + tw * .4, cy - R + th * .6], lx: LX, ly: 330, name: 'ausgefüllt = hydraulisch', spec: 'leer = pneumatisch' });
  label(t, { id: 'sy-o', t0: LBL.outward[0], t1: LBL.outward[1], a: [cx + tw * .4, cy - R + th * .6], lx: LX, ly: 330, name: 'Pumpe', spec: 'mechanisch → hydraulisch' });
  label(t, { id: 'sy-p', t0: LBL.lines[0], t1: LBL.lines[1], a: [cx, cy - R - Lp * .7], lx: LX, ly: 200, name: 'Druckanschluss' });
  label(t, { id: 'sy-s', t0: LBL.lines[0] + .3, t1: LBL.lines[1], a: [cx, cy + R + Lp * .7], lx: LX, ly: 760, name: 'Sauganschluss' });
  label(t, { id: 'sy-w', t0: LBL.shaftS[0], t1: LBL.shaftS[1], a: [x0 + 120, cy + 8], lx: LX, ly: 560, name: 'Welle', spec: 'mechanischer Antrieb' });
  label(t, { id: 'sy-k', t0: LBL.constV[0], t1: LBL.constV[1], a: [cx + R * Math.cos(.5), cy + R * Math.sin(.5)], lx: LX, ly: 660, name: 'ohne Schrägpfeil', spec: 'konstantes Verdrängungsvolumen' });
  label(t, { id: 'sy-e', t0: LBL.oneDir[0], t1: LBL.oneDir[1], a: [cx + tw * .4, cy - R + th * .6], lx: LX, ly: 330, name: 'ein Dreieck', spec: 'eine Förderrichtung' });
  const kf = win(t, LBL.func, .5, .5);
  txt(t, 'func', 'Funktion – nicht Bauart', 960, 860, `500 34px ${SANS}`, INK, a * kf, 'center');
}

// ---------- 6 · pressure: pump → line → single-acting cylinder with load; gauge; relief valve to tank ----------
function circuit(t, ctx) {
  const a = win(t, LBL.circuit, .6, .5); if (a <= 0) return;
  const po = P(ctx.A.outEnd), pi = P(ctx.A.inEnd);
  const yL = po[1], xT = 1080, xC = 1500, yTank = 860, xV = 1260;
  const kd = eio(seg(t, LBL.circuit[0], LBL.circuit[0] + 2.2));
  // pressure line: outlet → right → up into the cylinder bottom
  const pl = [[po[0] + 8, yL], [1400, yL], [1400, 740], [xC, 740], [xC, 700]];
  const tL = Math.min(pi[0] - 50, 700);
  lineK(pl, INK, 3, kd, a);
  // suction: tank → inlet stub
  lineK([[pi[0], pi[1] + 8], [pi[0], yTank - 6]], INK, 3, kd, a);
  // tank (open reservoir symbol)
  if (kd > .5) { const k = seg(kd, .5, 1); line([[tL, yTank - 40], [tL, yTank + 20], [1440, yTank + 20], [1440, yTank - 40]], INK, 3, a * k); txt(t, 'tank', 'Tank', 1420, yTank + 6, `400 20px ${MONO}`, DIM, a * k, 'right'); }
  // relief valve branch: from the line down to the tank, through a valve box with spring
  const vb = { x: xV - 32, y: yL + 110, w: 64, h: 110 };
  lineK([[xV, yL], [xV, vb.y]], INK, 3, kd, a); lineK([[xV, vb.y + vb.h], [xV, yTank - 40]], INK, 3, kd, a);
  // flow: Q along the line while the pump runs; return through the valve once it opens
  const open = eio(seg(t, P6.open, P6.open + .8));
  const rise = (() => {   // piston travel 0..1: rises with flow, pauses at each new load, stops at the relief setting
    const f = x => clamp(x);
    return .12 * f((t - P6.flow) / 3) + .14 * f((t - P6.w1 - 1.2) / 3.5) + .16 * f((t - P6.w2 - 1.2) / 4) + 0 * f(t - P6.w3);
  })();
  const pRel = (() => {   // gauge in fractions of the 180 bar setting
    const k1 = ss(seg(t, P6.w1, P6.w1 + 1.0)), k2 = ss(seg(t, P6.w2, P6.w2 + 1.0)), k3 = ss(seg(t, P6.w3 + .6, P6.reach));
    return .06 * ss(seg(t, P6.flow, P6.flow + 1)) + .29 * k1 + .3 * k2 + .35 * k3;
  })();
  const qa = a * seg(t, P6.flow, P6.flow + .8);
  const moving = 1 - open;
  flow(pl, LO, 7, qa * (1 - .7 * open), t * 70 * (1 - .9 * open));
  if (open > 0) flow([[xV, yL], [xV, yTank - 40]], LO, 7, a * open, t * 70);
  // valve box: poppet + spring, opens at the setting
  if (kd > .6) {
    const k = seg(kd, .6, 1), hv = win(t, LBL.dbv, .4, .4);
    g.globalAlpha = a * k; g.fillStyle = 'rgba(14,15,17,.85)'; g.fillRect(vb.x, vb.y, vb.w, vb.h);
    g.strokeStyle = hv > .01 ? ACC : INK; g.lineWidth = 3; g.strokeRect(vb.x, vb.y, vb.w, vb.h);
    const gap = 26 * open;   // poppet lifts off the seat
    g.fillStyle = INK; g.beginPath(); g.moveTo(xV - 16, vb.y + 22 + gap); g.lineTo(xV + 16, vb.y + 22 + gap); g.lineTo(xV, vb.y + 8 + gap); g.closePath(); g.fill();
    const s0 = vb.y + 28 + gap, s1 = vb.y + vb.h - 8, n = 7; const zz = [[xV, s0]];
    for (let i = 1; i < n * 2; i++) zz.push([xV + (i % 2 ? 14 : -14), s0 + (s1 - s0) * i / (n * 2)]); zz.push([xV, s1]);
    line(zz, DIM, 2, a * k);
    // the adjustment arrow through the spring (set value)
    line([[xV - 26, vb.y + vb.h - 10], [xV + 26, vb.y + 30]], hv > .01 ? ACC : DIM, 2, a * k);
  }
  // gauge on the line
  const gx = xT, gy = yL - 130, R = 52;
  if (kd > .4) {
    const k = seg(kd, .4, .9);
    line([[gx, yL], [gx, gy + R]], INK, 3, a * k);
    const a0 = Math.PI * .75, a1 = Math.PI * 2.25, SC = 250, an = a0 + (a1 - a0) * pRel * 180 / SC, aS = a0 + (a1 - a0) * 180 / SC;
    g.globalAlpha = a * k; g.fillStyle = 'rgba(14,15,17,.85)'; g.beginPath(); g.arc(gx, gy, R + 8, 0, 7); g.fill();
    g.strokeStyle = 'rgba(241,239,233,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(gx, gy, R, a0, a1); g.stroke();
    for (let i = 0; i <= 10; i++) { const q = a0 + (a1 - a0) * i / 10; line([[gx + Math.cos(q) * (R - 8), gy + Math.sin(q) * (R - 8)], [gx + Math.cos(q) * R, gy + Math.sin(q) * R]], DIM, 2, a * k); }
    line([[gx + Math.cos(aS) * (R - 14), gy + Math.sin(aS) * (R - 14)], [gx + Math.cos(aS) * (R + 6), gy + Math.sin(aS) * (R + 6)]], WARN, 4, a * k);
    g.globalAlpha = a * k; g.strokeStyle = ACC; g.lineWidth = 6; g.beginPath(); g.arc(gx, gy, R, a0, an); g.stroke();
    line([[gx, gy], [gx + Math.cos(an) * (R - 10), gy + Math.sin(an) * (R - 10)]], INK, 3, a * k);
    const atSet = fade(t, P6.reach - .1, .3);
    txt(t, 'gauge', '180 bar', gx + R + 18, gy + 8, `500 24px ${MONO}`, INK, a * k * atSet, 'left', true);
  }
  // cylinder (single-acting, upright): barrel, oil below the piston, rod, platform, loads
  if (kd > .7) {
    const k = seg(kd, .7, 1), bw = 120, bTop = 420, bBot = 700, stroke = 230;
    const py = bBot - 40 - rise * stroke;   // piston face
    g.globalAlpha = a * k;
    g.fillStyle = 'rgba(14,15,17,.7)'; g.fillRect(xC - bw / 2, bTop, bw, bBot - bTop);
    g.fillStyle = 'rgba(31,95,214,.85)'; g.fillRect(xC - bw / 2 + 4, py, bw - 8, bBot - py - 4);   // oil
    flow([[xC, bBot + 30], [xC, py + 10]], LO, 5, a * k * qa * moving * .8, t * 50);
    g.fillStyle = STEEL; g.fillRect(xC - bw / 2 + 4, py - 22, bw - 8, 22);                       // piston
    g.fillRect(xC - 14, py - 22 - stroke - 70 + (bBot - 40 - py) * 0, 28, 0);
    const rodTop = py - 22 - 250; g.fillRect(xC - 14, rodTop, 28, py - 22 - rodTop);              // rod
    g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(xC - bw / 2, bTop, bw, bBot - bTop);
    g.fillStyle = 'rgba(14,15,17,.9)'; g.fillRect(xC - bw / 2 - 2, bTop - 6, bw + 4, 8);
    // platform + loads
    const plY = rodTop; g.fillStyle = INK; g.fillRect(xC - 110, plY - 10, 220, 10);
    const drop = (tw, i) => { const d = eo(seg(t, tw - .5, tw)); if (d <= 0) return; const hgt = 46, yb = plY - 10 - i * (hgt + 4); g.globalAlpha = a * k * d; g.fillStyle = '#3a3d42'; g.fillRect(xC - 80, yb - hgt - (1 - d) * 160, 160, hgt); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(xC - 80, yb - hgt - (1 - d) * 160, 160, hgt); };
    drop(P6.w1, 0); drop(P6.w2, 1); drop(P6.w3, 2);
    g.globalAlpha = a * k;
    label(t, { id: 'c-load', t0: LBL.load[0], t1: LBL.load[1], a: [xC + 80, plY - 30], lx: 1660, ly: plY - 120, name: 'Last', spec: 'Widerstand' });
  }
  label(t, { id: 'c-q', t0: LBL.qLbl[0], t1: LBL.qLbl[1], a: [(po[0] + xT) / 2, yL], lx: (po[0] + xT) / 2 - 40, ly: yL + 90, name: 'Volumenstrom Q' });
  label(t, { id: 'c-dbv', t0: LBL.dbv[0], t1: LBL.dbv[1], a: [vb.x, vb.y + vb.h / 2], lx: vb.x - 60, ly: vb.y + 40, name: 'Druckbegrenzungsventil', spec: 'eingestellt auf 180 bar', align: 'right' });
}

// ---------- 8 · application pictograms (line art) ----------
function picto(i, cx, cy, k) {
  g.globalAlpha = k; g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round'; g.lineCap = 'round';
  const L = pts => { g.beginPath(); pts.forEach((p, j) => j ? g.lineTo(cx + p[0], cy + p[1]) : g.moveTo(cx + p[0], cy + p[1])); g.stroke(); };
  const C = (x, y, r) => { g.beginPath(); g.arc(cx + x, cy + y, r, 0, 7); g.stroke(); };
  const cyl = (p, q) => { g.strokeStyle = ACC; g.lineWidth = 6; L([p, q]); g.strokeStyle = INK; g.lineWidth = 3; };
  if (i === 0) {        // tipping trailer: chassis, wheels, drawbar, bed tipped back, cylinder
    L([[-110, 30], [90, 30]]); L([[-110, 30], [-140, 40]]); C(40, 48, 16); C(76, 48, 16);
    L([[90, 22], [-90, -40], [-104, -2], [76, 52 - 30]]); L([[-90, -40], [90, 22]]);
    g.beginPath(); g.moveTo(cx + 90, cy + 22); g.lineTo(cx - 90, cy - 40); g.lineTo(cx - 100, cy - 6); g.lineTo(cx + 80, cy + 30); g.closePath(); g.stroke();
    cyl([-30, 30], [-50, -16]);
  } else if (i === 1) { // scissor lift: base, wheels, scissors, platform with rails
    L([[-90, 40], [90, 40]]); C(-70, 52, 10); C(70, 52, 10);
    L([[-70, 40], [70, -30]]); L([[70, 40], [-70, -30]]);
    L([[-90, -30], [90, -30]]); L([[-90, -30], [-90, -60]]); L([[90, -30], [90, -60]]); L([[-90, -60], [90, -60]]);
    cyl([-40, 40], [20, 0]);
  } else if (i === 2) { // dock leveller: dock, ramp plate with lip onto the truck bed
    L([[-140, 60], [-140, 0], [-20, 0]]); L([[-20, 0], [-20, 60]]);
    L([[-20, 0], [70, 10], [86, 18]]);
    L([[70, 18], [140, 18], [140, -60], [70, -60], [70, 18]]); C(110, 40, 14);
    cyl([-60, 50], [0, 4]);
    g.strokeStyle = INK; L([[-120, 60], [-20, 60]]);
  } else {              // snow plough: truck, angled blade in front
    L([[-50, 30], [110, 30]]); C(-20, 46, 15); C(80, 46, 15);
    L([[-50, 30], [-50, -10], [-20, -10], [-10, -46], [40, -46], [40, -10], [110, -10], [110, 30]]);
    g.beginPath(); g.moveTo(cx - 120, cy - 30); g.quadraticCurveTo(cx - 96, cy + 4, cx - 112, cy + 44); g.stroke();
    cyl([-50, 14], [-104, 0]);
  }
  g.lineCap = 'butt';
}

export function drawOverlay(t, cam, ctx) {
  CAM = cam; Wd = ctx.W; Hd = ctx.H; texts = [];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, Wd, Hd); g.textBaseline = 'alphabetic';
  const { A, AA } = ctx;
  // title
  {
    const a = win(t, LBL.title, .6, .5);
    if (a > 0) { g.globalAlpha = a; g.fillStyle = ACC; g.fillRect(98, 118, 46 * eo(seg(t, LBL.title[0], LBL.title[0] + .6)), 4); }
    txt(t, 'title', 'Die Außenzahnradpumpe', 96, 190, `500 50px ${SANS}`, INK, a);
    txt(t, 'title2', 'Aufbau · Funktion · Berechnung', 98, 230, `400 20px ${MONO}`, DIM, a);
  }
  // 1 · the unit
  label(t, { id: 'a-p', t0: LBL.pumpAgg[0], t1: LBL.pumpAgg[1], a: P(AA.pump), lx: 1470, ly: 460, name: 'Zahnradpumpe', spec: 'im Öltank des Aggregats' });
  label(t, { id: 'a-m', t0: LBL.motorAgg[0], t1: LBL.motorAgg[1], a: P(AA.motor), lx: 1470, ly: 640, name: 'Elektromotor', spec: 'mechanische Energie' });
  label(t, { id: 'a-o', t0: LBL.pumpHyd[0], t1: LBL.pumpHyd[1], a: P(AA.P), lx: 1470, ly: 280, name: 'Hydrauliköl', spec: 'hydraulische Energie' });
  // 2 · build-up
  heading(t, LBL.h1, '1', 'Aufbau');
  {
    const LP = LBL.parts;
    const items = [
      { id: 'body', a: A.bodyTop, name: 'Pumpengehäuse' }, { id: 'gears', a: A.gears, name: 'Zahnräder' },
      { id: 'shaft', a: A.shaftTip, name: 'Antriebswelle' }, { id: 'bush', a: A.bush, name: 'Lagerung', spec: 'Lagerbuchsen' },
      { id: 'inlet', a: A.inHole, name: 'Sauganschluss', spec: 'im Enddeckel' }, { id: 'outlet', a: A.outHole, name: 'Druckanschluss', spec: 'im Frontdeckel' },
    ];
    if (t > LP.body - .05 && t < LP.t1 + .1) {
      const pts = items.map(o => P(o.a)), order = items.map((o, i) => i).sort((i, j) => pts[i][1] - pts[j][1]);
      const ys = [230, 335, 440, 545, 650, 755];
      order.forEach((i, r) => label(t, { id: 'p-' + items[i].id, t0: LP[items[i].id], t1: LP.t1, a: pts[i], lx: 1440, ly: ys[r], idx: String(i + 1).padStart(2, '0'), name: items[i].name, spec: items[i].spec }));
    }
  }
  {
    const kd = win(t, LBL.gd, .5, .4), kn = win(t, LBL.gn, .5, .4);
    if (kd > 0) arc3(wp(A.gD), RA + 5, 2.6, .5, kd, ACC);
    if (kn > 0) arc3(wp(A.gN), RA + 5, -2.6, -.5, kn, ACC);
    label(t, { id: 'gd', t0: LBL.gd[0], t1: LBL.gd[1], a: P(A.gD), lx: 1380, ly: 290, name: 'treibendes Rad', spec: 'über die Antriebswelle' });
    label(t, { id: 'gn', t0: LBL.gn[0], t1: LBL.gn[1], a: P(A.gN), lx: 1380, ly: 790, name: 'getriebenes Rad', spec: 'dreht gegenläufig' });
  }
  // 2,5 · symbol
  heading(t, LBL.h2, '2', 'Schaltzeichen');
  symbol(t, ctx);
  // 3–5 · ports
  const meshK = win(t, LBL.meshL, .5, .4);
  {
    const zin = win(t, LBL.zones, .4, .6) * (1 - meshK) * (1 - win(t, LBL.circuit, .5, .5));
    if (zin > 0) {
      const pi = P(A.inEnd), po = P(A.outEnd), L = [pi[0] - 34, pi[1]], R = [po[0] + 34, po[1]];
      g.globalAlpha = zin; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(pi[0] - 8, pi[1]); g.lineTo(L[0], L[1]); g.moveTo(po[0] + 8, po[1]); g.lineTo(R[0], R[1]); g.stroke();
      txt(t, 'zs', 'Saugseite', L[0] - 10, L[1] - 4, `500 31px ${SANS}`, INK, zin, 'right');
      txt(t, 'zs2', 'vom Tank', L[0] - 10, L[1] + 26, `400 18px ${MONO}`, DIM, zin, 'right');
      txt(t, 'zd', 'Druckseite', R[0] + 10, R[1] - 4, `500 31px ${SANS}`, INK, zin);
      txt(t, 'zd2', 'zum Verbraucher', R[0] + 10, R[1] + 26, `400 18px ${MONO}`, DIM, zin);
    }
  }
  heading(t, LBL.h3, '3', 'Ansaugen');
  {
    const k = win(t, LBL.leave, .4, .4);
    if (k > 0) { arc3(wp(A.gD), RA + 3, -Math.PI / 2 - .18, -Math.PI / 2 - 1.0, k, LO); arc3(wp(A.gN), RA + 3, Math.PI / 2 + .18, Math.PI / 2 + 1.0, k, LO); }
    label(t, { id: 'big', t0: LBL.bigger[0], t1: LBL.bigger[1], a: P(A.suction), lx: 470, ly: 330, name: 'Raum wird größer', spec: 'Druck sinkt', align: 'right' });
  }
  heading(t, LBL.h4, '4', 'Transport');
  {
    if (ctx.lead) { const k = win(t, LBL.ring, .3, .4); if (k > 0) { const [x, y] = P(A.gap); g.globalAlpha = k; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 30, 0, 7); g.stroke(); } }
    const kw = win(t, LBL.wall, .6, .5) * (.75 + .25 * Math.sin(t * 5) * fade(t, TL.w('S4', 12.4), .4));
    if (kw > 0) { arc3(wp(A.gD), BORE + 3.2, Math.PI - .35, .35, kw, ACC); arc3(wp(A.gN), BORE + 3.2, -Math.PI + .35, -.35, kw, ACC); }
    const kn = win(t, LBL.notMid, .3, .4);
    if (kn > 0) {
      const [mx, my] = P(A.meshPt);
      arrow([mx - 120, my], [mx + 120, my], 'rgba(255,154,74,.8)', kn, 14);
      const c = fade(t, LBL.notMid[0] + .7, .3), s = 26;
      line([[mx - s, my - s], [mx + s, my + s]], '#ff5a3c', 7, kn * c); line([[mx - s, my + s], [mx + s, my - s]], '#ff5a3c', 7, kn * c);
    }
    label(t, { id: 'mesh', t0: LBL.meshL[0], t1: LBL.meshL[1], a: P(A.meshPt), lx: 1500, ly: 560, name: 'Zahneingriff', spec: 'trennt Saug- und Druckseite' });
  }
  heading(t, LBL.h5, '5', 'Verdrängung', 'Die Zahnradpumpe ist eine Verdrängerpumpe.', LBL.disp[0]);
  {
    const k = win(t, LBL.engage, .4, .4);
    if (k > 0) { arc3(wp(A.gD), RA + 3, -Math.PI / 2 + 1.0, -Math.PI / 2 + .18, k, HI); arc3(wp(A.gN), RA + 3, Math.PI / 2 - 1.0, Math.PI / 2 - .18, k, HI); }
    label(t, { id: 'small', t0: LBL.smaller[0], t1: LBL.smaller[1], a: P(A.pressure), lx: 1460, ly: 330, name: 'Raum wird kleiner', spec: 'Öl wird verdrängt' });
    const ks = win(t, LBL.toSys, .4, .4);
    if (ks > 0) { const p0 = proj(new THREE.Vector3(23, 0, 86)), p1 = proj(new THREE.Vector3(23, 0, 120)); arrow(p0, p1, 'rgba(61,124,240,.95)', eo(seg(t, LBL.toSys[0], LBL.toSys[0] + .8)) * ks, 18); }
  }
  // 6 · pressure
  heading(t, LBL.h6, '6', 'Druck');
  circuit(t, ctx);
  // 7 · flow rate
  heading(t, LBL.h7, '7', 'Volumenstrom');
  {
    const x = 96, kf = win(t, LBL.formula, .5, .4);
    txt(t, 'f', 'Q = V × n', x, 330, `500 64px ${MONO}`, INK, kf);
    txt(t, 'lq', 'Q   Volumenstrom', x + 2, 400, `400 24px ${MONO}`, DIM, win(t, LBL.legQ));
    txt(t, 'lv', 'V   Verdrängungsvolumen pro Umdrehung', x + 2, 440, `400 24px ${MONO}`, DIM, win(t, LBL.legV));
    txt(t, 'ln', 'n   Drehzahl', x + 2, 480, `400 24px ${MONO}`, DIM, win(t, LBL.legN));
    txt(t, 'c1', 'Q = 3,2 cm³/U × 3.000 U/min', x, 430, `500 30px ${MONO}`, INK, win(t, LBL.calc1));
    txt(t, 'c2', 'Q = 9.600 cm³/min', x, 490, `500 30px ${MONO}`, INK, win(t, LBL.calc2));
    txt(t, 'c3', 'Q = 9,6 l/min', x, 560, `500 44px ${MONO}`, ACC, win(t, LBL.calc3));
    txt(t, 'c3b', 'theoretisch', x + 360, 560, `400 20px ${MONO}`, DIM, win(t, LBL.calc3));
    txt(t, 'mo', 'n ↑  oder  V ↑   →   Q ↑', x, 650, `400 26px ${MONO}`, INK, win(t, LBL.more));
    txt(t, 'r1', 'unter Last: Drehzahl sinkt', x, 650, `400 26px ${SANS}`, INK, win(t, LBL.real1));
    txt(t, 'r2', 'dazu: interne Leckagen', x, 692, `400 26px ${SANS}`, INK, win(t, LBL.real2));
    txt(t, 'r3', 'Q tatsächlich < 9,6 l/min', x, 750, `500 30px ${MONO}`, WARN, win(t, LBL.real3));
    label(t, { id: 'm7', t0: LBL.motor7[0], t1: LBL.motor7[1], a: P(AA.motor), lx: 1580, ly: 720, name: 'Gleichstrommotor', spec: '12 V' });
    label(t, { id: 'p7', t0: LBL.pump7[0], t1: LBL.pump7[1], a: P(AA.pump), lx: 1580, ly: 300, name: 'Zahnradpumpe', spec: 'V = 3,2 cm³/U' });
    label(t, { id: 'n7', t0: LBL.rpm[0], t1: LBL.rpm[1], a: P(AA.shaft), lx: 1580, ly: 510, name: 'Leerlaufdrehzahl', spec: 'n = 3.000 U/min · ohne Last' });
  }
  // 8 · summary
  heading(t, [T.s8 + .6, LBL.sumP[1]], '', 'Zusammenfassung');
  {
    label(t, { id: 's1', t0: LBL.sum1[0], t1: LBL.sum1[1], a: P(A.inEnd), lx: 440, ly: 470, idx: '01', name: 'Ansaugen', align: 'right' });
    label(t, { id: 's2', t0: LBL.sum2[0], t1: LBL.sum2[1], a: P(A.gears), lx: 1460, ly: 300, idx: '02', name: 'Transportieren' });
    label(t, { id: 's3', t0: LBL.sum3[0], t1: LBL.sum3[1], a: P(A.outEnd), lx: 1460, ly: 790, idx: '03', name: 'Verdrängen' });
    txt(t, 'sq', 'Volumenstrom   Q = V × n', 98, 262, `400 26px ${MONO}`, INK, win(t, LBL.sumQ));
    txt(t, 'sp', 'Druck          entsteht am Widerstand im System', 98, 302, `400 26px ${MONO}`, INK, win(t, LBL.sumP));
    // traits and applications
    const kt = win(t, LBL.traits, .4, .5);
    const tr = ['einfach', 'kompakt', 'robust'], tt = [TL.w('S8', 22.3), TL.w('S8', 24.0), TL.w('S8', 25.9)];
    tr.forEach((s, i) => txt(t, 'tr' + i, s, 760 + i * 200, 610, `500 34px ${SANS}`, i ? INK : INK, kt * fade(t, tt[i], .35), 'center'));
    tr.slice(1).forEach((s, i) => { const k = kt * fade(t, tt[i + 1], .35); if (k > 0) { g.globalAlpha = k; g.fillStyle = ACC; g.beginPath(); g.arc(860 + i * 200, 598, 4, 0, 7); g.fill(); } });
    const ka = win(t, LBL.apps, .5, .5), names = ['Kippanhänger', 'Hebebühnen', 'Überladebrücken', 'Schneepflüge'];
    names.forEach((n, i) => {
      const k = ka * fade(t, LBL.apps[0] + i * .45, .4); if (k <= 0) return;
      const cx = 420 + i * 360; picto(i, cx, 760 + (1 - k) * 12, k);
      txt(t, 'ap' + i, n, cx, 880, `500 26px ${SANS}`, INK, k, 'center');
    });
  }
  // end card: the AUER logo
  {
    const a = fade(t, T.logo, .8); if (a > 0 && logo) {
      g.globalAlpha = a; const lw = 520, lh = lw * logo.height / logo.width; g.drawImage(logo, 960 - lw / 2, 380 - lh / 2 + (1 - a) * 10, lw, lh);
      txt(t, 'l1', 'Die Außenzahnradpumpe · interne Schulung', 960, 610, `400 26px ${SANS}`, INK, fade(t, T.logo + .5, .6), 'center');
      txt(t, 'l2', 'Darstellung schematisch', 960, 660, `400 18px ${MONO}`, 'rgba(241,239,233,.5)', fade(t, T.logo + .8, .6), 'center');
    }
  }
  g.globalAlpha = 1;
}
