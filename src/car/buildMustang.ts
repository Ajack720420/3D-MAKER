import * as THREE from 'three';
import { clamp01, DoorId, DoorSpec, smoothstep } from './carDimensions';
import {
  MUSTANG_DOOR_SPECS,
  MUSTANG_SPECS,
  MUSTANG_WHEEL_SPECS,
  evalMustangBeltY,
  evalMustangBodySidePoint,
  evalMustangFrontHorseshoe,
  evalMustangGreenhouseSidePoint,
  evalMustangHoodCenterY,
  evalMustangRearHorseshoe,
  evalMustangRockerY,
  evalMustangRoofCenterY,
  evalMustangRoofHalfWidth,
  mustangYToBodyV,
} from './mustangDimensions';
import { CarMaterials } from './materials';
import {
  applyAnalyticSideNormals,
  buildLoftedPatch,
  buildRadialFenderGeometry,
  buildTrimTube,
  snapHorseshoeEdgeNormals,
} from './surfaceLoft';
import { buildAllWheels } from './buildWheels';
import { BuiltVehicleAssembly, VEHICLE_CATALOG } from './vehicleTypes';

const Z_FRONT_WRAP = MUSTANG_SPECS.zFrontWrap;
const Z_REAR_WRAP = MUSTANG_SPECS.zRearWrap;
const MUSTANG_HOOD_HINGE: [number, number, number] = [0, 0.964, 0.82];

/**
 * Defines the unmistakable 2024-2025 S650 Ford Mustang Dark Horse upper front aperture:
 * Bold hexagonal upper honeycomb grille (|t| <= 0.42) seamlessly flanked by ultra-slim,
 * sharp predatory tri-bar LED headlights (|t| ∈ [0.42, 0.78]).
 */
function evalMustangUpperAperture(absT: number): { vBot: number; vTop: number } {
  const isLamp = smoothstep(0.39, 0.46, absT);
  const outerPinch = smoothstep(0.62, 0.78, absT);
  return {
    // Grille drops deeper in center (hexagonal Mustang mouth), slimming sharply into the tri-bar headlights!
    vBot: 0.465 + 0.165 * isLamp + 0.032 * outerPinch,
    vTop: 0.775 + 0.030 * isLamp - 0.012 * outerPinch,
  };
}

/**
 * Builds one S650 Mustang Class-A sculpted fender flank with radial-concentric circular wheel-arch
 * topology (zero vertical cliff ripples!), exact analytical surface normals, flush rolled fender lip,
 * and airtight matte-black wheelhouse tub.
 */
function buildMustangFender(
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
  const paint = mats.mustangBodyPaint;

  const { geo: fenderGeo, angRear, angFront } = buildRadialFenderGeometry({
    zStart,
    zEnd,
    axleZ,
    archCenterY,
    archRadius,
    side,
    evalBeltY: evalMustangBeltY,
    evalRockerY: evalMustangRockerY,
    evalSidePt: evalMustangBodySidePoint,
    yToV: mustangYToBodyV,
  });

  const fenderMesh = new THREE.Mesh(fenderGeo, paint);
  fenderMesh.name = `${name}_Skin`;
  fenderMesh.castShadow = true;
  fenderMesh.receiveShadow = true;
  group.add(fenderMesh);

  // Rolled inward fender wheel-arch lip aligned EXACTLY to angRear..angFront (zero stray lip below rocker!)
  const lipGeo = buildLoftedPatch(
    52,
    6,
    (u, v) => {
      const ang = angRear + (angFront - angRear) * u;
      const z = axleZ + Math.cos(ang) * archRadius;
      const rockerY = evalMustangRockerY(z);
      const yBase = Math.max(rockerY, archCenterY + Math.sin(ang) * archRadius);
      const p = evalMustangBodySidePoint(z, mustangYToBodyV(z, yBase));

      const rollAng = v * Math.PI * 0.5;
      const inset = 0.006 + 0.088 * (1 - Math.cos(rollAng));
      const radialDrop = 0.008 * Math.sin(rollAng);
      const zLip = axleZ + Math.cos(ang) * (archRadius - radialDrop);
      const yLip = Math.max(rockerY, archCenterY + Math.sin(ang) * (archRadius - radialDrop));
      return [side * (p.x - inset), yLip, zLip];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(lipGeo, paint));

  // Airtight deep matte-black wheelhouse liner matching angRear..angFront
  const linerGeo = buildLoftedPatch(
    48,
    3,
    (u, v) => {
      const ang = angRear + (angFront - angRear) * u;
      const rLiner = archRadius - 0.005;
      const z = axleZ + Math.cos(ang) * rLiner;
      const rockerY = evalMustangRockerY(z);
      const y = Math.max(rockerY, archCenterY + Math.sin(ang) * rLiner);
      const p = evalMustangBodySidePoint(z, mustangYToBodyV(z, y));
      const x = (p.x - 0.052) + (0.44 - (p.x - 0.052)) * v;
      return [side * x, y, z];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(linerGeo, mats.interiorDark));

  // Inner wheelwell bulkhead & splash shields
  const wallGeo = new THREE.CircleGeometry(archRadius + 0.12, 32, -0.45, Math.PI + 0.9);
  wallGeo.rotateY(side === 1 ? Math.PI * 0.5 : -Math.PI * 0.5);
  const wallMesh = new THREE.Mesh(wallGeo, mats.interiorDark);
  wallMesh.position.set(side * 0.45, archCenterY, axleZ);
  group.add(wallMesh);

  for (const dir of [-1, 1] as const) {
    const shield = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.34), mats.interiorDark);
    shield.position.set(side * 0.64, archCenterY + 0.03, axleZ + dir * (archRadius - 0.015));
    group.add(shield);
  }

  return group;
}

/**
 * Builds one separate hinged S650 Mustang Fastback door pivoted at its forward hinge.
 */
function buildMustangSingleDoor(spec: DoorSpec, mats: CarMaterials): THREE.Group {
  const doorGroup = new THREE.Group();
  doorGroup.name = spec.nodeName;
  doorGroup.position.set(spec.hingeX, spec.hingeY, spec.hingeZ);

  const { side, zFront, zRear, hingeX, hingeY, hingeZ, isFront } = spec;
  const paint = mats.mustangBodyPaint;

  const evalDoorOuter = (u: number, v: number): [number, number, number] => {
    const z = zRear + (zFront - zRear) * u;
    const vMapped = 0.08 + v * (1.0 - 0.08);
    const p = evalMustangBodySidePoint(z, vMapped);
    return [side * p.x - hingeX, p.y - hingeY, z - hingeZ];
  };

  // Sculpted outer door skin with exact analytical Class-A side normals (zero seam across door/fender gaps!)
  const outerGeo = buildLoftedPatch(32, 26, evalDoorOuter, {
    flipWinding: side === 1,
    uvScale: [Math.abs(zFront - zRear) * 1.5, 1.2],
  });
  applyAnalyticSideNormals(outerGeo, evalMustangBodySidePoint, mustangYToBodyV, side, [hingeX, hingeY, hingeZ]);
  const outerMesh = new THREE.Mesh(outerGeo, paint);
  outerMesh.name = `${spec.nodeName}_OuterSkin`;
  outerMesh.castShadow = true;
  outerMesh.receiveShadow = true;
  doorGroup.add(outerMesh);

  // Inner door card
  const thickness = 0.068;
  const innerGeo = buildLoftedPatch(
    16,
    14,
    (u, v) => {
      const z = zRear + 0.01 + (zFront - zRear - 0.02) * u;
      const vMapped = 0.10 + v * 0.88;
      const p = evalMustangBodySidePoint(z, vMapped);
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
        const p = evalMustangBodySidePoint(edgeZ, vMapped);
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
      const p = evalMustangBodySidePoint(z, 1.0);
      return [side * (p.x - v * thickness) - hingeX, p.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === -1 },
  );
  doorGroup.add(new THREE.Mesh(topCapGeo, mats.satinBlackTrim));

  // Body-color sleek Mustang pull handle on front doors (subtle flush black handle on rear seam)
  if (isFront) {
    const handleZ = zRear + (zFront - zRear) * 0.18;
    const handlePt = evalMustangBodySidePoint(handleZ, 0.78);
    const handleGroup = new THREE.Group();
    handleGroup.name = `${spec.nodeName}_Handle`;
    handleGroup.position.set(side * (handlePt.x + 0.008) - hingeX, handlePt.y - hingeY, handleZ - hingeZ);
    handleGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, 0.155), paint));
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.032, 0.125), mats.satinBlackTrim);
    pocket.position.x = -side * 0.008;
    handleGroup.add(pocket);
    doorGroup.add(handleGroup);
  }

  // Sleek frameless-look curved fastback door window glass tracking A-pillar & curved fastback roof flush!
  const glassGeo = buildLoftedPatch(
    22,
    12,
    (u, v) => {
      const z = zRear + 0.012 + (zFront - zRear - 0.024) * u;
      const topFrac = isFront
        ? 0.96 * smoothstep(MUSTANG_SPECS.doorFrontZStart + 0.01, MUSTANG_SPECS.doorFrontZStart - 0.06, z)
        : 0.96;
      const gh = evalMustangGreenhouseSidePoint(z, v * Math.max(0.08, topFrac));
      return [side * (gh.x - 0.012) - hingeX, gh.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === 1 },
  );
  const glassMesh = new THREE.Mesh(glassGeo, mats.tintedGlass);
  glassMesh.name = `${spec.nodeName}_WindowGlass`;
  glassMesh.renderOrder = 2;
  doorGroup.add(glassMesh);

  // Ultra-slim flush gloss-black B-pillar divider strip so side glass reads as one continuous fastback sweep
  if (isFront) {
    const pZ = zRear + 0.012;
    const pillarPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const gh = evalMustangGreenhouseSidePoint(pZ, (i / 8) * 0.95);
      pillarPts.push(new THREE.Vector3(side * (gh.x - 0.008) - hingeX, gh.y - hingeY, pZ - hingeZ));
    }
    doorGroup.add(new THREE.Mesh(buildTrimTube(pillarPts, 0.009, 14, 6), mats.glossBlackPanel));
  }

  // Sculpted aerodynamic S650 Mustang door-mounted side mirrors on front doors
  if (isFront) {
    const mZ = zFront - 0.22;
    const mBase = evalMustangBodySidePoint(mZ, 0.94);
    const mirrorGroup = new THREE.Group();
    mirrorGroup.name = `${spec.nodeName}_SideMirror`;
    mirrorGroup.position.set(side * mBase.x - hingeX, mBase.y + 0.008 - hingeY, mZ - hingeZ);

    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.020, 0.10, 14), mats.satinBlackTrim);
    stalk.position.set(side * 0.044, 0.022, -0.010);
    stalk.rotation.z = side * -1.16;
    mirrorGroup.add(stalk);

    const capGeo = new THREE.SphereGeometry(0.058, 22, 16);
    capGeo.scale(1.56, 0.78, 1.08);
    const cap = new THREE.Mesh(capGeo, mats.glossBlackPanel);
    cap.position.set(side * 0.118, 0.056, -0.022);
    cap.rotation.y = side * -0.18;
    cap.castShadow = true;
    mirrorGroup.add(cap);

    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.046, 18), mats.chromeTrim);
    glass.scale.set(1.42, 0.72, 1);
    glass.position.set(side * 0.118, 0.056, -0.082);
    glass.rotation.y = Math.PI + side * 0.18;
    mirrorGroup.add(glass);

    doorGroup.add(mirrorGroup);
  }

  return doorGroup;
}

/**
 * SEPARATE PART: Long Sculpted S650 Mustang Dark Horse Performance Hood (`Hood_Engine_Roof`)
 * Classic 1.61m long pony-car hood with twin sculpted power creases & wide center gloss-black heat extractor!
 */
function buildMustangHood(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Hood_Engine_Roof';
  group.position.set(...MUSTANG_HOOD_HINGE);

  const localRoot = new THREE.Group();
  localRoot.name = 'Hood_Engine_Roof_Geometry';
  localRoot.position.set(-MUSTANG_HOOD_HINGE[0], -MUSTANG_HOOD_HINGE[1], -MUSTANG_HOOD_HINGE[2]);
  group.add(localRoot);

  const zCowl = 0.82;
  const paint = mats.mustangBodyPaint;

  const evalHoodSurfaceY = (z: number, absU: number, v: number): number => {
    const sideAtZ = evalMustangBodySidePoint(z, 1.0);
    const centerAtZ = evalMustangHoodCenterY(z);
    const yCrown = sideAtZ.y + (centerAtZ - sideAtZ.y) * (1 - Math.pow(absU, 1.9));
    const frontRoll = -0.022 * Math.pow(smoothstep(0.82, 1.0, v), 1.6) * (1 - Math.pow(absU, 2.6));

    // Signature S650 Mustang raised center power dome & sharp twin converging speed ridges
    const domeLong = smoothstep(0.06, 0.24, v) * (1 - smoothstep(0.74, 0.94, v));
    const domeWidth = Math.pow(1 - smoothstep(0.18, 0.42, absU), 1.4);
    const powerDome = 0.028 * domeLong * domeWidth;

    const ridgeCenter = 0.36 - 0.08 * v;
    const speedCrease =
      0.011 *
      smoothstep(0.08, 0.24, v) *
      (1 - smoothstep(0.78, 0.96, v)) *
      Math.exp(-Math.pow((absU - ridgeCenter) / 0.042, 2));

    // Wide center S650 Mustang GT / Dark Horse recessed hood heat-extractor pocket
    const ventRecess =
      -0.022 *
      smoothstep(0.46, 0.54, v) *
      (1 - smoothstep(0.72, 0.80, v)) *
      (1 - smoothstep(0.18, 0.27, absU));

    return yCrown + frontRoll + powerDome + speedCrease + ventRecess;
  };

  const hoodGeo = buildLoftedPatch(
    54,
    36,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);

      const cowlEdge = evalMustangBodySidePoint(zCowl, 1.0);
      const xRear = sU * cowlEdge.x;

      const nosePt = evalMustangFrontHorseshoe(sU, 1.0, Z_FRONT_WRAP);
      const z = zCowl + (nosePt.z - zCowl) * v;
      const sideAtZ = evalMustangBodySidePoint(z, 1.0);
      const xLinear = xRear + (nosePt.x - xRear) * v;
      const edgeLock = Math.pow(absU, 2.8) * (1 - Math.pow(v, 2.8));
      const x = xLinear * (1 - edgeLock) + (sU < 0 ? -1 : 1) * sideAtZ.x * edgeLock;

      const y = evalHoodSurfaceY(z, absU, v);
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [2.6, 2.8] },
  );

  const hoodMesh = new THREE.Mesh(hoodGeo, paint);
  hoodMesh.name = 'Mustang_Hood_Panel';
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  localRoot.add(hoodMesh);

  // Matte-black underside hood liner
  const underside = new THREE.Mesh(hoodGeo.clone().translate(0, -0.013, 0), mats.interiorDark);
  underside.name = 'Mustang_Hood_Underside';
  localRoot.add(underside);

  // Signature S650 Mustang GT / Dark Horse Wide Center Gloss-Black Louvered Hood Extractor Vent!
  const ventGeo = buildLoftedPatch(
    14,
    10,
    (u, v) => {
      const sU = u * 2 - 1;
      const z = 1.62 + v * 0.36;
      const halfW = 0.25 - 0.03 * v;
      const x = sU * halfW;
      const sideAtZ = evalMustangBodySidePoint(z, 1.0);
      const absU = clamp01(Math.abs(x) / Math.max(0.2, sideAtZ.x));
      const vHood = clamp01((z - zCowl) / (MUSTANG_SPECS.zFront - zCowl));
      const y = evalHoodSurfaceY(z, absU, vHood) + 0.005;
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [1.6, 1.0] },
  );
  localRoot.add(new THREE.Mesh(ventGeo, mats.honeycombGrille));

  // Twin flush satin-black Dark Horse center vent louver blades + center spine
  for (let k = 0; k < 4; k++) {
    const t = (k + 0.5) / 4;
    const z = 1.66 + t * 0.28;
    const vHood = clamp01((z - zCowl) / (MUSTANG_SPECS.zFront - zCowl));
    const y = evalHoodSurfaceY(z, 0.05, vHood) + 0.008;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.46 - t * 0.05, 0.006, 0.022), mats.glossBlackPanel);
    slat.position.set(0, y, z);
    slat.rotation.x = 0.14;
    localRoot.add(slat);
  }
  const ventSpine = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.010, 0.35), mats.glossBlackPanel);
  ventSpine.position.set(0, evalHoodSurfaceY(1.80, 0, 0.62) + 0.009, 1.80);
  ventSpine.rotation.x = 0.12;
  localRoot.add(ventSpine);

  return group;
}

/**
 * Builds the unmistakable 2024-2025 S650 Ford Mustang Dark Horse Shark-Nose Front Fascia
 * + SEPARATE `Headlights_Assembly`:
 * - Forward-leaning Mustang shark-nose brow overhang
 * - Bold S650 Hexagonal Honeycomb Upper Grille with twin vertical Dark Horse nostril intake fangs
 * - Dark Horse gloss-black under-headlight corner cheek accents
 * - Signature S650 Tri-Bar White LED DRL Headlights (3 crisp glowing LED bars + triple projectors per side!)
 * - Wide lower splitter intake mouth + vertical outer brake-cooling air curtains + matte-black front splitter
 */
function buildMustangFront(mats: CarMaterials): {
  fasciaGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  beamAnchors: { position: [number, number, number]; target: [number, number, number] }[];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Mustang_Front_Fascia';

  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';
  const beamAnchors: { position: [number, number, number]; target: [number, number, number] }[] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = mats.mustangBodyPaint;

  // 1. Forward-Leaning Shark-Nose Upper Brow
  const upperBrowGeo = buildLoftedPatch(
    64,
    12,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const { vTop } = evalMustangUpperAperture(absT);
      const vv = vTop + v * (1.0 - vTop);
      const pt = evalMustangFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      const lipTuck = -0.016 * Math.pow(1 - smoothstep(0.0, 0.35, v), 1.6) * (1 - smoothstep(0.74, 0.85, absT));
      return [pt.x, pt.y, pt.z + lipTuck];
    },
    { flipWinding: false, uvScale: [3.2, 0.4] },
  );
  snapHorseshoeEdgeNormals(upperBrowGeo, Z_FRONT_WRAP, evalMustangBodySidePoint, mustangYToBodyV, 0.045);
  const upperBrow = new THREE.Mesh(upperBrowGeo, paint);
  upperBrow.castShadow = true;
  upperBrow.receiveShadow = true;
  group.add(upperBrow);

  // 2. Sculpted S650 Lower Bumper with trapezoidal lower splitter mouth & outer corner air curtains
  const lowerBumperGeo = buildLoftedPatch(
    74,
    24,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const { vBot } = evalMustangUpperAperture(absT);
      const vv = v * vBot;
      const pt = evalMustangFrontHorseshoe(t, vv, Z_FRONT_WRAP);

      // Wide low Mustang performance lower splitter grille
      const mouthVert = smoothstep(0.08, 0.16, vv) * (1 - smoothstep(0.32, 0.40, vv));
      const trapHalfT = 0.43 - 0.05 * clamp01((vv - 0.08) / 0.32);
      const mouthCenter = 1 - smoothstep(trapHalfT - 0.035, trapHalfT + 0.03, absT);

      // Sharp outer S650 Dark Horse angular corner brake-cooling air curtains
      const sideCurtain =
        smoothstep(0.49, 0.54, absT) *
        (1 - smoothstep(0.71, 0.77, absT)) *
        smoothstep(0.11, 0.20, vv) *
        (1 - smoothstep(0.49, 0.57, vv));

      const recess = 0.098 * Math.max(mouthVert * mouthCenter, sideCurtain);

      // Sharp S650 fang cheek sculpting flanking the center hexagonal grille
      const fangRidge =
        0.024 *
        Math.exp(-Math.pow((absT - 0.46) / 0.055, 2)) *
        smoothstep(0.14, 0.28, vv) *
        (1 - smoothstep(0.56, 0.65, vv));

      const chinLip = 0.024 * Math.exp(-Math.pow((vv - 0.05) / 0.06, 2)) * (1 - smoothstep(0.72, 0.94, absT));
      const topLipTuck = -0.015 * Math.pow(smoothstep(0.84, 1.0, v), 1.6) * (1 - smoothstep(0.74, 0.85, absT));

      return [pt.x, pt.y, pt.z + fangRidge + chinLip - recess + topLipTuck];
    },
    { flipWinding: false, uvScale: [3.2, 0.85] },
  );
  snapHorseshoeEdgeNormals(lowerBumperGeo, Z_FRONT_WRAP, evalMustangBodySidePoint, mustangYToBodyV, 0.045);
  const lowerBumper = new THREE.Mesh(lowerBumperGeo, paint);
  lowerBumper.castShadow = true;
  lowerBumper.receiveShadow = true;
  group.add(lowerBumper);

  // 3. Outer Front Cheeks flanking the slim S650 headlights (|t| ∈ [0.775, 1.0])
  for (const side of [-1, 1] as const) {
    const cheekGeo = buildLoftedPatch(
      18,
      12,
      (u, v) => {
        const absT = 0.775 + (1.0 - 0.775) * u;
        const t = side * absT;
        const { vBot, vTop } = evalMustangUpperAperture(absT);
        const vv = (vBot - 0.005) + v * (vTop - vBot + 0.010);
        const pt = evalMustangFrontHorseshoe(t, vv, Z_FRONT_WRAP);
        const edgeRoll = -0.016 * Math.pow(1 - smoothstep(0.0, 0.26, u), 1.8);
        return [pt.x, pt.y, pt.z + edgeRoll];
      },
      { flipWinding: side === -1, uvScale: [0.8, 0.5] },
    );
    snapHorseshoeEdgeNormals(cheekGeo, Z_FRONT_WRAP, evalMustangBodySidePoint, mustangYToBodyV, 0.045);
    const cheek = new THREE.Mesh(cheekGeo, paint);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    group.add(cheek);
  }

  // 4. Recessed S650 Hexagonal Upper Honeycomb Grille + Twin Vertical Nostril Intake Vanes!
  const grilleRecess = 0.088;
  const upperGrilleBack = buildLoftedPatch(
    46,
    4,
    (u, v) => {
      const t = (u * 2 - 1) * 0.782;
      const { vBot, vTop } = evalMustangUpperAperture(Math.abs(t));
      const vv = vBot + v * (vTop - vBot);
      const pt = evalMustangFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      const a = Math.abs(t);
      const insetX = (t < 0 ? -1 : 1) * grilleRecess * 0.54 * Math.pow(a, 2.2);
      const insetZ = grilleRecess * (1 - 0.42 * Math.pow(a, 2.0));
      return [pt.x - insetX, pt.y, pt.z - insetZ];
    },
    { flipWinding: false },
  );
  group.add(new THREE.Mesh(upperGrilleBack, mats.glossBlackPanel));

  // Center Mustang Hexagonal Honeycomb Grille Mesh (|t| <= 0.425)
  const upperGrilleMeshGeo = buildLoftedPatch(
    30,
    6,
    (u, v) => {
      const t = (u * 2 - 1) * 0.425;
      const { vBot, vTop } = evalMustangUpperAperture(Math.abs(t));
      const vv = (vBot + 0.008) + v * (vTop - vBot - 0.016);
      const pt = evalMustangFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      return [pt.x, pt.y, pt.z - 0.048];
    },
    { flipWinding: false, uvScale: [2.8, 0.9] },
  );
  group.add(new THREE.Mesh(upperGrilleMeshGeo, mats.honeycombGrille));

  // Signature S650 Mustang Hexagonal Gloss-Black Grille Surround + Twin Vertical Nostril Struts!
  const hexPts: THREE.Vector3[] = [];
  const pushHex = (tVal: number, fracV: number) => {
    const { vBot, vTop } = evalMustangUpperAperture(Math.abs(tVal));
    const vv = vBot + (vTop - vBot) * fracV;
    const p = evalMustangFrontHorseshoe(tVal, vv, Z_FRONT_WRAP);
    hexPts.push(new THREE.Vector3(p.x, p.y, p.z - 0.028));
  };
  for (let i = 0; i <= 10; i++) pushHex(-0.39 + (0.78 * i) / 10, 0.06);
  pushHex(0.425, 0.52);
  for (let i = 0; i <= 10; i++) pushHex(0.40 - (0.80 * i) / 10, 0.94);
  pushHex(-0.425, 0.52);
  group.add(new THREE.Mesh(buildTrimTube(hexPts, 0.013, 64, 8, true), mats.glossBlackPanel));

  // Twin Iconic S650 Mustang Vertical Grille Nostril Intake Vanes (at |t| = 0.275!)
  for (const side of [-1, 1] as const) {
    const nostrilPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const frac = i / 6;
      const tVal = side * (0.255 + 0.040 * frac);
      const { vBot, vTop } = evalMustangUpperAperture(Math.abs(tVal));
      const p = evalMustangFrontHorseshoe(tVal, vBot + (vTop - vBot) * (0.08 + 0.84 * frac), Z_FRONT_WRAP);
      nostrilPts.push(new THREE.Vector3(p.x, p.y, p.z - 0.030));
    }
    group.add(new THREE.Mesh(buildTrimTube(nostrilPts, 0.015, 16, 8), mats.glossBlackPanel));
  }

  // Sculpted 3D Galloping Mustang Pony Silhouette Emblem dead-center of the hexagonal grille!
  const ponyShape = new THREE.Shape();
  ponyShape.moveTo(-0.088, 0.018); // swept tail tip
  ponyShape.quadraticCurveTo(-0.055, 0.024, -0.044, 0.012); // croup
  ponyShape.lineTo(0.022, 0.016); // back
  ponyShape.lineTo(0.052, 0.038); // neck crest
  ponyShape.lineTo(0.082, 0.032); // head muzzle
  ponyShape.lineTo(0.072, 0.018); // jaw
  ponyShape.lineTo(0.046, 0.010); // chest
  ponyShape.lineTo(0.078, -0.018); // extended front foreleg
  ponyShape.lineTo(0.066, -0.024);
  ponyShape.lineTo(0.036, -0.004); // tucked foreleg knee
  ponyShape.lineTo(0.044, -0.024);
  ponyShape.lineTo(0.032, -0.026);
  ponyShape.lineTo(0.016, -0.005); // belly
  ponyShape.lineTo(-0.024, -0.006);
  ponyShape.lineTo(-0.056, -0.026); // rear driving leg
  ponyShape.lineTo(-0.068, -0.022);
  ponyShape.lineTo(-0.042, 0.000);
  ponyShape.lineTo(-0.078, -0.012); // trailing hind leg
  ponyShape.lineTo(-0.084, -0.002);
  ponyShape.lineTo(-0.054, 0.010);
  ponyShape.closePath();

  const ponyGeo = new THREE.ExtrudeGeometry(ponyShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 2,
  });
  const ponyEmblem = new THREE.Mesh(ponyGeo, mats.chromeTrim);
  ponyEmblem.name = 'Mustang_Front_Pony_Emblem';
  const pCenter = evalMustangFrontHorseshoe(0, 0.625, Z_FRONT_WRAP);
  ponyEmblem.position.set(0, pCenter.y, pCenter.z - 0.044);
  group.add(ponyEmblem);

  // Top & Bottom bevel walls inside upper grille/headlight opening
  for (const [isTop, flip] of [[true, false], [false, true]] as const) {
    const wallGeo = buildLoftedPatch(
      44,
      2,
      (u, v) => {
        const t = (u * 2 - 1) * 0.782;
        const a = Math.abs(t);
        const ap = evalMustangUpperAperture(a);
        const vv = isTop ? ap.vTop : ap.vBot;
        const pt = evalMustangFrontHorseshoe(t, vv, Z_FRONT_WRAP);
        const insetX = (t < 0 ? -1 : 1) * (0.006 + v * (grilleRecess * 0.52)) * Math.pow(a, 2.2);
        const insetZ = (0.008 + v * (grilleRecess - 0.008)) * (1 - 0.42 * Math.pow(a, 2.0));
        return [pt.x - insetX, pt.y, pt.z - insetZ];
      },
      { flipWinding: flip },
    );
    group.add(new THREE.Mesh(wallGeo, paint));
  }

  // 5. SEPARATE PART: Iconic 2024-2025 S650 Mustang TRI-BAR White LED Headlights!
  const projectorGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.020, 20);
  projectorGeo.rotateX(Math.PI * 0.5);

  for (const side of [-1, 1] as const) {
    const lampGroup = new THREE.Group();
    lampGroup.name = `Mustang_TriBar_Headlight_${side === 1 ? 'L' : 'R'}`;

    const pInner = evalMustangFrontHorseshoe(side * 0.44, 0.71, Z_FRONT_WRAP);
    const pOuter = evalMustangFrontHorseshoe(side * 0.70, 0.72, Z_FRONT_WRAP);
    const yaw = Math.atan2(pOuter.z - pInner.z, Math.abs(pOuter.x - pInner.x));

    // Smoked gloss-black S650 headlamp bucket
    const housingGeo = buildLoftedPatch(
      24,
      6,
      (u, v) => {
        const aT = 0.428 + u * (0.778 - 0.428);
        const { vBot, vTop } = evalMustangUpperAperture(aT);
        const vv = (vBot + 0.005) + v * (vTop - vBot - 0.010);
        const p = evalMustangFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        const insetX = side * 0.036 * Math.pow(aT, 2.2);
        const insetZ = 0.062 * (1 - 0.40 * Math.pow(aT, 2.0));
        return [p.x - insetX, p.y, p.z - insetZ];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(housingGeo, mats.glossBlackPanel));

    // SIGNATURE S650 MUSTANG TRI-BAR WHITE LED DRLs (3 sharp glowing horizontal-angled DRL segments + 3 projectors!)
    const triCenters = [0.495, 0.585, 0.675];
    for (let b = 0; b < triCenters.length; b++) {
      const aCenter = triCenters[b];
      const barPts: THREE.Vector3[] = [];
      for (let k = 0; k <= 4; k++) {
        const aT = aCenter - 0.034 + (k / 4) * 0.068;
        const { vBot, vTop } = evalMustangUpperAperture(aT);
        const vv = vBot + (vTop - vBot) * (0.78 - 0.04 * (k / 4));
        const p = evalMustangFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        const insetX = side * 0.016 * Math.pow(aT, 2.2);
        const insetZ = 0.022 * (1 - 0.40 * Math.pow(aT, 2.0));
        barPts.push(new THREE.Vector3(p.x - insetX, p.y, p.z - insetZ));
      }
      const triBar = new THREE.Mesh(buildTrimTube(barPts, 0.0085, 14, 8, false), mats.headlightLed);
      triBar.name = `Mustang_TriBar_DRL_${side === 1 ? 'L' : 'R'}_${b + 1}`;
      lampGroup.add(triBar);

      // Triple recessed LED optical projector module directly beneath each Tri-Bar segment!
      const apProj = evalMustangUpperAperture(aCenter);
      const projPos = evalMustangFrontHorseshoe(side * aCenter, apProj.vBot + (apProj.vTop - apProj.vBot) * 0.40, Z_FRONT_WRAP);
      const proj = new THREE.Mesh(projectorGeo, mats.headlightLens);
      proj.position.set(projPos.x, projPos.y, projPos.z - 0.046);
      proj.rotation.y = side * yaw * 0.72;
      lampGroup.add(proj);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), mats.headlightLed);
      bulb.position.set(projPos.x, projPos.y, projPos.z - 0.038);
      lampGroup.add(bulb);
    }

    // Crisp sleek lower white LED eyeliner blade tracing beneath the triple projectors
    const lowerDrlPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 12; k++) {
      const aT = 0.445 + (k / 12) * (0.742 - 0.445);
      const { vBot, vTop } = evalMustangUpperAperture(aT);
      const p = evalMustangFrontHorseshoe(side * aT, vBot + (vTop - vBot) * 0.14, Z_FRONT_WRAP);
      const insetX = side * 0.016 * Math.pow(aT, 2.2);
      const insetZ = 0.024 * (1 - 0.40 * Math.pow(aT, 2.0));
      lowerDrlPts.push(new THREE.Vector3(p.x - insetX, p.y, p.z - insetZ));
    }
    lampGroup.add(new THREE.Mesh(buildTrimTube(lowerDrlPts, 0.0065, 28, 6, false), mats.headlightLed));

    // Outer amber corner turn-signal reflector
    const amberPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 4; k++) {
      const aT = 0.730 + (k / 4) * 0.042;
      const { vBot, vTop } = evalMustangUpperAperture(aT);
      const p = evalMustangFrontHorseshoe(side * aT, (vBot + vTop) * 0.50, Z_FRONT_WRAP);
      amberPts.push(new THREE.Vector3(p.x - side * 0.012, p.y, p.z - 0.016));
    }
    lampGroup.add(new THREE.Mesh(buildTrimTube(amberPts, 0.007, 12, 6, false), mats.amberMarker));

    headlightsGroup.add(lampGroup);

    // Night beam & halo anchors
    const apBeam = evalMustangUpperAperture(0.55);
    const beamPos = evalMustangFrontHorseshoe(side * 0.55, (apBeam.vBot + apBeam.vTop) * 0.5, Z_FRONT_WRAP);
    beamAnchors.push({
      position: [beamPos.x, beamPos.y, beamPos.z + 0.02],
      target: [beamPos.x * 1.10, 0.02, beamPos.z + 6.8],
    });
    haloPositions.push([beamPos.x, beamPos.y, beamPos.z - 0.010]);
    const apOuter = evalMustangUpperAperture(0.67);
    const pOuterHalo = evalMustangFrontHorseshoe(side * 0.67, (apOuter.vBot + apOuter.vTop) * 0.5, Z_FRONT_WRAP);
    haloPositions.push([pOuterHalo.x, pOuterHalo.y, pOuterHalo.z - 0.010]);
  }

  // 6. Dark Horse Gloss-Black Under-Headlight Cheek Masking & Lower Intakes + Aero Front Splitter!
  const lowerMouthBackGeo = buildLoftedPatch(
    28,
    6,
    (u, v) => {
      const vv = 0.08 + v * (0.37 - 0.08);
      const trapHalfT = 0.425 - 0.05 * v;
      const t = (u * 2 - 1) * trapHalfT;
      const p = evalMustangFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      return [p.x, p.y, p.z - 0.078];
    },
    { flipWinding: false, uvScale: [3.2, 0.85] },
  );
  group.add(new THREE.Mesh(lowerMouthBackGeo, mats.honeycombGrille));

  for (const side of [-1, 1] as const) {
    // Dark Horse signature blacked-out corner intake curtain pocket
    const ductBackGeo = buildLoftedPatch(
      12,
      6,
      (u, v) => {
        const aT = 0.505 + u * (0.74 - 0.505);
        const vv = 0.12 + v * (0.54 - 0.12);
        const p = evalMustangFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        return [p.x, p.y, p.z - 0.078];
      },
      { flipWinding: side === -1, uvScale: [0.9, 0.9] },
    );
    group.add(new THREE.Mesh(ductBackGeo, mats.honeycombGrille));

    // Horizontal Dark Horse aerodynamic intake splitter vane inside each corner curtain
    const vanePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const aT = 0.51 + (i / 6) * 0.22;
      const p = evalMustangFrontHorseshoe(side * aT, 0.32, Z_FRONT_WRAP);
      vanePts.push(new THREE.Vector3(p.x, p.y, p.z - 0.036));
    }
    group.add(new THREE.Mesh(buildTrimTube(vanePts, 0.011, 16, 6), mats.glossBlackPanel));
  }

  // Aggressive Low Satin-Black Mustang Dark Horse Front Aero Chin Splitter
  const chinPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 42; i++) {
    const t = (i / 42) * 2 - 1;
    const p = evalMustangFrontHorseshoe(t, 0.015, Z_FRONT_WRAP);
    chinPts.push(new THREE.Vector3(p.x * 1.004, p.y - 0.008, p.z + 0.038 * (1 - Math.abs(t) * 0.55)));
  }
  group.add(new THREE.Mesh(buildTrimTube(chinPts, 0.018, 52, 8), mats.satinBlackTrim));

  // Front Amber Side Markers
  for (const side of [-1, 1] as const) {
    const p = evalMustangFrontHorseshoe(side * 0.92, 0.34, Z_FRONT_WRAP);
    const marker = new THREE.Group();
    marker.name = `Mustang_Front_Amber_Marker_${side === 1 ? 'L' : 'R'}`;
    marker.position.set(p.x + side * 0.004, p.y, p.z);
    marker.rotation.y = side * -0.10;
    marker.add(new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.026, 0.105), mats.satinBlackTrim));
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.018, 0.090), mats.amberMarker);
    lens.position.x = side * 0.002;
    marker.add(lens);
    headlightsGroup.add(marker);
  }

  return { fasciaGroup: group, headlightsGroup, beamAnchors, haloPositions };
}

/**
 * Builds the unmistakable sweeping 2024-2025 S650 Ford Mustang Fastback Greenhouse:
 * - Sleek double-bubble contoured gloss-black/body-color roof flowing seamlessly into rear fastback glass
 * - Sweeping fastback rear window meeting the short rear deck with 0.000mm airtight precision
 * - Signature S650 triangular rear quarter glass + wide sculpted flying-buttress C-pillar sail panels
 * - Clean dark interior silhouette + recessed V8 Coyote 5.0L under-hood engine bay
 */
function buildMustangGreenhouse(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Mustang_Fastback_Greenhouse';

  const paint = mats.mustangBodyPaint;
  const zWsHeader = 0.08;
  const zRoofRearGlassStart = -1.00;
  const zFastbackEnd = -2.08;

  // 1. Sleek S650 Fastback Roof Panel (with subtle Mustang double-bubble roof contour blending to 0 at edges!)
  const roofGeo = buildLoftedPatch(
    34,
    24,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const z = zRoofRearGlassStart + (zWsHeader - zRoofRearGlassStart) * v;
      const halfW = evalMustangRoofHalfWidth(z);
      const x = sU * halfW;
      const centerY = evalMustangRoofCenterY(z);
      // Fade double-bubble smoothly to 0 at both windshield header (v=1) & fastback rear glass seam (v=0)!
      const longFade = smoothstep(0.0, 0.16, v) * (1 - smoothstep(0.84, 1.0, v));
      const doubleBubble = -0.006 * longFade * Math.exp(-Math.pow(absU / 0.24, 2));
      const crownDrop = 0.024 * absU * absU;
      return [x, centerY - 0.004 - crownDrop + doubleBubble, z];
    },
    { flipWinding: true, uvScale: [1.8, 2.0] },
  );
  const roofMesh = new THREE.Mesh(roofGeo, paint);
  roofMesh.name = 'Mustang_Roof_Panel';
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // Subtle Gloss-Black Shark-Fin Antenna
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.044, 8), mats.glossBlackPanel);
  fin.scale.set(0.38, 1.0, 1.85);
  fin.rotation.x = -0.36;
  fin.position.set(0, evalMustangRoofCenterY(-0.88) + 0.012, -0.88);
  group.add(fin);

  // 2. Sleekly Raked Curved Fastback Windshield (z ∈ [+0.08, +0.92])
  const wsGeo = buildLoftedPatch(
    28,
    18,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const z = zWsHeader + (0.92 - zWsHeader) * v;
      const halfW = evalMustangRoofHalfWidth(z) - 0.010;
      const x = sU * halfW;
      const y = evalMustangRoofCenterY(z) - 0.006 - 0.024 * absU * absU;
      const zCurve = z - 0.046 * absU * absU * smoothstep(0.0, 0.25, v);
      return [x, y, zCurve];
    },
    { flipWinding: true },
  );
  const wsMesh = new THREE.Mesh(wsGeo, mats.tintedGlass);
  wsMesh.renderOrder = 2;
  group.add(wsMesh);

  // 3. Shared Parametric Fastback Rear Glass Surface (100% IDENTICAL height to roof trailing edge at v=1!)
  const evalRearGlassPoint = (sU: number, v: number): [number, number, number] => {
    const absU = Math.abs(sU);
    const z = zFastbackEnd + (zRoofRearGlassStart - zFastbackEnd) * v;
    const halfW = evalMustangRoofHalfWidth(z) - 0.008 - 0.038 * (1 - v);
    const x = sU * halfW;
    const baseY = evalMustangRoofCenterY(z);
    const deckY = evalMustangBeltY(zFastbackEnd) + 0.008 * (1 - absU * absU);
    const yRoof = baseY - 0.004 - 0.024 * absU * absU;
    // Blend cleanly into deck edge at v = 0 with zero gap and zero roof-junction step at v = 1!
    const y = v < 0.08 ? deckY + (yRoof - deckY) * (v / 0.08) : yRoof;
    return [x, y, z];
  };

  const rearGlassGeo = buildLoftedPatch(26, 18, (u, v) => evalRearGlassPoint(u * 2 - 1, v), {
    flipWinding: true,
  });
  const rearGlassMat = new THREE.MeshPhysicalMaterial({
    name: 'Mustang_Fastback_Rear_Glass',
    color: new THREE.Color('#07090d'),
    metalness: 0.06,
    roughness: 0.14,
    clearcoat: 0.38,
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

  // 4. Flush-Sunk Sweeping A-Pillars, Fastback Cant-Rails, Signature Triangular Quarter Windows & Sculpted Flying-Buttress C-Pillars!
  for (const side of [-1, 1] as const) {
    // Continuous flush-sunk body-color A-pillar + roof arch (sits flush WITH roof outer edge, never poking proud!)
    const archPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 38; i++) {
      const z = 0.92 + (-1.22 - 0.92) * (i / 38);
      const wsCurve = z > zWsHeader ? 0.036 * smoothstep(zWsHeader, 0.92, z) : 0;
      const halfW = evalMustangRoofHalfWidth(z) - 0.004;
      // Exact roof outer edge is evalMustangRoofCenterY(z) - 0.028; center radius-0.014 tube 0.011m below so top stays flush!
      archPts.push(
        new THREE.Vector3(
          side * halfW,
          evalMustangRoofCenterY(z) - 0.039,
          z - wsCurve,
        ),
      );
    }
    group.add(new THREE.Mesh(buildTrimTube(archPts, 0.014, 48, 10), paint));

    // Shared curved trailing edge of Mustang triangular quarter glass (Hofmeister fastback sweep)
    // At beltline (vFrac=0): z = -1.36; sweeps cleanly forward to z = -1.04 at roof!
    const evalCLeadZ = (vFrac: number): number => {
      const t = clamp01(vFrac);
      return -1.36 + 0.34 * Math.pow(t, 0.85);
    };

    // Signature Mustang Triangular Rear Quarter Window (z ∈ [evalCLeadZ, -0.83])
    const qtrGlassGeo = buildLoftedPatch(
      14,
      10,
      (u, v) => {
        const kickUp = 0.08 * Math.pow(1 - u, 1.8);
        const vFrac = kickUp + v * (0.94 - kickUp);
        const zRearLim = evalCLeadZ(vFrac);
        const zFrontLim = MUSTANG_SPECS.doorRearZEnd + 0.01;
        const z = zRearLim + (zFrontLim - zRearLim) * u;
        const p = evalMustangGreenhouseSidePoint(z, vFrac);
        return [side * (p.x - 0.011), p.y, z];
      },
      { flipWinding: side === 1 },
    );
    const qtrGlass = new THREE.Mesh(qtrGlassGeo, rearGlassMat);
    qtrGlass.renderOrder = 2;
    group.add(qtrGlass);

    // Body-color wedge fillet beneath upswept rear quarter window kick-up
    const kickFilletGeo = buildLoftedPatch(
      12,
      4,
      (u, v) => {
        const kickUp = 0.084 * Math.pow(1 - u, 1.8);
        const vFrac = v * kickUp;
        const zRearLim = evalCLeadZ(vFrac);
        const zFrontLim = MUSTANG_SPECS.doorRearZEnd + 0.01;
        const z = zRearLim + (zFrontLim - zRearLim) * u;
        const p = evalMustangGreenhouseSidePoint(z, vFrac);
        return [side * (p.x - 0.002), p.y, z];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(kickFilletGeo, paint));

    // Sleek gloss-black continuous side window surround tracing the entire fastback DLO cleanly
    const zSurroundRear = evalCLeadZ(0.94);
    const surroundPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 26; i++) {
      const z = 0.88 + (zSurroundRear - 0.88) * (i / 26);
      const topF = 0.96 * smoothstep(0.91, 0.83, z);
      const p = evalMustangGreenhouseSidePoint(z, Math.max(0.06, topF));
      surroundPts.push(new THREE.Vector3(side * (p.x + 0.002), p.y - 0.002, z));
    }
    for (let i = 1; i <= 8; i++) {
      const vFrac = 0.94 - (0.94 - 0.08) * (i / 8);
      const z = evalCLeadZ(vFrac);
      const p = evalMustangGreenhouseSidePoint(z, vFrac);
      surroundPts.push(new THREE.Vector3(side * (p.x + 0.002), p.y, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(surroundPts, 0.008, 60, 8), mats.glossBlackPanel));

    // Wide Sculpted S650 Mustang Fastback C-Pillar Sail Panel (stitches quarter glass seamlessly to rear fastback glass & rear haunch!)
    const cPillarGeo = buildLoftedPatch(
      18,
      18,
      (u, v) => {
        // v = 0 at rear deck / beltline haunch, v = 1 at fastback roof header
        const vC = clamp01(v);
        // u = 0 along trailing edge of quarter window (evalCLeadZ)
        const zLead = evalCLeadZ(vC * 0.96);
        const pLead = evalMustangGreenhouseSidePoint(zLead, vC * 0.96);
        // u = 1 along outer edge of fastback rear glass
        const pGlass = evalRearGlassPoint(side * 1.0, vC);

        // At v = 0, sweep cleanly back along the rear haunch beltline from z = -1.36 to z = -2.08!
        const zBelt = -1.36 + (zFastbackEnd - -1.36) * u;
        const pBelt = evalMustangBodySidePoint(zBelt, 1.0);

        const xTop = side * pLead.x + (pGlass[0] - side * pLead.x) * u;
        const yTop = pLead.y + (pGlass[1] - pLead.y) * u;
        const zTop = zLead + (pGlass[2] - zLead) * u;

        // Smooth blend ensuring bottom row (v=0) locks 0.000mm onto the sculpted rear haunch shoulder!
        const beltLock = Math.pow(1 - vC, 2.2);
        const x = xTop * (1 - beltLock) + side * pBelt.x * beltLock + side * 0.014 * Math.sin(u * Math.PI) * Math.sin(vC * Math.PI);
        const y = yTop * (1 - beltLock) + (pBelt.y + 0.004) * beltLock + 0.010 * Math.sin(u * Math.PI) * Math.sin(vC * Math.PI);
        const z = zTop * (1 - beltLock) + zBelt * beltLock;
        return [x, y, z];
      },
      { flipWinding: side === -1, uvScale: [1.1, 1.0] },
    );
    const cPillar = new THREE.Mesh(cPillarGeo, paint);
    cPillar.name = `Mustang_Fastback_CPillar_${side === 1 ? 'L' : 'R'}`;
    cPillar.castShadow = true;
    cPillar.receiveShadow = true;
    group.add(cPillar);

    // Structural internal door posts & sill (tucked cleanly inside cinched waist!)
    for (const pZ of [MUSTANG_SPECS.doorSplitZ, MUSTANG_SPECS.doorRearZEnd - 0.005]) {
      const pPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 8; i++) {
        const p = evalMustangGreenhouseSidePoint(pZ, i / 8);
        pPts.push(new THREE.Vector3(side * (p.x - 0.028), p.y, pZ));
      }
      group.add(new THREE.Mesh(buildTrimTube(pPts, 0.018, 12, 6), mats.interiorDark));

      const lowerPost = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.66, 0.058), mats.interiorDark);
      lowerPost.position.set(side * 0.77, 0.52, pZ);
      group.add(lowerPost);
    }

    // Continuous body-color rocker sill + matte-black Mustang Dark Horse side-skirt aero lip
    const sillGeo = buildLoftedPatch(
      22,
      8,
      (u, v) => {
        const z = -0.90 + (0.98 - -0.90) * u;
        const p = evalMustangBodySidePoint(z, v * 0.09);
        return [side * p.x, p.y, z];
      },
      { flipWinding: side === 1, uvScale: [2.0, 0.25] },
    );
    applyAnalyticSideNormals(sillGeo, evalMustangBodySidePoint, mustangYToBodyV, side);
    group.add(new THREE.Mesh(sillGeo, paint));

    const skirtLip = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.024, 1.84), mats.satinBlackTrim);
    skirtLip.position.set(side * 0.885, MUSTANG_SPECS.rockerY + 0.005, 0.04);
    group.add(skirtLip);

    const jambStep = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.065, 1.82), mats.interiorDark);
    jambStep.position.set(side * 0.74, 0.20, 0.04);
    group.add(jambStep);

    const frontJamb = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.64, 0.040), mats.interiorDark);
    frontJamb.position.set(side * 0.77, 0.52, MUSTANG_SPECS.doorFrontZStart + 0.005);
    group.add(frontJamb);
  }

  // 5. Short Rear Deck Panel sealing seamlessly from fastback glass (-2.08) to rear tail lip (-2.40)
  const deckGeo = buildLoftedPatch(
    36,
    12,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const backPt = evalMustangRearHorseshoe(sU, 1.0, Z_REAR_WRAP);
      const frontEdge = evalMustangBodySidePoint(zFastbackEnd, 1.0);
      const xFront = sU * frontEdge.x;
      const z = backPt.z + (zFastbackEnd - backPt.z) * v;
      const x = backPt.x + (xFront - backPt.x) * v;
      const yDeck = evalMustangBeltY(z) + 0.012 * (1 - absU * absU);
      return [x, yDeck, z];
    },
    { flipWinding: true, uvScale: [2.2, 0.8] },
  );
  const deckMesh = new THREE.Mesh(deckGeo, paint);
  deckMesh.name = 'Mustang_Rear_Deck';
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  // 6. Dark Sport Coupe Interior Silhouette & Recessed 5.0L Coyote V8 Under-Hood Engine Bay
  const floorpan = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.058, 4.18), mats.interiorDark);
  floorpan.position.set(0, 0.18, 0.0);
  group.add(floorpan);

  const frontBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.68, 0.08), mats.interiorDark);
  frontBulkhead.position.set(0, 0.54, 0.84);
  group.add(frontBulkhead);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.22, 0.42), mats.satinBlackTrim);
  dash.position.set(0, 0.80, 0.58);
  group.add(dash);

  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.017, 10, 24), mats.satinBlackTrim);
  steering.position.set(0.36, 0.86, 0.30);
  steering.rotation.x = -0.34;
  group.add(steering);

  // Twin Recaro-style sport bucket seats
  for (const side of [-1, 1] as const) {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.46), mats.interiorDark);
    cushion.position.set(side * 0.36, 0.36, -0.06);
    group.add(cushion);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.11), mats.interiorDark);
    backrest.position.set(side * 0.36, 0.70, -0.28);
    backrest.rotation.x = -0.24;
    group.add(backrest);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.09), mats.satinBlackTrim);
    headrest.position.set(side * 0.36, 1.04, -0.37);
    group.add(headrest);
  }

  const headliner = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.022, 1.06), mats.interiorDark);
  headliner.position.set(0, 1.255, -0.44);
  group.add(headliner);

  // Under-hood dark recessed 5.0L Coyote V8 engine bay (visible when hood opens!)
  const bayPan = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.10, 1.28), mats.interiorDark);
  bayPan.position.set(0, 0.50, 1.48);
  group.add(bayPan);

  const intakePlenum = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.72), mats.satinBlackTrim);
  intakePlenum.position.set(0, 0.63, 1.46);
  group.add(intakePlenum);

  // Twin Mustang Dark Horse dual-throttle-body intake tubes
  for (const side of [-1, 1] as const) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.48, 12), mats.glossBlackPanel);
    tube.rotation.x = Math.PI * 0.5;
    tube.position.set(side * 0.18, 0.65, 1.82);
    group.add(tube);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 1.16), mats.satinBlackTrim);
    apron.position.set(side * 0.62, 0.60, 1.46);
    group.add(apron);
  }

  return group;
}

/**
 * Builds the unmistakable 2024-2025 S650 Ford Mustang Dark Horse Rear Fascia
 * + SEPARATE `Taillights_Assembly`:
 * - Gloss-black Dark Horse pedestal performance wing spoiler on the short rear deck
 * - Iconic S650 V-chiseled concave gloss-black taillight panel
 * - UNMISTAKABLE 3-BAR CHEVRON GLOWING CRIMSON LED MUSTANG TAILLIGHTS PER SIDE (6 TOTAL!)
 * - Continuous arched rear bumper valance (ZERO vertical drop-off behind rear tires!)
 * - Matte-black S650 multi-fin diffuser + QUAD 4-INCH POLISHED CHROME PERFORMANCE EXHAUST TIPS!
 */
function buildMustangRear(mats: CarMaterials): {
  rearGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  glowAnchors: [number, number, number][];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Mustang_Rear_Fascia';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';
  const glowAnchors: [number, number, number][] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = mats.mustangBodyPaint;

  // 1. Upper Rear Deck Rim above the recessed S650 taillight cove (v ∈ [0.87, 1.0])
  const rearUpperGeo = buildLoftedPatch(
    54,
    8,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const vv = 0.87 + v * 0.13;
      const pt = evalMustangRearHorseshoe(t, vv, Z_REAR_WRAP);
      const crown = 0.012 * (1 - absT * absT) * v;
      const lipTuck = 0.014 * Math.pow(1 - smoothstep(0.0, 0.35, v), 1.6) * (1 - smoothstep(0.68, 0.78, absT));
      return [pt.x, pt.y + crown, pt.z + lipTuck];
    },
    { flipWinding: true, uvScale: [3.2, 0.3] },
  );
  snapHorseshoeEdgeNormals(rearUpperGeo, Z_REAR_WRAP, evalMustangBodySidePoint, mustangYToBodyV, 0.045);
  group.add(new THREE.Mesh(rearUpperGeo, paint));

  // Shared smooth arched lower rear diffuser valance curve: outer corners wrap cleanly down to v = 0.00!
  const evalDiffuserArchV = (absT: number): number => 0.285 * (1 - smoothstep(0.50, 0.74, absT));

  // 2. Sculpted Continuous S650 Lower Rear Bumper
  const rearBumperGeo = buildLoftedPatch(
    64,
    20,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const vLow = evalDiffuserArchV(absT);
      const vv = vLow + v * (0.505 - vLow);
      const pt = evalMustangRearHorseshoe(t, vv, Z_REAR_WRAP);

      // Center Mustang lower license-plate pocket
      const plateRecess =
        0.036 *
        (1 - smoothstep(0.15, 0.25, absT)) *
        smoothstep(0.18, 0.36, v) *
        (1 - smoothstep(0.74, 0.90, v));

      const topLipTuck = 0.014 * Math.pow(smoothstep(0.80, 1.0, v), 1.6) * (1 - smoothstep(0.68, 0.78, absT));
      return [pt.x, pt.y, pt.z + plateRecess + topLipTuck];
    },
    { flipWinding: true, uvScale: [3.2, 0.75] },
  );
  snapHorseshoeEdgeNormals(rearBumperGeo, Z_REAR_WRAP, evalMustangBodySidePoint, mustangYToBodyV, 0.045);
  const rearBumper = new THREE.Mesh(rearBumperGeo, paint);
  rearBumper.castShadow = true;
  rearBumper.receiveShadow = true;
  group.add(rearBumper);

  // 3. Outer Rear Quarter Cheeks flanking the S650 concave tri-bar taillight cove (|t| ∈ [0.68, 1.0])
  for (const side of [-1, 1] as const) {
    const cheekGeo = buildLoftedPatch(
      22,
      12,
      (u, v) => {
        const absT = 0.68 + (1.0 - 0.68) * u;
        const t = side * absT;
        const vv = 0.498 + v * (0.876 - 0.498);
        const pt = evalMustangRearHorseshoe(t, vv, Z_REAR_WRAP);
        const edgeRoll = 0.018 * Math.pow(1 - smoothstep(0.0, 0.24, u), 1.8);
        return [pt.x, pt.y, pt.z + edgeRoll];
      },
      { flipWinding: side === 1, uvScale: [0.9, 0.6] },
    );
    snapHorseshoeEdgeNormals(cheekGeo, Z_REAR_WRAP, evalMustangBodySidePoint, mustangYToBodyV, 0.045);
    group.add(new THREE.Mesh(cheekGeo, paint));

    const sideWallGeo = buildLoftedPatch(
      2,
      8,
      (u, v) => {
        const vv = 0.502 + v * (0.872 - 0.502);
        const pt = evalMustangRearHorseshoe(side * 0.684, vv, Z_REAR_WRAP);
        return [pt.x, pt.y, pt.z + 0.010 + u * 0.056];
      },
      { flipWinding: side === -1 },
    );
    group.add(new THREE.Mesh(sideWallGeo, paint));
  }

  // 4. SEPARATE PART: Iconic S650 Mustang Gloss-Black Concave Decklid Panel + 3-Bar Chevron Crimson LED Taillights!
  const tailRecess = 0.056;
  const tailPanelGeo = buildLoftedPatch(
    40,
    8,
    (u, v) => {
      const t = (u * 2 - 1) * 0.692;
      const vv = 0.502 + v * (0.870 - 0.502);
      const pt = evalMustangRearHorseshoe(t, vv, Z_REAR_WRAP);
      return [pt.x, pt.y, pt.z + tailRecess];
    },
    { flipWinding: true },
  );
  const tailPanel = new THREE.Mesh(tailPanelGeo, mats.glossBlackPanel);
  tailPanel.name = 'Mustang_Concave_Tail_Panel';
  taillightsGroup.add(tailPanel);

  // Top & bottom recess bevel walls
  for (const [vv, flip] of [[0.872, true], [0.502, false]] as const) {
    const wallGeo = buildLoftedPatch(
      34,
      2,
      (u, v) => {
        const t = (u * 2 - 1) * 0.692;
        const pt = evalMustangRearHorseshoe(t, vv, Z_REAR_WRAP);
        return [pt.x, pt.y, pt.z + 0.012 + v * (tailRecess - 0.010)];
      },
      { flipWinding: flip },
    );
    group.add(new THREE.Mesh(wallGeo, paint));
  }

  // Sculpted 3D Rear Decklid Mustang Dark Horse / GT Medallion Badge (chrome outer bezel + gloss-black core + metallic pony crest!)
  const rearBadgePt = evalMustangRearHorseshoe(0, 0.685, Z_REAR_WRAP);
  const badgeGroup = new THREE.Group();
  badgeGroup.name = 'Mustang_Rear_Decklid_Medallion';
  badgeGroup.position.set(0, rearBadgePt.y, rearBadgePt.z + tailRecess - 0.008);

  const badgeBacking = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.046, 0.010, 28), mats.glossBlackPanel);
  badgeBacking.rotation.x = Math.PI * 0.5;
  badgeGroup.add(badgeBacking);

  const badgeRing = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.0045, 10, 28), mats.chromeTrim);
  badgeRing.position.z = -0.004;
  badgeGroup.add(badgeRing);

  const badgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.011, 0.006), mats.chromeTrim);
  badgeBar.position.set(0, 0.002, -0.005);
  badgeGroup.add(badgeBar);

  const badgeCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 0), mats.chromeTrim);
  badgeCrest.scale.set(1.5, 0.85, 0.35);
  badgeCrest.position.set(0, 0.004, -0.008);
  badgeGroup.add(badgeCrest);

  taillightsGroup.add(badgeGroup);

  // UNMISTAKABLE 2024-2025 S650 MUSTANG 3-BAR CHEVRON GLOWING CRIMSON LED TAILLIGHTS (3 per side = 6 total!)
  for (const side of [-1, 1] as const) {
    const triBarTs = [0.355, 0.478, 0.600];
    for (let b = 0; b < triBarTs.length; b++) {
      const baseT = triBarTs[b];
      const barGroup = new THREE.Group();
      barGroup.name = `Mustang_TriBar_Tail_${side === 1 ? 'L' : 'R'}_${b + 1}`;

      // Build each thick 3D chevron-angled glowing crimson LED light blade tracing the S650 concave crease!
      const bladePts: THREE.Vector3[] = [];
      const steps = 10;
      for (let k = 0; k <= steps; k++) {
        const f = k / steps; // 0 = bottom, 0.5 = sharp S650 chevron apex, 1 = top
        const vv = 0.545 + f * (0.835 - 0.545);
        // S650 chevron V-bend: middle of each vertical bar kicks slightly outward & forward into the concave crease!
        const chevronKick = 0.024 * (1 - Math.abs(f - 0.5) * 2);
        const tVal = side * (baseT + chevronKick);
        const p = evalMustangRearHorseshoe(tVal, vv, Z_REAR_WRAP);
        // Outer protruding glowing acrylic blade edge
        bladePts.push(new THREE.Vector3(p.x, p.y, p.z + 0.022));
      }

      // Main thick glowing crimson LED tri-bar tube
      const barTube = new THREE.Mesh(buildTrimTube(bladePts, 0.0195, 22, 10, false), mats.taillightLed);
      barGroup.add(barTube);

      // Deep gloss-black housing fin anchoring the 3D LED blade back into the concave tail panel
      const finGeo = buildLoftedPatch(
        2,
        10,
        (u, v) => {
          const vv = 0.545 + v * (0.835 - 0.545);
          const chevronKick = 0.024 * (1 - Math.abs(v - 0.5) * 2);
          const p = evalMustangRearHorseshoe(side * (baseT + chevronKick), vv, Z_REAR_WRAP);
          return [p.x, p.y, p.z + 0.026 + u * (tailRecess - 0.024)];
        },
        { flipWinding: side === -1 },
      );
      barGroup.add(new THREE.Mesh(finGeo, mats.glossBlackPanel));

      taillightsGroup.add(barGroup);
    }

    // Night crimson glow & halo anchor per tri-bar cluster
    const pg = evalMustangRearHorseshoe(side * 0.48, 0.69, Z_REAR_WRAP);
    glowAnchors.push([pg.x, pg.y, pg.z - 0.14]);
    haloPositions.push([pg.x, pg.y, pg.z + 0.008]);
  }

  // 5. Sleek Sculpted S650 Mustang Dark Horse Pedestal Rear Wing (tucked cleanly over the rear decklid!)
  const spoilerGroup = new THREE.Group();
  spoilerGroup.name = 'Mustang_DarkHorse_Rear_Wing';
  const evalWingPt = (u: number, v: number, yOff: number): [number, number, number] => {
    const sU = u * 2 - 1;
    const absU = Math.abs(sU);
    const halfW = 0.76;
    const x = sU * halfW;
    const sweepBack = -0.040 * absU * absU;
    // Tucked cleanly over rear deck (z ∈ [-2.14, -2.35]) so wing never overhangs awkwardly past the bumper!
    const z = -2.14 - v * 0.165 + sweepBack;
    const baseDeckY = evalMustangBeltY(-2.26) + 0.062;
    const wingArc = -0.016 * absU * absU + 0.018 * Math.pow(v, 1.3); // subtle sculpted Gurney flap kick-up
    const chordThickness = yOff * Math.sin(clamp01(0.15 + v * 0.78) * Math.PI);
    return [x, baseDeckY + wingArc + chordThickness, z];
  };
  const wingTop = new THREE.Mesh(
    buildLoftedPatch(28, 8, (u, v) => evalWingPt(u, v, 0.012), { flipWinding: false }),
    mats.glossBlackPanel,
  );
  wingTop.castShadow = true;
  spoilerGroup.add(wingTop);
  spoilerGroup.add(
    new THREE.Mesh(
      buildLoftedPatch(28, 8, (u, v) => evalWingPt(u, v, -0.012), { flipWinding: true }),
      mats.glossBlackPanel,
    ),
  );
  spoilerGroup.add(
    new THREE.Mesh(
      buildLoftedPatch(28, 2, (u, v) => evalWingPt(u, 1.0, -0.010 + v * 0.022), { flipWinding: true }),
      mats.glossBlackPanel,
    ),
  );

  // Swept aerodynamic Dark Horse tapered wing endplate profile (replaces boxy rectangular endplates!)
  const endplateShape = new THREE.Shape();
  endplateShape.moveTo(0.095, -0.016);
  endplateShape.lineTo(-0.088, -0.008);
  endplateShape.lineTo(-0.105, 0.024);
  endplateShape.lineTo(0.060, 0.012);
  endplateShape.closePath();
  const endplateGeo = new THREE.ExtrudeGeometry(endplateShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  endplateGeo.rotateY(Math.PI * 0.5);

  // Twin raked sculpted Dark Horse wing stanchion pedestals & tapered aero endplates
  for (const side of [-1, 1] as const) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.070, 0.125), mats.glossBlackPanel);
    post.position.set(side * 0.42, evalMustangBeltY(-2.22) + 0.032, -2.22);
    post.rotation.x = 0.24;
    spoilerGroup.add(post);

    const endplate = new THREE.Mesh(endplateGeo, mats.glossBlackPanel);
    endplate.position.set(side * 0.755 - 0.006, evalMustangBeltY(-2.26) + 0.056, -2.26);
    spoilerGroup.add(endplate);
  }
  group.add(spoilerGroup);

  // 6. Matte-Black S650 Multi-Fin Rear Diffuser + QUAD 4-INCH POLISHED CHROME EXHAUST TIPS!
  const diffuserGeo = buildLoftedPatch(
    42,
    8,
    (u, v) => {
      const t = (u * 2 - 1) * 0.73;
      const absT = Math.abs(t);
      const vTopDiff = evalDiffuserArchV(absT) + 0.015;
      const vv = 0.01 + v * Math.max(0.02, vTopDiff - 0.01);
      const pt = evalMustangRearHorseshoe(t, vv, Z_REAR_WRAP);
      return [pt.x * 0.992, pt.y, pt.z + 0.022];
    },
    { flipWinding: true },
  );
  group.add(new THREE.Mesh(diffuserGeo, mats.satinBlackTrim));

  // Flush-trimmed vertical aero diffuser strakes (never poking below lower diffuser plane!)
  for (const fx of [-0.24, -0.08, 0.08, 0.24]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.112, 0.086), mats.satinBlackTrim);
    fin.position.set(fx, 0.264, MUSTANG_SPECS.zRear + 0.072);
    fin.rotation.x = 0.16;
    group.add(fin);
  }

  // Signature S650 Mustang GT / Dark Horse QUAD 4-Inch Round Polished Exhaust Tips (2 per side!)
  const pipeOuterGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.12, 24, 1, true);
  pipeOuterGeo.rotateX(Math.PI * 0.5);
  const pipeLipGeo = new THREE.TorusGeometry(0.048, 0.007, 10, 24);
  const pipeInnerGeo = new THREE.CircleGeometry(0.045, 20);

  for (const side of [-1, 1] as const) {
    for (const tTip of [0.39, 0.515]) {
      const exGroup = new THREE.Group();
      exGroup.name = `Mustang_Quad_Exhaust_${side === 1 ? 'L' : 'R'}_${tTip > 0.45 ? 'Outer' : 'Inner'}`;
      const p = evalMustangRearHorseshoe(side * tTip, 0.13, Z_REAR_WRAP);
      exGroup.position.set(p.x, 0.255, p.z + 0.022);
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
  }

  // Rear Ruby-Red Side Markers
  for (const side of [-1, 1] as const) {
    const p = evalMustangRearHorseshoe(side * 0.90, 0.34, Z_REAR_WRAP);
    const marker = new THREE.Group();
    marker.name = `Mustang_Rear_Red_Marker_${side === 1 ? 'L' : 'R'}`;
    marker.position.set(p.x + side * 0.004, p.y, p.z);
    marker.rotation.y = side * 0.09;
    marker.add(new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.026, 0.102), mats.satinBlackTrim));
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.018, 0.088), mats.redMarker);
    lens.position.x = side * 0.002;
    marker.add(lens);
    taillightsGroup.add(marker);
  }

  return { rearGroup: group, taillightsGroup, glowAnchors, haloPositions };
}

/**
 * Builds the complete 8-Part 2024-2025 S650 Ford Mustang Dark Horse / GT Fastback Assembly:
 *   1. Car_Body_Main (shark-nose fascia, hexagonal twin-nostril grille, fastback shell, Dark Horse wing, quad exhausts, 19" wheels)
 *   2. Hood_Engine_Roof (long 1.61m sculpted hood with wide center gloss-black heat extractor)
 *   3. Headlights_Assembly (slim S650 Tri-Bar White LED DRLs + triple projectors + amber markers)
 *   4. Taillights_Assembly (concave gloss-black panel + 3 chevron crimson LED tri-bar blades per side + red markers)
 *   5-8. 4 separate hinged flush fastback doors
 */
export function buildMustangVehicle(mats: CarMaterials): BuiltVehicleAssembly {
  const root = new THREE.Group();
  root.name = 'Apex_Mustang_DarkHorse_8Parts';

  const bodyMain = new THREE.Group();
  bodyMain.name = 'Car_Body_Main';

  for (const side of [-1, 1] as const) {
    bodyMain.add(
      buildMustangFender(
        MUSTANG_SPECS.doorFrontZStart + MUSTANG_SPECS.doorGap * 0.5,
        Z_FRONT_WRAP,
        MUSTANG_SPECS.frontAxleZ,
        MUSTANG_SPECS.frontWheelRadius,
        MUSTANG_SPECS.frontArchRadius,
        side,
        mats,
        `Mustang_Front_Fender_${side === 1 ? 'Left' : 'Right'}`,
      ),
    );
  }

  for (const side of [-1, 1] as const) {
    bodyMain.add(
      buildMustangFender(
        Z_REAR_WRAP,
        MUSTANG_SPECS.doorRearZEnd - MUSTANG_SPECS.doorGap * 0.5,
        MUSTANG_SPECS.rearAxleZ,
        MUSTANG_SPECS.rearWheelRadius,
        MUSTANG_SPECS.rearArchRadius,
        side,
        mats,
        `Mustang_Rear_Quarter_${side === 1 ? 'Left' : 'Right'}`,
      ),
    );
  }

  const front = buildMustangFront(mats);
  bodyMain.add(front.fasciaGroup);
  bodyMain.add(buildMustangGreenhouse(mats));

  const rear = buildMustangRear(mats);
  bodyMain.add(rear.rearGroup);

  // 19-Inch Satin-Black Split-5-Spoke Performance Pack Wheels + Crimson 6-Piston Brembo Calipers
  bodyMain.add(buildAllWheels(mats, MUSTANG_WHEEL_SPECS, mats.redBrakeCaliper, 'splitFive'));

  const hoodAssembly = buildMustangHood(mats);

  const doorsMap = {} as Record<DoorId, THREE.Group>;
  const doorsList: THREE.Group[] = [];
  for (const spec of MUSTANG_DOOR_SPECS) {
    const door = buildMustangSingleDoor(spec, mats);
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
    id: 'mustang',
    meta: VEHICLE_CATALOG.mustang,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly: front.headlightsGroup,
    taillightsAssembly: rear.taillightsGroup,
    doorsMap,
    doorsList,
    doorSpecs: MUSTANG_DOOR_SPECS,
    hoodHinge: MUSTANG_HOOD_HINGE,
    hoodMaxOpenRad: -0.68,
    headlightBeamAnchors: front.beamAnchors,
    headlightHaloPositions: front.haloPositions,
    taillightGlowAnchors: rear.glowAnchors,
    taillightHaloPositions: rear.haloPositions,
    taillightHaloSize: [0.92, 0.52],
  };
}
