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
  createArchSconceHoodGeometry,
  createBeveledDecalCardGeometry,
  createBeveledGlassPanelGeometry,
  createBullnoseCountertopGeometry,
  createChamferedBoxGeometry,
  createCurvedWireGeometry,
  createErgonomicMouseGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createSculptedKeyboardGeometry,
  createSculptedPrinterBodyGeometry,
  createTubularHandleGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import { addCashBundle } from './buildKit9BackOffice';
import {
  addCanvasCoinBag,
  addWesternStageCrest,
  buildArmoredMantrapSecurityDoor,
  buildBrassVaultDayGate,
  buildCitArmoredCourierLocker,
  buildCoinBagCashHandtruck,
  buildLoanManagerCherryDesk,
} from './buildKit11BankVaultTech';

/**
 * #124 — Twin-Bay Crimson & Brass Teller Counter (2.20 x 1.76 x 0.84m)
 */
function buildWesternTwinTellerCounter(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit11_124_WesternStage_TwinTeller';

  const W = 2.20;
  const counterH = 1.04;
  const D = 0.82;

  // 1. Cherry Mahogany Millwork Base + Crimson Paneling + Cream Travertine Top + Twin Brass Deal Trays
  const base = new THREE.Group();
  base.name = 'WS_Teller_Mahogany_Base';
  addPart(base, createChamferedBoxGeometry(W - 0.04, 0.08, D - 0.06, 0.004, 2), mats.wsGoldBrass, 'WS_Teller_BrassKickPlinth', [0, 0.04, 0]);
  addPart(base, createChamferedBoxGeometry(W, counterH - 0.12, D - 0.14, 0.006, 2), mats.wsCherryWood, 'WS_Teller_CherryBody', [0, 0.08 + (counterH - 0.12) * 0.5, 0]);
  // Twin crimson recessed front bays separated by cherry pilasters
  for (const bx of [-0.54, 0.54]) {
    addPart(base, createChamferedBoxGeometry(0.84, counterH - 0.28, 0.022, 0.004, 2), mats.wsCrimsonEnamel, `WS_Teller_CrimsonPanel_${bx > 0 ? 'R' : 'L'}`, [bx, 0.52, (D - 0.14) * 0.5 + 0.008]);
    addWesternStageCrest(base, mats, `WS_Teller_BayCrest_${bx > 0 ? 'R' : 'L'}`, [bx, 0.54, (D - 0.14) * 0.5 + 0.017], 0.095, 0.012);
  }
  addPart(base, createChamferedBoxGeometry(W - 0.12, 0.016, 0.012, 0.002, 1), options.switchesActive ? mats.wsCrimsonGlow : mats.ledDimIdle, 'WS_Teller_UnderCounterLED', [0, 0.94, (D - 0.14) * 0.5 + 0.005], [0, 0, 0], false, false);
  // Warm cream travertine bullnose transaction deck
  addPart(base, createBullnoseCountertopGeometry(W + 0.04, 0.044, D, 0.016), mats.wsCreamMarble, 'WS_Teller_MarbleDeck', [0, counterH - 0.022, 0]);
  for (const bx of [-0.54, 0.54]) {
    addPart(base, createChamferedBoxGeometry(0.38, 0.014, 0.22, 0.003, 2), mats.wsGoldBrass, `WS_DealTray_Collar_${bx > 0 ? 'R' : 'L'}`, [bx, counterH + 0.003, 0.06]);
    addPart(base, createChamferedBoxGeometry(0.32, 0.006, 0.16, 0.002, 1), mats.wsAntiqueBronze, `WS_DealTray_Well_${bx > 0 ? 'R' : 'L'}`, [bx, counterH + 0.009, 0.06]);
  }
  root.add(base);

  // 2. Framed Brass & Bronze Ballistic Bandit Glass Partition + Illuminated TELLER WINDOWS Sign
  const bandit = new THREE.Group();
  bandit.name = 'WS_Teller_BanditGlass_Frames';
  for (const mx of [-W * 0.5 + 0.08, 0, W * 0.5 - 0.08]) {
    addPart(bandit, createChamferedBoxGeometry(0.052, 0.68, 0.052, 0.005, 2), mats.wsAntiqueBronze, `WS_GlassPost_${Math.round(mx * 100)}`, [mx, counterH + 0.34, 0.06]);
  }
  addPart(bandit, createChamferedBoxGeometry(W - 0.10, 0.044, 0.056, 0.005, 2), mats.wsGoldBrass, 'WS_Glass_TopHeaderRail', [0, counterH + 0.675, 0.06]);
  addPart(bandit, createChamferedBoxGeometry(0.64, 0.105, 0.028, 0.004, 2), mats.wsAntiqueBronze, 'WS_Teller_SignHousing', [0, counterH + 0.72, 0.06]);
  addPart(bandit, createBeveledDecalCardGeometry(0.60, 0.084, 0.003, 0.001), options.switchesActive ? mats.wsTellerSignMat : mats.wsCrimsonEnamel, 'WS_Teller_HeaderSign', [0, counterH + 0.72, 0.076]);
  for (const bx of [-0.54, 0.54]) {
    addPart(bandit, createBeveledGlassPanelGeometry(0.92, 0.58, 0.018, 0.003), mats.temperedGlass, `WS_BallisticGlass_${bx > 0 ? 'R' : 'L'}`, [bx, counterH + 0.37, 0.06], [0, 0, 0], false, false);
    const speak = createHollowLathedCylinder(0.054, 0.036, 0.024, 0.003, 22);
    speak.rotateX(Math.PI * 0.5);
    addPart(bandit, speak, mats.wsGoldBrass, `WS_SpeakThru_${bx > 0 ? 'R' : 'L'}`, [bx, counterH + 0.36, 0.048]);
  }
  root.add(bandit);

  // 3. Sliding Teller Cash Drawer (`Teller2_CashDrawer_Hinge`) + Bait-Money Alarm Drawer (`Teller2_BaitDrawer_Hinge`)
  const tillDrawer = new THREE.Group();
  tillDrawer.name = 'Teller2_CashDrawer_Hinge';
  tillDrawer.position.set(-0.54, counterH - 0.13, -0.14);
  addPart(tillDrawer, createChamferedBoxGeometry(0.48, 0.10, 0.024, 0.004, 2), mats.wsCherryWood, 'WS_CashDrawer_Face', [0, 0, -0.168]);
  addPart(tillDrawer, createTubularHandleGeometry(0.18, 0.022, 0.0055), mats.wsGoldBrass, 'WS_CashDrawer_Pull', [0, 0.014, -0.178], [0, Math.PI, 0]);
  addPart(tillDrawer, createChamferedBoxGeometry(0.46, 0.014, 0.36, 0.002, 1), mats.darkAnodizedMetal, 'WS_CashDrawer_Base', [0, -0.042, 0]);
  addPart(tillDrawer, createChamferedBoxGeometry(0.46, 0.072, 0.014, 0.002, 1), mats.darkAnodizedMetal, 'WS_CashDrawer_BackWall', [0, -0.008, 0.173]);
  for (const sx of [-0.223, 0.223]) {
    addPart(tillDrawer, createChamferedBoxGeometry(0.014, 0.072, 0.35, 0.002, 1), mats.darkAnodizedMetal, `WS_CashDrawer_Side_${sx > 0 ? 'R' : 'L'}`, [sx, -0.008, 0]);
  }
  for (const dx of [-0.07, 0.07]) {
    addPart(tillDrawer, createChamferedBoxGeometry(0.010, 0.056, 0.32, 0.001, 1), mats.polymerBlack, `WS_CashDrawer_Divider_${dx > 0 ? 'R' : 'L'}`, [dx, -0.012, 0]);
  }
  for (let b = 0; b < 3; b++) {
    addCashBundle(tillDrawer, mats, `WS_Till_Cash_${b + 1}`, [-0.14 + b * 0.14, -0.020, 0], [0, Math.PI * 0.5, 0]);
  }
  root.add(tillDrawer);

  const baitDrawer = new THREE.Group();
  baitDrawer.name = 'Teller2_BaitDrawer_Hinge';
  baitDrawer.position.set(0.54, counterH - 0.13, -0.14);
  addPart(baitDrawer, createChamferedBoxGeometry(0.48, 0.10, 0.024, 0.004, 2), mats.wsCherryWood, 'WS_BaitDrawer_Face', [0, 0, -0.168]);
  addPart(baitDrawer, createTubularHandleGeometry(0.18, 0.022, 0.0055), mats.wsGoldBrass, 'WS_BaitDrawer_Pull', [0, 0.014, -0.178], [0, Math.PI, 0]);
  addPart(baitDrawer, createChamferedBoxGeometry(0.46, 0.014, 0.36, 0.002, 1), mats.darkAnodizedMetal, 'WS_BaitDrawer_Base', [0, -0.042, 0]);
  addPart(baitDrawer, createChamferedBoxGeometry(0.46, 0.072, 0.014, 0.002, 1), mats.darkAnodizedMetal, 'WS_BaitDrawer_BackWall', [0, -0.008, 0.173]);
  for (const sx of [-0.223, 0.223]) {
    addPart(baitDrawer, createChamferedBoxGeometry(0.014, 0.072, 0.35, 0.002, 1), mats.darkAnodizedMetal, `WS_BaitDrawer_Side_${sx > 0 ? 'R' : 'L'}`, [sx, -0.008, 0]);
  }
  for (const dx of [-0.07, 0.07]) {
    addPart(baitDrawer, createChamferedBoxGeometry(0.010, 0.056, 0.32, 0.001, 1), mats.polymerBlack, `WS_BaitDrawer_Divider_${dx > 0 ? 'R' : 'L'}`, [dx, -0.012, 0]);
  }
  addPart(baitDrawer, createChamferedBoxGeometry(0.14, 0.018, 0.075, 0.002, 1), mats.ledRedActive, 'WS_BaitMoney_ClipSensor', [0, -0.022, -0.02]);
  addCashBundle(baitDrawer, mats, 'WS_Bait_Cash_1', [-0.14, -0.020, 0], [0, Math.PI * 0.5, 0]);
  addCashBundle(baitDrawer, mats, 'WS_Bait_Cash_2', [0.14, -0.020, 0], [0, Math.PI * 0.5, 0]);
  root.add(baitDrawer);

  for (const dr of [tillDrawer, baitDrawer]) {
    hingedSet.add(dr);
    hingedParts.push({
      group: dr,
      axis: 'z',
      closedRad: 0,
      openRad: 0,
      closedPos: dr.position.clone(),
      openSlideOffset: new THREE.Vector3(0, 0, -0.26),
    });
    if (options.doorOpen) dr.position.z -= 0.26;
  }

  // 4. Dual POS Monitors, Keyboards, Ergonomic Mice, Thermal Printers, Pin Pads & Deal-Tray Cash
  const tech = new THREE.Group();
  tech.name = 'WS_Teller_Dual_POS_Loot';
  if (options.showReferenceContext) {
    for (const bx of [-0.54, 0.54]) {
      const side = bx > 0 ? 'R' : 'L';
      addPart(tech, createChamferedBoxGeometry(0.13, 0.014, 0.12, 0.003, 1), mats.wsAntiqueBronze, `WS_POS_Base_${side}`, [bx - 0.18, counterH + 0.007, -0.16]);
      addPart(tech, createLathedBeveledCylinder(0.012, 0.13, 0.002, 12), mats.wsGoldBrass, `WS_POS_Neck_${side}`, [bx - 0.18, counterH + 0.012, -0.16]);
      addPart(tech, createChamferedBoxGeometry(0.068, 0.068, 0.022, 0.003, 1), mats.wsAntiqueBronze, `WS_POS_VesaBracket_${side}`, [bx - 0.18, counterH + 0.17, -0.132], [0.10, Math.PI, 0]);
      addPart(tech, createChamferedBoxGeometry(0.36, 0.23, 0.018, 0.004, 2), mats.polymerBlack, `WS_POS_Frame_${side}`, [bx - 0.18, counterH + 0.19, -0.14], [0.10, Math.PI, 0]);
      addPart(tech, createBeveledDecalCardGeometry(0.33, 0.20, 0.002, 0.001), options.switchesActive ? mats.wsTellerPosScreenMat : mats.consolePianoBlack, `WS_POS_Screen_${side}`, [bx - 0.18, counterH + 0.19, -0.151], [0.10, Math.PI, 0]);
      addPart(tech, createChamferedBoxGeometry(0.014, 0.005, 0.006, 0.001, 1), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, `WS_POS_PowerLED_${side}`, [bx - 0.32, counterH + 0.088, -0.142], [0, 0, 0], false, false);
      addPart(tech, createSculptedKeyboardGeometry(0.28, 0.017, 0.105), mats.polymerBlack, `WS_Teller_Keyboard_${side}`, [bx + 0.08, counterH, -0.25], [0, Math.PI, 0]);
      addPart(tech, createErgonomicMouseGeometry(0.056, 0.030, 0.098), mats.polymerBlack, `WS_Teller_Mouse_${side}`, [bx + 0.28, counterH, -0.25], [0, Math.PI, 0]);
      addPart(tech, createSculptedPrinterBodyGeometry(0.11, 0.092, 0.13), mats.darkAnodizedMetal, `WS_Receipt_Printer_${side}`, [bx + 0.25, counterH, -0.08], [0, Math.PI, 0]);
      addPart(tech, createChamferedBoxGeometry(0.070, 0.008, 0.012, 0.001, 1), mats.wsGoldBrass, `WS_Printer_FeedSlot_${side}`, [bx + 0.25, counterH + 0.068, -0.118]);
      addPart(tech, createChamferedBoxGeometry(0.056, 0.034, 0.003, 0.001, 1), mats.officePaperWhite, `WS_Printer_ReceiptSlip_${side}`, [bx + 0.25, counterH + 0.076, -0.132], [-0.45, 0, 0]);
      addPart(tech, createChamferedBoxGeometry(0.012, 0.006, 0.006, 0.001, 1), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, `WS_Printer_StatusLED_${side}`, [bx + 0.215, counterH + 0.054, -0.145], [0, 0, 0], false, false);
      addPart(tech, createAngledWedgeHousingGeometry(0.11, 0.044, 0.15, 0.025, 0.004), mats.wsAntiqueBronze, `WS_CustomerPinPad_${side}`, [bx + 0.26, counterH + 0.022, 0.23]);
      addCashBundle(tech, mats, `WS_DealTray_Cash_${side}`, [bx, counterH + 0.022, 0.06], [0, 0.08, 0]);
    }
  }
  root.add(tech);

  explodableParts.push(
    { object: bandit, restPos: bandit.position.clone(), explodeOffset: new THREE.Vector3(0, 0.22, 0) },
    { object: tillDrawer, restPos: tillDrawer.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.32) },
    { object: baitDrawer, restPos: baitDrawer.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.32) },
    { object: tech, restPos: tech.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, -0.10) },
  );
  return root;
}

/**
 * #125 — Crimson & Gold Vestibule ATM Kiosk (0.82 x 1.76 x 0.72m)
 */
function buildCrimsonBrassAtmKiosk(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit11_125_WesternStage_ATM';

  const W = 0.82;
  const D = 0.70;

  // 1. Anchored Dark-Bronze Lower Armored Cash Cassette Vault
  const lower = new THREE.Group();
  lower.name = 'WS_ATM_LowerSafe_Vault';
  addPart(lower, createChamferedBoxGeometry(W + 0.04, 0.044, D + 0.04, 0.005, 2), mats.wsAntiqueBronze, 'WS_ATM_Plinth', [0, 0.022, 0]);
  for (const bx of [-0.36, 0.36]) {
    for (const bz of [-0.28, 0.28]) {
      const b = buildHexBolt(mats, `WS_ATM_Anchor_${bx}_${bz}`, 0.009, 0.008, mats.wsGoldBrass);
      b.position.set(bx, 0.045, bz);
      lower.add(b);
    }
  }
  addPart(lower, createChamferedBoxGeometry(W, 0.04, D, 0.005, 2), mats.wsAntiqueBronze, 'WS_ATM_Floor', [0, 0.064, 0]);
  addPart(lower, createChamferedBoxGeometry(W, 0.042, D, 0.005, 2), mats.wsAntiqueBronze, 'WS_ATM_Ceiling', [0, 0.80, 0]);
  addPart(lower, createChamferedBoxGeometry(W, 0.74, 0.042, 0.005, 2), mats.wsAntiqueBronze, 'WS_ATM_Back', [0, 0.43, -D * 0.5 + 0.021]);
  for (const sx of [-1, 1]) {
    addPart(lower, createChamferedBoxGeometry(0.042, 0.74, D, 0.005, 2), mats.wsAntiqueBronze, `WS_ATM_Side_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.021), 0.43, 0]);
  }
  addPart(lower, createChamferedBoxGeometry(W - 0.08, 0.018, D - 0.14, 0.003, 1), mats.wsAntiqueBronze, 'WS_ATM_CassetteShelf', [0, 0.36, -0.01]);
  if (options.showReferenceContext) {
    for (let i = 0; i < 4; i++) {
      const cx = ((i % 2) - 0.5) * 0.30;
      const cy = Math.floor(i / 2) === 0 ? 0.168 : 0.453;
      addPart(lower, createChamferedBoxGeometry(0.24, 0.17, 0.42, 0.006, 2), mats.darkAnodizedMetal, `WS_ATM_Cassette_${i + 1}`, [cx, cy, 0.02]);
      addPart(lower, createChamferedBoxGeometry(0.18, 0.032, 0.014, 0.002, 1), i % 2 === 0 ? mats.wsCrimsonEnamel : mats.wsGoldBrass, `WS_Cassette_Stripe_${i + 1}`, [cx, cy + 0.045, 0.230]);
      addPart(lower, createChamferedBoxGeometry(0.085, 0.024, 0.006, 0.001, 1), mats.wsCreamMarble, `WS_Cassette_Denom_${i + 1}`, [cx - 0.045, cy - 0.048, 0.231]);
      const cLock = buildCamLockAssembly(mats, `WS_Cassette_Lock_${i + 1}`, 0.009, 0.012);
      cLock.position.set(cx + 0.072, cy - 0.048, 0.228);
      lower.add(cLock);
      addPart(lower, createTubularHandleGeometry(0.11, 0.022, 0.006), mats.wsGoldBrass, `WS_Cassette_Handle_${i + 1}`, [cx, cy - 0.012, 0.228], [0, 0, 0]);
    }
  }
  root.add(lower);

  // 2. Hinged Lower Safe Door (`WS_ATM_VaultDoor_Hinge`)
  const doorW = W - 0.092;
  const doorHinge = new THREE.Group();
  doorHinge.name = 'WS_ATM_VaultDoor_Hinge';
  doorHinge.position.set(-W * 0.5 + 0.046, 0.43, D * 0.5 - 0.016);
  addPart(doorHinge, createChamferedBoxGeometry(doorW, 0.695, 0.034, 0.005, 2), mats.wsAntiqueBronze, 'WS_ATM_DoorSlab', [doorW * 0.5, 0, 0]);
  addPart(doorHinge, createChamferedBoxGeometry(doorW - 0.08, 0.58, 0.008, 0.002, 1), mats.wsCrimsonEnamel, 'WS_ATM_DoorCrimson', [doorW * 0.5, 0, 0.018]);
  for (const hy of [-0.22, 0.22]) {
    addPart(doorHinge, createLathedBeveledCylinder(0.014, 0.058, 0.003, 14), mats.wsGoldBrass, `WS_ATM_Hinge_${hy > 0 ? 'Top' : 'Bot'}`, [0, hy - 0.029, 0.020]);
  }
  addPart(doorHinge, createLathedBeveledCylinder(0.032, 0.024, 0.003, 20), mats.wsGoldBrass, 'WS_ATM_Dial', [doorW * 0.72, 0.10, 0.020], [Math.PI * 0.5, 0, 0]);
  addPart(doorHinge, createTubularHandleGeometry(0.12, 0.028, 0.007), mats.wsGoldBrass, 'WS_ATM_Handle', [doorW * 0.84, -0.02, 0.020], [0, 0, Math.PI * 0.5]);
  root.add(doorHinge);

  hingedSet.add(doorHinge);
  hingedParts.push({
    group: doorHinge,
    axis: 'y',
    closedRad: 0,
    openRad: -1.80,
    closedPos: doorHinge.position.clone(),
  });
  if (options.doorOpen) doorHinge.rotation.y = -1.80;

  // 3. Upper Crimson & Gold Canopy ATM Head with Cream Marble Operator Bezel
  const head = new THREE.Group();
  head.name = 'WS_ATM_Crimson_Head';
  addPart(head, createChamferedBoxGeometry(W + 0.02, 0.74, D - 0.08, 0.008, 2), mats.wsCrimsonEnamel, 'WS_ATM_Cabinet', [0, 1.19, -0.04]);
  addPart(head, createChamferedBoxGeometry(W - 0.08, 0.62, 0.04, 0.005, 2), mats.wsCreamMarble, 'WS_ATM_MarbleFace', [0, 1.17, 0.275]);
  for (const wx of [-0.35, 0.35]) {
    addPart(head, createChamferedBoxGeometry(0.032, 0.52, 0.14, 0.005, 2), mats.wsCrimsonEnamel, `WS_ATM_PrivacyWing_${wx > 0 ? 'R' : 'L'}`, [wx, 1.24, 0.335]);
  }
  addPart(head, createChamferedBoxGeometry(W + 0.06, 0.19, D + 0.06, 0.008, 2), mats.wsCrimsonEnamel, 'WS_ATM_Canopy', [0, 1.65, 0.01]);
  addPart(head, createChamferedBoxGeometry(W + 0.07, 0.022, D + 0.07, 0.004, 1), mats.wsGoldBrass, 'WS_ATM_CanopyCrownTrim', [0, 1.742, 0.01]);
  addPart(head, createBeveledDecalCardGeometry(W - 0.06, 0.15, 0.004, 0.002), options.switchesActive ? mats.wsAtmHeaderMat : mats.wsCrimsonEnamel, 'WS_ATM_Marquee', [0, 1.65, D * 0.5 + 0.042]);
  addPart(head, createLathedBeveledCylinder(0.014, 0.014, 0.002, 16), mats.darkAnodizedMetal, 'WS_ATM_CameraLens', [0, 1.465, 0.293], [Math.PI * 0.5, 0, 0]);
  addPart(head, createChamferedBoxGeometry(0.40, 0.30, 0.016, 0.004, 2), mats.wsAntiqueBronze, 'WS_ATM_ScreenBezel', [-0.08, 1.30, 0.296]);
  addPart(head, createBeveledDecalCardGeometry(0.35, 0.26, 0.003, 0.001), options.switchesActive ? mats.wsAtmScreenMat : mats.consolePianoBlack, 'WS_ATM_Screen', [-0.08, 1.30, 0.306]);
  for (let k = 0; k < 4; k++) {
    const ky = 1.21 + k * 0.056;
    addPart(head, createChamferedBoxGeometry(0.018, 0.022, 0.012, 0.002, 1), mats.wsGoldBrass, `WS_ATM_SoftkeyL_${k + 1}`, [-0.292, ky, 0.298]);
    addPart(head, createChamferedBoxGeometry(0.018, 0.022, 0.012, 0.002, 1), mats.wsGoldBrass, `WS_ATM_SoftkeyR_${k + 1}`, [0.132, ky, 0.298]);
  }
  addPart(head, createAngledWedgeHousingGeometry(0.38, 0.068, 0.19, 0.07, 0.006), mats.wsAntiqueBronze, 'WS_ATM_PinDeck', [-0.08, 0.99, 0.34]);
  for (const sx of [-0.265, 0.105]) {
    addPart(head, createChamferedBoxGeometry(0.016, 0.072, 0.15, 0.003, 1), mats.wsGoldBrass, `WS_ATM_PinShield_${sx > 0 ? 'R' : 'L'}`, [sx, 1.03, 0.37]);
  }
  addPart(head, createBeveledDecalCardGeometry(0.165, 0.125, 0.006, 0.002), mats.bankAtmPinPadMat, 'WS_ATM_PinKeys', [-0.08, 0.996, 0.378], [-1.055, 0, 0]);
  addPart(head, createChamferedBoxGeometry(0.115, 0.068, 0.032, 0.005, 2), options.switchesActive ? mats.wsGoldBrass : mats.polymerBlack, 'WS_ATM_CardReader', [0.22, 1.24, 0.308]);
  addPart(head, createChamferedBoxGeometry(0.072, 0.010, 0.014, 0.001, 1), mats.consolePianoBlack, 'WS_ATM_CardSlot', [0.22, 1.24, 0.322]);
  addPart(head, createChamferedBoxGeometry(0.092, 0.074, 0.022, 0.003, 2), mats.polymerBlack, 'WS_ATM_NfcPad', [0.22, 1.13, 0.304]);
  addPart(head, createChamferedBoxGeometry(0.056, 0.010, 0.008, 0.001, 1), options.switchesActive ? mats.wsGoldBrass : mats.ledDimIdle, 'WS_ATM_NfcStrip', [0.22, 1.155, 0.316], [0, 0, 0], false, false);
  addPart(head, createChamferedBoxGeometry(0.105, 0.054, 0.028, 0.004, 2), mats.darkAnodizedMetal, 'WS_ATM_ReceiptChute', [0.22, 1.36, 0.305]);
  addPart(head, createChamferedBoxGeometry(0.28, 0.078, 0.036, 0.004, 2), mats.wsAntiqueBronze, 'WS_ATM_CashChute', [-0.08, 0.91, 0.302]);
  addPart(head, createChamferedBoxGeometry(0.22, 0.018, 0.016, 0.002, 1), mats.consolePianoBlack, 'WS_ATM_CashExitLip', [-0.08, 0.905, 0.320]);
  addPart(head, createChamferedBoxGeometry(0.05, 0.009, 0.009, 0.001, 1), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'WS_ATM_CashReadyLED', [-0.08, 0.935, 0.320], [0, 0, 0], false, false);
  root.add(head);

  explodableParts.push(
    { object: head, restPos: head.position.clone(), explodeOffset: new THREE.Vector3(0, 0.18, 0) },
    { object: doorHinge, restPos: doorHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.18) },
  );
  return root;
}

/**
 * #126 — Self-Service Lobby Coin Counter & Hopper Kiosk (0.68 x 1.48 x 0.64m)
 */
function buildLobbyCoinCounterKiosk(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit11_126_CoinCounter_Kiosk';

  const W = 0.68;
  const H = 1.48;
  const D = 0.62;

  // 1. Hollow Lower Armored Coin-Sack Cabinet + Sloped Upper Sorter Deck
  const cab = new THREE.Group();
  cab.name = 'CoinSorter_Cabinet_Chassis';
  addPart(cab, createChamferedBoxGeometry(W + 0.03, 0.04, D + 0.03, 0.004, 2), mats.wsAntiqueBronze, 'CoinSorter_Plinth', [0, 0.02, 0]);
  addPart(cab, createChamferedBoxGeometry(W, 0.04, D, 0.004, 2), mats.wsCrimsonEnamel, 'CoinSorter_VaultFloor', [0, 0.06, 0]);
  addPart(cab, createChamferedBoxGeometry(W, 0.042, D, 0.004, 2), mats.wsCrimsonEnamel, 'CoinSorter_VaultDeck', [0, 0.84, 0]);
  addPart(cab, createChamferedBoxGeometry(W, 0.76, 0.042, 0.004, 2), mats.wsCrimsonEnamel, 'CoinSorter_Rear', [0, 0.45, -D * 0.5 + 0.021]);
  for (const sx of [-1, 1]) {
    addPart(cab, createChamferedBoxGeometry(0.042, 0.76, D, 0.004, 2), mats.wsCrimsonEnamel, `CoinSorter_Side_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.021), 0.45, 0]);
  }
  // Upper sloped screen & coin hopper housing
  addPart(cab, createChamferedBoxGeometry(W, 0.62, D - 0.14, 0.008, 2), mats.wsCrimsonEnamel, 'CoinSorter_UpperHead', [0, 1.16, -0.07]);
  addPart(cab, createChamferedBoxGeometry(W + 0.02, 0.022, D - 0.10, 0.004, 1), mats.wsGoldBrass, 'CoinSorter_CrownTrim', [0, H - 0.011, -0.07]);
  // Display screen + receipt voucher slot
  addPart(cab, createChamferedBoxGeometry(0.42, 0.28, 0.018, 0.004, 2), mats.wsAntiqueBronze, 'CoinSorter_LcdBezel', [0, 1.24, 0.175]);
  addPart(cab, createBeveledDecalCardGeometry(0.38, 0.24, 0.003, 0.001), options.switchesActive ? mats.wsCoinCounterScreenMat : mats.consolePianoBlack, 'CoinSorter_LCD', [0, 1.24, 0.186]);
  // Angled Brushed Brass Coin Dump Feed Tray protruding forward at y = 0.90
  addPart(cab, createAngledWedgeHousingGeometry(0.44, 0.08, 0.24, 0.03, 0.005), mats.wsGoldBrass, 'CoinSorter_FeedHopperTray', [0, 0.90, 0.22]);
  addPart(cab, createChamferedBoxGeometry(0.34, 0.012, 0.16, 0.002, 1), mats.wsAntiqueBronze, 'CoinSorter_FeedMouth', [0, 0.935, 0.20]);
  for (const sx of [-0.18, 0.18]) {
    addPart(cab, createChamferedBoxGeometry(0.014, 0.028, 0.17, 0.003, 1), mats.wsGoldBrass, `CoinSorter_HopperGuard_${sx > 0 ? 'R' : 'L'}`, [sx, 0.946, 0.20]);
  }
  addPart(cab, createChamferedBoxGeometry(0.14, 0.056, 0.024, 0.003, 1), mats.darkAnodizedMetal, 'CoinSorter_VoucherChute', [0.22, 1.04, 0.176]);
  addPart(cab, createChamferedBoxGeometry(0.084, 0.038, 0.003, 0.001, 1), mats.officePaperWhite, 'CoinSorter_VoucherSlip', [0.22, 1.025, 0.194], [0.42, 0, 0]);
  addPart(cab, createChamferedBoxGeometry(0.014, 0.006, 0.008, 0.001, 1), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'CoinSorter_VoucherLED', [0.265, 1.056, 0.188], [0, 0, 0], false, false);
  root.add(cab);

  // 2. Visible Rotating Rotary Coin Sorter Drum (`Coin_SorterDrum_Pivot`) under clear hopper guard collar
  const drum = new THREE.Group();
  drum.name = 'Coin_SorterDrum_Pivot';
  drum.position.set(0, 0.99, 0.16);
  const disc = createLathedBeveledCylinder(0.085, 0.022, 0.003, 24);
  disc.rotateX(Math.PI * 0.42);
  addPart(drum, disc, mats.wsGoldBrass, 'SorterDrum_Disc');
  const clearShroud = createHollowLathedCylinder(0.102, 0.092, 0.034, 0.002, 24);
  clearShroud.rotateX(Math.PI * 0.42);
  addPart(drum, clearShroud, mats.temperedGlass, 'SorterDrum_ClearHood', [0, 0.004, -0.004], [0, 0, 0], false, false);
  for (let p = 0; p < 6; p++) {
    const a = (p * Math.PI) / 3;
    addPart(drum, createLathedBeveledCylinder(0.014, 0.012, 0.001, 12), mats.copperBusbar, `SorterDrum_CoinPocket_${p + 1}`, [Math.cos(a) * 0.056, Math.sin(a) * 0.056 * 0.22, 0.016]);
  }
  root.add(drum);

  // 3. Hinged Front Coin-Sack Vault Door (`CoinVault_Door_Hinge`)
  const doorW = W - 0.088;
  const doorHinge = new THREE.Group();
  doorHinge.name = 'CoinVault_Door_Hinge';
  doorHinge.position.set(-W * 0.5 + 0.044, 0.45, D * 0.5 - 0.016);
  addPart(doorHinge, createChamferedBoxGeometry(doorW, 0.72, 0.032, 0.005, 2), mats.wsAntiqueBronze, 'CoinVault_DoorSlab', [doorW * 0.5, 0, 0]);
  addPart(doorHinge, createChamferedBoxGeometry(doorW - 0.08, 0.58, 0.008, 0.002, 1), mats.wsCrimsonEnamel, 'CoinVault_DoorInset', [doorW * 0.5, 0, 0.018]);
  for (const hy of [-0.24, 0.24]) {
    addPart(doorHinge, createLathedBeveledCylinder(0.012, 0.056, 0.002, 14), mats.wsGoldBrass, `CoinVault_DoorHinge_${hy > 0 ? 'Top' : 'Bot'}`, [0, hy - 0.028, 0.018]);
  }
  addWesternStageCrest(doorHinge, mats, 'CoinVault_DoorCrest', [doorW * 0.5, 0.06, 0.020], 0.095, 0.012);
  addPart(doorHinge, createTubularHandleGeometry(0.11, 0.026, 0.006), mats.wsGoldBrass, 'CoinVault_DoorHandle', [doorW * 0.84, -0.04, 0.020], [0, 0, Math.PI * 0.5]);
  const cLock = buildCamLockAssembly(mats, 'CoinVault_KeyLock', 0.012, 0.018);
  cLock.position.set(doorW * 0.84, 0.12, 0.022);
  doorHinge.add(cLock);
  root.add(doorHinge);

  hingedSet.add(doorHinge);
  hingedParts.push({
    group: doorHinge,
    axis: 'y',
    closedRad: 0,
    openRad: -1.78,
    closedPos: doorHinge.position.clone(),
  });
  if (options.doorOpen) doorHinge.rotation.y = -1.78;

  // 4. Stuffed Canvas Coin Sacks inside Vault Cavity
  const bags = new THREE.Group();
  bags.name = 'CoinSorter_Bags_Loot';
  if (options.showReferenceContext) {
    for (let i = 0; i < 4; i++) {
      addCanvasCoinBag(bags, mats, `CoinSorter_Sack_${i + 1}`, [((i % 2) - 0.5) * 0.24, 0.078 + Math.floor(i / 2) * 0.12, 0.02], i * 0.12, 0.92);
    }
  }
  root.add(bags);

  explodableParts.push(
    { object: drum, restPos: drum.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0.18) },
    { object: doorHinge, restPos: doorHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.22) },
    { object: bags, restPos: bags.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.28) },
  );
  return root;
}

/**
 * #127 — Pneumatic Drive-Thru Tube Console & Carrier Pods (1.12 x 1.98 x 0.62m)
 */
function buildPneumaticDriveThruTerminal(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit11_127_Pneumatic_DriveThru';

  const W = 1.12;
  const counterY = 0.88;
  const H = 1.98;
  const D = 0.58;

  // 1. Cherry & Brass Pneumatic Blower Base Cabinet + Control Deck + Overhead Manifold Header
  const cab = new THREE.Group();
  cab.name = 'Pneumatic_Base_Cabinet';
  addPart(cab, createChamferedBoxGeometry(W, 0.05, D, 0.004, 2), mats.wsGoldBrass, 'Pneumatic_Plinth', [0, 0.025, 0]);
  addPart(cab, createChamferedBoxGeometry(W - 0.02, counterY - 0.05, D - 0.04, 0.005, 2), mats.wsCherryWood, 'Pneumatic_LowerCab', [0, 0.05 + (counterY - 0.05) * 0.5, 0]);
  addPart(cab, createBullnoseCountertopGeometry(W + 0.04, 0.04, D + 0.04, 0.014), mats.wsCreamMarble, 'Pneumatic_Worktop', [0, counterY + 0.02, 0]);
  // Angled lane control deck
  addPart(cab, createAngledWedgeHousingGeometry(0.68, 0.08, 0.22, 0.04, 0.005), mats.darkAnodizedMetal, 'Pneumatic_ControlDeck', [0, counterY + 0.08, 0.14]);
  addPart(cab, createBeveledDecalCardGeometry(0.62, 0.16, 0.003, 0.001), options.switchesActive ? mats.wsDriveThruConsoleMat : mats.consolePianoBlack, 'Pneumatic_ConsoleLCD', [0, counterY + 0.098, 0.155], [-0.95, 0, 0]);
  // Overhead steel ceiling manifold & twin structural bronze-and-cherry riser stanchions
  addPart(cab, createChamferedBoxGeometry(W - 0.08, 0.14, 0.34, 0.006, 2), mats.wsCrimsonEnamel, 'Pneumatic_CeilingManifold', [0, H - 0.07, -0.06]);
  addPart(cab, createChamferedBoxGeometry(W - 0.12, 0.02, 0.36, 0.003, 1), mats.wsGoldBrass, 'Pneumatic_ManifoldTrim', [0, H - 0.145, -0.06]);
  const stanchionH = H - counterY - 0.16;
  for (const sx of [-0.45, 0.45]) {
    const side = sx > 0 ? 'R' : 'L';
    addPart(cab, createChamferedBoxGeometry(0.068, 0.032, 0.095, 0.003, 1), mats.wsAntiqueBronze, `Pneumatic_StanchionBase_${side}`, [sx, counterY + 0.056, -0.17]);
    addPart(cab, createChamferedBoxGeometry(0.056, stanchionH, 0.078, 0.004, 2), mats.wsCherryWood, `Pneumatic_Stanchion_${side}`, [sx, counterY + 0.04 + stanchionH * 0.5, -0.17]);
    addPart(cab, createChamferedBoxGeometry(0.068, 0.032, 0.095, 0.003, 1), mats.wsGoldBrass, `Pneumatic_StanchionCap_${side}`, [sx, H - 0.155, -0.17]);
  }
  root.add(cab);

  // 2. Twin Vertical Hollow Acrylic Pneumatic Vacuum Tubes + Curved Stainless Elbows + Support Struts
  const tubes = new THREE.Group();
  tubes.name = 'Pneumatic_Acrylic_Tubes';
  for (const [idx, lx] of [[-0.28], [0.28]].map((a, i) => [i + 1, a[0]] as const)) {
    // Receiving station boot collar on marble deck
    addPart(tubes, createLathedBeveledCylinder(0.082, 0.16, 0.004, 24), mats.wsGoldBrass, `Lane${idx}_BootCollar`, [lx, counterY + 0.04, -0.06]);
    addPart(tubes, createHollowLathedCylinder(0.074, 0.066, 0.88, 0.002, 24), mats.temperedGlass, `Lane${idx}_AcrylicTube`, [lx, counterY + 0.20, -0.06], [0, 0, 0], false, false);
    addPart(tubes, createHollowLathedCylinder(0.084, 0.068, 0.04, 0.003, 24), mats.wsAntiqueBronze, `Lane${idx}_MidBracket`, [lx, counterY + 0.62, -0.06]);
    addPart(tubes, createChamferedBoxGeometry(0.044, 0.036, 0.12, 0.003, 1), mats.wsAntiqueBronze, `Lane${idx}_WallTieStrut`, [lx, counterY + 0.64, -0.12]);
    addPart(tubes, createLathedBeveledCylinder(0.082, 0.12, 0.004, 24), mats.scuffedStainless, `Lane${idx}_HeaderCoupler`, [lx, H - 0.22, -0.06]);
    const elbow = createCurvedWireGeometry(
      [
        [lx, H - 0.13, -0.06],
        [lx, H - 0.02, -0.06],
        [lx, H + 0.02, -0.11],
        [lx, H - 0.03, -0.17],
      ],
      0.034,
      16,
      12,
    );
    addPart(tubes, elbow, mats.scuffedStainless, `Lane${idx}_ReturnElbow`);
    addPart(tubes, createLathedBeveledCylinder(0.014, 0.012, 0.002, 14), options.switchesActive ? (idx === 1 ? mats.ledGreenActive : mats.ledAmberActive) : mats.ledDimIdle, `Lane${idx}_StatusLED`, [lx, counterY + 0.14, 0.019], [Math.PI * 0.5, 0, 0]);
  }
  root.add(tubes);

  // 3. Hinged Front Blower Access Hatch (`Pneumatic_ServiceDoor_Hinge`)
  const hatch = new THREE.Group();
  hatch.name = 'Pneumatic_ServiceDoor_Hinge';
  hatch.position.set(-0.32, 0.44, D * 0.5 - 0.018);
  addPart(hatch, createChamferedBoxGeometry(0.64, 0.68, 0.026, 0.004, 2), mats.wsCrimsonEnamel, 'Pneumatic_HatchSlab', [0.32, 0, 0]);
  for (let v = 0; v < 3; v++) {
    addPart(hatch, createChamferedBoxGeometry(0.40, 0.016, 0.012, 0.002, 1), mats.wsAntiqueBronze, `Pneumatic_Louver_${v + 1}`, [0.32, -0.18 + v * 0.044, 0.014]);
  }
  addPart(hatch, createLathedBeveledCylinder(0.042, 0.018, 0.003, 18), mats.wsGoldBrass, 'Pneumatic_GaugeBezel', [0.32, 0.16, 0.012], [Math.PI * 0.5, 0, 0]);
  addPart(hatch, createLathedBeveledCylinder(0.032, 0.006, 0.001, 16), mats.wsCreamMarble, 'Pneumatic_GaugeDial', [0.32, 0.16, 0.026], [Math.PI * 0.5, 0, 0]);
  addPart(hatch, createTubularHandleGeometry(0.11, 0.022, 0.005), mats.wsGoldBrass, 'Pneumatic_HatchHandle', [0.56, 0, 0.012], [0, 0, Math.PI * 0.5]);
  root.add(hatch);

  hingedSet.add(hatch);
  hingedParts.push({
    group: hatch,
    axis: 'y',
    closedRad: 0,
    openRad: -1.55,
    closedPos: hatch.position.clone(),
  });
  if (options.doorOpen) hatch.rotation.y = -1.55;

  // 4. Twin Cash-Filled Hollow Cylindrical Pneumatic Carrier Pods (`Pneumatic_Pod_Lane1`, `Pneumatic_Pod_Lane2`)
  const pods: THREE.Group[] = [];
  if (options.showReferenceContext) {
    for (const [idx, lx, py] of [[1, -0.28, counterY + 0.26], [2, 0.28, counterY + 0.58]] as const) {
      const pod = new THREE.Group();
      pod.name = `Pneumatic_Pod_Lane${idx}`;
      pod.position.set(lx, py, -0.06);
      addPart(pod, createLathedBeveledCylinder(0.056, 0.024, 0.003, 20), mats.wsCrimsonEnamel, `Pod${idx}_BottomFeltRing`, [0, 0, 0]);
      addPart(pod, createLathedBeveledCylinder(0.060, 0.010, 0.002, 20), mats.polymerBlack, `Pod${idx}_BottomWearBand`, [0, 0.020, 0]);
      addPart(pod, createHollowLathedCylinder(0.052, 0.045, 0.16, 0.002, 20), mats.temperedGlass, `Pod${idx}_ClearBody`, [0, 0.024, 0], [0, 0, 0], false, false);
      addPart(pod, createLathedBeveledCylinder(0.060, 0.010, 0.002, 20), mats.polymerBlack, `Pod${idx}_TopWearBand`, [0, 0.178, 0]);
      addPart(pod, createLathedBeveledCylinder(0.056, 0.024, 0.003, 20), mats.wsGoldBrass, `Pod${idx}_TopCap`, [0, 0.184, 0]);
      addPart(pod, createChamferedBoxGeometry(0.012, 0.028, 0.018, 0.002, 1), mats.wsGoldBrass, `Pod${idx}_ClaspLatch`, [0.054, 0.184, 0]);
      addCashBundle(pod, mats, `Pod${idx}_CashRoll`, [0, 0.09, 0], [Math.PI * 0.5, 0, 0]);
      root.add(pod);
      pods.push(pod);
    }
  }

  explodableParts.push(
    { object: tubes, restPos: tubes.position.clone(), explodeOffset: new THREE.Vector3(0, 0.20, 0) },
    { object: hatch, restPos: hatch.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.22) },
    ...pods.map((p, idx) => ({
      object: p,
      restPos: p.position.clone(),
      explodeOffset: new THREE.Vector3(idx === 0 ? -0.18 : 0.18, 0.12, 0.22),
    })),
  );
  return root;
}

/**
 * #131 — Crimson Heritage Monument Wall & Digital Rate Totem (1.92 x 2.18 x 0.24m)
 */
function buildHeritageBrandWallTotem(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit11_131_Heritage_WallTotem';

  // 1. Cherry Acoustic Slat Wall Backing & Cream Marble Lower Plinth
  const wall = new THREE.Group();
  wall.name = 'HeritageWall_Cherry_Slats';
  addPart(wall, createChamferedBoxGeometry(1.36, 0.12, 0.16, 0.005, 2), mats.wsCreamMarble, 'HeritageWall_MarbleBase', [-0.26, 0.06, 0]);
  addPart(wall, createChamferedBoxGeometry(1.34, 2.04, 0.08, 0.005, 2), mats.wsAntiqueBronze, 'HeritageWall_Backboard', [-0.26, 1.14, -0.02]);
  for (let i = 0; i < 16; i++) {
    addPart(wall, createChamferedBoxGeometry(0.036, 1.98, 0.034, 0.003, 1), mats.wsCherryWood, `HeritageWall_Slat_${i + 1}`, [-0.88 + i * 0.082, 1.14, 0.028]);
  }
  root.add(wall);

  // 2. Backlit Crimson Brand Plaque & 3D Brass Stagecoach Crest + Gold Picture Sconces
  const crest = new THREE.Group();
  crest.name = 'WS_BrandCrest_Medallion';
  addPart(crest, createChamferedBoxGeometry(0.98, 0.56, 0.044, 0.008, 2), mats.wsCrimsonEnamel, 'Crest_CrimsonSlab', [-0.26, 1.48, 0.064]);
  addPart(crest, createChamferedBoxGeometry(0.94, 0.52, 0.014, 0.002, 1), options.switchesActive ? mats.wsCrimsonGlow : mats.ledDimIdle, 'Crest_HaloGlow', [-0.26, 1.48, 0.044], [0, 0, 0], false, false);
  addPart(crest, createBeveledDecalCardGeometry(0.92, 0.36, 0.004, 0.001), mats.wsBrandCrestMat, 'Crest_BrandBanner', [-0.26, 1.48, 0.089]);
  addWesternStageCrest(crest, mats, 'Crest_TopMedallion', [-0.26, 1.88, 0.043], 0.11, 0.014);
  for (const sx of [-0.62, 0.10]) {
    const side = sx > 0 ? 'R' : 'L';
    addPart(crest, createChamferedBoxGeometry(0.058, 0.038, 0.014, 0.003, 1), mats.wsGoldBrass, `Crest_SconceRose_${side}`, [sx, 1.80, 0.045]);
    for (const ax of [-0.048, 0.048]) {
      addPart(
        crest,
        createCurvedWireGeometry(
          [
            [sx + ax * 0.35, 1.80, 0.048],
            [sx + ax * 0.72, 1.84, 0.092],
            [sx + ax, 1.83, 0.145],
          ],
          0.0045,
          10,
          8,
        ),
        mats.wsGoldBrass,
        `Crest_SconceArm_${side}_${ax > 0 ? 'R' : 'L'}`,
      );
    }
    addPart(crest, createArchSconceHoodGeometry(0.22, 0.038, 0.064), mats.wsGoldBrass, `Crest_Sconce_${side}`, [sx, 1.805, 0.152]);
    const diff = createLathedBeveledCylinder(0.007, 0.18, 0.002, 10);
    diff.rotateZ(Math.PI * 0.5);
    addPart(crest, diff, options.switchesActive ? mats.ledAmberActive : mats.ledDimIdle, `Crest_SconceBulb_${side}`, [sx + 0.09, 1.812, 0.152], [0, 0, 0], false, false);
  }
  root.add(crest);

  // 3. Freestanding Digital Rate & CD Offer Display Totem (x = +0.68)
  const totem = new THREE.Group();
  totem.name = 'WS_Digital_Rate_Totem';
  addPart(totem, createChamferedBoxGeometry(0.54, 0.08, 0.24, 0.005, 2), mats.wsGoldBrass, 'RateTotem_Plinth', [0.68, 0.04, 0.02]);
  addPart(totem, createChamferedBoxGeometry(0.50, 1.72, 0.12, 0.006, 2), mats.wsCreamMarble, 'RateTotem_MarbleColumn', [0.68, 0.94, 0.02]);
  addPart(totem, createChamferedBoxGeometry(0.44, 0.72, 0.024, 0.004, 2), mats.wsAntiqueBronze, 'RateTotem_ScreenBezel', [0.68, 1.32, 0.086]);
  addPart(totem, createBeveledDecalCardGeometry(0.40, 0.66, 0.003, 0.001), options.switchesActive ? mats.wsRateBoardMat : mats.consolePianoBlack, 'RateTotem_DigitalBoard', [0.68, 1.32, 0.10]);
  addPart(totem, createBeveledDecalCardGeometry(0.36, 0.09, 0.003, 0.001), mats.wsBrandCrestMat, 'RateTotem_FooterBadge', [0.68, 0.62, 0.081]);
  root.add(totem);

  explodableParts.push(
    { object: crest, restPos: crest.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.18) },
    { object: totem, restPos: totem.position.clone(), explodeOffset: new THREE.Vector3(0.22, 0, 0.12) },
  );
  return root;
}

export function buildKit11Asset(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
): BuiltDetroitAsset {
  const hingedParts: HingedPartSpec[] = [];
  const explodableParts: ExplodablePartSpec[] = [];
  const hingedSet = new Set<THREE.Object3D>();
  let root: THREE.Group;

  switch (assetId) {
    case 'kit11_124_western_twin_teller_counter':
      root = buildWesternTwinTellerCounter(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit11_125_crimson_brass_atm_kiosk':
      root = buildCrimsonBrassAtmKiosk(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit11_126_lobby_coin_counter_kiosk':
      root = buildLobbyCoinCounterKiosk(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit11_127_pneumatic_drive_thru_terminal':
      root = buildPneumaticDriveThruTerminal(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit11_128_armored_mantrap_security_door':
      root = buildArmoredMantrapSecurityDoor(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit11_129_brass_vault_day_gate':
      root = buildBrassVaultDayGate(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit11_130_loan_manager_cherry_desk':
      root = buildLoanManagerCherryDesk(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit11_131_heritage_brand_wall_totem':
      root = buildHeritageBrandWallTotem(mats, options, explodableParts);
      break;
    case 'kit11_132_coin_bag_cash_handtruck':
      root = buildCoinBagCashHandtruck(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit11_133_cit_armored_courier_locker':
      root = buildCitArmoredCourierLocker(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    default:
      root = buildWesternTwinTellerCounter(mats, options, hingedParts, explodableParts, hingedSet);
      break;
  }

  if (options.explodeAmount > 0.001) {
    for (const part of explodableParts) {
      part.object.position.copy(part.restPos).addScaledVector(part.explodeOffset, options.explodeAmount);
    }
  }

  return finalizeBuiltDetroitAsset(assetId, root, hingedParts, explodableParts, hingedSet);
}
