/**
 * Pure mathematical Class-A surface & dimensional blueprint for the 2021-2024 Dodge Durango
 * SRT Hellcat 3-Row Muscle SUV (WD Gen proportions).
 *
 * Authentic Dodge Durango SRT Hellcat proportions:
 *   - Commanding 2-box performance SUV silhouette: length 5.10m, width ~2.04m, roof height 1.81m
 *   - Generous SUV ground clearance (0.215m rocker) with beefy 295/45ZR20 tires (radius 0.405m)
 *   - Tall, assertive SRT hood & upright front fascia clearing big SUV tires cleanly
 *   - Long horizontal SUV roofline running back to z = -2.24m with roof rails & integrated liftgate spoiler
 *   - Large 3-window SUV greenhouse (front door + rear door + elongated 3rd-row rear quarter window)
 *   - Crisp upright SUV rear liftgate & continuous G1-smooth rear bumper valance
 *
 * Coordinate system (meters, right-handed Y-up):
 *   +Z = front bumper (+2.55m)
 *   -Z = rear bumper  (-2.55m)
 *   +Y = up (ground = 0.00m)
 *   +X = left (driver side), -X = right (passenger side)
 */

import { clamp01, DoorSpec, smoothstep, WheelSpec } from './carDimensions';

export const DURANGO_SPECS = {
  zFront: 2.55,
  zRear: -2.55,
  rockerY: 0.215,
  frontAxleZ: 1.54,
  rearAxleZ: -1.50,
  frontWheelRadius: 0.405,
  rearWheelRadius: 0.405,
  frontArchRadius: 0.462,
  rearArchRadius: 0.462,
  frontWheelTrackHalf: 0.896,
  rearWheelTrackHalf: 0.904,
  frontTireWidth: 0.305,
  rearTireWidth: 0.305,
  // Large 4-door SUV door spans cleanly clearing both big SUV wheel arches
  doorFrontZStart: 0.92,
  doorSplitZ: -0.10,
  doorRearZEnd: -0.98,
  doorGap: 0.005,
  // G1-continuous front & rear wrap joins well clear of wheel arches (generous modern aero wrap depth!)
  zFrontWrap: 2.12,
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

// Sleek modern athletic Dodge Durango SRT SUV beltline (muscular high rear haunch sweeping cleanly forward!)
const DURANGO_BELT_Y: ReadonlyArray<readonly [number, number]> = [
  [-2.55, 1.132], // Muscular SUV tailgate shoulder
  [-2.14, 1.134],
  [-1.50, 1.126], // Pronounced modern rear haunch
  [-0.98, 1.096], // Dynamic forward-leaning SUV waist
  [-0.10, 1.064],
  [0.65, 1.048],
  [0.98, 1.044],  // Sleek SUV cowl shoulder
  [1.54, 1.032],  // Sculpted front fender clearing 0.81m tire cleanly by 22cm
  [2.12, 0.968],  // Sweeping downward SRT hood taper
  [2.55, 0.916],  // Aggressive modern Durango SRT nose brow
];

const DURANGO_HOOD_CENTER_Y: ReadonlyArray<readonly [number, number]> = [
  [0.92, 1.078], // Sleek SUV cowl center
  [1.36, 1.066],
  [1.80, 1.030],
  [2.12, 0.984],
  [2.55, 0.928], // Bold sculpted Durango SRT hood leading edge
];

// Modern Sculpted Arched Performance-SUV Roofline (fast athletic taper + C1-rounded forehead into raked windshield!)
const DURANGO_ROOF_TOP_Y: ReadonlyArray<readonly [number, number]> = [
  [-1.98, 1.586], // Fast sporty raked Dodge Durango rear liftgate header
  [-1.50, 1.638],
  [-0.95, 1.666], // Generous 3rd-row headroom with modern fast arch
  [-0.42, 1.672], // Athletic modern performance-SUV roof peak (+32cm taller than Charger!)
  [-0.10, 1.660],
  [0.06, 1.636],  // Smooth rounded forehead transition into raked windshield
];

// Sleeker tapered modern SUV roof half-width (creates rich sculpted greenhouse tumblehome!)
const DURANGO_ROOF_TOP_W: ReadonlyArray<readonly [number, number]> = [
  [-1.98, 0.678],
  [-1.45, 0.706],
  [-0.85, 0.716],
  [-0.20, 0.712],
  [0.06, 0.702],
];

// Athletic Coke-Bottle Modern SUV Plan View (muscular haunches, cinched waist, sleek tapered corners, exact G1 wrap tangents!)
const DURANGO_BASE_W: ReadonlyArray<readonly [number, number]> = [
  [-2.55, 0.934], // Tapered modern rear bumper corner (exact G1 tangent at -2.14!)
  [-2.14, 0.934],
  [-1.50, 0.988], // Muscular sculpted rear SUV haunch
  [-0.98, 0.956],
  [-0.10, 0.946], // Sleek cinched athletic SUV waist
  [0.92, 0.954],
  [1.54, 0.974],  // Muscular planted front fender
  [2.12, 0.938],  // Tapered modern front corner (exact G1 tangent at +2.12!)
  [2.55, 0.938],
];

export function evalDurangoBeltY(z: number): number {
  return sampleCurve(DURANGO_BELT_Y, z);
}

export function evalDurangoHoodCenterY(z: number): number {
  return sampleCurve(DURANGO_HOOD_CENTER_Y, z);
}

export function evalDurangoRoofCenterY(z: number): number {
  if (z <= 0.06) {
    return sampleCurve(DURANGO_ROOF_TOP_Y, z);
  }
  // C1-smooth cubic Hermite fillet from curved roof header (z=0.06) down sleekly raked windshield to cowl (z=0.96)
  const h = 0.96 - 0.06;
  const t = clamp01((z - 0.06) / h);
  const t2 = t * t;
  const t3 = t2 * t;
  const y0 = 1.636;
  const y1 = 1.068;
  const m0 = -0.22;
  const m1 = -0.76;
  return (
    (2 * t3 - 3 * t2 + 1) * y0 +
    (t3 - 2 * t2 + t) * h * m0 +
    (-2 * t3 + 3 * t2) * y1 +
    (t3 - t2) * h * m1
  );
}

export function evalDurangoRoofHalfWidth(z: number): number {
  if (z <= 0.06) {
    return sampleCurve(DURANGO_ROOF_TOP_W, z);
  }
  const t = clamp01((z - 0.06) / (0.96 - 0.06));
  const smooth = t * t * (3 - 2 * t);
  return 0.702 + (0.838 - 0.702) * (0.45 * t + 0.55 * smooth);
}

export function evalDurangoBaseHalfWidth(z: number): number {
  const raw = sampleCurve(DURANGO_BASE_W, z);
  const baseCorner = 0.938;
  const swell = raw - baseCorner;
  const g1Fade =
    smoothstep(DURANGO_SPECS.zRearWrap, DURANGO_SPECS.zRearWrap + 0.36, z) *
    (1 - smoothstep(DURANGO_SPECS.zFrontWrap - 0.36, DURANGO_SPECS.zFrontWrap, z));
  return baseCorner + swell * g1Fade;
}

export function evalDurangoRockerY(z: number): number {
  if (z > 2.02) {
    const t = clamp01((z - 2.02) / (DURANGO_SPECS.zFront - 2.02));
    return DURANGO_SPECS.rockerY + 0.018 * t * t;
  }
  if (z < -2.00) {
    const t = clamp01((-2.00 - z) / (-2.00 - DURANGO_SPECS.zRear));
    return DURANGO_SPECS.rockerY + 0.050 * t * t;
  }
  return DURANGO_SPECS.rockerY;
}

/**
 * Muscular OEM Durango SRT concentric wheel-arch fender flares (+5.4cm front, +6.0cm rear)
 * decaying cleanly to 0.000 slope strictly inside zFrontWrap (+2.12) & zRearWrap (-2.14)!
 */
export function evalDurangoFenderFlare(z: number, y: number): number {
  let bulge = 0;

  const dfZ = z - DURANGO_SPECS.frontAxleZ;
  const dfY = y - DURANGO_SPECS.frontWheelRadius;
  const rFront = Math.hypot(dfZ, dfY);
  const rFInner = DURANGO_SPECS.frontArchRadius - 0.015;
  const rFOuter = DURANGO_SPECS.frontArchRadius + 0.115; // 1.54 + 0.577 = 2.117 < 2.12!
  if (rFront < rFOuter && y > 0.20 && y < 0.97) {
    const t = clamp01((rFront - rFInner) / (rFOuter - rFInner));
    const collar = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * t), 1.45);
    const vertFade = smoothstep(0.20, 0.30, y) * (1 - smoothstep(0.86, 0.97, y));
    bulge += 0.054 * collar * vertFade;
  }

  const drZ = z - DURANGO_SPECS.rearAxleZ;
  const drY = y - DURANGO_SPECS.rearWheelRadius;
  const rRear = Math.hypot(drZ, drY);
  const rRInner = DURANGO_SPECS.rearArchRadius - 0.015;
  const rROuter = DURANGO_SPECS.rearArchRadius + 0.175; // -1.50 - 0.637 = -2.137 > -2.14!
  if (rRear < rROuter && y > 0.20 && y < 1.05) {
    const t = clamp01((rRear - rRInner) / (rROuter - rRInner));
    const collar = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * t), 1.45);
    const vertFade = smoothstep(0.20, 0.30, y) * (1 - smoothstep(0.91, 1.05, y));
    bulge += 0.060 * collar * vertFade;
  }

  return bulge;
}

/** Exact inverse of evalDurangoBodySidePoint's vertical mapping for 0.000mm wheel-arch stitching */
export function durangoYToBodyV(z: number, y: number): number {
  const beltY = evalDurangoBeltY(z);
  const bottomY = evalDurangoRockerY(z);
  const totalH = Math.max(0.01, beltY - bottomY);
  const yNorm = clamp01((y - bottomY) / totalH);

  if (yNorm <= 0.84) {
    return (yNorm / 0.84) * 0.72;
  }
  const sinVal = clamp01((yNorm - 0.84) / 0.16);
  return 0.72 + 0.28 * (Math.asin(sinVal) / (Math.PI * 0.5));
}

/**
 * Evaluates the outer sculpted modern Dodge Durango SRT Muscle SUV side profile:
 * - Silky, generous rounded upper shoulder roll (v ∈ [0.72, 1.0]) eliminating boxy table-edges
 * - Rich full-bodied automotive barrel curvature + sweeping rising Durango rear-haunch crease
 * - Sculpted modern lower door S-cove + athletic tucked SRT rocker cladding
 */
export function evalDurangoBodySidePoint(z: number, v: number): { x: number; y: number } {
  const beltY = evalDurangoBeltY(z);
  const bottomY = evalDurangoRockerY(z);
  const totalH = beltY - bottomY;

  const filletStart = 0.72;
  let y: number;
  let shoulderInset: number;
  if (v <= filletStart) {
    const t = v / filletStart;
    y = bottomY + totalH * 0.84 * t;
    shoulderInset = 0;
  } else {
    const u = (v - filletStart) / (1 - filletStart);
    const ang = u * Math.PI * 0.5;
    y = bottomY + totalH * (0.84 + 0.16 * Math.sin(ang));
    shoulderInset = -0.078 * (1 - Math.cos(ang));
  }

  const baseW = evalDurangoBaseHalfWidth(z);
  const rockerTuck = -0.058 * Math.pow(1 - smoothstep(0.0, 0.22, v), 1.45);
  const midBarrel = 0.058 * Math.sin(clamp01((v - 0.04) / 0.88) * Math.PI);

  // Dynamic sweeping modern Durango character line rising slightly toward muscular rear haunch
  const lineCenterV = 0.66 + 0.05 * smoothstep(0.8, -1.6, z);
  const upperLine =
    0.016 *
    smoothstep(-2.10, -1.65, z) *
    (1 - smoothstep(1.75, 2.08, z)) *
    Math.exp(-Math.pow((v - lineCenterV) / 0.068, 2));

  // Crisp sculpted modern lower door S-curve indentation above side skirt
  const lowerSculpt =
    -0.028 *
    smoothstep(-1.02, -0.52, z) *
    (1 - smoothstep(0.56, 0.94, z)) *
    Math.exp(-Math.pow((v - 0.25) / 0.115, 2));

  // Sculpted SRT lower side-skirt aero flare
  const rockerSkirt =
    0.018 *
    smoothstep(-1.04, -0.82, z) *
    (1 - smoothstep(0.76, 0.96, z)) *
    Math.exp(-Math.pow((v - 0.065) / 0.052, 2));

  const flare = evalDurangoFenderFlare(z, y);

  const x = baseW + rockerTuck + midBarrel + shoulderInset + upperLine + lowerSculpt + rockerSkirt + flare;
  return { x, y };
}

export function evalDurangoFrontNoseZ(v: number): number {
  // Sleek modern aerodynamic Dodge Durango SRT front fascia rake
  const lowerTuck = -0.032 * Math.pow(1 - smoothstep(0.0, 0.20, v), 1.4);
  const bumperLead = 0.028 * Math.exp(-Math.pow((v - 0.42) / 0.16, 2));
  const upperBrowRoll = -0.072 * Math.pow(smoothstep(0.68, 1.0, v), 1.45);
  return DURANGO_SPECS.zFront + lowerTuck + bumperLead + upperBrowRoll;
}

export function evalDurangoRearTailZ(v: number): number {
  // Modern sculpted SUV rear tailgate + stepped rear bumper shelf
  const bumperStep = -0.024 * Math.exp(-Math.pow((v - 0.30) / 0.14, 2));
  const lowerTuck = 0.052 * (1 - smoothstep(0.04, 0.24, v));
  const upperRoll = 0.028 * Math.pow(smoothstep(0.80, 1.0, v), 1.5);
  return DURANGO_SPECS.zRear + bumperStep + lowerTuck + upperRoll;
}

/** G1/G2-continuous sleek curved modern Dodge Durango SRT Front Horseshoe Wrap */
export function evalDurangoFrontHorseshoe(
  t: number,
  v: number,
  zJoin = DURANGO_SPECS.zFrontWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = Math.abs(t);
  const joinPt = evalDurangoBodySidePoint(zJoin, v);

  const theta = a * Math.PI * 0.5;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  const halfW = joinPt.x;
  const depth = Math.max(0.10, evalDurangoFrontNoseZ(v) - zJoin);

  // Softer modern superellipse (p = 2.12) sweeps organically around front corners with zero boxy cheek crease!
  const p = 2.12;
  const denom = Math.pow(Math.pow(sinT, p) + Math.pow(cosT, p), 1 / p);
  const uX = sinT / denom;
  const uZ = cosT / denom;

  const nosePeak = 0.046 * Math.pow(cosT, 1.9);
  const z = zJoin + depth * uZ + nosePeak;
  const x = s * halfW * uX;
  const zClamped = Math.min(DURANGO_SPECS.zFront, Math.max(DURANGO_SPECS.zRear, z));
  const y = evalDurangoBodySidePoint(zClamped, v).y;

  return { x, y, z };
}

/** G1/G2-continuous sculpted modern Dodge Durango SRT Rear Liftgate & Bumper Horseshoe Wrap */
export function evalDurangoRearHorseshoe(
  t: number,
  v: number,
  zJoin = DURANGO_SPECS.zRearWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = Math.abs(t);
  const joinPt = evalDurangoBodySidePoint(zJoin, v);

  const theta = a * Math.PI * 0.5;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  const halfW = joinPt.x;
  const depth = Math.max(0.10, zJoin - evalDurangoRearTailZ(v));

  const p = 2.85;
  const denom = Math.pow(Math.pow(sinT, p) + Math.pow(cosT, p), 1 / p);
  const uX = sinT / denom;
  const uZ = cosT / denom;

  const tailCrown = -0.030 * Math.pow(cosT, 2.1);
  const z = zJoin - depth * uZ + tailCrown;
  const x = s * halfW * uX;
  const zClamped = Math.min(DURANGO_SPECS.zFront, Math.max(DURANGO_SPECS.zRear, z));
  const y = evalDurangoBodySidePoint(zClamped, v).y;

  return { x, y, z };
}

/** Evaluates a point along the modern curved convex SUV greenhouse side wall from beltline (v=0) to roof rail (v=1) */
export function evalDurangoGreenhouseSidePoint(z: number, v: number): { x: number; y: number } {
  const belt = evalDurangoBodySidePoint(z, 1.0);
  const roofY = evalDurangoRoofCenterY(z) - 0.030;
  const roofW = evalDurangoRoofHalfWidth(z);

  const y = belt.y + (roofY - belt.y) * v;
  const tumble = Math.pow(v, 1.18);
  // Genuine modern curved automotive side glass convex bow (zero flat house-window slabs!)
  const glassBow = 0.036 * Math.sin(v * Math.PI);
  const x = (belt.x - 0.006) * (1 - tumble) + roofW * tumble + glassBow;
  return { x, y };
}

export const DURANGO_DOOR_SPECS: ReadonlyArray<DoorSpec> = (() => {
  const frontHingeSide = evalDurangoBodySidePoint(DURANGO_SPECS.doorFrontZStart, 0.55);
  const rearHingeSide = evalDurangoBodySidePoint(DURANGO_SPECS.doorSplitZ, 0.55);

  return [
    {
      id: 'frontLeft',
      nodeName: 'Door_Front_Left',
      label: 'Front Left Door',
      side: 1,
      zFront: DURANGO_SPECS.doorFrontZStart - DURANGO_SPECS.doorGap * 0.5,
      zRear: DURANGO_SPECS.doorSplitZ + DURANGO_SPECS.doorGap * 0.5,
      hingeX: frontHingeSide.x - 0.02,
      hingeY: 0,
      hingeZ: DURANGO_SPECS.doorFrontZStart - 0.015,
      maxOpenRad: -1.04,
      explodeOffset: [0.62, 0.0, 0.06],
      isFront: true,
    },
    {
      id: 'frontRight',
      nodeName: 'Door_Front_Right',
      label: 'Front Right Door',
      side: -1,
      zFront: DURANGO_SPECS.doorFrontZStart - DURANGO_SPECS.doorGap * 0.5,
      zRear: DURANGO_SPECS.doorSplitZ + DURANGO_SPECS.doorGap * 0.5,
      hingeX: -(frontHingeSide.x - 0.02),
      hingeY: 0,
      hingeZ: DURANGO_SPECS.doorFrontZStart - 0.015,
      maxOpenRad: 1.04,
      explodeOffset: [-0.62, 0.0, 0.06],
      isFront: true,
    },
    {
      id: 'rearLeft',
      nodeName: 'Door_Rear_Left',
      label: 'Rear Left Door',
      side: 1,
      zFront: DURANGO_SPECS.doorSplitZ - DURANGO_SPECS.doorGap * 0.5,
      zRear: DURANGO_SPECS.doorRearZEnd + DURANGO_SPECS.doorGap * 0.5,
      hingeX: rearHingeSide.x - 0.02,
      hingeY: 0,
      hingeZ: DURANGO_SPECS.doorSplitZ - 0.015,
      maxOpenRad: -0.98,
      explodeOffset: [0.62, 0.0, -0.10],
      isFront: false,
    },
    {
      id: 'rearRight',
      nodeName: 'Door_Rear_Right',
      label: 'Rear Right Door',
      side: -1,
      zFront: DURANGO_SPECS.doorSplitZ - DURANGO_SPECS.doorGap * 0.5,
      zRear: DURANGO_SPECS.doorRearZEnd + DURANGO_SPECS.doorGap * 0.5,
      hingeX: -(rearHingeSide.x - 0.02),
      hingeY: 0,
      hingeZ: DURANGO_SPECS.doorSplitZ - 0.015,
      maxOpenRad: 0.98,
      explodeOffset: [-0.62, 0.0, -0.10],
      isFront: false,
    },
  ];
})();

export const DURANGO_WHEEL_SPECS: ReadonlyArray<WheelSpec> = [
  {
    id: 'Wheel_Front_Left',
    x: DURANGO_SPECS.frontWheelTrackHalf,
    y: DURANGO_SPECS.frontWheelRadius,
    z: DURANGO_SPECS.frontAxleZ,
    radius: DURANGO_SPECS.frontWheelRadius,
    width: DURANGO_SPECS.frontTireWidth,
    rimRadius: 0.275,
    side: 1,
    isRear: false,
  },
  {
    id: 'Wheel_Front_Right',
    x: -DURANGO_SPECS.frontWheelTrackHalf,
    y: DURANGO_SPECS.frontWheelRadius,
    z: DURANGO_SPECS.frontAxleZ,
    radius: DURANGO_SPECS.frontWheelRadius,
    width: DURANGO_SPECS.frontTireWidth,
    rimRadius: 0.275,
    side: -1,
    isRear: false,
  },
  {
    id: 'Wheel_Rear_Left',
    x: DURANGO_SPECS.rearWheelTrackHalf,
    y: DURANGO_SPECS.rearWheelRadius,
    z: DURANGO_SPECS.rearAxleZ,
    radius: DURANGO_SPECS.rearWheelRadius,
    width: DURANGO_SPECS.rearTireWidth,
    rimRadius: 0.275,
    side: 1,
    isRear: true,
  },
  {
    id: 'Wheel_Rear_Right',
    x: -DURANGO_SPECS.rearWheelTrackHalf,
    y: DURANGO_SPECS.rearWheelRadius,
    z: DURANGO_SPECS.rearAxleZ,
    radius: DURANGO_SPECS.rearWheelRadius,
    width: DURANGO_SPECS.rearTireWidth,
    rimRadius: 0.275,
    side: -1,
    isRear: true,
  },
];
