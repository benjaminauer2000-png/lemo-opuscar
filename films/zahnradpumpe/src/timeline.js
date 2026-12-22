// The single timeline, v4: the picture follows the customer's own narration (voice/aufnahme1, 9 takes).
// VO[k] = where take k starts in the film; w(k, s) = s seconds into take k (word times from voice/aufnahme1/words.json).
export const VO = { S1: 2.0, S2: 21.0, S25: 47.3, S3: 105.7, S4: 124.1, S5: 148.1, S6: 174.3, S7: 211.4, S8: 291.8 };
export const VOLEN = { S1: 17.48, S2: 24.84, S25: 56.84, S3: 17.40, S4: 22.99, S5: 24.61, S6: 35.47, S7: 78.76, S8: 32.76 };
export const w = (k, s = 0) => +(VO[k] + s).toFixed(3);
export const DUR = 331;

export const T = {
  // 1 · the AUER unit, the pump inside, then the section
  tankGlass: w('S1', 3.6), energy: w('S1', 7.5), oilUp: w('S1', 9.2), dive: w('S1', 14.4), swap: w('S1', 15.6),
  // 2 · build-up
  explode: w('S2', .4), back: w('S2', 13.2), front: w('S2', 14.2), run: w('S2', 14.0),
  // 2,5 · symbol
  sym: w('S25', 6.0), symAlone: w('S25', 49.8), symOut: w('S25', 56.4),
  // 3 · suction
  s3: w('S3'), fillIn: w('S3', 11.1),
  // 4 · transport, 5 · displacement, 6 · pressure
  s4: w('S4'), s5: w('S5'), s6: w('S6'),
  // 7 · flow rate: the unit comes back for the example, 8 · summary: back into the pump
  s7: w('S7'), aggBack: w('S7', 24.0), s8: w('S8'), aggOut: w('S8', .4), apps: w('S8', 21.8), logo: w('S8', 33.2),
  end: DUR,
};
export const TH_ARRIVE_T = T.fillIn + 1.4;   // suction oil reaches the gear chamber

// explode along the axis (z); order in which the pump is taken apart
const E = T.explode;
export const UP = { bolts: E, front: E + .25, seal: E + .45, fbush: E + .65, gears: E + .85, rear: E + 1.05, rbush: E + 1.25 };
export const UPDUR = 1.4, RETDUR = 1.1;
export const RET = { rbush: T.back, rear: T.back + .1, gears: T.back + .2, fbush: T.back + .35, seal: T.back + .45, front: T.back + .5 };
export const FRONT_BACK = {};

// gear speed in teeth per second, keyed (linear between keys); the angle is its integral.
// Slow while one oil-filled gap is carried round (4), so it reaches the pressure side as take 5 begins.
export const SPEED = [
  [0, 0], [w('S2', 14.0), 0], [w('S2', 15.2), .5],
  [w('S25', 2), .5], [w('S25', 4), .2], [w('S3', 0), .2], [w('S3', 1.6), .5],
  [w('S3', 13.4), .5], [w('S3', 14.6), .32],
  [w('S5', 1.0), .32], [w('S5', 2.4), .55], [w('S5', 15.6), .55], [w('S5', 17.2), .85],
  [w('S8', 30), .85], [DUR, .4],
];

// marks: [t0, t1]
export const LBL = {
  title: [.6, 6.2],
  pumpAgg: [w('S1', 4.4), w('S1', 14.2)], motorAgg: [w('S1', 7.5), w('S1', 14.2)], pumpHyd: [w('S1', 9.1), w('S1', 14.2)],
  parts: { body: w('S2', 3.4), gears: w('S2', 6.1), shaft: w('S2', 7.6), bush: w('S2', 8.9), inlet: w('S2', 10.4), outlet: w('S2', 11.4), t1: w('S2', 15.4) },
  h1: [w('S2', 0), w('S2', 24.9)],
  gd: [w('S2', 15.3), w('S2', 24.9)], gn: [w('S2', 21.1), w('S2', 25.7)],
  h2: [w('S25', 0), w('S25', 49.6)],
  circle: [w('S25', 10.5), w('S25', 15.4)], tri: [w('S25', 13.4), w('S25', 16.9)], filled: [w('S25', 17.0), w('S25', 21.8)],
  outward: [w('S25', 22.0), w('S25', 28.2)], lines: [w('S25', 28.8), w('S25', 33.4)], shaftS: [w('S25', 34.2), w('S25', 38.6)],
  constV: [w('S25', 40.7), w('S25', 49.6)], oneDir: [w('S25', 44.5), w('S25', 49.6)], func: [w('S25', 51.6), w('S25', 56.6)],
  h3: [w('S3', .2), w('S3', 17.6)], zones: [w('S3', 3.5), w('S6', 0)],
  leave: [w('S3', 3.6), w('S3', 10.6)], bigger: [w('S3', 6.5), w('S3', 11.4)],
  h4: [w('S4', 0), w('S4', 23.4)], ring: [w('S4', .6), w('S4', 20.4)], wall: [w('S4', 3.8), w('S4', 15.6)],
  notMid: [w('S4', 9.0), w('S4', 12.6)], meshL: [w('S4', 16.5), w('S4', 23.3)],
  h5: [w('S5', 0), w('S5', 25.7)], engage: [w('S5', .4), w('S5', 7.8)], smaller: [w('S5', 4.0), w('S5', 10.0)],
  toSys: [w('S5', 10.2), w('S5', 15.4)], disp: [w('S5', 20.3), w('S5', 25.7)],
  h6: [w('S6', 0), w('S6', 35.6)], circuit: [w('S6', .4), w('S6', 35.6)], qLbl: [w('S6', 7.8), w('S6', 15.8)],
  load: [w('S6', 11.8), w('S6', 24.6)], dbv: [w('S6', 25.0), w('S6', 35.6)],
  h7: [w('S7', 0), w('S7', 78.8)], formula: [w('S7', 12.0), w('S7', 78.8)],
  legQ: [w('S7', 15.2), w('S7', 24.4)], legV: [w('S7', 17.4), w('S7', 24.4)], legN: [w('S7', 21.6), w('S7', 24.4)],
  motor7: [w('S7', 28.0), w('S7', 78.6)], pump7: [w('S7', 29.9), w('S7', 78.6)], rpm: [w('S7', 37.6), w('S7', 78.6)],
  calc1: [w('S7', 45.2), w('S7', 78.8)], calc2: [w('S7', 50.0), w('S7', 78.8)], calc3: [w('S7', 54.0), w('S7', 78.8)],
  more: [w('S7', 57.3), w('S7', 64.2)], real1: [w('S7', 65.7), w('S7', 78.8)], real2: [w('S7', 70.5), w('S7', 78.8)], real3: [w('S7', 73.6), w('S7', 78.8)],
  sum1: [w('S8', 5.3), w('S8', 21.6)], sum2: [w('S8', 7.6), w('S8', 21.6)], sum3: [w('S8', 9.9), w('S8', 21.6)],
  sumQ: [w('S8', 11.2), w('S8', 22.9)], sumP: [w('S8', 18.4), w('S8', 22.9)],
  traits: [w('S8', 22.3), w('S8', 33.0)], apps: [w('S8', 26.6), w('S8', 33.0)],
  logo: [T.logo, DUR],
};
// pressure scene: weights land, the gauge follows (only the 180 bar setting is written as a number)
export const P6 = { flow: w('S6', 7.4), w1: w('S6', 11.9), w2: w('S6', 18.1), w3: w('S6', 28.0), reach: w('S6', 30.3), open: w('S6', 30.6), ret: w('S6', 32.4) };

// camera keys: [t, az°, el°, dist mm, target [x,y,z], fov°, view shift px]; az 0 = looking at the shaft end (+z).
// The unit's CAD sits rotated so its axis lies on the pump axis (aggregate az = this az + 90°).
const AGG_C = [-3.5, 26, -21];
export const CAM = [
  [0.0, 150, 17, 1560, AGG_C, 26, 0],
  [w('S1', 3.0), 146, 19, 1380, AGG_C, 26, 0],
  [w('S1', 9.0), 140, 18, 1180, [-3.5, 20, -12], 26, 0],
  [w('S1', 13.6), 136, 16, 950, [-2, 10, -4], 26, 0],
  [w('S1', 17.6), 108, 15, 420, [0, 0, 6], 26, 60],
  [w('S2', .4), 40, 18, 480, [0, 0, 24], 26, 160],
  [w('S2', 3.0), 56, 20, 760, [0, 0, 50], 26, 330],
  [w('S2', 12.8), 60, 21, 790, [0, 0, 50], 26, 330],
  [w('S2', 14.6), 30, 14, 380, [0, 0, 4], 26, 80],
  [w('S2', 16.2), -24, 10, 280, [0, 0, 6], 26, 0],
  [w('S2', 24.8), -26, 10, 286, [0, 0, 6], 26, 0],
  // 2,5: the pump moves to the left third, the symbol is drawn on the right
  [w('S25', 4.0), -30, 12, 330, [0, 0, 4], 26, 470],
  [w('S25', 48.6), -34, 12, 336, [0, 0, 4], 26, 470],
  [w('S25', 52.0), -38, 12, 360, [0, 0, 4], 26, 1100],
  [w('S25', 56.4), -38, 12, 360, [0, 0, 4], 26, 1100],
  // 3–5: the whole oil path, stub to stub
  [w('S3', 1.6), -30, 9, 290, [3, 10, 0], 26, 0],
  [w('S3', 17.4), -32, 8, 280, [3, 10, 0], 26, 0],
  [w('S4', 14.8), -34, 8, 276, [3, 10, 0], 26, 0],
  [w('S4', 16.6), -22, 12, 262, [0, 0, 2], 26, -110],
  [w('S4', 23.2), -22, 12, 268, [0, 0, 2], 26, -110],
  [w('S5', 1.2), -32, 8, 280, [3, 10, 0], 26, 0],
  [w('S5', 24.8), -35, 7, 276, [3, 10, 0], 26, 0],
  // 6: pull back, pump left, the circuit on the right
  [w('S6', 1.8), -34, 9, 400, [8, -2, 6], 26, 470],
  [w('S6', 35.4), -36, 9, 404, [8, -2, 6], 26, 470],
  // 7: three quarters, then out to the whole unit for the example
  [w('S7', 2.4), 20, 14, 440, [0, 0, 4], 26, -330],
  [w('S7', 23.6), 118, 18, 460, [0, 0, 4], 26, -330],
  [w('S7', 28.0), 140, 18, 1180, AGG_C, 26, -100],
  [w('S7', 78.6), 136, 18, 1160, AGG_C, 26, -100],
  // 8: back into the pump round the tank side (az rises past 180°, never past the motor), then out for the applications
  [w('S8', 1.6), 200, 16, 800, [-2, 6, -8], 26, -40],
  [w('S8', 3.3), 268, 12, 440, [2, 8, 0], 26, 0],
  [w('S8', 5.0), 330, 10, 300, [3, 10, 0], 26, 0],
  [w('S8', 21.4), 326, 9, 290, [3, 10, 0], 26, 0],
  [w('S8', 24.4), 330, 14, 520, [0, -40, 0], 26, 0],
  [w('S8', 33.0), 334, 14, 530, [0, -40, 0], 26, 0],
  [DUR, 338, 14, 560, [0, -40, 0], 26, 0],
];
