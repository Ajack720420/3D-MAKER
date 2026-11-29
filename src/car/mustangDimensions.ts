/**
 * Pure mathematical Class-A surface & dimensional blueprint for the 2024-2025 S650
 * Ford Mustang Dark Horse / GT Fastback Coupe.
 *
 * Authentic S650 Mustang Fastback proportions:
 *   - Compact, wide, low-slung pony-car stance: length 4.81m, width ~1.99m over rear haunches, roof 1.335m
 *   - Classic long sculpted hood (1.61m), cab-backward fastback greenhouse, short rear deck
 *   - Forward-leaning "shark-nose" front brow overhang above hexagonal twin-nostril grille
 *   - Dramatic S650 sculpted rear-fender hip kick-up & deep coke-bottle door waist
 *   - Exact G1 zero-slope wrap joins at zFrontWrap (+2.02m) and zRearWrap (-1.96m) — zero vertical seams
 *   - Concave V-chiseled S650 rear tail panel housing 3 chevron tri-bar LED blades per side
 *
 * Coordinate system (meters, right-handed Y-up):
 *   +Z = front bumper (+2.41m)
 *   -Z = rear bumper  (-2.40m)
 *   +Y = up (ground = 0.00m)
 *   +X = left (driver side), -X = right (passenger side)
 */

import { clamp01, DoorSpec, smoothstep, WheelSpec } from './carDimensions';

export const MUSTANG_SPECS = {
  zFront: 2.41,
  zRear: -2.40,
  rockerY: 0.138,
  frontAxleZ: 1.48,
  rearAxleZ: -1.36,
  frontWheelRadius: 0.352,
  rearWheelRadius: 0.358,
  frontArchRadius: 0.394,
  rearArchRadius: 0.402,
  frontWheelTrackHalf: 0.858,
  rearWheelTrackHalf: 0.876,
  frontTireWidth: 0.275,
  rearTireWidth: 0.305,
  // 4 modular flush-seamed doors (long front coupe-style doors + compact rear doors) clearing arches cleanly
  doorFrontZStart: 0.94,
  doorSplitZ: -0.22,
  doorRearZEnd: -0.84,
  doorGap: 0.0045,
  // Exact G1-continuous front & rear wrap joins well clear of wheel arches
  zFrontWrap: 2.02,
  zRearWrap: -1.96,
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

// Iconic S650 Mustang beltline: high muscular sculpted rear hip kick-up, low athletic waist, low shark-nose brow!
const MUSTANG_BELT_Y: ReadonlyArray<readonly [number, number]> = [
  [-2.40, 0.996], // Crisp S650 rear deck lip
  [-1.96, 1.008],
  [-1.36, 1.016], // Dramatic S650 sculpted rear-fender haunch kick-up!
  [-0.84, 0.978],
  [-0.22, 0.946], // Sleek low sports-coupe waist
  [0.55, 0.934],
  [0.94, 0.930],  // Cowl shoulder
  [1.48, 0.902],  // Sleek sculpted front fender crown clearing 0.704m tire cleanly
  [2.02, 0.836],  // Low aggressive S650 Mustang nose taper
  [2.41, 0.794],  // Sharp forward-leaning shark-nose brow!
];

// Long sculpted S650 Mustang hood centerline
const MUSTANG_HOOD_CENTER_Y: ReadonlyArray<readonly [number, number]> = [
  [0.82, 0.964], // Low sporty cowl center
  [1.26, 0.942],
  [1.68, 0.896],
  [2.02, 0.850],
  [2.41, 0.802], // Aggressive low shark-nose leading edge
];

// Unmistakable S650 Mustang Fastback Roof Arch (peaks over driver, sweeps continuously down to rear deck!)
const MUSTANG_ROOF_TOP_Y: ReadonlyArray<readonly [number, number]> = [
  [-2.08, 1.004], // Seamless fastback glass touchdown onto short rear deck
  [-1.62, 1.158], // Flowing fastback slope
  [-1.12, 1.278], // Sculpted fastback rear quarter arch
  [-0.58, 1.330],
  [-0.24, 1.336], // Low athletic coupe roof peak (1.336m!)
  [0.08, 1.304],  // Smooth curved forehead into raked windshield
];

const MUSTANG_ROOF_TOP_W: ReadonlyArray<readonly [number, number]> = [
  [-2.08, 0.735],
  [-1.56, 0.650],
  [-1.02, 0.632],
  [-0.45, 0.638],
  [0.08, 0.632],
];

// Aggressive S650 Coke-Bottle Plan View (dramatic wide rear haunches + tight cinched waist + sleek tapered nose!)
const MUSTANG_BASE_W: ReadonlyArray<readonly [number, number]> = [
  [-2.40, 0.914],
  [-1.96, 0.914],
  [-1.36, 0.986], // Iconic wide muscular S650 Mustang rear hips!
  [-0.84, 0.946],
  [-0.15, 0.918], // Deep athletic coke-bottle waist
  [0.75, 0.928],
  [1.48, 0.958],  // Muscular front performance fenders
  [2.02, 0.914],
  [2.41, 0.914],
];

export function evalMustangBeltY(z: number): number {
  return sampleCurve(MUSTANG_BELT_Y, z);
}

export function evalMustangHoodCenterY(z: number): number {
  return sampleCurve(MUSTANG_HOOD_CENTER_Y, z);
}

export function evalMustangRoofCenterY(z: number): number {
  if (z <= 0.08) {
    return sampleCurve(MUSTANG_ROOF_TOP_Y, z);
  }
  // C1-smooth cubic Hermite fillet from curved roof header (z=0.08) down sleekly raked coupe windshield to cowl (z=0.92)
  const h = 0.92 - 0.08;
  const t = clamp01((z - 0.08) / h);
  const t2 = t * t;
  const t3 = t2 * t;
  const y0 = 1.304;
  const y1 = 0.962;
  const m0 = -0.18;
  const m1 = -0.52;
  return (
    (2 * t3 - 3 * t2 + 1) * y0 +
    (t3 - 2 * t2 + t) * h * m0 +
    (-2 * t3 + 3 * t2) * y1 +
    (t3 - t2) * h * m1
  );
}

export function evalMustangRoofHalfWidth(z: number): number {
  if (z <= 0.08) {
    return sampleCurve(MUSTANG_ROOF_TOP_W, z);
  }
  const t = clamp01((z - 0.08) / (0.92 - 0.08));
  const smooth = t * t * (3 - 2 * t);
  return 0.632 + (0.785 - 0.632) * (0.45 * t + 0.55 * smooth);
}

/** Exact G1 zero-slope plan-view half-width at zFrontWrap (+2.02) and zRearWrap (-1.96) */
export function evalMustangBaseHalfWidth(z: number): number {
  const raw = sampleCurve(MUSTANG_BASE_W, z);
  const baseCorner = 0.914;
  const swell = raw - baseCorner;
  const g1Fade =
    smoothstep(MUSTANG_SPECS.zRearWrap, MUSTANG_SPECS.zRearWrap + 0.48, z) *
    (1 - smoothstep(MUSTANG_SPECS.zFrontWrap - 0.50, MUSTANG_SPECS.zFrontWrap, z));
  return baseCorner + swell * g1Fade;
}

export function evalMustangRockerY(z: number): number {
  if (z > 1.88) {
    const t = clamp01((z - 1.88) / (MUSTANG_SPECS.zFront - 1.88));
    return MUSTANG_SPECS.rockerY + 0.012 * t * t;
  }
  if (z < -1.78) {
    const t = clamp01((-1.78 - z) / (-1.78 - MUSTANG_SPECS.zRear));
    return MUSTANG_SPECS.rockerY + 0.042 * t * t;
  }
  return MUSTANG_SPECS.rockerY;
}

/**
 * Athletic S650 Mustang sculpted concentric wheel-arch fender flares (+3.2cm front, +4.6cm rear)
 * decaying smoothly with liquid Class-A curvature strictly inside zFrontWrap (+2.02) & zRearWrap (-1.96)!
 */
export function evalMustangFenderFlare(z: number, y: number): number {
  let bulge = 0;

  const dfZ = z - MUSTANG_SPECS.frontAxleZ;
  const dfY = y - MUSTANG_SPECS.frontWheelRadius;
  const rFront = Math.hypot(dfZ, dfY);
  const rFInner = MUSTANG_SPECS.frontArchRadius - 0.012;
  const rFOuter = MUSTANG_SPECS.frontArchRadius + 0.142; // 1.48 + 0.536 = 2.016 < 2.02!
  if (rFront < rFOuter && y > 0.13 && y < 0.87) {
    const t = clamp01((rFront - rFInner) / (rFOuter - rFInner));
    const collar = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * t), 1.85);
    const vertFade = smoothstep(0.13, 0.24, y) * (1 - smoothstep(0.76, 0.87, y));
    bulge += 0.032 * collar * vertFade;
  }

  const drZ = z - MUSTANG_SPECS.rearAxleZ;
  const drY = y - MUSTANG_SPECS.rearWheelRadius;
  const rRear = Math.hypot(drZ, drY);
  const rRInner = MUSTANG_SPECS.rearArchRadius - 0.012;
  const rROuter = MUSTANG_SPECS.rearArchRadius + 0.194; // -1.36 - 0.596 = -1.956 > -1.96!
  if (rRear < rROuter && y > 0.13 && y < 0.98) {
    const t = clamp01((rRear - rRInner) / (rROuter - rRInner));
    const collar = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * t), 1.75);
    const vertFade = smoothstep(0.13, 0.24, y) * (1 - smoothstep(0.84, 0.98, y));
    bulge += 0.046 * collar * vertFade;
  }

  return bulge;
}

/** Exact inverse of evalMustangBodySidePoint vertical mapping for 0.000mm wheel-arch stitching */
export function mustangYToBodyV(z: number, y: number): number {
  const beltY = evalMustangBeltY(z);
  const bottomY = evalMustangRockerY(z);
  const totalH = Math.max(0.01, beltY - bottomY);
  const yNorm = clamp01((y - bottomY) / totalH);

  if (yNorm <= 0.84) {
    return (yNorm / 0.84) * 0.72;
  }
  const sinVal = clamp01((yNorm - 0.84) / 0.16);
  return 0.72 + 0.28 * (Math.asin(sinVal) / (Math.PI * 0.5));
}

/**
 * Evaluates the sculpted 2024-2025 S650 Mustang Fastback side profile:
 * - Wide silky upper shoulder roll (v ∈ [0.72, 1.0]) highlighting the muscular rear hips
 * - Signature S650 crisp upper character crease running from front wheel arch up into rear haunch
 * - Deep lower door sculptural undercut & aero side-skirt blade
 */
export function evalMustangBodySidePoint(z: number, v: number): { x: number; y: number } {
  const beltY = evalMustangBeltY(z);
  const bottomY = evalMustangRockerY(z);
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
    shoulderInset = -0.084 * (1 - Math.cos(ang));
  }

  const baseW = evalMustangBaseHalfWidth(z);
  const rockerTuck = -0.056 * Math.pow(1 - smoothstep(0.0, 0.22, v), 1.4);
  const midBarrel = 0.056 * Math.sin(clamp01((v - 0.04) / 0.88) * Math.PI);

  // Signature S650 Mustang sharp upper shoulder crease rising toward the rear hip
  const creaseV = 0.67 + 0.06 * smoothstep(0.9, -1.4, z);
  const upperCrease =
    0.015 *
    smoothstep(-1.86, -1.46, z) *
    (1 - smoothstep(1.54, 1.92, z)) *
    Math.exp(-Math.pow((v - creaseV) / 0.058, 2));

  // Sculpted S650 lower door undercut & aerodynamic side-skirt flare
  const lowerUndercut =
    -0.032 *
    smoothstep(-0.92, -0.45, z) *
    (1 - smoothstep(0.54, 0.96, z)) *
    Math.exp(-Math.pow((v - 0.28) / 0.125, 2));

  const rockerBlade =
    0.020 *
    smoothstep(-0.94, -0.74, z) *
    (1 - smoothstep(0.76, 0.98, z)) *
    Math.exp(-Math.pow((v - 0.065) / 0.048, 2));

  const flare = evalMustangFenderFlare(z, y);

  const x = baseW + rockerTuck + midBarrel + shoulderInset + upperCrease + lowerUndercut + rockerBlade + flare;
  return { x, y };
}

/** Forward-leaning S650 Mustang "Shark-Nose" front fascia side profile */
export function evalMustangFrontNoseZ(v: number): number {
  const lowerSplitterLead = 0.036 * Math.exp(-Math.pow((v - 0.05) / 0.075, 2));
  const chinRecess = -0.024 * Math.exp(-Math.pow((v - 0.26) / 0.14, 2));
  // Signature Mustang forward-leaning shark-bite nose overhang at v ≈ 0.72-0.88!
  const sharkBrowOverhang = 0.056 * Math.exp(-Math.pow((v - 0.78) / 0.17, 2));
  const topHoodRoll = -0.048 * Math.pow(smoothstep(0.84, 1.0, v), 1.55);
  return MUSTANG_SPECS.zFront + lowerSplitterLead + chinRecess + sharkBrowOverhang + topHoodRoll;
}

/** Signature S650 Mustang concave V-chiseled rear tail fascia profile */
export function evalMustangRearTailZ(v: number): number {
  // Dramatic S650 concave pinch right across the middle of the tri-bar taillight panel (v ≈ 0.68)!
  const s650ConcavePinch = 0.054 * Math.exp(-Math.pow((v - 0.68) / 0.125, 2));
  const bumperShelf = -0.028 * Math.exp(-Math.pow((v - 0.34) / 0.11, 2));
  const lowerDiffuserTuck = 0.064 * (1 - smoothstep(0.03, 0.26, v));
  const deckLipOverhang = -0.018 * Math.pow(smoothstep(0.84, 1.0, v), 1.3);
  return MUSTANG_SPECS.zRear + s650ConcavePinch + bumperShelf + lowerDiffuserTuck + deckLipOverhang;
}

/** G1/G2-continuous sleek curved S650 Mustang Shark-Nose Front Horseshoe Wrap */
export function evalMustangFrontHorseshoe(
  t: number,
  v: number,
  zJoin = MUSTANG_SPECS.zFrontWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = Math.abs(t);
  const joinPt = evalMustangBodySidePoint(zJoin, v);

  const theta = a * Math.PI * 0.5;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  const halfW = joinPt.x;
  const depth = Math.max(0.10, evalMustangFrontNoseZ(v) - zJoin);

  const p = 2.08;
  const denom = Math.pow(Math.pow(sinT, p) + Math.pow(cosT, p), 1 / p);
  const uX = sinT / denom;
  const uZ = cosT / denom;

  // Pointed aerodynamic Mustang center nose peak
  const nosePeak = 0.064 * Math.pow(cosT, 1.85);
  const z = zJoin + depth * uZ + nosePeak;
  const x = s * halfW * uX;
  const zClamped = Math.min(MUSTANG_SPECS.zFront, Math.max(MUSTANG_SPECS.zRear, z));
  const y = evalMustangBodySidePoint(zClamped, v).y;

  return { x, y, z };
}

/** G1/G2-continuous S650 Mustang V-Chiseled Rear Horseshoe Wrap */
export function evalMustangRearHorseshoe(
  t: number,
  v: number,
  zJoin = MUSTANG_SPECS.zRearWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = Math.abs(t);
  const joinPt = evalMustangBodySidePoint(zJoin, v);

  const theta = a * Math.PI * 0.5;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  const halfW = joinPt.x;
  const depth = Math.max(0.10, zJoin - evalMustangRearTailZ(v));

  const p = 2.68;
  const denom = Math.pow(Math.pow(sinT, p) + Math.pow(cosT, p), 1 / p);
  const uX = sinT / denom;
  const uZ = cosT / denom;

  const tailCrown = -0.032 * Math.pow(cosT, 2.0);
  const z = zJoin - depth * uZ + tailCrown;
  const x = s * halfW * uX;
  const zClamped = Math.min(MUSTANG_SPECS.zFront, Math.max(MUSTANG_SPECS.zRear, z));
  const y = evalMustangBodySidePoint(zClamped, v).y;

  return { x, y, z };
}

/** Evaluates a point along the sleek curved convex S650 Mustang fastback side glass wall */
export function evalMustangGreenhouseSidePoint(z: number, v: number): { x: number; y: number } {
  const belt = evalMustangBodySidePoint(z, 1.0);
  const roofY = evalMustangRoofCenterY(z) - 0.026;
  const roofW = evalMustangRoofHalfWidth(z);

  const y = belt.y + (roofY - belt.y) * v;
  const tumble = Math.pow(v, 1.15);
  const glassBow = 0.034 * Math.sin(v * Math.PI);
  const x = (belt.x - 0.006) * (1 - tumble) + roofW * tumble + glassBow;
  return { x, y };
}

export const MUSTANG_DOOR_SPECS: ReadonlyArray<DoorSpec> = (() => {
  const frontHingeSide = evalMustangBodySidePoint(MUSTANG_SPECS.doorFrontZStart, 0.55);
  const rearHingeSide = evalMustangBodySidePoint(MUSTANG_SPECS.doorSplitZ, 0.55);

  return [
    {
      id: 'frontLeft',
      nodeName: 'Door_Front_Left',
      label: 'Front Left Door',
      side: 1,
      zFront: MUSTANG_SPECS.doorFrontZStart - MUSTANG_SPECS.doorGap * 0.5,
      zRear: MUSTANG_SPECS.doorSplitZ + MUSTANG_SPECS.doorGap * 0.5,
      hingeX: frontHingeSide.x - 0.02,
      hingeY: 0,
      hingeZ: MUSTANG_SPECS.doorFrontZStart - 0.015,
      maxOpenRad: -1.06,
      explodeOffset: [0.58, 0.0, 0.06],
      isFront: true,
    },
    {
      id: 'frontRight',
      nodeName: 'Door_Front_Right',
      label: 'Front Right Door',
      side: -1,
      zFront: MUSTANG_SPECS.doorFrontZStart - MUSTANG_SPECS.doorGap * 0.5,
      zRear: MUSTANG_SPECS.doorSplitZ + MUSTANG_SPECS.doorGap * 0.5,
      hingeX: -(frontHingeSide.x - 0.02),
      hingeY: 0,
      hingeZ: MUSTANG_SPECS.doorFrontZStart - 0.015,
      maxOpenRad: 1.06,
      explodeOffset: [-0.58, 0.0, 0.06],
      isFront: true,
    },
    {
      id: 'rearLeft',
      nodeName: 'Door_Rear_Left',
      label: 'Rear Left Door',
      side: 1,
      zFront: MUSTANG_SPECS.doorSplitZ - MUSTANG_SPECS.doorGap * 0.5,
      zRear: MUSTANG_SPECS.doorRearZEnd + MUSTANG_SPECS.doorGap * 0.5,
      hingeX: rearHingeSide.x - 0.02,
      hingeY: 0,
      hingeZ: MUSTANG_SPECS.doorSplitZ - 0.015,
      maxOpenRad: -0.96,
      explodeOffset: [0.58, 0.0, -0.10],
      isFront: false,
    },
    {
      id: 'rearRight',
      nodeName: 'Door_Rear_Right',
      label: 'Rear Right Door',
      side: -1,
      zFront: MUSTANG_SPECS.doorSplitZ - MUSTANG_SPECS.doorGap * 0.5,
      zRear: MUSTANG_SPECS.doorRearZEnd + MUSTANG_SPECS.doorGap * 0.5,
      hingeX: -(rearHingeSide.x - 0.02),
      hingeY: 0,
      hingeZ: MUSTANG_SPECS.doorSplitZ - 0.015,
      maxOpenRad: 0.96,
      explodeOffset: [-0.58, 0.0, -0.10],
      isFront: false,
    },
  ];
})();

export const MUSTANG_WHEEL_SPECS: ReadonlyArray<WheelSpec> = [
  {
    id: 'Wheel_Front_Left',
    x: MUSTANG_SPECS.frontWheelTrackHalf,
    y: MUSTANG_SPECS.frontWheelRadius,
    z: MUSTANG_SPECS.frontAxleZ,
    radius: MUSTANG_SPECS.frontWheelRadius,
    width: MUSTANG_SPECS.frontTireWidth,
    rimRadius: 0.252,
    side: 1,
    isRear: false,
  },
  {
    id: 'Wheel_Front_Right',
    x: -MUSTANG_SPECS.frontWheelTrackHalf,
    y: MUSTANG_SPECS.frontWheelRadius,
    z: MUSTANG_SPECS.frontAxleZ,
    radius: MUSTANG_SPECS.frontWheelRadius,
    width: MUSTANG_SPECS.frontTireWidth,
    rimRadius: 0.252,
    side: -1,
    isRear: false,
  },
  {
    id: 'Wheel_Rear_Left',
    x: MUSTANG_SPECS.rearWheelTrackHalf,
    y: MUSTANG_SPECS.rearWheelRadius,
    z: MUSTANG_SPECS.rearAxleZ,
    radius: MUSTANG_SPECS.rearWheelRadius,
    width: MUSTANG_SPECS.rearTireWidth,
    rimRadius: 0.256,
    side: 1,
    isRear: true,
  },
  {
    id: 'Wheel_Rear_Right',
    x: -MUSTANG_SPECS.rearWheelTrackHalf,
    y: MUSTANG_SPECS.rearWheelRadius,
    z: MUSTANG_SPECS.rearAxleZ,
    radius: MUSTANG_SPECS.rearWheelRadius,
    width: MUSTANG_SPECS.rearTireWidth,
    rimRadius: 0.256,
    side: -1,
    isRear: true,
  },
];
