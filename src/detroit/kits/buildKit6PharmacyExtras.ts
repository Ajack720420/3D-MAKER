import * as THREE from 'three';
import {
  addPart,
  buildCamLockAssembly,
  buildHexBolt,
  buildPadlockAssembly,
  ExplodablePartSpec,
  HingedPartSpec,
} from '../assetBuildHelpers';
import { DetroitStudioOptions } from '../detroitTypes';
import {
  createAngledWedgeHousingGeometry,
  createBeveledDecalCardGeometry,
  createBeveledGlassPanelGeometry,
  createChamferedBoxGeometry,
  createContouredBenchShellGeometry,
  createCorrugatedShutterSlatGeometry,
  createErgonomicMouseGeometry,
  createExtrudedLBracketGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createPharmacyCountingTrayGeometry,
  createPistolGripGeometry,
  createSculptedKeyboardGeometry,
  createShoulderedBottleGeometry,
  createTaperedToteCrateGeometry,
  createTubularHandleGeometry,
  finalizePbrGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';

/**
 * Shared realistic pint-sized prescription cough syrup bottle (473mL Promethazine-Codeine).
 * Lathed glass shoulder, inner purple syrup core, tamper-evident collar, fluted cap & NDC wrap label.
 */
export function buildCodeineSyrupBottleProp(
  mats: DetroitMaterials,
  name = 'Syrup_Pint_Bottle',
  scale = 1.0,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const r = 0.036 * scale;
  const bodyH = 0.128 * scale;
  const shoulderY = 0.128 * scale;
  const neckTopY = 0.162 * scale;

  // Inner dark purple syrup liquid fill (resting cleanly inside amber bottle glass)
  addPart(
    g,
    createLathedBeveledCylinder(r * 0.86, bodyH * 0.86, 0.004 * scale, 22),
    mats.syrupLiquidPurple,
    `${name}_SyrupFill`,
    [0, 0.008 * scale, 0],
  );

  // Outer translucent amber glass body & sloped bottle shoulder
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(r * 0.9, 0),
    new THREE.Vector2(r, 0.007 * scale),
    new THREE.Vector2(r, shoulderY),
    new THREE.Vector2(r * 0.44, shoulderY + 0.022 * scale),
    new THREE.Vector2(r * 0.44, neckTopY),
    new THREE.Vector2(r * 0.34, neckTopY),
    new THREE.Vector2(r * 0.34, shoulderY + 0.018 * scale),
  ];
  const glassGeo = finalizePbrGeometry(new THREE.LatheGeometry(pts, 28));
  addPart(g, glassGeo, mats.syrupBottleAmberGlass, `${name}_GlassBody`, [0, 0, 0], [0, 0, 0], true, false);

  // Wrap-around pharmacy Promethazine-Codeine label
  const labelGeo = new THREE.CylinderGeometry(
    r * 1.012,
    r * 1.012,
    bodyH * 0.72,
    28,
    1,
    true,
    -Math.PI * 0.62,
    Math.PI * 1.24,
  );
  addPart(g, labelGeo, mats.syrupBottleLabelMat, `${name}_RxLabel`, [0, bodyH * 0.5, 0]);

  // White ribbed child-resistant safety cap + tamper breakaway ring
  addPart(
    g,
    createHollowLathedCylinder(r * 0.48, r * 0.41, 0.005 * scale, 0.001 * scale, 22),
    mats.clinicalLightBlueTrim,
    `${name}_TamperRing`,
    [0, neckTopY - 0.012 * scale, 0],
  );
  addPart(
    g,
    createLathedBeveledCylinder(r * 0.5, 0.022 * scale, 0.0025 * scale, 24),
    mats.whiteHdpe,
    `${name}_SafetyCap`,
    [0, neckTopY - 0.006 * scale, 0],
  );

  return g;
}

/**
 * #43 — C-II Time-Lock Narcotics Vault Safe
 */
export function buildNarcoticsTimeLockSafe(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_43_Narcotics_Safe';

  const W = 0.58;
  const H = 0.76;
  const D = 0.50;
  const wallT = 0.052;
  const plinthH = 0.036;

  // 1. Armored Steel Outer Safe Body + Anti-Pry Corner Angles + Interior Shelf
  const body = new THREE.Group();
  body.name = 'Safe_Armored_Body';

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(
        body,
        createLathedBeveledCylinder(0.026, 0.02, 0.004, 16),
        mats.rubberGasket,
        `Anchor_Pad_${sx}_${sz}`,
        [sx * (W * 0.5 - 0.07), 0, sz * (D * 0.5 - 0.07)],
      );
    }
  }

  addPart(body, createChamferedBoxGeometry(W - 0.04, plinthH, D - 0.04, 0.005, 2), mats.polymerBlack, 'Safe_Base_Plinth', [0, 0.018 + plinthH * 0.5, 0]);
  const shellBotY = 0.018 + plinthH;
  addPart(body, createChamferedBoxGeometry(W, wallT, D, 0.008, 3), mats.gunRackCharcoalSteel, 'Safe_BottomPlate', [0, shellBotY + wallT * 0.5, 0]);
  addPart(body, createChamferedBoxGeometry(W, wallT, D, 0.008, 3), mats.gunRackCharcoalSteel, 'Safe_TopPlate', [0, shellBotY + H - wallT * 0.5, 0]);
  addPart(body, createChamferedBoxGeometry(W - wallT * 2, H - wallT * 2, wallT, 0.005, 2), mats.gunRackCharcoalSteel, 'Safe_BackPlate', [0, shellBotY + H * 0.5, -D * 0.5 + wallT * 0.5]);
  addPart(body, createChamferedBoxGeometry(wallT, H - wallT * 2, D, 0.007, 2), mats.gunRackCharcoalSteel, 'Safe_LeftWall', [-W * 0.5 + wallT * 0.5, shellBotY + H * 0.5, 0]);
  addPart(body, createChamferedBoxGeometry(wallT, H - wallT * 2, D, 0.007, 2), mats.gunRackCharcoalSteel, 'Safe_RightWall', [W * 0.5 - wallT * 0.5, shellBotY + H * 0.5, 0]);

  addPart(body, createHollowBeveledFrameGeometry(W - 0.012, H - 0.012, 0.022, 0.046, 0.004, 0.012), mats.industrialSteelGray, 'AntiPry_Jamb_Collar', [0, shellBotY + H * 0.5, D * 0.5 - 0.006]);
  const cornerGuardGeo = createExtrudedLBracketGeometry(0.036, 0.036, 0.006, H - 0.08, 0.01, 0.002);
  for (const sx of [-1, 1]) {
    addPart(
      body,
      cornerGuardGeo,
      mats.scuffedStainless,
      `Safe_CornerArmor_${sx > 0 ? 'R' : 'L'}`,
      [sx * (W * 0.5 + 0.002), shellBotY + H * 0.5, D * 0.5 - 0.004],
      [0, sx > 0 ? -Math.PI * 0.5 : Math.PI, 0],
    );
  }

  addPart(body, createChamferedBoxGeometry(W - wallT * 2 - 0.018, 0.018, D - wallT - 0.08, 0.003, 2), mats.industrialSteelGray, 'Safe_Inner_Shelf', [0, shellBotY + H * 0.48, -0.02]);
  root.add(body);

  // 2. Interior Schedule-II Narcotics Stash (hollow clinical bin + vials + syrup pints + cold cartons)
  if (options.showReferenceContext) {
    const stash = new THREE.Group();
    stash.name = 'Removable_Narcotic_Bins';
    const deckY = shellBotY + wallT;
    const shelfY = shellBotY + H * 0.48 + 0.009;

    // Lower bay: 4 pint Codeine syrup bottles
    for (let i = 0; i < 4; i++) {
      const bx = -0.15 + i * 0.1;
      const btl = buildCodeineSyrupBottleProp(mats, `Vault_Syrup_${i + 1}`, 0.95);
      btl.position.set(bx, deckY, 0.02);
      stash.add(btl);
    }

    // Upper shelf: Hollow rimmed blue organizer tray packed with amber opioid vials & white HDPE bottles
    addPart(stash, createChamferedBoxGeometry(0.38, 0.01, 0.28, 0.003, 2), mats.toteBluePolymer, 'Upper_Tray_Floor', [0, shelfY + 0.005, 0.0]);
    const trayRim = createHollowBeveledFrameGeometry(0.38, 0.28, 0.044, 0.012, 0.003, 0.008);
    trayRim.rotateX(Math.PI * 0.5);
    addPart(stash, trayRim, mats.toteBluePolymer, 'Upper_Tray_Walls', [0, shelfY + 0.025, 0.0]);

    for (let v = 0; v < 5; v++) {
      const vx = -0.13 + v * 0.065;
      addPart(stash, createLathedBeveledCylinder(0.02, 0.075, 0.002, 16), mats.amberVialGlass, `Vault_Vial_${v + 1}`, [vx, shelfY + 0.01, 0.045]);
      addPart(stash, createLathedBeveledCylinder(0.022, 0.015, 0.002, 16), mats.whiteHdpe, `Vault_VialCap_${v + 1}`, [vx, shelfY + 0.085, 0.045]);
      addPart(stash, createLathedBeveledCylinder(0.024, 0.088, 0.0025, 16), mats.whiteHdpe, `Vault_Hdpe_${v + 1}`, [vx, shelfY + 0.01, -0.045]);
      addPart(stash, createLathedBeveledCylinder(0.018, 0.016, 0.002, 14), mats.clinicalLightBlueTrim, `Vault_HdpeCap_${v + 1}`, [vx, shelfY + 0.098, -0.045]);
    }
    root.add(stash);
    explodableParts.push({
      object: stash,
      restPos: stash.position.clone(),
      explodeOffset: new THREE.Vector3(0, 0.05, 0.36),
    });
  }

  // 3. Hinged Heavy Armored Safe Door + Bolt Linkage Interior + 3-Spoke Vault Wheel + Time-Lock Keypad
  const doorW = W - 0.088;
  const doorH = H - 0.088;
  const doorPivot = new THREE.Group();
  doorPivot.name = 'Safe_Door_Hinge';
  doorPivot.position.set(-doorW * 0.5, shellBotY + H * 0.5, D * 0.5 - 0.01);

  for (const hy of [-0.21, 0.21]) {
    addPart(doorPivot, createLathedBeveledCylinder(0.014, 0.076, 0.0025, 18), mats.scuffedStainless, `Safe_HingeBarrel_${hy}`, [0, hy - 0.038, 0.022]);
    addPart(doorPivot, createChamferedBoxGeometry(0.032, 0.028, 0.016, 0.003, 2), mats.industrialSteelGray, `Safe_HingeLeaf_${hy}`, [0.012, hy, 0.02]);
  }

  addPart(doorPivot, createChamferedBoxGeometry(doorW, doorH, 0.042, 0.006, 3), mats.gunRackCharcoalSteel, 'Safe_Door_Slab', [doorW * 0.5, 0, 0]);
  addPart(doorPivot, createChamferedBoxGeometry(doorW - 0.055, doorH - 0.055, 0.01, 0.004, 2), mats.industrialSteelGray, 'Safe_Door_FrontPlate', [doorW * 0.5, 0, 0.022]);

  // Detailed inner-door inspection panel, chrome bolt-work tie bars & warning plate (readable when opened)
  addPart(doorPivot, createChamferedBoxGeometry(doorW - 0.09, doorH - 0.09, 0.012, 0.004, 2), mats.darkAnodizedMetal, 'Door_Inner_BoltCase', [doorW * 0.5, 0, -0.023]);
  addPart(doorPivot, createLathedBeveledCylinder(0.007, doorH - 0.16, 0.002, 12), mats.chromeHardware, 'Inner_TieBar_Vert', [doorW - 0.065, -(doorH - 0.16) * 0.5, -0.032]);
  for (const by of [-0.18, 0, 0.18]) {
    addPart(doorPivot, createChamferedBoxGeometry(0.068, 0.014, 0.01, 0.002, 1), mats.chromeHardware, `Inner_BoltArm_${by}`, [doorW - 0.035, by, -0.03]);
  }
  addPart(doorPivot, createBeveledDecalCardGeometry(0.18, 0.072, 0.003, 0.003), mats.rxControlledNoticeMat, 'Inner_TimeLock_Notice', [doorW * 0.5, 0.18, -0.031], [0, Math.PI, 0]);

  // 3 Solid Chrome Locking Deadbolt Pins protruding from right door edge
  const boltsGroup = new THREE.Group();
  boltsGroup.name = 'Locking_Deadbolts';
  const boltGeo = createLathedBeveledCylinder(0.013, 0.036, 0.0025, 16);
  boltGeo.rotateZ(-Math.PI * 0.5);
  for (const by of [-0.18, 0, 0.18]) {
    addPart(boltsGroup, boltGeo, mats.chromeHardware, `Deadbolt_${by}`, [doorW - 0.005, by, -0.01]);
  }
  doorPivot.add(boltsGroup);

  // Time-Lock Electronic Keypad + Glowing "15:00 DELAY" LCD Screen
  const keypadGroup = new THREE.Group();
  keypadGroup.name = 'TimeLock_Keypad_LCD';
  keypadGroup.position.set(doorW * 0.5, 0.14, 0.034);
  addPart(keypadGroup, createAngledWedgeHousingGeometry(0.165, 0.17, 0.034, 0.026, 0.005), mats.darkAnodizedMetal, 'Keypad_Housing');
  addPart(keypadGroup, createBeveledDecalCardGeometry(0.132, 0.062, 0.003, 0.003), mats.narcoticsSafeLcdMat, 'TimeLock_LCD', [0, 0.044, 0.016]);
  const keyGeo = createChamferedBoxGeometry(0.022, 0.016, 0.008, 0.002, 1);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      addPart(keypadGroup, keyGeo, mats.brushedAluminum, `Pad_Key_${row}_${col}`, [-0.032 + col * 0.032, -0.004 - row * 0.022, 0.018]);
    }
  }
  addPart(keypadGroup, createLathedBeveledCylinder(0.005, 0.006, 0.001, 12), mats.ledRedActive, 'TimeLock_ArmedLED', [-0.052, -0.072, 0.016], [Math.PI * 0.5, 0, 0]);
  addPart(keypadGroup, createLathedBeveledCylinder(0.005, 0.006, 0.001, 12), mats.ledAmberActive, 'TimeLock_DelayLED', [0.052, -0.072, 0.016], [Math.PI * 0.5, 0, 0]);
  doorPivot.add(keypadGroup);

  // 3-Spoke Brushed Chrome Vault Wheel Handle
  const wheelGroup = new THREE.Group();
  wheelGroup.name = 'Spoked_Vault_Wheel';
  wheelGroup.position.set(doorW * 0.5, -0.1, 0.025);
  const escGeo = createLathedBeveledCylinder(0.034, 0.016, 0.002, 24);
  escGeo.rotateX(Math.PI * 0.5);
  addPart(wheelGroup, escGeo, mats.darkAnodizedMetal, 'Wheel_Escutcheon');
  const hubGeo = createLathedBeveledCylinder(0.022, 0.032, 0.003, 24);
  hubGeo.rotateX(Math.PI * 0.5);
  addPart(wheelGroup, hubGeo, mats.chromeHardware, 'Wheel_CenterHub', [0, 0, 0.014]);
  const spokeGeo = createLathedBeveledCylinder(0.0085, 0.115, 0.002, 14);
  for (let s = 0; s < 3; s++) {
    const ang = (s / 3) * Math.PI * 2 + 0.5;
    addPart(wheelGroup, spokeGeo, mats.chromeHardware, `Wheel_Spoke_${s}`, [0, 0, 0.036], [0, 0, ang]);
    const knobGeo = createLathedBeveledCylinder(0.012, 0.02, 0.003, 14);
    knobGeo.rotateX(Math.PI * 0.5);
    addPart(wheelGroup, knobGeo, mats.polymerBlack, `Wheel_TipKnob_${s}`, [-Math.sin(ang) * 0.11, Math.cos(ang) * 0.11, 0.038]);
  }
  doorPivot.add(wheelGroup);

  const ovrLock = buildCamLockAssembly(mats, 'Safe_Override_Keylock', 0.011, 0.016);
  ovrLock.position.set(doorW * 0.5 + 0.14, 0.14, 0.028);
  doorPivot.add(ovrLock);

  root.add(doorPivot);
  hingedSet.add(doorPivot);
  hingedParts.push({
    group: doorPivot,
    axis: 'y',
    closedRad: 0,
    openRad: -1.72,
    closedPos: doorPivot.position.clone(),
  });
  if (options.doorOpen) doorPivot.rotation.y = -1.72;

  explodableParts.push({
    object: doorPivot,
    restPos: doorPivot.position.clone(),
    explodeOffset: new THREE.Vector3(-0.22, 0, 0.34),
  });

  return root;
}

/**
 * #44 — OTC Medicine & Cough Syrup Gondola Shelving Bay
 */
export function buildPharmacyGondolaRack(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_44_OTC_Gondola_Rack';

  const W = 1.24;
  const H = 1.66;
  const baseD = 0.54;
  const shelfD = 0.4;

  // 1. Gondola Base Kick-Plinth, Deck & Heavy Slotted Steel Uprights
  const uprights = new THREE.Group();
  uprights.name = 'Gondola_Uprights_Base';
  addPart(uprights, createChamferedBoxGeometry(W - 0.02, 0.11, baseD - 0.06, 0.005, 2), mats.polymerBlack, 'Gondola_ToeKick', [0, 0.055, 0]);
  addPart(uprights, createChamferedBoxGeometry(W, 0.032, baseD, 0.005, 2), mats.laminateCounterTop, 'Gondola_BaseDeck', [0, 0.125, 0]);
  addPart(uprights, createChamferedBoxGeometry(W, 0.028, 0.012, 0.002, 1), mats.clinicalLightBlueTrim, 'Base_Price_Rail', [0, 0.128, baseD * 0.5 + 0.002]);

  const postGeo = createChamferedBoxGeometry(0.044, H - 0.12, 0.064, 0.006, 2);
  for (const ux of [-W * 0.5 + 0.032, 0, W * 0.5 - 0.032]) {
    addPart(uprights, postGeo, mats.industrialSteelGray, `Gondola_Upright_${ux.toFixed(2)}`, [ux, (H - 0.12) * 0.5 + 0.08, -baseD * 0.5 + 0.055]);
  }
  root.add(uprights);

  // 2. Perforated Steel Pegboard Spine Wall
  const spine = new THREE.Group();
  spine.name = 'Pegboard_Spine_Wall';
  addPart(spine, createChamferedBoxGeometry(W - 0.04, H - 0.24, 0.022, 0.004, 2), mats.clinicalWhiteEnamel, 'Pegboard_Backplate', [0, 0.81, -baseD * 0.5 + 0.052]);
  root.add(spine);

  // 3. 3 Cantilevered Upper Shelves with Properly Oriented Wedge Brackets (wide at top supporting shelf!)
  const shelfYs = [0.47, 0.78, 1.09];
  const shelfZ = -baseD * 0.5 + 0.065 + shelfD * 0.5;
  const bracketGeo = createAngledWedgeHousingGeometry(0.016, 0.088, shelfD * 0.78, 0.052, 0.0025);
  // Flip X so wide edge sits at TOP under shelf & tapered edge slopes cleanly back to upright
  bracketGeo.rotateX(Math.PI);

  const shelvesGrp = new THREE.Group();
  shelvesGrp.name = 'Cantilever_Shelves_1..4';
  shelfYs.forEach((sy, idx) => {
    const sGrp = new THREE.Group();
    sGrp.name = `Shelf_Tier_${idx + 1}`;
    sGrp.position.set(0, sy, shelfZ);
    addPart(sGrp, createChamferedBoxGeometry(W - 0.04, 0.022, shelfD, 0.004, 2), mats.clinicalWhiteEnamel, `Shelf_Deck_${idx + 1}`);
    addPart(sGrp, createChamferedBoxGeometry(W - 0.04, 0.026, 0.01, 0.002, 1), mats.clinicalLightBlueTrim, `Shelf_PriceChannel_${idx + 1}`, [0, 0, shelfD * 0.5 + 0.003]);
    addPart(sGrp, createChamferedBoxGeometry(W - 0.06, 0.006, 0.006, 0.002, 1), mats.chromeHardware, `Shelf_WireFence_${idx + 1}`, [0, 0.036, shelfD * 0.5 - 0.008]);
    for (const fx of [-(W * 0.5 - 0.034), W * 0.5 - 0.034]) {
      addPart(sGrp, createChamferedBoxGeometry(0.006, 0.030, 0.006, 0.001, 1), mats.chromeHardware, `Shelf_FencePost_${idx + 1}_${fx > 0 ? 'R' : 'L'}`, [fx, 0.023, shelfD * 0.5 - 0.008]);
    }
    for (const bx of [-W * 0.5 + 0.045, 0, W * 0.5 - 0.045]) {
      addPart(sGrp, bracketGeo, mats.industrialSteelGray, `Shelf_Bracket_${idx}_${bx.toFixed(2)}`, [bx, -0.055, -0.032]);
    }
    shelvesGrp.add(sGrp);
    explodableParts.push({
      object: sGrp,
      restPos: sGrp.position.clone(),
      explodeOffset: new THREE.Vector3(0, 0.02, 0.22 + idx * 0.05),
    });
  });
  root.add(shelvesGrp);

  // 4. Illuminated Top OTC Aisle Header Canopy ("COUGH · COLD · PAIN RELIEF")
  const valance = new THREE.Group();
  valance.name = 'Illuminated_OTC_Valance';
  valance.position.set(0, H - 0.085, -baseD * 0.5 + 0.2);
  addPart(valance, createChamferedBoxGeometry(W + 0.02, 0.15, 0.32, 0.008, 2), mats.clinicalLightBlueTrim, 'Valance_Canopy_Box');
  addPart(valance, createBeveledDecalCardGeometry(W - 0.04, 0.128, 0.004, 0.003), mats.otcValanceSignMat, 'Valance_Lightbox_Sign', [0, 0, 0.162]);
  root.add(valance);
  explodableParts.push({
    object: valance,
    restPos: valance.position.clone(),
    explodeOffset: new THREE.Vector3(0, 0.28, 0),
  });

  // 5. Optional Populated OTC Stock (Cough cartons, syrup pint bottles, white HDPE bottles & hanging blister packs)
  if (options.showReferenceContext) {
    const stock = new THREE.Group();
    stock.name = 'Stock_OTC_Cartons_Bottles';
    const cartonGeo = createChamferedBoxGeometry(0.088, 0.132, 0.052, 0.003, 2, 1.0, true);
    const coldGeo = createChamferedBoxGeometry(0.145, 0.058, 0.075, 0.003, 2, 1.0, true);

    for (let col = 0; col < 6; col++) {
      const x = -0.46 + col * 0.18;
      addPart(stock, cartonGeo, mats.otcCoughCartonMat, `Base_CoughBox_A_${col}`, [x, 0.141 + 0.066, 0.05]);
      addPart(stock, cartonGeo, mats.otcCoughCartonMat, `Base_CoughBox_B_${col}`, [x + 0.08, 0.141 + 0.066, -0.02]);
    }
    for (let col = 0; col < 6; col++) {
      const x = -0.45 + col * 0.18;
      if (col < 3) {
        addPart(stock, coldGeo, mats.rxColdCartonMat, `Shelf1_ColdCarton_${col}`, [x, 0.481 + 0.029, shelfZ + 0.02]);
      } else {
        addPart(stock, cartonGeo, mats.otcCoughCartonMat, `Shelf1_ReliefBox_${col}`, [x, 0.481 + 0.066, shelfZ + 0.02]);
      }
    }
    const whiteBottleBodyGeo = createShoulderedBottleGeometry(0.029, 0.102, 0.0025, 16);
    const whiteBottleCapGeo = createLathedBeveledCylinder(0.021, 0.020, 0.002, 16);
    const whiteBottleLabelGeo = finalizePbrGeometry(new THREE.CylinderGeometry(0.0298, 0.0298, 0.048, 16, 1, true, -Math.PI * 0.65, Math.PI * 1.3));
    for (let col = 0; col < 7; col++) {
      const x = -0.46 + col * 0.155;
      if (col % 2 === 0) {
        const sb = buildCodeineSyrupBottleProp(mats, `Shelf2_Syrup_${col}`, 0.88);
        sb.position.set(x, 0.791, shelfZ + 0.02);
        stock.add(sb);
      } else {
        addPart(stock, whiteBottleBodyGeo, mats.whiteHdpe, `Shelf2_WhiteBottle_${col}`, [x, 0.791, shelfZ + 0.02]);
        addPart(stock, whiteBottleCapGeo, mats.clinicalLightBlueTrim, `Shelf2_WhiteCap_${col}`, [x, 0.791 + 0.092, shelfZ + 0.02]);
        addPart(stock, whiteBottleLabelGeo, mats.rxLabelBottleMat, `Shelf2_WhiteLabel_${col}`, [x, 0.791 + 0.039, shelfZ + 0.02]);
      }
    }
    for (let col = 0; col < 7; col++) {
      const x = -0.46 + col * 0.155;
      addPart(stock, createLathedBeveledCylinder(0.024, 0.082, 0.002, 16), mats.amberVialGlass, `Shelf3_Vial_${col}`, [x, 1.101, shelfZ + 0.02]);
      addPart(stock, createLathedBeveledCylinder(0.026, 0.017, 0.002, 16), mats.whiteHdpe, `Shelf3_VialCap_${col}`, [x, 1.183, shelfZ + 0.02]);
    }
    // Pegboard hooks positioned cleanly below canopy overhang (y = 1.38)
    for (let p = 0; p < 5; p++) {
      const px = -0.44 + p * 0.22;
      addPart(stock, createLathedBeveledCylinder(0.004, 0.13, 0.001, 10), mats.chromeHardware, `Peg_Hook_${p}`, [px, 1.38, -baseD * 0.5 + 0.058], [Math.PI * 0.5, 0, 0]);
      addPart(stock, createBeveledDecalCardGeometry(0.086, 0.118, 0.004, 0.005), mats.blisterFoil, `Peg_BlisterCard_${p}`, [px, 1.324, -baseD * 0.5 + 0.145]);
    }
    root.add(stock);
  }

  return root;
}

/**
 * #45 — Rx Waiting Bench & Check-In Kiosk
 */
export function buildRxWaitingBenchKiosk(
  mats: DetroitMaterials,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_45_Rx_Waiting_Bench_Kiosk';

  // 1. 3-Seat Medical Tandem Waiting Bench (shifted slightly left for generous clearance from kiosk)
  const beamGroup = new THREE.Group();
  beamGroup.name = 'Steel_Beam_Frame';
  const benchCenterX = -0.28;

  addPart(beamGroup, createChamferedBoxGeometry(1.26, 0.044, 0.056, 0.006, 2), mats.gunRackCharcoalSteel, 'Bench_MainBeam', [benchCenterX, 0.38, -0.02]);

  for (const lx of [benchCenterX - 0.46, benchCenterX + 0.46]) {
    addPart(beamGroup, createChamferedBoxGeometry(0.042, 0.03, 0.48, 0.006, 2), mats.brushedAluminum, `Leg_Runner_${lx.toFixed(2)}`, [lx, 0.028, 0.0]);
    addPart(beamGroup, createChamferedBoxGeometry(0.038, 0.34, 0.046, 0.006, 2), mats.brushedAluminum, `Leg_Post_${lx.toFixed(2)}`, [lx, 0.2, -0.02]);
    for (const lz of [-0.21, 0.21]) {
      addPart(beamGroup, createLathedBeveledCylinder(0.018, 0.014, 0.003, 14), mats.rubberGasket, `Leg_Glide_${lx.toFixed(2)}_${lz}`, [lx, 0, lz]);
    }
    const armGeo = createTubularHandleGeometry(0.32, 0.16, 0.012);
    armGeo.rotateY(Math.PI * 0.5);
    armGeo.rotateZ(Math.PI * 0.5);
    addPart(beamGroup, armGeo, mats.polymerBlack, `Bench_Armrest_${lx.toFixed(2)}`, [lx > benchCenterX ? benchCenterX + 0.61 : benchCenterX - 0.61, 0.41, 0.02]);
  }
  root.add(beamGroup);

  const seatsGrp = new THREE.Group();
  seatsGrp.name = 'Contoured_Vinyl_Seats_1..3';
  const shellGeo = createContouredBenchShellGeometry(0.39, 0.39, 0.43, 0.018);
  for (let s = 0; s < 3; s++) {
    const sx = benchCenterX - 0.41 + s * 0.41;
    const seatWrap = new THREE.Group();
    seatWrap.name = `Waiting_Seat_${s + 1}`;
    seatWrap.position.set(sx, 0.425, 0.02);
    addPart(seatWrap, shellGeo, mats.waitingBenchVinyl, `Seat_Shell_${s + 1}`);
    addPart(seatWrap, createChamferedBoxGeometry(0.08, 0.032, 0.18, 0.004, 2), mats.gunRackCharcoalSteel, `Seat_Bracket_${s + 1}`, [0, -0.024, -0.03]);
    seatsGrp.add(seatWrap);
  }
  root.add(seatsGrp);
  explodableParts.push({
    object: seatsGrp,
    restPos: seatsGrp.position.clone(),
    explodeOffset: new THREE.Vector3(0, 0.16, 0),
  });

  // 2. Freestanding Rx Check-In & Queue Touchscreen Kiosk + Sanitizer Station (x = +0.66, sanitizer on RIGHT flank)
  const kioskGrp = new THREE.Group();
  kioskGrp.name = 'Rx_CheckIn_Kiosk_Pedestal';
  kioskGrp.position.set(0.66, 0, 0.02);

  addPart(kioskGrp, createChamferedBoxGeometry(0.36, 0.028, 0.4, 0.008, 3), mats.gunRackCharcoalSteel, 'Kiosk_FloorBase', [0, 0.014, 0]);
  addPart(kioskGrp, createAngledWedgeHousingGeometry(0.26, 1.1, 0.22, 0.16, 0.012), mats.clinicalWhiteEnamel, 'Kiosk_Tower_Column', [0, 0.57, -0.02]);
  // Brushed aluminum vertical edge trim rails on kiosk flanks
  for (const rx of [-0.132, 0.132]) {
    addPart(kioskGrp, createChamferedBoxGeometry(0.012, 1.06, 0.024, 0.004, 2), mats.brushedAluminum, `Kiosk_SideTrim_${rx > 0 ? 'R' : 'L'}`, [rx, 0.56, -0.02]);
  }
  addPart(kioskGrp, createChamferedBoxGeometry(0.275, 0.09, 0.18, 0.006, 2), mats.clinicalLightBlueTrim, 'Kiosk_RxHeader_Stripe', [0, 0.96, -0.02]);

  const head = new THREE.Group();
  head.name = 'Touchscreen_LCD_Face';
  head.position.set(0, 1.18, 0.03);
  head.rotation.x = -0.44;
  addPart(head, createChamferedBoxGeometry(0.34, 0.28, 0.048, 0.012, 3), mats.darkAnodizedMetal, 'Kiosk_Screen_Bezel');
  addPart(head, createBeveledDecalCardGeometry(0.305, 0.232, 0.004, 0.004), mats.rxKioskScreenMat, 'Kiosk_Touch_Display', [0, 0.004, 0.025]);
  kioskGrp.add(head);

  const extras = new THREE.Group();
  extras.name = 'Ticket_Dispenser_Sanitizer';
  addPart(extras, createChamferedBoxGeometry(0.11, 0.044, 0.036, 0.005, 2), mats.polymerBlack, 'Ticket_Slot_Housing', [0, 0.84, 0.08]);
  addPart(extras, createBeveledDecalCardGeometry(0.068, 0.048, 0.0015, 0.002), mats.whiteHdpe, 'Ticket_Paper_Stub', [0, 0.82, 0.102], [-0.45, 0, 0]);
  // Hand sanitizer mounted cleanly on RIGHT flank (+0.185) so it never touches the waiting bench
  addPart(extras, createChamferedBoxGeometry(0.092, 0.185, 0.088, 0.012, 3), mats.clinicalWhiteEnamel, 'Sanitizer_Dispenser', [0.185, 0.86, 0.0]);
  addPart(extras, createBeveledGlassPanelGeometry(0.022, 0.08, 0.004, 0.003), mats.temperedGlass, 'Sanitizer_LevelWindow', [0.185, 0.88, 0.044], [0, 0, 0], false, false);
  addPart(extras, createLathedBeveledCylinder(0.0045, 0.005, 0.001, 10), mats.ledGreenActive, 'Sanitizer_SensorLED', [0.185, 0.8, 0.044], [Math.PI * 0.5, 0, 0]);
  kioskGrp.add(extras);

  root.add(kioskGrp);
  explodableParts.push({
    object: kioskGrp,
    restPos: kioskGrp.position.clone(),
    explodeOffset: new THREE.Vector3(0.24, 0, 0),
  });

  return root;
}

/**
 * #46 — Roll-Down Pharmacy Security Grille & Corrugated Shutter
 */
export function buildPharmacySecurityGate(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_46_Rx_Security_Grille';

  const W = 1.66;
  const H = 1.96;
  const slatW = 1.54;

  // 1. Upper Boxed Steel Coil Drum Hood + Signage Fascia + Drive Motor End-Cap + Armed Beacon
  const hood = new THREE.Group();
  hood.name = 'Upper_Coil_Hood_Drum';
  addPart(hood, createChamferedBoxGeometry(W, 0.25, 0.24, 0.008, 3), mats.industrialSteelGray, 'Coil_Hood_Housing', [0, H - 0.125, 0]);
  addPart(hood, createChamferedBoxGeometry(W - 0.06, 0.14, 0.014, 0.003, 2), mats.clinicalLightBlueTrim, 'Hood_Blue_Fascia', [0, H - 0.11, 0.118]);
  addPart(hood, createBeveledDecalCardGeometry(W - 0.22, 0.11, 0.003, 0.003), mats.storefrontVinylMat, 'Hood_Pharmacy_Banner', [0, H - 0.11, 0.127]);
  const drumGeo = createLathedBeveledCylinder(0.075, W - 0.14, 0.004, 20);
  drumGeo.rotateZ(Math.PI * 0.5);
  addPart(hood, drumGeo, mats.darkAnodizedMetal, 'Coil_Drum_Axle', [(W - 0.14) * 0.5, H - 0.13, 0]);
  addPart(hood, createChamferedBoxGeometry(0.11, 0.16, 0.15, 0.008, 2), mats.darkAnodizedMetal, 'Drive_Motor_Box', [W * 0.5 + 0.045, H - 0.13, 0]);
  addPart(hood, createLathedBeveledCylinder(0.011, 0.022, 0.003, 14), mats.ledRedActive, 'Shutter_Armed_Strobe', [W * 0.5 - 0.07, H, 0.07]);
  root.add(hood);

  // 2. Heavy Bolted Steel Side Guide Tracks
  const tracks = new THREE.Group();
  tracks.name = 'Side_Guide_Tracks';
  const trackH = H - 0.24;
  for (const sx of [-1, 1]) {
    const tx = sx * (slatW * 0.5 + 0.025);
    addPart(tracks, createChamferedBoxGeometry(0.056, trackH, 0.078, 0.004, 2), mats.darkAnodizedMetal, `Guide_Channel_${sx > 0 ? 'R' : 'L'}`, [tx, trackH * 0.5, 0]);
    addPart(tracks, createChamferedBoxGeometry(0.095, 0.018, 0.11, 0.003, 2), mats.industrialSteelGray, `Track_FloorFlange_${sx > 0 ? 'R' : 'L'}`, [tx, 0.009, 0]);
    for (let b = 0; b < 4; b++) {
      const bolt = buildHexBolt(mats, `Track_Bolt_${sx}_${b}`, 0.0055, 0.004);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(tx, 0.25 + b * 0.42, 0.04);
      tracks.add(bolt);
    }
  }
  root.add(tracks);

  // 3. Telescoping Interlocking Slats + Bottom T-Bar Lock Assembly
  const curtainRoot = new THREE.Group();
  curtainRoot.name = 'Shutter_Curtain_Pivot';
  const slatGeo = createCorrugatedShutterSlatGeometry(slatW, 0.068, 0.005);
  const slatCount = 17;
  const bottomRestY = 0.54;
  const hoodRestY = H - 0.15;

  for (let i = 0; i < slatCount; i++) {
    const sy = bottomRestY + 0.052 + i * 0.069;
    const slatGrp = new THREE.Group();
    slatGrp.name = `Shutter_Slat_${i + 1}`;
    slatGrp.position.set(0, sy, 0);
    addPart(slatGrp, slatGeo, i % 4 === 0 ? mats.brushedAluminum : mats.scuffedStainless, `Slat_Mesh_${i + 1}`);
    curtainRoot.add(slatGrp);

    const offset = new THREE.Vector3(0, Math.max(0, hoodRestY - sy), 0);
    hingedSet.add(slatGrp);
    hingedParts.push({
      group: slatGrp,
      axis: 'y',
      closedRad: 0,
      openRad: 0,
      closedPos: slatGrp.position.clone(),
      openSlideOffset: offset,
    });
    if (options.doorOpen) slatGrp.position.add(offset);
  }

  const bottomBar = new THREE.Group();
  bottomBar.name = 'Lock_Hasp_Padlock';
  bottomBar.position.set(0, bottomRestY, 0);
  addPart(bottomBar, createChamferedBoxGeometry(slatW + 0.015, 0.046, 0.036, 0.005, 2), mats.darkAnodizedMetal, 'Bottom_TBar_Rail');
  addPart(bottomBar, createChamferedBoxGeometry(slatW + 0.01, 0.016, 0.032, 0.003, 2), mats.rubberGasket, 'Bottom_Weather_Seal', [0, -0.028, 0]);
  for (const hx of [-0.46, 0.46]) {
    const grip = createTubularHandleGeometry(0.11, 0.024, 0.005);
    addPart(bottomBar, grip, mats.chromeHardware, `Lift_Handle_${hx}`, [hx, 0.004, 0.018]);
  }
  addPart(bottomBar, createChamferedBoxGeometry(0.12, 0.064, 0.022, 0.004, 2), mats.industrialSteelGray, 'Center_Hasp_Plate', [0, 0.005, 0.024]);
  const padlock = buildPadlockAssembly(mats, 'Shutter_Padlock', 1.15);
  padlock.position.set(0, -0.035, 0.046);
  bottomBar.add(padlock);
  curtainRoot.add(bottomBar);

  const barOffset = new THREE.Vector3(0, 1.02, 0);
  hingedSet.add(bottomBar);
  hingedParts.push({
    group: bottomBar,
    axis: 'y',
    closedRad: 0,
    openRad: 0,
    closedPos: bottomBar.position.clone(),
    openSlideOffset: barOffset,
  });
  if (options.doorOpen) bottomBar.position.add(barOffset);

  root.add(curtainRoot);
  explodableParts.push({
    object: curtainRoot,
    restPos: curtainRoot.position.clone(),
    explodeOffset: new THREE.Vector3(0, 0, 0.24),
  });

  return root;
}

/**
 * #47 — Pharmacist Verification Terminal, Thermal Rx Label Printer, Scanner & Pill-Counting Kit
 */
export function buildRxWorkstationPrinter(
  mats: DetroitMaterials,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_47_Pharmacist_Workstation';

  // 1. Dark Anti-Fatigue Workmat + Articulated RxVerify Monitor Terminal + Compact Keyboard
  const termGrp = new THREE.Group();
  termGrp.name = 'Workmat_Monitor_Terminal';
  addPart(termGrp, createChamferedBoxGeometry(1.16, 0.008, 0.56, 0.004, 2), mats.rubberGasket, 'Pharmacist_Workmat', [0, 0.004, 0]);
  addPart(termGrp, createChamferedBoxGeometry(0.22, 0.016, 0.18, 0.006, 2), mats.darkAnodizedMetal, 'Monitor_StandBase', [-0.28, 0.016, -0.1]);
  addPart(termGrp, createChamferedBoxGeometry(0.038, 0.25, 0.026, 0.005, 2), mats.brushedAluminum, 'Monitor_ArmNeck', [-0.28, 0.145, -0.14], [-0.12, 0, 0]);
  const screenPivot = new THREE.Group();
  screenPivot.position.set(-0.28, 0.31, -0.12);
  screenPivot.rotation.set(-0.08, 0.14, 0);
  addPart(screenPivot, createChamferedBoxGeometry(0.078, 0.078, 0.022, 0.004, 2), mats.darkAnodizedMetal, 'Monitor_VesaHub', [0, -0.02, -0.018]);
  addPart(screenPivot, createChamferedBoxGeometry(0.46, 0.29, 0.026, 0.007, 2), mats.polymerBlack, 'Monitor_Chassis');
  addPart(screenPivot, createBeveledDecalCardGeometry(0.43, 0.255, 0.003, 0.003), mats.rxMonitorScreenMat, 'Monitor_RxVerify_Display', [0, 0.004, 0.014]);
  termGrp.add(screenPivot);
  addPart(termGrp, createSculptedKeyboardGeometry(0.32, 0.018, 0.12), mats.polymerBlack, 'Workstation_Keyboard', [-0.3, 0.008, 0.09], [0, 0.1, 0]);
  addPart(termGrp, createErgonomicMouseGeometry(0.056, 0.028, 0.095), mats.darkAnodizedMetal, 'Workstation_Mouse', [-0.06, 0.008, 0.1], [0, 0.08, 0]);
  const mouseWheel = createLathedBeveledCylinder(0.006, 0.005, 0.001, 10);
  mouseWheel.translate(0, -0.0025, 0);
  mouseWheel.rotateZ(Math.PI * 0.5);
  addPart(termGrp, mouseWheel, mats.brushedAluminum, 'Workstation_Mouse_Wheel', [-0.06, 0.028, 0.072], [0, 0.08, 0]);
  root.add(termGrp);

  // 2. Thermal Rx Prescription Label Printer with Printed Label Strip
  const printer = new THREE.Group();
  printer.name = 'Thermal_Rx_Label_Printer';
  printer.position.set(0.11, 0.008, -0.14);
  addPart(printer, createChamferedBoxGeometry(0.19, 0.135, 0.22, 0.014, 3), mats.clinicalWhiteEnamel, 'Printer_LowerBody', [0, 0.0675, 0]);
  addPart(printer, createAngledWedgeHousingGeometry(0.184, 0.068, 0.19, 0.12, 0.01), mats.darkAnodizedMetal, 'Printer_ClamshellHood', [0, 0.145, -0.01]);
  addPart(printer, createChamferedBoxGeometry(0.12, 0.01, 0.018, 0.002, 1), mats.polymerBlack, 'Printer_OutputSlot', [0, 0.105, 0.105]);
  addPart(printer, createBeveledDecalCardGeometry(0.088, 0.065, 0.0015, 0.002), mats.rxLabelVialMat, 'Printed_Rx_LabelSlip', [0, 0.085, 0.132], [-0.95, 0, 0]);
  addPart(printer, createLathedBeveledCylinder(0.005, 0.005, 0.001, 10), mats.ledGreenActive, 'Printer_ReadyLED', [0.068, 0.118, 0.108], [Math.PI * 0.5, 0, 0]);
  root.add(printer);

  // 3. Handheld 2D Barcode Scanner Seated in Weighted Charger Cradle
  const scanner = new THREE.Group();
  scanner.name = 'Barcode_Scanner_Cradle';
  scanner.position.set(0.36, 0.008, -0.14);
  scanner.rotation.y = -0.3;
  addPart(scanner, createChamferedBoxGeometry(0.1, 0.026, 0.13, 0.008, 3), mats.polymerBlack, 'Scanner_CradleBase', [0, 0.013, 0]);
  addPart(scanner, createAngledWedgeHousingGeometry(0.056, 0.09, 0.075, 0.036, 0.006), mats.darkAnodizedMetal, 'Scanner_CradleNeck', [0, 0.065, -0.01]);
  addPart(scanner, createPistolGripGeometry(0.118, 0.036, 0.030), mats.polymerBlack, 'Scanner_Grip', [0, 0.110, 0.026], [-0.28, 0, 0]);
  addPart(scanner, createAngledWedgeHousingGeometry(0.062, 0.058, 0.095, 0.078, 0.01), mats.clinicalLightBlueTrim, 'Scanner_ScanHead', [0, 0.168, 0.045], [0.22, 0, 0]);
  addPart(scanner, createBeveledDecalCardGeometry(0.046, 0.032, 0.004, 0.004), mats.ledRedActive, 'Scanner_OpticWindow', [0, 0.162, 0.095], [0.22, 0, 0]);
  root.add(scanner);

  // 4. Triangular Pill-Counting Tray + Stainless Spatula + Scattered Capsules
  const counting = new THREE.Group();
  counting.name = 'Pill_Counting_Tray_Spatula';
  counting.position.set(0.1, 0.008, 0.14);
  addPart(counting, createChamferedBoxGeometry(0.165, 0.005, 0.155, 0.004, 2), mats.countingTrayBlue, 'CountingTray_Floor', [0, 0.0025, 0], [0, 0, 0], false, true);
  addPart(counting, createPharmacyCountingTrayGeometry(0.175, 0.02), mats.countingTrayBlue, 'CountingTray_RimWalls', [0, 0.004, 0], [0, 0, 0], false, true);
  addPart(counting, createLathedBeveledCylinder(0.012, 0.045, 0.002, 14), mats.countingTrayBlue, 'CountingTray_PourFunnel', [0.072, 0.012, 0.045], [0, -0.5, Math.PI * 0.5], false, false);
  const capGeo = createLathedBeveledCylinder(0.0038, 0.011, 0.002, 10);
  for (let p = 0; p < 6; p++) {
    addPart(counting, capGeo, p % 2 === 0 ? mats.pillCapsuleA : mats.pillCapsuleB, `Tray_Capsule_${p + 1}`, [-0.03 + p * 0.012, 0.009, 0.01 + (p % 2) * 0.018], [Math.PI * 0.5, p * 0.7, 0]);
  }
  addPart(counting, createChamferedBoxGeometry(0.105, 0.002, 0.016, 0.0006, 1), mats.scuffedStainless, 'Counting_Spatula_Blade', [0.01, 0.024, 0.0], [0, 0.48, 0]);
  addPart(counting, createLathedBeveledCylinder(0.009, 0.088, 0.003, 14), mats.walnutWood, 'Counting_Spatula_Handle', [0.09, 0.024, -0.042], [0, 0.48, Math.PI * 0.5]);
  root.add(counting);

  // 5. Open Chrome Wire Will-Call Rx Pickup Bag Basket + 3 Folded-Top Tapered Paper Rx Bags
  const basket = new THREE.Group();
  basket.name = 'WillCall_Rx_Bag_Basket';
  basket.position.set(0.39, 0.008, 0.14);
  addPart(basket, createChamferedBoxGeometry(0.24, 0.008, 0.2, 0.002, 1), mats.industrialSteelGray, 'Basket_FloorGrid', [0, 0.004, 0]);
  // Open wire-cage perimeter rails + 4 corner wire posts (so Rx bags are clearly visible from side!)
  const wireRailGeo = createHollowBeveledFrameGeometry(0.245, 0.205, 0.007, 0.007, 0.002, 0.006);
  wireRailGeo.rotateX(Math.PI * 0.5);
  addPart(basket, wireRailGeo, mats.chromeHardware, 'Basket_MidWire', [0, 0.042, 0]);
  addPart(basket, wireRailGeo, mats.chromeHardware, 'Basket_TopWire', [0, 0.084, 0]);
  for (const sx of [-0.118, 0.118]) {
    for (const sz of [-0.098, 0.098]) {
      addPart(basket, createLathedBeveledCylinder(0.0035, 0.084, 0.001, 8), mats.chromeHardware, `Basket_Post_${sx}_${sz}`, [sx, 0.004, sz]);
    }
  }

  // Tapered folded-lip paper Rx pickup bags (wide base, pinched folded top + staple + hanging receipt slip)
  const rxBagGeo = createAngledWedgeHousingGeometry(0.115, 0.175, 0.054, 0.014, 0.003);
  rxBagGeo.rotateY(Math.PI * 0.5);
  for (let b = 0; b < 3; b++) {
    const bag = new THREE.Group();
    bag.name = `WillCall_RxBag_${b + 1}`;
    bag.position.set(-0.068 + b * 0.068, 0.096, 0);
    bag.rotation.set(0.04, (b - 1) * 0.07, 0);
    addPart(bag, rxBagGeo, mats.whiteHdpe, `RxBag_TaperedShell_${b + 1}`);
    // Printed blue/red Cass Corridor Rx label card cleanly centered on front face
    addPart(bag, createBeveledDecalCardGeometry(0.088, 0.125, 0.002, 0.002), mats.rxPaperBagMat, `RxBag_FrontPrint_${b + 1}`, [0.02, -0.008, 0], [0, Math.PI * 0.5, 0]);
    // Folded-over top crimp + steel staple
    addPart(bag, createChamferedBoxGeometry(0.016, 0.014, 0.115, 0.002, 1), mats.whiteHdpe, `RxBag_TopFold_${b + 1}`, [-0.004, 0.084, 0], [0, 0, 0.18]);
    addPart(bag, createChamferedBoxGeometry(0.004, 0.004, 0.022, 0.001, 1), mats.chromeHardware, `RxBag_Staple_${b + 1}`, [0.003, 0.086, 0]);
    basket.add(bag);
  }
  root.add(basket);

  explodableParts.push(
    { object: printer, restPos: printer.position.clone(), explodeOffset: new THREE.Vector3(0.05, 0.12, -0.1) },
    { object: scanner, restPos: scanner.position.clone(), explodeOffset: new THREE.Vector3(0.18, 0.1, -0.06) },
    { object: counting, restPos: counting.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, 0.14) },
    { object: basket, restPos: basket.position.clone(), explodeOffset: new THREE.Vector3(0.18, 0.14, 0.14) },
  );

  return root;
}

/**
 * #48 — High-Value Codeine Syrup Pint Bottles & Pharmacy Distribution Tote
 */
export function buildCodeineSyrupCrateTote(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_48_Syrup_Bottles_Tote';

  const W = 0.52;
  const H = 0.215;
  const D = 0.36;

  // 1. Tapered Nesting Blue HDPE Distribution Tote Shell + Bottom Deck + Molded Grab Handles
  const shell = new THREE.Group();
  shell.name = 'Pharmacy_Tote_Shell';
  addPart(shell, createTaperedToteCrateGeometry(W, D, H, 0.018), mats.toteBluePolymer, 'Tote_Tapered_Walls', [0, 0, 0]);
  addPart(shell, createChamferedBoxGeometry(W * 0.87, 0.018, D * 0.87, 0.004, 2), mats.toteBluePolymer, 'Tote_Bottom_Deck', [0, 0.009, 0]);

  for (const sx of [-1, 1]) {
    addPart(shell, createChamferedBoxGeometry(0.016, 0.032, 0.12, 0.005, 2), mats.darkAnodizedMetal, `Tote_HandleLip_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.006), H - 0.042, 0]);
  }
  // Manifest barcode sticker seated cleanly proud on sloped front wall (positive X rot tilts normal downward to match flared slope)
  addPart(shell, createBeveledDecalCardGeometry(0.16, 0.088, 0.003, 0.003), mats.receivingLabelMat, 'Tote_Manifest_Sticker', [0, H * 0.52, D * 0.486], [0.095, 0, 0]);
  root.add(shell);

  // 2. Cardboard 6-Pack Bottle Divider Insert + 8 Pint Promethazine-Codeine Syrup Bottles
  const bottlesGrp = new THREE.Group();
  bottlesGrp.name = 'Syrup_Pint_Bottle_1..8';
  if (options.showReferenceContext) {
    addPart(bottlesGrp, createHollowBeveledFrameGeometry(0.285, 0.195, 0.075, 0.008, 0.002, 0.006), mats.cardboardCarton, 'Carton_6Pack_Divider', [-0.075, 0.056, 0], [Math.PI * 0.5, 0, 0]);

    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const bx = -0.17 + col * 0.095;
        const bz = -0.048 + row * 0.096;
        const bottle = buildCodeineSyrupBottleProp(mats, `Syrup_Pint_Bottle_${row * 3 + col + 1}`, 0.96);
        bottle.position.set(bx, 0.018, bz);
        bottlesGrp.add(bottle);
      }
    }
    for (let k = 0; k < 2; k++) {
      const bottle = buildCodeineSyrupBottleProp(mats, `Syrup_Pint_Bottle_${7 + k}`, 0.96);
      bottle.position.set(0.155, 0.018, -0.055 + k * 0.11);
      bottlesGrp.add(bottle);
    }
  }
  root.add(bottlesGrp);

  // 3. Split Interlocking Alligator Hinged Lids — fold all the way outward (2.78 rad / ~160°) when open so syrup bottles showcase clearly!
  const lidW = D * 0.51;
  const lidL = W + 0.014;

  const lidLeft = new THREE.Group();
  lidLeft.name = 'Lid_Left_Hinge';
  lidLeft.position.set(0, H + 0.008, -D * 0.5 - 0.005);
  addPart(lidLeft, createChamferedBoxGeometry(lidL, 0.016, lidW, 0.005, 2), mats.toteBluePolymer, 'Lid_BackHalf_Leaf', [0, 0, lidW * 0.5]);
  for (let f = -2; f <= 2; f += 2) {
    addPart(lidLeft, createChamferedBoxGeometry(0.068, 0.014, 0.022, 0.003, 1), mats.clinicalLightBlueTrim, `LidBack_Tooth_${f}`, [f * 0.075, 0.002, lidW + 0.008]);
  }
  root.add(lidLeft);

  const lidRight = new THREE.Group();
  lidRight.name = 'Lid_Right_Hinge';
  lidRight.position.set(0, H + 0.008, D * 0.5 + 0.005);
  addPart(lidRight, createChamferedBoxGeometry(lidL, 0.016, lidW, 0.005, 2), mats.toteBluePolymer, 'Lid_FrontHalf_Leaf', [0, 0, -lidW * 0.5]);
  for (let f = -1; f <= 1; f += 2) {
    addPart(lidRight, createChamferedBoxGeometry(0.068, 0.014, 0.022, 0.003, 1), mats.clinicalLightBlueTrim, `LidFront_Tooth_${f}`, [f * 0.075, 0.002, -lidW - 0.008]);
  }
  root.add(lidRight);

  hingedSet.add(lidLeft);
  hingedSet.add(lidRight);
  hingedParts.push(
    { group: lidLeft, axis: 'x', closedRad: 0, openRad: -2.76, closedPos: lidLeft.position.clone() },
    { group: lidRight, axis: 'x', closedRad: 0, openRad: 2.76, closedPos: lidRight.position.clone() },
  );
  if (options.doorOpen) {
    lidLeft.rotation.x = -2.76;
    lidRight.rotation.x = 2.76;
  }

  explodableParts.push(
    { object: lidLeft, restPos: lidLeft.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, -0.1) },
    { object: lidRight, restPos: lidRight.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0.1) },
    { object: bottlesGrp, restPos: bottlesGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, 0) },
  );

  return root;
}
