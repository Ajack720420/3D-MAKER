import { clamp01, DoorSpec, smoothstep, WheelSpec } from './carDimensions';

/**
 * 2018 Chevrolet Malibu Premier (9th Generation Fastback Midsize Sedan) Authentic Parametric Dimensions:
 * - Real OEM proportions: 4.92m L × 1.85m W × 1.445m H, long 2.83m wheelbase with short sporty overhangs
 * - Sleek coupe-like fastback roofline flowing smoothly into a short kick-up trunk decklid
 * - Iconic 9th-gen Malibu dual sculpted bodyside waves (crisp upper spear + rising lower boomerang scallop)
 * - Modern razor-slim upper grille + bold wide lower hexagonal grille nose contour
 */
export const MALIBU18_SPECS = {
  length: 4.92,
  width: 1.85,
  height: 1.445,
  zFront: 2.46,
  zRear: -2.46,
  zFrontWrap: 1.88,
  zRearWrap: -1.86,
  frontAxleZ: 1.46,
  rearAxleZ: -1.37,
  wheelRadius: 0.342,
  rimRadius: 0.242,
  tireWidth: 0.240,
  frontArchRadius: 0.382,
  rearArchRadius: 0.382,
  frontArchCenterY: 0.348,
  rearArchCenterY: 0.352,
  rockerY: 0.156,
  doorFrontZStart: 0.99,
  doorSplitZ: -0.02,
  doorRearZEnd: -0.96,
} as const;

type Point2D = readonly [number, number];

/**
 * Monotone C1 Fritsch-Carlson cubic spline interpolation:
 * Produces silky Class-A reflections across hood, beltline, fenders, and fastback roof.
 */
function sampleCurve(points: readonly Point2D[], z: number): number {
  const n = points.length;
  if (z <= points[0][0]) return points[0][1];
  if (z >= points[n - 1][0]) return points[n - 1][1];

  let seg = 0;
  for (let i = 0; i < n - 1; i++) {
    if (z >= points[i][0] && z <= points[i + 1][0]) {
      seg = i;
      break;
    }
  }

  const slope = (i: number): number =>
    (points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]);

  const tangent = (i: number): number => {
    if (i === 0) return slope(0);
    if (i === n - 1) return slope(n - 2);
    const d0 = slope(i - 1);
    const d1 = slope(i);
    if (d0 * d1 <= 0) return 0;
    const h0 = points[i][0] - points[i - 1][0];
    const h1 = points[i + 1][0] - points[i][0];
    return (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
  };

  const [z0, y0] = points[seg];
  const [z1, y1] = points[seg + 1];
  const h = z1 - z0;
  const t = (z - z0) / h;
  const m0 = tangent(seg);
  const m1 = tangent(seg + 1);
  const t2 = t * t;
  const t3 = t2 * t;

  return (
    (2 * t3 - 3 * t2 + 1) * y0 +
    (t3 - 2 * t2 + t) * h * m0 +
    (-2 * t3 + 3 * t2) * y1 +
    (t3 - t2) * h * m1
  );
}

// Low, wide, sleek 2018 Malibu rising wedge beltline with sporty subtle rear kick-up spoiler tail
const MALIBU18_BELT_Y_CURVE: readonly Point2D[] = [
  [-2.46, 0.988],
  [-2.22, 0.990],
  [-1.94, 0.982],
  [-1.37, 0.964],
  [-0.70, 0.932],
  [0.0, 0.902],
  [0.70, 0.874],
  [1.06, 0.858],
  [1.46, 0.824],
  [1.88, 0.770],
  [2.20, 0.714],
  [2.46, 0.654],
];

// Sleek, low, wide 2018 Malibu clamshell hood tapering smoothly down to the razor-slim upper grille
const MALIBU18_HOOD_CENTER_Y_CURVE: readonly Point2D[] = [
  [0.98, 0.898],
  [1.46, 0.862],
  [1.88, 0.808],
  [2.20, 0.744],
  [2.46, 0.674],
];

// Short sporty 2018 Malibu fastback trunk decklid with integrated aerodynamic trailing kick-up lip (z ∈ [-2.46, -1.94])
const MALIBU18_TRUNK_CENTER_Y_CURVE: readonly Point2D[] = [
  [-2.46, 1.008],
  [-2.28, 1.014],
  [-2.10, 1.008],
  [-1.94, 1.000],
];

// Iconic 9th-Gen 2018 Malibu Coupe-Like Fastback Roofline (single continuous C1 curve across [-1.94, 1.16])
const MALIBU18_ROOF_CENTER_Y_CURVE: readonly Point2D[] = [
  [-1.94, 0.996], // Ultra-swept fastback rear window base flowing smoothly into short deck
  [-1.44, 1.210], // Long sleek fastback backlight mid-slope
  [-0.92, 1.384], // Flowing rear fastback roof header
  [-0.48, 1.434], // Rear headroom arch
  [-0.08, 1.442], // Sleek low coupe-sedan roof apex
  [0.32, 1.384],  // Raked front windshield header
  [0.75, 1.150],  // Aerodynamic steeply raked windshield slope
  [1.16, 0.876],  // Forward low cowl base
];

const MALIBU18_ROOF_HALF_WIDTH_CURVE: readonly Point2D[] = [
  [-1.94, 0.788],
  [-1.44, 0.712],
  [-0.92, 0.648],
  [-0.45, 0.652],
  [0.0, 0.656],
  [0.32, 0.650],
  [0.75, 0.728],
  [1.16, 0.812],
];

// Exact tangent-flat midsize sedan half-width across [-1.88, +1.90] for zero-crease G1 wrap stitching
const MALIBU18_BASE_HALF_WIDTH_CURVE: readonly Point2D[] = [
  [-2.46, 0.774],
  [-2.22, 0.864],
  [-1.94, 0.916],
  [-1.84, 0.916],
  [-1.37, 0.916],
  [-0.65, 0.916],
  [0.0, 0.916],
  [0.65, 0.916],
  [1.46, 0.916],
  [1.86, 0.916],
  [1.92, 0.916],
  [2.22, 0.834],
  [2.46, 0.716],
];

export function evalMalibu18BeltY(z: number): number {
  return sampleCurve(MALIBU18_BELT_Y_CURVE, z);
}

export function evalMalibu18HoodCenterY(z: number): number {
  return sampleCurve(MALIBU18_HOOD_CENTER_Y_CURVE, z);
}

export function evalMalibu18TrunkCenterY(z: number): number {
  return sampleCurve(MALIBU18_TRUNK_CENTER_Y_CURVE, z);
}

export function evalMalibu18RoofCenterY(z: number): number {
  return sampleCurve(MALIBU18_ROOF_CENTER_Y_CURVE, z);
}

export function evalMalibu18RoofHalfWidth(z: number): number {
  return sampleCurve(MALIBU18_ROOF_HALF_WIDTH_CURVE, z);
}

export function evalMalibu18BaseHalfWidth(z: number): number {
  return sampleCurve(MALIBU18_BASE_HALF_WIDTH_CURVE, z);
}

export function evalMalibu18RockerY(z: number): number {
  const base = MALIBU18_SPECS.rockerY;
  const frontLift = smoothstep(1.88, 2.45, z) * 0.024;
  const rearLift = smoothstep(-1.86, -2.45, z) * 0.052;
  return base + frontLift + rearLift;
}

/**
 * Clean modern sculpted wheel-arch contour (+1.3cm smooth blister), decaying strictly to 0 inside wrap bounds.
 */
export function evalMalibu18ArchFlare(z: number, y: number): number {
  const fz = Math.abs(z - MALIBU18_SPECS.frontAxleZ);
  const rz = Math.abs(z - MALIBU18_SPECS.rearAxleZ);

  const fLong = Math.pow(1 - smoothstep(0.24, 0.40, fz), 1.8);
  const rLong = Math.pow(1 - smoothstep(0.26, 0.46, rz), 1.8);

  const fVert = smoothstep(0.15, 0.36, y) * (1 - smoothstep(0.74, 0.96, y));
  const rVert = smoothstep(0.15, 0.38, y) * (1 - smoothstep(0.78, 1.00, y));

  return Math.max(0.013 * fLong * fVert, 0.015 * rLong * rVert);
}

export function malibu18YToBodyV(z: number, y: number): number {
  const rockerY = evalMalibu18RockerY(z);
  const beltY = evalMalibu18BeltY(z);
  const span = Math.max(0.001, beltY - rockerY);
  const target = clamp01((y - rockerY) / span);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 16; i++) {
    const mid = 0.5 * (lo + hi);
    const eased = Math.pow(mid, 0.94);
    if (eased < target) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

/**
 * Evaluates a point on the athletic 9th-Gen 2018 Chevy Malibu Premier bodyside skin:
 * - Signature crisp upper shoulder spear running through door handles into taillights
 * - Iconic rising lower boomerang door wave / concave scallop sweeping up into muscular rear haunches!
 */
export function evalMalibu18BodySidePoint(z: number, v: number): { x: number; y: number } {
  const vc = clamp01(v);
  const rockerY = evalMalibu18RockerY(z);
  const beltY = evalMalibu18BeltY(z);
  const y = rockerY + (beltY - rockerY) * Math.pow(vc, 0.94);

  const baseW = evalMalibu18BaseHalfWidth(z);

  const lowerTuck = -0.052 * Math.pow(1 - smoothstep(0.0, 0.22, vc), 1.75);
  const midCrown = 0.017 * Math.sin(vc * Math.PI);

  // 1. Razor-crisp upper shoulder character spear running front fender -> door handles -> taillights
  const spearZone = smoothstep(-2.10, -1.86, z) * (1 - smoothstep(1.68, 1.92, z));
  const upperSpear = 0.011 * spearZone * Math.exp(-Math.pow((vc - 0.80) / 0.062, 2));

  // 2. Iconic 2018 Malibu rising lower boomerang wave scallop across both doors into rear quarter!
  const waveZone = smoothstep(-1.12, -0.84, z) * (1 - smoothstep(0.76, 1.04, z));
  const waveFrac = clamp01((0.96 - z) / (0.96 - -1.04)); // 0 at front door -> 1 at rear door
  const waveCenterV = 0.25 + 0.19 * Math.pow(waveFrac, 1.15);
  const lowerScallop = -0.016 * waveZone * Math.exp(-Math.pow((vc - waveCenterV) / 0.095, 2));
  const lowerWaveRidge = 0.008 * waveZone * Math.exp(-Math.pow((vc - (waveCenterV - 0.085)) / 0.055, 2));

  // Subtle athletic rear haunch swell above rear wheel arch
  const haunchZone = smoothstep(-1.78, -1.52, z) * (1 - smoothstep(-1.05, -0.78, z));
  const rearHaunch = 0.010 * haunchZone * Math.exp(-Math.pow((vc - 0.72) / 0.14, 2));

  const upperTumble = -0.054 * Math.pow(smoothstep(0.66, 1.0, vc), 1.6);
  const flare = evalMalibu18ArchFlare(z, y);

  const x =
    baseW +
    lowerTuck +
    midCrown +
    upperSpear +
    lowerScallop +
    lowerWaveRidge +
    rearHaunch +
    upperTumble +
    flare;
  return { x, y };
}

/**
 * Front nose Z contour: sleek sculpted modern 2018 Malibu arrow-tapered nose with proud dual-port center prow.
 */
export function evalMalibu18FrontNoseZ(xFrac: number, v: number): number {
  const a = clamp01(Math.abs(xFrac));
  const vc = clamp01(v);
  const planCurve = -0.220 * Math.pow(a, 1.85) - 0.075 * Math.pow(a, 3.6);
  const prowCrown = 0.032 * Math.sin(vc * Math.PI) * (1 - smoothstep(0.28, 0.66, a));
  const splitterProj = 0.026 * Math.pow(1 - smoothstep(0.0, 0.22, vc), 1.45) * (1 - 0.38 * a * a);
  const hoodRake = -0.068 * Math.pow(smoothstep(0.66, 1.0, vc), 1.45);
  return MALIBU18_SPECS.zFront + planCurve + prowCrown + splitterProj + hoodRake;
}

/**
 * Rear tail Z contour: athletic modern 2018 Malibu fastback tail with sculpted diffuser tuck & integrated deck kick-up.
 */
export function evalMalibu18RearTailZ(xFrac: number, v: number): number {
  const a = clamp01(Math.abs(xFrac));
  const vc = clamp01(v);
  const planCurve = 0.175 * Math.pow(a, 2.0) + 0.052 * Math.pow(a, 3.8);
  const bumperShelf = -0.028 * smoothstep(0.18, 0.34, vc) * (1 - smoothstep(0.40, 0.54, vc));
  const lowerTuck = 0.044 * Math.pow(1 - smoothstep(0.0, 0.22, vc), 1.7);
  // Subtle sporty trailing spoiler kick-out at top of decklid (vc -> 1.0)
  const deckSpoilerLip = -0.022 * Math.pow(smoothstep(0.84, 1.0, vc), 1.6) * (1 - 0.45 * a * a);
  return MALIBU18_SPECS.zRear + planCurve + bumperShelf + lowerTuck + deckSpoilerLip;
}

/**
 * Seamless G1 horseshoe curve around the aerodynamic 2018 Malibu front fascia.
 */
export function evalMalibu18FrontHorseshoe(
  t: number,
  v: number,
  zWrap = MALIBU18_SPECS.zFrontWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = clamp01(Math.abs(t));
  const vc = clamp01(v);

  const sideWrap = evalMalibu18BodySidePoint(zWrap, vc);
  const wrapW = sideWrap.x;
  const zNoseCenter = evalMalibu18FrontNoseZ(0, vc);
  const zDepth = Math.max(0.08, zNoseCenter - zWrap);

  const cornerStart = 0.58;
  let xAbs: number;
  let z: number;

  if (a <= cornerStart) {
    const u = a / cornerStart;
    xAbs = wrapW * 0.805 * u;
    z = evalMalibu18FrontNoseZ(u * 0.88, vc);
  } else {
    const p = (a - cornerStart) / (1 - cornerStart);
    const zCorner = evalMalibu18FrontNoseZ(0.88, vc);
    const xCorner = wrapW * 0.805;

    const p0x = xCorner;
    const p0z = zCorner;
    const p1x = wrapW * 0.982;
    const p1z = zCorner - 0.16 * zDepth;
    const p2x = wrapW;
    const p2z = zWrap + 0.36 * (zCorner - zWrap);
    const p3x = wrapW;
    const p3z = zWrap;

    const mp = 1 - p;
    xAbs =
      mp * mp * mp * p0x +
      3 * mp * mp * p * p1x +
      3 * mp * p * p * p2x +
      p * p * p * p3x;
    z =
      mp * mp * mp * p0z +
      3 * mp * mp * p * p1z +
      3 * mp * p * p * p2z +
      p * p * p * p3z;
  }

  const y = evalMalibu18BodySidePoint(z, vc).y;
  return { x: s * xAbs, y, z };
}

/**
 * Seamless G1 horseshoe curve around the athletic 2018 Malibu rear fascia.
 */
export function evalMalibu18RearHorseshoe(
  t: number,
  v: number,
  zWrap = MALIBU18_SPECS.zRearWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = clamp01(Math.abs(t));
  const vc = clamp01(v);

  const sideWrap = evalMalibu18BodySidePoint(zWrap, vc);
  const wrapW = sideWrap.x;
  const zTailCenter = evalMalibu18RearTailZ(0, vc);
  const zDepth = Math.max(0.08, zWrap - zTailCenter);

  const cornerStart = 0.62;
  let xAbs: number;
  let z: number;

  if (a <= cornerStart) {
    const u = a / cornerStart;
    xAbs = wrapW * 0.860 * u;
    z = evalMalibu18RearTailZ(u * 0.88, vc);
  } else {
    const p = (a - cornerStart) / (1 - cornerStart);
    const zCorner = evalMalibu18RearTailZ(0.88, vc);
    const xCorner = wrapW * 0.860;

    const p0x = xCorner;
    const p0z = zCorner;
    const p1x = wrapW * 0.990;
    const p1z = zCorner + 0.10 * zDepth;
    const p2x = wrapW;
    const p2z = zWrap - 0.38 * (zWrap - zCorner);
    const p3x = wrapW;
    const p3z = zWrap;

    const mp = 1 - p;
    xAbs =
      mp * mp * mp * p0x +
      3 * mp * mp * p * p1x +
      3 * mp * p * p * p2x +
      p * p * p * p3x;
    z =
      mp * mp * mp * p0z +
      3 * mp * mp * p * p1z +
      3 * mp * p * p * p2z +
      p * p * p * p3z;
  }

  const y = evalMalibu18BodySidePoint(z, vc).y;
  return { x: s * xAbs, y, z };
}

/**
 * Evaluates a point along the sleek fastback 2018 Malibu greenhouse tumblehome.
 */
export function evalMalibu18GreenhouseSidePoint(
  z: number,
  vFrac: number,
): { x: number; y: number } {
  const f = clamp01(vFrac);
  const base = evalMalibu18BodySidePoint(z, 1.0);
  const roofW = evalMalibu18RoofHalfWidth(z);
  const roofY = evalMalibu18RoofCenterY(z) - 0.032;

  const x = base.x + (roofW - base.x) * Math.pow(f, 1.07);
  const y = base.y + (roofY - base.y) * f;
  return { x, y };
}

/**
 * 4 Separate Hinged Sedan Doors with crisp 4mm OEM shutline (±0.002).
 */
export const MALIBU18_DOOR_SPECS: readonly DoorSpec[] = [
  {
    id: 'frontLeft',
    nodeName: 'Door_Front_Left',
    label: 'Front Left Door',
    side: 1,
    isFront: true,
    zFront: MALIBU18_SPECS.doorFrontZStart,
    zRear: MALIBU18_SPECS.doorSplitZ + 0.001,
    hingeX: 0.85,
    hingeY: 0.56,
    hingeZ: MALIBU18_SPECS.doorFrontZStart - 0.015,
    maxOpenRad: 1.06,
    explodeOffset: [0.58, 0.04, 0.14],
  },
  {
    id: 'frontRight',
    nodeName: 'Door_Front_Right',
    label: 'Front Right Door',
    side: -1,
    isFront: true,
    zFront: MALIBU18_SPECS.doorFrontZStart,
    zRear: MALIBU18_SPECS.doorSplitZ + 0.001,
    hingeX: -0.85,
    hingeY: 0.56,
    hingeZ: MALIBU18_SPECS.doorFrontZStart - 0.015,
    maxOpenRad: -1.06,
    explodeOffset: [-0.58, 0.04, 0.14],
  },
  {
    id: 'rearLeft',
    nodeName: 'Door_Rear_Left',
    label: 'Rear Left Door',
    side: 1,
    isFront: false,
    zFront: MALIBU18_SPECS.doorSplitZ - 0.001,
    zRear: MALIBU18_SPECS.doorRearZEnd,
    hingeX: 0.85,
    hingeY: 0.58,
    hingeZ: MALIBU18_SPECS.doorSplitZ - 0.022,
    maxOpenRad: 1.02,
    explodeOffset: [0.58, 0.04, -0.18],
  },
  {
    id: 'rearRight',
    nodeName: 'Door_Rear_Right',
    label: 'Rear Right Door',
    side: -1,
    isFront: false,
    zFront: MALIBU18_SPECS.doorSplitZ - 0.001,
    zRear: MALIBU18_SPECS.doorRearZEnd,
    hingeX: -0.85,
    hingeY: 0.58,
    hingeZ: MALIBU18_SPECS.doorSplitZ - 0.022,
    maxOpenRad: -1.02,
    explodeOffset: [-0.58, 0.04, -0.18],
  },
];

/**
 * 19" OEM Machined Aluminum 5-Split-Spoke Premier Sedan Wheels flush on y = 0.
 */
export const MALIBU18_WHEEL_SPECS: readonly WheelSpec[] = [
  {
    id: 'Wheel_Front_Left',
    x: 0.796,
    y: MALIBU18_SPECS.wheelRadius,
    z: MALIBU18_SPECS.frontAxleZ,
    side: 1,
    radius: MALIBU18_SPECS.wheelRadius,
    rimRadius: MALIBU18_SPECS.rimRadius,
    width: MALIBU18_SPECS.tireWidth,
    isRear: false,
  },
  {
    id: 'Wheel_Front_Right',
    x: -0.796,
    y: MALIBU18_SPECS.wheelRadius,
    z: MALIBU18_SPECS.frontAxleZ,
    side: -1,
    radius: MALIBU18_SPECS.wheelRadius,
    rimRadius: MALIBU18_SPECS.rimRadius,
    width: MALIBU18_SPECS.tireWidth,
    isRear: false,
  },
  {
    id: 'Wheel_Rear_Left',
    x: 0.802,
    y: MALIBU18_SPECS.wheelRadius,
    z: MALIBU18_SPECS.rearAxleZ,
    side: 1,
    radius: MALIBU18_SPECS.wheelRadius,
    rimRadius: MALIBU18_SPECS.rimRadius,
    width: MALIBU18_SPECS.tireWidth,
    isRear: true,
  },
  {
    id: 'Wheel_Rear_Right',
    x: -0.802,
    y: MALIBU18_SPECS.wheelRadius,
    z: MALIBU18_SPECS.rearAxleZ,
    side: -1,
    radius: MALIBU18_SPECS.wheelRadius,
    rimRadius: MALIBU18_SPECS.rimRadius,
    width: MALIBU18_SPECS.tireWidth,
    isRear: true,
  },
];
