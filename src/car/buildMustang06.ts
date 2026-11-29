import * as THREE from 'three';
import { clamp01, DoorId, DoorSpec, smoothstep } from './carDimensions';
import {
  MUSTANG06_DOOR_SPECS,
  MUSTANG06_SPECS,
  MUSTANG06_WHEEL_SPECS,
  evalMustang06BeltY,
  evalMustang06BodySidePoint,
  evalMustang06FrontHorseshoe,
  evalMustang06HoodCenterY,
  evalMustang06RearHorseshoe,
  evalMustang06RockerY,
  evalMustang06WindshieldCenterY,
  evalMustang06WindshieldHalfWidth,
  mustang06YToBodyV,
} from './mustang06Dimensions';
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

const Z_FRONT_WRAP = MUSTANG06_SPECS.zFrontWrap;
const Z_REAR_WRAP = MUSTANG06_SPECS.zRearWrap;
const MUSTANG06_HOOD_HINGE: [number, number, number] = [0, 0.970, 0.84];

/**
 * Defines the classic 2006 S197 Mustang GT upper front grille & round-headlamp bucket aperture:
 * Trapezoidal recessed honeycomb grille (|t| <= 0.445) + sleek deep-recessed corner round-headlamp buckets (|t| ∈ [0.45, 0.735]).
 */
function evalMustang06UpperAperture(absT: number): { vBot: number; vTop: number } {
  const isLamp = smoothstep(0.425, 0.475, absT);
  const outerPinch = smoothstep(0.65, 0.74, absT);
  return {
    vBot: 0.468 + 0.044 * isLamp + 0.016 * outerPinch,
    vTop: 0.802 + 0.008 * isLamp - 0.010 * outerPinch,
  };
}

/**
 * Stamps exact analytical Class-A normals on the smooth outer yellow front/rear wrap corners
 * (where multiple vertically split patches meet) so upper brow, outer cheek, and lower bumper
 * reflect studio light as one unbroken piece of liquid clearcoat.
 */
function stampSmoothOuterCornerNormals(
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
  const evalFn = isFront ? evalMustang06FrontHorseshoe : evalMustang06RearHorseshoe;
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
 * Builds one Class-A radial-concentric 2006 S197 Mustang fender flank with exact analytical surface normals,
 * clean circular wheel arch, flush rolled fender lip, and airtight matte-black wheelhouse tub.
 */
function buildMustang06Fender(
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
  const paint = mats.mustang06BodyPaint;

  const { geo: fenderGeo, angRear, angFront } = buildRadialFenderGeometry({
    zStart,
    zEnd,
    axleZ,
    archCenterY,
    archRadius,
    side,
    evalBeltY: evalMustang06BeltY,
    evalRockerY: evalMustang06RockerY,
    evalSidePt: evalMustang06BodySidePoint,
    yToV: mustang06YToBodyV,
  });

  const fenderMesh = new THREE.Mesh(fenderGeo, paint);
  fenderMesh.name = `${name}_Skin`;
  fenderMesh.castShadow = true;
  fenderMesh.receiveShadow = true;
  group.add(fenderMesh);

  // Rolled inward fender wheel-arch lip aligned to angRear..angFront
  const lipGeo = buildLoftedPatch(
    52,
    6,
    (u, v) => {
      const ang = angRear + (angFront - angRear) * u;
      const z = axleZ + Math.cos(ang) * archRadius;
      const rockerY = evalMustang06RockerY(z);
      const yBase = Math.max(rockerY, archCenterY + Math.sin(ang) * archRadius);
      const p = evalMustang06BodySidePoint(z, mustang06YToBodyV(z, yBase));

      const rollAng = v * Math.PI * 0.5;
      const inset = 0.006 + 0.084 * (1 - Math.cos(rollAng));
      const radialDrop = 0.008 * Math.sin(rollAng);
      const zLip = axleZ + Math.cos(ang) * (archRadius - radialDrop);
      const yLip = Math.max(rockerY, archCenterY + Math.sin(ang) * (archRadius - radialDrop));
      return [side * (p.x - inset), yLip, zLip];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(lipGeo, paint));

  // Airtight matte-black wheelhouse liner
  const linerGeo = buildLoftedPatch(
    48,
    3,
    (u, v) => {
      const ang = angRear + (angFront - angRear) * u;
      const rLiner = archRadius - 0.005;
      const z = axleZ + Math.cos(ang) * rLiner;
      const rockerY = evalMustang06RockerY(z);
      const y = Math.max(rockerY, archCenterY + Math.sin(ang) * rLiner);
      const p = evalMustang06BodySidePoint(z, mustang06YToBodyV(z, y));
      const x = (p.x - 0.050) + (0.42 - (p.x - 0.050)) * v;
      return [side * x, y, z];
    },
    { flipWinding: side === -1 },
  );
  group.add(new THREE.Mesh(linerGeo, mats.interiorDark));

  // Wheelwell inner bulkhead & splash shields
  const wallGeo = new THREE.CircleGeometry(archRadius + 0.12, 32, -0.45, Math.PI + 0.9);
  wallGeo.rotateY(side === 1 ? Math.PI * 0.5 : -Math.PI * 0.5);
  const wallMesh = new THREE.Mesh(wallGeo, mats.interiorDark);
  wallMesh.position.set(side * 0.43, archCenterY, axleZ);
  group.add(wallMesh);

  for (const dir of [-1, 1] as const) {
    const shield = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.34), mats.interiorDark);
    shield.position.set(side * 0.61, archCenterY + 0.03, axleZ + dir * (archRadius - 0.015));
    group.add(shield);
  }

  return group;
}

/**
 * Builds one separate hinged open-top frameless 2006 S197 Mustang Convertible door
 * (clean rolled-down convertible windows, analytical Class-A surface normals, classic 2006 mirror & door handle).
 */
function buildMustang06SingleDoor(spec: DoorSpec, mats: CarMaterials): THREE.Group {
  const doorGroup = new THREE.Group();
  doorGroup.name = spec.nodeName;
  doorGroup.position.set(spec.hingeX, spec.hingeY, spec.hingeZ);

  const { side, zFront, zRear, hingeX, hingeY, hingeZ, isFront } = spec;
  const paint = mats.mustang06BodyPaint;

  const evalDoorOuter = (u: number, v: number): [number, number, number] => {
    const z = zRear + (zFront - zRear) * u;
    const vMapped = 0.08 + v * (1.0 - 0.08);
    const p = evalMustang06BodySidePoint(z, vMapped);
    return [side * p.x - hingeX, p.y - hingeY, z - hingeZ];
  };

  // Sculpted outer door skin with exact analytical Class-A surface normals
  const outerGeo = buildLoftedPatch(32, 26, evalDoorOuter, {
    flipWinding: side === 1,
    uvScale: [Math.abs(zFront - zRear) * 1.5, 1.2],
  });
  applyAnalyticSideNormals(outerGeo, evalMustang06BodySidePoint, mustang06YToBodyV, side, [
    hingeX,
    hingeY,
    hingeZ,
  ]);
  const outerMesh = new THREE.Mesh(outerGeo, paint);
  outerMesh.name = `${spec.nodeName}_OuterSkin`;
  outerMesh.castShadow = true;
  outerMesh.receiveShadow = true;
  doorGroup.add(outerMesh);

  // Classic 2006 Mustang GT lower black rocker side stripe accent
  const stripeGeo = buildLoftedPatch(
    18,
    4,
    (u, v) => {
      const z = zRear + 0.008 + (zFront - zRear - 0.016) * u;
      const vMapped = 0.145 + v * 0.075;
      const p = evalMustang06BodySidePoint(z, vMapped);
      return [side * (p.x + 0.0025) - hingeX, p.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === 1 },
  );
  doorGroup.add(new THREE.Mesh(stripeGeo, mats.satinBlackTrim));

  // Sculpted charcoal leather inner door card (visible in open-top convertible!)
  const thickness = 0.072;
  const innerGeo = buildLoftedPatch(
    16,
    14,
    (u, v) => {
      const z = zRear + 0.01 + (zFront - zRear - 0.02) * u;
      const vMapped = 0.10 + v * 0.89;
      const p = evalMustang06BodySidePoint(z, vMapped);
      return [side * (p.x - thickness) - hingeX, p.y - hingeY, z - hingeZ];
    },
    { flipWinding: side === -1 },
  );
  doorGroup.add(new THREE.Mesh(innerGeo, mats.leatherCharcoal));

  // Front & rear jamb end caps
  for (const edgeZ of [zFront, zRear]) {
    const isFrontEdge = edgeZ === zFront;
    const capGeo = buildLoftedPatch(
      2,
      14,
      (u, v) => {
        const vMapped = 0.082 + v * 0.91;
        const p = evalMustang06BodySidePoint(edgeZ, vMapped);
        return [side * (p.x - u * thickness) - hingeX, p.y - hingeY, edgeZ - hingeZ];
      },
      { flipWinding: isFrontEdge ? side === 1 : side === -1 },
    );
    doorGroup.add(new THREE.Mesh(capGeo, paint));
  }

  // Clean convertible top beltline weatherstrip cap & tucked rolled-down glass slot!
  const topCapGeo = buildLoftedPatch(
    16,
    4,
    (u, v) => {
      const z = zRear + (zFront - zRear) * u;
      const p = evalMustang06BodySidePoint(z, 1.0);
      const yLift = 0.007 * Math.sin(v * Math.PI);
      return [side * (p.x - v * thickness) - hingeX, p.y + yLift - hingeY, z - hingeZ];
    },
    { flipWinding: side === -1 },
  );
  doorGroup.add(new THREE.Mesh(topCapGeo, mats.satinBlackTrim));

  // Classic 2006 S197 Mustang pull door handle on front doors
  if (isFront) {
    const handleZ = zRear + (zFront - zRear) * 0.18;
    const handlePt = evalMustang06BodySidePoint(handleZ, 0.80);
    const handleGroup = new THREE.Group();
    handleGroup.name = `${spec.nodeName}_Handle`;
    handleGroup.position.set(side * (handlePt.x + 0.009) - hingeX, handlePt.y - hingeY, handleZ - hingeZ);
    handleGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.155), paint));
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.036, 0.130), mats.satinBlackTrim);
    pocket.position.x = -side * 0.008;
    handleGroup.add(pocket);
    doorGroup.add(handleGroup);

    // Classic 2006 S197 body-color aero convertible side mirrors
    const mZ = zFront - 0.16;
    const mBase = evalMustang06BodySidePoint(mZ, 0.96);
    const mirrorGroup = new THREE.Group();
    mirrorGroup.name = `${spec.nodeName}_SideMirror`;
    mirrorGroup.position.set(side * mBase.x - hingeX, mBase.y + 0.010 - hingeY, mZ - hingeZ);

    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.095, 14), mats.satinBlackTrim);
    stalk.position.set(side * 0.042, 0.020, -0.008);
    stalk.rotation.z = side * -1.14;
    mirrorGroup.add(stalk);

    const capGeo = new THREE.SphereGeometry(0.060, 22, 16);
    capGeo.scale(1.50, 0.86, 1.06);
    const cap = new THREE.Mesh(capGeo, paint);
    cap.position.set(side * 0.114, 0.052, -0.018);
    cap.rotation.y = side * -0.14;
    cap.castShadow = true;
    mirrorGroup.add(cap);

    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.046, 18), mats.chromeTrim);
    glass.scale.set(1.38, 0.78, 1);
    glass.position.set(side * 0.114, 0.052, -0.078);
    glass.rotation.y = Math.PI + side * 0.14;
    mirrorGroup.add(glass);

    doorGroup.add(mirrorGroup);
  }

  return doorGroup;
}

/**
 * SEPARATE PART: Classic 2006 S197 Mustang GT Sculpted Hood (`Hood_Engine_Roof`)
 * Long flat-crowned retro hood with raised center power dome & classic 2006 GT center hood scoop!
 */
function buildMustang06Hood(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Hood_Engine_Roof';
  group.position.set(...MUSTANG06_HOOD_HINGE);

  const localRoot = new THREE.Group();
  localRoot.name = 'Hood_Engine_Roof_Geometry';
  localRoot.position.set(-MUSTANG06_HOOD_HINGE[0], -MUSTANG06_HOOD_HINGE[1], -MUSTANG06_HOOD_HINGE[2]);
  group.add(localRoot);

  const zCowl = 0.84;
  const paint = mats.mustang06BodyPaint;

  const evalHoodSurfaceY = (z: number, absU: number, v: number): number => {
    const sideAtZ = evalMustang06BodySidePoint(z, 1.0);
    const centerAtZ = evalMustang06HoodCenterY(z);
    const yCrown = sideAtZ.y + (centerAtZ - sideAtZ.y) * (1 - Math.pow(absU, 1.95));
    const frontRoll = -0.020 * Math.pow(smoothstep(0.84, 1.0, v), 1.6) * (1 - Math.pow(absU, 2.6));

    // Classic 2006 S197 raised flat-top center power dome
    const domeLong = smoothstep(0.06, 0.22, v) * (1 - smoothstep(0.76, 0.94, v));
    const domeWidth = Math.pow(1 - smoothstep(0.24, 0.44, absU), 1.45);
    const powerDome = 0.026 * domeLong * domeWidth;

    // Subtle 5mm factory rolled hood-edge shut-line tuck so hood meets fenders cleanly without a bright edge highlight
    const edgeTuck = -0.0055 * smoothstep(0.94, 1.0, absU);

    return yCrown + frontRoll + powerDome + edgeTuck;
  };

  const hoodGeo = buildLoftedPatch(
    52,
    34,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);

      const cowlEdge = evalMustang06BodySidePoint(zCowl, 1.0);
      const xRear = sU * cowlEdge.x;

      const nosePt = evalMustang06FrontHorseshoe(sU, 1.0, Z_FRONT_WRAP);
      const z = zCowl + (nosePt.z - zCowl) * v;
      const sideAtZ = evalMustang06BodySidePoint(z, 1.0);
      const xLinear = xRear + (nosePt.x - xRear) * v;
      const edgeLock = Math.pow(absU, 2.8) * (1 - Math.pow(v, 2.8));
      const x = xLinear * (1 - edgeLock) + (sU < 0 ? -1 : 1) * sideAtZ.x * edgeLock;

      const y = evalHoodSurfaceY(z, absU, v);
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [2.5, 2.6] },
  );

  const hoodMesh = new THREE.Mesh(hoodGeo, paint);
  hoodMesh.name = 'Mustang06_Hood_Panel';
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  localRoot.add(hoodMesh);

  // Underside hood liner
  const underside = new THREE.Mesh(hoodGeo.clone().translate(0, -0.013, 0), mats.interiorDark);
  underside.name = 'Mustang06_Hood_Underside';
  localRoot.add(underside);

  // Classic 2006 Mustang GT / California Special Center Hood Scoop!
  const scoopGeo = buildLoftedPatch(
    20,
    14,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const z = 1.24 + v * 0.56; // v=0 rear taper, v=1 front scoop mouth at z=1.80
      const halfW = 0.20 + 0.045 * smoothstep(0.0, 0.75, v);
      const x = sU * halfW;
      const sideAtZ = evalMustang06BodySidePoint(z, 1.0);
      const hoodU = clamp01(Math.abs(x) / Math.max(0.2, sideAtZ.x));
      const vHood = clamp01((z - zCowl) / (MUSTANG06_SPECS.zFront - zCowl));
      const baseY = evalHoodSurfaceY(z, hoodU, vHood);
      const heightProfile = 0.044 * smoothstep(0.0, 0.72, v) * Math.pow(1 - Math.pow(absU, 3.2), 0.7);
      return [x, baseY + heightProfile, z];
    },
    { flipWinding: true, uvScale: [1.0, 1.2] },
  );
  const scoopMesh = new THREE.Mesh(scoopGeo, paint);
  scoopMesh.name = 'Mustang06_GT_Hood_Scoop';
  scoopMesh.castShadow = true;
  localRoot.add(scoopMesh);

  // Dark honeycomb inlet grille inside the front mouth of the 2006 GT hood scoop
  const scoopMouthY = evalHoodSurfaceY(1.80, 0, 0.62) + 0.022;
  const scoopInlet = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.032, 0.022), mats.honeycombGrille);
  scoopInlet.position.set(0, scoopMouthY, 1.795);
  localRoot.add(scoopInlet);

  return group;
}

/**
 * Builds the unmistakable 2006 S197 Ford Mustang GT Front Fascia + SEPARATE `Headlights_Assembly`:
 * - Iconic forward-slanted trapezoidal black honeycomb Mustang GT grille
 * - TWO BIG ICONIC ROUND IN-GRILLE GT FOG LAMPS seated flush in chrome bezels
 * - Chrome galloping Mustang Pony emblem + classic horizontal chrome corral bars
 * - TWO DEEP-RECESSED ROUND RETRO HEADLAMPS with concave chrome parabolic reflectors behind flush clear polycarbonate lenses
 * - Conformal curved S197 front bumper amber/clear turn-signal lamps & clean retro lower air dam!
 */
function buildMustang06Front(mats: CarMaterials): {
  fasciaGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  beamAnchors: { position: [number, number, number]; target: [number, number, number] }[];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Mustang06_Front_Fascia';

  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';
  const beamAnchors: { position: [number, number, number]; target: [number, number, number] }[] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = mats.mustang06BodyPaint;
  const lampOuterT = 0.735;

  // 1. Forward-Slanted Retro Upper Brow
  const upperBrowGeo = buildLoftedPatch(
    68,
    14,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const { vTop } = evalMustang06UpperAperture(absT);
      const vv = vTop + v * (1.0 - vTop);
      const pt = evalMustang06FrontHorseshoe(t, vv, Z_FRONT_WRAP);
      const lipTuck =
        -0.014 * Math.pow(1 - smoothstep(0.0, 0.36, v), 1.7) * (1 - smoothstep(0.70, 0.755, absT));
      return [pt.x, pt.y, pt.z + lipTuck];
    },
    { flipWinding: false, uvScale: [3.2, 0.4] },
  );
  stampSmoothOuterCornerNormals(
    upperBrowGeo,
    68,
    14,
    (u, v) => {
      const t = u * 2 - 1;
      const { vTop } = evalMustang06UpperAperture(Math.abs(t));
      return { t, vv: vTop + v * (1.0 - vTop) };
    },
    true,
    0.745,
  );
  snapHorseshoeEdgeNormals(upperBrowGeo, Z_FRONT_WRAP, evalMustang06BodySidePoint, mustang06YToBodyV, 0.085);
  const upperBrow = new THREE.Mesh(upperBrowGeo, paint);
  upperBrow.castShadow = true;
  upperBrow.receiveShadow = true;
  group.add(upperBrow);

  // 2. Classic 2006 S197 Rounded Lower Front Bumper with wide lower radiator air dam
  const lowerBumperGeo = buildLoftedPatch(
    76,
    24,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const { vBot } = evalMustang06UpperAperture(absT);
      const vv = v * vBot;
      const pt = evalMustang06FrontHorseshoe(t, vv, Z_FRONT_WRAP);

      // Clean wide classic S197 lower grille mouth
      const mouthVert = smoothstep(0.09, 0.16, vv) * (1 - smoothstep(0.29, 0.36, vv));
      const mouthCenter = 1 - smoothstep(0.45, 0.51, absT);
      const recess = 0.088 * mouthVert * mouthCenter;

      // Subtle classic S197 rounded chin lip & upper opening tuck
      const chinLip = 0.018 * Math.exp(-Math.pow((vv - 0.055) / 0.055, 2)) * (1 - smoothstep(0.66, 0.88, absT));
      const topLipTuck =
        -0.013 * Math.pow(smoothstep(0.84, 1.0, v), 1.7) * (1 - smoothstep(0.70, 0.755, absT));

      return [pt.x, pt.y, pt.z + chinLip - recess + topLipTuck];
    },
    { flipWinding: false, uvScale: [3.2, 0.85] },
  );
  stampSmoothOuterCornerNormals(
    lowerBumperGeo,
    76,
    24,
    (u, v) => {
      const t = u * 2 - 1;
      const { vBot } = evalMustang06UpperAperture(Math.abs(t));
      return { t, vv: v * vBot };
    },
    true,
    0.745,
  );
  snapHorseshoeEdgeNormals(lowerBumperGeo, Z_FRONT_WRAP, evalMustang06BodySidePoint, mustang06YToBodyV, 0.085);
  const lowerBumper = new THREE.Mesh(lowerBumperGeo, paint);
  lowerBumper.castShadow = true;
  lowerBumper.receiveShadow = true;
  group.add(lowerBumper);

  // 3. Sleek Sculpted Outer Front Cheeks flanking the recessed round retro headlamps (|t| ∈ [0.735, 1.0])
  for (const side of [-1, 1] as const) {
    const cheekGeo = buildLoftedPatch(
      20,
      14,
      (u, v) => {
        const absT = lampOuterT + (1.0 - lampOuterT) * u;
        const t = side * absT;
        const { vBot, vTop } = evalMustang06UpperAperture(absT);
        const vv = vBot + v * (vTop - vBot);
        const pt = evalMustang06FrontHorseshoe(t, vv, Z_FRONT_WRAP);
        const edgeRoll = -0.012 * Math.pow(1 - smoothstep(0.0, 0.16, u), 1.8);
        return [pt.x, pt.y, pt.z + edgeRoll];
      },
      { flipWinding: side === -1, uvScale: [0.9, 0.5] },
    );
    stampSmoothOuterCornerNormals(
      cheekGeo,
      20,
      14,
      (u, v) => {
        const absT = lampOuterT + (1.0 - lampOuterT) * u;
        const { vBot, vTop } = evalMustang06UpperAperture(absT);
        return { t: side * absT, vv: vBot + v * (vTop - vBot) };
      },
      true,
      0.745,
    );
    snapHorseshoeEdgeNormals(cheekGeo, Z_FRONT_WRAP, evalMustang06BodySidePoint, mustang06YToBodyV, 0.085);
    const cheek = new THREE.Mesh(cheekGeo, paint);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    group.add(cheek);
  }

  // 4. Recessed Classic 2006 S197 Trapezoidal Black Honeycomb Grille + Airtight Cavity Walls
  const grilleRecess = 0.095;
  const upperBackGeo = buildLoftedPatch(
    46,
    4,
    (u, v) => {
      const t = (u * 2 - 1) * (lampOuterT + 0.008);
      const { vBot, vTop } = evalMustang06UpperAperture(Math.abs(t));
      const vv = vBot + v * (vTop - vBot);
      const pt = evalMustang06FrontHorseshoe(t, vv, Z_FRONT_WRAP);
      const a = Math.abs(t);
      const insetX = (t < 0 ? -1 : 1) * grilleRecess * 0.45 * Math.pow(a, 2.2);
      const insetZ = grilleRecess * (1 - 0.32 * Math.pow(a, 2.0));
      return [pt.x - insetX, pt.y, pt.z - insetZ];
    },
    { flipWinding: false },
  );
  group.add(new THREE.Mesh(upperBackGeo, mats.glossBlackPanel));

  // Center Honeycomb Grille Mesh (|t| <= 0.445)
  const grilleMeshGeo = buildLoftedPatch(
    30,
    6,
    (u, v) => {
      const t = (u * 2 - 1) * 0.445;
      const { vBot, vTop } = evalMustang06UpperAperture(Math.abs(t));
      const vv = (vBot + 0.006) + v * (vTop - vBot - 0.012);
      const pt = evalMustang06FrontHorseshoe(t, vv, Z_FRONT_WRAP);
      return [pt.x, pt.y, pt.z - 0.056];
    },
    { flipWinding: false, uvScale: [2.8, 0.9] },
  );
  group.add(new THREE.Mesh(grilleMeshGeo, mats.honeycombGrille));

  // Classic Trapezoidal Satin-Black 2006 Mustang Grille Surround Frame
  const framePts: THREE.Vector3[] = [];
  const pushFrame = (tVal: number, fracV: number) => {
    const { vBot, vTop } = evalMustang06UpperAperture(Math.abs(tVal));
    const vv = vBot + (vTop - vBot) * fracV;
    const p = evalMustang06FrontHorseshoe(tVal, vv, Z_FRONT_WRAP);
    framePts.push(new THREE.Vector3(p.x, p.y, p.z - 0.032));
  };
  for (let i = 0; i <= 10; i++) pushFrame(-0.415 + (0.83 * i) / 10, 0.05);
  pushFrame(0.450, 0.50);
  for (let i = 0; i <= 10; i++) pushFrame(0.435 - (0.87 * i) / 10, 0.95);
  pushFrame(-0.450, 0.50);
  group.add(new THREE.Mesh(buildTrimTube(framePts, 0.014, 60, 8, true), mats.satinBlackTrim));

  // Sculpted Chrome Galloping Mustang Pony Emblem + Classic Chrome Corral Bars dead center!
  const ponyShape = new THREE.Shape();
  ponyShape.moveTo(-0.088, 0.018);
  ponyShape.quadraticCurveTo(-0.055, 0.024, -0.044, 0.012);
  ponyShape.lineTo(0.022, 0.016);
  ponyShape.lineTo(0.052, 0.038);
  ponyShape.lineTo(0.082, 0.032);
  ponyShape.lineTo(0.072, 0.018);
  ponyShape.lineTo(0.046, 0.010);
  ponyShape.lineTo(0.078, -0.018);
  ponyShape.lineTo(0.066, -0.024);
  ponyShape.lineTo(0.036, -0.004);
  ponyShape.lineTo(0.044, -0.024);
  ponyShape.lineTo(0.032, -0.026);
  ponyShape.lineTo(0.016, -0.005);
  ponyShape.lineTo(-0.024, -0.006);
  ponyShape.lineTo(-0.056, -0.026);
  ponyShape.lineTo(-0.068, -0.022);
  ponyShape.lineTo(-0.042, 0.000);
  ponyShape.lineTo(-0.078, -0.012);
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
  const pCenter = evalMustang06FrontHorseshoe(0, 0.64, Z_FRONT_WRAP);
  const ponyEmblem = new THREE.Mesh(ponyGeo, mats.chromeTrim);
  ponyEmblem.name = 'Mustang06_Front_Pony_Emblem';
  ponyEmblem.position.set(0, pCenter.y, pCenter.z - 0.048);
  group.add(ponyEmblem);

  // Classic thin horizontal chrome pony-corral wing bars flanking the center pony
  for (const side of [-1, 1] as const) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.010, 0.012), mats.chromeTrim);
    wing.position.set(side * 0.135, pCenter.y + 0.002, pCenter.z - 0.050);
    group.add(wing);
  }

  // Top & bottom body-color recess bevel walls inside the upper opening
  for (const [isTop, flip] of [[true, false], [false, true]] as const) {
    const wallGeo = buildLoftedPatch(
      44,
      2,
      (u, v) => {
        const t = (u * 2 - 1) * (lampOuterT + 0.002);
        const a = Math.abs(t);
        const ap = evalMustang06UpperAperture(a);
        const vv = isTop ? ap.vTop : ap.vBot;
        const pt = evalMustang06FrontHorseshoe(t, vv, Z_FRONT_WRAP);
        const insetX = (t < 0 ? -1 : 1) * (0.005 + v * (grilleRecess * 0.44)) * Math.pow(a, 2.2);
        const insetZ = (0.008 + v * (grilleRecess - 0.008)) * (1 - 0.32 * Math.pow(a, 2.0));
        return [pt.x - insetX, pt.y, pt.z - insetZ];
      },
      { flipWinding: flip },
    );
    group.add(new THREE.Mesh(wallGeo, paint));
  }

  // Airtight body-color outer headlamp pocket side walls at |t| = lampOuterT (zero corner gaps!)
  for (const side of [-1, 1] as const) {
    const sideWallGeo = buildLoftedPatch(
      2,
      10,
      (u, v) => {
        const ap = evalMustang06UpperAperture(lampOuterT);
        const vv = ap.vBot + v * (ap.vTop - ap.vBot);
        const pt = evalMustang06FrontHorseshoe(side * lampOuterT, vv, Z_FRONT_WRAP);
        const insetX = side * (0.004 + u * (grilleRecess * 0.44)) * Math.pow(lampOuterT, 2.2);
        const insetZ = (0.010 + u * (grilleRecess - 0.010)) * (1 - 0.32 * Math.pow(lampOuterT, 2.0));
        return [pt.x - insetX, pt.y, pt.z - insetZ];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(sideWallGeo, paint));
  }

  // 5. SEPARATE PART: AAA 2006 S197 Mustang GT RECESSED PARABOLIC ROUND HEADLAMPS + FLUSH CLEAR LENS + IN-GRILLE GT FOG LAMPS!
  // Sculpted concave chrome parabolic reflector bowl (LatheGeometry opening cleanly forward along +Z!)
  const parabolaPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const f = i / 14;
    const r = 0.016 + f * (0.064 - 0.016);
    const zDepth = -0.026 + 0.026 * f * f;
    parabolaPts.push(new THREE.Vector2(r, zDepth));
  }
  const headlampBowlGeo = new THREE.LatheGeometry(parabolaPts, 32);
  headlampBowlGeo.rotateX(Math.PI * 0.5);
  const parabolaInwardPts = [...parabolaPts].reverse();
  const headlampReflectorDishGeo = new THREE.LatheGeometry(parabolaInwardPts, 32);
  headlampReflectorDishGeo.rotateX(Math.PI * 0.5);

  const headlampChromeRimGeo = new THREE.TorusGeometry(0.064, 0.0065, 12, 32);
  const headlampHaloGeo = new THREE.TorusGeometry(0.053, 0.0055, 10, 28);
  const headlampProjectorGeo = new THREE.SphereGeometry(0.026, 18, 12);

  // Sculpted chrome-bezel housing for the 2 big round in-grille GT fog lamps
  const fogBezelGeo = new THREE.TorusGeometry(0.054, 0.0085, 12, 28);
  const fogCollarGeo = new THREE.CylinderGeometry(0.056, 0.060, 0.032, 26);
  fogCollarGeo.rotateX(Math.PI * 0.5);
  const fogCoreGeo = new THREE.CircleGeometry(0.049, 28);
  const fogGlassDomeGeo = new THREE.SphereGeometry(0.052, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45);
  fogGlassDomeGeo.rotateX(Math.PI * 0.5);
  fogGlassDomeGeo.scale(1, 1, 0.28);

  for (const side of [-1, 1] as const) {
    const lampGroup = new THREE.Group();
    lampGroup.name = `Mustang06_Retro_Headlamp_${side === 1 ? 'L' : 'R'}`;

    const pInner = evalMustang06FrontHorseshoe(side * 0.48, 0.66, Z_FRONT_WRAP);
    const pOuter = evalMustang06FrontHorseshoe(side * 0.70, 0.66, Z_FRONT_WRAP);
    // Outward tangent yaw magnitude (> 0): rotate +Z outward toward +X on left (side=+1), toward -X on right (side=-1)
    const outwardYaw = Math.abs(Math.atan2(pInner.z - pOuter.z, Math.abs(pOuter.x - pInner.x)));

    // Deep gloss-black recessed headlamp bucket backing
    const bucketGeo = buildLoftedPatch(
      18,
      6,
      (u, v) => {
        const aT = 0.452 + u * (lampOuterT - 0.452);
        const { vBot, vTop } = evalMustang06UpperAperture(aT);
        const vv = (vBot + 0.004) + v * (vTop - vBot - 0.008);
        const p = evalMustang06FrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        const insetX = side * 0.032 * Math.pow(aT, 2.2);
        const insetZ = 0.082 * (1 - 0.30 * Math.pow(aT, 2.0));
        return [p.x - insetX, p.y, p.z - insetZ];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(bucketGeo, mats.glossBlackPanel));

    // Recessed Parabolic Round Retro Headlamp seated FLUSH INSIDE the bucket (angled outward with front curve!)
    const apHead = evalMustang06UpperAperture(0.585);
    const headPos = evalMustang06FrontHorseshoe(side * 0.585, (apHead.vBot + apHead.vTop) * 0.50, Z_FRONT_WRAP);
    const headUnit = new THREE.Group();
    headUnit.position.set(headPos.x - side * 0.010, headPos.y, headPos.z - 0.034);
    headUnit.rotation.y = side * outwardYaw * 0.62;

    // Dark outer shroud shell hiding back of parabolic dish cleanly from every oblique angle
    const shroudBack = new THREE.Mesh(headlampBowlGeo, mats.satinBlackTrim);
    headUnit.add(shroudBack);

    // Gleaming concave chrome parabolic reflector bowl facing outward
    const reflectorDish = new THREE.Mesh(headlampReflectorDishGeo, mats.chromeTrim);
    reflectorDish.position.z = 0.001;
    headUnit.add(reflectorDish);

    // Crisp circular chrome rim ring flush with the dish mouth
    const chromeRim = new THREE.Mesh(headlampChromeRimGeo, mats.chromeTrim);
    chromeRim.position.z = 0.002;
    headUnit.add(chromeRim);

    // Subtle crisp LED halo + recessed optical projector lens & glowing inner halogen core
    const haloRing = new THREE.Mesh(headlampHaloGeo, mats.headlightLed);
    haloRing.position.z = 0.003;
    headUnit.add(haloRing);

    const opticalBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.032, 0.014, 20).rotateX(Math.PI * 0.5),
      mats.headlightLens,
    );
    opticalBase.position.z = -0.010;
    headUnit.add(opticalBase);

    const centerBulb = new THREE.Mesh(headlampProjectorGeo, mats.headlightLed);
    centerBulb.scale.set(0.95, 0.95, 0.52);
    centerBulb.position.z = -0.001;
    headUnit.add(centerBulb);

    lampGroup.add(headUnit);

    // Subtle classic amber corner parking reflector tucked cleanly inside outer edge of headlamp bucket
    const cornerAmberGeo = buildLoftedPatch(
      4,
      6,
      (u, v) => {
        const aT = 0.684 + u * (0.718 - 0.684);
        const { vBot, vTop } = evalMustang06UpperAperture(aT);
        const vv = (vBot + 0.035) + v * (vTop - vBot - 0.070);
        const p = evalMustang06FrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        return [p.x - side * 0.016, p.y, p.z - 0.040];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(cornerAmberGeo, mats.amberMarker));

    // FLUSH CURVED CRYSTAL-CLEAR POLYCARBONATE OUTER HEADLAMP LENS COVER!
    const clearLensGeo = buildLoftedPatch(
      18,
      8,
      (u, v) => {
        const aT = 0.456 + u * (lampOuterT - 0.004 - 0.456);
        const { vBot, vTop } = evalMustang06UpperAperture(aT);
        const vv = (vBot + 0.005) + v * (vTop - vBot - 0.010);
        const p = evalMustang06FrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        return [p.x - side * 0.004, p.y, p.z - 0.012];
      },
      { flipWinding: side === -1 },
    );
    const clearLensMesh = new THREE.Mesh(clearLensGeo, mats.clearHeadlampGlass);
    clearLensMesh.renderOrder = 3;
    lampGroup.add(clearLensMesh);

    // Thin precision gloss-black outer headlamp lens gasket framing the flush clear cover
    const gasketPts: THREE.Vector3[] = [];
    const pushGasket = (aT: number, fV: number) => {
      const { vBot, vTop } = evalMustang06UpperAperture(aT);
      const vv = (vBot + 0.005) + fV * (vTop - vBot - 0.010);
      const p = evalMustang06FrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
      gasketPts.push(new THREE.Vector3(p.x - side * 0.004, p.y, p.z - 0.013));
    };
    for (let i = 0; i <= 6; i++) pushGasket(0.456 + (lampOuterT - 0.460) * (i / 6), 0);
    pushGasket(lampOuterT - 0.004, 0.5);
    for (let i = 0; i <= 6; i++) pushGasket(lampOuterT - 0.004 - (lampOuterT - 0.460) * (i / 6), 1);
    pushGasket(0.456, 0.5);
    lampGroup.add(new THREE.Mesh(buildTrimTube(gasketPts, 0.0055, 40, 6, true), mats.glossBlackPanel));

    // ICONIC 2006 MUSTANG GT BIG ROUND IN-GRILLE FOG LAMP seated FLUSH into the honeycomb grille (angled outward with grille!)
    const apFog = evalMustang06UpperAperture(0.318);
    const fogPos = evalMustang06FrontHorseshoe(side * 0.318, (apFog.vBot + apFog.vTop) * 0.50, Z_FRONT_WRAP);
    const fogUnit = new THREE.Group();
    fogUnit.name = `Mustang06_GT_Grille_FogLamp_${side === 1 ? 'L' : 'R'}`;
    fogUnit.position.set(fogPos.x, fogPos.y, fogPos.z - 0.044);
    fogUnit.rotation.y = side * 0.11; // outward-facing (+X for left, -X for right) matching curved honeycomb grille!

    // Tapered satin-black sleeve anchoring flush into the honeycomb mesh behind the chrome ring
    const fogCollar = new THREE.Mesh(fogCollarGeo, mats.satinBlackTrim);
    fogCollar.position.z = -0.018;
    fogUnit.add(fogCollar);

    // Bright gleaming round GT fog lamp lens strictly proud of collar & grille
    const fogCore = new THREE.Mesh(fogCoreGeo, mats.headlightLed);
    fogCore.position.z = 0.001;
    fogUnit.add(fogCore);

    // Classic 2006 Mustang GT machined chrome outer bezel ring framing the fog lens
    const fogBezel = new THREE.Mesh(fogBezelGeo, mats.chromeTrim);
    fogBezel.position.z = 0.004;
    fogUnit.add(fogBezel);

    // Subtle convex clear glass lens cover catching studio highlights
    const fogGlass = new THREE.Mesh(fogGlassDomeGeo, mats.clearHeadlampGlass);
    fogGlass.position.z = 0.003;
    fogGlass.renderOrder = 3;
    fogUnit.add(fogGlass);

    lampGroup.add(fogUnit);

    // CONFORMAL CURVED 2006 S197 FRONT BUMPER TURN-SIGNAL / PARKING LAMP (Flush with curved bumper, zero sunken black dot!)
    const sigT0 = 0.515;
    const sigT1 = 0.680;
    const sigV0 = 0.354;
    const sigV1 = 0.412;

    // Outer dark-smoke flush trim housing following exact bumper curvature
    const sigFrameGeo = buildLoftedPatch(
      12,
      6,
      (u, v) => {
        const aT = sigT0 + (sigT1 - sigT0) * u;
        const vv = sigV0 + (sigV1 - sigV0) * v;
        const p = evalMustang06FrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        return [p.x, p.y, p.z + 0.005];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(sigFrameGeo, mats.glossBlackPanel));

    // Sleek slim satin-black trim gasket seating bumper turn-signal cleanly into yellow bumper
    const sigRimPts: THREE.Vector3[] = [];
    const pushSigRim = (aT: number, vv: number) => {
      const p = evalMustang06FrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
      sigRimPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.005));
    };
    for (let i = 0; i <= 6; i++) pushSigRim(sigT0 + (sigT1 - sigT0) * (i / 6), sigV0);
    pushSigRim(sigT1, (sigV0 + sigV1) * 0.5);
    for (let i = 0; i <= 6; i++) pushSigRim(sigT1 - (sigT1 - sigT0) * (i / 6), sigV1);
    pushSigRim(sigT0, (sigV0 + sigV1) * 0.5);
    lampGroup.add(new THREE.Mesh(buildTrimTube(sigRimPts, 0.004, 32, 6, true), mats.satinBlackTrim));

    // Inner clear parking chamber + outer warm amber turn-signal prismatic lens
    const sigAmberGeo = buildLoftedPatch(
      10,
      6,
      (u, v) => {
        const aT = (sigT0 + 0.010) + (sigT1 - sigT0 - 0.020) * u;
        const vv = (sigV0 + 0.007) + (sigV1 - sigV0 - 0.014) * v;
        const p = evalMustang06FrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        const pillow = 0.0045 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
        return [p.x, p.y, p.z + 0.0075 + pillow];
      },
      { flipWinding: side === -1 },
    );
    lampGroup.add(new THREE.Mesh(sigAmberGeo, mats.amberMarker));

    // Crystal-clear outer polycarbonate cover over the amber bumper signal
    const sigGlassGeo = buildLoftedPatch(
      10,
      6,
      (u, v) => {
        const aT = (sigT0 + 0.006) + (sigT1 - sigT0 - 0.012) * u;
        const vv = (sigV0 + 0.004) + (sigV1 - sigV0 - 0.008) * v;
        const p = evalMustang06FrontHorseshoe(side * aT, vv, Z_FRONT_WRAP);
        const pillow = 0.0055 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
        return [p.x, p.y, p.z + 0.009 + pillow];
      },
      { flipWinding: side === -1 },
    );
    const sigGlass = new THREE.Mesh(sigGlassGeo, mats.clearHeadlampGlass);
    sigGlass.renderOrder = 3;
    lampGroup.add(sigGlass);

    headlightsGroup.add(lampGroup);

    // Night beam & halo anchors (main round headlamp + glowing GT round grille fog lamp!)
    beamAnchors.push({
      position: [headPos.x, headPos.y, headPos.z + 0.02],
      target: [headPos.x * 1.08, 0.02, headPos.z + 6.8],
    });
    haloPositions.push([headPos.x, headPos.y, headPos.z - 0.010]);
    haloPositions.push([fogPos.x, fogPos.y, fogPos.z - 0.036]);
  }

  // 6. Classic Lower Radiator Air Dam Grille + Subtle Satin-Black Front Chin Lip
  const lowerMouthBackGeo = buildLoftedPatch(
    28,
    6,
    (u, v) => {
      const vv = 0.09 + v * (0.35 - 0.09);
      const t = (u * 2 - 1) * 0.48;
      const p = evalMustang06FrontHorseshoe(t, vv, Z_FRONT_WRAP);
      return [p.x, p.y, p.z - 0.070];
    },
    { flipWinding: false, uvScale: [3.2, 0.8] },
  );
  group.add(new THREE.Mesh(lowerMouthBackGeo, mats.honeycombGrille));

  const chinPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * 2 - 1;
    const p = evalMustang06FrontHorseshoe(t, 0.018, Z_FRONT_WRAP);
    chinPts.push(new THREE.Vector3(p.x * 1.002, p.y - 0.006, p.z + 0.024 * (1 - Math.abs(t) * 0.55)));
  }
  group.add(new THREE.Mesh(buildTrimTube(chinPts, 0.016, 48, 8), mats.satinBlackTrim));

  // Front Amber Side Markers
  for (const side of [-1, 1] as const) {
    const p = evalMustang06FrontHorseshoe(side * 0.92, 0.34, Z_FRONT_WRAP);
    const marker = new THREE.Group();
    marker.name = `Mustang06_Front_Amber_Marker_${side === 1 ? 'L' : 'R'}`;
    marker.position.set(p.x + side * 0.004, p.y, p.z);
    marker.rotation.y = side * -0.09;
    marker.add(new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.024, 0.100), mats.satinBlackTrim));
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.016, 0.086), mats.amberMarker);
    lens.position.x = side * 0.002;
    marker.add(lens);
    headlightsGroup.add(marker);
  }

  return { fasciaGroup: group, headlightsGroup, beamAnchors, haloPositions };
}

/**
 * Builds the TRUE OPEN-TOP 2006 S197 Mustang GT Convertible Cockpit, Standalone Windshield Frame,
 * Symmetric Dual-Cowl Retro Dashboard, 4 Charcoal Leather Sport Seats, Folded Black Canvas Soft-Top Boot,
 * Flat Convertible Rear Trunk Deck, and 4.6L 3V V8 Engine Bay!
 */
function buildMustang06ConvertibleCabin(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Mustang06_Convertible_Cabin';

  const paint = mats.mustang06BodyPaint;
  const zWsTop = MUSTANG06_SPECS.zWindshieldTop;
  const zWsBase = MUSTANG06_SPECS.zWindshieldBase;

  // 1. Standalone Curved Tinted Convertible Windshield Glass (ZERO roof behind zWsTop!)
  const wsGeo = buildLoftedPatch(
    28,
    18,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const z = zWsTop + (zWsBase - zWsTop) * v;
      const halfW = evalMustang06WindshieldHalfWidth(z) - 0.012;
      const x = sU * halfW;
      const y = evalMustang06WindshieldCenterY(z) - 0.005 - 0.022 * absU * absU;
      const zCurve = z - 0.044 * absU * absU;
      return [x, y, zCurve];
    },
    { flipWinding: true },
  );
  const wsMesh = new THREE.Mesh(wsGeo, mats.tintedGlass);
  wsMesh.name = 'Mustang06_Convertible_Windshield';
  wsMesh.renderOrder = 2;
  group.add(wsMesh);

  // Body-Color Standalone Convertible Windshield Frame (Left A-pillar -> Top Header -> Right A-pillar!)
  const framePts: THREE.Vector3[] = [];
  // Left A-pillar rising from cowl to header
  for (let i = 0; i <= 14; i++) {
    const f = i / 14;
    const z = zWsBase + (zWsTop - zWsBase) * f;
    const hw = evalMustang06WindshieldHalfWidth(z);
    const y = evalMustang06WindshieldCenterY(z) - 0.024;
    framePts.push(new THREE.Vector3(hw, y, z - 0.042));
  }
  // Curved Top Windshield Header crossing from Left to Right
  for (let i = 1; i <= 16; i++) {
    const sU = 1 - (2 * i) / 16;
    const absU = Math.abs(sU);
    const hw = evalMustang06WindshieldHalfWidth(zWsTop);
    const y = evalMustang06WindshieldCenterY(zWsTop) - 0.002 - 0.022 * absU * absU;
    framePts.push(new THREE.Vector3(sU * hw, y, zWsTop - 0.042 * absU * absU));
  }
  // Right A-pillar descending back down to cowl
  for (let i = 1; i <= 14; i++) {
    const f = i / 14;
    const z = zWsTop + (zWsBase - zWsTop) * f;
    const hw = evalMustang06WindshieldHalfWidth(z);
    const y = evalMustang06WindshieldCenterY(z) - 0.024;
    framePts.push(new THREE.Vector3(-hw, y, z - 0.042));
  }
  const wsFrame = new THREE.Mesh(buildTrimTube(framePts, 0.024, 72, 10), paint);
  wsFrame.name = 'Mustang06_Windshield_Surround_Frame';
  wsFrame.castShadow = true;
  group.add(wsFrame);

  // Interior black header liner bar tucked cleanly below yellow windshield header + rearview mirror!
  const headerBar = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.024, 0.048), mats.satinBlackTrim);
  headerBar.position.set(0, 1.268, zWsTop - 0.018);
  group.add(headerBar);

  const mirrorStem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 8), mats.satinBlackTrim);
  mirrorStem.position.set(0, 1.24, zWsTop + 0.02);
  mirrorStem.rotation.x = 0.4;
  group.add(mirrorStem);
  const rearMirror = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.048, 0.026), mats.glossBlackPanel);
  rearMirror.position.set(0, 1.21, zWsTop + 0.005);
  group.add(rearMirror);

  // Satin-black cowl wiper grille deck between hood trailing edge & windshield base
  const cowlDeck = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.032, 0.14), mats.satinBlackTrim);
  cowlDeck.position.set(0, 0.946, 0.87);
  group.add(cowlDeck);

  // 2. Sculpted Matte-Black Woven Canvas FOLDED CONVERTIBLE SOFT-TOP STACK & TONNEAU BOOT!
  // Sits authentically behind the rear seatbacks (z ∈ [-1.18, -1.66]), rising gently above the beltline!
  const bootGeo = buildLoftedPatch(
    32,
    18,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const z = -1.66 + v * (-1.16 - -1.66); // v=0 rear trunk meet (-1.66), v=1 front cabin edge (-1.16)
      const sideAtZ = evalMustang06BodySidePoint(z, 1.0);
      const halfW = sideAtZ.x - 0.042;
      const x = sU * halfW;
      const beltY = evalMustang06BeltY(z);
      // Soft pillowed convertible top stack profile with realistic canvas folds
      const archLong = Math.sin(v * Math.PI);
      const archWidth = Math.pow(1 - Math.pow(absU, 2.8), 0.55);
      const canvasFold = 0.008 * Math.sin(v * Math.PI * 3);
      const y = beltY + 0.004 + (0.088 * archLong + canvasFold) * archWidth;
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [2.0, 1.2] },
  );
  const bootMesh = new THREE.Mesh(bootGeo, mats.convertibleSoftTop);
  bootMesh.name = 'Mustang06_Folded_Convertible_Boot';
  bootMesh.castShadow = true;
  bootMesh.receiveShadow = true;
  group.add(bootMesh);

  // Sculpted matte-black convertible side boot fairings wrapping cleanly onto rear quarter tops
  for (const side of [-1, 1] as const) {
    const bootSidePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const f = i / 12;
      const z = -1.64 + f * (-0.86 - -1.64);
      const p = evalMustang06BodySidePoint(z, 1.0);
      bootSidePts.push(new THREE.Vector3(side * (p.x - 0.036), p.y + 0.012, z));
    }
    group.add(new THREE.Mesh(buildTrimTube(bootSidePts, 0.022, 22, 8), mats.convertibleSoftTop));
  }

  // 3. Flat Classic 2006 S197 Convertible Rear Trunk Deck (z ∈ [-2.38, -1.64])
  const deckGeo = buildLoftedPatch(
    36,
    14,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const backPt = evalMustang06RearHorseshoe(sU, 1.0, Z_REAR_WRAP);
      const frontEdge = evalMustang06BodySidePoint(-1.64, 1.0);
      const xFront = sU * frontEdge.x;
      const z = backPt.z + (-1.64 - backPt.z) * v;
      const x = backPt.x + (xFront - backPt.x) * v;
      const yDeck = evalMustang06BeltY(z) + 0.016 * (1 - absU * absU);
      return [x, yDeck, z];
    },
    { flipWinding: true, uvScale: [2.2, 1.2] },
  );
  const deckMesh = new THREE.Mesh(deckGeo, paint);
  deckMesh.name = 'Mustang06_Convertible_Trunk_Deck';
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  // Rear Quarter Interior Coaming / Tonneau Caps sealing rear quarter tops cleanly
  for (const side of [-1, 1] as const) {
    const capGeo = buildLoftedPatch(
      14,
      4,
      (u, v) => {
        const z = -1.66 + u * (-0.84 - -1.66);
        const p = evalMustang06BodySidePoint(z, 1.0);
        return [side * (p.x - v * 0.14), p.y - 0.008 * v, z];
      },
      { flipWinding: side === -1 },
    );
    group.add(new THREE.Mesh(capGeo, mats.leatherCharcoal));
  }

  // 4. HIGH-DETAIL VISIBLE OPEN-TOP CONVERTIBLE 4-SEAT INTERIOR!
  // Floorpan & carpets
  const floorpan = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 4.10), mats.interiorDark);
  floorpan.position.set(0, 0.19, 0.0);
  group.add(floorpan);

  const frontBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.66, 0.08), mats.interiorDark);
  frontBulkhead.position.set(0, 0.54, 0.84);
  group.add(frontBulkhead);

  // Iconic 2006 S197 Mustang SYMMETRIC DUAL-COWL RETRO DASHBOARD!
  const dashBase = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 0.44), mats.leatherCharcoal);
  dashBase.position.set(0, 0.78, 0.56);
  group.add(dashBase);

  // Brushed aluminum retro dash fascia insert strip (signature 2006 Mustang GT interior!)
  const aluDash = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.10, 0.024), mats.chromeTrim);
  aluDash.position.set(0, 0.79, 0.335);
  group.add(aluDash);

  // Twin symmetric retro dashboard brow cowls (driver + passenger)
  for (const side of [-1, 1] as const) {
    const brow = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.54, 16, 1, false, 0, Math.PI), mats.leatherCharcoal);
    brow.rotation.z = Math.PI * 0.5;
    brow.position.set(side * 0.38, 0.88, 0.50);
    group.add(brow);
  }

  // Twin chrome-ringed retro gauge pods on driver side
  for (const gx of [0.29, 0.45]) {
    const podRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.008, 10, 22), mats.chromeTrim);
    podRing.position.set(gx, 0.84, 0.325);
    group.add(podRing);
    const podFace = new THREE.Mesh(new THREE.CircleGeometry(0.048, 18), mats.glossBlackPanel);
    podFace.position.set(gx, 0.84, 0.322);
    podFace.rotation.y = Math.PI;
    group.add(podFace);
  }

  // Classic 3-Spoke 2006 Mustang Retro Steering Wheel with brushed silver spokes
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(0.37, 0.85, 0.20);
  wheelGroup.rotation.x = -0.36;
  wheelGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.017, 12, 28), mats.leatherCharcoal));
  wheelGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.026, 20).rotateX(Math.PI * 0.5), mats.leatherCharcoal));
  for (const ang of [0, Math.PI, -Math.PI * 0.5]) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.014), mats.chromeTrim);
    spoke.position.set(Math.cos(ang) * 0.08, Math.sin(ang) * 0.08, 0);
    spoke.rotation.z = ang;
    wheelGroup.add(spoke);
  }
  group.add(wheelGroup);

  // Center Transmission Tunnel Console + 5-Speed Manual Shifter with Chrome Ball Knob
  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 1.48), mats.leatherCharcoal);
  consoleBox.position.set(0, 0.46, -0.14);
  group.add(consoleBox);

  const shiftBoot = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.08, 12), mats.satinBlackTrim);
  shiftBoot.position.set(0, 0.63, 0.10);
  group.add(shiftBoot);

  const shiftShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 8), mats.chromeTrim);
  shiftShaft.position.set(0, 0.69, 0.10);
  group.add(shiftShaft);

  const shiftKnob = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 12), mats.chromeTrim);
  shiftKnob.position.set(0, 0.75, 0.10);
  group.add(shiftKnob);

  // 4 Sculpted Charcoal Leather Sport Convertible Seats (2 Front Bucket Seats + 2 Rear Bench Buckets!)
  for (const side of [-1, 1] as const) {
    // Front high-back Mustang leather sport seat
    const fSeat = new THREE.Group();
    fSeat.position.set(side * 0.37, 0.36, -0.10);

    const fCushion = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.48), mats.leatherCharcoal);
    fSeat.add(fCushion);
    // Side thigh bolsters
    for (const bs of [-1, 1] as const) {
      const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.46), mats.leatherCharcoal);
      bolster.position.set(bs * 0.21, 0.03, 0);
      fSeat.add(bolster);
    }

    const fBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.11), mats.leatherCharcoal);
    fBack.position.set(0, 0.30, -0.22);
    fBack.rotation.x = -0.22;
    fBack.castShadow = true;
    fSeat.add(fBack);

    // Classic 2006 Mustang sculpted rounded headrest (visible above convertible beltline!)
    const fHeadrestGeo = new THREE.SphereGeometry(0.095, 16, 12);
    fHeadrestGeo.scale(1.26, 0.92, 0.56);
    const fHeadrest = new THREE.Mesh(fHeadrestGeo, mats.leatherCharcoal);
    fHeadrest.position.set(0, 0.625, -0.285);
    fHeadrest.rotation.x = -0.14;
    fHeadrest.castShadow = true;
    fSeat.add(fHeadrest);

    // Dual chrome headrest support posts
    for (const px of [-0.055, 0.055]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.08, 8), mats.chromeTrim);
      post.position.set(px, 0.54, -0.27);
      fSeat.add(post);
    }
    group.add(fSeat);

    // Rear contoured convertible seat
    const rCushion = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.12, 0.42), mats.leatherCharcoal);
    rCushion.position.set(side * 0.33, 0.37, -0.80);
    group.add(rCushion);

    const rBack = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.48, 0.11), mats.leatherCharcoal);
    rBack.position.set(side * 0.33, 0.63, -1.03);
    rBack.rotation.x = -0.20;
    group.add(rBack);
  }

  // Subtle dark interior cabin side tub walls + body-color rocker sill + black lower side skirts
  for (const side of [-1, 1] as const) {
    const sillGeo = buildLoftedPatch(
      22,
      8,
      (u, v) => {
        const z = -0.88 + (0.96 - -0.88) * u;
        const p = evalMustang06BodySidePoint(z, v * 0.09);
        return [side * p.x, p.y, z];
      },
      { flipWinding: side === 1, uvScale: [2.0, 0.25] },
    );
    applyAnalyticSideNormals(sillGeo, evalMustang06BodySidePoint, mustang06YToBodyV, side);
    group.add(new THREE.Mesh(sillGeo, paint));

    const skirtLip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.022, 1.80), mats.satinBlackTrim);
    skirtLip.position.set(side * 0.848, MUSTANG06_SPECS.rockerY + 0.004, 0.04);
    group.add(skirtLip);

    const jambStep = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.065, 1.78), mats.interiorDark);
    jambStep.position.set(side * 0.71, 0.21, 0.04);
    group.add(jambStep);

    // Lower interior door jamb posts (stay strictly below beltline so open-top convertible stays 100% open!)
    for (const pZ of [MUSTANG06_SPECS.doorFrontZStart + 0.005, MUSTANG06_SPECS.doorSplitZ, MUSTANG06_SPECS.doorRearZEnd - 0.005]) {
      const lowerPost = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.62, 0.052), mats.interiorDark);
      lowerPost.position.set(side * 0.74, 0.52, pZ);
      group.add(lowerPost);
    }
  }

  // 5. Recessed 2006 4.6L 3V V8 Modular Engine Bay (visible when Hood opens!)
  const bayPan = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.10, 1.24), mats.interiorDark);
  bayPan.position.set(0, 0.50, 1.46);
  group.add(bayPan);

  const plenum = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.66), mats.chromeTrim);
  plenum.position.set(0, 0.64, 1.44);
  group.add(plenum);

  for (const side of [-1, 1] as const) {
    const camCover = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.64), mats.satinBlackTrim);
    camCover.position.set(side * 0.30, 0.60, 1.46);
    camCover.rotation.z = side * -0.22;
    group.add(camCover);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 1.12), mats.satinBlackTrim);
    apron.position.set(side * 0.58, 0.60, 1.46);
    group.add(apron);
  }

  return group;
}

/**
 * Builds the classic 2006 S197 Mustang GT Rear Fascia + SEPARATE `Taillights_Assembly`:
 * - Iconic 2005-2009 3-BAR VERTICAL RECTANGULAR SEQUENTIAL CRIMSON LED TAILLIGHTS (3 per side)
 * - Iconic big 2006 Mustang GT circular chrome FAUX-GAS-CAP TRUNK MEDALLION dead center!
 * - Subtle low classic 2006 GT pedestal lip spoiler on the flat convertible trunk lid
 * - Classic S197 rear bumper with license plate recess, matte-black lower valance, and DUAL 3.5" CHROME EXHAUSTS!
 */
function buildMustang06Rear(mats: CarMaterials): {
  rearGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  glowAnchors: [number, number, number][];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Mustang06_Rear_Fascia';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';
  const glowAnchors: [number, number, number][] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = mats.mustang06BodyPaint;

  // 1. Upper Trunk Rim above classic 2006 taillight fascia (v ∈ [0.855, 1.0])
  const rearUpperGeo = buildLoftedPatch(
    60,
    8,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const vv = 0.855 + v * 0.145;
      const pt = evalMustang06RearHorseshoe(t, vv, Z_REAR_WRAP);
      const crown = 0.016 * (1 - absT * absT) * v;
      return [pt.x, pt.y + crown, pt.z];
    },
    { flipWinding: true, uvScale: [3.2, 0.3] },
  );
  snapHorseshoeEdgeNormals(rearUpperGeo, Z_REAR_WRAP, evalMustang06BodySidePoint, mustang06YToBodyV, 0.080);
  group.add(new THREE.Mesh(rearUpperGeo, paint));

  // 2. Classic 2006 S197 Rear Bumper & Tail Panel (100% buttery-smooth yellow clearcoat — ZERO lamp-pocket bumps!)
  const evalValanceArchV = (absT: number): number => 0.215 * (1 - smoothstep(0.46, 0.69, absT));

  const rearBumperGeo = buildLoftedPatch(
    76,
    28,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const vLow = evalValanceArchV(absT);
      const vv = vLow + v * (0.860 - vLow);
      const pt = evalMustang06RearHorseshoe(t, vv, Z_REAR_WRAP);

      // Smooth classic S197 rear license plate cove in center bumper (v ∈ [0.28, 0.56])
      const plateRecess =
        0.036 *
        (1 - smoothstep(0.15, 0.26, absT)) *
        smoothstep(0.26, 0.35, vv) *
        (1 - smoothstep(0.48, 0.58, vv));

      return [pt.x, pt.y, pt.z + plateRecess];
    },
    { flipWinding: true, uvScale: [3.2, 1.0] },
  );
  snapHorseshoeEdgeNormals(rearBumperGeo, Z_REAR_WRAP, evalMustang06BodySidePoint, mustang06YToBodyV, 0.080);
  const rearBumper = new THREE.Mesh(rearBumperGeo, paint);
  rearBumper.castShadow = true;
  rearBumper.receiveShadow = true;
  group.add(rearBumper);

  // 3. SEPARATE PART: Airtight 3D-Boxed Iconic 2006 S197 3-Bar Vertical Rectangular Crimson LED Taillights!
  // Sits cleanly 8mm proud of the smooth yellow tail panel with solid curved side walls -> ZERO z-fighting or sawtooth!
  for (const side of [-1, 1] as const) {
    const clusterGroup = new THREE.Group();
    clusterGroup.name = `Mustang06_TriBar_Cluster_${side === 1 ? 'L' : 'R'}`;

    const tMin = 0.296;
    const tMax = 0.694;
    const vMin = 0.578;
    const vMax = 0.838;
    const zBack = -0.009; // 9mm proud rearward of smooth yellow body
    const zSeat = 0.016;  // seated cleanly 16mm inside yellow body

    // Gloss-black bezel face strictly rearward (-Z -> flipWinding: side === 1)
    const bezelFaceGeo = buildLoftedPatch(
      18,
      8,
      (u, v) => {
        const aT = tMin + (tMax - tMin) * u;
        const vv = vMin + (vMax - vMin) * v;
        const p = evalMustang06RearHorseshoe(side * aT, vv, Z_REAR_WRAP);
        return [p.x, p.y, p.z + zBack];
      },
      { flipWinding: side === 1 },
    );
    clusterGroup.add(new THREE.Mesh(bezelFaceGeo, mats.glossBlackPanel));

    // Solid curved bottom & top gloss-black bezel housing walls sealing cleanly into yellow body
    for (const [vvEdge, flipWall] of [
      [vMin, side === -1],
      [vMax, side === 1],
    ] as const) {
      const hWallGeo = buildLoftedPatch(
        18,
        2,
        (u, v) => {
          const aT = tMin + (tMax - tMin) * u;
          const p = evalMustang06RearHorseshoe(side * aT, vvEdge, Z_REAR_WRAP);
          const zOff = zSeat + (zBack - zSeat) * v;
          return [p.x, p.y, p.z + zOff];
        },
        { flipWinding: flipWall },
      );
      clusterGroup.add(new THREE.Mesh(hWallGeo, mats.glossBlackPanel));
    }

    // Solid curved inner & outer gloss-black bezel housing side walls sealing cleanly into yellow body
    for (const [tEdge, flipWall] of [
      [tMin, side === 1],
      [tMax, side === -1],
    ] as const) {
      const vWallGeo = buildLoftedPatch(
        2,
        8,
        (u, v) => {
          const vv = vMin + (vMax - vMin) * v;
          const p = evalMustang06RearHorseshoe(side * tEdge, vv, Z_REAR_WRAP);
          const zOff = zSeat + (zBack - zSeat) * u;
          return [p.x, p.y, p.z + zOff];
        },
        { flipWinding: flipWall },
      );
      clusterGroup.add(new THREE.Mesh(vWallGeo, mats.glossBlackPanel));
    }

    // 3 Crisp Proud 3D-Boxed Vertical Rectangular Ruby-Crimson 2006 Mustang Taillight Bars per side!
    const barSpans: Array<[number, number]> = [
      [0.314, 0.416],
      [0.444, 0.546],
      [0.574, 0.676],
    ];
    const barV0 = 0.598;
    const barV1 = 0.818;
    for (let b = 0; b < barSpans.length; b++) {
      const [t0, t1] = barSpans[b];
      const zLensFace = zBack - 0.008;

      // Gently crowned ruby-crimson prismatic face
      const lensGeo = buildLoftedPatch(
        6,
        8,
        (u, v) => {
          const aT = t0 + (t1 - t0) * u;
          const vv = barV0 + (barV1 - barV0) * v;
          const p = evalMustang06RearHorseshoe(side * aT, vv, Z_REAR_WRAP);
          const prism = -0.008 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
          return [p.x, p.y, p.z + zLensFace + prism];
        },
        { flipWinding: side === 1 },
      );
      const lens = new THREE.Mesh(lensGeo, mats.taillightLed);
      lens.name = `Mustang06_TriBar_Lens_${side === 1 ? 'L' : 'R'}_${b + 1}`;
      clusterGroup.add(lens);

      // Solid 3D lens perimeter walls connecting each bar back cleanly to the gloss-black bezel
      for (const [vvEdge, flipW] of [
        [barV0, side === -1],
        [barV1, side === 1],
      ] as const) {
        const bWall = buildLoftedPatch(
          6,
          1,
          (u, v) => {
            const aT = t0 + (t1 - t0) * u;
            const p = evalMustang06RearHorseshoe(side * aT, vvEdge, Z_REAR_WRAP);
            return [p.x, p.y, p.z + zBack + (zLensFace - zBack) * v];
          },
          { flipWinding: flipW },
        );
        clusterGroup.add(new THREE.Mesh(bWall, mats.glossBlackPanel));
      }
      for (const [tEdge, flipW] of [
        [t0, side === 1],
        [t1, side === -1],
      ] as const) {
        const sWall = buildLoftedPatch(
          1,
          8,
          (u, v) => {
            const vv = barV0 + (barV1 - barV0) * v;
            const p = evalMustang06RearHorseshoe(side * tEdge, vv, Z_REAR_WRAP);
            return [p.x, p.y, p.z + zBack + (zLensFace - zBack) * u];
          },
          { flipWinding: flipW },
        );
        clusterGroup.add(new THREE.Mesh(sWall, mats.glossBlackPanel));
      }
    }

    taillightsGroup.add(clusterGroup);

    // Night crimson glow & halo anchor per tri-bar cluster
    const pg = evalMustang06RearHorseshoe(side * 0.495, 0.708, Z_REAR_WRAP);
    glowAnchors.push([pg.x, pg.y, pg.z - 0.14]);
    haloPositions.push([pg.x, pg.y, pg.z - 0.022]);
  }

  // Iconic Big 2006 Mustang GT Circular Chrome Faux-Gas-Cap Trunk Medallion!
  const gasCapPt = evalMustang06RearHorseshoe(0, 0.705, Z_REAR_WRAP);
  const gasCapGroup = new THREE.Group();
  gasCapGroup.name = 'Mustang06_GT_Faux_Gas_Cap';
  gasCapGroup.position.set(0, gasCapPt.y, gasCapPt.z - 0.010);

  const outerRing = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.020, 32), mats.chromeTrim);
  outerRing.rotation.x = Math.PI * 0.5;
  gasCapGroup.add(outerRing);

  const innerDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.022, 28), mats.glossBlackPanel);
  innerDisc.rotation.x = Math.PI * 0.5;
  innerDisc.position.z = -0.002;
  gasCapGroup.add(innerDisc);

  const chromeTrimRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.006, 10, 28), mats.chromeTrim);
  chromeTrimRing.position.z = -0.010;
  gasCapGroup.add(chromeTrimRing);

  const centerBar = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.014, 0.008), mats.chromeTrim);
  centerBar.position.set(0, 0, -0.013);
  gasCapGroup.add(centerBar);

  // Subtle classic vertical GT tri-bar detail inside the medallion
  for (const bx of [-0.018, 0, 0.018]) {
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.044, 0.006), mats.chromeTrim);
    vBar.position.set(bx, 0, -0.012);
    gasCapGroup.add(vBar);
  }

  taillightsGroup.add(gasCapGroup);

  // Classic Center Trunk-Lid LED Third Brake Light Strip right below trunk lip
  const chmslPt = evalMustang06RearHorseshoe(0, 0.880, Z_REAR_WRAP);
  const chmsl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.016, 0.014), mats.taillightLed);
  chmsl.position.set(0, chmslPt.y, chmslPt.z - 0.007);
  taillightsGroup.add(chmsl);

  // 4. Classic Low Body-Color 2006 Mustang GT Pedestal Trunk Spoiler (watertight closed airfoil!)
  const spoilerGroup = new THREE.Group();
  spoilerGroup.name = 'Mustang06_GT_Trunk_Spoiler';
  const evalSpoilerPt = (u: number, v: number, yOff: number): [number, number, number] => {
    const sU = u * 2 - 1;
    const absU = Math.abs(sU);
    const halfW = 0.72;
    const x = sU * halfW;
    const sweep = -0.025 * absU * absU;
    const z = -2.18 - v * 0.145 + sweep;
    const baseY = evalMustang06BeltY(-2.26) + 0.048;
    const arc = -0.012 * absU * absU + 0.008 * v;
    const thick = yOff * Math.sin(clamp01(0.15 + v * 0.75) * Math.PI);
    return [x, baseY + arc + thick, z];
  };
  const spoilerTop = new THREE.Mesh(
    buildLoftedPatch(26, 6, (u, v) => evalSpoilerPt(u, v, 0.014), { flipWinding: false }),
    paint,
  );
  spoilerTop.castShadow = true;
  spoilerGroup.add(spoilerTop);
  spoilerGroup.add(
    new THREE.Mesh(
      buildLoftedPatch(26, 6, (u, v) => evalSpoilerPt(u, v, -0.012), { flipWinding: true }),
      paint,
    ),
  );
  // Solid rear trailing edge strip
  spoilerGroup.add(
    new THREE.Mesh(
      buildLoftedPatch(26, 2, (u, v) => evalSpoilerPt(u, 1.0, -0.011 + v * 0.024), { flipWinding: true }),
      paint,
    ),
  );
  // Solid left & right spoiler endcaps closing airfoil ends watertight
  for (const [uEnd, flipCap] of [
    [0, false],
    [1, true],
  ] as const) {
    spoilerGroup.add(
      new THREE.Mesh(
        buildLoftedPatch(6, 2, (u, v) => evalSpoilerPt(uEnd, u, -0.011 + v * 0.024), { flipWinding: flipCap }),
        paint,
      ),
    );
  }
  for (const side of [-1, 1] as const) {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.052, 0.115), paint);
    ped.position.set(side * 0.44, evalMustang06BeltY(-2.25) + 0.024, -2.25);
    spoilerGroup.add(ped);
  }
  group.add(spoilerGroup);

  // 5. Classic Matte-Black Rear Lower Valance (tucked cleanly inside bumper arch — ZERO corner poke-through!) + DUAL 3.5" CHROME EXHAUSTS!
  const valanceGeo = buildLoftedPatch(
    36,
    8,
    (u, v) => {
      const t = (u * 2 - 1) * 0.665;
      const absT = Math.abs(t);
      const vTopVal = Math.max(0.015, evalValanceArchV(absT));
      const vv = 0.008 + v * Math.max(0.015, vTopVal - 0.008);
      const pt = evalMustang06RearHorseshoe(t, vv, Z_REAR_WRAP);
      return [pt.x * 0.988, pt.y, pt.z + 0.018];
    },
    { flipWinding: true },
  );
  group.add(new THREE.Mesh(valanceGeo, mats.satinBlackTrim));

  // Crisp satin-black valance boundary arch trim framing the lower diffuser cutout
  const valTrimPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const t = ((i / 32) * 2 - 1) * 0.675;
    const vv = Math.max(0.012, evalValanceArchV(Math.abs(t)));
    const pt = evalMustang06RearHorseshoe(t, vv, Z_REAR_WRAP);
    valTrimPts.push(new THREE.Vector3(pt.x * 0.996, pt.y, pt.z + 0.006));
  }
  group.add(new THREE.Mesh(buildTrimTube(valTrimPts, 0.0075, 42, 6), mats.satinBlackTrim));

  const pipeOuterGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.13, 24, 1, true);
  pipeOuterGeo.rotateX(Math.PI * 0.5);
  const pipeLipGeo = new THREE.TorusGeometry(0.044, 0.0065, 10, 24);
  const pipeInnerGeo = new THREE.CircleGeometry(0.041, 20);

  for (const side of [-1, 1] as const) {
    const exGroup = new THREE.Group();
    exGroup.name = `Mustang06_GT_Exhaust_${side === 1 ? 'L' : 'R'}`;
    const p = evalMustang06RearHorseshoe(side * 0.44, 0.12, Z_REAR_WRAP);
    exGroup.position.set(p.x, 0.242, p.z + 0.024);
    exGroup.rotation.y = side * 0.05;

    exGroup.add(new THREE.Mesh(pipeOuterGeo, mats.exhaustChrome));
    const lip = new THREE.Mesh(pipeLipGeo, mats.exhaustChrome);
    lip.position.z = -0.060;
    exGroup.add(lip);

    const bore = new THREE.Mesh(pipeInnerGeo, mats.exhaustInner);
    bore.position.z = -0.02;
    bore.rotation.y = Math.PI;
    exGroup.add(bore);

    group.add(exGroup);
  }

  // Rear Ruby-Red Side Markers
  for (const side of [-1, 1] as const) {
    const p = evalMustang06RearHorseshoe(side * 0.90, 0.34, Z_REAR_WRAP);
    const marker = new THREE.Group();
    marker.name = `Mustang06_Rear_Red_Marker_${side === 1 ? 'L' : 'R'}`;
    marker.position.set(p.x + side * 0.004, p.y, p.z);
    marker.rotation.y = side * 0.08;
    marker.add(new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.024, 0.100), mats.satinBlackTrim));
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.016, 0.086), mats.redMarker);
    lens.position.x = side * 0.002;
    marker.add(lens);
    taillightsGroup.add(marker);
  }

  return { rearGroup: group, taillightsGroup, glowAnchors, haloPositions };
}

/**
 * Builds the complete 8-Part 2006 S197 Ford Mustang GT Convertible Assembly:
 *   1. Car_Body_Main (open-top cabin, retro dual-cowl dash, 4 leather seats, folded canvas soft-top boot,
 *      radial Class-A fenders, flat convertible trunk + GT spoiler, dual exhausts, 18" chrome-lip Bullitt wheels)
 *   2. Hood_Engine_Roof (classic flat-crowned retro hood + 2006 GT center hood scoop)
 *   3. Headlights_Assembly (round retro headlamps + big round in-grille GT fog lamps + amber bumper signals)
 *   4. Taillights_Assembly (classic 2006 3-bar vertical rectangular crimson LEDs + big GT faux-gas-cap medallion)
 *   5-8. 4 separate hinged frameless convertible doors
 */
export function buildMustang06Vehicle(mats: CarMaterials): BuiltVehicleAssembly {
  const root = new THREE.Group();
  root.name = 'Apex_Mustang06_Convertible_8Parts';

  const bodyMain = new THREE.Group();
  bodyMain.name = 'Car_Body_Main';

  for (const side of [-1, 1] as const) {
    bodyMain.add(
      buildMustang06Fender(
        MUSTANG06_SPECS.doorFrontZStart + MUSTANG06_SPECS.doorGap * 0.5,
        Z_FRONT_WRAP,
        MUSTANG06_SPECS.frontAxleZ,
        MUSTANG06_SPECS.frontWheelRadius,
        MUSTANG06_SPECS.frontArchRadius,
        side,
        mats,
        `Mustang06_Front_Fender_${side === 1 ? 'Left' : 'Right'}`,
      ),
    );
  }

  for (const side of [-1, 1] as const) {
    bodyMain.add(
      buildMustang06Fender(
        Z_REAR_WRAP,
        MUSTANG06_SPECS.doorRearZEnd - MUSTANG06_SPECS.doorGap * 0.5,
        MUSTANG06_SPECS.rearAxleZ,
        MUSTANG06_SPECS.rearWheelRadius,
        MUSTANG06_SPECS.rearArchRadius,
        side,
        mats,
        `Mustang06_Rear_Quarter_${side === 1 ? 'Left' : 'Right'}`,
      ),
    );
  }

  const front = buildMustang06Front(mats);
  bodyMain.add(front.fasciaGroup);
  bodyMain.add(buildMustang06ConvertibleCabin(mats));

  const rear = buildMustang06Rear(mats);
  bodyMain.add(rear.rearGroup);

  // Classic 2006 18-Inch Deep-Dish Chrome-Lip 5-Spoke Bullitt Wheels!
  bodyMain.add(buildAllWheels(mats, MUSTANG06_WHEEL_SPECS, mats.brakeCaliper, 'bullittChrome'));

  const hoodAssembly = buildMustang06Hood(mats);

  const doorsMap = {} as Record<DoorId, THREE.Group>;
  const doorsList: THREE.Group[] = [];
  for (const spec of MUSTANG06_DOOR_SPECS) {
    const door = buildMustang06SingleDoor(spec, mats);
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
    id: 'mustang06',
    meta: VEHICLE_CATALOG.mustang06,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly: front.headlightsGroup,
    taillightsAssembly: rear.taillightsGroup,
    doorsMap,
    doorsList,
    doorSpecs: MUSTANG06_DOOR_SPECS,
    hoodHinge: MUSTANG06_HOOD_HINGE,
    hoodMaxOpenRad: -0.68,
    headlightBeamAnchors: front.beamAnchors,
    headlightHaloPositions: front.haloPositions,
    taillightGlowAnchors: rear.glowAnchors,
    taillightHaloPositions: rear.haloPositions,
    taillightHaloSize: [0.88, 0.46],
  };
}
