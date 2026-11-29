import * as THREE from 'three';
import { DoorId, DoorSpec } from './carDimensions';
import { CarMaterials } from './materials';
import { createPoliceDecalMaterial } from './buildPolicePursuitKit';
import { buildAllWheels } from './buildWheels';
import {
  BRINKS_DOOR_SPECS,
  BRINKS_SPECS,
  BRINKS_WHEEL_SPECS,
  evalHeavySideDecalZ,
} from './heavyTruckSpecs';
import { buildLoftedPatch, buildTrimTube } from './surfaceLoft';
import { BuiltVehicleAssembly, VEHICLE_CATALOG } from './vehicleTypes';

const BRINKS_HOOD_HINGE: [number, number, number] = [0, BRINKS_SPECS.hoodRearY, BRINKS_SPECS.hoodRearZ];
const BRINKS_NOSE_Z = BRINKS_SPECS.zFront - 0.05;

/**
 * Shared sculpted commercial Freightliner M2 / International DuraStar hood-crown surface.
 * Used identically by the hinged hood, front fenders, and front nose shroud so there is ZERO gap above the grille!
 */
function evalBrinksNoseY(sU: number, tZ: number): number {
  const absU = Math.min(1, Math.abs(sU));
  const baseY = BRINKS_SPECS.hoodRearY + (BRINKS_SPECS.hoodFrontY - BRINKS_SPECS.hoodRearY) * tZ;
  const centerCrown = 0.125 * Math.pow(Math.max(0, 1 - Math.pow(absU / 0.74, 2.2)), 1.15);
  const shoulderRoll = -0.048 * Math.pow(Math.max(0, (absU - 0.76) / 0.24), 2.0);
  const noseDrop = -0.055 * Math.pow(tZ, 2.6);
  return baseY + centerCrown + shoulderRoll + noseDrop;
}

function evalBrinksNoseZ(sU: number): number {
  const absU = Math.min(1, Math.abs(sU));
  return BRINKS_NOSE_Z - 0.055 * Math.pow(absU, 2.4);
}

function evalBrinksArchBottomY(z: number, axleZ: number): number {
  const dz = Math.abs(z - axleZ);
  const r = BRINKS_SPECS.archRadius;
  const wheelY = BRINKS_SPECS.wheelRadius;
  if (dz >= r) return BRINKS_SPECS.rockerY;
  const archY = wheelY + Math.sqrt(Math.max(0, r * r - dz * dz));
  return Math.max(BRINKS_SPECS.rockerY, archY);
}

/**
 * Helper: Creates a beveled rounded-rectangle ExtrudeGeometry centered on XY, extruding along +Z.
 */
function createRoundedPanelGeo(
  width: number,
  height: number,
  radius: number,
  depth: number,
  bevelSize = 0.016,
): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw * 0.45, hh * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

/**
 * Helper: Creates a swept wrap-around commercial C-channel bumper in plan view (XZ), extruded along Y!
 */
function createSweptCommercialBumperGeo(
  halfW: number,
  height: number,
  frontDepth: number,
  cornerSweepZ: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Shape in XY where X = vehicle X, Y = vehicle Z (will rotateX(-PI/2) so Y becomes -Z, use negated Z)
  const zBack = -frontDepth * 0.5;
  const zFront = frontDepth * 0.5;
  const xShoulder = halfW - 0.24;

  shape.moveTo(-halfW, zBack - cornerSweepZ);
  shape.lineTo(-xShoulder, zFront);
  shape.lineTo(xShoulder, zFront);
  shape.lineTo(halfW, zBack - cornerSweepZ);
  shape.lineTo(halfW - 0.09, zBack - cornerSweepZ - 0.05);
  shape.lineTo(xShoulder - 0.04, zBack);
  shape.lineTo(-xShoulder + 0.04, zBack);
  shape.lineTo(-halfW + 0.09, zBack - cornerSweepZ - 0.05);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 3,
  });
  // Rotate +PI/2 around X so shape +Y -> +Z (forward) and outer wings sweep rearward (-Z)
  geo.rotateX(Math.PI * 0.5);
  geo.center();
  return geo;
}

/**
 * Builds a non-mirrored side graphic decal flush on the vertical Brink's steel armor panel.
 */
function buildBrinksSideDecal(
  zFront: number,
  zRear: number,
  yBot: number,
  yTop: number,
  xPlane: number,
  side: 1 | -1,
  map: THREE.CanvasTexture,
  hingeOffset: readonly [number, number, number] = [0, 0, 0],
): THREE.Mesh {
  const [hx, hy, hz] = hingeOffset;
  const geo = buildLoftedPatch(
    12,
    6,
    (u, v) => {
      const z = evalHeavySideDecalZ(u, zFront, zRear, side);
      const y = yBot + (yTop - yBot) * v;
      return [side * (xPlane + 0.006) - hx, y - hy, z - hz];
    },
    { flipWinding: false, uvScale: [1, 1] },
  );
  const mesh = new THREE.Mesh(geo, createPoliceDecalMaterial(map));
  mesh.renderOrder = 2;
  return mesh;
}

/**
 * Builds one chrome-collared circular Brink's armored firing port / security gun-slit with rivets.
 */
function buildBrinksGunPort(side: 1 | -1, mats: CarMaterials): THREE.Group {
  const g = new THREE.Group();
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.072, 0.024, 18), mats.chromeTrim);
  collar.rotation.z = Math.PI * 0.5;
  g.add(collar);
  const flap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.030, 14), mats.satinBlackTrim);
  flap.rotation.z = Math.PI * 0.5;
  flap.position.x = side * 0.004;
  g.add(flap);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.036, 8), mats.chromeTrim);
  pin.rotation.z = Math.PI * 0.5;
  pin.position.set(side * 0.006, 0.036, 0);
  g.add(pin);
  return g;
}

/**
 * Builds realistic red/white alternating DOT reflective conspicuity safety tape strips!
 */
function buildDotConspicuityStrip(
  length: number,
  orientation: 'side' | 'rear',
  mats: CarMaterials,
): THREE.Group {
  const g = new THREE.Group();
  const segLen = 0.22;
  const count = Math.max(2, Math.floor(length / segLen));
  const actualSeg = length / count;
  for (let i = 0; i < count; i++) {
    const mat = i % 2 === 0 ? mats.redMarker : mats.policeWhitePaint;
    const mesh = new THREE.Mesh(
      orientation === 'side'
        ? new THREE.BoxGeometry(0.012, 0.042, actualSeg - 0.008)
        : new THREE.BoxGeometry(actualSeg - 0.008, 0.044, 0.012),
      mat,
    );
    const offset = -length * 0.5 + actualSeg * (i + 0.5);
    if (orientation === 'side') mesh.position.z = offset;
    else mesh.position.x = offset;
    g.add(mesh);
  }
  return g;
}

/**
 * Builds the Sculpted Commercial Front Diesel Fenders, Strapped Aluminum Saddle Fuel Tank + 2-Tier Step,
 * Armored Cash Vault Side Walls, Proper Rear Dual-Tire Mud Flaps, and DOT Safety Conspicuity Trim!
 */
function buildBrinksSideWalls(side: 1 | -1, mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = `Brinks_Side_Armor_${side === 1 ? 'Left' : 'Right'}`;

  const silver = mats.brinksSilverArmor;
  const blue = mats.brinksRoyalBlue;

  // 1. Sculpted Commercial Front Fender stitched seamlessly to the rolled hood shoulder & swept nose!
  const zFenderRear = BRINKS_SPECS.doorFrontZStart + 0.01;
  const zFenderFront = evalBrinksNoseZ(1.0);
  const frontFenderGeo = buildLoftedPatch(
    36,
    12,
    (u, v) => {
      const z = zFenderRear + (zFenderFront - zFenderRear) * u;
      const yBot = evalBrinksArchBottomY(z, BRINKS_SPECS.frontAxleZ);
      const tNose = Math.max(0, Math.min(1, (z - BRINKS_SPECS.hoodRearZ) / (zFenderFront - BRINKS_SPECS.hoodRearZ)));
      const yTop = evalBrinksNoseY(1.0, tNose);
      const y = yBot + (yTop - yBot) * v;
      // Gentle sculpted commercial shoulder tuck at top 20% of fender so corner catches smooth highlights
      const shoulderTuck = 0.022 * Math.pow(Math.max(0, (v - 0.78) / 0.22), 2.0);
      const x = BRINKS_SPECS.cabHalfWidth - 0.065 * tNose - shoulderTuck;
      return [side * x, y, z];
    },
    { flipWinding: side === 1, uvScale: [1.8, 0.9] },
  );
  const frontFender = new THREE.Mesh(frontFenderGeo, blue);
  frontFender.castShadow = true;
  frontFender.receiveShadow = true;
  group.add(frontFender);

  // Sleek recessed slotted chrome commercial diesel air intake grille on fender side (replaces flat block!)
  const intakeGroup = new THREE.Group();
  intakeGroup.position.set(side * (BRINKS_SPECS.cabHalfWidth - 0.018), 1.32, 1.72);
  const intakeFrame = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.11, 0.30), mats.chromeTrim);
  intakeGroup.add(intakeFrame);
  const intakeRecess = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.082, 0.26), mats.interiorDark);
  intakeRecess.position.x = side * 0.004;
  intakeGroup.add(intakeRecess);
  for (let k = -1; k <= 1; k++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.012, 0.25), mats.chromeTrim);
    slat.position.set(side * 0.006, k * 0.024, 0);
    intakeGroup.add(slat);
  }
  group.add(intakeGroup);

  // Amber side fender turn-signal repeater marker
  const sideMarker = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.040, 0.12), mats.amberMarker);
  sideMarker.position.set(side * (BRINKS_SPECS.cabHalfWidth - 0.014), 0.96, 1.46);
  group.add(sideMarker);

  // Smooth curved commercial matte-black rubber front wheel arch flare
  const rF = BRINKS_SPECS.archRadius;
  const fFlarePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI * 0.05 + (Math.PI * 0.90 * i) / 20;
    const z = BRINKS_SPECS.frontAxleZ + Math.cos(a) * (rF + 0.008);
    const tNose = Math.max(0, Math.min(1, (z - BRINKS_SPECS.hoodRearZ) / (zFenderFront - BRINKS_SPECS.hoodRearZ)));
    const y = Math.max(BRINKS_SPECS.rockerY, BRINKS_SPECS.wheelRadius + Math.sin(a) * (rF + 0.008));
    fFlarePts.push(new THREE.Vector3(side * (BRINKS_SPECS.cabHalfWidth - 0.065 * tNose + 0.022), y, z));
  }
  group.add(new THREE.Mesh(buildTrimTube(fFlarePts, 0.026, 32, 10, false), mats.hardtopMatteBlack));

  // Realistic Strapped Cylindrical Aluminum Saddle Fuel Tank + 2-Tier Perforated Commercial Cab Entry Step!
  const tankGroup = new THREE.Group();
  tankGroup.position.set(side * (BRINKS_SPECS.cabHalfWidth - 0.20), 0.36, 0.84);
  const tankCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.78, 20), mats.chromeTrim);
  tankCyl.rotation.x = Math.PI * 0.5;
  tankGroup.add(tankCyl);
  for (const ez of [-0.39, 0.39]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.chromeTrim);
    cap.rotation.x = ez > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    cap.position.z = ez;
    tankGroup.add(cap);
  }
  for (const sz of [-0.24, 0.24]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.170, 0.012, 8, 22), mats.satinBlackTrim);
    strap.position.z = sz;
    tankGroup.add(strap);
  }
  // 2-tier perforated commercial entry step integrated beside saddle tank
  for (const [sy, sx] of [
    [0.05, 0.19],
    [-0.08, 0.23],
  ] as const) {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.028, 0.76), mats.chromeTrim);
    tread.position.set(side * sx, sy, 0);
    tankGroup.add(tread);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.008, 0.70), mats.satinBlackTrim);
    grip.position.set(side * sx, sy + 0.016, 0);
    tankGroup.add(grip);
  }
  group.add(tankGroup);

  // 2. Massive Brinks Armored Cash Vault Side Wall (behind vault side door: z ∈ [zRear, vaultDoorRearZ])
  const vaultBackGeo = buildLoftedPatch(
    42,
    14,
    (u, v) => {
      const z = BRINKS_SPECS.zRear + (BRINKS_SPECS.vaultDoorRearZ - 0.01 - BRINKS_SPECS.zRear) * u;
      const yBot = evalBrinksArchBottomY(z, BRINKS_SPECS.rearAxleZ);
      const y = yBot + (BRINKS_SPECS.vaultRoofY - yBot) * v;
      return [side * BRINKS_SPECS.vaultHalfWidth, y, z];
    },
    { flipWinding: side === 1, uvScale: [2.4, 1.4] },
  );
  const vaultBack = new THREE.Mesh(vaultBackGeo, silver);
  vaultBack.castShadow = true;
  vaultBack.receiveShadow = true;
  group.add(vaultBack);

  // Narrow armored forward vault corner pillar between cab rear (0.34) and vault side door (0.16)
  const vaultFrontPillar = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, BRINKS_SPECS.vaultRoofY - BRINKS_SPECS.rockerY, 0.18),
    silver,
  );
  vaultFrontPillar.position.set(
    side * (BRINKS_SPECS.vaultHalfWidth - 0.06),
    0.5 * (BRINKS_SPECS.vaultRoofY + BRINKS_SPECS.rockerY),
    0.25,
  );
  vaultFrontPillar.castShadow = true;
  group.add(vaultFrontPillar);

  // Extruded Beveled Aluminum Vault Top Rail, Lower Rub Rail & Rounded Corner Cap!
  const topRail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.044, 3.36, 12),
    mats.chromeTrim,
  );
  topRail.rotation.x = Math.PI * 0.5;
  topRail.position.set(side * (BRINKS_SPECS.vaultHalfWidth - 0.008), BRINKS_SPECS.vaultRoofY - 0.015, -1.33);
  group.add(topRail);

  const rearCornerCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, BRINKS_SPECS.vaultRoofY - BRINKS_SPECS.rockerY, 12),
    mats.chromeTrim,
  );
  rearCornerCap.position.set(
    side * (BRINKS_SPECS.vaultHalfWidth - 0.008),
    0.5 * (BRINKS_SPECS.vaultRoofY + BRINKS_SPECS.rockerY),
    BRINKS_SPECS.zRear + 0.012,
  );
  group.add(rearCornerCap);

  // Lower stainless steel rub rail + DOT red/white reflective conspicuity safety striping!
  const rubRail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.052, 0.72), mats.chromeTrim);
  rubRail.position.set(side * (BRINKS_SPECS.vaultHalfWidth + 0.008), BRINKS_SPECS.rockerY + 0.055, -2.62);
  group.add(rubRail);

  const sideDotTape = buildDotConspicuityStrip(0.68, 'side', mats);
  sideDotTape.position.set(side * (BRINKS_SPECS.vaultHalfWidth + 0.012), BRINKS_SPECS.rockerY + 0.14, -2.62);
  group.add(sideDotTape);

  // Side amber & red commercial clearance marker lights along lower vault edge
  const rearSideRed = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.036, 0.088), mats.redMarker);
  rearSideRed.position.set(side * (BRINKS_SPECS.vaultHalfWidth + 0.010), BRINKS_SPECS.vaultRoofY - 0.06, -2.86);
  group.add(rearSideRed);

  // Smooth curved commercial rubber rear dual-wheel arch flare
  const rR = BRINKS_SPECS.archRadius;
  const rFlarePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI * 0.05 + (Math.PI * 0.90 * i) / 20;
    const z = BRINKS_SPECS.rearAxleZ + Math.cos(a) * (rR + 0.008);
    const y = Math.max(BRINKS_SPECS.rockerY, BRINKS_SPECS.wheelRadius + Math.sin(a) * (rR + 0.008));
    rFlarePts.push(new THREE.Vector3(side * (BRINKS_SPECS.vaultHalfWidth + 0.022), y, z));
  }
  group.add(new THREE.Mesh(buildTrimTube(rFlarePts, 0.028, 32, 10, false), mats.hardtopMatteBlack));

  // Heavy-Duty Ribbed Rubber Commercial Mud Flap Mounted PROPERLY Directly Behind Rear Dual Tires!
  const mudFlapZ = BRINKS_SPECS.rearAxleZ - rR - 0.035;
  const flapBracket = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.045), mats.satinBlackTrim);
  flapBracket.position.set(side * 0.90, BRINKS_SPECS.rockerY + 0.01, mudFlapZ);
  group.add(flapBracket);
  const mudFlap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.022), mats.hardtopMatteBlack);
  mudFlap.position.set(side * 0.90, BRINKS_SPECS.rockerY - 0.17, mudFlapZ);
  mudFlap.castShadow = true;
  group.add(mudFlap);
  // Subtle chrome anti-sail weight plate at bottom of commercial mud flap
  const flapWeight = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.045, 0.026), mats.chromeTrim);
  flapWeight.position.set(side * 0.90, BRINKS_SPECS.rockerY - 0.32, mudFlapZ);
  group.add(flapWeight);

  // Airtight matte-black inner wheelhouses strictly INSET inside the hull!
  for (const axleZ of [BRINKS_SPECS.frontAxleZ, BRINKS_SPECS.rearAxleZ]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.64, rF * 2.02), mats.interiorDark);
    wall.position.set(side * 0.56, BRINKS_SPECS.wheelRadius + 0.30, axleZ);
    group.add(wall);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, rF * 1.98), mats.interiorDark);
    top.position.set(side * 0.78, BRINKS_SPECS.wheelRadius + rF - 0.01, axleZ);
    group.add(top);
    for (const dir of [-1, 1] as const) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.05), mats.interiorDark);
      sh.position.set(side * 0.78, BRINKS_SPECS.wheelRadius + 0.22, axleZ + dir * (rF - 0.01));
      group.add(sh);
    }
  }

  // Iconic Massive Non-Mirrored "BRINK'S ARMORED SECURITY" Side Livery on Vault Panel (zero edge clipping!)
  const vaultDecal = buildBrinksSideDecal(
    BRINKS_SPECS.vaultDoorRearZ - 0.04,
    BRINKS_SPECS.zRear + 0.08,
    1.10,
    BRINKS_SPECS.vaultRoofY - 0.08,
    BRINKS_SPECS.vaultHalfWidth,
    side,
    mats.heavyTruckTextures.brinksVaultMainSide,
  );
  group.add(vaultDecal);

  // Bolted armored observation slit window with dark ballistic glass on upper vault side
  const slitFrame = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.16, 0.42), mats.satinBlackTrim);
  slitFrame.position.set(side * (BRINKS_SPECS.vaultHalfWidth + 0.008), 2.16, -1.80);
  group.add(slitFrame);
  const slitGlass = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.10, 0.34), mats.ballisticGlass);
  slitGlass.position.set(side * (BRINKS_SPECS.vaultHalfWidth + 0.020), 2.16, -1.80);
  group.add(slitGlass);

  return group;
}

/**
 * Builds one separate heavy hinged Brink's Armored Cab Door OR Vault Side Access Door!
 */
function buildBrinksDoor(spec: DoorSpec, mats: CarMaterials): THREE.Group {
  const doorGroup = new THREE.Group();
  doorGroup.name = spec.nodeName;
  doorGroup.position.set(spec.hingeX, spec.hingeY, spec.hingeZ);

  const { side, zFront, zRear, hingeX, hingeY, hingeZ, isFront } = spec;
  const doorLen = zFront - zRear;
  const zMidLocal = 0.5 * (zFront + zRear) - hingeZ;

  if (isFront) {
    // 1. Armored Commercial Cab Door (Deep Metallic Navy / Silver Two-Tone + Ballistic Glass + Gun Port + West-Coast Mirror!)
    const hDoor = BRINKS_SPECS.cabRoofY - 0.06 - BRINKS_SPECS.rockerY;
    const midY = 0.5 * (BRINKS_SPECS.rockerY + BRINKS_SPECS.cabRoofY - 0.06) - hingeY;

    const lowerH = BRINKS_SPECS.beltY - BRINKS_SPECS.rockerY;
    const lowerMidY = 0.5 * (BRINKS_SPECS.rockerY + BRINKS_SPECS.beltY) - hingeY;
    const lowerSlab = new THREE.Mesh(new THREE.BoxGeometry(0.088, lowerH, doorLen - 0.012), mats.brinksSilverArmor);
    lowerSlab.position.set(-side * 0.044, lowerMidY, zMidLocal);
    lowerSlab.castShadow = true;
    lowerSlab.receiveShadow = true;
    doorGroup.add(lowerSlab);

    const upperH = hDoor - lowerH;
    const upperMidY = BRINKS_SPECS.beltY + upperH * 0.5 - hingeY;
    const upperFrame = new THREE.Mesh(new THREE.BoxGeometry(0.084, upperH, doorLen - 0.014), mats.brinksRoyalBlue);
    upperFrame.position.set(-side * 0.042, upperMidY, zMidLocal);
    upperFrame.castShadow = true;
    doorGroup.add(upperFrame);

    // Recessed Heavy Bullet-Resistant Armored Cab Window with Thick Rubber Gasket & Glossy Ballistic Glass!
    const winW = doorLen * 0.72;
    const winH = upperH * 0.62;
    const winBorder = new THREE.Mesh(new THREE.BoxGeometry(0.042, winH + 0.065, winW + 0.065), mats.satinBlackTrim);
    winBorder.position.set(side * 0.008, upperMidY + 0.01, zMidLocal);
    doorGroup.add(winBorder);

    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.022, winH, winW), mats.ballisticGlass);
    winGlass.position.set(side * 0.024, upperMidY + 0.01, zMidLocal);
    doorGroup.add(winGlass);

    // Chrome beltline divider strip separating upper navy cab from lower silver door skin
    const beltTrim = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.022, doorLen - 0.016), mats.chromeTrim);
    beltTrim.position.set(side * 0.006, BRINKS_SPECS.beltY - hingeY, zMidLocal);
    doorGroup.add(beltTrim);

    // Signature Brink's Chrome Circular Armored Firing Port below cab window!
    const gunPort = buildBrinksGunPort(side, mats);
    gunPort.position.set(side * 0.008, 1.37 - hingeY, zMidLocal + 0.14);
    doorGroup.add(gunPort);

    // Heavy chrome commercial door handle + vertical chrome boarding grab handle
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.042), mats.chromeTrim);
    handle.position.set(side * 0.020, 1.24 - hingeY, zRear + 0.12 - hingeZ);
    doorGroup.add(handle);

    // Detailed Polished Stainless Commercial West-Coast Truck Mirror + Tripod Braces + Convex Spotter Pod!
    const mGroup = new THREE.Group();
    mGroup.position.set(side * 0.01, 1.54 - hingeY, -0.10);
    for (const ay of [0.06, 0.44]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.28, 10), mats.chromeTrim);
      arm.rotation.z = Math.PI * 0.5;
      arm.position.set(side * 0.13, ay, 0);
      mGroup.add(arm);
    }
    const vertPost = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.46, 10), mats.chromeTrim);
    vertPost.position.set(side * 0.26, 0.25, 0);
    mGroup.add(vertPost);

    const mirrorShell = new THREE.Mesh(createRoundedPanelGeo(0.155, 0.35, 0.026, 0.036, 0.008), mats.chromeTrim);
    mirrorShell.rotation.y = Math.PI * 0.5;
    mirrorShell.position.set(side * 0.26, 0.28, -0.02);
    mirrorShell.castShadow = true;
    mGroup.add(mirrorShell);

    const mirrorFace = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.31), mats.ballisticGlass);
    mirrorFace.rotation.y = Math.PI;
    mirrorFace.position.set(side * 0.26, 0.28, -0.048);
    mGroup.add(mirrorFace);

    const convexPod = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.030, 18), mats.chromeTrim);
    convexPod.rotation.x = Math.PI * 0.5;
    convexPod.position.set(side * 0.26, 0.04, -0.02);
    mGroup.add(convexPod);
    doorGroup.add(mGroup);

    const cabDecal = buildBrinksSideDecal(
      zFront - 0.04,
      zRear + 0.04,
      0.66,
      1.32,
      BRINKS_SPECS.cabHalfWidth,
      side,
      mats.heavyTruckTextures.brinksCabDoor,
      [hingeX, hingeY, hingeZ],
    );
    doorGroup.add(cabDecal);

    const innerCard = new THREE.Mesh(new THREE.BoxGeometry(0.02, hDoor - 0.08, doorLen - 0.06), mats.interiorDark);
    innerCard.position.set(-side * 0.085, midY, zMidLocal);
    doorGroup.add(innerCard);
  } else {
    // 2. Heavy Brink's Armored Side Vault Access Door (aligned seamlessly with vault stripes & roof!)
    const vaultH = BRINKS_SPECS.vaultRoofY - 0.06 - BRINKS_SPECS.rockerY;
    const midY = 0.5 * (BRINKS_SPECS.rockerY + BRINKS_SPECS.vaultRoofY - 0.06) - hingeY;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.105, vaultH, doorLen - 0.014), mats.brinksSilverArmor);
    slab.position.set(-side * 0.052, midY, zMidLocal);
    slab.castShadow = true;
    slab.receiveShadow = true;
    doorGroup.add(slab);

    const innerCard = new THREE.Mesh(new THREE.BoxGeometry(0.022, vaultH - 0.06, doorLen - 0.06), mats.interiorDark);
    innerCard.position.set(-side * 0.102, midY, zMidLocal);
    doorGroup.add(innerCard);

    // Heavy exterior stainless vault locking bar + chrome deadbolt lever + bolted armored vision slit!
    const lockBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.48, 12), mats.chromeTrim);
    lockBar.position.set(side * 0.024, midY - 0.04, zRear + 0.12 - hingeZ);
    doorGroup.add(lockBar);

    const lockLever = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.16, 0.045), mats.chromeTrim);
    lockLever.position.set(side * 0.036, 1.46 - hingeY, zRear + 0.16 - hingeZ);
    doorGroup.add(lockLever);

    for (const hy of [0.80, 1.56, 2.24]) {
      const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.08, 0.058), mats.chromeTrim);
      hinge.position.set(side * 0.014, hy - hingeY, -0.025);
      doorGroup.add(hinge);
    }

    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.14, 0.36), mats.satinBlackTrim);
    slit.position.set(side * 0.012, 2.02 - hingeY, zMidLocal);
    doorGroup.add(slit);
    const slitGlass = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.085, 0.28), mats.ballisticGlass);
    slitGlass.position.set(side * 0.024, 2.02 - hingeY, zMidLocal);
    doorGroup.add(slitGlass);

    const vDecal = buildBrinksSideDecal(
      zFront - 0.01,
      zRear + 0.01,
      1.10,
      BRINKS_SPECS.vaultRoofY - 0.08,
      BRINKS_SPECS.vaultHalfWidth,
      side,
      mats.heavyTruckTextures.brinksVaultDoor,
      [hingeX, hingeY, hingeZ],
    );
    doorGroup.add(vDecal);
  }

  return doorGroup;
}

/**
 * SEPARATE PART: Sculpted Rounded Commercial Freightliner/International Diesel Hood (`Hood_Engine_Roof`)
 */
function buildBrinksHood(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Hood_Engine_Roof';
  group.position.set(...BRINKS_HOOD_HINGE);

  const local = new THREE.Group();
  local.position.set(-BRINKS_HOOD_HINGE[0], -BRINKS_HOOD_HINGE[1], -BRINKS_HOOD_HINGE[2]);
  group.add(local);

  const { hoodRearZ, cabHalfWidth } = BRINKS_SPECS;

  const hoodGeo = buildLoftedPatch(
    32,
    16,
    (u, v) => {
      const sU = u * 2 - 1;
      const zFrontEdge = evalBrinksNoseZ(sU);
      const z = hoodRearZ + (zFrontEdge - hoodRearZ) * v;
      const wHalf = cabHalfWidth - 0.065 * v;
      const x = sU * wHalf;
      const y = evalBrinksNoseY(sU, v);
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [2.2, 1.5] },
  );
  const hoodMesh = new THREE.Mesh(hoodGeo, mats.brinksRoyalBlue);
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  local.add(hoodMesh);

  local.add(new THREE.Mesh(hoodGeo.clone().translate(0, -0.024, 0), mats.interiorDark));

  // Sculpted stainless center commercial hood trim rib following the exact hood crown curve!
  const crestPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) {
    const v = 0.08 + (0.86 * i) / 12;
    const z = hoodRearZ + (evalBrinksNoseZ(0) - hoodRearZ) * v;
    const y = evalBrinksNoseY(0, v) + 0.012;
    crestPts.push(new THREE.Vector3(0, y, z));
  }
  local.add(new THREE.Mesh(buildTrimTube(crestPts, 0.014, 20, 8, false), mats.chromeTrim));

  return group;
}

/**
 * Builds the Sculpted Seamless Commercial Nose Shroud (ZERO gap above grille!), Beveled Rounded Chrome Grille,
 * Multi-Element Optical Headlamps, and Swept Wrap-Around Stainless Commercial C-Channel Bumper!
 */
function buildBrinksFront(mats: CarMaterials): {
  frontGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  beamAnchors: { position: [number, number, number]; target: [number, number, number] }[];
  haloPositions: [number, number, number][];
} {
  const frontGroup = new THREE.Group();
  frontGroup.name = 'Brinks_Commercial_Front_Fascia';

  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';
  const beamAnchors: { position: [number, number, number]; target: [number, number, number] }[] = [];
  const haloPositions: [number, number, number][] = [];

  const noseZ = BRINKS_NOSE_Z;
  const noseHalfW = BRINKS_SPECS.cabHalfWidth - 0.065;

  // 1. Seamless Sculpted Curved Commercial Nose Shroud rising flush to evalBrinksNoseY(sU, 1.0)!
  //    COMPLETELY ELIMINATES any crescent gap above the grille and seals corner vertical seams!
  const noseWrapGeo = buildLoftedPatch(
    32,
    10,
    (u, v) => {
      const sU = u * 2 - 1;
      const yTop = evalBrinksNoseY(sU, 1.0);
      const yBot = BRINKS_SPECS.rockerY;
      const y = yBot + (yTop - yBot) * v;
      const z = evalBrinksNoseZ(sU);
      const x = sU * (noseHalfW + 0.008);
      return [x, y, z];
    },
    { flipWinding: false, uvScale: [2.0, 1.2] },
  );
  const noseWrap = new THREE.Mesh(noseWrapGeo, mats.brinksRoyalBlue);
  noseWrap.castShadow = true;
  noseWrap.receiveShadow = true;
  frontGroup.add(noseWrap);

  // Solid dark backing core directly behind noseWrap so interior engine bay stays sealed
  const noseCore = new THREE.Mesh(new THREE.BoxGeometry(noseHalfW * 1.92, 0.88, 0.14), mats.interiorDark);
  noseCore.position.set(0, 0.90, noseZ - 0.11);
  frontGroup.add(noseCore);

  // 2. Iconic TRUE HOLLOW Beveled Rounded-Corner Stainless Steel Commercial Truck Grille + Honeycomb Core + Chrome Slats!
  const grilleY = 1.09;
  const gOuterW = 1.14;
  const gOuterH = 0.56;
  const gBorder = 0.064;
  const gShape = new THREE.Shape();
  const ghw = gOuterW * 0.5;
  const ghh = gOuterH * 0.5;
  const gr = 0.075;
  gShape.moveTo(-ghw + gr, -ghh);
  gShape.lineTo(ghw - gr, -ghh);
  gShape.quadraticCurveTo(ghw, -ghh, ghw, -ghh + gr);
  gShape.lineTo(ghw, ghh - gr);
  gShape.quadraticCurveTo(ghw, ghh, ghw - gr, ghh);
  gShape.lineTo(-ghw + gr, ghh);
  gShape.quadraticCurveTo(-ghw, ghh, -ghw, ghh - gr);
  gShape.lineTo(-ghw, -ghh + gr);
  gShape.quadraticCurveTo(-ghw, -ghh, -ghw + gr, -ghh);

  const gHole = new THREE.Path();
  const ihw = ghw - gBorder;
  const ihh = ghh - gBorder;
  const ir = 0.036;
  gHole.moveTo(-ihw + ir, -ihh);
  gHole.lineTo(ihw - ir, -ihh);
  gHole.quadraticCurveTo(ihw, -ihh, ihw, -ihh + ir);
  gHole.lineTo(ihw, ihh - ir);
  gHole.quadraticCurveTo(ihw, ihh, ihw - ir, ihh);
  gHole.lineTo(-ihw + ir, ihh);
  gHole.quadraticCurveTo(-ihw, ihh, -ihw, ihh - ir);
  gHole.lineTo(-ihw, -ihh + ir);
  gHole.quadraticCurveTo(-ihw, -ihh, -ihw + ir, -ihh);
  gShape.holes.push(gHole);

  const grilleFrameGeo = new THREE.ExtrudeGeometry(gShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 8,
  });
  grilleFrameGeo.center();
  const grilleSurround = new THREE.Mesh(grilleFrameGeo, mats.chromeTrim);
  grilleSurround.position.set(0, grilleY, noseZ + 0.028);
  grilleSurround.castShadow = true;
  frontGroup.add(grilleSurround);

  // Deep recessed dark honeycomb diesel radiator mesh clearly visible INSIDE the hollow chrome frame!
  const grilleMeshBack = new THREE.Mesh(
    new THREE.BoxGeometry(ihw * 2 + 0.02, ihh * 2 + 0.02, 0.022),
    mats.honeycombGrille,
  );
  grilleMeshBack.position.set(0, grilleY, noseZ + 0.014);
  frontGroup.add(grilleMeshBack);

  // 6 crisp bright chrome horizontal commercial grille louvers spanning inside the open surround
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(ihw * 2 + 0.01, 0.024, 0.030), mats.chromeTrim);
    slat.position.set(0, grilleY - 0.165 + i * 0.066, noseZ + 0.036);
    frontGroup.add(slat);
  }
  // Vertical stainless center divider + beveled royal-blue & chrome Brink's grille emblem!
  const centerBar = new THREE.Mesh(new THREE.BoxGeometry(0.056, ihh * 2 + 0.02, 0.036), mats.chromeTrim);
  centerBar.position.set(0, grilleY, noseZ + 0.042);
  frontGroup.add(centerBar);

  const emblemRim = new THREE.Mesh(createRoundedPanelGeo(0.24, 0.095, 0.022, 0.016, 0.006), mats.chromeTrim);
  emblemRim.position.set(0, grilleY + 0.01, noseZ + 0.056);
  frontGroup.add(emblemRim);
  const emblemFace = new THREE.Mesh(createRoundedPanelGeo(0.20, 0.068, 0.016, 0.012, 0.004), mats.brinksRoyalBlue);
  emblemFace.position.set(0, grilleY + 0.01, noseZ + 0.066);
  frontGroup.add(emblemFace);

  // 3. Swept Wrap-Around Stainless Steel Commercial C-Channel Bumper + Flush Overriders, Fog Pods & Plate!
  const sweptBumperGeo = createSweptCommercialBumperGeo(noseHalfW + 0.075, 0.25, 0.19, 0.14);
  sweptBumperGeo.computeBoundingBox();
  const bumperZ = noseZ + 0.09;
  const bFrontZ = bumperZ + sweptBumperGeo.boundingBox!.max.z;

  const sweptBumper = new THREE.Mesh(sweptBumperGeo, mats.chromeTrim);
  sweptBumper.position.set(0, 0.59, bumperZ);
  sweptBumper.castShadow = true;
  frontGroup.add(sweptBumper);

  // Dark textured top non-slip step cap along the top of the front bumper
  const bumperTopCap = new THREE.Mesh(new THREE.BoxGeometry(noseHalfW * 1.48, 0.016, 0.13), mats.hardtopMatteBlack);
  bumperTopCap.position.set(0, 0.722, bFrontZ - 0.09);
  frontGroup.add(bumperTopCap);

  // Matte-black lower aerodynamic commercial air dam valance under front chrome bumper
  const airDam = new THREE.Mesh(new THREE.BoxGeometry(noseHalfW * 1.88, 0.085, 0.08), mats.hardtopMatteBlack);
  airDam.position.set(0, 0.43, bumperZ + 0.02);
  frontGroup.add(airDam);

  // Recessed dark tow/intake opening + Michigan commercial front license plate flush on bFrontZ
  const centerCutout = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.022), mats.satinBlackTrim);
  centerCutout.position.set(0, 0.585, bFrontZ + 0.004);
  frontGroup.add(centerCutout);

  const frontPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.125),
    new THREE.MeshStandardMaterial({
      map: mats.heavyTruckTextures.brinksPlate,
      roughness: 0.36,
      metalness: 0.14,
    }),
  );
  frontPlate.position.set(0, 0.585, bFrontZ + 0.018);
  frontGroup.add(frontPlate);

  for (const side of [-1, 1] as const) {
    // Heavy molded black rubber commercial bumper overrider guards flush on front face!
    const overrider = new THREE.Mesh(createRoundedPanelGeo(0.072, 0.25, 0.016, 0.042, 0.008), mats.hardtopMatteBlack);
    overrider.position.set(side * 0.42, 0.59, bFrontZ + 0.018);
    overrider.castShadow = true;
    frontGroup.add(overrider);

    // Recessed round commercial LED fog lamp proudly visible on bumper front face!
    const fogBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.060, 0.026, 18), mats.satinBlackTrim);
    fogBezel.rotation.x = Math.PI * 0.5;
    fogBezel.position.set(side * 0.72, 0.585, bFrontZ + 0.004);
    headlightsGroup.add(fogBezel);
    const fogLens = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.016, 18), mats.headlightLed);
    fogLens.rotation.x = Math.PI * 0.5;
    fogLens.position.set(side * 0.72, 0.585, bFrontZ + 0.016);
    headlightsGroup.add(fogLens);

    // 4. Multi-Element Aerodynamic Commercial Headlamp Pods (Rounded Chrome Bezel + Dark Reflector + Dual Projectors + Amber Turn + Clear Glass!)
    const lx = side * 0.80;
    const ly = 0.96;
    const lz = evalBrinksNoseZ(lx / noseHalfW);

    const podBezel = new THREE.Mesh(createRoundedPanelGeo(0.35, 0.20, 0.042, 0.042, 0.012), mats.chromeTrim);
    podBezel.position.set(lx, ly, lz + 0.008);
    headlightsGroup.add(podBezel);

    const podBowl = new THREE.Mesh(createRoundedPanelGeo(0.30, 0.155, 0.030, 0.025, 0.004), mats.interiorDark);
    podBowl.position.set(lx, ly, lz + 0.024);
    headlightsGroup.add(podBowl);

    // Dual circular commercial halogen/LED optical projectors inside reflector bowl
    for (const dx of [-0.068, 0.068]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 10, 20), mats.chromeTrim);
      ring.position.set(lx + dx, ly, lz + 0.038);
      headlightsGroup.add(ring);

      const proj = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 16), mats.headlightLed);
      proj.rotation.x = Math.PI * 0.5;
      proj.position.set(lx + dx, ly, lz + 0.036);
      headlightsGroup.add(proj);
    }

    // Clear glossy outer headlamp lens over the dual optics
    const clearGlass = new THREE.Mesh(createRoundedPanelGeo(0.31, 0.165, 0.032, 0.008, 0.003), mats.clearHeadlampGlass);
    clearGlass.position.set(lx, ly, lz + 0.046);
    clearGlass.renderOrder = 3;
    headlightsGroup.add(clearGlass);

    // Upper sculpted amber commercial turn-signal & parking lamp pod
    const turnHousing = new THREE.Mesh(createRoundedPanelGeo(0.31, 0.062, 0.016, 0.028, 0.006), mats.satinBlackTrim);
    turnHousing.position.set(lx, ly + 0.145, lz + 0.012);
    headlightsGroup.add(turnHousing);
    const turnAmber = new THREE.Mesh(createRoundedPanelGeo(0.27, 0.040, 0.010, 0.014, 0.003), mats.amberMarker);
    turnAmber.position.set(lx, ly + 0.145, lz + 0.026);
    headlightsGroup.add(turnAmber);

    beamAnchors.push({
      position: [lx, ly, lz + 0.08],
      target: [lx * 1.12, 0.05, lz + 7.6],
    });
    haloPositions.push([lx, ly, lz + 0.07]);
  }

  return { frontGroup, headlightsGroup, beamAnchors, haloPositions };
}

/**
 * Builds the Sculpted Brink's Armored Cab Roof, Commercial Sun Visor, Dual Windshield Wipers,
 * 5 Amber DOT Clearance Lights, Tall High-Security Vault Roof + AC/GPS Dome, Cabin & Detailed Diesel Bay!
 */
function buildBrinksCabAndVaultRoof(mats: CarMaterials): {
  cabGroup: THREE.Group;
  dotFrontLights: THREE.Group;
} {
  const cabGroup = new THREE.Group();
  cabGroup.name = 'Brinks_Cab_And_Vault_Roof';

  const dotFrontLights = new THREE.Group();
  dotFrontLights.name = 'Brinks_DOT_Clearance_Lights';

  // 1. Chamfered Commercial Armored Cab Roof (Deep Metallic Royal Navy)
  const cabLen = BRINKS_SPECS.windshieldTopZ - BRINKS_SPECS.cabRearZ;
  const cabRoof = new THREE.Mesh(
    new THREE.BoxGeometry(BRINKS_SPECS.cabHalfWidth * 2 - 0.04, 0.09, cabLen),
    mats.brinksRoyalBlue,
  );
  cabRoof.position.set(0, BRINKS_SPECS.cabRoofY - 0.042, 0.5 * (BRINKS_SPECS.windshieldTopZ + BRINKS_SPECS.cabRearZ));
  cabRoof.castShadow = true;
  cabGroup.add(cabRoof);

  // Softly rolled header brow above windshield
  const roofBrow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, BRINKS_SPECS.cabHalfWidth * 2 - 0.04, 14),
    mats.brinksRoyalBlue,
  );
  roofBrow.rotation.z = Math.PI * 0.5;
  roofBrow.position.set(0, BRINKS_SPECS.cabRoofY - 0.042, BRINKS_SPECS.windshieldTopZ);
  cabGroup.add(roofBrow);

  // Iconic Commercial Exterior Cab Sun Visor overhanging the armored split windshield!
  const visorGeo = buildLoftedPatch(
    20,
    4,
    (u, v) => {
      const sU = u * 2 - 1;
      const x = sU * (BRINKS_SPECS.cabHalfWidth - 0.03);
      const z = BRINKS_SPECS.windshieldTopZ + 0.02 + v * 0.22 - 0.045 * sU * sU;
      const y = BRINKS_SPECS.cabRoofY - 0.015 - v * 0.095 - 0.02 * sU * sU;
      return [x, y, z];
    },
    { flipWinding: true },
  );
  const visor = new THREE.Mesh(visorGeo, mats.brinksRoyalBlue);
  visor.castShadow = true;
  cabGroup.add(visor);
  cabGroup.add(new THREE.Mesh(visorGeo.clone().translate(0, -0.014, 0), mats.interiorDark));

  // 2. Slightly Raked Split Armored Windshield + Glossy Ballistic Glass + Dual Commercial Windshield Wipers!
  const wsBotZ = BRINKS_SPECS.hoodRearZ;
  const wsBotY = BRINKS_SPECS.hoodRearY;
  const wsTopZ = BRINKS_SPECS.windshieldTopZ;
  const wsTopY = BRINKS_SPECS.cabRoofY - 0.02;
  const wsSlope = Math.atan2(wsBotZ - wsTopZ, wsTopY - wsBotY);
  const wsMidZ = 0.5 * (wsBotZ + wsTopZ);
  const wsMidY = 0.5 * (wsBotY + wsTopY);

  const wsWall = new THREE.Mesh(
    new THREE.BoxGeometry(BRINKS_SPECS.cabHalfWidth * 2 - 0.01, Math.hypot(wsTopY - wsBotY, wsBotZ - wsTopZ), 0.09),
    mats.brinksRoyalBlue,
  );
  wsWall.position.set(0, wsMidY, wsMidZ);
  wsWall.rotation.x = -wsSlope;
  cabGroup.add(wsWall);

  for (const side of [-1, 1] as const) {
    const paneFrame = new THREE.Mesh(createRoundedPanelGeo(0.86, 0.58, 0.035, 0.034, 0.008), mats.satinBlackTrim);
    paneFrame.position.set(side * 0.48, wsMidY - 0.01, wsMidZ + 0.042);
    paneFrame.rotation.x = -wsSlope;
    cabGroup.add(paneFrame);

    const paneGlass = new THREE.Mesh(createRoundedPanelGeo(0.78, 0.50, 0.025, 0.016, 0.004), mats.ballisticGlass);
    paneGlass.position.set(side * 0.48, wsMidY - 0.01, wsMidZ + 0.058);
    paneGlass.rotation.x = -wsSlope;
    cabGroup.add(paneGlass);

    // Realistic commercial windshield wiper arm & rubber blade at base of each armored pane!
    const wiperPivot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.03, 10), mats.satinBlackTrim);
    wiperPivot.rotation.x = Math.PI * 0.5 - wsSlope;
    wiperPivot.position.set(side * 0.14, wsBotY + 0.09, wsBotZ - 0.01);
    cabGroup.add(wiperPivot);

    const wiperBlade = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.018, 0.016), mats.satinBlackTrim);
    wiperBlade.position.set(side * 0.40, wsBotY + 0.13, wsBotZ - 0.02);
    wiperBlade.rotation.x = -wsSlope;
    wiperBlade.rotation.z = side * 0.10;
    cabGroup.add(wiperBlade);

    // Flush raked A-pillar cheek closing cleanly along the windshield slope!
    const aCheekGeo = buildLoftedPatch(
      6,
      8,
      (u, v) => {
        const y = wsBotY + (wsTopY + 0.02 - wsBotY) * v;
        const zFrontEdge = wsBotZ + (wsTopZ - wsBotZ) * v;
        const zRearEdge = BRINKS_SPECS.windshieldTopZ - 0.04;
        const z = zRearEdge + (zFrontEdge - zRearEdge) * u;
        return [side * (BRINKS_SPECS.cabHalfWidth - 0.006), y, z];
      },
      { flipWinding: side === 1 },
    );
    cabGroup.add(new THREE.Mesh(aCheekGeo, mats.brinksRoyalBlue));

    // Lower cowl side panel strictly BELOW the hood line closing cab-to-fender gap
    const lowerCowlH = BRINKS_SPECS.hoodRearY - BRINKS_SPECS.rockerY;
    const cowlPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, lowerCowlH, 0.26), mats.brinksRoyalBlue);
    cowlPillar.position.set(side * (BRINKS_SPECS.cabHalfWidth - 0.04), BRINKS_SPECS.rockerY + lowerCowlH * 0.5, 1.43);
    cabGroup.add(cowlPillar);
  }

  // 3. Tall High-Security Brinks Armored Vault Roof + Forward Overhang Bulkhead + Roof AC & Security GPS Dome!
  const vaultLen = BRINKS_SPECS.cabRearZ - BRINKS_SPECS.zRear;
  const vaultMidZ = 0.5 * (BRINKS_SPECS.cabRearZ + BRINKS_SPECS.zRear);
  const vaultRoof = new THREE.Mesh(
    new THREE.BoxGeometry(BRINKS_SPECS.vaultHalfWidth * 2 - 0.04, 0.09, vaultLen),
    mats.brinksSilverArmor,
  );
  vaultRoof.position.set(0, BRINKS_SPECS.vaultRoofY - 0.045, vaultMidZ);
  vaultRoof.castShadow = true;
  vaultRoof.receiveShadow = true;
  cabGroup.add(vaultRoof);

  // Forward armored vault forehead rising cleanly above the cab roof
  const vaultForehead = new THREE.Mesh(
    new THREE.BoxGeometry(BRINKS_SPECS.vaultHalfWidth * 2 - 0.02, BRINKS_SPECS.vaultRoofY - BRINKS_SPECS.cabRoofY + 0.06, 0.14),
    mats.brinksRoyalBlue,
  );
  vaultForehead.position.set(
    0,
    0.5 * (BRINKS_SPECS.vaultRoofY + BRINKS_SPECS.cabRoofY) - 0.01,
    BRINKS_SPECS.cabRearZ - 0.04,
  );
  cabGroup.add(vaultForehead);

  // Armored cab-to-vault transition side wings sealing the step-out from cabHalfWidth (1.10) to vaultHalfWidth (1.16)
  for (const side of [-1, 1] as const) {
    const stepWing = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, BRINKS_SPECS.vaultRoofY - BRINKS_SPECS.rockerY, 0.10),
      mats.brinksSilverArmor,
    );
    stepWing.position.set(
      side * (BRINKS_SPECS.vaultHalfWidth - 0.07),
      0.5 * (BRINKS_SPECS.vaultRoofY + BRINKS_SPECS.rockerY),
      BRINKS_SPECS.cabRearZ - 0.02,
    );
    cabGroup.add(stepWing);
  }

  // 5 Classic Amber Commercial DOT Clearance Roof Lights in dark chrome-rimmed bezels across the Brink's Vault Brow!
  for (const cx of [-0.94, -0.32, 0.0, 0.32, 0.94]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.046, 0.048), mats.satinBlackTrim);
    housing.position.set(cx, BRINKS_SPECS.vaultRoofY - 0.055, BRINKS_SPECS.cabRearZ + 0.036);
    dotFrontLights.add(housing);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.028, 0.022), mats.amberMarker);
    lamp.position.set(cx, BRINKS_SPECS.vaultRoofY - 0.055, BRINKS_SPECS.cabRearZ + 0.058);
    dotFrontLights.add(lamp);
  }

  // Aerodynamic Beveled Vault Roof AC Shroud + Satellite GPS Security Tracking Dome!
  const acUnit = new THREE.Mesh(createRoundedPanelGeo(0.92, 1.02, 0.14, 0.15, 0.025), mats.policeWhitePaint);
  acUnit.rotation.x = Math.PI * 0.5;
  acUnit.position.set(0, BRINKS_SPECS.vaultRoofY + 0.075, -0.58);
  acUnit.castShadow = true;
  cabGroup.add(acUnit);

  const gpsDome = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.070, 20), mats.policeWhitePaint);
  gpsDome.position.set(0, BRINKS_SPECS.vaultRoofY + 0.035, -2.02);
  cabGroup.add(gpsDome);

  // 4. Chassis Frame, Armored Cab Interior, Vault Partition & Detailed Heavy Diesel Engine Bay!
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.09, 5.76), mats.interiorDark);
  floor.position.set(0, BRINKS_SPECS.rockerY + 0.02, -0.04);
  cabGroup.add(floor);

  const firewall = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.10, 0.10), mats.interiorDark);
  firewall.position.set(0, 1.04, BRINKS_SPECS.hoodRearZ - 0.05);
  cabGroup.add(firewall);

  const vaultBulkhead = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.88, 0.12), mats.satinBlackTrim);
  vaultBulkhead.position.set(0, 1.44, BRINKS_SPECS.cabRearZ - 0.08);
  cabGroup.add(vaultBulkhead);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.34, 0.42), mats.satinBlackTrim);
  dash.position.set(0, 1.32, 1.24);
  cabGroup.add(dash);

  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.022, 10, 22), mats.satinBlackTrim);
  wheel.position.set(0.50, 1.46, 0.98);
  wheel.rotation.x = -0.45;
  cabGroup.add(wheel);

  for (const side of [-1, 1] as const) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.72, 0.48), mats.interiorDark);
    seat.position.set(side * 0.50, 1.12, 0.68);
    cabGroup.add(seat);
  }

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.06, 2.20), mats.chromeTrim);
  shelf.position.set(0, 1.32, -1.62);
  cabGroup.add(shelf);

  // Heavy Commercial Diesel V8 Engine inside front bay (visible when Engine Roof tilts open!)
  const dieselBlock = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.58, 1.08), mats.satinBlackTrim);
  dieselBlock.position.set(0, 0.98, 2.22);
  cabGroup.add(dieselBlock);
  const valveCover = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.84), mats.brinksRoyalBlue);
  valveCover.position.set(0, 1.32, 2.22);
  cabGroup.add(valveCover);
  for (const side of [-1, 1] as const) {
    const turboPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.88, 12), mats.chromeTrim);
    turboPipe.rotation.x = Math.PI * 0.5;
    turboPipe.position.set(side * 0.42, 1.24, 2.26);
    cabGroup.add(turboPipe);
  }
  const radiator = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.52, 0.09), mats.chromeTrim);
  radiator.position.set(0, 1.02, 2.74);
  cabGroup.add(radiator);

  return { cabGroup, dotFrontLights };
}

/**
 * Builds the Detailed Rear Brink's Armored Twin Vault Doors, Outboard Chrome Cam-Lock Bars,
 * Beveled Diamond-Plate Dock Step Bumper + Rubber Dock Pads, DOT Safety Tape, Backup Camera & Triple-Pod LED Taillights!
 */
function buildBrinksRear(mats: CarMaterials): {
  rearGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  glowAnchors: [number, number, number][];
  haloPositions: [number, number, number][];
} {
  const rearGroup = new THREE.Group();
  rearGroup.name = 'Brinks_Armored_Rear_Vault';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';
  const glowAnchors: [number, number, number][] = [];
  const haloPositions: [number, number, number][] = [];

  const zR = BRINKS_SPECS.zRear;
  const hVault = BRINKS_SPECS.vaultRoofY - BRINKS_SPECS.rockerY;
  const midY = 0.5 * (BRINKS_SPECS.vaultRoofY + BRINKS_SPECS.rockerY);

  // Solid Rear Armored Vault Face
  const rearWall = new THREE.Mesh(
    new THREE.BoxGeometry(BRINKS_SPECS.vaultHalfWidth * 2 - 0.02, hVault, 0.12),
    mats.brinksSilverArmor,
  );
  rearWall.position.set(0, midY, zR + 0.06);
  rearWall.castShadow = true;
  rearGroup.add(rearWall);

  // Upper horizontal rounded aluminum rear roof header rail
  const rearTopRail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, BRINKS_SPECS.vaultHalfWidth * 2 - 0.02, 12),
    mats.chromeTrim,
  );
  rearTopRail.rotation.z = Math.PI * 0.5;
  rearTopRail.position.set(0, BRINKS_SPECS.vaultRoofY - 0.015, zR + 0.012);
  rearGroup.add(rearTopRail);

  // Twin Armored Rear Vault Door Perimeter Gasket + Center Rubber Seal
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.022, hVault - 0.24, 0.022), mats.interiorDark);
  seam.position.set(0, midY, zR - 0.008);
  rearGroup.add(seam);

  // Rear High-Mount Backup Camera Pod centered below the 3 red DOT clearance lights!
  const camPod = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.075), mats.satinBlackTrim);
  camPod.position.set(0, BRINKS_SPECS.vaultRoofY - 0.16, zR - 0.030);
  rearGroup.add(camPod);

  for (const side of [-1, 1] as const) {
    // Outboard stainless vertical cam-lock rods + brackets + cam handles (100% clear of center BRINK'S text!)
    const camRod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, hVault - 0.36, 12), mats.chromeTrim);
    camRod.position.set(side * 0.84, midY, zR - 0.028);
    rearGroup.add(camRod);

    for (const by of [0.76, 1.50, 2.24]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.036, 0.038), mats.satinBlackTrim);
      bracket.position.set(side * 0.84, by, zR - 0.018);
      rearGroup.add(bracket);
    }

    const camHandle = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.034, 0.034), mats.chromeTrim);
    camHandle.position.set(side * 0.76, 1.18, zR - 0.042);
    rearGroup.add(camHandle);

    for (const hy of [0.80, 1.50, 2.20]) {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 10), mats.chromeTrim);
      hinge.position.set(side * 0.99, hy, zR - 0.022);
      rearGroup.add(hinge);
    }

    // Recessed Commercial Vertical Triple-Pod LED Taillight Cluster inside Beveled Steel Guard Frame!
    const lx = side * 0.98;
    const ly = 0.94;
    const stackBox = new THREE.Mesh(createRoundedPanelGeo(0.155, 0.44, 0.022, 0.044, 0.008), mats.satinBlackTrim);
    stackBox.position.set(lx, ly, zR - 0.022);
    taillightsGroup.add(stackBox);

    const brakePod = new THREE.Mesh(createRoundedPanelGeo(0.10, 0.11, 0.018, 0.016, 0.004), mats.taillightLed);
    brakePod.position.set(lx, ly + 0.125, zR - 0.046);
    taillightsGroup.add(brakePod);

    const turnPod = new THREE.Mesh(createRoundedPanelGeo(0.10, 0.11, 0.018, 0.016, 0.004), mats.amberMarker);
    turnPod.position.set(lx, ly, zR - 0.046);
    taillightsGroup.add(turnPod);

    const revPod = new THREE.Mesh(createRoundedPanelGeo(0.10, 0.095, 0.018, 0.016, 0.004), mats.headlightLed);
    revPod.position.set(lx, ly - 0.125, zR - 0.046);
    taillightsGroup.add(revPod);

    glowAnchors.push([lx, ly + 0.10, zR - 0.14]);
    haloPositions.push([lx, ly + 0.10, zR - 0.055]);
  }

  // 3 Red Commercial DOT Rear Roof Clearance Lights in dark housings
  for (const rx of [-0.22, 0.0, 0.22]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.044, 0.036), mats.satinBlackTrim);
    h.position.set(rx, BRINKS_SPECS.vaultRoofY - 0.075, zR - 0.016);
    taillightsGroup.add(h);
    const dotRed = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.028, 0.016), mats.taillightLed);
    dotRed.position.set(rx, BRINKS_SPECS.vaultRoofY - 0.075, zR - 0.036);
    taillightsGroup.add(dotRed);
  }

  // Red/White DOT Reflective Conspicuity Safety Tape across the lower rear sill!
  const rearDotTape = buildDotConspicuityStrip(BRINKS_SPECS.vaultHalfWidth * 1.88, 'rear', mats);
  rearDotTape.position.set(0, 0.70, zR - 0.014);
  rearGroup.add(rearDotTape);

  // Heavy Beveled Steel Rear Dock-Step Bumper + Diamond-Plate Top Step + Black Rubber Dock Pads!
  const rearBumper = new THREE.Mesh(
    createRoundedPanelGeo(BRINKS_SPECS.vaultHalfWidth * 2 + 0.02, 0.20, 0.028, 0.22, 0.016),
    mats.chromeTrim,
  );
  rearBumper.position.set(0, 0.56, zR - 0.11);
  rearBumper.castShadow = true;
  rearGroup.add(rearBumper);

  const stepPad = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.018, 0.18), mats.hardtopMatteBlack);
  stepPad.position.set(0, 0.675, zR - 0.11);
  rearGroup.add(stepPad);

  for (const side of [-1, 1] as const) {
    const dockPad = new THREE.Mesh(createRoundedPanelGeo(0.11, 0.22, 0.016, 0.075, 0.008), mats.hardtopMatteBlack);
    dockPad.position.set(side * (BRINKS_SPECS.vaultHalfWidth - 0.08), 0.56, zR - 0.24);
    rearGroup.add(dockPad);
  }

  // Bold Rear "BRINK'S · CAUTION FREQUENT STOPS" Vault Graphic
  const rearDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56, 0.78),
    createPoliceDecalMaterial(mats.heavyTruckTextures.brinksRearVault),
  );
  rearDecal.rotation.y = Math.PI;
  rearDecal.position.set(0, 1.78, zR - 0.016);
  rearDecal.renderOrder = 2;
  rearGroup.add(rearDecal);

  // Recessed Commercial License Plate Bezel + "BRK 408" Plate
  const plateBezel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.20, 0.018), mats.satinBlackTrim);
  plateBezel.position.set(0, 0.90, zR - 0.014);
  rearGroup.add(plateBezel);

  const plateMat = new THREE.MeshStandardMaterial({
    map: mats.heavyTruckTextures.brinksPlate,
    roughness: 0.34,
    metalness: 0.12,
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), plateMat);
  plate.rotation.y = Math.PI;
  plate.position.set(0, 0.90, zR - 0.025);
  rearGroup.add(plate);

  return { rearGroup, taillightsGroup, glowAnchors, haloPositions };
}

/**
 * Builds the complete 8-Part Apex Brink's Armored Cash-in-Transit Bank Truck Assembly.
 */
export function buildBrinksTruckVehicle(mats: CarMaterials): BuiltVehicleAssembly {
  const root = new THREE.Group();
  root.name = 'Apex_Brinks_Armored_Truck_8Parts';

  const bodyMain = new THREE.Group();
  bodyMain.name = 'Car_Body_Main';

  for (const side of [-1, 1] as const) {
    bodyMain.add(buildBrinksSideWalls(side, mats));
  }

  const front = buildBrinksFront(mats);
  bodyMain.add(front.frontGroup);

  const cab = buildBrinksCabAndVaultRoof(mats);
  bodyMain.add(cab.cabGroup);
  front.headlightsGroup.add(cab.dotFrontLights);

  const rear = buildBrinksRear(mats);
  bodyMain.add(rear.rearGroup);

  // Heavy-Duty 10-Lug Polished Commercial Alcoa Armored Truck Wheels!
  bodyMain.add(buildAllWheels(mats, BRINKS_WHEEL_SPECS, mats.brakeCaliper, 'heavyCommercial'));

  const hoodAssembly = buildBrinksHood(mats);

  const doorsMap = {} as Record<DoorId, THREE.Group>;
  const doorsList: THREE.Group[] = [];
  for (const spec of BRINKS_DOOR_SPECS) {
    const door = buildBrinksDoor(spec, mats);
    doorsMap[spec.id] = door;
    doorsList.push(door);
  }

  root.add(bodyMain);
  root.add(hoodAssembly);
  root.add(front.headlightsGroup);
  root.add(rear.taillightsGroup);
  for (const door of doorsList) {
    root.add(door);
  }

  return {
    id: 'brinksTruck',
    meta: VEHICLE_CATALOG.brinksTruck,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly: front.headlightsGroup,
    taillightsAssembly: rear.taillightsGroup,
    doorsMap,
    doorsList,
    doorSpecs: BRINKS_DOOR_SPECS,
    hoodHinge: BRINKS_HOOD_HINGE,
    hoodMaxOpenRad: -0.60,
    headlightBeamAnchors: front.beamAnchors,
    headlightHaloPositions: front.haloPositions,
    taillightGlowAnchors: rear.glowAnchors,
    taillightHaloPositions: rear.haloPositions,
    taillightHaloSize: [0.46, 0.56],
  };
}
