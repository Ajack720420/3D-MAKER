import { clamp01, DoorSpec, smoothstep, WheelSpec } from './carDimensions';

/**
 * 2008/2009 Ford Fusion SEL (1st-Gen CD3 Midsize Sedan) Authentic Parametric Dimensions:
 * - Real OEM proportions: 4.83m L × 1.83m W × 1.445m H, 2.73m wheelbase
 * - Distinct forward-sloping aerodynamic wedge nose tapering smoothly into the 3-bar chrome grille
 * - Long, wide-shouldered European CD3 arched greenhouse with sweeping fast-raked backlight & short crisp high trunk deck
 * - Taut horizontal upper character shoulder crease + crisp OEM stamped circular wheel-arch eyebrows
 */
export const FUSION08_SPECS = {
  length: 4.83,
  width: 1.83,
  height: 1.445,
  zFront: 2.415,
  zRear: -2.415,
  zFrontWrap: 1.84,
  zRearWrap: -1.84,
  frontAxleZ: 1.41,
  rearAxleZ: -1.32,
  wheelRadius: 0.324,
  rimRadius: 0.218,
  tireWidth: 0.222,
  frontArchRadius: 0.366,
  rearArchRadius: 0.366,
  frontArchCenterY: 0.332,
  rearArchCenterY: 0.336,
  rockerY: 0.162,
  doorFrontZStart: 0.96,
  doorSplitZ: -0.04,
  doorRearZEnd: -0.92,
} as const;

type Point2D = readonly [number, number];

/**
 * Monotone C1 Fritsch-Carlson cubic spline interpolation:
 * Eliminates zero-derivative wave artifacts across hood, beltline, fenders, and roof knots.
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

// Authentic 2008/2009 Ford Fusion strong rising wedge beltline: low sharp nose rising tautly to tall crisp rear deck
const FUSION08_BELT_Y_CURVE: readonly Point2D[] = [
  [-2.42, 0.986],
  [-2.12, 0.988],
  [-1.78, 0.984],
  [-1.32, 0.968],
  [-0.72, 0.936],
  [0.0, 0.902],
  [0.68, 0.870],
  [1.06, 0.854],
  [1.41, 0.822],
  [1.84, 0.770],
  [2.16, 0.712],
  [2.42, 0.652],
];

// Sleek sloping 2008/2009 Ford Fusion clamshell hood dipping cleanly toward the 3-bar chrome grille
const FUSION08_HOOD_CENTER_Y_CURVE: readonly Point2D[] = [
  [0.98, 0.892],
  [1.41, 0.858],
  [1.84, 0.806],
  [2.16, 0.742],
  [2.42, 0.672],
];

// Crisp, short, tall 2008/2009 Ford Fusion 3-box sedan trunk decklid (z ∈ [-2.42, -1.78])
const FUSION08_TRUNK_CENTER_Y_CURVE: readonly Point2D[] = [
  [-2.42, 1.006],
  [-2.18, 1.012],
  [-1.96, 1.008],
  [-1.78, 1.002],
];

// Authentic long, low, continuous European CD3 arched greenhouse (raked A-pillar, generous roof, fast-sloping backlight)
const FUSION08_ROOF_CENTER_Y_CURVE: readonly Point2D[] = [
  [-1.78, 0.998], // Rear window base flush with tall trunk deck
  [-1.38, 1.218], // Long sleek swept backlight mid-slope
  [-0.98, 1.388], // Smooth rear roof header
  [-0.56, 1.436], // Generous rear passenger headroom
  [-0.14, 1.445], // Smooth continuous roof apex
  [0.32, 1.390],  // Sleek forward windshield header
  [0.74, 1.158],  // Aerodynamic raked windshield mid-slope
  [1.14, 0.874],  // Forward low cowl base
];

// Wider, planted European-style CD3 sedan greenhouse (confident proportions, NOT narrow/pin-headed!)
const FUSION08_ROOF_HALF_WIDTH_CURVE: readonly Point2D[] = [
  [-1.78, 0.788],
  [-1.38, 0.716],
  [-0.98, 0.662],
  [-0.50, 0.668],
  [0.0, 0.672],
  [0.32, 0.668],
  [0.74, 0.734],
  [1.14, 0.806],
];

// Exact tangent-flat midsize sedan half-width across [-1.86, +1.86] for 0-crease G1 wrap stitching,
// tapering sharper at front nose corners for authentic 2009 Fusion aerodynamic wedge plan-view!
const FUSION08_BASE_HALF_WIDTH_CURVE: readonly Point2D[] = [
  [-2.42, 0.774],
  [-2.18, 0.858],
  [-1.92, 0.904],
  [-1.82, 0.904],
  [-1.32, 0.904],
  [-0.65, 0.904],
  [0.0, 0.904],
  [0.65, 0.904],
  [1.41, 0.904],
  [1.82, 0.904],
  [1.90, 0.904],
  [2.18, 0.822],
  [2.42, 0.708],
];

export function evalFusion08BeltY(z: number): number {
  return sampleCurve(FUSION08_BELT_Y_CURVE, z);
}

export function evalFusion08HoodCenterY(z: number): number {
  return sampleCurve(FUSION08_HOOD_CENTER_Y_CURVE, z);
}

export function evalFusion08TrunkCenterY(z: number): number {
  return sampleCurve(FUSION08_TRUNK_CENTER_Y_CURVE, z);
}

export function evalFusion08RoofCenterY(z: number): number {
  return sampleCurve(FUSION08_ROOF_CENTER_Y_CURVE, z);
}

export function evalFusion08RoofHalfWidth(z: number): number {
  return sampleCurve(FUSION08_ROOF_HALF_WIDTH_CURVE, z);
}

export function evalFusion08BaseHalfWidth(z: number): number {
  return sampleCurve(FUSION08_BASE_HALF_WIDTH_CURVE, z);
}

export function evalFusion08RockerY(z: number): number {
  const base = FUSION08_SPECS.rockerY;
  const frontLift = smoothstep(1.84, 2.41, z) * 0.026;
  const rearLift = smoothstep(-1.84, -2.41, z) * 0.052;
  return base + frontLift + rearLift;
}

/**
 * Iconic 2006-2009 Ford Fusion crisp circular stamped wheel-arch eyebrow blister (+1.4cm right around the arch rim),
 * decaying cleanly to 0 strictly inside [zRearWrap, zFrontWrap] for zero wrap crease.
 */
export function evalFusion08ArchFlare(z: number, y: number): number {
  const fdz = z - FUSION08_SPECS.frontAxleZ;
  const fdy = y - FUSION08_SPECS.frontArchCenterY;
  const fr = Math.hypot(fdz, fdy);

  const rdz = z - FUSION08_SPECS.rearAxleZ;
  const rdy = y - FUSION08_SPECS.rearArchCenterY;
  const rr = Math.hypot(rdz, rdy);

  // Crisp smooth radial eyebrow just outside each wheel cutout, fading seamlessly into the fender
  const fBand =
    smoothstep(FUSION08_SPECS.frontArchRadius - 0.015, FUSION08_SPECS.frontArchRadius + 0.035, fr) *
    (1 - smoothstep(FUSION08_SPECS.frontArchRadius + 0.055, FUSION08_SPECS.frontArchRadius + 0.125, fr)) *
    (1 - smoothstep(0.30, 0.42, Math.abs(fdz))) *
    smoothstep(0.16, 0.30, y);

  const rBand =
    smoothstep(FUSION08_SPECS.rearArchRadius - 0.015, FUSION08_SPECS.rearArchRadius + 0.035, rr) *
    (1 - smoothstep(FUSION08_SPECS.rearArchRadius + 0.055, FUSION08_SPECS.rearArchRadius + 0.130, rr)) *
    (1 - smoothstep(0.32, 0.48, Math.abs(rdz))) *
    smoothstep(0.16, 0.30, y);

  return Math.max(0.011 * fBand, 0.012 * rBand);
}

export function fusion08YToBodyV(z: number, y: number): number {
  const rockerY = evalFusion08RockerY(z);
  const beltY = evalFusion08BeltY(z);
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
 * Evaluates a point on the taut, crisp 2008/2009 Ford Fusion SEL side bodyside skin:
 * - Subtle European slab tautness with a crisp continuous horizontal upper shoulder character line (vc ≈ 0.80)
 * - Clean subtle lower rocker sill sculpting + distinct circular wheel-arch eyebrows
 */
export function evalFusion08BodySidePoint(z: number, v: number): { x: number; y: number } {
  const vc = clamp01(v);
  const rockerY = evalFusion08RockerY(z);
  const beltY = evalFusion08BeltY(z);
  const y = rockerY + (beltY - rockerY) * Math.pow(vc, 0.94);

  const baseW = evalFusion08BaseHalfWidth(z);

  const lowerTuck = -0.048 * Math.pow(1 - smoothstep(0.0, 0.22, vc), 1.75);
  const midCrown = 0.015 * Math.sin(vc * Math.PI);
  // Signature crisp horizontal 2006-2009 Ford Fusion upper shoulder character crease running headlight to taillight
  const shoulderZone = smoothstep(-2.10, -1.86, z) * (1 - smoothstep(1.82, 2.08, z));
  const shoulderCrease = 0.009 * shoulderZone * Math.exp(-Math.pow((vc - 0.80) / 0.068, 2));
  const upperTumble = -0.050 * Math.pow(smoothstep(0.68, 1.0, vc), 1.6);

  // Subtle taut lower door sill crease between the wheel arches
  const doorZone = smoothstep(-1.02, -0.82, z) * (1 - smoothstep(0.84, 1.04, z));
  const lowerSillStep = -0.007 * doorZone * Math.exp(-Math.pow((vc - 0.17) / 0.065, 2));

  const flare = evalFusion08ArchFlare(z, y);

  const x = baseW + lowerTuck + midCrown + shoulderCrease + upperTumble + lowerSillStep + flare;
  return { x, y };
}

/**
 * Front nose Z contour: sharp aerodynamic wedge 2008/2009 Ford Fusion nose tapering cleanly around the corners
 * while keeping the proud curved 3-bar chrome grille centerpiece.
 */
export function evalFusion08FrontNoseZ(xFrac: number, v: number): number {
  const a = clamp01(Math.abs(xFrac));
  const vc = clamp01(v);
  const planCurve = -0.215 * Math.pow(a, 1.85) - 0.072 * Math.pow(a, 3.6);
  const grilleCrown = 0.028 * Math.sin(vc * Math.PI) * (1 - smoothstep(0.32, 0.66, a));
  const chinProj = 0.026 * Math.pow(1 - smoothstep(0.0, 0.25, vc), 1.45) * (1 - 0.42 * a * a);
  const hoodRake = -0.068 * Math.pow(smoothstep(0.66, 1.0, vc), 1.42);
  return FUSION08_SPECS.zFront + planCurve + grilleCrown + chinProj + hoodRake;
}

/**
 * Rear tail Z contour: crisp tall 2008/2009 Ford Fusion 3-box sedan tail with taut bumper ledge.
 */
export function evalFusion08RearTailZ(xFrac: number, v: number): number {
  const a = clamp01(Math.abs(xFrac));
  const vc = clamp01(v);
  const planCurve = 0.165 * Math.pow(a, 2.05) + 0.048 * Math.pow(a, 3.8);
  const bumperStep = -0.032 * smoothstep(0.18, 0.34, vc) * (1 - smoothstep(0.40, 0.52, vc));
  const lowerTuck = 0.040 * Math.pow(1 - smoothstep(0.0, 0.20, vc), 1.7);
  const upperTuck = 0.028 * Math.pow(smoothstep(0.76, 1.0, vc), 1.6);
  return FUSION08_SPECS.zRear + planCurve + bumperStep + lowerTuck + upperTuck;
}

/**
 * Seamless G1 horseshoe curve around the aerodynamic front fascia (t ∈ [-1, 1], stitching to zWrap at |t| = 1).
 */
export function evalFusion08FrontHorseshoe(
  t: number,
  v: number,
  zWrap = FUSION08_SPECS.zFrontWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = clamp01(Math.abs(t));
  const vc = clamp01(v);

  const sideWrap = evalFusion08BodySidePoint(zWrap, vc);
  const wrapW = sideWrap.x;
  const zNoseCenter = evalFusion08FrontNoseZ(0, vc);
  const zDepth = Math.max(0.08, zNoseCenter - zWrap);

  const cornerStart = 0.58;
  let xAbs: number;
  let z: number;

  if (a <= cornerStart) {
    const u = a / cornerStart;
    xAbs = wrapW * 0.805 * u;
    z = evalFusion08FrontNoseZ(u * 0.88, vc);
  } else {
    const p = (a - cornerStart) / (1 - cornerStart);
    const zCorner = evalFusion08FrontNoseZ(0.88, vc);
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

  const y = evalFusion08BodySidePoint(z, vc).y;
  return { x: s * xAbs, y, z };
}

/**
 * Seamless G1 horseshoe curve around the rear fascia (t ∈ [-1, 1], stitching to zWrap at |t| = 1).
 */
export function evalFusion08RearHorseshoe(
  t: number,
  v: number,
  zWrap = FUSION08_SPECS.zRearWrap,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = clamp01(Math.abs(t));
  const vc = clamp01(v);

  const sideWrap = evalFusion08BodySidePoint(zWrap, vc);
  const wrapW = sideWrap.x;
  const zTailCenter = evalFusion08RearTailZ(0, vc);
  const zDepth = Math.max(0.08, zWrap - zTailCenter);

  const cornerStart = 0.62;
  let xAbs: number;
  let z: number;

  if (a <= cornerStart) {
    const u = a / cornerStart;
    xAbs = wrapW * 0.862 * u;
    z = evalFusion08RearTailZ(u * 0.88, vc);
  } else {
    const p = (a - cornerStart) / (1 - cornerStart);
    const zCorner = evalFusion08RearTailZ(0.88, vc);
    const xCorner = wrapW * 0.862;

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

  const y = evalFusion08BodySidePoint(z, vc).y;
  return { x: s * xAbs, y, z };
}

/**
 * Evaluates a point along the sleek wide-shouldered 2008/2009 Ford Fusion sedan greenhouse tumblehome.
 */
export function evalFusion08GreenhouseSidePoint(
  z: number,
  vFrac: number,
): { x: number; y: number } {
  const f = clamp01(vFrac);
  const base = evalFusion08BodySidePoint(z, 1.0);
  const roofW = evalFusion08RoofHalfWidth(z);
  const roofY = evalFusion08RoofCenterY(z) - 0.032;

  const x = base.x + (roofW - base.x) * Math.pow(f, 1.06);
  const y = base.y + (roofY - base.y) * f;
  return { x, y };
}

/**
 * 4 Separate Hinged Sedan Doors with crisp 4mm OEM shutline (±0.002).
 */
export const FUSION08_DOOR_SPECS: readonly DoorSpec[] = [
  {
    id: 'frontLeft',
    nodeName: 'Door_Front_Left',
    label: 'Front Left Door',
    side: 1,
    isFront: true,
    zFront: FUSION08_SPECS.doorFrontZStart,
    zRear: FUSION08_SPECS.doorSplitZ + 0.002,
    hingeX: 0.84,
    hingeY: 0.56,
    hingeZ: FUSION08_SPECS.doorFrontZStart - 0.015,
    maxOpenRad: 1.06,
    explodeOffset: [0.58, 0.04, 0.14],
  },
  {
    id: 'frontRight',
    nodeName: 'Door_Front_Right',
    label: 'Front Right Door',
    side: -1,
    isFront: true,
    zFront: FUSION08_SPECS.doorFrontZStart,
    zRear: FUSION08_SPECS.doorSplitZ + 0.002,
    hingeX: -0.84,
    hingeY: 0.56,
    hingeZ: FUSION08_SPECS.doorFrontZStart - 0.015,
    maxOpenRad: -1.06,
    explodeOffset: [-0.58, 0.04, 0.14],
  },
  {
    id: 'rearLeft',
    nodeName: 'Door_Rear_Left',
    label: 'Rear Left Door',
    side: 1,
    isFront: false,
    zFront: FUSION08_SPECS.doorSplitZ - 0.002,
    zRear: FUSION08_SPECS.doorRearZEnd,
    hingeX: 0.84,
    hingeY: 0.58,
    hingeZ: FUSION08_SPECS.doorSplitZ - 0.022,
    maxOpenRad: 1.02,
    explodeOffset: [0.58, 0.04, -0.18],
  },
  {
    id: 'rearRight',
    nodeName: 'Door_Rear_Right',
    label: 'Rear Right Door',
    side: -1,
    isFront: false,
    zFront: FUSION08_SPECS.doorSplitZ - 0.002,
    zRear: FUSION08_SPECS.doorRearZEnd,
    hingeX: -0.84,
    hingeY: 0.58,
    hingeZ: FUSION08_SPECS.doorSplitZ - 0.022,
    maxOpenRad: -1.02,
    explodeOffset: [-0.58, 0.04, -0.18],
  },
];

/**
 * 17" OEM Machined Silver 10-Spoke Sedan Wheels flush on y = 0.
 */
export const FUSION08_WHEEL_SPECS: readonly WheelSpec[] = [
  {
    id: 'Wheel_Front_Left',
    x: 0.788,
    y: FUSION08_SPECS.wheelRadius,
    z: FUSION08_SPECS.frontAxleZ,
    side: 1,
    radius: FUSION08_SPECS.wheelRadius,
    rimRadius: FUSION08_SPECS.rimRadius,
    width: FUSION08_SPECS.tireWidth,
    isRear: false,
  },
  {
    id: 'Wheel_Front_Right',
    x: -0.788,
    y: FUSION08_SPECS.wheelRadius,
    z: FUSION08_SPECS.frontAxleZ,
    side: -1,
    radius: FUSION08_SPECS.wheelRadius,
    rimRadius: FUSION08_SPECS.rimRadius,
    width: FUSION08_SPECS.tireWidth,
    isRear: false,
  },
  {
    id: 'Wheel_Rear_Left',
    x: 0.794,
    y: FUSION08_SPECS.wheelRadius,
    z: FUSION08_SPECS.rearAxleZ,
    side: 1,
    radius: FUSION08_SPECS.wheelRadius,
    rimRadius: FUSION08_SPECS.rimRadius,
    width: FUSION08_SPECS.tireWidth,
    isRear: true,
  },
  {
    id: 'Wheel_Rear_Right',
    x: -0.794,
    y: FUSION08_SPECS.wheelRadius,
    z: FUSION08_SPECS.rearAxleZ,
    side: -1,
    radius: FUSION08_SPECS.wheelRadius,
    rimRadius: FUSION08_SPECS.rimRadius,
    width: FUSION08_SPECS.tireWidth,
    isRear: true,
  },
];
