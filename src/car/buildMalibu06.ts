import * as THREE from 'three';
import { clamp01, DoorId, DoorSpec, smoothstep } from './carDimensions';
import {
  MALIBU06_DOOR_SPECS,
  MALIBU06_SPECS,
  MALIBU06_WHEEL_SPECS,
  evalMalibu06BeltY,
  evalMalibu06BodySidePoint,
  evalMalibu06FrontHorseshoe,
  evalMalibu06GreenhouseSidePoint,
  evalMalibu06HoodCenterY,
  evalMalibu06RearHorseshoe,
  evalMalibu06RockerY,
  evalMalibu06RoofCenterY,
  evalMalibu06RoofHalfWidth,
  evalMalibu06TrunkCenterY,
  malibu06YToBodyV,
} from './malibu06Dimensions';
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

const Z_FRONT_WRAP = MALIBU06_SPECS.zFrontWrap;
const Z_REAR_WRAP = MALIBU06_SPECS.zRearWrap;
const MALIBU06_HOOD_HINGE: [number, number, number] = [0, 0.916, 0.96];

/**
 * Defines the authentic 2009 Chevrolet Malibu LTZ (7th-gen) swept-back teardrop/cat-eye headlight aperture!
 * Sweeps sharply upward and back along the curved front fenders (|t| ∈ [0.355, 0.785]).
 */
function evalMalibu09HeadlightAperture(absT: number): { vBot: number; vTop: number } {
  const f = clamp01((absT - 0.355) / (0.785 - 0.355));
  return {
    vBot: 0.54 + 0.195 * Math.pow(f, 1.15),
    vTop: 0.825 + 0.135 * Math.pow(f, 0.92),
  };
}

/**
 * Trapezoidal half-width of the 2009 Chevy Malibu Upper Grille port (v ∈ [0.660, 0.815]).
 */
function evalMalibu09UpperGrilleHalfT(vv: number): number {
  const f = clamp01((vv - 0.660) / (0.815 - 0.660));
  return 0.305 + 0.032 * f;
}

/**
 * Inverted-trapezoidal half-width of the 2009 Chevy Malibu Lower Grille port (v ∈ [0.145, 0.505]).
 */
function evalMalibu09LowerGrilleHalfT(vv: number): number {
  const f = clamp01((vv - 0.145) / (0.505 - 0.145));
  return 0.242 + 0.082 * Math.pow(f, 0.85);
}

/**
 * Builds a crisp beveled 3D Chevrolet Gold Bowtie emblem framed in bright chrome.
 */
function buildChevyBowtieBadge(
  scale: number,
  mats: CarMaterials,
  name: string,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const makeBowtieShape = (s: number): THREE.Shape => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.072 * s, 0.014 * s);
    sh.lineTo(-0.028 * s, 0.014 * s);
    sh.lineTo(-0.024 * s, 0.028 * s);
    sh.lineTo(0.024 * s, 0.028 * s);
    sh.lineTo(0.028 * s, 0.014 * s);
    sh.lineTo(0.072 * s, 0.014 * s);
    sh.lineTo(0.058 * s, -0.014 * s);
    sh.lineTo(0.024 * s, -0.014 * s);
    sh.lineTo(0.020 * s, -0.028 * s);
    sh.lineTo(-0.020 * s, -0.028 * s);
    sh.lineTo(-0.024 * s, -0.014 * s);
    sh.lineTo(-0.058 * s, -0.014 * s);
    sh.closePath();
    return sh;
  };

  const rimGeo = new THREE.ExtrudeGeometry(makeBowtieShape(scale * 1.12), {
    depth: 0.008 * scale,
    bevelEnabled: true,
    bevelThickness: 0.002 * scale,
    bevelSize: 0.002 * scale,
    bevelSegments: 2,
  });
  g.add(new THREE.Mesh(rimGeo, mats.fusionSilverGrille));

  const goldGeo = new THREE.ExtrudeGeometry(makeBowtieShape(scale * 0.94), {
    depth: 0.006 * scale,
    bevelEnabled: true,
    bevelThickness: 0.0018 * scale,
    bevelSize: 0.0015 * scale,
    bevelSegments: 2,
  });
  const goldMesh = new THREE.Mesh(goldGeo, mats.chevyGoldBowtie);
  goldMesh.position.z = 0.005 * scale;
  g.add(goldMesh);

  return g;
}

function buildMalibu06Fender(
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
  const paint = mats.malibu06BodyPaint;

  const { geo: fenderGeo } = buildRadialFenderGeometry({
    zStart,
    zEnd,
    axleZ,
    archCenterY,
    archRadius,
    side,
    evalBeltY: evalMalibu06BeltY,
    evalRockerY: evalMalibu06RockerY,
    evalSidePt: evalMalibu06BodySidePoint,
    yToV: malibu06YToBodyV,
  });
  const fenderMesh = new THREE.Mesh(fenderGeo, paint);
  fenderMesh.name = `${name}_Skin`;
  fenderMesh.castShadow = true;
  fenderMesh.receiveShadow = true;
  group.add(fenderMesh);

  const angStart = Math.PI + 0.42;
  const angEnd = -0.42;
  const lipGeo = buildLoftedPatch(
    48,
    6,
    (u, v) => {
      const ang = angStart + (angEnd - angStart) * u;
      const z = axleZ + Math.cos(ang) * archRadius;
      const rockerY = evalMalibu06RockerY(z);
      const yBase = Math.max(rockerY, archCenterY + Math.sin(ang) * archRadius);
      const p = evalMalibu06BodySidePoint(z, malibu06YToBodyV(z, yBase));

      const rollAng = v * Math.PI * 0.5;
      const inset = 0.007 + 0.068 * (1 - Math.cos(rollAng));
      const radialDrop = 0.010 * Math.sin(rollAng);
      const zLip = axleZ + Math.cos(ang) * (archRadius - radialDrop);
      const yLip = Math.max(rockerY - 0.004, archCenterY + Math.sin(ang) * (archRadius - radialDrop));
      return [side * (p.x - inset), yLip, zLip];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(lipGeo, paint));

  const linerGeo = buildLoftedPatch(
    44,
    3,
    (u, v) => {
      const ang = angStart + (angEnd - angStart) * u;
      const rLiner = archRadius - 0.005;
      const z = axleZ + Math.cos(ang) * rLiner;
      const rockerY = evalMalibu06RockerY(z);
      const y = Math.max(rockerY - 0.004, archCenterY + Math.sin(ang) * rLiner);
      const p = evalMalibu06BodySidePoint(z, malibu06YToBodyV(z, y));
      const x = p.x - 0.046 + (0.45 - (p.x - 0.046)) * v;
      return [side * x, y, z];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(linerGeo, mats.interiorDark));

  const wallGeo = new THREE.CircleGeometry(archRadius + 0.10, 28, -0.42, Math.PI + 0.84);
  wallGeo.rotateY(side === 1 ? Math.PI * 0.5 : -Math.PI * 0.5);
  const wallMesh = new THREE.Mesh(wallGeo, mats.interiorDark);
  wallMesh.position.set(side * 0.46, archCenterY, axleZ);
  group.add(wallMesh);

  for (const dir of [-1, 1] as const) {
    const shield = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.30), mats.interiorDark);
    shield.position.set(side * 0.64, archCenterY + 0.04, axleZ + dir * (archRadius - 0.015));
    group.add(shield);
  }

  return group;
}

/**
 * Builds one separate hinged 2009 Chevy Malibu LTZ sedan door with bright chrome LTZ pull handles,
 * chrome lower window beltline molding, gloss-black B-pillar sash, and sculpted burgundy mirrors!
 */
function buildMalibu06SingleDoor(spec: DoorSpec, mats: CarMaterials): THREE.Group {
  const doorGroup = new THREE.Group();
  doorGroup.name = spec.nodeName;
  doorGroup.position.set(spec.hingeX, spec.hingeY, spec.hingeZ);

  const { side, zFront, zRear, hingeX, hingeY, hingeZ, isFront } = spec;
  const paint = mats.malibu06BodyPaint;
  const chrome = mats.fusionSilverGrille;

  const evalDoorOuter = (u: number, v: number): [number, number, number] => {
    const z = zRear + (zFront - zRear) * u;
    const vMapped = 0.085 + v * (1.0 - 0.085);
    const p = evalMalibu06BodySidePoint(z, vMapped);
    return [side * p.x - hingeX, p.y - hingeY, z - hingeZ];
  };

  const outerGeo = buildLoftedPatch(30, 24, evalDoorOuter, {
    flipWinding: side === 1,
    uvScale: [Math.abs(zFront - zRear) * 1.4, 1.1],
  });
  applyAnalyticSideNormals(
    outerGeo,
    evalMalibu06BodySidePoint,
    malibu06YToBodyV,
    side,
    [hingeX, hingeY, hingeZ],
  );
  const outerMesh = new THREE.Mesh(outerGeo, paint);
  outerMesh.name = `${spec.nodeName}_OuterSkin`;
  outerMesh.castShadow = true;
  outerMesh.receiveShadow = true;
  doorGroup.add(outerMesh);

  const thickness = 0.060;
  const innerGeo = buildLoftedPatch(
    16,
    12,
    (u, v) => {
      const z = zRear + 0.01 + (zFront - zRear - 0.02) * u;
      const vMapped = 0.11 + v * 0.87;
      const p = evalMalibu06BodySidePoint(z, vMapped);
      return [side * (p.x - thickness) - hingeX, p.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === -1 },
  );
  doorGroup.add(new THREE.Mesh(innerGeo, mats.interiorDark));

  for (const edgeZ of [zFront, zRear]) {
    const isFrontEdge = edgeZ === zFront;
    const capGeo = buildLoftedPatch(
      2,
      12,
      (u, v) => {
        const vMapped = 0.088 + v * 0.905;
        const p = evalMalibu06BodySidePoint(edgeZ, vMapped);
        return [side * (p.x - u * thickness) - hingeX, p.y - hingeY, edgeZ - hingeZ];
      },
      { flipWinding: isFrontEdge ? side === 1 : side === -1 },
    );
    doorGroup.add(new THREE.Mesh(capGeo, paint));
  }

  // Top beltline seal + Iconic 2009 Malibu LTZ Bright Chrome Lower Window Beltline Trim!
  const topCapGeo = buildLoftedPatch(
    14,
    2,
    (u, v) => {
      const z = zRear + (zFront - zRear) * u;
      const p = evalMalibu06BodySidePoint(z, 1.0);
      return [side * (p.x - v * thickness) - hingeX, p.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === -1 },
  );
  doorGroup.add(new THREE.Mesh(topCapGeo, mats.satinBlackTrim));

  const beltChromePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const z = zRear + 0.004 + (zFront - zRear - 0.008) * (i / 14);
    const p = evalMalibu06BodySidePoint(z, 0.996);
    beltChromePts.push(new THREE.Vector3(side * (p.x + 0.005) - hingeX, p.y + 0.002 - hingeY, z - hingeZ));
  }
  doorGroup.add(new THREE.Mesh(buildTrimTube(beltChromePts, 0.009, 20, 8), chrome));

  // Signature 2009 Malibu LTZ Bright Chrome Pull Door Handle!
  const handleZ = zRear + (zFront - zRear) * 0.22;
  const handlePt = evalMalibu06BodySidePoint(handleZ, 0.80);
  const handleGroup = new THREE.Group();
  handleGroup.name = `${spec.nodeName}_Handle`;
  handleGroup.position.set(side * (handlePt.x + 0.009) - hingeX, handlePt.y - hingeY, handleZ - hingeZ);
  const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.024, 0.152), chrome);
  handleGroup.add(handleBar);
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.122), mats.satinBlackTrim);
  pocket.position.x = -side * 0.007;
  handleGroup.add(pocket);
  doorGroup.add(handleGroup);

  // Sleek Arched 2009 Malibu Sedan Door Window Glass (follows exact A-pillar rake with ZERO front gap!)
  const glassGeo = buildLoftedPatch(
    22,
    10,
    (u, v) => {
      const z = zRear + 0.008 + (zFront - zRear - 0.016) * u;
      const topFrac = isFront
        ? 0.96
        : 0.96 - 0.05 * smoothstep(-0.66, MALIBU06_SPECS.doorRearZEnd, z);
      const gh = evalMalibu06GreenhouseSidePoint(z, v * topFrac);
      return [side * (gh.x - 0.010) - hingeX, gh.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === 1 },
  );
  const glassMesh = new THREE.Mesh(glassGeo, mats.tintedGlass);
  glassMesh.name = `${spec.nodeName}_WindowGlass`;
  glassMesh.renderOrder = 2;
  doorGroup.add(glassMesh);

  // Gloss-black B-pillar door edge sash (matching sleek 2009 Malibu greenhouse!)
  const pillarZ = isFront ? zRear + 0.018 : zFront - 0.018;
  const pillarPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 8; i++) {
    const gh = evalMalibu06GreenhouseSidePoint(pillarZ, (i / 8) * 0.95);
    pillarPts.push(new THREE.Vector3(side * (gh.x - 0.003) - hingeX, gh.y - hingeY, pillarZ - hingeZ));
  }
  doorGroup.add(new THREE.Mesh(buildTrimTube(pillarPts, 0.015, 14, 6), mats.glossBlackPanel));

  if (!isFront) {
    const rearSashPts: THREE.Vector3[] = [];
    const sz = zRear + 0.014;
    for (let i = 0; i <= 8; i++) {
      const gh = evalMalibu06GreenhouseSidePoint(sz, (i / 8) * 0.89);
      rearSashPts.push(new THREE.Vector3(side * (gh.x - 0.003) - hingeX, gh.y - hingeY, sz - hingeZ));
    }
    doorGroup.add(new THREE.Mesh(buildTrimTube(rearSashPts, 0.011, 12, 6), mats.glossBlackPanel));
  }

  // Sculpted Burgundy Red Jewel Body-Color Side Mirror
  if (isFront) {
    const mZ = zFront - 0.14;
    const mBase = evalMalibu06BodySidePoint(mZ, 0.96);
    const mirrorGroup = new THREE.Group();
    mirrorGroup.name = `${spec.nodeName}_SideMirror`;
    mirrorGroup.position.set(side * mBase.x - hingeX, mBase.y + 0.015 - hingeY, mZ - hingeZ);

    const triMount = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.068, 0.102), mats.glossBlackPanel);
    triMount.position.set(side * -0.004, 0.028, 0.016);
    mirrorGroup.add(triMount);

    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.022, 0.056), paint);
    stalk.position.set(side * 0.044, 0.028, -0.008);
    stalk.rotation.z = side * 0.22;
    mirrorGroup.add(stalk);

    const capGeo = new THREE.SphereGeometry(0.062, 18, 12);
    capGeo.scale(1.48, 0.72, 1.08);
    const cap = new THREE.Mesh(capGeo, paint);
    cap.position.set(side * 0.118, 0.056, -0.020);
    cap.castShadow = true;
    mirrorGroup.add(cap);

    const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.136, 0.068), mats.chromeTrim);
    mirrorGlass.position.set(side * 0.118, 0.056, -0.082);
    mirrorGlass.rotation.y = Math.PI + side * 0.15;
    mirrorGroup.add(mirrorGlass);

    doorGroup.add(mirrorGroup);
  }

  return doorGroup;
}

/**
 * SEPARATE PART: Sleek Sculpted 2009 Chevy Malibu LTZ Clamshell Hood (`Hood_Engine_Roof`)
 * Features subtle converging twin hood creases sweeping cleanly from A-pillars toward the upper grille!
 */
function buildMalibu06Hood(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Hood_Engine_Roof';
  group.position.set(...MALIBU06_HOOD_HINGE);

  const localRoot = new THREE.Group();
  localRoot.name = 'Hood_Engine_Roof_Geometry';
  localRoot.position.set(-MALIBU06_HOOD_HINGE[0], -MALIBU06_HOOD_HINGE[1], -MALIBU06_HOOD_HINGE[2]);
  group.add(localRoot);

  const zCowl = 0.96;
  const paint = mats.malibu06BodyPaint;

  const evalHoodY = (z: number, absU: number, v: number): number => {
    const sideAtZ = evalMalibu06BodySidePoint(z, 1.0);
    const centerAtZ = evalMalibu06HoodCenterY(z);
    const yCrown = sideAtZ.y + (centerAtZ - sideAtZ.y) * (1 - Math.pow(absU, 2.0));
    const frontRoll = -0.028 * Math.pow(smoothstep(0.74, 1.0, v), 1.6) * (1 - Math.pow(absU, 2.5));
    const creaseU = 0.45 - 0.13 * v;
    const zone = smoothstep(0.08, 0.28, v) * (1 - smoothstep(0.84, 0.99, v));
    const centerCrown = 0.012 * zone * (1 - smoothstep(creaseU - 0.04, creaseU + 0.05, absU));
    const subtleCrease = 0.005 * zone * Math.exp(-Math.pow((absU - creaseU) / 0.036, 2));
    return yCrown + frontRoll + centerCrown + subtleCrease;
  };

  const hoodGeo = buildLoftedPatch(
    48,
    30,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const cowlEdge = evalMalibu06BodySidePoint(zCowl, 1.0);
      const xRear = sU * cowlEdge.x;
      const nosePt = evalMalibu06FrontHorseshoe(sU, 1.0, Z_FRONT_WRAP);
      const z = zCowl + (nosePt.z - zCowl) * v;
      const sideAtZ = evalMalibu06BodySidePoint(z, 1.0);
      const xLinear = xRear + (nosePt.x - xRear) * v;
      const edgeLock = Math.pow(absU, 2.8) * (1 - Math.pow(v, 2.8));
      const x = xLinear * (1 - edgeLock) + (sU < 0 ? -1 : 1) * sideAtZ.x * edgeLock;
      return [x, evalHoodY(z, absU, v), z];
    },
    { flipWinding: true, uvScale: [2.4, 2.2] },
  );
  const hoodMesh = new THREE.Mesh(hoodGeo, paint);
  hoodMesh.name = 'Malibu09_Hood_Panel';
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  localRoot.add(hoodMesh);

  const underGeo = buildLoftedPatch(
    22,
    16,
    (u, v) => {
      const sU = (u * 2 - 1) * 0.93;
      const vIn = 0.04 + v * 0.90;
      const absU = Math.abs(sU);
      const cowlEdge = evalMalibu06BodySidePoint(zCowl, 1.0);
      const xRear = sU * cowlEdge.x;
      const nosePt = evalMalibu06FrontHorseshoe(sU, 1.0, Z_FRONT_WRAP);
      const z = zCowl + (nosePt.z - zCowl) * vIn;
      const x = xRear + (nosePt.x - xRear) * vIn;
      return [x, evalHoodY(z, absU, vIn) - 0.015, z];
    },
    { flipWinding: false },
  );
  localRoot.add(new THREE.Mesh(underGeo, mats.interiorDark));

  return group;
}

/**
 * Helper: Builds a chrome-ringed bright silver mesh grille port mapped flush onto the 2009 Malibu curved nose.
 */
function buildMalibu09GrillePort(
  vBot: number,
  vTop: number,
  evalHalfT: (vv: number) => number,
  mats: CarMaterials,
  name: string,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Bright silver metallic mesh recessed neatly behind the chrome bezel
  const meshGeo = buildLoftedPatch(
    26,
    8,
    (u, v) => {
      const sU = u * 2 - 1;
      const vv = vBot + (vTop - vBot) * v;
      const ht = evalHalfT(vv);
      const p = evalMalibu06FrontHorseshoe(sU * ht, vv, Z_FRONT_WRAP);
      return [p.x, p.y, p.z - 0.008];
    },
    { flipWinding: false, uvScale: [1.8, 0.9] },
  );
  g.add(new THREE.Mesh(meshGeo, mats.malibuSilverMesh));

  // Crisp bright chrome perimeter bezel with softly rounded OEM corners framing the silver mesh port
  const dv = (vTop - vBot) * 0.16;
  const ringPts: THREE.Vector3[] = [];
  const pushPt = (t: number, vv: number) => {
    const p = evalMalibu06FrontHorseshoe(t, vv, Z_FRONT_WRAP);
    ringPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.008));
  };
  for (let i = 0; i <= 12; i++) {
    const f = i / 12;
    const ht = evalHalfT(vBot) * 0.93;
    pushPt((-1 + 2 * f) * ht, vBot);
  }
  pushPt(evalHalfT(vBot + dv * 0.35) * 0.985, vBot + dv * 0.35);
  for (let i = 1; i <= 6; i++) {
    const vv = vBot + dv + (vTop - vBot - 2 * dv) * (i / 6);
    pushPt(evalHalfT(vv), vv);
  }
  pushPt(evalHalfT(vTop - dv * 0.35) * 0.985, vTop - dv * 0.35);
  for (let i = 0; i <= 12; i++) {
    const f = i / 12;
    const ht = evalHalfT(vTop) * 0.93;
    pushPt((1 - 2 * f) * ht, vTop);
  }
  pushPt(-evalHalfT(vTop - dv * 0.35) * 0.985, vTop - dv * 0.35);
  for (let i = 1; i <= 6; i++) {
    const vv = vTop - dv - (vTop - vBot - 2 * dv) * (i / 6);
    pushPt(-evalHalfT(vv), vv);
  }
  pushPt(-evalHalfT(vBot + dv * 0.35) * 0.985, vBot + dv * 0.35);

  const bezel = new THREE.Mesh(buildTrimTube(ringPts, 0.011, 84, 10, true), mats.fusionSilverGrille);
  bezel.castShadow = true;
  g.add(bezel);

  return g;
}

/**
 * Builds the unmistakable 2009 Chevrolet Malibu LTZ (7th-gen) Red Jewel Front Fascia & `Headlights_Assembly`:
 * - Iconic Dual-Port Chrome-Bezeled Bright Silver Mesh Split Grille!
 * - Burgundy body-color horizontal center bumper divider carrying the centered 3D Gold Chevy Bowtie!
 * - Sleek swept-back teardrop/cat-eye clear-lens headlights with upper-outer amber corner turn signals!
 * - Recessed lower bumper fog-lamp pockets with signature horizontal chrome accent bars & round fog lamps!
 */
function buildMalibu06Front(mats: CarMaterials): {
  fasciaGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  beamAnchors: { position: [number, number, number]; target: [number, number, number] }[];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Malibu09_Front_Fascia';

  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';
  const beamAnchors: { position: [number, number, number]; target: [number, number, number] }[] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = mats.malibu06BodyPaint;
  const chrome = mats.fusionSilverGrille;

  // 1. Full Sculpted Seamless Red Jewel Front Bumper & Fascia Skin
  // (Includes the iconic burgundy horizontal crossbar separating the upper & lower grille ports!)
  const fasciaGeo = buildLoftedPatch(
    80,
    34,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const pt = evalMalibu06FrontHorseshoe(t, v, Z_FRONT_WRAP);

      // Upper dual-port grille recess (v ∈ [0.660, 0.815])
      const uHalf = evalMalibu09UpperGrilleHalfT(v);
      const upperPort =
        smoothstep(0.655, 0.680, v) *
        (1 - smoothstep(0.795, 0.822, v)) *
        (1 - smoothstep(uHalf - 0.025, uHalf + 0.022, absT));

      // Lower dual-port grille recess (v ∈ [0.145, 0.505])
      const lHalf = evalMalibu09LowerGrilleHalfT(v);
      const lowerPort =
        smoothstep(0.135, 0.170, v) *
        (1 - smoothstep(0.485, 0.515, v)) *
        (1 - smoothstep(lHalf - 0.025, lHalf + 0.022, absT));

      // Swept-back teardrop headlight housing recess (|t| ∈ [0.355, 0.785])
      const hl = evalMalibu09HeadlightAperture(absT);
      const hlPocket =
        smoothstep(0.350, 0.375, absT) *
        (1 - smoothstep(0.765, 0.792, absT)) *
        smoothstep(hl.vBot - 0.010, hl.vBot + 0.022, v) *
        (1 - smoothstep(hl.vTop - 0.022, hl.vTop + 0.010, v));

      // Recessed lower corner fog-lamp horizontal slots (|t| ∈ [0.43, 0.69], v ∈ [0.15, 0.27])
      const fogSlot =
        smoothstep(0.42, 0.455, absT) *
        (1 - smoothstep(0.66, 0.70, absT)) *
        smoothstep(0.145, 0.175, v) *
        (1 - smoothstep(0.245, 0.280, v));

      const recess =
        0.044 * Math.max(upperPort, lowerPort) +
        0.056 * hlPocket +
        0.048 * fogSlot;

      // Proud sculpted burgundy center divider bar between upper & lower grille ports!
      const centerBarProud =
        0.016 *
        Math.exp(-Math.pow((v - 0.585) / 0.055, 2)) *
        (1 - smoothstep(0.34, 0.65, absT));

      return [pt.x, pt.y, pt.z + centerBarProud - recess];
    },
    { flipWinding: false, uvScale: [3.0, 1.1] },
  );
  snapHorseshoeEdgeNormals(
    fasciaGeo,
    Z_FRONT_WRAP,
    evalMalibu06BodySidePoint,
    malibu06YToBodyV,
    0.095,
  );
  const fasciaMesh = new THREE.Mesh(fasciaGeo, paint);
  fasciaMesh.name = 'Malibu09_Front_Bumper_Skin';
  fasciaMesh.castShadow = true;
  fasciaMesh.receiveShadow = true;
  group.add(fasciaMesh);

  // 2. ICONIC 2009 CHEVY MALIBU DUAL-PORT CHROME-BEZELED BRIGHT SILVER MESH GRILLES!
  const grilleGroup = new THREE.Group();
  grilleGroup.name = 'Malibu09_DualPort_Grille';

  // Upper thin trapezoidal bright silver mesh port
  grilleGroup.add(
    buildMalibu09GrillePort(
      0.662,
      0.814,
      evalMalibu09UpperGrilleHalfT,
      mats,
      'Malibu09_Upper_Silver_Grille',
    ),
  );

  // Lower larger inverted-trapezoidal bright silver mesh port
  grilleGroup.add(
    buildMalibu09GrillePort(
      0.148,
      0.502,
      evalMalibu09LowerGrilleHalfT,
      mats,
      'Malibu09_Lower_Silver_Grille',
    ),
  );

  // Centered 3D Gold Chevy Bowtie mounted proudly on the burgundy divider bar between the two grilles!
  const bowtiePt = evalMalibu06FrontHorseshoe(0, 0.585, Z_FRONT_WRAP);
  const frontBowtie = buildChevyBowtieBadge(1.16, mats, 'Malibu09_Front_Gold_Bowtie');
  frontBowtie.position.set(bowtiePt.x, bowtiePt.y, bowtiePt.z + 0.022);
  grilleGroup.add(frontBowtie);

  group.add(grilleGroup);

  // 3. SEPARATE PART: 2009 Chevy Malibu Swept-Back Teardrop Headlights & Chrome-Bar Round Fog Lamps
  for (const side of [-1, 1] as const) {
    const lampGroup = new THREE.Group();
    lampGroup.name = `Headlight_Unit_${side === 1 ? 'L' : 'R'}`;

    const tIn = 0.358;
    const tOut = 0.782;

    // Dark headlamp inner recess housing
    const backGeo = buildLoftedPatch(
      18,
      8,
      (u, v) => {
        const absT = tIn + (tOut - tIn) * u;
        const ap = evalMalibu09HeadlightAperture(absT);
        const vv = ap.vBot + (ap.vTop - ap.vBot) * v;
        const pt = evalMalibu06FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        const insetX = side * 0.036 * Math.pow(absT, 2.0);
        const insetZ = 0.052 * (1 - 0.42 * Math.pow(absT, 1.8));
        return [pt.x - insetX, pt.y, pt.z - insetZ];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(backGeo, mats.glossBlackPanel));

    // Bright sculptural chrome multi-reflector inner bucket (exact 2009 Malibu crystal look!)
    const reflGeo = buildLoftedPatch(
      14,
      6,
      (u, v) => {
        const absT = tIn + 0.018 + (tOut - tIn - 0.055) * u;
        const ap = evalMalibu09HeadlightAperture(absT);
        const vv = ap.vBot + 0.025 + (ap.vTop - ap.vBot - 0.045) * v;
        const pt = evalMalibu06FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        const insetX = side * 0.028 * Math.pow(absT, 2.0);
        const insetZ = 0.040 * (1 - 0.42 * Math.pow(absT, 1.8));
        return [pt.x - insetX, pt.y, pt.z - insetZ];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(reflGeo, chrome));

    // Dual sculpted round optical bowls nestled strictly inside the swept-back teardrop clear lens
    const opticsSpec = [
      { absT: 0.47, vFrac: 0.50, rOuter: 0.046, yaw: -0.24 },
      { absT: 0.60, vFrac: 0.52, rOuter: 0.049, yaw: -0.46 },
    ] as const;

    for (const op of opticsSpec) {
      const ap = evalMalibu09HeadlightAperture(op.absT);
      const vv = ap.vBot + (ap.vTop - ap.vBot) * op.vFrac;
      const p = evalMalibu06FrontHorseshoe(side * op.absT, vv, Z_FRONT_WRAP);
      const pod = new THREE.Group();
      pod.position.set(p.x - side * 0.028 * op.absT, p.y, p.z - 0.036);
      pod.rotation.y = side * op.yaw;

      pod.add(new THREE.Mesh(new THREE.TorusGeometry(op.rOuter, 0.0075, 12, 26), chrome));
      const glow = new THREE.Mesh(new THREE.TorusGeometry(op.rOuter * 0.72, 0.008, 10, 24), mats.headlightLed);
      glow.position.z = 0.003;
      pod.add(glow);
      const core = new THREE.Mesh(new THREE.SphereGeometry(op.rOuter * 0.44, 14, 12), mats.headlightLed);
      core.scale.set(1.0, 1.0, 0.45);
      core.position.z = 0.002;
      pod.add(core);
      lampGroup.add(pod);
      haloPositions.push([p.x, p.y, p.z + 0.03]);
    }

    // Iconic 2009 Malibu Upper-Outer Swept Amber Corner Turn Signal (matching reference photo!)
    const amberCornerGeo = buildLoftedPatch(
      10,
      5,
      (u, v) => {
        const absT = 0.675 + 0.095 * u;
        const ap = evalMalibu09HeadlightAperture(absT);
        const vv = ap.vBot + (ap.vTop - ap.vBot) * (0.28 + 0.64 * v);
        const pt = evalMalibu06FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        return [pt.x - side * 0.018 * absT, pt.y, pt.z - 0.018];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(amberCornerGeo, mats.amberMarker));

    // Flush crystal-clear polycarbonate outer headlamp lens following exact swept teardrop contour
    const lensGeo = buildLoftedPatch(
      18,
      8,
      (u, v) => {
        const absT = tIn + (tOut - tIn) * u;
        const ap = evalMalibu09HeadlightAperture(absT);
        const vv = ap.vBot + (ap.vTop - ap.vBot) * v;
        const pt = evalMalibu06FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        return [pt.x, pt.y, pt.z - 0.002];
      },
      { flipWinding: side === -1 },
    );
    const lensMesh = new THREE.Mesh(lensGeo, mats.clearHeadlampGlass);
    lensMesh.renderOrder = 3;
    lampGroup.add(lensMesh);

    // Slim dark perimeter gasket framing the swept teardrop headlamp
    const hlTrimPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const absT = tIn + (tOut - tIn) * (i / 12);
      const ap = evalMalibu09HeadlightAperture(absT);
      const p = evalMalibu06FrontHorseshoe(side * absT, ap.vTop, Z_FRONT_WRAP);
      hlTrimPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.001));
    }
    for (let i = 0; i <= 12; i++) {
      const absT = tOut - (tOut - tIn) * (i / 12);
      const ap = evalMalibu09HeadlightAperture(absT);
      const p = evalMalibu06FrontHorseshoe(side * absT, ap.vBot, Z_FRONT_WRAP);
      hlTrimPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.001));
    }
    lampGroup.add(new THREE.Mesh(buildTrimTube(hlTrimPts, 0.004, 42, 6, true), mats.satinBlackTrim));

    // SIGNATURE 2009 MALIBU LTZ LOWER FOG LAMP POCKET WITH HORIZONTAL CHROME ACCENT BAR!
    const fogSlotGeo = buildLoftedPatch(
      12,
      4,
      (u, v) => {
        const absT = 0.44 + 0.23 * u;
        const vv = 0.165 + 0.090 * v;
        const p = evalMalibu06FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        return [p.x, p.y, p.z - 0.038];
      },
      { flipWinding: side === -1 },
    );
    group.add(new THREE.Mesh(fogSlotGeo, mats.satinBlackTrim));

    // Bright horizontal chrome spear bisecting the fog lamp recess (exact detail visible in photo!)
    const fogBarPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const absT = 0.445 + 0.22 * (i / 10);
      const p = evalMalibu06FrontHorseshoe(side * absT, 0.210, Z_FRONT_WRAP);
      fogBarPts.push(new THREE.Vector3(p.x, p.y, p.z - 0.022));
    }
    group.add(new THREE.Mesh(buildTrimTube(fogBarPts, 0.0085, 14, 6), chrome));

    // Recessed Chrome-Ringed Round Fog Lamp nestled cleanly inside the horizontal chrome bar
    const fogPt = evalMalibu06FrontHorseshoe(side * 0.565, 0.210, Z_FRONT_WRAP);
    const fogYaw = side * -0.28;
    const fogRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0065, 10, 22), chrome);
    fogRing.position.set(fogPt.x - side * 0.010, fogPt.y, fogPt.z - 0.024);
    fogRing.rotation.y = fogYaw;
    lampGroup.add(fogRing);

    const fogGlow = new THREE.Mesh(new THREE.CircleGeometry(0.031, 18), mats.headlightLed);
    fogGlow.position.set(fogPt.x - side * 0.010, fogPt.y, fogPt.z - 0.023);
    fogGlow.rotation.y = fogYaw;
    lampGroup.add(fogGlow);

    const beamPt = evalMalibu06FrontHorseshoe(side * 0.56, 0.72, Z_FRONT_WRAP);
    beamAnchors.push({
      position: [beamPt.x, beamPt.y, beamPt.z + 0.04],
      target: [beamPt.x * 1.12, 0.04, beamPt.z + 7.2],
    });

    headlightsGroup.add(lampGroup);
  }

  return { fasciaGroup: group, headlightsGroup, beamAnchors, haloPositions };
}

/**
 * Builds the authentic 2009 Chevrolet Malibu LTZ Rear End & SEPARATE `Taillights_Assembly`:
 * - Short sleek sculpted trunk decklid with centered Gold Chevy Bowtie & chrome license brow
 * - Signature 2009 Malibu Twin-Dual-Round Red Taillight Assemblies (Corvette/Impala inspired dual round optics!)
 * - Flush rectangular red rear-quarter side marker behind the rear wheel arch (visible in reference photo!)
 * - Dual polished stainless LTZ exhaust tips in the satin-black lower rear valence!
 */
function buildMalibu06Rear(mats: CarMaterials): {
  rearGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  glowAnchors: [number, number, number][];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Malibu09_Rear_Fascia';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';
  const glowAnchors: [number, number, number][] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = mats.malibu06BodyPaint;
  const chrome = mats.fusionSilverGrille;

  // 1. Sculpted Red Jewel Rear Fascia & Trunk Back Panel
  const rearFasciaGeo = buildLoftedPatch(
    68,
    26,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const pt = evalMalibu06RearHorseshoe(t, v, Z_REAR_WRAP);

      const platePocket =
        smoothstep(0.42, 0.46, v) *
        (1 - smoothstep(0.65, 0.69, v)) *
        (1 - smoothstep(0.19, 0.23, absT));

      const tailBay =
        smoothstep(0.39, 0.43, absT) *
        (1 - smoothstep(0.75, 0.79, absT)) *
        smoothstep(0.55, 0.59, v) *
        (1 - smoothstep(0.84, 0.88, v));

      const zIn = 0.036 * platePocket + 0.022 * tailBay;
      return [pt.x, pt.y, pt.z + zIn];
    },
    { flipWinding: true, uvScale: [3.0, 1.1] },
  );
  snapHorseshoeEdgeNormals(
    rearFasciaGeo,
    Z_REAR_WRAP,
    evalMalibu06BodySidePoint,
    malibu06YToBodyV,
    0.095,
  );
  const rearFasciaMesh = new THREE.Mesh(rearFasciaGeo, paint);
  rearFasciaMesh.castShadow = true;
  rearFasciaMesh.receiveShadow = true;
  group.add(rearFasciaMesh);

  // 2. Short Sleek 2009 Malibu Trunk Lid Top Deck (z ∈ [-2.435, -1.74])
  const trunkTopGeo = buildLoftedPatch(
    40,
    18,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const rearPt = evalMalibu06RearHorseshoe(sU, 1.0, Z_REAR_WRAP);
      const zFrontTrunk = -1.74;
      const frontSide = evalMalibu06BodySidePoint(zFrontTrunk, 1.0);

      const z = rearPt.z + (zFrontTrunk - rearPt.z) * v;
      const sideAtZ = evalMalibu06BodySidePoint(z, 1.0);
      const xLinear = rearPt.x + (sU * frontSide.x - rearPt.x) * v;
      const edgeLock = Math.pow(absU, 2.8) * (1 - Math.pow(1 - v, 2.8));
      const x = xLinear * (1 - edgeLock) + (sU < 0 ? -1 : 1) * sideAtZ.x * edgeLock;

      const centerY = evalMalibu06TrunkCenterY(z);
      const y = sideAtZ.y + (centerY - sideAtZ.y) * (1 - Math.pow(absU, 2.0));
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [2.2, 1.2] },
  );
  const trunkTopMesh = new THREE.Mesh(trunkTopGeo, paint);
  trunkTopMesh.castShadow = true;
  trunkTopMesh.receiveShadow = true;
  group.add(trunkTopMesh);

  // Solid opaque trunk inner floor & rear inner shield (zero hollow see-through from any angle!)
  const trunkDeckFloor = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.06, 1.12), mats.interiorDark);
  trunkDeckFloor.position.set(0, 0.42, -1.80);
  group.add(trunkDeckFloor);

  // 3. Centered Rear Gold Chevy Bowtie + Bright Chrome Trunk License Brow Bar
  const rearBowtiePt = evalMalibu06RearHorseshoe(0, 0.80, Z_REAR_WRAP);
  const rearBowtie = buildChevyBowtieBadge(0.95, mats, 'Malibu09_Rear_Gold_Bowtie');
  rearBowtie.position.set(rearBowtiePt.x, rearBowtiePt.y, rearBowtiePt.z - 0.012);
  rearBowtie.rotation.y = Math.PI;
  group.add(rearBowtie);

  const plateBrowPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = -0.24 + 0.48 * (i / 14);
    const p = evalMalibu06RearHorseshoe(t, 0.695, Z_REAR_WRAP);
    plateBrowPts.push(new THREE.Vector3(p.x, p.y, p.z - 0.011));
  }
  group.add(new THREE.Mesh(buildTrimTube(plateBrowPts, 0.009, 18, 6), chrome));

  const platePt = evalMalibu06RearHorseshoe(0, 0.56, Z_REAR_WRAP);
  const plateBack = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.145, 0.010), mats.satinBlackTrim);
  plateBack.position.set(platePt.x, platePt.y, platePt.z + 0.022);
  group.add(plateBack);

  // 4. Lower Satin-Black Rear Valence & Dual Chrome LTZ Exhaust Tips + Flush Rear Quarter Side Marker
  const valenceGeo = buildLoftedPatch(
    44,
    8,
    (u, v) => {
      const t = (u * 2 - 1) * 0.72;
      const vv = 0.01 + v * 0.135;
      const p = evalMalibu06RearHorseshoe(t, vv, Z_REAR_WRAP);
      return [p.x, p.y, p.z - 0.005];
    },
    { flipWinding: true },
  );
  group.add(new THREE.Mesh(valenceGeo, mats.satinBlackTrim));

  for (const side of [-1, 1] as const) {
    // Dual polished stainless LTZ exhaust tips (authentic 2009 Malibu LTZ V6 look!)
    const exPt = evalMalibu06RearHorseshoe(side * 0.45, 0.076, Z_REAR_WRAP);
    const tipGroup = new THREE.Group();
    tipGroup.position.set(exPt.x, exPt.y - 0.006, exPt.z + 0.02);
    const outerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.14, 20, 1, true), mats.exhaustChrome);
    outerPipe.rotation.x = Math.PI * 0.5;
    tipGroup.add(outerPipe);
    const tipLip = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.005, 10, 20), mats.exhaustChrome);
    tipLip.position.z = -0.068;
    tipGroup.add(tipLip);
    const innerBore = new THREE.Mesh(new THREE.CircleGeometry(0.036, 16), mats.exhaustInner);
    innerBore.rotation.y = Math.PI;
    innerBore.position.z = -0.056;
    tipGroup.add(innerBore);
    group.add(tipGroup);

    // Flush rectangular chrome-rimmed red side marker on the rear quarter panel (visible in reference photo!)
    const smGeo = buildLoftedPatch(
      8,
      3,
      (u, v) => {
        const absT = 0.855 + 0.075 * u;
        const vv = 0.56 + 0.042 * v;
        const p = evalMalibu06RearHorseshoe(side * absT, vv, Z_REAR_WRAP);
        return [p.x + side * 0.004, p.y, p.z];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(smGeo, mats.redMarker));
  }

  // 5. SEPARATE PART: Iconic 2009 Chevy Malibu LTZ Twin-Dual-Round Red Wraparound Taillights!
  for (const side of [-1, 1] as const) {
    const tailUnit = new THREE.Group();
    tailUnit.name = `Taillight_Unit_${side === 1 ? 'L' : 'R'}`;

    const tIn = 0.405;
    const tOut = 0.778;
    const vBot = 0.562;
    const vTop = 0.858;

    // Ruby-red wraparound sculpted outer housing
    const redHousingGeo = buildLoftedPatch(
      18,
      8,
      (u, v) => {
        const absT = tIn + (tOut - tIn) * u;
        const innerSweep = 0.025 * (1 - smoothstep(0.0, 0.45, u));
        const vv = vBot + innerSweep + (vTop - (vBot + innerSweep)) * v;
        const pt = evalMalibu06RearHorseshoe(side * absT, vv, Z_REAR_WRAP);
        const proud = 0.011 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
        const offX = side * (0.004 + proud * 0.55) * Math.pow(absT, 2.0);
        const offZ = -(0.005 + proud) * (1 - 0.45 * Math.pow(absT, 2.0));
        return [pt.x + offX, pt.y, pt.z + offZ];
      },
      { flipWinding: side === 1 },
    );
    tailUnit.add(new THREE.Mesh(redHousingGeo, mats.taillightLed));

    // SIGNATURE 2009 MALIBU TWIN DUAL-ROUND CHROME-RINGED OPTICAL ELEMENTS inside each taillight!
    const dualPods = [
      { absT: 0.49, vv: 0.725, r: 0.056, yaw: -0.14 },
      { absT: 0.635, vv: 0.720, r: 0.060, yaw: -0.32 },
    ] as const;

    for (const dp of dualPods) {
      const pt = evalMalibu06RearHorseshoe(side * dp.absT, dp.vv, Z_REAR_WRAP);
      const pod = new THREE.Group();
      pod.position.set(pt.x + side * 0.007, pt.y, pt.z - 0.015);
      pod.rotation.y = Math.PI + side * dp.yaw;

      // Bright chrome accent ring framing each twin circular 2009 Malibu lamp
      pod.add(new THREE.Mesh(new THREE.TorusGeometry(dp.r, 0.008, 12, 26), chrome));
      // Glowing deep crimson circular ring + center optic
      const redRing = new THREE.Mesh(new THREE.TorusGeometry(dp.r * 0.74, 0.009, 10, 24), mats.taillightLed);
      redRing.position.z = 0.003;
      pod.add(redRing);
      const innerDisk = new THREE.Mesh(new THREE.CircleGeometry(dp.r * 0.54, 20), mats.taillightLed);
      innerDisk.position.z = 0.001;
      pod.add(innerDisk);

      tailUnit.add(pod);
    }

    // Crisp slim inner clear reverse light bar at lower-inner edge
    const clearRevGeo = buildLoftedPatch(
      10,
      4,
      (u, v) => {
        const absT = 0.42 + 0.14 * u;
        const vv = 0.605 + 0.044 * v;
        const pt = evalMalibu06RearHorseshoe(side * absT, vv, Z_REAR_WRAP);
        return [pt.x, pt.y, pt.z - 0.015];
      },
      { flipWinding: side === 1 },
    );
    tailUnit.add(new THREE.Mesh(clearRevGeo, chrome));

    // Sleek dark perimeter gasket framing the full taillight housing
    const tlTrimPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const f = i / 12;
      const absT = tIn + (tOut - tIn) * f;
      const p = evalMalibu06RearHorseshoe(side * absT, vTop, Z_REAR_WRAP);
      tlTrimPts.push(new THREE.Vector3(p.x + side * 0.004 * Math.pow(absT, 2), p.y, p.z - 0.004));
    }
    for (let i = 0; i <= 12; i++) {
      const f = 1 - i / 12;
      const absT = tIn + (tOut - tIn) * f;
      const innerSweep = 0.025 * (1 - smoothstep(0.0, 0.45, f));
      const p = evalMalibu06RearHorseshoe(side * absT, vBot + innerSweep, Z_REAR_WRAP);
      tlTrimPts.push(new THREE.Vector3(p.x + side * 0.004 * Math.pow(absT, 2), p.y, p.z - 0.004));
    }
    tailUnit.add(new THREE.Mesh(buildTrimTube(tlTrimPts, 0.004, 42, 6, true), mats.satinBlackTrim));

    const glowPt = evalMalibu06RearHorseshoe(side * 0.58, 0.72, Z_REAR_WRAP);
    glowAnchors.push([glowPt.x, glowPt.y, glowPt.z - 0.04]);
    haloPositions.push([glowPt.x, glowPt.y, glowPt.z - 0.05]);

    taillightsGroup.add(tailUnit);
  }

  // Center high-mount LED 3rd brake light
  const chmsl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.020, 0.024), mats.taillightLed);
  chmsl.position.set(0, evalMalibu06TrunkCenterY(-1.74) + 0.036, -1.73);
  taillightsGroup.add(chmsl);

  return { rearGroup: group, taillightsGroup, glowAnchors, haloPositions };
}

/**
 * Builds the sleek sweeping 2009 Chevy Malibu LTZ arched greenhouse, full 360-degree chrome window surround,
 * lower chrome rocker molding strip, flush dark sunroof, rear roof stubby antenna, and tucked cabin/engine bay!
 */
function buildMalibu06GreenhouseAndUnderbody(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Malibu09_Greenhouse_And_Chassis';
  const paint = mats.malibu06BodyPaint;
  const chrome = mats.fusionSilverGrille;

  // 1. Sleek Arched Burgundy Roof Panel (z ∈ [-0.86, +0.24])
  const roofGeo = buildLoftedPatch(
    28,
    20,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const zBase = -0.86 + (0.24 - -0.86) * v;
      const halfW = evalMalibu06RoofHalfWidth(zBase);
      const x = sU * halfW;
      const y = evalMalibu06RoofCenterY(zBase) - 0.036 * absU * absU;
      const z = zBase + 0.042 * (1 - absU * absU) * v;
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [1.8, 1.8] },
  );
  const roofMesh = new THREE.Mesh(roofGeo, paint);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // Flush Dark Tinted Glass Sunroof Panel (visible on roof in reference photo!)
  const sunroofGeo = buildLoftedPatch(
    14,
    10,
    (u, v) => {
      const sU = (u * 2 - 1) * 0.68;
      const absU = Math.abs(sU);
      const z = -0.32 + (0.14 - -0.32) * v;
      const halfW = evalMalibu06RoofHalfWidth(z);
      const x = sU * halfW;
      const y = evalMalibu06RoofCenterY(z) - 0.036 * absU * absU + 0.003;
      return [x, y, z];
    },
    { flipWinding: true },
  );
  group.add(new THREE.Mesh(sunroofGeo, mats.glossBlackPanel));

  // Small stubby rear roof radio antenna (visible on rear roof in reference photo!)
  const antY = evalMalibu06RoofCenterY(-0.76);
  const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.020, 0.016, 12), mats.satinBlackTrim);
  antBase.position.set(0, antY + 0.005, -0.76);
  group.add(antBase);
  const antMast = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.006, 0.095, 8), mats.satinBlackTrim);
  antMast.position.set(0, antY + 0.050, -0.785);
  antMast.rotation.x = -0.45;
  group.add(antMast);

  // 2. Steeply Raked Aerodynamic 2009 Malibu Windshield (bows forward at center, sits 0.000mm flush on A-pillars!)
  const evalWsPoint = (sU: number, v: number): [number, number, number] => {
    const absU = Math.abs(sU);
    const z = 0.24 + (1.12 - 0.24) * v;
    const halfW = evalMalibu06RoofHalfWidth(z);
    const x = sU * halfW;
    const y = evalMalibu06RoofCenterY(z) - 0.036 * absU * absU;
    const zCurve = z + 0.042 * (1 - absU * absU);
    return [x, y, zCurve];
  };

  const wsGeo = buildLoftedPatch(24, 12, (u, v) => evalWsPoint(u * 2 - 1, v), {
    flipWinding: true,
  });
  const wsMesh = new THREE.Mesh(wsGeo, mats.tintedGlass);
  wsMesh.renderOrder = 2;
  group.add(wsMesh);

  // Solid Matte-Black Wiper Cowl Panel sealing the gap between rear of hood (z=0.96) and curved windshield base!
  const cowlGeo = buildLoftedPatch(
    24,
    6,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const wsBot = evalWsPoint(sU, 1.0);
      const hoodEdge = evalMalibu06BodySidePoint(0.96, 1.0);
      const hoodX = sU * hoodEdge.x;
      const hoodY =
        hoodEdge.y +
        (evalMalibu06HoodCenterY(0.96) - hoodEdge.y) * (1 - absU * absU) -
        0.010;
      return [
        wsBot[0] + (hoodX - wsBot[0]) * v,
        wsBot[1] - 0.004 + (hoodY - (wsBot[1] - 0.004)) * v,
        wsBot[2] + (0.96 - wsBot[2]) * v,
      ];
    },
    { flipWinding: false },
  );
  group.add(new THREE.Mesh(cowlGeo, mats.satinBlackTrim));

  for (const wx of [-0.26, 0.24]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.012, 0.016), mats.satinBlackTrim);
    wiper.position.set(wx, 0.908, 1.08);
    wiper.rotation.y = -0.06;
    group.add(wiper);
  }

  const evalRearGlassPoint = (sU: number, v: number): [number, number, number] => {
    const absU = Math.abs(sU);
    const z = -1.74 + (-0.86 - -1.74) * v;
    const halfW = evalMalibu06RoofHalfWidth(z) - 0.056 * (1 - v * 0.42);
    const x = sU * halfW;
    const roofY = evalMalibu06RoofCenterY(z) - 0.036 * absU * absU;
    const sideBase = evalMalibu06BodySidePoint(-1.74, 1.0);
    const baseDeckY =
      sideBase.y +
      (evalMalibu06TrunkCenterY(-1.74) - sideBase.y) *
        (1 - Math.pow(clamp01(Math.abs(x) / sideBase.x), 2.0));
    const baseBlend = Math.pow(1 - v, 2.8);
    const y = roofY * (1 - baseBlend) + (baseDeckY - 0.002) * baseBlend;
    return [x, y, z];
  };

  // 3. Long Flowing Fastback-Style Rear Backlight Glass (z ∈ [-1.74, -0.86], flush with roof header!)
  const rearGlassGeo = buildLoftedPatch(24, 12, (u, v) => evalRearGlassPoint(u * 2 - 1, v), {
    flipWinding: true,
  });
  const rearGlassMesh = new THREE.Mesh(rearGlassGeo, mats.tintedGlass);
  rearGlassMesh.renderOrder = 2;
  group.add(rearGlassMesh);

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
  group.add(new THREE.Mesh(buildTrimTube(gasketPts, 0.006, 52, 8, true), mats.satinBlackTrim));

  // Sweeping C-pillar leading edge framing the curved 2009 Malibu rear quarter window!
  const evalCPillarLeadZ = (vFrac: number): number => {
    return -1.30 + 0.44 * Math.pow(clamp01(vFrac), 1.16);
  };

  // 4. Sculpted Body-Color A-Pillars, Flush Roof Rails, FULL 360-DEGREE CHROME WINDOW SURROUND, C-Pillars & Chrome Rocker Molding!
  for (const side of [-1, 1] as const) {
    // Sculpted solid A-pillar panel bridging cleanly between windshield edge and front door window opening (ZERO gap!)
    const aPillarStripGeo = buildLoftedPatch(
      14,
      4,
      (u, v) => {
        const z = 0.24 + (1.12 - 0.24) * u;
        const wsEdge = evalWsPoint(side * (1 - 0.04 * (1 - v)), u);
        const baseFade = 1 - smoothstep(0.76, 1.0, u);
        const outerX = side * (evalMalibu06RoofHalfWidth(z) + 0.008 * baseFade);
        const outerY = evalMalibu06RoofCenterY(z) - 0.036;
        return [
          wsEdge[0] + (outerX - wsEdge[0]) * v,
          wsEdge[1] + 0.003 * baseFade + (outerY - (wsEdge[1] + 0.003 * baseFade)) * v,
          wsEdge[2] + (z - wsEdge[2]) * v,
        ];
      },
      { flipWinding: side === -1 },
    );
    const aPillarMesh = new THREE.Mesh(aPillarStripGeo, paint);
    aPillarMesh.castShadow = true;
    group.add(aPillarMesh);

    // Sleek flush body-color continuous A-pillar + roof rail molding (zero header kink!)
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 26; i++) {
      const f = i / 26;
      const z = 1.12 + (-0.86 - 1.12) * f;
      railPts.push(
        new THREE.Vector3(
          side * evalMalibu06RoofHalfWidth(z),
          evalMalibu06RoofCenterY(z) - 0.036,
          z,
        ),
      );
    }
    group.add(new THREE.Mesh(buildTrimTube(railPts, 0.014, 42, 10), paint));

    // ICONIC 2009 MALIBU LTZ CONTINUOUS CURVED UPPER & C-PILLAR CHROME WINDOW SURROUND (hugs exact glass edge!)
    const chromeArchPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const z = MALIBU06_SPECS.doorFrontZStart + (-0.86 - MALIBU06_SPECS.doorFrontZStart) * (i / 24);
      const p = evalMalibu06GreenhouseSidePoint(z, 0.96);
      chromeArchPts.push(new THREE.Vector3(side * (p.x + 0.003), p.y - 0.002, z));
    }
    for (let i = 1; i <= 10; i++) {
      const vFrac = 0.96 * (1 - i / 10);
      const z = evalCPillarLeadZ(vFrac);
      const p = evalMalibu06GreenhouseSidePoint(z, Math.max(0.02, vFrac));
      chromeArchPts.push(new THREE.Vector3(side * (p.x + 0.003), p.y - 0.001 * vFrac, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(chromeArchPts, 0.0085, 64, 8), chrome));

    // Lower chrome window beltline continuing cleanly beneath the fixed rear quarter glass!
    const qtrChromePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const z = -1.30 + (MALIBU06_SPECS.doorRearZEnd - -1.30) * (i / 8);
      const p = evalMalibu06BodySidePoint(z, 0.996);
      qtrChromePts.push(new THREE.Vector3(side * (p.x + 0.005), p.y + 0.002, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(qtrChromePts, 0.009, 14, 8), chrome));

    // Fixed triangular rear quarter opera glass (6-window 2009 Malibu curved greenhouse!)
    const qtrGlassGeo = buildLoftedPatch(
      10,
      10,
      (u, v) => {
        const vFrac = v * 0.96;
        const zRearLim = evalCPillarLeadZ(vFrac);
        const zFrontLim = MALIBU06_SPECS.doorRearZEnd + 0.01;
        const z = zRearLim + (zFrontLim - zRearLim) * u;
        const p = evalMalibu06GreenhouseSidePoint(z, vFrac);
        return [side * (p.x - 0.010), p.y, z];
      },
      { flipWinding: side === 1 },
    );
    const qtrGlass = new THREE.Mesh(qtrGlassGeo, mats.tintedGlass);
    qtrGlass.renderOrder = 2;
    group.add(qtrGlass);

    // Tucked structural B-pillar post (never peeks through closed 4mm door shutline!)
    const bPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const p = evalMalibu06GreenhouseSidePoint(MALIBU06_SPECS.doorSplitZ, i / 8);
      bPts.push(new THREE.Vector3(side * (p.x - 0.032), p.y, MALIBU06_SPECS.doorSplitZ));
    }
    group.add(new THREE.Mesh(buildTrimTube(bPts, 0.018, 12, 6), mats.interiorDark));

    const bLower = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.68, 0.044), mats.interiorDark);
    bLower.position.set(side * 0.75, 0.52, MALIBU06_SPECS.doorSplitZ);
    group.add(bLower);

    // Seamless Single-Piece Flowing Red Jewel Malibu C-Pillar Sail Panel (stitches 0.000mm to roof header!)
    const cPillarGeo = buildLoftedPatch(
      24,
      18,
      (u, v) => {
        const vClamped = clamp01(v);
        const zLead = evalCPillarLeadZ(vClamped);
        const pLead = evalMalibu06GreenhouseSidePoint(zLead, vClamped);
        const glassPt = evalRearGlassPoint(1.0, vClamped);

        const z = glassPt[2] + (zLead - glassPt[2]) * u;
        const shoulder = evalMalibu06BodySidePoint(z, 1.0);
        const baseMask = Math.pow(1 - vClamped, 2.2);

        const xInterp = glassPt[0] + (pLead.x - glassPt[0]) * u;
        const yInterp = glassPt[1] + (pLead.y - glassPt[1]) * u;

        const baseX = glassPt[0] + (shoulder.x - glassPt[0]) * u;
        const baseY = glassPt[1] + (shoulder.y - glassPt[1]) * u;

        const archBulgeX = 0.012 * Math.sin(u * Math.PI) * Math.sin(vClamped * Math.PI);
        const archBulgeY = 0.010 * Math.sin(u * Math.PI) * Math.sin(vClamped * Math.PI);

        return [
          side * (xInterp * (1 - baseMask) + baseX * baseMask + archBulgeX),
          yInterp * (1 - baseMask) + baseY * baseMask + archBulgeY,
          z,
        ];
      },
      { flipWinding: side === 1, uvScale: [1.2, 0.9] },
    );
    const cPillar = new THREE.Mesh(cPillarGeo, paint);
    cPillar.castShadow = true;
    cPillar.receiveShadow = true;
    group.add(cPillar);

    // FIXED UPWARD WINDING (side === 1) so rear quarter shoulder below C-pillar is 100% solid from above!
    const shoulderCapGeo = buildLoftedPatch(
      12,
      6,
      (u, v) => {
        const z = -1.74 + (-1.30 - -1.74) * u;
        const sh = evalMalibu06BodySidePoint(z, 1.0);
        const glassBase = evalRearGlassPoint(1.0, 0);
        const leadBase = evalMalibu06GreenhouseSidePoint(-1.30, 0.0);
        const innerX = glassBase[0] + (leadBase.x - glassBase[0]) * u;
        const innerY = glassBase[1] + (leadBase.y - glassBase[1]) * u;
        return [
          side * (sh.x + (innerX - sh.x) * v),
          sh.y + (innerY - sh.y) * v,
          z,
        ];
      },
      { flipWinding: side === 1, uvScale: [0.8, 0.4] },
    );
    const shoulderCap = new THREE.Mesh(shoulderCapGeo, paint);
    shoulderCap.castShadow = true;
    shoulderCap.receiveShadow = true;
    group.add(shoulderCap);

    // Structural Rocker Sill + Iconic 2009 Malibu LTZ Bright Chrome Lower Rocker Trim Strip!
    const sillGeo = buildLoftedPatch(
      20,
      8,
      (u, v) => {
        const z =
          MALIBU06_SPECS.doorRearZEnd -
          0.04 +
          (MALIBU06_SPECS.doorFrontZStart + 0.04 - (MALIBU06_SPECS.doorRearZEnd - 0.04)) * u;
        const p = evalMalibu06BodySidePoint(z, v * 0.092);
        return [side * p.x, p.y, z];
      },
      { flipWinding: side === 1, uvScale: [2.0, 0.25] },
    );
    applyAnalyticSideNormals(sillGeo, evalMalibu06BodySidePoint, malibu06YToBodyV, side);
    group.add(new THREE.Mesh(sillGeo, paint));

    const rockerChromePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const z = -0.96 + (1.02 - -0.96) * (i / 16);
      const p = evalMalibu06BodySidePoint(z, 0.072);
      rockerChromePts.push(new THREE.Vector3(side * (p.x + 0.006), p.y, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(rockerChromePts, 0.008, 22, 6), chrome));

    const jambStep = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.055, 1.94), mats.interiorDark);
    jambStep.position.set(side * 0.70, 0.22, 0.02);
    group.add(jambStep);

    for (const jZ of [MALIBU06_SPECS.doorFrontZStart + 0.005, MALIBU06_SPECS.doorRearZEnd - 0.005]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.60, 0.036), mats.interiorDark);
      post.position.set(side * 0.74, 0.54, jZ);
      group.add(post);
    }
  }

  // 5. Tucked Dark Interior Cabin Tub & 3.6L DOHC V6 LTZ Engine Bay (strictly inside rocker/bumper envelope!)
  const floorpan = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.05, 3.68), mats.interiorDark);
  floorpan.position.set(0, 0.215, 0.0);
  group.add(floorpan);

  const frontBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.62, 0.08), mats.interiorDark);
  frontBulkhead.position.set(0, 0.52, 0.96);
  group.add(frontBulkhead);

  const rearBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.66, 0.08), mats.interiorDark);
  rearBulkhead.position.set(0, 0.56, -1.24);
  group.add(rearBulkhead);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.22, 0.42), mats.satinBlackTrim);
  dash.position.set(0, 0.75, 0.68);
  group.add(dash);

  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.017, 10, 22), mats.satinBlackTrim);
  steering.position.set(0.35, 0.82, 0.42);
  steering.rotation.x = -0.34;
  group.add(steering);

  for (const side of [-1, 1] as const) {
    const fCush = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.46), mats.interiorDark);
    fCush.position.set(side * 0.34, 0.35, 0.14);
    group.add(fCush);

    const fBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.60, 0.11), mats.interiorDark);
    fBack.position.set(side * 0.34, 0.66, -0.08);
    fBack.rotation.x = -0.20;
    group.add(fBack);

    const fHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.17, 0.09), mats.satinBlackTrim);
    fHead.position.set(side * 0.34, 1.00, -0.16);
    group.add(fHead);
  }

  const rBench = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.14, 0.48), mats.interiorDark);
  rBench.position.set(0, 0.38, -0.64);
  group.add(rBench);

  const rBack = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.58, 0.12), mats.interiorDark);
  rBack.position.set(0, 0.68, -0.90);
  rBack.rotation.x = -0.22;
  group.add(rBack);

  const rearDeckTray = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.04, 0.54), mats.interiorDark);
  rearDeckTray.position.set(0, 0.94, -1.32);
  group.add(rearDeckTray);

  // Transverse 3.6L V6 LTZ Engine Bay
  const engineBay = new THREE.Group();
  engineBay.name = 'Malibu09_Engine_Bay';

  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.32, 0.54), mats.satinBlackTrim);
  engineBlock.position.set(0.06, 0.48, 1.48);
  engineBay.add(engineBlock);

  const engineCover = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.42), mats.glossBlackPanel);
  engineCover.position.set(0.06, 0.67, 1.48);
  engineBay.add(engineCover);

  const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.20, 0.28), mats.satinBlackTrim);
  airbox.position.set(-0.44, 0.56, 1.62);
  engineBay.add(airbox);

  const radiator = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.38, 0.08), mats.satinBlackTrim);
  radiator.position.set(0, 0.48, 2.00);
  engineBay.add(radiator);

  for (const side of [-1, 1] as const) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 16), mats.interiorDark);
    strut.position.set(side * 0.58, 0.56, MALIBU06_SPECS.frontAxleZ);
    engineBay.add(strut);
  }
  group.add(engineBay);

  return group;
}

/**
 * Builds the complete modular 8-part 2009 Chevrolet Malibu LTZ 4-Door Sedan (Red Jewel Tintcoat).
 */
export function buildMalibu06Vehicle(mats: CarMaterials): BuiltVehicleAssembly {
  const root = new THREE.Group();
  root.name = 'ApexMalibu09_Root';

  const bodyMain = new THREE.Group();
  bodyMain.name = 'Car_Body_Main';

  for (const side of [-1, 1] as const) {
    bodyMain.add(
      buildMalibu06Fender(
        MALIBU06_SPECS.doorFrontZStart,
        Z_FRONT_WRAP,
        MALIBU06_SPECS.frontAxleZ,
        MALIBU06_SPECS.frontArchCenterY,
        MALIBU06_SPECS.frontArchRadius,
        side,
        mats,
        `Malibu09_FrontFender_${side === 1 ? 'L' : 'R'}`,
      ),
    );
    bodyMain.add(
      buildMalibu06Fender(
        Z_REAR_WRAP,
        MALIBU06_SPECS.doorRearZEnd,
        MALIBU06_SPECS.rearAxleZ,
        MALIBU06_SPECS.rearArchCenterY,
        MALIBU06_SPECS.rearArchRadius,
        side,
        mats,
        `Malibu09_RearQuarter_${side === 1 ? 'L' : 'R'}`,
      ),
    );
  }

  const {
    fasciaGroup,
    headlightsGroup,
    beamAnchors: headlightBeamAnchors,
    haloPositions: headlightHaloPositions,
  } = buildMalibu06Front(mats);
  bodyMain.add(fasciaGroup);

  const {
    rearGroup,
    taillightsGroup,
    glowAnchors: taillightGlowAnchors,
    haloPositions: taillightHaloPositions,
  } = buildMalibu06Rear(mats);
  bodyMain.add(rearGroup);

  bodyMain.add(buildMalibu06GreenhouseAndUnderbody(mats));

  const wheels = buildAllWheels(mats, MALIBU06_WHEEL_SPECS, mats.brakeCaliper, 'machinedTen');
  bodyMain.add(wheels);

  const hoodAssembly = buildMalibu06Hood(mats);

  const doorsList: THREE.Group[] = [];
  const doorsMap = {} as Record<DoorId, THREE.Group>;
  for (const spec of MALIBU06_DOOR_SPECS) {
    const door = buildMalibu06SingleDoor(spec, mats);
    doorsMap[spec.id] = door;
    doorsList.push(door);
  }

  root.add(bodyMain);
  root.add(hoodAssembly);
  root.add(headlightsGroup);
  root.add(taillightsGroup);
  for (const d of doorsList) {
    root.add(d);
  }

  return {
    id: 'malibu06',
    meta: VEHICLE_CATALOG.malibu06,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly: headlightsGroup,
    taillightsAssembly: taillightsGroup,
    doorsMap,
    doorsList,
    doorSpecs: MALIBU06_DOOR_SPECS,
    hoodHinge: MALIBU06_HOOD_HINGE,
    hoodMaxOpenRad: -0.68,
    headlightBeamAnchors,
    headlightHaloPositions,
    taillightGlowAnchors,
    taillightHaloPositions,
    taillightHaloSize: [0.76, 0.46],
  };
}
