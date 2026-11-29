import * as THREE from 'three';
import { DoorId } from './carDimensions';
import {
  HARLEY_PART_SPECS,
  HARLEY_SPECS,
  evalHarleyTankHalfW,
  evalHarleyTankTopY,
} from './harleySpecs';
import { CarMaterials } from './materials';
import { buildLoftedPatch, buildTrimTube } from './surfaceLoft';
import { BuiltVehicleAssembly, LightAnchor, VEHICLE_CATALOG } from './vehicleTypes';

function createRoundedRectExtrude(
  width: number,
  height: number,
  cornerR: number,
  depth: number,
  bevel = 0.006,
  curveSegments = 12,
): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(cornerR, hw * 0.9, hh * 0.9);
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
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments,
  });
  geo.center();
  return geo;
}

/**
 * Creates the iconic Harley Softail organic capsule/teardrop primary belt-drive cover shape
 * using smooth tangent circular arcs (large rear clutch lobe tapering smoothly to front sprocket lobe).
 */
function createOrganicPrimaryCoverGeo(depth: number, bevel: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const rRear = 0.114;
  const rFront = 0.082;
  const xRear = -0.155; // rear clutch center (in 2D shape X -> rotated to -Z)
  const xFront = 0.145; // front engine sprocket center (rotated to +Z)
  const dx = xFront - xRear;
  const alpha = Math.asin((rRear - rFront) / dx);

  // Smooth tangent outer envelope around front & rear circular lobes
  shape.absarc(xFront, 0, rFront, -Math.PI * 0.5 + alpha, Math.PI * 0.5 - alpha, false);
  shape.absarc(xRear, 0, rRear, Math.PI * 0.5 - alpha, Math.PI * 1.5 + alpha, false);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 20,
  });
  geo.center();
  geo.rotateY(-Math.PI * 0.5);
  return geo;
}

function createHollowDisc(
  outerR: number,
  innerR: number,
  thickness: number,
  segments = 36,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: segments,
  });
  geo.center();
  geo.rotateY(Math.PI * 0.5);
  return geo;
}

/**
 * Builds an authentic fat American cruiser wheel (16" fat front or 240mm steamroller rear)
 * with clean stripe-free vulcanized cruiser rubber carcass, subtle crown tread grooves,
 * milled chrome/black 9-spoke turbine rim, floating stainless brake rotor with bobbins,
 * and wide toothed chrome rear belt-drive pulley.
 */
function buildCruiserWheel(
  radius: number,
  width: number,
  rimRadius: number,
  isFront: boolean,
  rubberMat: THREE.MeshStandardMaterial,
  grooveMat: THREE.MeshStandardMaterial,
  mats: CarMaterials,
): THREE.Group {
  const wheel = new THREE.Group();
  wheel.name = isFront ? 'Harley_Front_Wheel' : 'Harley_Rear_Wheel';

  // 1. Fat Rounded Cruiser Tire Carcass (Clean dark vulcanized rubber — ZERO UV pie-slice stripes!)
  const profilePts: THREE.Vector2[] = [];
  const halfW = width * 0.5;
  const beadR = rimRadius - 0.004;
  const steps = 26;
  profilePts.push(new THREE.Vector2(beadR, -halfW * 0.86));
  for (let i = 0; i <= steps; i++) {
    const t = -1 + (2 * i) / steps;
    const absT = Math.abs(t);
    const radialFactor = Math.pow(Math.max(0, Math.cos(absT * Math.PI * 0.5)), 0.40);
    const r = beadR + (radius - beadR) * radialFactor;
    profilePts.push(new THREE.Vector2(r, t * halfW));
  }
  profilePts.push(new THREE.Vector2(beadR, halfW * 0.86));

  const tireGeo = new THREE.LatheGeometry(profilePts, 48);
  tireGeo.rotateZ(Math.PI * 0.5);
  tireGeo.computeVertexNormals();
  const tireMesh = new THREE.Mesh(tireGeo, rubberMat);
  tireMesh.castShadow = true;
  tireMesh.receiveShadow = true;
  wheel.add(tireMesh);

  // Subtle molded sidewall contour bead rings & circumferential center tread water-channel rings
  for (const side of [-1, 1] as const) {
    const swRing = new THREE.Mesh(
      new THREE.TorusGeometry(rimRadius + (radius - rimRadius) * 0.48, 0.0032, 6, 42),
      grooveMat,
    );
    swRing.rotation.y = Math.PI * 0.5;
    swRing.position.x = side * (halfW * 0.94);
    wheel.add(swRing);

    const treadGroove = new THREE.Mesh(
      new THREE.TorusGeometry(radius - 0.001, 0.0035, 6, 44),
      grooveMat,
    );
    treadGroove.rotation.y = Math.PI * 0.5;
    treadGroove.position.x = side * (halfW * 0.24);
    wheel.add(treadGroove);
  }

  // 2. Gleaming Chrome Open Rim Barrel + Stepped Machined Rim Lips
  const barrelGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, width * 0.80, 40, 1, true);
  barrelGeo.rotateZ(Math.PI * 0.5);
  const chromeDouble = mats.chromeTrim.clone();
  chromeDouble.side = THREE.DoubleSide;
  wheel.add(new THREE.Mesh(barrelGeo, chromeDouble));

  const innerWellGeo = new THREE.CylinderGeometry(rimRadius - 0.014, rimRadius - 0.014, width * 0.54, 36, 1, true);
  innerWellGeo.rotateZ(Math.PI * 0.5);
  const darkRim = mats.satinBlackTrim.clone();
  darkRim.side = THREE.DoubleSide;
  wheel.add(new THREE.Mesh(innerWellGeo, darkRim));

  for (const side of [-1, 1] as const) {
    const lip = new THREE.Mesh(new THREE.TorusGeometry(rimRadius - 0.003, 0.013, 10, 44), mats.chromeTrim);
    lip.rotation.y = Math.PI * 0.5;
    lip.position.x = side * (width * 0.39);
    wheel.add(lip);
  }

  // 3. Machined Satin-Black & Chrome 9-Spoke Classic Cruiser Turbine Wheel Hub & Tapered Spokes
  const hubGeo = new THREE.CylinderGeometry(0.058, 0.058, width * 0.72, 24);
  hubGeo.rotateZ(Math.PI * 0.5);
  wheel.add(new THREE.Mesh(hubGeo, mats.chromeTrim));

  const axleCapGeo = new THREE.CylinderGeometry(0.022, 0.022, width * 0.94, 16);
  axleCapGeo.rotateZ(Math.PI * 0.5);
  wheel.add(new THREE.Mesh(axleCapGeo, mats.chromeTrim));

  const spokeLen = rimRadius - 0.052;
  const spokeCount = 9;
  for (let i = 0; i < spokeCount; i++) {
    const ang = (i * Math.PI * 2) / spokeCount;
    const rMid = 0.050 + spokeLen * 0.5;

    // Tapered milled black/chrome contrast cruiser spoke
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.028, spokeLen, 0.020), mats.satinBlackTrim);
    spoke.position.set(0, Math.cos(ang) * rMid, Math.sin(ang) * rMid);
    spoke.rotation.x = ang;
    wheel.add(spoke);

    for (const side of [-1, 1] as const) {
      const milledFace = new THREE.Mesh(new THREE.BoxGeometry(0.005, spokeLen * 0.94, 0.013), mats.chromeTrim);
      milledFace.position.set(side * 0.014, Math.cos(ang) * rMid, Math.sin(ang) * rMid);
      milledFace.rotation.x = ang;
      wheel.add(milledFace);
    }
  }

  // 4. Open-Center Floating Drilled Stainless Brake Rotor with Carrier Bobbins & Chrome Rear Belt Pulley
  if (isFront) {
    const rx = 0.082;
    const disc = new THREE.Mesh(createHollowDisc(0.154, 0.106, 0.006, 40), mats.brakeRotor);
    disc.position.x = rx;
    wheel.add(disc);

    const carrier = new THREE.Mesh(createHollowDisc(0.108, 0.068, 0.007, 28), mats.satinBlackTrim);
    carrier.position.x = rx;
    wheel.add(carrier);

    for (let s = 0; s < 6; s++) {
      const ang = (s * Math.PI * 2) / 6;
      const bobbin = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.011, 12), mats.chromeTrim);
      bobbin.rotation.z = Math.PI * 0.5;
      bobbin.position.set(rx, Math.cos(ang) * 0.106, Math.sin(ang) * 0.106);
      wheel.add(bobbin);
    }
  } else {
    // Rear Right (-X): 292mm stainless rear brake disc + floating carrier
    const rx = -0.128;
    const disc = new THREE.Mesh(createHollowDisc(0.146, 0.098, 0.006, 38), mats.brakeRotor);
    disc.position.x = rx;
    wheel.add(disc);
    const carrier = new THREE.Mesh(createHollowDisc(0.100, 0.065, 0.007, 26), mats.satinBlackTrim);
    carrier.position.x = rx;
    wheel.add(carrier);

    // Rear Left (+X): Wide machined chrome & black Harley toothed belt-drive sprocket pulley!
    const px = 0.128;
    const pulleyOuter = new THREE.Mesh(createHollowDisc(0.144, 0.114, 0.026, 44), mats.chromeTrim);
    pulleyOuter.position.x = px;
    wheel.add(pulleyOuter);
    const pulleyInner = new THREE.Mesh(createHollowDisc(0.114, 0.068, 0.016, 30), mats.satinBlackTrim);
    pulleyInner.position.x = px;
    wheel.add(pulleyInner);
    for (let b = 0; b < 5; b++) {
      const ang = (b * Math.PI * 2) / 5;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.022, 10), mats.chromeTrim);
      bolt.rotation.z = Math.PI * 0.5;
      bolt.position.set(px + 0.004, Math.cos(ang) * 0.088, Math.sin(ang) * 0.088);
      wheel.add(bolt);
    }
  }

  return wheel;
}

/**
 * Builds the 31-degree laid-back raked Chrome Front Fork Assembly, Wide Billet Triple Clamps,
 * Iconic Fat-Boy Upper Chrome Fork Shroud Cans, Swept Chrome Mini-Ape Bars with Hydraulic Cables,
 * Round Chrome Mirrors, Steerable Deep-Valanced Front Fender, & 7" Chrome Daymaker LED Headlamp!
 */
function buildCruiserFrontEnd(
  rubberMat: THREE.MeshStandardMaterial,
  grooveMat: THREE.MeshStandardMaterial,
  mats: CarMaterials,
): {
  steeringHeadHolder: THREE.Group;
  steeringPivot: THREE.Group;
  frontFenderGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  beamAnchors: LightAnchor[];
  haloPositions: [number, number, number][];
} {
  const { steeringHeadY, steeringHeadZ, rakeRad, forkSpacingHalfX, frontWheelRadius, frontAxleZ } = HARLEY_SPECS;

  const steeringHeadHolder = new THREE.Group();
  steeringHeadHolder.name = 'Cruiser_Steering_Head_Holder';
  steeringHeadHolder.position.set(0, steeringHeadY, steeringHeadZ);
  steeringHeadHolder.rotation.x = -rakeRad;

  const steeringPivot = new THREE.Group();
  steeringPivot.name = 'Cruiser_Steering_Pivot';
  steeringHeadHolder.add(steeringPivot);

  const dyWorld = frontWheelRadius - steeringHeadY;
  const dzWorld = frontAxleZ - steeringHeadZ;
  const axleLocalY = dyWorld * Math.cos(rakeRad) - dzWorld * Math.sin(rakeRad);
  const axleLocalZ = dyWorld * Math.sin(rakeRad) + dzWorld * Math.cos(rakeRad);

  // 1. Wide Sculpted Polished Chrome Triple Trees + Iconic Fat-Boy Upper Chrome Fork Shrouds ("Beer Cans")!
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.26, 18), mats.chromeTrim);
  stem.position.set(0, -0.05, 0);
  steeringPivot.add(stem);

  // Gleaming center chrome stem nut crowning the upper triple clamp
  const stemNut = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.018, 6), mats.chromeTrim);
  stemNut.position.set(0, 0.075, 0);
  steeringPivot.add(stemNut);

  for (const [cy, thick] of [
    [0.055, 0.028],
    [-0.148, 0.036],
  ] as const) {
    const treeGeo = createRoundedRectExtrude(forkSpacingHalfX * 2 + 0.082, 0.092, 0.028, thick, 0.005);
    treeGeo.rotateX(Math.PI * 0.5);
    const tree = new THREE.Mesh(treeGeo, mats.chromeTrim);
    tree.position.set(0, cy, axleLocalZ * 0.6);
    steeringPivot.add(tree);
  }

  for (const side of [-1, 1] as const) {
    const fx = side * forkSpacingHalfX;

    // Upper gleaming chrome Fat-Boy shrouded fork covers with stepped lower collar
    const upperShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.034, 0.31, 22), mats.chromeTrim);
    upperShroud.position.set(fx, -0.078, axleLocalZ);
    upperShroud.castShadow = true;
    steeringPivot.add(upperShroud);

    const dustSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.030, 0.024, 20), mats.satinBlackTrim);
    dustSeal.position.set(fx, -0.455, axleLocalZ);
    steeringPivot.add(dustSeal);

    // Mid gleaming chrome inner telescopic stanchion tube
    const midTube = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.32, 20), mats.chromeTrim);
    midTube.position.set(fx, -0.34, axleLocalZ);
    steeringPivot.add(midTube);

    // Fat polished billet chrome lower fork slider leg tapering cleanly down to front axle
    const lowerLen = Math.abs(axleLocalY) - 0.37;
    const lowerSlider = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.027, lowerLen, 22), mats.chromeTrim);
    lowerSlider.position.set(fx, axleLocalY + lowerLen * 0.5 - 0.01, axleLocalZ);
    lowerSlider.castShadow = true;
    steeringPivot.add(lowerSlider);

    // Chrome axle nut cap + lower amber fork reflector strip (authentic US-spec Harley detail!)
    const axleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.032, 16), mats.chromeTrim);
    axleCap.rotation.z = Math.PI * 0.5;
    axleCap.position.set(fx + side * 0.024, axleLocalY, axleLocalZ);
    steeringPivot.add(axleCap);

    const reflector = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.068, 0.018), mats.amberMarker);
    reflector.position.set(fx + side * 0.031, axleLocalY + 0.11, axleLocalZ);
    steeringPivot.add(reflector);
  }

  // Left-side 4-piston sculpted black/silver cruiser front brake caliper
  const caliperGeo = createRoundedRectExtrude(0.044, 0.112, 0.014, 0.064, 0.006);
  const caliper = new THREE.Mesh(caliperGeo, mats.satinBlackTrim);
  caliper.position.set(0.095, axleLocalY + 0.045, axleLocalZ - 0.116);
  caliper.rotation.x = 0.28;
  steeringPivot.add(caliper);

  // 2. Pulled-Back Chrome Risers + Wide Swept Cruiser Mini-Ape Bars + Switchgear + Braided Cables + Mirrors!
  for (const side of [-1, 1] as const) {
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.115, 16), mats.chromeTrim);
    riser.position.set(side * 0.056, 0.116, axleLocalZ - 0.01);
    steeringPivot.add(riser);

    const riserClampCap = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.024, 14), mats.chromeTrim);
    riserClampCap.rotation.z = Math.PI * 0.5;
    riserClampCap.position.set(side * 0.056, 0.168, axleLocalZ - 0.01);
    steeringPivot.add(riserClampCap);

    // Swept chrome cruiser bar curving up, out, and back toward the low rider seat!
    const barPts = [
      new THREE.Vector3(0, 0.165, axleLocalZ - 0.01),
      new THREE.Vector3(side * 0.14, 0.186, axleLocalZ - 0.02),
      new THREE.Vector3(side * 0.28, 0.255, axleLocalZ - 0.09),
      new THREE.Vector3(side * HARLEY_SPECS.handlebarHalfW, 0.245, axleLocalZ - 0.20),
    ];
    steeringPivot.add(new THREE.Mesh(buildTrimTube(barPts, 0.015, 20, 12, false), mats.chromeTrim));

    // Black ergonomic switchgear control pod & hydraulic brake/clutch master cylinder
    const switchPod = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.046, 0.048), mats.satinBlackTrim);
    switchPod.position.set(side * 0.285, 0.254, axleLocalZ - 0.092);
    steeringPivot.add(switchPod);

    // Graceful braided hydraulic brake/clutch cable sweeping down from switchgear to lower triple clamp!
    const cablePts = [
      new THREE.Vector3(side * 0.275, 0.236, axleLocalZ - 0.085),
      new THREE.Vector3(side * 0.21, 0.11, axleLocalZ - 0.04),
      new THREE.Vector3(side * 0.10, -0.05, axleLocalZ - 0.01),
      new THREE.Vector3(side * 0.05, -0.15, axleLocalZ * 0.5),
    ];
    steeringPivot.add(new THREE.Mesh(buildTrimTube(cablePts, 0.0042, 14, 6, false), mats.hardtopMatteBlack));

    // Knurled black rubber cruiser grip with chrome end cap & collar
    const gripStart = new THREE.Vector3(side * 0.305, 0.253, axleLocalZ - 0.108);
    const gripEnd = new THREE.Vector3(side * (HARLEY_SPECS.handlebarHalfW - 0.008), 0.245, axleLocalZ - 0.195);
    steeringPivot.add(new THREE.Mesh(buildTrimTube([gripStart, gripEnd], 0.0195, 10, 12, false), mats.hardtopMatteBlack));

    const gripCap = new THREE.Mesh(new THREE.SphereGeometry(0.0195, 14, 10), mats.chromeTrim);
    gripCap.position.copy(gripEnd);
    steeringPivot.add(gripCap);

    // Swept chrome brake & clutch levers
    const leverPts = [
      new THREE.Vector3(side * 0.28, 0.248, axleLocalZ - 0.072),
      new THREE.Vector3(side * 0.35, 0.244, axleLocalZ - 0.094),
      new THREE.Vector3(side * 0.41, 0.240, axleLocalZ - 0.145),
    ];
    steeringPivot.add(new THREE.Mesh(buildTrimTube(leverPts, 0.006, 10, 8, false), mats.chromeTrim));

    // Classic Round Chrome Stalk Mirrors rising cleanly above switchgear
    const mirrorStalk = [
      new THREE.Vector3(side * 0.278, 0.272, axleLocalZ - 0.095),
      new THREE.Vector3(side * 0.322, 0.358, axleLocalZ - 0.10),
      new THREE.Vector3(side * 0.382, 0.398, axleLocalZ - 0.115),
    ];
    steeringPivot.add(new THREE.Mesh(buildTrimTube(mirrorStalk, 0.0055, 10, 8, false), mats.chromeTrim));

    const mirrorCup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.018, 24), mats.chromeTrim);
    mirrorCup.rotation.x = Math.PI * 0.5 + rakeRad;
    mirrorCup.rotation.z = side * -0.18;
    mirrorCup.position.set(side * 0.396, 0.404, axleLocalZ - 0.115);
    steeringPivot.add(mirrorCup);

    // Classic Chrome Bullet Amber Turn Signals hung cleanly beneath the cruiser handlebars!
    const bulletHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.054, 18), mats.chromeTrim);
    bulletHousing.rotation.x = Math.PI * 0.5 + rakeRad;
    bulletHousing.position.set(side * 0.245, 0.205, axleLocalZ - 0.065);
    steeringPivot.add(bulletHousing);

    const bulletLens = new THREE.Mesh(new THREE.SphereGeometry(0.0195, 14, 10), mats.amberMarker);
    bulletLens.position.set(
      side * 0.245,
      0.205 + Math.sin(rakeRad) * 0.026,
      axleLocalZ - 0.065 + Math.cos(rakeRad) * 0.026,
    );
    steeringPivot.add(bulletLens);
  }

  // 3. Fat 16" Front Cruiser Wheel + Separate Steerable Deep-Valanced Vivid Black Front Fender!
  const frontWheelHolder = new THREE.Group();
  frontWheelHolder.position.set(0, axleLocalY, axleLocalZ);
  frontWheelHolder.rotation.x = rakeRad;
  frontWheelHolder.add(
    buildCruiserWheel(
      HARLEY_SPECS.frontWheelRadius,
      HARLEY_SPECS.frontTireWidth,
      HARLEY_SPECS.frontRimRadius,
      true,
      rubberMat,
      grooveMat,
      mats,
    ),
  );
  steeringPivot.add(frontWheelHolder);

  // Separate Detachable Deep-Valanced Steel Front Fender (`Cruiser_Front_Fender`) mounted to frontWheelHolder
  // so it steers in 100% lockstep with the raked front forks & fat 16" front tire!
  const frontFenderGroup = new THREE.Group();
  frontFenderGroup.name = 'Cruiser_Front_Fender';

  const paintDouble = mats.harleyVividBlack.clone();
  paintDouble.side = THREE.DoubleSide;
  const fR = HARLEY_SPECS.frontWheelRadius + 0.020;
  const fFenderGeo = buildLoftedPatch(
    26,
    14,
    (u, v) => {
      const ang = -0.84 + 1.72 * u;
      const s = v * 2 - 1;
      const halfSpan = 0.088;
      const x = s * halfSpan;
      const skirtDrop = 0.048 * Math.pow(Math.abs(s), 1.6);
      const r = fR - skirtDrop;
      return [x, Math.cos(ang) * r, Math.sin(ang) * r];
    },
    { flipWinding: false },
  );
  const frontFenderMesh = new THREE.Mesh(fFenderGeo, paintDouble);
  frontFenderMesh.castShadow = true;
  frontFenderGroup.add(frontFenderMesh);

  // Heritage Orange Center Pinstripe + Chrome Fender Side-Mount Brackets linking fender to lower fork sliders
  const fenderStripePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const ang = -0.74 + (1.48 * i) / 16;
    fenderStripePts.push(new THREE.Vector3(0, Math.cos(ang) * (fR + 0.0035), Math.sin(ang) * (fR + 0.0035)));
  }
  frontFenderGroup.add(new THREE.Mesh(buildTrimTube(fenderStripePts, 0.0045, 18, 6, false), mats.harleyOrangeAccent));

  for (const side of [-1, 1] as const) {
    const fBracket = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.14, 0.042), mats.chromeTrim);
    fBracket.position.set(side * 0.092, 0.24, -0.02);
    frontFenderGroup.add(fBracket);
  }
  frontWheelHolder.add(frontFenderGroup);

  // 4. SEPARATE PART: Iconic Big 7-Inch Chrome Bullet Daymaker LED Headlamp (`Headlights_Assembly`)!
  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';

  const lampY = 0.855;
  const lampZ = 0.675;

  // Classic deep chrome bullet bucket shell with top visor brow
  const bucket = new THREE.Mesh(
    new THREE.SphereGeometry(0.104, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
    mats.chromeTrim,
  );
  bucket.rotation.x = -Math.PI * 0.5;
  bucket.scale.set(1.0, 1.38, 1.0);
  bucket.position.set(0, lampY, lampZ);
  bucket.castShadow = true;
  headlightsGroup.add(bucket);

  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.014, 14, 36), mats.chromeTrim);
  bezel.position.set(0, lampY, lampZ + 0.032);
  headlightsGroup.add(bezel);

  // Dark Daymaker optical reflector + glowing LED halo ring + twin stacked D-projector lenses!
  const backDisc = new THREE.Mesh(new THREE.CircleGeometry(0.092, 30), mats.interiorDark);
  backDisc.position.set(0, lampY, lampZ + 0.025);
  headlightsGroup.add(backDisc);

  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.083, 0.0068, 10, 36), mats.headlightLed);
  haloRing.position.set(0, lampY, lampZ + 0.034);
  headlightsGroup.add(haloRing);

  for (const py of [0.030, -0.028]) {
    const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.004, 8, 20), mats.chromeTrim);
    lensRing.position.set(0, lampY + py, lampZ + 0.034);
    headlightsGroup.add(lensRing);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.014, 20), mats.headlightLed);
    lens.rotation.x = Math.PI * 0.5;
    lens.position.set(0, lampY + py, lampZ + 0.032);
    headlightsGroup.add(lens);
  }

  const glassCover = new THREE.Mesh(new THREE.CircleGeometry(0.096, 30), mats.clearHeadlampGlass);
  glassCover.position.set(0, lampY, lampZ + 0.044);
  headlightsGroup.add(glassCover);

  const beamAnchors: LightAnchor[] = [{ position: [0, lampY, lampZ + 0.06], target: [0, 0.04, 6.8] }];
  const haloPositions: [number, number, number][] = [[0, lampY, lampZ + 0.06]];

  return {
    steeringHeadHolder,
    steeringPivot,
    frontFenderGroup,
    headlightsGroup,
    beamAnchors,
    haloPositions,
  };
}

/**
 * Builds the Classic Softail Tubular Steel Cradle Frame, Sculpted 45° Air-Cooled
 * Milwaukee-Eight 114 V-Twin Engine (beveled oval cooling fins, domed chrome rocker boxes,
 * 4 chrome pushrods + flared tappet blocks, spark-plug wires, finned front oil cooler),
 * Organic Capsule Chrome Primary Drive Cover with 5-Bolt Derby Clutch Cover,
 * Flush Gloss-Black Softail Side Covers, 240mm Rear Wheel, Forward Highway Footboards,
 * Chrome Kickstand, AND Separate Staggered 45° Slash-Cut Shotgun Chrome Exhaust!
 */
function buildCruiserChassisAndVTwin(
  rubberMat: THREE.MeshStandardMaterial,
  grooveMat: THREE.MeshStandardMaterial,
  mats: CarMaterials,
): {
  chassisGroup: THREE.Group;
  exhaustGroup: THREE.Group;
  kickstandPivot: THREE.Group;
} {
  const chassisGroup = new THREE.Group();
  chassisGroup.name = 'Cruiser_Frame_VTwin_Drivetrain';

  const { rearAxleZ, rearWheelRadius, rearTireWidth, rearRimRadius, vTwinCrankY, vTwinCrankZ, vTwinHalfAngleRad } =
    HARLEY_SPECS;

  // 1. Fat 240mm Steamroller Rear Cruiser Wheel
  const rearWheel = buildCruiserWheel(
    rearWheelRadius,
    rearTireWidth,
    rearRimRadius,
    false,
    rubberMat,
    grooveMat,
    mats,
  );
  rearWheel.position.set(0, rearWheelRadius, rearAxleZ);
  chassisGroup.add(rearWheel);

  // 2. Heavy Black Tubular Steel Softail Double-Downtube Cradle Frame + Triangular Softail Swingarm
  const neckTube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.23, 20), mats.satinBlackTrim);
  neckTube.position.set(0, HARLEY_SPECS.steeringHeadY - 0.04, HARLEY_SPECS.steeringHeadZ - 0.015);
  neckTube.rotation.x = -HARLEY_SPECS.rakeRad;
  chassisGroup.add(neckTube);

  const backbonePts = [
    new THREE.Vector3(0, 0.85, 0.44),
    new THREE.Vector3(0, 0.76, 0.12),
    new THREE.Vector3(0, 0.59, -0.20),
  ];
  chassisGroup.add(new THREE.Mesh(buildTrimTube(backbonePts, 0.026, 14, 10, false), mats.satinBlackTrim));

  // Front Finned Vertical Oil Cooler tucked cleanly between the twin front steel frame downtubes!
  const oilCooler = new THREE.Mesh(createRoundedRectExtrude(0.155, 0.21, 0.018, 0.038, 0.005), mats.satinBlackTrim);
  oilCooler.position.set(0, 0.42, 0.435);
  oilCooler.rotation.x = -0.14;
  chassisGroup.add(oilCooler);

  const coolerGrille = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.175, 0.012), mats.honeycombGrille);
  coolerGrille.position.set(0, 0.42, 0.456);
  coolerGrille.rotation.x = -0.14;
  chassisGroup.add(coolerGrille);

  for (const side of [-1, 1] as const) {
    // Classic wide double steel downtubes sweeping down in front of the V-Twin & underneath crankcase
    const cradlePts = [
      new THREE.Vector3(side * 0.048, 0.83, 0.44),
      new THREE.Vector3(side * 0.105, 0.55, 0.45),
      new THREE.Vector3(side * 0.115, 0.20, 0.34),
      new THREE.Vector3(side * 0.125, 0.19, -0.26),
      new THREE.Vector3(side * 0.130, 0.56, -0.32),
    ];
    chassisGroup.add(new THREE.Mesh(buildTrimTube(cradlePts, 0.019, 26, 10, false), mats.satinBlackTrim));

    // Iconic Triangular Softail Rigid-Look Rear Swingarm (classic hardtail silhouette!)
    const upperSwPts = [
      new THREE.Vector3(side * 0.140, 0.54, -0.30),
      new THREE.Vector3(side * 0.158, rearWheelRadius + 0.015, rearAxleZ),
    ];
    const lowerSwPts = [
      new THREE.Vector3(side * 0.140, 0.21, -0.28),
      new THREE.Vector3(side * 0.158, rearWheelRadius - 0.015, rearAxleZ),
    ];
    chassisGroup.add(new THREE.Mesh(buildTrimTube(upperSwPts, 0.018, 12, 10, false), mats.satinBlackTrim));
    chassisGroup.add(new THREE.Mesh(buildTrimTube(lowerSwPts, 0.018, 12, 10, false), mats.satinBlackTrim));

    // Gleaming Chrome Rear Axle Block
    const axleBlock = new THREE.Mesh(createRoundedRectExtrude(0.036, 0.058, 0.010, 0.072, 0.004), mats.chromeTrim);
    axleBlock.position.set(side * 0.158, rearWheelRadius, rearAxleZ);
    chassisGroup.add(axleBlock);

    // Classic Chrome Rider Forward-Control Footboards with Rubber Anti-Slip Pads & Shift/Brake Levers!
    const boardBracket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.036), mats.chromeTrim);
    boardBracket.position.set(side * 0.18, 0.25, 0.36);
    chassisGroup.add(boardBracket);

    const boardTrim = new THREE.Mesh(createRoundedRectExtrude(0.104, 0.012, 0.025, 0.255, 0.003), mats.chromeTrim);
    boardTrim.position.set(side * 0.245, 0.248, 0.36);
    boardTrim.rotation.x = -0.14;
    chassisGroup.add(boardTrim);

    const footboard = new THREE.Mesh(createRoundedRectExtrude(0.090, 0.014, 0.020, 0.235, 0.003), mats.hardtopMatteBlack);
    footboard.position.set(side * 0.245, 0.258, 0.36);
    footboard.rotation.x = -0.14;
    chassisGroup.add(footboard);

    // Chrome foot toe-pedal (shift lever left / rear brake pedal right)
    const pedalArm = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.095, 10), mats.chromeTrim);
    pedalArm.rotation.x = Math.PI * 0.5 - 0.35;
    pedalArm.position.set(side * 0.22, 0.305, 0.45);
    chassisGroup.add(pedalArm);

    const pedalPeg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.055, 12), mats.hardtopMatteBlack);
    pedalPeg.rotation.z = Math.PI * 0.5;
    pedalPeg.position.set(side * 0.248, 0.322, 0.495);
    chassisGroup.add(pedalPeg);
  }

  // Sculpted Flush Gloss-Black Softail Horseshoe Oil Tank & Side Covers tucked strictly INSIDE the frame triangle!
  const oilTankGeo = createRoundedRectExtrude(0.228, 0.215, 0.058, 0.245, 0.018);
  const oilTank = new THREE.Mesh(oilTankGeo, mats.harleyVividBlack);
  oilTank.position.set(0, 0.475, -0.31);
  oilTank.castShadow = true;
  chassisGroup.add(oilTank);

  // Subtle curved chrome Softail side-cover trim accent + chrome oil dipstick cap on right side
  for (const side of [-1, 1] as const) {
    const sideAccent = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, 0.165), mats.chromeTrim);
    sideAccent.position.set(side * 0.128, 0.535, -0.31);
    chassisGroup.add(sideAccent);
  }

  const oilCap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.020, 16), mats.chromeTrim);
  oilCap.position.set(-0.088, 0.596, -0.27);
  chassisGroup.add(oilCap);

  // Wide Kevlar Black Belt Final Drive running cleanly on left side (+X) to rear pulley!
  const beltUpper = buildTrimTube(
    [new THREE.Vector3(0.130, 0.41, -0.18), new THREE.Vector3(0.128, rearWheelRadius + 0.132, rearAxleZ)],
    0.011,
    10,
    6,
    false,
  );
  const beltLower = buildTrimTube(
    [new THREE.Vector3(0.130, 0.28, -0.18), new THREE.Vector3(0.128, rearWheelRadius - 0.132, rearAxleZ)],
    0.011,
    10,
    6,
    false,
  );
  chassisGroup.add(new THREE.Mesh(beltUpper, mats.hardtopMatteBlack));
  chassisGroup.add(new THREE.Mesh(beltLower, mats.hardtopMatteBlack));

  // 3. ICONIC 45-DEGREE AIR-COOLED MILWAUKEE-EIGHT 114 V-TWIN ENGINE!
  // Sculpted black wrinkle-finish crankcase & 6-speed Cruise Drive transmission housing
  const crankcase = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.235, 28), mats.satinBlackTrim);
  crankcase.rotation.z = Math.PI * 0.5;
  crankcase.position.set(0, vTwinCrankY, vTwinCrankZ);
  crankcase.castShadow = true;
  chassisGroup.add(crankcase);

  const gearbox = new THREE.Mesh(createRoundedRectExtrude(0.215, 0.205, 0.042, 0.235, 0.012), mats.satinBlackTrim);
  gearbox.position.set(0, 0.32, -0.12);
  chassisGroup.add(gearbox);

  // Chrome 6-speed top transmission cover visible on right side behind rear cylinder
  const transTopChrome = new THREE.Mesh(createRoundedRectExtrude(0.175, 0.032, 0.024, 0.155, 0.008), mats.chromeTrim);
  transTopChrome.position.set(0, 0.435, -0.15);
  chassisGroup.add(transTopChrome);

  // ORGANIC TEARDROP-CAPSULE CHROME PRIMARY BELT-DRIVE COVER (Left side +X — iconic Softail profile!)
  const primaryBacking = new THREE.Mesh(createOrganicPrimaryCoverGeo(0.044, 0.014), mats.satinBlackTrim);
  primaryBacking.position.set(0.126, 0.325, -0.015);
  chassisGroup.add(primaryBacking);

  const primaryCover = new THREE.Mesh(createOrganicPrimaryCoverGeo(0.042, 0.020), mats.chromeTrim);
  primaryCover.position.set(0.146, 0.325, -0.015);
  primaryCover.castShadow = true;
  chassisGroup.add(primaryCover);

  // Stepped Machined Chrome & Dark-Slate 5-Bolt Harley Derby Clutch Cover on rear lobe!
  const derbyX = 0.184;
  const derbyZ = -0.168;
  const derbyOuterRim = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.098, 0.020, 32), mats.chromeTrim);
  derbyOuterRim.rotation.z = Math.PI * 0.5;
  derbyOuterRim.position.set(derbyX, 0.325, derbyZ);
  chassisGroup.add(derbyOuterRim);

  const derbyRecess = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.023, 28), mats.satinBlackTrim);
  derbyRecess.rotation.z = Math.PI * 0.5;
  derbyRecess.position.set(derbyX + 0.003, 0.325, derbyZ);
  chassisGroup.add(derbyRecess);

  const derbyInnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.0045, 8, 28), mats.chromeTrim);
  derbyInnerRing.rotation.y = Math.PI * 0.5;
  derbyInnerRing.position.set(derbyX + 0.015, 0.325, derbyZ);
  chassisGroup.add(derbyInnerRing);

  // 5 gleaming chrome perimeter fasteners around derby clutch cover
  for (let b = 0; b < 5; b++) {
    const ang = (b * Math.PI * 2) / 5 + 0.2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 8), mats.chromeTrim);
    bolt.rotation.z = Math.PI * 0.5;
    bolt.position.set(derbyX + 0.014, 0.325 + Math.cos(ang) * 0.080, derbyZ + Math.sin(ang) * 0.080);
    chassisGroup.add(bolt);
  }

  // Front compensator rounded chrome dome & mid-primary recessed chain inspection plate
  const frontCompDome = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.070, 0.022, 26), mats.chromeTrim);
  frontCompDome.rotation.z = Math.PI * 0.5;
  frontCompDome.position.set(0.180, 0.325, 0.125);
  chassisGroup.add(frontCompDome);

  const inspectPlate = new THREE.Mesh(createRoundedRectExtrude(0.012, 0.036, 0.012, 0.088, 0.003), mats.satinBlackTrim);
  inspectPlate.position.set(0.183, 0.358, -0.018);
  chassisGroup.add(inspectPlate);

  // Gleaming Sculpted Chrome Cam-Chest Cover & Timer Medallion (Right side -X)
  const camCover = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.114, 0.056, 28), mats.chromeTrim);
  camCover.rotation.z = Math.PI * 0.5;
  camCover.position.set(-0.132, vTwinCrankY, vTwinCrankZ + 0.02);
  chassisGroup.add(camCover);

  const timerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.064, 22), mats.satinBlackTrim);
  timerCap.rotation.z = Math.PI * 0.5;
  timerCap.position.set(-0.135, vTwinCrankY, vTwinCrankZ + 0.02);
  chassisGroup.add(timerCap);

  // TWO MASSIVE 45° AIR-COOLED MILWAUKEE-EIGHT 114 V-TWIN CYLINDERS!
  // Sculpted rounded-oval cooling fins (black core + machined silver outer edges) & domed chrome rocker covers!
  const lowerFinGeo = createRoundedRectExtrude(0.188, 0.168, 0.058, 0.008, 0.002, 10);
  lowerFinGeo.rotateX(Math.PI * 0.5);
  const upperFinGeo = createRoundedRectExtrude(0.214, 0.194, 0.064, 0.0085, 0.002, 10);
  upperFinGeo.rotateX(Math.PI * 0.5);
  const rockerLowerGeo = createRoundedRectExtrude(0.206, 0.182, 0.066, 0.032, 0.010, 12);
  rockerLowerGeo.rotateX(Math.PI * 0.5);
  const rockerUpperGeo = createRoundedRectExtrude(0.182, 0.156, 0.060, 0.024, 0.012, 12);
  rockerUpperGeo.rotateX(Math.PI * 0.5);

  for (const bankSign of [1, -1] as const) {
    const cylGroup = new THREE.Group();
    cylGroup.position.set(0, vTwinCrankY + 0.035, vTwinCrankZ);
    cylGroup.rotation.x = bankSign * vTwinHalfAngleRad;

    // Inner matte-black cylinder sleeve barrel
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.070, 0.255, 22), mats.satinBlackTrim);
    barrel.position.y = 0.155;
    cylGroup.add(barrel);

    // 11 Stacked Rounded-Oval Cooling Fins (deep black cooling valleys + machined silver outer fin edges!)
    for (let f = 0; f < 11; f++) {
      const fy = 0.062 + f * 0.021;
      const isHeadFin = f > 6;
      const fin = new THREE.Mesh(
        isHeadFin ? upperFinGeo : lowerFinGeo,
        f % 2 === 0 ? mats.satinBlackTrim : mats.castAluminum,
      );
      fin.position.y = fy;
      cylGroup.add(fin);
    }

    // Sculpted Domed Two-Piece Chrome Milwaukee-Eight Rocker Box Covers!
    const rockerLower = new THREE.Mesh(rockerLowerGeo, mats.chromeTrim);
    rockerLower.position.y = 0.304;
    rockerLower.castShadow = true;
    cylGroup.add(rockerLower);

    const rockerGasket = new THREE.Mesh(upperFinGeo, mats.satinBlackTrim);
    rockerGasket.position.y = 0.324;
    rockerGasket.scale.set(0.92, 0.6, 0.90);
    cylGroup.add(rockerGasket);

    const rockerUpper = new THREE.Mesh(rockerUpperGeo, mats.chromeTrim);
    rockerUpper.position.y = 0.340;
    rockerUpper.castShadow = true;
    cylGroup.add(rockerUpper);

    // Pair of Gleaming Chrome Pushrod Tubes + Flared Lower Tappet Blocks & Upper Collar Rings (-X right side)!
    const tappetBlock = new THREE.Mesh(createRoundedRectExtrude(0.044, 0.042, 0.012, 0.095, 0.005), mats.chromeTrim);
    tappetBlock.position.set(-0.112, 0.056, 0);
    cylGroup.add(tappetBlock);

    for (const pz of [-0.032, 0.032]) {
      const pushrod = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.265, 14), mats.chromeTrim);
      pushrod.position.set(-0.114, 0.168, pz);
      cylGroup.add(pushrod);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.036, 14), mats.chromeTrim);
      collar.position.set(-0.114, 0.242, pz);
      cylGroup.add(collar);
    }

    // Left-side (+X) Spark Plug Boot & Braided Ignition Wire leading into center V!
    const plugBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.048, 12), mats.hardtopMatteBlack);
    plugBoot.rotation.z = -Math.PI * 0.38;
    plugBoot.position.set(0.115, 0.228, bankSign * -0.025);
    cylGroup.add(plugBoot);

    chassisGroup.add(cylGroup);
  }

  // Sculpted Chrome Ventilator Teardrop Air Cleaner nested cleanly in the center V (-X right side)!
  const airCleanBack = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.098, 0.042, 30), mats.satinBlackTrim);
  airCleanBack.rotation.z = Math.PI * 0.5;
  airCleanBack.scale.set(0.88, 1.0, 1.18);
  airCleanBack.position.set(-0.156, 0.545, vTwinCrankZ);
  chassisGroup.add(airCleanBack);

  const airCleanerRim = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.094, 0.032, 30), mats.chromeTrim);
  airCleanerRim.rotation.z = Math.PI * 0.5;
  airCleanerRim.scale.set(0.88, 1.0, 1.18);
  airCleanerRim.position.set(-0.175, 0.545, vTwinCrankZ);
  airCleanerRim.castShadow = true;
  chassisGroup.add(airCleanerRim);

  const airCleanerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.036, 26), mats.honeycombGrille);
  airCleanerMesh.rotation.z = Math.PI * 0.5;
  airCleanerMesh.scale.set(0.88, 1.0, 1.18);
  airCleanerMesh.position.set(-0.178, 0.545, vTwinCrankZ);
  chassisGroup.add(airCleanerMesh);

  // Subtle brushed chrome & dark-enamel center intake medallion (classy metallic contrast, no orange puck!)
  const airBadgeRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.005, 8, 24), mats.chromeTrim);
  airBadgeRing.rotation.y = Math.PI * 0.5;
  airBadgeRing.position.set(-0.197, 0.545, vTwinCrankZ);
  chassisGroup.add(airBadgeRing);

  const airBadgeCore = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.008, 22), mats.harleyVividBlack);
  airBadgeCore.rotation.z = Math.PI * 0.5;
  airBadgeCore.position.set(-0.194, 0.545, vTwinCrankZ);
  chassisGroup.add(airBadgeCore);

  // 4. SEPARATE DETACHABLE PART: Twin Staggered 45° Slash-Cut Shotgun Chrome Exhaust (`Cruiser_Shotgun_Exhaust`)!
  const exhaustGroup = new THREE.Group();
  exhaustGroup.name = 'Cruiser_Shotgun_Exhaust';

  const upperPipePts = [
    new THREE.Vector3(-0.105, 0.575, -0.08),
    new THREE.Vector3(-0.202, 0.535, -0.14),
    new THREE.Vector3(-0.220, 0.405, -0.26),
    new THREE.Vector3(-0.220, 0.368, -0.52),
  ];
  exhaustGroup.add(new THREE.Mesh(buildTrimTube(upperPipePts, 0.0255, 24, 14, false), mats.chromeTrim));

  const lowerPipePts = [
    new THREE.Vector3(-0.105, 0.575, 0.21),
    new THREE.Vector3(-0.212, 0.475, 0.29),
    new THREE.Vector3(-0.225, 0.248, 0.16),
    new THREE.Vector3(-0.225, 0.228, -0.40),
  ];
  exhaustGroup.add(new THREE.Mesh(buildTrimTube(lowerPipePts, 0.0255, 26, 14, false), mats.chromeTrim));

  // Twin Staggered Fat Chrome Shotgun Muffler Cans + Stepped Transition Collars + 45° Slash-Cut Chrome Tips!
  for (const [my, mzStart, len] of [
    [0.368, -0.71, 0.44],
    [0.228, -0.60, 0.46],
  ] as const) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.028, 0.065, 22), mats.chromeTrim);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(-0.222, my, mzStart + len * 0.5 + 0.02);
    exhaustGroup.add(collar);

    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 26), mats.chromeTrim);
    can.rotation.x = Math.PI * 0.5;
    can.position.set(-0.222, my, mzStart);
    can.castShadow = true;
    exhaustGroup.add(can);

    // Chrome clamping band near front of each muffler
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.0465, 0.0045, 8, 24), mats.satinBlackTrim);
    clamp.position.set(-0.222, my, mzStart + len * 0.36);
    exhaustGroup.add(clamp);

    // Beveled angled 45° slash-cut chrome exhaust tip rim & deep recessed soot bore!
    const tipLip = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.0045, 8, 24), mats.chromeTrim);
    tipLip.position.set(-0.222, my, mzStart - len * 0.5 - 0.002);
    tipLip.rotation.y = 0.28;
    exhaustGroup.add(tipLip);

    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.032, 20), mats.exhaustInner);
    bore.rotation.x = Math.PI * 0.5;
    bore.position.set(-0.222, my, mzStart - len * 0.5 - 0.003);
    exhaustGroup.add(bore);
  }

  // 5. Gleaming Chrome Jiffy Kickstand (Left side +X) — folds rearward neatly or supports parked lean!
  const kickstandPivot = new THREE.Group();
  kickstandPivot.name = 'Cruiser_Jiffy_Kickstand';
  kickstandPivot.position.set(0.155, 0.235, 0.06);

  const standLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.245, 14), mats.chromeTrim);
  standLeg.position.set(0.01, -0.122, 0);
  kickstandPivot.add(standLeg);

  const standFoot = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.012, 0.056), mats.chromeTrim);
  standFoot.position.set(0.015, -0.240, 0);
  kickstandPivot.add(standFoot);

  kickstandPivot.rotation.x = Math.PI * 0.47;
  kickstandPivot.rotation.z = 0.04;
  chassisGroup.add(kickstandPivot);

  return { chassisGroup, exhaustGroup, kickstandPivot };
}

/**
 * SEPARATE HINGED PART (`Hood_Engine_Roof`):
 * Classic Wide 5-Gallon Vivid Black Harley-Davidson Teardrop Fuel Tank sitting snugly over the V-Twin,
 * with Gleaming Swept Chrome Speedometer Console, Dual Flush Caps, Pinch-Weld Trim & Heritage Tank Badges!
 */
function buildHarleyTeardropTank(mats: CarMaterials): THREE.Group {
  const tankPivot = new THREE.Group();
  tankPivot.name = 'Hood_Engine_Roof';
  tankPivot.position.set(...HARLEY_SPECS.tankHinge);

  const local = new THREE.Group();
  local.position.set(-HARLEY_SPECS.tankHinge[0], -HARLEY_SPECS.tankHinge[1], -HARLEY_SPECS.tankHinge[2]);
  tankPivot.add(local);

  const zRear = -0.13;
  const zFront = 0.44;

  // Smooth compound-curved 5-gallon Fat-Bob Teardrop Tank Shell hugging snugly over the V-Twin!
  const tankGeo = buildLoftedPatch(
    32,
    22,
    (u, v) => {
      const ang = (u - 0.5) * Math.PI * 1.18;
      const z = zRear + (zFront - zRear) * v;
      const topY = evalHarleyTankTopY(v);
      const baseY = 0.700 + 0.022 * v;
      const halfW = evalHarleyTankHalfW(v);
      const height = topY - baseY;
      return [Math.sin(ang) * halfW, baseY + Math.max(-0.035, Math.cos(ang)) * height, z];
    },
    { flipWinding: true },
  );
  const paintDouble = mats.harleyVividBlack.clone();
  paintDouble.side = THREE.DoubleSide;
  const tankMesh = new THREE.Mesh(tankGeo, paintDouble);
  tankMesh.castShadow = true;
  tankMesh.receiveShadow = true;
  local.add(tankMesh);

  // Subtle lower rubber/black pinch-weld edge bead running along both lower tank flanks
  for (const side of [-1, 1] as const) {
    const seamPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const v = i / 14;
      const z = zRear + (zFront - zRear) * v;
      const halfW = evalHarleyTankHalfW(v) * 0.96;
      const baseY = 0.700 + 0.022 * v;
      seamPts.push(new THREE.Vector3(side * halfW, baseY, z));
    }
    local.add(new THREE.Mesh(buildTrimTube(seamPts, 0.005, 14, 6, false), mats.satinBlackTrim));
  }

  // Gleaming Swept Chrome Center Console Spine flowing cleanly down into the solo leather saddle!
  const consoleGeo = buildLoftedPatch(
    12,
    18,
    (u, v) => {
      const s = u * 2 - 1;
      const z = zRear + 0.015 + (zFront - zRear - 0.05) * v;
      const t = (z - zRear) / (zFront - zRear);
      const x = s * 0.058 * (0.68 + 0.32 * Math.sin(v * Math.PI));
      const y = evalHarleyTankTopY(t) + 0.011 - 0.006 * s * s;
      return [x, y, z];
    },
    { flipWinding: true },
  );
  local.add(new THREE.Mesh(consoleGeo, mats.chromeTrim));

  // Round Chrome Speedometer Housing & Glowing Dial Face!
  const speedoZ = 0.22;
  const speedoT = (speedoZ - zRear) / (zFront - zRear);
  const speedoY = evalHarleyTankTopY(speedoT) + 0.018;
  const speedoCup = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.058, 0.022, 28), mats.chromeTrim);
  speedoCup.position.set(0, speedoY, speedoZ);
  speedoCup.rotation.x = -0.24;
  local.add(speedoCup);

  const speedoFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.046, 28),
    new THREE.MeshStandardMaterial({
      map: mats.motorcycleTextures.harleySpeedoTex,
      emissiveMap: mats.motorcycleTextures.harleySpeedoTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.48,
      roughness: 0.2,
    }),
  );
  speedoFace.rotation.x = -Math.PI * 0.5 - 0.24;
  speedoFace.position.set(0, speedoY + 0.013, speedoZ - 0.003);
  local.add(speedoFace);

  // Dual Classic Softail Fat-Bob Chrome Tank Caps (right knurled fuel cap + left recessed fuel gauge cap!)
  const capZ = 0.14;
  const capY = evalHarleyTankTopY((capZ - zRear) / (zFront - zRear)) - 0.020;
  for (const side of [-1, 1] as const) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.037, 0.016, 22), mats.chromeTrim);
    cap.position.set(side * 0.118, capY, capZ);
    cap.rotation.z = side * -0.42;
    local.add(cap);
  }

  // Conformal Non-Mirrored "HARLEY-DAVIDSON · MILWAUKEE 114" Orange/Gold Heritage Tank Graphics on BOTH Flanks!
  for (const side of [-1, 1] as const) {
    const badgeGeo = buildLoftedPatch(
      14,
      8,
      (u, v) => {
        const vT = side === 1 ? 0.86 - 0.62 * u : 0.24 + 0.62 * u;
        const z = zRear + (zFront - zRear) * vT;
        const topY = evalHarleyTankTopY(vT);
        const baseY = 0.700 + 0.022 * vT;
        const halfW = evalHarleyTankHalfW(vT) + 0.004;
        const height = topY - baseY;
        const angBot = side * (Math.PI * 0.48);
        const angTop = side * (Math.PI * 0.22);
        const ang = angBot + (angTop - angBot) * v;
        return [Math.sin(ang) * halfW, baseY + Math.cos(ang) * height, z];
      },
      { flipWinding: side === 1 },
    );
    const badgeMat = new THREE.MeshPhysicalMaterial({
      map: mats.motorcycleTextures.harleyTankTex,
      transparent: true,
      alphaTest: 0.06,
      roughness: 0.18,
      metalness: 0.25,
      clearcoat: 1.0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      side: THREE.DoubleSide,
    });
    local.add(new THREE.Mesh(badgeGeo, badgeMat));
  }

  return tankPivot;
}

/**
 * Builds the Plump Ribbed Solo Leather Cruiser Saddle (`Cruiser_Leather_Saddle`),
 * Fat Vivid Black Bobtail Rear Steel Fender (`Cruiser_Rear_Bobtail_Fender`) with Flush Chrome Struts & WI Plate,
 * and Sculpted Art-Deco Chrome Tombstone Crimson LED Taillights (`Taillights_Assembly`).
 */
function buildCruiserSaddleAndRear(mats: CarMaterials): {
  saddleGroup: THREE.Group;
  rearFenderGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  glowAnchors: [number, number, number][];
  haloPositions: [number, number, number][];
} {
  const saddleGroup = new THREE.Group();
  saddleGroup.name = 'Cruiser_Leather_Saddle';

  const rearFenderGroup = new THREE.Group();
  rearFenderGroup.name = 'Cruiser_Rear_Bobtail_Fender';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';

  // 1. Plump Deep-Scooped Stitched Solo Black Leather Cruiser Saddle with Transverse Tuck-and-Roll Ribs!
  const saddleGeo = buildLoftedPatch(
    22,
    20,
    (u, v) => {
      const s = u * 2 - 1;
      const absS = Math.abs(s);
      const z = -0.09 - 0.49 * v;
      const halfW = 0.118 + 0.068 * Math.sin(Math.pow(v, 0.78) * Math.PI);
      const x = s * halfW;
      const scoop = -0.032 * Math.sin(v * Math.PI) + 0.095 * Math.pow(v, 2.3);
      // Subtle stitched tuck-and-roll leather cushion ribs across center seat pad
      const ribMask = Math.max(0, 1 - absS * 1.45) * Math.sin(v * Math.PI);
      const tuckRib = 0.0045 * Math.sin(v * Math.PI * 12) * ribMask;
      const y = HARLEY_SPECS.seatY + 0.025 + scoop + tuckRib - 0.072 * Math.pow(absS, 1.85);
      return [x, y, z];
    },
    { flipWinding: false },
  );
  const leatherDouble = mats.leatherCharcoal.clone();
  leatherDouble.side = THREE.DoubleSide;
  const saddleMesh = new THREE.Mesh(saddleGeo, leatherDouble);
  saddleMesh.castShadow = true;
  saddleGroup.add(saddleMesh);

  // Molded upholstered lower seat skirt closing the saddle cleanly down onto the Softail frame rails!
  const skirtGeo = buildLoftedPatch(
    20,
    14,
    (u, v) => {
      const s = u * 2 - 1;
      const absS = Math.abs(s);
      const z = -0.10 - 0.46 * v;
      const halfW = (0.115 + 0.064 * Math.sin(Math.pow(v, 0.78) * Math.PI)) * 0.96;
      const x = s * halfW;
      const scoop = -0.032 * Math.sin(v * Math.PI) + 0.095 * Math.pow(v, 2.3);
      const topEdge = HARLEY_SPECS.seatY + 0.025 + scoop - 0.072;
      const botEdge = 0.568 + 0.052 * Math.pow(v, 1.8);
      const y = botEdge + (topEdge - botEdge) * (1 - absS * 0.25);
      return [x, y, z];
    },
    { flipWinding: true },
  );
  saddleGroup.add(new THREE.Mesh(skirtGeo, mats.satinBlackTrim));

  // 2. Wide Fat 240mm Vivid Black Steel Bobtail Rear Fender + Flush Chrome Fender Support Struts!
  const paintDouble = mats.harleyVividBlack.clone();
  paintDouble.side = THREE.DoubleSide;
  const rR = HARLEY_SPECS.rearWheelRadius + 0.022;
  const rearFenderGeo = buildLoftedPatch(
    28,
    14,
    (u, v) => {
      const ang = 0.85 - 1.84 * u;
      const s = v * 2 - 1;
      const halfSpan = 0.132;
      const x = s * halfSpan;
      const skirtDrop = 0.058 * Math.pow(Math.abs(s), 1.65);
      const r = rR - skirtDrop;
      return [
        x,
        HARLEY_SPECS.rearWheelRadius + Math.cos(ang) * r,
        HARLEY_SPECS.rearAxleZ + Math.sin(ang) * r,
      ];
    },
    { flipWinding: true },
  );
  const rearFenderMesh = new THREE.Mesh(rearFenderGeo, paintDouble);
  rearFenderMesh.castShadow = true;
  rearFenderGroup.add(rearFenderMesh);

  // Heritage Orange Center Pinstripe along rear fender crown
  const rearStripePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const ang = 0.65 - (1.52 * i) / 16;
    rearStripePts.push(
      new THREE.Vector3(
        0,
        HARLEY_SPECS.rearWheelRadius + Math.cos(ang) * (rR + 0.0038),
        HARLEY_SPECS.rearAxleZ + Math.sin(ang) * (rR + 0.0038),
      ),
    );
  }
  rearFenderGroup.add(new THREE.Mesh(buildTrimTube(rearStripePts, 0.0048, 16, 6, false), mats.harleyOrangeAccent));

  // Heavy Chrome Side Fender Support Struts hugging tightly flush along the bobtail rear fender flank!
  for (const side of [-1, 1] as const) {
    const strutPts = [
      new THREE.Vector3(side * 0.130, 0.565, -0.48),
      new THREE.Vector3(side * 0.134, 0.628, -0.74),
      new THREE.Vector3(side * 0.132, 0.592, -0.96),
    ];
    rearFenderGroup.add(new THREE.Mesh(buildTrimTube(strutPts, 0.0135, 16, 10, false), mats.chromeTrim));

    // Chrome strut mounting bolt bosses
    for (const [by, bz] of [
      [0.618, -0.68],
      [0.608, -0.88],
    ] as const) {
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 10), mats.chromeTrim);
      boss.rotation.z = Math.PI * 0.5;
      boss.position.set(side * 0.143, by, bz);
      rearFenderGroup.add(boss);
    }
  }

  // Authentic Milwaukee Wisconsin Cruiser License Plate in curved chrome laydown frame!
  const plateGroup = new THREE.Group();
  plateGroup.position.set(0, 0.50, -1.145);
  plateGroup.rotation.x = 0.34;
  plateGroup.add(new THREE.Mesh(createRoundedRectExtrude(0.172, 0.116, 0.012, 0.010, 0.003), mats.chromeTrim));
  const plateFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.156, 0.102),
    new THREE.MeshStandardMaterial({
      map: mats.motorcycleTextures.harleyPlateTex,
      roughness: 0.32,
      metalness: 0.1,
    }),
  );
  plateFace.position.z = -0.007;
  plateFace.rotation.y = Math.PI;
  plateGroup.add(plateFace);
  rearFenderGroup.add(plateGroup);

  // 3. SEPARATE PART: Sculpted Art-Deco Chrome Tombstone Crimson LED Taillight + Sleek Chrome Bullet Signals!
  const tombstoneShape = new THREE.Shape();
  tombstoneShape.moveTo(-0.042, -0.044);
  tombstoneShape.lineTo(0.042, -0.044);
  tombstoneShape.lineTo(0.042, 0.006);
  tombstoneShape.absarc(0, 0.006, 0.042, 0, Math.PI, false);
  tombstoneShape.closePath();

  const tailHousingGeo = new THREE.ExtrudeGeometry(tombstoneShape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 3,
    curveSegments: 16,
  });
  tailHousingGeo.center();
  const tailHousing = new THREE.Mesh(tailHousingGeo, mats.chromeTrim);
  tailHousing.position.set(0, 0.618, -1.088);
  tailHousing.rotation.x = 0.26;
  taillightsGroup.add(tailHousing);

  const lensShape = new THREE.Shape();
  lensShape.moveTo(-0.032, -0.034);
  lensShape.lineTo(0.032, -0.034);
  lensShape.lineTo(0.032, 0.005);
  lensShape.absarc(0, 0.005, 0.032, 0, Math.PI, false);
  lensShape.closePath();
  const tailLensGeo = new THREE.ExtrudeGeometry(lensShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 14,
  });
  tailLensGeo.center();
  const tailLens = new THREE.Mesh(tailLensGeo, mats.taillightLed);
  tailLens.position.set(0, 0.614, -1.116);
  tailLens.rotation.x = 0.26;
  taillightsGroup.add(tailLens);

  for (const side of [-1, 1] as const) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0085, 0.034, 10), mats.satinBlackTrim);
    stalk.rotation.z = Math.PI * 0.5;
    stalk.position.set(side * 0.145, 0.592, -0.96);
    taillightsGroup.add(stalk);

    const bullet = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.052, 18), mats.chromeTrim);
    bullet.rotation.x = Math.PI * 0.5;
    bullet.position.set(side * 0.170, 0.592, -0.962);
    taillightsGroup.add(bullet);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.010, 16), mats.taillightLed);
    lens.rotation.x = Math.PI * 0.5;
    lens.position.set(side * 0.170, 0.592, -0.990);
    taillightsGroup.add(lens);
  }

  const glowAnchors: [number, number, number][] = [[0, 0.61, -1.14]];
  const haloPositions: [number, number, number][] = [[0, 0.61, -1.14]];

  return { saddleGroup, rearFenderGroup, taillightsGroup, glowAnchors, haloPositions };
}

/**
 * Assembles the complete modular Harley-Davidson Softail 114 American V-Twin Cruiser!
 */
export function buildHarleyCruiserVehicle(mats: CarMaterials): BuiltVehicleAssembly {
  const root = new THREE.Group();
  root.name = 'Harley_Davidson_Softail_114';

  const leanGroup = new THREE.Group();
  leanGroup.name = 'Cruiser_Lean_Pivot';
  root.add(leanGroup);

  const bodyMain = new THREE.Group();
  bodyMain.name = 'Bike_Chassis_Main';
  leanGroup.add(bodyMain);

  // Clean stripe-free vulcanized cruiser tire rubber materials
  const rubberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1a1c21'),
    roughness: 0.84,
    metalness: 0.04,
    envMapIntensity: 0.35,
  });
  const grooveMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0f1115'),
    roughness: 0.94,
    metalness: 0.02,
  });

  // 1. 31-deg Raked Chrome Forks, Mini-Ape Bars, Fat Front Wheel, Steerable Front Fender & Daymaker Headlamp
  const {
    steeringHeadHolder,
    steeringPivot,
    frontFenderGroup,
    headlightsGroup,
    beamAnchors,
    haloPositions,
  } = buildCruiserFrontEnd(rubberMat, grooveMat, mats);
  bodyMain.add(steeringHeadHolder);
  leanGroup.add(headlightsGroup);

  // 2. Softail Steel Frame, Sculpted 45° 114 V-Twin, Organic Chrome Primary, 240mm Rear Wheel & Shotgun Exhaust
  const { chassisGroup, exhaustGroup, kickstandPivot } = buildCruiserChassisAndVTwin(rubberMat, grooveMat, mats);
  bodyMain.add(chassisGroup);

  // 3. Hinged Wide 5-Gallon Vivid Black Teardrop Fuel Tank (`Hood_Engine_Roof`)
  const hoodAssembly = buildHarleyTeardropTank(mats);
  leanGroup.add(hoodAssembly);

  // 4. Separate Ribbed Solo Leather Saddle, Fat Bobtail Rear Fender & Art-Deco Chrome Tombstone Taillights
  const {
    saddleGroup,
    rearFenderGroup,
    taillightsGroup,
    glowAnchors,
    haloPositions: tailHalos,
  } = buildCruiserSaddleAndRear(mats);

  // Note: frontFenderGroup is mounted inside frontWheelHolder (steeringPivot) so it steers with the front wheel!
  leanGroup.add(exhaustGroup);
  leanGroup.add(saddleGroup);
  leanGroup.add(rearFenderGroup);
  leanGroup.add(taillightsGroup);

  const doorsMap: Record<DoorId, THREE.Group> = {
    frontLeft: frontFenderGroup,
    frontRight: exhaustGroup,
    rearLeft: saddleGroup,
    rearRight: rearFenderGroup,
  };

  return {
    id: 'harleyCruiser',
    meta: VEHICLE_CATALOG.harleyCruiser,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly: headlightsGroup,
    taillightsAssembly: taillightsGroup,
    doorsMap,
    doorsList: [frontFenderGroup, exhaustGroup, saddleGroup, rearFenderGroup],
    doorSpecs: HARLEY_PART_SPECS,
    hoodHinge: [...HARLEY_SPECS.tankHinge],
    hoodMaxOpenRad: HARLEY_SPECS.tankMaxOpenRad,
    headlightBeamAnchors: beamAnchors,
    headlightHaloPositions: haloPositions,
    taillightGlowAnchors: glowAnchors,
    taillightHaloPositions: tailHalos,
    taillightHaloSize: [0.42, 0.30],
    steeringPivot,
    kickstandPivot,
    leanGroup,
  };
}
