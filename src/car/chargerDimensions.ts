/**
 * Pure mathematical Class-A surface & dimensional blueprint for the 2020-2023 Dodge Charger
 * SRT Hellcat Widebody 4-Door Muscle Sedan (LD Gen proportions).
 *
 * Authentic Charger Widebody proportions:
 *   - Tall, muscular, assertive front fenders clearing cleanly above the front tires (y ~0.885m)
 *   - Long, taut, gently sloped SRT hood terminating at a crisp horizontal brow (y ~0.78m)
 *   - Broad, planted, gently swept aerodynamic nose (p = 2.62, +5.2cm center sweep — NOT pointy, NOT flat)
 *   - Deep sculpted wedge side door scallop + muscular kicked-up rear haunch
 *   - Sleek 4-door coupe-sedan greenhouse + distinct 80cm 3-box notched sedan trunk deck
 *
 * Coordinate system (meters, right-handed Y-up):
 *   +Z = front bumper (+2.54m)
 *   -Z = rear bumper  (-2.54m)
 *   +Y = up (ground = 0.00m)
 *   +X = left (driver side), -X = right (passenger side)
 */

import { clamp01, DoorSpec, smoothstep, WheelSpec } from './carDimensions';

export const CHARGER_SPECS = {
  zFront: 2.54,
  zRear: -2.54,
  rockerY: 0.145,
  frontAxleZ: 1.50,
  rearAxleZ: -1.52,
  frontWheelRadius: 0.360,
  rearWheelRadius: 0.366,
  frontArchRadius: 0.410,
  rearArchRadius: 0.418,
  frontWheelTrackHalf: 0.892,
  rearWheelTrackHalf: 0.912,
  frontTireWidth: 0.305,
  rearTireWidth: 0.335,
  // Long true 4-door sport-sedan door spans
  doorFrontZStart: 0.86,
  doorSplitZ: -0.14,
  doorRearZEnd: -1.04,
  doorGap: 0.005,
  // Smooth front & rear wrap joins well clear of wheel arches (zero fender cliff or pinch!)
  zFrontWrap: 2.14,
  zRearWrap: -2.14,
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

// Authentic 2020-2023 Charger SRT Widebody beltline:
// Muscular rear deck -> taut horizontal sedan doors -> strong front fender clearing front tire cleanly -> sleek aggressive brow!
const CHARGER_BELT_Y: ReadonlyArray<readonly [number, number]> = [
  [-2.54, 0.942], // Muscular Charger rear tail
  [-2.20, 0.962], // Flat notched sedan trunk shoulder
  [-1.72, 0.966], // Athletic rear hip rise
  [-1.15, 0.935],
  [-0.30, 0.896], // Clean taut 4-door beltline
  [0.55, 0.890],
  [0.98, 0.890],  // Strong cowl shoulder
  [1.50, 0.876],  // Muscular front fender arch clearing front tire (0.72m) by a clean 15.6cm
  [2.14, 0.810],  // Smooth confident Charger forward taper (zero boxy slab or droopy collapse!)
  [2.54, 0.748],  // Sleek, assertive Charger upper grille brow (cleanly above tire top 0.72m!)
];

const CHARGER_HOOD_CENTER_Y: ReadonlyArray<readonly [number, number]> = [
  [0.86, 0.922], // Cowl center
  [1.30, 0.912],
  [1.72, 0.878],
  [2.14, 0.824],
  [2.54, 0.758], // Sleek sculpted Charger SRT hood nose edge rolling cleanly into upper brow
];

// Clear 3-box notched Charger sedan trunk deck (z ∈ [-2.54, -1.74] = 80cm distinct muscular deck!)
const CHARGER_TRUNK_CENTER_Y: ReadonlyArray<readonly [number, number]> = [
  [-2.54, 0.964],
  [-2.30, 0.976],
  [-2.00, 0.984],
  [-1.74, 0.992],
];

// Sleek, steeply raked 4-door Charger coupe-sedan greenhouse
const CHARGER_ROOF_Y: ReadonlyArray<readonly [number, number]> = [
  [-1.74, 0.992], // Rear glass meets distinct sedan trunk deck
  [-1.40, 1.158],
  [-1.02, 1.298], // Full 4-door rear headroom
  [-0.52, 1.350], // Low taut arched sedan roof peak
  [-0.08, 1.334],
  [0.20, 1.280],  // Windshield header
  [0.90, 0.916],  // Sleek raked windshield cowl base
];

const CHARGER_ROOF_W: ReadonlyArray<readonly [number, number]> = [
  [-1.74, 0.778],
  [-1.32, 0.728],
  [-0.90, 0.672],
  [-0.36, 0.648],
  [0.16, 0.656],
  [0.90, 0.794],
];

// Planted wide Charger shoulders with smooth level tangents at wrap joins (zero fender pinch!)
const CHARGER_BASE_W: ReadonlyArray<readonly [number, number]> = [
  [-2.54, 0.954], // Level G1-continuous tangent into rear wrap join (zero vertical ridge!)
  [-2.14, 0.954],
  [-1.52, 0.978], // Wide muscular rear haunches
  [-1.02, 0.954],
  [-0.14, 0.936], // Taut sedan waist
  [0.86, 0.946],
  [1.50, 0.962],  // Wide front widebody fender stance
  [2.14, 0.958],  // Level G1-continuous tangent into front wrap join (zero vertical crease!)
  [2.54, 0.958],
];

export function evalChargerBeltY(z: number): number {
  return sampleCurve(CHARGER_BELT_Y, z);
}

export function evalChargerHoodCenterY(z: number): number {
  return sampleCurve(CHARGER_HOOD_CENTER_Y, z);
}

export function evalChargerTrunkCenterY(z: number): number {
  return sampleCurve(CHARGER_TRUNK_CENTER_Y, z);
}

export function evalChargerRoofCenterY(z: number): number {
  return sampleCurve(CHARGER_ROOF_Y, z);
}

export function evalChargerRoofHalfWidth(z: number): number {
  return sampleCurve(CHARGER_ROOF_W, z);
}

export function evalChargerBaseHalfWidth(z: number): number {
  return sampleCurve(CHARGER_BASE_W, z);
}

export function evalChargerRockerY(z: number): number {
  if (z > 1.94) {
    const t = clamp01((z - 1.94) / (CHARGER_SPECS.zFront - 1.94));
    return 0.145 - 0.008 * Math.sin(t * Math.PI) + 0.010 * t * t;
  }
  if (z < -1.94) {
    const t = clamp01((-1.94 - z) / (-1.94 - CHARGER_SPECS.zRear));
    return 0.146 + 0.068 * t * t;
  }
  return CHARGER_SPECS.rockerY;
}

/**
 * Smooth concentric OEM Charger Widebody fender flares (+8.6cm front, +10.6cm rear)
 * blending smoothly forward into the widebody front bumper with zero sharp pinch crease.
 */
export function evalChargerWidebodyFlare(z: number, y: number): number {
  let bulge = 0;

  const dfZ = z - CHARGER_SPECS.frontAxleZ;
  const dfY = y - CHARGER_SPECS.frontWheelRadius;
  const rFront = Math.hypot(dfZ, dfY);
  const rFInner = CHARGER_SPECS.frontArchRadius - 0.015;
  // Natural concentric flare tapering smoothly to exact 0.000 slope right at z = 1.50 + 0.635 = 2.135 < zFrontWrap (2.14)!
  const rFOuter = CHARGER_SPECS.frontArchRadius + 0.225;
  if (rFront < rFOuter && y > 0.13 && y < 0.86) {
    const t = clamp01((rFront - rFInner) / (rFOuter - rFInner));
    const collar = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * t), 1.45);
    const vertFade = smoothstep(0.13, 0.22, y) * (1 - smoothstep(0.73, 0.86, y));
    bulge += 0.072 * collar * vertFade;
  }

  const drZ = z - CHARGER_SPECS.rearAxleZ;
  const drY = y - CHARGER_SPECS.rearWheelRadius;
  const rRear = Math.hypot(drZ, drY);
  const rRInner = CHARGER_SPECS.rearArchRadius - 0.015;
  // Natural concentric rear flare tapering smoothly to 0.000 slope right at z = -1.52 - 0.615 = -2.135 > zRearWrap (-2.14)!
  const rROuter = CHARGER_SPECS.rearArchRadius + 0.197;
  if (rRear < rROuter && y > 0.13 && y < 0.94) {
    const t = clamp01((rRear - rRInner) / (rROuter - rRInner));
    const collar = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * t), 1.48);
    const vertFade = smoothstep(0.13, 0.24, y) * (1 - smoothstep(0.80, 0.94, y));
    bulge += 0.088 * collar * vertFade;
  }

  return bulge;
}

/** Exact inverse of evalChargerBodySidePoint's vertical mapping for 0.000mm wheel-arch stitching */
export function chargerYToBodyV(z: number, y: number): number {
  const beltY = evalChargerBeltY(z);
  const bottomY = evalChargerRockerY(z);
  const totalH = Math.max(0.01, beltY - bottomY);
  const yNorm = clamp01((y - bottomY) / totalH);

  if (yNorm <= 0.90) {
    return (yNorm / 0.90) * 0.82;
  }
  const sinVal = clamp01((yNorm - 0.90) / 0.10);
  return 0.82 + 0.18 * (Math.asin(sinVal) / (Math.PI * 0.5));
}

/**
 * Evaluates the outer Charger Widebody side profile with:
 * - Class-A rounded shoulder roll (v in [0.82, 1.0])
 * - Iconic Dodge Charger Deep Wedge Scalloped Door Cove + Crisp Upper Character Ridge
 * - Concentric OEM widebody wheel-arch blisters
 */
export function evalChargerBodySidePoint(z: number, v: number): { x: number; y: number } {
  const beltY = evalChargerBeltY(z);
  const bottomY = evalChargerRockerY(z);
  const totalH = beltY - bottomY;

  const filletStart = 0.82;
  let y: number;
  let shoulderInset: number;
  if (v <= filletStart) {
    const t = v / filletStart;
    y = bottomY + totalH * 0.90 * t;
    shoulderInset = 0;
  } else {
    const u = (v - filletStart) / (1 - filletStart);
    const ang = u * Math.PI * 0.5;
    y = bottomY + totalH * (0.90 + 0.10 * Math.sin(ang));
    shoulderInset = -0.068 * (1 - Math.cos(ang));
  }

  const baseW = evalChargerBaseHalfWidth(z);
  const rockerTuck = -0.050 * Math.pow(1 - smoothstep(0.0, 0.20, v), 1.4);
  const midBarrel = 0.044 * Math.sin(clamp01((v - 0.06) / 0.86) * Math.PI);

  // Iconic Dodge Charger Deep Wedge Door Scallop across front & rear doors
  const coveLong =
    smoothstep(-1.02, -0.52, z) * (1 - smoothstep(0.60, 0.94, z));
  const frontWedgeBoost = 0.72 + 0.38 * smoothstep(-0.78, 0.56, z);
  const coveVertCenter = 0.43 + 0.06 * smoothstep(0.68, -0.90, z);
  const coveHalfSpan = 0.145 * (0.86 + 0.24 * smoothstep(-0.85, 0.65, z));
  const coveBand = Math.exp(-Math.pow((v - coveVertCenter) / coveHalfSpan, 2));
  const scallopedCove = -0.058 * coveLong * frontWedgeBoost * coveBand;

  // Crisp upper Charger character ridge right above the door scallop
  const upperRidgeBand = Math.exp(-Math.pow((v - (coveVertCenter + 0.24)) / 0.075, 2));
  const upperRidge = 0.015 * coveLong * upperRidgeBand;

  // Sculpted widebody side skirt lip along bottom of doors
  const skirtLip =
    0.016 *
    smoothstep(-1.05, -0.82, z) *
    (1 - smoothstep(0.74, 0.96, z)) *
    Math.exp(-Math.pow((v - 0.06) / 0.06, 2));

  const flare = evalChargerWidebodyFlare(z, y);

  const x = baseW + rockerTuck + midBarrel + shoulderInset + scallopedCove + upperRidge + skirtLip + flare;
  return { x, y };
}

export function evalChargerFrontNoseZ(v: number): number {
  // Authentic Dodge Charger SRT aerodynamic front profile:
  // Sleek raked-back upper hood brow -> bold forward-projecting horizontal bumper crossbar -> clean chin splitter!
  const lowerTuck = -0.018 * Math.pow(1 - smoothstep(0.0, 0.18, v), 1.4);
  const chinForward = 0.014 * Math.exp(-Math.pow((v - 0.12) / 0.10, 2));
  const crossbarLead = 0.024 * Math.exp(-Math.pow((v - 0.51) / 0.15, 2));
  const upperBrowSweep = -0.068 * Math.pow(smoothstep(0.66, 1.0, v), 1.45);
  return CHARGER_SPECS.zFront + lowerTuck + chinForward + crossbarLead + upperBrowSweep;
}

export function evalChargerRearTailZ(v: number): number {
  const tuck =
    0.088 * (1 - smoothstep(0.06, 0.48, v)) +
    0.026 * Math.pow(smoothstep(0.84, 1.0, v), 1.5);
  return CHARGER_SPECS.zRear + tuck;
}

/**
 * G2-continuous aerodynamic Dodge Charger Widebody Front Horseshoe Wrap:
 * Smoothly sweeps from the widebody front fenders around sleek wrap-around headlights (p = 2.28)
 * into a bold, assertive horizontal Charger SRT nose (+4.0cm center crown — sleek, never boxy, never pointy!).
 */
export function evalChargerFrontHorseshoe(
  t: number,
  v: number,
  zJoin = CHARGER_SPECS.zFrontWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = Math.abs(t);
  const joinPt = evalChargerBodySidePoint(zJoin, v);

  const theta = a * Math.PI * 0.5;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  const halfW = joinPt.x;
  const depth = Math.max(0.10, evalChargerFrontNoseZ(v) - zJoin);

  // Smooth aerodynamic Charger wrap curve (p = 2.24) — seamless tangent at zFrontWrap & wrap-around headlights!
  const p = 2.24;
  const denom = Math.pow(Math.pow(sinT, p) + Math.pow(cosT, p), 1 / p);
  const uX = sinT / denom;
  const uZ = cosT / denom;

  // Authentic subtle Charger center nose sweep (+4.4cm)
  const nosePeak = 0.044 * Math.pow(cosT, 2.0);
  const z = zJoin + depth * uZ + nosePeak;
  const x = s * halfW * uX;
  const zClamped = Math.min(CHARGER_SPECS.zFront, Math.max(CHARGER_SPECS.zRear, z));
  const y = evalChargerBodySidePoint(zClamped, v).y;

  return { x, y, z };
}

/** G2-continuous rounded rear horseshoe wrap for Charger Widebody */
export function evalChargerRearHorseshoe(
  t: number,
  v: number,
  zJoin = CHARGER_SPECS.zRearWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = Math.abs(t);
  const joinPt = evalChargerBodySidePoint(zJoin, v);

  const theta = a * Math.PI * 0.5;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  const halfW = joinPt.x;
  const depth = Math.max(0.10, zJoin - evalChargerRearTailZ(v));

  const p = 2.55;
  const denom = Math.pow(Math.pow(sinT, p) + Math.pow(cosT, p), 1 / p);
  const uX = sinT / denom;
  const uZ = cosT / denom;

  const tailCrown = -0.042 * Math.pow(cosT, 2.2);
  const z = zJoin - depth * uZ + tailCrown;
  const x = s * halfW * uX;
  const zClamped = Math.min(CHARGER_SPECS.zFront, Math.max(CHARGER_SPECS.zRear, z));
  const y = evalChargerBodySidePoint(zClamped, v).y;

  return { x, y, z };
}

export function evalChargerGreenhouseSidePoint(z: number, v: number): { x: number; y: number } {
  const belt = evalChargerBodySidePoint(z, 1.0);
  const roofY = evalChargerRoofCenterY(z) - 0.032;
  const roofW = evalChargerRoofHalfWidth(z);

  const y = belt.y + (roofY - belt.y) * v;
  const tumble = Math.pow(v, 1.15);
  const x = (belt.x - 0.008) * (1 - tumble) + roofW * tumble;
  return { x, y };
}

export const CHARGER_DOOR_SPECS: ReadonlyArray<DoorSpec> = (() => {
  const frontHingeSide = evalChargerBodySidePoint(CHARGER_SPECS.doorFrontZStart, 0.55);
  const rearHingeSide = evalChargerBodySidePoint(CHARGER_SPECS.doorSplitZ, 0.55);

  return [
    {
      id: 'frontLeft',
      nodeName: 'Door_Front_Left',
      label: 'Front Left Door',
      side: 1,
      zFront: CHARGER_SPECS.doorFrontZStart - CHARGER_SPECS.doorGap * 0.5,
      zRear: CHARGER_SPECS.doorSplitZ + CHARGER_SPECS.doorGap * 0.5,
      hingeX: frontHingeSide.x - 0.02,
      hingeY: 0,
      hingeZ: CHARGER_SPECS.doorFrontZStart - 0.015,
      maxOpenRad: -1.05,
      explodeOffset: [0.60, 0.0, 0.06],
      isFront: true,
    },
    {
      id: 'frontRight',
      nodeName: 'Door_Front_Right',
      label: 'Front Right Door',
      side: -1,
      zFront: CHARGER_SPECS.doorFrontZStart - CHARGER_SPECS.doorGap * 0.5,
      zRear: CHARGER_SPECS.doorSplitZ + CHARGER_SPECS.doorGap * 0.5,
      hingeX: -(frontHingeSide.x - 0.02),
      hingeY: 0,
      hingeZ: CHARGER_SPECS.doorFrontZStart - 0.015,
      maxOpenRad: 1.05,
      explodeOffset: [-0.60, 0.0, 0.06],
      isFront: true,
    },
    {
      id: 'rearLeft',
      nodeName: 'Door_Rear_Left',
      label: 'Rear Left Door',
      side: 1,
      zFront: CHARGER_SPECS.doorSplitZ - CHARGER_SPECS.doorGap * 0.5,
      zRear: CHARGER_SPECS.doorRearZEnd + CHARGER_SPECS.doorGap * 0.5,
      hingeX: rearHingeSide.x - 0.02,
      hingeY: 0,
      hingeZ: CHARGER_SPECS.doorSplitZ - 0.015,
      maxOpenRad: -0.96,
      explodeOffset: [0.60, 0.0, -0.10],
      isFront: false,
    },
    {
      id: 'rearRight',
      nodeName: 'Door_Rear_Right',
      label: 'Rear Right Door',
      side: -1,
      zFront: CHARGER_SPECS.doorSplitZ - CHARGER_SPECS.doorGap * 0.5,
      zRear: CHARGER_SPECS.doorRearZEnd + CHARGER_SPECS.doorGap * 0.5,
      hingeX: -(rearHingeSide.x - 0.02),
      hingeY: 0,
      hingeZ: CHARGER_SPECS.doorSplitZ - 0.015,
      maxOpenRad: 0.96,
      explodeOffset: [-0.60, 0.0, -0.10],
      isFront: false,
    },
  ];
})();

export const CHARGER_WHEEL_SPECS: ReadonlyArray<WheelSpec> = [
  {
    id: 'Wheel_Front_Left',
    x: CHARGER_SPECS.frontWheelTrackHalf,
    y: CHARGER_SPECS.frontWheelRadius,
    z: CHARGER_SPECS.frontAxleZ,
    radius: CHARGER_SPECS.frontWheelRadius,
    width: CHARGER_SPECS.frontTireWidth,
    rimRadius: 0.270,
    side: 1,
    isRear: false,
  },
  {
    id: 'Wheel_Front_Right',
    x: -CHARGER_SPECS.frontWheelTrackHalf,
    y: CHARGER_SPECS.frontWheelRadius,
    z: CHARGER_SPECS.frontAxleZ,
    radius: CHARGER_SPECS.frontWheelRadius,
    width: CHARGER_SPECS.frontTireWidth,
    rimRadius: 0.270,
    side: -1,
    isRear: false,
  },
  {
    id: 'Wheel_Rear_Left',
    x: CHARGER_SPECS.rearWheelTrackHalf,
    y: CHARGER_SPECS.rearWheelRadius,
    z: CHARGER_SPECS.rearAxleZ,
    radius: CHARGER_SPECS.rearWheelRadius,
    width: CHARGER_SPECS.rearTireWidth,
    rimRadius: 0.276,
    side: 1,
    isRear: true,
  },
  {
    id: 'Wheel_Rear_Right',
    x: -CHARGER_SPECS.rearWheelTrackHalf,
    y: CHARGER_SPECS.rearWheelRadius,
    z: CHARGER_SPECS.rearAxleZ,
    radius: CHARGER_SPECS.rearWheelRadius,
    width: CHARGER_SPECS.rearTireWidth,
    rimRadius: 0.276,
    side: -1,
    isRear: true,
  },
];
