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
  createChamferedBoxGeometry,
  createCurvedPillowGeometry,
  createHollowBeveledFrameGeometry,
  createLathedBeveledCylinder,
  createSculptedPrinterBodyGeometry,
  createTaperedLeverHandleGeometry,
  createTubularHandleGeometry,
  createZippedDepositPouchGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import { addCashBundle } from './buildKit9BackOffice';

/**
 * #81 High-Speed Currency Counter & Cash Tray (0.38 x 0.26 x 0.34m)
 */
export function buildBillCounterStation(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_81_Bill_Counter_Station';

  // 1. Bill Counter Chassis (shifted left so spare cash stacks fit cleanly)
  const chassis = new THREE.Group();
  chassis.name = 'Counter_Base_Chassis';
  chassis.position.set(-0.08, 0, 0);
  addPart(chassis, createChamferedBoxGeometry(0.24, 0.14, 0.28, 0.012, 2), mats.officeSlateSteel, 'Counter_LowerBody', [0, 0.072, 0]);
  addPart(chassis, createChamferedBoxGeometry(0.23, 0.09, 0.14, 0.010, 2), mats.polymerBlack, 'Counter_RearHead', [0, 0.165, -0.065]);
  // Sloped front output throat & friction wheels
  addPart(chassis, createChamferedBoxGeometry(0.18, 0.016, 0.13, 0.003, 1), mats.darkAnodizedMetal, 'Counter_OutputTray', [0, 0.065, 0.088], [0.22, 0, 0]);
  for (const rx of [-0.045, 0.045]) {
    const rGeo = createLathedBeveledCylinder(0.022, 0.016, 0.002, 16);
    rGeo.rotateZ(Math.PI * 0.5);
    addPart(chassis, rGeo, mats.rubberGasket, `Counter_Roller_${rx}`, [rx, 0.125, 0.01]);
  }
  root.add(chassis);

  // 2. Top Hopper Side Guides
  const guides = new THREE.Group();
  guides.name = 'Bill_Hopper_Guides';
  guides.position.set(-0.08, 0, 0);
  for (const gx of [-0.088, 0.088]) {
    addPart(guides, createChamferedBoxGeometry(0.010, 0.064, 0.095, 0.002, 1), mats.brushedAluminum, `Hopper_Guide_${gx}`, [gx, 0.225, -0.055], [-0.28, 0, 0]);
  }
  root.add(guides);

  // 3. Glowing Green OLED Currency Readout & Keypad
  const oled = new THREE.Group();
  oled.name = 'Counter_OLED_Screen';
  oled.position.set(-0.08, 0, 0);
  addPart(oled, createChamferedBoxGeometry(0.20, 0.068, 0.016, 0.003, 1), mats.polymerBlack, 'OLED_Bezel', [0, 0.175, 0.02], [-0.55, 0, 0]);
  addPart(
    oled,
    createBeveledDecalCardGeometry(0.135, 0.048, 0.002, 0.001),
    options.switchesActive ? mats.officeBillCounterMat : mats.consolePianoBlack,
    'OLED_Display',
    [-0.024, 0.180, 0.026],
    [-0.55, 0, 0],
  );
  // Tactile Batch/Add/Start buttons
  for (let b = 0; b < 3; b++) {
    addPart(oled, createChamferedBoxGeometry(0.018, 0.010, 0.008, 0.002, 1), b === 2 ? mats.pushButtonGreen : mats.brushedAluminum, `Counter_Btn_${b}`, [0.068, 0.164 + b * 0.013, 0.036 - b * 0.008]);
  }
  root.add(oled);

  // 4 & 5. Fed Bills Inside Counter + Spare Lootable Cash Stacks
  if (options.showReferenceContext) {
    const fedStack = new THREE.Group();
    fedStack.name = 'Counted_Cash_Stack';
    addCashBundle(fedStack, mats, 'Hopper_Feed_Cash', [-0.08, 0.215, -0.06], [-0.35, 0, 0]);
    addCashBundle(fedStack, mats, 'Output_Stack_Cash', [-0.08, 0.085, 0.095], [0.22, 0, 0]);
    root.add(fedStack);

    const stash = new THREE.Group();
    stash.name = 'Spare_CashBundles_Stash';
    for (let i = 0; i < 3; i++) {
      addCashBundle(stash, mats, `Counter_Spare_Cash_${i}`, [0.13, 0.0085 + i * 0.0168, 0.02], [0, (i - 1) * 0.06, 0]);
    }
    root.add(stash);
    explodableParts.push({ object: stash, restPos: stash.position.clone(), explodeOffset: new THREE.Vector3(0.12, 0, 0) });
  }

  return root;
}

/**
 * #82 Recessed Armored Wall Safe (0.46 x 0.56 x 0.28m)
 */
export function buildArmoredWallSafe(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_82_Armored_WallSafe';

  // 1. Thick Outer Steel Wall Flange (grounded at y=0 for studio preview)
  const flange = new THREE.Group();
  flange.name = 'WallSafe_Steel_Flange';
  addPart(flange, createHollowBeveledFrameGeometry(0.46, 0.56, 0.024, 0.044, 0.004), mats.officeSlateSteel, 'WallSafe_Flange', [0, 0.28, 0.11]);
  for (const bx of [-0.19, 0.19]) {
    for (const by of [0.05, 0.51]) {
      const bolt = buildHexBolt(mats, `Flange_Bolt_${bx}_${by}`, 0.006, 0.004);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(bx, by, 0.124);
      flange.add(bolt);
    }
  }
  root.add(flange);

  // 2. Recessed Armored Steel Vault Cavity + Felt Shelf
  const cavity = new THREE.Group();
  cavity.name = 'WallSafe_Vault_Cavity';
  addPart(cavity, createChamferedBoxGeometry(0.41, 0.022, 0.24, 0.003, 1), mats.gunRackCharcoalSteel, 'WallSafe_Bottom', [0, 0.011, 0]);
  addPart(cavity, createChamferedBoxGeometry(0.41, 0.022, 0.24, 0.003, 1), mats.gunRackCharcoalSteel, 'WallSafe_Top', [0, 0.549, 0]);
  for (const sx of [-0.194, 0.194]) {
    addPart(cavity, createChamferedBoxGeometry(0.022, 0.52, 0.24, 0.003, 1), mats.gunRackCharcoalSteel, `WallSafe_Side_${sx}`, [sx, 0.28, 0]);
  }
  addPart(cavity, createChamferedBoxGeometry(0.41, 0.52, 0.022, 0.003, 1), mats.gunRackCharcoalSteel, 'WallSafe_RearWall', [0, 0.28, -0.11]);
  addPart(cavity, createChamferedBoxGeometry(0.36, 0.014, 0.19, 0.002, 1), mats.brushedAluminum, 'WallSafe_MidShelf', [0, 0.28, 0]);
  addPart(cavity, createChamferedBoxGeometry(0.355, 0.006, 0.185, 0.001, 1), mats.velvetCharcoal, 'WallSafe_BotFelt', [0, 0.025, 0]);
  addPart(cavity, createChamferedBoxGeometry(0.355, 0.006, 0.185, 0.001, 1), mats.velvetCharcoal, 'WallSafe_MidFelt', [0, 0.290, 0]);
  addPart(
    cavity,
    createChamferedBoxGeometry(0.24, 0.010, 0.014, 0.002, 1),
    options.switchesActive ? mats.ledBlueActive : mats.ledDimIdle,
    'WallSafe_Interior_LED',
    [0, 0.532, 0.04],
  );
  root.add(cavity);

  // 3 & 4. Hinged Heavy Plate Door w/ Keypad, Emergency Key Override & Chrome Bolts
  const door = new THREE.Group();
  door.name = 'WallSafe_Door_Hinge';
  door.position.set(-0.185, 0.28, 0.112);
  addPart(door, createChamferedBoxGeometry(0.37, 0.47, 0.022, 0.004, 2), mats.gunRackCharcoalSteel, 'WallSafe_DoorSlab', [0.185, 0, 0]);
  addPart(door, createChamferedBoxGeometry(0.31, 0.41, 0.018, 0.003, 1), mats.darkAnodizedMetal, 'WallSafe_BoltHousing', [0.185, 0, -0.018]);
  for (const hy of [-0.15, 0.15]) {
    addPart(door, createLathedBeveledCylinder(0.011, 0.056, 0.002, 12), mats.chromeHardware, `WallSafe_HingeBarrel_${hy}`, [0.004, hy - 0.028, 0.010]);
  }
  const deadboltsGrp = new THREE.Group();
  deadboltsGrp.name = 'WallSafe_Deadbolts_Group';
  for (const by of [-0.11, 0.11]) {
    const boltGeo = createLathedBeveledCylinder(0.012, 0.036, 0.002, 16);
    boltGeo.rotateZ(Math.PI * 0.5);
    addPart(deadboltsGrp, boltGeo, mats.chromeHardware, `WallSafe_Deadbolt_${by}`, [0.355, by, -0.016]);
  }
  door.add(deadboltsGrp);
  const keypad = new THREE.Group();
  keypad.name = 'WallSafe_Keypad_Panel';
  addPart(keypad, createAngledWedgeHousingGeometry(0.11, 0.145, 0.020, 0.014, 0.003), mats.polymerBlack, 'WallSafe_KeypadHousing', [0.16, 0.04, 0.018]);
  addPart(
    keypad,
    createBeveledDecalCardGeometry(0.088, 0.115, 0.002, 0.001),
    options.switchesActive ? mats.biometricFaceMat : mats.consolePianoBlack,
    'WallSafe_KeypadFace',
    [0.16, 0.04, 0.028],
    [-0.04, 0, 0],
  );
  addPart(
    keypad,
    createLathedBeveledCylinder(0.004, 0.004, 0.001, 10),
    options.switchesActive ? mats.ledGreenActive : mats.ledRedActive,
    'WallSafe_LED',
    [0.16, 0.105, 0.027],
    [Math.PI * 0.5, 0, 0],
  );
  const keyOverride = buildCamLockAssembly(mats, 'WallSafe_KeyOverride', 0.010, 0.012);
  keyOverride.position.set(0.28, 0.04, 0.009);
  keypad.add(keyOverride);
  // T-Handle lever on machined chrome rose escutcheon & spindle shaft + UL fire rating plate
  addPart(keypad, createLathedBeveledCylinder(0.020, 0.008, 0.002, 16), mats.chromeHardware, 'WallSafe_HandleRose', [0.252, -0.06, 0.010], [Math.PI * 0.5, 0, 0]);
  const spindleGeo = createLathedBeveledCylinder(0.008, 0.018, 0.001, 14);
  spindleGeo.rotateX(Math.PI * 0.5);
  addPart(keypad, spindleGeo, mats.chromeHardware, 'WallSafe_HandleSpindle', [0.252, -0.06, 0.014]);
  const handlePivot = new THREE.Group();
  handlePivot.name = 'WallSafe_Handle_Pivot';
  handlePivot.position.set(0.252, -0.06, 0.032);
  addPart(handlePivot, createTaperedLeverHandleGeometry(0.078, 0.018, 0.011, 0.012), mats.chromeHardware, 'WallSafe_LeverHandle', [0, 0, 0.002]);
  addPart(handlePivot, createLathedBeveledCylinder(0.011, 0.016, 0.002, 14), mats.knurledChrome, 'WallSafe_HandleHub', [0, 0, -0.004], [Math.PI * 0.5, 0, 0]);
  keypad.add(handlePivot);
  addPart(keypad, createBeveledDecalCardGeometry(0.074, 0.038, 0.002, 0.001), mats.officeSafePlateMat, 'WallSafe_RatingPlate', [0.27, -0.16, 0.012]);
  door.add(keypad);
  root.add(door);

  hingedParts.push({
    group: door,
    axis: 'y',
    closedRad: 0,
    openRad: -1.75,
    closedPos: door.position.clone(),
  });

  // 5. Lootable Cash Stacks & Deposit Bag Inside Safe
  if (options.showReferenceContext) {
    const loot = new THREE.Group();
    loot.name = 'Lootable_Safe_Cash_Bags';
    addCashBundle(loot, mats, 'WallSafe_BotCash_1', [-0.07, 0.036, 0.0], [0, 0.06, 0]);
    addCashBundle(loot, mats, 'WallSafe_BotCash_2', [-0.07, 0.054, 0.0], [0, -0.05, 0]);
    addPart(loot, createZippedDepositPouchGeometry(0.14, 0.064, 0.11, 23), mats.depositBagNavy, 'WallSafe_DepositBag', [0.09, 0.028, 0.0]);
    addPart(loot, createChamferedBoxGeometry(0.12, 0.007, 0.010, 0.002, 1), mats.brassLock, 'WallSafe_DepositBag_Zipper', [0.09, 0.094, 0.026]);
    addPart(loot, createChamferedBoxGeometry(0.048, 0.004, 0.030, 0.001, 1), mats.officePaperWhite, 'WallSafe_DepositBag_Label', [0.075, 0.093, -0.018]);
    addCashBundle(loot, mats, 'WallSafe_MidCash_1', [0, 0.301, 0.0]);
    addCashBundle(loot, mats, 'WallSafe_MidCash_2', [0, 0.319, 0.0], [0, 0.09, 0]);
    root.add(loot);
    explodableParts.push({ object: loot, restPos: loot.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.18) });
  }

  return root;
}

/**
 * #83 Under-Desk Bolted Cash Drop Box (0.26 x 0.34 x 0.32m)
 */
export function buildUnderCounterDropBox(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_83_UnderDesk_DropBox';

  // 1. Heavy Steel Drop Box Body (grounded y=0..0.34)
  const body = new THREE.Group();
  body.name = 'DropBox_Steel_Body';
  addPart(body, createChamferedBoxGeometry(0.26, 0.018, 0.32, 0.003, 1), mats.gunRackCharcoalSteel, 'DB_Bottom', [0, 0.009, 0]);
  addPart(body, createChamferedBoxGeometry(0.26, 0.018, 0.32, 0.003, 1), mats.gunRackCharcoalSteel, 'DB_Top', [0, 0.331, 0]);
  for (const sx of [-0.121, 0.121]) {
    addPart(body, createChamferedBoxGeometry(0.018, 0.32, 0.32, 0.003, 1), mats.gunRackCharcoalSteel, `DB_Side_${sx}`, [sx, 0.17, 0]);
  }
  addPart(body, createChamferedBoxGeometry(0.26, 0.32, 0.018, 0.003, 1), mats.gunRackCharcoalSteel, 'DB_Back', [0, 0.17, -0.151]);
  root.add(body);

  // 2. Top Anti-Fish Steel Deposit Slot Hood
  const slot = new THREE.Group();
  slot.name = 'AntiFish_Drop_Slot';
  addPart(slot, createHollowBeveledFrameGeometry(0.18, 0.036, 0.014, 0.010, 0.002), mats.brushedAluminum, 'Slot_Bezel', [0, 0.342, 0.07], [Math.PI * 0.5, 0, 0]);
  addPart(slot, createChamferedBoxGeometry(0.15, 0.008, 0.012, 0.001, 1), mats.polymerBlack, 'Slot_Throat', [0, 0.340, 0.07]);
  addPart(slot, createBeveledDecalCardGeometry(0.18, 0.06, 0.002, 0.001), mats.breakerCautionMat, 'Slot_WarningDecal', [0, 0.341, -0.05], [-Math.PI * 0.5, 0, 0]);
  root.add(slot);

  // 3. Hinged Front Steel Door w/ Tubular Cam Lock
  const door = new THREE.Group();
  door.name = 'DropBox_Door_Hinge';
  door.position.set(-0.112, 0.17, 0.151);
  addPart(door, createChamferedBoxGeometry(0.224, 0.29, 0.018, 0.003, 2), mats.officeSlateSteel, 'DB_DoorSlab', [0.112, 0, 0]);
  const lock = buildCamLockAssembly(mats, 'DB_CamLock', 0.012, 0.016);
  lock.position.set(0.19, 0.05, 0.010);
  door.add(lock);
  addPart(door, createTubularHandleGeometry(0.08, 0.018, 0.0045), mats.chromeHardware, 'DB_PullKnob', [0.19, -0.03, 0.009], [0, 0, Math.PI * 0.5]);
  root.add(door);

  hingedParts.push({
    group: door,
    axis: 'y',
    closedRad: 0,
    openRad: -1.75,
    closedPos: door.position.clone(),
  });

  // 4. Dropped Cash Bundles Inside Box
  if (options.showReferenceContext) {
    const stash = new THREE.Group();
    stash.name = 'DropBox_Cash_Stash';
    addCashBundle(stash, mats, 'DB_Cash_1', [0, 0.026, 0.01], [0, 0.12, 0]);
    addCashBundle(stash, mats, 'DB_Cash_2', [0, 0.044, 0.01], [0, -0.08, 0]);
    addCashBundle(stash, mats, 'DB_Cash_3', [0, 0.062, 0.01], [0, 0.04, 0]);
    root.add(stash);
    explodableParts.push({ object: stash, restPos: stash.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.16) });
  }

  return root;
}

/**
 * #84 Heavy Steel POS Cash Till & Deposit Bag (0.46 x 0.16 x 0.44m)
 */
export function buildCashRegisterTillDrawer(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_84_POS_CashTill_Drawer';

  // 1. Heavy Steel POS Cash Housing
  const housing = new THREE.Group();
  housing.name = 'CashBox_Steel_Housing';
  addPart(housing, createChamferedBoxGeometry(0.45, 0.016, 0.42, 0.003, 1), mats.polymerBlack, 'Till_BasePlate', [0, 0.012, 0]);
  for (const fx of [-0.19, 0.19]) {
    for (const fz of [-0.17, 0.17]) {
      addPart(housing, createLathedBeveledCylinder(0.016, 0.006, 0.001, 12), mats.rubberGasket, `Till_Foot_${fx}_${fz}`, [fx, 0.003, fz]);
    }
  }
  addPart(housing, createChamferedBoxGeometry(0.45, 0.016, 0.42, 0.004, 1), mats.officeSlateSteel, 'Till_TopCover', [0, 0.104, 0]);
  for (const sx of [-0.216, 0.216]) {
    addPart(housing, createChamferedBoxGeometry(0.018, 0.095, 0.42, 0.003, 1), mats.officeSlateSteel, `Till_Wall_${sx}`, [sx, 0.058, 0]);
  }
  addPart(housing, createChamferedBoxGeometry(0.45, 0.095, 0.018, 0.003, 1), mats.officeSlateSteel, 'Till_BackWall', [0, 0.058, -0.201]);
  root.add(housing);

  // 2. Sliding Spring-Clip 5-Bill / 5-Coin Till Tray
  const tray = new THREE.Group();
  tray.name = 'Cash_Till_Tray_Slide';
  tray.position.set(0, 0.054, 0);
  addPart(tray, createChamferedBoxGeometry(0.405, 0.012, 0.36, 0.002, 1), mats.polymerBlack, 'Insert_Floor', [0, -0.022, 0.01]);
  // Front steel drawer face w/ media slots + key lock
  addPart(tray, createChamferedBoxGeometry(0.42, 0.078, 0.020, 0.003, 1), mats.officeSlateSteel, 'Till_FrontFace', [0, 0, 0.205]);
  for (const mx of [-0.12, 0.12]) {
    addPart(tray, createChamferedBoxGeometry(0.11, 0.009, 0.006, 0.001, 1), mats.polymerBlack, `Media_Slot_${mx}`, [mx, 0.014, 0.215]);
  }
  const lock = buildCamLockAssembly(mats, 'Till_CamLock', 0.009, 0.012);
  lock.position.set(0, 0.004, 0.216);
  tray.add(lock);
  // Bill compartment dividers + chrome hold-down axle & spring clips
  const billAxle = createLathedBeveledCylinder(0.0035, 0.386, 0.001, 10);
  billAxle.translate(0, -0.193, 0);
  billAxle.rotateZ(Math.PI * 0.5);
  addPart(tray, billAxle, mats.chromeHardware, 'Bill_Clip_Axle', [0, 0.024, -0.148]);
  for (let i = 0; i < 6; i++) {
    addPart(tray, createChamferedBoxGeometry(0.006, 0.045, 0.17, 0.001, 1), mats.polymerBlack, `Bill_Div_${i}`, [-0.19 + i * 0.076, 0.005, -0.08]);
    if (i < 5) {
      addPart(tray, createChamferedBoxGeometry(0.014, 0.006, 0.105, 0.001, 1), mats.chromeHardware, `Bill_Clip_${i}`, [-0.152 + i * 0.076, 0.019, -0.098], [0.12, 0, 0]);
    }
  }
  // Front coin cup wells + telescopic chrome drawer slides
  for (let c = 0; c < 6; c++) {
    addPart(tray, createChamferedBoxGeometry(0.006, 0.042, 0.14, 0.001, 1), mats.polymerBlack, `Coin_Div_${c}`, [-0.19 + c * 0.076, 0.003, 0.10]);
  }
  for (const sx of [-0.205, 0.205]) {
    addPart(tray, createChamferedBoxGeometry(0.008, 0.022, 0.36, 0.002, 1), mats.chromeHardware, `Till_DrawerSlide_${sx}`, [sx, -0.004, 0.01]);
  }

  if (options.showReferenceContext) {
    const bills = new THREE.Group();
    bills.name = 'Till_Cash_Stacks';
    for (let b = 0; b < 4; b++) {
      addCashBundle(bills, mats, `Till_BillStack_${b}`, [-0.152 + b * 0.076, -0.004, -0.085], [0, Math.PI * 0.5, 0]);
    }
    const coinMats = [mats.brassCartridge, mats.brushedAluminum, mats.brushedAluminum, mats.bronzeMatchBarrel, mats.brassCartridge];
    for (let c = 0; c < 5; c++) {
      const cx = -0.152 + c * 0.076;
      const cMat = coinMats[c];
      // Coin roll + loose tilted coin discs filling each front cup
      const rollGeo = createLathedBeveledCylinder(0.012, 0.056, 0.002, 14);
      rollGeo.rotateZ(Math.PI * 0.5);
      addPart(bills, rollGeo, cMat, `Till_CoinRoll_${c}`, [cx, -0.005, 0.07]);
      for (let d = 0; d < 3; d++) {
        addPart(bills, createLathedBeveledCylinder(0.011, 0.004, 0.001, 14), cMat, `Till_CoinDisc_${c}_${d}`, [cx + (d - 1) * 0.016, -0.014 + d * 0.002, 0.125], [0.22, 0, 0]);
      }
    }
    tray.add(bills);
  }
  root.add(tray);

  hingedParts.push({
    group: tray,
    axis: 'z',
    closedRad: 0,
    openRad: 0,
    closedPos: tray.position.clone(),
    openSlideOffset: new THREE.Vector3(0, 0, 0.28),
  });

  // 3. Zipped Canvas Deposit Bag Resting on Top
  if (options.showReferenceContext) {
    const bag = new THREE.Group();
    bag.name = 'Zipped_Deposit_Bag';
    bag.position.set(0.06, 0.112, -0.04);
    addPart(bag, createZippedDepositPouchGeometry(0.24, 0.052, 0.17, 41), mats.depositBagNavy, 'DepositBag_CanvasBody', [0, 0, 0], [0, -0.14, 0]);
    addPart(bag, createChamferedBoxGeometry(0.21, 0.008, 0.012, 0.002, 1), mats.brassLock, 'DepositBag_Zipper', [0, 0.053, 0.04], [0, -0.14, 0]);
    addPart(bag, createChamferedBoxGeometry(0.068, 0.006, 0.040, 0.001, 1), mats.officePaperWhite, 'DepositBag_LabelWindow', [-0.04, 0.052, -0.025], [0, -0.14, 0]);
    addPart(bag, createChamferedBoxGeometry(0.018, 0.010, 0.018, 0.002, 1), mats.brassLock, 'DepositBag_LockCollar', [0.095, 0.054, 0.025], [0, -0.14, 0]);
    const bagStrap = createTubularHandleGeometry(0.058, 0.018, 0.004);
    bagStrap.rotateY(Math.PI * 0.5);
    addPart(bag, bagStrap, mats.tacticalWebbing, 'DepositBag_WristLoop', [0.104, 0.030, 0.022], [0, -0.14, 0]);
    root.add(bag);
    explodableParts.push({ object: bag, restPos: bag.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, 0) });
  }

  return root;
}

/**
 * #85 Fireproof Document & Cash Lockbox (0.38 x 0.18 x 0.30m)
 */
export function buildLockableFireproofChest(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_85_Fireproof_Lockbox';

  // 1. Insulated Lower Chest Base (hollowed open box)
  const base = new THREE.Group();
  base.name = 'Chest_Insulated_Base';
  addPart(base, createChamferedBoxGeometry(0.38, 0.018, 0.30, 0.004, 1), mats.polymerBlack, 'Chest_Bottom', [0, 0.009, 0]);
  addPart(base, createHollowBeveledFrameGeometry(0.38, 0.30, 0.105, 0.032, 0.008), mats.polymerBlack, 'Chest_WallShell', [0, 0.068, 0], [Math.PI * 0.5, 0, 0]);
  addPart(base, createChamferedBoxGeometry(0.32, 0.005, 0.24, 0.001, 1), mats.velvetCharcoal, 'Chest_VelvetFloor', [0, 0.020, 0]);
  // Molded front carry handle
  const handleGeo = createTubularHandleGeometry(0.13, 0.024, 0.008);
  addPart(base, handleGeo, mats.darkAnodizedMetal, 'Chest_CarryHandle', [0, 0.068, 0.148], [0, 0, 0]);
  root.add(base);

  // 2 & 3. Hinged Insulated Lid w/ Chrome Latch Lock
  const lid = new THREE.Group();
  lid.name = 'Chest_Lid_Hinge';
  lid.position.set(0, 0.122, -0.142);
  addPart(lid, createChamferedBoxGeometry(0.38, 0.056, 0.30, 0.012, 2), mats.polymerBlack, 'Chest_LidBody', [0, 0.028, 0.142]);
  // Recessed ribs on top lid + rear steel hinge knuckles
  for (const rz of [0.06, 0.14, 0.22]) {
    addPart(lid, createChamferedBoxGeometry(0.31, 0.006, 0.014, 0.002, 1), mats.darkAnodizedMetal, `Chest_Rib_${rz}`, [0, 0.056, rz]);
  }
  for (const hx of [-0.11, 0.11]) {
    const knuck = createLathedBeveledCylinder(0.009, 0.042, 0.002, 12);
    knuck.translate(0, -0.021, 0);
    knuck.rotateZ(Math.PI * 0.5);
    addPart(lid, knuck, mats.chromeHardware, `Chest_HingeKnuckle_${hx}`, [hx, 0.004, -0.005]);
  }
  const latch = new THREE.Group();
  latch.name = 'Chrome_Latch_Lock';
  addPart(latch, createChamferedBoxGeometry(0.052, 0.055, 0.014, 0.003, 1), mats.chromeHardware, 'Latch_Plate', [0, 0.004, 0.292]);
  const cam = buildCamLockAssembly(mats, 'Chest_CamLock', 0.009, 0.012);
  cam.position.set(0, 0.004, 0.298);
  latch.add(cam);
  lid.add(latch);
  root.add(lid);

  hingedParts.push({
    group: lid,
    axis: 'x',
    closedRad: 0,
    openRad: -1.45,
    closedPos: lid.position.clone(),
  });

  // 4. Interior Cash Stacks & Deeds/Titles
  if (options.showReferenceContext) {
    const stash = new THREE.Group();
    stash.name = 'Chest_Cash_Documents';
    addPart(stash, createChamferedBoxGeometry(0.28, 0.012, 0.20, 0.002, 1), mats.officePaperWhite, 'Chest_Deeds_Pack', [0, 0.028, 0]);
    addCashBundle(stash, mats, 'Chest_Cash_1', [-0.05, 0.043, 0.02], [0, 0.08, 0]);
    addCashBundle(stash, mats, 'Chest_Cash_2', [0.04, 0.061, -0.02], [0, -0.14, 0]);
    root.add(stash);
    explodableParts.push({ object: stash, restPos: stash.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0) });
  }

  return root;
}

/**
 * #86 Manager Ledger Book & Check Imprinter (0.54 x 0.22 x 0.38m)
 */
export function buildCheckPrinterLedger(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_86_Accounting_Ledger_Set';

  // 1. Leather Desk Pad Base
  const pad = new THREE.Group();
  pad.name = 'Desk_Blotter_Pad';
  addPart(pad, createChamferedBoxGeometry(0.54, 0.008, 0.38, 0.003, 1), mats.officeLeatherCharcoal, 'Accounting_Mat', [0, 0.004, 0]);
  root.add(pad);

  // 2. Commercial Check Imprinter / Validator
  const imprinter = new THREE.Group();
  imprinter.name = 'Check_Imprinter_Unit';
  imprinter.position.set(-0.14, 0.008, -0.05);
  addPart(imprinter, createChamferedBoxGeometry(0.18, 0.058, 0.22, 0.007, 2), mats.officeSlateSteel, 'Imprinter_Base', [0, 0.029, 0]);
  addPart(imprinter, createSculptedPrinterBodyGeometry(0.168, 0.088, 0.165), mats.polymerBlack, 'Imprinter_UpperHood', [0, 0.054, -0.025]);
  addPart(imprinter, createChamferedBoxGeometry(0.155, 0.012, 0.018, 0.002, 1), mats.brushedAluminum, 'Imprinter_FeedGuideRail', [0, 0.066, 0.068]);
  addPart(imprinter, createChamferedBoxGeometry(0.14, 0.008, 0.06, 0.001, 1), mats.officePaperWhite, 'Imprinter_CheckSlip', [0, 0.060, 0.088]);
  addPart(
    imprinter,
    createLathedBeveledCylinder(0.005, 0.004, 0.001, 10),
    options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle,
    'Imprinter_PowerLED',
    [0.062, 0.122, 0.018],
  );
  root.add(imprinter);

  // 3. Open Leatherbound General Ledger Book (arched organic page blocks)
  const ledger = new THREE.Group();
  ledger.name = 'Manager_Ledger_Book';
  ledger.position.set(0.12, 0.008, 0.04);
  ledger.rotation.y = -0.10;
  addPart(ledger, createChamferedBoxGeometry(0.28, 0.012, 0.22, 0.003, 1), mats.polymerBlack, 'Ledger_Cover', [0, 0.006, 0]);
  for (const sx of [-0.065, 0.065]) {
    addPart(ledger, createCurvedPillowGeometry(0.125, 0.020, 0.20), mats.officePaperWhite, `Ledger_Page_${sx}`, [sx, 0.019, 0]);
  }
  addPart(ledger, createChamferedBoxGeometry(0.012, 0.018, 0.205, 0.002, 1), mats.pushButtonRed, 'Ledger_RibbonSpine', [0, 0.018, 0]);
  root.add(ledger);

  // 4. Printing Calculator, Turned Hardwood Ink Stamp & Cash Stack
  if (options.showReferenceContext) {
    const calc = new THREE.Group();
    calc.name = 'Desktop_Calculator_Stamp';
    addPart(calc, createAngledWedgeHousingGeometry(0.125, 0.044, 0.165, 0.145, 0.005), mats.officeSlateSteel, 'Calc_Body', [-0.15, 0.030, 0.10]);
    addPart(calc, createChamferedBoxGeometry(0.088, 0.006, 0.026, 0.001, 1, 1.0, true), mats.scaleLcdMat, 'Calc_LCD', [-0.15, 0.053, 0.055]);
    // Paper tape roll cradle & adding-machine receipt ribbon
    const tapeRoll = createLathedBeveledCylinder(0.018, 0.046, 0.002, 16);
    tapeRoll.translate(0, -0.023, 0);
    tapeRoll.rotateZ(Math.PI * 0.5);
    addPart(calc, tapeRoll, mats.officePaperWhite, 'Calc_TapeRoll', [-0.15, 0.058, 0.024]);
    addPart(calc, createChamferedBoxGeometry(0.044, 0.002, 0.038, 0.0005, 1), mats.officePaperWhite, 'Calc_ReceiptSlip', [-0.15, 0.064, 0.034], [0.55, 0, 0]);
    for (let cr = 0; cr < 4; cr++) {
      for (let cc = 0; cc < 4; cc++) {
        const keyMat = cr === 0 && cc === 3 ? mats.toolCrimsonRed : cc === 3 ? mats.brushedAluminum : mats.polymerBlack;
        addPart(
          calc,
          createChamferedBoxGeometry(0.018, 0.007, 0.013, 0.0015, 1),
          keyMat,
          `Calc_Key_${cr}_${cc}`,
          [-0.184 + cc * 0.022, 0.048 - cr * 0.0042, 0.084 + cr * 0.020],
          [0.18, 0, 0],
        );
      }
    }
    addPart(calc, createChamferedBoxGeometry(0.054, 0.006, 0.034, 0.001, 1), mats.rubberGasket, 'Ink_Stamp_DiePad', [0.02, 0.011, -0.11]);
    addPart(calc, createChamferedBoxGeometry(0.056, 0.010, 0.036, 0.002, 1), mats.brushedAluminum, 'Ink_Stamp_MountPlate', [0.02, 0.016, -0.11]);
    addPart(calc, createLathedBeveledCylinder(0.012, 0.010, 0.002, 16), mats.brassLock, 'Ink_Stamp_Ferrule', [0.02, 0.020, -0.11]);
    addPart(calc, createLathedBeveledCylinder(0.015, 0.044, 0.006, 18), mats.walnutWood, 'Ink_Stamp_Handle', [0.02, 0.028, -0.11]);
    addCashBundle(calc, mats, 'Ledger_Cash_Bundle', [0.16, 0.017, -0.11], [0, 0.18, 0]);
    root.add(calc);
    explodableParts.push({ object: calc, restPos: calc.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, 0) });
  }

  return root;
}

/**
 * #87 Armored Courier Deposit Bags & Cash Tray (0.48 x 0.24 x 0.34m)
 */
export function buildBankDepositBagStash(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_87_Deposit_Bags_Stash';

  // 1. Heavy Polymer Courier Transport Tray
  const tray = new THREE.Group();
  tray.name = 'Courier_Transport_Tray';
  addPart(tray, createChamferedBoxGeometry(0.48, 0.018, 0.34, 0.004, 1), mats.polymerBlack, 'Tray_Bottom', [0, 0.009, 0]);
  addPart(tray, createHollowBeveledFrameGeometry(0.48, 0.34, 0.075, 0.022, 0.006), mats.darkAnodizedMetal, 'Tray_Walls', [0, 0.048, 0], [Math.PI * 0.5, 0, 0]);
  for (const sx of [-0.23, 0.23]) {
    addPart(tray, createChamferedBoxGeometry(0.016, 0.018, 0.12, 0.003, 1), mats.brushedAluminum, `Tray_Grip_${sx}`, [sx, 0.075, 0]);
  }
  addPart(tray, createBeveledDecalCardGeometry(0.14, 0.044, 0.002, 0.001), mats.officeFileLabelMat, 'Tray_CourierManifest', [0, 0.048, 0.172]);
  root.add(tray);

  // 2, 3, 4. Three Heavy Zipped Canvas Deposit Bags w/ Gusset Pinch, Brass Lock Collars & Wrist Loops
  const bagConfigs: Array<{ name: string; pos: [number, number, number]; rot: number; mat: THREE.Material; seed: number }> = [
    { name: 'Deposit_Bag_Navy_1', pos: [-0.11, 0.019, -0.05], rot: 0.10, mat: mats.depositBagNavy, seed: 13 },
    { name: 'Deposit_Bag_Navy_2', pos: [-0.10, 0.074, -0.03], rot: -0.08, mat: mats.depositBagNavy, seed: 29 },
    { name: 'Deposit_Bag_Olive_3', pos: [0.11, 0.019, 0.06], rot: 0.24, mat: mats.tacticalCordura, seed: 47 },
  ];
  for (const bc of bagConfigs) {
    const bg = new THREE.Group();
    bg.name = bc.name;
    bg.position.set(...bc.pos);
    bg.rotation.y = bc.rot;
    addPart(bg, createZippedDepositPouchGeometry(0.22, 0.058, 0.17, bc.seed), bc.mat, `${bc.name}_Body`);
    addPart(bg, createChamferedBoxGeometry(0.19, 0.008, 0.012, 0.002, 1), mats.brassLock, `${bc.name}_Zipper`, [0, 0.059, 0.035]);
    addPart(bg, createChamferedBoxGeometry(0.018, 0.012, 0.020, 0.002, 1), mats.brassLock, `${bc.name}_LockCollar`, [0.092, 0.060, 0.028]);
    addPart(bg, createChamferedBoxGeometry(0.058, 0.006, 0.036, 0.001, 1), mats.officePaperWhite, `${bc.name}_LabelWindow`, [-0.04, 0.058, -0.02]);
    const strap = createTubularHandleGeometry(0.052, 0.016, 0.0035);
    strap.rotateY(Math.PI * 0.5);
    addPart(bg, strap, mats.tacticalWebbing, `${bc.name}_WristLoop`, [0.098, 0.030, 0.022]);
    root.add(bg);
    explodableParts.push({ object: bg, restPos: bg.position.clone(), explodeOffset: new THREE.Vector3(0, 0.10, 0) });
  }

  // 5. Four Exposed $10,000 Cash Bundles
  if (options.showReferenceContext) {
    const cash = new THREE.Group();
    cash.name = 'Lootable_CashBundle_Stack';
    for (let i = 0; i < 4; i++) {
      addCashBundle(cash, mats, `BagStash_Cash_${i}`, [0.11, 0.095 + i * 0.018, -0.06], [0, (i - 1.5) * 0.09, 0]);
    }
    root.add(cash);
    explodableParts.push({ object: cash, restPos: cash.position.clone(), explodeOffset: new THREE.Vector3(0.12, 0.08, 0) });
  }

  return root;
}
