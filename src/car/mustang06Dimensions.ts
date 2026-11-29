/**
 * Pure mathematical Class-A surface & dimensional blueprint for the 2006 S197
 * Ford Mustang GT Convertible (5th Generation Retro-Modern Classic).
 *
 * Authentic 2006 S197 Mustang GT Convertible proportions:
 *   - Trim, classic retro pony-car stance: length 4.77m, width ~1.88m, flat horizontal retro beltline (~0.96m)
 *   - Open-top convertible: raked standalone windshield frame (top 1.31m) with ZERO roof behind header!
 *   - Classic long flat-crowned retro hood, horizontal rear convertible deck, subtle S197 C-scoop door flank
 *   - Iconic forward-slanted retro shark-nose front grille housing dual round GT fog lamps & round headlamps
 *   - Classic upright flat S197 rear tail panel with 3 vertical rectangular tri-bar taillights & faux gas cap
 *   - Exact G1 zero-slope wrap joins at zFrontWrap (+2.00m) and zRearWrap (-1.96m)
 *
 * Coordinate system (meters, right-handed Y-up):
 *   +Z = front bumper (+2.39m)
 *   -Z = rear bumper  (-2.38m)
 *   +Y = up (ground = 0.00m)
 *   +X = left (driver side), -X = right (passenger side)
 */

import { clamp01, DoorSpec, smoothstep, WheelSpec } from './carDimensions';

export const MUSTANG06_SPECS = {
  zFront: 2.39,
  zRear: -2.38,
  rockerY: 0.148,
  frontAxleZ: 1.46,
  rearAxleZ: -1.34,
  frontWheelRadius: 0.344,
  rearWheelRadius: 0.348,
  frontArchRadius: 0.386,
  rearArchRadius: 0.392,
  frontWheelTrackHalf: 0.818,
  rearWheelTrackHalf: 0.828,
  frontTireWidth: 0.255,
  rearTireWidth: 0.275,
  // 4 separate flush modular convertible doors clearing both front & rear wheel arches cleanly
  doorFrontZStart: 0.92,
  doorSplitZ: -0.24,
  doorRearZEnd: -0.84,
  doorGap: 0.0045,
  // Exact G1-continuous wrap joins clear of wheel arches
  zFrontWrap: 2.00,
  zRearWrap: -1.96,
  // Standalone open-top convertible windshield header Z & base cowl Z
  zWindshieldTop: 0.14,
  zWindshieldBase: 0.90,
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

// Classic 2006 S197 Mustang Convertible horizontal retro beltline: crisp flat rear deck & straight waist!
const MUSTANG06_BELT_Y: ReadonlyArray<readonly [number, number]> = [
  [-2.38, 0.958], // Classic flat S197 convertible trunk tail
  [-1.96, 0.966],
  [-1.34, 0.968], // Flat classic convertible rear quarter shoulder
  [-0.84, 0.952],
  [-0.24, 0.942], // Straight retro open-top door beltline
  [0.55, 0.938],
  [0.92, 0.938],  // Crisp cowl corner
  [1.46, 0.924],  // Flat-crowned classic S197 front fender
  [2.00, 0.878],  // Subtle retro front taper
  [2.39, 0.842],  // Iconic 2006 Mustang forward-slanted brow!
];

// Long retro flat-crowned 2006 Mustang GT hood centerline
const MUSTANG06_HOOD_CENTER_Y: ReadonlyArray<readonly [number, number]> = [
  [0.84, 0.974],
  [1.26, 0.962],
  [1.68, 0.932],
  [2.00, 0.896],
  [2.39, 0.854],
];

// Trim, classic 2006 S197 plan-view half-width (sleek 1.88m pony-car proportions, gentle rear hip swell)
const MUSTANG06_BASE_W: ReadonlyArray<readonly [number, number]> = [
  [-2.38, 0.878],
  [-1.96, 0.878],
  [-1.34, 0.916], // Classic subtle S197 rear haunch swell
  [-0.84, 0.896],
  [-0.15, 0.884], // Clean retro straight flank
  [0.72, 0.888],
  [1.46, 0.904],  // Clean front fender crown
  [2.00, 0.878],
  [2.39, 0.878],
];

export function evalMustang06BeltY(z: number): number {
  return sampleCurve(MUSTANG06_BELT_Y, z);
}

export function evalMustang06HoodCenterY(z: number): number {
  return sampleCurve(MUSTANG06_HOOD_CENTER_Y, z);
}

/**
 * Evaluates the standalone raked open-top convertible windshield centerline height
 * for z ∈ [zWindshieldTop (0.14), zWindshieldBase (0.90)].
 */
export function evalMustang06WindshieldCenterY(z: number): number {
  const t = clamp01(
    (z - MUSTANG06_SPECS.zWindshieldTop) /
      (MUSTANG06_SPECS.zWindshieldBase - MUSTANG06_SPECS.zWindshieldTop),
  );
  const yTop = 1.310;
  const yBot = 0.968;
  // Gentle aerodynamic curve near top header, crisp sporty rake down to cowl
  const s = 0.25 * t * t + 0.75 * t;
  return yTop + (yBot - yTop) * s;
}

/** Evaluates convertible windshield half-width tapering gracefully upward to the open-air header */
export function evalMustang06WindshieldHalfWidth(z: number): number {
  const t = clamp01(
    (z - MUSTANG06_SPECS.zWindshieldTop) /
      (MUSTANG06_SPECS.zWindshieldBase - MUSTANG06_SPECS.zWindshieldTop),
  );
  const wTop = 0.642;
  const wBot = 0.778;
  return wTop + (wBot - wTop) * (0.4 * t + 0.6 * t * t * (3 - 2 * t));
}

/** Exact G1 zero-slope plan-view half-width at zFrontWrap (+2.00) and zRearWrap (-1.96) */
export function evalMustang06BaseHalfWidth(z: number): number {
  const raw = sampleCurve(MUSTANG06_BASE_W, z);
  const baseCorner = 0.878;
  const swell = raw - baseCorner;
  const g1Fade =
    smoothstep(MUSTANG06_SPECS.zRearWrap, MUSTANG06_SPECS.zRearWrap + 0.48, z) *
    (1 - smoothstep(MUSTANG06_SPECS.zFrontWrap - 0.48, MUSTANG06_SPECS.zFrontWrap, z));
  return baseCorner + swell * g1Fade;
}

export function evalMustang06RockerY(z: number): number {
  if (z > 1.88) {
    const t = clamp01((z - 1.88) / (MUSTANG06_SPECS.zFront - 1.88));
    return MUSTANG06_SPECS.rockerY + 0.014 * t * t;
  }
  if (z < -1.78) {
    const t = clamp01((-1.78 - z) / (-1.78 - MUSTANG06_SPECS.zRear));
    return MUSTANG06_SPECS.rockerY + 0.044 * t * t;
  }
  return MUSTANG06_SPECS.rockerY;
}

/**
 * Clean retro 2006 S197 subtle circular wheel-arch lips (+2.0cm front, +2.6cm rear)
 * decaying smoothly to exact 0.000 slope strictly inside zFrontWrap (+2.00) & zRearWrap (-1.96).
 */
export function evalMustang06FenderFlare(z: number, y: number): number {
  let bulge = 0;

  const dfZ = z - MUSTANG06_SPECS.frontAxleZ;
  const dfY = y - MUSTANG06_SPECS.frontWheelRadius;
  const rFront = Math.hypot(dfZ, dfY);
  const rFInner = MUSTANG06_SPECS.frontArchRadius - 0.010;
  const rFOuter = MUSTANG06_SPECS.frontArchRadius + 0.145; // 1.46 + 0.531 = 1.991 < 2.00!
  if (rFront < rFOuter && y > 0.14 && y < 0.88) {
    const t = clamp01((rFront - rFInner) / (rFOuter - rFInner));
    const collar = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * t), 1.9);
    const vertFade = smoothstep(0.14, 0.24, y) * (1 - smoothstep(0.76, 0.88, y));
    bulge += 0.020 * collar * vertFade;
  }

  const drZ = z - MUSTANG06_SPECS.rearAxleZ;
  const drY = y - MUSTANG06_SPECS.rearWheelRadius;
  const rRear = Math.hypot(drZ, drY);
  const rRInner = MUSTANG06_SPECS.rearArchRadius - 0.010;
  const rROuter = MUSTANG06_SPECS.rearArchRadius + 0.195; // -1.34 - 0.587 = -1.927 > -1.96!
  if (rRear < rROuter && y > 0.14 && y < 0.94) {
    const t = clamp01((rRear - rRInner) / (rROuter - rRInner));
    const collar = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * t), 1.85);
    const vertFade = smoothstep(0.14, 0.24, y) * (1 - smoothstep(0.82, 0.94, y));
    bulge += 0.026 * collar * vertFade;
  }

  return bulge;
}

/** Exact inverse of evalMustang06BodySidePoint vertical mapping for 0.000mm wheel-arch stitching */
export function mustang06YToBodyV(z: number, y: number): number {
  const beltY = evalMustang06BeltY(z);
  const bottomY = evalMustang06RockerY(z);
  const totalH = Math.max(0.01, beltY - bottomY);
  const yNorm = clamp01((y - bottomY) / totalH);

  if (yNorm <= 0.86) {
    return (yNorm / 0.86) * 0.74;
  }
  const sinVal = clamp01((yNorm - 0.86) / 0.14);
  return 0.74 + 0.26 * (Math.asin(sinVal) / (Math.PI * 0.5));
}

/**
 * Evaluates the classic 2006 S197 Mustang GT Convertible sculpted side flank:
 * - Clean crisp retro upper shoulder roll (v ∈ [0.74, 1.0])
 * - Subtle iconic S197 Mustang retro C-scoop body-side cove sweeping along mid-lower doors
 * - Classic straight rocker tuck & subtle circular wheel-arch lips
 */
export function evalMustang06BodySidePoint(z: number, v: number): { x: number; y: number } {
  const beltY = evalMustang06BeltY(z);
  const bottomY = evalMustang06RockerY(z);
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
    shoulderInset = -0.068 * (1 - Math.cos(ang));
  }

  const baseW = evalMustang06BaseHalfWidth(z);
  const rockerTuck = -0.052 * Math.pow(1 - smoothstep(0.0, 0.22, v), 1.4);
  const midBarrel = 0.044 * Math.sin(clamp01((v - 0.04) / 0.88) * Math.PI);

  // Classic 2006 S197 retro horizontal C-scoop cove indent across the door flank!
  const cScoopLong = smoothstep(-0.92, -0.58, z) * (1 - smoothstep(0.55, 0.90, z));
  const cScoopDepth = -0.022 * cScoopLong * Math.exp(-Math.pow((v - 0.44) / 0.135, 2));

  // Crisp subtle retro character ridge running cleanly along the upper shoulder
  const shoulderLine =
    0.011 *
    smoothstep(-1.86, -1.46, z) *
    (1 - smoothstep(1.54, 1.90, z)) *
    Math.exp(-Math.pow((v - 0.72) / 0.052, 2));

  const flare = evalMustang06FenderFlare(z, y);

  const x = baseW + rockerTuck + midBarrel + shoulderInset + cScoopDepth + shoulderLine + flare;
  return { x, y };
}

/** Iconic 2006 S197 forward-slanted retro Mustang nose profile */
export function evalMustang06FrontNoseZ(v: number): number {
  const lowerLip = 0.024 * Math.exp(-Math.pow((v - 0.08) / 0.09, 2));
  const chinRecess = -0.016 * Math.exp(-Math.pow((v - 0.26) / 0.13, 2));
  // Classic 1967-inspired 2006 S197 forward-slanting upper grille overhang!
  const retroSharkBrow = 0.048 * Math.exp(-Math.pow((v - 0.76) / 0.18, 2));
  const topHoodRoll = -0.040 * Math.pow(smoothstep(0.84, 1.0, v), 1.5);
  return MUSTANG06_SPECS.zFront + lowerLip + chinRecess + retroSharkBrow + topHoodRoll;
}

/** Classic upright flat 2006 S197 Mustang rear tail profile with subtle bumper step */
export function evalMustang06RearTailZ(v: number): number {
  // Subtle classic S197 upper tail vertical plane + protruding rounded rear bumper shelf!
  const upperFlat = 0.018 * Math.exp(-Math.pow((v - 0.68) / 0.16, 2));
  const bumperShelf = -0.036 * Math.exp(-Math.pow((v - 0.34) / 0.12, 2));
  const lowerTuck = 0.058 * (1 - smoothstep(0.03, 0.24, v));
  const deckRoll = 0.016 * Math.pow(smoothstep(0.86, 1.0, v), 1.4);
  return MUSTANG06_SPECS.zRear + upperFlat + bumperShelf + lowerTuck + deckRoll;
}

/** G1/G2-continuous 2006 S197 Mustang Front Horseshoe Wrap */
export function evalMustang06FrontHorseshoe(
  t: number,
  v: number,
  zJoin: number = MUSTANG06_SPECS.zFrontWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = Math.abs(t);
  const joinPt = evalMustang06BodySidePoint(zJoin, v);

  const theta = a * Math.PI * 0.5;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  const halfW = joinPt.x;
  const depth = Math.max(0.10, evalMustang06FrontNoseZ(v) - zJoin);

  const p = 2.38;
  const denom = Math.pow(Math.pow(sinT, p) + Math.pow(cosT, p), 1 / p);
  const uX = sinT / denom;
  const uZ = cosT / denom;

  // Classic retro Mustang gentle center nose point
  const nosePoint = 0.046 * Math.pow(cosT, 1.9);
  const z = zJoin + depth * uZ + nosePoint;
  const x = s * halfW * uX;
  const zClamped = Math.min(MUSTANG06_SPECS.zFront, Math.max(MUSTANG06_SPECS.zRear, z));
  const y = evalMustang06BodySidePoint(zClamped, v).y;

  return { x, y, z };
}

/** G1/G2-continuous 2006 S197 Mustang Rear Horseshoe Wrap */
export function evalMustang06RearHorseshoe(
  t: number,
  v: number,
  zJoin: number = MUSTANG06_SPECS.zRearWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = Math.abs(t);
  const joinPt = evalMustang06BodySidePoint(zJoin, v);

  const theta = a * Math.PI * 0.5;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  const halfW = joinPt.x;
  const depth = Math.max(0.10, zJoin - evalMustang06RearTailZ(v));

  const p = 2.85;
  const denom = Math.pow(Math.pow(sinT, p) + Math.pow(cosT, p), 1 / p);
  const uX = sinT / denom;
  const uZ = cosT / denom;

  const tailCrown = -0.022 * Math.pow(cosT, 2.0);
  const z = zJoin - depth * uZ + tailCrown;
  const x = s * halfW * uX;
  const zClamped = Math.min(MUSTANG06_SPECS.zFront, Math.max(MUSTANG06_SPECS.zRear, z));
  const y = evalMustang06BodySidePoint(zClamped, v).y;

  return { x, y, z };
}

export const MUSTANG06_DOOR_SPECS: ReadonlyArray<DoorSpec> = (() => {
  const frontHingeSide = evalMustang06BodySidePoint(MUSTANG06_SPECS.doorFrontZStart, 0.55);
  const rearHingeSide = evalMustang06BodySidePoint(MUSTANG06_SPECS.doorSplitZ, 0.55);

  return [
    {
      id: 'frontLeft',
      nodeName: 'Door_Front_Left',
      label: 'Front Left Door',
      side: 1,
      zFront: MUSTANG06_SPECS.doorFrontZStart - MUSTANG06_SPECS.doorGap * 0.5,
      zRear: MUSTANG06_SPECS.doorSplitZ + MUSTANG06_SPECS.doorGap * 0.5,
      hingeX: frontHingeSide.x - 0.02,
      hingeY: 0,
      hingeZ: MUSTANG06_SPECS.doorFrontZStart - 0.015,
      maxOpenRad: -1.06,
      explodeOffset: [0.58, 0.0, 0.06],
      isFront: true,
    },
    {
      id: 'frontRight',
      nodeName: 'Door_Front_Right',
      label: 'Front Right Door',
      side: -1,
      zFront: MUSTANG06_SPECS.doorFrontZStart - MUSTANG06_SPECS.doorGap * 0.5,
      zRear: MUSTANG06_SPECS.doorSplitZ + MUSTANG06_SPECS.doorGap * 0.5,
      hingeX: -(frontHingeSide.x - 0.02),
      hingeY: 0,
      hingeZ: MUSTANG06_SPECS.doorFrontZStart - 0.015,
      maxOpenRad: 1.06,
      explodeOffset: [-0.58, 0.0, 0.06],
      isFront: true,
    },
    {
      id: 'rearLeft',
      nodeName: 'Door_Rear_Left',
      label: 'Rear Left Door',
      side: 1,
      zFront: MUSTANG06_SPECS.doorSplitZ - MUSTANG06_SPECS.doorGap * 0.5,
      zRear: MUSTANG06_SPECS.doorRearZEnd + MUSTANG06_SPECS.doorGap * 0.5,
      hingeX: rearHingeSide.x - 0.02,
      hingeY: 0,
      hingeZ: MUSTANG06_SPECS.doorSplitZ - 0.015,
      maxOpenRad: -0.96,
      explodeOffset: [0.58, 0.0, -0.10],
      isFront: false,
    },
    {
      id: 'rearRight',
      nodeName: 'Door_Rear_Right',
      label: 'Rear Right Door',
      side: -1,
      zFront: MUSTANG06_SPECS.doorSplitZ - MUSTANG06_SPECS.doorGap * 0.5,
      zRear: MUSTANG06_SPECS.doorRearZEnd + MUSTANG06_SPECS.doorGap * 0.5,
      hingeX: -(rearHingeSide.x - 0.02),
      hingeY: 0,
      hingeZ: MUSTANG06_SPECS.doorSplitZ - 0.015,
      maxOpenRad: 0.96,
      explodeOffset: [-0.58, 0.0, -0.10],
      isFront: false,
    },
  ];
})();

export const MUSTANG06_WHEEL_SPECS: ReadonlyArray<WheelSpec> = [
  {
    id: 'Wheel_Front_Left',
    x: MUSTANG06_SPECS.frontWheelTrackHalf,
    y: MUSTANG06_SPECS.frontWheelRadius,
    z: MUSTANG06_SPECS.frontAxleZ,
    radius: MUSTANG06_SPECS.frontWheelRadius,
    width: MUSTANG06_SPECS.frontTireWidth,
    rimRadius: 0.236,
    side: 1,
    isRear: false,
  },
  {
    id: 'Wheel_Front_Right',
    x: -MUSTANG06_SPECS.frontWheelTrackHalf,
    y: MUSTANG06_SPECS.frontWheelRadius,
    z: MUSTANG06_SPECS.frontAxleZ,
    radius: MUSTANG06_SPECS.frontWheelRadius,
    width: MUSTANG06_SPECS.frontTireWidth,
    rimRadius: 0.236,
    side: -1,
    isRear: false,
  },
  {
    id: 'Wheel_Rear_Left',
    x: MUSTANG06_SPECS.rearWheelTrackHalf,
    y: MUSTANG06_SPECS.rearWheelRadius,
    z: MUSTANG06_SPECS.rearAxleZ,
    radius: MUSTANG06_SPECS.rearWheelRadius,
    width: MUSTANG06_SPECS.rearTireWidth,
    rimRadius: 0.240,
    side: 1,
    isRear: true,
  },
  {
    id: 'Wheel_Rear_Right',
    x: -MUSTANG06_SPECS.rearWheelTrackHalf,
    y: MUSTANG06_SPECS.rearWheelRadius,
    z: MUSTANG06_SPECS.rearAxleZ,
    radius: MUSTANG06_SPECS.rearWheelRadius,
    width: MUSTANG06_SPECS.rearTireWidth,
    rimRadius: 0.240,
    side: -1,
    isRear: true,
  },
];
