import { clamp01, DoorSpec, smoothstep, WheelSpec } from './carDimensions';

export const MALIBU06_SPECS = {
  length: 4.87,
  width: 1.79,
  height: 1.448,
  zFront: 2.435,
  zRear: -2.435,
  zFrontWrap: 1.84,
  zRearWrap: -1.82,
  frontAxleZ: 1.44,
  rearAxleZ: -1.36,
  wheelRadius: 0.33,
  rimRadius: 0.222,
  tireWidth: 0.225,
  frontArchRadius: 0.37,
  rearArchRadius: 0.37,
  frontArchCenterY: 0.338,
  rearArchCenterY: 0.342,
  rockerY: 0.168,
  doorFrontZStart: 0.98,
  doorSplitZ: -0.02,
  doorRearZEnd: -0.94,
} as const;

type Point2D = readonly [number, number];

/**
 * Monotone C1 Fritsch-Carlson cubic spline interpolation:
 * Guarantees smooth continuous derivatives across every knot with zero staircase waves
 * and zero overshoot (eliminates horizontal ripples on hood, beltline, roof, and fenders).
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

// 2009 Chevy Malibu LTZ (7th-gen) sleek rising wedge beltline: low tapered nose rising smoothly to high rear deck!
const MALIBU06_BELT_Y_CURVE: readonly Point2D[] = [
  [-2.44, 0.958],
  [-2.12, 0.978],
  [-1.74, 0.982],
  [-1.24, 0.964],
  [-0.62, 0.942],
  [0.0, 0.922],
  [0.62, 0.898],
  [1.04, 0.882],
  [1.44, 0.844],
  [1.84, 0.794],
  [2.16, 0.738],
  [2.44, 0.678],
];

// Sleek aerodynamic 2009 Chevy Malibu sloping hood sweeping smoothly down to the split dual-port grille
const MALIBU06_HOOD_CENTER_Y_CURVE: readonly Point2D[] = [
  [0.96, 0.916],
  [1.44, 0.878],
  [1.84, 0.828],
  [2.16, 0.766],
  [2.44, 0.692],
];

// Short, crisp sculpted 2009 Malibu LTZ rear trunk decklid
const MALIBU06_TRUNK_CENTER_Y_CURVE: readonly Point2D[] = [
  [-2.44, 0.966],
  [-2.24, 0.992],
  [-1.98, 1.000],
  [-1.74, 0.994],
];

// Iconic 2009 Chevy Malibu sweeping arched coupe-like sedan roofline (single continuous C1 curve, zero header kinks!)
const MALIBU06_ROOF_CENTER_Y_CURVE: readonly Point2D[] = [
  [-1.74, 0.994], // Rear glass base flush with short decklid
  [-1.30, 1.215], // Flowing fastback backlight mid-arch
  [-0.86, 1.382], // Seamless rear roof header transition
  [-0.42, 1.438], // Arched rear passenger headroom
  [-0.08, 1.448], // Sleek curved roof apex
  [0.24, 1.394],  // Seamless front windshield header
  [0.68, 1.168],  // Sleek raked windshield mid-slope
  [1.12, 0.904],  // Forward raked cowl base
];

const MALIBU06_ROOF_HALF_WIDTH_CURVE: readonly Point2D[] = [
  [-1.74, 0.770],
  [-1.30, 0.682],
  [-0.86, 0.612],
  [-0.45, 0.608],
  [0.0, 0.612],
  [0.24, 0.618],
  [0.68, 0.704],
  [1.12, 0.790],
];

// Exact tangent-flat 7th-gen Malibu half-width across [-1.84, +1.86] for 0-crease G1 wrap joins!
const MALIBU06_BASE_HALF_WIDTH_CURVE: readonly Point2D[] = [
  [-2.44, 0.760],
  [-2.18, 0.844],
  [-1.88, 0.888],
  [-1.80, 0.888],
  [-1.36, 0.888],
  [-0.65, 0.888],
  [0.0, 0.888],
  [0.65, 0.888],
  [1.44, 0.888],
  [1.80, 0.888],
  [1.88, 0.888],
  [2.18, 0.822],
  [2.44, 0.718],
];

export function evalMalibu06BeltY(z: number): number {
  return sampleCurve(MALIBU06_BELT_Y_CURVE, z);
}

export function evalMalibu06HoodCenterY(z: number): number {
  return sampleCurve(MALIBU06_HOOD_CENTER_Y_CURVE, z);
}

export function evalMalibu06TrunkCenterY(z: number): number {
  return sampleCurve(MALIBU06_TRUNK_CENTER_Y_CURVE, z);
}

export function evalMalibu06RoofCenterY(z: number): number {
  return sampleCurve(MALIBU06_ROOF_CENTER_Y_CURVE, z);
}

export function evalMalibu06RoofHalfWidth(z: number): number {
  return sampleCurve(MALIBU06_ROOF_HALF_WIDTH_CURVE, z);
}

export function evalMalibu06BaseHalfWidth(z: number): number {
  return sampleCurve(MALIBU06_BASE_HALF_WIDTH_CURVE, z);
}

export function evalMalibu06RockerY(z: number): number {
  const base = MALIBU06_SPECS.rockerY;
  const frontLift = smoothstep(1.84, 2.43, z) * 0.032;
  const rearLift = smoothstep(-1.82, -2.43, z) * 0.056;
  return base + frontLift + rearLift;
}

/**
 * Clean taut 2009 Malibu OEM wheel-arch contour (+1.1cm subtle sedan blister),
 * smoothly decaying to 0 well above beltline & strictly inside [zRearWrap, zFrontWrap]
 * so zero horizontal shoulder ripples appear above the wheel arches.
 */
export function evalMalibu06ArchFlare(z: number, y: number): number {
  const fz = Math.abs(z - MALIBU06_SPECS.frontAxleZ);
  const rz = Math.abs(z - MALIBU06_SPECS.rearAxleZ);

  const fLong = Math.pow(1 - smoothstep(0.24, 0.39, fz), 1.8);
  const rLong = Math.pow(1 - smoothstep(0.26, 0.44, rz), 1.8);

  const fVert = smoothstep(0.16, 0.36, y) * (1 - smoothstep(0.74, 0.96, y));
  const rVert = smoothstep(0.16, 0.38, y) * (1 - smoothstep(0.78, 1.00, y));

  return Math.max(0.011 * fLong * fVert, 0.012 * rLong * rVert);
}

export function malibu06YToBodyV(z: number, y: number): number {
  const rockerY = evalMalibu06RockerY(z);
  const beltY = evalMalibu06BeltY(z);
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
 * Evaluates a point on the sleek 2009 Chevy Malibu LTZ bodyside skin:
 * Clean taut curved doors, subtle upper shoulder contour, and crisp lower rocker tuck for chrome trim.
 */
export function evalMalibu06BodySidePoint(z: number, v: number): { x: number; y: number } {
  const vc = clamp01(v);
  const rockerY = evalMalibu06RockerY(z);
  const beltY = evalMalibu06BeltY(z);
  const y = rockerY + (beltY - rockerY) * Math.pow(vc, 0.94);

  const baseW = evalMalibu06BaseHalfWidth(z);

  const lowerTuck = -0.052 * Math.pow(1 - smoothstep(0.0, 0.24, vc), 1.8);
  const midCrown = 0.020 * Math.sin(vc * Math.PI);
  const shoulderContour = 0.0025 * Math.exp(-Math.pow((vc - 0.78) / 0.13, 2));
  const upperTumble = -0.058 * Math.pow(smoothstep(0.62, 1.0, vc), 1.65);

  const flare = evalMalibu06ArchFlare(z, y);
  const x = baseW + lowerTuck + midCrown + shoulderContour + upperTumble + flare;
  return { x, y };
}

/**
 * 2009 Chevy Malibu sleek rounded aerodynamic nose Z contour.
 */
export function evalMalibu06FrontNoseZ(xFrac: number, v: number): number {
  const a = clamp01(Math.abs(xFrac));
  const vc = clamp01(v);
  const planCurve = -0.205 * Math.pow(a, 1.90) - 0.062 * Math.pow(a, 3.6);
  const noseCrown = 0.028 * Math.sin(vc * Math.PI) * (1 - 0.35 * a * a);
  const lowerTuck = -0.026 * Math.pow(1 - smoothstep(0.0, 0.18, vc), 1.6);
  const hoodRake = -0.064 * Math.pow(smoothstep(0.64, 1.0, vc), 1.45);
  return MALIBU06_SPECS.zFront + planCurve + noseCrown + lowerTuck + hoodRake;
}

/**
 * 2009 Chevy Malibu sculpted rear tail Z contour.
 */
export function evalMalibu06RearTailZ(xFrac: number, v: number): number {
  const a = clamp01(Math.abs(xFrac));
  const vc = clamp01(v);
  const planCurve = 0.155 * Math.pow(a, 2.05) + 0.046 * Math.pow(a, 3.8);
  const bumperLedge = -0.028 * smoothstep(0.16, 0.34, vc) * (1 - smoothstep(0.40, 0.52, vc));
  const lowerTuck = 0.044 * Math.pow(1 - smoothstep(0.0, 0.22, vc), 1.7);
  const upperTuck = 0.032 * Math.pow(smoothstep(0.78, 1.0, vc), 1.6);
  return MALIBU06_SPECS.zRear + planCurve + bumperLedge + lowerTuck + upperTuck;
}

export function evalMalibu06FrontHorseshoe(
  t: number,
  v: number,
  zWrap = MALIBU06_SPECS.zFrontWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = clamp01(Math.abs(t));
  const vc = clamp01(v);

  const sideWrap = evalMalibu06BodySidePoint(zWrap, vc);
  const wrapW = sideWrap.x;
  const zNoseCenter = evalMalibu06FrontNoseZ(0, vc);
  const zDepth = Math.max(0.08, zNoseCenter - zWrap);

  const cornerStart = 0.58;
  let xAbs: number;
  let z: number;

  if (a <= cornerStart) {
    const u = a / cornerStart;
    xAbs = wrapW * 0.805 * u;
    z = evalMalibu06FrontNoseZ(u * 0.88, vc);
  } else {
    const p = (a - cornerStart) / (1 - cornerStart);
    const zCorner = evalMalibu06FrontNoseZ(0.88, vc);
    const xCorner = wrapW * 0.805;

    const p0x = xCorner;
    const p0z = zCorner;
    const p1x = wrapW * 0.982;
    const p1z = zCorner - 0.16 * zDepth;
    const p2x = wrapW;
    const p2z = zWrap + 0.34 * (zCorner - zWrap);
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

  const y = evalMalibu06BodySidePoint(z, vc).y;
  return { x: s * xAbs, y, z };
}

export function evalMalibu06RearHorseshoe(
  t: number,
  v: number,
  zWrap = MALIBU06_SPECS.zRearWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = clamp01(Math.abs(t));
  const vc = clamp01(v);

  const sideWrap = evalMalibu06BodySidePoint(zWrap, vc);
  const wrapW = sideWrap.x;
  const zTailCenter = evalMalibu06RearTailZ(0, vc);
  const zDepth = Math.max(0.08, zWrap - zTailCenter);

  const cornerStart = 0.62;
  let xAbs: number;
  let z: number;

  if (a <= cornerStart) {
    const u = a / cornerStart;
    xAbs = wrapW * 0.855 * u;
    z = evalMalibu06RearTailZ(u * 0.88, vc);
  } else {
    const p = (a - cornerStart) / (1 - cornerStart);
    const zCorner = evalMalibu06RearTailZ(0.88, vc);
    const xCorner = wrapW * 0.855;

    const p0x = xCorner;
    const p0z = zCorner;
    const p1x = wrapW * 0.988;
    const p1z = zCorner + 0.11 * zDepth;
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

  const y = evalMalibu06BodySidePoint(z, vc).y;
  return { x: s * xAbs, y, z };
}

export function evalMalibu06GreenhouseSidePoint(
  z: number,
  vFrac: number,
): { x: number; y: number } {
  const f = clamp01(vFrac);
  const base = evalMalibu06BodySidePoint(z, 1.0);
  const roofW = evalMalibu06RoofHalfWidth(z);
  const roofY = evalMalibu06RoofCenterY(z) - 0.036;

  const x = base.x + (roofW - base.x) * Math.pow(f, 1.08);
  const y = base.y + (roofY - base.y) * f;
  return { x, y };
}

export const MALIBU06_DOOR_SPECS: readonly DoorSpec[] = [
  {
    id: 'frontLeft',
    nodeName: 'Door_Front_Left',
    label: 'Front Left Door',
    side: 1,
    isFront: true,
    zFront: MALIBU06_SPECS.doorFrontZStart,
    zRear: MALIBU06_SPECS.doorSplitZ + 0.002,
    hingeX: 0.82,
    hingeY: 0.56,
    hingeZ: MALIBU06_SPECS.doorFrontZStart - 0.015,
    maxOpenRad: 1.06,
    explodeOffset: [0.58, 0.04, 0.14],
  },
  {
    id: 'frontRight',
    nodeName: 'Door_Front_Right',
    label: 'Front Right Door',
    side: -1,
    isFront: true,
    zFront: MALIBU06_SPECS.doorFrontZStart,
    zRear: MALIBU06_SPECS.doorSplitZ + 0.002,
    hingeX: -0.82,
    hingeY: 0.56,
    hingeZ: MALIBU06_SPECS.doorFrontZStart - 0.015,
    maxOpenRad: -1.06,
    explodeOffset: [-0.58, 0.04, 0.14],
  },
  {
    id: 'rearLeft',
    nodeName: 'Door_Rear_Left',
    label: 'Rear Left Door',
    side: 1,
    isFront: false,
    zFront: MALIBU06_SPECS.doorSplitZ - 0.002,
    zRear: MALIBU06_SPECS.doorRearZEnd,
    hingeX: 0.82,
    hingeY: 0.58,
    hingeZ: MALIBU06_SPECS.doorSplitZ - 0.022,
    maxOpenRad: 1.02,
    explodeOffset: [0.58, 0.04, -0.18],
  },
  {
    id: 'rearRight',
    nodeName: 'Door_Rear_Right',
    label: 'Rear Right Door',
    side: -1,
    isFront: false,
    zFront: MALIBU06_SPECS.doorSplitZ - 0.002,
    zRear: MALIBU06_SPECS.doorRearZEnd,
    hingeX: -0.82,
    hingeY: 0.58,
    hingeZ: MALIBU06_SPECS.doorSplitZ - 0.022,
    maxOpenRad: -1.02,
    explodeOffset: [-0.58, 0.04, -0.18],
  },
];

export const MALIBU06_WHEEL_SPECS: readonly WheelSpec[] = [
  {
    id: 'Wheel_Front_Left',
    x: 0.778,
    y: MALIBU06_SPECS.wheelRadius,
    z: MALIBU06_SPECS.frontAxleZ,
    side: 1,
    radius: MALIBU06_SPECS.wheelRadius,
    rimRadius: MALIBU06_SPECS.rimRadius,
    width: MALIBU06_SPECS.tireWidth,
    isRear: false,
  },
  {
    id: 'Wheel_Front_Right',
    x: -0.778,
    y: MALIBU06_SPECS.wheelRadius,
    z: MALIBU06_SPECS.frontAxleZ,
    side: -1,
    radius: MALIBU06_SPECS.wheelRadius,
    rimRadius: MALIBU06_SPECS.rimRadius,
    width: MALIBU06_SPECS.tireWidth,
    isRear: false,
  },
  {
    id: 'Wheel_Rear_Left',
    x: 0.782,
    y: MALIBU06_SPECS.wheelRadius,
    z: MALIBU06_SPECS.rearAxleZ,
    side: 1,
    radius: MALIBU06_SPECS.wheelRadius,
    rimRadius: MALIBU06_SPECS.rimRadius,
    width: MALIBU06_SPECS.tireWidth,
    isRear: true,
  },
  {
    id: 'Wheel_Rear_Right',
    x: -0.782,
    y: MALIBU06_SPECS.wheelRadius,
    z: MALIBU06_SPECS.rearAxleZ,
    side: -1,
    radius: MALIBU06_SPECS.wheelRadius,
    rimRadius: MALIBU06_SPECS.rimRadius,
    width: MALIBU06_SPECS.tireWidth,
    isRear: true,
  },
];
