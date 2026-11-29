import * as THREE from 'three';
import { clamp01, DoorId, DoorSpec, smoothstep } from './carDimensions';
import {
  CHEROKEE_DOOR_SPECS,
  CHEROKEE_SPECS,
  CHEROKEE_WHEEL_SPECS,
  TRACKHAWK_STANCE_DROP,
  TRACKHAWK_WHEEL_SPECS,
  cherokeeYToBodyV,
  evalCherokeeBeltY,
  evalCherokeeBodySidePoint,
  evalCherokeeFrontHorseshoe,
  evalCherokeeGreenhouseSidePoint,
  evalCherokeeHoodCenterY,
  evalCherokeeRearHorseshoe,
  evalCherokeeRockerY,
  evalCherokeeRoofCenterY,
  evalCherokeeRoofHalfWidth,
} from './cherokeeDimensions';
import { CarMaterials } from './materials';
import {
  applyAnalyticSideNormals,
  buildLoftedPatch,
  buildRadialFenderGeometry,
  buildTrimTube,
  evalAnalyticHorseshoeNormal,
  snapHorseshoeEdgeNormals,
} from './surfaceLoft';
import { buildAllWheels } from './buildWheels';
import { BuiltVehicleAssembly, VEHICLE_CATALOG } from './vehicleTypes';

export type CherokeeVariant = 'summit' | 'trackhawk';

const Z_FRONT_WRAP = CHEROKEE_SPECS.zFrontWrap;
const Z_REAR_WRAP = CHEROKEE_SPECS.zRearWrap;
const CHEROKEE_HOOD_HINGE: [number, number, number] = [0, 1.110, 0.88];

/**
 * Defines the iconic WL Grand Cherokee upper front aperture:
 * Bold forward-leaning 7-slot grille (|t| <= 0.455) + slim razor-sharp modern LED headlamps (|t| ∈ [0.46, 0.74]).
 */
function evalCherokeeUpperAperture(absT: number): { vBot: number; vTop: number } {
  const isLamp = smoothstep(0.435, 0.485, absT);
  const outerPinch = smoothstep(0.66, 0.745, absT);
  return {
    vBot: 0.576 + 0.052 * isLamp + 0.016 * outerPinch,
    vTop: 0.788 - 0.014 * isLamp - 0.010 * outerPinch,
  };
}

/**
 * Stamps exact analytical Class-A normals on the smooth outer front/rear wrap corners
 * so upper brow, outer cheek, and lower bumper share 100% continuous clearcoat reflections.
 */
function stampCherokeeOuterCornerNormals(
  geo: THREE.BufferGeometry,
  uSteps: number,
  vSteps: number,
  evalTV: (u: number, v: number) => { t: number; vv: number },
  isFront: boolean,
  absTThreshold: number,
): void {
  const cols = uSteps + 1;
  const norm = geo.getAttribute('normal') as THREE.BufferAttribute;
  const tan = geo.getAttribute('tangent') as THREE.BufferAttribute | undefined;
  const evalFn = isFront ? evalCherokeeFrontHorseshoe : evalCherokeeRearHorseshoe;
  const zJoin = isFront ? Z_FRONT_WRAP : Z_REAR_WRAP;

  for (let iv = 0; iv <= vSteps; iv++) {
    const v = iv / vSteps;
    for (let iu = 0; iu <= uSteps; iu++) {
      const u = iu / uSteps;
      const { t, vv } = evalTV(u, v);
      const absT = Math.abs(t);
      if (absT < absTThreshold) continue;

      const w = smoothstep(absTThreshold, absTThreshold + 0.045, absT);
      const idx = iv * cols + iu;
      const [ax, ay, az] = evalAnalyticHorseshoeNormal(t, vv, evalFn, zJoin, isFront);
      const cx = norm.getX(idx);
      const cy = norm.getY(idx);
      const cz = norm.getZ(idx);
      const bx = cx * (1 - w) + ax * w;
      const by = cy * (1 - w) + ay * w;
      const bz = cz * (1 - w) + az * w;
      const len = Math.hypot(bx, by, bz) || 1;
      const nx = bx / len;
      const ny = by / len;
      const nz = bz / len;
      norm.setXYZ(idx, nx, ny, nz);

      if (tan) {
        const tx = -nz * nx;
        const ty = -nz * ny;
        const tz = 1 - nz * nz;
        const tLen = Math.hypot(tx, ty, tz) || 1;
        tan.setXYZW(idx, tx / tLen, ty / tLen, tz / tLen, t >= 0 ? 1 : -1);
      }
    }
  }
  norm.needsUpdate = true;
  if (tan) tan.needsUpdate = true;
}

/**
 * Builds one Class-A radial-concentric Grand Cherokee SUV fender flank with exact analytical normals,
 * rugged satin-black OEM Jeep wheel-arch cladding flare, rolled lip, and airtight wheelhouse tub.
 */
function buildCherokeeFender(
  zStart: number,
  zEnd: number,
  axleZ: number,
  archCenterY: number,
  archRadius: number,
  side: 1 | -1,
  mats: CarMaterials,
  name: string,
  isTrackhawk: boolean,
): THREE.Group {
  const group = new THREE.Group();
  group.name = name;
  const paint = isTrackhawk ? mats.trackhawkBodyPaint : mats.cherokeeBodyPaint;

  const { geo: fenderGeo, angRear, angFront } = buildRadialFenderGeometry({
    zStart,
    zEnd,
    axleZ,
    archCenterY,
    archRadius,
    side,
    evalBeltY: evalCherokeeBeltY,
    evalRockerY: evalCherokeeRockerY,
    evalSidePt: evalCherokeeBodySidePoint,
    yToV: cherokeeYToBodyV,
  });

  const fenderMesh = new THREE.Mesh(fenderGeo, paint);
  fenderMesh.name = `${name}_Skin`;
  fenderMesh.castShadow = true;
  fenderMesh.receiveShadow = true;
  group.add(fenderMesh);

  // Wheel-arch flare molding: satin-black Jeep cladding on Summit; wide painted body-color SRT flares on Trackhawk!
  const cladGeo = buildLoftedPatch(
    52,
    5,
    (u, v) => {
      const ang = angRear + (angFront - angRear) * u;
      // Subtle signature Jeep trapezoidal top flattening right over the crown of the cladding
      const topFlat = 1 - 0.025 * Math.pow(Math.max(0, Math.sin(ang)), 4);
      const flareWidth = isTrackhawk ? 0.056 : 0.044;
      const rBand = (archRadius + v * flareWidth) * (1 - (1 - topFlat) * v);
      const z = axleZ + Math.cos(ang) * rBand;
      const rockerY = evalCherokeeRockerY(z);
      const y = Math.max(rockerY, archCenterY + Math.sin(ang) * rBand);
      const p = evalCherokeeBodySidePoint(z, cherokeeYToBodyV(z, y));
      const bulge = isTrackhawk ? 0.022 : 0.011;
      const profileOut = bulge * Math.sin(clamp01(v * 0.92 + 0.08) * Math.PI) + 0.004 * (1 - v);
      return [side * (p.x + profileOut), y, z];
    },
    { flipWinding: side === 1 },
  );
  const cladMesh = new THREE.Mesh(cladGeo, isTrackhawk ? paint : mats.satinBlackTrim);
  cladMesh.castShadow = true;
  cladMesh.receiveShadow = true;
  group.add(cladMesh);

  // Rolled inward wheel-arch lip
  const lipGeo = buildLoftedPatch(
    52,
    5,
    (u, v) => {
      const ang = angRear + (angFront - angRear) * u;
      const z = axleZ + Math.cos(ang) * archRadius;
      const rockerY = evalCherokeeRockerY(z);
      const yBase = Math.max(rockerY, archCenterY + Math.sin(ang) * archRadius);
      const p = evalCherokeeBodySidePoint(z, cherokeeYToBodyV(z, yBase));

      const rollAng = v * Math.PI * 0.5;
      const inset = 0.004 + 0.088 * (1 - Math.cos(rollAng));
      const radialDrop = 0.008 * Math.sin(rollAng);
      const zLip = axleZ + Math.cos(ang) * (archRadius - radialDrop);
      const yLip = Math.max(rockerY, archCenterY + Math.sin(ang) * (archRadius - radialDrop));
      return [side * (p.x - inset), yLip, zLip];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(lipGeo, mats.satinBlackTrim));

  // Airtight matte-black SUV wheelhouse liner
  const linerGeo = buildLoftedPatch(
    48,
    3,
    (u, v) => {
      const ang = angRear + (angFront - angRear) * u;
      const rLiner = archRadius - 0.005;
      const z = axleZ + Math.cos(ang) * rLiner;
      const rockerY = evalCherokeeRockerY(z);
      const y = Math.max(rockerY, archCenterY + Math.sin(ang) * rLiner);
      const p = evalCherokeeBodySidePoint(z, cherokeeYToBodyV(z, y));
      const x = (p.x - 0.055) + (0.45 - (p.x - 0.055)) * v;
      return [side * x, y, z];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(linerGeo, mats.interiorDark));

  // Wheelwell inner bulkhead & splash shields (clamped strictly above rockerY so nothing hangs underneath!)
  const wallGeo = new THREE.CircleGeometry(archRadius + 0.08, 28, -0.16, Math.PI + 0.32);
  wallGeo.rotateY(side === 1 ? Math.PI * 0.5 : -Math.PI * 0.5);
  const wallMesh = new THREE.Mesh(wallGeo, mats.interiorDark);
  wallMesh.position.set(side * 0.46, archCenterY, axleZ);
  group.add(wallMesh);

  for (const dir of [-1, 1] as const) {
    const shield = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.38), mats.interiorDark);
    shield.position.set(side * 0.65, archCenterY + 0.04, axleZ + dir * (archRadius - 0.015));
    group.add(shield);
  }

  // Seamless lower fender rocker cladding + accent bridging wheel arch flare to door sill
  const isFrontFender = axleZ > 0;
  const sillZ0 = isFrontFender ? zStart + 0.004 : axleZ + archRadius - 0.015;
  const sillZ1 = isFrontFender ? axleZ - archRadius + 0.015 : zEnd - 0.004;
  if (sillZ1 > sillZ0 + 0.02) {
    const fenderCladGeo = buildLoftedPatch(
      8,
      4,
      (u, v) => {
        const z = sillZ0 + (sillZ1 - sillZ0) * u;
        const vMapped = 0.02 + v * 0.155;
        const p = evalCherokeeBodySidePoint(z, vMapped);
        return [side * (p.x + 0.007), p.y, z];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(fenderCladGeo, isTrackhawk ? paint : mats.satinBlackTrim));

    const fenderSpearGeo = buildLoftedPatch(
      8,
      2,
      (u, v) => {
        const z = sillZ0 + (sillZ1 - sillZ0) * u;
        const vMapped = 0.160 + v * 0.026;
        const p = evalCherokeeBodySidePoint(z, vMapped);
        return [side * (p.x + 0.010), p.y, z];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(fenderSpearGeo, isTrackhawk ? mats.glossBlackPanel : mats.chromeTrim));
  }

  return group;
}

/**
 * Builds one separate hinged Grand Cherokee Summit / Trackhawk SRT SUV door
 */
function buildCherokeeSingleDoor(spec: DoorSpec, mats: CarMaterials, isTrackhawk: boolean): THREE.Group {
  const doorGroup = new THREE.Group();
  doorGroup.name = spec.nodeName;
  doorGroup.position.set(spec.hingeX, spec.hingeY, spec.hingeZ);

  const { side, zFront, zRear, hingeX, hingeY, hingeZ, isFront } = spec;
  const paint = isTrackhawk ? mats.trackhawkBodyPaint : mats.cherokeeBodyPaint;
  const accentTrim = isTrackhawk ? mats.glossBlackPanel : mats.chromeTrim;

  const evalDoorOuter = (u: number, v: number): [number, number, number] => {
    const z = zRear + (zFront - zRear) * u;
    const vMapped = 0.08 + v * (1.0 - 0.08);
    const p = evalCherokeeBodySidePoint(z, vMapped);
    return [side * p.x - hingeX, p.y - hingeY, z - hingeZ];
  };

  // Sculpted outer door skin with exact analytical Class-A surface normals
  const outerGeo = buildLoftedPatch(30, 26, evalDoorOuter, {
    flipWinding: side === 1,
    uvScale: [Math.abs(zFront - zRear) * 1.5, 1.3],
  });
  applyAnalyticSideNormals(outerGeo, evalCherokeeBodySidePoint, cherokeeYToBodyV, side, [
    hingeX,
    hingeY,
    hingeZ,
  ]);
  const outerMesh = new THREE.Mesh(outerGeo, paint);
  outerMesh.name = `${spec.nodeName}_OuterSkin`;
  outerMesh.castShadow = true;
  outerMesh.receiveShadow = true;
  doorGroup.add(outerMesh);

  // Lower SUV door cladding: satin-black + chrome spear on Summit; body-color SRT aero skirt + gloss-black strip on Trackhawk!
  const lowerCladGeo = buildLoftedPatch(
    18,
    4,
    (u, v) => {
      const z = zRear + 0.006 + (zFront - zRear - 0.012) * u;
      const vMapped = 0.082 + v * 0.095;
      const p = evalCherokeeBodySidePoint(z, vMapped);
      return [side * (p.x + 0.007) - hingeX, p.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === 1 },
  );
  doorGroup.add(new THREE.Mesh(lowerCladGeo, isTrackhawk ? paint : mats.satinBlackTrim));

  const chromeSpearGeo = buildLoftedPatch(
    18,
    2,
    (u, v) => {
      const z = zRear + 0.014 + (zFront - zRear - 0.028) * u;
      const vMapped = 0.160 + v * 0.026;
      const p = evalCherokeeBodySidePoint(z, vMapped);
      return [side * (p.x + 0.010) - hingeX, p.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === 1 },
  );
  doorGroup.add(new THREE.Mesh(chromeSpearGeo, accentTrim));

  // Inner dark door card
  const thickness = 0.082;
  const innerGeo = buildLoftedPatch(
    16,
    14,
    (u, v) => {
      const z = zRear + 0.01 + (zFront - zRear - 0.02) * u;
      const vMapped = 0.095 + v * 0.895;
      const p = evalCherokeeBodySidePoint(z, vMapped);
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
        const p = evalCherokeeBodySidePoint(edgeZ, vMapped);
        return [side * (p.x - u * thickness) - hingeX, p.y - hingeY, edgeZ - hingeZ];
      },
      { flipWinding: isFrontEdge ? side === 1 : side === -1 },
    );
    doorGroup.add(new THREE.Mesh(capGeo, paint));
  }

  // Curved Tinted SUV Door Window Glass (front edge locks cleanly onto exact sloped A-pillar!)
  const glassGeo = buildLoftedPatch(
    18,
    12,
    (u, v) => {
      if (isFront) {
        const rearZ = zRear + 0.016;
        const pRear = evalCherokeeGreenhouseSidePoint(rearZ, 0.03 + v * 0.94);

        const zA = (zFront - 0.014) + (0.14 - (zFront - 0.014)) * v;
        const xA = evalCherokeeRoofHalfWidth(zA) - 0.008;
        const yA = evalCherokeeRoofCenterY(zA) - 0.028;

        const z = rearZ + (zA - rearZ) * u;
        const x = (pRear.x - 0.008) + (xA - (pRear.x - 0.008)) * u + 0.008 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
        const y = pRear.y + (yA - pRear.y) * u;
        return [side * x - hingeX, y - hingeY, z - hingeZ];
      }
      const z = zRear + 0.016 + (zFront - zRear - 0.032) * u;
      const gp = evalCherokeeGreenhouseSidePoint(z, 0.03 + v * 0.94);
      return [side * (gp.x - 0.008) - hingeX, gp.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === 1 },
  );
  const glassMesh = new THREE.Mesh(glassGeo, mats.tintedGlass);
  glassMesh.renderOrder = 2;
  doorGroup.add(glassMesh);

  // Gloss-black upright window pillar trim (B-pillar / C-pillar blackout look!)
  const pillarEdges = isFront ? [zRear + 0.018] : [zFront - 0.018, zRear + 0.018];
  for (const pz of pillarEdges) {
    const pPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const f = i / 8;
      const gp = evalCherokeeGreenhouseSidePoint(pz, f);
      pPts.push(new THREE.Vector3(side * gp.x - hingeX, gp.y - hingeY, pz - hingeZ));
    }
    doorGroup.add(new THREE.Mesh(buildTrimTube(pPts, 0.017, 14, 8), mats.glossBlackPanel));
  }

  // Lower Window Beltline Trim Strip (Chrome on Summit, Gloss Blackout on Trackhawk!)
  const beltPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const f = i / 14;
    const z = zRear + 0.008 + (zFront - zRear - 0.016) * f;
    const bp = evalCherokeeBodySidePoint(z, 1.0);
    beltPts.push(new THREE.Vector3(side * (bp.x + 0.003) - hingeX, bp.y + 0.005 - hingeY, z - hingeZ));
  }
  doorGroup.add(new THREE.Mesh(buildTrimTube(beltPts, 0.010, 20, 8), accentTrim));

  // Sweeping Upper Window DLO Arch Molding (seamless transition into roof header at z=0.14 with zero step!)
  const upperChromePts: THREE.Vector3[] = [];
  if (isFront) {
    const roofJoin = evalCherokeeGreenhouseSidePoint(0.14, 0.98);
    for (let i = 0; i <= 10; i++) {
      const tf = i / 10;
      const z = (zFront - 0.012) + (0.14 - (zFront - 0.012)) * tf;
      const hwBase = evalCherokeeRoofHalfWidth(z) + 0.012;
      const yBase = evalCherokeeRoofCenterY(z) - 0.022;
      const blend = Math.pow(tf, 3);
      const x = hwBase * (1 - blend) + (roofJoin.x + 0.004) * blend;
      const y = yBase * (1 - blend) + roofJoin.y * blend;
      const zAdj = (z - 0.032) * (1 - blend) + z * blend;
      upperChromePts.push(new THREE.Vector3(side * x - hingeX, y - hingeY, zAdj - hingeZ));
    }
    for (let i = 1; i <= 8; i++) {
      const tf = i / 8;
      const z = 0.14 + (zRear + 0.006 - 0.14) * tf;
      const gp = evalCherokeeGreenhouseSidePoint(z, 0.98);
      upperChromePts.push(new THREE.Vector3(side * (gp.x + 0.004) - hingeX, gp.y - hingeY, z - hingeZ));
    }
  } else {
    for (let i = 0; i <= 12; i++) {
      const f = i / 12;
      const z = zFront - 0.006 + (zRear + 0.006 - (zFront - 0.006)) * f;
      const gp = evalCherokeeGreenhouseSidePoint(z, 0.98);
      upperChromePts.push(new THREE.Vector3(side * (gp.x + 0.004) - hingeX, gp.y - hingeY, z - hingeZ));
    }
  }
  doorGroup.add(new THREE.Mesh(buildTrimTube(upperChromePts, 0.0105, 28, 8), accentTrim));

  // Modern sculpted pull door handles on all 4 doors
  const handleZ = zRear + (zFront - zRear) * (isFront ? 0.20 : 0.24);
  const handlePt = evalCherokeeBodySidePoint(handleZ, 0.80);
  const handleGroup = new THREE.Group();
  handleGroup.name = `${spec.nodeName}_Handle`;
  handleGroup.position.set(side * (handlePt.x + 0.011) - hingeX, handlePt.y - hingeY, handleZ - hingeZ);
  handleGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.028, 0.175), isTrackhawk ? mats.glossBlackPanel : paint));
  const chromeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.027, 0.008, 0.165), accentTrim);
  chromeStrip.position.y = 0.006;
  handleGroup.add(chromeStrip);
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.038, 0.145), mats.satinBlackTrim);
  pocket.position.x = -side * 0.010;
  handleGroup.add(pocket);
  doorGroup.add(handleGroup);

  // Two-Tone Grand Cherokee Summit Luxury Aero Side Mirrors with Chrome Accent & LED Turn Strip on Front Doors
  if (isFront) {
    const mZ = zFront - 0.16;
    const mBase = evalCherokeeBodySidePoint(mZ, 0.96);
    const mirrorGroup = new THREE.Group();
    mirrorGroup.name = `${spec.nodeName}_SideMirror`;
    mirrorGroup.position.set(side * mBase.x - hingeX, mBase.y + 0.016 - hingeY, mZ - hingeZ);

    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.11, 14), mats.glossBlackPanel);
    stalk.position.set(side * 0.048, 0.026, -0.008);
    stalk.rotation.z = side * -1.12;
    mirrorGroup.add(stalk);

    const capGeo = new THREE.SphereGeometry(0.072, 22, 16);
    capGeo.scale(1.52, 0.96, 1.05);
    const cap = new THREE.Mesh(capGeo, mats.glossBlackPanel);
    cap.position.set(side * 0.132, 0.068, -0.018);
    cap.rotation.y = side * -0.14;
    cap.castShadow = true;
    mirrorGroup.add(cap);

    const turnStrip = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.010, 0.014), mats.headlightLed);
    turnStrip.position.set(side * 0.138, 0.064, 0.052);
    turnStrip.rotation.y = side * -0.14;
    mirrorGroup.add(turnStrip);

    const mirrorGlass = new THREE.Mesh(new THREE.CircleGeometry(0.056, 18), mats.chromeTrim);
    mirrorGlass.scale.set(1.40, 0.86, 1);
    mirrorGlass.position.set(side * 0.132, 0.068, -0.090);
    mirrorGlass.rotation.y = Math.PI + side * 0.14;
    mirrorGroup.add(mirrorGlass);

    doorGroup.add(mirrorGroup);
  }

  return doorGroup;
}

/**
 * SEPARATE PART: Commanding Flat-Crowned Grand Cherokee Sculpted Hood (`Hood_Engine_Roof`)
 * Tall upright luxury SUV hood with subtle twin character ribs & clean factory rolled shut-lines!
 */
function buildCherokeeHood(mats: CarMaterials, isTrackhawk: boolean): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Hood_Engine_Roof';
  group.position.set(...CHEROKEE_HOOD_HINGE);

  const localRoot = new THREE.Group();
  localRoot.name = 'Hood_Engine_Roof_Geometry';
  localRoot.position.set(-CHEROKEE_HOOD_HINGE[0], -CHEROKEE_HOOD_HINGE[1], -CHEROKEE_HOOD_HINGE[2]);
  group.add(localRoot);

  const zCowl = 0.88;
  const paint = isTrackhawk ? mats.trackhawkBodyPaint : mats.cherokeeBodyPaint;

  const evalHoodY = (z: number, absU: number, v: number): number => {
    const sideAtZ = evalCherokeeBodySidePoint(z, 1.0);
    const centerAtZ = evalCherokeeHoodCenterY(z);
    const yCrown = sideAtZ.y + (centerAtZ - sideAtZ.y) * (1 - Math.pow(absU, 2.0));
    const frontRoll = -0.018 * Math.pow(smoothstep(0.84, 1.0, v), 1.6) * (1 - Math.pow(absU, 2.6));

    // Sculpted outer power ribs + raised SRT center dome on Trackhawk
    const longMask = smoothstep(0.08, 0.24, v) * (1 - smoothstep(0.78, 0.95, v));
    const centerCrown = (isTrackhawk ? 0.026 : 0.016) * longMask * (1 - smoothstep(0.28, 0.56, absU));
    const twinRib = (isTrackhawk ? 0.018 : 0.012) * longMask * Math.exp(-Math.pow((absU - 0.54) / 0.10, 2));
    // Clean +1.5mm edge lift eliminates any wavy fender-shoulder clipping along shut line!
    const edgeLift = 0.0018 * smoothstep(0.92, 1.0, absU);

    return yCrown + frontRoll + centerCrown + twinRib + edgeLift;
  };

  const hoodGeo = buildLoftedPatch(
    54,
    34,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);

      const cowlEdge = evalCherokeeBodySidePoint(zCowl, 1.0);
      const xRear = sU * cowlEdge.x;

      const nosePt = evalCherokeeFrontHorseshoe(sU, 1.0, Z_FRONT_WRAP);
      const z = zCowl + (nosePt.z - zCowl) * v;
      const sideAtZ = evalCherokeeBodySidePoint(z, 1.0);
      const xLinear = xRear + (nosePt.x - xRear) * v;
      const edgeLock = Math.pow(absU, 2.8) * (1 - Math.pow(v, 2.8));
      const x = xLinear * (1 - edgeLock) + (sU < 0 ? -1 : 1) * sideAtZ.x * edgeLock;

      const y = evalHoodY(z, absU, v);
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [2.6, 2.6] },
  );

  const hoodMesh = new THREE.Mesh(hoodGeo, paint);
  hoodMesh.name = 'Cherokee_Hood_Panel';
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  localRoot.add(hoodMesh);

  // Underside hood insulation mat
  const underside = new THREE.Mesh(hoodGeo.clone().translate(0, -0.014, 0), mats.interiorDark);
  underside.name = 'Cherokee_Hood_Underside';
  localRoot.add(underside);

  // ICONIC DUAL RECESSED GLOSS-BLACK SRT TRACKHAWK HOOD HEAT-EXTRACTOR VENTS!
  if (isTrackhawk) {
    for (const side of [-1, 1] as const) {
      const ventGroup = new THREE.Group();
      ventGroup.name = `Trackhawk_SRT_Hood_Extractor_${side === 1 ? 'L' : 'R'}`;
      const vz = 1.56;
      const vy = evalHoodY(vz, 0.44, 0.44) + 0.008;
      ventGroup.position.set(side * 0.36, vy, vz);
      ventGroup.rotation.x = 0.04;
      ventGroup.rotation.y = side * -0.10;

      // Gloss-black sculpted perimeter extractor bezel
      ventGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.018, 0.46), mats.glossBlackPanel));
      // Recessed honeycomb extractor mesh
      const meshBed = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.020, 0.40), mats.honeycombGrille);
      meshBed.position.y = 0.002;
      ventGroup.add(meshBed);
      // 5 angled satin-black heat-extractor louver blades
      for (let s = -2; s <= 2; s++) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.009, 0.022), mats.satinBlackTrim);
        louver.position.set(0, 0.011, s * 0.068);
        louver.rotation.x = -0.32;
        ventGroup.add(louver);
      }
      localRoot.add(ventGroup);
    }
  }

  // Clean wide-spaced nose emblem accents on hood leading brow (chrome on Summit, gloss black on Trackhawk)
  const noseCenter = evalCherokeeFrontHorseshoe(0, 0.96, Z_FRONT_WRAP);
  const badgeY = evalHoodY(noseCenter.z - 0.04, 0, 0.96) + 0.008;
  for (const bx of [-0.095, -0.032, 0.032, 0.095]) {
    const letterBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.038, 0.007, 0.022),
      isTrackhawk ? mats.glossBlackPanel : mats.chromeTrim,
    );
    letterBlock.position.set(bx, badgeY, noseCenter.z - 0.052);
    letterBlock.rotation.x = 0.24;
    localRoot.add(letterBlock);
  }

  return group;
}

/**
 * Builds the unmistakable WL Grand Cherokee Summit Front Fascia + SEPARATE `Headlights_Assembly`:
 * - WORLD-FAMOUS 7-SLOT CHROME-RINGED VERTICAL HONEYCOMB GRILLE (7 distinct recessed slots!)
 * - SLIM RAZOR-SHARP MODERN WL LED HEADLAMPS with twin projectors & white LED DRL brow behind flush clear glass
 * - Wide lower luxury air dam with brushed-chrome horizontal bumper accent bar + rugged silver skid plate
 * - Flush curved slim rectangular lower bumper LED fog-light pods!
 */
function buildCherokeeFront(mats: CarMaterials, isTrackhawk: boolean): {
  fasciaGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  beamAnchors: { position: [number, number, number]; target: [number, number, number] }[];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = isTrackhawk ? 'Trackhawk_Front_Fascia' : 'Cherokee_Front_Fascia';

  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';
  const beamAnchors: { position: [number, number, number]; target: [number, number, number] }[] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = isTrackhawk ? mats.trackhawkBodyPaint : mats.cherokeeBodyPaint;
  const lampOuterT = 0.742;

  // 1. Forward-Canting Upper Grille & Headlamp Brow
  const upperBrowGeo = buildLoftedPatch(
    68,
    14,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const { vTop } = evalCherokeeUpperAperture(absT);
      const vv = vTop + v * (1.0 - vTop);
      const pt = evalCherokeeFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      const lipTuck =
        -0.014 * Math.pow(1 - smoothstep(0.0, 0.36, v), 1.7) * (1 - smoothstep(0.71, 0.76, absT));
      return [pt.x, pt.y, pt.z + lipTuck];
    },
    { flipWinding: false, uvScale: [3.2, 0.45] },
  );
  stampCherokeeOuterCornerNormals(
    upperBrowGeo,
    68,
    14,
    (u, v) => {
      const t = u * 2 - 1;
      const { vTop } = evalCherokeeUpperAperture(Math.abs(t));
      return { t, vv: vTop + v * (1.0 - vTop) };
    },
    true,
    0.752,
  );
  snapHorseshoeEdgeNormals(upperBrowGeo, Z_FRONT_WRAP, evalCherokeeBodySidePoint, cherokeeYToBodyV, 0.085);
  const upperBrow = new THREE.Mesh(upperBrowGeo, paint);
  upperBrow.castShadow = true;
  upperBrow.receiveShadow = true;
  group.add(upperBrow);

  // 2. Sculpted Front Bumper (massive SRT center intercooler + twin side brake-duct intakes on Trackhawk!)
  const lowerBumperGeo = buildLoftedPatch(
    76,
    24,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const { vBot } = evalCherokeeUpperAperture(absT);
      const vv = v * vBot;
      const pt = evalCherokeeFrontHorseshoe(t, vv, Z_FRONT_WRAP);

      // Wide central lower intercooler opening (deeper & taller on Trackhawk!)
      const mouthVert = smoothstep(isTrackhawk ? 0.08 : 0.11, isTrackhawk ? 0.14 : 0.17, vv) *
        (1 - smoothstep(isTrackhawk ? 0.38 : 0.32, isTrackhawk ? 0.44 : 0.39, vv));
      const mouthCenter = 1 - smoothstep(isTrackhawk ? 0.46 : 0.45, isTrackhawk ? 0.52 : 0.51, absT);
      let recess = (isTrackhawk ? 0.105 : 0.086) * mouthVert * mouthCenter;

      // Iconic Trackhawk SRT dual outer lower brake/intercooler air-curtain cooling scoops!
      if (isTrackhawk) {
        const ductVert = smoothstep(0.11, 0.17, vv) * (1 - smoothstep(0.36, 0.42, vv));
        const ductSide = smoothstep(0.54, 0.59, absT) * (1 - smoothstep(0.73, 0.78, absT));
        recess += 0.088 * ductVert * ductSide;
      }

      // Subtle architectural bumper shelf & upper lip tuck
      const bumperRidge = 0.015 * Math.exp(-Math.pow((vv - 0.46) / 0.06, 2)) * (1 - smoothstep(0.68, 0.88, absT));
      const topLipTuck =
        -0.012 * Math.pow(smoothstep(0.84, 1.0, v), 1.7) * (1 - smoothstep(0.71, 0.76, absT));

      return [pt.x, pt.y, pt.z + bumperRidge - recess + topLipTuck];
    },
    { flipWinding: false, uvScale: [3.2, 0.9] },
  );
  stampCherokeeOuterCornerNormals(
    lowerBumperGeo,
    76,
    24,
    (u, v) => {
      const t = u * 2 - 1;
      const { vBot } = evalCherokeeUpperAperture(Math.abs(t));
      return { t, vv: v * vBot };
    },
    true,
    0.752,
  );
  snapHorseshoeEdgeNormals(lowerBumperGeo, Z_FRONT_WRAP, evalCherokeeBodySidePoint, cherokeeYToBodyV, 0.085);
  const lowerBumper = new THREE.Mesh(lowerBumperGeo, paint);
  lowerBumper.castShadow = true;
  lowerBumper.receiveShadow = true;
  group.add(lowerBumper);

  // 3. Sculpted Outer Front Cheeks flanking the slim WL headlamps (|t| ∈ [0.742, 1.0])
  for (const side of [-1, 1] as const) {
    const cheekGeo = buildLoftedPatch(
      20,
      14,
      (u, v) => {
        const absT = lampOuterT + (1.0 - lampOuterT) * u;
        const t = side * absT;
        const { vBot, vTop } = evalCherokeeUpperAperture(absT);
        const vv = vBot + v * (vTop - vBot);
        const pt = evalCherokeeFrontHorseshoe(t, vv, Z_FRONT_WRAP);
        const edgeRoll = -0.011 * Math.pow(1 - smoothstep(0.0, 0.16, u), 1.8);
        return [pt.x, pt.y, pt.z + edgeRoll];
      },
      { flipWinding: side === -1, uvScale: [0.9, 0.5] },
    );
    stampCherokeeOuterCornerNormals(
      cheekGeo,
      20,
      14,
      (u, v) => {
        const absT = lampOuterT + (1.0 - lampOuterT) * u;
        const { vBot, vTop } = evalCherokeeUpperAperture(absT);
        return { t: side * absT, vv: vBot + v * (vTop - vBot) };
      },
      true,
      0.752,
    );
    snapHorseshoeEdgeNormals(cheekGeo, Z_FRONT_WRAP, evalCherokeeBodySidePoint, cherokeeYToBodyV, 0.085);
    const cheek = new THREE.Mesh(cheekGeo, paint);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    group.add(cheek);
  }

  // 4. Airtight Recessed Cavity + WORLD-FAMOUS 7-SLOT CHROME-RINGED GRAND CHEROKEE GRILLE!
  const grilleRecess = 0.086;
  const upperBackGeo = buildLoftedPatch(
    46,
    4,
    (u, v) => {
      const t = (u * 2 - 1) * (lampOuterT + 0.008);
      const { vBot, vTop } = evalCherokeeUpperAperture(Math.abs(t));
      const vv = vBot + v * (vTop - vBot);
      const pt = evalCherokeeFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      const a = Math.abs(t);
      const insetX = (t < 0 ? -1 : 1) * grilleRecess * 0.42 * Math.pow(a, 2.2);
      const insetZ = grilleRecess * (1 - 0.30 * Math.pow(a, 2.0));
      return [pt.x - insetX, pt.y, pt.z - insetZ];
    },
    { flipWinding: false },
  );
  group.add(new THREE.Mesh(upperBackGeo, mats.glossBlackPanel));

  // Top, Bottom, and Outer Body-Color Recess Walls sealing the upper opening watertight
  for (const [isTop, flip] of [[true, false], [false, true]] as const) {
    const wallGeo = buildLoftedPatch(
      44,
      2,
      (u, v) => {
        const t = (u * 2 - 1) * (lampOuterT + 0.002);
        const a = Math.abs(t);
        const ap = evalCherokeeUpperAperture(a);
        const vv = isTop ? ap.vTop : ap.vBot;
        const pt = evalCherokeeFrontHorseshoe(t, vv, Z_FRONT_WRAP);
        const insetX = (t < 0 ? -1 : 1) * (0.004 + v * (grilleRecess * 0.40)) * Math.pow(a, 2.2);
        const insetZ = (0.008 + v * (grilleRecess - 0.008)) * (1 - 0.30 * Math.pow(a, 2.0));
        return [pt.x - insetX, pt.y, pt.z - insetZ];
      },
      { flipWinding: flip },
    );
    group.add(new THREE.Mesh(wallGeo, paint));
  }
  for (const side of [-1, 1] as const) {
    const sideWallGeo = buildLoftedPatch(
      2,
      10,
      (u, v) => {
        const ap = evalCherokeeUpperAperture(lampOuterT);
        const vv = ap.vBot + v * (ap.vTop - ap.vBot);
        const pt = evalCherokeeFrontHorseshoe(side * lampOuterT, vv, Z_FRONT_WRAP);
        const insetX = side * (0.004 + u * (grilleRecess * 0.40)) * Math.pow(lampOuterT, 2.2);
        const insetZ = (0.008 + u * (grilleRecess - 0.008)) * (1 - 0.30 * Math.pow(lampOuterT, 2.0));
        return [pt.x - insetX, pt.y, pt.z - insetZ];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(sideWallGeo, paint));
  }

  // Gloss-black 7-slot grille surround bezel plate (|t| <= 0.46)
  const grilleBezelGeo = buildLoftedPatch(
    36,
    6,
    (u, v) => {
      const t = (u * 2 - 1) * 0.46;
      const { vBot, vTop } = evalCherokeeUpperAperture(Math.abs(t));
      const vv = vBot + v * (vTop - vBot);
      const pt = evalCherokeeFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      return [pt.x, pt.y, pt.z - 0.026];
    },
    { flipWinding: false },
  );
  group.add(new THREE.Mesh(grilleBezelGeo, mats.glossBlackPanel));

  // Build EXACTLY 7 ICONIC VERTICAL CHROME-RINGED GRAND CHEROKEE GRILLE SLOTS!
  const numSlots = 7;
  const grilleSpanT = 0.86; // spans t ∈ [-0.43, +0.43]
  const slotPitch = grilleSpanT / numSlots;
  const slotHalfW = slotPitch * 0.37;

  for (let s = 0; s < numSlots; s++) {
    const tCenter = -grilleSpanT * 0.5 + (s + 0.5) * slotPitch;
    const t0 = tCenter - slotHalfW;
    const t1 = tCenter + slotHalfW;

    // Dark honeycomb mesh inside each of the 7 individual vertical slots!
    const slotMeshGeo = buildLoftedPatch(
      6,
      8,
      (u, v) => {
        const t = t0 + (t1 - t0) * u;
        const { vBot, vTop } = evalCherokeeUpperAperture(Math.abs(t));
        const vv = (vBot + 0.028) + v * (vTop - vBot - 0.056);
        const pt = evalCherokeeFrontHorseshoe(t, vv, Z_FRONT_WRAP);
        return [pt.x, pt.y, pt.z - 0.021];
      },
      { flipWinding: false, uvScale: [0.45, 0.85] },
    );
    const slotMesh = new THREE.Mesh(slotMeshGeo, mats.honeycombGrille);
    slotMesh.name = `Cherokee_7Slot_Mesh_${s + 1}`;
    group.add(slotMesh);

    // Gleaming 3D Brushed-Chrome Perimeter Ring framing each individual vertical slot!
    const ringPts: THREE.Vector3[] = [];
    const pushSlotPt = (tVal: number, fracV: number) => {
      const { vBot, vTop } = evalCherokeeUpperAperture(Math.abs(tVal));
      const vv = (vBot + 0.024) + fracV * (vTop - vBot - 0.048);
      const p = evalCherokeeFrontHorseshoe(tVal, vv, Z_FRONT_WRAP);
      ringPts.push(new THREE.Vector3(p.x, p.y, p.z - 0.015));
    };
    pushSlotPt(t0 + 0.006, 0.0);
    pushSlotPt(t1 - 0.006, 0.0);
    pushSlotPt(t1, 0.14);
    pushSlotPt(t1, 0.50);
    pushSlotPt(t1, 0.86);
    pushSlotPt(t1 - 0.006, 1.0);
    pushSlotPt(t0 + 0.006, 1.0);
    pushSlotPt(t0, 0.86);
    pushSlotPt(t0, 0.50);
    pushSlotPt(t0, 0.14);
    const chromeSlotRing = new THREE.Mesh(
      buildTrimTube(ringPts, 0.0075, 36, 8, true),
      isTrackhawk ? mats.glossBlackPanel : mats.chromeTrim,
    );
    chromeSlotRing.name = `Cherokee_7Slot_Ring_${s + 1}`;
    group.add(chromeSlotRing);
  }

  // 5. SEPARATE PART: SLIM MODERN WL GRAND CHEROKEE LED HEADLAMPS + FLUSH CLEAR LENS + LOWER LED FOG PODS!
  for (const side of [-1, 1] as const) {
    const lampGroup = new THREE.Group();
    lampGroup.name = `Cherokee_LED_Headlamp_${side === 1 ? 'L' : 'R'}`;

    const pInner = evalCherokeeFrontHorseshoe(side * 0.48, 0.69, Z_FRONT_WRAP);
    const pOuter = evalCherokeeFrontHorseshoe(side * 0.72, 0.69, Z_FRONT_WRAP);
    const outwardYaw = Math.abs(Math.atan2(pInner.z - pOuter.z, Math.abs(pOuter.x - pInner.x)));

    // Deep gloss-black recessed headlamp housing backing
    const bucketGeo = buildLoftedPatch(
      18,
      6,
      (u, v) => {
        const aT = 0.464 + u * (lampOuterT - 0.464);
        const { vBot, vTop } = evalCherokeeUpperAperture(aT);
        const vv = (vBot + 0.004) + v * (vTop - vBot - 0.008);
        const p = evalCherokeeFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        const insetX = side * 0.028 * Math.pow(aT, 2.2);
        const insetZ = 0.070 * (1 - 0.28 * Math.pow(aT, 2.0));
        return [p.x - insetX, p.y, p.z - insetZ];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(bucketGeo, mats.glossBlackPanel));

    // Twin sleek rectangular chrome-beveled optical LED projector pods (angled cleanly outward!)
    for (const [pIdx, aTProj] of [
      [0, 0.538],
      [1, 0.638],
    ] as const) {
      const apP = evalCherokeeUpperAperture(aTProj);
      const pPos = evalCherokeeFrontHorseshoe(side * aTProj, (apP.vBot + apP.vTop) * 0.47, Z_FRONT_WRAP);
      const pod = new THREE.Group();
      pod.name = `Cherokee_Projector_${side === 1 ? 'L' : 'R'}_${pIdx + 1}`;
      pod.position.set(pPos.x - side * 0.008, pPos.y, pPos.z - 0.036);
      pod.rotation.y = side * outwardYaw * 0.68;

      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.044, 0.022), mats.chromeTrim);
      pod.add(bezel);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.032, 0.025), mats.headlightLens);
      lens.position.z = 0.003;
      pod.add(lens);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.018, 0.027), mats.headlightLed);
      core.position.z = 0.005;
      pod.add(core);

      lampGroup.add(pod);
    }

    // Iconic WL Grand Cherokee Signature Continuous Upper & Outer White LED DRL Light-Blade Brow!
    const drlPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const f = i / 14;
      const aT = 0.474 + f * (0.720 - 0.474);
      const ap = evalCherokeeUpperAperture(aT);
      const vv = ap.vTop - 0.018 - 0.008 * f;
      const p = evalCherokeeFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
      drlPts.push(new THREE.Vector3(p.x - side * 0.008, p.y, p.z - 0.024));
    }
    // Crisp downward outer corner hook
    for (let i = 1; i <= 5; i++) {
      const f = i / 5;
      const aT = 0.722;
      const ap = evalCherokeeUpperAperture(aT);
      const vv = (ap.vTop - 0.026) - f * (ap.vTop - ap.vBot - 0.046);
      const p = evalCherokeeFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
      drlPts.push(new THREE.Vector3(p.x - side * 0.008, p.y, p.z - 0.024));
    }
    lampGroup.add(new THREE.Mesh(buildTrimTube(drlPts, 0.0085, 36, 8), mats.headlightLed));

    // Subtle thin amber side-corner marker inside outer edge of headlamp housing
    const ambGeo = buildLoftedPatch(
      3,
      5,
      (u, v) => {
        const aT = 0.708 + u * (0.732 - 0.708);
        const ap = evalCherokeeUpperAperture(aT);
        const vv = (ap.vBot + 0.015) + v * (ap.vTop - ap.vBot - 0.032);
        const p = evalCherokeeFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        return [p.x - side * 0.012, p.y, p.z - 0.036];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(ambGeo, mats.amberMarker));

    // FLUSH CURVED CRYSTAL-CLEAR POLYCARBONATE OUTER HEADLAMP LENS COVER!
    const clearLensGeo = buildLoftedPatch(
      18,
      8,
      (u, v) => {
        const aT = 0.464 + u * (lampOuterT - 0.004 - 0.464);
        const { vBot, vTop } = evalCherokeeUpperAperture(aT);
        const vv = (vBot + 0.004) + v * (vTop - vBot - 0.008);
        const p = evalCherokeeFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        return [p.x - side * 0.003, p.y, p.z - 0.011];
      },
      { flipWinding: side === -1 },
    );
    const clearLens = new THREE.Mesh(clearLensGeo, mats.clearHeadlampGlass);
    clearLens.renderOrder = 3;
    lampGroup.add(clearLens);

    // Thin precision gloss-black outer lens gasket
    const gasketPts: THREE.Vector3[] = [];
    const pushGasket = (aT: number, fV: number) => {
      const { vBot, vTop } = evalCherokeeUpperAperture(aT);
      const vv = (vBot + 0.004) + fV * (vTop - vBot - 0.008);
      const p = evalCherokeeFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
      gasketPts.push(new THREE.Vector3(p.x - side * 0.003, p.y, p.z - 0.012));
    };
    for (let i = 0; i <= 6; i++) pushGasket(0.464 + (lampOuterT - 0.468) * (i / 6), 0);
    pushGasket(lampOuterT - 0.004, 0.5);
    for (let i = 0; i <= 6; i++) pushGasket(lampOuterT - 0.004 - (lampOuterT - 0.468) * (i / 6), 1);
    pushGasket(0.464, 0.5);
    lampGroup.add(new THREE.Mesh(buildTrimTube(gasketPts, 0.005, 38, 6, true), mats.glossBlackPanel));

    // Lower Bumper Corner: Summit slim LED fog pod vs Trackhawk SRT recessed black honeycomb brake cooling intake!
    const fogT0 = 0.545;
    const fogT1 = 0.710;
    const fogV0 = 0.228;
    const fogV1 = 0.290;
    if (isTrackhawk) {
      // Deep SRT brake-duct honeycomb intake + crisp sculpted gloss-black aero bezel surround!
      const ductMeshGeo = buildLoftedPatch(
        10,
        6,
        (u, v) => {
          const aT = 0.56 + 0.19 * u;
          const vv = 0.13 + 0.25 * v;
          const p = evalCherokeeFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
          return [p.x, p.y, p.z - 0.056];
        },
        { flipWinding: side === -1, uvScale: [0.9, 0.8] },
      );
      group.add(new THREE.Mesh(ductMeshGeo, mats.honeycombGrille));

      const ductFramePts: THREE.Vector3[] = [];
      const pushDuctPt = (aT: number, vv: number) => {
        const p = evalCherokeeFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        ductFramePts.push(new THREE.Vector3(p.x, p.y, p.z - 0.016));
      };
      pushDuctPt(0.555, 0.125);
      pushDuctPt(0.755, 0.125);
      pushDuctPt(0.755, 0.385);
      pushDuctPt(0.555, 0.385);
      group.add(new THREE.Mesh(buildTrimTube(ductFramePts, 0.011, 28, 6, true), mats.glossBlackPanel));
    } else {
      const fogHousingGeo = buildLoftedPatch(
        10,
        5,
        (u, v) => {
          const aT = fogT0 + (fogT1 - fogT0) * u;
          const vv = fogV0 + (fogV1 - fogV0) * v;
          const p = evalCherokeeFrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
          return [p.x, p.y, p.z + 0.005];
        },
        { flipWinding: side === -1 },
      );
      lampGroup.add(new THREE.Mesh(fogHousingGeo, mats.glossBlackPanel));

      const fogBarPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 8; i++) {
        const aT = (fogT0 + 0.018) + (fogT1 - fogT0 - 0.036) * (i / 8);
        const p = evalCherokeeFrontHorseshoe(side * aT, (fogV0 + fogV1) * 0.5, Z_FRONT_WRAP);
        fogBarPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.009));
      }
      lampGroup.add(new THREE.Mesh(buildTrimTube(fogBarPts, 0.008, 16, 6), mats.headlightLed));

      const fogChromePts: THREE.Vector3[] = [];
      for (let i = 0; i <= 8; i++) {
        const aT = fogT0 + (fogT1 - fogT0) * (i / 8);
        const p = evalCherokeeFrontHorseshoe(side * aT, fogV1 + 0.004, Z_FRONT_WRAP);
        fogChromePts.push(new THREE.Vector3(p.x, p.y, p.z + 0.007));
      }
      lampGroup.add(new THREE.Mesh(buildTrimTube(fogChromePts, 0.005, 16, 6), mats.chromeTrim));
    }

    headlightsGroup.add(lampGroup);

    // Night headlight beams & halos
    const apBeam = evalCherokeeUpperAperture(0.585);
    const beamPos = evalCherokeeFrontHorseshoe(side * 0.585, (apBeam.vBot + apBeam.vTop) * 0.5, Z_FRONT_WRAP);
    beamAnchors.push({
      position: [beamPos.x, beamPos.y, beamPos.z + 0.02],
      target: [beamPos.x * 1.08, 0.02, beamPos.z + 7.2],
    });
    haloPositions.push([beamPos.x, beamPos.y, beamPos.z - 0.006]);
    if (!isTrackhawk) {
      const fogCenter = evalCherokeeFrontHorseshoe(side * 0.625, (fogV0 + fogV1) * 0.5, Z_FRONT_WRAP);
      haloPositions.push([fogCenter.x, fogCenter.y, fogCenter.z + 0.014]);
    }
  }

  // 6. Wide Lower Radiator / Intercooler Grille + Front Splitter / Silver Skid Plate!
  const lowerMouthBackGeo = buildLoftedPatch(
    28,
    6,
    (u, v) => {
      const vv = (isTrackhawk ? 0.09 : 0.11) + v * (isTrackhawk ? 0.33 : 0.26);
      const t = (u * 2 - 1) * (isTrackhawk ? 0.50 : 0.48);
      const p = evalCherokeeFrontHorseshoe(t, vv, Z_FRONT_WRAP);
      return [p.x, p.y, p.z - (isTrackhawk ? 0.082 : 0.068)];
    },
    { flipWinding: false, uvScale: [3.4, 0.9] },
  );
  group.add(new THREE.Mesh(lowerMouthBackGeo, mats.honeycombGrille));

  if (!isTrackhawk) {
    // Brushed-chrome luxury Summit lower bumper horizontal cross-bar
    const crossBarPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = ((i / 24) * 2 - 1) * 0.48;
      const p = evalCherokeeFrontHorseshoe(t, 0.25, Z_FRONT_WRAP);
      crossBarPts.push(new THREE.Vector3(p.x, p.y, p.z - 0.032));
    }
    group.add(new THREE.Mesh(buildTrimTube(crossBarPts, 0.009, 32, 6), mats.chromeTrim));
  }

  // Lower front valence / Trackhawk aggressive gloss-black aero chin splitter!
  const chinPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * 2 - 1;
    const p = evalCherokeeFrontHorseshoe(t, 0.022, Z_FRONT_WRAP);
    const lipOut = (isTrackhawk ? 0.034 : 0.016) * (1 - Math.abs(t) * 0.45);
    chinPts.push(new THREE.Vector3(p.x * (isTrackhawk ? 1.010 : 1.002), p.y - 0.008, p.z + lipOut));
  }
  group.add(
    new THREE.Mesh(
      buildTrimTube(chinPts, isTrackhawk ? 0.022 : 0.018, 48, 8),
      isTrackhawk ? mats.glossBlackPanel : mats.satinBlackTrim,
    ),
  );

  if (!isTrackhawk) {
    const skidGeo = buildLoftedPatch(
      22,
      4,
      (u, v) => {
        const t = (u * 2 - 1) * 0.42;
        const vv = 0.012 + v * 0.072;
        const p = evalCherokeeFrontHorseshoe(t, vv, Z_FRONT_WRAP);
        return [p.x, p.y - 0.006 * (1 - v), p.z + 0.012];
      },
      { flipWinding: false },
    );
    group.add(new THREE.Mesh(skidGeo, mats.chromeTrim));
  }

  // Front Amber Side Markers
  for (const side of [-1, 1] as const) {
    const p = evalCherokeeFrontHorseshoe(side * 0.92, 0.34, Z_FRONT_WRAP);
    const marker = new THREE.Group();
    marker.name = `Cherokee_Front_Amber_Marker_${side === 1 ? 'L' : 'R'}`;
    marker.position.set(p.x + side * 0.005, p.y, p.z);
    marker.rotation.y = side * -0.08;
    marker.add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, 0.098), mats.satinBlackTrim));
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.084), mats.amberMarker);
    lens.position.x = side * 0.002;
    marker.add(lens);
    headlightsGroup.add(marker);
  }

  return { fasciaGroup: group, headlightsGroup, beamAnchors, haloPositions };
}

/**
 * Builds the Commanding Grand Cherokee Summit SUV Greenhouse, Two-Tone Floating Gloss-Black Roof,
 * Brushed-Chrome Roof Rails, Sweeping Chrome D-Pillar DLO Molding, 3rd Quarter Glass, Rear Liftgate Glass,
 * Lower Rocker Cladding, and 5.7L HEMI / Hurricane Engine Bay!
 */
function buildCherokeeGreenhouse(mats: CarMaterials, isTrackhawk: boolean): THREE.Group {
  const group = new THREE.Group();
  group.name = isTrackhawk ? 'Trackhawk_SUV_Greenhouse' : 'Cherokee_SUV_Greenhouse';

  const paint = isTrackhawk ? mats.trackhawkBodyPaint : mats.cherokeeBodyPaint;
  const accentTrim = isTrackhawk ? mats.glossBlackPanel : mats.chromeTrim;
  const zWsTop = 0.14;
  const zWsBase = 0.92;
  const zRoofBack = -2.06;

  // 1. Two-Tone Floating Gloss-Black Luxury SUV Roof Panel
  const roofGeo = buildLoftedPatch(
    34,
    24,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const z = zRoofBack + (zWsTop - zRoofBack) * v;
      const hw = evalCherokeeRoofHalfWidth(z);
      const x = sU * hw;
      const yCenter = evalCherokeeRoofCenterY(z);
      const y = yCenter - 0.028 * absU * absU;
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [2.2, 2.8] },
  );
  const roofMesh = new THREE.Mesh(roofGeo, mats.glossBlackPanel);
  roofMesh.name = 'Cherokee_Floating_Black_Roof';
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // Subtle panoramic sunroof glass accent panel flush in center roof
  const panoGeo = buildLoftedPatch(
    18,
    14,
    (u, v) => {
      const sU = u * 2 - 1;
      const z = -1.36 + (0.04 - -1.36) * v;
      const hw = evalCherokeeRoofHalfWidth(z) * 0.72;
      const x = sU * hw;
      const y = evalCherokeeRoofCenterY(z) - 0.028 * (sU * 0.72) * (sU * 0.72) + 0.004;
      return [x, y, z];
    },
    { flipWinding: true },
  );
  group.add(new THREE.Mesh(panoGeo, mats.tintedGlass));

  // Brushed-Chrome Luxury Roof Rails on Summit (clean aero roof-rail delete on Trackhawk SRT!)
  if (!isTrackhawk) {
    for (const side of [-1, 1] as const) {
      const railPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 18; i++) {
        const f = i / 18;
        const z = -1.86 + (0.02 - -1.86) * f;
        const hw = evalCherokeeRoofHalfWidth(z) - 0.055;
        const yBase = evalCherokeeRoofCenterY(z) - 0.022;
        const archLift = 0.028 * Math.sin(clamp01(f * 0.92 + 0.04) * Math.PI);
        railPts.push(new THREE.Vector3(side * hw, yBase + 0.012 + archLift, z));
      }
      group.add(new THREE.Mesh(buildTrimTube(railPts, 0.014, 32, 8), mats.chromeTrim));

      for (const fz of [-1.72, -0.92, -0.10]) {
        const hw = evalCherokeeRoofHalfWidth(fz) - 0.055;
        const yBase = evalCherokeeRoofCenterY(fz) - 0.016;
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.072), mats.glossBlackPanel);
        foot.position.set(side * hw, yBase + 0.004, fz);
        group.add(foot);
      }
    }
  }

  // Gloss-Black Shark-Fin Antenna on Rear Roof
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(-0.14, 0);
  finShape.quadraticCurveTo(-0.12, 0.055, -0.02, 0.058);
  finShape.lineTo(0, 0.042);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 2 });
  finGeo.rotateY(Math.PI * 0.5);
  finGeo.translate(-0.012, 0, 0);
  const fin = new THREE.Mesh(finGeo, mats.glossBlackPanel);
  fin.position.set(0, evalCherokeeRoofCenterY(-1.74) - 0.004, -1.72);
  group.add(fin);

  // 2. Curved Tinted SUV Windshield + Gloss-Black A-Pillars
  const wsGeo = buildLoftedPatch(
    26,
    18,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const z = zWsTop + (zWsBase - zWsTop) * v;
      const hw = evalCherokeeRoofHalfWidth(z) - 0.016;
      const x = sU * hw;
      const y = evalCherokeeRoofCenterY(z) - 0.004 - 0.028 * absU * absU;
      const zCurve = z - 0.042 * absU * absU;
      return [x, y, zCurve];
    },
    { flipWinding: true },
  );
  const wsMesh = new THREE.Mesh(wsGeo, mats.tintedGlass);
  wsMesh.renderOrder = 2;
  group.add(wsMesh);

  // Gloss-black A-pillars seamlessly continuing the floating black roof down to the hood cowl!
  for (const side of [-1, 1] as const) {
    const aPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const f = i / 14;
      const z = zWsBase + (zWsTop - zWsBase) * f;
      const hw = evalCherokeeRoofHalfWidth(z) + 0.004;
      const y = evalCherokeeRoofCenterY(z) - 0.026;
      aPts.push(new THREE.Vector3(side * hw, y, z - 0.036));
    }
    group.add(new THREE.Mesh(buildTrimTube(aPts, 0.026, 24, 10), mats.glossBlackPanel));
  }

  // Satin-black cowl wiper deck
  const cowlDeck = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.036, 0.14), mats.satinBlackTrim);
  cowlDeck.position.set(0, 1.084, 0.90);
  group.add(cowlDeck);

  // 3. Signature WL Grand Cherokee Rear Quarter Side Glass + Blackout D-Pillar + Sweeping Chrome DLO Arch!
  for (const side of [-1, 1] as const) {
    // 3rd-row rear quarter window glass (z ∈ [-1.96, -0.92])
    const qGlassGeo = buildLoftedPatch(
      18,
      10,
      (u, v) => {
        const zBottom = -1.96 + (-0.92 - -1.96) * u;
        const zTop = -1.86 + (-0.92 - -1.86) * u;
        const z = zBottom + (zTop - zBottom) * v;
        const gp = evalCherokeeGreenhouseSidePoint(z, 0.02 + v * 0.96);
        return [side * (gp.x - 0.008), gp.y, z];
      },
      { flipWinding: side === 1 },
    );
    const qGlass = new THREE.Mesh(qGlassGeo, mats.tintedGlass);
    qGlass.renderOrder = 2;
    group.add(qGlass);

    // Gloss-black floating D-pillar rear corner wrap (extends cleanly to beltline & rear glass with ZERO corner gap!)
    const dPillarGeo = buildLoftedPatch(
      12,
      14,
      (u, v) => {
        const zSide = -1.96 + 0.10 * v;
        const gp = evalCherokeeGreenhouseSidePoint(zSide, v);
        const rearEdgeBot = evalCherokeeRearHorseshoe(side * 0.72, 0.99, Z_REAR_WRAP);
        const zRearTop = zRoofBack - 0.02;
        const xRearTop = side * (evalCherokeeRoofHalfWidth(zRoofBack) - 0.016);
        const yRearTop = evalCherokeeRoofCenterY(zRoofBack) - 0.024;
        const xRear = rearEdgeBot.x + (xRearTop - rearEdgeBot.x) * v;
        const yRear = (rearEdgeBot.y - 0.008) + (yRearTop - (rearEdgeBot.y - 0.008)) * v;
        const zRear = rearEdgeBot.z + (zRearTop - rearEdgeBot.z) * v;

        const x = side * gp.x + (xRear - side * gp.x) * u;
        const y = gp.y + (yRear - gp.y) * u;
        const z = zSide + (zRear - zSide) * u;
        return [x, y, z];
      },
      { flipWinding: side === -1 },
    );
    group.add(new THREE.Mesh(dPillarGeo, mats.glossBlackPanel));

    // Sweeping Upper DLO Trim Arch (Chrome on Summit, Gloss-Black Blackout on Trackhawk!)
    const dloPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const f = i / 10;
      const z = -0.92 + (-1.88 - -0.92) * f;
      const gp = evalCherokeeGreenhouseSidePoint(z, 0.98);
      dloPts.push(new THREE.Vector3(side * (gp.x + 0.005), gp.y, z));
    }
    for (let i = 1; i <= 10; i++) {
      const f = i / 10;
      const z = -1.88 + (-2.04 - -1.88) * f;
      const gp = evalCherokeeGreenhouseSidePoint(z, 0.98 * (1 - f) + 0.03 * f);
      dloPts.push(new THREE.Vector3(side * (gp.x + 0.006), gp.y, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(dloPts, 0.012, 32, 8), accentTrim));

    // Lower window beltline continuing across rear quarter glass
    const qBeltPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const z = -0.92 + (-2.02 - -0.92) * (i / 10);
      const bp = evalCherokeeBodySidePoint(z, 1.0);
      qBeltPts.push(new THREE.Vector3(side * (bp.x + 0.004), bp.y + 0.005, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(qBeltPts, 0.010, 18, 8), accentTrim));

    // Lower rocker sill trim (satin-black SUV sill on Summit; gloss-black aero rocker rail on Trackhawk)
    const sillGeo = buildLoftedPatch(
      22,
      8,
      (u, v) => {
        const z = -0.96 + (0.94 - -0.96) * u;
        const p = evalCherokeeBodySidePoint(z, v * 0.09);
        return [side * p.x, p.y, z];
      },
      { flipWinding: side === 1, uvScale: [2.2, 0.25] },
    );
    applyAnalyticSideNormals(sillGeo, evalCherokeeBodySidePoint, cherokeeYToBodyV, side);
    group.add(new THREE.Mesh(sillGeo, isTrackhawk ? mats.glossBlackPanel : mats.satinBlackTrim));

    const rockerRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 0.032, 1.88),
      isTrackhawk ? mats.glossBlackPanel : mats.satinBlackTrim,
    );
    rockerRail.position.set(side * 0.875, CHEROKEE_SPECS.rockerY + 0.010, -0.02);
    group.add(rockerRail);

    // Interior door jamb posts & sill step (seals cabin cleanly when doors open)
    const jambStep = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 1.86), mats.interiorDark);
    jambStep.position.set(side * 0.75, 0.28, -0.02);
    group.add(jambStep);

    // Front hinge pillar stops cleanly below cowl beltline; B & C pillars stay tucked inside greenhouse!
    const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.76, 0.060), mats.interiorDark);
    frontPost.position.set(side * 0.74, 0.66, CHEROKEE_SPECS.doorFrontZStart + 0.005);
    group.add(frontPost);

    for (const pZ of [CHEROKEE_SPECS.doorSplitZ, CHEROKEE_SPECS.doorRearZEnd - 0.005]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.056, 1.30, 0.060), mats.interiorDark);
      post.position.set(side * 0.71, 0.94, pZ);
      group.add(post);
    }
  }

  // 4. Raked Rear Liftgate Window Glass + Rear Wiper + SOLID CLOSED-3D INTEGRATED ROOF SPOILER + SIDE AERO SPATS!
  const rearGlassGeo = buildLoftedPatch(
    26,
    14,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const botPt = evalCherokeeRearHorseshoe(sU * 0.74, 1.0, Z_REAR_WRAP);
      const topHw = evalCherokeeRoofHalfWidth(zRoofBack) - 0.018;
      const topX = sU * topHw;
      const topY = evalCherokeeRoofCenterY(zRoofBack) - 0.028 * absU * absU;
      const topZ = zRoofBack - 0.024 * (1 - absU * absU);

      const x = botPt.x + (topX - botPt.x) * v;
      const y = botPt.y + (topY - botPt.y) * v;
      const z = botPt.z + (topZ - botPt.z) * v;
      return [x, y, z];
    },
    { flipWinding: false },
  );
  const rearGlass = new THREE.Mesh(rearGlassGeo, mats.tintedGlass);
  rearGlass.renderOrder = 2;
  group.add(rearGlass);

  // Subtle rear liftgate wiper arm resting cleanly at base of rear glass
  const rearCenterBot = evalCherokeeRearHorseshoe(0, 1.0, Z_REAR_WRAP);
  const wiperArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.014, 0.018), mats.satinBlackTrim);
  wiperArm.position.set(0.14, rearCenterBot.y + 0.045, rearCenterBot.z - 0.016);
  wiperArm.rotation.z = 0.06;
  group.add(wiperArm);

  // SOLID AIRTIGHT 3D INTEGRATED ROOF EXTENSION SPOILER (tight OEM overhang, sealed left/right side end-caps,
  // vertical gloss-black side aero spats hugging the rear glass corners, and flush recessed CHMSL!)
  const spDepth = isTrackhawk ? 0.148 : 0.128;
  const evalSpoilerPt = (u: number, v: number, yFrac: number): [number, number, number] => {
    const sU = u * 2 - 1;
    const absU = Math.abs(sU);
    const hwFront = evalCherokeeRoofHalfWidth(zRoofBack) + 0.002;
    const hwBack = hwFront - 0.014;
    const hw = hwFront + (hwBack - hwFront) * v;
    const x = sU * hw;
    // Slight smooth rear crown matching roof edge without sticking out awkwardly!
    const z = zRoofBack - v * spDepth + 0.022 * absU * absU;
    const roofY = evalCherokeeRoofCenterY(zRoofBack) - 0.028 * absU * absU;
    const yTop = roofY - 0.014 * v * v;
    const yBot = roofY - 0.046 + 0.012 * v;
    return [x, yBot + (yTop - yBot) * yFrac, z];
  };

  // Top, underside, and rear trailing lip of the closed 3D roof spoiler
  const spTop = new THREE.Mesh(
    buildLoftedPatch(28, 8, (u, v) => evalSpoilerPt(u, v, 1.0), { flipWinding: false }),
    mats.glossBlackPanel,
  );
  spTop.castShadow = true;
  group.add(spTop);
  group.add(
    new THREE.Mesh(
      buildLoftedPatch(28, 6, (u, v) => evalSpoilerPt(u, v, 0.0), { flipWinding: true }),
      mats.glossBlackPanel,
    ),
  );
  group.add(
    new THREE.Mesh(
      buildLoftedPatch(28, 3, (u, v) => evalSpoilerPt(u, 1.0, v), { flipWinding: true }),
      mats.glossBlackPanel,
    ),
  );

  // SEALED SOLID LEFT & RIGHT SIDE END-CAPS + SLEEK VERTICAL SIDE AERO-SPAT FINS HUGGING THE REAR GLASS!
  for (const [uEdge, side] of [
    [0, -1],
    [1, 1],
  ] as const) {
    const endCap = buildLoftedPatch(
      6,
      3,
      (u, v) => evalSpoilerPt(uEdge, u, v),
      { flipWinding: side === -1 },
    );
    group.add(new THREE.Mesh(endCap, mats.glossBlackPanel));

    // Sleek vertical gloss-black OEM rear-glass side aero spat tying spoiler seamlessly into D-pillar!
    const spatGeo = buildLoftedPatch(
      4,
      8,
      (u, v) => {
        const rearEdgeBot = evalCherokeeRearHorseshoe(side * 0.72, 1.0, Z_REAR_WRAP);
        const topHw = evalCherokeeRoofHalfWidth(zRoofBack) - 0.004;
        const topY = evalCherokeeRoofCenterY(zRoofBack) - 0.032;
        const frac = 0.62 + v * 0.38; // upper 38% of rear liftgate glass corner
        const xGlass = rearEdgeBot.x + (side * topHw - rearEdgeBot.x) * frac;
        const yGlass = rearEdgeBot.y + (topY - rearEdgeBot.y) * frac;
        const zGlass = rearEdgeBot.z + (zRoofBack - 0.015 - rearEdgeBot.z) * frac;
        const finOut = (0.012 + (spDepth - 0.035) * Math.pow(v, 1.4)) * u;
        return [xGlass + side * 0.004 * (1 - u), yGlass, zGlass - finOut];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(spatGeo, mats.glossBlackPanel));
  }

  // Flush Recessed Dark-Housing CHMSL High-Mount Brake Light Strip cleanly centered inside trailing face!
  const chmslY = evalCherokeeRoofCenterY(zRoofBack) - 0.024;
  const chmslZ = zRoofBack - spDepth + 0.002;
  const chmslBezel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.018, 0.014), mats.satinBlackTrim);
  chmslBezel.position.set(0, chmslY, chmslZ);
  group.add(chmslBezel);
  const chmsl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.010, 0.008), mats.taillightLed);
  chmsl.position.set(0, chmslY, chmslZ - 0.005);
  group.add(chmsl);

  // 5. Interior Cabin Core + Engine Bay (Supercharged Red HEMI Plenum on Trackhawk!)
  const floorpan = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 4.18), mats.interiorDark);
  floorpan.position.set(0, 0.26, 0.0);
  group.add(floorpan);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.30, 0.50), mats.leatherCharcoal);
  dash.position.set(0, 0.94, 0.54);
  group.add(dash);

  for (const rowZ of [-0.06, -0.82]) {
    for (const side of [-1, 1] as const) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.66, 0.44), mats.leatherCharcoal);
      seat.position.set(side * 0.38, 0.74, rowZ);
      group.add(seat);
    }
  }

  const bayPan = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.12, 1.24), mats.interiorDark);
  bayPan.position.set(0, 0.58, 1.48);
  group.add(bayPan);

  const engineCover = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.76), mats.satinBlackTrim);
  engineCover.position.set(0, 0.76, 1.46);
  group.add(engineCover);

  const engineTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.028, 0.54),
    isTrackhawk ? mats.redBrakeCaliper : mats.chromeTrim,
  );
  engineTrim.position.set(0, 0.84, 1.46);
  group.add(engineTrim);

  for (const side of [-1, 1] as const) {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 1.16), paint);
    apron.position.set(side * 0.62, 0.74, 1.48);
    group.add(apron);
  }

  return group;
}

/**
 * Builds the Modern WL Grand Cherokee Summit Rear Liftgate, Bumper, & SEPARATE `Taillights_Assembly`:
 * - Buttery-smooth rear tailgate clearcoat (ZERO bumpy lamp pockets!)
 * - Airtight 3D-boxed SLIM HORIZONTAL WRAP-AROUND RUBY-CRIMSON LED TAILLIGHTS (ZERO z-fighting!)
 * - Full-width sleek gloss-black connecting tailgate trim applique with brushed-chrome accent bar
 * - Rugged satin-black lower diffuser + brushed-silver rear skid trim + DUAL FLUSH TRAPEZOIDAL CHROME EXHAUSTS!
 */
function buildCherokeeRear(mats: CarMaterials, isTrackhawk: boolean): {
  rearGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  glowAnchors: [number, number, number][];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = isTrackhawk ? 'Trackhawk_Rear_Fascia' : 'Cherokee_Rear_Fascia';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';
  const glowAnchors: [number, number, number][] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = isTrackhawk ? mats.trackhawkBodyPaint : mats.cherokeeBodyPaint;

  // 1. Upper Tailgate Sill below Rear Liftgate Glass (v ∈ [0.855, 1.0])
  const rearUpperGeo = buildLoftedPatch(
    60,
    8,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const vv = 0.855 + v * 0.145;
      const pt = evalCherokeeRearHorseshoe(t, vv, Z_REAR_WRAP);
      const crown = 0.012 * (1 - absT * absT) * v;
      return [pt.x, pt.y + crown, pt.z];
    },
    { flipWinding: true, uvScale: [3.2, 0.3] },
  );
  snapHorseshoeEdgeNormals(rearUpperGeo, Z_REAR_WRAP, evalCherokeeBodySidePoint, cherokeeYToBodyV, 0.085);
  group.add(new THREE.Mesh(rearUpperGeo, paint));

  // 2. Buttery-Smooth Grand Cherokee Rear Tailgate & Bumper (ZERO bumpy lamp recesses!)
  const evalValanceArchV = (absT: number): number => 0.225 * (1 - smoothstep(0.50, 0.72, absT));

  const rearBumperGeo = buildLoftedPatch(
    76,
    28,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const vLow = evalValanceArchV(absT);
      const vv = vLow + v * (0.860 - vLow);
      const pt = evalCherokeeRearHorseshoe(t, vv, Z_REAR_WRAP);

      // Clean sculpted WL Grand Cherokee center rear license-plate cove (v ∈ [0.38, 0.59])
      const plateRecess =
        0.036 *
        (1 - smoothstep(0.16, 0.25, absT)) *
        smoothstep(0.36, 0.43, vv) *
        (1 - smoothstep(0.54, 0.61, vv));

      return [pt.x, pt.y, pt.z + plateRecess];
    },
    { flipWinding: true, uvScale: [3.2, 1.0] },
  );
  snapHorseshoeEdgeNormals(rearBumperGeo, Z_REAR_WRAP, evalCherokeeBodySidePoint, cherokeeYToBodyV, 0.085);
  const rearBumper = new THREE.Mesh(rearBumperGeo, paint);
  rearBumper.castShadow = true;
  rearBumper.receiveShadow = true;
  group.add(rearBumper);

  // 3. SEPARATE PART: Airtight 3D-Boxed Slim Horizontal WL Grand Cherokee LED Taillights + Connecting Gloss-Black Bar!
  const tStripMin = 0.28;
  const tStripMax = 0.755;
  const vTailMin = 0.695;
  const vTailMax = 0.806;
  const zBack = -0.010; // 10mm strictly proud rearward of smooth tailgate -> ZERO z-fighting!
  const zSeat = 0.016;  // buried cleanly 16mm inside tailgate

  // Sleek full-width gloss-black WL Grand Cherokee connecting center trim applique (t ∈ [-0.29, +0.29])
  const centerBarGeo = buildLoftedPatch(
    24,
    6,
    (u, v) => {
      const t = (u * 2 - 1) * 0.29;
      const vv = (vTailMin + 0.018) + v * (vTailMax - vTailMin - 0.036);
      const p = evalCherokeeRearHorseshoe(t, vv, Z_REAR_WRAP);
      return [p.x, p.y, p.z + zBack + 0.002];
    },
    { flipWinding: true },
  );
  taillightsGroup.add(new THREE.Mesh(centerBarGeo, mats.glossBlackPanel));

  // Accent strip & center emblem bar (chrome on Summit; smoked gunmetal/blackout on Trackhawk!)
  const rearChromePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = ((i / 24) * 2 - 1) * 0.30;
    const p = evalCherokeeRearHorseshoe(t, vTailMin + 0.016, Z_REAR_WRAP);
    rearChromePts.push(new THREE.Vector3(p.x, p.y, p.z + zBack - 0.001));
  }
  taillightsGroup.add(
    new THREE.Mesh(
      buildTrimTube(rearChromePts, 0.0055, 32, 6),
      isTrackhawk ? mats.wheelRimLip : mats.chromeTrim,
    ),
  );

  const rearEmblemCenter = evalCherokeeRearHorseshoe(0, (vTailMin + vTailMax) * 0.5, Z_REAR_WRAP);
  for (const bx of [-0.072, -0.024, 0.024, 0.072]) {
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(0.030, 0.018, 0.008),
      isTrackhawk ? mats.wheelRimLip : mats.chromeTrim,
    );
    block.position.set(bx, rearEmblemCenter.y, rearEmblemCenter.z + zBack - 0.002);
    taillightsGroup.add(block);
  }

  for (const side of [-1, 1] as const) {
    const clusterGroup = new THREE.Group();
    clusterGroup.name = `Cherokee_LED_Taillight_${side === 1 ? 'L' : 'R'}`;

    // Airtight gloss-black taillight housing face (rearward -Z -> flipWinding: side === 1)
    const housingFace = buildLoftedPatch(
      20,
      6,
      (u, v) => {
        const aT = tStripMin + (tStripMax - tStripMin) * u;
        const vv = vTailMin + (vTailMax - vTailMin) * v;
        const p = evalCherokeeRearHorseshoe(side * aT, vv, Z_REAR_WRAP);
        return [p.x, p.y, p.z + zBack];
      },
      { flipWinding: side === 1 },
    );
    clusterGroup.add(new THREE.Mesh(housingFace, mats.glossBlackPanel));

    // Solid curved top, bottom, inner, & outer housing walls sealing cleanly into the green tailgate!
    for (const [vvEdge, flipWall] of [
      [vTailMin, side === -1],
      [vTailMax, side === 1],
    ] as const) {
      const hWall = buildLoftedPatch(
        20,
        2,
        (u, v) => {
          const aT = tStripMin + (tStripMax - tStripMin) * u;
          const p = evalCherokeeRearHorseshoe(side * aT, vvEdge, Z_REAR_WRAP);
          return [p.x, p.y, p.z + zSeat + (zBack - zSeat) * v];
        },
        { flipWinding: flipWall },
      );
      clusterGroup.add(new THREE.Mesh(hWall, mats.glossBlackPanel));
    }
    for (const [tEdge, flipWall] of [
      [tStripMin, side === 1],
      [tStripMax, side === -1],
    ] as const) {
      const vWall = buildLoftedPatch(
        2,
        6,
        (u, v) => {
          const vv = vTailMin + (vTailMax - vTailMin) * v;
          const p = evalCherokeeRearHorseshoe(side * tEdge, vv, Z_REAR_WRAP);
          return [p.x, p.y, p.z + zSeat + (zBack - zSeat) * u];
        },
        { flipWinding: flipWall },
      );
      clusterGroup.add(new THREE.Mesh(vWall, mats.glossBlackPanel));
    }

    // Crisp Ruby-Crimson Modern WL Grand Cherokee Upper & Lower Signature LED Light-Blade Strips!
    const upperBladeGeo = buildLoftedPatch(
      18,
      4,
      (u, v) => {
        const aT = (tStripMin + 0.015) + (tStripMax - tStripMin - 0.030) * u;
        const vv = (vTailMin + 0.044) + v * (vTailMax - vTailMin - 0.056);
        const p = evalCherokeeRearHorseshoe(side * aT, vv, Z_REAR_WRAP);
        const prism = -0.006 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
        return [p.x, p.y, p.z + zBack - 0.006 + prism];
      },
      { flipWinding: side === 1 },
    );
    clusterGroup.add(new THREE.Mesh(upperBladeGeo, mats.taillightLed));

    // Lower razor-sharp horizontal crimson LED signature accent bar
    const lowerBladeGeo = buildLoftedPatch(
      16,
      3,
      (u, v) => {
        const aT = (tStripMin + 0.030) + (tStripMax - tStripMin - 0.050) * u;
        const vv = (vTailMin + 0.012) + v * 0.022;
        const p = evalCherokeeRearHorseshoe(side * aT, vv, Z_REAR_WRAP);
        return [p.x, p.y, p.z + zBack - 0.005];
      },
      { flipWinding: side === 1 },
    );
    clusterGroup.add(new THREE.Mesh(lowerBladeGeo, mats.taillightLed));

    // Sleek crystal-clear white reverse-light accent inset on the inner lower segment
    const revGeo = buildLoftedPatch(
      8,
      2,
      (u, v) => {
        const aT = (tStripMin + 0.022) + 0.13 * u;
        const vv = (vTailMin + 0.036) + v * 0.014;
        const p = evalCherokeeRearHorseshoe(side * aT, vv, Z_REAR_WRAP);
        return [p.x, p.y, p.z + zBack - 0.006];
      },
      { flipWinding: side === 1 },
    );
    clusterGroup.add(new THREE.Mesh(revGeo, mats.chromeTrim));

    taillightsGroup.add(clusterGroup);

    // Night crimson glow & halo anchor per slim WL taillight cluster
    const pg = evalCherokeeRearHorseshoe(side * 0.52, (vTailMin + vTailMax) * 0.5, Z_REAR_WRAP);
    glowAnchors.push([pg.x, pg.y, pg.z - 0.14]);
    haloPositions.push([pg.x, pg.y, pg.z - 0.022]);
  }

  // 4. Lower Rear Diffuser & Exhaust:
  //    Summit -> Satin-black valance + silver skid bar + dual flush trapezoidal chrome tips
  //    Trackhawk SRT -> Gloss-black multi-fin aero diffuser + ICONIC QUAD 4" ROUND BLACK-CHROME SRT TIPS!
  const valanceGeo = buildLoftedPatch(
    36,
    8,
    (u, v) => {
      const t = (u * 2 - 1) * 0.68;
      const absT = Math.abs(t);
      const vTopVal = Math.max(0.016, evalValanceArchV(absT));
      const vv = 0.008 + v * Math.max(0.016, vTopVal - 0.008);
      const pt = evalCherokeeRearHorseshoe(t, vv, Z_REAR_WRAP);
      return [pt.x * 0.988, pt.y, pt.z + 0.016];
    },
    { flipWinding: true },
  );
  group.add(new THREE.Mesh(valanceGeo, isTrackhawk ? mats.glossBlackPanel : mats.satinBlackTrim));

  const valTrimPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const t = ((i / 32) * 2 - 1) * 0.695;
    const vv = Math.max(0.012, evalValanceArchV(Math.abs(t)));
    const pt = evalCherokeeRearHorseshoe(t, vv, Z_REAR_WRAP);
    valTrimPts.push(new THREE.Vector3(pt.x * 0.996, pt.y, pt.z + 0.005));
  }
  group.add(
    new THREE.Mesh(
      buildTrimTube(valTrimPts, 0.008, 42, 6),
      isTrackhawk ? mats.glossBlackPanel : mats.satinBlackTrim,
    ),
  );

  if (isTrackhawk) {
    // 4 aggressive vertical gloss-black SRT rear diffuser strake fins
    for (const fx of [-0.24, -0.08, 0.08, 0.24]) {
      const pf = evalCherokeeRearHorseshoe(fx, 0.085, Z_REAR_WRAP);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.115, 0.085), mats.glossBlackPanel);
      fin.position.set(pf.x, pf.y, pf.z + 0.022);
      group.add(fin);
    }

    // ICONIC QUAD 4-INCH ROUND BLACK-CHROME TRACKHAWK SRT EXHAUST TIPS (2 per side!)
    const tipOuterGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.12, 24, 1, true);
    tipOuterGeo.rotateX(Math.PI * 0.5);
    const tipInnerGeo = new THREE.CylinderGeometry(0.040, 0.040, 0.115, 22);
    tipInnerGeo.rotateX(Math.PI * 0.5);
    const tipLipGeo = new THREE.TorusGeometry(0.044, 0.0055, 10, 24);

    for (const side of [-1, 1] as const) {
      for (const [idx, aT] of [
        [0, 0.39],
        [1, 0.50],
      ] as const) {
        const tipGroup = new THREE.Group();
        tipGroup.name = `Trackhawk_Quad_Exhaust_${side === 1 ? 'L' : 'R'}_${idx + 1}`;
        const p = evalCherokeeRearHorseshoe(side * aT, 0.105, Z_REAR_WRAP);
        tipGroup.position.set(p.x, p.y + 0.010, p.z + 0.014);
        tipGroup.rotation.y = side * 0.05;

        const shell = new THREE.Mesh(tipOuterGeo, mats.wheelRimLip);
        tipGroup.add(shell);
        const bore = new THREE.Mesh(tipInnerGeo, mats.exhaustInner);
        bore.position.z = 0.004;
        tipGroup.add(bore);
        const lip = new THREE.Mesh(tipLipGeo, mats.exhaustChrome);
        lip.position.z = -0.058;
        tipGroup.add(lip);

        group.add(tipGroup);
      }
    }
  } else {
    const rearSkidPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = ((i / 20) * 2 - 1) * 0.34;
      const pt = evalCherokeeRearHorseshoe(t, 0.052, Z_REAR_WRAP);
      rearSkidPts.push(new THREE.Vector3(pt.x, pt.y, pt.z + 0.002));
    }
    group.add(new THREE.Mesh(buildTrimTube(rearSkidPts, 0.016, 26, 8), mats.chromeTrim));

    // Dual Flush Trapezoidal Brushed-Chrome Luxury Grand Cherokee Summit Exhaust Outlets!
    const exShape = new THREE.Shape();
    exShape.moveTo(-0.088, -0.032);
    exShape.lineTo(0.088, -0.032);
    exShape.lineTo(0.072, 0.032);
    exShape.lineTo(-0.072, 0.032);
    exShape.closePath();
    const exHole = new THREE.Path();
    exHole.moveTo(-0.072, -0.020);
    exHole.lineTo(0.072, -0.020);
    exHole.lineTo(0.058, 0.020);
    exHole.lineTo(-0.058, 0.020);
    exHole.closePath();
    exShape.holes.push(exHole);

    const exRimGeo = new THREE.ExtrudeGeometry(exShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 2,
    });
    const exBoreGeo = new THREE.PlaneGeometry(0.140, 0.044);

    for (const side of [-1, 1] as const) {
      const exGroup = new THREE.Group();
      exGroup.name = `Cherokee_Summit_Exhaust_${side === 1 ? 'L' : 'R'}`;
      const p = evalCherokeeRearHorseshoe(side * 0.45, 0.115, Z_REAR_WRAP);
      exGroup.position.set(p.x, p.y + 0.012, p.z + 0.006);
      exGroup.rotation.y = side * 0.06;

      const rim = new THREE.Mesh(exRimGeo, mats.exhaustChrome);
      rim.position.z = -0.018;
      exGroup.add(rim);

      const bore = new THREE.Mesh(exBoreGeo, mats.exhaustInner);
      bore.position.z = 0.004;
      bore.rotation.y = Math.PI;
      exGroup.add(bore);

      group.add(exGroup);
    }
  }

  // Rear Bumper Slim Ruby-Red Reflector Bars (above exhaust outlets)
  for (const side of [-1, 1] as const) {
    const refPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const aT = 0.36 + 0.22 * (i / 8);
      const p = evalCherokeeRearHorseshoe(side * aT, 0.275, Z_REAR_WRAP);
      refPts.push(new THREE.Vector3(p.x, p.y, p.z - 0.005));
    }
    taillightsGroup.add(new THREE.Mesh(buildTrimTube(refPts, 0.009, 16, 6), mats.redMarker));
  }

  // Rear Side Red Markers
  for (const side of [-1, 1] as const) {
    const p = evalCherokeeRearHorseshoe(side * 0.90, 0.34, Z_REAR_WRAP);
    const marker = new THREE.Group();
    marker.name = `Cherokee_Rear_Red_Marker_${side === 1 ? 'L' : 'R'}`;
    marker.position.set(p.x + side * 0.005, p.y, p.z);
    marker.rotation.y = side * 0.08;
    marker.add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, 0.098), mats.satinBlackTrim));
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.084), mats.redMarker);
    lens.position.x = side * 0.002;
    marker.add(lens);
    taillightsGroup.add(marker);
  }

  return { rearGroup: group, taillightsGroup, glowAnchors, haloPositions };
}

/**
 * Builds the complete 8-Part Grand Cherokee Summit Luxury 4x4 SUV Assembly:
 *   1. Car_Body_Main (floating black roof, chrome roof rails & D-pillar DLO arch, radial Class-A fenders
 *      with black Jeep wheel-arch cladding, 7-slot chrome grille, dual trapezoidal exhausts, 20" machined split-10 alloys)
 *   2. Hood_Engine_Roof (tall flat-crowned sculpted SUV hood with chrome nose accents)
 *   3. Headlights_Assembly (slim WL LED projector headlamps + white DRL brow + clear glass + lower LED fog pods)
 *   4. Taillights_Assembly (airtight 3D-boxed slim horizontal WL crimson LED taillights + gloss-black center bar)
 *   5-8. 4 separate hinged luxury SUV doors with chrome belt/DLO trim & lower chrome spears
 */
export function buildCherokeeVehicle(
  mats: CarMaterials,
  variant: CherokeeVariant = 'summit',
): BuiltVehicleAssembly {
  const isTrackhawk = variant === 'trackhawk';
  const yDrop = isTrackhawk ? -TRACKHAWK_STANCE_DROP : 0;

  const root = new THREE.Group();
  root.name = isTrackhawk ? 'Apex_GrandCherokee_Trackhawk_8Parts' : 'Apex_GrandCherokee_SUV_8Parts';

  const bodyMain = new THREE.Group();
  bodyMain.name = 'Car_Body_Main';

  const bodyShell = new THREE.Group();
  bodyShell.name = isTrackhawk ? 'Trackhawk_Body_Shell' : 'Cherokee_Body_Shell';
  bodyShell.position.y = yDrop;

  for (const side of [-1, 1] as const) {
    bodyShell.add(
      buildCherokeeFender(
        CHEROKEE_SPECS.doorFrontZStart + CHEROKEE_SPECS.doorGap * 0.5,
        Z_FRONT_WRAP,
        CHEROKEE_SPECS.frontAxleZ,
        CHEROKEE_SPECS.frontWheelRadius,
        CHEROKEE_SPECS.frontArchRadius,
        side,
        mats,
        `Cherokee_Front_Fender_${side === 1 ? 'Left' : 'Right'}`,
        isTrackhawk,
      ),
    );
  }

  for (const side of [-1, 1] as const) {
    bodyShell.add(
      buildCherokeeFender(
        Z_REAR_WRAP,
        CHEROKEE_SPECS.doorRearZEnd - CHEROKEE_SPECS.doorGap * 0.5,
        CHEROKEE_SPECS.rearAxleZ,
        CHEROKEE_SPECS.rearWheelRadius,
        CHEROKEE_SPECS.rearArchRadius,
        side,
        mats,
        `Cherokee_Rear_Quarter_${side === 1 ? 'Left' : 'Right'}`,
        isTrackhawk,
      ),
    );
  }

  const front = buildCherokeeFront(mats, isTrackhawk);
  bodyShell.add(front.fasciaGroup);
  bodyShell.add(buildCherokeeGreenhouse(mats, isTrackhawk));

  const rear = buildCherokeeRear(mats, isTrackhawk);
  bodyShell.add(rear.rearGroup);
  bodyMain.add(bodyShell);

  // Wheels stay flush on ground plane y = 0!
  // Summit -> 20" machined split-10 alloys; Trackhawk -> 20" satin-black forged split-5 + YELLOW 6-piston Brembos!
  bodyMain.add(
    buildAllWheels(
      mats,
      isTrackhawk ? TRACKHAWK_WHEEL_SPECS : CHEROKEE_WHEEL_SPECS,
      isTrackhawk ? mats.yellowBrakeCaliper : mats.brakeCaliper,
      isTrackhawk ? 'splitFive' : 'machinedTen',
    ),
  );

  const hoodAssembly = buildCherokeeHood(mats, isTrackhawk);
  const hoodHinge: [number, number, number] = [
    CHEROKEE_HOOD_HINGE[0],
    CHEROKEE_HOOD_HINGE[1] + yDrop,
    CHEROKEE_HOOD_HINGE[2],
  ];
  hoodAssembly.position.set(...hoodHinge);

  const wrapWithYDrop = (assembly: THREE.Group, drop: number): THREE.Group => {
    if (drop === 0) return assembly;
    const wrapper = new THREE.Group();
    wrapper.name = assembly.name;
    assembly.name = `${assembly.name}_Offset`;
    assembly.position.y = drop;
    wrapper.add(assembly);
    return wrapper;
  };

  const headlightsAssembly = wrapWithYDrop(front.headlightsGroup, yDrop);
  const taillightsAssembly = wrapWithYDrop(rear.taillightsGroup, yDrop);

  const doorSpecs: ReadonlyArray<DoorSpec> =
    yDrop === 0
      ? CHEROKEE_DOOR_SPECS
      : CHEROKEE_DOOR_SPECS.map((d) => ({ ...d, hingeY: d.hingeY + yDrop }));

  const doorsMap = {} as Record<DoorId, THREE.Group>;
  const doorsList: THREE.Group[] = [];
  for (let i = 0; i < CHEROKEE_DOOR_SPECS.length; i++) {
    const baseSpec = CHEROKEE_DOOR_SPECS[i];
    const shiftedSpec = doorSpecs[i];
    const door = buildCherokeeSingleDoor(baseSpec, mats, isTrackhawk);
    door.position.set(shiftedSpec.hingeX, shiftedSpec.hingeY, shiftedSpec.hingeZ);
    doorsMap[shiftedSpec.id] = door;
    doorsList.push(door);
  }

  root.add(bodyMain);
  root.add(hoodAssembly);
  root.add(headlightsAssembly);
  root.add(taillightsAssembly);
  for (const d of doorsList) {
    root.add(d);
  }

  const shiftY = (p: [number, number, number]): [number, number, number] => [p[0], p[1] + yDrop, p[2]];

  return {
    id: isTrackhawk ? 'trackhawk' : 'cherokee',
    meta: isTrackhawk ? VEHICLE_CATALOG.trackhawk : VEHICLE_CATALOG.cherokee,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly,
    taillightsAssembly,
    doorsMap,
    doorsList,
    doorSpecs,
    hoodHinge,
    hoodMaxOpenRad: -0.66,
    headlightBeamAnchors: front.beamAnchors.map((b) => ({
      position: shiftY(b.position),
      target: b.target,
    })),
    headlightHaloPositions: front.haloPositions.map(shiftY),
    taillightGlowAnchors: rear.glowAnchors.map(shiftY),
    taillightHaloPositions: rear.haloPositions.map(shiftY),
    taillightHaloSize: [0.96, 0.34],
  };
}
