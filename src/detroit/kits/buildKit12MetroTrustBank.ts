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
  finalizePbrGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import { addCashBundle } from './buildKit9BackOffice';
import {
  addMetropolitanTrustCrest,
  buildMetroArmoredVaultCageGate,
  buildMetroCheckWritingLectern,
  buildMetroMarbleAtmKiosk,
  buildMetroPrivateWealthDesk,
  buildMetroSecurityCamera,
} from './buildKit12MetroTrustVaultTech';

/**
 * #134 — Metropolitan Trust Main Teller Desk (2.40 x 1.82 x 0.86m)
 */
function buildMetroMainTellerDesk(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit12_134_MetroTrust_MainTellerDesk';

  const W = 2.40;
  const counterH = 1.04;
  const D = 0.84;

  // 1. Nero Marquina Marble + Fluted Smoked-Walnut Colonnade Desk + Ivory Calacatta Bullnose Deck
  const base = new THREE.Group();
  base.name = 'MT_Teller_MarbleAndWalnut_Base';
  addPart(base, createChamferedBoxGeometry(W - 0.04, 0.08, D - 0.06, 0.004, 2), mats.mtChampagneGold, 'MT_Teller_GoldKickPlinth', [0, 0.04, 0]);
  addPart(base, createChamferedBoxGeometry(W, counterH - 0.12, D - 0.14, 0.006, 2), mats.mtSmokedWalnut, 'MT_Teller_WalnutCore', [0, 0.08 + (counterH - 0.12) * 0.5, 0]);

  const frontZ = (D - 0.14) * 0.5;
  // Twin emerald recessed teller bays + center Nero Marquina marble emblem column
  for (const bx of [-0.76, 0.76]) {
    addPart(base, createChamferedBoxGeometry(0.74, counterH - 0.28, 0.022, 0.004, 2), mats.mtEmeraldEnamel, `MT_Teller_EmeraldBay_${bx > 0 ? 'R' : 'L'}`, [bx, 0.52, frontZ + 0.008]);
    addPart(base, createHollowBeveledFrameGeometry(0.70, counterH - 0.34, 0.012, 0.022, 0.002, 0.003), mats.mtChampagneGold, `MT_Teller_BayTrim_${bx > 0 ? 'R' : 'L'}`, [bx, 0.52, frontZ + 0.020]);
    addMetropolitanTrustCrest(base, mats, `MT_Teller_Crest_${bx > 0 ? 'R' : 'L'}`, [bx, 0.53, frontZ + 0.026], 0.092, 0.012);
  }
  // Center Nero Marquina architectural pier & fluted brass pilasters separating stations
  addPart(base, createChamferedBoxGeometry(0.60, counterH - 0.24, 0.028, 0.005, 2), mats.mtBlackMarble, 'MT_Teller_CenterMarblePier', [0, 0.52, frontZ + 0.010]);
  addPart(base, createBeveledDecalCardGeometry(0.50, 0.18, 0.004, 0.001), mats.mtBrandPlaqueMat, 'MT_Teller_CenterPlaque', [0, 0.56, frontZ + 0.025]);
  for (const px of [-W * 0.5 + 0.04, -0.34, 0.34, W * 0.5 - 0.04]) {
    addPart(base, createChamferedBoxGeometry(0.036, counterH - 0.14, 0.030, 0.003, 1), mats.mtChampagneGold, `MT_Teller_Pilaster_${Math.round(px * 100)}`, [px, 0.52, frontZ + 0.012]);
  }
  addPart(base, createChamferedBoxGeometry(W - 0.12, 0.014, 0.012, 0.002, 1), options.switchesActive ? mats.mtChampagneGlow : mats.ledDimIdle, 'MT_Teller_UnderCounterLED', [0, 0.94, frontZ + 0.005], [0, 0, 0], false, false);

  // Thick Ivory Calacatta marble bullnose top + twin champagne/gunmetal recessed deal trays
  addPart(base, createBullnoseCountertopGeometry(W + 0.04, 0.044, D, 0.016), mats.mtIvoryMarble, 'MT_Teller_MarbleDeck', [0, counterH - 0.022, 0]);
  for (const bx of [-0.62, 0.62]) {
    addPart(base, createChamferedBoxGeometry(0.40, 0.014, 0.22, 0.003, 2), mats.mtChampagneGold, `MT_DealTray_Collar_${bx > 0 ? 'R' : 'L'}`, [bx, counterH + 0.003, 0.07]);
    addPart(base, createChamferedBoxGeometry(0.34, 0.006, 0.16, 0.002, 1), mats.mtGunmetalIron, `MT_DealTray_Well_${bx > 0 ? 'R' : 'L'}`, [bx, counterH + 0.009, 0.07]);
  }
  root.add(base);

  // 2. Satin Champagne-Gold & Gunmetal Ballistic Bandit Glass Canopy (`MT_Teller_BanditGlass_Canopy`)
  const canopy = new THREE.Group();
  canopy.name = 'MT_Teller_BanditGlass_Canopy';
  for (const mx of [-W * 0.5 + 0.08, 0, W * 0.5 - 0.08]) {
    addPart(canopy, createChamferedBoxGeometry(0.056, 0.70, 0.056, 0.005, 2), mats.mtGunmetalIron, `MT_GlassPost_${Math.round(mx * 100)}`, [mx, counterH + 0.35, 0.07]);
    addPart(canopy, createChamferedBoxGeometry(0.072, 0.028, 0.072, 0.003, 1), mats.mtChampagneGold, `MT_GlassPostCollar_${Math.round(mx * 100)}`, [mx, counterH + 0.018, 0.07]);
  }
  addPart(canopy, createChamferedBoxGeometry(W - 0.08, 0.048, 0.064, 0.005, 2), mats.mtChampagneGold, 'MT_Teller_HeaderBeam', [0, counterH + 0.695, 0.07]);
  addPart(canopy, createChamferedBoxGeometry(0.92, 0.115, 0.030, 0.004, 2), mats.mtGunmetalIron, 'MT_Teller_SignHousing', [0, counterH + 0.74, 0.07]);
  addPart(canopy, createBeveledDecalCardGeometry(0.88, 0.092, 0.003, 0.001), options.switchesActive ? mats.mtTellerHeaderMat : mats.mtEmeraldEnamel, 'MT_Teller_CanopyBanner', [0, counterH + 0.74, 0.088]);

  for (const bx of [-0.60, 0.60]) {
    addPart(canopy, createBeveledGlassPanelGeometry(1.02, 0.60, 0.018, 0.003), mats.temperedGlass, `MT_BallisticGlass_${bx > 0 ? 'R' : 'L'}`, [bx, counterH + 0.38, 0.07], [0, 0, 0], false, false);
    const speak = createHollowLathedCylinder(0.056, 0.036, 0.024, 0.003, 24);
    speak.rotateX(Math.PI * 0.5);
    addPart(canopy, speak, mats.mtChampagneGold, `MT_SpeakThru_${bx > 0 ? 'R' : 'L'}`, [bx, counterH + 0.38, 0.058]);
  }
  root.add(canopy);

  // 3. Sliding Teller Cash Drawer (`MT_Teller_CashDrawer_Hinge`) + Bait-Money Alarm Drawer (`MT_Teller_BaitDrawer_Hinge`)
  const cashDrawer = new THREE.Group();
  cashDrawer.name = 'MT_Teller_CashDrawer_Hinge';
  cashDrawer.position.set(-0.62, counterH - 0.13, -0.14);
  addPart(cashDrawer, createChamferedBoxGeometry(0.50, 0.10, 0.024, 0.004, 2), mats.mtSmokedWalnut, 'MT_CashDrawer_Face', [0, 0, -0.172]);
  addPart(cashDrawer, createTubularHandleGeometry(0.19, 0.022, 0.0055), mats.mtChampagneGold, 'MT_CashDrawer_Pull', [0, 0.014, -0.182], [0, Math.PI, 0]);
  addPart(cashDrawer, createChamferedBoxGeometry(0.48, 0.014, 0.36, 0.002, 1), mats.darkAnodizedMetal, 'MT_CashDrawer_Tray', [0, -0.042, 0]);
  addPart(cashDrawer, createChamferedBoxGeometry(0.48, 0.072, 0.014, 0.002, 1), mats.darkAnodizedMetal, 'MT_CashDrawer_BackWall', [0, -0.008, 0.173]);
  for (const sx of [-0.233, 0.233]) {
    addPart(cashDrawer, createChamferedBoxGeometry(0.014, 0.072, 0.35, 0.002, 1), mats.darkAnodizedMetal, `MT_CashDrawer_Side_${sx > 0 ? 'R' : 'L'}`, [sx, -0.008, 0]);
  }
  for (const dx of [-0.075, 0.075]) {
    addPart(cashDrawer, createChamferedBoxGeometry(0.010, 0.056, 0.32, 0.001, 1), mats.polymerBlack, `MT_CashDrawer_Divider_${dx > 0 ? 'R' : 'L'}`, [dx, -0.012, 0]);
  }
  for (let b = 0; b < 3; b++) {
    addCashBundle(cashDrawer, mats, `MT_CashDrawer_Bundle_${b + 1}`, [-0.15 + b * 0.15, -0.020, 0], [0, Math.PI * 0.5, 0]);
  }
  root.add(cashDrawer);

  const baitDrawer = new THREE.Group();
  baitDrawer.name = 'MT_Teller_BaitDrawer_Hinge';
  baitDrawer.position.set(0.62, counterH - 0.13, -0.14);
  addPart(baitDrawer, createChamferedBoxGeometry(0.50, 0.10, 0.024, 0.004, 2), mats.mtSmokedWalnut, 'MT_BaitDrawer_Face', [0, 0, -0.172]);
  addPart(baitDrawer, createTubularHandleGeometry(0.19, 0.022, 0.0055), mats.mtChampagneGold, 'MT_BaitDrawer_Pull', [0, 0.014, -0.182], [0, Math.PI, 0]);
  addPart(baitDrawer, createChamferedBoxGeometry(0.48, 0.014, 0.36, 0.002, 1), mats.darkAnodizedMetal, 'MT_BaitDrawer_Tray', [0, -0.042, 0]);
  addPart(baitDrawer, createChamferedBoxGeometry(0.48, 0.072, 0.014, 0.002, 1), mats.darkAnodizedMetal, 'MT_BaitDrawer_BackWall', [0, -0.008, 0.173]);
  for (const sx of [-0.233, 0.233]) {
    addPart(baitDrawer, createChamferedBoxGeometry(0.014, 0.072, 0.35, 0.002, 1), mats.darkAnodizedMetal, `MT_BaitDrawer_Side_${sx > 0 ? 'R' : 'L'}`, [sx, -0.008, 0]);
  }
  for (const dx of [-0.075, 0.075]) {
    addPart(baitDrawer, createChamferedBoxGeometry(0.010, 0.056, 0.32, 0.001, 1), mats.polymerBlack, `MT_BaitDrawer_Divider_${dx > 0 ? 'R' : 'L'}`, [dx, -0.012, 0]);
  }
  addPart(baitDrawer, createChamferedBoxGeometry(0.14, 0.018, 0.075, 0.002, 1), mats.ledRedActive, 'MT_BaitClip_Sensor', [0, -0.022, -0.02]);
  addCashBundle(baitDrawer, mats, 'MT_BaitDrawer_Cash_1', [-0.14, -0.020, 0], [0, Math.PI * 0.5, 0]);
  addCashBundle(baitDrawer, mats, 'MT_BaitDrawer_Cash_2', [0.14, -0.020, 0], [0, Math.PI * 0.5, 0]);
  root.add(baitDrawer);

  for (const dr of [cashDrawer, baitDrawer]) {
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

  // 4. Dual POS Terminals, Keyboards, Ergonomic Mice, Printers, PIN Pads & Deal-Tray Cash (`MT_Teller_POS_And_DealLoot`)
  const tech = new THREE.Group();
  tech.name = 'MT_Teller_POS_And_DealLoot';
  if (options.showReferenceContext) {
    for (const bx of [-0.62, 0.62]) {
      const side = bx > 0 ? 'R' : 'L';
      addPart(tech, createChamferedBoxGeometry(0.14, 0.014, 0.12, 0.003, 1), mats.mtGunmetalIron, `MT_POS_Stand_${side}`, [bx - 0.18, counterH + 0.007, -0.16]);
      addPart(tech, createLathedBeveledCylinder(0.012, 0.13, 0.002, 12), mats.mtChampagneGold, `MT_POS_Neck_${side}`, [bx - 0.18, counterH + 0.012, -0.16]);
      addPart(tech, createChamferedBoxGeometry(0.068, 0.068, 0.022, 0.003, 1), mats.mtGunmetalIron, `MT_POS_Vesa_${side}`, [bx - 0.18, counterH + 0.17, -0.132], [0.10, Math.PI, 0]);
      addPart(tech, createChamferedBoxGeometry(0.36, 0.23, 0.018, 0.004, 2), mats.polymerBlack, `MT_POS_Bezel_${side}`, [bx - 0.18, counterH + 0.19, -0.14], [0.10, Math.PI, 0]);
      addPart(tech, createBeveledDecalCardGeometry(0.33, 0.20, 0.002, 0.001), options.switchesActive ? mats.mtTellerScreenMat : mats.consolePianoBlack, `MT_POS_Display_${side}`, [bx - 0.18, counterH + 0.19, -0.151], [0.10, Math.PI, 0]);
      addPart(tech, createChamferedBoxGeometry(0.014, 0.005, 0.006, 0.001, 1), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, `MT_POS_PowerLED_${side}`, [bx - 0.32, counterH + 0.088, -0.142], [0, 0, 0], false, false);
      addPart(tech, createSculptedKeyboardGeometry(0.28, 0.017, 0.105), mats.polymerBlack, `MT_Teller_Keyboard_${side}`, [bx + 0.08, counterH, -0.25], [0, Math.PI, 0]);
      addPart(tech, createErgonomicMouseGeometry(0.056, 0.030, 0.098), mats.polymerBlack, `MT_Teller_Mouse_${side}`, [bx + 0.28, counterH, -0.25], [0, Math.PI, 0]);
      addPart(tech, createSculptedPrinterBodyGeometry(0.11, 0.092, 0.13), mats.mtGunmetalIron, `MT_Receipt_Printer_${side}`, [bx + 0.25, counterH, -0.08], [0, Math.PI, 0]);
      addPart(tech, createChamferedBoxGeometry(0.070, 0.008, 0.012, 0.001, 1), mats.mtChampagneGold, `MT_Printer_FeedSlot_${side}`, [bx + 0.25, counterH + 0.068, -0.118]);
      addPart(tech, createChamferedBoxGeometry(0.056, 0.034, 0.003, 0.001, 1), mats.officePaperWhite, `MT_Printer_ReceiptSlip_${side}`, [bx + 0.25, counterH + 0.076, -0.132], [-0.45, 0, 0]);
      addPart(tech, createChamferedBoxGeometry(0.012, 0.006, 0.006, 0.001, 1), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, `MT_Printer_StatusLED_${side}`, [bx + 0.215, counterH + 0.054, -0.145], [0, 0, 0], false, false);
      addPart(tech, createAngledWedgeHousingGeometry(0.11, 0.044, 0.15, 0.025, 0.004), mats.mtGunmetalIron, `MT_ClientPinPad_${side}`, [bx + 0.26, counterH + 0.022, 0.24]);
      addCashBundle(tech, mats, `MT_DealTray_Cash_${side}`, [bx, counterH + 0.022, 0.07], [0, 0.08, 0]);
    }
  }
  root.add(tech);

  explodableParts.push(
    { object: canopy, restPos: canopy.position.clone(), explodeOffset: new THREE.Vector3(0, 0.22, 0) },
    { object: cashDrawer, restPos: cashDrawer.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.32) },
    { object: baitDrawer, restPos: baitDrawer.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.32) },
    { object: tech, restPos: tech.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, -0.10) },
  );

  return root;
}

/**
 * #135 — Metropolitan Trust Biometric Security Gate (1.56 x 2.24 x 0.48m)
 */
function buildMetroSecurityGate(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit12_135_MetroTrust_SecurityGate';

  const W = 1.56;
  const H = 2.24;
  const D = 0.32;

  // 1. Forged Gunmetal-Iron & Nero Marble Security Portal (`MT_SecurityGate_IronPortal`)
  const portal = new THREE.Group();
  portal.name = 'MT_SecurityGate_IronPortal';
  addPart(portal, createChamferedBoxGeometry(W, 0.042, D + 0.04, 0.004, 2), mats.mtGunmetalIron, 'MT_SecurityGate_Threshold', [0, 0.021, 0]);
  for (let i = 0; i < 4; i++) {
    addPart(portal, createChamferedBoxGeometry(W - 0.40, 0.006, 0.014, 0.001, 1), mats.mtChampagneGold, `MT_SecurityGate_Tread_${i + 1}`, [0, 0.043, -0.075 + i * 0.05]);
  }
  addPart(portal, createChamferedBoxGeometry(W - 0.50, 0.006, 0.012, 0.001, 1), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'MT_SecurityGate_ThresholdStripLED', [0, 0.043, 0.115], [0, 0, 0], false, false);

  // Outer gunmetal columns, inner hinge piers & upper transom beam creating true open frosted-glass side-lite bays
  for (const sx of [-1, 1]) {
    addPart(portal, createChamferedBoxGeometry(0.088, H - 0.042, D, 0.005, 2), mats.mtGunmetalIron, `MT_SecurityGate_OuterCol_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.044), 0.042 + (H - 0.042) * 0.5, 0]);
    addPart(portal, createChamferedBoxGeometry(0.014, H - 0.24, 0.048, 0.002, 1), mats.mtChampagneGold, `MT_SecurityGate_OuterSideAccent_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 + 0.002), 1.08, 0]);
    addPart(portal, createChamferedBoxGeometry(0.078, H - 0.28, D - 0.04, 0.005, 2), mats.mtGunmetalIron, `MT_SecurityGate_InnerPier_${sx > 0 ? 'R' : 'L'}`, [sx * 0.525, 0.042 + (H - 0.28) * 0.5, 0]);
    addPart(portal, createChamferedBoxGeometry(0.028, H - 0.30, D, 0.003, 1), mats.mtBlackMarble, `MT_SecurityGate_MarbleTrim_${sx > 0 ? 'R' : 'L'}`, [sx * 0.486, 0.042 + (H - 0.30) * 0.5, 0]);
    // Open frosted privacy side-lite bay (between outer col at +-0.736 and inner pier at +-0.525 -> center +-0.63)
    addPart(portal, createBeveledGlassPanelGeometry(0.145, 1.80, 0.016, 0.002), mats.mtFrostedGlass, `MT_SecurityGate_SideLite_${sx > 0 ? 'R' : 'L'}`, [sx * 0.63, 0.99, 0], [0, 0, 0], false, false);
    addPart(portal, createChamferedBoxGeometry(0.156, 0.026, 0.042, 0.003, 1), mats.mtChampagneGold, `MT_SecurityGate_SideCapTop_${sx > 0 ? 'R' : 'L'}`, [sx * 0.63, 1.90, 0]);
    addPart(portal, createChamferedBoxGeometry(0.156, 0.026, 0.042, 0.003, 1), mats.mtChampagneGold, `MT_SecurityGate_SideCapBot_${sx > 0 ? 'R' : 'L'}`, [sx * 0.63, 0.068, 0]);
  }
  addPart(portal, createChamferedBoxGeometry(W - 0.12, 0.28, D, 0.006, 2), mats.mtGunmetalIron, 'MT_SecurityGate_TopHeader', [0, H - 0.14, 0]);
  addPart(portal, createChamferedBoxGeometry(W - 0.10, 0.024, D + 0.02, 0.003, 1), mats.mtChampagneGold, 'MT_SecurityGate_HeaderCrown', [0, H - 0.012, 0]);
  // Overhead backlit transom header (`METROPOLITAN TRUST · SECURITY GATE`)
  addPart(portal, createChamferedBoxGeometry(W - 0.32, 0.16, 0.028, 0.004, 2), mats.mtEmeraldEnamel, 'MT_SecurityGate_TransomFrame', [0, H - 0.15, D * 0.5 + 0.008]);
  addPart(portal, createBeveledDecalCardGeometry(W - 0.36, 0.125, 0.003, 0.001), options.switchesActive ? mats.mtSecurityGateSignMat : mats.polymerBlack, 'MT_SecurityGate_TransomSign', [0, H - 0.15, D * 0.5 + 0.024]);

  // Overhead twin security beacons (`MT_GateBeacon_L`, `MT_GateBeacon_R`) with protective brass cage guard rings
  for (const sx of [-1, 1]) {
    const side = sx > 0 ? 'R' : 'L';
    addPart(portal, createLathedBeveledCylinder(0.032, 0.018, 0.003, 16), mats.mtGunmetalIron, `MT_GateBeaconBase_${side}`, [sx * 0.50, H, 0]);
    addPart(portal, createHollowLathedCylinder(0.034, 0.028, 0.046, 0.002, 16), mats.mtChampagneGold, `MT_GateBeaconGuard_${side}`, [sx * 0.50, H + 0.010, 0]);
    addPart(portal, createLathedBeveledCylinder(0.024, 0.044, 0.006, 16), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, `MT_GateBeaconDome_${side}`, [sx * 0.50, H + 0.018, 0], [0, 0, 0], false, false);
  }
  root.add(portal);

  // 2. Dual Motorized Frosted-Glass & Champagne-Brass Gate Wings (`MT_GateWing_L_Hinge`, `MT_GateWing_R_Hinge`)
  const clearSpan = 1.00;
  const wingW = clearSpan * 0.5 - 0.012;
  const wingH = 1.66;
  const wingBaseY = 0.08 + wingH * 0.5;

  const wingL = new THREE.Group();
  wingL.name = 'MT_GateWing_L_Hinge';
  wingL.position.set(-clearSpan * 0.5, wingBaseY, 0.04);

  const wingR = new THREE.Group();
  wingR.name = 'MT_GateWing_R_Hinge';
  wingR.position.set(clearSpan * 0.5, wingBaseY, 0.04);

  for (const [wg, dir, side] of [
    [wingL, 1, 'L'],
    [wingR, -1, 'R'],
  ] as const) {
    // Vertical hinge post column + motorized top/bottom torque caps
    addPart(wg, createLathedBeveledCylinder(0.024, wingH, 0.003, 16), mats.mtGunmetalIron, `MT_WingPost_${side}`, [0, -wingH * 0.5, 0]);
    addPart(wg, createLathedBeveledCylinder(0.032, 0.042, 0.003, 16), mats.mtChampagneGold, `MT_WingTorqueCap_${side}`, [0, wingH * 0.5 - 0.042, 0]);
    // Outer frame rails & inner stile
    addPart(wg, createChamferedBoxGeometry(wingW, 0.042, 0.040, 0.004, 2), mats.mtGunmetalIron, `MT_WingTopRail_${side}`, [dir * wingW * 0.5, wingH * 0.5 - 0.021, 0]);
    addPart(wg, createChamferedBoxGeometry(wingW, 0.042, 0.040, 0.004, 2), mats.mtGunmetalIron, `MT_WingBotRail_${side}`, [dir * wingW * 0.5, -wingH * 0.5 + 0.021, 0]);
    addPart(wg, createChamferedBoxGeometry(0.036, wingH, 0.040, 0.004, 2), mats.mtChampagneGold, `MT_WingMeetStile_${side}`, [dir * (wingW - 0.018), 0, 0]);
    // Lower forest-emerald kick panel + mini Keystone crest
    addPart(wg, createChamferedBoxGeometry(wingW - 0.052, 0.42, 0.026, 0.003, 2), mats.mtEmeraldEnamel, `MT_WingKick_${side}`, [dir * wingW * 0.5, -wingH * 0.5 + 0.24, 0]);
    // Upper frosted acoustic privacy glass blade + vertical champagne bars
    addPart(wg, createBeveledGlassPanelGeometry(wingW - 0.056, wingH - 0.50, 0.016, 0.003), mats.mtFrostedGlass, `MT_WingFrostedGlass_${side}`, [dir * wingW * 0.5, 0.21, 0], [0, 0, 0], false, false);
    if (options.showReferenceContext) {
      for (let b = 1; b <= 3; b++) {
        const bx = dir * (wingW * (b / 4));
        addPart(wg, createLathedBeveledCylinder(0.0085, wingH - 0.52, 0.001, 12), mats.mtChampagneGold, `MT_WingBrassBar_${side}_${b}`, [bx, -0.05, 0]);
      }
    }
    // Satin gold crash handle pull bar
    addPart(wg, createTubularHandleGeometry(0.18, 0.032, 0.008), mats.mtChampagneGold, `MT_WingPullHandle_${side}`, [dir * (wingW - 0.08), -0.02, 0.006], [0, 0, Math.PI * 0.5]);
    root.add(wg);
  }

  hingedSet.add(wingL);
  hingedParts.push({
    group: wingL,
    axis: 'y',
    closedRad: 0,
    openRad: -1.52,
    closedPos: wingL.position.clone(),
  });
  hingedSet.add(wingR);
  hingedParts.push({
    group: wingR,
    axis: 'y',
    closedRad: 0,
    openRad: 1.52,
    closedPos: wingR.position.clone(),
  });
  if (options.doorOpen) {
    wingL.rotation.y = -1.52;
    wingR.rotation.y = 1.52;
  }

  // 3. Dedicated Freestanding Biometric & RFID Security Pedestal (`MT_SecurityGate_BiometricPedestal`)
  const ped = new THREE.Group();
  ped.name = 'MT_SecurityGate_BiometricPedestal';
  ped.position.set(0.72, 0, 0.38);
  addPart(ped, createChamferedBoxGeometry(0.24, 0.028, 0.24, 0.004, 2), mats.mtBlackMarble, 'MT_Pedestal_Plinth', [0, 0.014, 0]);
  for (const bx of [-0.09, 0.09]) {
    for (const bz of [-0.09, 0.09]) {
      const bolt = buildHexBolt(mats, `MT_PedestalBolt_${bx}_${bz}`, 0.007, 0.006, mats.mtChampagneGold);
      bolt.position.set(bx, 0.028, bz);
      ped.add(bolt);
    }
  }
  addPart(ped, createChamferedBoxGeometry(0.15, 1.02, 0.14, 0.006, 2), mats.mtGunmetalIron, 'MT_Pedestal_Shaft', [0, 0.53, 0]);
  for (const sx of [-0.076, 0.076]) {
    addPart(ped, createChamferedBoxGeometry(0.008, 0.88, 0.028, 0.002, 1), mats.mtChampagneGold, `MT_Pedestal_ShaftTrim_${sx > 0 ? 'R' : 'L'}`, [sx, 0.54, 0]);
  }
  addPart(ped, createChamferedBoxGeometry(0.162, 0.020, 0.152, 0.003, 1), mats.mtChampagneGold, 'MT_Pedestal_NeckRing', [0, 1.04, 0]);
  addPart(ped, createAngledWedgeHousingGeometry(0.18, 0.085, 0.22, 0.04, 0.006), mats.mtGunmetalIron, 'MT_Pedestal_ReaderHead', [0, 1.09, 0.02]);
  addPart(ped, createBeveledDecalCardGeometry(0.13, 0.15, 0.004, 0.001), options.switchesActive ? mats.biometricFaceMat : mats.polymerBlack, 'MT_Pedestal_BioPad', [0, 1.12, 0.06], [-0.95, 0, 0]);
  addPart(ped, createLathedBeveledCylinder(0.012, 0.010, 0.002, 14), options.switchesActive ? mats.ledGreenActive : mats.ledRedActive, 'MT_Pedestal_StatusLED', [0.056, 1.06, 0.10], [Math.PI * 0.5, 0, 0]);
  const lock = buildCamLockAssembly(mats, 'MT_Pedestal_ServiceLock', 0.010, 0.016);
  lock.position.set(0, 0.62, 0.068);
  ped.add(lock);
  root.add(ped);

  explodableParts.push(
    { object: wingL, restPos: wingL.position.clone(), explodeOffset: new THREE.Vector3(-0.22, 0, 0.22) },
    { object: wingR, restPos: wingR.position.clone(), explodeOffset: new THREE.Vector3(0.22, 0, 0.22) },
    { object: ped, restPos: ped.position.clone(), explodeOffset: new THREE.Vector3(0.18, 0, 0.24) },
  );

  return root;
}

/**
 * #136 — Metropolitan Trust Brass & Velvet Queue Barrier Set (2.16 x 1.18 x 1.48m)
 */
function buildMetroLobbyQueueBarrier(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit12_136_MetroTrust_QueueBarriers';

  // Four Art-Deco fluted Nero marble & satin champagne-gold stanchions grounded at y = 0
  const posts = new THREE.Group();
  posts.name = 'MT_Stanchion_MarblePosts';
  const postCoords: Array<[number, number]> = [
    [-0.86, -0.44],
    [0.86, -0.44],
    [-0.86, 0.44],
    [0.86, 0.44],
  ];

  postCoords.forEach(([px, pz], idx) => {
    const p = new THREE.Group();
    p.name = `MT_QueuePost_${idx + 1}`;
    p.position.set(px, 0, pz);

    // Weighted stepped Nero marble & champagne base (y = 0 .. 0.076)
    addPart(p, createLathedBeveledCylinder(0.165, 0.022, 0.004, 28), mats.mtGunmetalIron, `MT_PostBaseBottom_${idx + 1}`, [0, 0, 0]);
    addPart(p, createLathedBeveledCylinder(0.145, 0.036, 0.005, 28), mats.mtBlackMarble, `MT_PostBaseMarble_${idx + 1}`, [0, 0.022, 0]);
    addPart(p, createLathedBeveledCylinder(0.095, 0.022, 0.004, 24), mats.mtChampagneGold, `MT_PostBaseCollar_${idx + 1}`, [0, 0.056, 0]);

    // Fluted gunmetal & champagne-brass post shaft
    addPart(p, createLathedBeveledCylinder(0.028, 0.78, 0.002, 20), mats.mtChampagneGold, `MT_PostShaft_${idx + 1}`, [0, 0.076, 0]);
    addPart(p, createLathedBeveledCylinder(0.036, 0.14, 0.003, 20), mats.mtGunmetalIron, `MT_PostMidFlute_${idx + 1}`, [0, 0.42, 0]);
    // 4-way rope receiver ring (y = 0.85) + emerald accent halo ring
    addPart(p, createLathedBeveledCylinder(0.044, 0.044, 0.004, 20), mats.mtChampagneGold, `MT_PostRopeCollar_${idx + 1}`, [0, 0.84, 0]);
    addPart(p, createLathedBeveledCylinder(0.038, 0.014, 0.002, 18), options.switchesActive ? mats.mtChampagneGlow : mats.ledDimIdle, `MT_PostGlowRing_${idx + 1}`, [0, 0.883, 0], [0, 0, 0], false, false);
    // Art-Deco stepped ball finial crown
    addPart(p, createLathedBeveledCylinder(0.040, 0.022, 0.003, 20), mats.mtChampagneGold, `MT_PostCrownStep_${idx + 1}`, [0, 0.896, 0]);
    const finialGeo = finalizePbrGeometry(new THREE.SphereGeometry(0.034, 18, 14), 6.0);
    addPart(p, finialGeo, mats.mtChampagneGold, `MT_PostFinial_${idx + 1}`, [0, 0.946, 0]);
    posts.add(p);
  });
  root.add(posts);

  // Helper building a realistic draped braided emerald velvet catenary rope + champagne snap clasps
  const ropeY = 0.86;
  const makeVelvetRopeSpan = (
    name: string,
    anchorPos: [number, number, number],
    dx: number,
    dz: number,
    sag = 0.21,
  ): THREE.Group => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(...anchorPos);
    const len = Math.hypot(dx, dz);
    const dirX = dx / len;
    const dirZ = dz / len;

    // Starting brass snap-clasp at (0,0,0) and ending snap-clasp at (dx,0,dz)
    const claspA = createLathedBeveledCylinder(0.017, 0.056, 0.003, 14);
    claspA.rotateZ(-Math.PI * 0.5);
    const claspYaw = Math.atan2(-dirZ, dirX);
    addPart(g, claspA, mats.mtChampagneGold, `${name}_ClaspA`, [dirX * 0.035, 0, dirZ * 0.035], [0, claspYaw, 0]);
    addPart(g, claspA.clone(), mats.mtChampagneGold, `${name}_ClaspB`, [dx - dirX * 0.085, 0, dz - dirZ * 0.085], [0, claspYaw, 0]);

    const pts: Array<[number, number, number]> = [
      [dirX * 0.08, -0.008, dirZ * 0.08],
      [dx * 0.25, -sag * 0.68, dz * 0.25],
      [dx * 0.50, -sag, dz * 0.50],
      [dx * 0.75, -sag * 0.68, dz * 0.75],
      [dx - dirX * 0.08, -0.008, dz - dirZ * 0.08],
    ];
    addPart(g, createCurvedWireGeometry(pts, 0.019, 28, 12), mats.mtEmeraldVelvet, `${name}_VelvetCord`);
    // Mid-span decorative champagne collar ring centered concentrically around the catenary rope nadir
    const midRingGeo = createLathedBeveledCylinder(0.0225, 0.028, 0.002, 16);
    midRingGeo.translate(0, -0.014, 0);
    addPart(g, midRingGeo, mats.mtChampagneGold, `${name}_MidRing`, [dx * 0.50, -sag, dz * 0.50], [0, claspYaw, Math.PI * 0.5]);
    return g;
  };

  // Three queue barrier spans forming a crisp U-shaped VIP bank entry lane (back + left + right)
  const span1 = makeVelvetRopeSpan('MT_Barrier_Span_1', [-0.86, ropeY, -0.44], 1.72, 0, 0.24);
  const span2 = makeVelvetRopeSpan('MT_Barrier_Span_2', [-0.86, ropeY, -0.44], 0, 0.88, 0.16);
  const span3 = makeVelvetRopeSpan('MT_Barrier_Span_3', [0.86, ropeY, -0.44], 0, 0.88, 0.16);

  if (options.doorOpen) {
    span1.scale.set(0.06, 1, 1);
    span2.scale.set(1, 1, 0.06);
    span3.scale.set(1, 1, 0.06);
  }
  root.add(span1, span2, span3);

  // Register spans as animated hingedParts so doorOpen / animations retract cleanly
  for (const [sp, axis] of [[span1, 'x'], [span2, 'z'], [span3, 'z']] as const) {
    hingedSet.add(sp);
    hingedParts.push({
      group: sp,
      axis,
      closedRad: 0,
      openRad: 0,
      closedPos: sp.position.clone(),
    });
  }

  // Freestanding Champagne & Nero Marble Wait Sign (`MT_Wait_Stand_Sign`) grounded at y = 0 with clean plinth clearance
  const waitSign = new THREE.Group();
  waitSign.name = 'MT_Wait_Stand_Sign';
  waitSign.position.set(-1.12, 0, 0.72);
  addPart(waitSign, createHollowLathedCylinder(0.168, 0.152, 0.008, 0.002, 24), mats.rubberGasket, 'MT_SignBase_Bumper', [0, 0, 0]);
  addPart(waitSign, createLathedBeveledCylinder(0.16, 0.038, 0.004, 24), mats.mtBlackMarble, 'MT_SignBase_Marble', [0, 0.002, 0]);
  addPart(waitSign, createLathedBeveledCylinder(0.022, 0.86, 0.002, 16), mats.mtChampagneGold, 'MT_SignStand_Pole', [0, 0.036, 0]);
  addPart(waitSign, createChamferedBoxGeometry(0.34, 0.42, 0.026, 0.004, 2), mats.mtGunmetalIron, 'MT_SignFrame', [0, 1.02, 0]);
  addPart(waitSign, createHollowBeveledFrameGeometry(0.35, 0.43, 0.012, 0.018, 0.002, 0.003), mats.mtChampagneGold, 'MT_SignGoldTrim', [0, 1.02, 0.012]);
  addPart(waitSign, createBeveledDecalCardGeometry(0.28, 0.36, 0.004, 0.001), mats.mtQueueSignMat, 'MT_SignGraphic', [0, 1.02, 0.018]);
  for (const bx of [-0.155, 0.155]) {
    for (const by of [0.835, 1.205]) {
      const bolt = buildHexBolt(mats, `MT_SignCornerBolt_${bx}_${by}`, 0.0045, 0.004, mats.mtChampagneGold);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(bx, by, 0.019);
      waitSign.add(bolt);
    }
  }
  if (options.showReferenceContext) {
    root.add(waitSign);
  }

  explodableParts.push(
    { object: span1, restPos: span1.position.clone(), explodeOffset: new THREE.Vector3(0, 0.16, -0.18) },
    { object: span2, restPos: span2.position.clone(), explodeOffset: new THREE.Vector3(-0.18, 0.16, 0) },
    { object: span3, restPos: span3.position.clone(), explodeOffset: new THREE.Vector3(0.18, 0.16, 0) },
    ...(options.showReferenceContext
      ? [{ object: waitSign, restPos: waitSign.position.clone(), explodeOffset: new THREE.Vector3(-0.18, 0, 0.22) }]
      : []),
  );

  return root;
}

/**
 * #137 — Metropolitan Trust Monument Wall & Market Ticker (1.98 x 2.20 x 0.26m)
 */
function buildMetroBrandConciergeWall(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit12_137_MetroTrust_ConciergeWall';

  // 1. Fluted Smoked-Walnut Architectural Wall Backing & Nero Marble Plinth
  const wall = new THREE.Group();
  wall.name = 'MT_MonumentWall_FlutedWalnut';
  addPart(wall, createChamferedBoxGeometry(1.38, 0.12, 0.16, 0.005, 2), mats.mtBlackMarble, 'MT_Monument_MarbleBase', [-0.28, 0.06, 0]);
  addPart(wall, createChamferedBoxGeometry(1.36, 2.06, 0.08, 0.005, 2), mats.mtGunmetalIron, 'MT_Monument_BackPanel', [-0.28, 1.15, -0.02]);
  for (let i = 0; i < 16; i++) {
    addPart(wall, createChamferedBoxGeometry(0.036, 2.00, 0.034, 0.003, 1), mats.mtSmokedWalnut, `MT_Monument_WalnutSlat_${i + 1}`, [-0.90 + i * 0.082, 1.15, 0.028]);
  }
  root.add(wall);

  // 2. Halo-Backlit Forest-Emerald Brand Plaque & 3D Doric Keystone Medallion + Sconces
  const crest = new THREE.Group();
  crest.name = 'MT_Monument_Crest_Halo';
  addPart(crest, createChamferedBoxGeometry(1.02, 0.56, 0.044, 0.008, 2), mats.mtEmeraldEnamel, 'MT_Monument_EmeraldSlab', [-0.28, 1.48, 0.064]);
  addPart(crest, createChamferedBoxGeometry(0.98, 0.52, 0.014, 0.002, 1), options.switchesActive ? mats.mtChampagneGlow : mats.ledDimIdle, 'MT_Monument_HaloGlow', [-0.28, 1.48, 0.044], [0, 0, 0], false, false);
  addPart(crest, createBeveledDecalCardGeometry(0.94, 0.36, 0.004, 0.001), mats.mtBrandPlaqueMat, 'MT_Monument_BrandSign', [-0.28, 1.48, 0.089]);
  addMetropolitanTrustCrest(crest, mats, 'MT_Monument_TopKeystone', [-0.28, 1.90, 0.043], 0.115, 0.014);
  for (const sx of [-0.64, 0.08]) {
    const side = sx > 0 ? 'R' : 'L';
    addPart(crest, createChamferedBoxGeometry(0.058, 0.038, 0.014, 0.003, 1), mats.mtChampagneGold, `MT_Monument_SconceRose_${side}`, [sx, 1.80, 0.045]);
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
        mats.mtChampagneGold,
        `MT_Monument_SconceArm_${side}_${ax > 0 ? 'R' : 'L'}`,
      );
    }
    addPart(crest, createArchSconceHoodGeometry(0.22, 0.038, 0.064), mats.mtChampagneGold, `MT_Monument_Sconce_${side}`, [sx, 1.805, 0.152]);
    const diff = createLathedBeveledCylinder(0.007, 0.18, 0.002, 10);
    diff.rotateZ(Math.PI * 0.5);
    addPart(crest, diff, options.switchesActive ? mats.ledAmberActive : mats.ledDimIdle, `MT_Monument_SconceBulb_${side}`, [sx + 0.09, 1.812, 0.152], [0, 0, 0], false, false);
  }
  root.add(crest);

  // 3. Freestanding Nero Marquina & Champagne-Gold Wealth & Bullion Ticker Totem
  const totem = new THREE.Group();
  totem.name = 'MT_Wealth_Ticker_Totem';
  addPart(totem, createChamferedBoxGeometry(0.56, 0.08, 0.24, 0.005, 2), mats.mtChampagneGold, 'MT_Ticker_Plinth', [0.68, 0.04, 0.02]);
  addPart(totem, createChamferedBoxGeometry(0.50, 1.74, 0.12, 0.006, 2), mats.mtBlackMarble, 'MT_Ticker_MarbleCol', [0.68, 0.95, 0.02]);
  addPart(totem, createChamferedBoxGeometry(0.44, 0.72, 0.024, 0.004, 2), mats.mtGunmetalIron, 'MT_Ticker_Bezel', [0.68, 1.32, 0.086]);
  addPart(totem, createBeveledDecalCardGeometry(0.40, 0.66, 0.003, 0.001), options.switchesActive ? mats.mtWealthBoardMat : mats.consolePianoBlack, 'MT_Ticker_Screen', [0.68, 1.32, 0.10]);
  addPart(totem, createBeveledDecalCardGeometry(0.36, 0.09, 0.003, 0.001), mats.mtBrandPlaqueMat, 'MT_Ticker_FooterBadge', [0.68, 0.62, 0.081]);
  root.add(totem);

  explodableParts.push(
    { object: crest, restPos: crest.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.18) },
    { object: totem, restPos: totem.position.clone(), explodeOffset: new THREE.Vector3(0.22, 0, 0.12) },
  );

  return root;
}

export function buildKit12Asset(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
): BuiltDetroitAsset {
  const hingedParts: HingedPartSpec[] = [];
  const explodableParts: ExplodablePartSpec[] = [];
  const hingedSet = new Set<THREE.Object3D>();
  let root: THREE.Group;

  switch (assetId) {
    case 'kit12_134_metro_main_teller_desk':
      root = buildMetroMainTellerDesk(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit12_135_metro_security_gate':
      root = buildMetroSecurityGate(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit12_136_metro_lobby_queue_barrier':
      root = buildMetroLobbyQueueBarrier(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit12_137_metro_brand_concierge_wall':
      root = buildMetroBrandConciergeWall(mats, options, explodableParts);
      break;
    case 'kit12_138_metro_marble_atm_alcove':
      root = buildMetroMarbleAtmKiosk(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit12_139_metro_check_writing_lectern':
      root = buildMetroCheckWritingLectern(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit12_140_metro_private_wealth_desk':
      root = buildMetroPrivateWealthDesk(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit12_141_metro_armored_vault_cage_gate':
      root = buildMetroArmoredVaultCageGate(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit12_142_metro_security_camera':
      root = buildMetroSecurityCamera(mats, options, explodableParts);
      break;
    default:
      root = buildMetroMainTellerDesk(mats, options, hingedParts, explodableParts, hingedSet);
      break;
  }

  if (options.explodeAmount > 0.001) {
    for (const part of explodableParts) {
      part.object.position.copy(part.restPos).addScaledVector(part.explodeOffset, options.explodeAmount);
    }
  }

  return finalizeBuiltDetroitAsset(assetId, root, hingedParts, explodableParts, hingedSet);
}
