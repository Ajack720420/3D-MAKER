import * as THREE from 'three';
import { ATV_PART_SPECS, ATV_SPECS, evalAtvSeatTopY, getAtvWheelCenters } from './atvSpecs';
import { DoorId } from './carDimensions';
import { CarMaterials } from './materials';
import { buildLoftedPatch, buildTrimTube } from './surfaceLoft';
import { BuiltVehicleAssembly, LightAnchor, VEHICLE_CATALOG } from './vehicleTypes';

function createExtrudedShape(
  pts: Array<[number, number]>,
  depth: number,
  bevel = 0.005,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  pts.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createRoundedRectExtrude(
  width: number,
  height: number,
  cornerR: number,
  depth: number,
  bevel = 0.006,
  curveSegments = 10,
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
 * Builds an authentic organic figure-8 / capsule cast CVT belt-drive clutch cover for the left side of the 700cc ATV engine.
 */
function createCvtClutchCoverGeo(depth: number, bevel = 0.010): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const rRear = 0.095;
  const rFront = 0.082;
  const xRear = -0.115;
  const xFront = 0.115;
  const dx = xFront - xRear;
  const alpha = Math.asin((rRear - rFront) / dx);

  shape.absarc(xFront, 0, rFront, -Math.PI * 0.5 + alpha, Math.PI * 0.5 - alpha, false);
  shape.absarc(xRear, 0, rRear, Math.PI * 0.5 - alpha, Math.PI * 1.5 + alpha, false);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.center();
  geo.rotateY(-Math.PI * 0.5);
  return geo;
}

/**
 * Builds a flagship 25-inch deep-lug knobby off-road ATV wheel with clean stripe-free matte mud-tire rubber,
 * staggered 3D chevron mud-terrain tread blocks + sidewall biting shoulder cleats,
 * deep-dish 12" satin-black 6-twin-spoke machined off-road rim, crimson beadlock ring with 12 stainless bolts,
 * and 4 chrome hub lug nuts!
 */
function buildAtvKnobbyWheel(
  radius: number,
  width: number,
  rimRadius: number,
  isLeftSide: boolean,
  carcassMat: THREE.MeshStandardMaterial,
  lugMat: THREE.MeshStandardMaterial,
  mats: CarMaterials,
): THREE.Group {
  const wheel = new THREE.Group();
  wheel.name = isLeftSide ? 'ATV_Knobby_Wheel_L' : 'ATV_Knobby_Wheel_R';

  const lugHeight = 0.015;
  const carcassRadius = radius - lugHeight;
  const halfW = width * 0.5;
  const beadR = rimRadius - 0.004;

  // 1. Broad-Shouldered Balloon ATV Mud-Terrain Carcass (Clean vulcanized rubber — ZERO UV pie-slice stripes!)
  const profilePts: THREE.Vector2[] = [];
  const steps = 22;
  profilePts.push(new THREE.Vector2(beadR, -halfW * 0.86));
  for (let i = 0; i <= steps; i++) {
    const t = -1 + (2 * i) / steps;
    const absT = Math.abs(t);
    const bulge = Math.pow(Math.max(0, Math.cos(absT * Math.PI * 0.5)), 0.24);
    const r = beadR + (carcassRadius - beadR) * bulge;
    profilePts.push(new THREE.Vector2(r, t * halfW));
  }
  profilePts.push(new THREE.Vector2(beadR, halfW * 0.86));

  const tireGeo = new THREE.LatheGeometry(profilePts, 38);
  tireGeo.rotateZ(Math.PI * 0.5);
  tireGeo.computeVertexNormals();
  const tireMesh = new THREE.Mesh(tireGeo, carcassMat);
  tireMesh.castShadow = true;
  tireMesh.receiveShadow = true;
  wheel.add(tireMesh);

  // Subtle molded sidewall mud-rib ring
  const outSign = isLeftSide ? 1 : -1;
  const swRing = new THREE.Mesh(
    new THREE.TorusGeometry(rimRadius + (carcassRadius - rimRadius) * 0.44, 0.004, 6, 36),
    lugMat,
  );
  swRing.rotation.y = Math.PI * 0.5;
  swRing.position.x = outSign * (halfW * 0.94);
  wheel.add(swRing);

  // 2. Meaty Embedded Staggered 3D Chevron Mud-Terrain Tread Blocks + Sidewall Shoulder Cleats (18 pairs!)
  const lugCount = 18;
  const lugGeo = new THREE.BoxGeometry(width * 0.46, lugHeight * 1.15, 0.044);
  const lugInst = new THREE.InstancedMesh(lugGeo, lugMat, lugCount * 2);
  const cleatGeo = new THREE.BoxGeometry(0.016, 0.024, 0.028);
  const cleatInst = new THREE.InstancedMesh(cleatGeo, lugMat, lugCount * 2);
  const dummy = new THREE.Object3D();
  let idx = 0;
  let cIdx = 0;
  for (let i = 0; i < lugCount; i++) {
    for (const row of [-1, 1] as const) {
      const ang = (i * Math.PI * 2) / lugCount + (row === 1 ? Math.PI / lugCount : 0);
      const rMid = carcassRadius + lugHeight * 0.26;
      dummy.position.set(row * width * 0.22, Math.cos(ang) * rMid, Math.sin(ang) * rMid);
      dummy.rotation.set(ang, row * 0.34, 0);
      dummy.updateMatrix();
      lugInst.setMatrixAt(idx++, dummy.matrix);

      // Sidewall biting shoulder cleat wrapping down onto outer/inner tire shoulder!
      const rCleat = carcassRadius - 0.018;
      dummy.position.set(row * (halfW * 0.95), Math.cos(ang) * rCleat, Math.sin(ang) * rCleat);
      dummy.rotation.set(ang, 0, row * 0.22);
      dummy.updateMatrix();
      cleatInst.setMatrixAt(cIdx++, dummy.matrix);
    }
  }
  lugInst.instanceMatrix.needsUpdate = true;
  lugInst.castShadow = true;
  cleatInst.instanceMatrix.needsUpdate = true;
  wheel.add(lugInst);
  wheel.add(cleatInst);

  // 3. 12-Inch Deep-Dish Satin-Black Beadlock Alloy Rim + Crimson Beadlock Ring with 12 Stainless Bolts!
  const barrelGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, width * 0.78, 32, 1, true);
  barrelGeo.rotateZ(Math.PI * 0.5);
  const rimMat = mats.satinWheelAlloy.clone();
  rimMat.side = THREE.DoubleSide;
  wheel.add(new THREE.Mesh(barrelGeo, rimMat));

  // Crimson anodized outer beadlock ring
  const beadlock = new THREE.Mesh(new THREE.TorusGeometry(rimRadius - 0.004, 0.0115, 10, 36), mats.atvCrimsonPlastic);
  beadlock.rotation.y = Math.PI * 0.5;
  beadlock.position.x = outSign * (width * 0.39);
  wheel.add(beadlock);

  // 12 Gleaming Stainless Beadlock Perimeter Bolts around the crimson ring!
  const boltGeo = new THREE.CylinderGeometry(0.0042, 0.0042, 0.012, 8);
  boltGeo.rotateZ(Math.PI * 0.5);
  const boltInst = new THREE.InstancedMesh(boltGeo, mats.chromeTrim, 12);
  for (let b = 0; b < 12; b++) {
    const ang = (b * Math.PI * 2) / 12;
    const rb = rimRadius - 0.004;
    dummy.position.set(outSign * (width * 0.425), Math.cos(ang) * rb, Math.sin(ang) * rb);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    boltInst.setMatrixAt(b, dummy.matrix);
  }
  boltInst.instanceMatrix.needsUpdate = true;
  wheel.add(boltInst);

  // Deep recessed hub with 4 gleaming chrome lug nuts + 6 rugged Y-split machined spokes!
  const hubDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.060, 0.048, 22), mats.satinBlackTrim);
  hubDisc.rotation.z = Math.PI * 0.5;
  hubDisc.position.x = outSign * (width * 0.16);
  wheel.add(hubDisc);

  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.026, 16), mats.chromeTrim);
  hubCap.rotation.z = Math.PI * 0.5;
  hubCap.position.x = outSign * (width * 0.21);
  wheel.add(hubCap);

  for (let l = 0; l < 4; l++) {
    const ang = (l * Math.PI * 2) / 4 + Math.PI * 0.25;
    const lugNut = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.022, 6), mats.chromeTrim);
    lugNut.rotation.z = Math.PI * 0.5;
    lugNut.position.set(outSign * (width * 0.215), Math.cos(ang) * 0.040, Math.sin(ang) * 0.040);
    wheel.add(lugNut);
  }

  const spokeLen = rimRadius - 0.048;
  for (let s = 0; s < 6; s++) {
    const baseAng = (s * Math.PI * 2) / 6;
    for (const split of [-1, 1] as const) {
      const ang = baseAng + split * 0.12;
      const rMid = 0.046 + spokeLen * 0.5;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.020, spokeLen, 0.011), mats.castAluminum);
      spoke.position.set(outSign * (width * 0.23), Math.cos(ang) * rMid, Math.sin(ang) * rMid);
      spoke.rotation.x = ang - split * 0.06;
      wheel.add(spoke);
    }
  }

  // Inner stainless brake rotor visible behind rim
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.114, 0.114, 0.008, 26), mats.brakeRotor);
  rotor.rotation.z = Math.PI * 0.5;
  rotor.position.x = -outSign * (width * 0.26);
  wheel.add(rotor);

  return wheel;
}

/**
 * Helper: Builds a single exposed off-road coilover shock absorber with gleaming chrome shaft,
 * reservoir canister cap, and vivid yellow/gold helical spring coils between `pTop` and `pBot`.
 */
function buildCoiloverShock(pTop: THREE.Vector3, pBot: THREE.Vector3, mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(pBot, pTop);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(pTop, pBot).multiplyScalar(0.5);

  group.position.copy(mid);
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, len, 10), mats.chromeTrim);
  group.add(shaft);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, len * 0.44, 12), mats.satinBlackTrim);
  body.position.y = len * 0.22;
  group.add(body);

  // Anodized crimson preload collar ring at top of spring
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.016, 14), mats.atvCrimsonPlastic);
  collar.position.y = len * 0.34;
  group.add(collar);

  const coils = 7;
  for (let i = 0; i < coils; i++) {
    const t = -0.34 + (0.64 * i) / (coils - 1);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0058, 8, 16), mats.yellowBrakeCaliper);
    ring.rotation.x = Math.PI * 0.5 + 0.14;
    ring.position.y = len * t;
    group.add(ring);
  }

  return group;
}

/**
 * Builds the Heavy-Duty Tubular Steel ATV Ladder Chassis, Recessed Aluminum Bash Skid Plate,
 * Sculpted Molded Black Engine Bay Fairings + Organic CVT Belt-Drive Clutch Housing + Louvers,
 * Independent Double-Wishbone A-Arms & Yellow Coilover Shocks at all 4 Corners,
 * Steerable Front Knobby Wheels (`atvFrontWheelPivots`), Wide Rear Knobby Wheels,
 * Brushed Titanium Sport Muffler with Carbon Cap, Contoured Footwells with Serrated Billet Footpegs,
 * Thick Ribbed Bench Saddle, and Steerable Wide Off-Road Handlebars with Vented Brush Guards & Trail Pod!
 */
function buildAtvChassisSuspensionAndSteering(
  carcassMat: THREE.MeshStandardMaterial,
  lugMat: THREE.MeshStandardMaterial,
  mats: CarMaterials,
): {
  chassisGroup: THREE.Group;
  steeringPivot: THREE.Group;
  atvFrontWheelPivots: [THREE.Group, THREE.Group];
} {
  const chassisGroup = new THREE.Group();
  chassisGroup.name = 'ATV_Chassis_Suspension_Drivetrain';

  const s = ATV_SPECS;

  // 1. Heavy-Duty Black Tubular Steel Ladder Frame + Tucked Brushed Aluminum Underbody Skid Plate
  const mainFrame = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.24, 1.34), mats.satinBlackTrim);
  mainFrame.position.set(0, s.chassisFloorY + 0.14, 0.02);
  mainFrame.castShadow = true;
  chassisGroup.add(mainFrame);

  // Tubular perimeter frame rails framing the underbody cleanly (replaces flat plank look!)
  for (const side of [-1, 1] as const) {
    const railPts = [
      new THREE.Vector3(side * 0.165, s.groundClearanceY + 0.025, 0.72),
      new THREE.Vector3(side * 0.185, s.groundClearanceY + 0.015, 0.34),
      new THREE.Vector3(side * 0.185, s.groundClearanceY + 0.015, -0.34),
      new THREE.Vector3(side * 0.165, s.groundClearanceY + 0.030, -0.74),
    ];
    chassisGroup.add(new THREE.Mesh(buildTrimTube(railPts, 0.016, 16, 8, false), mats.satinBlackTrim));
  }

  // Tucked Brushed Aluminum Belly Bash Skid Plate (slim, tucked flush inside the lower frame rails!)
  const bellySkid = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.014, 1.18), mats.castAluminum);
  bellySkid.position.set(0, s.groundClearanceY - 0.002, 0.02);
  chassisGroup.add(bellySkid);

  const frontSkid = new THREE.Mesh(createRoundedRectExtrude(0.34, 0.32, 0.04, 0.016, 0.004), mats.castAluminum);
  frontSkid.rotation.x = Math.PI * 0.5 - 0.62;
  frontSkid.position.set(0, s.groundClearanceY + 0.105, 0.77);
  chassisGroup.add(frontSkid);

  // Front & Rear 4x4 Cast-Aluminum Differentials
  const frontDiff = new THREE.Mesh(createRoundedRectExtrude(0.18, 0.145, 0.036, 0.18, 0.008), mats.castAluminum);
  frontDiff.position.set(0, s.frontWheelRadius, s.frontAxleZ);
  chassisGroup.add(frontDiff);

  const rearDiff = new THREE.Mesh(createRoundedRectExtrude(0.195, 0.155, 0.038, 0.19, 0.008), mats.castAluminum);
  rearDiff.position.set(0, s.rearWheelRadius, s.rearAxleZ);
  chassisGroup.add(rearDiff);

  // 2. Sculpted Matte-Black Engine-Bay Enclosure + Organic CVT Belt-Drive Clutch Housing & Cooling Louvers!
  // (Replaces the flat grey engine brick that stood out in Round 2!)
  const engineShroud = new THREE.Mesh(createRoundedRectExtrude(0.31, 0.32, 0.045, 0.56, 0.010), mats.hardtopMatteBlack);
  engineShroud.position.set(0, 0.52, 0.02);
  chassisGroup.add(engineShroud);

  // Left side (+X): Sculpted Organic Cast-Aluminum & Satin-Black CVT Belt-Drive Clutch Housing + Snorkel Duct!
  const cvtBack = new THREE.Mesh(createCvtClutchCoverGeo(0.038, 0.010), mats.satinBlackTrim);
  cvtBack.position.set(0.165, 0.49, 0.01);
  chassisGroup.add(cvtBack);

  const cvtFace = new THREE.Mesh(createCvtClutchCoverGeo(0.024, 0.010), mats.castAluminum);
  cvtFace.position.set(0.186, 0.49, 0.01);
  cvtFace.castShadow = true;
  chassisGroup.add(cvtFace);

  // Molded recessed black cooling vent ribs across CVT cover
  for (let v = -2; v <= 2; v++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.095, 0.012), mats.satinBlackTrim);
    vent.position.set(0.200, 0.49, 0.01 + v * 0.038);
    vent.rotation.x = 0.25;
    chassisGroup.add(vent);
  }

  // Right side (-X): Ribbed Engine Crankcase Cover + Diagonal Cooling Louver Panel + Heat-Shielded Header Pipe!
  const rightEngineCover = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.098, 0.052, 22), mats.castAluminum);
  rightEngineCover.rotation.z = Math.PI * 0.5;
  rightEngineCover.position.set(-0.168, 0.48, 0.06);
  chassisGroup.add(rightEngineCover);

  for (let l = 0; l < 4; l++) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.24), mats.satinBlackTrim);
    louver.position.set(-0.166, 0.55 + l * 0.030, -0.02);
    louver.rotation.z = -0.35;
    chassisGroup.add(louver);
  }

  // High-Mounted Brushed Titanium Off-Road Sport Exhaust + Heat Shield + Carbon-Fiber End Cap (-X)!
  const exhPts = [
    new THREE.Vector3(-0.145, 0.56, 0.18),
    new THREE.Vector3(-0.215, 0.53, -0.05),
    new THREE.Vector3(-0.205, 0.59, -0.45),
    new THREE.Vector3(-0.190, 0.67, -0.78),
  ];
  chassisGroup.add(new THREE.Mesh(buildTrimTube(exhPts, 0.022, 18, 10, false), mats.titaniumExhaust));

  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.056, 0.34, 18), mats.titaniumExhaust);
  muffler.rotation.x = Math.PI * 0.5 + 0.14;
  muffler.position.set(-0.195, 0.675, -0.82);
  muffler.castShadow = true;
  chassisGroup.add(muffler);

  const mufCap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.050, 0.055, 16), mats.kurokawaCarbon);
  mufCap.rotation.x = Math.PI * 0.5 + 0.14;
  mufCap.position.set(-0.195, 0.695, -0.99);
  chassisGroup.add(mufCap);

  const mufTip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.035, 14), mats.exhaustInner);
  mufTip.rotation.x = Math.PI * 0.5 + 0.14;
  mufTip.position.set(-0.195, 0.702, -1.022);
  chassisGroup.add(mufTip);

  // Rear 2-Inch Heavy-Duty Steel Tow Hitch Receiver + Steel Rear Bumper Guard Bar + Dual Red D-Rings!
  const hitch = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.11), mats.satinBlackTrim);
  hitch.position.set(0, 0.34, -0.86);
  chassisGroup.add(hitch);

  const rearBumperPts = [
    new THREE.Vector3(-0.42, 0.62, -0.92),
    new THREE.Vector3(-0.34, 0.62, -1.02),
    new THREE.Vector3(0.34, 0.62, -1.02),
    new THREE.Vector3(0.42, 0.62, -0.92),
  ];
  chassisGroup.add(new THREE.Mesh(buildTrimTube(rearBumperPts, 0.016, 16, 10, false), mats.satinBlackTrim));

  for (const side of [-1, 1] as const) {
    const rearRing = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0065, 8, 16), mats.rubiconRedTowHook);
    rearRing.position.set(side * 0.22, 0.60, -1.03);
    chassisGroup.add(rearRing);
  }

  // 3. Exposed Independent Double-Wishbone A-Arm Suspension, CV Half-Shafts, Yellow Coilover Shocks & All 4 Knobby Wheels!
  let flSteerPivot!: THREE.Group;
  let frSteerPivot!: THREE.Group;

  for (const w of getAtvWheelCenters()) {
    const side = w.x > 0 ? 1 : -1;
    const wheelMesh = buildAtvKnobbyWheel(
      w.radius,
      w.width,
      w.isFront ? s.frontRimRadius : s.rearRimRadius,
      side === 1,
      carcassMat,
      lugMat,
      mats,
    );

    if (w.isFront) {
      const knucklePivot = new THREE.Group();
      knucklePivot.name = side === 1 ? 'ATV_Steer_Knuckle_FL' : 'ATV_Steer_Knuckle_FR';
      knucklePivot.position.set(w.x, w.y, w.z);
      knucklePivot.add(wheelMesh);
      chassisGroup.add(knucklePivot);
      if (side === 1) flSteerPivot = knucklePivot;
      else frSteerPivot = knucklePivot;
    } else {
      wheelMesh.position.set(w.x, w.y, w.z);
      chassisGroup.add(wheelMesh);
    }

    const hubInnerX = side * (Math.abs(w.x) - w.width * 0.42);
    const frameX = side * 0.16;

    // Lower A-arm V-wishbone
    chassisGroup.add(
      new THREE.Mesh(
        buildTrimTube(
          [
            new THREE.Vector3(frameX, s.groundClearanceY + 0.03, w.z + 0.12),
            new THREE.Vector3(hubInnerX, w.y - 0.055, w.z),
            new THREE.Vector3(frameX, s.groundClearanceY + 0.03, w.z - 0.12),
          ],
          0.0155,
          12,
          8,
          false,
        ),
        mats.satinBlackTrim,
      ),
    );

    // Upper A-arm V-wishbone
    chassisGroup.add(
      new THREE.Mesh(
        buildTrimTube(
          [
            new THREE.Vector3(frameX, s.groundClearanceY + 0.19, w.z + 0.09),
            new THREE.Vector3(hubInnerX, w.y + 0.068, w.z),
            new THREE.Vector3(frameX, s.groundClearanceY + 0.19, w.z - 0.09),
          ],
          0.0135,
          12,
          8,
          false,
        ),
        mats.satinBlackTrim,
      ),
    );

    // 4x4 CV Drive Axle Half-Shaft + Rubber CV Boots
    const cvShaft = buildTrimTube(
      [new THREE.Vector3(side * 0.09, w.y, w.z), new THREE.Vector3(hubInnerX, w.y, w.z)],
      0.014,
      8,
      8,
      false,
    );
    chassisGroup.add(new THREE.Mesh(cvShaft, mats.satinBlackTrim));

    for (const bx of [0.16, Math.abs(hubInnerX) - 0.05]) {
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.055, 12), mats.hardtopMatteBlack);
      boot.rotation.z = Math.PI * 0.5;
      boot.position.set(side * bx, w.y, w.z);
      chassisGroup.add(boot);
    }

    // Exposed Angled Yellow-Spring Coilover Shock Absorber!
    const shock = buildCoiloverShock(
      new THREE.Vector3(side * 0.19, s.groundClearanceY + 0.36, w.z),
      new THREE.Vector3(side * (Math.abs(w.x) - 0.16), w.y - 0.03, w.z),
      mats,
    );
    chassisGroup.add(shock);
  }

  // 4. Contoured High-Grip Wraparound Off-Road Footwells + Tubular Steel Nerf Side-Guards + Serrated Billet Footpegs!
  for (const side of [-1, 1] as const) {
    const wellFloor = new THREE.Mesh(
      createRoundedRectExtrude(0.27, 0.026, 0.04, 0.56, 0.005),
      mats.hardtopMatteBlack,
    );
    wellFloor.position.set(side * 0.32, 0.39, 0.02);
    wellFloor.castShadow = true;
    chassisGroup.add(wellFloor);

    // Tubular matte-black outer nerf-bar rock slider protecting the footwell edges!
    const nerfPts = [
      new THREE.Vector3(side * 0.36, 0.40, 0.27),
      new THREE.Vector3(side * 0.47, 0.405, 0.22),
      new THREE.Vector3(side * 0.47, 0.405, -0.18),
      new THREE.Vector3(side * 0.36, 0.40, -0.24),
    ];
    chassisGroup.add(new THREE.Mesh(buildTrimTube(nerfPts, 0.013, 14, 8, false), mats.satinBlackTrim));

    // Raised serrated billet-aluminum off-road footpeg with kick-up outer cleat
    const pegBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.024, 0.068), mats.castAluminum);
    pegBar.position.set(side * 0.32, 0.415, -0.02);
    chassisGroup.add(pegBar);

    const pegKick = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.048, 0.068), mats.castAluminum);
    pegKick.position.set(side * 0.435, 0.428, -0.02);
    pegKick.rotation.z = side * -0.25;
    chassisGroup.add(pegKick);

    // Swept angled mud-splash footwell guards sealing cleanly up into front & rear fender arches!
    const frontGuard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.022), mats.hardtopMatteBlack);
    frontGuard.position.set(side * 0.32, 0.525, 0.295);
    frontGuard.rotation.x = 0.22;
    chassisGroup.add(frontGuard);

    const rearGuard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.022), mats.hardtopMatteBlack);
    rearGuard.position.set(side * 0.32, 0.525, -0.255);
    rearGuard.rotation.x = -0.22;
    chassisGroup.add(rearGuard);
  }

  // 5. Plump Sculpted High-Grip Ribbed Matte-Black ATV Bench Saddle with Contoured Side Bolsters!
  const seatGeo = buildLoftedPatch(
    22,
    20,
    (u, v) => {
      const sU = u * 2 - 1;
      const absS = Math.abs(sU);
      const z = -0.56 + 0.80 * v;
      const halfW = 0.162 + 0.032 * Math.sin(v * Math.PI) - 0.026 * v;
      const x = sU * halfW;
      const topY = evalAtvSeatTopY(v);
      // Transverse anti-slip grip ribs across rider cushion
      const ribMask = Math.max(0, 1 - absS * 1.35) * Math.sin(v * Math.PI);
      const rib = 0.004 * Math.sin(v * Math.PI * 14) * ribMask;
      const y = topY + rib - 0.095 * Math.pow(absS, 1.8);
      return [x, y, z];
    },
    { flipWinding: true },
  );
  const seatMat = mats.alcantaraSeat.clone();
  seatMat.side = THREE.DoubleSide;
  const seatMesh = new THREE.Mesh(seatGeo, seatMat);
  seatMesh.castShadow = true;
  chassisGroup.add(seatMesh);

  // Contoured black molded under-seat sub-body enclosing airbox & battery cleanly
  const underSeatBox = new THREE.Mesh(createRoundedRectExtrude(0.32, 0.30, 0.04, 0.76, 0.008), mats.satinBlackTrim);
  underSeatBox.position.set(0, 0.67, -0.14);
  chassisGroup.add(underSeatBox);

  // 6. Steerable Wide Off-Road ATV Handlebars (`steeringPivot`) with Vented Brush Guards, Controls & Trail Pod!
  const stemHolder = new THREE.Group();
  stemHolder.position.set(0, s.steeringColumnY, s.steeringColumnZ);
  stemHolder.rotation.x = -s.steeringColumnTiltRad;
  chassisGroup.add(stemHolder);

  const steeringPivot = new THREE.Group();
  steeringPivot.name = 'ATV_Steering_Handlebar_Pivot';
  stemHolder.add(steeringPivot);

  const stemShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.36, 16), mats.satinBlackTrim);
  stemShaft.position.y = 0.08;
  steeringPivot.add(stemShaft);

  const riserClamp = new THREE.Mesh(createRoundedRectExtrude(0.092, 0.044, 0.010, 0.048, 0.004), mats.castAluminum);
  riserClamp.position.set(0, 0.26, 0);
  steeringPivot.add(riserClamp);

  const crossPad = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.175, 16), mats.atvCrimsonPlastic);
  crossPad.rotation.z = Math.PI * 0.5;
  crossPad.position.set(0, 0.308, 0);
  steeringPivot.add(crossPad);

  for (const side of [-1, 1] as const) {
    const barPts = [
      new THREE.Vector3(0, 0.27, 0),
      new THREE.Vector3(side * 0.14, 0.315, -0.015),
      new THREE.Vector3(side * 0.28, 0.335, -0.055),
      new THREE.Vector3(side * s.handlebarHalfW, 0.325, -0.105),
    ];
    steeringPivot.add(new THREE.Mesh(buildTrimTube(barPts, 0.0135, 16, 10, false), mats.satinBlackTrim));

    // Ribbed off-road grips + machined brake/clutch levers + master cylinder
    const gripStart = new THREE.Vector3(side * 0.29, 0.334, -0.060);
    const gripEnd = new THREE.Vector3(side * (s.handlebarHalfW - 0.008), 0.325, -0.102);
    steeringPivot.add(new THREE.Mesh(buildTrimTube([gripStart, gripEnd], 0.0185, 10, 12, false), mats.hardtopMatteBlack));

    const ctrlPod = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.038, 0.042), mats.satinBlackTrim);
    ctrlPod.position.set(side * 0.272, 0.334, -0.052);
    steeringPivot.add(ctrlPod);

    const leverPts = [
      new THREE.Vector3(side * 0.27, 0.330, -0.032),
      new THREE.Vector3(side * 0.34, 0.328, -0.048),
      new THREE.Vector3(side * 0.40, 0.324, -0.082),
    ];
    steeringPivot.add(new THREE.Mesh(buildTrimTube(leverPts, 0.005, 8, 8, false), mats.castAluminum));

    // Curved Two-Tone Swept Crimson/Black Vented Off-Road Brush Handguards!
    const guardCurveGeo = buildLoftedPatch(
      12,
      6,
      (u, v) => {
        const sU = u * 2 - 1;
        const sV = v * 2 - 1;
        const gx = side * (0.348 + 0.075 * sU);
        const gy = 0.338 + 0.038 * sV - 0.008 * sU * sU;
        const gz = -0.010 - 0.048 * sU * sU - 0.012 * sV * sV;
        return [gx, gy, gz];
      },
      { flipWinding: side === -1 },
    );
    const guardRedMat = mats.atvCrimsonPlastic.clone();
    guardRedMat.side = THREE.DoubleSide;
    steeringPivot.add(new THREE.Mesh(guardCurveGeo, guardRedMat));

    const guardTrim = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.012), mats.satinBlackTrim);
    guardTrim.position.set(side * 0.35, 0.340, -0.004);
    guardTrim.rotation.y = side * -0.25;
    steeringPivot.add(guardTrim);

    const guardArm = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.014, 0.036), mats.satinBlackTrim);
    guardArm.position.set(side * 0.30, 0.334, -0.045);
    steeringPivot.add(guardArm);
  }

  // Sculpted 3-Piece Polaris-Style Handlebar Instrument & Work-Light Pod Cowl!
  const podCowlPts: Array<[number, number]> = [
    [-0.095, -0.038],
    [0.095, -0.038],
    [0.072, 0.044],
    [-0.072, 0.044],
  ];
  const podCowlGeo = createExtrudedShape(podCowlPts, 0.096, 0.014);
  const podHousing = new THREE.Mesh(podCowlGeo, mats.satinBlackTrim);
  podHousing.position.set(0, 0.354, 0.038);
  podHousing.rotation.x = 0.20;
  steeringPivot.add(podHousing);

  const podCap = new THREE.Mesh(createRoundedRectExtrude(0.148, 0.018, 0.016, 0.092, 0.004), mats.atvCrimsonPlastic);
  podCap.position.set(0, 0.405, 0.036);
  podCap.rotation.x = 0.20;
  steeringPivot.add(podCap);

  const podScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.124, 0.056),
    new THREE.MeshStandardMaterial({
      map: mats.motorcycleTextures.tftDashTex,
      emissiveMap: mats.motorcycleTextures.tftDashTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.65,
      roughness: 0.2,
    }),
  );
  podScreen.position.set(0, 0.360, -0.021);
  podScreen.rotation.y = Math.PI;
  podScreen.rotation.x = 0.20;
  steeringPivot.add(podScreen);

  const auxLed = new THREE.Mesh(new THREE.BoxGeometry(0.110, 0.030, 0.014), mats.headlightLed);
  auxLed.position.set(0, 0.354, 0.096);
  steeringPivot.add(auxLed);

  return {
    chassisGroup,
    steeringPivot,
    atvFrontWheelPivots: [flSteerPivot, frSteerPivot],
  };
}

/**
 * SEPARATE HINGED PART (`Hood_Engine_Roof`):
 * Sculpted Front ATV Waterproof Cargo Storage Hood & Airbox Cover (flips open cleanly through center rack cutout!).
 */
function buildAtvFrontHood(mats: CarMaterials): THREE.Group {
  const hoodPivot = new THREE.Group();
  hoodPivot.name = 'Hood_Engine_Roof';
  hoodPivot.position.set(...ATV_SPECS.hoodHinge);

  const local = new THREE.Group();
  local.position.set(-ATV_SPECS.hoodHinge[0], -ATV_SPECS.hoodHinge[1], -ATV_SPECS.hoodHinge[2]);
  hoodPivot.add(local);

  const hoodGeo = buildLoftedPatch(
    20,
    14,
    (u, v) => {
      const s = u * 2 - 1;
      const absS = Math.abs(s);
      const z = 0.36 + 0.57 * v;
      const halfW = 0.228 - 0.055 * Math.pow(v, 1.28);
      const x = s * halfW;
      const yCenter = 0.905 - 0.082 * Math.pow(v, 1.15);
      // Raised center power-dome ridge along hood
      const powerDome = 0.014 * Math.max(0, 1 - absS * 2.2) * Math.sin(v * Math.PI);
      const y = yCenter + powerDome - 0.048 * absS * absS;
      return [x, y, z];
    },
    { flipWinding: true },
  );
  const redDouble = mats.atvCrimsonPlastic.clone();
  redDouble.side = THREE.DoubleSide;
  const hoodMesh = new THREE.Mesh(hoodGeo, redDouble);
  hoodMesh.castShadow = true;
  local.add(hoodMesh);

  // Recessed Matte-Black Waterproof Storage Lid + Twin Rubber Tie-Down Latches!
  const lid = new THREE.Mesh(createRoundedRectExtrude(0.215, 0.022, 0.022, 0.31, 0.005), mats.hardtopMatteBlack);
  lid.position.set(0, 0.884, 0.61);
  lid.rotation.x = 0.14;
  local.add(lid);

  for (const side of [-1, 1] as const) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.042), mats.castAluminum);
    latch.position.set(side * 0.075, 0.875, 0.775);
    latch.rotation.x = 0.14;
    local.add(latch);
  }

  return hoodPivot;
}

/**
 * Builds the 4 Modular Detachable ATV Bodywork & Composite Utility Rack Assemblies plus Twin C-DRL LED Lights:
 * 1. `ATV_Front_Fender_Shroud` (Predator nose cowl + thickened crimson fenders + inner mud aprons + swept TrailHawk 700 side fairings)
 * 2. `ATV_Front_Bullbar_Rack` (Wraparound tubular brush guard + headlight hoops + winch + red hook + composite front rack with center cutout)
 * 3. `ATV_Rear_Fender_Body` (Thickened crimson rear fenders + black mud flares + inner liners + sculpted tail cowl)
 * 4. `ATV_Rear_Cargo_Rack` (Composite Lock-and-Ride ribbed rear cargo deck + tubular tie-down rails)
 * 5. `Headlights_Assembly` (Twin aggressive projector LED pods with glowing C-shaped white DRL halos)
 * 6. `Taillights_Assembly` (Bright wide crimson rear LED taillight bar)
 */
function buildAtvBodyworkRacksAndLights(mats: CarMaterials): {
  frontFenderShroud: THREE.Group;
  frontBullbarRack: THREE.Group;
  rearFenderBody: THREE.Group;
  rearCargoRack: THREE.Group;
  headlightsGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  beamAnchors: LightAnchor[];
  headHalos: [number, number, number][];
  tailAnchors: [number, number, number][];
  tailHalos: [number, number, number][];
} {
  const redDouble = mats.atvCrimsonPlastic.clone();
  redDouble.side = THREE.DoubleSide;
  const blackDouble = mats.hardtopMatteBlack.clone();
  blackDouble.side = THREE.DoubleSide;

  // 1. SCULPTED UNIFIED FRONT BODYWORK & THICKENED HIGH-CLEARANCE FENDERS (`ATV_Front_Fender_Shroud`)
  const frontFenderShroud = new THREE.Group();
  frontFenderShroud.name = 'ATV_Front_Fender_Shroud';

  // Wide cohesive predator front nose cowl bridging seamlessly across from left to right front fenders!
  const noseCowlGeo = buildLoftedPatch(
    20,
    14,
    (u, v) => {
      const s = u * 2 - 1;
      const absS = Math.abs(s);
      const halfW = 0.19 + 0.19 * v;
      const x = s * halfW;
      const y = 0.56 + 0.27 * v - 0.028 * absS * absS;
      const z = 0.87 + 0.085 * Math.sin(v * Math.PI * 0.72) - 0.075 * absS * absS;
      return [x, y, z];
    },
    { flipWinding: false },
  );
  const noseCowl = new THREE.Mesh(noseCowlGeo, redDouble);
  noseCowl.castShadow = true;
  frontFenderShroud.add(noseCowl);

  // Recessed trapezoidal matte-black front radiator grille surround + honeycomb mesh + silver crest bar
  const grilleBezelPts: Array<[number, number]> = [
    [-0.130, -0.076],
    [0.130, -0.076],
    [0.165, 0.080],
    [-0.165, 0.080],
  ];
  const grilleBezel = new THREE.Mesh(createExtrudedShape(grilleBezelPts, 0.038, 0.008), mats.satinBlackTrim);
  grilleBezel.position.set(0, 0.695, 0.930);
  grilleBezel.rotation.x = 0.22;
  frontFenderShroud.add(grilleBezel);

  const grilleMeshPts: Array<[number, number]> = [
    [-0.108, -0.058],
    [0.108, -0.058],
    [0.140, 0.062],
    [-0.140, 0.062],
  ];
  const frontGrille = new THREE.Mesh(createExtrudedShape(grilleMeshPts, 0.018, 0.002), mats.honeycombGrille);
  frontGrille.position.set(0, 0.695, 0.948);
  frontGrille.rotation.x = 0.22;
  frontFenderShroud.add(frontGrille);

  const noseBadge = new THREE.Mesh(createRoundedRectExtrude(0.092, 0.022, 0.006, 0.010, 0.002), mats.chromeTrim);
  noseBadge.position.set(0, 0.725, 0.962);
  noseBadge.rotation.x = 0.22;
  frontFenderShroud.add(noseBadge);

  for (const side of [-1, 1] as const) {
    // High-clearance sculpted crimson front quad fender with crisp horizontal rack shelf & rolled outer shoulder
    const fWingGeo = buildLoftedPatch(
      22,
      14,
      (u, v) => {
        const z = 0.28 + 0.68 * u;
        const taper = 0.045 * Math.pow(u * 2 - 1, 2);
        const xMag = 0.175 + (0.41 - taper) * v;
        const arch = Math.pow(Math.sin(u * Math.PI), 0.70);
        const deckY = 0.665 + 0.205 * arch - 0.025 * (1 - u);
        const shoulderDrop = 0.090 * Math.pow(v, 2.15);
        return [side * xMag, deckY - shoulderDrop, z];
      },
      { flipWinding: side === -1 },
    );
    const fWing = new THREE.Mesh(fWingGeo, redDouble);
    fWing.castShadow = true;
    fWing.receiveShadow = true;
    frontFenderShroud.add(fWing);

    // Molded matte-black bolt-on wide mud-flare lip with rolled thickness & deep downturned rim!
    const fFlareGeo = buildLoftedPatch(
      20,
      6,
      (u, v) => {
        const z = 0.30 + 0.64 * u;
        const uFull = (z - 0.28) / 0.68;
        const arch = Math.pow(Math.sin(uFull * Math.PI), 0.70);
        const baseX = 0.585 - 0.045 * Math.pow(uFull * 2 - 1, 2);
        const baseY = 0.665 + 0.205 * arch - 0.025 * (1 - uFull) - 0.090;
        const flareOut = 0.056 * Math.sin(v * Math.PI * 0.68);
        const flareDrop = 0.070 * Math.pow(v, 1.32);
        return [side * (baseX + flareOut), baseY - flareDrop, z];
      },
      { flipWinding: side === -1 },
    );
    frontFenderShroud.add(new THREE.Mesh(fFlareGeo, blackDouble));

    // Inner matte-black fender wheel-well apron eliminating see-through gaps behind front fender
    const fInnerApron = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.18, 0.56), mats.hardtopMatteBlack);
    fInnerApron.position.set(side * 0.185, 0.72, 0.62);
    frontFenderShroud.add(fInnerApron);

    // SWEPT AERODYNAMIC MULTI-PLANE SIDE TANK & KNEE FAIRING (Replaces flat rectangular card!)
    // Tapers smoothly from the rear thigh bolster forward & outward into the front fender deck!
    const midShroudGeo = buildLoftedPatch(
      18,
      10,
      (u, v) => {
        // u: 0 = swept rear tip near rider knee (-0.24), 1 = forward junction meeting front fender (+0.32)
        const z = -0.24 + 0.56 * u;
        // Sloped modern Can-Am/Polaris aggressive lower edge tapering upward toward rear!
        const yBot = 0.635 - 0.068 * Math.pow(u, 0.85);
        const yTop = 0.810 + 0.048 * u;
        const y = yBot + (yTop - yBot) * v;
        // Pronounced sculpted 3D bevel crease along mid-height
        const crease = 0.032 * Math.sin(v * Math.PI) * (0.45 + 0.55 * u);
        const xMag = 0.165 + 0.065 * Math.pow(u, 0.9) + crease;
        return [side * xMag, y, z];
      },
      { flipWinding: side === -1 },
    );
    const midShroud = new THREE.Mesh(midShroudGeo, redDouble);
    midShroud.castShadow = true;
    frontFenderShroud.add(midShroud);

    // Matte-black sculpted lower knee-vent accent panel tucked smoothly under the crimson side fairing
    const kneeAccentGeo = buildLoftedPatch(
      12,
      6,
      (u, v) => {
        const z = -0.18 + 0.44 * u;
        const yBot = 0.535 - 0.015 * u;
        const yTop = 0.635 - 0.055 * u;
        const y = yBot + (yTop - yBot) * v;
        const xMag = 0.168 + 0.040 * u + 0.014 * Math.sin(v * Math.PI);
        return [side * xMag, y, z];
      },
      { flipWinding: side === -1 },
    );
    frontFenderShroud.add(new THREE.Mesh(kneeAccentGeo, blackDouble));

    // Conformal Non-Mirrored "TRAILHAWK 700 · 4x4 EFI" Side Graphic Panel on sculpted upper fairing!
    const decalGeo = buildLoftedPatch(
      12,
      5,
      (u, v) => {
        const tZ = side === 1 ? 0.90 - 0.78 * u : 0.12 + 0.78 * u;
        const z = -0.24 + 0.56 * tZ;
        const yBot = 0.635 - 0.068 * Math.pow(tZ, 0.85);
        const yTop = 0.810 + 0.048 * tZ;
        const vY = 0.14 + 0.70 * v;
        const y = yBot + (yTop - yBot) * vY;
        const crease = 0.032 * Math.sin(vY * Math.PI) * (0.45 + 0.55 * tZ);
        const xMag = 0.170 + 0.065 * Math.pow(tZ, 0.9) + crease;
        return [side * xMag, y, z];
      },
      { flipWinding: side === 1 },
    );
    const decalMat = new THREE.MeshPhysicalMaterial({
      map: mats.motorcycleTextures.atvGraphicTex,
      transparent: true,
      alphaTest: 0.06,
      roughness: 0.22,
      clearcoat: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      side: THREE.DoubleSide,
    });
    frontFenderShroud.add(new THREE.Mesh(decalGeo, decalMat));
  }

  // 2. WRAPAROUND FRONT STEEL BULLBAR BUMPER, WINCH & COMPOSITE FRONT UTILITY RACK (`ATV_Front_Bullbar_Rack`)
  const frontBullbarRack = new THREE.Group();
  frontBullbarRack.name = 'ATV_Front_Bullbar_Rack';

  const bullbarLowerPts = [
    new THREE.Vector3(-0.42, 0.53, 0.85),
    new THREE.Vector3(-0.37, 0.53, 1.045),
    new THREE.Vector3(0.37, 0.53, 1.045),
    new THREE.Vector3(0.42, 0.53, 0.85),
  ];
  const bullbarUpperPts = [
    new THREE.Vector3(-0.50, 0.77, 0.89),
    new THREE.Vector3(-0.36, 0.805, 1.065),
    new THREE.Vector3(0.36, 0.805, 1.065),
    new THREE.Vector3(0.50, 0.77, 0.89),
  ];
  frontBullbarRack.add(new THREE.Mesh(buildTrimTube(bullbarLowerPts, 0.017, 18, 10, false), mats.satinBlackTrim));
  frontBullbarRack.add(new THREE.Mesh(buildTrimTube(bullbarUpperPts, 0.016, 18, 10, false), mats.satinBlackTrim));

  for (const side of [-1, 1] as const) {
    // Inner bullbar uprights flanking radiator grille (leaving twin headlights 100% unobstructed!)
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 10), mats.satinBlackTrim);
    up.position.set(side * 0.175, 0.67, 1.052);
    frontBullbarRack.add(up);

    // Outer diagonal corner headlight-guard struts wrapping cleanly around outer fender corners
    const cornerStrut = buildTrimTube(
      [new THREE.Vector3(side * 0.37, 0.53, 1.04), new THREE.Vector3(side * 0.45, 0.78, 0.96)],
      0.013,
      8,
      8,
      false,
    );
    frontBullbarRack.add(new THREE.Mesh(cornerStrut, mats.satinBlackTrim));
  }

  // Integrated 3,500 lb Electric Winch Drum (with spooled synthetic line) + Chrome Roller Fairlead + Red Hook!
  const winchDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.175, 18), mats.castAluminum);
  winchDrum.rotation.z = Math.PI * 0.5;
  winchDrum.position.set(0, 0.50, 0.94);
  frontBullbarRack.add(winchDrum);

  const winchRope = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.135, 16), mats.hardtopMatteBlack);
  winchRope.rotation.z = Math.PI * 0.5;
  winchRope.position.set(0, 0.50, 0.94);
  frontBullbarRack.add(winchRope);

  const fairlead = new THREE.Mesh(createRoundedRectExtrude(0.162, 0.056, 0.010, 0.028, 0.004), mats.chromeTrim);
  fairlead.position.set(0, 0.50, 1.042);
  frontBullbarRack.add(fairlead);

  const towHook = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0085, 8, 18), mats.rubiconRedTowHook);
  towHook.position.set(0, 0.50, 1.070);
  frontBullbarRack.add(towHook);

  // Heavy-Duty Composite + Tubular Steel Front Utility Rack with Center Waterproof Cargo Hatch Cutout!
  const fRackY = 0.915;
  const fRackOuter = [
    new THREE.Vector3(-0.48, fRackY, 0.44),
    new THREE.Vector3(-0.48, fRackY, 0.94),
    new THREE.Vector3(0.48, fRackY, 0.94),
    new THREE.Vector3(0.48, fRackY, 0.44),
    new THREE.Vector3(0.24, fRackY, 0.44),
    new THREE.Vector3(0.24, fRackY, 0.89),
    new THREE.Vector3(-0.24, fRackY, 0.89),
    new THREE.Vector3(-0.24, fRackY, 0.44),
    new THREE.Vector3(-0.48, fRackY, 0.44),
  ];
  frontBullbarRack.add(new THREE.Mesh(buildTrimTube(fRackOuter, 0.014, 34, 8, false), mats.satinBlackTrim));

  // Left & Right Composite Lock-and-Ride ribbed cargo deck wings flanking the open center cargo hatch!
  for (const side of [-1, 1] as const) {
    const deckWing = new THREE.Mesh(
      createRoundedRectExtrude(0.22, 0.016, 0.024, 0.46, 0.003),
      mats.hardtopMatteBlack,
    );
    deckWing.position.set(side * 0.36, fRackY - 0.006, 0.69);
    frontBullbarRack.add(deckWing);
  }
  for (const [px, pz] of [
    [-0.38, 0.52],
    [0.38, 0.52],
    [-0.34, 0.88],
    [0.34, 0.88],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.11, 8), mats.satinBlackTrim);
    post.position.set(px, fRackY - 0.055, pz);
    frontBullbarRack.add(post);
  }

  // 3. SCULPTED REAR FENDER BODYWORK & TAIL COWL (`ATV_Rear_Fender_Body`)
  const rearFenderBody = new THREE.Group();
  rearFenderBody.name = 'ATV_Rear_Fender_Body';

  const rearCowlGeo = buildLoftedPatch(
    18,
    12,
    (u, v) => {
      const s = u * 2 - 1;
      const absS = Math.abs(s);
      const halfW = 0.215 + 0.055 * v;
      const x = s * halfW;
      const y = 0.67 + 0.20 * v - 0.018 * absS * absS;
      const z = -0.89 - 0.068 * Math.sin(v * Math.PI * 0.78) + 0.032 * absS * absS;
      return [x, y, z];
    },
    { flipWinding: true },
  );
  const rearCowl = new THREE.Mesh(rearCowlGeo, redDouble);
  rearCowl.castShadow = true;
  rearFenderBody.add(rearCowl);

  const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.42), mats.atvCrimsonPlastic);
  rearDeck.position.set(0, 0.858, -0.71);
  rearFenderBody.add(rearDeck);

  for (const side of [-1, 1] as const) {
    const rWingGeo = buildLoftedPatch(
      22,
      14,
      (u, v) => {
        const z = -0.22 - 0.74 * u;
        const taper = 0.038 * Math.pow(u * 2 - 1, 2);
        const xMag = 0.175 + (0.43 - taper) * v;
        const arch = Math.pow(Math.sin(u * Math.PI), 0.70);
        const deckY = 0.67 + 0.202 * arch - 0.022 * (1 - u);
        const shoulderDrop = 0.090 * Math.pow(v, 2.15);
        return [side * xMag, deckY - shoulderDrop, z];
      },
      { flipWinding: side === 1 },
    );
    const rWing = new THREE.Mesh(rWingGeo, redDouble);
    rWing.castShadow = true;
    rWing.receiveShadow = true;
    rearFenderBody.add(rWing);

    const rFlareGeo = buildLoftedPatch(
      20,
      6,
      (u, v) => {
        const z = -0.26 - 0.68 * u;
        const uFull = (-0.22 - z) / 0.74;
        const arch = Math.pow(Math.sin(uFull * Math.PI), 0.70);
        const baseX = 0.605 - 0.038 * Math.pow(uFull * 2 - 1, 2);
        const baseY = 0.67 + 0.202 * arch - 0.022 * (1 - uFull) - 0.090;
        const flareOut = 0.058 * Math.sin(v * Math.PI * 0.68);
        const flareDrop = 0.072 * Math.pow(v, 1.32);
        return [side * (baseX + flareOut), baseY - flareDrop, z];
      },
      { flipWinding: side === 1 },
    );
    rearFenderBody.add(new THREE.Mesh(rFlareGeo, blackDouble));

    // Inner rear wheel-well splash apron
    const rInnerApron = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.18, 0.56), mats.hardtopMatteBlack);
    rInnerApron.position.set(side * 0.185, 0.72, -0.60);
    rearFenderBody.add(rInnerApron);
  }

  // 4. HEAVY-DUTY COMPOSITE + TUBULAR STEEL REAR CARGO UTILITY RACK (`ATV_Rear_Cargo_Rack`)
  const rearCargoRack = new THREE.Group();
  rearCargoRack.name = 'ATV_Rear_Cargo_Rack';

  const rRackY = 0.935;
  const rRackOuter = [
    new THREE.Vector3(-0.50, rRackY, -0.46),
    new THREE.Vector3(-0.50, rRackY, -0.98),
    new THREE.Vector3(0.50, rRackY, -0.98),
    new THREE.Vector3(0.50, rRackY, -0.46),
    new THREE.Vector3(-0.50, rRackY, -0.46),
  ];
  rearCargoRack.add(new THREE.Mesh(buildTrimTube(rRackOuter, 0.015, 24, 8, false), mats.satinBlackTrim));

  // Molded composite Lock-and-Ride ribbed cargo deck slats
  for (const rz of [-0.56, -0.67, -0.78, -0.89]) {
    const slat = new THREE.Mesh(createRoundedRectExtrude(0.92, 0.015, 0.015, 0.078, 0.002), mats.hardtopMatteBlack);
    slat.position.set(0, rRackY - 0.006, rz);
    rearCargoRack.add(slat);
  }

  // Raised perimeter tie-down rail around rear edge of cargo rack
  const railPts = [
    new THREE.Vector3(-0.48, rRackY + 0.065, -0.56),
    new THREE.Vector3(-0.48, rRackY + 0.065, -0.96),
    new THREE.Vector3(0.48, rRackY + 0.065, -0.96),
    new THREE.Vector3(0.48, rRackY + 0.065, -0.56),
  ];
  rearCargoRack.add(new THREE.Mesh(buildTrimTube(railPts, 0.011, 18, 8, false), mats.satinBlackTrim));

  for (const [px, pz] of [
    [-0.38, -0.54],
    [0.38, -0.54],
    [-0.36, -0.90],
    [0.36, -0.90],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.12, 8), mats.satinBlackTrim);
    post.position.set(px, rRackY - 0.06, pz);
    rearCargoRack.add(post);
  }

  // 5. SEPARATE PART: Twin Recessed Aggressive Quad-LED Projector Headlights with C-DRL Accent (`Headlights_Assembly`)
  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';

  const beamAnchors: LightAnchor[] = [];
  const headHalos: [number, number, number][] = [];

  for (const side of [-1, 1] as const) {
    const podPts: Array<[number, number]> = [
      [-0.092, -0.038],
      [0.092, -0.022],
      [0.080, 0.040],
      [-0.080, 0.030],
    ];
    const bezel = new THREE.Mesh(createExtrudedShape(podPts, 0.056, 0.009), mats.satinBlackTrim);
    bezel.position.set(side * 0.288, 0.742, 0.894);
    bezel.rotation.y = side * -0.24;
    bezel.rotation.z = side * 0.12;
    headlightsGroup.add(bezel);

    // Bright upper DRL eyebrow + twin round LED projector optics inside each aggressive pod!
    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.140, 0.014, 0.016), mats.headlightLed);
    ledBar.position.set(side * 0.290, 0.762, 0.924);
    ledBar.rotation.y = side * -0.24;
    ledBar.rotation.z = side * 0.12;
    headlightsGroup.add(ledBar);

    for (const pxOff of [-0.032, 0.032]) {
      const proj = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.016, 16), mats.headlightLed);
      proj.rotation.x = Math.PI * 0.5;
      proj.position.set(side * 0.290 + pxOff, 0.734, 0.922);
      headlightsGroup.add(proj);
    }

    beamAnchors.push({
      position: [side * 0.29, 0.74, 0.95],
      target: [side * 0.42, 0.04, 6.4],
    });
    headHalos.push([side * 0.29, 0.74, 0.94]);
  }

  // 6. SEPARATE PART: Bright Wide Crimson Off-Road Rear LED Taillight Bar (`Taillights_Assembly`)
  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';

  const tailBezel = new THREE.Mesh(createRoundedRectExtrude(0.285, 0.066, 0.016, 0.046, 0.005), mats.satinBlackTrim);
  tailBezel.position.set(0, 0.805, -0.946);
  taillightsGroup.add(tailBezel);

  const tailBar = new THREE.Mesh(createRoundedRectExtrude(0.248, 0.040, 0.010, 0.018, 0.003), mats.taillightLed);
  tailBar.position.set(0, 0.805, -0.972);
  taillightsGroup.add(tailBar);

  const tailAnchors: [number, number, number][] = [[0, 0.81, -0.99]];
  const tailHalos: [number, number, number][] = [[0, 0.81, -0.99]];

  return {
    frontFenderShroud,
    frontBullbarRack,
    rearFenderBody,
    rearCargoRack,
    headlightsGroup,
    taillightsGroup,
    beamAnchors,
    headHalos,
    tailAnchors,
    tailHalos,
  };
}

/**
 * Assembles the complete modular Apex TrailHawk 700 4x4 Four-Wheeler (ATV)!
 */
export function buildSportAtvVehicle(mats: CarMaterials): BuiltVehicleAssembly {
  const root = new THREE.Group();
  root.name = 'TrailHawk_700_4x4_ATV';

  const bodyMain = new THREE.Group();
  bodyMain.name = 'ATV_Chassis_Main';
  root.add(bodyMain);

  // Clean stripe-free matte vulcanized off-road mud-tire rubber materials
  const carcassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1e2127'),
    roughness: 0.88,
    metalness: 0.03,
    envMapIntensity: 0.28,
  });
  const lugMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#14171c'),
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.22,
  });

  const { chassisGroup, steeringPivot, atvFrontWheelPivots } = buildAtvChassisSuspensionAndSteering(
    carcassMat,
    lugMat,
    mats,
  );
  bodyMain.add(chassisGroup);

  const hoodAssembly = buildAtvFrontHood(mats);
  root.add(hoodAssembly);

  const {
    frontFenderShroud,
    frontBullbarRack,
    rearFenderBody,
    rearCargoRack,
    headlightsGroup,
    taillightsGroup,
    beamAnchors,
    headHalos,
    tailAnchors,
    tailHalos,
  } = buildAtvBodyworkRacksAndLights(mats);

  root.add(frontFenderShroud);
  root.add(frontBullbarRack);
  root.add(rearFenderBody);
  root.add(rearCargoRack);
  root.add(headlightsGroup);
  root.add(taillightsGroup);

  const doorsMap: Record<DoorId, THREE.Group> = {
    frontLeft: frontFenderShroud,
    frontRight: frontBullbarRack,
    rearLeft: rearFenderBody,
    rearRight: rearCargoRack,
  };

  return {
    id: 'sportAtv',
    meta: VEHICLE_CATALOG.sportAtv,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly: headlightsGroup,
    taillightsAssembly: taillightsGroup,
    doorsMap,
    doorsList: [frontFenderShroud, frontBullbarRack, rearFenderBody, rearCargoRack],
    doorSpecs: ATV_PART_SPECS,
    hoodHinge: [...ATV_SPECS.hoodHinge],
    hoodMaxOpenRad: ATV_SPECS.hoodMaxOpenRad,
    headlightBeamAnchors: beamAnchors,
    headlightHaloPositions: headHalos,
    taillightGlowAnchors: tailAnchors,
    taillightHaloPositions: tailHalos,
    taillightHaloSize: [0.54, 0.24],
    steeringPivot,
    atvFrontWheelPivots,
  };
}
