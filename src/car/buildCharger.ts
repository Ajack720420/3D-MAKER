import * as THREE from 'three';
import { clamp01, DoorId, DoorSpec, smoothstep } from './carDimensions';
import {
  CHARGER_DOOR_SPECS,
  CHARGER_SPECS,
  CHARGER_WHEEL_SPECS,
  chargerYToBodyV,
  evalChargerBeltY,
  evalChargerBodySidePoint,
  evalChargerFrontHorseshoe,
  evalChargerGreenhouseSidePoint,
  evalChargerHoodCenterY,
  evalChargerRearHorseshoe,
  evalChargerRockerY,
  evalChargerRoofCenterY,
  evalChargerRoofHalfWidth,
  evalChargerTrunkCenterY,
} from './chargerDimensions';
import { CarMaterials } from './materials';
import {
  buildLoftedPatch,
  buildRoundedRectRingGeometry,
  buildTrimTube,
} from './surfaceLoft';
import { buildAllWheels } from './buildWheels';
import {
  buildAPillarSpotlights,
  buildAeroLightbar,
  buildChargerHoodDecal,
  buildChargerRearPoliceLivery,
  buildChargerRoofNumberDecal,
  buildChargerSideDecalPatch,
  buildPoliceAntennas,
  buildPoliceInteriorUpfit,
  buildPushBumperAndStrobes,
} from './buildPolicePursuitKit';
import { DPD_DECAL_SPANS } from './policePursuitSpecs';
import { BuiltVehicleAssembly, VEHICLE_CATALOG } from './vehicleTypes';

export type ChargerVariant = 'widebody' | 'detroitPolice';

const Z_FRONT_WRAP = CHARGER_SPECS.zFrontWrap;
const Z_REAR_WRAP = CHARGER_SPECS.zRearWrap;
const CHARGER_HOOD_HINGE: [number, number, number] = [0, 0.914, 0.86];

/**
 * Defines the authentic 2020-2023 Dodge Charger SRT Hellcat Widebody upper visor aperture:
 * A sleek, low-profile horizontal mail-slot grille (|t| <= 0.33) flowing seamlessly into
 * predatory wrap-around headlights (|t| ∈ [0.33, 0.745]) that wrap around the rounded front
 * fender corners and taper cleanly into a sharp side wing!
 */
function evalChargerUpperAperture(absT: number): { vBot: number; vTop: number } {
  const wrap = smoothstep(0.33, 0.745, absT);
  const cornerTaper = smoothstep(0.56, 0.745, absT);
  return {
    vBot: 0.605 + 0.022 * wrap + 0.030 * cornerTaper,
    vTop: 0.772 + 0.026 * wrap,
  };
}

function evalChargerArchBottomY(
  z: number,
  axleZ: number,
  archCenterY: number,
  archRadius: number,
): number {
  const baseY = evalChargerRockerY(z);
  const dz = Math.abs(z - axleZ);
  if (dz < archRadius) {
    const archY = archCenterY + Math.sqrt(Math.max(0, archRadius * archRadius - dz * dz));
    return Math.max(baseY, archY);
  }
  const over = dz - archRadius;
  if (over < 0.022) {
    const t = 1 - over / 0.022;
    return baseY + (archCenterY - baseY) * 0.22 * t * t;
  }
  return baseY;
}

/**
 * Builds one Charger Widebody fender flank with 0.000mm exact yToBodyV wheel-arch cutout,
 * smooth rolled fender lip, and airtight matte-black wheelhouse tub.
 */
function buildChargerFender(
  zStart: number,
  zEnd: number,
  axleZ: number,
  archCenterY: number,
  archRadius: number,
  side: 1 | -1,
  mats: CarMaterials,
  name: string,
  isPolice = false,
  isFrontFender = true,
): THREE.Group {
  const group = new THREE.Group();
  group.name = name;

  const paint = isPolice ? mats.policeWhitePaint : mats.chargerBodyPaint;

  const fenderGeo = buildLoftedPatch(
    76,
    28,
    (u, v) => {
      const z = zStart + (zEnd - zStart) * u;
      const beltY = evalChargerBeltY(z);
      const bottomY = evalChargerArchBottomY(z, axleZ, archCenterY, archRadius);
      const yTarget = bottomY + (beltY - bottomY) * v;
      const vOrig = chargerYToBodyV(z, yTarget);
      const p = evalChargerBodySidePoint(z, vOrig);

      const inArch = Math.abs(z - axleZ) < archRadius + 0.01;
      const archEdgeRoll = inArch ? 0.010 * Math.pow(1 - smoothstep(0.0, 0.06, v), 1.6) : 0;
      return [side * (p.x - archEdgeRoll), yTarget, z];
    },
    {
      flipWinding: side === 1,
      uvScale: [Math.abs(zEnd - zStart) * 1.4, 1.2],
    },
  );
  const fenderMesh = new THREE.Mesh(fenderGeo, paint);
  fenderMesh.name = `${name}_Skin`;
  fenderMesh.castShadow = true;
  fenderMesh.receiveShadow = true;
  group.add(fenderMesh);

  // Rolled inward painted wheel-arch lip
  const angStart = Math.PI + 0.44;
  const angEnd = -0.44;
  const lipGeo = buildLoftedPatch(
    52,
    6,
    (u, v) => {
      const ang = angStart + (angEnd - angStart) * u;
      const z = axleZ + Math.cos(ang) * archRadius;
      const rockerY = evalChargerRockerY(z);
      const yBase = Math.max(rockerY, archCenterY + Math.sin(ang) * archRadius);
      const p = evalChargerBodySidePoint(z, chargerYToBodyV(z, yBase));

      const rollAng = v * Math.PI * 0.5;
      const inset = 0.008 + 0.098 * (1 - Math.cos(rollAng));
      const radialDrop = 0.012 * Math.sin(rollAng);
      const zLip = axleZ + Math.cos(ang) * (archRadius - radialDrop);
      const yLip = Math.max(rockerY - 0.004, archCenterY + Math.sin(ang) * (archRadius - radialDrop));
      return [side * (p.x - inset), yLip, zLip];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(lipGeo, paint));

  // Airtight deep matte-black wheelhouse liner stitched directly to widebody flange
  const linerGeo = buildLoftedPatch(
    48,
    3,
    (u, v) => {
      const ang = angStart + (angEnd - angStart) * u;
      const rLiner = archRadius - 0.006;
      const z = axleZ + Math.cos(ang) * rLiner;
      const rockerY = evalChargerRockerY(z);
      const y = Math.max(rockerY - 0.004, archCenterY + Math.sin(ang) * rLiner);
      const p = evalChargerBodySidePoint(z, chargerYToBodyV(z, y));
      const x = (p.x - 0.055) + (0.44 - (p.x - 0.055)) * v;
      return [side * x, y, z];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(linerGeo, mats.interiorDark));

  // Inner wheelwell bulkhead & strictly tucked splash shields
  const wallGeo = new THREE.CircleGeometry(archRadius + 0.12, 32, -0.45, Math.PI + 0.9);
  wallGeo.rotateY(side === 1 ? Math.PI * 0.5 : -Math.PI * 0.5);
  const wallMesh = new THREE.Mesh(wallGeo, mats.interiorDark);
  wallMesh.position.set(side * 0.46, archCenterY, axleZ);
  group.add(wallMesh);

  for (const dir of [-1, 1] as const) {
    const shield = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.34), mats.interiorDark);
    shield.position.set(side * 0.67, archCenterY + 0.04, axleZ + dir * (archRadius - 0.015));
    group.add(shield);
  }

  if (isPolice) {
    const pTex = mats.policeTextures;
    if (isFrontFender) {
      const span = DPD_DECAL_SPANS.frontFender;
      const badgeMap = side === 1 ? pTex.frontFenderLeft : pTex.frontFenderRight;
      const decal = buildChargerSideDecalPatch(span.zFront, span.zRear, span.vBot, span.vTop, side, badgeMap);
      decal.name = `${name}_DPD_UnitBadge`;
      group.add(decal);
    } else {
      const span = DPD_DECAL_SPANS.rearQuarter;
      const qtrMap = side === 1 ? pTex.rearQuarterLeft : pTex.rearQuarterRight;
      const decal = buildChargerSideDecalPatch(span.zFront, span.zRear, span.vBot, span.vTop, side, qtrMap);
      decal.name = `${name}_DPD_QuarterLivery`;
      group.add(decal);
    }
  }

  return group;
}

/**
 * Builds one separate deeply scalloped Charger Widebody 4-Door Sedan Door pivoted at its forward hinge.
 */
function buildChargerSingleDoor(spec: DoorSpec, mats: CarMaterials, isPolice = false): THREE.Group {
  const doorGroup = new THREE.Group();
  doorGroup.name = spec.nodeName;
  doorGroup.position.set(spec.hingeX, spec.hingeY, spec.hingeZ);

  const { side, zFront, zRear, hingeX, hingeY, hingeZ, isFront } = spec;
  const paint = isPolice ? mats.policeWhitePaint : mats.chargerBodyPaint;

  const evalDoorOuter = (u: number, v: number): [number, number, number] => {
    const z = zRear + (zFront - zRear) * u;
    const vMapped = 0.085 + v * (1.0 - 0.085);
    const p = evalChargerBodySidePoint(z, vMapped);
    return [side * p.x - hingeX, p.y - hingeY, z - hingeZ];
  };

  // Outer deeply scalloped Charger door skin
  const outerGeo = buildLoftedPatch(34, 28, evalDoorOuter, {
    flipWinding: side === 1,
    uvScale: [Math.abs(zFront - zRear) * 1.4, 1.1],
  });
  const outerMesh = new THREE.Mesh(outerGeo, paint);
  outerMesh.name = `${spec.nodeName}_OuterSkin`;
  outerMesh.castShadow = true;
  outerMesh.receiveShadow = true;
  doorGroup.add(outerMesh);

  // Inner door card
  const thickness = 0.068;
  const innerGeo = buildLoftedPatch(
    18,
    14,
    (u, v) => {
      const z = zRear + 0.01 + (zFront - zRear - 0.02) * u;
      const vMapped = 0.11 + v * 0.87;
      const p = evalChargerBodySidePoint(z, vMapped);
      return [side * (p.x - thickness) - hingeX, p.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === -1 },
  );
  doorGroup.add(new THREE.Mesh(innerGeo, mats.interiorDark));

  // Front & rear jamb end caps
  for (const edgeZ of [zFront, zRear]) {
    const isFrontEdge = edgeZ === zFront;
    const capGeo = buildLoftedPatch(
      2,
      14,
      (u, v) => {
        const vMapped = 0.088 + v * 0.905;
        const p = evalChargerBodySidePoint(edgeZ, vMapped);
        return [side * (p.x - u * thickness) - hingeX, p.y - hingeY, edgeZ - hingeZ];
      },
      { flipWinding: isFrontEdge ? side === 1 : side === -1 },
    );
    doorGroup.add(new THREE.Mesh(capGeo, paint));
  }

  // Top beltline cap
  const topCapGeo = buildLoftedPatch(
    14,
    2,
    (u, v) => {
      const z = zRear + (zFront - zRear) * u;
      const p = evalChargerBodySidePoint(z, 1.0);
      return [side * (p.x - v * thickness) - hingeX, p.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === -1 },
  );
  doorGroup.add(new THREE.Mesh(topCapGeo, mats.satinBlackTrim));

  // Flush sculpted Charger pull handle (gloss black SRT Blacktop finish)
  const handleZ = zRear + (zFront - zRear) * 0.24;
  const handlePt = evalChargerBodySidePoint(handleZ, 0.78);
  const handleGroup = new THREE.Group();
  handleGroup.name = `${spec.nodeName}_Handle`;
  handleGroup.position.set(side * (handlePt.x + 0.008) - hingeX, handlePt.y - hingeY, handleZ - hingeZ);
  const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.025, 0.155), mats.glossBlackPanel);
  handleGroup.add(handleBar);
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.125), mats.satinBlackTrim);
  pocket.position.x = -side * 0.007;
  handleGroup.add(pocket);
  doorGroup.add(handleGroup);

  // Sleek 4-door Charger coupe-sedan window glass
  const glassGeo = buildLoftedPatch(
    24,
    10,
    (u, v) => {
      const z = zRear + 0.012 + (zFront - zRear - 0.024) * u;
      let topFrac = 0.96;
      if (isFront) {
        topFrac = smoothstep(CHARGER_SPECS.doorFrontZStart - 0.04, 0.18, z) * 0.96;
      } else {
        // Low arched Charger coupe-sedan rear door glass sweep
        topFrac = 0.96 - 0.14 * smoothstep(-0.62, CHARGER_SPECS.doorRearZEnd, z);
      }
      const gh = evalChargerGreenhouseSidePoint(z, v * Math.max(0.06, topFrac));
      return [side * (gh.x - 0.014) - hingeX, gh.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === 1 },
  );
  const glassMesh = new THREE.Mesh(glassGeo, mats.tintedGlass);
  glassMesh.name = `${spec.nodeName}_WindowGlass`;
  glassMesh.renderOrder = 2;
  doorGroup.add(glassMesh);

  // Gloss-black B-pillar applique strip on door edge
  const pillarZ = isFront ? zRear + 0.022 : zFront - 0.022;
  const pillarPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 8; i++) {
    const gh = evalChargerGreenhouseSidePoint(pillarZ, (i / 8) * 0.96);
    pillarPts.push(new THREE.Vector3(side * (gh.x - 0.004) - hingeX, gh.y - hingeY, pillarZ - hingeZ));
  }
  doorGroup.add(new THREE.Mesh(buildTrimTube(pillarPts, 0.016, 14, 6), mats.glossBlackPanel));

  // Front aerodynamic Charger SRT gloss-black mirror
  if (isFront) {
    const mZ = zFront - 0.18;
    const mBase = evalChargerBodySidePoint(mZ, 0.95);
    const mirrorGroup = new THREE.Group();
    mirrorGroup.name = `${spec.nodeName}_SideMirror`;
    mirrorGroup.position.set(side * mBase.x - hingeX, mBase.y + 0.012 - hingeY, mZ - hingeZ);

    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.028, 0.072), mats.satinBlackTrim);
    stalk.position.set(side * 0.044, 0.024, -0.01);
    stalk.rotation.z = side * 0.26;
    mirrorGroup.add(stalk);

    const capGeo = new THREE.SphereGeometry(0.066, 20, 14);
    capGeo.scale(1.48, 0.68, 1.08);
    const cap = new THREE.Mesh(capGeo, mats.glossBlackPanel);
    cap.position.set(side * 0.122, 0.052, -0.022);
    cap.castShadow = true;
    mirrorGroup.add(cap);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.145, 0.070), mats.chromeTrim);
    glass.position.set(side * 0.122, 0.052, -0.088);
    glass.rotation.y = Math.PI + side * 0.16;
    mirrorGroup.add(glass);

    doorGroup.add(mirrorGroup);
  }

  // Detroit Police Department Non-Mirrored Door Livery (parented inside doorGroup so it swings open with each door!)
  if (isPolice) {
    const pTex = mats.policeTextures;
    const span = isFront ? DPD_DECAL_SPANS.frontDoor : DPD_DECAL_SPANS.rearDoor;
    const doorMap = isFront
      ? side === 1
        ? pTex.frontDoorLeft
        : pTex.frontDoorRight
      : side === 1
        ? pTex.rearDoorLeft
        : pTex.rearDoorRight;
    const decal = buildChargerSideDecalPatch(
      span.zFront,
      span.zRear,
      span.vBot,
      span.vTop,
      side,
      doorMap,
      [hingeX, hingeY, hingeZ],
    );
    decal.name = `${spec.nodeName}_DPD_Livery`;
    doorGroup.add(decal);
  }

  return doorGroup;
}

/**
 * SEPARATE PART: Charger SRT Hellcat Widebody Diving Hood / Engine Roof (`Hood_Engine_Roof`)
 * Featuring a sleek downward-plunging nose, flush-integrated wide center NACA air scoop,
 * and dual wide angled deeply louvered heat-extractor vents!
 */
function buildChargerHood(mats: CarMaterials, isPolice = false): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Hood_Engine_Roof';
  group.position.set(...CHARGER_HOOD_HINGE);

  const localRoot = new THREE.Group();
  localRoot.name = 'Hood_Engine_Roof_Geometry';
  localRoot.position.set(-CHARGER_HOOD_HINGE[0], -CHARGER_HOOD_HINGE[1], -CHARGER_HOOD_HINGE[2]);
  group.add(localRoot);

  const zCowl = 0.86;
  const paint = isPolice ? mats.policeWhitePaint : mats.chargerBodyPaint;

  const evalHoodSurfaceY = (z: number, absU: number, v: number): number => {
    const sideAtZ = evalChargerBodySidePoint(z, 1.0);
    const centerAtZ = evalChargerHoodCenterY(z);
    const yCrown = sideAtZ.y + (centerAtZ - sideAtZ.y) * (1 - Math.pow(absU, 2.0));
    // Graceful aerodynamic front nose roll blending cleanly into the Charger upper brow
    const frontRoll = -0.024 * Math.pow(smoothstep(0.80, 1.0, v), 1.65) * (1 - Math.pow(absU, 2.8));

    // Authentic sculpted SRT Hellcat center power dome + crisp flanking speed creases
    const domeLong = smoothstep(0.08, 0.30, v) * (1 - smoothstep(0.68, 0.88, v));
    const domeWidth = Math.pow(1 - smoothstep(0.15, 0.32, absU), 1.4);
    const powerBulge = 0.026 * domeLong * domeWidth;

    const speedCrease =
      0.007 *
      smoothstep(0.10, 0.28, v) *
      (1 - smoothstep(0.76, 0.94, v)) *
      Math.exp(-Math.pow((absU - 0.32) / 0.045, 2));

    // Clean recessed NACA intake throat opening smoothly forward into the power dome
    const nacaDip =
      -0.018 *
      smoothstep(0.56, 0.65, v) *
      (1 - smoothstep(0.74, 0.83, v)) *
      (1 - smoothstep(0.12, 0.21, absU));

    // Recessed flush SRT heat-extractor pockets (carved cleanly INTO the hood, never poking up!)
    const ventPocket =
      -0.016 *
      smoothstep(0.28, 0.35, v) *
      (1 - smoothstep(0.58, 0.65, v)) *
      smoothstep(0.36, 0.42, absU) *
      (1 - smoothstep(0.54, 0.60, absU));

    return yCrown + frontRoll + powerBulge + speedCrease + nacaDip + ventPocket;
  };

  const hoodGeo = buildLoftedPatch(
    56,
    36,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);

      const cowlEdge = evalChargerBodySidePoint(zCowl, 1.0);
      const xRear = sU * cowlEdge.x;

      const nosePt = evalChargerFrontHorseshoe(sU, 1.0, Z_FRONT_WRAP);
      const z = zCowl + (nosePt.z - zCowl) * v;
      const sideAtZ = evalChargerBodySidePoint(z, 1.0);
      const xLinear = xRear + (nosePt.x - xRear) * v;
      const edgeLock = Math.pow(absU, 2.8) * (1 - Math.pow(v, 2.8));
      const x = xLinear * (1 - edgeLock) + (sU < 0 ? -1 : 1) * sideAtZ.x * edgeLock;

      const y = evalHoodSurfaceY(z, absU, v);
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [2.6, 2.4] },
  );

  const hoodMesh = new THREE.Mesh(hoodGeo, paint);
  hoodMesh.name = 'Charger_Hood_Panel';
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  localRoot.add(hoodMesh);

  // Matte-black underside hood insulation liner
  const underside = new THREE.Mesh(hoodGeo.clone().translate(0, -0.012, 0), mats.interiorDark);
  underside.name = 'Charger_Hood_Underside';
  localRoot.add(underside);

  // Truly Flush-Recessed Wide NACA Hood Scoop Honeycomb Throat (tucked cleanly inside the sculpted hood cavity!)
  const nacaZ = 1.94;
  const nacaV = clamp01((nacaZ - zCowl) / (CHARGER_SPECS.zFront - zCowl));
  const nacaY = evalHoodSurfaceY(nacaZ, 0, nacaV) + 0.008;
  const nacaBezel = new THREE.Mesh(
    buildRoundedRectRingGeometry(0.36, 0.024, 0.010, 0.005, 1.8),
    mats.satinBlackTrim,
  );
  nacaBezel.position.set(0, nacaY, nacaZ);
  nacaBezel.rotation.x = 0.22;
  localRoot.add(nacaBezel);

  const nacaMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.020), mats.honeycombGrille);
  nacaMesh.position.set(0, nacaY, nacaZ - 0.006);
  nacaMesh.rotation.x = 0.22;
  localRoot.add(nacaMesh);

  // Dual Flush-Recessed SRT Heat Extractors (curved strictly INSIDE the hood pockets — ZERO protruding fins!)
  for (const side of [-1, 1] as const) {
    const ventGroup = new THREE.Group();
    ventGroup.name = `Hood_Heat_Extractor_${side === 1 ? 'L' : 'R'}`;
    const vx = side * 0.43;

    // Flush curved dark honeycomb vent insert sitting right inside the sculpted pocket
    const ventInsertGeo = buildLoftedPatch(
      6,
      10,
      (u, v) => {
        const sU = u * 2 - 1;
        const z = 1.40 + v * 0.44;
        const x = vx + sU * 0.068 + side * (v - 0.5) * 0.025;
        const sideAtZ = evalChargerBodySidePoint(z, 1.0);
        const absU = clamp01(Math.abs(x) / Math.max(0.2, sideAtZ.x));
        const yBase = sideAtZ.y + (evalChargerHoodCenterY(z) - sideAtZ.y) * (1 - Math.pow(absU, 2.0));
        return [x, yBase - 0.010, z];
      },
      { flipWinding: true, uvScale: [0.8, 1.2] },
    );
    ventGroup.add(new THREE.Mesh(ventInsertGeo, mats.honeycombGrille));

    // Thin flush dark louver bars lying strictly BELOW the surrounding hood skin
    for (let k = 0; k < 4; k++) {
      const t = (k + 0.5) / 4;
      const z = 1.44 + t * 0.36;
      const x = vx + side * (t - 0.5) * 0.020;
      const sideAtZ = evalChargerBodySidePoint(z, 1.0);
      const absU = clamp01(Math.abs(x) / Math.max(0.2, sideAtZ.x));
      const yBase = sideAtZ.y + (evalChargerHoodCenterY(z) - sideAtZ.y) * (1 - Math.pow(absU, 2.0));

      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.005, 0.020), mats.glossBlackPanel);
      slat.position.set(x, yBase - 0.008, z);
      slat.rotation.set(0.10, side * 0.06, side * -0.06);
      ventGroup.add(slat);
    }
    localRoot.add(ventGroup);
  }

  if (isPolice) {
    localRoot.add(buildChargerHoodDecal(mats.policeTextures.hoodDecal, evalHoodSurfaceY, zCowl));
  }

  return group;
}

/**
 * Builds the unmistakable predatory Dodge Charger SRT Widebody Shark-Nose Front Fascia
 * + SEPARATE `Headlights_Assembly`:
 * - Aerodynamic V-swept front snout (NOT flat!)
 * - Slanted "angry-eye" swept-back C-shaped white LED DRL headlights
 * - Slim horizontal mail-slot upper grille with signature flared Hellcat dual-snorkel nostrils
 * - Bold continuous body-colored horizontal bumper crossbar
 * - Massive wide grinning trapezoidal lower radiator air dam + vertical widebody corner air curtains
 * - Aggressive protruding satin-black SRT aero chin splitter
 */
function buildChargerFront(mats: CarMaterials, isPolice = false): {
  fasciaGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  beamAnchors: { position: [number, number, number]; target: [number, number, number] }[];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Charger_Front_Fascia';

  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';
  const beamAnchors: { position: [number, number, number]; target: [number, number, number] }[] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = isPolice ? mats.policeWhitePaint : mats.chargerBodyPaint;

  // 1. Sleek Upper Nose Brow wrapping seamlessly over the slim mail-slot & wrap-around headlights
  const upperBrowGeo = buildLoftedPatch(
    68,
    12,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const { vTop } = evalChargerUpperAperture(absT);
      const vv = vTop + v * (1.0 - vTop);
      const pt = evalChargerFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      const lipTuck = -0.014 * Math.pow(1 - smoothstep(0.0, 0.35, v), 1.6) * (1 - smoothstep(0.70, 0.82, absT));
      return [pt.x, pt.y, pt.z + lipTuck];
    },
    { flipWinding: false, uvScale: [3.2, 0.35] },
  );
  const upperBrow = new THREE.Mesh(upperBrowGeo, paint);
  upperBrow.castShadow = true;
  upperBrow.receiveShadow = true;
  group.add(upperBrow);

  // 2. Sculpted Aggressive Charger Lower Bumper:
  //    - Continuous body-color horizontal bumper crossbar under wrap-around headlights/mail-slot
  //    - MASSIVE grinning trapezoidal lower radiator mouth (wider at bottom like SRT Hellcat!)
  //    - Sleek vertical-slash corner widebody brake air-curtains
  const lowerBumperGeo = buildLoftedPatch(
    72,
    24,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const { vBot } = evalChargerUpperAperture(absT);
      const vv = v * vBot;
      const pt = evalChargerFrontHorseshoe(t, vv, Z_FRONT_WRAP);

      // Wide trapezoidal lower radiator mouth: wider at bottom (0.43), narrower at top (0.35)
      const mouthVert = smoothstep(0.14, 0.24, vv) * (1 - smoothstep(0.41, 0.48, vv));
      const trapHalfT = 0.43 - 0.08 * clamp01((vv - 0.14) / (0.46 - 0.14));
      const mouthCenter = 1 - smoothstep(trapHalfT - 0.04, trapHalfT + 0.03, absT);

      // Sharp vertical-slash Charger Widebody corner brake ducts
      const sideDuct =
        smoothstep(0.48, 0.52, absT) *
        (1 - smoothstep(0.61, 0.66, absT)) *
        smoothstep(0.14, 0.22, vv) *
        (1 - smoothstep(0.40, 0.47, vv));

      const recess = 0.092 * Math.max(mouthVert * mouthCenter, sideDuct);

      // Bold protruding sculpted horizontal bumper crossbar right above lower mouth
      const crossbarRidge =
        0.018 *
        Math.exp(-Math.pow((vv - 0.51) / 0.055, 2)) *
        (1 - smoothstep(0.66, 0.90, absT));

      const chinLip = 0.022 * Math.exp(-Math.pow((vv - 0.07) / 0.075, 2)) * (1 - smoothstep(0.68, 0.94, absT));
      const topLipTuck = -0.014 * Math.pow(smoothstep(0.84, 1.0, v), 1.6) * (1 - smoothstep(0.70, 0.82, absT));

      return [pt.x, pt.y, pt.z + crossbarRidge + chinLip - recess + topLipTuck];
    },
    { flipWinding: false, uvScale: [3.2, 0.8] },
  );
  const lowerBumper = new THREE.Mesh(lowerBumperGeo, paint);
  lowerBumper.castShadow = true;
  lowerBumper.receiveShadow = true;
  group.add(lowerBumper);

  // 3. Swept Outer Front Cheeks flanking the wrap-around Charger headlights (|t| ∈ [0.742, 1.0])
  for (const side of [-1, 1] as const) {
    const cheekGeo = buildLoftedPatch(
      20,
      12,
      (u, v) => {
        const absT = 0.742 + (1.0 - 0.742) * u;
        const t = side * absT;
        const { vBot, vTop } = evalChargerUpperAperture(absT);
        const vv = (vBot - 0.005) + v * (vTop - vBot + 0.010);
        const pt = evalChargerFrontHorseshoe(t, vv, Z_FRONT_WRAP);
        const edgeRoll = -0.016 * Math.pow(1 - smoothstep(0.0, 0.26, u), 1.8);
        return [pt.x, pt.y, pt.z + edgeRoll];
      },
      { flipWinding: side === -1, uvScale: [0.8, 0.5] },
    );
    const cheek = new THREE.Mesh(cheekGeo, paint);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    group.add(cheek);
  }

  // 4. Recessed Slim Horizontal "Mail-Slot" Upper Grille + Flared Hellcat Dual-Snorkel Nostrils
  const grilleRecess = 0.084;
  const upperGrilleBack = buildLoftedPatch(
    44,
    4,
    (u, v) => {
      const t = (u * 2 - 1) * 0.752;
      const { vBot, vTop } = evalChargerUpperAperture(Math.abs(t));
      const vv = vBot + v * (vTop - vBot);
      const pt = evalChargerFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      // Offset inward along local surface normal (both X and Z as headlights wrap around corners!)
      const a = Math.abs(t);
      const insetX = (t < 0 ? -1 : 1) * grilleRecess * 0.58 * Math.pow(a, 2.2);
      const insetZ = grilleRecess * (1 - 0.45 * Math.pow(a, 2.0));
      return [pt.x - insetX, pt.y, pt.z - insetZ];
    },
    { flipWinding: false },
  );
  group.add(new THREE.Mesh(upperGrilleBack, mats.glossBlackPanel));

  // Center honeycomb mail-slot mesh (|t| <= 0.335)
  const mailSlotGeo = buildLoftedPatch(
    26,
    4,
    (u, v) => {
      const t = (u * 2 - 1) * 0.335;
      const { vBot, vTop } = evalChargerUpperAperture(Math.abs(t));
      const vv = (vBot + 0.008) + v * (vTop - vBot - 0.016);
      const pt = evalChargerFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      return [pt.x, pt.y, pt.z - 0.044];
    },
    { flipWinding: false, uvScale: [2.4, 0.55] },
  );
  group.add(new THREE.Mesh(mailSlotGeo, mats.honeycombGrille));

  // Signature Charger Hellcat Widebody Dual-Snorkel Corner Nostril Openings flanking center grille!
  for (const side of [-1, 1] as const) {
    const apS = evalChargerUpperAperture(0.265);
    const p = evalChargerFrontHorseshoe(side * 0.265, (apS.vBot + apS.vTop) * 0.5, Z_FRONT_WRAP);
    const snorkel = new THREE.Mesh(
      buildRoundedRectRingGeometry(0.114, 0.068, 0.014, 0.007, 1.8),
      mats.satinBlackTrim,
    );
    snorkel.position.set(p.x, p.y, p.z - 0.040);
    snorkel.rotation.y = side * -0.18;
    group.add(snorkel);
  }

  // Top & Bottom bevel walls inside upper grille/headlight opening
  for (const [isTop, flip] of [[true, false], [false, true]] as const) {
    const wallGeo = buildLoftedPatch(
      42,
      2,
      (u, v) => {
        const t = (u * 2 - 1) * 0.752;
        const a = Math.abs(t);
        const ap = evalChargerUpperAperture(a);
        const vv = isTop ? ap.vTop : ap.vBot;
        const pt = evalChargerFrontHorseshoe(t, vv, Z_FRONT_WRAP);
        const insetX = (t < 0 ? -1 : 1) * (0.006 + v * (grilleRecess * 0.56)) * Math.pow(a, 2.2);
        const insetZ = (0.008 + v * (grilleRecess - 0.008)) * (1 - 0.45 * Math.pow(a, 2.0));
        return [pt.x - insetX, pt.y, pt.z - insetZ];
      },
      { flipWinding: flip },
    );
    group.add(new THREE.Mesh(wallGeo, paint));
  }

  // 5. SEPARATE PART: Iconic Wrap-Around Dodge Charger SRT C-Bracket LED DRL Headlights
  const projectorGeo = new THREE.CylinderGeometry(0.026, 0.030, 0.022, 22);
  projectorGeo.rotateX(Math.PI * 0.5);

  for (const side of [-1, 1] as const) {
    const lampGroup = new THREE.Group();
    lampGroup.name = `Charger_Headlight_${side === 1 ? 'L' : 'R'}`;

    const pInner = evalChargerFrontHorseshoe(side * 0.35, 0.69, Z_FRONT_WRAP);
    const pOuter = evalChargerFrontHorseshoe(side * 0.62, 0.71, Z_FRONT_WRAP);
    const yaw = Math.atan2(pOuter.z - pInner.z, Math.abs(pOuter.x - pInner.x));

    // Compound-curved smoked wrap-around headlight housing following the rounded Charger fender corner
    const housingGeo = buildLoftedPatch(
      24,
      6,
      (u, v) => {
        const aT = 0.335 + u * (0.744 - 0.335);
        const { vBot, vTop } = evalChargerUpperAperture(aT);
        const vv = (vBot + 0.007) + v * (vTop - vBot - 0.014);
        const p = evalChargerFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        const insetX = side * 0.038 * Math.pow(aT, 2.2);
        const insetZ = 0.064 * (1 - 0.42 * Math.pow(aT, 2.0));
        return [p.x - insetX, p.y, p.z - insetZ];
      },
      { flipWinding: side === -1 },
    );
    const housing = new THREE.Mesh(housingGeo, mats.glossBlackPanel);
    housing.name = `Charger_Headlight_Housing_${side === 1 ? 'L' : 'R'}`;
    lampGroup.add(housing);

    // Iconic 2020-2023 Dodge Charger Wrap-Around White LED C-DRL Signature!
    // Wraps gracefully around the rounded front fender corner so it's unmistakably Charger in Hero 3/4 & Side!
    const drlPts: THREE.Vector3[] = [];
    const pushDrl = (aT: number, fracV: number) => {
      const { vBot, vTop } = evalChargerUpperAperture(aT);
      const vv = vBot + (vTop - vBot) * fracV;
      const p = evalChargerFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
      const insetX = side * 0.016 * Math.pow(aT, 2.2);
      const insetZ = 0.026 * (1 - 0.42 * Math.pow(aT, 2.0));
      drlPts.push(new THREE.Vector3(p.x - insetX, p.y, p.z - insetZ));
    };
    pushDrl(0.352, 0.16);
    pushDrl(0.460, 0.14);
    pushDrl(0.585, 0.16);
    pushDrl(0.680, 0.24);
    pushDrl(0.718, 0.52);
    pushDrl(0.685, 0.84);
    pushDrl(0.575, 0.86);
    pushDrl(0.455, 0.85);
    pushDrl(0.350, 0.82);

    const drlTube = new THREE.Mesh(
      buildTrimTube(drlPts, 0.0085, 52, 8, false),
      mats.headlightLed,
    );
    drlTube.name = `Charger_DRL_Strip_${side === 1 ? 'L' : 'R'}`;
    lampGroup.add(drlTube);

    // Authentic subtle amber outer corner turn-signal accent inside the wrap-around headlight wing
    const amberPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 4; k++) {
      const aT = 0.685 + (k / 4) * 0.045;
      const { vBot, vTop } = evalChargerUpperAperture(aT);
      const p = evalChargerFrontHorseshoe(side * aT, (vBot + vTop) * 0.52, Z_FRONT_WRAP);
      amberPts.push(new THREE.Vector3(p.x - side * 0.012, p.y, p.z - 0.016));
    }
    lampGroup.add(new THREE.Mesh(buildTrimTube(amberPts, 0.007, 14, 6, false), mats.amberMarker));

    // Recessed inner bi-xenon LED projector nestled cleanly behind the C-DRL signature
    const apProj = evalChargerUpperAperture(0.470);
    const projPos = evalChargerFrontHorseshoe(side * 0.470, (apProj.vBot + apProj.vTop) * 0.5, Z_FRONT_WRAP);
    const proj = new THREE.Mesh(projectorGeo, mats.headlightLens);
    proj.position.set(projPos.x, projPos.y, projPos.z - 0.052);
    proj.rotation.y = side * yaw * 0.78;
    lampGroup.add(proj);

    const innerBulb = new THREE.Mesh(new THREE.SphereGeometry(0.019, 14, 12), mats.headlightLed);
    innerBulb.position.set(projPos.x, projPos.y, projPos.z - 0.042);
    lampGroup.add(innerBulb);

    headlightsGroup.add(lampGroup);

    // Night beam & halo bloom anchors
    beamAnchors.push({
      position: [projPos.x, projPos.y, projPos.z + 0.02],
      target: [projPos.x * 1.12, 0.02, projPos.z + 6.5],
    });
    haloPositions.push([projPos.x, projPos.y, projPos.z - 0.010]);
    const apOuter = evalChargerUpperAperture(0.615);
    const pOuterHalo = evalChargerFrontHorseshoe(side * 0.615, (apOuter.vBot + apOuter.vTop) * 0.5, Z_FRONT_WRAP);
    haloPositions.push([pOuterHalo.x, pOuterHalo.y, pOuterHalo.z - 0.010]);
  }

  // 6. Compound-Curved Flush Massive Trapezoidal Lower Radiator Honeycomb Grille + Corner Brake Ducts!
  const lowerMouthBackGeo = buildLoftedPatch(
    28,
    6,
    (u, v) => {
      const vv = 0.14 + v * (0.45 - 0.14);
      const trapHalfT = 0.425 - 0.075 * v;
      const t = (u * 2 - 1) * trapHalfT;
      const p = evalChargerFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      return [p.x, p.y, p.z - 0.072];
    },
    { flipWinding: false, uvScale: [3.2, 0.9] },
  );
  group.add(new THREE.Mesh(lowerMouthBackGeo, mats.honeycombGrille));

  // Crisp satin-black perimeter surround framing the trapezoidal lower air dam
  const mouthTrimPts: THREE.Vector3[] = [];
  const pushMouth = (tVal: number, vVal: number) => {
    const p = evalChargerFrontHorseshoe(tVal, vVal, Z_FRONT_WRAP);
    mouthTrimPts.push(new THREE.Vector3(p.x, p.y, p.z - 0.032));
  };
  for (let i = 0; i <= 12; i++) pushMouth(-0.425 + (0.85 * i) / 12, 0.15);
  pushMouth(0.41, 0.25);
  pushMouth(0.36, 0.43);
  for (let i = 0; i <= 12; i++) pushMouth(0.35 - (0.70 * i) / 12, 0.44);
  pushMouth(-0.36, 0.43);
  pushMouth(-0.41, 0.25);
  group.add(new THREE.Mesh(buildTrimTube(mouthTrimPts, 0.011, 64, 8, true), mats.satinBlackTrim));

  for (const side of [-1, 1] as const) {
    // Compound-curved flush honeycomb backing inside each corner brake air-curtain recess
    const ductBackGeo = buildLoftedPatch(
      10,
      4,
      (u, v) => {
        const aT = 0.495 + u * (0.635 - 0.495);
        const vv = 0.14 + v * (0.42 - 0.14);
        const p = evalChargerFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        return [p.x, p.y, p.z - 0.074];
      },
      { flipWinding: side === -1, uvScale: [0.8, 0.6] },
    );
    group.add(new THREE.Mesh(ductBackGeo, mats.honeycombGrille));
  }

  // Aggressive Protruding Satin-Black SRT Widebody Front Aero Chin Splitter
  const splitterPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * 2 - 1;
    const p = evalChargerFrontHorseshoe(t, 0.02, Z_FRONT_WRAP);
    splitterPts.push(new THREE.Vector3(p.x * 0.996, p.y - 0.006, p.z + 0.028 * (1 - Math.abs(t) * 0.55)));
  }
  group.add(new THREE.Mesh(buildTrimTube(splitterPts, 0.017, 48, 8), mats.satinBlackTrim));

  // Front Amber Side Markers (part of Headlights_Assembly)
  for (const side of [-1, 1] as const) {
    const p = evalChargerFrontHorseshoe(side * 0.92, 0.36, Z_FRONT_WRAP);
    const marker = new THREE.Group();
    marker.name = `Charger_Front_Amber_Marker_${side === 1 ? 'L' : 'R'}`;
    marker.position.set(p.x + side * 0.004, p.y, p.z);
    marker.rotation.y = side * -0.12;
    marker.add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.030, 0.110), mats.satinBlackTrim));
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.020, 0.096), mats.amberMarker);
    lens.position.x = side * 0.002;
    marker.add(lens);
    headlightsGroup.add(marker);
  }

  // Heavy-duty Setina PB400 Wrap-Around Steel Push Bumper + Red/Blue Emergency Grille Strobes
  if (isPolice) {
    const { pushBumperGroup, strobeGroup } = buildPushBumperAndStrobes(mats);
    group.add(pushBumperGroup);
    headlightsGroup.add(strobeGroup);
  }

  return { fasciaGroup: group, headlightsGroup, beamAnchors, haloPositions };
}

/**
 * Builds the sleek 4-Door Charger Widebody Coupe-Sedan Greenhouse, Blacktop Roof,
 * Steeply Raked Windshield, Muscular Sedan C-Pillars, Glass, Interior Silhouette & Recessed Engine Bay.
 */
function buildChargerGreenhouse(mats: CarMaterials, isPolice = false): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Charger_Greenhouse_And_Cabin';

  const paint = isPolice ? mats.policeWhitePaint : mats.chargerBodyPaint;

  // 1. Sleek Crowned Roof Panel (Fleet Pursuit White on DPD Police Charger, Gloss-Black SRT Blacktop on Civilian)
  const roofGeo = buildLoftedPatch(
    32,
    22,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const z = -1.04 + (0.21 - -1.04) * v;
      const halfW = evalChargerRoofHalfWidth(z) - 0.010;
      const x = sU * halfW;
      const centerY = evalChargerRoofCenterY(z);
      const crownDrop = 0.026 * absU * absU + 0.018 * Math.pow(smoothstep(0.74, 1.0, absU), 1.8);
      return [x, centerY - crownDrop, z];
    },
    { flipWinding: true, uvScale: [1.8, 1.8] },
  );
  const roofMesh = new THREE.Mesh(roofGeo, isPolice ? mats.policeWhitePaint : mats.glossBlackPanel);
  roofMesh.name = isPolice ? 'DPD_Pursuit_White_Roof' : 'Charger_Blacktop_Roof';
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  if (isPolice) {
    // Detroit Police Pursuit Roof Suite: Aerial "313" Roof ID, Whelen Aero Lightbar, A-Pillar Spotlights, Whip Antennas!
    group.add(buildChargerRoofNumberDecal(mats.policeTextures.roofNumber));
    group.add(buildAeroLightbar(mats));
    group.add(buildAPillarSpotlights(mats));
    group.add(buildPoliceAntennas(mats));
  } else {
    // Signature Charger Gloss-Black Shark-Fin Roof Antenna
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.068, 8), mats.glossBlackPanel);
    fin.scale.set(0.42, 1.0, 1.85);
    fin.rotation.x = -0.35;
    fin.position.set(0, evalChargerRoofCenterY(-0.84) + 0.018, -0.84);
    group.add(fin);
  }

  // 2. Long Steeply Raked Curved Charger Windshield (z ∈ [+0.20, +0.92])
  const wsGeo = buildLoftedPatch(
    26,
    14,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const z = 0.20 + (0.92 - 0.20) * v;
      const halfW = evalChargerRoofHalfWidth(z) - 0.014;
      const x = sU * halfW;
      const y = evalChargerRoofCenterY(z) - 0.005 - 0.032 * absU * absU;
      const zCurve = z - 0.056 * absU * absU;
      return [x, y, zCurve];
    },
    { flipWinding: true },
  );
  const wsMesh = new THREE.Mesh(wsGeo, mats.tintedGlass);
  wsMesh.renderOrder = 2;
  group.add(wsMesh);

  // Shared exact helper for Charger rear window inner edge so rear glass, gasket & C-pillar stitch with 0.000mm gap!
  const evalRearGlassPoint = (sU: number, v: number): [number, number, number] => {
    const absU = Math.abs(sU);
    const z = -1.74 + (-0.98 - -1.74) * v;
    const halfW = evalChargerRoofHalfWidth(z) - 0.115 * (1 - v * 0.42);
    const x = sU * halfW;
    // Match bottom edge (v=0, z=-1.74) cleanly to the exact trunk deck height so zero grey slab sticks up!
    const roofY = evalChargerRoofCenterY(z) - 0.012 - 0.024 * absU * absU;
    const sideBase = evalChargerBodySidePoint(-1.74, 1.0);
    const baseDeckY = sideBase.y + (evalChargerTrunkCenterY(-1.74) - sideBase.y) * (1 - Math.pow(clamp01(Math.abs(x) / sideBase.x), 2.0));
    const baseBlend = Math.pow(1 - v, 3.0);
    const y = roofY * (1 - baseBlend) + (baseDeckY - 0.004) * baseBlend;
    return [x, y, z];
  };

  // 3. Sleek Sedan Rear Window (z ∈ [-1.74, -0.98]) stitched seamlessly into the C-pillars & 80cm flat sedan trunk!
  const rearGlassGeo = buildLoftedPatch(
    26,
    14,
    (u, v) => evalRearGlassPoint(u * 2 - 1, v),
    { flipWinding: true },
  );
  const rearGlassMat = new THREE.MeshPhysicalMaterial({
    name: 'Charger_Rear_Smoked_Glass',
    color: new THREE.Color('#090c11'),
    metalness: 0.06,
    roughness: 0.16,
    clearcoat: 0.28,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: 0.93,
    depthWrite: false,
    envMapIntensity: 0.42,
    side: THREE.DoubleSide,
  });
  const rearGlassMesh = new THREE.Mesh(rearGlassGeo, rearGlassMat);
  rearGlassMesh.renderOrder = 2;
  group.add(rearGlassMesh);

  const rearGlassDarker = new THREE.Mesh(
    rearGlassGeo.clone().translate(0, -0.010, 0.008),
    new THREE.MeshStandardMaterial({
      color: '#0a0c10',
      roughness: 0.85,
      metalness: 0.05,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    }),
  );
  rearGlassDarker.renderOrder = 1;
  group.add(rearGlassDarker);

  // Subtle flush rubber rear glass gasket sitting cleanly along the exact rear glass perimeter
  const gasketPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) {
    const p = evalRearGlassPoint(-1 + (2 * i) / 10, 0);
    gasketPts.push(new THREE.Vector3(p[0], p[1] + 0.002, p[2]));
  }
  for (let i = 1; i <= 8; i++) {
    const p = evalRearGlassPoint(1, i / 8);
    gasketPts.push(new THREE.Vector3(p[0], p[1] + 0.002, p[2]));
  }
  for (let i = 1; i <= 10; i++) {
    const p = evalRearGlassPoint(1 - (2 * i) / 10, 1);
    gasketPts.push(new THREE.Vector3(p[0], p[1] + 0.002, p[2]));
  }
  for (let i = 1; i < 8; i++) {
    const p = evalRearGlassPoint(-1, 1 - i / 8);
    gasketPts.push(new THREE.Vector3(p[0], p[1] + 0.002, p[2]));
  }
  group.add(new THREE.Mesh(buildTrimTube(gasketPts, 0.007, 56, 8, true), mats.satinBlackTrim));

  // Shared Hofmeister C-pillar leading edge curve: smoothly sweeps from rear roof rail (-1.00) down to beltline (-1.28)!
  const evalCPillarLeadZ = (vFrac: number): number => {
    // vFrac = 0 at beltline (rear corner of quarter window), vFrac = 1 at roof header (-1.00)
    return -1.28 + 0.28 * Math.pow(clamp01(vFrac), 1.35);
  };

  // 4. Body-Color A-Pillars & Roof Rails, Blacktop Window Surround, Upswept Rear Quarter Glass & Seamless Sedan C-Pillars
  for (const side of [-1, 1] as const) {
    // Sleek steeply raked A-pillar
    const aPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const z = 0.92 - (0.72 * i) / 14;
      aPts.push(
        new THREE.Vector3(
          side * evalChargerRoofHalfWidth(z),
          evalChargerRoofCenterY(z) - 0.040,
          z - 0.032 * (1 - i / 14),
        ),
      );
    }
    group.add(new THREE.Mesh(buildTrimTube(aPts, 0.022, 24, 10), paint));

    // Continuous body-color roof rail terminating smoothly into the C-pillar header (z = -0.98, ZERO protruding nub!)
    const rPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const z = 0.20 + (-0.98 - 0.20) * (i / 16);
      rPts.push(new THREE.Vector3(side * evalChargerRoofHalfWidth(z), evalChargerRoofCenterY(z) - 0.034, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(rPts, 0.022, 24, 10), paint));

    // Gloss-black Charger SRT side window surround molding following the EXACT window aperture & C-pillar curve (never crosses blue paint!)
    const trimPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const z = 0.86 + (-1.00 - 0.86) * (i / 20);
      const topF = z > 0.18 ? smoothstep(0.86, 0.18, z) : 0.96;
      const p = evalChargerGreenhouseSidePoint(z, Math.max(0.05, topF));
      trimPts.push(new THREE.Vector3(side * (p.x + 0.002), p.y - 0.004, z));
    }
    // Sweep cleanly down the exact C-pillar leading edge Hofmeister curve to the beltline!
    for (let i = 1; i <= 10; i++) {
      const vFrac = 0.96 * (1 - i / 10);
      const z = evalCPillarLeadZ(vFrac);
      const p = evalChargerGreenhouseSidePoint(z, Math.max(0.02, vFrac));
      trimPts.push(new THREE.Vector3(side * (p.x + 0.002), p.y, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(trimPts, 0.0085, 52, 8), mats.glossBlackPanel));

    // Signature Charger fixed upswept rear quarter glass cleanly bounded by the exact Hofmeister C-pillar leading edge!
    const qtrGlassGeo = buildLoftedPatch(
      12,
      10,
      (u, v) => {
        const vFrac = v * 0.94;
        const zRearLim = evalCPillarLeadZ(vFrac);
        const zFrontLim = -1.03;
        const z = zRearLim + (zFrontLim - zRearLim) * u;
        const p = evalChargerGreenhouseSidePoint(z, vFrac);
        return [side * (p.x - 0.010), p.y, z];
      },
      { flipWinding: side === 1 },
    );
    const qtrGlass = new THREE.Mesh(qtrGlassGeo, mats.tintedGlass);
    qtrGlass.renderOrder = 2;
    group.add(qtrGlass);

    // Structural B-pillar post between Front & Rear Sedan Doors
    const bPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const p = evalChargerGreenhouseSidePoint(CHARGER_SPECS.doorSplitZ, i / 8);
      bPts.push(new THREE.Vector3(side * (p.x - 0.030), p.y, CHARGER_SPECS.doorSplitZ));
    }
    group.add(new THREE.Mesh(buildTrimTube(bPts, 0.022, 12, 6), mats.interiorDark));

    const bLower = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.74, 0.068), mats.interiorDark);
    bLower.position.set(side * 0.88, 0.52, CHARGER_SPECS.doorSplitZ);
    group.add(bLower);

    // Seamless Single-Piece Class-A Charger Sedan C-Pillar Sail Panel!
    // Spans cleanly from the exact Hofmeister leading edge (u=1) to the exact rear glass edge & trunk shoulder (u=0),
    // and from beltline shoulder (v=0) smoothly up to the roof/rear-glass header (v=1) — ZERO abrupt vertical edges or gaps!
    const cPillarGeo = buildLoftedPatch(
      26,
      20,
      (u, v) => {
        // v = 0 at beltline/trunk shoulder, v = 1 at roof header (-0.98)
        const vClamped = clamp01(v);
        // Leading edge (u=1): exact Hofmeister greenhouse side curve from beltline (-1.28) to roof (-1.00)
        const zLead = evalCPillarLeadZ(vClamped * 0.98);
        const pLead = evalChargerGreenhouseSidePoint(zLead, vClamped * 0.98);
        const leadX = pLead.x;
        const leadY = pLead.y;

        // Trailing edge (u=0): exact rear glass perimeter from trunk base (-1.74) up to roof (-0.98)
        const glassPt = evalRearGlassPoint(1.0, vClamped);
        const zTrail = glassPt[2];
        const trailX = glassPt[0];
        const trailY = glassPt[1];

        // At v=0 (beltline base), sweep smoothly along the outer rear quarter shoulder from z=-1.74 to z=-1.28!
        const z = zTrail + (zLead - zTrail) * u;
        const shoulder = evalChargerBodySidePoint(z, 1.0);
        const baseMask = Math.pow(1 - vClamped, 2.2);

        // Smooth blend between shoulder-to-glass at base and full sculpted sail arch higher up
        const xInterp = trailX + (leadX - trailX) * u;
        const yInterp = trailY + (leadY - trailY) * u;

        const baseX = trailX + (shoulder.x - trailX) * u;
        const baseY = trailY + (shoulder.y - trailY) * u;

        const archBulgeX = 0.018 * Math.sin(u * Math.PI) * Math.sin(vClamped * Math.PI);
        const archBulgeY = 0.014 * Math.sin(u * Math.PI) * Math.sin(vClamped * Math.PI);

        const x = xInterp * (1 - baseMask) + baseX * baseMask + archBulgeX;
        const y = yInterp * (1 - baseMask) + baseY * baseMask + archBulgeY;

        return [side * x, y, z];
      },
      { flipWinding: side === 1, uvScale: [1.3, 0.9] },
    );
    const cPillar = new THREE.Mesh(cPillarGeo, paint);
    cPillar.castShadow = true;
    cPillar.receiveShadow = true;
    group.add(cPillar);

    // Airtight painted quarter-shoulder outer skirt filling cleanly from beltline (z ∈ [-1.74, -1.28]) into the C-pillar base
    const shoulderCapGeo = buildLoftedPatch(
      14,
      6,
      (u, v) => {
        const z = -1.74 + (-1.28 - -1.74) * u;
        const sh = evalChargerBodySidePoint(z, 1.0);
        const glassBase = evalRearGlassPoint(1.0, 0);
        const leadBase = evalChargerGreenhouseSidePoint(-1.28, 0.0);
        const innerX = glassBase[0] + (leadBase.x - glassBase[0]) * u;
        const innerY = glassBase[1] + (leadBase.y - glassBase[1]) * u;
        return [
          side * (sh.x + (innerX - sh.x) * v),
          sh.y + (innerY - sh.y) * v,
          z,
        ];
      },
      { flipWinding: side === -1, uvScale: [0.8, 0.4] },
    );
    group.add(new THREE.Mesh(shoulderCapGeo, paint));

    // Structural Rocker Sill & Widebody Side Skirt below the 4 doors
    const sillGeo = buildLoftedPatch(
      22,
      8,
      (u, v) => {
        const z = -1.08 + (0.90 - -1.08) * u;
        const p = evalChargerBodySidePoint(z, v * 0.092);
        return [side * p.x, p.y, z];
      },
      { flipWinding: side === 1, uvScale: [2.2, 0.25] },
    );
    group.add(new THREE.Mesh(sillGeo, paint));

    const jambStep = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.068, 1.94), mats.interiorDark);
    jambStep.position.set(side * 0.80, 0.20, -0.09);
    group.add(jambStep);

    for (const jZ of [CHARGER_SPECS.doorFrontZStart + 0.005, CHARGER_SPECS.doorRearZEnd - 0.005]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.62, 0.042), mats.interiorDark);
      post.position.set(side * 0.845, 0.54, jZ);
      group.add(post);
    }
  }

  // 5. Minimal Dark Silhouette Interior Tub & Low-Clearance Sealed Under-Hood Bay
  const floorpan = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.055, 4.52), mats.interiorDark);
  floorpan.position.set(0, 0.175, 0.0);
  group.add(floorpan);

  const frontBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.66, 0.08), mats.interiorDark);
  frontBulkhead.position.set(0, 0.52, 0.86);
  group.add(frontBulkhead);

  const rearBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.70, 0.08), mats.interiorDark);
  rearBulkhead.position.set(0, 0.56, -1.24);
  group.add(rearBulkhead);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.22, 0.42), mats.satinBlackTrim);
  dash.position.set(0, 0.74, 0.62);
  group.add(dash);

  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.018, 10, 24), mats.satinBlackTrim);
  steering.position.set(0.38, 0.80, 0.36);
  steering.rotation.x = -0.35;
  group.add(steering);

  for (const side of [-1, 1] as const) {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.48), mats.interiorDark);
    cushion.position.set(side * 0.38, 0.34, 0.06);
    group.add(cushion);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.12), mats.interiorDark);
    backrest.position.set(side * 0.38, 0.66, -0.18);
    backrest.rotation.x = -0.22;
    group.add(backrest);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.10), mats.satinBlackTrim);
    headrest.position.set(side * 0.38, 1.00, -0.26);
    group.add(headrest);
  }

  const rearSeat = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.44, 0.46), mats.interiorDark);
  rearSeat.position.set(0, 0.48, -0.92);
  group.add(rearSeat);

  const parcelShelf = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 0.56), mats.interiorDark);
  parcelShelf.position.set(0, 0.85, -1.48);
  group.add(parcelShelf);

  const headliner = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.024, 0.66), mats.interiorDark);
  headliner.position.set(0, 1.24, -0.34);
  group.add(headliner);

  // Under-hood dark recessed engine bay surround (cleanly tucked well below the low diving Charger nose!)
  const bayPan = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.10, 1.22), mats.interiorDark);
  bayPan.position.set(0, 0.46, 1.48);
  group.add(bayPan);

  const engineCover = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.11, 0.68), mats.satinBlackTrim);
  engineCover.position.set(0, 0.56, 1.46);
  group.add(engineCover);

  const coreSupport = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.12, 0.12), mats.satinBlackTrim);
  coreSupport.position.set(0, 0.50, 1.98);
  group.add(coreSupport);

  for (const side of [-1, 1] as const) {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 1.12), mats.satinBlackTrim);
    apron.position.set(side * 0.64, 0.55, 1.46);
    group.add(apron);
  }

  if (isPolice) {
    group.add(buildPoliceInteriorUpfit(mats));
  }

  return group;
}

/**
 * Builds the Charger Widebody Rear Clip:
 * - Distinct 80cm 3-box notched sedan trunk decklid
 * - Bold wide Gloss-Black SRT Pedestal Rear Wing Spoiler (or sleek Pursuit Lip Spoiler on DPD Police)
 * - SEPARATE `Taillights_Assembly` featuring the iconic full-width crimson LED "Racetrack" lightbar!
 * - 4-fin aggressive rear diffuser & Dual Large Round Stainless Exhaust Cannons
 */
function buildChargerRear(mats: CarMaterials, isPolice = false): {
  rearGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  glowAnchors: [number, number, number][];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Charger_Rear_Clip';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';
  const glowAnchors: [number, number, number][] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = isPolice ? mats.policeWhitePaint : mats.chargerBodyPaint;
  const zGlassBase = -1.74;

  // 1. Watertight Crowned 3-Box Sedan Trunk Decklid (80cm long muscular deck, 0.000mm stitch to rear brow & fenders!)
  const evalRearCrownOffset = (absT: number) => 0.018 * (1 - Math.pow(absT, 2.0));

  const deckGeo = buildLoftedPatch(
    40,
    18,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const tailPt = evalChargerRearHorseshoe(sU, 1.0, Z_REAR_WRAP);
      const yRear = tailPt.y + evalRearCrownOffset(absU);

      const fwdEdge = evalChargerBodySidePoint(zGlassBase, 1.0);
      const xFwd = sU * fwdEdge.x;

      const z = tailPt.z + (zGlassBase - tailPt.z) * v;
      const sideAtZ = evalChargerBodySidePoint(z, 1.0);
      const xLinear = tailPt.x + (xFwd - tailPt.x) * v;
      const edgeLock = Math.pow(absU, 2.6) * (1 - Math.pow(1 - v, 2.6));
      const x = xLinear * (1 - edgeLock) + (sU < 0 ? -1 : 1) * sideAtZ.x * edgeLock;

      const centerAtZ = evalChargerTrunkCenterY(z);
      const yCrown = sideAtZ.y + (centerAtZ - sideAtZ.y) * (1 - Math.pow(absU, 2.0));
      const y = yRear * Math.pow(1 - v, 2.4) + yCrown * (1 - Math.pow(1 - v, 2.4));
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [2.4, 1.1] },
  );
  const deckMesh = new THREE.Mesh(deckGeo, paint);
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  if (isPolice) {
    // Sleek Low-Profile Pursuit Gloss-Black Trunk Lip Spoiler (authentic Charger Pursuit aero ducktail)
    const lipPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 28; i++) {
      const t = ((i / 28) * 2 - 1) * 0.72;
      const p = evalChargerRearHorseshoe(t, 1.0, Z_REAR_WRAP);
      lipPts.push(new THREE.Vector3(p.x * 0.97, p.y + evalRearCrownOffset(Math.abs(t)) + 0.015, p.z + 0.032));
    }
    const pursuitLip = new THREE.Mesh(buildTrimTube(lipPts, 0.017, 40, 10, false), mats.glossBlackPanel);
    pursuitLip.name = 'DPD_Pursuit_Trunk_Lip_Spoiler';
    pursuitLip.castShadow = true;
    group.add(pursuitLip);
  } else {
    // Signature Charger SRT Wide Solid Double-Sided Gloss-Black Pedestal Rear Wing Spoiler!
    const spoilerGroup = new THREE.Group();
    spoilerGroup.name = 'Charger_SRT_Rear_Spoiler';
    const evalWingPt = (u: number, v: number, thicknessOffset: number): [number, number, number] => {
      const t = (u * 2 - 1) * 0.78;
      const p = evalChargerRearHorseshoe(t, 1.0, Z_REAR_WRAP);
      const chord = 0.175;
      const zOff = 0.14 - v * chord;
      const yLift = 0.056 + 0.024 * v + 0.008 * Math.sin(v * Math.PI) + 0.014 * (1 - t * t) + thicknessOffset;
      return [p.x * 0.98, p.y + evalRearCrownOffset(Math.abs(t)) + yLift, p.z + zOff];
    };
    // Top visible wing surface (normals pointing +Y upward!)
    const bladeTopGeo = buildLoftedPatch(30, 8, (u, v) => evalWingPt(u, v, 0.010), { flipWinding: false });
    const bladeTop = new THREE.Mesh(bladeTopGeo, mats.glossBlackPanel);
    bladeTop.castShadow = true;
    spoilerGroup.add(bladeTop);
    // Bottom wing surface (normals pointing -Y downward!)
    const bladeBotGeo = buildLoftedPatch(30, 8, (u, v) => evalWingPt(u, v, -0.008), { flipWinding: true });
    spoilerGroup.add(new THREE.Mesh(bladeBotGeo, mats.glossBlackPanel));
    // Crisp trailing lip edge closing the airfoil cleanly from rear view
    const bladeEdgeGeo = buildLoftedPatch(
      30,
      2,
      (u, v) => evalWingPt(u, 1.0, -0.008 + v * 0.018),
      { flipWinding: true },
    );
    spoilerGroup.add(new THREE.Mesh(bladeEdgeGeo, mats.glossBlackPanel));

    for (const px of [-0.54, 0.0, 0.54]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.068, 0.120), mats.glossBlackPanel);
      const p = evalChargerRearHorseshoe(px * 0.7, 1.0, Z_REAR_WRAP);
      leg.position.set(px, p.y + evalRearCrownOffset(Math.abs(px * 0.7)) + 0.032, p.z + 0.088);
      spoilerGroup.add(leg);
    }
    group.add(spoilerGroup);
  }

  // 2. Continuous Rounded Upper Rear Tail Lip Brow (v ∈ [0.852, 1.0], matched 0.000mm to trunk deck crown!)
  const rearUpperGeo = buildLoftedPatch(
    54,
    8,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const vv = 0.852 + v * (1.0 - 0.852);
      const pt = evalChargerRearHorseshoe(t, vv, Z_REAR_WRAP);
      const lipTuck = 0.014 * Math.pow(1 - smoothstep(0.0, 0.35, v), 1.6) * (1 - smoothstep(0.58, 0.70, absT));
      return [pt.x, pt.y + evalRearCrownOffset(absT) * v, pt.z + lipTuck];
    },
    { flipWinding: true, uvScale: [3.0, 0.3] },
  );
  group.add(new THREE.Mesh(rearUpperGeo, paint));

  // Shared smooth arched lower rear diffuser valance curve:
  // Outer corners (|t| >= 0.72 right back to z = -2.14!) extend ALL the way down to v = 0.00
  // so there is ZERO jagged square vertical drop-off notch behind the rear wheel!
  const evalDiffuserArchV = (absT: number): number => 0.275 * (1 - smoothstep(0.48, 0.74, absT));

  // 3. Continuous Sculpted Rear Bumper below Racetrack Taillight Bar (flows seamlessly from fender rocker around corners!)
  const rearBumperGeo = buildLoftedPatch(
    64,
    18,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const vLow = evalDiffuserArchV(absT);
      const vv = vLow + v * (0.586 - vLow);
      const pt = evalChargerRearHorseshoe(t, vv, Z_REAR_WRAP);

      const plateRecess =
        0.028 *
        (1 - smoothstep(0.14, 0.24, absT)) *
        smoothstep(0.20, 0.42, v) *
        (1 - smoothstep(0.74, 0.92, v));

      const topLipTuck = 0.012 * Math.pow(smoothstep(0.80, 1.0, v), 1.6) * (1 - smoothstep(0.58, 0.70, absT));
      return [pt.x, pt.y, pt.z + plateRecess + topLipTuck];
    },
    { flipWinding: true, uvScale: [3.0, 0.65] },
  );
  const rearBumper = new THREE.Mesh(rearBumperGeo, paint);
  rearBumper.castShadow = true;
  rearBumper.receiveShadow = true;
  group.add(rearBumper);

  // 4. Rounded Outer Rear Corner Cheeks (|t| ∈ [0.612, 1.0], airtight overlap with upper/lower rear bumper!)
  for (const side of [-1, 1] as const) {
    const cheekGeo = buildLoftedPatch(
      24,
      12,
      (u, v) => {
        const absT = 0.612 + (1.0 - 0.612) * u;
        const t = side * absT;
        const vv = 0.575 + v * (0.862 - 0.575);
        const pt = evalChargerRearHorseshoe(t, vv, Z_REAR_WRAP);
        const edgeRoll = 0.018 * Math.pow(1 - smoothstep(0.0, 0.24, u), 1.8);
        return [pt.x, pt.y, pt.z + edgeRoll];
      },
      { flipWinding: side === 1, uvScale: [0.9, 0.55] },
    );
    group.add(new THREE.Mesh(cheekGeo, paint));

    // Airtight side recess return wall at |t| = 0.616 closing the outer corner behind the taillight bar!
    const sideWallGeo = buildLoftedPatch(
      2,
      8,
      (u, v) => {
        const vv = 0.578 + v * (0.858 - 0.578);
        const pt = evalChargerRearHorseshoe(side * 0.616, vv, Z_REAR_WRAP);
        return [pt.x, pt.y, pt.z + 0.010 + u * 0.052];
      },
      { flipWinding: side === -1 },
    );
    group.add(new THREE.Mesh(sideWallGeo, paint));
  }

  // 5. SEPARATE PART: Iconic Dodge Charger Full-Width "Racetrack" Crimson LED Taillight Bar!
  const tailRecess = 0.056;
  const tailPanelGeo = buildLoftedPatch(
    36,
    4,
    (u, v) => {
      const t = (u * 2 - 1) * 0.625;
      const vv = 0.582 + v * (0.856 - 0.582);
      const pt = evalChargerRearHorseshoe(t, vv, Z_REAR_WRAP);
      return [pt.x, pt.y, pt.z + tailRecess];
    },
    { flipWinding: true },
  );
  const tailPanel = new THREE.Mesh(tailPanelGeo, mats.glossBlackPanel);
  tailPanel.name = 'Charger_Racetrack_Housing';
  taillightsGroup.add(tailPanel);

  // Top & bottom recess bevel walls on body
  for (const [vv, flip] of [[0.858, true], [0.582, false]] as const) {
    const wallGeo = buildLoftedPatch(
      30,
      2,
      (u, v) => {
        const t = (u * 2 - 1) * 0.625;
        const pt = evalChargerRearHorseshoe(t, vv, Z_REAR_WRAP);
        return [pt.x, pt.y, pt.z + 0.012 + v * (tailRecess - 0.010)];
      },
      { flipWinding: flip },
    );
    group.add(new THREE.Mesh(wallGeo, paint));
  }

  // Continuous Full-Width Single-Loop Crimson LED Racetrack Tube
  const racetrackPts: THREE.Vector3[] = [];
  const pushTrack = (tVal: number, vVal: number) => {
    const p = evalChargerRearHorseshoe(tVal, vVal, Z_REAR_WRAP);
    racetrackPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.042));
  };
  for (let i = 0; i <= 24; i++) {
    const t = -0.56 + (1.12 * i) / 24;
    const flare = 0.024 * smoothstep(0.28, 0.52, Math.abs(t));
    pushTrack(t, 0.775 + flare);
  }
  pushTrack(0.585, 0.770);
  pushTrack(0.592, 0.715);
  pushTrack(0.582, 0.655);
  for (let i = 0; i <= 24; i++) {
    const t = 0.56 - (1.12 * i) / 24;
    const flare = 0.024 * smoothstep(0.28, 0.52, Math.abs(t));
    pushTrack(t, 0.662 - flare);
  }
  pushTrack(-0.582, 0.655);
  pushTrack(-0.592, 0.715);
  pushTrack(-0.585, 0.770);

  const racetrackOuter = new THREE.Mesh(
    buildTrimTube(racetrackPts, 0.0145, 112, 10, true),
    mats.taillightLed,
  );
  racetrackOuter.name = 'Charger_Racetrack_LED_OuterLoop';
  taillightsGroup.add(racetrackOuter);

  // Subtle recessed twin inner red brake-light accent strips inside the outer racetrack ends
  for (const side of [-1, 1] as const) {
    const innerPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const aT = 0.36 + (0.18 * i) / 10;
      const p = evalChargerRearHorseshoe(side * aT, 0.718, Z_REAR_WRAP);
      innerPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.044));
    }
    const innerBar = new THREE.Mesh(
      buildTrimTube(innerPts, 0.010, 20, 8, false),
      mats.taillightLed,
    );
    innerBar.name = `Charger_Racetrack_InnerCore_${side === 1 ? 'L' : 'R'}`;
    taillightsGroup.add(innerBar);
  }

  // Night red glow anchors spanning the full racetrack bar
  for (const tPos of [-0.44, 0.0, 0.44]) {
    const pg = evalChargerRearHorseshoe(tPos, 0.718, Z_REAR_WRAP);
    glowAnchors.push([pg.x, pg.y, pg.z - 0.14]);
    haloPositions.push([pg.x, pg.y, pg.z + 0.014]);
  }

  // 6. Matte-Black Lower Rear Diffuser tucked cleanly INSIDE the arched painted bumper opening (ZERO notch behind tire!)
  const diffuserGeo = buildLoftedPatch(
    40,
    8,
    (u, v) => {
      const t = (u * 2 - 1) * 0.73;
      const absT = Math.abs(t);
      const vTopDiff = evalDiffuserArchV(absT) + 0.015;
      const vv = 0.01 + v * Math.max(0.02, vTopDiff - 0.01);
      const pt = evalChargerRearHorseshoe(t, vv, Z_REAR_WRAP);
      return [pt.x * 0.992, pt.y, pt.z + 0.022];
    },
    { flipWinding: true },
  );
  group.add(new THREE.Mesh(diffuserGeo, mats.satinBlackTrim));

  for (const fx of [-0.26, -0.09, 0.09, 0.26]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.15, 0.09), mats.satinBlackTrim);
    fin.position.set(fx, 0.275, CHARGER_SPECS.zRear + 0.09);
    group.add(fin);
  }

  // Iconic Charger SRT Dual Large Round Polished Stainless Exhaust Tips
  const pipeOuterGeo = new THREE.CylinderGeometry(0.064, 0.064, 0.11, 28, 1, true);
  pipeOuterGeo.rotateX(Math.PI * 0.5);
  const pipeLipGeo = new THREE.TorusGeometry(0.060, 0.008, 12, 28);
  const pipeInnerGeo = new THREE.CircleGeometry(0.056, 24);

  for (const side of [-1, 1] as const) {
    const exGroup = new THREE.Group();
    exGroup.name = `Charger_Round_Exhaust_${side === 1 ? 'L' : 'R'}`;
    const p = evalChargerRearHorseshoe(side * 0.37, 0.16, Z_REAR_WRAP);
    exGroup.position.set(p.x, 0.28, p.z + 0.032);
    exGroup.rotation.y = side * 0.08;

    const pipe = new THREE.Mesh(pipeOuterGeo, mats.exhaustChrome);
    exGroup.add(pipe);

    const lip = new THREE.Mesh(pipeLipGeo, mats.exhaustChrome);
    lip.position.z = -0.052;
    exGroup.add(lip);

    const bore = new THREE.Mesh(pipeInnerGeo, mats.exhaustInner);
    bore.position.z = -0.02;
    bore.rotation.y = Math.PI;
    exGroup.add(bore);

    group.add(exGroup);
  }

  // Rear Ruby-Red Side Markers (part of Taillights_Assembly)
  for (const side of [-1, 1] as const) {
    const p = evalChargerRearHorseshoe(side * 0.90, 0.36, Z_REAR_WRAP);
    const marker = new THREE.Group();
    marker.name = `Charger_Rear_Red_Marker_${side === 1 ? 'L' : 'R'}`;
    marker.position.set(p.x + side * 0.004, p.y, p.z);
    marker.rotation.y = side * 0.10;
    marker.add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.030, 0.106), mats.satinBlackTrim));
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.020, 0.092), mats.redMarker);
    lens.position.x = side * 0.002;
    marker.add(lens);
    taillightsGroup.add(marker);
  }

  if (isPolice) {
    group.add(buildChargerRearPoliceLivery(mats));
  }

  return { rearGroup: group, taillightsGroup, glowAnchors, haloPositions };
}

/**
 * Builds the complete 8-Part Modern Dodge Charger SRT Hellcat Widebody OR Detroit Police Pursuit Assembly:
 *   1. Car_Body_Main
 *   2. Hood_Engine_Roof (diving SRT hood + DPD hood decal on Police variant)
 *   3. Headlights_Assembly (slanted angry-eye C-LED DRL headlights + Red/Blue Push-Bumper Strobes on Police)
 *   4. Taillights_Assembly (full-width crimson LED racetrack bar + red markers)
 *   5-8. 4 separate deeply scalloped hinge-pivoted sedan doors (with non-mirrored DPD door graphics on Police)
 */
export function buildChargerVehicle(
  mats: CarMaterials,
  variant: ChargerVariant = 'widebody',
): BuiltVehicleAssembly {
  const isPolice = variant === 'detroitPolice';
  const root = new THREE.Group();
  root.name = isPolice ? 'Apex_Detroit_Police_Charger_8Parts' : 'Apex_Charger_Widebody_8Parts';

  const bodyMain = new THREE.Group();
  bodyMain.name = 'Car_Body_Main';

  for (const side of [-1, 1] as const) {
    bodyMain.add(
      buildChargerFender(
        CHARGER_SPECS.doorFrontZStart + CHARGER_SPECS.doorGap * 0.5,
        Z_FRONT_WRAP,
        CHARGER_SPECS.frontAxleZ,
        CHARGER_SPECS.frontWheelRadius,
        CHARGER_SPECS.frontArchRadius,
        side,
        mats,
        `Charger_Front_Fender_${side === 1 ? 'Left' : 'Right'}`,
        isPolice,
        true,
      ),
    );
  }

  for (const side of [-1, 1] as const) {
    bodyMain.add(
      buildChargerFender(
        Z_REAR_WRAP,
        CHARGER_SPECS.doorRearZEnd - CHARGER_SPECS.doorGap * 0.5,
        CHARGER_SPECS.rearAxleZ,
        CHARGER_SPECS.rearWheelRadius,
        CHARGER_SPECS.rearArchRadius,
        side,
        mats,
        `Charger_Rear_Quarter_${side === 1 ? 'Left' : 'Right'}`,
        isPolice,
        false,
      ),
    );
  }

  const front = buildChargerFront(mats, isPolice);
  bodyMain.add(front.fasciaGroup);
  bodyMain.add(buildChargerGreenhouse(mats, isPolice));

  const rear = buildChargerRear(mats, isPolice);
  bodyMain.add(rear.rearGroup);

  // Heavy-duty black stamped steel Pursuit wheels with mirror-chrome center hubcap on Police,
  // or signature SRT Devil's Rim Split-5-Spoke Forged Wheels + Crimson Brembo Calipers on Civilian!
  bodyMain.add(
    buildAllWheels(
      mats,
      CHARGER_WHEEL_SPECS,
      isPolice ? mats.brakeCaliper : mats.redBrakeCaliper,
      isPolice ? 'policeSteelie' : 'splitFive',
    ),
  );

  const hoodAssembly = buildChargerHood(mats, isPolice);

  const doorsMap = {} as Record<DoorId, THREE.Group>;
  const doorsList: THREE.Group[] = [];
  for (const spec of CHARGER_DOOR_SPECS) {
    const door = buildChargerSingleDoor(spec, mats, isPolice);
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
    id: isPolice ? 'chargerPolice' : 'charger',
    meta: isPolice ? VEHICLE_CATALOG.chargerPolice : VEHICLE_CATALOG.charger,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly: front.headlightsGroup,
    taillightsAssembly: rear.taillightsGroup,
    doorsMap,
    doorsList,
    doorSpecs: CHARGER_DOOR_SPECS,
    hoodHinge: CHARGER_HOOD_HINGE,
    hoodMaxOpenRad: -0.68,
    headlightBeamAnchors: front.beamAnchors,
    headlightHaloPositions: front.haloPositions,
    taillightGlowAnchors: rear.glowAnchors,
    taillightHaloPositions: rear.haloPositions,
    taillightHaloSize: [0.76, 0.28],
  };
}
