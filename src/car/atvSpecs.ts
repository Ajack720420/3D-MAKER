import { DoorSpec } from './carDimensions';

/**
 * Pure mathematical blueprint for the Apex TrailHawk 700 4x4 Four-Wheeler (ATV).
 * Coordinate convention:
 *   +Z = forward (front knobby wheels + steel bullbar + winch), -Z = rear (wide rear knobby wheels + cargo rack)
 *   +Y = up (all 4 chunky knobby off-road tires flush on ground plane y = 0)
 *   +X = rider's left, -X = rider's right
 */
export const ATV_SPECS = {
  wheelbase: 1.28,
  frontAxleZ: 0.66,
  rearAxleZ: -0.62,
  length: 2.06,
  overallWidth: 1.20,

  // Wide stable off-road 4x4 track width (center of left/right wheels)
  frontTrackHalfX: 0.48,
  rearTrackHalfX: 0.49,

  // Chunky 25-inch deep-lug knobby ATV tires (25x8-12 front, 25x10-12 rear)
  frontWheelRadius: 0.315,
  frontTireWidth: 0.215,
  frontRimRadius: 0.165,

  rearWheelRadius: 0.320,
  rearTireWidth: 0.255,
  rearRimRadius: 0.168,

  // High off-road ground clearance & rider ergonomics
  groundClearanceY: 0.275,
  chassisFloorY: 0.32,
  fenderArchClearance: 0.125,
  seatY: 0.855,
  handlebarY: 1.155,
  handlebarHalfW: 0.415,
  steeringColumnZ: 0.34,
  steeringColumnY: 0.84,
  steeringColumnTiltRad: 0.36, // ~20.6 deg natural ATV steering stem angle

  // Hinged front utility hood / airbox access cover (pivots up cleanly!)
  hoodHinge: [0, 0.86, 0.36] as [number, number, number],
  hoodMaxOpenRad: -0.64,
} as const;

/**
 * Computes wheel hub centers for all 4 ATV wheels, guaranteeing tire bottoms rest strictly at y = 0.
 */
export function getAtvWheelCenters(): Array<{
  id: 'FL' | 'FR' | 'RL' | 'RR';
  x: number;
  y: number;
  z: number;
  radius: number;
  width: number;
  isFront: boolean;
}> {
  const s = ATV_SPECS;
  return [
    { id: 'FL', x: s.frontTrackHalfX, y: s.frontWheelRadius, z: s.frontAxleZ, radius: s.frontWheelRadius, width: s.frontTireWidth, isFront: true },
    { id: 'FR', x: -s.frontTrackHalfX, y: s.frontWheelRadius, z: s.frontAxleZ, radius: s.frontWheelRadius, width: s.frontTireWidth, isFront: true },
    { id: 'RL', x: s.rearTrackHalfX, y: s.rearWheelRadius, z: s.rearAxleZ, radius: s.rearWheelRadius, width: s.rearTireWidth, isFront: false },
    { id: 'RR', x: -s.rearTrackHalfX, y: s.rearWheelRadius, z: s.rearAxleZ, radius: s.rearWheelRadius, width: s.rearTireWidth, isFront: false },
  ];
}

/**
 * Evaluates the sculpted ATV rider saddle & center body top height from rear (-0.70) to tank-front (+0.34).
 */
export function evalAtvSeatTopY(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  // Slight rear kick-up, comfortable sculpted rider dip at mid-seat, rising smoothly into front tank shroud
  return 0.865 - 0.032 * Math.sin(c * Math.PI) + 0.055 * Math.pow(c, 2.2);
}

/**
 * Four modular detachable ATV bodywork & utility rack assemblies mapped cleanly into the 8-part GLB architecture.
 */
export const ATV_PART_SPECS: ReadonlyArray<DoorSpec> = [
  {
    id: 'frontLeft',
    nodeName: 'ATV_Front_Fender_Shroud',
    label: 'Front Fender Shroud',
    side: 1,
    isFront: true,
    hingeX: 0,
    hingeY: 0,
    hingeZ: 0,
    zFront: 0.96,
    zRear: 0.16,
    maxOpenRad: 0,
    explodeOffset: [0, 0.22, 0.28],
  },
  {
    id: 'frontRight',
    nodeName: 'ATV_Front_Bullbar_Rack',
    label: 'Front Bullbar & Rack',
    side: -1,
    isFront: true,
    hingeX: 0,
    hingeY: 0,
    hingeZ: 0,
    zFront: 1.06,
    zRear: 0.42,
    maxOpenRad: 0,
    explodeOffset: [0, 0.14, 0.48],
  },
  {
    id: 'rearLeft',
    nodeName: 'ATV_Rear_Fender_Body',
    label: 'Rear Fender Assembly',
    side: 1,
    isFront: false,
    hingeX: 0,
    hingeY: 0,
    hingeZ: 0,
    zFront: -0.14,
    zRear: -0.98,
    maxOpenRad: 0,
    explodeOffset: [0, 0.20, -0.28],
  },
  {
    id: 'rearRight',
    nodeName: 'ATV_Rear_Cargo_Rack',
    label: 'Rear Utility Cargo Rack',
    side: -1,
    isFront: false,
    hingeX: 0,
    hingeY: 0,
    hingeZ: 0,
    zFront: -0.34,
    zRear: -1.04,
    maxOpenRad: 0,
    explodeOffset: [0, 0.34, -0.22],
  },
];
