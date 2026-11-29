import * as THREE from 'three';
import { clamp01, DoorId, DoorSpec, smoothstep } from './carDimensions';
import {
  FUSION08_DOOR_SPECS,
  FUSION08_SPECS,
  FUSION08_WHEEL_SPECS,
  evalFusion08BeltY,
  evalFusion08BodySidePoint,
  evalFusion08FrontHorseshoe,
  evalFusion08GreenhouseSidePoint,
  evalFusion08HoodCenterY,
  evalFusion08RearHorseshoe,
  evalFusion08RockerY,
  evalFusion08RoofCenterY,
  evalFusion08RoofHalfWidth,
  evalFusion08TrunkCenterY,
  fusion08YToBodyV,
} from './fusion08Dimensions';
import { CarMaterials } from './materials';
import {
  applyAnalyticSideNormals,
  buildLoftedPatch,
  buildRadialFenderGeometry,
  buildRoundedRectRingGeometry,
  buildTrimTube,
  snapHorseshoeEdgeNormals,
} from './surfaceLoft';
import { buildAllWheels } from './buildWheels';
import { BuiltVehicleAssembly, VEHICLE_CATALOG } from './vehicleTypes';

const Z_FRONT_WRAP = FUSION08_SPECS.zFrontWrap;
const Z_REAR_WRAP = FUSION08_SPECS.zRearWrap;
const FUSION08_HOOD_HINGE: [number, number, number] = [0, 0.892, 0.98];

/**
 * Defines the authentic 2008/2009 Ford Fusion SEL upper front aperture (matching reference photos 1:1):
 * - Center (|t| <= 0.375): Bold trapezoidal bay for the iconic wide 3-Bar Silver/Chrome Grille (v ∈ [0.415, 0.868])
 * - Flanking (|t| ∈ [0.375, 0.755]): Sharp diagonal swept-back triangular wedge Fusion headlights rising up onto the fender!
 */
function evalFusion08FrontAperture(absT: number): { vBot: number; vTop: number } {
  const lampStep = smoothstep(0.352, 0.376, absT);
  const outerSweep = smoothstep(0.376, 0.755, absT);
  return {
    vBot: 0.415 + 0.068 * lampStep + 0.258 * Math.pow(outerSweep, 1.12),
    vTop: 0.868 + 0.098 * Math.pow(outerSweep, 0.92),
  };
}

/**
 * Trapezoidal half-width of the 2008/2009 Fusion 3-bar chrome grille as a function of v ∈ [0.415, 0.868].
 * Broad at the top under the hood brow (0.368), tapering boldly inward toward the lower bumper (0.285).
 */
function evalFusion08GrilleHalfT(vv: number): number {
  const f = clamp01((vv - 0.415) / (0.868 - 0.415));
  return 0.285 + 0.083 * f;
}

/**
 * Builds one smooth 2008/2009 Ford Fusion sedan fender flank with Class-A radial arch geometry,
 * subtle rolled OEM lip, and deep matte-black wheelhouse liner.
 */
function buildFusion08Fender(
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
  const paint = mats.fusion08BodyPaint;

  const { geo: fenderGeo } = buildRadialFenderGeometry({
    zStart,
    zEnd,
    axleZ,
    archCenterY,
    archRadius,
    side,
    evalBeltY: evalFusion08BeltY,
    evalRockerY: evalFusion08RockerY,
    evalSidePt: evalFusion08BodySidePoint,
    yToV: fusion08YToBodyV,
  });
  const fenderMesh = new THREE.Mesh(fenderGeo, paint);
  fenderMesh.name = `${name}_Skin`;
  fenderMesh.castShadow = true;
  fenderMesh.receiveShadow = true;
  group.add(fenderMesh);

  // Rolled inward painted wheel-arch return lip
  const angStart = Math.PI + 0.42;
  const angEnd = -0.42;
  const lipGeo = buildLoftedPatch(
    48,
    6,
    (u, v) => {
      const ang = angStart + (angEnd - angStart) * u;
      const z = axleZ + Math.cos(ang) * archRadius;
      const rockerY = evalFusion08RockerY(z);
      const yBase = Math.max(rockerY, archCenterY + Math.sin(ang) * archRadius);
      const p = evalFusion08BodySidePoint(z, fusion08YToBodyV(z, yBase));

      const rollAng = v * Math.PI * 0.5;
      const inset = 0.007 + 0.072 * (1 - Math.cos(rollAng));
      const radialDrop = 0.010 * Math.sin(rollAng);
      const zLip = axleZ + Math.cos(ang) * (archRadius - radialDrop);
      const yLip = Math.max(rockerY - 0.004, archCenterY + Math.sin(ang) * (archRadius - radialDrop));
      return [side * (p.x - inset), yLip, zLip];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(lipGeo, paint));

  // Airtight deep matte-black wheelhouse arch liner
  const linerGeo = buildLoftedPatch(
    44,
    3,
    (u, v) => {
      const ang = angStart + (angEnd - angStart) * u;
      const rLiner = archRadius - 0.005;
      const z = axleZ + Math.cos(ang) * rLiner;
      const rockerY = evalFusion08RockerY(z);
      const y = Math.max(rockerY - 0.004, archCenterY + Math.sin(ang) * rLiner);
      const p = evalFusion08BodySidePoint(z, fusion08YToBodyV(z, y));
      const x = p.x - 0.048 + (0.46 - (p.x - 0.048)) * v;
      return [side * x, y, z];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(linerGeo, mats.interiorDark));

  // Inner wheelwell bulkhead & splash shields
  const wallGeo = new THREE.CircleGeometry(archRadius + 0.10, 28, -0.42, Math.PI + 0.84);
  wallGeo.rotateY(side === 1 ? Math.PI * 0.5 : -Math.PI * 0.5);
  const wallMesh = new THREE.Mesh(wallGeo, mats.interiorDark);
  wallMesh.position.set(side * 0.48, archCenterY, axleZ);
  group.add(wallMesh);

  for (const dir of [-1, 1] as const) {
    const shield = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.30), mats.interiorDark);
    shield.position.set(side * 0.66, archCenterY + 0.04, axleZ + dir * (archRadius - 0.015));
    group.add(shield);
  }

  return group;
}

/**
 * Builds one separate hinged 2008 Ford Fusion SEL 4-Door Sedan Door with body-color + chrome SEL
 * pull handle, bright chrome lower beltline molding, upright tinted window glass, and body-color mirrors.
 */
function buildFusion08SingleDoor(spec: DoorSpec, mats: CarMaterials): THREE.Group {
  const doorGroup = new THREE.Group();
  doorGroup.name = spec.nodeName;
  doorGroup.position.set(spec.hingeX, spec.hingeY, spec.hingeZ);

  const { side, zFront, zRear, hingeX, hingeY, hingeZ, isFront } = spec;
  const paint = mats.fusion08BodyPaint;

  const evalDoorOuter = (u: number, v: number): [number, number, number] => {
    const z = zRear + (zFront - zRear) * u;
    const vMapped = 0.085 + v * (1.0 - 0.085);
    const p = evalFusion08BodySidePoint(z, vMapped);
    return [side * p.x - hingeX, p.y - hingeY, z - hingeZ];
  };

  // Outer painted door skin
  const outerGeo = buildLoftedPatch(30, 24, evalDoorOuter, {
    flipWinding: side === 1,
    uvScale: [Math.abs(zFront - zRear) * 1.4, 1.1],
  });
  applyAnalyticSideNormals(
    outerGeo,
    evalFusion08BodySidePoint,
    fusion08YToBodyV,
    side,
    [hingeX, hingeY, hingeZ],
  );
  const outerMesh = new THREE.Mesh(outerGeo, paint);
  outerMesh.name = `${spec.nodeName}_OuterSkin`;
  outerMesh.castShadow = true;
  outerMesh.receiveShadow = true;
  doorGroup.add(outerMesh);

  // Inner door card
  const thickness = 0.062;
  const innerGeo = buildLoftedPatch(
    16,
    12,
    (u, v) => {
      const z = zRear + 0.01 + (zFront - zRear - 0.02) * u;
      const vMapped = 0.11 + v * 0.87;
      const p = evalFusion08BodySidePoint(z, vMapped);
      return [side * (p.x - thickness) - hingeX, p.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === -1 },
  );
  doorGroup.add(new THREE.Mesh(innerGeo, mats.interiorDark));

  // Front & rear door jamb end caps
  for (const edgeZ of [zFront, zRear]) {
    const isFrontEdge = edgeZ === zFront;
    const capGeo = buildLoftedPatch(
      2,
      12,
      (u, v) => {
        const vMapped = 0.088 + v * 0.905;
        const p = evalFusion08BodySidePoint(edgeZ, vMapped);
        return [side * (p.x - u * thickness) - hingeX, p.y - hingeY, edgeZ - hingeZ];
      },
      { flipWinding: isFrontEdge ? side === 1 : side === -1 },
    );
    doorGroup.add(new THREE.Mesh(capGeo, paint));
  }

  // Top beltline seal + bright SEL Chrome Lower Window Beltline Molding!
  const topCapGeo = buildLoftedPatch(
    14,
    2,
    (u, v) => {
      const z = zRear + (zFront - zRear) * u;
      const p = evalFusion08BodySidePoint(z, 1.0);
      return [side * (p.x - v * thickness) - hingeX, p.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === -1 },
  );
  doorGroup.add(new THREE.Mesh(topCapGeo, mats.satinBlackTrim));

  const beltChromePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) {
    const z = zRear + 0.008 + (zFront - zRear - 0.016) * (i / 12);
    const p = evalFusion08BodySidePoint(z, 0.994);
    beltChromePts.push(new THREE.Vector3(side * (p.x + 0.005) - hingeX, p.y + 0.002 - hingeY, z - hingeZ));
  }
  doorGroup.add(new THREE.Mesh(buildTrimTube(beltChromePts, 0.0085, 18, 6), mats.fusionSilverGrille));

  // Authentic 2009 Ford Fusion Sport Blue body-color aerodynamic pull door handle with subtle SEL chrome accent
  const handleZ = zRear + (zFront - zRear) * 0.22;
  const handlePt = evalFusion08BodySidePoint(handleZ, 0.80);
  const handleGroup = new THREE.Group();
  handleGroup.name = `${spec.nodeName}_Handle`;
  handleGroup.position.set(side * (handlePt.x + 0.008) - hingeX, handlePt.y - hingeY, handleZ - hingeZ);
  const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.023, 0.148), paint);
  handleGroup.add(handleBar);
  const handleChromeEdge = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.006, 0.136), mats.fusionSilverGrille);
  handleChromeEdge.position.set(side * 0.008, 0.005, 0);
  handleGroup.add(handleChromeEdge);
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.030, 0.120), mats.satinBlackTrim);
  pocket.position.x = -side * 0.007;
  handleGroup.add(pocket);
  doorGroup.add(handleGroup);

  // Upright 2008/2009 Fusion midsize sedan door window glass (follows exact A-pillar rake with ZERO front gap!)
  const glassGeo = buildLoftedPatch(
    22,
    10,
    (u, v) => {
      const z = zRear + 0.008 + (zFront - zRear - 0.016) * u;
      const topFrac = isFront
        ? 0.96
        : 0.96 - 0.04 * smoothstep(-0.66, FUSION08_SPECS.doorRearZEnd, z);
      const gh = evalFusion08GreenhouseSidePoint(z, v * topFrac);
      return [side * (gh.x - 0.010) - hingeX, gh.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === 1 },
  );
  const glassMesh = new THREE.Mesh(glassGeo, mats.tintedGlass);
  glassMesh.name = `${spec.nodeName}_WindowGlass`;
  glassMesh.renderOrder = 2;
  doorGroup.add(glassMesh);

  // Flush satin-black B-pillar door edge sash
  const pillarZ = isFront ? zRear + 0.020 : zFront - 0.020;
  const pillarPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 8; i++) {
    const gh = evalFusion08GreenhouseSidePoint(pillarZ, (i / 8) * 0.96);
    pillarPts.push(new THREE.Vector3(side * (gh.x - 0.003) - hingeX, gh.y - hingeY, pillarZ - hingeZ));
  }
  doorGroup.add(new THREE.Mesh(buildTrimTube(pillarPts, 0.016, 14, 6), mats.glossBlackPanel));

  // Rear door vertical quarter-window division sash on rear edge
  if (!isFront) {
    const rearSashPts: THREE.Vector3[] = [];
    const sz = zRear + 0.015;
    for (let i = 0; i <= 8; i++) {
      const gh = evalFusion08GreenhouseSidePoint(sz, (i / 8) * 0.93);
      rearSashPts.push(new THREE.Vector3(side * (gh.x - 0.003) - hingeX, gh.y - hingeY, sz - hingeZ));
    }
    doorGroup.add(new THREE.Mesh(buildTrimTube(rearSashPts, 0.012, 12, 6), mats.satinBlackTrim));
  }

  // Front Sport Blue body-color aerodynamic sedan side mirrors
  if (isFront) {
    const mZ = zFront - 0.14;
    const mBase = evalFusion08BodySidePoint(mZ, 0.96);
    const mirrorGroup = new THREE.Group();
    mirrorGroup.name = `${spec.nodeName}_SideMirror`;
    mirrorGroup.position.set(side * mBase.x - hingeX, mBase.y + 0.015 - hingeY, mZ - hingeZ);

    const triangleMount = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.068, 0.102), mats.glossBlackPanel);
    triangleMount.position.set(side * -0.004, 0.028, 0.016);
    mirrorGroup.add(triangleMount);

    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.022, 0.056), paint);
    stalk.position.set(side * 0.044, 0.028, -0.008);
    stalk.rotation.z = side * 0.22;
    mirrorGroup.add(stalk);

    const capGeo = new THREE.SphereGeometry(0.064, 18, 12);
    capGeo.scale(1.42, 0.74, 1.06);
    const cap = new THREE.Mesh(capGeo, paint);
    cap.position.set(side * 0.116, 0.056, -0.020);
    cap.castShadow = true;
    mirrorGroup.add(cap);

    const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.138, 0.072), mats.chromeTrim);
    mirrorGlass.position.set(side * 0.116, 0.056, -0.082);
    mirrorGlass.rotation.y = Math.PI + side * 0.15;
    mirrorGroup.add(mirrorGlass);

    doorGroup.add(mirrorGroup);
  }

  return doorGroup;
}

/**
 * SEPARATE PART: 2008 Ford Fusion SEL Sculpted Clamshell Hood (`Hood_Engine_Roof`)
 * Smooth midsize sedan hood with Ford's signature twin converging longitudinal power creases
 * running cleanly from the A-pillars down to the top corners of the 3-bar silver grille.
 */
function buildFusion08Hood(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Hood_Engine_Roof';
  group.position.set(...FUSION08_HOOD_HINGE);

  const localRoot = new THREE.Group();
  localRoot.name = 'Hood_Engine_Roof_Geometry';
  localRoot.position.set(-FUSION08_HOOD_HINGE[0], -FUSION08_HOOD_HINGE[1], -FUSION08_HOOD_HINGE[2]);
  group.add(localRoot);

  const zCowl = 0.98;
  const paint = mats.fusion08BodyPaint;

  const evalHoodY = (z: number, absU: number, v: number): number => {
    const sideAtZ = evalFusion08BodySidePoint(z, 1.0);
    const centerAtZ = evalFusion08HoodCenterY(z);
    const yCrown = sideAtZ.y + (centerAtZ - sideAtZ.y) * (1 - Math.pow(absU, 2.0));
    const frontRoll = -0.022 * Math.pow(smoothstep(0.78, 1.0, v), 1.65) * (1 - Math.pow(absU, 2.6));

    // Signature 2008 Ford Fusion center hood power dome & twin converging crisp character creases
    const creaseU = 0.44 - 0.11 * v;
    const domeZone = smoothstep(0.06, 0.24, v) * (1 - smoothstep(0.84, 0.99, v));
    const centerDome = 0.015 * domeZone * (1 - smoothstep(creaseU - 0.04, creaseU + 0.05, absU));
    const twinCrease =
      0.0065 *
      domeZone *
      Math.exp(-Math.pow((absU - creaseU) / 0.036, 2));

    return yCrown + frontRoll + centerDome + twinCrease;
  };

  const hoodGeo = buildLoftedPatch(
    50,
    32,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const cowlEdge = evalFusion08BodySidePoint(zCowl, 1.0);
      const xRear = sU * cowlEdge.x;

      const nosePt = evalFusion08FrontHorseshoe(sU, 1.0, Z_FRONT_WRAP);
      const z = zCowl + (nosePt.z - zCowl) * v;
      const sideAtZ = evalFusion08BodySidePoint(z, 1.0);
      const xLinear = xRear + (nosePt.x - xRear) * v;
      const edgeLock = Math.pow(absU, 2.8) * (1 - Math.pow(v, 2.8));
      const x = xLinear * (1 - edgeLock) + (sU < 0 ? -1 : 1) * sideAtZ.x * edgeLock;

      return [x, evalHoodY(z, absU, v), z];
    },
    { flipWinding: true, uvScale: [2.4, 2.2] },
  );
  const hoodMesh = new THREE.Mesh(hoodGeo, paint);
  hoodMesh.name = 'Fusion08_Hood_Panel';
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  localRoot.add(hoodMesh);

  // Strictly inset dark underside hood liner (never peeks out around blue perimeter!)
  const underGeo = buildLoftedPatch(
    24,
    18,
    (u, v) => {
      const sU = (u * 2 - 1) * 0.93;
      const vIn = 0.04 + v * 0.90;
      const absU = Math.abs(sU);
      const cowlEdge = evalFusion08BodySidePoint(zCowl, 1.0);
      const xRear = sU * cowlEdge.x;
      const nosePt = evalFusion08FrontHorseshoe(sU, 1.0, Z_FRONT_WRAP);
      const z = zCowl + (nosePt.z - zCowl) * vIn;
      const x = xRear + (nosePt.x - xRear) * vIn;
      return [x, evalHoodY(z, absU, vIn) - 0.015, z];
    },
    { flipWinding: false },
  );
  const underMesh = new THREE.Mesh(underGeo, mats.interiorDark);
  underMesh.name = 'Fusion08_Hood_Underside';
  localRoot.add(underMesh);

  return group;
}

/**
 * Helper: Builds a single sculpted 3D thick chrome/silver horizontal razor bar curved along
 * the 2008 Ford Fusion front nose horseshoe (with front face, top bevel, bottom bevel, and end caps!).
 */
function buildCurvedSilverGrilleBar(
  vBot: number,
  vTop: number,
  zProtrude: number,
  zBack: number,
  mat: THREE.Material,
  name: string,
): THREE.Group {
  const barGroup = new THREE.Group();
  barGroup.name = name;
  const vMid = 0.5 * (vBot + vTop);
  const halfTTop = evalFusion08GrilleHalfT(vTop) - 0.008;
  const halfTBot = evalFusion08GrilleHalfT(vBot) - 0.008;

  const evalBarPt = (u: number, v: number, zOff: number): [number, number, number] => {
    const sU = u * 2 - 1;
    const vv = vBot + (vTop - vBot) * v;
    const halfT = halfTBot + (halfTTop - halfTBot) * v;
    const t = sU * halfT;
    const pt = evalFusion08FrontHorseshoe(t, vv, Z_FRONT_WRAP);
    // Crisp slight center bevel crown along the vertical face of each razor bar
    const bevelProfile = 0.006 * Math.sin(v * Math.PI);
    return [pt.x, pt.y, pt.z + zOff + bevelProfile];
  };

  // Front mirror-silver face
  const frontGeo = buildLoftedPatch(28, 6, (u, v) => evalBarPt(u, v, zProtrude), {
    flipWinding: false,
    uvScale: [1.6, 0.25],
  });
  const frontMesh = new THREE.Mesh(frontGeo, mat);
  frontMesh.castShadow = true;
  frontMesh.receiveShadow = true;
  barGroup.add(frontMesh);

  // Top beveled return face
  const topGeo = buildLoftedPatch(
    28,
    3,
    (u, v) => {
      const sU = u * 2 - 1;
      const t = sU * halfTTop;
      const pt = evalFusion08FrontHorseshoe(t, vTop, Z_FRONT_WRAP);
      const zOff = zProtrude + (zBack - zProtrude) * v;
      return [pt.x, pt.y - 0.002 * v, pt.z + zOff];
    },
    { flipWinding: true },
  );
  barGroup.add(new THREE.Mesh(topGeo, mat));

  // Bottom beveled return face
  const botGeo = buildLoftedPatch(
    28,
    3,
    (u, v) => {
      const sU = u * 2 - 1;
      const t = sU * halfTBot;
      const pt = evalFusion08FrontHorseshoe(t, vBot, Z_FRONT_WRAP);
      const zOff = zProtrude + (zBack - zProtrude) * v;
      return [pt.x, pt.y + 0.002 * v, pt.z + zOff];
    },
    { flipWinding: false },
  );
  barGroup.add(new THREE.Mesh(botGeo, mat));

  // Crisp subtle upper & lower silver edge highlight rods
  for (const edgeV of [vBot + 0.004, vTop - 0.004]) {
    const pts: THREE.Vector3[] = [];
    const ht = evalFusion08GrilleHalfT(edgeV) - 0.010;
    for (let i = 0; i <= 18; i++) {
      const t = (-1 + (2 * i) / 18) * ht;
      const p = evalFusion08FrontHorseshoe(t, edgeV, Z_FRONT_WRAP);
      pts.push(new THREE.Vector3(p.x, p.y, p.z + zProtrude + 0.002));
    }
    barGroup.add(new THREE.Mesh(buildTrimTube(pts, 0.0045, 22, 6), mat));
  }

  // Left & Right side thickness caps
  for (const side of [-1, 1] as const) {
    const capGeo = buildLoftedPatch(
      3,
      4,
      (u, v) => {
        const vv = vBot + (vTop - vBot) * v;
        const ht = halfTBot + (halfTTop - halfTBot) * v;
        const pt = evalFusion08FrontHorseshoe(side * ht, vv, Z_FRONT_WRAP);
        const zOff = zProtrude + (zBack - zProtrude) * u;
        return [pt.x, pt.y, pt.z + zOff];
      },
      { flipWinding: side === -1 },
    );
    barGroup.add(new THREE.Mesh(capGeo, mat));
  }

  // Subtle recessed dark-shadow divider line directly behind bar edge so stacked bars read ultra-crisp
  const pMid = evalFusion08FrontHorseshoe(0, vMid, Z_FRONT_WRAP);
  void pMid;

  return barGroup;
}

/**
 * Builds the unmistakable 2008 Ford Fusion SEL Sport Blue Front Fascia with its iconic
 * 3-BAR SILVER/CHROME HORIZONTAL GRILLE + Blue Oval Emblem + Stepped Clear-Lens Headlights
 * + Lower Air Dam & Chrome-Bezeled Bumper Fog Lamps!
 */
function buildFusion08Front(mats: CarMaterials): {
  fasciaGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  beamAnchors: { position: [number, number, number]; target: [number, number, number] }[];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Fusion08_Front_Fascia';

  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';
  const beamAnchors: { position: [number, number, number]; target: [number, number, number] }[] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = mats.fusion08BodyPaint;
  const silver = mats.fusionSilverGrille;

  // 1. Sculpted Sport Blue Upper Nose Brow above the 3-Bar Grille & Headlights
  const upperBrowGeo = buildLoftedPatch(
    68,
    10,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const { vTop } = evalFusion08FrontAperture(absT);
      const vv = vTop + v * (1.0 - vTop);
      const pt = evalFusion08FrontHorseshoe(t, vv, Z_FRONT_WRAP);
      const lipTuck = -0.012 * Math.pow(1 - smoothstep(0.0, 0.35, v), 1.6) * (1 - smoothstep(0.70, 0.80, absT));
      return [pt.x, pt.y, pt.z + lipTuck];
    },
    { flipWinding: false, uvScale: [3.0, 0.35] },
  );
  snapHorseshoeEdgeNormals(
    upperBrowGeo,
    Z_FRONT_WRAP,
    evalFusion08BodySidePoint,
    fusion08YToBodyV,
    0.095,
  );
  const upperBrow = new THREE.Mesh(upperBrowGeo, paint);
  upperBrow.castShadow = true;
  upperBrow.receiveShadow = true;
  group.add(upperBrow);

  // 2. Sculpted Sport Blue Lower Front Bumper with recessed lower center air-dam & twin fog-lamp pockets
  const lowerBumperGeo = buildLoftedPatch(
    72,
    24,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const { vBot } = evalFusion08FrontAperture(absT);
      const vv = v * vBot;
      const pt = evalFusion08FrontHorseshoe(t, vv, Z_FRONT_WRAP);

      // Clean wide horizontal lower radiator intake slot (|t| <= 0.36, vv ∈ [0.09, 0.27])
      const lowerMouth =
        smoothstep(0.09, 0.14, vv) *
        (1 - smoothstep(0.24, 0.29, vv)) *
        (1 - smoothstep(0.33, 0.39, absT));

      // Twin wide lower side intake/fog-lamp bumper pockets (|t| ∈ [0.40, 0.67], vv ∈ [0.11, 0.28])
      const fogPocket =
        smoothstep(0.39, 0.43, absT) *
        (1 - smoothstep(0.64, 0.68, absT)) *
        smoothstep(0.10, 0.14, vv) *
        (1 - smoothstep(0.25, 0.29, vv));

      const recess = 0.068 * Math.max(lowerMouth, fogPocket * 0.88);
      const bumperBar =
        0.014 *
        Math.exp(-Math.pow((vv - 0.35) / 0.055, 2)) *
        (1 - smoothstep(0.68, 0.90, absT));
      const chinCurve =
        0.015 *
        Math.exp(-Math.pow((vv - 0.055) / 0.052, 2)) *
        (1 - smoothstep(0.70, 0.92, absT));
      const topTuck = -0.012 * Math.pow(smoothstep(0.84, 1.0, v), 1.6) * (1 - smoothstep(0.70, 0.80, absT));

      return [pt.x, pt.y, pt.z + bumperBar + chinCurve - recess + topTuck];
    },
    { flipWinding: false, uvScale: [3.0, 0.8] },
  );
  snapHorseshoeEdgeNormals(
    lowerBumperGeo,
    Z_FRONT_WRAP,
    evalFusion08BodySidePoint,
    fusion08YToBodyV,
    0.095,
  );
  const lowerBumper = new THREE.Mesh(lowerBumperGeo, paint);
  lowerBumper.castShadow = true;
  lowerBumper.receiveShadow = true;
  group.add(lowerBumper);

  // 3. Painted Sport Blue Outer Front Fender Cheeks flanking the swept wedge headlights (|t| ∈ [0.752, 1.0])
  for (const side of [-1, 1] as const) {
    const cheekGeo = buildLoftedPatch(
      18,
      12,
      (u, v) => {
        const absT = 0.752 + (1.0 - 0.752) * u;
        const t = side * absT;
        const { vBot, vTop } = evalFusion08FrontAperture(absT);
        const vv = vBot - 0.005 + v * (vTop - vBot + 0.010);
        const pt = evalFusion08FrontHorseshoe(t, vv, Z_FRONT_WRAP);
        const edgeRoll = -0.012 * Math.pow(1 - smoothstep(0.0, 0.25, u), 1.8);
        return [pt.x, pt.y, pt.z + edgeRoll];
      },
      { flipWinding: side === -1, uvScale: [0.8, 0.5] },
    );
    snapHorseshoeEdgeNormals(
      cheekGeo,
      Z_FRONT_WRAP,
      evalFusion08BodySidePoint,
      fusion08YToBodyV,
      0.095,
    );
    const cheek = new THREE.Mesh(cheekGeo, paint);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    group.add(cheek);

    // Authentic 2009 Ford Fusion amber bumper side-marker lens ahead of the front wheel arch!
    const markerGeo = buildLoftedPatch(
      8,
      3,
      (u, v) => {
        const absT = 0.85 + 0.085 * u;
        const vv = 0.365 + 0.042 * v;
        const pt = evalFusion08FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        return [pt.x + side * 0.003, pt.y, pt.z + 0.002];
      },
      { flipWinding: side === -1 },
    );
    group.add(new THREE.Mesh(markerGeo, mats.amberMarker));

    // Painted trapezoidal bumper cheek transition wedges bridging the lower grille taper to inner headlight edge!
    const wedgeGeo = buildLoftedPatch(
      8,
      12,
      (u, v) => {
        const vv = 0.415 + (0.868 - 0.415) * v;
        const tInner = evalFusion08GrilleHalfT(vv);
        const tOuter = 0.388;
        const absT = tInner + (tOuter - tInner) * u;
        const pt = evalFusion08FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        return [pt.x, pt.y, pt.z - 0.004];
      },
      { flipWinding: side === -1, uvScale: [0.3, 0.5] },
    );
    const wedge = new THREE.Mesh(wedgeGeo, paint);
    wedge.castShadow = true;
    wedge.receiveShadow = true;
    group.add(wedge);
  }

  // 4. THE ICONIC 2008/2009 FORD FUSION 3-BAR SILVER/CHROME HORIZONTAL BLADE GRILLE!
  const grilleGroup = new THREE.Group();
  grilleGroup.name = 'Fusion08_3Bar_Silver_Grille';

  // Deep dark recessed honeycomb grille cavity behind the 3 bright chrome horizontal blades
  const grilleBackGeo = buildLoftedPatch(
    28,
    10,
    (u, v) => {
      const sU = u * 2 - 1;
      const vv = 0.418 + (0.866 - 0.418) * v;
      const ht = evalFusion08GrilleHalfT(vv) + 0.012;
      const pt = evalFusion08FrontHorseshoe(sU * ht, vv, Z_FRONT_WRAP);
      return [pt.x, pt.y, pt.z - 0.056];
    },
    { flipWinding: false, uvScale: [2.4, 1.2] },
  );
  grilleGroup.add(new THREE.Mesh(grilleBackGeo, mats.honeycombGrille));

  const grilleWallBack = buildLoftedPatch(
    28,
    4,
    (u, v) => {
      const sU = u * 2 - 1;
      const vv = 0.415 + (0.868 - 0.415) * v;
      const ht = evalFusion08GrilleHalfT(vv) + 0.020;
      const pt = evalFusion08FrontHorseshoe(sU * ht, vv, Z_FRONT_WRAP);
      return [pt.x, pt.y, pt.z - 0.068];
    },
    { flipWinding: false },
  );
  grilleGroup.add(new THREE.Mesh(grilleWallBack, mats.glossBlackPanel));

  // Subtle slim dark-chrome outer grille pocket surround (lets the 3 wide chrome blades command the nose!)
  const framePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const f = i / 14;
    const t = (-1 + 2 * f) * evalFusion08GrilleHalfT(0.422);
    const p = evalFusion08FrontHorseshoe(t, 0.422, Z_FRONT_WRAP);
    framePts.push(new THREE.Vector3(p.x, p.y, p.z + 0.002));
  }
  for (let i = 1; i <= 10; i++) {
    const vv = 0.422 + (0.862 - 0.422) * (i / 10);
    const p = evalFusion08FrontHorseshoe(evalFusion08GrilleHalfT(vv), vv, Z_FRONT_WRAP);
    framePts.push(new THREE.Vector3(p.x, p.y, p.z + 0.002));
  }
  for (let i = 1; i <= 14; i++) {
    const f = i / 14;
    const t = (1 - 2 * f) * evalFusion08GrilleHalfT(0.862);
    const p = evalFusion08FrontHorseshoe(t, 0.862, Z_FRONT_WRAP);
    framePts.push(new THREE.Vector3(p.x, p.y, p.z + 0.002));
  }
  for (let i = 1; i < 10; i++) {
    const vv = 0.862 - (0.862 - 0.422) * (i / 10);
    const p = evalFusion08FrontHorseshoe(-evalFusion08GrilleHalfT(vv), vv, Z_FRONT_WRAP);
    framePts.push(new THREE.Vector3(p.x, p.y, p.z + 0.002));
  }
  const chromeFrameMesh = new THREE.Mesh(buildTrimTube(framePts, 0.006, 84, 8, true), mats.satinBlackTrim);
  chromeFrameMesh.name = 'Grille_Perimeter_Gasket';
  grilleGroup.add(chromeFrameMesh);

  // THE 3 SIGNATURE WIDE SCULPTED SILVER/CHROME HORIZONTAL RAZOR BLADES (exact reference proportions!)
  grilleGroup.add(buildCurvedSilverGrilleBar(0.752, 0.842, 0.017, -0.044, silver, 'Grille_Silver_Bar_Top'));
  grilleGroup.add(buildCurvedSilverGrilleBar(0.600, 0.690, 0.019, -0.044, silver, 'Grille_Silver_Bar_Mid'));
  grilleGroup.add(buildCurvedSilverGrilleBar(0.448, 0.538, 0.016, -0.044, silver, 'Grille_Silver_Bar_Bot'));

  // Iconic centered Blue Oval + Chrome Ring Grille Badge nestled cleanly on the middle silver blade!
  const emblemPt = evalFusion08FrontHorseshoe(0, 0.645, Z_FRONT_WRAP);
  const emblemGroup = new THREE.Group();
  emblemGroup.name = 'Fusion08_Front_Blue_Oval';
  emblemGroup.position.set(emblemPt.x, emblemPt.y, emblemPt.z + 0.027);

  const ovalRing = new THREE.Mesh(new THREE.TorusGeometry(0.050, 0.008, 12, 32), silver);
  ovalRing.scale.set(1.56, 0.64, 0.85);
  emblemGroup.add(ovalRing);

  const ovalCoreGeo = new THREE.CylinderGeometry(0.047, 0.047, 0.012, 28);
  ovalCoreGeo.rotateX(Math.PI * 0.5);
  ovalCoreGeo.scale(1.50, 0.60, 1.0);
  const ovalCore = new THREE.Mesh(ovalCoreGeo, mats.fusionBlueEmblem);
  ovalCore.position.z = -0.002;
  emblemGroup.add(ovalCore);

  const scriptBar = new THREE.Mesh(new THREE.BoxGeometry(0.080, 0.009, 0.004), silver);
  scriptBar.position.z = 0.006;
  emblemGroup.add(scriptBar);
  grilleGroup.add(emblemGroup);

  group.add(grilleGroup);

  // 5. Wide Lower Center Air Dam Honeycomb Mesh + Horizontal Black Louver Slat
  const lowerIntakeGeo = buildLoftedPatch(
    24,
    6,
    (u, v) => {
      const t = (u * 2 - 1) * 0.35;
      const vv = 0.105 + 0.155 * v;
      const pt = evalFusion08FrontHorseshoe(t, vv, Z_FRONT_WRAP);
      return [pt.x, pt.y, pt.z - 0.042];
    },
    { flipWinding: false, uvScale: [2.6, 0.6] },
  );
  group.add(new THREE.Mesh(lowerIntakeGeo, mats.honeycombGrille));

  const lowerSlatPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = (-1 + (2 * i) / 16) * 0.35;
    const p = evalFusion08FrontHorseshoe(t, 0.184, Z_FRONT_WRAP);
    lowerSlatPts.push(new THREE.Vector3(p.x, p.y, p.z - 0.020));
  }
  group.add(new THREE.Mesh(buildTrimTube(lowerSlatPts, 0.0085, 20, 6), mats.satinBlackTrim));

  const lowerValencePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = -0.82 + 1.64 * (i / 26);
    const p = evalFusion08FrontHorseshoe(t, 0.015, Z_FRONT_WRAP);
    lowerValencePts.push(new THREE.Vector3(p.x, p.y - 0.006, p.z + 0.004));
  }
  group.add(new THREE.Mesh(buildTrimTube(lowerValencePts, 0.012, 34, 8), mats.satinBlackTrim));

  // 6. SEPARATE PART: Iconic 2008/2009 Ford Fusion Sharp Swept-Back Wedge Clear Headlights + Lower Black Intake Fog Pods
  for (const side of [-1, 1] as const) {
    const lampGroup = new THREE.Group();
    lampGroup.name = `Headlight_Unit_${side === 1 ? 'L' : 'R'}`;

    const tIn = 0.376;
    const tOut = 0.755;

    const backGeo = buildLoftedPatch(
      18,
      8,
      (u, v) => {
        const absT = tIn + (tOut - tIn) * u;
        const ap = evalFusion08FrontAperture(absT);
        const vv = ap.vBot + (ap.vTop - ap.vBot) * v;
        const pt = evalFusion08FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        const insetX = side * 0.044 * Math.pow(absT, 2.0);
        const insetZ = 0.068 * (1 - 0.42 * Math.pow(absT, 1.8));
        return [pt.x - insetX, pt.y, pt.z - insetZ];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(backGeo, mats.glossBlackPanel));

    // Bright chrome sculpted multi-tier reflector tray inside the triangular wedge headlamp
    const reflectorGeo = buildLoftedPatch(
      14,
      6,
      (u, v) => {
        const absT = tIn + 0.018 + (tOut - tIn - 0.042) * u;
        const ap = evalFusion08FrontAperture(absT);
        const vv = ap.vBot + 0.02 + (ap.vTop - ap.vBot - 0.04) * v;
        const pt = evalFusion08FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        const insetX = side * 0.034 * Math.pow(absT, 2.0);
        const insetZ = 0.050 * (1 - 0.42 * Math.pow(absT, 1.8));
        return [pt.x - insetX, pt.y, pt.z - insetZ];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(reflectorGeo, silver));

    // Signature diagonal-tiered 2009 Fusion reflector pods (strictly recessed inside the curved clear lens!)
    const opticsSpec = [
      { absT: 0.465, vFrac: 0.45, rOuter: 0.042, yaw: 0.24 },
      { absT: 0.590, vFrac: 0.56, rOuter: 0.044, yaw: 0.44 },
    ] as const;

    for (const op of opticsSpec) {
      const ap = evalFusion08FrontAperture(op.absT);
      const vv = ap.vBot + (ap.vTop - ap.vBot) * op.vFrac;
      const p = evalFusion08FrontHorseshoe(side * op.absT, vv, Z_FRONT_WRAP);
      const pod = new THREE.Group();
      pod.position.set(p.x - side * 0.036 * op.absT, p.y, p.z - 0.046);
      pod.rotation.y = side * op.yaw;

      const darkBowl = new THREE.Mesh(new THREE.CylinderGeometry(op.rOuter * 1.14, op.rOuter * 0.96, 0.018, 24), mats.satinWheelAlloy);
      darkBowl.rotation.x = Math.PI * 0.5;
      darkBowl.position.z = -0.008;
      pod.add(darkBowl);

      const bezel = new THREE.Mesh(new THREE.TorusGeometry(op.rOuter, 0.007, 12, 26), silver);
      pod.add(bezel);

      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(op.rOuter * 0.74, 0.0075, 10, 24), mats.headlightLed);
      glowRing.position.z = 0.003;
      pod.add(glowRing);

      const coreLens = new THREE.Mesh(new THREE.SphereGeometry(op.rOuter * 0.52, 16, 12), mats.headlightLens);
      coreLens.scale.set(1.0, 1.0, 0.48);
      coreLens.position.z = 0.002;
      pod.add(coreLens);

      const coreBulb = new THREE.Mesh(new THREE.SphereGeometry(op.rOuter * 0.28, 14, 10), mats.headlightLed);
      coreBulb.scale.set(1.0, 1.0, 0.45);
      coreBulb.position.z = 0.007;
      pod.add(coreBulb);

      lampGroup.add(pod);
      haloPositions.push([p.x, p.y, p.z + 0.03]);
    }

    // Sleek compact inner-lower amber turn strip + refined slim outer corner amber accent (NOT a fat orange slab!)
    const innerAmberGeo = buildLoftedPatch(
      10,
      4,
      (u, v) => {
        const absT = 0.398 + 0.105 * u;
        const ap = evalFusion08FrontAperture(absT);
        const vv = ap.vBot + 0.012 + 0.034 * v;
        const pt = evalFusion08FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        return [pt.x - side * 0.018 * absT, pt.y, pt.z - 0.028];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(innerAmberGeo, mats.amberMarker));

    const outerAmberGeo = buildLoftedPatch(
      8,
      4,
      (u, v) => {
        const absT = 0.675 + 0.068 * u;
        const ap = evalFusion08FrontAperture(absT);
        const vv = ap.vBot + 0.014 + 0.052 * v;
        const pt = evalFusion08FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        return [pt.x - side * 0.024 * absT, pt.y, pt.z - 0.026];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(outerAmberGeo, mats.amberMarker));

    // Flush crystal-clear outer polycarbonate headlamp lens cover
    const lensGeo = buildLoftedPatch(
      18,
      8,
      (u, v) => {
        const absT = tIn + (tOut - tIn) * u;
        const ap = evalFusion08FrontAperture(absT);
        const vv = ap.vBot + (ap.vTop - ap.vBot) * v;
        const pt = evalFusion08FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        return [pt.x, pt.y, pt.z - 0.002];
      },
      { flipWinding: side === -1 },
    );
    const lensMesh = new THREE.Mesh(lensGeo, mats.clearHeadlampGlass);
    lensMesh.renderOrder = 3;
    lampGroup.add(lensMesh);

    // Sleek dark perimeter gasket framing the clear swept wedge headlamp cover
    const hlTrimPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const absT = tIn + (tOut - tIn) * (i / 12);
      const ap = evalFusion08FrontAperture(absT);
      const p = evalFusion08FrontHorseshoe(side * absT, ap.vTop, Z_FRONT_WRAP);
      hlTrimPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.001));
    }
    for (let i = 0; i <= 12; i++) {
      const absT = tOut - (tOut - tIn) * (i / 12);
      const ap = evalFusion08FrontAperture(absT);
      const p = evalFusion08FrontHorseshoe(side * absT, ap.vBot, Z_FRONT_WRAP);
      hlTrimPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.001));
    }
    lampGroup.add(new THREE.Mesh(buildTrimTube(hlTrimPts, 0.0038, 42, 6, true), mats.satinBlackTrim));

    // Authentic 2009 Ford Fusion Wide Black Lower Side Bumper Intake Vent + Recessed Horizontal Fog Lamp Pod!
    const fogVentGeo = buildLoftedPatch(
      14,
      6,
      (u, v) => {
        const absT = 0.415 + 0.245 * u;
        const vv = 0.125 + 0.145 * v;
        const pt = evalFusion08FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        return [pt.x - side * 0.008 * absT, pt.y, pt.z - 0.044];
      },
      { flipWinding: side === -1, uvScale: [1.2, 0.4] },
    );
    group.add(new THREE.Mesh(fogVentGeo, mats.honeycombGrille));

    const fogPt = evalFusion08FrontHorseshoe(side * 0.555, 0.195, Z_FRONT_WRAP);
    const fogYaw = side * 0.36;
    const fogBezel = new THREE.Mesh(
      buildRoundedRectRingGeometry(0.114, 0.044, 0.011, 0.0055, 1.8),
      silver,
    );
    fogBezel.position.set(fogPt.x - side * 0.014, fogPt.y, fogPt.z - 0.036);
    fogBezel.rotation.y = fogYaw;
    lampGroup.add(fogBezel);

    const fogLens = new THREE.Mesh(new THREE.PlaneGeometry(0.096, 0.028), mats.headlightLed);
    fogLens.position.set(fogPt.x - side * 0.014, fogPt.y, fogPt.z - 0.034);
    fogLens.rotation.y = fogYaw;
    lampGroup.add(fogLens);

    const beamPt = evalFusion08FrontHorseshoe(side * 0.54, 0.72, Z_FRONT_WRAP);
    beamAnchors.push({
      position: [beamPt.x, beamPt.y, beamPt.z + 0.04],
      target: [beamPt.x * 1.12, 0.04, beamPt.z + 7.2],
    });

    headlightsGroup.add(lampGroup);
  }

  return { fasciaGroup: group, headlightsGroup, beamAnchors, haloPositions };
}

/**
 * Builds the authentic 2008 Ford Fusion SEL 3-Box Sedan Rear End & SEPARATE `Taillights_Assembly`:
 * - Tall flat 3-box trunk decklid + crisp subtle SEL decklid lip
 * - Signature horizontal chrome trunk-lid accent strip + centered Blue Oval badge
 * - Recessed trapezoidal rear license plate pocket
 * - Iconic 2008 Fusion large red-with-clear-optical-inserts wraparound rear taillights
 * - Dual polished stainless V6 SEL exhaust tips in lower satin-black rear valence!
 */
function buildFusion08Rear(mats: CarMaterials): {
  rearGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  glowAnchors: [number, number, number][];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Fusion08_Rear_Fascia';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';
  const glowAnchors: [number, number, number][] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = mats.fusion08BodyPaint;
  const silver = mats.fusionSilverGrille;

  // 1. Seamless Full-Width Rear Fascia & Trunk Back Panel (with recessed center license plate pocket)
  const rearFasciaGeo = buildLoftedPatch(
    68,
    26,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const pt = evalFusion08RearHorseshoe(t, v, Z_REAR_WRAP);

      // Recessed trapezoidal rear license plate pocket in the center of the trunk lid (|t| <= 0.25, v ∈ [0.46, 0.69])
      const plateHalfT = 0.215 + 0.032 * clamp01((v - 0.46) / 0.23);
      const platePocket =
        smoothstep(0.46, 0.50, v) *
        (1 - smoothstep(0.66, 0.70, v)) *
        (1 - smoothstep(plateHalfT - 0.025, plateHalfT + 0.025, absT));

      // Subtle taillight recess bays on the outer rear corners (|t| ∈ [0.38, 0.77], v ∈ [0.57, 0.87])
      const tailBay =
        smoothstep(0.37, 0.41, absT) *
        (1 - smoothstep(0.74, 0.78, absT)) *
        smoothstep(0.56, 0.60, v) *
        (1 - smoothstep(0.84, 0.88, v));

      const zIn = 0.036 * platePocket + 0.024 * tailBay;
      return [pt.x, pt.y, pt.z + zIn];
    },
    { flipWinding: true, uvScale: [3.0, 1.1] },
  );
  snapHorseshoeEdgeNormals(
    rearFasciaGeo,
    Z_REAR_WRAP,
    evalFusion08BodySidePoint,
    fusion08YToBodyV,
    0.095,
  );
  const rearFasciaMesh = new THREE.Mesh(rearFasciaGeo, paint);
  rearFasciaMesh.castShadow = true;
  rearFasciaMesh.receiveShadow = true;
  group.add(rearFasciaMesh);

  // 2. Crisp Short Tall 2008/2009 Ford Fusion 3-Box Sedan Trunk Lid Top Deck (z ∈ [-2.415, -1.78])
  const trunkTopGeo = buildLoftedPatch(
    40,
    18,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const rearPt = evalFusion08RearHorseshoe(sU, 1.0, Z_REAR_WRAP);
      const zFrontTrunk = -1.78;
      const frontSide = evalFusion08BodySidePoint(zFrontTrunk, 1.0);

      const z = rearPt.z + (zFrontTrunk - rearPt.z) * v;
      const sideAtZ = evalFusion08BodySidePoint(z, 1.0);
      const xLinear = rearPt.x + (sU * frontSide.x - rearPt.x) * v;
      const edgeLock = Math.pow(absU, 2.8) * (1 - Math.pow(1 - v, 2.8));
      const x = xLinear * (1 - edgeLock) + (sU < 0 ? -1 : 1) * sideAtZ.x * edgeLock;

      const centerY = evalFusion08TrunkCenterY(z);
      const y = sideAtZ.y + (centerY - sideAtZ.y) * (1 - Math.pow(absU, 2.0));
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [2.2, 1.2] },
  );
  const trunkTopMesh = new THREE.Mesh(trunkTopGeo, paint);
  trunkTopMesh.castShadow = true;
  trunkTopMesh.receiveShadow = true;
  group.add(trunkTopMesh);

  // Solid opaque trunk inner floor strictly inset inside curved rear bumper corners (zero poke-through!)
  const trunkDeckFloor = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.06, 0.84), mats.interiorDark);
  trunkDeckFloor.position.set(0, 0.42, -1.66);
  group.add(trunkDeckFloor);

  // 3. Signature 2008 Ford Fusion SEL Horizontal Chrome Trunk-Lid Accent Strip & Blue Oval Emblem
  const chromeStripPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = -0.34 + 0.68 * (i / 18);
    const p = evalFusion08RearHorseshoe(t, 0.718, Z_REAR_WRAP);
    chromeStripPts.push(new THREE.Vector3(p.x, p.y, p.z - 0.014));
  }
  const trunkChromeStrip = new THREE.Mesh(buildTrimTube(chromeStripPts, 0.011, 24, 8), silver);
  trunkChromeStrip.name = 'Fusion08_Trunk_Chrome_Bar';
  group.add(trunkChromeStrip);

  const rearBadgePt = evalFusion08RearHorseshoe(0, 0.795, Z_REAR_WRAP);
  const rearBadgeGroup = new THREE.Group();
  rearBadgeGroup.position.set(rearBadgePt.x, rearBadgePt.y, rearBadgePt.z - 0.012);
  rearBadgeGroup.rotation.y = Math.PI;
  const rRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.0065, 10, 26), silver);
  rRing.scale.set(1.50, 0.62, 0.85);
  rearBadgeGroup.add(rRing);
  const rCoreGeo = new THREE.CylinderGeometry(0.039, 0.039, 0.010, 24);
  rCoreGeo.rotateX(Math.PI * 0.5);
  rCoreGeo.scale(1.46, 0.58, 1.0);
  rearBadgeGroup.add(new THREE.Mesh(rCoreGeo, mats.fusionBlueEmblem));
  group.add(rearBadgeGroup);

  // Clean recessed satin-grey rear license plate mounting plaque
  const platePt = evalFusion08RearHorseshoe(0, 0.58, Z_REAR_WRAP);
  const plateBacking = new THREE.Mesh(new THREE.BoxGeometry(0.305, 0.145, 0.010), mats.satinBlackTrim);
  plateBacking.position.set(platePt.x, platePt.y, platePt.z + 0.022);
  group.add(plateBacking);

  // 4. Lower Satin-Black Rear Valence + Twin Lower Bumper Red Reflectors + Dual Chrome V6 SEL Exhaust Tips
  const valenceGeo = buildLoftedPatch(
    44,
    8,
    (u, v) => {
      const t = (u * 2 - 1) * 0.74;
      const vv = 0.01 + v * 0.145;
      const p = evalFusion08RearHorseshoe(t, vv, Z_REAR_WRAP);
      return [p.x, p.y, p.z - 0.006];
    },
    { flipWinding: true },
  );
  group.add(new THREE.Mesh(valenceGeo, mats.satinBlackTrim));

  for (const side of [-1, 1] as const) {
    // Flush-contoured lower bumper red reflector strip lofted directly along the curved rear bumper (zero side overhang!)
    const refGeo = buildLoftedPatch(
      10,
      3,
      (u, v) => {
        const absT = 0.44 + 0.14 * u;
        const vv = 0.225 + 0.026 * v;
        const p = evalFusion08RearHorseshoe(side * absT, vv, Z_REAR_WRAP);
        return [p.x, p.y, p.z - 0.004];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(refGeo, mats.redMarker));

    // Polished stainless round-oval V6 SEL dual exhaust tip
    const exPt = evalFusion08RearHorseshoe(side * 0.44, 0.078, Z_REAR_WRAP);
    const tipGroup = new THREE.Group();
    tipGroup.position.set(exPt.x, exPt.y - 0.004, exPt.z + 0.02);

    const outerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.046, 0.14, 22, 1, true), mats.exhaustChrome);
    outerPipe.rotation.x = Math.PI * 0.5;
    outerPipe.scale.set(1.16, 1.0, 0.88);
    tipGroup.add(outerPipe);

    const tipLip = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.0055, 10, 22), mats.exhaustChrome);
    tipLip.scale.set(1.16, 0.88, 1.0);
    tipLip.position.z = -0.068;
    tipGroup.add(tipLip);

    const innerBore = new THREE.Mesh(new THREE.CircleGeometry(0.039, 18), mats.exhaustInner);
    innerBore.scale.set(1.14, 0.86, 1.0);
    innerBore.rotation.y = Math.PI;
    innerBore.position.z = -0.056;
    tipGroup.add(innerBore);

    group.add(tipGroup);
  }

  // 5. SEPARATE PART: Iconic 2008 Ford Fusion Large Red-With-Clear-Insert Wraparound Taillights!
  for (const side of [-1, 1] as const) {
    const tailUnit = new THREE.Group();
    tailUnit.name = `Taillight_Unit_${side === 1 ? 'L' : 'R'}`;

    const tIn = 0.375;
    const tOut = 0.768;
    const vBot = 0.568;
    const vTop = 0.862;

    // Ruby-red sculpted outer taillight perimeter housing wrapping smoothly around the rear corner!
    const redHousingGeo = buildLoftedPatch(
      20,
      10,
      (u, v) => {
        const absT = tIn + (tOut - tIn) * u;
        // Slight crisp upward inner-to-outer triangular sweep iconic to the 2006-2009 Fusion!
        const innerCut = 0.034 * Math.pow(1 - smoothstep(0.0, 0.38, u), 1.4);
        const vv = vBot + innerCut + (vTop - (vBot + innerCut)) * v;
        const pt = evalFusion08RearHorseshoe(side * absT, vv, Z_REAR_WRAP);
        const proud = 0.011 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
        const offX = side * (0.004 + proud * 0.55) * Math.pow(absT, 2.0);
        const offZ = -(0.005 + proud) * (1 - 0.45 * Math.pow(absT, 2.0));
        return [pt.x + offX, pt.y, pt.z + offZ];
      },
      { flipWinding: side === 1 },
    );
    const redHousingMesh = new THREE.Mesh(redHousingGeo, mats.taillightLed);
    tailUnit.add(redHousingMesh);

    // Crisp black perimeter gasket framing the wraparound taillight housing
    const tlTrimPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const f = i / 12;
      const absT = tIn + (tOut - tIn) * f;
      const p = evalFusion08RearHorseshoe(side * absT, vTop, Z_REAR_WRAP);
      tlTrimPts.push(new THREE.Vector3(p.x + side * 0.004 * Math.pow(absT, 2), p.y, p.z - 0.004));
    }
    for (let i = 0; i <= 12; i++) {
      const f = 1 - i / 12;
      const absT = tIn + (tOut - tIn) * f;
      const innerCut = 0.034 * Math.pow(1 - smoothstep(0.0, 0.38, f), 1.4);
      const p = evalFusion08RearHorseshoe(side * absT, vBot + innerCut, Z_REAR_WRAP);
      tlTrimPts.push(new THREE.Vector3(p.x + side * 0.004 * Math.pow(absT, 2), p.y, p.z - 0.004));
    }
    tailUnit.add(new THREE.Mesh(buildTrimTube(tlTrimPts, 0.0042, 40, 6, true), mats.satinBlackTrim));

    // SIGNATURE 2006–2009 FORD FUSION LARGE HORIZONTAL CRYSTAL-CLEAR CENTER BLOCK inside the ruby-red housing!
    const clearBlockGeo = buildLoftedPatch(
      14,
      6,
      (u, v) => {
        const absT = 0.405 + 0.255 * u;
        const vv = 0.665 + 0.110 * v;
        const p = evalFusion08RearHorseshoe(side * absT, vv, Z_REAR_WRAP);
        const offX = side * 0.008 * Math.pow(absT, 2.0);
        const offZ = -0.015 * (1 - 0.35 * Math.pow(absT, 2.0));
        return [p.x + offX, p.y, p.z + offZ];
      },
      { flipWinding: side === 1 },
    );
    tailUnit.add(new THREE.Mesh(clearBlockGeo, silver));

    // Subtle crisp dark divider separating inner reverse chamber from outer turn-signal chamber inside the crystal block
    const divPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const vv = 0.665 + 0.110 * (i / 6);
      const p = evalFusion08RearHorseshoe(side * 0.535, vv, Z_REAR_WRAP);
      divPts.push(new THREE.Vector3(p.x + side * 0.004, p.y, p.z - 0.017));
    }
    tailUnit.add(new THREE.Mesh(buildTrimTube(divPts, 0.003, 10, 6), mats.satinBlackTrim));

    // Crisp outer amber turn bulb jewel & inner white reverse jewel inside the clear block
    const turnGeo = buildLoftedPatch(
      6,
      4,
      (u, v) => {
        const absT = 0.560 + 0.068 * u;
        const vv = 0.695 + 0.048 * v;
        const p = evalFusion08RearHorseshoe(side * absT, vv, Z_REAR_WRAP);
        return [p.x + side * 0.008 * Math.pow(absT, 2), p.y, p.z - 0.017];
      },
      { flipWinding: side === 1 },
    );
    tailUnit.add(new THREE.Mesh(turnGeo, mats.amberMarker));

    const glowPt = evalFusion08RearHorseshoe(side * 0.56, 0.72, Z_REAR_WRAP);
    glowAnchors.push([glowPt.x, glowPt.y, glowPt.z - 0.04]);
    haloPositions.push([glowPt.x, glowPt.y, glowPt.z - 0.05]);

    taillightsGroup.add(tailUnit);
  }

  // Center High-Mount LED 3rd Brake Light at base of rear backlight
  const chmsl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.022, 0.024), mats.taillightLed);
  chmsl.position.set(0, evalFusion08TrunkCenterY(-1.78) + 0.036, -1.77);
  taillightsGroup.add(chmsl);

  return { rearGroup: group, taillightsGroup, glowAnchors, haloPositions };
}

/**
 * Builds the authentic 2008 Ford Fusion SEL 3-Box Midsize Sedan Greenhouse, Roof,
 * 6-Window Chrome-Trimmed Glass Aperture, C-Pillar Sail Panels, Rocker Sills, Interior Tub & Under-Hood Engine Bay.
 */
function buildFusion08GreenhouseAndUnderbody(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Fusion08_Greenhouse_And_Chassis';
  const paint = mats.fusion08BodyPaint;
  const silver = mats.fusionSilverGrille;

  // 1. Long, Gently Arched European CD3 Sport Blue Sedan Roof Panel (zBase ∈ [-0.98, +0.32])
  const roofGeo = buildLoftedPatch(
    28,
    20,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const zBase = -0.98 + (0.32 - -0.98) * v;
      const halfW = evalFusion08RoofHalfWidth(zBase);
      const x = sU * halfW;
      const y = evalFusion08RoofCenterY(zBase) - 0.032 * absU * absU;
      const z = zBase + 0.042 * (1 - absU * absU) * v;
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [1.8, 1.8] },
  );
  const roofMesh = new THREE.Mesh(roofGeo, paint);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // Subtle OEM rear roof stub antenna
  const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.020, 0.015, 12), mats.satinBlackTrim);
  antBase.position.set(0, evalFusion08RoofCenterY(-0.84) + 0.005, -0.84);
  group.add(antBase);
  const antMast = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.005, 0.088, 8), mats.satinBlackTrim);
  antMast.position.set(0, evalFusion08RoofCenterY(-0.84) + 0.046, -0.865);
  antMast.rotation.x = -0.45;
  group.add(antMast);

  // 2. Long Aerodynamic Raked Midsize Sedan Windshield (bows forward at center, 0.000mm flush on roof & A-pillars!)
  const evalWsPoint = (sU: number, v: number): [number, number, number] => {
    const absU = Math.abs(sU);
    const z = 0.32 + (1.14 - 0.32) * v;
    const halfW = evalFusion08RoofHalfWidth(z);
    const x = sU * halfW;
    const y = evalFusion08RoofCenterY(z) - 0.032 * absU * absU;
    const zCurve = z + 0.042 * (1 - absU * absU);
    return [x, y, zCurve];
  };

  const wsGeo = buildLoftedPatch(24, 12, (u, v) => evalWsPoint(u * 2 - 1, v), {
    flipWinding: true,
  });
  const wsMesh = new THREE.Mesh(wsGeo, mats.tintedGlass);
  wsMesh.renderOrder = 2;
  group.add(wsMesh);

  // Solid Matte-Black Wiper Cowl Panel sealing the gap between rear of hood (z=0.98) and curved windshield base!
  const cowlGeo = buildLoftedPatch(
    24,
    6,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const wsBot = evalWsPoint(sU, 1.0);
      const hoodEdge = evalFusion08BodySidePoint(0.98, 1.0);
      const hoodX = sU * hoodEdge.x;
      const hoodY =
        hoodEdge.y +
        (evalFusion08HoodCenterY(0.98) - hoodEdge.y) * (1 - absU * absU) -
        0.010;
      return [
        wsBot[0] + (hoodX - wsBot[0]) * v,
        wsBot[1] - 0.004 + (hoodY - (wsBot[1] - 0.004)) * v,
        wsBot[2] + (0.98 - wsBot[2]) * v,
      ];
    },
    { flipWinding: false },
  );
  group.add(new THREE.Mesh(cowlGeo, mats.satinBlackTrim));

  for (const wx of [-0.28, 0.24]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.012, 0.016), mats.satinBlackTrim);
    wiper.position.set(wx, 0.880, 1.10);
    wiper.rotation.y = -0.06;
    group.add(wiper);
  }

  // Exact shared helper for the long sleek 2008/2009 Fusion rear backlight (z ∈ [-1.78, -0.98])
  const evalRearGlassPoint = (sU: number, v: number): [number, number, number] => {
    const absU = Math.abs(sU);
    const z = -1.78 + (-0.98 - -1.78) * v;
    const halfW = evalFusion08RoofHalfWidth(z) - 0.056 * (1 - v * 0.42);
    const x = sU * halfW;
    const roofY = evalFusion08RoofCenterY(z) - 0.032 * absU * absU;
    const sideBase = evalFusion08BodySidePoint(-1.78, 1.0);
    const baseDeckY =
      sideBase.y +
      (evalFusion08TrunkCenterY(-1.78) - sideBase.y) *
        (1 - Math.pow(clamp01(Math.abs(x) / sideBase.x), 2.0));
    const baseBlend = Math.pow(1 - v, 2.8);
    const y = roofY * (1 - baseBlend) + (baseDeckY - 0.002) * baseBlend;
    return [x, y, z];
  };

  // 3. Long Sleek Sedan Rear Backlight Glass (z ∈ [-1.78, -0.98])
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

  // Signature rounded 2006–2009 Ford Fusion C-pillar leading arch framing the generous rear quarter glass!
  const evalCPillarLeadZ = (vFrac: number): number => {
    return -1.36 + 0.38 * Math.pow(clamp01(vFrac), 1.32);
  };

  // 4. Sculpted Body-Color A-Pillars, Flush Roof Rails, Chrome Beltline, Fixed Quarter Glass & Seamless C-Pillar Sail Panels
  for (const side of [-1, 1] as const) {
    // Sculpted solid A-pillar panel bridging cleanly between windshield edge and front door window opening (ZERO gap!)
    const aPillarStripGeo = buildLoftedPatch(
      14,
      4,
      (u, v) => {
        const z = 0.32 + (1.14 - 0.32) * u;
        const wsEdge = evalWsPoint(side * (1 - 0.04 * (1 - v)), u);
        const baseFade = 1 - smoothstep(0.76, 1.0, u);
        const outerX = side * (evalFusion08RoofHalfWidth(z) + 0.008 * baseFade);
        const outerY = evalFusion08RoofCenterY(z) - 0.032;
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

    // Sleek flush body-color continuous A-pillar + roof rail molding
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 26; i++) {
      const f = i / 26;
      const z = 1.14 + (-0.98 - 1.14) * f;
      railPts.push(
        new THREE.Vector3(
          side * evalFusion08RoofHalfWidth(z),
          evalFusion08RoofCenterY(z) - 0.032,
          z,
        ),
      );
    }
    group.add(new THREE.Mesh(buildTrimTube(railPts, 0.013, 42, 10), paint));

    const trimPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const z = FUSION08_SPECS.doorFrontZStart + (-0.98 - FUSION08_SPECS.doorFrontZStart) * (i / 24);
      const p = evalFusion08GreenhouseSidePoint(z, 0.96);
      trimPts.push(new THREE.Vector3(side * (p.x + 0.002), p.y - 0.002, z));
    }
    for (let i = 1; i <= 10; i++) {
      const vFrac = 0.96 * (1 - i / 10);
      const z = evalCPillarLeadZ(vFrac);
      const p = evalFusion08GreenhouseSidePoint(z, Math.max(0.02, vFrac));
      trimPts.push(new THREE.Vector3(side * (p.x + 0.002), p.y - 0.001 * vFrac, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(trimPts, 0.007, 58, 8), mats.satinBlackTrim));

    const qtrChromePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const z = -1.36 + (FUSION08_SPECS.doorRearZEnd - -1.36) * (i / 8);
      const p = evalFusion08BodySidePoint(z, 0.994);
      qtrChromePts.push(new THREE.Vector3(side * (p.x + 0.005), p.y + 0.002, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(qtrChromePts, 0.0085, 14, 6), silver));

    const qtrGlassGeo = buildLoftedPatch(
      10,
      10,
      (u, v) => {
        const vFrac = v * 0.96;
        const zRearLim = evalCPillarLeadZ(vFrac);
        const zFrontLim = FUSION08_SPECS.doorRearZEnd + 0.01;
        const z = zRearLim + (zFrontLim - zRearLim) * u;
        const p = evalFusion08GreenhouseSidePoint(z, vFrac);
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
      const p = evalFusion08GreenhouseSidePoint(FUSION08_SPECS.doorSplitZ, i / 8);
      bPts.push(new THREE.Vector3(side * (p.x - 0.032), p.y, FUSION08_SPECS.doorSplitZ));
    }
    group.add(new THREE.Mesh(buildTrimTube(bPts, 0.018, 12, 6), mats.interiorDark));

    const bLower = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.68, 0.044), mats.interiorDark);
    bLower.position.set(side * 0.77, 0.52, FUSION08_SPECS.doorSplitZ);
    group.add(bLower);

    // Seamless Single-Piece Sport Blue Sedan C-Pillar Sail Panel (stitches 0.000mm to roof header!)
    const cPillarGeo = buildLoftedPatch(
      24,
      18,
      (u, v) => {
        const vClamped = clamp01(v);
        const zLead = evalCPillarLeadZ(vClamped);
        const pLead = evalFusion08GreenhouseSidePoint(zLead, vClamped);
        const glassPt = evalRearGlassPoint(1.0, vClamped);

        const z = glassPt[2] + (zLead - glassPt[2]) * u;
        const shoulder = evalFusion08BodySidePoint(z, 1.0);
        const baseMask = Math.pow(1 - vClamped, 2.2);

        const xInterp = glassPt[0] + (pLead.x - glassPt[0]) * u;
        const yInterp = glassPt[1] + (pLead.y - glassPt[1]) * u;

        const baseX = glassPt[0] + (shoulder.x - glassPt[0]) * u;
        const baseY = glassPt[1] + (shoulder.y - glassPt[1]) * u;

        const archBulgeX = 0.011 * Math.sin(u * Math.PI) * Math.sin(vClamped * Math.PI);
        const archBulgeY = 0.009 * Math.sin(u * Math.PI) * Math.sin(vClamped * Math.PI);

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

    // Upward-wound rear quarter shoulder below C-pillar (100% solid from overhead!)
    const shoulderCapGeo = buildLoftedPatch(
      12,
      6,
      (u, v) => {
        const z = -1.78 + (-1.36 - -1.78) * u;
        const sh = evalFusion08BodySidePoint(z, 1.0);
        const glassBase = evalRearGlassPoint(1.0, 0);
        const leadBase = evalFusion08GreenhouseSidePoint(-1.36, 0.0);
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

    const sillGeo = buildLoftedPatch(
      20,
      8,
      (u, v) => {
        const z = FUSION08_SPECS.doorRearZEnd - 0.04 + (FUSION08_SPECS.doorFrontZStart + 0.04 - (FUSION08_SPECS.doorRearZEnd - 0.04)) * u;
        const p = evalFusion08BodySidePoint(z, v * 0.092);
        return [side * p.x, p.y, z];
      },
      { flipWinding: side === 1, uvScale: [2.0, 0.25] },
    );
    applyAnalyticSideNormals(sillGeo, evalFusion08BodySidePoint, fusion08YToBodyV, side);
    group.add(new THREE.Mesh(sillGeo, paint));

    const jambStep = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.055, 1.90), mats.interiorDark);
    jambStep.position.set(side * 0.72, 0.22, 0.01);
    group.add(jambStep);

    for (const jZ of [FUSION08_SPECS.doorFrontZStart + 0.005, FUSION08_SPECS.doorRearZEnd - 0.005]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.60, 0.036), mats.interiorDark);
      post.position.set(side * 0.75, 0.54, jZ);
      group.add(post);
    }
  }

  // 5. Tucked Dark Interior Cabin Tub (stays strictly above rockerY & inside bumpers — zero underbody poke!)
  const floorpan = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.05, 3.68), mats.interiorDark);
  floorpan.position.set(0, 0.215, 0.0);
  group.add(floorpan);

  const frontBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.64, 0.08), mats.interiorDark);
  frontBulkhead.position.set(0, 0.52, 0.92);
  group.add(frontBulkhead);

  const rearBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.68, 0.08), mats.interiorDark);
  rearBulkhead.position.set(0, 0.56, -1.24);
  group.add(rearBulkhead);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 0.42), mats.satinBlackTrim);
  dash.position.set(0, 0.75, 0.66);
  group.add(dash);

  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.017, 10, 22), mats.satinBlackTrim);
  steering.position.set(0.36, 0.82, 0.40);
  steering.rotation.x = -0.34;
  group.add(steering);

  // Front & Rear Sedan Seats (keeps cabin realistic through tinted glass and when doors open)
  for (const side of [-1, 1] as const) {
    const fCush = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.46), mats.interiorDark);
    fCush.position.set(side * 0.35, 0.35, 0.12);
    group.add(fCush);

    const fBack = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.60, 0.11), mats.interiorDark);
    fBack.position.set(side * 0.35, 0.66, -0.10);
    fBack.rotation.x = -0.20;
    group.add(fBack);

    const fHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.17, 0.09), mats.satinBlackTrim);
    fHead.position.set(side * 0.35, 1.00, -0.18);
    group.add(fHead);
  }

  const rBench = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 0.48), mats.interiorDark);
  rBench.position.set(0, 0.38, -0.66);
  group.add(rBench);

  const rBack = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.58, 0.12), mats.interiorDark);
  rBack.position.set(0, 0.68, -0.92);
  rBack.rotation.x = -0.22;
  group.add(rBack);

  const rearDeckTray = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.04, 0.56), mats.interiorDark);
  rearDeckTray.position.set(0, 0.94, -1.28);
  group.add(rearDeckTray);

  // Transverse 3.0L Duratec V6 Engine Bay (visible cleanly when opening the hinged Engine Roof / Hood!)
  const engineBay = new THREE.Group();
  engineBay.name = 'Fusion08_Engine_Bay';

  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.32, 0.56), mats.satinBlackTrim);
  engineBlock.position.set(0.06, 0.48, 1.48);
  engineBay.add(engineBlock);

  const intakeCover = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.42), mats.chromeTrim);
  intakeCover.position.set(0.06, 0.67, 1.48);
  engineBay.add(intakeCover);

  const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.20, 0.30), mats.satinBlackTrim);
  airbox.position.set(-0.46, 0.56, 1.62);
  engineBay.add(airbox);

  const battery = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.22), mats.glossBlackPanel);
  battery.position.set(-0.48, 0.54, 1.24);
  engineBay.add(battery);

  const radiator = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.38, 0.08), mats.satinBlackTrim);
  radiator.position.set(0, 0.48, 2.02);
  engineBay.add(radiator);

  for (const side of [-1, 1] as const) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 16), mats.interiorDark);
    strut.position.set(side * 0.60, 0.56, FUSION08_SPECS.frontAxleZ);
    engineBay.add(strut);
  }
  group.add(engineBay);

  return group;
}

/**
 * Builds the complete modular 8-part 2008 Ford Fusion SEL (Sport Blue Metallic + 3-Bar Silver Grille).
 */
export function buildFusion08Vehicle(mats: CarMaterials): BuiltVehicleAssembly {
  const root = new THREE.Group();
  root.name = 'ApexFusion08_Root';

  const bodyMain = new THREE.Group();
  bodyMain.name = 'Car_Body_Main';

  // Left & Right Front and Rear Fenders with exact seamless arch & horseshoe stitching
  for (const side of [-1, 1] as const) {
    bodyMain.add(
      buildFusion08Fender(
        FUSION08_SPECS.doorFrontZStart,
        Z_FRONT_WRAP,
        FUSION08_SPECS.frontAxleZ,
        FUSION08_SPECS.frontArchCenterY,
        FUSION08_SPECS.frontArchRadius,
        side,
        mats,
        `Fusion08_FrontFender_${side === 1 ? 'L' : 'R'}`,
      ),
    );
    bodyMain.add(
      buildFusion08Fender(
        Z_REAR_WRAP,
        FUSION08_SPECS.doorRearZEnd,
        FUSION08_SPECS.rearAxleZ,
        FUSION08_SPECS.rearArchCenterY,
        FUSION08_SPECS.rearArchRadius,
        side,
        mats,
        `Fusion08_RearQuarter_${side === 1 ? 'L' : 'R'}`,
      ),
    );
  }

  // Front Fascia (with iconic 3-Bar Silver/Chrome Grille) & Separate Headlights Assembly
  const {
    fasciaGroup,
    headlightsGroup,
    beamAnchors: headlightBeamAnchors,
    haloPositions: headlightHaloPositions,
  } = buildFusion08Front(mats);
  bodyMain.add(fasciaGroup);

  // Rear Fascia & Separate Taillights Assembly
  const {
    rearGroup,
    taillightsGroup,
    glowAnchors: taillightGlowAnchors,
    haloPositions: taillightHaloPositions,
  } = buildFusion08Rear(mats);
  bodyMain.add(rearGroup);

  // Greenhouse, Roof, 6-Window Chrome Beltline, Interior Tub & Under-Hood Engine Bay
  bodyMain.add(buildFusion08GreenhouseAndUnderbody(mats));

  // 4 OEM 17" Bright Machined Silver 10-Spoke Sedan Wheels (neutral gunmetal calipers, not red Brembos)
  const wheels = buildAllWheels(mats, FUSION08_WHEEL_SPECS, mats.brakeCaliper, 'machinedTen');
  bodyMain.add(wheels);

  // Separate Hinged Clamshell Hood (`Hood_Engine_Roof`)
  const hoodAssembly = buildFusion08Hood(mats);

  // 4 Separate Hinged Sedan Doors
  const doorsList: THREE.Group[] = [];
  const doorsMap = {} as Record<DoorId, THREE.Group>;
  for (const spec of FUSION08_DOOR_SPECS) {
    const door = buildFusion08SingleDoor(spec, mats);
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
    id: 'fusion08',
    meta: VEHICLE_CATALOG.fusion08,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly: headlightsGroup,
    taillightsAssembly: taillightsGroup,
    doorsMap,
    doorsList,
    doorSpecs: FUSION08_DOOR_SPECS,
    hoodHinge: FUSION08_HOOD_HINGE,
    hoodMaxOpenRad: -0.68,
    headlightBeamAnchors,
    headlightHaloPositions,
    taillightGlowAnchors,
    taillightHaloPositions,
    taillightHaloSize: [0.76, 0.44],
  };
}
