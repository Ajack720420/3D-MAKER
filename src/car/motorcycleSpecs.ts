/**
 * Pure mathematical dimensional blueprint for the Kurokawa R1000RR (黒川 R1000RR)
 * Fictional Modern Japanese 1000cc Liter-Class Superbike.
 *
 * Coordinate system (meters, right-handed Y-up):
 *   +Z = front (+1.05m)
 *   -Z = rear  (-1.03m)
 *   +Y = up (ground = 0.00m)
 *   +X = rider's left, -X = rider's right
 */

import { DoorSpec } from './carDimensions';

export const MOTO_SPECS = {
  // Overall superbike envelope (authentic 1000cc Japanese superbike dimensions)
  wheelbase: 1.42,
  frontAxleZ: 0.71,
  rearAxleZ: -0.71,
  zFront: 1.05,
  zRear: -1.03,

  // 17-inch radial slick superbike tires (120/70 ZR17 front, 200/55 ZR17 rear)
  frontWheelRadius: 0.302,
  frontTireWidth: 0.122,
  frontRimRadius: 0.214,
  rearWheelRadius: 0.318,
  rearTireWidth: 0.200,
  rearRimRadius: 0.214,

  // Steering head geometry (24° superbike rake)
  rakeRad: (24 * Math.PI) / 180,
  steeringHeadZ: 0.43,
  steeringHeadY: 0.86,
  forkLength: 0.655,
  forkSpacingHalfX: 0.104,
  tripleClampTopY: 0.89,
  tripleClampBotY: 0.70,

  // Rider ergonomics & silhouette heights
  groundClearanceY: 0.145,
  seatY: 0.825,
  tankPeakY: 0.995,
  windscreenPeakY: 1.155,
  tailPeakY: 0.995,
  handlebarHalfW: 0.355,
  fairingMaxHalfW: 0.245,

  // Swingarm & frame pivot
  swingarmPivotZ: -0.17,
  swingarmPivotY: 0.365,
  swingarmHalfW: 0.132,

  // Hinged fuel tank / airbox cover pivot (rear tank bolt under seat nose)
  tankHinge: [0, 0.82, -0.15] as [number, number, number],
  tankMaxOpenRad: 0.48,
} as const;

export interface ForkAxisPoint {
  y: number;
  z: number;
}

/**
 * Evaluates a point along the 24° front steering/fork axis given distance `s` measured
 * downward from the steering head pivot (s = 0 at head, s > 0 moving down & forward toward front axle).
 */
export function evalForkAxis(s: number): ForkAxisPoint {
  return {
    y: MOTO_SPECS.steeringHeadY - Math.cos(MOTO_SPECS.rakeRad) * s,
    z: MOTO_SPECS.steeringHeadZ + Math.sin(MOTO_SPECS.rakeRad) * s,
  };
}

/**
 * Computes the fork length required to reach the exact front wheel axle height from the steering head.
 */
export function computeSteeringToAxleDistance(): number {
  return (MOTO_SPECS.steeringHeadY - MOTO_SPECS.frontWheelRadius) / Math.cos(MOTO_SPECS.rakeRad);
}

/**
 * Computes the axle offset ahead of the steering stem centerline (triple clamp fork offset, ~28mm).
 */
export function computeForkOffsetZ(): number {
  const s = computeSteeringToAxleDistance();
  const axisAtAxle = evalForkAxis(s);
  return MOTO_SPECS.frontAxleZ - axisAtAxle.z;
}

/**
 * Smooth fuel tank upper spine profile (z from tank rear -0.16 to tank front +0.39).
 */
export function evalTankTopY(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  // Rises steeply from rider crotch into muscular arched knee-grip hump, tapers gently to triple clamp
  const hump = Math.sin(Math.pow(u, 0.72) * Math.PI);
  return 0.805 + 0.192 * hump + 0.035 * u;
}

/**
 * Smooth fuel tank half-width profile (narrow at seat junction, flared muscular knee pocket, tapers forward).
 */
export function evalTankHalfW(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return 0.115 + 0.108 * Math.sin(Math.pow(u, 0.82) * Math.PI) * (1 - 0.18 * u);
}

/**
 * Modular 4 detachable fairing/bodywork sub-parts mapped onto the universal 8-part assembly contract
 * so motorcycles support full exploded-view detachment & individual GLB / ZIP export!
 */
export const MOTO_PART_SPECS: ReadonlyArray<DoorSpec> = [
  {
    id: 'frontLeft',
    nodeName: 'Fairing_Left',
    label: 'Left Aero Fairing',
    side: 1,
    zFront: 0.78,
    zRear: -0.06,
    hingeX: 0,
    hingeY: 0,
    hingeZ: 0,
    maxOpenRad: 0,
    explodeOffset: [0.34, 0.04, 0.06],
    isFront: true,
  },
  {
    id: 'frontRight',
    nodeName: 'Fairing_Right',
    label: 'Right Aero Fairing',
    side: -1,
    zFront: 0.78,
    zRear: -0.06,
    hingeX: 0,
    hingeY: 0,
    hingeZ: 0,
    maxOpenRad: 0,
    explodeOffset: [-0.34, 0.04, 0.06],
    isFront: true,
  },
  {
    id: 'rearLeft',
    nodeName: 'BellyPan_Lower',
    label: 'Carbon Belly Pan',
    side: 1,
    zFront: 0.44,
    zRear: -0.28,
    hingeX: 0,
    hingeY: 0,
    hingeZ: 0,
    maxOpenRad: 0,
    explodeOffset: [0, -0.22, 0.04],
    isFront: false,
  },
  {
    id: 'rearRight',
    nodeName: 'Tail_Cowling_Rear',
    label: 'Rear Aero Tail Cowl',
    side: -1,
    zFront: -0.20,
    zRear: -0.98,
    hingeX: 0,
    hingeY: 0,
    hingeZ: 0,
    maxOpenRad: 0,
    explodeOffset: [0, 0.22, -0.26],
    isFront: false,
  },
];
