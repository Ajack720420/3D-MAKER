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
  createBullnoseCountertopGeometry,
  createChamferedBoxGeometry,
  createCurvedBankerLampShadeGeometry,
  createCurvedChairArmrestGeometry,
  createCurvedWireGeometry,
  createErgonomicMouseGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createSculptedKeyboardGeometry,
  createTailoredBackCushionGeometry,
  createTaperedLeverHandleGeometry,
  createTubularHandleGeometry,
  createWaterfallSeatCushionGeometry,
  finalizePbrGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import { addGoldBullionStack } from './buildKit10BankVaultAndTech';
import { addCashBundle } from './buildKit9BackOffice';

/**
 * Shared 3D Metropolitan Trust Art-Deco Doric Keystone & Twin-Pillar Medallion.
 */
export function addMetropolitanTrustCrest(
  parent: THREE.Object3D,
  mats: DetroitMaterials,
  name: string,
  pos: [number, number, number],
  radius = 0.088,
  depth = 0.014,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...pos);

  // Octagonal forest-emerald enamel backing plaque
  const backing = createLathedBeveledCylinder(radius, depth, 0.002, 8);
  backing.rotateX(Math.PI * 0.5);
  addPart(g, backing, mats.mtEmeraldEnamel, `${name}_EmeraldShield`);

  // Stepped satin champagne-gold octagonal border collar
  const rim = createHollowLathedCylinder(radius * 0.90, radius * 0.77, depth * 0.85, 0.002, 8);
  rim.rotateX(Math.PI * 0.5);
  addPart(g, rim, mats.mtChampagneGold, `${name}_GoldRim`, [0, 0, depth * 0.55]);

  // Doric temple entablature, twin pillars, center keystone & plinth
  addPart(
    g,
    createChamferedBoxGeometry(radius * 0.96, radius * 0.14, depth * 0.72, 0.001, 1),
    mats.mtChampagneGold,
    `${name}_Pediment`,
    [0, radius * 0.34, depth * 0.78],
  );
  addPart(
    g,
    createChamferedBoxGeometry(radius * 0.90, radius * 0.12, depth * 0.72, 0.001, 1),
    mats.mtChampagneGold,
    `${name}_BasePlinth`,
    [0, -radius * 0.34, depth * 0.78],
  );
  for (const sx of [-1, 1]) {
    addPart(
      g,
      createChamferedBoxGeometry(radius * 0.18, radius * 0.56, depth * 0.65, 0.001, 1),
      mats.mtChampagneGold,
      `${name}_Pillar_${sx > 0 ? 'R' : 'L'}`,
      [sx * radius * 0.28, 0, depth * 0.75],
    );
  }
  addPart(
    g,
    createChamferedBoxGeometry(radius * 0.20, radius * 0.40, depth * 0.82, 0.001, 1),
    mats.mtChampagneGold,
    `${name}_Keystone`,
    [0, radius * 0.06, depth * 0.82],
  );

  parent.add(g);
  return g;
}

/**
 * #138 — Metropolitan Trust Nero Marquina Marble & Emerald ATM Kiosk (0.84 x 1.78 x 0.72m)
 */
export function buildMetroMarbleAtmKiosk(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit12_138_MetroTrust_MarbleATM';

  const W = 0.84;
  const D = 0.70;

  // 1. Anchored Gunmetal-Iron Lower Cassette Vault
  const lower = new THREE.Group();
  lower.name = 'MT_ATM_Armored_VaultBase';
  addPart(lower, createChamferedBoxGeometry(W + 0.04, 0.044, D + 0.04, 0.005, 2), mats.mtGunmetalIron, 'MT_ATM_Plinth', [0, 0.022, 0]);
  for (const bx of [-0.36, 0.36]) {
    for (const bz of [-0.28, 0.28]) {
      const bolt = buildHexBolt(mats, `MT_ATM_Anchor_${bx}_${bz}`, 0.009, 0.008, mats.mtChampagneGold);
      bolt.position.set(bx, 0.045, bz);
      lower.add(bolt);
    }
  }
  addPart(lower, createChamferedBoxGeometry(W, 0.042, D, 0.005, 2), mats.mtGunmetalIron, 'MT_ATM_Floor', [0, 0.064, 0]);
  addPart(lower, createChamferedBoxGeometry(W, 0.044, D, 0.005, 2), mats.mtGunmetalIron, 'MT_ATM_VaultRoof', [0, 0.80, 0]);
  addPart(lower, createChamferedBoxGeometry(W, 0.74, 0.044, 0.005, 2), mats.mtGunmetalIron, 'MT_ATM_BackWall', [0, 0.43, -D * 0.5 + 0.022]);
  for (const sx of [-1, 1]) {
    addPart(lower, createChamferedBoxGeometry(0.044, 0.74, D, 0.005, 2), mats.mtGunmetalIron, `MT_ATM_Side_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.022), 0.43, 0]);
  }
  addPart(lower, createChamferedBoxGeometry(W - 0.08, 0.018, D - 0.14, 0.003, 1), mats.mtGunmetalIron, 'MT_ATM_CassetteShelf', [0, 0.36, -0.01]);
  if (options.showReferenceContext) {
    for (let i = 0; i < 4; i++) {
      const cx = ((i % 2) - 0.5) * 0.30;
      const cy = Math.floor(i / 2) === 0 ? 0.169 : 0.453;
      addPart(lower, createChamferedBoxGeometry(0.24, 0.17, 0.42, 0.006, 2), mats.darkAnodizedMetal, `MT_ATM_Cassette_${i + 1}`, [cx, cy, 0.02]);
      addPart(lower, createChamferedBoxGeometry(0.18, 0.032, 0.014, 0.002, 1), i % 2 === 0 ? mats.mtEmeraldEnamel : mats.mtChampagneGold, `MT_ATM_CassetteStripe_${i + 1}`, [cx, cy + 0.045, 0.230]);
      addPart(lower, createChamferedBoxGeometry(0.085, 0.024, 0.006, 0.001, 1), mats.mtIvoryMarble, `MT_ATM_CassetteDenom_${i + 1}`, [cx - 0.045, cy - 0.048, 0.231]);
      const cLock = buildCamLockAssembly(mats, `MT_ATM_CassetteLock_${i + 1}`, 0.009, 0.012);
      cLock.position.set(cx + 0.072, cy - 0.048, 0.228);
      lower.add(cLock);
      addPart(lower, createTubularHandleGeometry(0.11, 0.022, 0.006), mats.mtChampagneGold, `MT_ATM_CassetteHandle_${i + 1}`, [cx, cy - 0.012, 0.228], [0, 0, 0]);
    }
  }
  root.add(lower);

  // 2. Hinged Armored Lower Door (`MT_ATM_VaultDoor_Hinge`)
  const doorW = W - 0.094;
  const doorHinge = new THREE.Group();
  doorHinge.name = 'MT_ATM_VaultDoor_Hinge';
  doorHinge.position.set(-W * 0.5 + 0.047, 0.43, D * 0.5 - 0.016);
  addPart(doorHinge, createChamferedBoxGeometry(doorW, 0.695, 0.034, 0.005, 2), mats.mtGunmetalIron, 'MT_ATM_DoorSlab', [doorW * 0.5, 0, 0]);
  addPart(doorHinge, createChamferedBoxGeometry(doorW - 0.08, 0.58, 0.008, 0.002, 1), mats.mtEmeraldEnamel, 'MT_ATM_DoorEmeraldPanel', [doorW * 0.5, 0, 0.018]);
  for (const hy of [-0.22, 0.22]) {
    addPart(doorHinge, createLathedBeveledCylinder(0.014, 0.058, 0.003, 14), mats.mtChampagneGold, `MT_ATM_Hinge_${hy > 0 ? 'Top' : 'Bot'}`, [0, hy - 0.029, 0.020]);
  }
  addMetropolitanTrustCrest(doorHinge, mats, 'MT_ATM_DoorCrest', [doorW * 0.34, 0.02, 0.020], 0.072, 0.010);
  addPart(doorHinge, createLathedBeveledCylinder(0.032, 0.024, 0.003, 20), mats.mtChampagneGold, 'MT_ATM_ComboDial', [doorW * 0.74, 0.10, 0.020], [Math.PI * 0.5, 0, 0]);
  addPart(doorHinge, createTubularHandleGeometry(0.12, 0.028, 0.007), mats.mtChampagneGold, 'MT_ATM_VaultHandle', [doorW * 0.84, -0.04, 0.020], [0, 0, Math.PI * 0.5]);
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

  // 3. Upper Nero Marquina Marble ATM Kiosk Head & Emerald/Champagne Canopy
  const head = new THREE.Group();
  head.name = 'MT_ATM_Marble_Head_Canopy';
  addPart(head, createChamferedBoxGeometry(W + 0.02, 0.76, D - 0.08, 0.008, 2), mats.mtBlackMarble, 'MT_ATM_MarbleCabinet', [0, 1.20, -0.04]);
  addPart(head, createChamferedBoxGeometry(W - 0.06, 0.64, 0.036, 0.005, 2), mats.mtIvoryMarble, 'MT_ATM_OperatorFace', [0, 1.18, 0.275]);
  for (const wx of [-0.36, 0.36]) {
    addPart(head, createChamferedBoxGeometry(0.032, 0.54, 0.14, 0.005, 2), mats.mtBlackMarble, `MT_ATM_PrivacyWing_${wx > 0 ? 'R' : 'L'}`, [wx, 1.24, 0.335]);
  }
  addPart(head, createChamferedBoxGeometry(W + 0.06, 0.19, D + 0.06, 0.008, 2), mats.mtEmeraldEnamel, 'MT_ATM_CanopyBox', [0, 1.675, 0.01]);
  addPart(head, createChamferedBoxGeometry(W + 0.08, 0.022, D + 0.08, 0.004, 1), mats.mtChampagneGold, 'MT_ATM_CrownMolding', [0, 1.768, 0.01]);
  addPart(head, createBeveledDecalCardGeometry(W - 0.06, 0.148, 0.004, 0.002), options.switchesActive ? mats.mtAtmHeaderMat : mats.mtEmeraldEnamel, 'MT_ATM_Marquee', [0, 1.675, D * 0.5 + 0.042]);
  addPart(head, createLathedBeveledCylinder(0.014, 0.014, 0.002, 16), mats.mtGunmetalIron, 'MT_ATM_CameraLens', [0, 1.480, 0.291], [Math.PI * 0.5, 0, 0]);
  addPart(head, createChamferedBoxGeometry(0.41, 0.31, 0.016, 0.004, 2), mats.mtChampagneGold, 'MT_ATM_ScreenBezel', [-0.08, 1.31, 0.296]);
  addPart(head, createBeveledDecalCardGeometry(0.36, 0.265, 0.003, 0.001), options.switchesActive ? mats.mtAtmScreenMat : mats.consolePianoBlack, 'MT_ATM_Touchscreen', [-0.08, 1.31, 0.306]);
  for (let k = 0; k < 4; k++) {
    const ky = 1.22 + k * 0.056;
    addPart(head, createChamferedBoxGeometry(0.018, 0.022, 0.012, 0.002, 1), mats.mtChampagneGold, `MT_ATM_SoftkeyL_${k + 1}`, [-0.298, ky, 0.296]);
    addPart(head, createChamferedBoxGeometry(0.018, 0.022, 0.012, 0.002, 1), mats.mtChampagneGold, `MT_ATM_SoftkeyR_${k + 1}`, [0.138, ky, 0.296]);
  }
  addPart(head, createAngledWedgeHousingGeometry(0.38, 0.068, 0.19, 0.07, 0.006), mats.mtGunmetalIron, 'MT_ATM_PinShelf', [-0.08, 0.99, 0.34]);
  for (const sx of [-0.265, 0.105]) {
    addPart(head, createChamferedBoxGeometry(0.016, 0.072, 0.15, 0.003, 1), mats.mtChampagneGold, `MT_ATM_PinShield_${sx > 0 ? 'R' : 'L'}`, [sx, 1.03, 0.37]);
  }
  addPart(head, createBeveledDecalCardGeometry(0.165, 0.125, 0.006, 0.002), mats.bankAtmPinPadMat, 'MT_ATM_PinKeys', [-0.08, 0.996, 0.378], [-1.055, 0, 0]);
  addPart(head, createChamferedBoxGeometry(0.115, 0.068, 0.032, 0.005, 2), options.switchesActive ? mats.mtChampagneGold : mats.polymerBlack, 'MT_ATM_CardSlot', [0.22, 1.24, 0.308]);
  addPart(head, createChamferedBoxGeometry(0.072, 0.010, 0.014, 0.001, 1), mats.consolePianoBlack, 'MT_ATM_CardSlit', [0.22, 1.24, 0.322]);
  addPart(head, createChamferedBoxGeometry(0.092, 0.074, 0.022, 0.003, 2), mats.polymerBlack, 'MT_ATM_NfcPad', [0.22, 1.13, 0.304]);
  addPart(head, createChamferedBoxGeometry(0.056, 0.010, 0.008, 0.001, 1), options.switchesActive ? mats.mtChampagneGlow : mats.ledDimIdle, 'MT_ATM_NfcStrip', [0.22, 1.155, 0.316], [0, 0, 0], false, false);
  addPart(head, createChamferedBoxGeometry(0.105, 0.054, 0.028, 0.004, 2), mats.mtGunmetalIron, 'MT_ATM_ReceiptChute', [0.22, 1.37, 0.305]);
  addPart(head, createChamferedBoxGeometry(0.28, 0.078, 0.036, 0.004, 2), mats.mtGunmetalIron, 'MT_ATM_CashDispenser', [-0.08, 0.91, 0.302]);
  addPart(head, createChamferedBoxGeometry(0.22, 0.018, 0.016, 0.002, 1), mats.consolePianoBlack, 'MT_ATM_CashExitLip', [-0.08, 0.905, 0.320]);
  addPart(head, createChamferedBoxGeometry(0.05, 0.009, 0.009, 0.001, 1), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'MT_ATM_CashReadyLED', [-0.08, 0.935, 0.320], [0, 0, 0], false, false);
  root.add(head);

  explodableParts.push(
    { object: head, restPos: head.position.clone(), explodeOffset: new THREE.Vector3(0, 0.20, 0) },
    { object: doorHinge, restPos: doorHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.20) },
  );

  return root;
}

/**
 * #139 — Metropolitan Trust Marble Deposit & Check-Writing Island (1.36 x 1.14 x 0.66m)
 */
export function buildMetroCheckWritingLectern(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit12_139_MetroTrust_CheckLectern';

  const W = 1.34;
  const topY = 0.96;
  const D = 0.64;

  // 1. Stepped Nero Marble & Champagne Plinth + Fluted Smoked Walnut Column Pedestal + Ivory Marble Bullnose Top
  const base = new THREE.Group();
  base.name = 'MT_Lectern_MarbleWalnut_Base';
  addPart(base, createChamferedBoxGeometry(W - 0.10, 0.056, D - 0.08, 0.006, 2), mats.mtBlackMarble, 'MT_Lectern_MarblePlinth', [0, 0.028, 0]);
  addPart(base, createChamferedBoxGeometry(W - 0.14, 0.022, D - 0.12, 0.004, 1), mats.mtChampagneGold, 'MT_Lectern_PlinthTrim', [0, 0.064, 0]);
  // Hollow core pedestal (rear, sides, shelf floor, deck cap)
  const pedW = W - 0.22;
  const pedD = D - 0.18;
  addPart(base, createChamferedBoxGeometry(pedW, 0.04, pedD, 0.004, 2), mats.mtSmokedWalnut, 'MT_Lectern_CabFloor', [0, 0.095, 0]);
  addPart(base, createChamferedBoxGeometry(pedW, 0.056, pedD, 0.004, 2), mats.mtSmokedWalnut, 'MT_Lectern_CabRoof', [0, topY - 0.052, 0]);
  addPart(base, createChamferedBoxGeometry(pedW, 0.80, 0.04, 0.004, 2), mats.mtSmokedWalnut, 'MT_Lectern_RearWall', [0, 0.49, -pedD * 0.5 + 0.02]);
  for (const sx of [-1, 1]) {
    addPart(base, createChamferedBoxGeometry(0.044, 0.80, pedD, 0.004, 2), mats.mtSmokedWalnut, `MT_Lectern_Side_${sx > 0 ? 'R' : 'L'}`, [sx * (pedW * 0.5 - 0.022), 0.49, 0]);
  }
  // Decorative walnut & emerald flutes across side pilasters and interior deposit forms
  for (let f = -4; f <= 4; f++) {
    addPart(base, createChamferedBoxGeometry(0.022, 0.72, 0.016, 0.002, 1), mats.mtEmeraldEnamel, `MT_Lectern_RearFlute_${f + 5}`, [f * 0.105, 0.49, -pedD * 0.5 - 0.006]);
  }
  addPart(base, createChamferedBoxGeometry(pedW - 0.14, 0.024, 0.34, 0.003, 1), mats.officePaperReamMat, 'MT_Lectern_InternalFormStack', [0, 0.126, 0.02]);
  addPart(base, createChamferedBoxGeometry(0.032, 0.028, 0.344, 0.003, 1), mats.mtEmeraldLeather, 'MT_Lectern_InternalFormSpine', [-(pedW - 0.14) * 0.5 + 0.016, 0.126, 0.02]);
  // Warm under-lip glow strip
  addPart(base, createChamferedBoxGeometry(W - 0.08, 0.018, D - 0.08, 0.002, 1), options.switchesActive ? mats.mtChampagneGlow : mats.ledDimIdle, 'MT_Lectern_LipLED', [0, topY - 0.025, 0], [0, 0, 0], false, false);
  // Ivory Calacatta marble bullnose top
  addPart(base, createBullnoseCountertopGeometry(W + 0.02, 0.044, D + 0.02, 0.016), mats.mtIvoryMarble, 'MT_Lectern_MarbleTop', [0, topY, 0]);
  // Recessed waste-paper check slot on side
  addPart(base, createChamferedBoxGeometry(0.18, 0.010, 0.064, 0.002, 1), mats.mtChampagneGold, 'MT_Lectern_WasteSlotRim', [0.50, topY + 0.024, 0]);
  addPart(base, createChamferedBoxGeometry(0.14, 0.006, 0.034, 0.001, 1), mats.polymerBlack, 'MT_Lectern_WasteSlotHole', [0.50, topY + 0.026, 0]);
  root.add(base);

  // 2. Hinged Supply Cabinet Door (`MT_Lectern_CabinetDoor_Hinge`) on front (+Z)
  const doorW = pedW - 0.096;
  const doorHinge = new THREE.Group();
  doorHinge.name = 'MT_Lectern_CabinetDoor_Hinge';
  doorHinge.position.set(-doorW * 0.5, 0.49, pedD * 0.5 - 0.016);
  addPart(doorHinge, createChamferedBoxGeometry(doorW, 0.74, 0.026, 0.004, 2), mats.mtEmeraldEnamel, 'MT_Lectern_DoorPanel', [doorW * 0.5, 0, 0]);
  for (const hy of [-0.26, 0.26]) {
    addPart(doorHinge, createChamferedBoxGeometry(0.028, 0.038, 0.024, 0.002, 1), mats.mtChampagneGold, `MT_Lectern_DoorHinge_${hy > 0 ? 'Top' : 'Bot'}`, [0, hy, -0.008]);
  }
  addPart(doorHinge, createHollowBeveledFrameGeometry(doorW - 0.04, 0.66, 0.012, 0.024, 0.002, 0.003), mats.mtChampagneGold, 'MT_Lectern_DoorBeading', [doorW * 0.5, 0, 0.014]);
  addMetropolitanTrustCrest(doorHinge, mats, 'MT_Lectern_DoorCrest', [doorW * 0.5, 0.04, 0.018], 0.088, 0.011);
  const lock = buildCamLockAssembly(mats, 'MT_Lectern_Lock', 0.011, 0.018);
  lock.position.set(doorW - 0.07, 0.16, 0.014);
  doorHinge.add(lock);
  addPart(doorHinge, createTubularHandleGeometry(0.14, 0.024, 0.006), mats.mtChampagneGold, 'MT_Lectern_DoorHandle', [doorW - 0.07, -0.04, 0.013], [0, 0, Math.PI * 0.5]);
  root.add(doorHinge);

  hingedSet.add(doorHinge);
  hingedParts.push({
    group: doorHinge,
    axis: 'y',
    closedRad: 0,
    openRad: -1.65,
    closedPos: doorHinge.position.clone(),
  });
  if (options.doorOpen) doorHinge.rotation.y = -1.65;

  // 3. Champagne Brass Tiered Brochure Racks, Check Slips & Tethered Pens
  const props = new THREE.Group();
  props.name = 'MT_Lectern_Brochure_And_Pens';
  if (options.showReferenceContext) {
    // Center tiered champagne-gold stationery rack
    addPart(props, createChamferedBoxGeometry(0.56, 0.016, 0.16, 0.003, 1), mats.mtGunmetalIron, 'MT_Rack_Base', [0, topY + 0.030, 0]);
    for (const sx of [-0.265, 0.265]) {
      addPart(props, createChamferedBoxGeometry(0.014, 0.095, 0.15, 0.002, 1), mats.mtChampagneGold, `MT_Rack_EndBracket_${sx > 0 ? 'R' : 'L'}`, [sx, topY + 0.075, 0]);
    }
    for (let tier = 0; tier < 2; tier++) {
      const tz = -0.035 + tier * 0.055;
      const th = 0.12 - tier * 0.03;
      addPart(props, createChamferedBoxGeometry(0.52, th, 0.012, 0.002, 1), mats.mtChampagneGold, `MT_Rack_Back_${tier + 1}`, [0, topY + 0.035 + th * 0.5, tz]);
      for (let slot = -1; slot <= 1; slot++) {
        addPart(props, createChamferedBoxGeometry(0.13, 0.095, 0.018, 0.002, 1), slot === 0 ? mats.mtBrandPlaqueMat : mats.officePaperWhite, `MT_DepositSlip_Stack_${tier}_${slot + 2}`, [slot * 0.165, topY + 0.078, tz + 0.014], [-0.14, 0, 0]);
      }
    }
    // Dual tethered satin-gold check-writing pens seated cleanly in swivel sockets flanking the rack
    for (const sx of [-1, 1]) {
      const px = sx * 0.44;
      const side = sx > 0 ? 'R' : 'L';
      addPart(props, createLathedBeveledCylinder(0.024, 0.016, 0.003, 18), mats.mtChampagneGold, `MT_PenStand_${side}`, [px, topY + 0.022, 0.06]);
      const penSocket = new THREE.Group();
      penSocket.name = `MT_PenSocket_${side}`;
      penSocket.position.set(px, topY + 0.034, 0.06);
      penSocket.rotation.set(0.42, 0, -sx * 0.35);
      addPart(penSocket, createLathedBeveledCylinder(0.0075, 0.022, 0.0015, 14), mats.mtChampagneGold, `MT_PenCollarBase_${side}`, [0, -0.004, 0]);
      addPart(penSocket, createLathedBeveledCylinder(0.0045, 0.135, 0.001, 12), mats.mtChampagneGold, `MT_PenBarrel_${side}`, [0, 0.002, 0]);
      addPart(penSocket, createLathedBeveledCylinder(0.0062, 0.026, 0.001, 12), mats.mtEmeraldEnamel, `MT_PenGripCollar_${side}`, [0, 0.016, 0]);
      props.add(penSocket);
      const penTipLocal = new THREE.Vector3(0, 0.132, 0).applyEuler(penSocket.rotation).add(penSocket.position);
      addPart(
        props,
        createCurvedWireGeometry(
          [
            [px, topY + 0.032, 0.068],
            [px + sx * 0.018, topY + 0.026, 0.118],
            [penTipLocal.x, penTipLocal.y, penTipLocal.z],
          ],
          0.0022,
          14,
          6,
        ),
        mats.mtChampagneGold,
        `MT_PenChain_${side}`,
      );
    }
  }
  root.add(props);

  explodableParts.push(
    { object: doorHinge, restPos: doorHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.22) },
    { object: props, restPos: props.position.clone(), explodeOffset: new THREE.Vector3(0, 0.18, 0) },
  );

  return root;
}

/**
 * #140 — Private Wealth Officer Desk & Emerald Armchair (1.68 x 1.02 x 1.38m)
 */
export function buildMetroPrivateWealthDesk(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit12_140_MetroTrust_WealthDesk';

  const W = 1.68;
  const H = 0.76;
  const D = 0.80;

  // 1. Smoked-Walnut Architectural Desk Chassis + Ivory Marble Top + Emerald Leather Blotter
  const chassis = new THREE.Group();
  chassis.name = 'MT_WealthDesk_Walnut_Chassis';
  addPart(chassis, createChamferedBoxGeometry(W - 0.06, 0.044, D - 0.06, 0.004, 2), mats.mtChampagneGold, 'MT_WealthDesk_GoldPlinth', [0, 0.022, -0.18]);
  addPart(chassis, createChamferedBoxGeometry(0.084, H - 0.08, D - 0.08, 0.005, 2), mats.mtSmokedWalnut, 'MT_WealthDesk_LeftSlab', [-W * 0.5 + 0.06, 0.044 + (H - 0.08) * 0.5, -0.18]);
  addPart(chassis, createChamferedBoxGeometry(0.46, H - 0.08, D - 0.08, 0.006, 2), mats.mtSmokedWalnut, 'MT_WealthDesk_RightPedestal', [W * 0.5 - 0.24, 0.044 + (H - 0.08) * 0.5, -0.18]);
  for (const dy of [0.18, 0.36]) {
    addPart(chassis, createChamferedBoxGeometry(0.40, 0.16, 0.018, 0.004, 2), mats.mtSmokedWalnut, `MT_WealthDesk_LowerDrawerFace_${Math.round(dy * 100)}`, [W * 0.5 - 0.24, dy, -0.18 - (D - 0.08) * 0.5 - 0.004]);
    addPart(chassis, createTubularHandleGeometry(0.14, 0.022, 0.005), mats.mtChampagneGold, `MT_WealthDesk_LowerDrawerPull_${Math.round(dy * 100)}`, [W * 0.5 - 0.24, dy + 0.01, -0.18 - (D - 0.08) * 0.5 - 0.012], [0, Math.PI, 0]);
  }
  addPart(chassis, createChamferedBoxGeometry(W - 0.16, 0.54, 0.032, 0.004, 2), mats.mtSmokedWalnut, 'MT_WealthDesk_ModestyPanel', [0, 0.42, 0.16]);
  addPart(chassis, createChamferedBoxGeometry(0.86, 0.38, 0.016, 0.003, 2), mats.mtEmeraldEnamel, 'MT_WealthDesk_EmeraldInlay', [-0.14, 0.42, 0.178]);
  addMetropolitanTrustCrest(chassis, mats, 'MT_WealthDesk_FrontCrest', [-0.14, 0.42, 0.184], 0.082, 0.011);
  addPart(chassis, createBullnoseCountertopGeometry(W, 0.042, D, 0.015), mats.mtIvoryMarble, 'MT_WealthDesk_MarbleTop', [0, H - 0.021, -0.18]);
  addPart(chassis, createChamferedBoxGeometry(0.70, 0.008, 0.38, 0.003, 1), mats.mtEmeraldLeather, 'MT_WealthDesk_LeatherBlotter', [-0.10, H + 0.004, -0.22]);
  root.add(chassis);

  // 2. Sliding Right-Pedestal Dossier Vault Drawer (`MT_WealthDesk_DossierDrawer_Hinge`)
  const drawer = new THREE.Group();
  drawer.name = 'MT_WealthDesk_DossierDrawer_Hinge';
  drawer.position.set(W * 0.5 - 0.24, 0.56, -0.18);
  addPart(drawer, createChamferedBoxGeometry(0.40, 0.16, 0.024, 0.004, 2), mats.mtSmokedWalnut, 'MT_DossierDrawer_Face', [0, 0, -(D - 0.08) * 0.5 - 0.004]);
  addPart(drawer, createTubularHandleGeometry(0.14, 0.024, 0.006), mats.mtChampagneGold, 'MT_DossierDrawer_Pull', [0, 0.01, -(D - 0.08) * 0.5 - 0.014], [0, Math.PI, 0]);
  addPart(drawer, createChamferedBoxGeometry(0.38, 0.014, 0.58, 0.002, 1), mats.darkAnodizedMetal, 'MT_DossierDrawer_Base', [0, -0.072, -0.07]);
  for (const sx of [-1, 1]) {
    addPart(drawer, createChamferedBoxGeometry(0.014, 0.12, 0.58, 0.002, 1), mats.darkAnodizedMetal, `MT_DossierDrawer_Side_${sx}`, [sx * 0.185, -0.01, -0.07]);
  }
  addCashBundle(drawer, mats, 'MT_Dossier_CashBundle_1', [-0.08, -0.056, -0.14], [0, 0.06, 0]);
  addGoldBullionStack(drawer, mats.goldBullionBar, 'MT_Dossier_GoldBullion', [0.09, -0.065, -0.12], [0, 0.18, 0]);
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
  if (options.doorOpen) drawer.position.z -= 0.28;

  // 3. Champagne Banker Lamp (curved glass hood!), Trust Monitor, Keyboard/Mouse, Rotary Trust Seal & Portfolio
  const tech = new THREE.Group();
  tech.name = 'MT_WealthDesk_Tech_And_Lamp';
  addPart(tech, createLathedBeveledCylinder(0.070, 0.020, 0.004, 22), mats.mtChampagneGold, 'MT_Lamp_Base', [-0.56, H, 0.02]);
  addPart(tech, createLathedBeveledCylinder(0.011, 0.21, 0.002, 14), mats.mtChampagneGold, 'MT_Lamp_Stem', [-0.56, H + 0.018, 0.02]);
  addPart(tech, createLathedBeveledCylinder(0.018, 0.022, 0.003, 14), mats.mtChampagneGold, 'MT_Lamp_YokeHub', [-0.56, H + 0.22, 0.02]);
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
      mats.mtChampagneGold,
      `MT_Lamp_Arm_${armX > 0 ? 'R' : 'L'}`,
    );
    const cap = createLathedBeveledCylinder(0.016, 0.010, 0.002, 14);
    cap.translate(0, -0.005, 0);
    cap.rotateZ(Math.PI * 0.5);
    addPart(tech, cap, mats.mtChampagneGold, `MT_Lamp_EndCap_${armX > 0 ? 'R' : 'L'}`, [-0.56 + armX, H + 0.278, 0.02]);
  }
  addPart(tech, createCurvedBankerLampShadeGeometry(0.22, 0.068, 0.11, 0.005), options.switchesActive ? mats.wsBankerGreenShade : mats.mtEmeraldEnamel, 'MT_Lamp_EmeraldGlassShade', [-0.56, H + 0.242, 0.02]);
  const mtBulb = createLathedBeveledCylinder(0.012, 0.12, 0.004, 14);
  mtBulb.translate(0, -0.06, 0);
  mtBulb.rotateZ(Math.PI * 0.5);
  addPart(tech, mtBulb, options.switchesActive ? mats.ledAmberActive : mats.whiteHdpe, 'MT_Lamp_WarmBulb', [-0.56, H + 0.270, 0.02], [0, 0, 0], false, false);
  addPart(tech, createChamferedBoxGeometry(0.16, 0.009, 0.022, 0.002, 1), mats.mtChampagneGold, 'MT_Lamp_TopFinial', [-0.56, H + 0.312, 0.02]);
  addPart(tech, createLathedBeveledCylinder(0.0025, 0.062, 0.001, 8), mats.mtChampagneGold, 'MT_Lamp_PullChain', [-0.50, H + 0.205, 0.036]);
  addPart(tech, createLathedBeveledCylinder(0.006, 0.012, 0.002, 10), mats.mtChampagneGold, 'MT_Lamp_PullAcorn', [-0.50, H + 0.195, 0.036]);
  // Monitor, sculpted keyboard & ergonomic mouse facing Trust Officer (-Z)
  addPart(tech, createChamferedBoxGeometry(0.14, 0.014, 0.12, 0.003, 1), mats.mtGunmetalIron, 'MT_WealthMonitor_Base', [0.22, H + 0.007, 0.010]);
  addPart(tech, createLathedBeveledCylinder(0.012, 0.190, 0.002, 12), mats.mtChampagneGold, 'MT_WealthMonitor_Neck', [0.22, H + 0.012, 0.010]);
  addPart(tech, createChamferedBoxGeometry(0.072, 0.072, 0.022, 0.003, 1), mats.mtGunmetalIron, 'MT_WealthMonitor_Vesa', [0.22, H + 0.20, 0.008], [0.06, Math.PI, 0]);
  addPart(tech, createChamferedBoxGeometry(0.46, 0.28, 0.018, 0.004, 2), mats.polymerBlack, 'MT_WealthMonitor_Frame', [0.22, H + 0.22, 0.0], [0.06, Math.PI, 0]);
  addPart(tech, createBeveledDecalCardGeometry(0.43, 0.25, 0.002, 0.001), options.switchesActive ? mats.mtConciergeScreenMat : mats.consolePianoBlack, 'MT_WealthMonitor_Screen', [0.22, H + 0.22, -0.011], [0.06, Math.PI, 0]);
  addPart(tech, createChamferedBoxGeometry(0.014, 0.005, 0.006, 0.001, 1), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'MT_WealthMonitor_PowerLED', [0.03, H + 0.092, -0.017], [0.06, Math.PI, 0], false, false);
  addPart(tech, createSculptedKeyboardGeometry(0.30, 0.017, 0.105), mats.polymerBlack, 'MT_Wealth_Keyboard', [0.16, H, -0.25], [0, Math.PI, 0]);
  addPart(tech, createErgonomicMouseGeometry(0.058, 0.030, 0.098), mats.polymerBlack, 'MT_Wealth_Mouse', [-0.04, H, -0.25], [0, Math.PI, 0]);
  // Gold 3-part trust seal embosser & emerald leather client folio
  addPart(tech, createChamferedBoxGeometry(0.054, 0.018, 0.105, 0.003, 1), mats.mtChampagneGold, 'MT_TrustSeal_Base', [-0.42, H + 0.009, -0.26], [0, 0.24, 0]);
  addPart(tech, createChamferedBoxGeometry(0.026, 0.042, 0.032, 0.003, 1), mats.mtGunmetalIron, 'MT_TrustSeal_Throat', [-0.42, H + 0.034, -0.24], [0, 0.24, 0]);
  const mtSealLeverGeo = createTaperedLeverHandleGeometry(0.086, 0.018, 0.012, 0.012);
  mtSealLeverGeo.rotateX(Math.PI * 0.5);
  mtSealLeverGeo.rotateY(Math.PI * 0.5);
  addPart(tech, mtSealLeverGeo, mats.mtChampagneGold, 'MT_TrustSeal_Lever', [-0.42, H + 0.052, -0.236], [-0.22, 0.24, 0]);
  addPart(tech, createChamferedBoxGeometry(0.24, 0.018, 0.30, 0.003, 1), mats.mtEmeraldEnamel, 'MT_ClientDossier_Folio', [0.46, H + 0.009, -0.24], [0, -0.14, 0]);
  root.add(tech);

  // 4. Swiveling Tufted Emerald Leather Client Armchair (`MT_WealthChair_Swivel_Pivot`)
  const chair = new THREE.Group();
  chair.name = 'MT_WealthChair_Swivel_Pivot';
  chair.position.set(-0.14, 0, 0.58);
  chair.rotation.y = Math.PI + 0.12;
  // Grounded circular brass swivel pedestal (y = 0)
  addPart(chair, createLathedBeveledCylinder(0.26, 0.026, 0.004, 28), mats.mtChampagneGold, 'MT_Chair_SwivelDisc', [0, 0, 0]);
  addPart(chair, createLathedBeveledCylinder(0.028, 0.35, 0.003, 18), mats.mtGunmetalIron, 'MT_Chair_Column', [0, 0.024, 0]);
  addPart(chair, createChamferedBoxGeometry(0.18, 0.060, 0.18, 0.006, 2), mats.mtGunmetalIron, 'MT_Chair_TiltMech', [0, 0.34, 0]);
  addPart(chair, createChamferedBoxGeometry(0.56, 0.056, 0.52, 0.012, 2), mats.mtSmokedWalnut, 'MT_Chair_WalnutShell', [0, 0.38, 0]);
  addPart(chair, createChamferedBoxGeometry(0.068, 0.34, 0.026, 0.004, 1), mats.mtGunmetalIron, 'MT_Chair_SpineBar', [0, 0.52, -0.255], [-0.14, 0, 0]);
  addPart(chair, createChamferedBoxGeometry(0.18, 0.14, 0.018, 0.004, 1), mats.mtChampagneGold, 'MT_Chair_SpinePlate', [0, 0.65, -0.255], [-0.14, 0, 0]);
  addPart(chair, createWaterfallSeatCushionGeometry(0.50, 0.095, 0.48), mats.mtEmeraldLeather, 'MT_Chair_EmeraldSeat', [0, 0.44, 0.02]);
  addPart(chair, createTailoredBackCushionGeometry(0.52, 0.46, 0.098), mats.mtEmeraldLeather, 'MT_Chair_EmeraldBack', [0, 0.68, -0.21], [-0.14, 0, 0]);
  for (const ax of [-0.265, 0.265]) {
    const side = ax > 0 ? 'R' : 'L';
    addPart(chair, createChamferedBoxGeometry(0.052, 0.18, 0.052, 0.012, 2), mats.mtSmokedWalnut, `MT_Chair_ArmPost_${side}`, [ax, 0.49, 0.17]);
    addPart(chair, createCurvedChairArmrestGeometry(0.42, 0.064, 0.036), mats.mtSmokedWalnut, `MT_Chair_ArmCap_${side}`, [ax, 0.57, -0.02]);
    addPart(chair, createCurvedChairArmrestGeometry(0.32, 0.050, 0.016), mats.mtEmeraldLeather, `MT_Chair_ArmPad_${side}`, [ax, 0.598, -0.02]);
  }
  if (options.showReferenceContext) {
    root.add(chair);
  }

  explodableParts.push(
    { object: drawer, restPos: drawer.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.32) },
    { object: tech, restPos: tech.position.clone(), explodeOffset: new THREE.Vector3(0, 0.18, 0) },
    ...(options.showReferenceContext
      ? [{ object: chair, restPos: chair.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.28) }]
      : []),
  );

  return root;
}

/**
 * #141 — Metropolitan Trust Bullion Vault Barred Security Gate (1.58 x 2.24 x 0.38m)
 */
export function buildMetroArmoredVaultCageGate(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit12_141_MetroTrust_VaultCageGate';

  const W = 1.58;
  const H = 2.24;
  const D = 0.38;

  // 1. Nero Marquina Marble Portal Architrave & Gunmetal Threshold Sill
  const arch = new THREE.Group();
  arch.name = 'MT_VaultGate_NeroMarble_Arch';
  addPart(arch, createChamferedBoxGeometry(W, 0.044, D, 0.004, 2), mats.mtGunmetalIron, 'MT_VaultGate_Sill', [0, 0.022, 0]);
  for (let t = 0; t < 3; t++) {
    addPart(arch, createChamferedBoxGeometry(W - 0.42, 0.006, 0.014, 0.001, 1), mats.mtChampagneGold, `MT_VaultGate_Tread_${t + 1}`, [0, 0.045, -0.05 + t * 0.05]);
  }
  addPart(arch, createHollowBeveledFrameGeometry(W, H - 0.044, D, 0.25, 0.008, 0.006), mats.mtBlackMarble, 'MT_VaultGate_MarbleSurround', [0, 0.044 + (H - 0.044) * 0.5, 0]);
  addPart(arch, createHollowBeveledFrameGeometry(W - 0.36, H - 0.28, D - 0.04, 0.055, 0.005, 0.004), mats.mtGunmetalIron, 'MT_VaultGate_InnerReveal', [0, 0.044 + (H - 0.28) * 0.5, 0]);
  addPart(arch, createBeveledDecalCardGeometry(0.84, 0.16, 0.005, 0.002), mats.mtBrandPlaqueMat, 'MT_VaultGate_HeaderPlaque', [0, H - 0.135, D * 0.5 + 0.002]);
  addPart(arch, createChamferedBoxGeometry(0.022, 0.12, 0.058, 0.003, 1), mats.mtChampagneGold, 'MT_VaultGate_StrikePlate', [0.508, 0.92, D * 0.5 - 0.075]);
  addPart(arch, createChamferedBoxGeometry(0.012, 0.044, 0.032, 0.001, 1), mats.consolePianoBlack, 'MT_VaultGate_StrikePocket', [0.498, 0.92, D * 0.5 - 0.075]);
  root.add(arch);

  // 2. Heavy Hinged Barred Vault Gate Leaf (`MT_VaultGate_BarredLeaf_Hinge`) with Capstan Wheel & Deadbolts
  const gateW = 0.98;
  const gateH = 1.90;
  const gateHinge = new THREE.Group();
  gateHinge.name = 'MT_VaultGate_BarredLeaf_Hinge';
  gateHinge.position.set(-gateW * 0.5, 1.00, D * 0.5 - 0.075);

  for (const sx of [0.025, gateW - 0.025]) {
    addPart(gateHinge, createChamferedBoxGeometry(0.046, gateH, 0.048, 0.004, 2), mats.mtGunmetalIron, `MT_VaultGate_Stile_${sx < 0.2 ? 'L' : 'R'}`, [sx, 0, 0]);
  }
  for (const ry of [-gateH * 0.5 + 0.024, -0.36, 0.54, gateH * 0.5 - 0.024]) {
    addPart(gateHinge, createChamferedBoxGeometry(gateW, 0.044, 0.046, 0.004, 2), mats.mtGunmetalIron, `MT_VaultGate_Rail_${Math.round(ry * 100)}`, [gateW * 0.5, ry, 0]);
  }
  // 9 Heavy Solid Satin Champagne-Gold Vertical Forged Security Bars
  for (let i = 1; i <= 9; i++) {
    const bx = (i / 10) * gateW;
    addPart(gateHinge, createLathedBeveledCylinder(0.012, gateH - 0.06, 0.002, 16), mats.mtChampagneGold, `MT_VaultGate_Bar_${i}`, [bx, -(gateH - 0.06) * 0.5, 0]);
    addPart(gateHinge, createLathedBeveledCylinder(0.017, 0.026, 0.002, 14), mats.mtEmeraldEnamel, `MT_VaultGate_BarCollar_${i}`, [bx, 0.525, 0]);
  }
  // Center lock housing with Keystone crest & 3-spoke brass capstan wheel (`MT_VaultGate_Wheel_Pivot`)
  addPart(gateHinge, createChamferedBoxGeometry(0.34, 0.34, 0.036, 0.005, 2), mats.mtGunmetalIron, 'MT_VaultGate_LockPlate', [gateW * 0.5, 0.08, 0]);
  addMetropolitanTrustCrest(gateHinge, mats, 'MT_VaultGate_Crest', [gateW * 0.5, 0.28, 0.022], 0.072, 0.010);

  const wheel = new THREE.Group();
  wheel.name = 'MT_VaultGate_Wheel_Pivot';
  wheel.position.set(gateW * 0.5, 0.05, 0.036);
  const rim = createHollowLathedCylinder(0.115, 0.096, 0.018, 0.003, 28);
  rim.rotateX(Math.PI * 0.5);
  addPart(wheel, rim, mats.mtChampagneGold, 'MT_Wheel_Rim');
  const hub = createLathedBeveledCylinder(0.026, 0.026, 0.003, 18);
  hub.rotateX(Math.PI * 0.5);
  addPart(wheel, hub, mats.mtChampagneGold, 'MT_Wheel_Hub');
  for (let s = 0; s < 3; s++) {
    const sp = new THREE.Group();
    sp.rotation.z = (s * Math.PI * 2) / 3;
    addPart(sp, createLathedBeveledCylinder(0.0085, 0.092, 0.001, 12), mats.mtChampagneGold, `MT_Wheel_Spoke_${s + 1}`, [0, 0.014, 0.006]);
    wheel.add(sp);
  }
  const crankGrip = createLathedBeveledCylinder(0.009, 0.036, 0.002, 14);
  crankGrip.rotateX(Math.PI * 0.5);
  addPart(wheel, crankGrip, mats.mtGunmetalIron, 'MT_Wheel_CrankGrip', [0, 0.105, 0.014]);
  gateHinge.add(wheel);

  // Sliding Deadbolt Lockbox + Throw Bolt (`MT_VaultGate_Deadbolt`)
  addPart(gateHinge, createChamferedBoxGeometry(0.18, 0.14, 0.046, 0.004, 2), mats.mtGunmetalIron, 'MT_VaultGate_BoltCase', [gateW - 0.11, -0.08, 0]);
  addPart(gateHinge, createChamferedBoxGeometry(0.13, 0.030, 0.024, 0.002, 1), mats.mtChampagneGold, 'MT_VaultGate_Deadbolt', [gateW - 0.025, -0.08, 0]);
  const key = buildCamLockAssembly(mats, 'MT_VaultGate_KeyLock', 0.014, 0.022);
  key.position.set(gateW - 0.11, -0.08, 0.024);
  gateHinge.add(key);

  for (const hy of [-0.68, 0, 0.68]) {
    addPart(gateHinge, createLathedBeveledCylinder(0.016, 0.072, 0.002, 14), mats.mtChampagneGold, `MT_VaultGate_HingePin_${hy}`, [0, hy - 0.036, 0.028]);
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
  if (options.doorOpen) gateHinge.rotation.y = -1.78;

  // 3. Dual Architectural Sconces & Right-Jamb Dual-Custody Keypad
  const tech = new THREE.Group();
  tech.name = 'MT_VaultGate_DualCustody_Tech';
  for (const sx of [-0.56, 0.56]) {
    addPart(tech, createChamferedBoxGeometry(0.064, 0.095, 0.046, 0.004, 2), mats.mtChampagneGold, `MT_VaultSconce_${sx > 0 ? 'R' : 'L'}`, [sx, H - 0.34, D * 0.5 + 0.016]);
    addPart(tech, createLathedBeveledCylinder(0.020, 0.048, 0.004, 14), options.switchesActive ? mats.mtChampagneGlow : mats.ledDimIdle, `MT_VaultSconceBulb_${sx > 0 ? 'R' : 'L'}`, [sx, H - 0.30, D * 0.5 + 0.030], [0, 0, 0], false, false);
  }
  addPart(tech, createChamferedBoxGeometry(0.115, 0.185, 0.034, 0.004, 2), mats.mtGunmetalIron, 'MT_VaultGate_KeypadBox', [0.66, 1.20, D * 0.5 + 0.014]);
  addPart(tech, createBeveledDecalCardGeometry(0.090, 0.150, 0.003, 0.001), options.switchesActive ? mats.bankVaultKeypadMat : mats.polymerBlack, 'MT_VaultGate_KeypadFace', [0.66, 1.20, D * 0.5 + 0.033]);
  root.add(tech);

  explodableParts.push(
    { object: gateHinge, restPos: gateHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.24) },
    { object: tech, restPos: tech.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, 0.12) },
  );

  return root;
}

/**
 * #142 — Metropolitan Trust Executive Art-Deco PTZ Security Camera (0.24 x 0.34 x 0.34m)
 */
export function buildMetroSecurityCamera(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit12_142_MetroTrust_SecurityCamera';

  const active = options.switchesActive;

  // 1. Grounded Nero Marquina Marble Plinth, EMT Conduit Riser, Fluted Walnut Wall Rose & Pendant Gooseneck Arm
  const bracket = new THREE.Group();
  bracket.name = 'MT_Camera_WallBracket_Plinth';

  // Always-grounded foot pad & Nero marble junction boot at y = 0
  addPart(bracket, createChamferedBoxGeometry(0.145, 0.014, 0.125, 0.003, 2), mats.mtChampagneGold, 'MT_Camera_FootPlinth', [0, 0.007, 0.022]);
  addPart(bracket, createChamferedBoxGeometry(0.120, 0.024, 0.100, 0.004, 2), mats.mtBlackMarble, 'MT_Camera_MarbleBoot', [0, 0.025, 0.022]);
  addPart(bracket, createLathedBeveledCylinder(0.014, 0.212, 0.002, 18), mats.mtChampagneGold, 'MT_Camera_PedestalPost', [0, 0.036, 0.022]);

  if (options.showReferenceContext) {
    // Fluted smoked-walnut wall mount backplate & gold conduit run
    addPart(bracket, createChamferedBoxGeometry(0.155, 0.175, 0.016, 0.004, 2), mats.mtSmokedWalnut, 'MT_Camera_WallBackplate', [0, 0.248, 0.008]);
    addPart(bracket, createLathedBeveledCylinder(0.009, 0.20, 0.0015, 14), mats.mtChampagneGold, 'MT_Camera_ConduitPipe', [-0.038, 0.036, 0.016]);
    for (const cy of [0.10, 0.17]) {
      addPart(bracket, createChamferedBoxGeometry(0.032, 0.014, 0.016, 0.002, 1), mats.mtGunmetalIron, `MT_Camera_ConduitClamp_${cy}`, [-0.038, cy, 0.016]);
    }
    addPart(bracket, createBeveledDecalCardGeometry(0.088, 0.020, 0.003, 0.001), mats.mtBrandPlaqueMat, 'MT_Camera_UnitPlacard', [0, 0.025, 0.073]);
  }

  // Wall rosette collar flange & lag bolts (flange goes z = 0.020..0.036, so bolts sit proud at 0.037)
  const wallGasketGeo = createLathedBeveledCylinder(0.062, 0.008, 0.002, 28);
  wallGasketGeo.rotateX(Math.PI * 0.5);
  addPart(bracket, wallGasketGeo, mats.mtBlackMarble, 'MT_Camera_WallGasket', [0, 0.252, 0.016]);

  const flangeGeo = createLathedBeveledCylinder(0.056, 0.016, 0.004, 28);
  flangeGeo.rotateX(Math.PI * 0.5);
  addPart(bracket, flangeGeo, mats.mtChampagneGold, 'MT_Camera_WallFlange', [0, 0.252, 0.021]);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const bolt = buildHexBolt(mats, `MT_Camera_WallBolt_${i + 1}`, 0.0038, 0.0038, mats.mtGunmetalIron);
    bolt.rotation.x = Math.PI * 0.5;
    bolt.position.set(Math.cos(a) * 0.042, 0.252 + Math.sin(a) * 0.042, 0.037);
    bracket.add(bolt);
  }

  addMetropolitanTrustCrest(bracket, mats, 'MT_Camera_RosetteCrest', [0, 0.308, 0.024], 0.030, 0.006);

  // Swept gooseneck pendant arm connecting wall rosette to overhead PTZ dome shroud
  addPart(
    bracket,
    createCurvedWireGeometry(
      [
        [0, 0.252, 0.028],
        [0, 0.296, 0.082],
        [0, 0.306, 0.156],
        [0, 0.288, 0.190],
        [0, 0.246, 0.194],
      ],
      0.0175,
      28,
      16,
    ),
    mats.mtGunmetalIron,
    'MT_Camera_GooseneckArm',
  );
  addPart(bracket, createLathedBeveledCylinder(0.031, 0.022, 0.004, 24), mats.mtChampagneGold, 'MT_Camera_PendantCollar', [0, 0.236, 0.194]);
  root.add(bracket);

  // 2. Forest-Emerald Flared Dome Shroud & Satin Champagne-Gold Skirt Trim
  const shroud = new THREE.Group();
  shroud.name = 'MT_Camera_Emerald_Shroud';
  shroud.position.set(0, 0.208, 0.194);

  addPart(shroud, createLathedBeveledCylinder(0.064, 0.022, 0.005, 30), mats.mtGunmetalIron, 'MT_Camera_ShroudNeck', [0, 0.016, 0]);
  addPart(shroud, createLathedBeveledCylinder(0.086, 0.034, 0.008, 32), mats.mtEmeraldEnamel, 'MT_Camera_EmeraldBell', [0, -0.004, 0]);
  addPart(shroud, createHollowLathedCylinder(0.090, 0.074, 0.022, 0.003, 32), mats.mtChampagneGold, 'MT_Camera_ChampagneSkirt', [0, -0.016, 0]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.55;
    const scr = buildHexBolt(mats, `MT_Camera_TamperBolt_${i + 1}`, 0.0024, 0.0020, mats.mtGunmetalIron);
    scr.rotation.z = -Math.PI * 0.5;
    scr.rotation.y = a;
    scr.position.set(Math.cos(a) * 0.088, -0.012, Math.sin(a) * 0.088);
    shroud.add(scr);
  }
  const sideLock = buildCamLockAssembly(mats, 'MT_Camera_ServiceLock', 0.007, 0.011);
  sideLock.rotation.y = Math.PI * 0.5;
  sideLock.position.set(0.084, 0.008, 0);
  shroud.add(sideLock);
  root.add(shroud);

  // 3. Motorized Pan/Yaw U-Yoke Gimbal (`MT_Camera_PanYaw_Pivot`) + Tiltable Optical Eye (`MT_Camera_TiltOptics_Pivot`)
  const panPivot = new THREE.Group();
  panPivot.name = 'MT_Camera_PanYaw_Pivot';
  panPivot.position.set(0, 0.192, 0.194);

  const baffleGeo = new THREE.SphereGeometry(0.064, 24, 14, 0, Math.PI * 2, Math.PI * 0.50, Math.PI * 0.50);
  finalizePbrGeometry(baffleGeo);
  addPart(panPivot, baffleGeo, mats.mtGunmetalIron, 'MT_Camera_InnerBaffle', [0, 0.012, 0]);
  addPart(panPivot, createLathedBeveledCylinder(0.026, 0.016, 0.003, 20), mats.mtChampagneGold, 'MT_Camera_SlipRing', [0, 0.010, 0]);

  for (const sx of [-1, 1]) {
    addPart(panPivot, createChamferedBoxGeometry(0.008, 0.048, 0.020, 0.002, 2), mats.mtChampagneGold, `MT_Camera_YokeArm_${sx > 0 ? 'R' : 'L'}`, [sx * 0.045, -0.004, 0]);
  }

  const tiltPivot = new THREE.Group();
  tiltPivot.name = 'MT_Camera_TiltOptics_Pivot';
  tiltPivot.position.set(0, -0.010, 0);
  // Parks straight downward when disabled; angled forward/down on patrol when active
  tiltPivot.rotation.x = active ? 0.42 : 1.35;

  const orbGeo = new THREE.SphereGeometry(0.040, 24, 18);
  finalizePbrGeometry(orbGeo);
  addPart(tiltPivot, orbGeo, mats.mtGunmetalIron, 'MT_Camera_OpticOrb');
  for (const sx of [-1, 1]) {
    const cheekGeo = createLathedBeveledCylinder(0.019, 0.008, 0.002, 18);
    cheekGeo.rotateZ(Math.PI * 0.5);
    addPart(tiltPivot, cheekGeo, mats.mtEmeraldEnamel, `MT_Camera_CheekPlate_${sx > 0 ? 'R' : 'L'}`, [sx * 0.036, 0, 0]);
  }

  const barrelGeo = createHollowLathedCylinder(0.022, 0.0155, 0.024, 0.002, 24);
  barrelGeo.rotateX(Math.PI * 0.5);
  addPart(tiltPivot, barrelGeo, mats.mtChampagneGold, 'MT_Camera_LensBarrel', [0, 0, 0.032]);

  const lensDiskGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.004, 24);
  lensDiskGeo.rotateX(Math.PI * 0.5);
  finalizePbrGeometry(lensDiskGeo);
  addPart(
    tiltPivot,
    lensDiskGeo,
    active ? mats.cctvLensGlassMat : mats.consolePianoBlack,
    'MT_Camera_OpticalLens',
    [0, 0, 0.040],
    [0, 0, 0],
    false,
    false,
  );

  // 12-diode Infrared Night-Vision Ring
  const irCarrierGeo = createHollowLathedCylinder(0.031, 0.022, 0.005, 0.001, 24);
  irCarrierGeo.rotateX(Math.PI * 0.5);
  addPart(tiltPivot, irCarrierGeo, mats.polymerBlack, 'MT_Camera_IRRingCarrier', [0, 0, 0.032]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const diodeGeo = new THREE.SphereGeometry(0.0025, 8, 8);
    finalizePbrGeometry(diodeGeo);
    addPart(
      tiltPivot,
      diodeGeo,
      active ? mats.ledRedActive : mats.ledDimIdle,
      `MT_Camera_IRDiode_${i + 1}`,
      [Math.cos(a) * 0.0265, Math.sin(a) * 0.0265, 0.035],
      [0, 0, 0],
      false,
      false,
    );
  }

  panPivot.add(tiltPivot);
  root.add(panPivot);

  // 4. Smoked Polycarbonate Hemispherical Dome Bubble
  const smokedDome = new THREE.Group();
  smokedDome.name = 'MT_Camera_SmokedDome';
  smokedDome.position.set(0, 0.192, 0.194);
  const domeGeo = new THREE.SphereGeometry(0.074, 28, 18, 0, Math.PI * 2, Math.PI * 0.50, Math.PI * 0.50);
  finalizePbrGeometry(domeGeo);
  addPart(smokedDome, domeGeo, mats.temperedGlass, 'MT_Camera_PolyDomeGlass', [0, 0, 0], [0, 0, 0], false, false);
  addPart(smokedDome, createHollowLathedCylinder(0.075, 0.071, 0.008, 0.001, 32), mats.mtChampagneGold, 'MT_Camera_DomeRim', [0, -0.004, 0]);
  root.add(smokedDome);

  // 5. Front Telemetry Status Beacon
  const statusBeacon = new THREE.Group();
  statusBeacon.name = 'MT_Camera_StatusBeacon';
  statusBeacon.position.set(0, 0.208, 0.194);
  const bezelGeo = createHollowLathedCylinder(0.011, 0.007, 0.008, 0.0015, 18);
  bezelGeo.rotateX(Math.PI * 0.5);
  addPart(statusBeacon, bezelGeo, mats.mtChampagneGold, 'MT_Camera_BeaconBezel', [0, -0.005, 0.088]);
  const jewelGeo = new THREE.SphereGeometry(0.0068, 12, 10);
  finalizePbrGeometry(jewelGeo);
  addPart(
    statusBeacon,
    jewelGeo,
    active ? mats.ledGreenActive : mats.ledDimIdle,
    'MT_Camera_BeaconJewel',
    [0, -0.005, 0.092],
    [0, 0, 0],
    false,
    false,
  );
  root.add(statusBeacon);

  explodableParts.push(
    { object: shroud, restPos: shroud.position.clone(), explodeOffset: new THREE.Vector3(0, 0.07, 0) },
    { object: panPivot, restPos: panPivot.position.clone(), explodeOffset: new THREE.Vector3(0, -0.06, 0.03) },
    { object: smokedDome, restPos: smokedDome.position.clone(), explodeOffset: new THREE.Vector3(0, -0.13, 0.04) },
    { object: statusBeacon, restPos: statusBeacon.position.clone(), explodeOffset: new THREE.Vector3(0, 0.04, 0.07) },
    { object: bracket, restPos: bracket.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.08) },
  );

  return root;
}
