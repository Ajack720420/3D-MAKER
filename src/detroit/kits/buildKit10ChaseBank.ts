import * as THREE from 'three';
import {
  addPart,
  buildCamLockAssembly,
  buildHexBolt,
  BuiltDetroitAsset,
  ExplodablePartSpec,
  HingedPartSpec,
} from '../assetBuildHelpers';
import { finalizeBuiltDetroitAsset } from '../detroitAnimations';
import { DetroitAssetId, DetroitStudioOptions } from '../detroitTypes';
import {
  createAngledWedgeHousingGeometry,
  createBeveledDecalCardGeometry,
  createBeveledGlassPanelGeometry,
  createBullnoseCountertopGeometry,
  createChamferedBoxGeometry,
  createCurvedChairArmrestGeometry,
  createCurvedWireGeometry,
  createErgonomicMouseGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createSculptedKeyboardGeometry,
  createSculptedPrinterBodyGeometry,
  createSwivelCasterForkGeometry,
  createSwivelStarBaseGeometry,
  createTailoredBackCushionGeometry,
  createTubularHandleGeometry,
  createWaterfallSeatCushionGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import { addCashBundle } from './buildKit9BackOffice';
import {
  addChaseOctagonEmblem,
  buildBranchVaultViewingTable,
  buildCobaltAtmLobbyKiosk,
  buildNightDropVaultChute,
  buildSafeDepositBoxWall,
  buildTellerCashRecyclerTcr,
  buildVaultBullionCashCart,
} from './buildKit10BankVaultAndTech';
import { buildWalkInSafeDepositVaultRoom } from './buildKit10WalkInVault';
import { buildBankAlarmSystemSuite } from './buildKit10AlarmSystem';

/**
 * #110 — Modern Chase Teller Pod Station & Bandit Glass Counter (1.64 x 1.72 x 0.84m)
 */
function buildChaseTellerPodStation(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit10_110_Chase_TellerPod';

  const W = 1.64;
  const counterH = 1.04;
  const D = 0.80;

  // 1. Base Counter Millwork: Stainless Plinth, Rift-Oak Fluted Front Apron, Cobalt Illuminated Trim & White Quartz Waterfall
  const base = new THREE.Group();
  base.name = 'TellerPod_Millwork_Base';
  addPart(base, createChamferedBoxGeometry(W - 0.04, 0.08, D - 0.06, 0.004, 2), mats.scuffedStainless, 'Teller_KickPlinth', [0, 0.04, 0]);
  addPart(base, createChamferedBoxGeometry(W, counterH - 0.12, D - 0.14, 0.006, 2), mats.chaseLightOak, 'Teller_LowerOakBody', [0, 0.08 + (counterH - 0.12) * 0.5, 0]);
  // Signature Chase cobalt feature front panel, vertical brushed aluminum trims, fluted oak wing slats & backlit rim
  addPart(base, createChamferedBoxGeometry(W - 0.36, counterH - 0.24, 0.022, 0.004, 2), mats.chaseCobaltBlue, 'Teller_Cobalt_Apron', [0, 0.52, (D - 0.14) * 0.5 + 0.008]);
  for (const sx of [-1, 1]) {
    addPart(base, createChamferedBoxGeometry(0.016, counterH - 0.22, 0.026, 0.003, 1), mats.brushedAluminum, `Teller_ApronTrim_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.175), 0.52, (D - 0.14) * 0.5 + 0.010]);
    for (let sl = 0; sl < 3; sl++) {
      addPart(base, createChamferedBoxGeometry(0.022, counterH - 0.18, 0.016, 0.002, 1), mats.chaseLightOak, `Teller_WingSlat_${sx}_${sl}`, [sx * (W * 0.5 - 0.045 - sl * 0.042), 0.52, (D - 0.14) * 0.5 + 0.008]);
    }
  }
  addPart(base, createChamferedBoxGeometry(W - 0.38, 0.016, 0.012, 0.002, 1), options.switchesActive ? mats.chaseCobaltGlow : mats.ledDimIdle, 'Teller_Cobalt_GlowStrip', [0, 0.94, (D - 0.14) * 0.5 + 0.005], [0, 0, 0], false, false);
  addChaseOctagonEmblem(base, mats.clinicalWhiteEnamel, 'Teller_FrontOctagon_Logo', [0, 0.56, (D - 0.14) * 0.5 + 0.026], 0.13, 0.014);

  // Sleek white quartz waterfall countertop
  addPart(base, createBullnoseCountertopGeometry(W + 0.04, 0.044, D, 0.016), mats.chaseWhiteQuartz, 'Teller_WhiteQuartz_Top', [0, counterH - 0.022, 0]);
  // Recessed stainless customer pass-through deal tray flush in center of quartz deck
  addPart(base, createChamferedBoxGeometry(0.42, 0.014, 0.22, 0.003, 2), mats.scuffedStainless, 'Teller_DealTray_Collar', [0, counterH + 0.003, 0.06]);
  addPart(base, createChamferedBoxGeometry(0.36, 0.006, 0.16, 0.002, 1), mats.polymerBlack, 'Teller_DealTray_Well', [0, counterH + 0.009, 0.06]);
  root.add(base);

  // 2. Ballistic Glass Teller Barrier Screen & Aluminum Stanchion Mullions (y = counterH..1.72)
  const glassBarrier = new THREE.Group();
  glassBarrier.name = 'Teller_BanditGlass_Screen';
  for (const sx of [-1, 1]) {
    addPart(glassBarrier, createChamferedBoxGeometry(0.044, 0.66, 0.048, 0.005, 2), mats.brushedAluminum, `Glass_Mullion_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.08), counterH + 0.33, 0.06]);
    for (const cy of [counterH + 0.14, counterH + 0.52]) {
      addPart(glassBarrier, createChamferedBoxGeometry(0.056, 0.036, 0.032, 0.003, 1), mats.chromeHardware, `Glass_Clamp_${sx}_${Math.round(cy * 100)}`, [sx * (W * 0.5 - 0.105), cy, 0.06]);
    }
  }
  addPart(glassBarrier, createChamferedBoxGeometry(W - 0.12, 0.032, 0.044, 0.004, 2), mats.brushedAluminum, 'Glass_TopHeaderRail', [0, counterH + 0.665, 0.06]);
  // Illuminated TELLER 02 · OPEN station nameplate centered on top rail
  addPart(glassBarrier, createChamferedBoxGeometry(0.38, 0.095, 0.024, 0.004, 2), mats.darkAnodizedMetal, 'Teller_Sign_Housing', [0, counterH + 0.725, 0.06]);
  addPart(glassBarrier, createBeveledDecalCardGeometry(0.35, 0.076, 0.003, 0.001), options.switchesActive ? mats.bankTellerNumberSignMat : mats.chaseCobaltBlue, 'Teller_Station_Sign', [0, counterH + 0.725, 0.074]);
  addPart(glassBarrier, createBeveledGlassPanelGeometry(W - 0.20, 0.58, 0.018, 0.003), mats.temperedGlass, 'Teller_BallisticGlass_Pane', [0, counterH + 0.37, 0.06], [0, 0, 0], false, false);
  // Stainless acoustic speak-thru port at mouth height
  const speakOuter = createHollowLathedCylinder(0.056, 0.038, 0.024, 0.003, 22);
  speakOuter.rotateX(Math.PI * 0.5);
  addPart(glassBarrier, speakOuter, mats.scuffedStainless, 'Teller_SpeakThru_Ring', [0, counterH + 0.36, 0.048]);
  root.add(glassBarrier);

  // 3. Sliding Behind-Counter Teller Cash Till Drawer (`Teller_CashDrawer_Hinge`, slides -Z toward teller / visible from side!)
  const drawer = new THREE.Group();
  drawer.name = 'Teller_CashDrawer_Hinge';
  drawer.position.set(0.28, counterH - 0.13, -0.14);
  const dW = 0.48;
  const dD = 0.36;
  addPart(drawer, createChamferedBoxGeometry(dW, 0.095, 0.024, 0.004, 2), mats.officeSlateSteel, 'CashDrawer_BackFrontFace', [0, 0, -dD * 0.5 + 0.012]);
  addPart(drawer, createTubularHandleGeometry(0.18, 0.020, 0.005), mats.chromeHardware, 'CashDrawer_Pull', [0, 0.015, -dD * 0.5 + 0.002], [0, Math.PI, 0]);
  addPart(drawer, createChamferedBoxGeometry(dW - 0.02, 0.014, dD, 0.002, 1), mats.darkAnodizedMetal, 'CashDrawer_Bottom', [0, -0.042, 0]);
  for (const sx of [-1, 1]) {
    addPart(drawer, createChamferedBoxGeometry(0.014, 0.085, dD, 0.002, 1), mats.darkAnodizedMetal, `CashDrawer_Side_${sx}`, [sx * (dW * 0.5 - 0.015), -0.004, 0]);
  }
  for (const dx of [-0.065, 0.065]) {
    addPart(drawer, createChamferedBoxGeometry(0.008, 0.055, dD - 0.04, 0.001, 1), mats.polymerBlack, `CashDrawer_Divider_${dx}`, [dx, -0.012, 0]);
  }
  addPart(drawer, createChamferedBoxGeometry(dW - 0.04, 0.075, 0.014, 0.002, 1), mats.darkAnodizedMetal, 'CashDrawer_FrontStop', [0, -0.004, dD * 0.5 - 0.01]);
  // 3 cash note compartments loaded with strapped $100 stacks
  for (let b = 0; b < 3; b++) {
    addCashBundle(drawer, mats, `Teller_TillCash_${b + 1}`, [-0.13 + b * 0.13, -0.022, 0], [0, Math.PI * 0.5, 0]);
  }
  root.add(drawer);

  hingedSet.add(drawer);
  hingedParts.push({
    group: drawer,
    axis: 'z',
    closedRad: 0,
    openRad: 0,
    closedPos: drawer.position.clone(),
    openSlideOffset: new THREE.Vector3(0, 0, -0.26),
  });
  if (options.doorOpen) {
    drawer.position.z -= 0.26;
  }

  // 4. Behind-Counter Teller POS Terminal, Customer EMV Tap Pad, Receipt Printer & Silent Under-Counter Panic Bar
  const tech = new THREE.Group();
  tech.name = 'Teller_POS_And_PanicBar';
  if (options.showReferenceContext) {
    // Teller POS Monitor seated on back side of quartz deck facing teller (-Z) with VESA bracket
    addPart(tech, createChamferedBoxGeometry(0.14, 0.014, 0.14, 0.003, 1), mats.darkAnodizedMetal, 'Teller_POS_StandBase', [-0.32, counterH + 0.007, -0.16]);
    addPart(tech, createLathedBeveledCylinder(0.014, 0.16, 0.002, 14), mats.brushedAluminum, 'Teller_POS_Neck', [-0.32, counterH + 0.012, -0.16]);
    addPart(tech, createChamferedBoxGeometry(0.068, 0.068, 0.026, 0.003, 1), mats.darkAnodizedMetal, 'Teller_POS_VesaBracket', [-0.32, counterH + 0.18, -0.146], [0.12, Math.PI, 0]);
    addPart(tech, createChamferedBoxGeometry(0.38, 0.24, 0.018, 0.004, 2), mats.polymerBlack, 'Teller_POS_Monitor', [-0.32, counterH + 0.20, -0.14], [0.12, Math.PI, 0]);
    addPart(tech, createBeveledDecalCardGeometry(0.35, 0.215, 0.002, 0.001), options.switchesActive ? mats.bankTellerPosScreenMat : mats.consolePianoBlack, 'Teller_POS_Screen', [-0.32, counterH + 0.20, -0.151], [0.12, Math.PI, 0]);
    addPart(tech, createLathedBeveledCylinder(0.0035, 0.004, 0.001, 8), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'Teller_POS_PowerLED', [-0.47, counterH + 0.088, -0.136], [Math.PI * 0.5, 0, 0]);
    // Teller-side sculpted keyboard, ergonomic mouse & sloped thermal receipt printer
    addPart(tech, createSculptedKeyboardGeometry(0.32, 0.018, 0.11), mats.polymerBlack, 'Teller_Keyboard', [-0.32, counterH, -0.29], [0, Math.PI, 0]);
    addPart(tech, createErgonomicMouseGeometry(0.056, 0.030, 0.098), mats.polymerBlack, 'Teller_Mouse', [-0.08, counterH, -0.29], [0, Math.PI, 0]);
    addPart(tech, createSculptedPrinterBodyGeometry(0.125, 0.095, 0.14), mats.darkAnodizedMetal, 'Teller_ReceiptPrinter', [0.36, counterH, -0.18], [0, Math.PI, 0]);
    addPart(tech, createLathedBeveledCylinder(0.004, 0.004, 0.001, 10), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'Teller_PrinterLED', [0.40, counterH + 0.048, -0.248], [Math.PI * 0.5, 0, 0]);
    addPart(tech, createChamferedBoxGeometry(0.072, 0.004, 0.04, 0.001, 1), mats.officePaperWhite, 'Teller_ReceiptSlip', [0.36, counterH + 0.076, -0.228], [0.38, 0, 0]);
    // Customer-side angled EMV tap/chip terminal & tethered pen on white quartz apron
    addPart(tech, createAngledWedgeHousingGeometry(0.11, 0.045, 0.16, 0.025, 0.004), mats.darkAnodizedMetal, 'Teller_Customer_PinPad', [0.38, counterH + 0.022, 0.24]);
    addPart(tech, createBeveledDecalCardGeometry(0.082, 0.095, 0.004, 0.001), options.switchesActive ? mats.bankAtmPinPadMat : mats.polymerBlack, 'Teller_Customer_PinKeys', [0.38, counterH + 0.026, 0.254], [-1.25, 0, 0]);
    addPart(tech, createLathedBeveledCylinder(0.015, 0.012, 0.002, 14), mats.chromeHardware, 'Teller_Customer_PenBase', [-0.36, counterH, 0.24]);
    addPart(tech, createLathedBeveledCylinder(0.004, 0.13, 0.001, 10), mats.chaseCobaltBlue, 'Teller_Customer_Pen', [-0.36, counterH + 0.010, 0.24], [-0.4, 0, 0.12]);
    addPart(tech, createCurvedWireGeometry([[-0.36, counterH + 0.010, 0.24], [-0.40, counterH + 0.004, 0.205], [-0.37, counterH + 0.036, 0.22]], 0.0022, 12, 6), mats.chromeHardware, 'Teller_Customer_PenChain');
    // Cash strap bundle + silent panic button box under counter lip
    addCashBundle(tech, mats, 'DealTray_PassCash', [0.0, counterH + 0.022, 0.06], [0, 0.08, 0]);
  }
  addPart(tech, createChamferedBoxGeometry(0.12, 0.036, 0.052, 0.004, 2), mats.darkAnodizedMetal, 'Silent_PanicBar_Housing', [-0.32, counterH - 0.065, -0.34]);
  addPart(tech, createLathedBeveledCylinder(0.012, 0.014, 0.002, 14), options.switchesActive ? mats.ledRedActive : mats.ledDimIdle, 'Panic_HoldUp_Button', [-0.32, counterH - 0.065, -0.366], [-Math.PI * 0.5, 0, 0]);
  root.add(tech);

  explodableParts.push(
    { object: glassBarrier, restPos: glassBarrier.position.clone(), explodeOffset: new THREE.Vector3(0, 0.22, 0) },
    { object: drawer, restPos: drawer.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.32) },
    { object: tech, restPos: tech.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, -0.12) },
  );

  return root;
}

/**
 * #111 — Class-35 Armored Bank Vault Main Door & Bulkhead Frame (1.72 x 2.24 x 0.48m)
 */
function buildBankVaultMainDoor(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit10_111_Armored_VaultDoor';

  const W = 1.72;
  const H = 2.24;
  const D = 0.46;

  // 1. Massive Anchored Brushed-Stainless Vault Architrave Frame (grounded cleanly at y = 0)
  const frame = new THREE.Group();
  frame.name = 'Vault_Architrave_Frame';
  addPart(frame, createChamferedBoxGeometry(W, 0.048, D + 0.04, 0.005, 2), mats.officeSlateSteel, 'Vault_ThresholdPlate', [0, 0.024, 0]);
  for (let r = 0; r < 5; r++) {
    addPart(frame, createChamferedBoxGeometry(W - 0.54, 0.006, 0.012, 0.001, 1), mats.scuffedStainless, `Vault_SillRib_${r + 1}`, [0, 0.050, -0.12 + r * 0.06]);
  }
  addPart(frame, createHollowBeveledFrameGeometry(W, H - 0.048, D, 0.26, 0.008, 0.006), mats.scuffedStainless, 'Vault_ConcreteJambFrame', [0, 0.048 + (H - 0.048) * 0.5, 0]);
  addPart(frame, createHollowBeveledFrameGeometry(W - 0.34, H - 0.28, D - 0.08, 0.06, 0.005, 0.004), mats.darkAnodizedMetal, 'Vault_StepSealJamb', [0, 0.048 + (H - 0.28) * 0.5, 0]);
  // Perimeter machined hex anchor bolts along left & right front jamb flanges
  for (const fx of [-W * 0.5 + 0.08, W * 0.5 - 0.08]) {
    for (let fb = 0; fb < 4; fb++) {
      const aBolt = buildHexBolt(mats, `Vault_JambBolt_${fx > 0 ? 'R' : 'L'}_${fb}`, 0.014, 0.014);
      aBolt.rotation.x = Math.PI * 0.5;
      aBolt.position.set(fx, 0.34 + fb * 0.52, D * 0.5 - 0.001);
      frame.add(aBolt);
    }
  }
  // Heavy bolt pockets recessed along right jamb
  for (let b = 0; b < 4; b++) {
    addPart(frame, createChamferedBoxGeometry(0.036, 0.056, 0.056, 0.003, 1), mats.polymerBlack, `Vault_BoltSocket_${b + 1}`, [0.555, 0.44 + b * 0.42, 0.06]);
  }
  root.add(frame);

  // 1b. Chase Cobalt Arch Header + Dual-Custody Biometric / Keypad Pod on Right Jamb
  const headerPod = new THREE.Group();
  headerPod.name = 'Vault_DualCustody_Header';
  addPart(headerPod, createChamferedBoxGeometry(W - 0.42, 0.055, 0.018, 0.003, 1), mats.chaseCobaltBlue, 'Vault_HeaderStrip', [0, H - 0.14, D * 0.5 + 0.008]);
  addPart(headerPod, createChamferedBoxGeometry(W - 0.64, 0.016, 0.018, 0.002, 1), options.switchesActive ? mats.chaseCobaltGlow : mats.ledDimIdle, 'Vault_Interior_LightStrip', [0, H - 0.295, -0.06], [0, 0, 0], false, false);
  addPart(headerPod, createLathedBeveledCylinder(0.014, 0.012, 0.002, 16), options.switchesActive ? mats.ledGreenActive : mats.ledRedActive, 'Vault_TimeLock_LED', [0.54, H - 0.14, D * 0.5 + 0.018], [Math.PI * 0.5, 0, 0]);
  // Right-jamb access badge & dual-custody PIN pad
  addPart(headerPod, createChamferedBoxGeometry(0.125, 0.21, 0.024, 0.004, 2), mats.darkAnodizedMetal, 'Vault_Keypad_Plate', [0.71, 1.32, D * 0.5 + 0.01]);
  addPart(headerPod, createBeveledDecalCardGeometry(0.105, 0.185, 0.003, 0.001), options.switchesActive ? mats.bankVaultKeypadMat : mats.polymerBlack, 'Vault_Keypad_Decal', [0.71, 1.32, D * 0.5 + 0.024]);
  root.add(headerPod);

  // 2. Massive 18cm-Thick Hinged Armored Vault Door (`Vault_Main_Door_Hinge`, left crane hinge)
  const doorW = 1.06;
  const doorH = 1.88;
  const doorThick = 0.16;
  const doorHinge = new THREE.Group();
  doorHinge.name = 'Vault_Main_Door_Hinge';
  doorHinge.position.set(-doorW * 0.5, 1.01, D * 0.5 - 0.06);

  // Heavy Crane Hinge Mast & Twin Offset Hinges along X = -0.06
  addPart(doorHinge, createLathedBeveledCylinder(0.042, 1.66, 0.004, 24), mats.scuffedStainless, 'CraneHinge_Mast', [-0.06, -0.83, 0.05]);
  for (const cy of [-0.62, 0.62]) {
    addPart(doorHinge, createChamferedBoxGeometry(0.18, 0.085, 0.075, 0.006, 2), mats.chromeHardware, `CraneHinge_Arm_${cy}`, [0.03, cy, 0.05]);
    const hPin = buildHexBolt(mats, `CraneHinge_Bolt_${cy}`, 0.022, 0.024);
    hPin.position.set(-0.06, cy + 0.044, 0.05);
    doorHinge.add(hPin);
  }

  // Thick Machined Stainless Vault Door Slab
  addPart(doorHinge, createChamferedBoxGeometry(doorW, doorH, doorThick, 0.008, 2), mats.scuffedStainless, 'VaultDoor_ArmoredSlab', [doorW * 0.5, 0, -0.02]);
  // Brushed inner bevel frame + clear ballistic glass boltwork inspection window
  addPart(doorHinge, createHollowBeveledFrameGeometry(doorW - 0.18, doorH - 0.24, 0.028, 0.055, 0.004, 0.003), mats.darkAnodizedMetal, 'VaultDoor_BoltworkFrame', [doorW * 0.5, 0, -doorThick * 0.5 - 0.028]);
  addPart(doorHinge, createBeveledGlassPanelGeometry(doorW - 0.30, doorH - 0.36, 0.012, 0.002), mats.temperedGlass, 'VaultDoor_InspectionGlass', [doorW * 0.5, 0, -doorThick * 0.5 - 0.028], [0, 0, 0], false, false);

  // 8 Heavy Chrome Cylindrical Locking Bolts grouped for retraction animation (4 right + 4 left)
  const rightBolts = new THREE.Group();
  rightBolts.name = 'Vault_Deadbolts_Right';
  const leftBolts = new THREE.Group();
  leftBolts.name = 'Vault_Deadbolts_Left';
  for (let b = 0; b < 4; b++) {
    const by = -0.58 + b * 0.38;
    const rBolt = createLathedBeveledCylinder(0.028, 0.095, 0.004, 20);
    rBolt.rotateZ(-Math.PI * 0.5);
    addPart(rightBolts, rBolt, mats.chromeHardware, `VaultDoor_BoltR_${b + 1}`, [doorW - 0.03, by, -0.02]);
    const lBolt = createLathedBeveledCylinder(0.028, 0.075, 0.004, 20);
    lBolt.rotateZ(Math.PI * 0.5);
    addPart(leftBolts, lBolt, mats.chromeHardware, `VaultDoor_BoltL_${b + 1}`, [0.03, by, -0.02]);
  }
  doorHinge.add(rightBolts);
  doorHinge.add(leftBolts);

  // Exposed brass linkage bar, horizontal crossbars & central geared transmission inside rear glass inspection window
  addPart(doorHinge, createChamferedBoxGeometry(0.048, 1.24, 0.024, 0.003, 1), mats.brassLock, 'VaultDoor_BoltLinkageBar', [doorW * 0.5, 0, -doorThick * 0.5 - 0.012]);
  addPart(doorHinge, createChamferedBoxGeometry(doorW - 0.34, 0.036, 0.020, 0.002, 1), mats.chromeHardware, 'VaultDoor_CrossBar_Top', [doorW * 0.5, 0.38, -doorThick * 0.5 - 0.014]);
  addPart(doorHinge, createChamferedBoxGeometry(doorW - 0.34, 0.036, 0.020, 0.002, 1), mats.chromeHardware, 'VaultDoor_CrossBar_Bot', [doorW * 0.5, -0.38, -doorThick * 0.5 - 0.014]);

  const centerGear = new THREE.Group();
  centerGear.name = 'VaultDoor_CenterGear';
  centerGear.position.set(doorW * 0.5, -0.08, -doorThick * 0.5 - 0.012);
  centerGear.rotation.set(Math.PI * 0.5, 0, 0);
  addPart(centerGear, createLathedBeveledCylinder(0.115, 0.024, 0.004, 24), mats.brassLock, 'CenterGear_WheelBody', [0, -0.012, 0]);
  addPart(centerGear, createLathedBeveledCylinder(0.028, 0.036, 0.003, 16), mats.chromeHardware, 'CenterGear_HubNut', [0, -0.018, 0]);
  for (let t = 0; t < 8; t++) {
    const ta = (t / 8) * Math.PI * 2;
    addPart(
      centerGear,
      createChamferedBoxGeometry(0.018, 0.022, 0.020, 0.002, 1),
      mats.brassLock,
      `CenterGear_Tooth_${t + 1}`,
      [Math.sin(ta) * 0.118, 0, Math.cos(ta) * 0.118],
      [0, ta, 0],
    );
    if (t % 2 === 0) {
      addPart(
        centerGear,
        createChamferedBoxGeometry(0.012, 0.008, 0.095, 0.001, 1),
        mats.chromeHardware,
        `CenterGear_Spoke_${t / 2 + 1}`,
        [Math.sin(ta) * 0.055, -0.012, Math.cos(ta) * 0.055],
        [0, ta, 0],
      );
    }
  }
  doorHinge.add(centerGear);

  // Front Exterior 3-Spoke Capstan Wheel + Dual S&G Combination Dials + Chase Plaque + Time-Lock Escutcheon
  addPart(doorHinge, createBeveledDecalCardGeometry(0.28, 0.105, 0.004, 0.002), mats.bankBrandSignMat, 'VaultDoor_ChasePlaque', [doorW * 0.5, 0.64, doorThick * 0.5 - 0.0185]);
  addPart(doorHinge, createChamferedBoxGeometry(0.11, 0.14, 0.016, 0.003, 2), mats.darkAnodizedMetal, 'VaultDoor_RelockerPlate', [doorW * 0.25, 0.22, doorThick * 0.5 - 0.014]);
  addPart(doorHinge, createLathedBeveledCylinder(0.032, 0.012, 0.002, 20), mats.brassLock, 'VaultDoor_TimeLockGauge', [doorW * 0.25, 0.22, doorThick * 0.5 - 0.008], [Math.PI * 0.5, 0, 0]);
  addPart(doorHinge, createChamferedBoxGeometry(0.004, 0.020, 0.004, 0.001, 1), mats.chromeHardware, 'VaultDoor_TimeLockNeedle', [doorW * 0.25, 0.228, doorThick * 0.5 + 0.006], [0, 0, -0.35]);

  for (const dy of [0.30, 0.14]) {
    const dialPivot = new THREE.Group();
    dialPivot.name = dy > 0.2 ? 'Vault_ComboDial_Pivot_Top' : 'Vault_ComboDial_Pivot_Bot';
    dialPivot.position.set(doorW * 0.62, dy, doorThick * 0.5 - 0.022);
    addPart(dialPivot, createLathedBeveledCylinder(0.046, 0.024, 0.003, 24), mats.chromeHardware, `Vault_ComboDial_${dy}`, [0, 0, 0], [Math.PI * 0.5, 0, 0]);
    addPart(dialPivot, createLathedBeveledCylinder(0.032, 0.016, 0.002, 20), mats.knurledSteelDark, `Vault_DialKnob_${dy}`, [0, 0, 0.024], [Math.PI * 0.5, 0, 0]);
    addPart(dialPivot, createChamferedBoxGeometry(0.004, 0.018, 0.004, 0.001, 1), mats.clinicalWhiteEnamel, `Vault_DialTick_${dy}`, [0, 0.020, 0.042]);
    doorHinge.add(dialPivot);
  }
  // 3-spoke large machined chrome capstan wheel centered on its own spin pivot
  const wheelCenter: [number, number, number] = [doorW * 0.42, -0.18, doorThick * 0.5 - 0.022];
  const wheelPivot = new THREE.Group();
  wheelPivot.name = 'Vault_CapstanWheel_Pivot';
  wheelPivot.position.set(wheelCenter[0], wheelCenter[1], wheelCenter[2]);
  addPart(wheelPivot, createLathedBeveledCylinder(0.048, 0.068, 0.004, 22), mats.chromeHardware, 'Vault_WheelHub', [0, 0, 0], [Math.PI * 0.5, 0, 0]);
  for (let s = 0; s < 3; s++) {
    const sa = (s / 3) * Math.PI * 2;
    const sp = createLathedBeveledCylinder(0.012, 0.21, 0.003, 16);
    sp.rotateZ(-sa);
    addPart(wheelPivot, sp, mats.chromeHardware, `Vault_WheelSpoke_${s + 1}`, [0, 0, 0.056]);
    addPart(wheelPivot, createLathedBeveledCylinder(0.020, 0.036, 0.003, 16), mats.knurledChrome, `Vault_WheelKnob_${s + 1}`, [Math.sin(sa) * 0.21, Math.cos(sa) * 0.21, 0.056], [0, 0, -sa]);
  }
  doorHinge.add(wheelPivot);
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

  explodableParts.push(
    { object: headerPod, restPos: headerPod.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.16) },
    { object: doorHinge, restPos: doorHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.34) },
  );

  return root;
}

/**
 * #115 — Branch Lobby Check-Writing & Deposit Island (1.28 x 1.08 x 0.62m)
 */
function buildCheckWritingIsland(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit10_115_CheckWriting_Island';

  const W = 1.28;
  const tableH = 1.02;
  const D = 0.62;

  // 1. Sleek Architectural Pedestal Base + Concealed Stainless Shred Bin + Under-Counter Cobalt Reveal
  const base = new THREE.Group();
  base.name = 'Island_Pedestal_Base';
  addPart(base, createChamferedBoxGeometry(W - 0.16, 0.038, D - 0.12, 0.005, 2), mats.darkAnodizedMetal, 'Island_BasePlinth', [0, 0.019, 0]);
  addPart(base, createChamferedBoxGeometry(W - 0.28, tableH - 0.08, D - 0.24, 0.006, 2), mats.chaseLightOak, 'Island_PedestalBody', [0, 0.038 + (tableH - 0.08) * 0.5, 0]);
  addPart(base, createChamferedBoxGeometry(W - 0.26, 0.016, D - 0.22, 0.002, 1), options.switchesActive ? mats.chaseCobaltGlow : mats.ledDimIdle, 'Island_Cobalt_Reveal', [0, tableH - 0.052, 0], [0, 0, 0], false, false);
  addPart(base, createChamferedBoxGeometry(0.185, 0.068, 0.018, 0.003, 1), mats.brushedAluminum, 'Island_WasteSlot_Collar', [0, 0.72, (D - 0.24) * 0.5 + 0.007]);
  addPart(base, createChamferedBoxGeometry(0.155, 0.044, 0.018, 0.002, 1), mats.polymerBlack, 'Island_DropWaste_Slot', [0, 0.72, (D - 0.24) * 0.5 + 0.012]);
  root.add(base);

  // 2. Bullnose White Quartz Countertop Deck
  const countertop = new THREE.Group();
  countertop.name = 'Island_Quartz_Countertop';
  addPart(countertop, createBullnoseCountertopGeometry(W, 0.042, D, 0.018), mats.chaseWhiteQuartz, 'Island_QuartzDeck', [0, tableH - 0.021, 0]);
  root.add(countertop);

  // 3. Center Frosted Blue Glass Divider & Brochure/Deposit Slip Rack
  const topOrganizer = new THREE.Group();
  topOrganizer.name = 'Island_Forms_And_Pens';
  addPart(topOrganizer, createChamferedBoxGeometry(W - 0.14, 0.028, 0.046, 0.004, 2), mats.chaseCobaltBlue, 'Divider_BaseRail', [0, tableH + 0.014, 0]);
  addPart(topOrganizer, createBeveledGlassPanelGeometry(W - 0.18, 0.16, 0.012, 0.002), mats.temperedGlass, 'Divider_BlueGlassFin', [0, tableH + 0.105, 0], [0, 0, 0], false, false);

  if (options.showReferenceContext) {
    // 2 Dual-Pocket Acrylic Deposit Slip Holders + Tiered Dividers + 4 Curved-Chain Counter Pens
    for (const sx of [-0.28, 0.28]) {
      addPart(topOrganizer, createAngledWedgeHousingGeometry(0.24, 0.085, 0.11, 0.04, 0.003), mats.darkAnodizedMetal, `SlipRack_Holder_${sx}`, [sx, tableH + 0.042, 0.08]);
      addPart(topOrganizer, createChamferedBoxGeometry(0.22, 0.036, 0.008, 0.002, 1), mats.brushedAluminum, `SlipRack_FrontRail_${sx}`, [sx, tableH + 0.018, 0.132]);
      addPart(topOrganizer, createChamferedBoxGeometry(0.18, 0.018, 0.085, 0.002, 1), mats.officePaperWhite, `DepositSlips_${sx}`, [sx, tableH + 0.052, 0.09], [0.22, 0, 0]);
      addPart(topOrganizer, createChamferedBoxGeometry(0.17, 0.003, 0.014, 0.001, 1), mats.chaseCobaltBlue, `SlipHeader_${sx}`, [sx, tableH + 0.068, 0.065], [0.22, 0, 0]);
    }
    for (const px of [-0.46, -0.14, 0.14, 0.46]) {
      addPart(topOrganizer, createLathedBeveledCylinder(0.015, 0.016, 0.002, 14), mats.chromeHardware, `PenWell_${px}`, [px, tableH, 0.19]);
      addPart(topOrganizer, createLathedBeveledCylinder(0.004, 0.14, 0.001, 10), mats.chaseCobaltBlue, `BankPen_${px}`, [px, tableH + 0.012, 0.19], [-0.42, 0, 0.15]);
      addPart(topOrganizer, createCurvedWireGeometry([[px, tableH + 0.010, 0.19], [px + 0.022, tableH + 0.004, 0.155], [px - 0.01, tableH + 0.038, 0.17]], 0.0022, 12, 6), mats.chromeHardware, `PenChain_${px}`);
    }
  }
  root.add(topOrganizer);

  explodableParts.push(
    { object: countertop, restPos: countertop.position.clone(), explodeOffset: new THREE.Vector3(0, 0.10, 0) },
    { object: topOrganizer, restPos: topOrganizer.position.clone(), explodeOffset: new THREE.Vector3(0, 0.24, 0) },
  );

  return root;
}

/**
 * #116 — Modern Personal Banker Consultation Desk & Chair (1.50 x 0.92 x 1.06m)
 */
function buildPrivateBankerDeskPod(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit10_116_Banker_DeskPod';

  const W = 1.50;
  const deskH = 0.75;
  const D = 0.76;

  // 1. Sleek Slate Steel Frame + Cobalt Privacy Modesty Screen + White Quartz Desk Top
  const desk = new THREE.Group();
  desk.name = 'Banker_Consultation_Desk';
  for (const sx of [-1, 1]) {
    const px = sx * (W * 0.5 - 0.08);
    addPart(desk, createChamferedBoxGeometry(0.042, 0.032, D - 0.08, 0.004, 2), mats.officeSlateSteel, `Desk_Runner_${sx}`, [px, 0.024, 0]);
    for (const sz of [-1, 1]) {
      addPart(desk, createLathedBeveledCylinder(0.016, 0.010, 0.002, 12), mats.rubberGasket, `Desk_Glide_${sx}_${sz}`, [px, 0, sz * (D * 0.36)]);
    }
    addPart(desk, createChamferedBoxGeometry(0.042, deskH - 0.06, 0.046, 0.004, 2), mats.officeSlateSteel, `Desk_Post_${sx}`, [px, deskH * 0.5, -0.18]);
    addPart(desk, createChamferedBoxGeometry(0.042, deskH - 0.06, 0.046, 0.004, 2), mats.officeSlateSteel, `Desk_FrontPost_${sx}`, [px, deskH * 0.5, 0.18]);
  }
  addPart(desk, createChamferedBoxGeometry(W - 0.18, 0.36, 0.022, 0.004, 1), mats.chaseCobaltBlue, 'Banker_Cobalt_ModestyPanel', [0, 0.52, -0.18]);
  addPart(desk, createBullnoseCountertopGeometry(W, 0.036, D, 0.016), mats.chaseWhiteQuartz, 'Banker_QuartzTop', [0, deskH - 0.018, 0]);
  // Right under-desk lockable oak pedestal with recessed cabinet & articulated drawer fronts
  addPart(desk, createChamferedBoxGeometry(0.396, 0.52, 0.50, 0.005, 2), mats.chaseLightOak, 'Banker_SidePedestal', [0.44, 0.44, -0.028]);
  addPart(desk, createChamferedBoxGeometry(0.386, 0.18, 0.022, 0.003, 2), mats.chaseLightOak, 'Pedestal_DrawerTop', [0.44, 0.60, 0.232]);
  addPart(desk, createChamferedBoxGeometry(0.386, 0.29, 0.022, 0.003, 2), mats.chaseLightOak, 'Pedestal_DrawerBot', [0.44, 0.35, 0.232]);
  for (const py of [0.60, 0.36]) {
    addPart(desk, createTubularHandleGeometry(0.11, 0.018, 0.0045), mats.chromeHardware, `Pedestal_Pull_${Math.round(py * 100)}`, [0.44, py, 0.241]);
  }
  const pLock = buildCamLockAssembly(mats, 'Banker_PedestalLock', 0.009, 0.014);
  pLock.position.set(0.58, 0.65, 0.242);
  desk.add(pLock);
  root.add(desk);

  // 2. Consultation Tech Console
  const tech = new THREE.Group();
  tech.name = 'Banker_Tech_Console';
  if (options.showReferenceContext) {
    // Charcoal desk pad, sculpted keyboard, ergonomic mouse, cable grommet, Swiveling Banker Monitor, Chase Folder & Signature Pad
    addPart(tech, createChamferedBoxGeometry(0.64, 0.004, 0.34, 0.002, 1), mats.velvetCharcoal, 'Banker_DeskMat', [-0.24, deskH + 0.002, 0.12]);
    addPart(tech, createSculptedKeyboardGeometry(0.32, 0.017, 0.11), mats.polymerBlack, 'Banker_Keyboard', [-0.28, deskH + 0.004, 0.12]);
    addPart(tech, createErgonomicMouseGeometry(0.056, 0.030, 0.098), mats.polymerBlack, 'Banker_Mouse', [-0.04, deskH + 0.004, 0.13]);
    addPart(tech, createLathedBeveledCylinder(0.024, 0.006, 0.002, 16), mats.brushedAluminum, 'Banker_CableGrommet', [0.16, deskH + 0.002, -0.22]);
    addPart(tech, createChamferedBoxGeometry(0.16, 0.014, 0.16, 0.003, 1), mats.brushedAluminum, 'Banker_MonBase', [-0.26, deskH + 0.007, -0.14]);
    addPart(tech, createLathedBeveledCylinder(0.016, 0.18, 0.002, 16), mats.brushedAluminum, 'Banker_MonPole', [-0.26, deskH + 0.012, -0.14]);
    addPart(tech, createChamferedBoxGeometry(0.072, 0.072, 0.024, 0.003, 1), mats.darkAnodizedMetal, 'Banker_MonVesa', [-0.26, deskH + 0.22, -0.132], [0, 0.22, 0]);
    addPart(tech, createChamferedBoxGeometry(0.48, 0.30, 0.02, 0.004, 2), mats.polymerBlack, 'Banker_Monitor', [-0.26, deskH + 0.24, -0.12], [0, 0.22, 0]);
    addPart(tech, createBeveledDecalCardGeometry(0.45, 0.275, 0.002, 0.001), options.switchesActive ? mats.bankTellerPosScreenMat : mats.consolePianoBlack, 'Banker_MonitorScreen', [-0.26, deskH + 0.24, -0.109], [0, 0.22, 0]);
    addPart(tech, createChamferedBoxGeometry(0.24, 0.014, 0.31, 0.003, 1), mats.chaseCobaltBlue, 'Banker_ClientFolder', [0.20, deskH + 0.007, 0.12], [0, -0.18, 0]);
    addPart(tech, createAngledWedgeHousingGeometry(0.13, 0.028, 0.15, 0.02, 0.003), mats.polymerBlack, 'Banker_SigPad', [0.46, deskH + 0.014, 0.16]);
    addPart(tech, createLathedBeveledCylinder(0.004, 0.11, 0.001, 10), mats.chromeHardware, 'Banker_SigStylus', [0.55, deskH + 0.006, 0.16], [Math.PI * 0.5, 0, 0.2]);
    addPart(tech, createCurvedWireGeometry([[0.52, deskH + 0.016, 0.16], [0.565, deskH + 0.004, 0.12], [0.55, deskH + 0.008, 0.16]], 0.0020, 12, 6), mats.polymerBlack, 'Banker_SigCord');
    addPart(tech, createAngledWedgeHousingGeometry(0.14, 0.14, 0.08, 0.04, 0.003), mats.darkAnodizedMetal, 'Banker_BrochureRack', [0.50, deskH + 0.07, -0.16]);
    addPart(tech, createChamferedBoxGeometry(0.10, 0.16, 0.012, 0.002, 1), mats.officePaperWhite, 'Banker_BrochurePack', [0.50, deskH + 0.11, -0.15], [-0.18, 0, 0]);
  }
  root.add(tech);

  // 3. Upholstered Client Consultation Chair seated cleanly at y = 0 in front-left
  const chair = new THREE.Group();
  chair.name = 'Banker_Guest_SwivelChair';
  if (options.showReferenceContext) {
    chair.position.set(0.06, 0, 0.62);
    chair.rotation.y = Math.PI + 0.18;
    // 5 rolling casters with dark fork hoods + chrome stems + polished chrome star base + pneumatic cylinder
    const casterWheelGeo = createLathedBeveledCylinder(0.022, 0.024, 0.002, 14);
    casterWheelGeo.translate(0, -0.012, 0);
    casterWheelGeo.rotateZ(Math.PI * 0.5);
    const chairForkGeo = createSwivelCasterForkGeometry(0.024, 0.027, 0.022, 0.026);
    for (let i = 0; i < 5; i++) {
      const ca = (i / 5) * Math.PI * 2;
      const cx = Math.sin(ca) * 0.25;
      const cz = Math.cos(ca) * 0.25;
      addPart(chair, casterWheelGeo, mats.rubberGasket, `Chair_Caster_${i + 1}`, [cx, 0.022, cz], [0, ca, 0]);
      addPart(chair, chairForkGeo, mats.darkAnodizedMetal, `Chair_CasterFork_${i + 1}`, [cx, 0.022, cz], [0, ca, 0]);
      addPart(chair, createLathedBeveledCylinder(0.0055, 0.016, 0.001, 10), mats.chromeHardware, `Chair_CasterStem_${i + 1}`, [cx, 0.038, cz]);
    }
    addPart(chair, createSwivelStarBaseGeometry(0.26, 0.036), mats.chromeHardware, 'Chair_Base', [0, 0.036, 0]);
    addPart(chair, createLathedBeveledCylinder(0.022, 0.34, 0.002, 18), mats.chromeHardware, 'Chair_Piston', [0, 0.055, 0]);
    addPart(chair, createChamferedBoxGeometry(0.18, 0.038, 0.22, 0.004, 1), mats.darkAnodizedMetal, 'Chair_TiltMech', [0, 0.39, -0.02]);
    // Structural steel L-spine connecting seat mech directly into backrest
    addPart(chair, createChamferedBoxGeometry(0.068, 0.028, 0.24, 0.004, 1), mats.chromeHardware, 'Chair_SpineHoriz', [0, 0.395, -0.14]);
    addPart(chair, createChamferedBoxGeometry(0.068, 0.32, 0.024, 0.004, 1), mats.chromeHardware, 'Chair_SpineVert', [0, 0.54, -0.24], [-0.14, 0, 0]);
    addPart(chair, createWaterfallSeatCushionGeometry(0.48, 0.08, 0.46), mats.chaseCobaltBlue, 'Chair_Seat', [0, 0.42, 0]);
    addPart(chair, createTailoredBackCushionGeometry(0.46, 0.38, 0.08), mats.chaseCobaltBlue, 'Chair_Back', [0, 0.48, -0.205], [-0.14, 0, 0]);
    for (const sx of [-1, 1]) {
      addPart(
        chair,
        createCurvedWireGeometry(
          [
            [sx * 0.16, 0.405, 0.02],
            [sx * 0.255, 0.405, 0.02],
            [sx * 0.255, 0.49, 0.02],
            [sx * 0.255, 0.612, 0.02],
          ],
          0.013,
          14,
          10,
        ),
        mats.chromeHardware,
        `Chair_ArmFrame_${sx}`,
      );
      addPart(chair, createCurvedChairArmrestGeometry(0.245, 0.058, 0.024), mats.polymerBlack, `Chair_ArmPad_${sx}`, [sx * 0.255, 0.620, 0.02]);
    }
  }
  root.add(chair);

  explodableParts.push(
    { object: tech, restPos: tech.position.clone(), explodeOffset: new THREE.Vector3(0, 0.16, 0) },
    { object: chair, restPos: chair.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.28) },
  );

  return root;
}

/**
 * #118 — Illuminated Blue Brand Feature Wall & Digital Queue Monitor (1.84 x 2.18 x 0.22m)
 */
function buildChaseBrandFeatureWall(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit10_118_Chase_BrandFeatureWall';

  const W = 1.84;
  const H = 2.18;
  const D = 0.18;

  // 1. Structural Baseboard & Fluted Light Oak Acoustic Slat Backing grounded at y = 0
  const wall = new THREE.Group();
  wall.name = 'FeatureWall_Monument_Panel';
  addPart(wall, createChamferedBoxGeometry(W, 0.10, D + 0.02, 0.004, 2), mats.officeSlateSteel, 'Wall_SteelBaseboard', [0, 0.05, 0]);
  addPart(wall, createChamferedBoxGeometry(W, H - 0.10, D - 0.04, 0.005, 2), mats.darkAnodizedMetal, 'Wall_BackingCore', [0, 0.10 + (H - 0.10) * 0.5, -0.02]);

  for (let s = 0; s < 7; s++) {
    const sx = -0.84 + s * 0.072;
    addPart(wall, createChamferedBoxGeometry(0.042, H - 0.18, 0.044, 0.003, 1), mats.chaseLightOak, `Oak_AcousticSlat_${s + 1}`, [sx, 0.12 + (H - 0.18) * 0.5, 0.055]);
  }
  addPart(wall, createChamferedBoxGeometry(0.018, H - 0.12, 0.068, 0.002, 1), mats.brushedAluminum, 'Wall_AlumDivider_C', [-0.33, 0.10 + (H - 0.12) * 0.5, 0.06]);
  addPart(wall, createChamferedBoxGeometry(0.018, H - 0.12, 0.068, 0.002, 1), mats.brushedAluminum, 'Wall_AlumEdge_R', [W * 0.5 - 0.01, 0.10 + (H - 0.12) * 0.5, 0.06]);
  root.add(wall);

  // 2. Signature Illuminated Chase Cobalt Monument Panel + Single Hero 3D Octagon Emblem + Clean Wordmark
  const emblemPanel = new THREE.Group();
  emblemPanel.name = 'Chase_Emblem_Plaque';
  addPart(emblemPanel, createChamferedBoxGeometry(1.18, H - 0.14, 0.055, 0.006, 2), mats.chaseCobaltBlue, 'Cobalt_Brand_Monument', [0.28, 0.11 + (H - 0.14) * 0.5, 0.055]);
  addPart(emblemPanel, createChamferedBoxGeometry(1.22, H - 0.10, 0.016, 0.003, 1), options.switchesActive ? mats.chaseCobaltGlow : mats.ledDimIdle, 'Cobalt_BacklightHalo', [0.28, 0.11 + (H - 0.14) * 0.5, 0.024], [0, 0, 0], false, false);
  addChaseOctagonEmblem(emblemPanel, mats.clinicalWhiteEnamel, 'Brand_3D_Octagon', [0.28, 1.84, 0.095], 0.145, 0.022);
  addPart(emblemPanel, createBeveledDecalCardGeometry(0.92, 0.29, 0.006, 0.002), options.switchesActive ? mats.bankBrandTextOnlyMat : mats.chaseCobaltBlue, 'Brand_Header_Sign', [0.28, 1.44, 0.084]);
  root.add(emblemPanel);

  // 3. Mounted 49" Queue Status & Mortgage Rate Digital Screen
  const display = new THREE.Group();
  display.name = 'Queue_Digital_Display';
  display.position.set(0.28, 0.86, 0.098);
  addPart(display, createChamferedBoxGeometry(0.98, 0.62, 0.034, 0.005, 2), mats.polymerBlack, 'QueueDisplay_Chassis');
  addPart(display, createBeveledDecalCardGeometry(0.92, 0.575, 0.003, 0.001), options.switchesActive ? mats.bankQueueScreenMat : mats.consolePianoBlack, 'QueueDisplay_Screen', [0, 0, 0.019]);
  root.add(display);

  explodableParts.push(
    { object: emblemPanel, restPos: emblemPanel.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.12) },
    { object: display, restPos: display.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.28) },
  );

  return root;
}

/**
 * #119 — Retractable Cobalt Queue Stanchions & Wait Sign (1.74 x 1.04 x 0.56m)
 */
function buildRetractableQueueStanchions(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit10_119_Queue_Stanchions';

  const postCoords: Array<[number, number]> = [
    [-0.78, 0.22],
    [0.0, 0.22],
    [0.78, 0.22],
    [0.78, -0.26],
  ];

  // 1. 4 Brushed-Stainless Weighted Queue Posts grounded at y = 0
  const posts = new THREE.Group();
  posts.name = 'Stanchion_Posts';
  postCoords.forEach(([px, pz], i) => {
    addPart(posts, createLathedBeveledCylinder(0.155, 0.022, 0.004, 24), mats.rubberGasket, `Stanchion_RubberRing_${i + 1}`, [px, 0, pz]);
    addPart(posts, createLathedBeveledCylinder(0.145, 0.024, 0.006, 24), mats.scuffedStainless, `Stanchion_WeightedBase_${i + 1}`, [px, 0.010, pz]);
    addPart(posts, createLathedBeveledCylinder(0.082, 0.032, 0.008, 22), mats.chromeHardware, `Stanchion_DomeBell_${i + 1}`, [px, 0.026, pz]);
    addPart(posts, createLathedBeveledCylinder(0.030, 0.88, 0.003, 20), mats.brushedAluminum, `Stanchion_Pole_${i + 1}`, [px, 0.036, pz]);
    addPart(posts, createLathedBeveledCylinder(0.038, 0.095, 0.004, 20), mats.darkAnodizedMetal, `Stanchion_ReelCollar_${i + 1}`, [px, 0.83, pz]);
    addPart(posts, createLathedBeveledCylinder(0.038, 0.014, 0.002, 20), mats.chaseCobaltBlue, `Stanchion_CobaltRing_${i + 1}`, [px, 0.905, pz]);
    addPart(posts, createLathedBeveledCylinder(0.032, 0.020, 0.006, 20), mats.chromeHardware, `Stanchion_CrownCap_${i + 1}`, [px, 0.922, pz]);
  });
  root.add(posts);

  // 2. Taut Retractable Cobalt-Blue Queue Webbing Belts anchored on individual reel pivots
  const belts = new THREE.Group();
  belts.name = 'Retractable_Cobalt_Belts';

  const beltReel1 = new THREE.Group();
  beltReel1.name = 'QueueBelt_ReelAnchor_1';
  beltReel1.position.set(-0.78, 0.875, 0.22);
  addPart(beltReel1, createChamferedBoxGeometry(0.74, 0.048, 0.006, 0.001, 1), mats.chaseCobaltBlue, 'QueueBelt_Span_1', [0.39, 0, 0]);
  addPart(beltReel1, createChamferedBoxGeometry(0.022, 0.056, 0.016, 0.002, 1), mats.chromeHardware, 'Belt_Clip_X_1A', [0.05, 0, 0]);
  addPart(beltReel1, createChamferedBoxGeometry(0.022, 0.056, 0.016, 0.002, 1), mats.chromeHardware, 'Belt_Clip_X_1B', [0.73, 0, 0]);
  belts.add(beltReel1);

  const beltReel2 = new THREE.Group();
  beltReel2.name = 'QueueBelt_ReelAnchor_2';
  beltReel2.position.set(0.0, 0.875, 0.22);
  addPart(beltReel2, createChamferedBoxGeometry(0.74, 0.048, 0.006, 0.001, 1), mats.chaseCobaltBlue, 'QueueBelt_Span_2', [0.39, 0, 0]);
  addPart(beltReel2, createChamferedBoxGeometry(0.022, 0.056, 0.016, 0.002, 1), mats.chromeHardware, 'Belt_Clip_X_2A', [0.05, 0, 0]);
  addPart(beltReel2, createChamferedBoxGeometry(0.022, 0.056, 0.016, 0.002, 1), mats.chromeHardware, 'Belt_Clip_X_2B', [0.73, 0, 0]);
  belts.add(beltReel2);

  const beltReel3 = new THREE.Group();
  beltReel3.name = 'QueueBelt_ReelAnchor_3';
  beltReel3.position.set(0.78, 0.875, 0.22);
  addPart(beltReel3, createChamferedBoxGeometry(0.006, 0.048, 0.44, 0.001, 1), mats.chaseCobaltBlue, 'QueueBelt_Span_3', [0, 0, -0.24]);
  addPart(beltReel3, createChamferedBoxGeometry(0.016, 0.056, 0.022, 0.002, 1), mats.chromeHardware, 'Belt_Clip_Z_3A', [0, 0, -0.05]);
  addPart(beltReel3, createChamferedBoxGeometry(0.016, 0.056, 0.022, 0.002, 1), mats.chromeHardware, 'Belt_Clip_Z_3B', [0, 0, -0.43]);
  belts.add(beltReel3);

  root.add(belts);

  // 3. Top Brushed Chrome Lobby Wait Sign Frame on First Post
  const sign = new THREE.Group();
  sign.name = 'Stanchion_Wait_Sign';
  if (options.showReferenceContext) {
    sign.position.set(-0.78, 1.07, 0.22);
    addPart(sign, createLathedBeveledCylinder(0.018, 0.06, 0.002, 14), mats.chromeHardware, 'Sign_MountCollar', [0, -0.15, 0]);
    addPart(sign, createHollowBeveledFrameGeometry(0.25, 0.31, 0.018, 0.018, 0.003, 0.002), mats.chromeHardware, 'Sign_ChromeFrame');
    addPart(sign, createBeveledDecalCardGeometry(0.214, 0.274, 0.004, 0.001), mats.bankWaitSignMat, 'Sign_ChaseWaitCard', [0, 0, 0.004]);
  }
  root.add(sign);

  explodableParts.push(
    { object: belts, restPos: belts.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0) },
    { object: sign, restPos: sign.position.clone(), explodeOffset: new THREE.Vector3(0, 0.20, 0) },
  );

  return root;
}

export function buildKit10Asset(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
): BuiltDetroitAsset {
  const hingedParts: HingedPartSpec[] = [];
  const explodableParts: ExplodablePartSpec[] = [];
  const hingedSet = new Set<THREE.Object3D>();

  let root: THREE.Group;
  switch (assetId) {
    case 'kit10_110_chase_teller_pod_station':
      root = buildChaseTellerPodStation(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit10_111_bank_vault_main_door':
      root = buildBankVaultMainDoor(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit10_112_cobalt_atm_lobby_kiosk':
      root = buildCobaltAtmLobbyKiosk(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit10_113_safe_deposit_box_wall':
      root = buildSafeDepositBoxWall(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit10_114_teller_cash_recycler_tcr':
      root = buildTellerCashRecyclerTcr(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit10_115_check_writing_island':
      root = buildCheckWritingIsland(mats, options, explodableParts);
      break;
    case 'kit10_116_private_banker_desk_pod':
      root = buildPrivateBankerDeskPod(mats, options, explodableParts);
      break;
    case 'kit10_117_vault_bullion_cash_cart':
      root = buildVaultBullionCashCart(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit10_118_chase_brand_feature_wall':
      root = buildChaseBrandFeatureWall(mats, options, explodableParts);
      break;
    case 'kit10_119_retractable_queue_stanchions':
      root = buildRetractableQueueStanchions(mats, options, explodableParts);
      break;
    case 'kit10_120_branch_vault_viewing_table':
      root = buildBranchVaultViewingTable(mats, options, explodableParts);
      break;
    case 'kit10_121_night_drop_vault_chute':
      root = buildNightDropVaultChute(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit10_122_walkin_safe_deposit_vault':
      root = buildWalkInSafeDepositVaultRoom(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit10_123_bank_alarm_system':
    default:
      root = buildBankAlarmSystemSuite(mats, options, hingedParts, explodableParts, hingedSet);
      break;
  }

  return finalizeBuiltDetroitAsset(assetId, root, hingedParts, explodableParts, hingedSet);
}
