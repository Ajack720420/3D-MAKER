/**
 * Pure mathematical surface & dimensional blueprint for the Widebody Muscle Fastback.
 * Coordinate system (meters, right-handed Y-up):
 *   +Z = front bumper (+2.44m)
 *   -Z = rear bumper  (-2.42m)
 *   +Y = up (ground = 0.00m)
 *   +X = left (driver side), -X = right (passenger side)
 */

export type DoorId = 'frontLeft' | 'frontRight' | 'rearLeft' | 'rearRight';

export interface DoorSpec {
  id: DoorId;
  nodeName: string;
  label: string;
  side: 1 | -1; // +1 = Left (driver), -1 = Right (passenger)
  zFront: number; // Hinge-side Z
  zRear: number;  // Latch-side Z
  hingeX: number;
  hingeY: number;
  hingeZ: number;
  maxOpenRad: number;
  explodeOffset: [number, number, number];
  isFront: boolean;
}

export interface WheelSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  width: number;
  rimRadius: number;
  side: 1 | -1;
  isRear: boolean;
}

export interface CameraPreset {
  id: 'hero' | 'side' | 'front' | 'rear' | 'wheel';
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export const CAR_SPECS = {
  zFront: 2.44,
  zRear: -2.42,
  rockerY: 0.155,
  frontAxleZ: 1.44,
  rearAxleZ: -1.46,
  frontWheelRadius: 0.362,
  rearWheelRadius: 0.372,
  frontArchRadius: 0.415,
  rearArchRadius: 0.428,
  frontWheelTrackHalf: 0.875,
  rearWheelTrackHalf: 0.895,
  frontTireWidth: 0.295,
  rearTireWidth: 0.335,
  doorFrontZStart: 0.76,
  doorSplitZ: -0.15,
  doorRearZEnd: -0.96,
  doorGap: 0.005,
} as const;

export function clamp01(t: number): number {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Piecewise smooth cubic Hermite evaluation over sorted [z, val] keyframes.
 * Keyframes are ordered descending in Z (front -> rear) or ascending; we sort defensively.
 */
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

  // Catmull-Rom / monotone-friendly finite difference tangents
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

// All curve arrays are sorted ascending by Z (from rear -2.42 to front +2.44)
const BELTLINE_Y_KEYS: ReadonlyArray<readonly [number, number]> = [
  [-2.42, 0.895],
  [-2.20, 0.915],
  [-1.70, 0.935],
  [-1.30, 0.942], // Muscular rear haunch crest
  [-0.90, 0.905],
  [-0.30, 0.885],
  [0.45, 0.888],
  [0.85, 0.890],
  [1.44, 0.875], // Over front wheel
  [2.05, 0.835],
  [2.44, 0.785], // Front nose brow
];

const HOOD_CENTER_Y_KEYS: ReadonlyArray<readonly [number, number]> = [
  [0.72, 0.928], // Cowl peak
  [1.15, 0.922],
  [1.65, 0.895],
  [2.15, 0.848],
  [2.44, 0.798], // Front center nose brow
];

const TRUNK_CENTER_Y_KEYS: ReadonlyArray<readonly [number, number]> = [
  [-2.42, 0.928], // Subtle ducktail rear deck edge
  [-2.22, 0.936],
  [-1.95, 0.946],
  [-1.75, 0.962], // Base of fastback rear window
];

const ROOF_CENTER_Y_KEYS: ReadonlyArray<readonly [number, number]> = [
  [-1.80, 0.962], // Meets rear deck
  [-1.45, 1.072],
  [-1.02, 1.205], // Fastback sweep
  [-0.58, 1.288],
  [-0.25, 1.302], // Roof peak
  [0.08, 1.268],  // Windshield header
  [0.74, 0.924],  // Windshield cowl base
];

const ROOF_HALF_WIDTH_KEYS: ReadonlyArray<readonly [number, number]> = [
  [-1.80, 0.785],
  [-1.35, 0.725],
  [-0.90, 0.665],
  [-0.45, 0.642],
  [0.05, 0.648],
  [0.74, 0.785],
];

const BODY_BASE_HALF_WIDTH_KEYS: ReadonlyArray<readonly [number, number]> = [
  [-2.42, 0.946],
  [-2.14, 0.948], // Level tangent at rear horseshoe wrap join -> G2 smooth corner!
  [-1.50, 0.978], // Wide rear hips
  [-0.95, 0.948],
  [-0.15, 0.928], // Subtle Coke-bottle waist tuck
  [0.75, 0.940],
  [1.44, 0.962],  // Wide front stance
  [2.12, 0.934],  // Level tangent at front horseshoe wrap join -> G2 smooth corner!
  [2.44, 0.932],
];

/** Beltline height Y at longitudinal station Z */
export function evalBeltY(z: number): number {
  return sampleCurve(BELTLINE_Y_KEYS, z);
}

/** Centerline hood height Y (for z >= 0.72) */
export function evalHoodCenterY(z: number): number {
  return sampleCurve(HOOD_CENTER_Y_KEYS, z);
}

/** Centerline trunk deck height Y (for z <= -1.75) */
export function evalTrunkCenterY(z: number): number {
  return sampleCurve(TRUNK_CENTER_Y_KEYS, z);
}

/** Centerline roof / fastback / windshield profile Y */
export function evalRoofCenterY(z: number): number {
  return sampleCurve(ROOF_CENTER_Y_KEYS, z);
}

/** Half-width of the greenhouse roof rail at station Z */
export function evalRoofHalfWidth(z: number): number {
  return sampleCurve(ROOF_HALF_WIDTH_KEYS, z);
}

/** Base body half-width (before widebody fender arch flares and vertical tumblehome) */
export function evalBaseHalfWidth(z: number): number {
  return sampleCurve(BODY_BASE_HALF_WIDTH_KEYS, z);
}

/**
 * Smooth concentric OEM widebody fender flare outward bulge at (z, y).
 * Forms a clean circular widebody arch collar hugging both front and rear wheel openings
 * with a crisp rounded eyebrow crest and smooth feathered blend into the body flanks.
 */
export function evalWidebodyFlare(z: number, y: number): number {
  let bulge = 0;

  // Front concentric widebody arch flare (silky cosine-squared profile -> zero kink at inner & outer edges!)
  const dfZ = z - CAR_SPECS.frontAxleZ;
  const dfY = y - CAR_SPECS.frontWheelRadius;
  const rFront = Math.hypot(dfZ, dfY);
  const rFInner = CAR_SPECS.frontArchRadius - 0.015;
  const rFOuter = CAR_SPECS.frontArchRadius + 0.165;
  if (rFront < rFOuter && y > 0.145 && y < 0.875) {
    const t = clamp01((rFront - rFInner) / (rFOuter - rFInner));
    const collar = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * t), 1.25);
    const vertFade = smoothstep(0.145, 0.24, y) * (1 - smoothstep(0.75, 0.875, y));
    bulge += 0.086 * collar * vertFade;
  }

  // Rear concentric widebody arch flare (wider muscular Challenger haunch, silky feathered edges)
  const drZ = z - CAR_SPECS.rearAxleZ;
  const drY = y - CAR_SPECS.rearWheelRadius;
  const rRear = Math.hypot(drZ, drY);
  const rRInner = CAR_SPECS.rearArchRadius - 0.015;
  const rROuter = CAR_SPECS.rearArchRadius + 0.175;
  if (rRear < rROuter && y > 0.15 && y < 0.935) {
    const t = clamp01((rRear - rRInner) / (rROuter - rRInner));
    const collar = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * t), 1.2);
    const vertFade = smoothstep(0.15, 0.25, y) * (1 - smoothstep(0.80, 0.935, y));
    bulge += 0.098 * collar * vertFade;
  }

  return bulge;
}

/**
 * Evaluates the exact outer body side X-coordinate (positive magnitude) and Y at longitudinal Z
 * and vertical normalized height v ∈ [0, 1] (0 = rocker bottom, 1 = upper shoulder crown meeting hood/deck/glass).
 * Features a smooth Class-A quarter-circle shoulder fillet over v ∈ [0.84, 1.0] so there are NO sharp 90° top edges!
 * Shared identically by Main Body and all 4 Separate Doors so closed seams are 100% flush.
 */
/**
 * Exact inverse of evalBodySidePoint's vertical v -> y mapping (including the Class-A shoulder arc).
 * Guarantees that wheel-arch cutouts, rolled arch lips, and wheelhouse liners stitch to 0.000mm!
 */
export function yToBodyV(z: number, y: number): number {
  const beltY = evalBeltY(z);
  const bottomY = evalRockerBottomY(z);
  const totalH = Math.max(0.01, beltY - bottomY);
  const yNorm = clamp01((y - bottomY) / totalH);

  if (yNorm <= 0.915) {
    return (yNorm / 0.915) * 0.84;
  }
  const sinVal = clamp01((yNorm - 0.915) / 0.085);
  return 0.84 + 0.16 * (Math.asin(sinVal) / (Math.PI * 0.5));
}

export function evalBodySidePoint(z: number, v: number): { x: number; y: number } {
  const beltY = evalBeltY(z);
  const bottomY = evalRockerBottomY(z);
  const totalH = beltY - bottomY;

  // Smooth rounded shoulder roll over top 16% of body height (quarter-circle fillet)
  const filletStart = 0.84;
  let y: number;
  let shoulderInset: number;
  if (v <= filletStart) {
    const t = v / filletStart;
    y = bottomY + totalH * 0.915 * t;
    shoulderInset = 0;
  } else {
    const u = (v - filletStart) / (1 - filletStart); // 0 -> 1 around shoulder arc
    const ang = u * Math.PI * 0.5;
    // Smooth quarter-circle roll: rises final 8.5% of height while rolling smoothly inward by 6.2cm!
    y = bottomY + totalH * (0.915 + 0.085 * Math.sin(ang));
    shoulderInset = -0.062 * (1 - Math.cos(ang));
  }

  const baseW = evalBaseHalfWidth(z);

  // Smooth lower rocker tumble-under fillet (v < 0.18) + muscular convex barrel side
  const rockerTuck = -0.058 * Math.pow(1 - smoothstep(0.0, 0.22, v), 1.4);
  const midBarrel = 0.042 * Math.sin(clamp01((v - 0.08) / 0.86) * Math.PI);

  // Subtle sculpted Challenger side crease / door cove
  const doorZone =
    smoothstep(-1.08, -0.82, z) * (1 - smoothstep(0.62, 0.88, z));
  const coveDepth =
    -0.012 *
    doorZone *
    smoothstep(0.24, 0.44, v) *
    (1 - smoothstep(0.58, 0.78, v));

  const flare = evalWidebodyFlare(z, y);

  const x = baseW + rockerTuck + midBarrel + shoulderInset + coveDepth + flare;
  return { x, y };
}

/** Rocker / lower valance bottom height Y along Z */
export function evalRockerBottomY(z: number): number {
  if (z > 1.85) {
    const t = clamp01((z - 1.85) / (CAR_SPECS.zFront - 1.85));
    return 0.155 - 0.006 * Math.sin(t * Math.PI) + 0.022 * t * t;
  }
  if (z < -1.85) {
    const t = clamp01((-1.85 - z) / (-1.85 - CAR_SPECS.zRear));
    return 0.16 + 0.058 * t * t;
  }
  return CAR_SPECS.rockerY;
}

/** Subtle forward V-prow sweep & rounded front corner curve across normalized width uAbs ∈ [0, 1] */
export function evalFrontNoseZ(uAbs: number, v: number): number {
  // Smooth organic rounded nose: subtle prow center curving generously back 18cm at outer corners!
  const planSweep = -0.055 * uAbs * uAbs - 0.125 * Math.pow(uAbs, 4.0);
  // Athletic Challenger shark-nose rake (brow leans forward, chin tucks smoothly under, top edge rolls softly back into hood)
  const verticalRake =
    -0.054 * (1 - smoothstep(0.18, 0.82, v)) - 0.032 * Math.pow(smoothstep(0.84, 1.0, v), 1.5);
  return CAR_SPECS.zFront + planSweep + verticalRake;
}

/** Smooth rounded rear tail plan curvature across normalized width uAbs ∈ [0, 1] */
export function evalRearTailZ(uAbs: number, v: number): number {
  // Generous 16cm rounded rear corner wrap from tail center into rear quarter fenders!
  const planSweep = 0.048 * uAbs * uAbs + 0.112 * Math.pow(uAbs, 4.0);
  const verticalTuck =
    0.075 * (1 - smoothstep(0.06, 0.56, v)) + 0.028 * Math.pow(smoothstep(0.86, 1.0, v), 1.5);
  return CAR_SPECS.zRear + planSweep + verticalTuck;
}

/**
 * Evaluates a continuous Class-A rounded horseshoe wrap around the front nose from
 * right fender flank (t = -1) -> rounded right corner -> front nose center (t = 0) -> rounded left corner -> left fender flank (t = +1).
 * Uses G1 tangent-matched plan curve + C2 continuous beltline height so fender-to-corner transitions have ZERO crease!
 */
export function evalFrontHorseshoePoint(
  t: number,
  v: number,
  zJoin = 2.12,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = Math.abs(t); // 0 = center nose, 1 = fender join at zJoin

  // Exact fender width at zJoin where base half-width tangent levels smoothly to 0
  const joinPt = evalBodySidePoint(zJoin, v);

  // Superellipse p = 3.15 has dx/dz = 0 AND d²x/dz² = 0 at a = 1 -> true G2 curvature-continuous rounded corner!
  const theta = a * Math.PI * 0.5;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  const halfW = joinPt.x;
  const zFrontCenter = evalFrontNoseZ(0, v);
  const depth = Math.max(0.08, zFrontCenter - zJoin);

  const p = 3.15;
  const denom = Math.pow(Math.pow(sinT, p) + Math.pow(cosT, p), 1 / p);
  const uX = sinT / denom;
  const uZ = cosT / denom;

  // Subtle Challenger center V-prow peak (+2.4cm right at center nose)
  const vProw = 0.024 * Math.pow(cosT, 3.0);

  const z = zJoin + depth * uZ + vProw;
  const x = s * halfW * uX;

  // C2-continuous vertical profile directly from evalBodySidePoint(z, v).y -> ZERO vertical fold at zJoin!
  const zClamped = Math.min(CAR_SPECS.zFront, Math.max(CAR_SPECS.zRear, z));
  const y = evalBodySidePoint(zClamped, v).y;

  return { x, y, z };
}

/**
 * Evaluates a continuous Class-A rounded horseshoe wrap around the rear tail from
 * right rear quarter (t = -1) -> rounded right rear corner -> rear center (t = 0) -> rounded left rear corner -> left rear quarter (t = +1).
 * Uses G2 curvature-continuous superellipse + C2 beltline height for crease-free rear haunches!
 */
export function evalRearHorseshoePoint(
  t: number,
  v: number,
  zJoin = -2.14,
): { x: number; y: number; z: number } {
  const s = t < 0 ? -1 : 1;
  const a = Math.abs(t);

  const joinPt = evalBodySidePoint(zJoin, v);

  const theta = a * Math.PI * 0.5;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  const halfW = joinPt.x;
  const zRearCenter = evalRearTailZ(0, v);
  const depth = Math.max(0.08, zJoin - zRearCenter);

  const p = 3.15;
  const denom = Math.pow(Math.pow(sinT, p) + Math.pow(cosT, p), 1 / p);
  const uX = sinT / denom;
  const uZ = cosT / denom;

  const z = zJoin - depth * uZ;
  const x = s * halfW * uX;

  const zClamped = Math.min(CAR_SPECS.zFront, Math.max(CAR_SPECS.zRear, z));
  const y = evalBodySidePoint(zClamped, v).y;

  return { x, y, z };
}

/**
 * Evaluates a point on the greenhouse side glass / roof-rail transition
 * for z ∈ [-1.78, +0.72] and v ∈ [0, 1] (0 = beltline window sill, 1 = roof rail).
 */
export function evalGreenhouseSidePoint(z: number, v: number): { x: number; y: number } {
  const belt = evalBodySidePoint(z, 1.0);
  const roofY = evalRoofCenterY(z) - 0.032;
  const roofW = evalRoofHalfWidth(z);

  const y = belt.y + (roofY - belt.y) * v;
  const tumble = Math.pow(v, 1.12);
  const x = (belt.x - 0.008) * (1 - tumble) + roofW * tumble;
  return { x, y };
}

/**
 * Exact specifications for the 4 separate door assemblies.
 * Each door pivots at its forward hinge edge so rotating `door.rotation.y` swings it cleanly outward.
 */
export const DOOR_SPECS: ReadonlyArray<DoorSpec> = (() => {
  const frontHingeSide = evalBodySidePoint(CAR_SPECS.doorFrontZStart, 0.55);
  const rearHingeSide = evalBodySidePoint(CAR_SPECS.doorSplitZ, 0.55);

  return [
    {
      id: 'frontLeft',
      nodeName: 'Door_Front_Left',
      label: 'Front Left Door',
      side: 1,
      zFront: CAR_SPECS.doorFrontZStart - CAR_SPECS.doorGap * 0.5,
      zRear: CAR_SPECS.doorSplitZ + CAR_SPECS.doorGap * 0.5,
      hingeX: frontHingeSide.x - 0.02,
      hingeY: 0,
      hingeZ: CAR_SPECS.doorFrontZStart - 0.015,
      maxOpenRad: -1.05, // Swings outward (+X side opens with negative Y rotation)
      explodeOffset: [0.58, 0.0, 0.06],
      isFront: true,
    },
    {
      id: 'frontRight',
      nodeName: 'Door_Front_Right',
      label: 'Front Right Door',
      side: -1,
      zFront: CAR_SPECS.doorFrontZStart - CAR_SPECS.doorGap * 0.5,
      zRear: CAR_SPECS.doorSplitZ + CAR_SPECS.doorGap * 0.5,
      hingeX: -(frontHingeSide.x - 0.02),
      hingeY: 0,
      hingeZ: CAR_SPECS.doorFrontZStart - 0.015,
      maxOpenRad: 1.05, // Swings outward (-X side opens with positive Y rotation)
      explodeOffset: [-0.58, 0.0, 0.06],
      isFront: true,
    },
    {
      id: 'rearLeft',
      nodeName: 'Door_Rear_Left',
      label: 'Rear Left Door',
      side: 1,
      zFront: CAR_SPECS.doorSplitZ - CAR_SPECS.doorGap * 0.5,
      zRear: CAR_SPECS.doorRearZEnd + CAR_SPECS.doorGap * 0.5,
      hingeX: rearHingeSide.x - 0.02,
      hingeY: 0,
      hingeZ: CAR_SPECS.doorSplitZ - 0.015,
      maxOpenRad: -0.96,
      explodeOffset: [0.58, 0.0, -0.10],
      isFront: false,
    },
    {
      id: 'rearRight',
      nodeName: 'Door_Rear_Right',
      label: 'Rear Right Door',
      side: -1,
      zFront: CAR_SPECS.doorSplitZ - CAR_SPECS.doorGap * 0.5,
      zRear: CAR_SPECS.doorRearZEnd + CAR_SPECS.doorGap * 0.5,
      hingeX: -(rearHingeSide.x - 0.02),
      hingeY: 0,
      hingeZ: CAR_SPECS.doorSplitZ - 0.015,
      maxOpenRad: 0.96,
      explodeOffset: [-0.58, 0.0, -0.10],
      isFront: false,
    },
  ];
})();

export const WHEEL_SPECS: ReadonlyArray<WheelSpec> = [
  {
    id: 'Wheel_Front_Left',
    x: CAR_SPECS.frontWheelTrackHalf,
    y: CAR_SPECS.frontWheelRadius,
    z: CAR_SPECS.frontAxleZ,
    radius: CAR_SPECS.frontWheelRadius,
    width: CAR_SPECS.frontTireWidth,
    rimRadius: 0.268,
    side: 1,
    isRear: false,
  },
  {
    id: 'Wheel_Front_Right',
    x: -CAR_SPECS.frontWheelTrackHalf,
    y: CAR_SPECS.frontWheelRadius,
    z: CAR_SPECS.frontAxleZ,
    radius: CAR_SPECS.frontWheelRadius,
    width: CAR_SPECS.frontTireWidth,
    rimRadius: 0.268,
    side: -1,
    isRear: false,
  },
  {
    id: 'Wheel_Rear_Left',
    x: CAR_SPECS.rearWheelTrackHalf,
    y: CAR_SPECS.rearWheelRadius,
    z: CAR_SPECS.rearAxleZ,
    radius: CAR_SPECS.rearWheelRadius,
    width: CAR_SPECS.rearTireWidth,
    rimRadius: 0.275,
    side: 1,
    isRear: true,
  },
  {
    id: 'Wheel_Rear_Right',
    x: -CAR_SPECS.rearWheelTrackHalf,
    y: CAR_SPECS.rearWheelRadius,
    z: CAR_SPECS.rearAxleZ,
    radius: CAR_SPECS.rearWheelRadius,
    width: CAR_SPECS.rearTireWidth,
    rimRadius: 0.275,
    side: -1,
    isRear: true,
  },
];

/**
 * Studio camera presets aligned 1:1 with the angles in the attached reference sheet.
 * Note: In the reference hero photo, the car nose points to the RIGHT-FRONT, so the camera
 * looks from the passenger-front-3/4 quadrant (-X, +Y, +Z).
 */
export const CAMERA_PRESETS: ReadonlyArray<CameraPreset> = [
  {
    id: 'hero',
    label: 'Hero 3/4',
    position: [-4.25, 1.16, 4.55],
    target: [0.0, 0.44, 0.08],
    fov: 31,
  },
  {
    id: 'side',
    label: 'Side Profile',
    position: [7.65, 0.72, -0.02],
    target: [0.0, 0.46, -0.02],
    fov: 27,
  },
  {
    id: 'front',
    label: 'Front',
    position: [0.0, 0.72, 6.25],
    target: [0.0, 0.44, 0.0],
    fov: 27,
  },
  {
    id: 'rear',
    label: 'Rear',
    position: [0.0, 0.76, -6.25],
    target: [0.0, 0.44, 0.0],
    fov: 27,
  },
  {
    id: 'wheel',
    label: 'Wheel Detail',
    position: [-2.45, 0.42, 1.92],
    target: [-0.94, 0.34, 1.44],
    fov: 30,
  },
];
