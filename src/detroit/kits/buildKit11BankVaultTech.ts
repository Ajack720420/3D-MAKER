import * as THREE from 'three';
import {
  addPart,
  buildCamLockAssembly,
  buildHexBolt,
  ExplodablePartSpec,
  HingedPartSpec,
} from '../assetBuildHelpers';
import { DetroitStudioOptions } from '../detroitTypes';
import {
  createAngledWedgeHousingGeometry,
  createBeveledDecalCardGeometry,
  createBeveledGlassPanelGeometry,
  createBullnoseCountertopGeometry,
  createChamferedBoxGeometry,
  createCinchedCoinSackGeometry,
  createCurvedBankerLampShadeGeometry,
  createCurvedChairArmrestGeometry,
  createCurvedWireGeometry,
  createErgonomicMouseGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createSculptedKeyboardGeometry,
  createSwivelCasterForkGeometry,
  createTailoredBackCushionGeometry,
  createTaperedLeverHandleGeometry,
  createTubularHandleGeometry,
  createWaterfallSeatCushionGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import { addGoldBullionStack } from './buildKit10BankVaultAndTech';
import { addCashBundle } from './buildKit9BackOffice';

/**
 * Shared 3D Western Stagecoach Spoked-Wheel & Crimson Heritage Shield Medallion.
 */
export function addWesternStageCrest(
  parent: THREE.Object3D,
  mats: DetroitMaterials,
  name: string,
  pos: [number, number, number],
  radius = 0.085,
  depth = 0.014,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...pos);

  // Octagonal crimson crest backing shield
  const backRim = createLathedBeveledCylinder(radius, depth, 0.002, 8);
  backRim.rotateX(Math.PI * 0.5);
  addPart(g, backRim, mats.wsCrimsonEnamel, `${name}_CrimsonShield`);

  // Outer brass coach wheel rim
  const wheelRing = createHollowLathedCylinder(radius * 0.86, radius * 0.72, depth * 0.85, 0.002, 24);
  wheelRing.rotateX(Math.PI * 0.5);
  addPart(g, wheelRing, mats.wsGoldBrass, `${name}_BrassWheelRim`, [0, 0, depth * 0.55]);

  // Center axle hub & 6 radial spokes
  const hub = createLathedBeveledCylinder(radius * 0.22, depth * 1.15, 0.002, 16);
  hub.rotateX(Math.PI * 0.5);
  addPart(g, hub, mats.wsGoldBrass, `${name}_Hub`, [0, 0, depth * 0.65]);

  for (let s = 0; s < 6; s++) {
    const spoke = new THREE.Group();
    spoke.rotation.z = (s * Math.PI) / 3;
    addPart(
      spoke,
      createChamferedBoxGeometry(radius * 0.09, radius * 1.50, depth * 0.55, 0.001, 1),
      mats.wsGoldBrass,
      `${name}_Spoke_${s + 1}`,
      [0, 0, depth * 0.65],
    );
    g.add(spoke);
  }

  parent.add(g);
  return g;
}

/**
 * Reusable stitched canvas coin sack prop ($1,000 Quarters / $500 Dimes).
 */
export function addCanvasCoinBag(
  parent: THREE.Object3D,
  mats: DetroitMaterials,
  name: string,
  pos: [number, number, number],
  rotY = 0,
  scale = 1.0,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...pos);
  g.rotation.y = rotY;

  let seed = 1;
  for (let i = 0; i < name.length; i++) {
    seed = (seed * 31 + name.charCodeAt(i)) % 97;
  }

  addPart(
    g,
    createCinchedCoinSackGeometry(0.19 * scale, 0.132 * scale, 0.22 * scale, seed),
    mats.wsCoinBagCanvas,
    `${name}_CanvasBody`,
    [0, 0, 0],
  );
  // Crimson cinch collar rope & embossed brass lead seal tag around pleated neck
  addPart(
    g,
    createHollowLathedCylinder(0.036 * scale, 0.025 * scale, 0.012 * scale, 0.002 * scale, 18),
    mats.wsCrimsonEnamel,
    `${name}_CinchBand`,
    [0, 0.090 * scale, 0],
  );
  addPart(
    g,
    createChamferedBoxGeometry(0.014 * scale, 0.032 * scale, 0.006 * scale, 0.001 * scale, 1),
    mats.wsCrimsonEnamel,
    `${name}_TieTail`,
    [0.028 * scale, 0.076 * scale, 0.022 * scale],
    [0.35, 0, -0.25],
  );
  addPart(
    g,
    createChamferedBoxGeometry(0.056 * scale, 0.007 * scale, 0.038 * scale, 0.002 * scale, 1),
    mats.wsGoldBrass,
    `${name}_LeadSealTag`,
    [0.032 * scale, 0.062 * scale, 0.036 * scale],
    [0.52, 0.2, 0],
  );
  parent.add(g);
  return g;
}

/**
 * #128 — Armored Airlock Mantrap Security Vestibule Door (1.34 x 2.26 x 0.44m)
 */
export function buildArmoredMantrapSecurityDoor(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit11_128_Mantrap_Door';

  const W = 1.34;
  const H = 2.26;
  const D = 0.42;

  // 1. Anchored Crimson-and-Bronze Armored Airlock Portal Frame (grounded at y = 0)
  const frame = new THREE.Group();
  frame.name = 'Mantrap_Portal_Frame';
  addPart(frame, createChamferedBoxGeometry(W, 0.044, D, 0.004, 2), mats.wsAntiqueBronze, 'Mantrap_Threshold', [0, 0.022, 0]);
  for (let i = 0; i < 4; i++) {
    addPart(frame, createChamferedBoxGeometry(W - 0.34, 0.006, 0.014, 0.001, 1), mats.wsGoldBrass, `Mantrap_Tread_${i + 1}`, [0, 0.045, -0.09 + i * 0.06]);
  }
  addPart(frame, createHollowBeveledFrameGeometry(W, H - 0.044, D, 0.17, 0.007, 0.005), mats.wsAntiqueBronze, 'Mantrap_OuterFrame', [0, 0.044 + (H - 0.044) * 0.5, 0]);
  addPart(frame, createHollowBeveledFrameGeometry(W - 0.22, H - 0.30, D - 0.06, 0.04, 0.004, 0.003), mats.wsCrimsonEnamel, 'Mantrap_InnerSealJamb', [0, 0.044 + (H - 0.30) * 0.5, 0]);
  // Transom backlit AIRLOCK sign bar above door leaf
  addPart(frame, createChamferedBoxGeometry(W - 0.36, 0.145, 0.024, 0.004, 2), mats.darkAnodizedMetal, 'Mantrap_Transom_Box', [0, H - 0.145, D * 0.5 + 0.006]);
  addPart(frame, createBeveledDecalCardGeometry(W - 0.40, 0.115, 0.003, 0.001), options.switchesActive ? mats.wsMantrapSignMat : mats.polymerBlack, 'Mantrap_Transom_Sign', [0, H - 0.145, D * 0.5 + 0.019]);
  root.add(frame);

  // 2. Heavy Hinged Armored Door Leaf (`Mantrap_Door_Hinge`, left jamb pivot)
  const doorW = 0.92;
  const doorH = 1.94;
  const doorHinge = new THREE.Group();
  doorHinge.name = 'Mantrap_Door_Hinge';
  doorHinge.position.set(-doorW * 0.5, 1.015, D * 0.5 - 0.05);

  // Concealed heavy brass knuckle hinges on left edge
  for (const hy of [-0.66, 0, 0.66]) {
    addPart(doorHinge, createLathedBeveledCylinder(0.016, 0.088, 0.003, 16), mats.wsGoldBrass, `Mantrap_HingePin_${hy}`, [-0.014, hy - 0.044, 0.036]);
  }
  // Crimson lower kick panel & bronze perimeter stile/rail frame with ballistic vision cutout
  addPart(doorHinge, createChamferedBoxGeometry(doorW, 0.82, 0.068, 0.005, 2), mats.wsCrimsonEnamel, 'MantrapDoor_LowerLeaf', [doorW * 0.5, -0.56, 0]);
  addPart(doorHinge, createHollowBeveledFrameGeometry(doorW, 1.12, 0.068, 0.13, 0.005, 0.004), mats.wsAntiqueBronze, 'MantrapDoor_UpperStileFrame', [doorW * 0.5, 0.41, 0]);
  addPart(doorHinge, createBeveledGlassPanelGeometry(doorW - 0.24, 0.88, 0.022, 0.003), mats.temperedGlass, 'MantrapDoor_BallisticGlass', [doorW * 0.5, 0.41, 0], [0, 0, 0], false, false);
  // Decorative vertical brass security bars inside ballistic window + heraldic crest
  if (options.showReferenceContext) {
    for (let b = -1; b <= 1; b++) {
      addPart(doorHinge, createLathedBeveledCylinder(0.009, 0.86, 0.001, 14), mats.wsGoldBrass, `Mantrap_SecurityBar_${b + 2}`, [doorW * 0.5 + b * 0.16, -0.02, 0]);
    }
  }
  addWesternStageCrest(doorHinge, mats, 'MantrapDoor_Crest', [doorW * 0.5, -0.48, 0.038], 0.09, 0.012);
  // Brushed brass commercial crash push-bar & heavy lever handle
  addPart(doorHinge, createChamferedBoxGeometry(doorW - 0.14, 0.068, 0.042, 0.005, 2), mats.wsGoldBrass, 'Mantrap_CrashBar_Housing', [doorW * 0.5, -0.06, 0.052]);
  addPart(doorHinge, createChamferedBoxGeometry(0.046, 0.19, 0.008, 0.002, 1), mats.wsAntiqueBronze, 'Mantrap_LeverEscutcheon', [doorW * 0.86, -0.06, -0.036]);
  addPart(doorHinge, createTubularHandleGeometry(0.16, 0.042, 0.010), mats.wsGoldBrass, 'Mantrap_LeverHandle', [doorW * 0.86, -0.06, -0.037], [0, Math.PI, Math.PI * 0.5]);
  // Concealed hydraulic closer arm at top of door + jointed scissor link & bottom sweep gasket
  addPart(doorHinge, createChamferedBoxGeometry(0.24, 0.044, 0.044, 0.004, 2), mats.wsGoldBrass, 'Mantrap_CloserBody', [0.22, 0.91, 0.052]);
  addPart(
    doorHinge,
    createCurvedWireGeometry(
      [
        [0.32, 0.92, 0.052],
        [0.24, 0.96, 0.12],
        [0.14, 0.99, 0.04],
      ],
      0.007,
      10,
      8,
    ),
    mats.chromeHardware,
    'Mantrap_CloserArm',
  );
  addPart(doorHinge, createChamferedBoxGeometry(doorW - 0.02, 0.018, 0.024, 0.002, 1), mats.polymerBlack, 'MantrapDoor_BottomSweep', [doorW * 0.5, -0.96, 0]);
  root.add(doorHinge);

  hingedSet.add(doorHinge);
  hingedParts.push({
    group: doorHinge,
    axis: 'y',
    closedRad: 0,
    openRad: -1.62,
    closedPos: doorHinge.position.clone(),
  });
  if (options.doorOpen) {
    doorHinge.rotation.y = -1.62;
  }

  // 3. Badge Reader Pedestal, Overhead Electromagnetic Lock, Interior Exit Button & Airlock Beacon
  const accessTech = new THREE.Group();
  accessTech.name = 'Mantrap_Badge_Reader_And_MagLock';
  addPart(accessTech, createChamferedBoxGeometry(0.28, 0.064, 0.068, 0.005, 2), mats.darkAnodizedMetal, 'Mantrap_MagLock_Block', [0.26, H - 0.24, D * 0.5 - 0.08]);
  addPart(accessTech, createChamferedBoxGeometry(0.065, 0.018, 0.018, 0.002, 1), options.switchesActive ? mats.ledGreenActive : mats.ledRedActive, 'Mantrap_MagLock_StatusLED', [0.26, H - 0.24, D * 0.5 - 0.042], [0, 0, 0], false, false);
  // Strobe dome atop header
  addPart(accessTech, createLathedBeveledCylinder(0.036, 0.022, 0.003, 18), mats.darkAnodizedMetal, 'Mantrap_BeaconBase', [-0.42, H + 0.001, 0]);
  addPart(accessTech, createLathedBeveledCylinder(0.028, 0.056, 0.008, 18), options.switchesActive ? mats.strobeLensRedMat : mats.temperedGlass, 'Mantrap_BeaconDome', [-0.42, H + 0.022, 0], [0, 0, 0], false, false);
  // Right-jamb dual-auth badge/PIN reader housing + interior push-to-exit button
  addPart(accessTech, createChamferedBoxGeometry(0.11, 0.19, 0.034, 0.004, 2), mats.darkAnodizedMetal, 'Mantrap_BadgeReader_Housing', [0.58, 1.24, D * 0.5 + 0.015]);
  addPart(accessTech, createBeveledDecalCardGeometry(0.088, 0.156, 0.003, 0.001), options.switchesActive ? mats.bankVaultKeypadMat : mats.polymerBlack, 'Mantrap_BadgeReader_Pad', [0.58, 1.24, D * 0.5 + 0.034]);
  addPart(accessTech, createLathedBeveledCylinder(0.009, 0.008, 0.001, 12), options.switchesActive ? mats.ledGreenActive : mats.ledRedActive, 'Mantrap_ReaderLED', [0.58, 1.32, D * 0.5 + 0.036], [Math.PI * 0.5, 0, 0]);
  addPart(accessTech, createChamferedBoxGeometry(0.086, 0.13, 0.024, 0.003, 1), mats.scuffedStainless, 'Mantrap_ExitPlate', [0.58, 1.15, -D * 0.5 - 0.012]);
  addPart(accessTech, createLathedBeveledCylinder(0.022, 0.014, 0.003, 16), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'Mantrap_ExitButton', [0.58, 1.15, -D * 0.5 - 0.024], [-Math.PI * 0.5, 0, 0], false, false);
  root.add(accessTech);

  explodableParts.push(
    { object: doorHinge, restPos: doorHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.28) },
    { object: accessTech, restPos: accessTech.position.clone(), explodeOffset: new THREE.Vector3(0.14, 0.10, 0.12) },
  );

  return root;
}

/**
 * #129 — Ornate Brass Bank Vault Barred Day Gate & Cream Travertine Surround (1.54 x 2.20 x 0.36m)
 */
export function buildBrassVaultDayGate(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit11_129_Brass_DayGate';

  const W = 1.54;
  const H = 2.20;
  const D = 0.36;

  // 1. Cream Travertine Marble & Bronze Architrave Vault Surround (grounded at y = 0)
  const arch = new THREE.Group();
  arch.name = 'DayGate_Travertine_Arch';
  addPart(arch, createChamferedBoxGeometry(W, 0.042, D, 0.004, 2), mats.wsAntiqueBronze, 'DayGate_Bronze_Sill', [0, 0.021, 0]);
  addPart(arch, createHollowBeveledFrameGeometry(W, H - 0.042, D, 0.24, 0.008, 0.006), mats.wsCreamMarble, 'DayGate_Marble_Architrave', [0, 0.042 + (H - 0.042) * 0.5, 0]);
  addPart(arch, createHollowBeveledFrameGeometry(W - 0.34, H - 0.26, D - 0.04, 0.055, 0.005, 0.004), mats.wsAntiqueBronze, 'DayGate_Bronze_Reveal', [0, 0.042 + (H - 0.26) * 0.5, 0]);
  // Upper crimson & gold crest plaque + right-jamb deadbolt strike receiver pocket
  addPart(arch, createBeveledDecalCardGeometry(0.76, 0.15, 0.005, 0.002), mats.wsBrandCrestMat, 'DayGate_HeaderCrest', [0, H - 0.13, D * 0.5 + 0.002]);
  addPart(arch, createChamferedBoxGeometry(0.022, 0.11, 0.056, 0.003, 1), mats.wsGoldBrass, 'DayGate_StrikePlate', [0.498, 0.93, D * 0.5 - 0.07]);
  addPart(arch, createChamferedBoxGeometry(0.012, 0.042, 0.032, 0.001, 1), mats.consolePianoBlack, 'DayGate_StrikePocket', [0.488, 0.93, D * 0.5 - 0.07]);
  root.add(arch);

  // 2. Ornate Forged-Brass Barred Vault Day Gate Leaf (`Vault_DayGate_Hinge`)
  const gateW = 0.96;
  const gateH = 1.88;
  const gateHinge = new THREE.Group();
  gateHinge.name = 'Vault_DayGate_Hinge';
  gateHinge.position.set(-gateW * 0.5, 0.99, D * 0.5 - 0.07);

  // Solid outer brass box frame rails & stiles
  for (const sx of [0.024, gateW - 0.024]) {
    addPart(gateHinge, createChamferedBoxGeometry(0.044, gateH, 0.046, 0.004, 2), mats.wsGoldBrass, `DayGate_Stile_${sx < 0.2 ? 'L' : 'R'}`, [sx, 0, 0]);
  }
  for (const ry of [-gateH * 0.5 + 0.024, -0.34, 0.52, gateH * 0.5 - 0.024]) {
    addPart(gateHinge, createChamferedBoxGeometry(gateW, 0.042, 0.044, 0.004, 2), mats.wsGoldBrass, `DayGate_Rail_${Math.round(ry * 100)}`, [gateW * 0.5, ry, 0]);
  }
  // 9 Heavy Solid Forged Brass Vertical Picket Bars + decorative bronze finial collars
  for (let i = 1; i <= 9; i++) {
    const bx = (i / 10) * gateW;
    addPart(gateHinge, createLathedBeveledCylinder(0.011, gateH - 0.06, 0.002, 16), mats.wsGoldBrass, `DayGate_Bar_${i}`, [bx, -(gateH - 0.06) * 0.5, 0]);
    addPart(gateHinge, createLathedBeveledCylinder(0.016, 0.026, 0.002, 14), mats.wsAntiqueBronze, `DayGate_Collar_${i}`, [bx, 0.505, 0]);
  }
  // Central solid crimson/brass Western Stage wheel medallion & bronze lock plate
  addPart(gateHinge, createChamferedBoxGeometry(0.32, 0.30, 0.032, 0.004, 2), mats.wsAntiqueBronze, 'DayGate_CenterPlate', [gateW * 0.5, 0.09, 0]);
  addWesternStageCrest(gateHinge, mats, 'DayGate_Wheel_Medallion', [gateW * 0.5, 0.09, 0.018], 0.11, 0.012);

  // Heavy sliding throw deadbolt bar + right-edge lock cylinder
  addPart(gateHinge, createChamferedBoxGeometry(0.18, 0.15, 0.046, 0.004, 2), mats.wsAntiqueBronze, 'DayGate_LockBox', [gateW - 0.11, -0.06, 0]);
  addPart(gateHinge, createChamferedBoxGeometry(0.12, 0.028, 0.024, 0.002, 1), mats.wsGoldBrass, 'DayGate_SlidingDeadbolt', [gateW - 0.03, -0.06, 0]);
  const lockCyl = buildCamLockAssembly(mats, 'DayGate_KeyCylinder', 0.014, 0.024);
  lockCyl.position.set(gateW - 0.11, -0.06, 0.024);
  gateHinge.add(lockCyl);
  addPart(gateHinge, createTubularHandleGeometry(0.16, 0.038, 0.009), mats.wsGoldBrass, 'DayGate_PullHandle', [gateW - 0.14, -0.22, 0.028], [0, 0, Math.PI * 0.5]);

  for (const hy of [-0.68, 0, 0.68]) {
    addPart(gateHinge, createLathedBeveledCylinder(0.016, 0.068, 0.002, 14), mats.wsGoldBrass, `DayGate_HingePin_${hy}`, [0, hy - 0.034, 0.026]);
  }
  root.add(gateHinge);

  hingedSet.add(gateHinge);
  hingedParts.push({
    group: gateHinge,
    axis: 'y',
    closedRad: 0,
    openRad: -1.78,
    closedPos: gateHinge.position.clone(),
  });
  if (options.doorOpen) {
    gateHinge.rotation.y = -1.78;
  }

  // 3. Dual Vault Arch Lamps & Right-Jamb Brass Time-Lock Relay Box
  const lamps = new THREE.Group();
  lamps.name = 'DayGate_TimeLock_Assembly';
  for (const sx of [-0.54, 0.54]) {
    addPart(lamps, createChamferedBoxGeometry(0.064, 0.095, 0.046, 0.004, 2), mats.wsGoldBrass, `ArchSconce_${sx > 0 ? 'R' : 'L'}`, [sx, H - 0.34, D * 0.5 + 0.016]);
    addPart(lamps, createLathedBeveledCylinder(0.020, 0.048, 0.004, 14), options.switchesActive ? mats.wsCrimsonGlow : mats.ledDimIdle, `ArchSconce_Bulb_${sx > 0 ? 'R' : 'L'}`, [sx, H - 0.30, D * 0.5 + 0.030], [0, 0, 0], false, false);
  }
  addPart(lamps, createChamferedBoxGeometry(0.11, 0.18, 0.032, 0.004, 2), mats.wsAntiqueBronze, 'DayGate_TimeLock_Box', [0.64, 1.18, D * 0.5 + 0.014]);
  addPart(lamps, createBeveledDecalCardGeometry(0.088, 0.148, 0.003, 0.001), options.switchesActive ? mats.bankVaultKeypadMat : mats.polymerBlack, 'DayGate_TimeLock_Pad', [0.64, 1.18, D * 0.5 + 0.032]);
  root.add(lamps);

  explodableParts.push(
    { object: gateHinge, restPos: gateHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.24) },
    { object: lamps, restPos: lamps.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, 0.12) },
  );

  return root;
}

/**
 * #130 — Branch Loan Manager Cherry Desk & Burgundy Leather Club Chairs (1.66 x 0.98 x 1.38m)
 */
export function buildLoanManagerCherryDesk(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit11_130_LoanManager_Desk';

  const W = 1.66;
  const H = 0.76;
  const D = 0.80;

  // 1. Cherry Mahogany Executive Desk with Cream Marble Modesty Inlay & Brass Base Plinth
  const desk = new THREE.Group();
  desk.name = 'LoanDesk_Cherry_Chassis';
  addPart(desk, createChamferedBoxGeometry(W - 0.06, 0.044, D - 0.06, 0.004, 2), mats.wsGoldBrass, 'LoanDesk_BrassPlinth', [0, 0.022, -0.18]);
  // Left open-leg pedestal & right solid locking pedestal box with lower drawer fronts
  addPart(desk, createChamferedBoxGeometry(0.08, H - 0.08, D - 0.08, 0.005, 2), mats.wsCherryWood, 'LoanDesk_LeftLegSlab', [-W * 0.5 + 0.06, 0.044 + (H - 0.08) * 0.5, -0.18]);
  addPart(desk, createChamferedBoxGeometry(0.46, H - 0.08, D - 0.08, 0.006, 2), mats.wsCherryWood, 'LoanDesk_RightPedestal', [W * 0.5 - 0.24, 0.044 + (H - 0.08) * 0.5, -0.18]);
  for (const dy of [0.18, 0.36]) {
    addPart(desk, createChamferedBoxGeometry(0.40, 0.16, 0.018, 0.004, 2), mats.wsCherryWood, `LoanDesk_LowerDrawerFace_${Math.round(dy * 100)}`, [W * 0.5 - 0.24, dy, -0.18 - (D - 0.08) * 0.5 - 0.004]);
    addPart(desk, createTubularHandleGeometry(0.14, 0.022, 0.005), mats.wsGoldBrass, `LoanDesk_LowerDrawerPull_${Math.round(dy * 100)}`, [W * 0.5 - 0.24, dy + 0.01, -0.18 - (D - 0.08) * 0.5 - 0.012], [0, Math.PI, 0]);
  }
  // Front cherry modesty panel + framed cream travertine stone center inlay
  addPart(desk, createChamferedBoxGeometry(W - 0.16, 0.54, 0.032, 0.004, 2), mats.wsCherryWood, 'LoanDesk_ModestyPanel', [0, 0.42, 0.16]);
  addPart(desk, createChamferedBoxGeometry(0.84, 0.36, 0.016, 0.003, 2), mats.wsCreamMarble, 'LoanDesk_MarbleModestyInlay', [-0.14, 0.42, 0.178]);
  addWesternStageCrest(desk, mats, 'LoanDesk_FrontCrest', [-0.14, 0.42, 0.184], 0.075, 0.010);
  // Thick bullnose cherry executive desktop
  addPart(desk, createBullnoseCountertopGeometry(W, 0.042, D, 0.015), mats.wsCherryWood, 'LoanDesk_ExecutiveTop', [0, H - 0.021, -0.18]);
  // Dark crimson stitched desk blotter pad
  addPart(desk, createChamferedBoxGeometry(0.68, 0.008, 0.38, 0.003, 1), mats.wsBurgundyLeather, 'LoanDesk_LeatherBlotter', [-0.10, H + 0.004, -0.22]);
  root.add(desk);

  // 2. Hinged/Sliding Right-Side Escrow Cash Drawer (`LoanDesk_VaultDrawer_Hinge`, slides -Z toward loan officer)
  const drawer = new THREE.Group();
  drawer.name = 'LoanDesk_VaultDrawer_Hinge';
  drawer.position.set(W * 0.5 - 0.24, 0.56, -0.18);
  addPart(drawer, createChamferedBoxGeometry(0.40, 0.16, 0.024, 0.004, 2), mats.wsCherryWood, 'EscrowDrawer_Face', [0, 0, -(D - 0.08) * 0.5 - 0.004]);
  addPart(drawer, createTubularHandleGeometry(0.14, 0.024, 0.006), mats.wsGoldBrass, 'EscrowDrawer_Pull', [0, 0.01, -(D - 0.08) * 0.5 - 0.014], [0, Math.PI, 0]);
  addPart(drawer, createChamferedBoxGeometry(0.38, 0.014, 0.58, 0.002, 1), mats.darkAnodizedMetal, 'EscrowDrawer_TrayBase', [0, -0.072, -0.07]);
  for (const sx of [-1, 1]) {
    addPart(drawer, createChamferedBoxGeometry(0.014, 0.12, 0.58, 0.002, 1), mats.darkAnodizedMetal, `EscrowDrawer_Side_${sx}`, [sx * 0.185, -0.01, -0.07]);
  }
  addCashBundle(drawer, mats, 'Escrow_ClosingCash_1', [-0.07, -0.056, -0.14], [0, 0.08, 0]);
  addCashBundle(drawer, mats, 'Escrow_ClosingCash_2', [0.08, -0.056, -0.12], [0, -0.06, 0]);
  root.add(drawer);

  hingedSet.add(drawer);
  hingedParts.push({
    group: drawer,
    axis: 'z',
    closedRad: 0,
    openRad: 0,
    closedPos: drawer.position.clone(),
    openSlideOffset: new THREE.Vector3(0, 0, -0.28),
  });
  if (options.doorOpen) {
    drawer.position.z -= 0.28;
  }

  // 3. Classic Brass Banker Lamp (curved emerald glass trough shade!), Loan Monitor, Notary Seal & Deed Portfolio
  const tech = new THREE.Group();
  tech.name = 'LoanDesk_BankerLamp_Tech';
  addPart(tech, createLathedBeveledCylinder(0.068, 0.020, 0.004, 22), mats.wsGoldBrass, 'BankerLamp_Base', [-0.56, H, 0.02]);
  addPart(tech, createLathedBeveledCylinder(0.011, 0.21, 0.002, 14), mats.wsGoldBrass, 'BankerLamp_Stem', [-0.56, H + 0.018, 0.02]);
  addPart(tech, createLathedBeveledCylinder(0.018, 0.022, 0.003, 14), mats.wsGoldBrass, 'BankerLamp_YokeHub', [-0.56, H + 0.22, 0.02]);
  for (const armX of [-0.112, 0.112]) {
    addPart(
      tech,
      createCurvedWireGeometry(
        [
          [-0.56, H + 0.23, 0.02],
          [-0.56 + armX * 0.55, H + 0.268, 0.02],
          [-0.56 + armX, H + 0.278, 0.02],
        ],
        0.0055,
        12,
        10,
      ),
      mats.wsGoldBrass,
      `BankerLamp_Arm_${armX > 0 ? 'R' : 'L'}`,
    );
    const cap = createLathedBeveledCylinder(0.016, 0.010, 0.002, 14);
    cap.translate(0, -0.005, 0);
    cap.rotateZ(Math.PI * 0.5);
    addPart(tech, cap, mats.wsGoldBrass, `BankerLamp_EndCap_${armX > 0 ? 'R' : 'L'}`, [-0.56 + armX, H + 0.278, 0.02]);
  }
  addPart(tech, createCurvedBankerLampShadeGeometry(0.22, 0.068, 0.11, 0.005), options.switchesActive ? mats.wsBankerGreenShade : mats.velvetEmerald, 'BankerLamp_EmeraldShade', [-0.56, H + 0.242, 0.02]);
  const bulb = createLathedBeveledCylinder(0.012, 0.12, 0.004, 14);
  bulb.translate(0, -0.06, 0);
  bulb.rotateZ(Math.PI * 0.5);
  addPart(tech, bulb, options.switchesActive ? mats.ledAmberActive : mats.whiteHdpe, 'BankerLamp_WarmBulb', [-0.56, H + 0.270, 0.02], [0, 0, 0], false, false);
  addPart(tech, createChamferedBoxGeometry(0.16, 0.009, 0.022, 0.002, 1), mats.wsGoldBrass, 'BankerLamp_ShadeSpine', [-0.56, H + 0.312, 0.02]);
  addPart(tech, createLathedBeveledCylinder(0.0025, 0.062, 0.001, 8), mats.wsGoldBrass, 'BankerLamp_PullChain', [-0.50, H + 0.205, 0.036]);
  addPart(tech, createLathedBeveledCylinder(0.006, 0.012, 0.002, 10), mats.wsGoldBrass, 'BankerLamp_PullAcorn', [-0.50, H + 0.195, 0.036]);
  // Monitor, sculpted keyboard & ergonomic mouse facing loan officer (-Z)
  addPart(tech, createChamferedBoxGeometry(0.14, 0.014, 0.12, 0.003, 1), mats.wsAntiqueBronze, 'Loan_Monitor_Base', [0.22, H + 0.007, 0.010]);
  addPart(tech, createLathedBeveledCylinder(0.012, 0.190, 0.002, 12), mats.wsGoldBrass, 'Loan_Monitor_Neck', [0.22, H + 0.012, 0.010]);
  addPart(tech, createChamferedBoxGeometry(0.072, 0.072, 0.022, 0.003, 1), mats.wsAntiqueBronze, 'Loan_Monitor_Vesa', [0.22, H + 0.20, 0.008], [0.06, Math.PI, 0]);
  addPart(tech, createChamferedBoxGeometry(0.46, 0.28, 0.018, 0.004, 2), mats.polymerBlack, 'Loan_Monitor_Frame', [0.22, H + 0.22, 0.0], [0.06, Math.PI, 0]);
  addPart(tech, createBeveledDecalCardGeometry(0.43, 0.25, 0.002, 0.001), options.switchesActive ? mats.wsLoanScreenMat : mats.consolePianoBlack, 'Loan_Monitor_Screen', [0.22, H + 0.22, -0.011], [0.06, Math.PI, 0]);
  addPart(tech, createChamferedBoxGeometry(0.014, 0.005, 0.006, 0.001, 1), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'Loan_Monitor_PowerLED', [0.03, H + 0.092, -0.017], [0.06, Math.PI, 0], false, false);
  addPart(tech, createSculptedKeyboardGeometry(0.30, 0.017, 0.105), mats.polymerBlack, 'Loan_Keyboard', [0.16, H, -0.25], [0, Math.PI, 0]);
  addPart(tech, createErgonomicMouseGeometry(0.058, 0.030, 0.098), mats.polymerBlack, 'Loan_Mouse', [-0.04, H, -0.25], [0, Math.PI, 0]);
  // Cast brass 3-part rotary notary seal embosser & crimson leather deed binder
  addPart(tech, createChamferedBoxGeometry(0.054, 0.018, 0.105, 0.003, 1), mats.wsGoldBrass, 'Notary_Embosser_Base', [-0.42, H + 0.009, -0.26], [0, 0.24, 0]);
  addPart(tech, createChamferedBoxGeometry(0.026, 0.042, 0.032, 0.003, 1), mats.wsAntiqueBronze, 'Notary_Embosser_Throat', [-0.42, H + 0.034, -0.24], [0, 0.24, 0]);
  const notaryLeverGeo = createTaperedLeverHandleGeometry(0.086, 0.018, 0.012, 0.012);
  notaryLeverGeo.rotateX(Math.PI * 0.5);
  notaryLeverGeo.rotateY(Math.PI * 0.5);
  addPart(tech, notaryLeverGeo, mats.wsGoldBrass, 'Notary_Embosser_Lever', [-0.42, H + 0.052, -0.236], [-0.22, 0.24, 0]);
  addPart(tech, createChamferedBoxGeometry(0.23, 0.018, 0.29, 0.003, 1), mats.wsCrimsonEnamel, 'Deed_Portfolio_Binder', [0.46, H + 0.009, -0.24], [0, -0.14, 0]);
  root.add(tech);

  // 4. Twin Customer Burgundy Leather & Cherry Club Chairs (`GuestChair_1_Pivot`, `GuestChair_2_Pivot`)
  const chairX: Array<[number, number]> = [[-0.44, 0.56], [0.44, 0.56]];
  const chairs: THREE.Group[] = [];
  chairX.forEach(([cx, cz], idx) => {
    const ch = new THREE.Group();
    ch.name = `GuestChair_${idx + 1}_Pivot`;
    ch.position.set(cx, 0, cz);
    ch.rotation.y = Math.PI + (idx === 0 ? 0.14 : -0.14);

    // 4 tapered cherry legs with brass floor ferrules
    for (const lx of [-0.24, 0.24]) {
      for (const lz of [-0.22, 0.22]) {
        addPart(ch, createLathedBeveledCylinder(0.018, 0.36, 0.003, 12), mats.wsCherryWood, `ClubChair_${idx + 1}_Leg_${lx}_${lz}`, [lx, 0, lz]);
        addPart(ch, createLathedBeveledCylinder(0.020, 0.034, 0.002, 12), mats.wsGoldBrass, `ClubChair_${idx + 1}_Ferrule_${lx}_${lz}`, [lx, 0, lz]);
      }
    }
    // Deep waterfall burgundy leather seat + arched club backrest + contoured curved cherry/leather arms
    addPart(ch, createChamferedBoxGeometry(0.56, 0.068, 0.52, 0.012, 2), mats.wsCherryWood, `ClubChair_${idx + 1}_Apron`, [0, 0.37, 0]);
    addPart(ch, createWaterfallSeatCushionGeometry(0.50, 0.092, 0.48), mats.wsBurgundyLeather, `ClubChair_${idx + 1}_Seat`, [0, 0.43, 0.02]);
    addPart(ch, createTailoredBackCushionGeometry(0.52, 0.44, 0.095), mats.wsBurgundyLeather, `ClubChair_${idx + 1}_Back`, [0, 0.67, -0.21], [-0.14, 0, 0]);
    for (const ax of [-0.265, 0.265]) {
      const side = ax > 0 ? 'R' : 'L';
      addPart(ch, createChamferedBoxGeometry(0.052, 0.18, 0.052, 0.012, 2), mats.wsCherryWood, `ClubChair_${idx + 1}_ArmPost_${side}`, [ax, 0.48, 0.17]);
      addPart(ch, createCurvedChairArmrestGeometry(0.42, 0.064, 0.036), mats.wsCherryWood, `ClubChair_${idx + 1}_ArmCap_${side}`, [ax, 0.56, -0.02]);
      addPart(ch, createCurvedChairArmrestGeometry(0.32, 0.050, 0.016), mats.wsBurgundyLeather, `ClubChair_${idx + 1}_ArmPad_${side}`, [ax, 0.588, -0.02]);
    }

    if (options.showReferenceContext) {
      root.add(ch);
      chairs.push(ch);
    }
  });

  explodableParts.push(
    { object: drawer, restPos: drawer.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.32) },
    { object: tech, restPos: tech.position.clone(), explodeOffset: new THREE.Vector3(0, 0.18, 0) },
    ...chairs.map((ch, i) => ({
      object: ch,
      restPos: ch.position.clone(),
      explodeOffset: new THREE.Vector3(i === 0 ? -0.18 : 0.18, 0, 0.22),
    })),
  );

  return root;
}

/**
 * #132 — Heavy Coin-Bag & Cash-Brick Steel Pallet Dolly (0.78 x 1.32 x 0.84m)
 */
export function buildCoinBagCashHandtruck(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit11_132_CoinBag_Dolly';

  const W = 0.72;
  const deckY = 0.17;
  const L = 0.82;

  // 1. Crimson Powder-Coated Heavy Steel Platform Chassis + Push Uprights
  const chassis = new THREE.Group();
  chassis.name = 'Dolly_Steel_Chassis';
  addPart(chassis, createChamferedBoxGeometry(W, 0.044, L, 0.005, 2), mats.wsCrimsonEnamel, 'Dolly_Platform_Deck', [0, deckY, 0]);
  // Heavy diamond-tread dark steel cargo mat
  addPart(chassis, createChamferedBoxGeometry(W - 0.06, 0.010, L - 0.06, 0.002, 1), mats.darkAnodizedMetal, 'Dolly_AntiSlip_DeckMat', [0, deckY + 0.024, 0]);
  // Brass perimeter bumper trim
  addPart(chassis, createChamferedBoxGeometry(W + 0.02, 0.022, L + 0.02, 0.004, 2), mats.wsGoldBrass, 'Dolly_Brass_RubRail', [0, deckY - 0.005, 0]);
  // Rear curved tubular push handle & cage side rails
  for (const sx of [-1, 1]) {
    addPart(chassis, createLathedBeveledCylinder(0.018, 0.94, 0.002, 14), mats.wsCrimsonEnamel, `Dolly_RearPost_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.04), deckY + 0.02, -L * 0.5 + 0.04]);
    addPart(chassis, createLathedBeveledCylinder(0.021, 0.026, 0.002, 14), mats.wsGoldBrass, `Dolly_PostCollar_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.04), deckY + 0.944, -L * 0.5 + 0.04]);
    addPart(chassis, createChamferedBoxGeometry(0.024, 0.36, L - 0.10, 0.004, 2), mats.wsCrimsonEnamel, `Dolly_SideGuard_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.03), deckY + 0.20, 0]);
  }
  const topHandle = createTubularHandleGeometry(W - 0.08, 0.13, 0.016);
  topHandle.rotateX(-Math.PI * 0.5 - 0.24);
  addPart(chassis, topHandle, mats.wsGoldBrass, 'Dolly_TopPushHandle', [0, deckY + 0.955, -L * 0.5 + 0.04]);
  addPart(chassis, createChamferedBoxGeometry(W - 0.08, 0.13, 0.020, 0.003, 1), mats.wsCrimsonEnamel, 'Dolly_Rear_Crossbar', [0, deckY + 0.64, -L * 0.5 + 0.04]);
  addPart(chassis, createBeveledDecalCardGeometry(0.36, 0.12, 0.004, 0.001), mats.wsBrandCrestMat, 'Dolly_Rear_Nameplate', [0, deckY + 0.64, -L * 0.5 + 0.051]);
  root.add(chassis);

  // 2. Folding Front Retaining Cage Rail (`Dolly_Rail_Hinge`)
  const railHinge = new THREE.Group();
  railHinge.name = 'Dolly_Rail_Hinge';
  railHinge.position.set(0, deckY + 0.022, L * 0.5 - 0.03);
  addPart(railHinge, createChamferedBoxGeometry(W - 0.06, 0.026, 0.026, 0.003, 1), mats.wsGoldBrass, 'FrontRail_BottomBar', [0, 0.015, 0]);
  addPart(railHinge, createChamferedBoxGeometry(W - 0.06, 0.026, 0.026, 0.003, 1), mats.wsGoldBrass, 'FrontRail_TopBar', [0, 0.32, 0]);
  for (let i = -2; i <= 2; i++) {
    addPart(railHinge, createLathedBeveledCylinder(0.010, 0.31, 0.001, 12), mats.wsCrimsonEnamel, `FrontRail_Stanchion_${i + 3}`, [i * 0.14, 0.015, 0]);
  }
  root.add(railHinge);

  hingedSet.add(railHinge);
  hingedParts.push({
    group: railHinge,
    axis: 'x',
    closedRad: 0,
    openRad: 1.45,
    closedPos: railHinge.position.clone(),
  });
  if (options.doorOpen) {
    railHinge.rotation.x = 1.45;
  }

  // 3. 4 Heavy Polyurethane Industrial Caster Wheels (`Dolly_Wheel_Pivot_1..4`) grounded at y = 0
  const wheels = new THREE.Group();
  wheels.name = 'Dolly_Wheels_Assembly';
  const wR = 0.062;
  const wCoords: Array<[number, number]> = [
    [-0.27, 0.30],
    [0.27, 0.30],
    [-0.27, -0.30],
    [0.27, -0.30],
  ];
  const dollyForkGeo = createSwivelCasterForkGeometry(0.036, 0.074, wR, 0.056);
  wCoords.forEach(([wx, wz], idx) => {
    addPart(wheels, dollyForkGeo, mats.scuffedStainless, `Dolly_CasterFork_${idx + 1}`, [wx, wR, wz]);
    addPart(wheels, createLathedBeveledCylinder(0.028, 0.014, 0.002, 16), mats.wsAntiqueBronze, `Dolly_CasterSwivel_${idx + 1}`, [wx, 0.134, wz]);
    const wPivot = new THREE.Group();
    wPivot.name = `Dolly_Wheel_Pivot_${idx + 1}`;
    wPivot.position.set(wx, wR, wz);
    const tire = createLathedBeveledCylinder(wR, 0.036, 0.006, 20);
    tire.rotateZ(Math.PI * 0.5);
    addPart(wPivot, tire, mats.wsCrimsonEnamel, `Dolly_Tire_${idx + 1}`, [0.018, 0, 0]);
    const hub = createLathedBeveledCylinder(wR * 0.46, 0.042, 0.003, 14);
    hub.rotateZ(Math.PI * 0.5);
    addPart(wPivot, hub, mats.wsGoldBrass, `Dolly_WheelHub_${idx + 1}`, [0.021, 0, 0]);
    const axleBolt = buildHexBolt(mats, `Dolly_AxleBolt_${idx + 1}`, 0.007, 0.058, mats.wsGoldBrass);
    axleBolt.rotation.z = Math.PI * 0.5;
    axleBolt.position.set(0.029, 0, 0);
    wPivot.add(axleBolt);
    wheels.add(wPivot);
  });
  root.add(wheels);

  // 4. Stitched Canvas $1,000 Coin Sacks, Cash Bricks & Gold Bullion Cargo Stack
  const cargo = new THREE.Group();
  cargo.name = 'Dolly_CoinBags_And_Cash_Loot';
  if (options.showReferenceContext) {
    // 6 Stacked heavy canvas coin sacks on left/front deck
    for (let layer = 0; layer < 3; layer++) {
      addCanvasCoinBag(cargo, mats, `Dolly_CoinBag_L_${layer + 1}`, [-0.15, deckY + 0.029 + layer * 0.104, 0.14], layer * 0.08, 1.0);
      addCanvasCoinBag(cargo, mats, `Dolly_CoinBag_R_${layer + 1}`, [0.14, deckY + 0.029 + layer * 0.104, 0.16], -layer * 0.06, 1.0);
    }
    // Cash bricks & 24K bullion bars stacked behind sacks
    for (let s = 0; s < 3; s++) {
      addCashBundle(cargo, mats, `Dolly_CashBrick_${s + 1}`, [-0.15, deckY + 0.0365 + s * 0.0168, -0.18], [0, s * 0.05, 0]);
    }
    addGoldBullionStack(cargo, mats.goldBullionBar, 'Dolly_GoldBullion_Stack', [0.15, deckY + 0.028, -0.18], [0, 0.18, 0]);
  }
  root.add(cargo);

  explodableParts.push(
    { object: railHinge, restPos: railHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.22) },
    { object: cargo, restPos: cargo.position.clone(), explodeOffset: new THREE.Vector3(0, 0.28, 0) },
  );

  return root;
}

/**
 * #133 — Armored Cash-In-Transit (CIT) Courier Transfer Airlock Locker (0.84 x 1.56 x 0.62m)
 */
export function buildCitArmoredCourierLocker(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit11_133_CIT_Courier_Locker';

  const W = 0.84;
  const H = 1.56;
  const D = 0.62;

  // 1. Heavy Armored Slate & Crimson Steel Safe Shell with Hollow Upper & Lower Compartments
  const body = new THREE.Group();
  body.name = 'CIT_Armored_Body';
  addPart(body, createChamferedBoxGeometry(W + 0.04, 0.055, D + 0.04, 0.005, 2), mats.darkAnodizedMetal, 'CIT_AnchorBase', [0, 0.0275, 0]);
  for (const bx of [-0.36, 0.36]) {
    for (const bz of [-0.25, 0.25]) {
      const bolt = buildHexBolt(mats, `CIT_AnchorBolt_${bx}_${bz}`, 0.009, 0.008);
      bolt.position.set(bx, 0.056, bz);
      body.add(bolt);
    }
  }
  addPart(body, createChamferedBoxGeometry(W, 0.05, D, 0.004, 2), mats.wsCrimsonEnamel, 'CIT_FloorSlab', [0, 0.08, 0]);
  addPart(body, createChamferedBoxGeometry(W, 0.048, D, 0.004, 2), mats.wsCrimsonEnamel, 'CIT_MidDivider', [0, 0.80, 0]);
  addPart(body, createChamferedBoxGeometry(W, 0.06, D, 0.005, 2), mats.wsCrimsonEnamel, 'CIT_TopCap', [0, H - 0.03, 0]);
  addPart(body, createChamferedBoxGeometry(W, H - 0.055, 0.055, 0.005, 2), mats.officeSlateSteel, 'CIT_RearWall', [0, 0.055 + (H - 0.055) * 0.5, -D * 0.5 + 0.0275]);
  for (const sx of [-1, 1]) {
    addPart(body, createChamferedBoxGeometry(0.052, H - 0.055, D, 0.005, 2), mats.officeSlateSteel, `CIT_SideWall_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.026), 0.055 + (H - 0.055) * 0.5, 0]);
  }
  // Crimson side stripe & barcode manifest digital terminal mounted on top-right bezel
  addPart(body, createChamferedBoxGeometry(W + 0.01, 0.14, D + 0.01, 0.005, 2), mats.wsCrimsonEnamel, 'CIT_TopMarqueeBand', [0, H - 0.11, 0]);
  addPart(body, createBeveledDecalCardGeometry(0.56, 0.105, 0.004, 0.001), mats.wsBrandCrestMat, 'CIT_BrandHeader', [0, H - 0.11, D * 0.5 + 0.008]);
  // Right-side manifest terminal pod with steel conduit mounting elbow & RFID badge swipe strip
  addPart(body, createChamferedBoxGeometry(0.018, 0.12, 0.09, 0.003, 1), mats.darkAnodizedMetal, 'CIT_Manifest_MountFlange', [W * 0.5 + 0.006, 1.18, 0.08]);
  addPart(
    body,
    createCurvedWireGeometry(
      [
        [W * 0.5, 1.18, 0.06],
        [W * 0.5 + 0.05, 1.18, 0.09],
        [W * 0.5 + 0.075, 1.18, 0.12],
      ],
      0.014,
      10,
      8,
    ),
    mats.scuffedStainless,
    'CIT_Manifest_Conduit',
  );
  addPart(body, createAngledWedgeHousingGeometry(0.16, 0.22, 0.10, 0.04, 0.005), mats.darkAnodizedMetal, 'CIT_Manifest_Pod', [W * 0.5 + 0.08, 1.18, 0.14]);
  addPart(body, createBeveledDecalCardGeometry(0.13, 0.17, 0.003, 0.001), options.switchesActive ? mats.wsCitManifestMat : mats.polymerBlack, 'CIT_Manifest_Screen', [W * 0.5 + 0.08, 1.18, 0.192]);
  addPart(body, createChamferedBoxGeometry(0.022, 0.12, 0.016, 0.002, 1), mats.polymerBlack, 'CIT_Manifest_RFID', [W * 0.5 + 0.155, 1.18, 0.165]);
  addPart(body, createChamferedBoxGeometry(0.014, 0.006, 0.008, 0.001, 1), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'CIT_Manifest_StatusLED', [W * 0.5 + 0.08, 1.285, 0.184], [0, 0, 0], false, false);
  root.add(body);

  // 2. Twin Hinged Armored Transfer Doors (`CIT_UpperDoor_Hinge`, `CIT_LowerDoor_Hinge`)
  const doorW = W - 0.112;
  const doors: Array<{ name: string; cy: number; h: number }> = [
    { name: 'CIT_UpperDoor_Hinge', cy: 1.10, h: 0.54 },
    { name: 'CIT_LowerDoor_Hinge', cy: 0.44, h: 0.64 },
  ];
  doors.forEach((d, idx) => {
    const dh = new THREE.Group();
    dh.name = d.name;
    dh.position.set(-doorW * 0.5, d.cy, D * 0.5 - 0.015);
    addPart(dh, createChamferedBoxGeometry(doorW, d.h, 0.036, 0.005, 2), mats.officeSlateSteel, `${d.name}_Slab`, [doorW * 0.5, 0, 0]);
    addPart(dh, createChamferedBoxGeometry(doorW - 0.08, d.h - 0.10, 0.008, 0.002, 1), mats.wsCrimsonEnamel, `${d.name}_CrimsonInset`, [doorW * 0.5, 0, 0.019]);
    if (idx === 1) {
      for (let v = 0; v < 4; v++) {
        addPart(dh, createChamferedBoxGeometry(0.32, 0.012, 0.010, 0.002, 1), mats.darkAnodizedMetal, `CIT_LowerDoor_Louver_${v + 1}`, [doorW * 0.42, -0.18 + v * 0.038, 0.022]);
      }
    }
    // 3-spoke brass T-handle & deadbolt hub
    const handlePivot = new THREE.Group();
    handlePivot.name = `CIT_Handle_${idx + 1}_Pivot`;
    handlePivot.position.set(doorW * 0.78, 0.02, 0.021);
    addPart(handlePivot, createLathedBeveledCylinder(0.026, 0.018, 0.003, 18), mats.wsGoldBrass, `${d.name}_HandleCollar`, [0, 0, 0], [Math.PI * 0.5, 0, 0]);
    addPart(handlePivot, createChamferedBoxGeometry(0.11, 0.018, 0.018, 0.003, 1), mats.chromeHardware, `${d.name}_THandleBar`, [0, 0, 0.016]);
    dh.add(handlePivot);
    const key = buildCamLockAssembly(mats, `${d.name}_KeyLock`, 0.011, 0.018);
    key.position.set(doorW * 0.78, -0.09, 0.022);
    dh.add(key);
    for (const hy of [-d.h * 0.34, d.h * 0.34]) {
      addPart(dh, createLathedBeveledCylinder(0.012, 0.052, 0.002, 14), mats.wsGoldBrass, `${d.name}_Hinge_${hy}`, [0, hy - 0.026, 0.014]);
    }
    root.add(dh);
    hingedSet.add(dh);
    hingedParts.push({
      group: dh,
      axis: 'y',
      closedRad: 0,
      openRad: -1.75,
      closedPos: dh.position.clone(),
    });
    if (options.doorOpen) {
      dh.rotation.y = -1.75;
    }
  });

  // 3. Interior Serialized Courier Canvas Bags & Cash Boxes
  const bags = new THREE.Group();
  bags.name = 'CIT_Courier_Bags_Loot';
  if (options.showReferenceContext) {
    addCanvasCoinBag(bags, mats, 'CIT_CoinBag_Upper_1', [-0.17, 0.824, 0.05], 0.10, 0.96);
    addCanvasCoinBag(bags, mats, 'CIT_CoinBag_Upper_2', [0.17, 0.824, 0.03], -0.08, 0.96);
    addCashBundle(bags, mats, 'CIT_UpperCashStack', [0, 0.832, -0.14], [0, 0.06, 0]);

    addCanvasCoinBag(bags, mats, 'CIT_CoinBag_Lower_1', [-0.17, 0.105, 0.05], 0.04, 1.0);
    addCanvasCoinBag(bags, mats, 'CIT_CoinBag_Lower_2', [0.17, 0.105, 0.03], -0.05, 1.0);
    addGoldBullionStack(bags, mats.goldBullionBar, 'CIT_GoldReserve_Lower', [0, 0.108, -0.14], [0, 0.12, 0]);
  }
  root.add(bags);

  explodableParts.push(
    { object: bags, restPos: bags.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.28) },
    { object: hingedParts[0].group, restPos: hingedParts[0].group.position.clone(), explodeOffset: new THREE.Vector3(-0.14, 0.10, 0.18) },
    { object: hingedParts[1].group, restPos: hingedParts[1].group.position.clone(), explodeOffset: new THREE.Vector3(-0.14, -0.08, 0.18) },
  );

  return root;
}
