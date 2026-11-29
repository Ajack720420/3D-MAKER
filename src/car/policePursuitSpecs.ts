/**
 * Pure dimensional & geometric invariants for the Detroit Police Department (DPD)
 * Dodge Charger Pursuit (built on the LD-gen Charger 4-door chassis).
 */

import { CHARGER_DOOR_SPECS, CHARGER_SPECS, evalChargerRoofCenterY, evalChargerRoofHalfWidth } from './chargerDimensions';

export const DPD_LIGHTBAR_SPEC = {
  zCenter: -0.34,
  lengthZ: 0.25,
  halfWidth: 0.56,
  height: 0.068,
  clearanceAboveRoof: 0.044,
  footOffsetX: 0.48,
} as const;

export const DPD_PUSH_BUMPER_SPEC = {
  uprightHalfX: 0.375,
  wrapOuterHalfX: 0.785,
  frontFaceZ: CHARGER_SPECS.zFront + 0.132,
  mountBackZ: CHARGER_SPECS.zFront - 0.09,
  yBottom: 0.23,
  yMidBar: 0.44,
  yTopBar: 0.655,
  yTopTip: 0.725,
} as const;

export const DPD_DECAL_SPANS = {
  frontDoor: {
    zFront: CHARGER_DOOR_SPECS[0].zFront - 0.015,
    zRear: CHARGER_DOOR_SPECS[0].zRear + 0.015,
    vBot: 0.25,
    vTop: 0.77,
  },
  rearDoor: {
    zFront: CHARGER_DOOR_SPECS[2].zFront - 0.015,
    zRear: CHARGER_DOOR_SPECS[2].zRear + 0.015,
    vBot: 0.25,
    vTop: 0.77,
  },
  rearQuarter: {
    zFront: CHARGER_SPECS.doorRearZEnd - 0.025,
    zRear: CHARGER_SPECS.zRearWrap + 0.04,
    vBot: 0.68,
    vTop: 0.90,
  },
  frontFender: {
    zFront: CHARGER_SPECS.zFrontWrap - 0.12,
    zRear: CHARGER_SPECS.frontAxleZ - 0.24,
    vBot: 0.72,
    vTop: 0.91,
  },
} as const;

/**
 * Computes the world Z coordinate for a conformal bodyside decal patch at UV u ∈ [0, 1]
 * such that u = 0 is ALWAYS screen-LEFT and u = 1 is ALWAYS screen-RIGHT when viewing
 * the exterior of `side` (+1 = driver/+X side, -1 = passenger/-X side), AND the
 * cross product (dP/du × dP/dv) ALWAYS points strictly outward toward the viewer!
 */
export function evalSideDecalZ(u: number, zFront: number, zRear: number, side: 1 | -1): number {
  return side === 1
    ? zFront + (zRear - zFront) * u // +X exterior view: +Z is LEFT (u=0), -Z is RIGHT (u=1)
    : zRear + (zFront - zRear) * u; // -X exterior view: -Z is LEFT (u=0), +Z is RIGHT (u=1)
}

/**
 * Computes the mounted Y coordinate of the roof LED lightbar base directly above the Charger roof arch.
 */
export function evalLightbarMountY(): number {
  return evalChargerRoofCenterY(DPD_LIGHTBAR_SPEC.zCenter) + DPD_LIGHTBAR_SPEC.clearanceAboveRoof;
}

/**
 * Verifies that the lightbar mounting feet sit strictly inside the structural Charger roof width.
 */
export function isLightbarWithinRoofBounds(): boolean {
  const roofHalfW = evalChargerRoofHalfWidth(DPD_LIGHTBAR_SPEC.zCenter);
  return DPD_LIGHTBAR_SPEC.footOffsetX < roofHalfW - 0.05 && DPD_LIGHTBAR_SPEC.halfWidth < roofHalfW;
}
