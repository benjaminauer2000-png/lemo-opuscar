// The single timeline: 100 BPM, 4/4, bar = 2.4 s, 38 bars = 91.2 s. Picture, events and score all read these numbers.
export const BPM = 100, BEAT = 60 / BPM, BAR = BEAT * 4;
export const b = (bar, beat = 0) => +(bar * BAR + beat * BEAT).toFixed(3);

export const T = {
  title: b(1), explode: b(2), hush1: b(5), back: b(5, 2), front: b(6, 2),
  run: b(7), drive: b(7, 1), zones: b(9, 2), s1: b(10), s2: b(13), s3: b(16), seal: b(19), pres: b(22),
  hush2: b(25), size: b(25, 2), sizeBack: b(27, 3), formula: b(28), close: b(31), rot: b(31, 2), card: b(34), end: b(38),
};
export const DUR = T.end;

// explode along the axis (z); order in which the pump is taken apart
const E = T.explode;
export const UP = { bolts: E, front: E + .25, seal: E + .45, fbush: E + .65, gears: E + .85, rear: E + 1.05, rbush: E + 1.25 };
export const UPDUR = 1.4, RETDUR = 1.1;
// back together for the inside view: rear parts and gears first; the front cover, seal, bolts and front bushing stay away
export const RET = { rbush: T.back, rear: T.back + .1, gears: T.back + .2, fbush: T.back + .35, seal: T.back + .45, front: T.back + .5 };
// the front parts come back for the sizes (housing goes see-through) and the close
export const FRONT_BACK = { bolts: T.close };

// displacement series, group 1: cm³/rev → body length N (mm, catalogue table); gear width b = 12 + N − 70 (schematic)
export const SIZES = [[0.8, 61.5], [1.6, 64], [2.1, 66], [3.2, 70], [4.2, 74], [5.8, 80], [8.0, 88]];
export const SIZE_T = [b(26, 0), b(26, 1), b(26, 2), b(26, 3), b(27, 0), b(27, 1), b(27, 2)];

// gears: one tooth pitch per beat once they run (slow enough to follow one tooth gap)
export const TOOTH_PER_S = 1 / (2 * BEAT);   // one tooth every two beats: slow enough to follow one gap

export const LBL = {
  title: [b(1), b(3, 2)],
  parts: { t0: b(2, 3), step: .4, t1: b(5, 1.5) },
  drive: [b(7, 1), b(10, .1)],
  zones: [b(9, 2), b(10, 0)],
  s1: [b(10), b(13, .2)], s2: [b(13), b(16, .2)], s3: [b(16), b(19, .2)],
  seal: [b(19), b(22, .2)], pres: [b(22), b(25, .2)],
  size: [b(25, 2.2), b(28, 1.5)],
  formula: [b(28), b(31, 1)],
  rot: [b(30, 3.5), b(34, .3)],
};

// camera keys: [t, az°, el°, dist mm, target [x,y,z], fov°, view shift px]; az 0 = looking at the shaft end (+z)
export const CAM = [
  [0.0, 24, 10, 150, [0, 9, 42], 24, 0],
  [b(1), 32, 15, 300, [0, 4, 12], 24, 220],
  [T.explode, 40, 18, 480, [0, 0, 24], 26, 160],
  [b(3, 2), 56, 20, 760, [0, 0, 50], 26, 330],
  [b(5, 1), 60, 21, 790, [0, 0, 50], 26, 330],
  [b(6, 1), 30, 14, 380, [0, 0, 4], 26, 80],
  [T.run - .2, -24, 10, 280, [0, 0, 6], 26, 0],          // drive: closer, the gears and the shaft
  [T.zones - .4, -30, 9, 320, [3, -2, 0], 26, 0],         // the whole oil path, stub to stub
  [T.s1, -32, 8, 305, [3, -2, 0], 26, 0],
  [T.s3 + 2, -35, 7, 298, [3, -2, 0], 26, 0],
  [T.seal, -22, 12, 265, [0, 0, 2], 26, -110],              // sealing: close on the mesh and the bushings
  [T.pres - .6, -22, 12, 270, [0, 0, 2], 26, -110],
  [T.pres + .6, -34, 8, 320, [8, -2, 6], 26, -120],      // pressure: pull back, room for the gauge on the right
  [T.hush2 + .4, -36, 8, 320, [8, -2, 6], 26, -120],
  [b(26), 40, 28, 430, [0, 0, 0], 26, 230],
  [b(28), 46, 28, 450, [0, 0, 0], 26, 230],
  [T.close + .2, 40, 18, 400, [0, 2, 10], 26, 120],
  [T.rot + .6, 14, 8, 330, [0, 6, 30], 26, -260],          // direction of rotation: look on the shaft
  [T.card - .2, 12, 8, 330, [0, 6, 30], 26, -260],
  [T.card + 1, 38, 18, 470, [0, 0, 6], 26, -380],
  [T.end, 22, 16, 500, [0, 0, 6], 26, -380],
];
