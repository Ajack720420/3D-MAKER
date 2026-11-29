/**
 * Pure dimensional & geometric blueprints for the Heavy-Duty Armored Vehicles:
 *   1. Apex Detroit Police SWAT Van (Lenco BearCat / Tactical Armored Rescue Truck)
 *   2. Apex Brink's Armored Truck (Heavy-Duty Commercial Cash-in-Transit Bank Truck)
 *
 * Coordinate system (meters, right-handed Y-up):
 *   +Z = front bumper, -Z = rear bumper, +Y = up (ground = 0), +X = left (driver), -X = right (passenger)
 */
import { DoorSpec, WheelSpec } from './carDimensions';

export const SWAT_SPECS = {
  zFront: 2.90,
  zRear: -2.90,
  halfWidth: 1.13,
  rockerY: 0.48,
  beltY: 1.46,
  shoulderY: 1.72,
  roofY: 2.34,
  hoodFrontY: 1.38,
  hoodRearY: 1.56,
  hoodRearZ: 1.44,
  windshieldTopZ: 0.94,
  frontAxleZ: 1.88,
  rearAxleZ: -1.66,
  wheelRadius: 0.485,
  archRadius: 0.565,
  rimRadius: 0.255,
  tireWidth: 0.345,
  trackHalf: 0.96,
  doorFrontZStart: 1.12,
  doorSplitZ: 0.20,
  doorRearZEnd: -0.82,
  doorGap: 0.012,
  turretCenterZ: -0.78,
  turretRadius: 0.44,
  lightbarZ: 0.66,
} as const;

export const SWAT_WHEEL_SPECS: ReadonlyArray<WheelSpec> = [
  {
    id: 'Wheel_Front_Left',
    x: SWAT_SPECS.trackHalf,
    y: SWAT_SPECS.wheelRadius,
    z: SWAT_SPECS.frontAxleZ,
    radius: SWAT_SPECS.wheelRadius,
    width: SWAT_SPECS.tireWidth,
    rimRadius: SWAT_SPECS.rimRadius,
    side: 1,
    isRear: false,
  },
  {
    id: 'Wheel_Front_Right',
    x: -SWAT_SPECS.trackHalf,
    y: SWAT_SPECS.wheelRadius,
    z: SWAT_SPECS.frontAxleZ,
    radius: SWAT_SPECS.wheelRadius,
    width: SWAT_SPECS.tireWidth,
    rimRadius: SWAT_SPECS.rimRadius,
    side: -1,
    isRear: false,
  },
  {
    id: 'Wheel_Rear_Left',
    x: SWAT_SPECS.trackHalf,
    y: SWAT_SPECS.wheelRadius,
    z: SWAT_SPECS.rearAxleZ,
    radius: SWAT_SPECS.wheelRadius,
    width: SWAT_SPECS.tireWidth,
    rimRadius: SWAT_SPECS.rimRadius,
    side: 1,
    isRear: true,
  },
  {
    id: 'Wheel_Rear_Right',
    x: -SWAT_SPECS.trackHalf,
    y: SWAT_SPECS.wheelRadius,
    z: SWAT_SPECS.rearAxleZ,
    radius: SWAT_SPECS.wheelRadius,
    width: SWAT_SPECS.tireWidth,
    rimRadius: SWAT_SPECS.rimRadius,
    side: -1,
    isRear: true,
  },
];

export const SWAT_DOOR_SPECS: ReadonlyArray<DoorSpec> = [
  {
    id: 'frontLeft',
    nodeName: 'Door_Front_Left',
    label: 'Front Left Door',
    side: 1,
    zFront: SWAT_SPECS.doorFrontZStart,
    zRear: SWAT_SPECS.doorSplitZ + SWAT_SPECS.doorGap * 0.5,
    hingeX: SWAT_SPECS.halfWidth,
    hingeY: 1.05,
    hingeZ: SWAT_SPECS.doorFrontZStart,
    maxOpenRad: -1.08,
    explodeOffset: [0.46, 0, 0.08],
    isFront: true,
  },
  {
    id: 'frontRight',
    nodeName: 'Door_Front_Right',
    label: 'Front Right Door',
    side: -1,
    zFront: SWAT_SPECS.doorFrontZStart,
    zRear: SWAT_SPECS.doorSplitZ + SWAT_SPECS.doorGap * 0.5,
    hingeX: -SWAT_SPECS.halfWidth,
    hingeY: 1.05,
    hingeZ: SWAT_SPECS.doorFrontZStart,
    maxOpenRad: 1.08,
    explodeOffset: [-0.46, 0, 0.08],
    isFront: true,
  },
  {
    id: 'rearLeft',
    nodeName: 'Door_Rear_Left',
    label: 'Rear Left Door',
    side: 1,
    zFront: SWAT_SPECS.doorSplitZ - SWAT_SPECS.doorGap * 0.5,
    zRear: SWAT_SPECS.doorRearZEnd,
    hingeX: SWAT_SPECS.halfWidth,
    hingeY: 1.05,
    hingeZ: SWAT_SPECS.doorSplitZ - SWAT_SPECS.doorGap * 0.5,
    maxOpenRad: -1.02,
    explodeOffset: [0.46, 0, -0.08],
    isFront: false,
  },
  {
    id: 'rearRight',
    nodeName: 'Door_Rear_Right',
    label: 'Rear Right Door',
    side: -1,
    zFront: SWAT_SPECS.doorSplitZ - SWAT_SPECS.doorGap * 0.5,
    zRear: SWAT_SPECS.doorRearZEnd,
    hingeX: -SWAT_SPECS.halfWidth,
    hingeY: 1.05,
    hingeZ: SWAT_SPECS.doorSplitZ - SWAT_SPECS.doorGap * 0.5,
    maxOpenRad: 1.02,
    explodeOffset: [-0.46, 0, -0.08],
    isFront: false,
  },
];

export const BRINKS_SPECS = {
  zFront: 3.00,
  zRear: -3.00,
  cabHalfWidth: 1.10,
  vaultHalfWidth: 1.16,
  rockerY: 0.46,
  beltY: 1.48,
  cabRoofY: 2.38,
  vaultRoofY: 2.54,
  hoodFrontY: 1.42,
  hoodRearY: 1.56,
  hoodRearZ: 1.54,
  cabRearZ: 0.34,
  windshieldTopZ: 1.18,
  frontAxleZ: 2.02,
  rearAxleZ: -1.72,
  wheelRadius: 0.475,
  archRadius: 0.555,
  rimRadius: 0.270,
  frontTireWidth: 0.310,
  rearTireWidth: 0.390, // Heavy dual-tire commercial rear stance!
  frontTrackHalf: 0.95,
  rearTrackHalf: 0.94,
  doorFrontZStart: 1.30,
  doorFrontZEnd: 0.38,
  vaultDoorFrontZ: 0.16,
  vaultDoorRearZ: -0.78,
  doorGap: 0.012,
} as const;

export const BRINKS_WHEEL_SPECS: ReadonlyArray<WheelSpec> = [
  {
    id: 'Wheel_Front_Left',
    x: BRINKS_SPECS.frontTrackHalf,
    y: BRINKS_SPECS.wheelRadius,
    z: BRINKS_SPECS.frontAxleZ,
    radius: BRINKS_SPECS.wheelRadius,
    width: BRINKS_SPECS.frontTireWidth,
    rimRadius: BRINKS_SPECS.rimRadius,
    side: 1,
    isRear: false,
  },
  {
    id: 'Wheel_Front_Right',
    x: -BRINKS_SPECS.frontTrackHalf,
    y: BRINKS_SPECS.wheelRadius,
    z: BRINKS_SPECS.frontAxleZ,
    radius: BRINKS_SPECS.wheelRadius,
    width: BRINKS_SPECS.frontTireWidth,
    rimRadius: BRINKS_SPECS.rimRadius,
    side: -1,
    isRear: false,
  },
  {
    id: 'Wheel_Rear_Left',
    x: BRINKS_SPECS.rearTrackHalf,
    y: BRINKS_SPECS.wheelRadius,
    z: BRINKS_SPECS.rearAxleZ,
    radius: BRINKS_SPECS.wheelRadius,
    width: BRINKS_SPECS.rearTireWidth,
    rimRadius: BRINKS_SPECS.rimRadius,
    side: 1,
    isRear: true,
  },
  {
    id: 'Wheel_Rear_Right',
    x: -BRINKS_SPECS.rearTrackHalf,
    y: BRINKS_SPECS.wheelRadius,
    z: BRINKS_SPECS.rearAxleZ,
    radius: BRINKS_SPECS.wheelRadius,
    width: BRINKS_SPECS.rearTireWidth,
    rimRadius: BRINKS_SPECS.rimRadius,
    side: -1,
    isRear: true,
  },
];

export const BRINKS_DOOR_SPECS: ReadonlyArray<DoorSpec> = [
  {
    id: 'frontLeft',
    nodeName: 'Door_Front_Left',
    label: 'Front Left Cab Door',
    side: 1,
    zFront: BRINKS_SPECS.doorFrontZStart,
    zRear: BRINKS_SPECS.doorFrontZEnd,
    hingeX: BRINKS_SPECS.cabHalfWidth,
    hingeY: 1.05,
    hingeZ: BRINKS_SPECS.doorFrontZStart,
    maxOpenRad: -1.12,
    explodeOffset: [0.48, 0, 0.08],
    isFront: true,
  },
  {
    id: 'frontRight',
    nodeName: 'Door_Front_Right',
    label: 'Front Right Cab Door',
    side: -1,
    zFront: BRINKS_SPECS.doorFrontZStart,
    zRear: BRINKS_SPECS.doorFrontZEnd,
    hingeX: -BRINKS_SPECS.cabHalfWidth,
    hingeY: 1.05,
    hingeZ: BRINKS_SPECS.doorFrontZStart,
    maxOpenRad: 1.12,
    explodeOffset: [-0.48, 0, 0.08],
    isFront: true,
  },
  {
    id: 'rearLeft',
    nodeName: 'Door_Rear_Left',
    label: 'Left Vault Door',
    side: 1,
    zFront: BRINKS_SPECS.vaultDoorFrontZ,
    zRear: BRINKS_SPECS.vaultDoorRearZ,
    hingeX: BRINKS_SPECS.vaultHalfWidth,
    hingeY: 1.28,
    hingeZ: BRINKS_SPECS.vaultDoorFrontZ,
    maxOpenRad: -1.05,
    explodeOffset: [0.48, 0, -0.06],
    isFront: false,
  },
  {
    id: 'rearRight',
    nodeName: 'Door_Rear_Right',
    label: 'Right Vault Door',
    side: -1,
    zFront: BRINKS_SPECS.vaultDoorFrontZ,
    zRear: BRINKS_SPECS.vaultDoorRearZ,
    hingeX: -BRINKS_SPECS.vaultHalfWidth,
    hingeY: 1.28,
    hingeZ: BRINKS_SPECS.vaultDoorFrontZ,
    maxOpenRad: 1.05,
    explodeOffset: [-0.48, 0, -0.06],
    isFront: false,
  },
];

/**
 * Maps texture U ∈ [0, 1] to world Z for non-mirrored side decals on heavy armored flanks.
 * Driver side (+1): screen-left is front (+Z), screen-right is rear (-Z).
 * Passenger side (-1): screen-left is rear (-Z), screen-right is front (+Z).
 */
export function evalHeavySideDecalZ(u: number, zFront: number, zRear: number, side: 1 | -1): number {
  return side === 1 ? zFront + (zRear - zFront) * u : zRear + (zFront - zRear) * u;
}

/**
 * Evaluates the SWAT BearCat upper armored tumblehome half-width at height y ∈ [rockerY, roofY].
 * Slab-vertical armored steel below shoulderY, crisp 14-degree ballistic inward bevel above shoulderY!
 */
export function evalSwatHalfWidthAtY(y: number): number {
  const { halfWidth, shoulderY, roofY } = SWAT_SPECS;
  if (y <= shoulderY) return halfWidth;
  const t = Math.min(1, Math.max(0, (y - shoulderY) / (roofY - shoulderY)));
  return halfWidth - 0.135 * t;
}
