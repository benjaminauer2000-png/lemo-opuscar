// The single timeline: 100 BPM, 4/4, bar = 2.4 s, 25 bars = 60 s. Picture, events and score all read these numbers.
export const BPM = 100, BEAT = 60 / BPM, BAR = BEAT * 4;
export const b = (bar, beat = 0) => +(bar * BAR + beat * BEAT).toFixed(3);

export const T = {
  title: b(1), explode: b(2), hush1: b(5), back: b(5, 2), front: b(6, 2),
  run: b(7), zones: b(7, 1), s1: b(9), s2: b(11), s3: b(13),
  hush2: b(15), size: b(15, 2), sizeBack: b(17, 3), formula: b(18), close: b(19), card: b(21), end: b(25),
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
export const SIZE_T = [b(16, 0), b(16, 1), b(16, 2), b(16, 3), b(17, 0), b(17, 1), b(17, 2)];

// gears: one tooth pitch per beat once they run (slow enough to follow one tooth gap)
export const TOOTH_PER_S = 1 / BEAT;

export const LBL = {
  title: [b(1), b(3, 2)],
  parts: { t0: b(2, 3), step: .4, t1: b(5, 1.5) },
  zones: [b(7, 1), b(9, 0)],
  s1: [b(9), b(11, .2)], s2: [b(11), b(13, .2)], s3: [b(13), b(15, .2)],
  size: [b(15, 2.5), b(18, 1)],
  formula: [b(18), b(20, 2)],
};

// camera keys: [t, az°, el°, dist mm, target [x,y,z], fov°, view shift px]; az 0 = looking at the shaft end (+z)
export const CAM = [
  [0.0, 24, 10, 150, [0, 9, 42], 24, 0],
  [b(1), 32, 15, 300, [0, 4, 12], 24, 220],
  [T.explode, 40, 18, 480, [0, 0, 24], 26, 160],
  [b(3, 2), 56, 20, 760, [0, 0, 50], 26, 330],
  [b(5, 1), 60, 21, 790, [0, 0, 50], 26, 330],
  [b(6, 1), 30, 14, 380, [0, 0, 4], 26, 80],
  [T.run - .2, -30, 9, 320, [3, -2, 0], 26, 0],
  [T.s1, -32, 8, 305, [3, -2, 0], 26, 0],
  [T.s3 + 2, -35, 7, 298, [3, -2, 0], 26, 0],
  [T.hush2 + .4, -36, 7, 298, [3, -2, 0], 26, 0],
  [b(16), 40, 28, 430, [0, 0, 0], 26, 230],
  [b(18), 46, 28, 450, [0, 0, 0], 26, 230],
  [T.close + 1, 52, 22, 520, [0, 0, 4], 26, 120],
  [T.card, 38, 18, 470, [0, 0, 6], 26, -380],
  [T.end, 22, 16, 500, [0, 0, 6], 26, -380],
];
