import * as THREE from 'three';
import { DoorId } from './carDimensions';
import { CarMaterials } from './materials';
import {
  MOTO_PART_SPECS,
  MOTO_SPECS,
  evalTankHalfW,
  evalTankTopY,
} from './motorcycleSpecs';
import { buildLoftedPatch, buildTrimTube } from './surfaceLoft';
import { BuiltVehicleAssembly, LightAnchor, VEHICLE_CATALOG } from './vehicleTypes';

/**
 * Helper: Creates a sleek beveled extruded shape in XY centered at origin.
 */
function createExtrudedShape(
  pts: Array<[number, number]>,
  depth: number,
  bevel = 0.006,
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

/**
 * Helper: Creates a hollow metallic ring disc lying in YZ (normal along X axle) so wheel spokes
 * remain cleanly see-through inside floating brake rotors and rear drive sprockets!
 */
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
 * Builds an authentic 17" radial superbike wheel with curved MotoGP lean-profile tire carcass,
 * 5 Y-split forged racing spokes, crimson rim pinstripe, and floating drilled brake rotors / sprocket.
 */
function buildSuperbikeWheel(
  radius: number,
  width: number,
  rimRadius: number,
  isFront: boolean,
  mats: CarMaterials,
): THREE.Group {
  const wheel = new THREE.Group();
  wheel.name = isFront ? 'Superbike_Front_Wheel' : 'Superbike_Rear_Wheel';

  // 1. Curved Radial Superbike Slick Tire Profile (LatheGeometry revolved around X axle!)
  const profilePts: THREE.Vector2[] = [];
  const halfW = width * 0.5;
  const sidewallR = rimRadius - 0.004;
  const steps = 22;
  // Inner bead lip -> rounded shoulder -> fat radial crown -> opposite bead lip
  profilePts.push(new THREE.Vector2(sidewallR, -halfW * 0.84));
  for (let i = 0; i <= steps; i++) {
    const t = -1 + (2 * i) / steps; // -1..+1 across tire width
    const absT = Math.abs(t);
    // Superbike tires have a steep rounded profile for 55-degree cornering lean angles
    const radialFactor = Math.pow(Math.max(0, Math.cos(absT * Math.PI * 0.5)), 0.56);
    const r = sidewallR + (radius - sidewallR) * radialFactor;
    const axial = t * halfW;
    profilePts.push(new THREE.Vector2(r, axial));
  }
  profilePts.push(new THREE.Vector2(sidewallR, halfW * 0.84));

  const tireGeo = new THREE.LatheGeometry(profilePts, 44);
  tireGeo.rotateZ(Math.PI * 0.5);
  tireGeo.computeVertexNormals();
  const tireMesh = new THREE.Mesh(tireGeo, mats.tireTread);
  tireMesh.castShadow = true;
  tireMesh.receiveShadow = true;
  wheel.add(tireMesh);

  // 2. Lightweight Forged Aluminum Rim Barrel (open-ended!) + Racing Crimson Pinstripe on both lip faces
  const barrelGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, width * 0.82, 36, 1, true);
  barrelGeo.rotateZ(Math.PI * 0.5);
  const barrelMat = mats.satinWheelAlloy.clone();
  barrelMat.side = THREE.DoubleSide;
  wheel.add(new THREE.Mesh(barrelGeo, barrelMat));

  const innerBarrelGeo = new THREE.CylinderGeometry(rimRadius - 0.015, rimRadius - 0.015, width * 0.78, 36, 1, true);
  innerBarrelGeo.rotateZ(Math.PI * 0.5);
  const innerRimMat = mats.interiorDark.clone();
  innerRimMat.side = THREE.DoubleSide;
  wheel.add(new THREE.Mesh(innerBarrelGeo, innerRimMat));

  for (const side of [-1, 1] as const) {
    const lipRing = new THREE.Mesh(new THREE.TorusGeometry(rimRadius - 0.004, 0.011, 10, 42), mats.castAluminum);
    lipRing.rotation.y = Math.PI * 0.5;
    lipRing.position.x = side * (width * 0.39);
    wheel.add(lipRing);

    // Signature Japanese superbike factory crimson racing rim stripe!
    const stripeRing = new THREE.Mesh(new THREE.TorusGeometry(rimRadius - 0.002, 0.0045, 8, 42), mats.rubiconRedTowHook);
    stripeRing.rotation.y = Math.PI * 0.5;
    stripeRing.position.x = side * (width * 0.415);
    wheel.add(stripeRing);
  }

  // 3. Forged Center Hub + 5 Y-Split Twin Racing Spokes (10 sleek see-through metallic arms!)
  const hubGeo = new THREE.CylinderGeometry(0.048, 0.048, width * 0.74, 20);
  hubGeo.rotateZ(Math.PI * 0.5);
  wheel.add(new THREE.Mesh(hubGeo, mats.satinWheelAlloy));

  const axleCapGeo = new THREE.CylinderGeometry(0.020, 0.020, width * 0.94, 16);
  axleCapGeo.rotateZ(Math.PI * 0.5);
  wheel.add(new THREE.Mesh(axleCapGeo, mats.chromeTrim));

  const spokeLen = rimRadius - 0.044;
  for (let i = 0; i < 5; i++) {
    const baseAngle = (i * Math.PI * 2) / 5;
    for (const splay of [-0.18, 0.18]) {
      const midAngle = baseAngle + splay * 0.55;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.020, spokeLen, 0.013), mats.castAluminum);
      const rMid = 0.042 + spokeLen * 0.5;
      spoke.position.set(0, Math.cos(midAngle) * rMid, Math.sin(midAngle) * rMid);
      spoke.rotation.x = baseAngle + splay;
      wheel.add(spoke);
    }
  }

  // 4. Open-Spider Floating Drilled Brake Rotors & Open CNC Rear Drive Sprocket!
  if (isFront) {
    const frontDiscGeo = createHollowDisc(0.160, 0.120, 0.0055, 38);
    const frontSpiderRingGeo = createHollowDisc(0.120, 0.104, 0.007, 30);
    // Twin 320mm open-center floating front superbike rotors (left & right!)
    for (const side of [-1, 1] as const) {
      const rx = side * 0.068;
      const disc = new THREE.Mesh(frontDiscGeo, mats.brakeRotor);
      disc.position.x = rx;
      wheel.add(disc);

      // Anodized Gold Open Carrier Spider Ring + 5 Slim Radial Carrier Arms (spokes visible behind!)
      const spiderRing = new THREE.Mesh(frontSpiderRingGeo, mats.ohlinsGold);
      spiderRing.position.x = rx;
      wheel.add(spiderRing);

      for (let s = 0; s < 5; s++) {
        const ang = (s * Math.PI * 2) / 5 + 0.31;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.064, 0.015), mats.ohlinsGold);
        arm.position.set(rx, Math.cos(ang) * 0.076, Math.sin(ang) * 0.076);
        arm.rotation.x = ang;
        wheel.add(arm);
      }

      for (let b = 0; b < 10; b++) {
        const ang = (b * Math.PI * 2) / 10;
        const bobbin = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.011, 8), mats.satinBlackTrim);
        bobbin.rotation.z = Math.PI * 0.5;
        bobbin.position.set(rx, Math.cos(ang) * 0.120, Math.sin(ang) * 0.120);
        wheel.add(bobbin);
      }
    }
  } else {
    // Rear Right (-X): 220mm open-center stainless rear brake disc
    const rx = -0.106;
    const rearDisc = new THREE.Mesh(createHollowDisc(0.112, 0.076, 0.0055, 32), mats.brakeRotor);
    rearDisc.position.x = rx;
    wheel.add(rearDisc);
    for (let s = 0; s < 5; s++) {
      const ang = (s * Math.PI * 2) / 5;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.044, 0.013), mats.satinBlackTrim);
      arm.position.set(rx, Math.cos(ang) * 0.058, Math.sin(ang) * 0.058);
      arm.rotation.x = ang;
      wheel.add(arm);
    }

    // Rear Left (+X): Open-Spider CNC Gold 43-Tooth Rear Drive Sprocket!
    const sx = 0.108;
    const sprocketRing = new THREE.Mesh(createHollowDisc(0.102, 0.076, 0.008, 34), mats.ohlinsGold);
    sprocketRing.position.x = sx;
    wheel.add(sprocketRing);
    for (let s = 0; s < 5; s++) {
      const ang = (s * Math.PI * 2) / 5 + 0.25;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.044, 0.016), mats.ohlinsGold);
      arm.position.set(sx, Math.cos(ang) * 0.058, Math.sin(ang) * 0.058);
      arm.rotation.x = ang;
      wheel.add(arm);
    }
  }

  return wheel;
}

/**
 * Builds the entire Front Steering Assembly anchored to `steeringPivot` along the exact 24° rake axis:
 * Inverted Ohlins Gold USD Forks, CNC Triple Clamps, Carbon Front Fender, Twin Gold Radial Brembo Calipers,
 * Low Clip-On Racing Handlebars, Levers, Fluid Reservoir, and Glowing Full-Color TFT Instrument Dash!
 */
function buildFrontSteeringAssembly(mats: CarMaterials): {
  steeringHeadHolder: THREE.Group;
  steeringPivot: THREE.Group;
} {
  const { steeringHeadY, steeringHeadZ, rakeRad, forkSpacingHalfX, frontWheelRadius, frontAxleZ } = MOTO_SPECS;

  const steeringHeadHolder = new THREE.Group();
  steeringHeadHolder.name = 'Steering_Head_Axis_Holder';
  steeringHeadHolder.position.set(0, steeringHeadY, steeringHeadZ);
  // Negative X rotation maps local (0, -s, 0) downward & FORWARD (+Z) along exact 24-deg rake!
  steeringHeadHolder.rotation.x = -rakeRad;

  const steeringPivot = new THREE.Group();
  steeringPivot.name = 'Steering_Fork_Pivot';
  steeringHeadHolder.add(steeringPivot);

  // Exact local coordinates of front wheel axle inside steeringPivot so wheel rests strictly at y = 0!
  const dyWorld = frontWheelRadius - steeringHeadY;
  const dzWorld = frontAxleZ - steeringHeadZ;
  const axleLocalY = dyWorld * Math.cos(rakeRad) - dzWorld * Math.sin(rakeRad);
  const axleLocalZ = dyWorld * Math.sin(rakeRad) + dzWorld * Math.cos(rakeRad);

  // 1. Central Steering Stem + Sculpted CNC Billet Upper & Lower Triple Clamps
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 16), mats.satinBlackTrim);
  stem.position.set(0, -0.06, 0);
  steeringPivot.add(stem);

  for (const [cy, thick, mat] of [
    [0.035, 0.022, mats.castAluminum],
    [-0.145, 0.032, mats.satinBlackTrim],
  ] as const) {
    const clampPts: Array<[number, number]> = [
      [-forkSpacingHalfX - 0.034, axleLocalZ - 0.028],
      [forkSpacingHalfX + 0.034, axleLocalZ - 0.028],
      [forkSpacingHalfX + 0.028, axleLocalZ + 0.032],
      [0.032, 0.026],
      [-0.032, 0.026],
      [-forkSpacingHalfX - 0.028, axleLocalZ + 0.032],
    ];
    const clampGeo = createExtrudedShape(clampPts, thick, 0.004);
    clampGeo.rotateX(Math.PI * 0.5);
    const clamp = new THREE.Mesh(clampGeo, mat);
    clamp.position.set(0, cy, axleLocalZ * 0.5);
    steeringPivot.add(clamp);
  }

  // Anodized Blue/Gold Center Steering Stem Nut
  const stemNut = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 6), mats.ohlinsGold);
  stemNut.position.set(0, 0.052, 0);
  steeringPivot.add(stemNut);

  // 2. Twin Anodized Ohlins Gold Inverted (USD) Front Forks + Chrome Lower Stanchions + Radial Brembo Calipers
  for (const side of [-1, 1] as const) {
    const fx = side * forkSpacingHalfX;

    // Upper Gold Outer Fork Tube (diameter 52mm)
    const upperLen = 0.43;
    const upperTube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, upperLen, 20), mats.ohlinsGold);
    upperTube.position.set(fx, 0.055 - upperLen * 0.5, axleLocalZ);
    upperTube.castShadow = true;
    steeringPivot.add(upperTube);

    // Anodized Fork Preload Adjuster Cap on top
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.025, 0.016, 16), mats.kurokawaBluePaint);
    cap.position.set(fx, 0.062, axleLocalZ);
    steeringPivot.add(cap);

    // Lower Gleaming Chrome Inner Stanchion Tube (diameter 43mm)
    const lowerLen = Math.abs(axleLocalY) - 0.34;
    const lowerTube = new THREE.Mesh(new THREE.CylinderGeometry(0.0205, 0.0205, lowerLen, 18), mats.chromeTrim);
    lowerTube.position.set(fx, axleLocalY + lowerLen * 0.5 + 0.03, axleLocalZ);
    steeringPivot.add(lowerTube);

    // Fork Dust Seal Collar
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.0265, 0.025, 0.018, 16), mats.satinBlackTrim);
    seal.position.set(fx, 0.055 - upperLen, axleLocalZ);
    steeringPivot.add(seal);

    // Billet CNC Black Radial Axle Foot Block
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.075, 0.056), mats.satinBlackTrim);
    foot.position.set(fx, axleLocalY + 0.012, axleLocalZ);
    steeringPivot.add(foot);

    // Sculpted Curved 4-Piston Radial Monoblock Brake Caliper gripping rear of twin 320mm rotors!
    const caliperPts: Array<[number, number]> = [
      [-0.022, -0.056],
      [0.018, -0.044],
      [0.032, 0.0],
      [0.018, 0.046],
      [-0.022, 0.058],
      [-0.032, 0.016],
      [-0.032, -0.016],
    ];
    const caliperGeo = createExtrudedShape(caliperPts, 0.034, 0.005);
    caliperGeo.rotateY(Math.PI * 0.5);
    const caliper = new THREE.Mesh(caliperGeo, mats.ohlinsGold);
    caliper.position.set(side * 0.080, axleLocalY + 0.040, axleLocalZ - 0.118);
    caliper.rotation.x = 0.28;
    caliper.castShadow = true;
    steeringPivot.add(caliper);

    const caliperAccent = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.014, 0.036), mats.rubiconRedTowHook);
    caliperAccent.position.set(side * 0.080, axleLocalY + 0.042, axleLocalZ - 0.122);
    caliperAccent.rotation.x = 0.28;
    steeringPivot.add(caliperAccent);

    // 3. Low Swept Racing Clip-On Handlebars + Grips + Billet Levers + Switchgear!
    const barPts = [
      new THREE.Vector3(fx, 0.012, axleLocalZ),
      new THREE.Vector3(side * 0.16, 0.002, axleLocalZ - 0.035),
      new THREE.Vector3(side * MOTO_SPECS.handlebarHalfW, -0.028, axleLocalZ - 0.105),
    ];
    steeringPivot.add(new THREE.Mesh(buildTrimTube(barPts, 0.012, 14, 10, false), mats.satinBlackTrim));

    // Textured rubber racing grip + gold bar-end slider weight
    const gripStart = new THREE.Vector3(side * 0.21, -0.006, axleLocalZ - 0.052);
    const gripEnd = new THREE.Vector3(side * (MOTO_SPECS.handlebarHalfW - 0.012), -0.026, axleLocalZ - 0.100);
    steeringPivot.add(new THREE.Mesh(buildTrimTube([gripStart, gripEnd], 0.0165, 10, 12, false), mats.hardtopMatteBlack));

    const barEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.026, 12), mats.ohlinsGold);
    barEnd.position.copy(gripEnd).add(new THREE.Vector3(side * 0.016, -0.004, -0.008));
    barEnd.rotation.z = side * Math.PI * 0.46;
    steeringPivot.add(barEnd);

    // Adjustable CNC Brake (Right -X) & Clutch (Left +X) Levers swept ahead of grips
    const leverPts = [
      new THREE.Vector3(side * 0.20, -0.006, axleLocalZ - 0.028),
      new THREE.Vector3(side * 0.27, -0.015, axleLocalZ - 0.032),
      new THREE.Vector3(side * 0.33, -0.024, axleLocalZ - 0.058),
    ];
    steeringPivot.add(new THREE.Mesh(buildTrimTube(leverPts, 0.0055, 10, 8, false), mats.satinBlackTrim));
  }

  // Front Master Cylinder Brake Fluid Reservoir Cup (Right handlebar side)
  const fluidCup = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.015, 0.030, 14), mats.clearHeadlampGlass);
  fluidCup.position.set(-0.165, 0.038, axleLocalZ - 0.012);
  steeringPivot.add(fluidCup);
  const fluidCap = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.008, 14), mats.satinBlackTrim);
  fluidCap.position.set(-0.165, 0.054, axleLocalZ - 0.012);
  steeringPivot.add(fluidCap);

  // 4. Glowing Full-Color MotoGP TFT Digital Instrument Cluster mounted cleanly behind upper triple clamp!
  const dashGroup = new THREE.Group();
  dashGroup.position.set(0, 0.115, axleLocalZ + 0.088);
  dashGroup.rotation.x = -0.58; // Angled smoothly toward rider's eyes
  const dashBezel = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.082, 0.018), mats.satinBlackTrim);
  dashGroup.add(dashBezel);
  const dashScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.132, 0.068),
    new THREE.MeshStandardMaterial({
      map: mats.motorcycleTextures.tftDashTex,
      emissiveMap: mats.motorcycleTextures.tftDashTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.05,
    }),
  );
  dashScreen.position.z = -0.010;
  dashScreen.rotation.y = Math.PI; // Faces rider (-Z)!
  dashGroup.add(dashScreen);
  steeringPivot.add(dashGroup);

  // 5. Front Wheel + Sculpted Gloss Carbon-Fiber Front Fender hugging tire curvature!
  const frontWheelHolder = new THREE.Group();
  frontWheelHolder.position.set(0, axleLocalY, axleLocalZ);
  // Undo steeringHeadHolder rake so wheel + fender align cleanly upright with ground!
  frontWheelHolder.rotation.x = rakeRad;

  const frontWheel = buildSuperbikeWheel(
    MOTO_SPECS.frontWheelRadius,
    MOTO_SPECS.frontTireWidth,
    MOTO_SPECS.frontRimRadius,
    true,
    mats,
  );
  frontWheelHolder.add(frontWheel);

  // Sculpted Gloss Carbon Front Mudguard hugging the top 105° arc of the front slick
  const fR = MOTO_SPECS.frontWheelRadius + 0.018;
  const fenderGeo = buildLoftedPatch(
    18,
    10,
    (u, v) => {
      // u: -0.45 rad (rear) -> +1.05 rad (front beak), measured from top (+Y)
      const ang = -0.48 + 1.48 * u;
      const s = v * 2 - 1; // -1..+1 across width
      const halfSpan = 0.072 * (1 - 0.18 * Math.pow(u, 2));
      const x = s * halfSpan;
      const crownDrop = 0.022 * s * s;
      const r = fR - crownDrop;
      const y = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      return [x, y, z];
    },
    { flipWinding: false, uvScale: [1.5, 1.0] },
  );
  const fenderMat = mats.kurokawaCarbon.clone();
  fenderMat.side = THREE.DoubleSide;
  const frontFender = new THREE.Mesh(fenderGeo, fenderMat);
  frontFender.castShadow = true;
  frontWheelHolder.add(frontFender);

  // Sculpted tapered aerodynamic carbon fork-guard ears tying front fender smoothly into fork lowers
  const earPts: Array<[number, number]> = [
    [-0.036, 0.072],
    [0.040, 0.062],
    [0.014, -0.065],
    [-0.028, -0.055],
  ];
  const earGeo = createExtrudedShape(earPts, 0.008, 0.002);
  earGeo.rotateY(Math.PI * 0.5);
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(earGeo, mats.kurokawaCarbon);
    ear.position.set(side * 0.073, 0.225, -0.025);
    ear.rotation.x = -0.22;
    frontWheelHolder.add(ear);
  }

  steeringPivot.add(frontWheelHolder);

  return { steeringHeadHolder, steeringPivot };
}

/**
 * Builds the Cast Aluminum Twin-Spar Delta-Box Perimeter Frame, 999cc Inline-4 Engine,
 * Finned Curved Radiator, 4 Titanium Headers + Blued Hex Racing Muffler, Banana Swingarm,
 * Yellow Ohlins Monoshock, Gold Drive Chain, Rear Wheel, Rearset Footpegs & Hinged Kickstand!
 */
function buildChassisAndPowertrain(mats: CarMaterials): {
  chassisGroup: THREE.Group;
  kickstandPivot: THREE.Group;
} {
  const chassisGroup = new THREE.Group();
  chassisGroup.name = 'DeltaBox_Chassis_Engine_Drivetrain';

  const { rearAxleZ, rearWheelRadius, rearTireWidth, rearRimRadius, swingarmPivotZ, swingarmPivotY } = MOTO_SPECS;

  // 1. Rear 200/55 ZR17 Wide Superbike Slick Wheel
  const rearWheel = buildSuperbikeWheel(rearWheelRadius, rearTireWidth, rearRimRadius, false, mats);
  rearWheel.position.set(0, rearWheelRadius, rearAxleZ);
  chassisGroup.add(rearWheel);

  // 2. Cast Aluminum Twin-Spar Delta-Box Main Frame + Rear Subframe Trellis
  const headTube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.21, 18), mats.castAluminum);
  headTube.position.set(0, MOTO_SPECS.steeringHeadY - 0.04, MOTO_SPECS.steeringHeadZ - 0.015);
  headTube.rotation.x = -MOTO_SPECS.rakeRad;
  chassisGroup.add(headTube);

  for (const side of [-1, 1] as const) {
    // Upper sculpted aluminum delta-box main spar beam
    const mainSparPts = [
      new THREE.Vector3(side * 0.055, 0.80, 0.40),
      new THREE.Vector3(side * 0.145, 0.74, 0.18),
      new THREE.Vector3(side * 0.142, 0.59, -0.08),
      new THREE.Vector3(side * 0.132, swingarmPivotY, swingarmPivotZ),
    ];
    const spar = new THREE.Mesh(buildTrimTube(mainSparPts, 0.028, 22, 10, false), mats.castAluminum);
    spar.castShadow = true;
    chassisGroup.add(spar);

    // Lower cast aluminum engine-hanger spar
    const lowerSparPts = [
      new THREE.Vector3(side * 0.06, 0.70, 0.34),
      new THREE.Vector3(side * 0.135, 0.56, 0.14),
      new THREE.Vector3(side * 0.130, swingarmPivotY + 0.08, swingarmPivotZ),
    ];
    chassisGroup.add(new THREE.Mesh(buildTrimTube(lowerSparPts, 0.018, 16, 8, false), mats.castAluminum));

    // Exposed lightweight tubular magnesium/aluminum rear subframe bolted cleanly into main spar!
    const subTopPts = [
      new THREE.Vector3(side * 0.136, 0.625, -0.06),
      new THREE.Vector3(side * 0.118, 0.72, -0.26),
      new THREE.Vector3(side * 0.098, 0.815, -0.52),
      new THREE.Vector3(side * 0.072, 0.905, -0.78),
    ];
    chassisGroup.add(new THREE.Mesh(buildTrimTube(subTopPts, 0.012, 16, 8, false), mats.satinBlackTrim));

    const subBotPts = [
      new THREE.Vector3(side * 0.128, 0.46, -0.16),
      new THREE.Vector3(side * 0.096, 0.66, -0.46),
      new THREE.Vector3(side * 0.072, 0.875, -0.76),
    ];
    chassisGroup.add(new THREE.Mesh(buildTrimTube(subBotPts, 0.010, 14, 8, false), mats.satinBlackTrim));

    // Sculpted Matte-Black Side Under-Seat Subframe Infill Cowl (closes open gap below rider saddle!)
    const infillPts: Array<[number, number]> = [
      [-0.08, 0.64],
      [-0.15, 0.77],
      [-0.50, 0.84],
      [-0.54, 0.78],
      [-0.24, 0.66],
    ];
    const infillGeo = createExtrudedShape(infillPts, 0.018, 0.004);
    infillGeo.rotateY(-Math.PI * 0.5);
    const infillMidZ = 0.5 * (-0.08 + -0.54);
    const infillMidY = 0.5 * (0.64 + 0.84);
    const infill = new THREE.Mesh(infillGeo, mats.satinBlackTrim);
    infill.position.set(side * 0.114, infillMidY, infillMidZ);
    chassisGroup.add(infill);

    // 3. Sculpted Dual-Sided Cast Aluminum Banana/Gull-Arm Swingarm!
    const swingarmPts: Array<[number, number]> = [
      [swingarmPivotZ + 0.04, swingarmPivotY - 0.045],
      [swingarmPivotZ + 0.04, swingarmPivotY + 0.055],
      [-0.44, 0.445], // High gull-arm arch for exhaust clearance!
      [rearAxleZ - 0.04, rearWheelRadius + 0.036],
      [rearAxleZ - 0.04, rearWheelRadius - 0.034],
      [-0.44, 0.345],
    ];
    const armGeoClean = createExtrudedShape(swingarmPts, 0.034, 0.005);
    armGeoClean.rotateY(-Math.PI * 0.5);
    // Re-center to exact midpoint of swingarmPts because createExtrudedShape centered it!
    const midZ = 0.5 * (swingarmPivotZ + 0.04 + rearAxleZ - 0.04);
    const midY = 0.5 * (0.445 + rearWheelRadius - 0.034);
    const arm = new THREE.Mesh(armGeoClean, mats.castAluminum);
    arm.position.set(side * 0.132, midY, midZ);
    arm.castShadow = true;
    chassisGroup.add(arm);

    // CNC Rear Axle Adjuster Block & Gold Paddock Stand Spool
    const adjBlock = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.044, 0.064), mats.satinBlackTrim);
    adjBlock.position.set(side * 0.132, rearWheelRadius, rearAxleZ);
    chassisGroup.add(adjBlock);

    const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.026, 12), mats.ohlinsGold);
    spool.rotation.z = Math.PI * 0.5;
    spool.position.set(side * 0.158, rearWheelRadius - 0.034, rearAxleZ + 0.055);
    chassisGroup.add(spool);

    // 4. Billet CNC Racing Rearset Footpegs + Heel Guards!
    const pegBracket = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.10, 0.13), mats.castAluminum);
    pegBracket.position.set(side * 0.155, 0.36, -0.25);
    pegBracket.rotation.x = 0.25;
    chassisGroup.add(pegBracket);

    const footpeg = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.088, 12), mats.satinBlackTrim);
    footpeg.rotation.z = Math.PI * 0.5;
    footpeg.position.set(side * 0.195, 0.335, -0.29);
    chassisGroup.add(footpeg);

    const heelGuard = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.068, 0.075), mats.kurokawaCarbon);
    heelGuard.position.set(side * 0.162, 0.40, -0.23);
    heelGuard.rotation.x = 0.35;
    chassisGroup.add(heelGuard);
  }

  // Swingarm Cross-Brace & Gloss Carbon Rear Tire Hugger!
  const crossBrace = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.08), mats.castAluminum);
  crossBrace.position.set(0, 0.39, -0.30);
  chassisGroup.add(crossBrace);

  const hugR = rearWheelRadius + 0.022;
  const huggerGeo = buildLoftedPatch(
    14,
    8,
    (u, v) => {
      const ang = -0.10 + 1.05 * u; // curves forward-down from top of rear tire toward shock
      const s = v * 2 - 1;
      const x = s * 0.108;
      const r = hugR - 0.016 * s * s;
      return [x, rearWheelRadius + Math.cos(ang) * r, rearAxleZ + Math.sin(ang) * r];
    },
    { flipWinding: false },
  );
  const huggerMat = mats.kurokawaCarbon.clone();
  huggerMat.side = THREE.DoubleSide;
  chassisGroup.add(new THREE.Mesh(huggerGeo, huggerMat));

  // Rear Brake Caliper (Right side -X, mounted on swingarm above rear rotor)
  const rearCaliper = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.056, 0.078), mats.ohlinsGold);
  rearCaliper.position.set(-0.108, rearWheelRadius + 0.095, rearAxleZ + 0.02);
  chassisGroup.add(rearCaliper);

  // Visible Ohlins Yellow/Gold Rear Monoshock Absorber + Coil Spring!
  const shockGroup = new THREE.Group();
  shockGroup.position.set(0, 0.48, -0.26);
  shockGroup.rotation.x = 0.48;
  const shockRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.28, 12), mats.chromeTrim);
  shockGroup.add(shockRod);
  const shockBody = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 14), mats.ohlinsGold);
  shockBody.position.y = 0.07;
  shockGroup.add(shockBody);
  // Helical yellow/gold coil spring rings
  for (let i = 0; i < 7; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 8, 18), mats.yellowBrakeCaliper);
    coil.rotation.x = Math.PI * 0.5 + 0.12;
    coil.position.y = -0.09 + i * 0.027;
    shockGroup.add(coil);
  }
  chassisGroup.add(shockGroup);

  // Gold O-Ring Superbike Drive Chain (Left side +X, upper & lower runs connecting countershaft to rear sprocket)
  const chainUpper = buildTrimTube(
    [new THREE.Vector3(0.108, 0.415, -0.14), new THREE.Vector3(0.108, rearWheelRadius + 0.098, rearAxleZ)],
    0.009,
    12,
    6,
    false,
  );
  const chainLower = buildTrimTube(
    [new THREE.Vector3(0.108, 0.305, -0.14), new THREE.Vector3(0.108, rearWheelRadius - 0.098, rearAxleZ)],
    0.009,
    12,
    6,
    false,
  );
  chassisGroup.add(new THREE.Mesh(chainUpper, mats.ohlinsGold));
  chassisGroup.add(new THREE.Mesh(chainLower, mats.ohlinsGold));

  // 5. 999cc Liquid-Cooled Inline-4 Superbike Engine + Exposed Velocity Stacks (Visible when Tank Lifts!)
  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.30, 0.36), mats.satinBlackTrim);
  engineBlock.position.set(0, 0.44, 0.06);
  engineBlock.castShadow = true;
  chassisGroup.add(engineBlock);

  // Tilted 4-cylinder head block + silver magnesium valve cover
  const cylHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.22), mats.hardtopMatteBlack);
  cylHead.position.set(0, 0.62, 0.16);
  cylHead.rotation.x = 0.42;
  chassisGroup.add(cylHead);

  // Magnesium Bronze/Charcoal Clutch Cover (-X) & Stator Cover (+X) with radial bolt pattern!
  const clutchCover = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.098, 0.045, 22), mats.brakeCaliper);
  clutchCover.rotation.z = Math.PI * 0.5;
  clutchCover.position.set(-0.148, 0.37, 0.04);
  chassisGroup.add(clutchCover);

  const statorCover = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.085, 0.042, 22), mats.brakeCaliper);
  statorCover.rotation.z = Math.PI * 0.5;
  statorCover.position.set(0.146, 0.36, 0.09);
  chassisGroup.add(statorCover);

  // Open Carbon Airbox & 4 Anodized Gold Velocity Stack Trumpets (revealed when Fuel Tank lifts!)
  const airboxTray = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.045, 0.26), mats.kurokawaCarbon);
  airboxTray.position.set(0, 0.74, 0.14);
  chassisGroup.add(airboxTray);

  for (let i = 0; i < 4; i++) {
    const vx = -0.078 + i * 0.052;
    const trumpet = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.014, 0.065, 16, 1, true), mats.ohlinsGold);
    trumpet.position.set(vx, 0.785, 0.15);
    chassisGroup.add(trumpet);
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.06, 12), mats.interiorDark);
    bore.position.set(vx, 0.78, 0.15);
    chassisGroup.add(bore);
  }

  // Curved Aluminum Finned Radiator & Oil Cooler behind front tire
  const radiator = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.036), mats.castAluminum);
  radiator.position.set(0, 0.52, 0.35);
  radiator.rotation.x = 0.38;
  chassisGroup.add(radiator);
  const radMesh = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.21, 0.040), mats.honeycombGrille);
  radMesh.position.set(0, 0.52, 0.355);
  radMesh.rotation.x = 0.38;
  chassisGroup.add(radMesh);

  // 6. 4-into-2-into-1 Brushed Titanium Exhaust Headers + Upswept Hexagonal Titanium & Blued-Tip Racing Muffler!
  for (let i = 0; i < 4; i++) {
    const hx = -0.09 + i * 0.06;
    const hdrPts = [
      new THREE.Vector3(hx, 0.56, 0.24),
      new THREE.Vector3(hx * 1.15, 0.40, 0.32),
      new THREE.Vector3(hx * 0.85, 0.22, 0.22),
      new THREE.Vector3(-0.04 + hx * 0.35, 0.18, -0.06),
    ];
    chassisGroup.add(new THREE.Mesh(buildTrimTube(hdrPts, 0.016, 18, 8, false), mats.titaniumExhaust));
  }

  // Under-engine exhaust collector box + sweeping titanium mid-pipe to right side (-X)
  const collector = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.085, 0.24), mats.titaniumExhaust);
  collector.position.set(-0.04, 0.20, -0.14);
  chassisGroup.add(collector);

  const midPipePts = [
    new THREE.Vector3(-0.08, 0.20, -0.22),
    new THREE.Vector3(-0.185, 0.24, -0.34),
    new THREE.Vector3(-0.205, 0.33, -0.45),
  ];
  chassisGroup.add(new THREE.Mesh(buildTrimTube(midPipePts, 0.025, 14, 12, false), mats.titaniumExhaust));

  // Sculpted Upswept Hexagonal Akrapovic-Style Titanium Muffler Canister + Carbon End Cap + Blued Tip!
  const mufflerGroup = new THREE.Group();
  mufflerGroup.position.set(-0.212, 0.44, -0.58);
  mufflerGroup.rotation.x = 0.52; // Aggressive MotoGP upsweep parallel to rear tail (-Z tip rises +Y)!
  mufflerGroup.rotation.y = 0.06;

  const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.056, 0.34, 6), mats.titaniumExhaust);
  canister.rotation.x = Math.PI * 0.5;
  canister.castShadow = true;
  mufflerGroup.add(canister);

  // Heat-blued titanium weld band & carbon-fiber outlet end cap
  const heatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.050, 0.065, 6), mats.titaniumBlueTip);
  heatBand.rotation.x = Math.PI * 0.5;
  heatBand.position.z = -0.14;
  mufflerGroup.add(heatBand);

  const carbonCap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.047, 0.065, 6), mats.kurokawaCarbon);
  carbonCap.rotation.x = Math.PI * 0.5;
  carbonCap.position.z = -0.195;
  mufflerGroup.add(carbonCap);

  const outletTip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.038, 16), mats.titaniumBlueTip);
  outletTip.rotation.x = Math.PI * 0.5;
  outletTip.position.z = -0.235;
  mufflerGroup.add(outletTip);

  const outletBore = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 14), mats.exhaustInner);
  outletBore.rotation.x = Math.PI * 0.5;
  outletBore.position.z = -0.248;
  mufflerGroup.add(outletBore);

  // Carbon exhaust clamp strap tying muffler to rear subframe
  const clampStrap = new THREE.Mesh(new THREE.TorusGeometry(0.053, 0.006, 8, 6), mats.kurokawaCarbon);
  clampStrap.position.z = -0.02;
  mufflerGroup.add(clampStrap);
  chassisGroup.add(mufflerGroup);

  // 7. Hinged Forged Aluminum Side Kickstand (Left side +X) — folds down cleanly when Parked Lean is active!
  const kickstandPivot = new THREE.Group();
  kickstandPivot.name = 'Side_Kickstand_Pivot';
  kickstandPivot.position.set(0.145, 0.25, -0.10);

  // Retracted pose: tucked cleanly rearward along lower swingarm; deployed pose rotates down & outward!
  const standLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.011, 0.255, 10), mats.satinBlackTrim);
  standLeg.position.set(0.01, -0.128, 0);
  kickstandPivot.add(standLeg);

  const standFoot = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.012, 0.054), mats.castAluminum);
  standFoot.position.set(0.015, -0.250, 0);
  kickstandPivot.add(standFoot);

  // Default upright studio pose: folded neatly rearward (+X rotation swings -Y leg rearward along -Z)
  kickstandPivot.rotation.x = Math.PI * 0.47;
  kickstandPivot.rotation.z = 0.04;
  chassisGroup.add(kickstandPivot);

  return { chassisGroup, kickstandPivot };
}

/**
 * Builds the Sculpted Predator Aero Nose Cowl, Central Ram-Air Duct, MotoGP Carbon Downforce Winglets,
 * Double-Bubble Smoked Windscreen, Aero Folding Mirrors, and Separate Twin-Blade LED Headlights!
 */
function buildNoseAndHeadlights(mats: CarMaterials): {
  noseGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  beamAnchors: LightAnchor[];
  haloPositions: [number, number, number][];
} {
  const noseGroup = new THREE.Group();
  noseGroup.name = 'Aero_Nose_Cowl_And_Winglets';

  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';

  const paint = mats.kurokawaBluePaint;
  const paintDouble = paint.clone();
  paintDouble.side = THREE.DoubleSide;

  // 1. Sculpted Aerodynamic Predator Upper Nose Cowl (Lofted smooth swept shell!)
  const noseGeo = buildLoftedPatch(
    28,
    14,
    (u, v) => {
      const s = u * 2 - 1; // -1..+1 left-right
      const absS = Math.abs(s);
      // v: 0 = sharp front predatory beak (+0.955), 1 = upper cowl edge around screen/mirrors (+0.48)
      const zCenter = 0.955 - 0.45 * v;
      // Swept-back predatory V-arrow planform!
      const z = zCenter - 0.14 * Math.pow(absS, 1.45) * (1 - 0.25 * v);
      const halfW = 0.125 + 0.125 * Math.pow(v, 0.68);
      const x = s * halfW;
      // Sharp sculpted nose ridge rising smoothly toward windscreen base
      const yCenter = 0.735 + 0.235 * Math.pow(v, 0.85);
      const yDrop = 0.145 * Math.pow(absS, 1.35) * (1 - 0.35 * v);
      const y = yCenter - yDrop;
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [1.6, 1.2] },
  );
  const noseMesh = new THREE.Mesh(noseGeo, paintDouble);
  noseMesh.castShadow = true;
  noseMesh.receiveShadow = true;
  noseGroup.add(noseMesh);

  // Recessed Dark Matte-Carbon Inner Nose Mouth Cavity (tucked cleanly INSIDE nose brow — zero floating boxes!)
  const noseInnerGeo = buildLoftedPatch(
    22,
    8,
    (u, v) => {
      const s = u * 2 - 1;
      const absS = Math.abs(s);
      // v: 0 = lower lip tucked below headlights, 1 = upper inner recess meeting nose brow
      const z = 0.885 - 0.125 * Math.pow(absS, 1.4) + 0.03 * v;
      const halfW = 0.185 - 0.015 * v;
      const x = s * halfW;
      const y = 0.650 + 0.095 * v - 0.068 * Math.pow(absS, 1.35);
      return [x, y, z];
    },
    { flipWinding: true },
  );
  const innerMat = mats.interiorDark.clone();
  innerMat.side = THREE.DoubleSide;
  noseGroup.add(new THREE.Mesh(noseInnerGeo, innerMat));

  // Flush Recessed Central Carbon Ram-Air Intake Scoop (tucked neatly inside beak center!)
  const ramAirBezel = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.038, 0.055), mats.kurokawaCarbon);
  ramAirBezel.position.set(0, 0.715, 0.892);
  ramAirBezel.rotation.x = 0.18;
  noseGroup.add(ramAirBezel);

  const ramAirCore = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.026, 0.020), mats.honeycombGrille);
  ramAirCore.position.set(0, 0.713, 0.916);
  ramAirCore.rotation.x = 0.18;
  noseGroup.add(ramAirCore);

  // Sculpted Double-Bubble Smoked Racing Windscreen!
  const screenGeo = buildLoftedPatch(
    24,
    14,
    (u, v) => {
      const s = u * 2 - 1;
      const absS = Math.abs(s);
      // v: 0 = front nose junction (z=0.82, y=0.84), 1 = windscreen peak (z=0.43, y=1.155)
      const z = 0.835 - 0.405 * v - 0.05 * absS * absS * (1 - 0.4 * v);
      const halfW = 0.145 * (1 - 0.22 * v) + 0.025 * Math.sin(v * Math.PI);
      const x = s * halfW;
      // Double-bubble center aero dome bulge!
      const dome = 0.032 * Math.sin(v * Math.PI) * Math.cos(absS * Math.PI * 0.5);
      const y = 0.825 + 0.325 * Math.pow(v, 0.84) + dome - 0.088 * absS * absS;
      return [x, y, z];
    },
    { flipWinding: true },
  );
  const screenMat = mats.tintedGlass.clone();
  screenMat.side = THREE.DoubleSide;
  const windscreen = new THREE.Mesh(screenGeo, screenMat);
  windscreen.renderOrder = 3;
  noseGroup.add(windscreen);

  // 2. MotoGP Biplane Gloss Carbon-Fiber Aero Downforce Winglets + Tapered Aero Folding Mirrors!
  const mirrorPodPts: Array<[number, number]> = [
    [-0.054, -0.016],
    [0.052, -0.024],
    [0.058, 0.018],
    [-0.044, 0.024],
  ];
  const mirrorPodGeo = createExtrudedShape(mirrorPodPts, 0.028, 0.005);

  for (const side of [-1, 1] as const) {
    // Swept aerodynamic MotoGP downforce winglet integrated flush into upper fairing cheek!
    const wingPts: Array<[number, number]> = [
      [0.0, 0.0],
      [0.145, -0.022],
      [0.135, -0.038],
      [0.015, -0.022],
    ];
    const wingGeo = createExtrudedShape(wingPts, 0.145, 0.003);
    wingGeo.rotateY(Math.PI * 0.5);
    const wing = new THREE.Mesh(wingGeo, mats.kurokawaCarbon);
    wing.position.set(side * 0.232, 0.692, 0.695);
    wing.rotation.z = side * -0.14;
    wing.rotation.y = side * -0.26;
    wing.castShadow = true;
    noseGroup.add(wing);

    // Winglet vertical endplate fin with crisp electric crimson racing stripe!
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.054, 0.155), mats.kurokawaCarbon);
    endplate.position.set(side * 0.296, 0.698, 0.680);
    endplate.rotation.y = side * -0.22;
    noseGroup.add(endplate);

    const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.009, 0.145), mats.rubiconRedTowHook);
    wingStripe.position.set(side * 0.297, 0.715, 0.680);
    wingStripe.rotation.y = side * -0.22;
    noseGroup.add(wingStripe);

    // Sleek Aero Stalk Fairing Mirrors with Integrated Amber LED Turn-Signal Blades!
    const mirrorStalkPts = [
      new THREE.Vector3(side * 0.142, 0.955, 0.67),
      new THREE.Vector3(side * 0.225, 1.035, 0.64),
      new THREE.Vector3(side * 0.298, 1.065, 0.625),
    ];
    noseGroup.add(new THREE.Mesh(buildTrimTube(mirrorStalkPts, 0.0075, 12, 8, false), mats.satinBlackTrim));

    const mirrorPod = new THREE.Mesh(mirrorPodGeo, mats.satinBlackTrim);
    mirrorPod.scale.x = side;
    mirrorPod.position.set(side * 0.340, 1.072, 0.622);
    mirrorPod.rotation.y = side * -0.22;
    mirrorPod.rotation.z = side * 0.08;
    noseGroup.add(mirrorPod);

    const mirrorAmber = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.009, 0.008), mats.amberMarker);
    mirrorAmber.position.set(side * 0.343, 1.072, 0.639);
    mirrorAmber.rotation.y = side * -0.22;
    headlightsGroup.add(mirrorAmber);
  }

  // 3. SEPARATE PART: Flush Razor-Sharp Japanese Squinting Twin-Blade LED Headlights & Recessed Projectors!
  const beamAnchors: LightAnchor[] = [];
  const haloPositions: [number, number, number][] = [];

  for (const side of [-1, 1] as const) {
    // Razor-thin slanted Japanese LED DRL eyebrow tucked smoothly along nose brow line!
    const drlPts = [
      new THREE.Vector3(side * 0.052, 0.708, 0.922),
      new THREE.Vector3(side * 0.115, 0.720, 0.888),
      new THREE.Vector3(side * 0.175, 0.738, 0.830),
    ];
    headlightsGroup.add(new THREE.Mesh(buildTrimTube(drlPts, 0.008, 14, 8, false), mats.headlightLed));

    // Recessed circular bi-LED optical projector lens nested cleanly inside the dark nose mouth!
    const projBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.024, 18), mats.chromeTrim);
    projBezel.rotation.x = Math.PI * 0.5;
    projBezel.rotation.z = side * 0.28;
    projBezel.position.set(side * 0.105, 0.684, 0.888);
    headlightsGroup.add(projBezel);

    const projLens = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 16), mats.headlightLed);
    projLens.rotation.x = Math.PI * 0.5;
    projLens.rotation.z = side * 0.28;
    projLens.position.set(side * 0.107, 0.684, 0.896);
    headlightsGroup.add(projLens);

    beamAnchors.push({
      position: [side * 0.105, 0.69, 0.92],
      target: [side * 0.22, 0.04, 6.2],
    });
    haloPositions.push([side * 0.11, 0.705, 0.915]);
  }

  return { noseGroup, headlightsGroup, beamAnchors, haloPositions };
}

/**
 * SEPARATE HINGED PART (`Hood_Engine_Roof`):
 * Sculpted Muscular Knee-Grip Superbike Fuel Tank + Carbon Center Spine + Billet Racing Fuel Cap!
 * Pivots upward at rear hinge (`MOTO_SPECS.tankHinge`) to reveal the 4 gold velocity stacks underneath!
 */
function buildSculptedFuelTank(mats: CarMaterials): THREE.Group {
  const tankPivot = new THREE.Group();
  tankPivot.name = 'Hood_Engine_Roof';
  tankPivot.position.set(...MOTO_SPECS.tankHinge);

  const local = new THREE.Group();
  local.position.set(-MOTO_SPECS.tankHinge[0], -MOTO_SPECS.tankHinge[1], -MOTO_SPECS.tankHinge[2]);
  tankPivot.add(local);

  const zRear = -0.16;
  const zFront = 0.41;

  // Compound-curved sculpted superbike fuel tank shell (smooth dome + sculpted knee pockets!)
  const tankGeo = buildLoftedPatch(
    28,
    20,
    (u, v) => {
      // u: 0 = left lower skirt, 0.5 = top center ridge, 1 = right lower skirt
      // v: 0 = rear seat junction, 1 = front triple-clamp snout
      const ang = (u - 0.5) * Math.PI * 1.18; // -106° .. +106° wrap around cross-section
      const z = zRear + (zFront - zRear) * v;
      const topY = evalTankTopY(v);
      const baseY = 0.745 - 0.025 * Math.sin(v * Math.PI);
      const halfW = evalTankHalfW(v);
      const height = topY - baseY;

      const x = Math.sin(ang) * halfW;
      const y = baseY + Math.max(-0.04, Math.cos(ang)) * height;
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [1.8, 1.4] },
  );
  const tankMat = mats.kurokawaBluePaint.clone();
  tankMat.side = THREE.DoubleSide;
  const tankMesh = new THREE.Mesh(tankGeo, tankMat);
  tankMesh.castShadow = true;
  tankMesh.receiveShadow = true;
  local.add(tankMesh);

  // Gloss Carbon-Fiber Center Tank Spine Strip + Billet Aluminum Flush Racing Fuel Cap!
  const spineGeo = buildLoftedPatch(
    10,
    14,
    (u, v) => {
      const s = u * 2 - 1;
      const z = zRear + 0.04 + (zFront - zRear - 0.08) * v;
      const t = (z - zRear) / (zFront - zRear);
      const x = s * 0.046 * (1 - 0.25 * Math.abs(v - 0.5));
      const y = evalTankTopY(t) + 0.006 - 0.005 * s * s;
      return [x, y, z];
    },
    { flipWinding: true },
  );
  local.add(new THREE.Mesh(spineGeo, mats.kurokawaCarbon));

  // CNC Flush Aluminum Racing Fuel Cap with Hex Fasteners
  const capZ = 0.19;
  const capT = (capZ - zRear) / (zFront - zRear);
  const capY = evalTankTopY(capT) + 0.008;
  const capRing = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.046, 0.012, 24), mats.castAluminum);
  capRing.position.set(0, capY, capZ);
  capRing.rotation.x = 0.22;
  local.add(capRing);
  const capCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.015, 18), mats.satinBlackTrim);
  capCenter.position.set(0, capY + 0.002, capZ);
  capCenter.rotation.x = 0.22;
  local.add(capCenter);

  // Conformal anti-slip rubber knee-grip tank pads hugging exact compound curvature of both flanks!
  for (const side of [-1, 1] as const) {
    const padGeo = buildLoftedPatch(
      10,
      10,
      (u, v) => {
        // u: vertical band along lower-mid flank; v: longitudinal knee pocket span (0.14..0.54)
        const vT = 0.14 + 0.40 * v;
        const z = zRear + (zFront - zRear) * vT;
        const topY = evalTankTopY(vT);
        const baseY = 0.745 - 0.025 * Math.sin(vT * Math.PI);
        const halfW = evalTankHalfW(vT) + 0.004;
        const height = topY - baseY;
        const angCenter = side * (Math.PI * 0.38);
        const angSpan = 0.28 * (1 - 0.35 * Math.abs(v * 2 - 1));
        const ang = angCenter + (u - 0.5) * angSpan;
        return [Math.sin(ang) * halfW, baseY + Math.cos(ang) * height, z];
      },
      { flipWinding: side === -1 },
    );
    const padMat = mats.hardtopMatteBlack.clone();
    padMat.side = THREE.DoubleSide;
    local.add(new THREE.Mesh(padGeo, padMat));
  }

  return tankPivot;
}

/**
 * SEPARATE DETACHABLE PARTS (`Fairing_Left` & `Fairing_Right`):
 * Sculpted Multi-Layered Japanese Side Aero Fairings with Shark-Gill Radiator Vents
 * and Crisp Non-Mirrored "KUROKAWA / R1000RR / クロカワ" Racing Graphics!
 */
function buildSideAeroFairing(side: 1 | -1, mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = side === 1 ? 'Fairing_Left' : 'Fairing_Right';

  const paintDouble = mats.kurokawaBluePaint.clone();
  paintDouble.side = THREE.DoubleSide;

  // Sculpted aerodynamic side fairing skin sweeping smoothly from nose cheeks down over engine/radiator!
  const fairingGeo = buildLoftedPatch(
    22,
    14,
    (u, v) => {
      // u: 0 = rear trailing edge near rider knee, 1 = front leading edge meeting nose cowl
      // v: 0 = bottom belly pan edge, 1 = upper shoulder meeting frame/tank
      const zRearEdge = -0.08 + 0.16 * v;
      const zFrontEdge = 0.44 + 0.38 * Math.pow(v, 0.72);
      const z = zRearEdge + (zFrontEdge - zRearEdge) * u;

      const yBot = 0.255 + 0.14 * u * u;
      const yTop = 0.72 + 0.14 * Math.sin(u * Math.PI * 0.85);
      const y = yBot + (yTop - yBot) * v;

      // Sculpted aerodynamic out-flare at mid-body + tucked chin & tapered rear
      const bellyTuck = 0.045 * Math.pow(1 - v, 1.5);
      const bulge = 0.042 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
      const xMag = 0.215 - bellyTuck + bulge - 0.04 * Math.pow(1 - u, 2);
      return [side * xMag, y, z];
    },
    { flipWinding: side === -1, uvScale: [1.5, 1.2] },
  );
  const fairingMesh = new THREE.Mesh(fairingGeo, paintDouble);
  fairingMesh.castShadow = true;
  fairingMesh.receiveShadow = true;
  group.add(fairingMesh);

  // Recessed Dark Carbon Shark-Gill Heat-Extraction Vent cleanly tucked at rear-upper fairing edge (clear of livery!)
  const gillBack = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.11, 0.12), mats.kurokawaCarbon);
  gillBack.position.set(side * 0.194, 0.615, 0.09);
  gillBack.rotation.y = side * -0.22;
  gillBack.rotation.z = side * 0.12;
  group.add(gillBack);

  for (let k = 0; k < 3; k++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.010, 0.10), mats.satinBlackTrim);
    fin.position.set(side * 0.198, 0.585 + k * 0.028, 0.09);
    fin.rotation.y = side * -0.22;
    group.add(fin);
  }

  // Non-Mirrored Crisp "KUROKAWA / R1000RR / クロカワ" Racing Livery Decal conformal to mid-forward fairing!
  const decalGeo = buildLoftedPatch(
    16,
    8,
    (u, v) => {
      // Viewing +X from +X: left-to-right runs front(+Z)->rear(-Z) (uGeom decreasing).
      // Viewing -X from -X: left-to-right runs rear(-Z)->front(+Z) (uGeom increasing).
      const uGeom = side === 1 ? 0.88 - 0.58 * u : 0.30 + 0.58 * u;
      const vGeom = 0.18 + 0.44 * v;
      const zRearEdge = -0.08 + 0.16 * vGeom;
      const zFrontEdge = 0.44 + 0.38 * Math.pow(vGeom, 0.72);
      const z = zRearEdge + (zFrontEdge - zRearEdge) * uGeom;

      const yBot = 0.255 + 0.14 * uGeom * uGeom;
      const yTop = 0.72 + 0.14 * Math.sin(uGeom * Math.PI * 0.85);
      const y = yBot + (yTop - yBot) * vGeom;

      const bellyTuck = 0.045 * Math.pow(1 - vGeom, 1.5);
      const bulge = 0.042 * Math.sin(uGeom * Math.PI) * Math.sin(vGeom * Math.PI);
      const xMag = 0.215 - bellyTuck + bulge - 0.04 * Math.pow(1 - uGeom, 2) + 0.005;
      return [side * xMag, y, z];
    },
    { flipWinding: side === 1 },
  );
  const decalMat = new THREE.MeshPhysicalMaterial({
    map: mats.motorcycleTextures.fairingSideTex,
    transparent: true,
    alphaTest: 0.06,
    roughness: 0.20,
    metalness: 0.18,
    clearcoat: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
  });
  group.add(new THREE.Mesh(decalGeo, decalMat));

  return group;
}

/**
 * SEPARATE DETACHABLE PART (`BellyPan_Lower`):
 * Gloss 2x2 Twill Carbon-Fiber Aerodynamic Under-Engine Belly Pan!
 */
function buildCarbonBellyPan(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'BellyPan_Lower';

  const carbonDouble = mats.kurokawaCarbon.clone();
  carbonDouble.side = THREE.DoubleSide;

  const panGeo = buildLoftedPatch(
    18,
    12,
    (u, v) => {
      // u: wraps around belly from +X side (-1) through bottom keel (0) to -X side (+1)
      const s = u * 2 - 1;
      const absS = Math.abs(s);
      // v: 0 = rear near collector (-0.28), 1 = front chin scoop (+0.42)
      const z = -0.28 + 0.70 * v;
      const halfW = 0.175 * (1 - 0.24 * Math.pow(v, 1.4));
      const x = s * halfW;
      const keelY = MOTO_SPECS.groundClearanceY + 0.065 * Math.pow(v, 1.8);
      const sideRise = 0.125 * Math.pow(absS, 1.25);
      const y = keelY + sideRise;
      return [x, y, z];
    },
    { flipWinding: false, uvScale: [2.0, 2.0] },
  );
  const panMesh = new THREE.Mesh(panGeo, carbonDouble);
  panMesh.castShadow = true;
  group.add(panMesh);

  // Subtle electric crimson bottom pinstripe accent strictly confined to carbon belly pan flank
  for (const side of [-1, 1] as const) {
    const stripePts = [
      new THREE.Vector3(side * 0.168, 0.222, -0.21),
      new THREE.Vector3(side * 0.162, 0.238, 0.06),
      new THREE.Vector3(side * 0.140, 0.278, 0.34),
    ];
    group.add(new THREE.Mesh(buildTrimTube(stripePts, 0.0045, 12, 6, false), mats.rubiconRedTowHook));
  }

  return group;
}

/**
 * SEPARATE DETACHABLE PART (`Tail_Cowling_Rear`) + SEPARATE TAILLIGHTS (`Taillights_Assembly`):
 * Razor-Sharp Upswept Hollow-Wing Japanese Tail Section, Alcantara Rider Saddle, Solo Cowl,
 * Fender-Eliminator Japanese Plate Holder & Twin Split-Blade Crimson LED Taillights!
 */
function buildTailAndTaillights(mats: CarMaterials): {
  tailGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  glowAnchors: [number, number, number][];
  haloPositions: [number, number, number][];
} {
  const tailGroup = new THREE.Group();
  tailGroup.name = 'Tail_Cowling_Rear';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';

  const paintDouble = mats.kurokawaBluePaint.clone();
  paintDouble.side = THREE.DoubleSide;

  // 1. Sculpted Matte Alcantara Rider Saddle (tucked snugly between fuel tank rear & tail cowl!)
  const saddleGeo = buildLoftedPatch(
    16,
    12,
    (u, v) => {
      const s = u * 2 - 1;
      const absS = Math.abs(s);
      // v: 0 = front tucked under fuel tank (-0.15), 1 = rear rider bum-stop (-0.54)
      const z = -0.15 - 0.39 * v;
      const halfW = 0.125 + 0.032 * Math.sin(v * Math.PI);
      const x = s * halfW;
      const yCenter = MOTO_SPECS.seatY + 0.045 * Math.pow(v, 2.2) - 0.015 * Math.sin(v * Math.PI);
      const y = yCenter - 0.038 * absS * absS;
      return [x, y, z];
    },
    { flipWinding: false },
  );
  const saddle = new THREE.Mesh(saddleGeo, mats.alcantaraSeat);
  saddle.castShadow = true;
  tailGroup.add(saddle);

  // 2. Sculpted Upswept Solo Rear Tail Cowling + Signature Japanese Open Aero Pass-Through Wings!
  const cowlGeo = buildLoftedPatch(
    22,
    14,
    (u, v) => {
      const s = u * 2 - 1;
      const absS = Math.abs(s);
      // v: 0 = behind rider saddle (-0.52), 1 = razor-sharp tail tip (-1.01)
      const z = -0.52 - 0.49 * v;
      const halfW = 0.148 * (1 - 0.62 * Math.pow(v, 1.15));
      const x = s * halfW;
      const yTop = 0.895 + 0.105 * Math.pow(v, 0.78) - 0.025 * v * v;
      const y = yTop - 0.075 * Math.pow(absS, 1.45) * (1 - 0.35 * v);
      return [x, y, z];
    },
    { flipWinding: false, uvScale: [1.4, 1.4] },
  );
  const cowlMesh = new THREE.Mesh(cowlGeo, paintDouble);
  cowlMesh.castShadow = true;
  cowlMesh.receiveShadow = true;
  tailGroup.add(cowlMesh);

  // Gloss Carbon Undertail Aero Tray + Open Side Wing Strakes (R1 / CBR1000RR-R hollow aero tail!)
  const undertailGeo = buildLoftedPatch(
    14,
    10,
    (u, v) => {
      const s = u * 2 - 1;
      const z = -0.34 - 0.65 * v;
      const halfW = 0.125 * (1 - 0.56 * v);
      const x = s * halfW;
      const y = 0.745 + 0.215 * Math.pow(v, 0.95) + 0.018 * s * s;
      return [x, y, z];
    },
    { flipWinding: true },
  );
  tailGroup.add(new THREE.Mesh(undertailGeo, mats.kurokawaCarbon));

  for (const side of [-1, 1] as const) {
    // Sleek raised aerodynamic wing fin along tail sides
    const finPts = [
      new THREE.Vector3(side * 0.142, 0.84, -0.54),
      new THREE.Vector3(side * 0.128, 0.915, -0.78),
      new THREE.Vector3(side * 0.068, 0.965, -0.99),
    ];
    tailGroup.add(new THREE.Mesh(buildTrimTube(finPts, 0.011, 14, 8, false), mats.kurokawaCarbon));
  }

  // Minimal Billet Fender-Eliminator Tail Tidy + Authentic Japanese White/Green Motorcycle License Plate!
  const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.14, 0.014), mats.satinBlackTrim);
  stalk.position.set(0, 0.81, -0.88);
  stalk.rotation.x = 0.62;
  tailGroup.add(stalk);

  const plateGroup = new THREE.Group();
  plateGroup.position.set(0, 0.745, -0.945);
  plateGroup.rotation.x = 0.48;
  const plateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.114, 0.008), mats.satinBlackTrim);
  plateGroup.add(plateFrame);
  const plateFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.156, 0.104),
    new THREE.MeshStandardMaterial({
      map: mats.motorcycleTextures.jpPlateTex,
      roughness: 0.35,
      metalness: 0.1,
    }),
  );
  plateFace.position.z = -0.005;
  plateFace.rotation.y = Math.PI;
  plateGroup.add(plateFace);

  // Micro LED rear amber turn stalks beside plate
  for (const side of [-1, 1] as const) {
    const turnStalk = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.014), mats.satinBlackTrim);
    turnStalk.position.set(side * 0.102, 0.036, 0);
    plateGroup.add(turnStalk);
    const turnLed = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.010, 0.008), mats.amberMarker);
    turnLed.position.set(side * 0.112, 0.036, -0.006);
    plateGroup.add(turnLed);
  }
  tailGroup.add(plateGroup);

  // 3. SEPARATE PART: Razor-Sharp Split-Blade Crimson LED Taillights inside Tail Cavity!
  const tailHousing = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.045, 0.05), mats.interiorDark);
  tailHousing.position.set(0, 0.945, -0.975);
  taillightsGroup.add(tailHousing);

  for (const side of [-1, 1] as const) {
    const bladePts = [
      new THREE.Vector3(side * 0.018, 0.935, -1.015),
      new THREE.Vector3(side * 0.055, 0.955, -0.995),
      new THREE.Vector3(side * 0.088, 0.972, -0.945),
    ];
    taillightsGroup.add(new THREE.Mesh(buildTrimTube(bladePts, 0.009, 12, 8, false), mats.taillightLed));
  }

  const glowAnchors: [number, number, number][] = [[0, 0.95, -1.03]];
  const haloPositions: [number, number, number][] = [[0, 0.95, -1.04]];

  return { tailGroup, taillightsGroup, glowAnchors, haloPositions };
}

/**
 * Assembles the complete modular Kurokawa R1000RR (黒川 R1000RR) Modern Japanese 1000cc Superbike!
 */
export function buildKurokawaBikeVehicle(mats: CarMaterials): BuiltVehicleAssembly {
  const root = new THREE.Group();
  root.name = 'Kurokawa_R1000RR_Superbike';

  // Ground-pivoting leanGroup allows realistic parked kickstand lean around ground contact line (y = 0)!
  const leanGroup = new THREE.Group();
  leanGroup.name = 'Motorcycle_Lean_Pivot';
  root.add(leanGroup);

  const bodyMain = new THREE.Group();
  bodyMain.name = 'Bike_Chassis_Main';
  leanGroup.add(bodyMain);

  // 1. Front Steering Assembly (24-deg USD Gold Forks, Clip-Ons, TFT Dash, Carbon Fender & Front Wheel)
  const { steeringHeadHolder, steeringPivot } = buildFrontSteeringAssembly(mats);
  bodyMain.add(steeringHeadHolder);

  // 2. Delta-Box Cast Aluminum Chassis, 999cc Inline-4, Titanium Exhaust, Swingarm, Rear Wheel & Kickstand
  const { chassisGroup, kickstandPivot } = buildChassisAndPowertrain(mats);
  bodyMain.add(chassisGroup);

  // 3. Predator Aero Nose Cowl, Double-Bubble Windscreen, Carbon Winglets & Separate Twin-Blade LED Headlights
  const { noseGroup, headlightsGroup, beamAnchors, haloPositions } = buildNoseAndHeadlights(mats);
  bodyMain.add(noseGroup);
  leanGroup.add(headlightsGroup);

  // 4. Hinged Sculpted Fuel Tank (`Hood_Engine_Roof`) — tilts up to expose 4 gold velocity stacks!
  const hoodAssembly = buildSculptedFuelTank(mats);
  leanGroup.add(hoodAssembly);

  // 5. Four Separate Detachable Aero Bodywork Panels (Left/Right Fairings, Carbon Belly Pan, Rear Tail Cowl)
  const fairingLeft = buildSideAeroFairing(1, mats);
  const fairingRight = buildSideAeroFairing(-1, mats);
  const bellyPan = buildCarbonBellyPan(mats);
  const { tailGroup, taillightsGroup, glowAnchors, haloPositions: tailHalos } = buildTailAndTaillights(mats);

  leanGroup.add(fairingLeft);
  leanGroup.add(fairingRight);
  leanGroup.add(bellyPan);
  leanGroup.add(tailGroup);
  leanGroup.add(taillightsGroup);

  const doorsMap: Record<DoorId, THREE.Group> = {
    frontLeft: fairingLeft,
    frontRight: fairingRight,
    rearLeft: bellyPan,
    rearRight: tailGroup,
  };

  return {
    id: 'kurokawaR1000',
    meta: VEHICLE_CATALOG.kurokawaR1000,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly: headlightsGroup,
    taillightsAssembly: taillightsGroup,
    doorsMap,
    doorsList: [fairingLeft, fairingRight, bellyPan, tailGroup],
    doorSpecs: MOTO_PART_SPECS,
    hoodHinge: [...MOTO_SPECS.tankHinge],
    hoodMaxOpenRad: MOTO_SPECS.tankMaxOpenRad,
    headlightBeamAnchors: beamAnchors,
    headlightHaloPositions: haloPositions,
    taillightGlowAnchors: glowAnchors,
    taillightHaloPositions: tailHalos,
    taillightHaloSize: [0.46, 0.24],
    steeringPivot,
    kickstandPivot,
    leanGroup,
  };
}
