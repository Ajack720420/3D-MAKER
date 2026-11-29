import * as THREE from 'three';
import { clamp01, DoorId, DoorSpec, smoothstep } from './carDimensions';
import {
  MALIBU18_DOOR_SPECS,
  MALIBU18_SPECS,
  MALIBU18_WHEEL_SPECS,
  evalMalibu18BeltY,
  evalMalibu18BodySidePoint,
  evalMalibu18FrontHorseshoe,
  evalMalibu18GreenhouseSidePoint,
  evalMalibu18HoodCenterY,
  evalMalibu18RearHorseshoe,
  evalMalibu18RockerY,
  evalMalibu18RoofCenterY,
  evalMalibu18RoofHalfWidth,
  evalMalibu18TrunkCenterY,
  malibu18YToBodyV,
} from './malibu18Dimensions';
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

const Z_FRONT_WRAP = MALIBU18_SPECS.zFrontWrap;
const Z_REAR_WRAP = MALIBU18_SPECS.zRearWrap;
const MALIBU18_HOOD_HINGE: [number, number, number] = [0, 0.898, 0.98];

/**
 * Defines the sleek modern 2018 Chevrolet Malibu squinting swept-back headlamp aperture (|t| ∈ [0.365, 0.775]):
 * Narrow, crisp horizontal eye sweeping smoothly back & upward along the front fender brow!
 */
function evalMalibu18HeadlampV(absT: number): { vBot: number; vTop: number } {
  const f = clamp01((absT - 0.365) / (0.775 - 0.365));
  const vBot = 0.655 + 0.145 * Math.pow(f, 1.25);
  const vTop = 0.845 + 0.125 * Math.pow(f, 0.95);
  return { vBot, vTop };
}

/**
 * Builds the 3D iconic Chevrolet Gold Bowtie Emblem with crisp beveled bright chrome perimeter.
 */
function buildChevyBowtie(mats: CarMaterials, scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  const makeShape = (pad: number): THREE.Shape => {
    const s = new THREE.Shape();
    const wOut = (0.068 + pad) * scale;
    const hArm = (0.0145 + pad * 0.72) * scale;
    const wMid = (0.023 + pad * 0.8) * scale;
    const hMid = (0.027 + pad * 0.85) * scale;
    const skew = 0.0085 * scale;

    s.moveTo(-wOut + skew, hArm);
    s.lineTo(-wMid + skew * 0.3, hArm);
    s.lineTo(-wMid + skew * 0.5, hMid);
    s.lineTo(wMid + skew * 0.5, hMid);
    s.lineTo(wMid + skew * 0.3, hArm);
    s.lineTo(wOut + skew, hArm);
    s.lineTo(wOut - skew, -hArm);
    s.lineTo(wMid - skew * 0.3, -hArm);
    s.lineTo(wMid - skew * 0.5, -hMid);
    s.lineTo(-wMid - skew * 0.5, -hMid);
    s.lineTo(-wMid - skew * 0.3, -hArm);
    s.lineTo(-wOut - skew, -hArm);
    s.closePath();
    return s;
  };

  const chromeGeo = new THREE.ExtrudeGeometry(makeShape(0.0042), {
    depth: 0.008 * scale,
    bevelEnabled: true,
    bevelThickness: 0.002 * scale,
    bevelSize: 0.0018 * scale,
    bevelSegments: 2,
  });
  chromeGeo.center();
  g.add(new THREE.Mesh(chromeGeo, mats.fusionSilverGrille));

  const goldGeo = new THREE.ExtrudeGeometry(makeShape(0), {
    depth: 0.007 * scale,
    bevelEnabled: true,
    bevelThickness: 0.0015 * scale,
    bevelSize: 0.0012 * scale,
    bevelSegments: 2,
  });
  goldGeo.center();
  const goldMesh = new THREE.Mesh(goldGeo, mats.chevyGoldBowtie);
  goldMesh.position.z = 0.003 * scale;
  g.add(goldMesh);

  return g;
}

/**
 * Builds one smooth 2018 Chevy Malibu Premier fender flank with Class-A radial arch geometry,
 * rolled OEM painted return lip, and deep matte-black wheelhouse liner.
 */
function buildMalibu18Fender(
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
  const paint = mats.malibu18BodyPaint;

  const { geo: fenderGeo } = buildRadialFenderGeometry({
    zStart,
    zEnd,
    axleZ,
    archCenterY,
    archRadius,
    side,
    evalBeltY: evalMalibu18BeltY,
    evalRockerY: evalMalibu18RockerY,
    evalSidePt: evalMalibu18BodySidePoint,
    yToV: malibu18YToBodyV,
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
      const rockerY = evalMalibu18RockerY(z);
      const yBase = Math.max(rockerY, archCenterY + Math.sin(ang) * archRadius);
      const p = evalMalibu18BodySidePoint(z, malibu18YToBodyV(z, yBase));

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

  const linerGeo = buildLoftedPatch(
    44,
    3,
    (u, v) => {
      const ang = angStart + (angEnd - angStart) * u;
      const rLiner = archRadius - 0.005;
      const z = axleZ + Math.cos(ang) * rLiner;
      const rockerY = evalMalibu18RockerY(z);
      const y = Math.max(rockerY - 0.004, archCenterY + Math.sin(ang) * rLiner);
      const p = evalMalibu18BodySidePoint(z, malibu18YToBodyV(z, y));
      const x = p.x - 0.048 + (0.46 - (p.x - 0.048)) * v;
      return [side * x, y, z];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(linerGeo, mats.interiorDark));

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
 * Builds one separate hinged 2018 Chevy Malibu Premier 4-Door Fastback Sedan Door:
 * - Sculpted dual-wave bodyside door skin with analytic normals
 * - Continuous bright chrome lower window beltline molding
 * - Sleek body-color + chrome top-edge Premier pull handle
 * - Gloss-black flush B-pillar sash & aerodynamic door-mounted wing mirror
 */
function buildMalibu18SingleDoor(spec: DoorSpec, mats: CarMaterials): THREE.Group {
  const doorGroup = new THREE.Group();
  doorGroup.name = spec.nodeName;
  doorGroup.position.set(spec.hingeX, spec.hingeY, spec.hingeZ);

  const { side, zFront, zRear, hingeX, hingeY, hingeZ, isFront } = spec;
  const paint = mats.malibu18BodyPaint;
  const chrome = mats.fusionSilverGrille;

  const evalDoorOuter = (u: number, v: number): [number, number, number] => {
    const z = zRear + (zFront - zRear) * u;
    const vMapped = 0.085 + v * (1.0 - 0.085);
    const p = evalMalibu18BodySidePoint(z, vMapped);
    return [side * p.x - hingeX, p.y - hingeY, z - hingeZ];
  };

  const outerGeo = buildLoftedPatch(34, 28, evalDoorOuter, {
    flipWinding: side === 1,
    uvScale: [Math.abs(zFront - zRear) * 1.4, 1.1],
  });
  applyAnalyticSideNormals(
    outerGeo,
    evalMalibu18BodySidePoint,
    malibu18YToBodyV,
    side,
    [hingeX, hingeY, hingeZ],
  );
  const outerMesh = new THREE.Mesh(outerGeo, paint);
  outerMesh.name = `${spec.nodeName}_OuterSkin`;
  outerMesh.castShadow = true;
  outerMesh.receiveShadow = true;
  doorGroup.add(outerMesh);

  const thickness = 0.062;
  const innerGeo = buildLoftedPatch(
    16,
    12,
    (u, v) => {
      const z = zRear + 0.01 + (zFront - zRear - 0.02) * u;
      const vMapped = 0.11 + v * 0.87;
      const p = evalMalibu18BodySidePoint(z, vMapped);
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
        const p = evalMalibu18BodySidePoint(edgeZ, vMapped);
        return [side * (p.x - u * thickness) - hingeX, p.y - hingeY, edgeZ - hingeZ];
      },
      { flipWinding: isFrontEdge ? side === 1 : side === -1 },
    );
    doorGroup.add(new THREE.Mesh(capGeo, paint));
  }

  const topCapGeo = buildLoftedPatch(
    14,
    2,
    (u, v) => {
      const z = zRear + (zFront - zRear) * u;
      const p = evalMalibu18BodySidePoint(z, 1.0);
      return [side * (p.x - v * thickness) - hingeX, p.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === -1 },
  );
  doorGroup.add(new THREE.Mesh(topCapGeo, mats.satinBlackTrim));

  // Continuous bright chrome lower window beltline trim
  const beltChromePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) {
    const z = zRear + 0.008 + (zFront - zRear - 0.016) * (i / 12);
    const p = evalMalibu18BodySidePoint(z, 0.996);
    beltChromePts.push(new THREE.Vector3(side * (p.x + 0.005) - hingeX, p.y + 0.002 - hingeY, z - hingeZ));
  }
  doorGroup.add(new THREE.Mesh(buildTrimTube(beltChromePts, 0.0085, 18, 8), chrome));

  // 2018 Malibu Premier Sleek Body-Color + Chrome Top Strip Pull Handle
  const handleZ = zRear + (zFront - zRear) * 0.22;
  const handlePt = evalMalibu18BodySidePoint(handleZ, 0.80);
  const handleGroup = new THREE.Group();
  handleGroup.name = `${spec.nodeName}_Handle`;
  handleGroup.position.set(side * (handlePt.x + 0.009) - hingeX, handlePt.y - hingeY, handleZ - hingeZ);
  handleGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.023, 0.154), paint));
  const chromeTop = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.007, 0.146), chrome);
  chromeTop.position.set(side * 0.008, 0.007, 0);
  handleGroup.add(chromeTop);
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.030, 0.122), mats.satinBlackTrim);
  pocket.position.x = -side * 0.007;
  handleGroup.add(pocket);
  doorGroup.add(handleGroup);

  // Sleek Fastback Sedan Door Window Glass (follows exact A-pillar rake with ZERO front gap!)
  const glassGeo = buildLoftedPatch(
    22,
    10,
    (u, v) => {
      const z = zRear + 0.008 + (zFront - zRear - 0.016) * u;
      const topFrac = isFront
        ? 0.96
        : 0.96 - 0.05 * smoothstep(-0.68, MALIBU18_SPECS.doorRearZEnd, z);
      const gh = evalMalibu18GreenhouseSidePoint(z, v * topFrac);
      return [side * (gh.x - 0.010) - hingeX, gh.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === 1 },
  );
  const glassMesh = new THREE.Mesh(glassGeo, mats.tintedGlass);
  glassMesh.name = `${spec.nodeName}_WindowGlass`;
  glassMesh.renderOrder = 2;
  doorGroup.add(glassMesh);

  // Gloss-black flush B-pillar door sash
  const pillarZ = isFront ? zRear + 0.018 : zFront - 0.018;
  const pillarPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 8; i++) {
    const gh = evalMalibu18GreenhouseSidePoint(pillarZ, (i / 8) * 0.95);
    pillarPts.push(new THREE.Vector3(side * (gh.x - 0.003) - hingeX, gh.y - hingeY, pillarZ - hingeZ));
  }
  doorGroup.add(new THREE.Mesh(buildTrimTube(pillarPts, 0.015, 14, 6), mats.glossBlackPanel));

  if (!isFront) {
    const rearSashPts: THREE.Vector3[] = [];
    const sz = zRear + 0.014;
    for (let i = 0; i <= 8; i++) {
      const gh = evalMalibu18GreenhouseSidePoint(sz, (i / 8) * 0.89);
      rearSashPts.push(new THREE.Vector3(side * (gh.x - 0.003) - hingeX, gh.y - hingeY, sz - hingeZ));
    }
    doorGroup.add(new THREE.Mesh(buildTrimTube(rearSashPts, 0.011, 12, 6), mats.glossBlackPanel));
  }

  // Sleek 2018 Malibu Aerodynamic Door-Mounted Wing Mirror with Integrated LED Turn-Signal Strip!
  if (isFront) {
    const mZ = zFront - 0.16;
    const mBase = evalMalibu18BodySidePoint(mZ, 0.94);
    const mirrorGroup = new THREE.Group();
    mirrorGroup.name = `${spec.nodeName}_SideMirror`;
    mirrorGroup.position.set(side * mBase.x - hingeX, mBase.y + 0.008 - hingeY, mZ - hingeZ);

    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.024, 0.068), mats.glossBlackPanel);
    stalk.position.set(side * 0.046, 0.022, -0.008);
    stalk.rotation.z = side * 0.24;
    mirrorGroup.add(stalk);

    const capGeo = new THREE.SphereGeometry(0.064, 18, 12);
    capGeo.scale(1.52, 0.68, 1.04);
    const cap = new THREE.Mesh(capGeo, paint);
    cap.position.set(side * 0.122, 0.052, -0.022);
    cap.castShadow = true;
    mirrorGroup.add(cap);

    // Sleek integrated mirror turn-signal LED lens strip
    const turnBar = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.008, 0.012), mats.headlightLed);
    turnBar.position.set(side * 0.128, 0.050, 0.036);
    mirrorGroup.add(turnBar);

    const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.140, 0.066), mats.chromeTrim);
    mirrorGlass.position.set(side * 0.122, 0.052, -0.082);
    mirrorGlass.rotation.y = Math.PI + side * 0.15;
    mirrorGroup.add(mirrorGlass);

    doorGroup.add(mirrorGroup);
  }

  return doorGroup;
}

/**
 * SEPARATE PART: Sleek Sculpted 2018 Chevy Malibu Clamshell Hood (`Hood_Engine_Roof`)
 * Features crisp twin outer fender ridges + subtle sculpted central aero power creases!
 */
function buildMalibu18Hood(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Hood_Engine_Roof';
  group.position.set(...MALIBU18_HOOD_HINGE);

  const localRoot = new THREE.Group();
  localRoot.name = 'Hood_Engine_Roof_Geometry';
  localRoot.position.set(-MALIBU18_HOOD_HINGE[0], -MALIBU18_HOOD_HINGE[1], -MALIBU18_HOOD_HINGE[2]);
  group.add(localRoot);

  const zCowl = 0.98;
  const paint = mats.malibu18BodyPaint;

  const evalHoodY = (z: number, absU: number, v: number): number => {
    const sideAtZ = evalMalibu18BodySidePoint(z, 1.0);
    const centerAtZ = evalMalibu18HoodCenterY(z);
    const yCrown = sideAtZ.y + (centerAtZ - sideAtZ.y) * (1 - Math.pow(absU, 2.0));
    const frontRoll = -0.026 * Math.pow(smoothstep(0.75, 1.0, v), 1.6) * (1 - Math.pow(absU, 2.5));
    // Crisp modern 2018 Malibu twin sculpted hood character lines + subtle center aero ridge
    const outerRidgeU = 0.56 - 0.16 * v;
    const innerRidgeU = 0.24 - 0.06 * v;
    const zone = smoothstep(0.06, 0.24, v) * (1 - smoothstep(0.84, 0.99, v));
    const outerCrease = 0.008 * zone * Math.exp(-Math.pow((absU - outerRidgeU) / 0.042, 2));
    const innerCrease = 0.005 * zone * Math.exp(-Math.pow((absU - innerRidgeU) / 0.036, 2));
    const centerSwell = 0.010 * zone * (1 - smoothstep(outerRidgeU - 0.04, outerRidgeU + 0.05, absU));
    return yCrown + frontRoll + centerSwell + outerCrease + innerCrease;
  };

  const hoodGeo = buildLoftedPatch(
    48,
    30,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const cowlEdge = evalMalibu18BodySidePoint(zCowl, 1.0);
      const xRear = sU * cowlEdge.x;
      const nosePt = evalMalibu18FrontHorseshoe(sU, 1.0, Z_FRONT_WRAP);
      const z = zCowl + (nosePt.z - zCowl) * v;
      const sideAtZ = evalMalibu18BodySidePoint(z, 1.0);
      const xLinear = xRear + (nosePt.x - xRear) * v;
      const edgeLock = Math.pow(absU, 2.8) * (1 - Math.pow(v, 2.8));
      const x = xLinear * (1 - edgeLock) + (sU < 0 ? -1 : 1) * sideAtZ.x * edgeLock;
      return [x, evalHoodY(z, absU, v), z];
    },
    { flipWinding: true, uvScale: [2.4, 2.2] },
  );
  const hoodMesh = new THREE.Mesh(hoodGeo, paint);
  hoodMesh.name = 'Malibu18_Hood_Panel';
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
      const cowlEdge = evalMalibu18BodySidePoint(zCowl, 1.0);
      const xRear = sU * cowlEdge.x;
      const nosePt = evalMalibu18FrontHorseshoe(sU, 1.0, Z_FRONT_WRAP);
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
 * Helper: Builds a chrome-ringed gloss-black louvered grille port mapped flush onto the curved 2018 Malibu nose.
 */
function buildMalibu18GrillePort(
  vBot: number,
  vTop: number,
  evalHalfT: (vv: number) => number,
  slatFracs: readonly number[],
  mats: CarMaterials,
  name: string,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Deep dark recessed honeycomb grille backing
  const meshGeo = buildLoftedPatch(
    28,
    8,
    (u, v) => {
      const sU = u * 2 - 1;
      const vv = vBot + (vTop - vBot) * v;
      const ht = evalHalfT(vv);
      const p = evalMalibu18FrontHorseshoe(sU * ht, vv, Z_FRONT_WRAP);
      return [p.x, p.y, p.z - 0.022];
    },
    { flipWinding: false, uvScale: [2.4, 1.2] },
  );
  g.add(new THREE.Mesh(meshGeo, mats.honeycombGrille));

  // Sleek modern gloss-black horizontal aero louvers inside the hexagonal grille
  for (const frac of slatFracs) {
    const vv = vBot + (vTop - vBot) * frac;
    const ht = evalHalfT(vv) - 0.012;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 18; i++) {
      const t = (-1 + (2 * i) / 18) * ht;
      const p = evalMalibu18FrontHorseshoe(t, vv, Z_FRONT_WRAP);
      pts.push(new THREE.Vector3(p.x, p.y, p.z - 0.006));
    }
    g.add(new THREE.Mesh(buildTrimTube(pts, 0.0065, 22, 6), mats.glossBlackPanel));
  }

  // Crisp bright chrome perimeter bezel tracing the exact hexagonal curved outline of evalHalfT(vv)!
  const ringPts: THREE.Vector3[] = [];
  const pushPt = (t: number, vv: number) => {
    const p = evalMalibu18FrontHorseshoe(t, vv, Z_FRONT_WRAP);
    ringPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.005));
  };

  const htTop = evalHalfT(vTop);
  const htBot = evalHalfT(vBot);
  // Top edge (left -> right)
  for (let i = 0; i <= 14; i++) {
    pushPt(-htTop * 0.94 + 2 * htTop * 0.94 * (i / 14), vTop);
  }
  // Right curved hexagonal edge (top -> bottom, following exact evalHalfT bulge!)
  for (let i = 1; i <= 7; i++) {
    const vv = vTop - (vTop - vBot) * (i / 8);
    pushPt(evalHalfT(vv), vv);
  }
  // Bottom edge (right -> left)
  for (let i = 0; i <= 14; i++) {
    pushPt(htBot * 0.94 - 2 * htBot * 0.94 * (i / 14), vBot);
  }
  // Left curved hexagonal edge (bottom -> top, following exact evalHalfT bulge!)
  for (let i = 1; i <= 7; i++) {
    const vv = vBot + (vTop - vBot) * (i / 8);
    pushPt(-evalHalfT(vv), vv);
  }

  g.add(new THREE.Mesh(buildTrimTube(ringPts, 0.0085, 92, 8, true), mats.fusionSilverGrille));
  return g;
}

/**
 * Builds the unmistakable modern 2018 Chevy Malibu Premier Front Fascia & SEPARATE `Headlights_Assembly`:
 * - Razor-slim chrome-trimmed upper grille flowing directly into sleek squinting projector headlights
 * - Bold wide lower hexagonal gloss-black louvered grille with crisp chrome surround
 * - Centered Gold Chevy Bowtie perched on the sculpted nose divider bar
 * - Iconic lower bumper angled black air-curtain pockets with bright vertical LED DRL signature blades!
 */
function buildMalibu18Front(mats: CarMaterials): {
  fasciaGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  beamAnchors: { position: [number, number, number]; target: [number, number, number] }[];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Malibu18_Front_Fascia';

  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';
  const beamAnchors: { position: [number, number, number]; target: [number, number, number] }[] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = mats.malibu18BodyPaint;
  const chrome = mats.fusionSilverGrille;

  // 1. Full-Width Sculpted Silver Ice Metallic Front Bumper Skin with recesses for dual-port grilles,
  //    squinting headlights, and iconic angled lower bumper air-curtain LED DRL pockets!
  const fasciaGeo = buildLoftedPatch(
    74,
    30,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const pt = evalMalibu18FrontHorseshoe(t, v, Z_FRONT_WRAP);

      // Razor-slim upper grille bay (|t| <= 0.365, v ∈ [0.68, 0.80])
      const upperPort =
        smoothstep(0.67, 0.70, v) *
        (1 - smoothstep(0.78, 0.81, v)) *
        (1 - smoothstep(0.34, 0.38, absT));

      // Bold wide lower hexagonal grille bay (|t| <= 0.435, v ∈ [0.16, 0.56])
      const lowerHalfT = 0.38 + 0.055 * Math.sin(clamp01((v - 0.16) / 0.40) * Math.PI);
      const lowerPort =
        smoothstep(0.15, 0.19, v) *
        (1 - smoothstep(0.53, 0.57, v)) *
        (1 - smoothstep(lowerHalfT - 0.025, lowerHalfT + 0.025, absT));

      // Iconic 2018 Malibu outer angled air-curtain pockets housing vertical LED DRL blades (|t| ∈ [0.47, 0.70], v ∈ [0.17, 0.47])
      const drlPocket =
        smoothstep(0.46, 0.50, absT) *
        (1 - smoothstep(0.67, 0.71, absT)) *
        smoothstep(0.16, 0.20, v) *
        (1 - smoothstep(0.44, 0.48, v));

      // Sleek squinting headlight bays (|t| ∈ [0.365, 0.775])
      const hl = evalMalibu18HeadlampV(absT);
      const hlBay =
        smoothstep(0.355, 0.385, absT) *
        (1 - smoothstep(0.755, 0.785, absT)) *
        smoothstep(hl.vBot - 0.02, hl.vBot + 0.015, v) *
        (1 - smoothstep(hl.vTop - 0.015, hl.vTop + 0.02, v));

      const recess =
        0.048 * Math.max(upperPort, lowerPort) +
        0.052 * drlPocket +
        0.030 * hlBay;

      // Crisp sculpted divider bar between slim upper grille & wide lower grille (holds the Gold Bowtie!)
      const dividerProw =
        0.018 *
        Math.exp(-Math.pow((v - 0.625) / 0.048, 2)) *
        (1 - smoothstep(0.32, 0.46, absT));

      // Subtle sporty sculpted lower chin splitter lip
      const chinLip =
        0.016 *
        Math.exp(-Math.pow((v - 0.05) / 0.048, 2)) *
        (1 - smoothstep(0.68, 0.90, absT));

      return [pt.x, pt.y, pt.z - recess + dividerProw + chinLip];
    },
    { flipWinding: false, uvScale: [3.2, 1.1] },
  );
  snapHorseshoeEdgeNormals(
    fasciaGeo,
    Z_FRONT_WRAP,
    evalMalibu18BodySidePoint,
    malibu18YToBodyV,
    0.095,
  );
  const fasciaMesh = new THREE.Mesh(fasciaGeo, paint);
  fasciaMesh.castShadow = true;
  fasciaMesh.receiveShadow = true;
  group.add(fasciaMesh);

  // 2. SIGNATURE 2018 CHEVY MALIBU DUAL-PORT GRILLE: Slim Upper Slot + Bold Wide Lower Hexagonal Grille!
  group.add(
    buildMalibu18GrillePort(
      0.685,
      0.795,
      (vv) => 0.355 + 0.015 * clamp01((vv - 0.685) / 0.110),
      [0.50],
      mats,
      'Malibu18_Upper_Slim_Grille',
    ),
  );
  group.add(
    buildMalibu18GrillePort(
      0.165,
      0.555,
      (vv) => 0.375 + 0.058 * Math.sin(clamp01((vv - 0.165) / 0.390) * Math.PI),
      [0.22, 0.42, 0.62, 0.80],
      mats,
      'Malibu18_Lower_Hex_Grille',
    ),
  );

  // Iconic centered Gold Chevy Bowtie on the sculpted nose divider prow
  const bowtiePt = evalMalibu18FrontHorseshoe(0, 0.625, Z_FRONT_WRAP);
  const frontBowtie = buildChevyBowtie(mats, 1.08);
  frontBowtie.name = 'Malibu18_Front_Gold_Bowtie';
  frontBowtie.position.set(bowtiePt.x, bowtiePt.y, bowtiePt.z + 0.025);
  group.add(frontBowtie);

  // Crisp satin-black lower aerodynamic chin lip trim
  const chinPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = -0.82 + 1.64 * (i / 26);
    const p = evalMalibu18FrontHorseshoe(t, 0.015, Z_FRONT_WRAP);
    chinPts.push(new THREE.Vector3(p.x, p.y - 0.005, p.z + 0.006));
  }
  group.add(new THREE.Mesh(buildTrimTube(chinPts, 0.011, 34, 8), mats.satinBlackTrim));

  // 3. SEPARATE PART: Sleek Swept-Back 2018 Malibu Squinting Projector Headlights + Iconic Lower Vertical LED DRLs!
  for (const side of [-1, 1] as const) {
    const lampGroup = new THREE.Group();
    lampGroup.name = `Headlight_Unit_${side === 1 ? 'L' : 'R'}`;

    const tIn = 0.365;
    const tOut = 0.775;

    // Dark gunmetal-black modern headlamp projector housing backing
    const backGeo = buildLoftedPatch(
      18,
      8,
      (u, v) => {
        const absT = tIn + (tOut - tIn) * u;
        const hl = evalMalibu18HeadlampV(absT);
        const vv = hl.vBot + (hl.vTop - hl.vBot) * v;
        const p = evalMalibu18FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        return [p.x - side * 0.042 * Math.pow(absT, 2.0), p.y, p.z - 0.056 * (1 - 0.4 * absT * absT)];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(backGeo, mats.glossBlackPanel));

    // Sculpted dark-smoked black internal projector bucket so squinting headlights pop cleanly on Silver Ice!
    const refGeo = buildLoftedPatch(
      14,
      6,
      (u, v) => {
        const absT = tIn + 0.015 + (tOut - tIn - 0.04) * u;
        const hl = evalMalibu18HeadlampV(absT);
        const vv = hl.vBot + 0.016 + (hl.vTop - hl.vBot - 0.032) * v;
        const p = evalMalibu18FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        return [p.x - side * 0.030 * Math.pow(absT, 2.0), p.y, p.z - 0.040 * (1 - 0.4 * absT * absT)];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(refGeo, mats.glossBlackPanel));

    // Twin sleek recessed dark-optical projector/LED headlamp optics (crisp high-contrast luxury look!)
    const optics = [
      { absT: 0.475, vFrac: 0.52, r: 0.037, yaw: 0.24 },
      { absT: 0.610, vFrac: 0.54, r: 0.039, yaw: 0.44 },
    ] as const;
    for (const op of optics) {
      const hl = evalMalibu18HeadlampV(op.absT);
      const vv = hl.vBot + (hl.vTop - hl.vBot) * op.vFrac;
      const p = evalMalibu18FrontHorseshoe(side * op.absT, vv, Z_FRONT_WRAP);
      const pod = new THREE.Group();
      pod.position.set(p.x - side * 0.032 * op.absT, p.y, p.z - 0.038);
      pod.rotation.y = side * op.yaw;

      const housing = new THREE.Mesh(new THREE.CylinderGeometry(op.r * 1.15, op.r * 1.0, 0.018, 22), mats.glossBlackPanel);
      housing.rotation.x = Math.PI * 0.5;
      housing.position.z = -0.008;
      pod.add(housing);

      pod.add(new THREE.Mesh(new THREE.TorusGeometry(op.r, 0.0055, 10, 22), chrome));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(op.r * 0.74, 0.006, 10, 20), mats.headlightLed);
      ring.position.z = 0.003;
      pod.add(ring);
      const darkLens = new THREE.Mesh(new THREE.SphereGeometry(op.r * 0.54, 14, 10), mats.headlightLens);
      darkLens.scale.set(1, 1, 0.48);
      darkLens.position.z = 0.002;
      pod.add(darkLens);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(op.r * 0.28, 12, 10), mats.headlightLed);
      bulb.scale.set(1, 1, 0.45);
      bulb.position.z = 0.007;
      pod.add(bulb);
      lampGroup.add(pod);
      haloPositions.push([p.x, p.y, p.z + 0.03]);
    }

    // Crisp horizontal signature LED DRL strip running along the lower brow inside each headlamp!
    const hlDrlPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const absT = tIn + 0.018 + (tOut - tIn - 0.08) * (i / 12);
      const hl = evalMalibu18HeadlampV(absT);
      const p = evalMalibu18FrontHorseshoe(side * absT, hl.vBot + 0.022, Z_FRONT_WRAP);
      hlDrlPts.push(new THREE.Vector3(p.x - side * 0.022 * absT, p.y, p.z - 0.022));
    }
    lampGroup.add(new THREE.Mesh(buildTrimTube(hlDrlPts, 0.0075, 18, 6), mats.headlightLed));

    // Sleek compact amber side-marker corner accent
    const ambGeo = buildLoftedPatch(
      8,
      4,
      (u, v) => {
        const absT = 0.705 + 0.062 * u;
        const hl = evalMalibu18HeadlampV(absT);
        const vv = hl.vBot + 0.015 + (hl.vTop - hl.vBot - 0.03) * v;
        const p = evalMalibu18FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        return [p.x - side * 0.022 * absT, p.y, p.z - 0.024];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(ambGeo, mats.amberMarker));

    // Crystal-clear flush polycarbonate headlamp cover
    const lensGeo = buildLoftedPatch(
      18,
      8,
      (u, v) => {
        const absT = tIn + (tOut - tIn) * u;
        const hl = evalMalibu18HeadlampV(absT);
        const vv = hl.vBot + (hl.vTop - hl.vBot) * v;
        const p = evalMalibu18FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        return [p.x, p.y, p.z - 0.002];
      },
      { flipWinding: side === -1 },
    );
    const lensMesh = new THREE.Mesh(lensGeo, mats.clearHeadlampGlass);
    lensMesh.renderOrder = 3;
    lampGroup.add(lensMesh);

    // Crisp black perimeter headlamp gasket
    const hlPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const absT = tIn + (tOut - tIn) * (i / 12);
      const hl = evalMalibu18HeadlampV(absT);
      const p = evalMalibu18FrontHorseshoe(side * absT, hl.vTop, Z_FRONT_WRAP);
      hlPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.002));
    }
    for (let i = 0; i <= 12; i++) {
      const absT = tOut - (tOut - tIn) * (i / 12);
      const hl = evalMalibu18HeadlampV(absT);
      const p = evalMalibu18FrontHorseshoe(side * absT, hl.vBot, Z_FRONT_WRAP);
      hlPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.002));
    }
    lampGroup.add(new THREE.Mesh(buildTrimTube(hlPts, 0.0038, 42, 6, true), mats.satinBlackTrim));

    // ICONIC 2018 MALIBU LOWER BUMPER ANGLED GLOSS-BLACK AIR-CURTAIN POCKET + VERTICAL LED DRL SIGNATURE BLADE!
    const airCurtainGeo = buildLoftedPatch(
      12,
      8,
      (u, v) => {
        const absT = 0.485 + 0.195 * u;
        const vv = 0.178 + 0.275 * v;
        const p = evalMalibu18FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
        return [p.x - side * 0.012 * absT, p.y, p.z - 0.036];
      },
      { flipWinding: side === -1 },
    );
    group.add(new THREE.Mesh(airCurtainGeo, mats.glossBlackPanel));

    // Bright angled C-blade vertical LED Daytime Running Light inside the air curtain pocket!
    const drlBladePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const f = i / 8;
      const absT = 0.595 + 0.052 * Math.sin(f * Math.PI * 0.85);
      const vv = 0.195 + 0.238 * f;
      const p = evalMalibu18FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
      drlBladePts.push(new THREE.Vector3(p.x - side * 0.008 * absT, p.y, p.z - 0.022));
    }
    lampGroup.add(new THREE.Mesh(buildTrimTube(drlBladePts, 0.0085, 16, 8), mats.headlightLed));

    // Sleek chrome accent bar framing the inner side of the air-curtain LED pocket
    const accentPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const f = i / 6;
      const absT = 0.565 + 0.048 * Math.sin(f * Math.PI * 0.85);
      const vv = 0.195 + 0.238 * f;
      const p = evalMalibu18FrontHorseshoe(side * absT, vv, Z_FRONT_WRAP);
      accentPts.push(new THREE.Vector3(p.x - side * 0.008 * absT, p.y, p.z - 0.024));
    }
    group.add(new THREE.Mesh(buildTrimTube(accentPts, 0.0055, 12, 6), chrome));

    const beamPt = evalMalibu18FrontHorseshoe(side * 0.54, 0.76, Z_FRONT_WRAP);
    beamAnchors.push({
      position: [beamPt.x, beamPt.y, beamPt.z + 0.04],
      target: [beamPt.x * 1.12, 0.04, beamPt.z + 7.2],
    });

    headlightsGroup.add(lampGroup);
  }

  return { fasciaGroup: group, headlightsGroup, beamAnchors, haloPositions };
}

/**
 * Builds the athletic 2018 Chevy Malibu Premier Fastback Rear End & SEPARATE `Taillights_Assembly`:
 * - Short kick-up fastback trunk decklid with integrated aerodynamic lip spoiler
 * - Wide Camaro-inspired wraparound ruby-red taillights with twin glowing angular LED blades!
 * - Centered Gold Bowtie + trapezoidal license pocket + satin-black lower diffuser + dual trapezoidal chrome exhaust finishers!
 */
function buildMalibu18Rear(mats: CarMaterials): {
  rearGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  glowAnchors: [number, number, number][];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Malibu18_Rear_Fascia';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';
  const glowAnchors: [number, number, number][] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = mats.malibu18BodyPaint;
  const chrome = mats.fusionSilverGrille;

  // 1. Full-Width Sculpted Rear Fascia & Trunk Lid Back Panel
  const rearFasciaGeo = buildLoftedPatch(
    68,
    26,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const pt = evalMalibu18RearHorseshoe(t, v, Z_REAR_WRAP);

      // Recessed trapezoidal rear license plate pocket centered in trunk lid (|t| <= 0.24, v ∈ [0.38, 0.62])
      const plateHalfT = 0.205 + 0.036 * clamp01((v - 0.38) / 0.24);
      const platePocket =
        smoothstep(0.38, 0.42, v) *
        (1 - smoothstep(0.58, 0.62, v)) *
        (1 - smoothstep(plateHalfT - 0.025, plateHalfT + 0.025, absT));

      // Wide horizontal wraparound taillight bays (|t| ∈ [0.22, 0.77], v ∈ [0.60, 0.84])
      const tailBay =
        smoothstep(0.21, 0.25, absT) *
        (1 - smoothstep(0.74, 0.78, absT)) *
        smoothstep(0.59, 0.63, v) *
        (1 - smoothstep(0.81, 0.85, v));

      const zIn = 0.036 * platePocket + 0.024 * tailBay;
      return [pt.x, pt.y, pt.z + zIn];
    },
    { flipWinding: true, uvScale: [3.0, 1.1] },
  );
  snapHorseshoeEdgeNormals(
    rearFasciaGeo,
    Z_REAR_WRAP,
    evalMalibu18BodySidePoint,
    malibu18YToBodyV,
    0.095,
  );
  const rearFascia = new THREE.Mesh(rearFasciaGeo, paint);
  rearFascia.castShadow = true;
  rearFascia.receiveShadow = true;
  group.add(rearFascia);

  // 2. Short Sporty Fastback Trunk Lid Top Deck (z ∈ [-2.46, -1.94], UPWARD-WOUND!)
  const trunkTopGeo = buildLoftedPatch(
    40,
    16,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const rearPt = evalMalibu18RearHorseshoe(sU, 1.0, Z_REAR_WRAP);
      const zFrontTrunk = -1.94;
      const frontSide = evalMalibu18BodySidePoint(zFrontTrunk, 1.0);

      const z = rearPt.z + (zFrontTrunk - rearPt.z) * v;
      const sideAtZ = evalMalibu18BodySidePoint(z, 1.0);
      const xLinear = rearPt.x + (sU * frontSide.x - rearPt.x) * v;
      const edgeLock = Math.pow(absU, 2.8) * (1 - Math.pow(1 - v, 2.8));
      const x = xLinear * (1 - edgeLock) + (sU < 0 ? -1 : 1) * sideAtZ.x * edgeLock;

      const centerY = evalMalibu18TrunkCenterY(z);
      const y = sideAtZ.y + (centerY - sideAtZ.y) * (1 - Math.pow(absU, 2.0));
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [2.2, 1.1] },
  );
  const trunkTop = new THREE.Mesh(trunkTopGeo, paint);
  trunkTop.castShadow = true;
  trunkTop.receiveShadow = true;
  group.add(trunkTop);

  // Solid opaque trunk inner floor strictly inset inside curved rear bumper corners (zero poke-through!)
  const trunkDeckFloor = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 0.86), mats.interiorDark);
  trunkDeckFloor.position.set(0, 0.42, -1.68);
  group.add(trunkDeckFloor);

  // Centered Gold Chevrolet Bowtie & sleek chrome license brow strip
  const rBowtiePt = evalMalibu18RearHorseshoe(0, 0.72, Z_REAR_WRAP);
  const rearBowtie = buildChevyBowtie(mats, 0.88);
  rearBowtie.position.set(rBowtiePt.x, rBowtiePt.y, rBowtiePt.z - 0.012);
  rearBowtie.rotation.y = Math.PI;
  group.add(rearBowtie);

  const chromeBarPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = -0.22 + 0.44 * (i / 16);
    const p = evalMalibu18RearHorseshoe(t, 0.625, Z_REAR_WRAP);
    chromeBarPts.push(new THREE.Vector3(p.x, p.y, p.z - 0.008));
  }
  group.add(new THREE.Mesh(buildTrimTube(chromeBarPts, 0.007, 20, 6), chrome));

  const platePt = evalMalibu18RearHorseshoe(0, 0.50, Z_REAR_WRAP);
  const plateBacking = new THREE.Mesh(new THREE.BoxGeometry(0.305, 0.145, 0.010), mats.satinBlackTrim);
  plateBacking.position.set(platePt.x, platePt.y, platePt.z + 0.024);
  group.add(plateBacking);

  // 3. Satin-Black Lower Rear Diffuser Valence + Dual Integrated Wide Trapezoidal Chrome Exhaust Finishers!
  const valenceGeo = buildLoftedPatch(
    44,
    8,
    (u, v) => {
      const t = (u * 2 - 1) * 0.76;
      const vv = 0.01 + v * 0.165;
      const p = evalMalibu18RearHorseshoe(t, vv, Z_REAR_WRAP);
      return [p.x, p.y, p.z - 0.006];
    },
    { flipWinding: true },
  );
  group.add(new THREE.Mesh(valenceGeo, mats.satinBlackTrim));

  for (const side of [-1, 1] as const) {
    // Sleek lower corner bumper red reflector strip
    const refGeo = buildLoftedPatch(
      10,
      3,
      (u, v) => {
        const absT = 0.50 + 0.16 * u;
        const vv = 0.255 + 0.025 * v;
        const p = evalMalibu18RearHorseshoe(side * absT, vv, Z_REAR_WRAP);
        return [p.x, p.y, p.z - 0.005];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(refGeo, mats.redMarker));

    // Premier 2.0T Wide Trapezoidal Chrome Exhaust Finisher integrated cleanly into lower diffuser!
    const exPt = evalMalibu18RearHorseshoe(side * 0.45, 0.088, Z_REAR_WRAP);
    const tipGroup = new THREE.Group();
    tipGroup.position.set(exPt.x, exPt.y - 0.004, exPt.z + 0.012);
    tipGroup.rotation.y = side * -0.14;

    const exFrame = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.056, 0.072), mats.exhaustChrome);
    tipGroup.add(exFrame);
    const exBore = new THREE.Mesh(new THREE.BoxGeometry(0.124, 0.036, 0.076), mats.exhaustInner);
    exBore.position.z = -0.004;
    tipGroup.add(exBore);
    group.add(tipGroup);
  }

  // 4. SEPARATE PART: Iconic 2018 Chevy Malibu Wide Wraparound Camaro-Style Dual-Element LED Taillights!
  for (const side of [-1, 1] as const) {
    const tailUnit = new THREE.Group();
    tailUnit.name = `Taillight_Unit_${side === 1 ? 'L' : 'R'}`;

    const tIn = 0.225;
    const tOut = 0.768;

    const evalTailV = (absT: number): { vBot: number; vTop: number } => {
      const f = clamp01((absT - tIn) / (tOut - tIn));
      // Sleek tapered inner trunk-lid tail section widening smoothly toward muscular outer quarter corner
      const vBot = 0.648 - 0.044 * Math.sin(f * Math.PI * 0.75) + 0.045 * Math.pow(f, 2.2);
      const vTop = 0.812 + 0.036 * Math.sin(f * Math.PI * 0.75);
      return { vBot, vTop };
    };

    // Deep sculpted ruby-red wraparound housing
    const redHousingGeo = buildLoftedPatch(
      22,
      10,
      (u, v) => {
        const absT = tIn + (tOut - tIn) * u;
        const { vBot, vTop } = evalTailV(absT);
        const vv = vBot + (vTop - vBot) * v;
        const p = evalMalibu18RearHorseshoe(side * absT, vv, Z_REAR_WRAP);
        const proud = 0.010 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
        const offX = side * (0.004 + proud * 0.55) * Math.pow(absT, 2.0);
        const offZ = -(0.005 + proud) * (1 - 0.45 * Math.pow(absT, 2.0));
        return [p.x + offX, p.y, p.z + offZ];
      },
      { flipWinding: side === 1 },
    );
    tailUnit.add(new THREE.Mesh(redHousingGeo, mats.redMarker));

    // Crisp black perimeter taillight gasket
    const tlTrimPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const absT = tIn + (tOut - tIn) * (i / 14);
      const { vTop } = evalTailV(absT);
      const p = evalMalibu18RearHorseshoe(side * absT, vTop, Z_REAR_WRAP);
      tlTrimPts.push(new THREE.Vector3(p.x + side * 0.004 * Math.pow(absT, 2), p.y, p.z - 0.004));
    }
    for (let i = 0; i <= 14; i++) {
      const absT = tOut - (tOut - tIn) * (i / 14);
      const { vBot } = evalTailV(absT);
      const p = evalMalibu18RearHorseshoe(side * absT, vBot, Z_REAR_WRAP);
      tlTrimPts.push(new THREE.Vector3(p.x + side * 0.004 * Math.pow(absT, 2), p.y, p.z - 0.004));
    }
    tailUnit.add(new THREE.Mesh(buildTrimTube(tlTrimPts, 0.0038, 44, 6, true), mats.satinBlackTrim));

    // Twin iconic 2018 Malibu Camaro-inspired bright glowing angular LED signature U-loops (inner & outer)!
    for (const [a0, a1] of [
      [0.255, 0.455],
      [0.495, 0.720],
    ] as const) {
      const loopPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 8; i++) {
        const absT = a0 + (a1 - a0) * (i / 8);
        const { vBot, vTop } = evalTailV(absT);
        const vv = vBot + (vTop - vBot) * 0.78;
        const p = evalMalibu18RearHorseshoe(side * absT, vv, Z_REAR_WRAP);
        loopPts.push(new THREE.Vector3(p.x + side * 0.007 * absT * absT, p.y, p.z - 0.015));
      }
      for (let i = 0; i <= 8; i++) {
        const absT = a1 - (a1 - a0) * (i / 8);
        const { vBot, vTop } = evalTailV(absT);
        const vv = vBot + (vTop - vBot) * 0.30;
        const p = evalMalibu18RearHorseshoe(side * absT, vv, Z_REAR_WRAP);
        loopPts.push(new THREE.Vector3(p.x + side * 0.007 * absT * absT, p.y, p.z - 0.015));
      }
      tailUnit.add(new THREE.Mesh(buildTrimTube(loopPts, 0.0095, 28, 6, true), mats.taillightLed));
    }

    // Crisp slim clear-white reverse light bar along the lower inner trunk edge
    const revGeo = buildLoftedPatch(
      8,
      3,
      (u, v) => {
        const absT = 0.255 + 0.165 * u;
        const { vBot } = evalTailV(absT);
        const vv = vBot + 0.008 + 0.024 * v;
        const p = evalMalibu18RearHorseshoe(side * absT, vv, Z_REAR_WRAP);
        return [p.x, p.y, p.z - 0.016];
      },
      { flipWinding: side === 1 },
    );
    tailUnit.add(new THREE.Mesh(revGeo, chrome));

    const glowPt = evalMalibu18RearHorseshoe(side * 0.54, 0.73, Z_REAR_WRAP);
    glowAnchors.push([glowPt.x, glowPt.y, glowPt.z - 0.04]);
    haloPositions.push([glowPt.x, glowPt.y, glowPt.z - 0.05]);

    taillightsGroup.add(tailUnit);
  }

  // Sleek LED 3rd brake light tucked at the top of the fastback backlight header
  const chmsl = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.018, 0.022), mats.taillightLed);
  chmsl.position.set(0, evalMalibu18RoofCenterY(-0.94) - 0.018, -0.94);
  taillightsGroup.add(chmsl);

  return { rearGroup: group, taillightsGroup, glowAnchors, haloPositions };
}

/**
 * Builds the 2018 Chevy Malibu Premier Fastback Greenhouse, Roof with Tinted Panoramic Sunroof,
 * Shark-Fin Antenna, 360-Degree Chrome Window Surround, Upswept C-Pillar, Interior Cabin & 2.0T Engine Bay!
 */
function buildMalibu18GreenhouseAndUnderbody(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Malibu18_Greenhouse_And_Chassis';
  const paint = mats.malibu18BodyPaint;
  const chrome = mats.fusionSilverGrille;

  // 1. Sleek Coupe-Like Arched Silver Ice Roof Panel (zBase ∈ [-0.92, +0.32], front header curved to match windshield!)
  const roofGeo = buildLoftedPatch(
    28,
    20,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const zBase = -0.92 + (0.32 - -0.92) * v;
      const halfW = evalMalibu18RoofHalfWidth(zBase);
      const x = sU * halfW;
      const y = evalMalibu18RoofCenterY(zBase) - 0.032 * absU * absU;
      const z = zBase + 0.042 * (1 - absU * absU) * v;
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [1.8, 1.8] },
  );
  const roofMesh = new THREE.Mesh(roofGeo, paint);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // Flush Dual-Pane Panoramic Dark Glass Sunroof (2018 Malibu Premier signature!)
  const sunroofGeo = buildLoftedPatch(
    16,
    12,
    (u, v) => {
      const sU = (u * 2 - 1) * 0.72;
      const absU = Math.abs(sU);
      const z = -0.62 + (0.20 - -0.62) * v;
      const halfW = evalMalibu18RoofHalfWidth(z);
      const x = sU * halfW;
      const y = evalMalibu18RoofCenterY(z) - 0.032 * absU * absU + 0.003;
      return [x, y, z];
    },
    { flipWinding: true },
  );
  group.add(new THREE.Mesh(sunroofGeo, mats.glossBlackPanel));

  // Modern sculpted body-color aerodynamic shark-fin roof antenna
  const finY = evalMalibu18RoofCenterY(-0.78);
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(0.11, 0);
  finShape.lineTo(0.025, 0.052);
  finShape.lineTo(0, 0.044);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  finGeo.center();
  finGeo.rotateY(Math.PI * 0.5);
  const finMesh = new THREE.Mesh(finGeo, paint);
  finMesh.position.set(0, finY + 0.024, -0.78);
  group.add(finMesh);

  // 2. Steeply Raked Aerodynamic 2018 Malibu Windshield (0.000mm flush on roof header & A-pillars!)
  const evalWsPoint = (sU: number, v: number): [number, number, number] => {
    const absU = Math.abs(sU);
    const z = 0.32 + (1.16 - 0.32) * v;
    const halfW = evalMalibu18RoofHalfWidth(z);
    const x = sU * halfW;
    const y = evalMalibu18RoofCenterY(z) - 0.032 * absU * absU;
    const zCurve = z + 0.042 * (1 - absU * absU);
    return [x, y, zCurve];
  };

  const wsGeo = buildLoftedPatch(24, 12, (u, v) => evalWsPoint(u * 2 - 1, v), {
    flipWinding: true,
  });
  const wsMesh = new THREE.Mesh(wsGeo, mats.tintedGlass);
  wsMesh.renderOrder = 2;
  group.add(wsMesh);

  // Solid Matte-Black Wiper Cowl Panel sealing hood rear (z=0.98) to curved windshield base
  const cowlGeo = buildLoftedPatch(
    24,
    6,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const wsBot = evalWsPoint(sU, 1.0);
      const hoodEdge = evalMalibu18BodySidePoint(0.98, 1.0);
      const hoodX = sU * hoodEdge.x;
      const hoodY =
        hoodEdge.y +
        (evalMalibu18HoodCenterY(0.98) - hoodEdge.y) * (1 - absU * absU) -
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

  for (const wx of [-0.27, 0.24]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.012, 0.016), mats.satinBlackTrim);
    wiper.position.set(wx, 0.884, 1.12);
    wiper.rotation.y = -0.06;
    group.add(wiper);
  }

  // 3. Ultra-Sleek Sweeping Fastback Rear Backlight Glass (z ∈ [-1.94, -0.92])
  const evalRearGlassPoint = (sU: number, v: number): [number, number, number] => {
    const absU = Math.abs(sU);
    const z = -1.94 + (-0.92 - -1.94) * v;
    const halfW = evalMalibu18RoofHalfWidth(z) - 0.056 * (1 - v * 0.42);
    const x = sU * halfW;
    const roofY = evalMalibu18RoofCenterY(z) - 0.032 * absU * absU;
    const sideBase = evalMalibu18BodySidePoint(-1.94, 1.0);
    const baseDeckY =
      sideBase.y +
      (evalMalibu18TrunkCenterY(-1.94) - sideBase.y) *
        (1 - Math.pow(clamp01(Math.abs(x) / sideBase.x), 2.0));
    const baseBlend = Math.pow(1 - v, 2.8);
    const y = roofY * (1 - baseBlend) + (baseDeckY - 0.002) * baseBlend;
    return [x, y, z];
  };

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

  // Sporty fastback upswept C-pillar leading edge framing the sharp 2018 Malibu rear quarter opera glass!
  const evalCPillarLeadZ = (vFrac: number): number => {
    return -1.46 + 0.54 * Math.pow(clamp01(vFrac), 1.12);
  };

  // 4. Sculpted A-Pillars, Flush Roof Rails, Continuous Chrome DLO Arch & Seamless Fastback C-Pillars!
  for (const side of [-1, 1] as const) {
    const aPillarStripGeo = buildLoftedPatch(
      14,
      4,
      (u, v) => {
        const z = 0.32 + (1.16 - 0.32) * u;
        const wsEdge = evalWsPoint(side * (1 - 0.04 * (1 - v)), u);
        const baseFade = 1 - smoothstep(0.76, 1.0, u);
        const outerX = side * (evalMalibu18RoofHalfWidth(z) + 0.008 * baseFade);
        const outerY = evalMalibu18RoofCenterY(z) - 0.032;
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

    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 26; i++) {
      const f = i / 26;
      const z = 1.16 + (-0.92 - 1.16) * f;
      railPts.push(
        new THREE.Vector3(
          side * evalMalibu18RoofHalfWidth(z),
          evalMalibu18RoofCenterY(z) - 0.032,
          z,
        ),
      );
    }
    group.add(new THREE.Mesh(buildTrimTube(railPts, 0.013, 42, 10), paint));

    // Continuous bright chrome upper DLO arch & C-pillar spear framing the sleek 6-window fastback greenhouse!
    const chromeArchPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const z = MALIBU18_SPECS.doorFrontZStart + (-0.92 - MALIBU18_SPECS.doorFrontZStart) * (i / 24);
      const p = evalMalibu18GreenhouseSidePoint(z, 0.96);
      chromeArchPts.push(new THREE.Vector3(side * (p.x + 0.003), p.y - 0.002, z));
    }
    for (let i = 1; i <= 10; i++) {
      const vFrac = 0.96 * (1 - i / 10);
      const z = evalCPillarLeadZ(vFrac);
      const p = evalMalibu18GreenhouseSidePoint(z, Math.max(0.02, vFrac));
      chromeArchPts.push(new THREE.Vector3(side * (p.x + 0.003), p.y - 0.001 * vFrac, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(chromeArchPts, 0.0082, 64, 8), chrome));

    // Lower chrome window beltline continuing beneath the fixed rear quarter opera glass
    const qtrChromePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const z = -1.46 + (MALIBU18_SPECS.doorRearZEnd - -1.46) * (i / 8);
      const p = evalMalibu18BodySidePoint(z, 0.996);
      qtrChromePts.push(new THREE.Vector3(side * (p.x + 0.005), p.y + 0.002, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(qtrChromePts, 0.0085, 14, 8), chrome));

    // Fixed triangular rear quarter opera glass
    const qtrGlassGeo = buildLoftedPatch(
      10,
      10,
      (u, v) => {
        const vFrac = v * 0.96;
        const zRearLim = evalCPillarLeadZ(vFrac);
        const zFrontLim = MALIBU18_SPECS.doorRearZEnd + 0.01;
        const z = zRearLim + (zFrontLim - zRearLim) * u;
        const p = evalMalibu18GreenhouseSidePoint(z, vFrac);
        return [side * (p.x - 0.010), p.y, z];
      },
      { flipWinding: side === 1 },
    );
    const qtrGlass = new THREE.Mesh(qtrGlassGeo, mats.tintedGlass);
    qtrGlass.renderOrder = 2;
    group.add(qtrGlass);

    // Tucked structural B-pillar post
    const bPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const p = evalMalibu18GreenhouseSidePoint(MALIBU18_SPECS.doorSplitZ, i / 8);
      bPts.push(new THREE.Vector3(side * (p.x - 0.032), p.y, MALIBU18_SPECS.doorSplitZ));
    }
    group.add(new THREE.Mesh(buildTrimTube(bPts, 0.018, 12, 6), mats.interiorDark));

    const bLower = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.68, 0.044), mats.interiorDark);
    bLower.position.set(side * 0.76, 0.52, MALIBU18_SPECS.doorSplitZ);
    group.add(bLower);

    // Seamless Single-Piece Flowing Silver Ice Fastback C-Pillar Sail Panel
    const cPillarGeo = buildLoftedPatch(
      24,
      18,
      (u, v) => {
        const vClamped = clamp01(v);
        const zLead = evalCPillarLeadZ(vClamped);
        const pLead = evalMalibu18GreenhouseSidePoint(zLead, vClamped);
        const glassPt = evalRearGlassPoint(1.0, vClamped);

        const z = glassPt[2] + (zLead - glassPt[2]) * u;
        const shoulder = evalMalibu18BodySidePoint(z, 1.0);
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

    // Upward-wound rear quarter shoulder cap below C-pillar (100% solid from overhead!)
    const shoulderCapGeo = buildLoftedPatch(
      12,
      6,
      (u, v) => {
        const z = -1.94 + (-1.46 - -1.94) * u;
        const sh = evalMalibu18BodySidePoint(z, 1.0);
        const glassBase = evalRearGlassPoint(1.0, 0);
        const leadBase = evalMalibu18GreenhouseSidePoint(-1.46, 0.0);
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

    // Painted rocker sill under doors
    const sillGeo = buildLoftedPatch(
      20,
      8,
      (u, v) => {
        const z =
          MALIBU18_SPECS.doorRearZEnd -
          0.04 +
          (MALIBU18_SPECS.doorFrontZStart + 0.04 - (MALIBU18_SPECS.doorRearZEnd - 0.04)) * u;
        const p = evalMalibu18BodySidePoint(z, v * 0.092);
        return [side * p.x, p.y, z];
      },
      { flipWinding: side === 1, uvScale: [2.0, 0.25] },
    );
    applyAnalyticSideNormals(sillGeo, evalMalibu18BodySidePoint, malibu18YToBodyV, side);
    group.add(new THREE.Mesh(sillGeo, paint));

    const jambStep = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.055, 1.98), mats.interiorDark);
    jambStep.position.set(side * 0.72, 0.21, 0.01);
    group.add(jambStep);

    for (const jZ of [MALIBU18_SPECS.doorFrontZStart + 0.005, MALIBU18_SPECS.doorRearZEnd - 0.005]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.60, 0.036), mats.interiorDark);
      post.position.set(side * 0.76, 0.54, jZ);
      group.add(post);
    }
  }

  // 5. Modern 2018 Malibu Interior Cabin Tub (tucked strictly above rockerY & inside bumpers)
  const floorpan = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 3.74), mats.interiorDark);
  floorpan.position.set(0, 0.210, 0.0);
  group.add(floorpan);

  const frontBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.64, 0.08), mats.interiorDark);
  frontBulkhead.position.set(0, 0.52, 0.96);
  group.add(frontBulkhead);

  const rearBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.68, 0.08), mats.interiorDark);
  rearBulkhead.position.set(0, 0.56, -1.30);
  group.add(rearBulkhead);

  // Modern sculpted dual-cockpit dash + central infotainment touchscreen
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.22, 0.44), mats.satinBlackTrim);
  dash.position.set(0, 0.75, 0.68);
  group.add(dash);

  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.02), mats.glossBlackPanel);
  screen.position.set(0, 0.84, 0.50);
  screen.rotation.x = -0.18;
  group.add(screen);

  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.92), mats.satinBlackTrim);
  consoleBox.position.set(0, 0.42, 0.16);
  group.add(consoleBox);

  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.017, 10, 22), mats.satinBlackTrim);
  steering.position.set(0.36, 0.82, 0.42);
  steering.rotation.x = -0.34;
  group.add(steering);

  for (const side of [-1, 1] as const) {
    const fCush = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.46), mats.leatherCharcoal);
    fCush.position.set(side * 0.36, 0.35, 0.14);
    group.add(fCush);

    const fBack = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.60, 0.11), mats.leatherCharcoal);
    fBack.position.set(side * 0.36, 0.66, -0.08);
    fBack.rotation.x = -0.22;
    group.add(fBack);

    const fHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.17, 0.09), mats.satinBlackTrim);
    fHead.position.set(side * 0.36, 1.00, -0.16);
    group.add(fHead);
  }

  const rBench = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 0.48), mats.leatherCharcoal);
  rBench.position.set(0, 0.38, -0.68);
  group.add(rBench);

  const rBack = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.58, 0.12), mats.leatherCharcoal);
  rBack.position.set(0, 0.68, -0.96);
  rBack.rotation.x = -0.24;
  group.add(rBack);

  const rearDeckTray = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.04, 0.56), mats.interiorDark);
  rearDeckTray.position.set(0, 0.94, -1.38);
  group.add(rearDeckTray);

  // Under-Hood Transverse 2.0L Ecotec Turbo Engine Bay (visible when opening the hinged hood!)
  const engineBay = new THREE.Group();
  engineBay.name = 'Malibu18_Engine_Bay';

  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.30, 0.52), mats.satinBlackTrim);
  engineBlock.position.set(0.05, 0.48, 1.54);
  engineBay.add(engineBlock);

  const turboCover = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.075, 0.38), mats.glossBlackPanel);
  turboCover.position.set(0.05, 0.66, 1.54);
  engineBay.add(turboCover);

  const turboAccent = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.014, 0.05), chrome);
  turboAccent.position.set(0.05, 0.70, 1.54);
  engineBay.add(turboAccent);

  const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.20, 0.30), mats.satinBlackTrim);
  airbox.position.set(-0.46, 0.56, 1.66);
  engineBay.add(airbox);

  const battery = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.22), mats.glossBlackPanel);
  battery.position.set(-0.48, 0.54, 1.28);
  engineBay.add(battery);

  const radiator = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.38, 0.08), mats.satinBlackTrim);
  radiator.position.set(0, 0.48, 2.08);
  engineBay.add(radiator);

  for (const side of [-1, 1] as const) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 16), mats.interiorDark);
    strut.position.set(side * 0.62, 0.56, MALIBU18_SPECS.frontAxleZ);
    engineBay.add(strut);
  }
  group.add(engineBay);

  return group;
}

/**
 * Builds the complete modular 8-part 2018 Chevrolet Malibu Premier (9th-Gen Fastback Sedan in Silver Ice Metallic).
 */
export function buildMalibu18Vehicle(mats: CarMaterials): BuiltVehicleAssembly {
  const root = new THREE.Group();
  root.name = 'ApexMalibu18_Root';

  const bodyMain = new THREE.Group();
  bodyMain.name = 'Car_Body_Main';

  for (const side of [-1, 1] as const) {
    bodyMain.add(
      buildMalibu18Fender(
        MALIBU18_SPECS.doorFrontZStart,
        Z_FRONT_WRAP,
        MALIBU18_SPECS.frontAxleZ,
        MALIBU18_SPECS.frontArchCenterY,
        MALIBU18_SPECS.frontArchRadius,
        side,
        mats,
        `Malibu18_FrontFender_${side === 1 ? 'L' : 'R'}`,
      ),
    );
    bodyMain.add(
      buildMalibu18Fender(
        Z_REAR_WRAP,
        MALIBU18_SPECS.doorRearZEnd,
        MALIBU18_SPECS.rearAxleZ,
        MALIBU18_SPECS.rearArchCenterY,
        MALIBU18_SPECS.rearArchRadius,
        side,
        mats,
        `Malibu18_RearQuarter_${side === 1 ? 'L' : 'R'}`,
      ),
    );
  }

  const {
    fasciaGroup,
    headlightsGroup,
    beamAnchors: headlightBeamAnchors,
    haloPositions: headlightHaloPositions,
  } = buildMalibu18Front(mats);
  bodyMain.add(fasciaGroup);

  const {
    rearGroup,
    taillightsGroup,
    glowAnchors: taillightGlowAnchors,
    haloPositions: taillightHaloPositions,
  } = buildMalibu18Rear(mats);
  bodyMain.add(rearGroup);

  bodyMain.add(buildMalibu18GreenhouseAndUnderbody(mats));

  // 4 OEM 19" Bright Machined Silver 10-Spoke Premier Sedan Wheels
  const wheels = buildAllWheels(mats, MALIBU18_WHEEL_SPECS, mats.brakeCaliper, 'machinedTen');
  bodyMain.add(wheels);

  const hoodAssembly = buildMalibu18Hood(mats);

  const doorsList: THREE.Group[] = [];
  const doorsMap = {} as Record<DoorId, THREE.Group>;
  for (const spec of MALIBU18_DOOR_SPECS) {
    const door = buildMalibu18SingleDoor(spec, mats);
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
    id: 'malibu18',
    meta: VEHICLE_CATALOG.malibu18,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly: headlightsGroup,
    taillightsAssembly: taillightsGroup,
    doorsMap,
    doorsList,
    doorSpecs: MALIBU18_DOOR_SPECS,
    hoodHinge: MALIBU18_HOOD_HINGE,
    hoodMaxOpenRad: -0.68,
    headlightBeamAnchors,
    headlightHaloPositions,
    taillightGlowAnchors,
    taillightHaloPositions,
    taillightHaloSize: [0.84, 0.42],
  };
}
