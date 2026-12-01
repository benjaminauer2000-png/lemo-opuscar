// The single timeline: 120 BPM, 4/4, bar = 2.0 s. Every picture hit and music cue reads these numbers.
// v3 (01.12.2026): faster cut, pressure relief + throttle in the oil path, tank volumes after the dimensions.
export const BPM = 120, BEAT = 60 / BPM, BAR = BEAT * 4;
export const b = (bar, beat = 0) => +(bar * BAR + beat * BEAT).toFixed(3);   // bar index from 0

export const T = {
  pumpIn: 0.2, shaft: b(0, 2), lblPump: b(0, 1),
  mfIn: b(1, 2), motorIn: b(1, 3), tankIn: b(2), title: b(2, 1),
  hush1: b(3, 2), explode: b(4),
  dive: b(6, 3), lift: b(7, 2), relief: b(9), hold: b(10, 2), lower: b(12), throttle: b(13, 1), flowEnd: b(14, 2),
  hush2: b(14, 2), pump: b(15), pumpBack: b(16, 2),
  pull: b(17), close: b(17), land: b(18), dims: b(18, 1),
  tank: b(19), tankBack: b(21), card: b(21, 3), end: b(24),
};
export const DUR = T.end;

// explode along the customer's own SolidWorks explode vectors (data/explode.json); stagger in the order the unit is taken apart
const E = T.explode;
export const UP = { tank: E, motor: E + .12, coil: E + .24, rv: E + .32, sv: E + .4, cv: E + .44, coup: E + .5, pump: E + .56, ret: E + .56, seal: E + .6, elbow: E + .65, filter: E + .7, bolts: E + .75 };
// for the oil the hydraulics go back together during the dive (filter first, coil last); tank and motor stay away
const R = T.dive - .8;
export const RET = { filter: R, elbow: R + .06, bolts: R + .1, pump: R + .13, ret: R + .16, seal: R + .2, coup: R + .23, cv: R + .28, sv: R + .33, rv: R + .38, coil: R + .45 };
export const DOWN = { motor: T.close + .3, tank: T.close + .7 };
export const UPDUR = 1.3, DOWNDUR = 1.0;
// during the flow the tank slides further back so the pump and its filter stand free
export const GAP = { tank: -160, motor: 420, open: [T.dive - .4, T.dive + .7], close: [T.close, T.close + 1.6] };

// pump sizes (catalogue p. 31, group 1): displacement cc/rev; the pump keeps its CAD shape (customer, 27.11.2026)
export const SIZES = [[1.1, 75.5], [2.1, 80], [3.2, 85], [4.8, 92.5], [8.0, 109.5]];
export const SIZE_T = [b(15, 1), b(15, 2), b(15, 3), b(16, 0), b(16, 1)];
// plastic tank PT-120 (catalogue p. 35): volume L → length mm; same 180 × 180 section, the body grows (customer, 01.12.2026)
export const TANKS = [[4, 200], [7, 290], [8, 335], [11, 440], [13, 550], [18, 700], [24, 1050]];
export const TANK_T = [b(19, 1), b(19, 2), b(19, 3), b(20, 0), b(20, 1), b(20, 2), b(20, 3)];

// labels: [t0, t1]
export const LBL = {
  pump: [0.4, 4.6],
  title: [b(2, 1), b(5, 2)],
  layers: { t0: b(4, 1), step: .3, t1: b(6, 3.4) },
  lift: [b(7, 2.3), b(9, 1.4)],
  relief: [b(8, 3.2), b(11, .6)],
  hold: [b(10, 1.5), b(12, 1)],
  lower: [b(11, 3.3), b(13, 3.2)],
  throttle: [b(13, .3), b(15, 1.2)],
  size: [b(15, 0), b(17, .2)],
  dimL: [b(17, 3), b(21, 2.8)], dimH: [b(18, 0), b(19, 1.6)], dimM: [b(18, .4), b(19, 2.2)], model: [b(18, 0), b(21, 2.8)],
  tank: [b(19, 0), b(21, 2.8)],
};

// camera keys: [t, az°, el°, dist mm, target [x,y,z], fov°, view shift px]
export const CAM = [
  [0.0, 214, 10, 470, [-62, 60, -4], 24, 120],
  [b(1, 1), 202, 13, 420, [-60, 60, -4], 24, 120],
  [T.mfIn, 198, 14, 440, [-55, 62, -4], 24, 110],
  [b(2, 2), 150, 19, 1340, [-78, 86, 0], 26, 0],
  [T.hush1, 156, 20, 1320, [-78, 86, 0], 26, 0],
  [T.explode, 158, 21, 1360, [-80, 88, 0], 26, 60],
  [b(5, 3), 150, 24, 1880, [-40, 82, -50], 26, 300],
  [T.dive - .2, 148, 24, 1890, [-40, 82, -50], 26, 300],
  // inside: lift and hold from the solenoid side (−z)
  [T.lift - .2, 186, 12, 640, [-62, 78, -20], 26, 250],
  [T.relief - .5, 190, 13, 630, [-62, 78, -20], 26, 250],
  // relief valve sits on the +z side: rise over the block
  [T.relief + .5, 338, 24, 600, [-30, 70, 20], 26, 250],
  [T.hold - .6, 342, 24, 590, [-30, 70, 20], 26, 250],
  [T.hold + .3, 190, 14, 620, [-60, 80, -20], 26, 250],
  [T.throttle - .5, 194, 14, 610, [-60, 80, -20], 26, 250],
  // throttle (+z side) for the end of the lowering
  [T.throttle + .4, 338, 22, 600, [-40, 80, 20], 26, 250],
  [T.hush2 + .2, 342, 22, 590, [-40, 80, 20], 26, 250],
  [T.pump + .3, 176, 22, 540, [-72, 62, -4], 26, 240],
  [T.pumpBack, 182, 22, 520, [-72, 62, -4], 26, 240],
  [T.pull + .8, 150, 24, 1360, [-78, 86, 0], 26, 0],
  [T.land, 148, 26, 1330, [-78, 84, 0], 26, 0],
  // tank volumes: pull back with the growing tank (24 L = 1050 mm)
  [T.tank + .2, 146, 26, 1360, [-110, 84, 0], 26, 0],
  [TANK_T[6] + .3, 150, 24, 2350, [-420, 90, 0], 26, 0],
  [T.tankBack + .2, 148, 25, 2300, [-400, 90, 0], 26, 0],
  [T.card, 140, 27, 1320, [-78, 84, 0], 26, 0],
  [T.end, 128, 22, 1440, [-78, 84, 0], 26, -330],
];
