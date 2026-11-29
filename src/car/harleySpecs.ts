import { DoorSpec } from './carDimensions';

/**
 * Pure mathematical blueprint for the Harley-Davidson Softail 114 American V-Twin Cruiser.
 * Coordinate convention:
 *   +Z = forward (front fat 16" wheel), -Z = rear (wide 240mm rear cruiser wheel)
 *   +Y = up (tires flush on ground plane y = 0)
 *   +X = rider's left (belt primary + chrome kickstand), -X = rider's right (twin shotgun chrome exhausts)
 */
export const HARLEY_SPECS = {
  wheelbase: 1.66,
  frontAxleZ: 0.85,
  rearAxleZ: -0.81,
  length: 2.38,

  // Fat classic American cruiser wheels (16" front + fat 18" 240mm rear steamroller)
  frontWheelRadius: 0.322,
  frontTireWidth: 0.145,
  frontRimRadius: 0.212,

  rearWheelRadius: 0.332,
  rearTireWidth: 0.235,
  rearRimRadius: 0.228,

  // Raked-out 31-degree classic cruiser telescopic forks
  rakeDeg: 31,
  rakeRad: (31 * Math.PI) / 180,
  steeringHeadY: 0.90,
  steeringHeadZ: 0.48,
  forkSpacingHalfX: 0.118,

  // Low-slung cruiser rider ergonomics
  seatY: 0.665,
  tankPeakY: 0.965,
  handlebarTopY: 1.18,
  handlebarHalfW: 0.43,
  groundClearanceY: 0.135,

  // 45-degree Milwaukee-Eight V-Twin cylinder bank geometry
  vTwinCrankY: 0.34,
  vTwinCrankZ: 0.06,
  vTwinHalfAngleRad: (22.5 * Math.PI) / 180, // 45 deg included angle!

  // Hinged teardrop fuel tank lift pivot (lifts upward at rear to reveal V-Twin chrome rocker boxes)
  tankHinge: [0, 0.78, -0.10] as [number, number, number],
  tankMaxOpenRad: -0.58,
} as const;

/**
 * Evaluates the classic wide Harley teardrop fuel tank top ridge Y for t in [0, 1]
 * (0 = rear narrow tail near solo leather seat, 1 = wide bulbous front shoulders behind steering head).
 */
export function evalHarleyTankTopY(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  // Smooth teardrop rise peaking forward-center at 0.965m then sloping cleanly down to low seat
  return 0.77 + 0.195 * Math.pow(Math.sin(Math.pow(c, 0.78) * Math.PI * 0.86), 0.92);
}

/**
 * Evaluates half-width of the wide teardrop Harley fuel tank for t in [0, 1].
 * Wide iconic 5-gallon fat-bob shoulders in front, tapering gracefully into the rider's thighs.
 */
export function evalHarleyTankHalfW(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 0.085 + 0.145 * Math.sin(Math.pow(c, 0.72) * Math.PI * 0.88);
}

/**
 * Computes front fork triple-clamp offset perpendicular to the 31-degree steering head axis
 * so the front tire lands cleanly at (frontAxleZ, frontWheelRadius).
 */
export function computeHarleyForkOffset(): number {
  const dy = HARLEY_SPECS.frontWheelRadius - HARLEY_SPECS.steeringHeadY;
  const dz = HARLEY_SPECS.frontAxleZ - HARLEY_SPECS.steeringHeadZ;
  return dy * Math.sin(HARLEY_SPECS.rakeRad) + dz * Math.cos(HARLEY_SPECS.rakeRad);
}

/**
 * Four modular detachable cruiser bodywork parts mapped cleanly into the 8-part GLB architecture.
 */
export const HARLEY_PART_SPECS: ReadonlyArray<DoorSpec> = [
  {
    id: 'frontLeft',
    nodeName: 'Cruiser_Front_Fender',
    label: 'Front Steel Fender',
    side: 1,
    isFront: true,
    hingeX: 0,
    hingeY: 0,
    hingeZ: 0,
    zFront: 1.15,
    zRear: 0.52,
    maxOpenRad: 0,
    explodeOffset: [0, 0.16, 0.34],
  },
  {
    id: 'frontRight',
    nodeName: 'Cruiser_Shotgun_Exhaust',
    label: 'Twin Shotgun Exhaust',
    side: -1,
    isFront: true,
    hingeX: 0,
    hingeY: 0,
    hingeZ: 0,
    zFront: 0.42,
    zRear: -0.95,
    maxOpenRad: 0,
    explodeOffset: [-0.36, -0.02, -0.06],
  },
  {
    id: 'rearLeft',
    nodeName: 'Cruiser_Leather_Saddle',
    label: 'Low Solo Leather Saddle',
    side: 1,
    isFront: false,
    hingeX: 0,
    hingeY: 0,
    hingeZ: 0,
    zFront: -0.06,
    zRear: -0.58,
    maxOpenRad: 0,
    explodeOffset: [0, 0.28, -0.08],
  },
  {
    id: 'rearRight',
    nodeName: 'Cruiser_Rear_Bobtail_Fender',
    label: 'Rear Bobtail Fender',
    side: -1,
    isFront: false,
    hingeX: 0,
    hingeY: 0,
    hingeZ: 0,
    zFront: -0.45,
    zRear: -1.16,
    maxOpenRad: 0,
    explodeOffset: [0, 0.14, -0.34],
  },
];
