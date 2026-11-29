import * as THREE from 'three';
import { DoorId, DoorSpec } from './carDimensions';
import { CarMaterials } from './materials';
import { createPoliceDecalMaterial } from './buildPolicePursuitKit';
import { buildAllWheels } from './buildWheels';
import {
  SWAT_DOOR_SPECS,
  SWAT_SPECS,
  SWAT_WHEEL_SPECS,
  evalHeavySideDecalZ,
  evalSwatHalfWidthAtY,
} from './heavyTruckSpecs';
import { buildLoftedPatch, buildTrimTube } from './surfaceLoft';
import { BuiltVehicleAssembly, VEHICLE_CATALOG } from './vehicleTypes';

const SWAT_HOOD_HINGE: [number, number, number] = [0, SWAT_SPECS.hoodRearY, SWAT_SPECS.hoodRearZ];
const SWAT_NOSE_Z = SWAT_SPECS.zFront - 0.03;

/**
 * Evaluates trapezoidal-arched tactical wheel well clearance height at z.
 */
function evalSwatArchBottomY(z: number, axleZ: number): number {
  const dz = Math.abs(z - axleZ);
  const r = SWAT_SPECS.archRadius;
  const wheelY = SWAT_SPECS.wheelRadius;
  if (dz >= r) return SWAT_SPECS.rockerY;
  const flatTopHalf = r * 0.52;
  const maxY = wheelY + r * 0.94;
  if (dz <= flatTopHalf) return maxY;
  const t = (dz - flatTopHalf) / (r - flatTopHalf);
  return maxY + (SWAT_SPECS.rockerY - maxY) * t;
}

/**
 * Shared sculpted Lenco BearCat armored hood/nose surface so hood, fenders, and armored grille prow stitch flush!
 */
function evalSwatHoodY(sU: number, tZ: number): number {
  const absU = Math.min(1, Math.abs(sU));
  const baseY = SWAT_SPECS.hoodRearY + (SWAT_SPECS.hoodFrontY - SWAT_SPECS.hoodRearY) * tZ;
  const centerPowerDome = 0.052 * (1 - absU * absU);
  const shoulderChamfer = -0.028 * Math.pow(Math.max(0, (absU - 0.80) / 0.20), 2.0);
  return baseY + centerPowerDome + shoulderChamfer;
}

/**
 * Helper: Creates a beveled rounded-rectangle ExtrudeGeometry centered on XY.
 */
function createBeveledSteelGeo(
  width: number,
  height: number,
  radius: number,
  depth: number,
  bevel = 0.012,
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
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.center();
  return geo;
}

/**
 * Helper: Creates a swept heavy-steel angled BearCat tactical breaching bumper in plan view (XZ).
 */
function createSweptTacticalBumperGeo(
  halfW: number,
  height: number,
  centerDepth: number,
  wingSweepZ: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const zBack = -centerDepth * 0.5;
  const zFront = centerDepth * 0.5;
  const xBreak = halfW * 0.58;

  shape.moveTo(-halfW, zBack - wingSweepZ);
  shape.lineTo(-xBreak, zFront);
  shape.lineTo(xBreak, zFront);
  shape.lineTo(halfW, zBack - wingSweepZ);
  shape.lineTo(halfW - 0.09, zBack - wingSweepZ - 0.06);
  shape.lineTo(xBreak - 0.06, zBack);
  shape.lineTo(-xBreak + 0.06, zBack);
  shape.lineTo(-halfW + 0.09, zBack - wingSweepZ - 0.06);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  // Rotate +PI/2 around X so shape +Y -> +Z (forward) and outer wings sweep rearward (-Z)
  geo.rotateX(Math.PI * 0.5);
  geo.center();
  return geo;
}

/**
 * Builds a flat-faceted ballistic armor side decal patch strictly conformal to the vertical SWAT flank.
 */
function buildSwatSideDecal(
  zFront: number,
  zRear: number,
  yBot: number,
  yTop: number,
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
      const x = evalSwatHalfWidthAtY(y) + 0.006;
      return [side * x - hx, y - hy, z - hz];
    },
    { flipWinding: false, uvScale: [1, 1] },
  );
  const mesh = new THREE.Mesh(geo, createPoliceDecalMaterial(map));
  mesh.renderOrder = 2;
  return mesh;
}

/**
 * Builds one bolted circular tactical ballistic gun-port firing hatch with hex bolts.
 */
function buildGunPort(side: 1 | -1, mats: CarMaterials): THREE.Group {
  const g = new THREE.Group();
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.026, 18), mats.satinBlackTrim);
  collar.rotation.z = Math.PI * 0.5;
  g.add(collar);

  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.032, 14), mats.glossBlackPanel);
  plug.rotation.z = Math.PI * 0.5;
  plug.position.x = side * 0.005;
  g.add(plug);

  const boltGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.012, 6);
  boltGeo.rotateZ(Math.PI * 0.5);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = new THREE.Mesh(boltGeo, mats.chromeTrim);
    b.position.set(side * 0.014, Math.cos(a) * 0.056, Math.sin(a) * 0.056);
    g.add(b);
  }
  return g;
}

/**
 * Builds a bolted ballistic viewport frame with corner steel bolts & glossy dark ballistic glass.
 */
function buildBoltedBallisticWindow(
  width: number,
  height: number,
  mats: CarMaterials,
  planeAxis: 'X' | 'Z',
  outDir: 1 | -1,
): THREE.Group {
  const g = new THREE.Group();
  const frameGeo = createBeveledSteelGeo(width + 0.075, height + 0.070, 0.020, 0.034, 0.008);
  const glassGeo = createBeveledSteelGeo(width, height, 0.012, 0.016, 0.004);

  if (planeAxis === 'X') {
    frameGeo.rotateY(Math.PI * 0.5);
    glassGeo.rotateY(Math.PI * 0.5);
  }

  const frame = new THREE.Mesh(frameGeo, mats.satinBlackTrim);
  g.add(frame);

  const glass = new THREE.Mesh(glassGeo, mats.ballisticGlass);
  if (planeAxis === 'X') glass.position.x = outDir * 0.018;
  else glass.position.z = outDir * 0.018;
  g.add(glass);

  // Subtle corner armor bolts on ballistic window bezel
  const boltGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.014, 6);
  if (planeAxis === 'X') boltGeo.rotateZ(Math.PI * 0.5);
  else boltGeo.rotateX(Math.PI * 0.5);

  const bxOff = width * 0.5 + 0.018;
  const byOff = height * 0.5 + 0.016;
  for (const sx of [-1, 1] as const) {
    for (const sy of [-1, 1] as const) {
      const bolt = new THREE.Mesh(boltGeo, mats.chromeTrim);
      if (planeAxis === 'X') {
        bolt.position.set(outDir * 0.022, sy * byOff, sx * bxOff);
      } else {
        bolt.position.set(sx * bxOff, sy * byOff, outDir * 0.022);
      }
      g.add(bolt);
    }
  }
  return g;
}

/**
 * Builds one armored ballistic side flank panel (front fender OR rear troop hull) with crisp
 * trapezoidal BearCat wheel-arch cutout, bolted steel armor fender flare, and airtight inner wheelhouse.
 */
function buildSwatSideFlank(
  zStart: number,
  zEnd: number,
  axleZ: number,
  isFront: boolean,
  side: 1 | -1,
  mats: CarMaterials,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `SWAT_${isFront ? 'Front_Fender' : 'Rear_Armor_Hull'}_${side === 1 ? 'Left' : 'Right'}`;
  const armor = mats.swatTacticalBlack;

  const yTopForZ = (z: number) => {
    if (isFront) {
      const t = Math.max(0, Math.min(1, (z - SWAT_SPECS.hoodRearZ) / (SWAT_NOSE_Z - SWAT_SPECS.hoodRearZ)));
      return evalSwatHoodY(1.0, t);
    }
    return SWAT_SPECS.shoulderY;
  };

  const lowerGeo = buildLoftedPatch(
    44,
    12,
    (u, v) => {
      const z = zStart + (zEnd - zStart) * u;
      const yBot = evalSwatArchBottomY(z, axleZ);
      const yTop = yTopForZ(z);
      const y = yBot + (yTop - yBot) * v;
      const noseTaper = isFront && z > SWAT_SPECS.hoodRearZ
        ? 0.068 * Math.min(1, (z - SWAT_SPECS.hoodRearZ) / (SWAT_NOSE_Z - SWAT_SPECS.hoodRearZ))
        : 0;
      const shoulderRoll = isFront ? 0.018 * Math.pow(Math.max(0, (v - 0.80) / 0.20), 2.0) : 0;
      return [side * (SWAT_SPECS.halfWidth - noseTaper - shoulderRoll), y, z];
    },
    { flipWinding: side === 1, uvScale: [2.0, 1.0] },
  );
  const lowerMesh = new THREE.Mesh(lowerGeo, armor);
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  group.add(lowerMesh);

  // Subtle welded ballistic shoulder trim strip along rear hull crease
  if (!isFront) {
    const upperGeo = buildLoftedPatch(
      28,
      6,
      (u, v) => {
        const z = zStart + (zEnd - zStart) * u;
        const y = SWAT_SPECS.shoulderY + (SWAT_SPECS.roofY - SWAT_SPECS.shoulderY) * v;
        const x = evalSwatHalfWidthAtY(y);
        return [side * x, y, z];
      },
      { flipWinding: side === 1, uvScale: [1.8, 0.6] },
    );
    const upperMesh = new THREE.Mesh(upperGeo, armor);
    upperMesh.castShadow = true;
    upperMesh.receiveShadow = true;
    group.add(upperMesh);

    // Armored recessed rectangular bolted ballistic vision window on rear troop flank!
    const winZ = -1.70;
    const winY = 2.00;
    const winX = evalSwatHalfWidthAtY(winY);
    const winTilt = side * 0.21;

    const rearWin = buildBoltedBallisticWindow(0.62, 0.22, mats, 'X', side);
    rearWin.position.set(side * (winX + 0.008), winY, winZ);
    rearWin.rotation.z = winTilt;
    group.add(rearWin);

    // Two bolted firing ports positioned cleanly ABOVE the flank banner (y = 1.60, zero overlap!)
    for (const gpZ of [-1.26, -2.26]) {
      const port = buildGunPort(side, mats);
      port.position.set(side * (SWAT_SPECS.halfWidth + 0.008), 1.61, gpZ);
      group.add(port);
    }

    // Bold Detroit Police Special Response Team flank decal cleanly BELOW gun ports & ABOVE wheel arch!
    const flankDecal = buildSwatSideDecal(
      -0.92,
      -2.76,
      1.05,
      1.51,
      side,
      mats.heavyTruckTextures.swatSideFlank,
    );
    flankDecal.name = `SWAT_Flank_Decal_${side === 1 ? 'L' : 'R'}`;
    group.add(flankDecal);

    // Tactical red side clearance marker near rear corner
    const rearMarker = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.036, 0.085), mats.redMarker);
    rearMarker.position.set(side * (SWAT_SPECS.halfWidth + 0.008), 0.72, -2.76);
    group.add(rearMarker);
  } else {
    // Front fender amber LED tactical side repeater + steel cowl air intake vent
    const frontMarker = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.038, 0.095), mats.amberMarker);
    frontMarker.position.set(side * (SWAT_SPECS.halfWidth - 0.012), 0.94, 1.30);
    group.add(frontMarker);
  }

  // Heavy angular trapezoidal matte-black bolted ballistic steel fender flare outlining the wheel arch!
  const r = SWAT_SPECS.archRadius;
  const maxY = SWAT_SPECS.wheelRadius + r * 0.94;
  const flatHalf = r * 0.52;
  const flarePts = [
    new THREE.Vector3(side * (SWAT_SPECS.halfWidth + 0.030), SWAT_SPECS.rockerY + 0.02, axleZ - r - 0.02),
    new THREE.Vector3(side * (SWAT_SPECS.halfWidth + 0.048), maxY + 0.028, axleZ - flatHalf - 0.03),
    new THREE.Vector3(side * (SWAT_SPECS.halfWidth + 0.048), maxY + 0.028, axleZ + flatHalf + 0.03),
    new THREE.Vector3(side * (SWAT_SPECS.halfWidth + 0.030), SWAT_SPECS.rockerY + 0.02, axleZ + r + 0.02),
  ];
  const flare = new THREE.Mesh(buildTrimTube(flarePts, 0.040, 32, 10, false), mats.hardtopMatteBlack);
  flare.castShadow = true;
  group.add(flare);

  // Airtight inner wheelhouse tub strictly INSET inside the hull!
  const archWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.64, r * 2.02), mats.interiorDark);
  archWall.position.set(side * 0.60, SWAT_SPECS.wheelRadius + 0.30, axleZ);
  group.add(archWall);

  const archRoof = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, r * 1.98), mats.interiorDark);
  archRoof.position.set(side * 0.80, maxY - 0.01, axleZ);
  group.add(archRoof);

  for (const dir of [-1, 1] as const) {
    const splash = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.05), mats.interiorDark);
    splash.position.set(side * 0.80, SWAT_SPECS.wheelRadius + 0.22, axleZ + dir * (r - 0.01));
    group.add(splash);
  }

  return group;
}

/**
 * Builds one separate heavy armored hinged SWAT door (Front Cab Door OR Rear Squad Troop Door).
 */
function buildSwatDoor(spec: DoorSpec, mats: CarMaterials): THREE.Group {
  const doorGroup = new THREE.Group();
  doorGroup.name = spec.nodeName;
  doorGroup.position.set(spec.hingeX, spec.hingeY, spec.hingeZ);

  const { side, zFront, zRear, hingeX, hingeY, hingeZ, isFront } = spec;
  const armor = mats.swatTacticalBlack;
  const doorLen = zFront - zRear;
  const zMidLocal = 0.5 * (zFront + zRear) - hingeZ;

  // 1. Thick Lower Ballistic Steel Armor Slab (rockerY -> shoulderY)
  const lowerH = SWAT_SPECS.shoulderY - SWAT_SPECS.rockerY;
  const lowerMidY = 0.5 * (SWAT_SPECS.rockerY + SWAT_SPECS.shoulderY) - hingeY;
  const lowerSlab = new THREE.Mesh(new THREE.BoxGeometry(0.088, lowerH, doorLen - 0.012), armor);
  lowerSlab.position.set(-side * 0.044, lowerMidY, zMidLocal);
  lowerSlab.castShadow = true;
  lowerSlab.receiveShadow = true;
  doorGroup.add(lowerSlab);

  // 2. Upper Beveled Armored Window Surround Frame (shoulderY -> roofY - 0.04)
  const upperGeo = buildLoftedPatch(
    8,
    4,
    (u, v) => {
      const z = zRear + 0.008 + (doorLen - 0.016) * u;
      const y = SWAT_SPECS.shoulderY + (SWAT_SPECS.roofY - 0.045 - SWAT_SPECS.shoulderY) * v;
      const x = evalSwatHalfWidthAtY(y);
      return [side * x - hingeX, y - hingeY, z - hingeZ];
    },
    { flipWinding: side === 1 },
  );
  doorGroup.add(new THREE.Mesh(upperGeo, armor));

  const upperInnerGeo = buildLoftedPatch(
    8,
    4,
    (u, v) => {
      const z = zRear + 0.014 + (doorLen - 0.028) * u;
      const y = SWAT_SPECS.shoulderY + (SWAT_SPECS.roofY - 0.055 - SWAT_SPECS.shoulderY) * v;
      const x = evalSwatHalfWidthAtY(y) - 0.072;
      return [side * x - hingeX, y - hingeY, z - hingeZ];
    },
    { flipWinding: side === -1 },
  );
  doorGroup.add(new THREE.Mesh(upperInnerGeo, mats.interiorDark));

  // Authentic slimmed-down heavy bolted ballistic glass viewport inside upper door (glossy dark ballistic glass!)
  const winY = 2.00;
  const winX = evalSwatHalfWidthAtY(winY);
  const winW = isFront ? doorLen * 0.66 : doorLen * 0.58;
  const winH = isFront ? 0.30 : 0.25;
  const winTilt = side * 0.21;

  const doorWin = buildBoltedBallisticWindow(winW, winH, mats, 'X', side);
  doorWin.position.set(side * (winX + 0.006) - hingeX, winY - hingeY, zMidLocal);
  doorWin.rotation.z = winTilt;
  doorGroup.add(doorWin);

  // Heavy exterior welded hinge barrels along leading edge + heavy tactical paddle latch & gun port!
  for (const hy of [0.74, 1.38]) {
    const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 10), mats.satinBlackTrim);
    hingePin.position.set(side * 0.012, hy - hingeY, -0.028);
    doorGroup.add(hingePin);
  }

  const latchZ = zRear + 0.14 - hingeZ;
  const handle = new THREE.Mesh(createBeveledSteelGeo(0.16, 0.055, 0.012, 0.028, 0.005), mats.satinBlackTrim);
  handle.rotation.y = Math.PI * 0.5;
  handle.position.set(side * 0.018, 1.44 - hingeY, latchZ);
  doorGroup.add(handle);

  // Circular bolted gun-port positioned cleanly ABOVE the SWAT door stripe (y = 1.60)
  if (!isFront) {
    const port = buildGunPort(side, mats);
    port.position.set(side * 0.008, 1.61 - hingeY, zMidLocal + 0.06);
    doorGroup.add(port);
  }

  // Heavy Dual-Arm West-Coast Tactical Side Mirror with convex spotter pod on Front Doors
  if (isFront) {
    const mGroup = new THREE.Group();
    mGroup.position.set(side * 0.01, 1.62 - hingeY, -0.14);
    for (const armY of [0.06, 0.34]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 10), mats.satinBlackTrim);
      arm.rotation.z = Math.PI * 0.5;
      arm.position.set(side * 0.11, armY, 0);
      mGroup.add(arm);
    }
    const housing = new THREE.Mesh(createBeveledSteelGeo(0.14, 0.32, 0.024, 0.036, 0.008), mats.satinBlackTrim);
    housing.rotation.y = Math.PI * 0.5;
    housing.position.set(side * 0.22, 0.20, -0.02);
    housing.castShadow = true;
    mGroup.add(housing);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.28), mats.ballisticGlass);
    glass.rotation.y = Math.PI;
    glass.position.set(side * 0.22, 0.20, -0.048);
    mGroup.add(glass);

    doorGroup.add(mGroup);
  }

  const tex = isFront
    ? side === 1
      ? mats.heavyTruckTextures.swatFrontDoorLeft
      : mats.heavyTruckTextures.swatFrontDoorRight
    : side === 1
      ? mats.heavyTruckTextures.swatRearDoorLeft
      : mats.heavyTruckTextures.swatRearDoorRight;
  const decal = buildSwatSideDecal(
    zFront - 0.04,
    zRear + 0.04,
    0.72,
    1.46,
    side,
    tex,
    [hingeX, hingeY, hingeZ],
  );
  doorGroup.add(decal);

  return doorGroup;
}

/**
 * SEPARATE PART: Sculpted Armored SWAT Diesel Hood (`Hood_Engine_Roof`)
 */
function buildSwatHood(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Hood_Engine_Roof';
  group.position.set(...SWAT_HOOD_HINGE);

  const local = new THREE.Group();
  local.position.set(-SWAT_HOOD_HINGE[0], -SWAT_HOOD_HINGE[1], -SWAT_HOOD_HINGE[2]);
  group.add(local);

  const { hoodRearZ, halfWidth } = SWAT_SPECS;

  const hoodGeo = buildLoftedPatch(
    28,
    16,
    (u, v) => {
      const sU = u * 2 - 1;
      const z = hoodRearZ + (SWAT_NOSE_Z - hoodRearZ) * v;
      const noseTaper = 0.068 * v;
      const x = sU * (halfWidth - noseTaper);
      const y = evalSwatHoodY(sU, v);
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [2.0, 1.4] },
  );
  const hoodMesh = new THREE.Mesh(hoodGeo, mats.swatTacticalBlack);
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  local.add(hoodMesh);

  local.add(new THREE.Mesh(hoodGeo.clone().translate(0, -0.025, 0), mats.interiorDark));

  // Heavy bolted armor diesel cooling louvers on hood flanks
  for (const side of [-1, 1] as const) {
    for (let k = 0; k < 5; k++) {
      const z = hoodRearZ + 0.28 + k * 0.13;
      const t = (z - hoodRearZ) / (SWAT_NOSE_Z - hoodRearZ);
      const louver = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.055), mats.satinBlackTrim);
      louver.position.set(side * 0.62, evalSwatHoodY(0.56, t) + 0.010, z);
      louver.rotation.x = 0.14;
      local.add(louver);
    }
  }

  // Non-mirrored Front-Readable "SWAT" + DPD Shield Crest Hood Decal (lifts with hood!)
  const decalGeo = buildLoftedPatch(
    14,
    10,
    (u, v) => {
      const sU = (2 * u - 1) * 0.56;
      const z = SWAT_NOSE_Z - 0.14 - v * 0.96;
      const t = (z - hoodRearZ) / (SWAT_NOSE_Z - hoodRearZ);
      const x = sU * (halfWidth - 0.068 * t);
      const y = evalSwatHoodY(sU, t) + 0.008;
      return [x, y, z];
    },
    { flipWinding: false, uvScale: [1, 1] },
  );
  const decal = new THREE.Mesh(decalGeo, createPoliceDecalMaterial(mats.heavyTruckTextures.swatHood));
  decal.renderOrder = 2;
  local.add(decal);

  return group;
}

/**
 * Builds the Menacing Lenco BearCat Armored Front Nose, Recessed Louvered Ballistic Grille,
 * Swept Angled Tactical Breaching Bumper + Winch Fairlead + Tapered Battering Ram,
 * Multi-Element Optical LED Headlights, and Flush Red/Blue Grille Strobes!
 */
function buildSwatFront(mats: CarMaterials): {
  frontGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  beamAnchors: { position: [number, number, number]; target: [number, number, number] }[];
  haloPositions: [number, number, number][];
} {
  const frontGroup = new THREE.Group();
  frontGroup.name = 'SWAT_Armored_Front_Nose';

  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';
  const beamAnchors: { position: [number, number, number]; target: [number, number, number] }[] = [];
  const haloPositions: [number, number, number][] = [];

  const noseZ = SWAT_NOSE_Z;
  const noseHalfW = SWAT_SPECS.halfWidth - 0.068;

  // 1. Seamless Faceted Ballistic Front Armor Faceplate matching evalSwatHoodY(sU, 1.0) flush!
  const faceGeo = buildLoftedPatch(
    24,
    8,
    (u, v) => {
      const sU = u * 2 - 1;
      const yTop = evalSwatHoodY(sU, 1.0);
      const y = SWAT_SPECS.rockerY + (yTop - SWAT_SPECS.rockerY) * v;
      return [sU * noseHalfW, y, noseZ];
    },
    { flipWinding: false, uvScale: [1.8, 1.0] },
  );
  const faceMesh = new THREE.Mesh(faceGeo, mats.swatTacticalBlack);
  faceMesh.castShadow = true;
  frontGroup.add(faceMesh);

  const faceCore = new THREE.Mesh(new THREE.BoxGeometry(noseHalfW * 1.94, 0.86, 0.14), mats.interiorDark);
  faceCore.position.set(0, 0.90, noseZ - 0.08);
  frontGroup.add(faceCore);

  // Recessed Armored Louvered Ballistic Radiator Grille + Honeycomb Mesh Core
  const grilleFrame = new THREE.Mesh(createBeveledSteelGeo(1.14, 0.56, 0.032, 0.048, 0.012), mats.satinBlackTrim);
  grilleFrame.position.set(0, 1.05, noseZ + 0.008);
  frontGroup.add(grilleFrame);

  const grilleCore = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.46, 0.030), mats.honeycombGrille);
  grilleCore.position.set(0, 1.05, noseZ + 0.022);
  frontGroup.add(grilleCore);

  for (let i = 0; i < 5; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.00, 0.030, 0.032), mats.swatTacticalBlack);
    slat.position.set(0, 0.89 + i * 0.080, noseZ + 0.040);
    slat.rotation.x = 0.20;
    frontGroup.add(slat);
  }

  // Twin Flush Red/Blue Tactical Whelen Grille Strobes in black housings
  for (const side of [-1, 1] as const) {
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.056, 0.032), mats.satinBlackTrim);
    bezel.position.set(side * 0.22, 1.24, noseZ + 0.045);
    headlightsGroup.add(bezel);
    const strobe = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.036, 0.016),
      side === 1 ? mats.policeBlueLed : mats.policeRedLed,
    );
    strobe.position.set(side * 0.22, 1.24, noseZ + 0.062);
    headlightsGroup.add(strobe);
  }

  // 2. Swept Angled Heavy-Steel Tactical Breaching Bumper + Flush Winch Fairlead, Red Shackles, Fog Pods & Brush Cage!
  const bumperGeo = createSweptTacticalBumperGeo(noseHalfW + 0.09, 0.27, 0.22, 0.16);
  bumperGeo.computeBoundingBox();
  const bumperZ = noseZ + 0.12;
  const bFrontZ = bumperZ + bumperGeo.boundingBox!.max.z;

  const bumper = new THREE.Mesh(bumperGeo, mats.hardtopMatteBlack);
  bumper.position.set(0, 0.62, bumperZ);
  bumper.castShadow = true;
  frontGroup.add(bumper);

  // Heavy angled steel front skid plate
  const skid = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 0.34), mats.satinBlackTrim);
  skid.position.set(0, 0.42, noseZ + 0.04);
  skid.rotation.x = -0.34;
  frontGroup.add(skid);

  // Recessed steel roller winch fairlead mounted cleanly above breaching ram on bFrontZ
  const fairlead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.075, 0.036), mats.chromeTrim);
  fairlead.position.set(0, 0.70, bFrontZ + 0.008);
  frontGroup.add(fairlead);
  const fairleadSlot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, 0.042), mats.interiorDark);
  fairleadSlot.position.set(0, 0.70, bFrontZ + 0.012);
  frontGroup.add(fairleadSlot);

  for (const side of [-1, 1] as const) {
    // Welded steel clevis tabs + twin forged red recovery D-ring shackles proudly visible on bFrontZ!
    const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.095, 0.062), mats.satinBlackTrim);
    clevis.position.set(side * 0.54, 0.62, bFrontZ + 0.022);
    frontGroup.add(clevis);

    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.018, 10, 18), mats.rubiconRedTowHook);
    shackle.position.set(side * 0.54, 0.60, bFrontZ + 0.056);
    frontGroup.add(shackle);

    // Recessed round tactical LED fog lamp set cleanly on bumper front wing!
    const fogCup = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.054, 0.026, 16), mats.satinBlackTrim);
    fogCup.rotation.x = Math.PI * 0.5;
    fogCup.position.set(side * 0.78, 0.62, bFrontZ - 0.032);
    headlightsGroup.add(fogCup);
    const fogLed = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.016, 16), mats.headlightLed);
    fogLed.rotation.x = Math.PI * 0.5;
    fogLed.position.set(side * 0.78, 0.62, bFrontZ - 0.020);
    headlightsGroup.add(fogLed);

    // Heavy Setina-style vertical steel brush uprights + headlight cage loops
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.60, 0.12), mats.satinBlackTrim);
    upright.position.set(side * 0.44, 1.00, noseZ + 0.18);
    upright.castShadow = true;
    frontGroup.add(upright);

    const wingPts = [
      new THREE.Vector3(side * 0.44, 1.21, noseZ + 0.20),
      new THREE.Vector3(side * 1.02, 1.21, noseZ + 0.17),
      new THREE.Vector3(side * 1.06, 0.90, noseZ + 0.15),
      new THREE.Vector3(side * 0.44, 0.84, noseZ + 0.20),
    ];
    frontGroup.add(new THREE.Mesh(buildTrimTube(wingPts, 0.022, 24, 8, false), mats.satinBlackTrim));
  }

  for (const barY of [0.85, 1.21]) {
    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.88, 14), mats.satinBlackTrim);
    crossBar.rotation.z = Math.PI * 0.5;
    crossBar.position.set(0, barY, noseZ + 0.22);
    frontGroup.add(crossBar);
  }

  // Tapered Gusseted Steel Hydraulic Tactical Breaching Battering Ram Boom!
  const ramMount = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.12), mats.satinBlackTrim);
  ramMount.position.set(0, 0.56, bFrontZ + 0.02);
  frontGroup.add(ramMount);
  const ramShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.052, 0.34, 14), mats.satinBlackTrim);
  ramShaft.rotation.x = Math.PI * 0.5;
  ramShaft.position.set(0, 0.56, bFrontZ + 0.18);
  frontGroup.add(ramShaft);
  const ramHead = new THREE.Mesh(createBeveledSteelGeo(0.24, 0.16, 0.024, 0.075, 0.012), mats.hardtopMatteBlack);
  ramHead.position.set(0, 0.56, bFrontZ + 0.35);
  ramHead.castShadow = true;
  frontGroup.add(ramHead);

  // 3. SEPARATE PART: Multi-Element Tactical Projector LED Headlights + DRL Halos + Amber Turn Bars!
  for (const side of [-1, 1] as const) {
    const lx = side * 0.82;
    const ly = 1.05;
    const housing = new THREE.Mesh(createBeveledSteelGeo(0.32, 0.19, 0.028, 0.048, 0.008), mats.satinBlackTrim);
    housing.position.set(lx, ly, noseZ + 0.010);
    headlightsGroup.add(housing);

    const bowl = new THREE.Mesh(createBeveledSteelGeo(0.27, 0.145, 0.022, 0.024, 0.004), mats.interiorDark);
    bowl.position.set(lx, ly, noseZ + 0.026);
    headlightsGroup.add(bowl);

    // Dual circular tactical LED projector lenses with bright DRL halo ring
    for (const dx of [-0.058, 0.058]) {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.007, 10, 18), mats.headlightLed);
      halo.position.set(lx + dx, ly, noseZ + 0.040);
      headlightsGroup.add(halo);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.014, 16), mats.headlightLed);
      lens.rotation.x = Math.PI * 0.5;
      lens.position.set(lx + dx, ly, noseZ + 0.038);
      headlightsGroup.add(lens);
    }

    const outerLens = new THREE.Mesh(createBeveledSteelGeo(0.28, 0.155, 0.024, 0.008, 0.003), mats.clearHeadlampGlass);
    outerLens.position.set(lx, ly, noseZ + 0.048);
    outerLens.renderOrder = 3;
    headlightsGroup.add(outerLens);

    // Lower amber tactical LED turn-signal bar in dark bezel
    const amberFrame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.052, 0.026), mats.satinBlackTrim);
    amberFrame.position.set(lx, ly - 0.135, noseZ + 0.018);
    headlightsGroup.add(amberFrame);
    const amber = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.034, 0.014), mats.amberMarker);
    amber.position.set(lx, ly - 0.135, noseZ + 0.032);
    headlightsGroup.add(amber);

    beamAnchors.push({
      position: [lx, ly, noseZ + 0.08],
      target: [lx * 1.1, 0.05, noseZ + 7.5],
    });
    haloPositions.push([lx, ly, noseZ + 0.07]);
  }

  return { frontGroup, headlightsGroup, beamAnchors, haloPositions };
}

/**
 * Builds the Full-Length SWAT Armored Roof, Split 2-Piece Ballistic Windshield + Wipers,
 * Flush Low-Profile Whelen Legacy Lightbar (mounted cleanly over B-pillar/cab header!),
 * Roof Gunner Turret Hatch, Troop-Bay-Only Grab Rails, Scene Floodlights & Compact Tactical Antennas!
 */
function buildSwatCabinAndRoof(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'SWAT_Armored_Cabin_And_Roof';

  const armor = mats.swatTacticalBlack;
  const roofHalfW = evalSwatHalfWidthAtY(SWAT_SPECS.roofY);

  // 1. Flat Armored Ballistic Roof Deck + Beveled Front Header Brow
  const roofLen = SWAT_SPECS.windshieldTopZ - SWAT_SPECS.zRear;
  const roofMidZ = 0.5 * (SWAT_SPECS.windshieldTopZ + SWAT_SPECS.zRear);
  const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(roofHalfW * 2, 0.075, roofLen), armor);
  roofDeck.position.set(0, SWAT_SPECS.roofY - 0.035, roofMidZ);
  roofDeck.castShadow = true;
  roofDeck.receiveShadow = true;
  group.add(roofDeck);

  // Sleek chamfered front roof brow crowning the windshield header cleanly
  const brow = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, roofHalfW * 2, 12), armor);
  brow.rotation.z = Math.PI * 0.5;
  brow.position.set(0, SWAT_SPECS.roofY - 0.035, SWAT_SPECS.windshieldTopZ);
  group.add(brow);

  // 2. Steeply Raked Split 2-Piece Armored Ballistic Windshield + Bolted Steel Frames + Dual Wipers!
  const wsPts = {
    zBot: SWAT_SPECS.hoodRearZ,
    yBot: SWAT_SPECS.hoodRearY + 0.01,
    zTop: SWAT_SPECS.windshieldTopZ,
    yTop: SWAT_SPECS.roofY,
  };
  const wsGeo = buildLoftedPatch(
    12,
    4,
    (u, v) => {
      const sU = u * 2 - 1;
      const y = wsPts.yBot + (wsPts.yTop - wsPts.yBot) * v;
      const z = wsPts.zBot + (wsPts.zTop - wsPts.zBot) * v;
      const x = sU * (evalSwatHalfWidthAtY(y) - 0.015);
      return [x, y, z];
    },
    { flipWinding: false },
  );
  group.add(new THREE.Mesh(wsGeo, armor));

  const wsSlopeAng = Math.atan2(wsPts.zBot - wsPts.zTop, wsPts.yTop - wsPts.yBot);
  const wsMidY = 0.5 * (wsPts.yBot + wsPts.yTop);
  const wsMidZ = 0.5 * (wsPts.zBot + wsPts.zTop);
  for (const side of [-1, 1] as const) {
    const wsPane = buildBoltedBallisticWindow(0.74, 0.48, mats, 'Z', 1);
    wsPane.position.set(side * 0.48, wsMidY, wsMidZ + 0.016);
    wsPane.rotation.x = -wsSlopeAng;
    group.add(wsPane);

    // Dual rugged matte-black armored windshield wipers
    const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.028, 10), mats.satinBlackTrim);
    pivot.rotation.x = Math.PI * 0.5 - wsSlopeAng;
    pivot.position.set(side * 0.14, wsPts.yBot + 0.07, wsPts.zBot - 0.02);
    group.add(pivot);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.018, 0.016), mats.satinBlackTrim);
    blade.position.set(side * 0.40, wsPts.yBot + 0.11, wsPts.zBot - 0.04);
    blade.rotation.x = -wsSlopeAng;
    blade.rotation.z = side * 0.08;
    group.add(blade);
  }

  // Forward A-pillar cheek gussets closing cleanly between windshield & front cab doors (monotone z > 0.90)
  for (const side of [-1, 1] as const) {
    const gussetGeo = buildLoftedPatch(
      6,
      8,
      (u, v) => {
        const y = SWAT_SPECS.hoodRearY + (SWAT_SPECS.roofY - SWAT_SPECS.hoodRearY) * v;
        const zFrontEdge = wsPts.zBot + (wsPts.zTop - wsPts.zBot) * v;
        const zRearEdge = 0.90;
        const z = zRearEdge + (zFrontEdge - zRearEdge) * u;
        const x = evalSwatHalfWidthAtY(y) - 0.008;
        return [side * x, y, z];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(gussetGeo, armor));

    const cowlSide = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.08, 0.34), armor);
    cowlSide.position.set(side * (SWAT_SPECS.halfWidth - 0.045), 1.02, 1.28);
    group.add(cowlSide);
  }

  // 3. Heavy-Duty Circular Armored Roof Gunner Turret Hatch (signature BearCat silhouette!)
  const turret = new THREE.Group();
  turret.name = 'SWAT_Armored_Roof_Turret';
  turret.position.set(0, SWAT_SPECS.roofY, SWAT_SPECS.turretCenterZ);

  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(SWAT_SPECS.turretRadius, SWAT_SPECS.turretRadius + 0.035, 0.13, 24),
    mats.satinBlackTrim,
  );
  ring.position.y = 0.065;
  ring.castShadow = true;
  turret.add(ring);

  const hatchLid = new THREE.Mesh(
    new THREE.CylinderGeometry(SWAT_SPECS.turretRadius - 0.025, SWAT_SPECS.turretRadius - 0.015, 0.042, 24),
    armor,
  );
  hatchLid.position.y = 0.145;
  turret.add(hatchLid);

  const hatchHandle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.026, 0.028), mats.chromeTrim);
  hatchHandle.position.set(0, 0.18, 0.22);
  turret.add(hatchHandle);
  group.add(turret);

  // 4. Low-Profile Flush-Mounted Whelen Legacy Red/White/Blue Roof LED Lightbar (cleanly centered over cab roof at z = 0.44!)
  const barGroup = new THREE.Group();
  barGroup.name = 'SWAT_Roof_Lightbar';
  const barY = SWAT_SPECS.roofY + 0.024;
  const barZ = 0.44;

  // Low-profile machined aluminum roof-gutter mounting feet (zero awkward floating gap!)
  for (const side of [-1, 1] as const) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.032, 0.20), mats.satinBlackTrim);
    foot.position.set(side * 0.64, SWAT_SPECS.roofY + 0.012, barZ);
    barGroup.add(foot);
  }
  const barBase = new THREE.Mesh(createBeveledSteelGeo(1.56, 0.22, 0.055, 0.020, 0.005), mats.satinBlackTrim);
  barBase.rotation.x = Math.PI * 0.5;
  barBase.position.set(0, barY + 0.008, barZ);
  barGroup.add(barBase);

  const barCap = new THREE.Mesh(createBeveledSteelGeo(1.48, 0.17, 0.045, 0.016, 0.004), mats.glossBlackPanel);
  barCap.rotation.x = Math.PI * 0.5;
  barCap.position.set(0, barY + 0.082, barZ);
  barGroup.add(barCap);

  // Internal chrome parabolic reflectors + crisp Red/White/Blue LED lightheads
  const ledSegs: Array<{ x: number; w: number; mat: THREE.Material }> = [
    { x: 0.53, w: 0.30, mat: mats.policeRedLed },
    { x: 0.23, w: 0.22, mat: mats.policeRedLed },
    { x: 0.0, w: 0.18, mat: mats.headlightLed },
    { x: -0.23, w: 0.22, mat: mats.policeBlueLed },
    { x: -0.53, w: 0.30, mat: mats.policeBlueLed },
  ];
  for (const s of ledSegs) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.052, 0.16), s.mat);
    seg.position.set(s.x, barY + 0.046, barZ);
    barGroup.add(seg);
  }
  const dome = new THREE.Mesh(createBeveledSteelGeo(1.58, 0.23, 0.058, 0.068, 0.008), mats.policeLightbarGlass);
  dome.rotation.x = Math.PI * 0.5;
  dome.position.set(0, barY + 0.046, barZ);
  dome.renderOrder = 4;
  barGroup.add(dome);
  group.add(barGroup);

  // 5. Exterior Tactical Side Standing Running Boards, TROOP-BAY-ONLY Roof Grab Rails, Scene Floodlights & Compact Antennas!
  for (const side of [-1, 1] as const) {
    // Full-length steel diamond-plate tactical side running board for riding SWAT operators
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.052, 2.24), mats.hardtopMatteBlack);
    board.position.set(side * (SWAT_SPECS.halfWidth + 0.10), SWAT_SPECS.rockerY - 0.025, 0.06);
    board.castShadow = true;
    group.add(board);

    // Overhead tubular steel SWAT roof hand-grab rail spanning STRICTLY the REAR TROOP BAY (z ∈ [0.06, -2.66]) — NEVER crossing the front cab window!
    const railX = side * (roofHalfW + 0.055);
    const railInnerX = side * (roofHalfW - 0.01);
    const railY = SWAT_SPECS.roofY - 0.075;
    const railPts = [
      new THREE.Vector3(railInnerX, railY, 0.06),
      new THREE.Vector3(railX, railY, 0.02),
      new THREE.Vector3(railX, railY, -2.62),
      new THREE.Vector3(railInnerX, railY, -2.66),
    ];
    group.add(new THREE.Mesh(buildTrimTube(railPts, 0.017, 24, 8, false), mats.satinBlackTrim));

    for (const sz of [-0.45, -1.25, -2.05]) {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.026, 0.032), mats.satinBlackTrim);
      stand.position.set(side * (roofHalfW + 0.02), railY, sz);
      group.add(stand);
    }

    // Dual Side Tactical Whelen Scene Floodlights in beveled steel housings tilted flush with upper armor
    for (const fz of [-0.30, -2.14]) {
      const fY = SWAT_SPECS.roofY - 0.14;
      const fX = evalSwatHalfWidthAtY(fY);
      const floodGrp = new THREE.Group();
      floodGrp.position.set(side * (fX + 0.010), fY, fz);
      floodGrp.rotation.z = side * 0.21;
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.068, 0.21), mats.satinBlackTrim);
      floodGrp.add(housing);
      const reflector = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.042, 0.165), mats.chromeTrim);
      reflector.position.x = side * 0.012;
      floodGrp.add(reflector);
      const smokeGlass = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.044, 0.172), mats.clearHeadlampGlass);
      smokeGlass.position.x = side * 0.020;
      floodGrp.add(smokeGlass);
      group.add(floodGrp);
    }

    // Realistic Compact Tactical Roof Comms Antennas (stay cleanly below top HUD bar!)
    const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.04, 12), mats.satinBlackTrim);
    antBase.position.set(side * 0.64, SWAT_SPECS.roofY + 0.02, -2.52);
    group.add(antBase);

    const antHeight = side === 1 ? 0.34 : 0.22;
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.010, antHeight, 8), mats.satinBlackTrim);
    whip.position.set(side * 0.64, SWAT_SPECS.roofY + 0.04 + antHeight * 0.5, -2.52);
    group.add(whip);
  }

  // 6. Solid Armored Chassis Floorpan, Troop Bench Interior & Detailed Turbo-Diesel Engine Bay!
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.08, 5.52), mats.interiorDark);
  floor.position.set(0, SWAT_SPECS.rockerY + 0.02, -0.02);
  group.add(floor);

  const bulkhead = new THREE.Mesh(new THREE.BoxGeometry(2.08, 1.05, 0.10), mats.interiorDark);
  bulkhead.position.set(0, 1.02, SWAT_SPECS.hoodRearZ - 0.05);
  group.add(bulkhead);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.34, 0.44), mats.satinBlackTrim);
  dash.position.set(0, 1.32, 1.14);
  group.add(dash);

  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 10, 22), mats.satinBlackTrim);
  wheel.position.set(0.50, 1.44, 0.86);
  wheel.rotation.x = -0.45;
  group.add(wheel);

  for (const side of [-1, 1] as const) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.50), mats.interiorDark);
    seat.position.set(side * 0.50, 1.12, 0.58);
    group.add(seat);

    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 2.65), mats.satinBlackTrim);
    bench.position.set(side * 0.78, 0.88, -1.35);
    group.add(bench);
  }

  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.58, 1.04), mats.satinBlackTrim);
  engineBlock.position.set(0, 0.96, 2.10);
  group.add(engineBlock);
  const intakeCover = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.78), mats.chromeTrim);
  intakeCover.position.set(0, 1.28, 2.08);
  group.add(intakeCover);
  for (const side of [-1, 1] as const) {
    const chargePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.84, 12), mats.brakeCaliper);
    chargePipe.rotation.x = Math.PI * 0.5;
    chargePipe.position.set(side * 0.40, 1.22, 2.12);
    group.add(chargePipe);
  }
  const radHeader = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.46, 0.08), mats.chromeTrim);
  radHeader.position.set(0, 1.00, 2.66);
  group.add(radHeader);

  return group;
}

/**
 * Builds the Tactically Detailed Rear Armored SWAT Twin Troop Doors, Welded Barrel Hinges,
 * Stainless Paddle Latch, Boarding Grab Handles, Triple-Lens Protected LED Taillights (ZERO z-fighting!),
 * Flush Red/Blue Strobes + CHMSL + Backup Camera, Beveled Step Bumper, Class-V Hitch & Red Recovery Shackles!
 */
function buildSwatRear(mats: CarMaterials): {
  rearGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  glowAnchors: [number, number, number][];
  haloPositions: [number, number, number][];
} {
  const rearGroup = new THREE.Group();
  rearGroup.name = 'SWAT_Armored_Rear_Wall';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';
  const glowAnchors: [number, number, number][] = [];
  const haloPositions: [number, number, number][] = [];

  const zR = SWAT_SPECS.zRear;
  const armor = mats.swatTacticalBlack;

  // Lower vertical rear armor wall + upper beveled rear armor header (cleanly inset 4mm at side edges to prevent corner sliver!)
  const lowerRear = new THREE.Mesh(
    new THREE.BoxGeometry(SWAT_SPECS.halfWidth * 2 - 0.008, SWAT_SPECS.shoulderY - SWAT_SPECS.rockerY, 0.10),
    armor,
  );
  lowerRear.position.set(0, 0.5 * (SWAT_SPECS.shoulderY + SWAT_SPECS.rockerY), zR + 0.05);
  lowerRear.castShadow = true;
  rearGroup.add(lowerRear);

  const upperRearGeo = buildLoftedPatch(
    10,
    4,
    (u, v) => {
      const sU = u * 2 - 1;
      const y = SWAT_SPECS.shoulderY + (SWAT_SPECS.roofY - SWAT_SPECS.shoulderY) * v;
      const x = sU * (evalSwatHalfWidthAtY(y) - 0.004);
      return [x, y, zR];
    },
    { flipWinding: true },
  );
  rearGroup.add(new THREE.Mesh(upperRearGeo, armor));

  // Recessed twin rear armored door perimeter frame + center rubber weatherseal
  const doorOuterW = 1.62;
  const doorBotY = 0.68;
  const doorTopY = 2.18;
  const centerSeam = new THREE.Mesh(new THREE.BoxGeometry(0.022, doorTopY - doorBotY, 0.018), mats.interiorDark);
  centerSeam.position.set(0, 0.5 * (doorBotY + doorTopY), zR - 0.008);
  rearGroup.add(centerSeam);

  for (const sy of [doorBotY, doorTopY]) {
    const hSeam = new THREE.Mesh(new THREE.BoxGeometry(doorOuterW, 0.018, 0.018), mats.interiorDark);
    hSeam.position.set(0, sy, zR - 0.008);
    rearGroup.add(hSeam);
  }
  for (const sx of [-doorOuterW * 0.5, doorOuterW * 0.5]) {
    const vSeam = new THREE.Mesh(new THREE.BoxGeometry(0.018, doorTopY - doorBotY, 0.018), mats.interiorDark);
    vSeam.position.set(sx, 0.5 * (doorBotY + doorTopY), zR - 0.008);
    rearGroup.add(vSeam);
  }

  // Heavy central stainless paddle T-handle latch + deadbolt bar on right rear troop door
  const latchPlate = new THREE.Mesh(createBeveledSteelGeo(0.12, 0.18, 0.016, 0.022, 0.005), mats.satinBlackTrim);
  latchPlate.position.set(0.085, 1.06, zR - 0.014);
  rearGroup.add(latchPlate);
  const latchHandle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.026, 0.032), mats.chromeTrim);
  latchHandle.position.set(0.085, 1.06, zR - 0.030);
  rearGroup.add(latchHandle);

  // Center High-Mount LED Brake Light (CHMSL) + Rear Backup Camera Pod!
  const chmslHousing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.048, 0.036), mats.satinBlackTrim);
  chmslHousing.position.set(0, SWAT_SPECS.roofY - 0.11, zR - 0.018);
  taillightsGroup.add(chmslHousing);
  const chmslLed = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.026, 0.016), mats.taillightLed);
  chmslLed.position.set(0, SWAT_SPECS.roofY - 0.11, zR - 0.036);
  taillightsGroup.add(chmslLed);

  const backupCam = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.065), mats.satinBlackTrim);
  backupCam.position.set(0, SWAT_SPECS.roofY - 0.18, zR - 0.028);
  rearGroup.add(backupCam);

  for (const side of [-1, 1] as const) {
    // Twin rear bolted armored door ballistic vision windows
    const rearWin = buildBoltedBallisticWindow(0.40, 0.24, mats, 'Z', -1);
    rearWin.position.set(side * 0.42, 1.94, zR - 0.012);
    rearGroup.add(rearWin);

    // 3 Heavy External Welded Steel Barrel Hinges per side!
    for (const hy of [0.84, 1.38, 1.92]) {
      const hingeLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.026), mats.satinBlackTrim);
      hingeLeaf.position.set(side * 0.80, hy, zR - 0.015);
      rearGroup.add(hingeLeaf);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.095, 10), mats.satinBlackTrim);
      barrel.position.set(side * 0.83, hy, zR - 0.026);
      rearGroup.add(barrel);
    }

    // Vertical Tubular Steel SWAT Rear Boarding Grab Handles flanking the rear doors!
    const grabPts = [
      new THREE.Vector3(side * 0.96, 1.66, zR - 0.01),
      new THREE.Vector3(side * 0.96, 1.64, zR - 0.075),
      new THREE.Vector3(side * 0.96, 1.28, zR - 0.075),
      new THREE.Vector3(side * 0.96, 1.26, zR - 0.01),
    ];
    rearGroup.add(new THREE.Mesh(buildTrimTube(grabPts, 0.015, 18, 8, false), mats.satinBlackTrim));

    // Recessed Triple-Lens Tactical LED Taillights (Red Brake + Amber Turn + White Reverse) + Steel Brush Guard Bars!
    const lx = side * 0.96;
    const ly = 0.94;
    const housing = new THREE.Mesh(createBeveledSteelGeo(0.165, 0.40, 0.020, 0.048, 0.008), mats.satinBlackTrim);
    housing.position.set(lx, ly, zR - 0.024);
    taillightsGroup.add(housing);

    const redPod = new THREE.Mesh(createBeveledSteelGeo(0.105, 0.115, 0.014, 0.016, 0.004), mats.taillightLed);
    redPod.position.set(lx, ly + 0.115, zR - 0.050);
    taillightsGroup.add(redPod);

    const ambPod = new THREE.Mesh(createBeveledSteelGeo(0.105, 0.085, 0.014, 0.016, 0.004), mats.amberMarker);
    ambPod.position.set(lx, ly - 0.005, zR - 0.050);
    taillightsGroup.add(ambPod);

    const revPod = new THREE.Mesh(createBeveledSteelGeo(0.105, 0.080, 0.014, 0.016, 0.004), mats.headlightLed);
    revPod.position.set(lx, ly - 0.115, zR - 0.050);
    taillightsGroup.add(revPod);

    // Horizontal black steel brush-guard bars across each tactical taillight
    for (const gy of [-0.06, 0.055]) {
      const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.16, 8), mats.hardtopMatteBlack);
      guard.rotation.z = Math.PI * 0.5;
      guard.position.set(lx, ly + gy, zR - 0.066);
      taillightsGroup.add(guard);
    }

    // Upper Rear Roof-Corner Red (Left/+X) & Blue (Right/-X) Emergency LED Strobes in black bezels!
    const strobeBezel = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.032), mats.satinBlackTrim);
    strobeBezel.position.set(side * 0.58, SWAT_SPECS.roofY - 0.11, zR - 0.018);
    taillightsGroup.add(strobeBezel);
    const strobe = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.042, 0.016),
      side === 1 ? mats.policeRedLed : mats.policeBlueLed,
    );
    strobe.position.set(side * 0.58, SWAT_SPECS.roofY - 0.11, zR - 0.036);
    taillightsGroup.add(strobe);

    glowAnchors.push([lx, ly + 0.08, zR - 0.14]);
    haloPositions.push([lx, ly + 0.08, zR - 0.06]);
  }

  // Heavy Beveled Steel Rear Tactical Standing Step Bumper + Class-V Hitch Receiver + Forged Red Recovery Shackles!
  const stepBumper = new THREE.Mesh(
    createBeveledSteelGeo(SWAT_SPECS.halfWidth * 2 + 0.04, 0.20, 0.024, 0.24, 0.014),
    mats.hardtopMatteBlack,
  );
  stepBumper.position.set(0, 0.56, zR - 0.12);
  stepBumper.castShadow = true;
  rearGroup.add(stepBumper);

  const hitchBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.10), mats.satinBlackTrim);
  hitchBox.position.set(0, 0.45, zR - 0.22);
  rearGroup.add(hitchBox);
  const hitchHole = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.02), mats.interiorDark);
  hitchHole.position.set(0, 0.45, zR - 0.268);
  rearGroup.add(hitchHole);

  for (const side of [-1, 1] as const) {
    const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.095, 0.075), mats.satinBlackTrim);
    clevis.position.set(side * 0.54, 0.56, zR - 0.255);
    rearGroup.add(clevis);
    const rearRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.017, 10, 18), mats.rubiconRedTowHook);
    rearRing.position.set(side * 0.54, 0.54, zR - 0.290);
    rearGroup.add(rearRing);
  }

  // Rear "DETROIT POLICE · S.W.A.T." Graphic Banner
  const rearBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 0.72),
    createPoliceDecalMaterial(mats.heavyTruckTextures.swatRearDoors),
  );
  rearBanner.rotation.y = Math.PI;
  rearBanner.position.set(0, 1.44, zR - 0.016);
  rearBanner.renderOrder = 2;
  rearGroup.add(rearBanner);

  // Recessed Illuminated Plate Bezel + Michigan "DPD SWAT" Plate
  const plateBezel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.20, 0.018), mats.satinBlackTrim);
  plateBezel.position.set(0, 0.84, zR - 0.014);
  rearGroup.add(plateBezel);

  const plateMat = new THREE.MeshStandardMaterial({
    map: mats.heavyTruckTextures.swatPlate,
    roughness: 0.34,
    metalness: 0.12,
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), plateMat);
  plate.rotation.y = Math.PI;
  plate.position.set(0, 0.84, zR - 0.025);
  rearGroup.add(plate);

  return { rearGroup, taillightsGroup, glowAnchors, haloPositions };
}

/**
 * Builds the complete 8-Part Apex Detroit Police SWAT Armored Rescue Van Assembly.
 */
export function buildDetroitSwatVehicle(mats: CarMaterials): BuiltVehicleAssembly {
  const root = new THREE.Group();
  root.name = 'Apex_Detroit_Police_SWAT_8Parts';

  const bodyMain = new THREE.Group();
  bodyMain.name = 'Car_Body_Main';

  for (const side of [-1, 1] as const) {
    bodyMain.add(
      buildSwatSideFlank(SWAT_SPECS.doorFrontZStart + 0.01, SWAT_NOSE_Z, SWAT_SPECS.frontAxleZ, true, side, mats),
    );
    bodyMain.add(
      buildSwatSideFlank(SWAT_SPECS.zRear, SWAT_SPECS.doorRearZEnd - 0.01, SWAT_SPECS.rearAxleZ, false, side, mats),
    );
  }

  const front = buildSwatFront(mats);
  bodyMain.add(front.frontGroup);

  const cabin = buildSwatCabinAndRoof(mats);
  bodyMain.add(cabin);

  const rear = buildSwatRear(mats);
  bodyMain.add(rear.rearGroup);

  // Heavy-Duty 8-Lug Matte-Black Tactical Armored Steel Wheels!
  bodyMain.add(buildAllWheels(mats, SWAT_WHEEL_SPECS, mats.brakeCaliper, 'swatTactical'));

  const hoodAssembly = buildSwatHood(mats);

  const doorsMap = {} as Record<DoorId, THREE.Group>;
  const doorsList: THREE.Group[] = [];
  for (const spec of SWAT_DOOR_SPECS) {
    const door = buildSwatDoor(spec, mats);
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
    id: 'detroitSwat',
    meta: VEHICLE_CATALOG.detroitSwat,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly: front.headlightsGroup,
    taillightsAssembly: rear.taillightsGroup,
    doorsMap,
    doorsList,
    doorSpecs: SWAT_DOOR_SPECS,
    hoodHinge: SWAT_HOOD_HINGE,
    hoodMaxOpenRad: -0.58,
    headlightBeamAnchors: front.beamAnchors,
    headlightHaloPositions: front.haloPositions,
    taillightGlowAnchors: rear.glowAnchors,
    taillightHaloPositions: rear.haloPositions,
    taillightHaloSize: [0.44, 0.54],
  };
}
