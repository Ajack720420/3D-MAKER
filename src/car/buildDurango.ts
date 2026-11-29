import * as THREE from 'three';
import { clamp01, DoorId, DoorSpec, smoothstep } from './carDimensions';
import {
  DURANGO_DOOR_SPECS,
  DURANGO_SPECS,
  DURANGO_WHEEL_SPECS,
  durangoYToBodyV,
  evalDurangoBeltY,
  evalDurangoBodySidePoint,
  evalDurangoFrontHorseshoe,
  evalDurangoGreenhouseSidePoint,
  evalDurangoHoodCenterY,
  evalDurangoRearHorseshoe,
  evalDurangoRockerY,
  evalDurangoRoofCenterY,
  evalDurangoRoofHalfWidth,
} from './durangoDimensions';
import { CarMaterials } from './materials';
import {
  buildLoftedPatch,
  buildRoundedRectRingGeometry,
  buildTrimTube,
} from './surfaceLoft';
import { buildAllWheels } from './buildWheels';
import { BuiltVehicleAssembly, VEHICLE_CATALOG } from './vehicleTypes';

const Z_FRONT_WRAP = DURANGO_SPECS.zFrontWrap;
const Z_REAR_WRAP = DURANGO_SPECS.zRearWrap;
const DURANGO_HOOD_HINGE: [number, number, number] = [0, 1.074, 0.92];

/**
 * Defines the authentic 2021-2024 Dodge Durango SRT Hellcat upper front aperture:
 * Bold slim SRT honeycomb upper grille (|t| <= 0.36) flowing seamlessly into sharp,
 * predatory wrap-around Durango LED headlights (|t| ∈ [0.36, 0.76]).
 */
function evalDurangoUpperAperture(absT: number): { vBot: number; vTop: number } {
  const wrap = smoothstep(0.36, 0.76, absT);
  const cornerTaper = smoothstep(0.58, 0.76, absT);
  return {
    vBot: 0.585 + 0.024 * wrap + 0.028 * cornerTaper,
    vTop: 0.775 + 0.025 * wrap,
  };
}

function evalDurangoArchBottomY(
  z: number,
  axleZ: number,
  archCenterY: number,
  archRadius: number,
): number {
  const baseY = evalDurangoRockerY(z);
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
 * Builds one Durango SRT Muscle SUV fender flank with exact durangoYToBodyV wheel-arch cutout,
 * rolled satin-black OEM SUV arch molding lip, and airtight wheelhouse tub.
 */
function buildDurangoFender(
  zStart: number,
  zEnd: number,
  axleZ: number,
  archCenterY: number,
  archRadius: number,
  side: 1 | -1,
  mats: CarMaterials,
  name: string,
): THREE.Group {
  const group = new THREE.Group();
  group.name = name;
  const paint = mats.durangoBodyPaint;

  const fenderGeo = buildLoftedPatch(
    72,
    28,
    (u, v) => {
      const z = zStart + (zEnd - zStart) * u;
      const beltY = evalDurangoBeltY(z);
      const bottomY = evalDurangoArchBottomY(z, axleZ, archCenterY, archRadius);
      const yTarget = bottomY + (beltY - bottomY) * v;
      const vOrig = durangoYToBodyV(z, yTarget);
      const p = evalDurangoBodySidePoint(z, vOrig);

      const inArch = Math.abs(z - axleZ) < archRadius + 0.01;
      const archEdgeRoll = inArch ? 0.008 * Math.pow(1 - smoothstep(0.0, 0.06, v), 1.6) : 0;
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

  // Rolled inward body-color/satin-black SUV wheel-arch cladding lip
  const angStart = Math.PI + 0.44;
  const angEnd = -0.44;
  const lipGeo = buildLoftedPatch(
    52,
    6,
    (u, v) => {
      const ang = angStart + (angEnd - angStart) * u;
      const z = axleZ + Math.cos(ang) * archRadius;
      const rockerY = evalDurangoRockerY(z);
      const yBase = Math.max(rockerY, archCenterY + Math.sin(ang) * archRadius);
      const p = evalDurangoBodySidePoint(z, durangoYToBodyV(z, yBase));

      const rollAng = v * Math.PI * 0.5;
      const inset = 0.006 + 0.095 * (1 - Math.cos(rollAng));
      const radialDrop = 0.012 * Math.sin(rollAng);
      const zLip = axleZ + Math.cos(ang) * (archRadius - radialDrop);
      const yLip = Math.max(rockerY - 0.004, archCenterY + Math.sin(ang) * (archRadius - radialDrop));
      return [side * (p.x - inset), yLip, zLip];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(lipGeo, paint));

  // Airtight deep matte-black SUV wheelhouse liner
  const linerGeo = buildLoftedPatch(
    48,
    3,
    (u, v) => {
      const ang = angStart + (angEnd - angStart) * u;
      const rLiner = archRadius - 0.006;
      const z = axleZ + Math.cos(ang) * rLiner;
      const rockerY = evalDurangoRockerY(z);
      const y = Math.max(rockerY - 0.004, archCenterY + Math.sin(ang) * rLiner);
      const p = evalDurangoBodySidePoint(z, durangoYToBodyV(z, y));
      const x = (p.x - 0.055) + (0.45 - (p.x - 0.055)) * v;
      return [side * x, y, z];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(linerGeo, mats.interiorDark));

  // Inner wheelwell bulkhead & tucked splash shields
  const wallGeo = new THREE.CircleGeometry(archRadius + 0.14, 32, -0.45, Math.PI + 0.9);
  wallGeo.rotateY(side === 1 ? Math.PI * 0.5 : -Math.PI * 0.5);
  const wallMesh = new THREE.Mesh(wallGeo, mats.interiorDark);
  wallMesh.position.set(side * 0.46, archCenterY, axleZ);
  group.add(wallMesh);

  for (const dir of [-1, 1] as const) {
    const shield = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.38), mats.interiorDark);
    shield.position.set(side * 0.67, archCenterY + 0.04, axleZ + dir * (archRadius - 0.015));
    group.add(shield);
  }

  return group;
}

/**
 * Builds one separate tall Dodge Durango SRT Muscle SUV door pivoted at its forward hinge.
 */
function buildDurangoSingleDoor(spec: DoorSpec, mats: CarMaterials): THREE.Group {
  const doorGroup = new THREE.Group();
  doorGroup.name = spec.nodeName;
  doorGroup.position.set(spec.hingeX, spec.hingeY, spec.hingeZ);

  const { side, zFront, zRear, hingeX, hingeY, hingeZ, isFront } = spec;
  const paint = mats.durangoBodyPaint;

  const evalDoorOuter = (u: number, v: number): [number, number, number] => {
    const z = zRear + (zFront - zRear) * u;
    const vMapped = 0.08 + v * (1.0 - 0.08);
    const p = evalDurangoBodySidePoint(z, vMapped);
    return [side * p.x - hingeX, p.y - hingeY, z - hingeZ];
  };

  // Outer sculpted SUV door skin
  const outerGeo = buildLoftedPatch(32, 26, evalDoorOuter, {
    flipWinding: side === 1,
    uvScale: [Math.abs(zFront - zRear) * 1.4, 1.2],
  });
  const outerMesh = new THREE.Mesh(outerGeo, paint);
  outerMesh.name = `${spec.nodeName}_OuterSkin`;
  outerMesh.castShadow = true;
  outerMesh.receiveShadow = true;
  doorGroup.add(outerMesh);

  // Inner door card
  const thickness = 0.072;
  const innerGeo = buildLoftedPatch(
    16,
    14,
    (u, v) => {
      const z = zRear + 0.01 + (zFront - zRear - 0.02) * u;
      const vMapped = 0.10 + v * 0.88;
      const p = evalDurangoBodySidePoint(z, vMapped);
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
        const vMapped = 0.082 + v * 0.91;
        const p = evalDurangoBodySidePoint(edgeZ, vMapped);
        return [side * (p.x - u * thickness) - hingeX, p.y - hingeY, edgeZ - hingeZ];
      },
      { flipWinding: isFrontEdge ? side === 1 : side === -1 },
    );
    doorGroup.add(new THREE.Mesh(capGeo, paint));
  }

  // Top window-sill beltline trim
  const topCapGeo = buildLoftedPatch(
    14,
    2,
    (u, v) => {
      const z = zRear + (zFront - zRear) * u;
      const p = evalDurangoBodySidePoint(z, 1.0);
      return [side * (p.x - v * thickness) - hingeX, p.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === -1 },
  );
  doorGroup.add(new THREE.Mesh(topCapGeo, mats.satinBlackTrim));

  // Flush sculpted SUV pull handle (gloss black SRT Blacktop finish)
  const handleZ = zRear + (zFront - zRear) * 0.22;
  const handlePt = evalDurangoBodySidePoint(handleZ, 0.80);
  const handleGroup = new THREE.Group();
  handleGroup.name = `${spec.nodeName}_Handle`;
  handleGroup.position.set(side * (handlePt.x + 0.009) - hingeX, handlePt.y - hingeY, handleZ - hingeZ);
  handleGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.028, 0.165), mats.glossBlackPanel));
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.036, 0.135), mats.satinBlackTrim);
  pocket.position.x = -side * 0.008;
  handleGroup.add(pocket);
  doorGroup.add(handleGroup);

  // Sleek curved modern SUV door window glass tracking the curved A-pillar flush
  const glassGeo = buildLoftedPatch(
    22,
    12,
    (u, v) => {
      const z = zRear + 0.014 + (zFront - zRear - 0.028) * u;
      const topFrac = isFront ? 0.96 * smoothstep(DURANGO_SPECS.doorFrontZStart + 0.01, DURANGO_SPECS.doorFrontZStart - 0.06, z) : 0.96;
      const gh = evalDurangoGreenhouseSidePoint(z, v * Math.max(0.08, topFrac));
      return [side * (gh.x - 0.014) - hingeX, gh.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === 1 },
  );
  const glassMesh = new THREE.Mesh(glassGeo, mats.tintedGlass);
  glassMesh.name = `${spec.nodeName}_WindowGlass`;
  glassMesh.renderOrder = 2;
  doorGroup.add(glassMesh);

  // Gloss-black upright SUV B/C-pillar applique trim on door edges
  const pillarEdges = isFront ? [zRear + 0.020] : [zFront - 0.020, zRear + 0.020];
  for (const pZ of pillarEdges) {
    const pillarPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const gh = evalDurangoGreenhouseSidePoint(pZ, (i / 8) * 0.96);
      pillarPts.push(new THREE.Vector3(side * (gh.x - 0.003) - hingeX, gh.y - hingeY, pZ - hingeZ));
    }
    doorGroup.add(new THREE.Mesh(buildTrimTube(pillarPts, 0.019, 14, 6), mats.glossBlackPanel));
  }

  // Sculpted aerodynamic Dodge Durango SUV side mirrors on front doors
  if (isFront) {
    const mZ = zFront - 0.19;
    const mBase = evalDurangoBodySidePoint(mZ, 0.95);
    const mirrorGroup = new THREE.Group();
    mirrorGroup.name = `${spec.nodeName}_SideMirror`;
    mirrorGroup.position.set(side * mBase.x - hingeX, mBase.y + 0.012 - hingeY, mZ - hingeZ);

    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.11, 14), mats.satinBlackTrim);
    stalk.position.set(side * 0.048, 0.024, -0.010);
    stalk.rotation.z = side * -1.18;
    mirrorGroup.add(stalk);

    const capGeo = new THREE.SphereGeometry(0.068, 22, 16);
    capGeo.scale(1.48, 0.84, 1.06);
    const cap = new THREE.Mesh(capGeo, paint);
    cap.position.set(side * 0.132, 0.064, -0.024);
    cap.rotation.y = side * -0.14;
    cap.castShadow = true;
    mirrorGroup.add(cap);

    const lowerShellGeo = new THREE.SphereGeometry(0.064, 18, 12);
    lowerShellGeo.scale(1.42, 0.50, 1.02);
    const lowerShell = new THREE.Mesh(lowerShellGeo, mats.satinBlackTrim);
    lowerShell.position.set(side * 0.132, 0.044, -0.022);
    lowerShell.rotation.y = side * -0.14;
    mirrorGroup.add(lowerShell);

    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.056, 20), mats.chromeTrim);
    glass.scale.set(1.38, 0.78, 1);
    glass.position.set(side * 0.132, 0.064, -0.092);
    glass.rotation.y = Math.PI + side * 0.16;
    mirrorGroup.add(glass);

    doorGroup.add(mirrorGroup);
  }

  return doorGroup;
}

/**
 * SEPARATE PART: Dodge Durango SRT Hellcat Performance Hood (`Hood_Engine_Roof`)
 * Sculpted muscular SUV hood with wide center cold-air intake scoop & dual flush recessed heat extractors!
 */
function buildDurangoHood(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Hood_Engine_Roof';
  group.position.set(...DURANGO_HOOD_HINGE);

  const localRoot = new THREE.Group();
  localRoot.name = 'Hood_Engine_Roof_Geometry';
  localRoot.position.set(-DURANGO_HOOD_HINGE[0], -DURANGO_HOOD_HINGE[1], -DURANGO_HOOD_HINGE[2]);
  group.add(localRoot);

  const zCowl = 0.92;
  const paint = mats.durangoBodyPaint;

  const evalHoodSurfaceY = (z: number, absU: number, v: number): number => {
    const sideAtZ = evalDurangoBodySidePoint(z, 1.0);
    const centerAtZ = evalDurangoHoodCenterY(z);
    const yCrown = sideAtZ.y + (centerAtZ - sideAtZ.y) * (1 - Math.pow(absU, 2.0));
    const frontRoll = -0.020 * Math.pow(smoothstep(0.82, 1.0, v), 1.65) * (1 - Math.pow(absU, 2.8));

    // Bold Durango SRT Hellcat center power dome & cold-air scoop ridge
    const domeLong = smoothstep(0.08, 0.28, v) * (1 - smoothstep(0.68, 0.88, v));
    const domeWidth = Math.pow(1 - smoothstep(0.16, 0.34, absU), 1.4);
    const powerBulge = 0.032 * domeLong * domeWidth;

    // Crisp Durango SRT hood character lines
    const speedCrease =
      0.008 *
      smoothstep(0.10, 0.26, v) *
      (1 - smoothstep(0.76, 0.94, v)) *
      Math.exp(-Math.pow((absU - 0.35) / 0.045, 2));

    // Recessed cold-air intake throat opening forward into the SRT dome
    const scoopDip =
      -0.020 *
      smoothstep(0.56, 0.65, v) *
      (1 - smoothstep(0.74, 0.83, v)) *
      (1 - smoothstep(0.13, 0.22, absU));

    // Twin flush recessed SRT heat-extractor pockets
    const ventPocket =
      -0.016 *
      smoothstep(0.28, 0.35, v) *
      (1 - smoothstep(0.58, 0.65, v)) *
      smoothstep(0.38, 0.44, absU) *
      (1 - smoothstep(0.56, 0.62, absU));

    return yCrown + frontRoll + powerBulge + speedCrease + scoopDip + ventPocket;
  };

  const hoodGeo = buildLoftedPatch(
    54,
    34,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);

      const cowlEdge = evalDurangoBodySidePoint(zCowl, 1.0);
      const xRear = sU * cowlEdge.x;

      const nosePt = evalDurangoFrontHorseshoe(sU, 1.0, Z_FRONT_WRAP);
      const z = zCowl + (nosePt.z - zCowl) * v;
      const sideAtZ = evalDurangoBodySidePoint(z, 1.0);
      const xLinear = xRear + (nosePt.x - xRear) * v;
      const edgeLock = Math.pow(absU, 2.8) * (1 - Math.pow(v, 2.8));
      const x = xLinear * (1 - edgeLock) + (sU < 0 ? -1 : 1) * sideAtZ.x * edgeLock;

      const y = evalHoodSurfaceY(z, absU, v);
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [2.6, 2.4] },
  );

  const hoodMesh = new THREE.Mesh(hoodGeo, paint);
  hoodMesh.name = 'Durango_Hood_Panel';
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  localRoot.add(hoodMesh);

  // Matte-black underside hood insulation liner
  const underside = new THREE.Mesh(hoodGeo.clone().translate(0, -0.014, 0), mats.interiorDark);
  underside.name = 'Durango_Hood_Underside';
  localRoot.add(underside);

  // Flush-recessed SRT Cold-Air Center Hood Scoop Honeycomb Throat
  const nacaZ = 1.98;
  const nacaV = clamp01((nacaZ - zCowl) / (DURANGO_SPECS.zFront - zCowl));
  const nacaY = evalHoodSurfaceY(nacaZ, 0, nacaV) + 0.009;
  const nacaBezel = new THREE.Mesh(
    buildRoundedRectRingGeometry(0.40, 0.028, 0.011, 0.005, 1.8),
    mats.satinBlackTrim,
  );
  nacaBezel.position.set(0, nacaY, nacaZ);
  nacaBezel.rotation.x = 0.20;
  localRoot.add(nacaBezel);

  const nacaMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.024), mats.honeycombGrille);
  nacaMesh.position.set(0, nacaY, nacaZ - 0.006);
  nacaMesh.rotation.x = 0.20;
  localRoot.add(nacaMesh);

  // Dual Flush-Recessed Durango SRT Heat Extractors (strictly recessed, zero sticking-out fins!)
  for (const side of [-1, 1] as const) {
    const ventGroup = new THREE.Group();
    ventGroup.name = `Durango_Hood_Heat_Extractor_${side === 1 ? 'L' : 'R'}`;
    const vx = side * 0.45;

    const ventInsertGeo = buildLoftedPatch(
      6,
      10,
      (u, v) => {
        const sU = u * 2 - 1;
        const z = 1.44 + v * 0.44;
        const x = vx + sU * 0.068 + side * (v - 0.5) * 0.020;
        const sideAtZ = evalDurangoBodySidePoint(z, 1.0);
        const absU = clamp01(Math.abs(x) / Math.max(0.2, sideAtZ.x));
        const yBase = sideAtZ.y + (evalDurangoHoodCenterY(z) - sideAtZ.y) * (1 - Math.pow(absU, 2.0));
        return [x, yBase - 0.010, z];
      },
      { flipWinding: true, uvScale: [0.8, 1.2] },
    );
    ventGroup.add(new THREE.Mesh(ventInsertGeo, mats.honeycombGrille));

    for (let k = 0; k < 4; k++) {
      const t = (k + 0.5) / 4;
      const z = 1.48 + t * 0.36;
      const x = vx + side * (t - 0.5) * 0.016;
      const sideAtZ = evalDurangoBodySidePoint(z, 1.0);
      const absU = clamp01(Math.abs(x) / Math.max(0.2, sideAtZ.x));
      const yBase = sideAtZ.y + (evalDurangoHoodCenterY(z) - sideAtZ.y) * (1 - Math.pow(absU, 2.0));

      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.005, 0.020), mats.glossBlackPanel);
      slat.position.set(x, yBase - 0.008, z);
      slat.rotation.set(0.10, side * 0.05, side * -0.05);
      ventGroup.add(slat);
    }
    localRoot.add(ventGroup);
  }

  return group;
}

/**
 * Builds the unmistakable 2021-2024 Dodge Durango SRT Hellcat Front Fascia + SEPARATE `Headlights_Assembly`:
 * - Commanding tall SUV nose with aggressive slim upper honeycomb SRT grille
 * - Sharp wrap-around Durango LED headlights with crisp white perimeter/L-shaped DRLs & dual projectors
 * - Bold continuous body-color horizontal bumper crossbar
 * - Massive wide lower trapezoidal honeycomb radiator intake + vertical cold-air corner fog-lamp ducts
 * - Sculpted satin-black lower SUV chin spoiler
 */
function buildDurangoFront(mats: CarMaterials): {
  fasciaGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  beamAnchors: { position: [number, number, number]; target: [number, number, number] }[];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Durango_Front_Fascia';

  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';
  const beamAnchors: { position: [number, number, number]; target: [number, number, number] }[] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = mats.durangoBodyPaint;

  // 1. Bold Tall Upper SUV Nose Brow
  const upperBrowGeo = buildLoftedPatch(
    64,
    12,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const { vTop } = evalDurangoUpperAperture(absT);
      const vv = vTop + v * (1.0 - vTop);
      const pt = evalDurangoFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      const lipTuck = -0.016 * Math.pow(1 - smoothstep(0.0, 0.35, v), 1.6) * (1 - smoothstep(0.72, 0.84, absT));
      return [pt.x, pt.y, pt.z + lipTuck];
    },
    { flipWinding: false, uvScale: [3.2, 0.4] },
  );
  const upperBrow = new THREE.Mesh(upperBrowGeo, paint);
  upperBrow.castShadow = true;
  upperBrow.receiveShadow = true;
  group.add(upperBrow);

  // 2. Muscular Durango SRT Lower SUV Bumper with massive trapezoidal radiator mouth & corner cold-air intakes
  const lowerBumperGeo = buildLoftedPatch(
    72,
    24,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const { vBot } = evalDurangoUpperAperture(absT);
      const vv = v * vBot;
      const pt = evalDurangoFrontHorseshoe(t, vv, Z_FRONT_WRAP);

      // Wide Durango SRT Hellcat trapezoidal lower grille (wider at bottom like Hellcat!)
      const mouthVert = smoothstep(0.12, 0.21, vv) * (1 - smoothstep(0.41, 0.48, vv));
      const trapHalfT = 0.44 - 0.08 * clamp01((vv - 0.12) / (0.46 - 0.12));
      const mouthCenter = 1 - smoothstep(trapHalfT - 0.04, trapHalfT + 0.03, absT);

      // Bold outer cold-air / LED fog-lamp corner pockets
      const sideDuct =
        smoothstep(0.49, 0.53, absT) *
        (1 - smoothstep(0.65, 0.70, absT)) *
        smoothstep(0.14, 0.22, vv) *
        (1 - smoothstep(0.42, 0.49, vv));

      const recess = 0.095 * Math.max(mouthVert * mouthCenter, sideDuct);

      // Bold continuous Durango SRT horizontal bumper crossbar
      const crossbarRidge =
        0.020 *
        Math.exp(-Math.pow((vv - 0.505) / 0.055, 2)) *
        (1 - smoothstep(0.68, 0.90, absT));

      const chinLip = 0.022 * Math.exp(-Math.pow((vv - 0.06) / 0.070, 2)) * (1 - smoothstep(0.70, 0.94, absT));
      const topLipTuck = -0.015 * Math.pow(smoothstep(0.84, 1.0, v), 1.6) * (1 - smoothstep(0.72, 0.84, absT));

      return [pt.x, pt.y, pt.z + crossbarRidge + chinLip - recess + topLipTuck];
    },
    { flipWinding: false, uvScale: [3.2, 0.85] },
  );
  const lowerBumper = new THREE.Mesh(lowerBumperGeo, paint);
  lowerBumper.castShadow = true;
  lowerBumper.receiveShadow = true;
  group.add(lowerBumper);

  // 3. Outer Front Cheeks flanking the wrap-around Durango headlights (|t| ∈ [0.755, 1.0])
  for (const side of [-1, 1] as const) {
    const cheekGeo = buildLoftedPatch(
      18,
      12,
      (u, v) => {
        const absT = 0.755 + (1.0 - 0.755) * u;
        const t = side * absT;
        const { vBot, vTop } = evalDurangoUpperAperture(absT);
        const vv = (vBot - 0.005) + v * (vTop - vBot + 0.010);
        const pt = evalDurangoFrontHorseshoe(t, vv, Z_FRONT_WRAP);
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

  // 4. Recessed Bold Durango SRT Upper Honeycomb Grille + Satin-Black Perimeter Frame
  const grilleRecess = 0.086;
  const upperGrilleBack = buildLoftedPatch(
    44,
    4,
    (u, v) => {
      const t = (u * 2 - 1) * 0.764;
      const { vBot, vTop } = evalDurangoUpperAperture(Math.abs(t));
      const vv = vBot + v * (vTop - vBot);
      const pt = evalDurangoFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      const a = Math.abs(t);
      const insetX = (t < 0 ? -1 : 1) * grilleRecess * 0.54 * Math.pow(a, 2.2);
      const insetZ = grilleRecess * (1 - 0.42 * Math.pow(a, 2.0));
      return [pt.x - insetX, pt.y, pt.z - insetZ];
    },
    { flipWinding: false },
  );
  group.add(new THREE.Mesh(upperGrilleBack, mats.glossBlackPanel));

  // Center Durango SRT honeycomb upper grille mesh (|t| <= 0.365)
  const upperGrilleMeshGeo = buildLoftedPatch(
    28,
    4,
    (u, v) => {
      const t = (u * 2 - 1) * 0.365;
      const { vBot, vTop } = evalDurangoUpperAperture(Math.abs(t));
      const vv = (vBot + 0.008) + v * (vTop - vBot - 0.016);
      const pt = evalDurangoFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      return [pt.x, pt.y, pt.z - 0.044];
    },
    { flipWinding: false, uvScale: [2.6, 0.65] },
  );
  group.add(new THREE.Mesh(upperGrilleMeshGeo, mats.honeycombGrille));

  // Signature Durango SRT Blacktop Upper Grille Outer Surround Trim
  const grilleRingPts: THREE.Vector3[] = [];
  const pushGrillePt = (tVal: number, fracV: number) => {
    const { vBot, vTop } = evalDurangoUpperAperture(Math.abs(tVal));
    const vv = vBot + (vTop - vBot) * fracV;
    const p = evalDurangoFrontHorseshoe(tVal, vv, Z_FRONT_WRAP);
    grilleRingPts.push(new THREE.Vector3(p.x, p.y, p.z - 0.032));
  };
  for (let i = 0; i <= 10; i++) pushGrillePt(-0.35 + (0.70 * i) / 10, 0.08);
  pushGrillePt(0.36, 0.50);
  for (let i = 0; i <= 10; i++) pushGrillePt(0.35 - (0.70 * i) / 10, 0.92);
  pushGrillePt(-0.36, 0.50);
  group.add(new THREE.Mesh(buildTrimTube(grilleRingPts, 0.012, 56, 8, true), mats.glossBlackPanel));

  // Top & Bottom bevel walls inside upper grille/headlight opening
  for (const [isTop, flip] of [[true, false], [false, true]] as const) {
    const wallGeo = buildLoftedPatch(
      42,
      2,
      (u, v) => {
        const t = (u * 2 - 1) * 0.764;
        const a = Math.abs(t);
        const ap = evalDurangoUpperAperture(a);
        const vv = isTop ? ap.vTop : ap.vBot;
        const pt = evalDurangoFrontHorseshoe(t, vv, Z_FRONT_WRAP);
        const insetX = (t < 0 ? -1 : 1) * (0.006 + v * (grilleRecess * 0.52)) * Math.pow(a, 2.2);
        const insetZ = (0.008 + v * (grilleRecess - 0.008)) * (1 - 0.42 * Math.pow(a, 2.0));
        return [pt.x - insetX, pt.y, pt.z - insetZ];
      },
      { flipWinding: flip },
    );
    group.add(new THREE.Mesh(wallGeo, paint));
  }

  // 5. SEPARATE PART: 2021-2024 Dodge Durango SRT Slim Aggressive LED Headlights
  const projectorGeo = new THREE.CylinderGeometry(0.028, 0.032, 0.022, 22);
  projectorGeo.rotateX(Math.PI * 0.5);

  for (const side of [-1, 1] as const) {
    const lampGroup = new THREE.Group();
    lampGroup.name = `Durango_Headlight_${side === 1 ? 'L' : 'R'}`;

    const pInner = evalDurangoFrontHorseshoe(side * 0.38, 0.68, Z_FRONT_WRAP);
    const pOuter = evalDurangoFrontHorseshoe(side * 0.64, 0.70, Z_FRONT_WRAP);
    const yaw = Math.atan2(pOuter.z - pInner.z, Math.abs(pOuter.x - pInner.x));

    // Smoked blacked-out Durango headlight bucket
    const housingGeo = buildLoftedPatch(
      24,
      6,
      (u, v) => {
        const aT = 0.365 + u * (0.758 - 0.365);
        const { vBot, vTop } = evalDurangoUpperAperture(aT);
        const vv = (vBot + 0.007) + v * (vTop - vBot - 0.014);
        const p = evalDurangoFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        const insetX = side * 0.036 * Math.pow(aT, 2.2);
        const insetZ = 0.064 * (1 - 0.40 * Math.pow(aT, 2.0));
        return [p.x - insetX, p.y, p.z - insetZ];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(housingGeo, mats.glossBlackPanel));

    // Iconic 2021+ Dodge Durango Sharp Perimeter / L-Bracket White LED DRL Signature!
    const drlPts: THREE.Vector3[] = [];
    const pushDrl = (aT: number, fracV: number) => {
      const { vBot, vTop } = evalDurangoUpperAperture(aT);
      const vv = vBot + (vTop - vBot) * fracV;
      const p = evalDurangoFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
      const insetX = side * 0.016 * Math.pow(aT, 2.2);
      const insetZ = 0.026 * (1 - 0.40 * Math.pow(aT, 2.0));
      drlPts.push(new THREE.Vector3(p.x - insetX, p.y, p.z - insetZ));
    };
    // Crisp closed angry-eye Durango perimeter LED signature (sharp inner diagonal + long upper/lower bars!)
    pushDrl(0.382, 0.22);
    pushDrl(0.490, 0.14);
    pushDrl(0.610, 0.16);
    pushDrl(0.702, 0.24);
    pushDrl(0.735, 0.54);
    pushDrl(0.695, 0.86);
    pushDrl(0.580, 0.88);
    pushDrl(0.460, 0.86);
    pushDrl(0.376, 0.78);

    const drlTube = new THREE.Mesh(
      buildTrimTube(drlPts, 0.009, 54, 8, false),
      mats.headlightLed,
    );
    drlTube.name = `Durango_DRL_Strip_${side === 1 ? 'L' : 'R'}`;
    lampGroup.add(drlTube);

    // Outer amber corner turn-signal reflector strip
    const amberPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 4; k++) {
      const aT = 0.702 + (k / 4) * 0.044;
      const { vBot, vTop } = evalDurangoUpperAperture(aT);
      const p = evalDurangoFrontHorseshoe(side * aT, (vBot + vTop) * 0.52, Z_FRONT_WRAP);
      amberPts.push(new THREE.Vector3(p.x - side * 0.012, p.y, p.z - 0.016));
    }
    lampGroup.add(new THREE.Mesh(buildTrimTube(amberPts, 0.0075, 14, 6, false), mats.amberMarker));

    // Dual recessed LED projectors inside each Durango SRT headlight!
    for (const projT of [0.475, 0.595]) {
      const apProj = evalDurangoUpperAperture(projT);
      const projPos = evalDurangoFrontHorseshoe(side * projT, (apProj.vBot + apProj.vTop) * 0.5, Z_FRONT_WRAP);
      const proj = new THREE.Mesh(projectorGeo, mats.headlightLens);
      proj.position.set(projPos.x, projPos.y, projPos.z - 0.052);
      proj.rotation.y = side * yaw * 0.72;
      lampGroup.add(proj);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.020, 14, 12), mats.headlightLed);
      bulb.position.set(projPos.x, projPos.y, projPos.z - 0.042);
      lampGroup.add(bulb);
    }

    // Crisp lower corner LED Fog-Lamp strip nestled inside each cold-air corner intake!
    const fogP = evalDurangoFrontHorseshoe(side * 0.575, 0.28, Z_FRONT_WRAP);
    const fogBar = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.018, 0.016), mats.headlightLed);
    fogBar.position.set(fogP.x, fogP.y, fogP.z - 0.058);
    fogBar.rotation.y = side * -0.35;
    lampGroup.add(fogBar);

    headlightsGroup.add(lampGroup);

    // Night beam & halo anchors
    const apBeam = evalDurangoUpperAperture(0.51);
    const beamPos = evalDurangoFrontHorseshoe(side * 0.51, (apBeam.vBot + apBeam.vTop) * 0.5, Z_FRONT_WRAP);
    beamAnchors.push({
      position: [beamPos.x, beamPos.y, beamPos.z + 0.02],
      target: [beamPos.x * 1.12, 0.02, beamPos.z + 7.0],
    });
    haloPositions.push([beamPos.x, beamPos.y, beamPos.z - 0.010]);
    const apOuter = evalDurangoUpperAperture(0.635);
    const pOuterHalo = evalDurangoFrontHorseshoe(side * 0.635, (apOuter.vBot + apOuter.vTop) * 0.5, Z_FRONT_WRAP);
    haloPositions.push([pOuterHalo.x, pOuterHalo.y, pOuterHalo.z - 0.010]);
  }

  // 6. Massive Trapezoidal Lower Radiator Honeycomb Grille + Corner Cold-Air Intakes
  const lowerMouthBackGeo = buildLoftedPatch(
    28,
    6,
    (u, v) => {
      const vv = 0.12 + v * (0.45 - 0.12);
      const trapHalfT = 0.435 - 0.075 * v;
      const t = (u * 2 - 1) * trapHalfT;
      const p = evalDurangoFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      return [p.x, p.y, p.z - 0.074];
    },
    { flipWinding: false, uvScale: [3.2, 0.95] },
  );
  group.add(new THREE.Mesh(lowerMouthBackGeo, mats.honeycombGrille));

  // Crisp satin-black perimeter surround framing the lower trapezoidal radiator mouth
  const mouthTrimPts: THREE.Vector3[] = [];
  const pushMouth = (tVal: number, vVal: number) => {
    const p = evalDurangoFrontHorseshoe(tVal, vVal, Z_FRONT_WRAP);
    mouthTrimPts.push(new THREE.Vector3(p.x, p.y, p.z - 0.034));
  };
  for (let i = 0; i <= 12; i++) pushMouth(-0.435 + (0.87 * i) / 12, 0.13);
  pushMouth(0.415, 0.25);
  pushMouth(0.365, 0.43);
  for (let i = 0; i <= 12; i++) pushMouth(0.355 - (0.71 * i) / 12, 0.44);
  pushMouth(-0.365, 0.43);
  pushMouth(-0.415, 0.25);
  group.add(new THREE.Mesh(buildTrimTube(mouthTrimPts, 0.012, 64, 8, true), mats.satinBlackTrim));

  for (const side of [-1, 1] as const) {
    const ductBackGeo = buildLoftedPatch(
      10,
      4,
      (u, v) => {
        const aT = 0.505 + u * (0.67 - 0.505);
        const vv = 0.14 + v * (0.44 - 0.14);
        const p = evalDurangoFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        return [p.x, p.y, p.z - 0.076];
      },
      { flipWinding: side === -1, uvScale: [0.85, 0.65] },
    );
    group.add(new THREE.Mesh(ductBackGeo, mats.honeycombGrille));
  }

  // Sculpted Satin-Black Lower SUV Front Aero Valance / Chin Spoiler
  const chinPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * 2 - 1;
    const p = evalDurangoFrontHorseshoe(t, 0.015, Z_FRONT_WRAP);
    chinPts.push(new THREE.Vector3(p.x * 0.996, p.y - 0.006, p.z + 0.024 * (1 - Math.abs(t) * 0.55)));
  }
  group.add(new THREE.Mesh(buildTrimTube(chinPts, 0.019, 48, 8), mats.satinBlackTrim));

  // Front Amber Side Markers
  for (const side of [-1, 1] as const) {
    const p = evalDurangoFrontHorseshoe(side * 0.92, 0.34, Z_FRONT_WRAP);
    const marker = new THREE.Group();
    marker.name = `Durango_Front_Amber_Marker_${side === 1 ? 'L' : 'R'}`;
    marker.position.set(p.x + side * 0.004, p.y, p.z);
    marker.rotation.y = side * -0.10;
    marker.add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.114), mats.satinBlackTrim));
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.098), mats.amberMarker);
    lens.position.x = side * 0.002;
    marker.add(lens);
    headlightsGroup.add(marker);
  }

  return { fasciaGroup: group, headlightsGroup, beamAnchors, haloPositions };
}

/**
 * Builds the unmistakable tall 2-Box Dodge Durango SRT Muscle SUV Greenhouse:
 * - Long crowned Octane Red SUV roof with anodized satin-black longitudinal roof rails + shark-fin antenna
 * - Tall raked SUV windshield + body-color A-pillars
 * - Elongated 3rd-row rear quarter SUV windows (z ∈ [-0.98, -2.06]) + sleek blacked-out D-pillars
 * - Integrated high-mounted rear liftgate roof spoiler + steeply angled SUV rear tailgate window
 * - 3-Row dark SUV interior silhouette + sealed under-hood SRT engine bay
 */
function buildDurangoGreenhouse(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Durango_SUV_Greenhouse';

  const paint = mats.durangoBodyPaint;

  // 1. Sleek Modern Arched Performance-SUV Roof Panel (z ∈ [-1.98, +0.06])
  const zRearRoof = -1.98;
  const zWsHeader = 0.06;
  const roofGeo = buildLoftedPatch(
    34,
    30,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const z = zRearRoof + (zWsHeader - zRearRoof) * v;
      const halfW = evalDurangoRoofHalfWidth(z);
      const x = sU * halfW;
      const centerY = evalDurangoRoofCenterY(z);
      const crownDrop = 0.028 * absU * absU + 0.018 * Math.pow(smoothstep(0.76, 1.0, absU), 1.8);
      return [x, centerY - crownDrop, z];
    },
    { flipWinding: true, uvScale: [1.9, 2.8] },
  );
  const roofMesh = new THREE.Mesh(roofGeo, paint);
  roofMesh.name = 'Durango_Roof_Panel';
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // Signature Dodge Durango Gloss-Black Shark-Fin Roof Antenna
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.030, 0.064, 8), mats.glossBlackPanel);
  fin.scale.set(0.42, 1.0, 1.9);
  fin.rotation.x = -0.34;
  fin.position.set(0, evalDurangoRoofCenterY(-1.68) + 0.020, -1.68);
  group.add(fin);

  // Integrated Sweeping Modern SUV Liftgate Aero Spoiler (z ∈ [-1.94, -2.24])
  const evalRoofSpoilerPt = (u: number, v: number, yOff: number): [number, number, number] => {
    const sU = u * 2 - 1;
    const absU = Math.abs(sU);
    const z = -1.94 - v * 0.29;
    const halfW = evalDurangoRoofHalfWidth(zRearRoof) * (0.99 - 0.055 * v);
    const x = sU * halfW;
    const baseRoofY = evalDurangoRoofCenterY(zRearRoof) - 0.028 * absU * absU;
    const y = baseRoofY - 0.028 * v + yOff;
    return [x, y, z];
  };
  const spTop = new THREE.Mesh(
    buildLoftedPatch(24, 6, (u, v) => evalRoofSpoilerPt(u, v, 0.013), { flipWinding: false }),
    paint,
  );
  spTop.castShadow = true;
  group.add(spTop);
  group.add(
    new THREE.Mesh(
      buildLoftedPatch(24, 6, (u, v) => evalRoofSpoilerPt(u, v, -0.022), { flipWinding: true }),
      mats.glossBlackPanel,
    ),
  );
  group.add(
    new THREE.Mesh(
      buildLoftedPatch(24, 2, (u, v) => evalRoofSpoilerPt(u, 1.0, -0.022 + v * 0.035), { flipWinding: true }),
      paint,
    ),
  );
  // Subtle LED 3rd center high-mount stop lamp bar inside the SUV roof spoiler lip
  const chmsl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.015, 0.014), mats.taillightLed);
  chmsl.position.set(0, evalDurangoRoofCenterY(zRearRoof) - 0.030, -2.232);
  group.add(chmsl);

  // 2. Sleekly Raked Curved Modern SUV Windshield (z ∈ [+0.06, +0.96])
  const wsGeo = buildLoftedPatch(
    28,
    18,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const z = zWsHeader + (0.96 - zWsHeader) * v;
      const halfW = evalDurangoRoofHalfWidth(z) - 0.012;
      const x = sU * halfW;
      const y = evalDurangoRoofCenterY(z) - 0.008 - 0.032 * absU * absU;
      const zCurve = z - 0.062 * absU * absU;
      return [x, y, zCurve];
    },
    { flipWinding: true },
  );
  const wsMesh = new THREE.Mesh(wsGeo, mats.tintedGlass);
  wsMesh.renderOrder = 2;
  group.add(wsMesh);

  // 3. Sporty Fast-Raked Modern Dodge Durango Rear Liftgate Glass (z ∈ [-2.52, -1.98])
  const evalLiftgateGlassPt = (sU: number, v: number): [number, number, number] => {
    const absU = Math.abs(sU);
    const botPt = evalDurangoRearHorseshoe(sU * 0.72, 1.0, Z_REAR_WRAP);
    const topHalfW = evalDurangoRoofHalfWidth(zRearRoof) - 0.038;
    const topX = sU * topHalfW;
    const topY = evalDurangoRoofCenterY(zRearRoof) - 0.024 - 0.028 * absU * absU;
    const topZ = zRearRoof - 0.018 - 0.038 * (1 - absU * absU);

    // Subtle modern curved vertical crown on rear liftgate glass
    const crownOut = -0.022 * Math.sin(v * Math.PI) * (1 - 0.45 * absU * absU);
    const x = botPt.x + (topX - botPt.x) * v;
    const botY = botPt.y + 0.014 * (1 - absU * absU);
    const y = botY + (topY - botY) * v;
    const z = botPt.z + (topZ - botPt.z) * v + crownOut;
    return [x, y, z];
  };

  const rearGlassGeo = buildLoftedPatch(26, 14, (u, v) => evalLiftgateGlassPt(u * 2 - 1, v), {
    flipWinding: false,
  });
  const rearGlassMat = new THREE.MeshPhysicalMaterial({
    name: 'Durango_Liftgate_Privacy_Glass',
    color: new THREE.Color('#07090d'),
    metalness: 0.06,
    roughness: 0.14,
    clearcoat: 0.35,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    envMapIntensity: 0.45,
    side: THREE.DoubleSide,
  });
  const rearGlass = new THREE.Mesh(rearGlassGeo, rearGlassMat);
  rearGlass.renderOrder = 2;
  group.add(rearGlass);

  // Rear liftgate wiper arm at base of SUV glass
  const wiperPivot = evalLiftgateGlassPt(0.0, 0.06);
  const wiperArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.015, 0.014), mats.satinBlackTrim);
  wiperArm.position.set(wiperPivot[0] + 0.14, wiperPivot[1] + 0.02, wiperPivot[2] - 0.016);
  wiperArm.rotation.z = 0.08;
  group.add(wiperArm);

  // 4. Flush Modern Low-Profile Roof Channels, Curved A-Pillars, Sweeping 3rd-Row DLO & Sculpted D-Pillars
  for (const side of [-1, 1] as const) {
    // Sleek modern flush low-profile satin-black aero roof rails (hugging roof arch with zero boxy stilts!)
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const z = -1.88 + (-0.06 - -1.88) * t;
      const rx = evalDurangoRoofHalfWidth(z) - 0.056;
      const endDrop = 0.010 * (1 - Math.sin(t * Math.PI));
      const ry = evalDurangoRoofCenterY(z) - 0.002 - endDrop;
      railPts.push(new THREE.Vector3(side * rx, ry, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(railPts, 0.012, 28, 8), mats.glossBlackPanel));

    // Continuous sweeping body-color A-pillar flowing seamlessly into the upper cant-rail (ZERO sharp corner elbow!)
    const pillarArchPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
      const z = 0.96 + (zRearRoof - 0.96) * (i / 32);
      const wsCurve = z > zWsHeader ? 0.036 * Math.pow(clamp01((z - zWsHeader) / (0.96 - zWsHeader)), 1.2) : 0;
      pillarArchPts.push(
        new THREE.Vector3(
          side * evalDurangoRoofHalfWidth(z),
          evalDurangoRoofCenterY(z) - 0.032,
          z - wsCurve,
        ),
      );
    }
    group.add(new THREE.Mesh(buildTrimTube(pillarArchPts, 0.023, 44, 10), paint));

    // Sleek Modern Sweeping 3rd-Row Rear Quarter SUV Privacy Window (curved D-pillar rake + subtle bottom kick-up!)
    // Smooth Hofmeister-inspired curve: z = -2.06 at beltline sweeping forward to z = -1.84 at roof rail
    const evalDLeadZ = (vFrac: number): number => -2.06 + 0.22 * Math.pow(clamp01(vFrac), 0.92);
    const qtrGlassGeo = buildLoftedPatch(
      20,
      12,
      (u, v) => {
        // Subtle modern upward DLO beltline kick-up toward the rear D-pillar!
        const kickUp = 0.065 * Math.pow(1 - u, 1.85);
        const vFrac = kickUp + v * (0.96 - kickUp);
        const zRearLim = evalDLeadZ(vFrac);
        const zFrontLim = -0.97;
        const z = zRearLim + (zFrontLim - zRearLim) * u;
        const p = evalDurangoGreenhouseSidePoint(z, vFrac);
        return [side * (p.x - 0.012), p.y, z];
      },
      { flipWinding: side === 1 },
    );
    const qtrGlass = new THREE.Mesh(qtrGlassGeo, rearGlassMat);
    qtrGlass.renderOrder = 2;
    group.add(qtrGlass);

    // Body-color lower wedge fillet beneath the upswept 3rd-row window kick-up (seamless modern DLO haunch!)
    const kickFilletGeo = buildLoftedPatch(
      14,
      4,
      (u, v) => {
        const kickUp = 0.068 * Math.pow(1 - u, 1.85);
        const vFrac = v * kickUp;
        const zRearLim = evalDLeadZ(vFrac);
        const zFrontLim = -0.97;
        const z = zRearLim + (zFrontLim - zRearLim) * u;
        const p = evalDurangoGreenhouseSidePoint(z, vFrac);
        return [side * (p.x - 0.002), p.y, z];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(kickFilletGeo, paint));

    // Sleek gloss-black side window surround molding tracing the continuous curved modern DLO arch flush with A-pillar
    const zSurroundRear = evalDLeadZ(0.96);
    const surroundPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 28; i++) {
      const z = 0.90 + (zSurroundRear - 0.90) * (i / 28);
      const topF = 0.96 * smoothstep(0.92, 0.84, z);
      const p = evalDurangoGreenhouseSidePoint(z, Math.max(0.06, topF));
      surroundPts.push(new THREE.Vector3(side * (p.x + 0.002), p.y - 0.003, z));
    }
    for (let i = 1; i <= 8; i++) {
      const vFrac = 0.96 - (0.96 - 0.065) * (i / 8);
      const z = evalDLeadZ(vFrac);
      const p = evalDurangoGreenhouseSidePoint(z, vFrac);
      surroundPts.push(new THREE.Vector3(side * (p.x + 0.002), p.y, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(surroundPts, 0.0085, 64, 8), mats.glossBlackPanel));

    // Sculpted Athletic Body-Color Modern Dodge Durango SUV D-Pillar Corner Wrap (true convex Bezier corner!)
    const dPillarGeo = buildLoftedPatch(
      16,
      16,
      (u, v) => {
        const vC = clamp01(v);
        const zSide = evalDLeadZ(vC * 0.98);
        const pSide = evalDurangoGreenhouseSidePoint(zSide, vC * 0.98);
        const pBack = evalLiftgateGlassPt(side * 1.0, vC);

        const xSide = side * pSide.x;
        const xBack = pBack[0];
        const zBack = pBack[2];

        const cornerWeight = 0.76;
        const cx = (1 - cornerWeight) * xBack + cornerWeight * xSide;
        const cz = (1 - cornerWeight) * zSide + cornerWeight * zBack;
        const omt = 1 - u;
        const x = omt * omt * xSide + 2 * omt * u * cx + u * u * xBack;
        const z = omt * omt * zSide + 2 * omt * u * cz + u * u * zBack;
        const y = pSide.y + (pBack[1] - pSide.y) * u;
        return [x, y, z];
      },
      { flipWinding: side === -1, uvScale: [0.85, 1.0] },
    );
    const dPillar = new THREE.Mesh(dPillarGeo, paint);
    dPillar.castShadow = true;
    dPillar.receiveShadow = true;
    group.add(dPillar);

    // Lower body-color D-pillar quarter shoulder fillet sealing cleanly onto rear fender corner
    const dBaseGeo = buildLoftedPatch(
      12,
      4,
      (u, v) => {
        const absT = 0.72 + (1.0 - 0.72) * u;
        const pt = evalDurangoRearHorseshoe(side * absT, 1.0, Z_REAR_WRAP);
        const topPt = evalDurangoGreenhouseSidePoint(Math.max(Z_REAR_WRAP, pt.z), 0.04);
        return [
          pt.x + (side * topPt.x - pt.x) * v * 0.28,
          pt.y + 0.024 * v,
          pt.z,
        ];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(dBaseGeo, paint));

    // Structural B & C-pillar internal posts
    for (const pZ of [DURANGO_SPECS.doorSplitZ, DURANGO_SPECS.doorRearZEnd - 0.005]) {
      const pPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 8; i++) {
        const p = evalDurangoGreenhouseSidePoint(pZ, i / 8);
        pPts.push(new THREE.Vector3(side * (p.x - 0.030), p.y, pZ));
      }
      group.add(new THREE.Mesh(buildTrimTube(pPts, 0.022, 12, 6), mats.interiorDark));

      const lowerPost = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.74, 0.064), mats.interiorDark);
      lowerPost.position.set(side * 0.80, 0.62, pZ);
      group.add(lowerPost);
    }

    // Structural Rocker Sill & Satin-Black SUV Running-Board Lower Trim below the 4 doors
    const sillGeo = buildLoftedPatch(
      22,
      8,
      (u, v) => {
        const z = -1.04 + (0.96 - -1.04) * u;
        const p = evalDurangoBodySidePoint(z, v * 0.09);
        return [side * p.x, p.y, z];
      },
      { flipWinding: side === 1, uvScale: [2.2, 0.25] },
    );
    group.add(new THREE.Mesh(sillGeo, paint));

    const jambStep = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 1.96), mats.interiorDark);
    jambStep.position.set(side * 0.78, 0.28, -0.04);
    group.add(jambStep);

    const frontJamb = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.72, 0.042), mats.interiorDark);
    frontJamb.position.set(side * 0.80, 0.62, DURANGO_SPECS.doorFrontZStart + 0.005);
    group.add(frontJamb);
  }

  // 5. Dark 3-Row SUV Interior Silhouette & Recessed SRT Under-Hood Engine Bay
  const floorpan = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.065, 4.50), mats.interiorDark);
  floorpan.position.set(0, 0.25, 0.0);
  group.add(floorpan);

  const frontBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.78, 0.08), mats.interiorDark);
  frontBulkhead.position.set(0, 0.66, 0.90);
  group.add(frontBulkhead);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.26, 0.44), mats.satinBlackTrim);
  dash.position.set(0, 0.94, 0.64);
  group.add(dash);

  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.019, 10, 24), mats.satinBlackTrim);
  steering.position.set(0.40, 1.02, 0.36);
  steering.rotation.x = -0.32;
  group.add(steering);

  // Row 1 & Row 2 SUV Captain Chairs
  for (const rowZ of [0.06, -0.82]) {
    for (const side of [-1, 1] as const) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.48), mats.interiorDark);
      cushion.position.set(side * 0.40, 0.50, rowZ);
      group.add(cushion);

      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.12), mats.interiorDark);
      backrest.position.set(side * 0.40, 0.88, rowZ - 0.22);
      backrest.rotation.x = -0.16;
      group.add(backrest);

      const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.10), mats.satinBlackTrim);
      headrest.position.set(side * 0.40, 1.28, rowZ - 0.28);
      group.add(headrest);
    }
  }

  // Row 3 SUV Rear Bench Seat
  const row3 = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.56, 0.44), mats.interiorDark);
  row3.position.set(0, 0.72, -1.72);
  group.add(row3);

  const headliner = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.024, 1.72), mats.interiorDark);
  headliner.position.set(0, 1.555, -0.94);
  group.add(headliner);

  // Under-hood dark recessed engine bay surround (cleanly beneath hinged Durango SRT hood!)
  const bayPan = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.12, 1.26), mats.interiorDark);
  bayPan.position.set(0, 0.60, 1.54);
  group.add(bayPan);

  const superchargerCover = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.72), mats.satinBlackTrim);
  superchargerCover.position.set(0, 0.73, 1.52);
  group.add(superchargerCover);

  const coreSupport = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.14, 0.12), mats.satinBlackTrim);
  coreSupport.position.set(0, 0.66, 2.04);
  group.add(coreSupport);

  for (const side of [-1, 1] as const) {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 1.16), mats.satinBlackTrim);
    apron.position.set(side * 0.66, 0.70, 1.52);
    group.add(apron);
  }

  return group;
}

/**
 * Builds the unmistakable Dodge Durango SRT Hellcat Upright Rear Liftgate & Bumper
 * + SEPARATE `Taillights_Assembly`:
 * - Iconic full-width glowing crimson LED "Racetrack" Liftgate Tail Lamp Bar
 * - Continuous smooth arched rear bumper valance (ZERO vertical drop-off behind rear tires!)
 * - Matte-black SRT lower rear diffuser with 4 fins + Dual 4" polished stainless exhaust cannons
 */
function buildDurangoRear(mats: CarMaterials): {
  rearGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  glowAnchors: [number, number, number][];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Durango_Rear_Liftgate';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';
  const glowAnchors: [number, number, number][] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = mats.durangoBodyPaint;

  // 1. Upper Liftgate Header below rear glass (v ∈ [0.85, 1.0])
  const rearUpperGeo = buildLoftedPatch(
    54,
    8,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const vv = 0.85 + v * 0.15;
      const pt = evalDurangoRearHorseshoe(t, vv, Z_REAR_WRAP);
      const crown = 0.014 * (1 - absT * absT) * v;
      const lipTuck = 0.014 * Math.pow(1 - smoothstep(0.0, 0.35, v), 1.6) * (1 - smoothstep(0.62, 0.74, absT));
      return [pt.x, pt.y + crown, pt.z + lipTuck];
    },
    { flipWinding: true, uvScale: [3.2, 0.35] },
  );
  group.add(new THREE.Mesh(rearUpperGeo, paint));

  // Shared smooth arched lower rear diffuser valance curve: outer corners drop seamlessly to v = 0.00!
  const evalDiffuserArchV = (absT: number): number => 0.255 * (1 - smoothstep(0.48, 0.74, absT));

  // 2. Sculpted Continuous Rear Liftgate Lower Panel & Rear SUV Bumper
  const rearBumperGeo = buildLoftedPatch(
    64,
    20,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const vLow = evalDiffuserArchV(absT);
      const vv = vLow + v * (0.605 - vLow);
      const pt = evalDurangoRearHorseshoe(t, vv, Z_REAR_WRAP);

      // Clean Durango rear license-plate pocket below the full-width racetrack lightbar
      const plateRecess =
        0.032 *
        (1 - smoothstep(0.14, 0.24, absT)) *
        smoothstep(0.28, 0.46, v) *
        (1 - smoothstep(0.76, 0.92, v));

      // Crisp horizontal SUV bumper step shelf
      const bumperShelf =
        -0.022 *
        Math.exp(-Math.pow((vv - 0.31) / 0.075, 2)) *
        (1 - smoothstep(0.72, 0.92, absT));

      const topLipTuck = 0.012 * Math.pow(smoothstep(0.80, 1.0, v), 1.6) * (1 - smoothstep(0.62, 0.74, absT));
      return [pt.x, pt.y, pt.z + plateRecess + bumperShelf + topLipTuck];
    },
    { flipWinding: true, uvScale: [3.2, 0.75] },
  );
  const rearBumper = new THREE.Mesh(rearBumperGeo, paint);
  rearBumper.castShadow = true;
  rearBumper.receiveShadow = true;
  group.add(rearBumper);

  // 3. Rounded Outer Rear Corner Cheeks flanking the Durango racetrack bar (|t| ∈ [0.64, 1.0])
  for (const side of [-1, 1] as const) {
    const cheekGeo = buildLoftedPatch(
      22,
      12,
      (u, v) => {
        const absT = 0.64 + (1.0 - 0.64) * u;
        const t = side * absT;
        const vv = 0.598 + v * (0.858 - 0.598);
        const pt = evalDurangoRearHorseshoe(t, vv, Z_REAR_WRAP);
        const edgeRoll = 0.018 * Math.pow(1 - smoothstep(0.0, 0.24, u), 1.8);
        return [pt.x, pt.y, pt.z + edgeRoll];
      },
      { flipWinding: side === 1, uvScale: [0.9, 0.55] },
    );
    group.add(new THREE.Mesh(cheekGeo, paint));

    const sideWallGeo = buildLoftedPatch(
      2,
      8,
      (u, v) => {
        const vv = 0.600 + v * (0.856 - 0.600);
        const pt = evalDurangoRearHorseshoe(side * 0.644, vv, Z_REAR_WRAP);
        return [pt.x, pt.y, pt.z + 0.010 + u * 0.052];
      },
      { flipWinding: side === -1 },
    );
    group.add(new THREE.Mesh(sideWallGeo, paint));
  }

  // 4. SEPARATE PART: Iconic Dodge Durango Full-Width Glowing Crimson LED "Racetrack" Liftgate Light Bar!
  const tailRecess = 0.054;
  const tailPanelGeo = buildLoftedPatch(
    38,
    4,
    (u, v) => {
      const t = (u * 2 - 1) * 0.652;
      const vv = 0.602 + v * (0.852 - 0.602);
      const pt = evalDurangoRearHorseshoe(t, vv, Z_REAR_WRAP);
      return [pt.x, pt.y, pt.z + tailRecess];
    },
    { flipWinding: true },
  );
  const tailPanel = new THREE.Mesh(tailPanelGeo, mats.glossBlackPanel);
  tailPanel.name = 'Durango_Racetrack_Housing';
  taillightsGroup.add(tailPanel);

  // Top & bottom recess bevel walls
  for (const [vv, flip] of [[0.854, true], [0.602, false]] as const) {
    const wallGeo = buildLoftedPatch(
      32,
      2,
      (u, v) => {
        const t = (u * 2 - 1) * 0.652;
        const pt = evalDurangoRearHorseshoe(t, vv, Z_REAR_WRAP);
        return [pt.x, pt.y, pt.z + 0.012 + v * (tailRecess - 0.010)];
      },
      { flipWinding: flip },
    );
    group.add(new THREE.Mesh(wallGeo, paint));
  }

  // Iconic Dodge Durango Continuous 192-LED Crimson Racetrack Perimeter Loop (taller outer wings!)
  const racetrackPts: THREE.Vector3[] = [];
  const pushTrack = (tVal: number, vVal: number) => {
    const p = evalDurangoRearHorseshoe(tVal, vVal, Z_REAR_WRAP);
    racetrackPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.040));
  };
  for (let i = 0; i <= 26; i++) {
    const t = -0.58 + (1.16 * i) / 26;
    const wingFlare = 0.032 * smoothstep(0.28, 0.56, Math.abs(t));
    pushTrack(t, 0.772 + wingFlare);
  }
  pushTrack(0.612, 0.785);
  pushTrack(0.620, 0.725);
  pushTrack(0.610, 0.660);
  for (let i = 0; i <= 26; i++) {
    const t = 0.58 - (1.16 * i) / 26;
    const wingFlare = 0.032 * smoothstep(0.28, 0.56, Math.abs(t));
    pushTrack(t, 0.676 - wingFlare);
  }
  pushTrack(-0.610, 0.660);
  pushTrack(-0.620, 0.725);
  pushTrack(-0.612, 0.785);

  const racetrackOuter = new THREE.Mesh(
    buildTrimTube(racetrackPts, 0.0155, 118, 10, true),
    mats.taillightLed,
  );
  racetrackOuter.name = 'Durango_Racetrack_LED_OuterLoop';
  taillightsGroup.add(racetrackOuter);

  // Twin inner crimson brake-light cores inside the flared outer Durango lamp wings
  for (const side of [-1, 1] as const) {
    const innerPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const aT = 0.38 + (0.19 * i) / 10;
      const p = evalDurangoRearHorseshoe(side * aT, 0.724, Z_REAR_WRAP);
      innerPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.042));
    }
    taillightsGroup.add(new THREE.Mesh(buildTrimTube(innerPts, 0.011, 20, 8, false), mats.taillightLed));
  }

  // Night red glow anchors spanning the full SUV racetrack bar
  for (const tPos of [-0.46, 0.0, 0.46]) {
    const pg = evalDurangoRearHorseshoe(tPos, 0.724, Z_REAR_WRAP);
    glowAnchors.push([pg.x, pg.y, pg.z - 0.14]);
    haloPositions.push([pg.x, pg.y, pg.z + 0.014]);
  }

  // 5. Matte-Black Lower SUV SRT Diffuser Valance tucked cleanly INSIDE the arched painted bumper!
  const diffuserGeo = buildLoftedPatch(
    40,
    8,
    (u, v) => {
      const t = (u * 2 - 1) * 0.73;
      const absT = Math.abs(t);
      const vTopDiff = evalDiffuserArchV(absT) + 0.015;
      const vv = 0.01 + v * Math.max(0.02, vTopDiff - 0.01);
      const pt = evalDurangoRearHorseshoe(t, vv, Z_REAR_WRAP);
      return [pt.x * 0.992, pt.y, pt.z + 0.022];
    },
    { flipWinding: true },
  );
  group.add(new THREE.Mesh(diffuserGeo, mats.satinBlackTrim));

  for (const fx of [-0.26, -0.09, 0.09, 0.26]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.16, 0.095), mats.satinBlackTrim);
    fin.position.set(fx, 0.34, DURANGO_SPECS.zRear + 0.06);
    group.add(fin);
  }

  // Bold Dodge Durango SRT Dual 4-Inch Round Polished Stainless Exhaust Tips
  const pipeOuterGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.12, 28, 1, true);
  pipeOuterGeo.rotateX(Math.PI * 0.5);
  const pipeLipGeo = new THREE.TorusGeometry(0.064, 0.008, 12, 28);
  const pipeInnerGeo = new THREE.CircleGeometry(0.060, 24);

  for (const side of [-1, 1] as const) {
    const exGroup = new THREE.Group();
    exGroup.name = `Durango_Round_Exhaust_${side === 1 ? 'L' : 'R'}`;
    const p = evalDurangoRearHorseshoe(side * 0.42, 0.14, Z_REAR_WRAP);
    exGroup.position.set(p.x, 0.34, p.z + 0.026);
    exGroup.rotation.y = side * 0.07;

    exGroup.add(new THREE.Mesh(pipeOuterGeo, mats.exhaustChrome));
    const lip = new THREE.Mesh(pipeLipGeo, mats.exhaustChrome);
    lip.position.z = -0.056;
    exGroup.add(lip);

    const bore = new THREE.Mesh(pipeInnerGeo, mats.exhaustInner);
    bore.position.z = -0.02;
    bore.rotation.y = Math.PI;
    exGroup.add(bore);

    group.add(exGroup);
  }

  // Rear Ruby-Red Side Markers
  for (const side of [-1, 1] as const) {
    const p = evalDurangoRearHorseshoe(side * 0.90, 0.34, Z_REAR_WRAP);
    const marker = new THREE.Group();
    marker.name = `Durango_Rear_Red_Marker_${side === 1 ? 'L' : 'R'}`;
    marker.position.set(p.x + side * 0.004, p.y, p.z);
    marker.rotation.y = side * 0.09;
    marker.add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.110), mats.satinBlackTrim));
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.094), mats.redMarker);
    lens.position.x = side * 0.002;
    marker.add(lens);
    taillightsGroup.add(marker);
  }

  return { rearGroup: group, taillightsGroup, glowAnchors, haloPositions };
}

/**
 * Builds the complete 8-Part 2021-2024 Dodge Durango SRT Hellcat Muscle SUV Assembly:
 *   1. Car_Body_Main
 *   2. Hood_Engine_Roof (SRT cold-air scoop + flush dual heat extractors)
 *   3. Headlights_Assembly (slim angled perimeter LED DRLs + dual projectors + fog lamps + amber markers)
 *   4. Taillights_Assembly (full-width glowing crimson LED racetrack liftgate bar + red markers)
 *   5-8. 4 separate hinged tall SUV doors
 */
export function buildDurangoVehicle(mats: CarMaterials): BuiltVehicleAssembly {
  const root = new THREE.Group();
  root.name = 'Apex_Durango_SRT_8Parts';

  const bodyMain = new THREE.Group();
  bodyMain.name = 'Car_Body_Main';

  for (const side of [-1, 1] as const) {
    bodyMain.add(
      buildDurangoFender(
        DURANGO_SPECS.doorFrontZStart + DURANGO_SPECS.doorGap * 0.5,
        Z_FRONT_WRAP,
        DURANGO_SPECS.frontAxleZ,
        DURANGO_SPECS.frontWheelRadius,
        DURANGO_SPECS.frontArchRadius,
        side,
        mats,
        `Durango_Front_Fender_${side === 1 ? 'Left' : 'Right'}`,
      ),
    );
  }

  for (const side of [-1, 1] as const) {
    bodyMain.add(
      buildDurangoFender(
        Z_REAR_WRAP,
        DURANGO_SPECS.doorRearZEnd - DURANGO_SPECS.doorGap * 0.5,
        DURANGO_SPECS.rearAxleZ,
        DURANGO_SPECS.rearWheelRadius,
        DURANGO_SPECS.rearArchRadius,
        side,
        mats,
        `Durango_Rear_Quarter_${side === 1 ? 'Left' : 'Right'}`,
      ),
    );
  }

  const front = buildDurangoFront(mats);
  bodyMain.add(front.fasciaGroup);
  bodyMain.add(buildDurangoGreenhouse(mats));

  const rear = buildDurangoRear(mats);
  bodyMain.add(rear.rearGroup);

  // 20-Inch Satin-Black Split-5-Spoke SRT Forged SUV Wheels + Crimson 6-Piston Brembo Calipers!
  bodyMain.add(buildAllWheels(mats, DURANGO_WHEEL_SPECS, mats.redBrakeCaliper, 'splitFive'));

  const hoodAssembly = buildDurangoHood(mats);

  const doorsMap = {} as Record<DoorId, THREE.Group>;
  const doorsList: THREE.Group[] = [];
  for (const spec of DURANGO_DOOR_SPECS) {
    const door = buildDurangoSingleDoor(spec, mats);
    doorsMap[spec.id] = door;
    doorsList.push(door);
  }

  root.add(bodyMain);
  root.add(hoodAssembly);
  root.add(front.headlightsGroup);
  root.add(rear.taillightsGroup);
  for (const d of doorsList) {
    root.add(d);
  }

  return {
    id: 'durango',
    meta: VEHICLE_CATALOG.durango,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly: front.headlightsGroup,
    taillightsAssembly: rear.taillightsGroup,
    doorsMap,
    doorsList,
    doorSpecs: DURANGO_DOOR_SPECS,
    hoodHinge: DURANGO_HOOD_HINGE,
    hoodMaxOpenRad: -0.68,
    headlightBeamAnchors: front.beamAnchors,
    headlightHaloPositions: front.haloPositions,
    taillightGlowAnchors: rear.glowAnchors,
    taillightHaloPositions: rear.haloPositions,
    taillightHaloSize: [1.05, 0.44],
  };
}
