/**
 * Pure mathematical dimensional blueprint for the iconic 4-Door JL-Generation
 * Jeep Wrangler Rubicon Unlimited 4x4.
 *
 * Authentic Wrangler Unlimited 4x4 proportions:
 *   - Commanding high-clearance off-road stance: ground clearance 0.305m, roof height 1.84m
 *   - Massive 33" BFGoodrich-style all-terrain tires (radius 0.432m, width 0.295m)
 *   - Distinct flat-sided Jeep body tub (~1.66m wide) + wide outboard matte-black high-clearance fender flares (~1.94m total)
 *   - Steep upright iconic Wrangler windshield + removable-style textured matte-black 3-piece Freedom Hardtop
 *   - Classic slightly tapered flat-crowned Jeep hood with external rubber latches & dual Rubicon louver vents
 *   - Iconic upright body-color 7-slot front grille with round white LED halo headlamps + stubby steel bumper + red tow hooks
 *   - Full-size 33" rear tailgate-mounted spare tire & beadlock wheel + boxy outboard JL LED taillights
 *
 * Coordinate system (meters, right-handed Y-up):
 *   +Z = front bumper tip (+2.38m), front 7-slot grille plane (+2.14m)
 *   -Z = rear tub wall (-2.04m), rear bumper (-2.24m), rear spare tire (-2.38m)
 *   +Y = up (ground = 0.00m)
 *   +X = left (driver side), -X = right (passenger side)
 */

import { DoorSpec, WheelSpec } from './carDimensions';

export const WRANGLER_SPECS = {
  // Body tub & bumpers
  zBumperFront: 2.38,
  zGrilleFront: 2.14,
  zCowl: 0.90,
  zWindshieldTop: 0.46,
  zRearTub: -2.04,
  zBumperRear: -2.22,
  // Vertical off-road dimensions
  rockerY: 0.315,
  beltY: 1.155,
  hoodTopY: 1.185,
  roofY: 1.845,
  // Widths (half-widths): narrow iconic boxy Jeep tub + wide outboard fender flares!
  tubHalfW: 0.825,
  hoodFrontHalfW: 0.725,
  roofHalfW: 0.765,
  flareOuterHalfW: 0.985,
  // Massive 33" off-road axles & wheel arches
  frontAxleZ: 1.56,
  rearAxleZ: -1.42,
  wheelRadius: 0.432,
  tireWidth: 0.295,
  rimRadius: 0.242, // Chunky off-road 17" beadlock rim with meaty 33" sidewall!
  wheelTrackHalf: 0.842,
  // 4 separate boxy flat-sided Wrangler doors with exposed external black hinges
  doorFrontZStart: 0.86,
  doorSplitZ: -0.04,
  doorRearZEnd: -0.92,
  doorGap: 0.008,
} as const;

/** Evaluates Wrangler body-tub half-width (tapers slightly forward across the classic Jeep hood/nose!) */
export function evalWranglerTubHalfWidth(z: number): number {
  if (z <= WRANGLER_SPECS.zCowl) {
    return WRANGLER_SPECS.tubHalfW;
  }
  const t = Math.max(0, Math.min(1, (z - WRANGLER_SPECS.zCowl) / (WRANGLER_SPECS.zGrilleFront - WRANGLER_SPECS.zCowl)));
  // Classic Jeep Wrangler slight nose taper toward the iconic 7-slot grille!
  return WRANGLER_SPECS.tubHalfW + (WRANGLER_SPECS.hoodFrontHalfW - WRANGLER_SPECS.tubHalfW) * Math.pow(t, 1.15);
}

/** Evaluates Wrangler hood centerline height from cowl (+0.90m) to iconic upright 7-slot grille (+2.14m) */
export function evalWranglerHoodY(z: number): number {
  const t = Math.max(0, Math.min(1, (z - WRANGLER_SPECS.zCowl) / (WRANGLER_SPECS.zGrilleFront - WRANGLER_SPECS.zCowl)));
  return WRANGLER_SPECS.hoodTopY - 0.042 * Math.pow(t, 1.35);
}

/** Evaluates a point along the iconic steep upright Wrangler windshield frame (v ∈ [0, 1]) */
export function evalWranglerWindshieldPoint(v: number): { x: number; y: number; z: number } {
  const tv = Math.max(0, Math.min(1, v));
  const y = WRANGLER_SPECS.beltY + (WRANGLER_SPECS.roofY - WRANGLER_SPECS.beltY) * tv;
  const z = WRANGLER_SPECS.zCowl + (WRANGLER_SPECS.zWindshieldTop - WRANGLER_SPECS.zCowl) * tv;
  const x = WRANGLER_SPECS.tubHalfW + (WRANGLER_SPECS.roofHalfW - WRANGLER_SPECS.tubHalfW) * tv;
  return { x, y, z };
}

export const WRANGLER_DOOR_SPECS: ReadonlyArray<DoorSpec> = [
  {
    id: 'frontLeft',
    nodeName: 'Door_Front_Left',
    label: 'Front Left Door',
    side: 1,
    zFront: WRANGLER_SPECS.doorFrontZStart - WRANGLER_SPECS.doorGap * 0.5,
    zRear: WRANGLER_SPECS.doorSplitZ + WRANGLER_SPECS.doorGap * 0.5,
    hingeX: WRANGLER_SPECS.tubHalfW,
    hingeY: 0,
    hingeZ: WRANGLER_SPECS.doorFrontZStart - 0.015,
    maxOpenRad: -1.08,
    explodeOffset: [0.64, 0.0, 0.06],
    isFront: true,
  },
  {
    id: 'frontRight',
    nodeName: 'Door_Front_Right',
    label: 'Front Right Door',
    side: -1,
    zFront: WRANGLER_SPECS.doorFrontZStart - WRANGLER_SPECS.doorGap * 0.5,
    zRear: WRANGLER_SPECS.doorSplitZ + WRANGLER_SPECS.doorGap * 0.5,
    hingeX: -WRANGLER_SPECS.tubHalfW,
    hingeY: 0,
    hingeZ: WRANGLER_SPECS.doorFrontZStart - 0.015,
    maxOpenRad: 1.08,
    explodeOffset: [-0.64, 0.0, 0.06],
    isFront: true,
  },
  {
    id: 'rearLeft',
    nodeName: 'Door_Rear_Left',
    label: 'Rear Left Door',
    side: 1,
    zFront: WRANGLER_SPECS.doorSplitZ - WRANGLER_SPECS.doorGap * 0.5,
    zRear: WRANGLER_SPECS.doorRearZEnd + WRANGLER_SPECS.doorGap * 0.5,
    hingeX: WRANGLER_SPECS.tubHalfW,
    hingeY: 0,
    hingeZ: WRANGLER_SPECS.doorSplitZ - 0.015,
    maxOpenRad: -1.02,
    explodeOffset: [0.64, 0.0, -0.10],
    isFront: false,
  },
  {
    id: 'rearRight',
    nodeName: 'Door_Rear_Right',
    label: 'Rear Right Door',
    side: -1,
    zFront: WRANGLER_SPECS.doorSplitZ - WRANGLER_SPECS.doorGap * 0.5,
    zRear: WRANGLER_SPECS.doorRearZEnd + WRANGLER_SPECS.doorGap * 0.5,
    hingeX: -WRANGLER_SPECS.tubHalfW,
    hingeY: 0,
    hingeZ: WRANGLER_SPECS.doorSplitZ - 0.015,
    maxOpenRad: 1.02,
    explodeOffset: [-0.64, 0.0, -0.10],
    isFront: false,
  },
];

export const WRANGLER_WHEEL_SPECS: ReadonlyArray<WheelSpec> = [
  {
    id: 'Wheel_Front_Left',
    x: WRANGLER_SPECS.wheelTrackHalf,
    y: WRANGLER_SPECS.wheelRadius,
    z: WRANGLER_SPECS.frontAxleZ,
    radius: WRANGLER_SPECS.wheelRadius,
    width: WRANGLER_SPECS.tireWidth,
    rimRadius: WRANGLER_SPECS.rimRadius,
    side: 1,
    isRear: false,
  },
  {
    id: 'Wheel_Front_Right',
    x: -WRANGLER_SPECS.wheelTrackHalf,
    y: WRANGLER_SPECS.wheelRadius,
    z: WRANGLER_SPECS.frontAxleZ,
    radius: WRANGLER_SPECS.wheelRadius,
    width: WRANGLER_SPECS.tireWidth,
    rimRadius: WRANGLER_SPECS.rimRadius,
    side: -1,
    isRear: false,
  },
  {
    id: 'Wheel_Rear_Left',
    x: WRANGLER_SPECS.wheelTrackHalf,
    y: WRANGLER_SPECS.wheelRadius,
    z: WRANGLER_SPECS.rearAxleZ,
    radius: WRANGLER_SPECS.wheelRadius,
    width: WRANGLER_SPECS.tireWidth,
    rimRadius: WRANGLER_SPECS.rimRadius,
    side: 1,
    isRear: true,
  },
  {
    id: 'Wheel_Rear_Right',
    x: -WRANGLER_SPECS.wheelTrackHalf,
    y: WRANGLER_SPECS.wheelRadius,
    z: WRANGLER_SPECS.rearAxleZ,
    radius: WRANGLER_SPECS.wheelRadius,
    width: WRANGLER_SPECS.tireWidth,
    rimRadius: WRANGLER_SPECS.rimRadius,
    side: -1,
    isRear: true,
  },
];
