/**
 * Pure mathematical Class-A surface & dimensional blueprint for the modern WL-Generation
 * Grand Cherokee Summit Luxury 4x4 SUV.
 *
 * Authentic Grand Cherokee SUV proportions:
 *   - Commanding 2-row luxury 4x4 SUV stance: length 4.90m, width ~1.98m, roof height 1.72m
 *   - Confident SUV ground clearance (0.222m rocker) with muscular 265/50R20 SUV tires (radius 0.402m)
 *   - Upright sculpted flat-crowned hood with subtle twin power bulges & iconic forward-leaning 7-slot nose
 *   - Long crisp horizontal beltline (~1.08m) with distinctive floating gloss-black roof & sweeping chrome DLO
 *   - Full 3-window SUV greenhouse (front door + rear door + crisp trapezoidal rear quarter glass)
 *   - Exact G1-continuous wrap joins at zFrontWrap (+2.06m) and zRearWrap (-2.04m)
 *
 * Coordinate system (meters, right-handed Y-up):
 *   +Z = front bumper (+2.45m)
 *   -Z = rear bumper  (-2.45m)
 *   +Y = up (ground = 0.00m)
 *   +X = left (driver side), -X = right (passenger side)
 */

import { clamp01, DoorSpec, smoothstep, WheelSpec } from './carDimensions';

export const CHEROKEE_SPECS = {
  zFront: 2.45,
  zRear: -2.45,
  rockerY: 0.222,
  frontAxleZ: 1.48,
  rearAxleZ: -1.44,
  frontWheelRadius: 0.402,
  rearWheelRadius: 0.402,
  frontArchRadius: 0.464,
  rearArchRadius: 0.464,
  frontWheelTrackHalf: 0.876,
  rearWheelTrackHalf: 0.882,
  frontTireWidth: 0.285,
  rearTireWidth: 0.285,
  // 4 generous luxury SUV doors clearing both big wheel arches cleanly
  doorFrontZStart: 0.88,
  doorSplitZ: -0.10,
  doorRearZEnd: -0.92,
  doorGap: 0.005,
  // Exact G1-continuous wrap joins well clear of wheel arches
  zFrontWrap: 2.06,
  zRearWrap: -2.04,
} as const;

function sampleCurve(points: ReadonlyArray<readonly [number, number]>, z: number): number {
  const n = points.length;
  if (z <= points[0][0]) return points[0][1];
  if (z >= points[n - 1][0]) return points[n - 1][1];

  let i = 0;
  while (i < n - 2 && z > points[i + 1][0]) i++;

  const [z0, y0] = points[i];
  const [z1, y1] = points[i + 1];
  const h = z1 - z0;
  const t = (z - z0) / h;

  const m0 =
    i === 0
      ? (y1 - y0) / h
      : 0.5 * ((y1 - y0) / h + (y0 - points[i - 1][1]) / (z0 - points[i - 1][0]));
  const m1 =
    i === n - 2
      ? (y1 - y0) / h
      : 0.5 * ((points[i + 2][1] - y1) / (points[i + 2][0] - z1) + (y1 - y0) / h);

  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * y0 +
    (t3 - 2 * t2 + t) * h * m0 +
    (-2 * t3 + 3 * t2) * y1 +
    (t3 - t2) * h * m1
  );
}

// Iconic Grand Cherokee straight, level, architectural luxury SUV beltline (strong upright hood nose!)
const CHEROKEE_BELT_Y: ReadonlyArray<readonly [number, number]> = [
  [-2.45, 1.116], // Crisp upright WL Grand Cherokee tailgate shoulder
  [-2.04, 1.118],
  [-1.44, 1.114], // Muscular horizontal rear quarter
  [-0.92, 1.096],
  [-0.10, 1.084], // Clean straight signature Jeep SUV beltline
  [0.62, 1.082],
  [0.92, 1.084],  // Upright cowl shoulder
  [1.48, 1.080],  // Tall, level flat-crowned Grand Cherokee front fender!
  [2.06, 1.046],  // Confident upright nose taper
  [2.45, 1.012],  // Iconic high forward-leaning WL 7-slot grille brow!
];

// Tall, commanding flat-crowned Grand Cherokee hood centerline
const CHEROKEE_HOOD_CENTER_Y: ReadonlyArray<readonly [number, number]> = [
  [0.88, 1.114],
  [1.30, 1.110],
  [1.76, 1.090],
  [2.06, 1.064],
  [2.45, 1.026],
];

// Classic architectural Grand Cherokee horizontal floating roofline (flat & commanding all the way back to C/D pillar!)
const CHEROKEE_ROOF_TOP_Y: ReadonlyArray<readonly [number, number]> = [
  [-2.06, 1.662], // Crisp upright Grand Cherokee rear liftgate header
  [-1.54, 1.704],
  [-0.96, 1.720], // Flat architectural luxury SUV roof
  [-0.36, 1.722], // Peak SUV height (1.72m)
  [0.02, 1.708],
  [0.14, 1.682],  // Clean rounded windshield header transition
];

const CHEROKEE_ROOF_TOP_W: ReadonlyArray<readonly [number, number]> = [
  [-2.06, 0.676],
  [-1.50, 0.702],
  [-0.86, 0.712],
  [-0.18, 0.710],
  [0.14, 0.698],
];

// Broad, confident Grand Cherokee plan-view half-width (sleek architectural flanks + planted stance, exact G1 wrap tangents!)
const CHEROKEE_BASE_W: ReadonlyArray<readonly [number, number]> = [
  [-2.45, 0.916],
  [-2.04, 0.916],
  [-1.44, 0.952], // Confident planted rear quarter
  [-0.92, 0.934],
  [-0.10, 0.928], // Clean architectural straight SUV doors
  [0.88, 0.932],
  [1.48, 0.946],  // Confident front fender
  [2.06, 0.918],
  [2.45, 0.918],
];

export function evalCherokeeBeltY(z: number): number {
  return sampleCurve(CHEROKEE_BELT_Y, z);
}

export function evalCherokeeHoodCenterY(z: number): number {
  return sampleCurve(CHEROKEE_HOOD_CENTER_Y, z);
}

export function evalCherokeeRoofCenterY(z: number): number {
  if (z <= 0.14) {
    return sampleCurve(CHEROKEE_ROOF_TOP_Y, z);
  }
  // C1-smooth cubic Hermite fillet from windshield header (z=0.14) down raked windshield to cowl (z=0.92)
  const h = 0.92 - 0.14;
  const t = clamp01((z - 0.14) / h);
  const t2 = t * t;
  const t3 = t2 * t;
  const y0 = 1.682;
  const y1 = 1.106;
  const m0 = -0.24;
  const m1 = -0.84;
  return (
    (2 * t3 - 3 * t2 + 1) * y0 +
    (t3 - 2 * t2 + t) * h * m0 +
    (-2 * t3 + 3 * t2) * y1 +
    (t3 - t2) * h * m1
  );
}

export function evalCherokeeRoofHalfWidth(z: number): number {
  if (z <= 0.14) {
    return sampleCurve(CHEROKEE_ROOF_TOP_W, z);
  }
  const t = clamp01((z - 0.14) / (0.92 - 0.14));
  const smooth = t * t * (3 - 2 * t);
  return 0.698 + (0.832 - 0.698) * (0.45 * t + 0.55 * smooth);
}

/** Exact G1 zero-slope plan-view half-width at zFrontWrap (+2.06) and zRearWrap (-2.04) */
export function evalCherokeeBaseHalfWidth(z: number): number {
  const raw = sampleCurve(CHEROKEE_BASE_W, z);
  const baseCorner = 0.918;
  const swell = raw - baseCorner;
  const g1Fade =
    smoothstep(CHEROKEE_SPECS.zRearWrap, CHEROKEE_SPECS.zRearWrap + 0.40, z) *
    (1 - smoothstep(CHEROKEE_SPECS.zFrontWrap - 0.40, CHEROKEE_SPECS.zFrontWrap, z));
  return baseCorner + swell * g1Fade;
}

export function evalCherokeeRockerY(z: number): number {
  if (z > 1.94) {
    const t = clamp01((z - 1.94) / (CHEROKEE_SPECS.zFront - 1.94));
    return CHEROKEE_SPECS.rockerY + 0.032 * t * t; // Clean SUV front approach clearance
  }
  if (z < -1.90) {
    const t = clamp01((-1.90 - z) / (-1.90 - CHEROKEE_SPECS.zRear));
    return CHEROKEE_SPECS.rockerY + 0.048 * t * t; // Clean SUV rear departure clearance
  }
  return CHEROKEE_SPECS.rockerY;
}

/**
 * Clean architectural Grand Cherokee wheel-arch shoulder flares (+3.2cm front, +3.8cm rear)
 * decaying cleanly to 0.000 slope strictly inside zFrontWrap (+2.06) & zRearWrap (-2.04).
 */
export function evalCherokeeFenderFlare(z: number, y: number): number {
  let bulge = 0;

  const dfZ = z - CHEROKEE_SPECS.frontAxleZ;
  const dfY = y - CHEROKEE_SPECS.frontWheelRadius;
  const rFront = Math.hypot(dfZ, dfY);
  const rFInner = CHEROKEE_SPECS.frontArchRadius - 0.012;
  const rFOuter = CHEROKEE_SPECS.frontArchRadius + 0.110; // 1.48 + 0.574 = 2.054 < 2.06!
  if (rFront < rFOuter && y > 0.21 && y < 1.02) {
    const t = clamp01((rFront - rFInner) / (rFOuter - rFInner));
    const collar = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * t), 1.65);
    const vertFade = smoothstep(0.21, 0.30, y) * (1 - smoothstep(0.90, 1.02, y));
    bulge += 0.032 * collar * vertFade;
  }

  const drZ = z - CHEROKEE_SPECS.rearAxleZ;
  const drY = y - CHEROKEE_SPECS.rearWheelRadius;
  const rRear = Math.hypot(drZ, drY);
  const rRInner = CHEROKEE_SPECS.rearArchRadius - 0.012;
  const rROuter = CHEROKEE_SPECS.rearArchRadius + 0.130; // -1.44 - 0.594 = -2.034 > -2.04!
  if (rRear < rROuter && y > 0.21 && y < 1.05) {
    const t = clamp01((rRear - rRInner) / (rROuter - rRInner));
    const collar = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * t), 1.65);
    const vertFade = smoothstep(0.21, 0.30, y) * (1 - smoothstep(0.92, 1.05, y));
    bulge += 0.038 * collar * vertFade;
  }

  return bulge;
}

/** Exact inverse of evalCherokeeBodySidePoint vertical mapping for 0.000mm wheel-arch stitching */
export function cherokeeYToBodyV(z: number, y: number): number {
  const beltY = evalCherokeeBeltY(z);
  const bottomY = evalCherokeeRockerY(z);
  const totalH = Math.max(0.01, beltY - bottomY);
  const yNorm = clamp01((y - bottomY) / totalH);

  if (yNorm <= 0.86) {
    return (yNorm / 0.86) * 0.74;
  }
  const sinVal = clamp01((yNorm - 0.86) / 0.14);
  return 0.74 + 0.26 * (Math.asin(sinVal) / (Math.PI * 0.5));
}

/**
 * Evaluates the taut, architectural WL Grand Cherokee Summit luxury SUV body flank:
 * - Crisp rounded upper shoulder roll (v ∈ [0.74, 1.0])
 * - Signature crisp horizontal WL beltline character crease running cleanly head-to-tail
 * - Taut lower-door luxury recess above lower satin-black + chrome SUV rocker sill
 */
export function evalCherokeeBodySidePoint(z: number, v: number): { x: number; y: number } {
  const beltY = evalCherokeeBeltY(z);
  const bottomY = evalCherokeeRockerY(z);
  const totalH = beltY - bottomY;

  const filletStart = 0.74;
  let y: number;
  let shoulderInset: number;
  if (v <= filletStart) {
    const t = v / filletStart;
    y = bottomY + totalH * 0.86 * t;
    shoulderInset = 0;
  } else {
    const u = (v - filletStart) / (1 - filletStart);
    const ang = u * Math.PI * 0.5;
    y = bottomY + totalH * (0.86 + 0.14 * Math.sin(ang));
    shoulderInset = -0.064 * (1 - Math.cos(ang));
  }

  const baseW = evalCherokeeBaseHalfWidth(z);
  const rockerTuck = -0.052 * Math.pow(1 - smoothstep(0.0, 0.22, v), 1.45);
  const midBarrel = 0.044 * Math.sin(clamp01((v - 0.04) / 0.88) * Math.PI);

  // Signature WL Grand Cherokee crisp straight horizontal upper character crease
  const upperCrease =
    0.014 *
    smoothstep(-1.98, -1.58, z) *
    (1 - smoothstep(1.62, 1.98, z)) *
    Math.exp(-Math.pow((v - 0.71) / 0.048, 2));

  // Subtle architectural lower door sculpt above rocker cladding
  const lowerRecess =
    -0.018 *
    smoothstep(-0.98, -0.54, z) *
    (1 - smoothstep(0.54, 0.90, z)) *
    Math.exp(-Math.pow((v - 0.26) / 0.11, 2));

  const flare = evalCherokeeFenderFlare(z, y);

  const x = baseW + rockerTuck + midBarrel + shoulderInset + upperCrease + lowerRecess + flare;
  return { x, y };
}

/** Iconic WL Grand Cherokee upright, slightly forward-canting shark-nose front profile */
export function evalCherokeeFrontNoseZ(v: number): number {
  const lowerApproachTuck = -0.048 * Math.pow(1 - smoothstep(0.0, 0.24, v), 1.45);
  const bumperShelf = 0.022 * Math.exp(-Math.pow((v - 0.36) / 0.13, 2));
  // Classic WL Grand Cherokee subtle forward-canting 7-slot grille upper brow!
  const sharkGrilleBrow = 0.036 * Math.exp(-Math.pow((v - 0.76) / 0.16, 2));
  const topHoodRoll = -0.038 * Math.pow(smoothstep(0.84, 1.0, v), 1.5);
  return CHEROKEE_SPECS.zFront + lowerApproachTuck + bumperShelf + sharkGrilleBrow + topHoodRoll;
}

/** Crisp architectural WL Grand Cherokee upright tailgate & rear bumper profile */
export function evalCherokeeRearTailZ(v: number): number {
  const bumperShelf = -0.026 * Math.exp(-Math.pow((v - 0.30) / 0.13, 2));
  const lowerTuck = 0.056 * (1 - smoothstep(0.03, 0.24, v));
  const upperRoll = 0.022 * Math.pow(smoothstep(0.82, 1.0, v), 1.5);
  return CHEROKEE_SPECS.zRear + bumperShelf + lowerTuck + upperRoll;
}

/** G1/G2-continuous WL Grand Cherokee Front Horseshoe Wrap */
export function evalCherokeeFrontHorseshoe(
  t: number,
  v: number,
  zJoin: number = CHEROKEE_SPECS.zFrontWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = Math.abs(t);
  const joinPt = evalCherokeeBodySidePoint(zJoin, v);

  const theta = a * Math.PI * 0.5;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  const halfW = joinPt.x;
  const depth = Math.max(0.10, evalCherokeeFrontNoseZ(v) - zJoin);

  // Clean architectural modern SUV squircle (p = 2.48) — bold planted Jeep corners with smooth wrap!
  const p = 2.48;
  const denom = Math.pow(Math.pow(sinT, p) + Math.pow(cosT, p), 1 / p);
  const uX = sinT / denom;
  const uZ = cosT / denom;

  const noseCrown = 0.032 * Math.pow(cosT, 2.0);
  const z = zJoin + depth * uZ + noseCrown;
  const x = s * halfW * uX;
  const zClamped = Math.min(CHEROKEE_SPECS.zFront, Math.max(CHEROKEE_SPECS.zRear, z));
  const y = evalCherokeeBodySidePoint(zClamped, v).y;

  return { x, y, z };
}

/** G1/G2-continuous WL Grand Cherokee Rear Liftgate & Bumper Horseshoe Wrap */
export function evalCherokeeRearHorseshoe(
  t: number,
  v: number,
  zJoin: number = CHEROKEE_SPECS.zRearWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = Math.abs(t);
  const joinPt = evalCherokeeBodySidePoint(zJoin, v);

  const theta = a * Math.PI * 0.5;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  const halfW = joinPt.x;
  const depth = Math.max(0.10, zJoin - evalCherokeeRearTailZ(v));

  const p = 2.72;
  const denom = Math.pow(Math.pow(sinT, p) + Math.pow(cosT, p), 1 / p);
  const uX = sinT / denom;
  const uZ = cosT / denom;

  const tailCrown = -0.024 * Math.pow(cosT, 2.0);
  const z = zJoin - depth * uZ + tailCrown;
  const x = s * halfW * uX;
  const zClamped = Math.min(CHEROKEE_SPECS.zFront, Math.max(CHEROKEE_SPECS.zRear, z));
  const y = evalCherokeeBodySidePoint(zClamped, v).y;

  return { x, y, z };
}

/** Evaluates a point along the taut convex Grand Cherokee SUV greenhouse side glass */
export function evalCherokeeGreenhouseSidePoint(z: number, v: number): { x: number; y: number } {
  const belt = evalCherokeeBodySidePoint(z, 1.0);
  const roofY = evalCherokeeRoofCenterY(z) - 0.028;
  const roofW = evalCherokeeRoofHalfWidth(z);

  const y = belt.y + (roofY - belt.y) * v;
  const tumble = Math.pow(v, 1.16);
  const glassBow = 0.030 * Math.sin(v * Math.PI);
  const x = (belt.x - 0.006) * (1 - tumble) + roofW * tumble + glassBow;
  return { x, y };
}

export const CHEROKEE_DOOR_SPECS: ReadonlyArray<DoorSpec> = (() => {
  const frontHingeSide = evalCherokeeBodySidePoint(CHEROKEE_SPECS.doorFrontZStart, 0.55);
  const rearHingeSide = evalCherokeeBodySidePoint(CHEROKEE_SPECS.doorSplitZ, 0.55);

  return [
    {
      id: 'frontLeft',
      nodeName: 'Door_Front_Left',
      label: 'Front Left Door',
      side: 1,
      zFront: CHEROKEE_SPECS.doorFrontZStart - CHEROKEE_SPECS.doorGap * 0.5,
      zRear: CHEROKEE_SPECS.doorSplitZ + CHEROKEE_SPECS.doorGap * 0.5,
      hingeX: frontHingeSide.x - 0.02,
      hingeY: 0,
      hingeZ: CHEROKEE_SPECS.doorFrontZStart - 0.015,
      maxOpenRad: -1.04,
      explodeOffset: [0.60, 0.0, 0.06],
      isFront: true,
    },
    {
      id: 'frontRight',
      nodeName: 'Door_Front_Right',
      label: 'Front Right Door',
      side: -1,
      zFront: CHEROKEE_SPECS.doorFrontZStart - CHEROKEE_SPECS.doorGap * 0.5,
      zRear: CHEROKEE_SPECS.doorSplitZ + CHEROKEE_SPECS.doorGap * 0.5,
      hingeX: -(frontHingeSide.x - 0.02),
      hingeY: 0,
      hingeZ: CHEROKEE_SPECS.doorFrontZStart - 0.015,
      maxOpenRad: 1.04,
      explodeOffset: [-0.60, 0.0, 0.06],
      isFront: true,
    },
    {
      id: 'rearLeft',
      nodeName: 'Door_Rear_Left',
      label: 'Rear Left Door',
      side: 1,
      zFront: CHEROKEE_SPECS.doorSplitZ - CHEROKEE_SPECS.doorGap * 0.5,
      zRear: CHEROKEE_SPECS.doorRearZEnd + CHEROKEE_SPECS.doorGap * 0.5,
      hingeX: rearHingeSide.x - 0.02,
      hingeY: 0,
      hingeZ: CHEROKEE_SPECS.doorSplitZ - 0.015,
      maxOpenRad: -0.98,
      explodeOffset: [0.60, 0.0, -0.10],
      isFront: false,
    },
    {
      id: 'rearRight',
      nodeName: 'Door_Rear_Right',
      label: 'Rear Right Door',
      side: -1,
      zFront: CHEROKEE_SPECS.doorSplitZ - CHEROKEE_SPECS.doorGap * 0.5,
      zRear: CHEROKEE_SPECS.doorRearZEnd + CHEROKEE_SPECS.doorGap * 0.5,
      hingeX: -(rearHingeSide.x - 0.02),
      hingeY: 0,
      hingeZ: CHEROKEE_SPECS.doorSplitZ - 0.015,
      maxOpenRad: 0.98,
      explodeOffset: [-0.60, 0.0, -0.10],
      isFront: false,
    },
  ];
})();

export const CHEROKEE_WHEEL_SPECS: ReadonlyArray<WheelSpec> = [
  {
    id: 'Wheel_Front_Left',
    x: CHEROKEE_SPECS.frontWheelTrackHalf,
    y: CHEROKEE_SPECS.frontWheelRadius,
    z: CHEROKEE_SPECS.frontAxleZ,
    radius: CHEROKEE_SPECS.frontWheelRadius,
    width: CHEROKEE_SPECS.frontTireWidth,
    rimRadius: 0.272,
    side: 1,
    isRear: false,
  },
  {
    id: 'Wheel_Front_Right',
    x: -CHEROKEE_SPECS.frontWheelTrackHalf,
    y: CHEROKEE_SPECS.frontWheelRadius,
    z: CHEROKEE_SPECS.frontAxleZ,
    radius: CHEROKEE_SPECS.frontWheelRadius,
    width: CHEROKEE_SPECS.frontTireWidth,
    rimRadius: 0.272,
    side: -1,
    isRear: false,
  },
  {
    id: 'Wheel_Rear_Left',
    x: CHEROKEE_SPECS.rearWheelTrackHalf,
    y: CHEROKEE_SPECS.rearWheelRadius,
    z: CHEROKEE_SPECS.rearAxleZ,
    radius: CHEROKEE_SPECS.rearWheelRadius,
    width: CHEROKEE_SPECS.rearTireWidth,
    rimRadius: 0.272,
    side: 1,
    isRear: true,
  },
  {
    id: 'Wheel_Rear_Right',
    x: -CHEROKEE_SPECS.rearWheelTrackHalf,
    y: CHEROKEE_SPECS.rearWheelRadius,
    z: CHEROKEE_SPECS.rearAxleZ,
    radius: CHEROKEE_SPECS.rearWheelRadius,
    width: CHEROKEE_SPECS.rearTireWidth,
    rimRadius: 0.272,
    side: -1,
    isRear: true,
  },
];

/** Lowered & wider 295/45ZR20 street-track Pirelli P-Zero wheel specs for Grand Cherokee Trackhawk SRT */
export const TRACKHAWK_STANCE_DROP = 0.024;
export const TRACKHAWK_WHEEL_SPECS: ReadonlyArray<WheelSpec> = [
  {
    id: 'Wheel_Front_Left',
    x: CHEROKEE_SPECS.frontWheelTrackHalf + 0.016,
    y: 0.394,
    z: CHEROKEE_SPECS.frontAxleZ,
    radius: 0.394,
    width: 0.308,
    rimRadius: 0.284,
    side: 1,
    isRear: false,
  },
  {
    id: 'Wheel_Front_Right',
    x: -(CHEROKEE_SPECS.frontWheelTrackHalf + 0.016),
    y: 0.394,
    z: CHEROKEE_SPECS.frontAxleZ,
    radius: 0.394,
    width: 0.308,
    rimRadius: 0.284,
    side: -1,
    isRear: false,
  },
  {
    id: 'Wheel_Rear_Left',
    x: CHEROKEE_SPECS.rearWheelTrackHalf + 0.020,
    y: 0.394,
    z: CHEROKEE_SPECS.rearAxleZ,
    radius: 0.394,
    width: 0.312,
    rimRadius: 0.284,
    side: 1,
    isRear: true,
  },
  {
    id: 'Wheel_Rear_Right',
    x: -(CHEROKEE_SPECS.rearWheelTrackHalf + 0.020),
    y: 0.394,
    z: CHEROKEE_SPECS.rearAxleZ,
    radius: 0.394,
    width: 0.312,
    rimRadius: 0.284,
    side: -1,
    isRear: true,
  },
];

