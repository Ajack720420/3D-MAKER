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
  createChaseOctagonBarGeometry,
  createCurvedBankerLampShadeGeometry,
  createCurvedWireGeometry,
  createGoldBullionBarGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createSwivelCasterForkGeometry,
  createTubularHandleGeometry,
  createZippedDepositPouchGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import { addCashBundle } from './buildKit9BackOffice';

export function addChaseOctagonEmblem(
  parent: THREE.Object3D,
  mat: THREE.Material,
  name: string,
  pos: [number, number, number],
  radius = 0.08,
  depth = 0.016,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...pos);
  const wedgeGeo = createChaseOctagonBarGeometry(radius * 1.48, radius * 0.44, depth);
  const offset = radius * 0.42;
  for (let i = 0; i < 4; i++) {
    const holder = new THREE.Group();
    holder.rotation.z = (i * Math.PI) / 2;
    addPart(holder, wedgeGeo, mat, `${name}_Bar_${i + 1}`, [0, offset, 0]);
    g.add(holder);
  }
  parent.add(g);
  return g;
}

export function addGoldBullionStack(
  parent: THREE.Object3D,
  mat: THREE.Material,
  name: string,
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
): void {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...pos);
  g.rotation.set(...rot);
  const barGeo = createGoldBullionBarGeometry(0.068, 0.030, 0.138);
  addPart(g, barGeo, mat, `${name}_Bar_L`, [-0.039, 0, 0]);
  addPart(g, barGeo, mat, `${name}_Bar_R`, [0.039, 0, 0]);
  addPart(g, barGeo, mat, `${name}_Bar_Top`, [0, 0.030, 0], [0, 0.05, 0]);
  parent.add(g);
}

/**
 * #112 — Modern Blue Lobby Walk-Up ATM & Internal Cash Vault (0.76 x 1.72 x 0.74m)
 */
export function buildCobaltAtmLobbyKiosk(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit10_112_Chase_ATM_Kiosk';

  const W = 0.76;
  const D = 0.68;

  // 1. Anchored Dark-Slate Pedestal & Armored Safe Lower Housing (y = 0..0.82)
  const lower = new THREE.Group();
  lower.name = 'ATM_Lower_Safe_Base';
  addPart(lower, createChamferedBoxGeometry(W + 0.04, 0.044, D + 0.04, 0.005, 2), mats.darkAnodizedMetal, 'ATM_Floor_Plinth', [0, 0.022, 0]);
  for (const bx of [-0.33, 0.33]) {
    for (const bz of [-0.28, 0.28]) {
      const bolt = buildHexBolt(mats, `ATM_Anchor_${bx}_${bz}`, 0.009, 0.008);
      bolt.position.set(bx, 0.045, bz);
      lower.add(bolt);
    }
  }
  // Hollow lower safe cavity so hinged ATM vault door opens cleanly to reveal cash cassettes!
  addPart(lower, createChamferedBoxGeometry(W, 0.04, D, 0.005, 2), mats.officeSlateSteel, 'ATM_Safe_Floor', [0, 0.064, 0]);
  addPart(lower, createChamferedBoxGeometry(W, 0.042, D, 0.005, 2), mats.officeSlateSteel, 'ATM_Safe_Ceiling', [0, 0.80, 0]);
  addPart(lower, createChamferedBoxGeometry(W, 0.74, 0.042, 0.005, 2), mats.officeSlateSteel, 'ATM_Safe_Back', [0, 0.43, -D * 0.5 + 0.021]);
  for (const sx of [-1, 1]) {
    addPart(lower, createChamferedBoxGeometry(0.042, 0.74, D, 0.005, 2), mats.officeSlateSteel, `ATM_Safe_Side_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.021), 0.43, 0]);
  }
  addPart(lower, createChamferedBoxGeometry(W - 0.10, 0.016, D - 0.12, 0.002, 1), mats.industrialSteelGray, 'ATM_Cassette_Shelf', [0, 0.42, -0.02]);

  if (options.showReferenceContext) {
    // 4 stacked bank-note currency cassettes inside the ATM vault
    const cassetteColors = [mats.chaseCobaltBlue, mats.ledGreenActive, mats.officeSlateSteel, mats.chaseCobaltBlue];
    for (let i = 0; i < 4; i++) {
      const row = Math.floor(i / 2);
      const col = i % 2;
      const cx = (col - 0.5) * 0.28;
      const cy = row === 0 ? 0.168 : 0.512;
      addPart(lower, createChamferedBoxGeometry(0.22, 0.17, 0.42, 0.006, 2), mats.darkAnodizedMetal, `ATM_CashCassette_${i + 1}`, [cx, cy, 0.02]);
      addPart(lower, createChamferedBoxGeometry(0.18, 0.032, 0.014, 0.002, 1), cassetteColors[i], `Cassette_Stripe_${i + 1}`, [cx, cy + 0.045, 0.232]);
      addPart(lower, createChamferedBoxGeometry(0.068, 0.026, 0.006, 0.001, 1), mats.chromeHardware, `Cassette_DenomBadge_${i + 1}`, [cx - 0.055, cy - 0.045, 0.232]);
      addPart(lower, createLathedBeveledCylinder(0.008, 0.010, 0.001, 12), mats.brassLock, `Cassette_Lock_${i + 1}`, [cx + 0.068, cy - 0.045, 0.230], [Math.PI * 0.5, 0, 0]);
      addPart(lower, createTubularHandleGeometry(0.11, 0.022, 0.006), mats.chromeHardware, `Cassette_Handle_${i + 1}`, [cx, cy - 0.018, 0.228], [0, 0, 0]);
    }
  }
  root.add(lower);

  // Lower Hinged Vault Service Door (`ATM_Vault_Door_Hinge`)
  const doorHinge = new THREE.Group();
  doorHinge.name = 'ATM_Vault_Door_Hinge';
  doorHinge.position.set(-W * 0.5 + 0.044, 0.43, D * 0.5 - 0.016);
  const doorW = W - 0.088;
  addPart(doorHinge, createChamferedBoxGeometry(doorW, 0.695, 0.034, 0.005, 2), mats.officeSlateSteel, 'ATM_VaultDoor_Slab', [doorW * 0.5, 0, 0]);
  addPart(doorHinge, createChamferedBoxGeometry(doorW - 0.08, 0.58, 0.008, 0.002, 1), mats.chaseCobaltBlue, 'ATM_VaultDoor_BluePanel', [doorW * 0.5, 0, 0.018]);
  addPart(doorHinge, createLathedBeveledCylinder(0.032, 0.024, 0.003, 20), mats.chromeHardware, 'ATM_VaultDial_Collar', [doorW * 0.72, 0.10, 0.020], [Math.PI * 0.5, 0, 0]);
  addPart(doorHinge, createLathedBeveledCylinder(0.022, 0.018, 0.002, 18), mats.knurledSteelDark, 'ATM_VaultDial_Knob', [doorW * 0.72, 0.10, 0.038], [Math.PI * 0.5, 0, 0]);
  addPart(doorHinge, createChamferedBoxGeometry(0.024, 0.42, 0.016, 0.002, 1), mats.chromeHardware, 'ATM_Door_BoltBar', [doorW - 0.035, 0, -0.020]);
  for (const by of [-0.15, 0.15]) {
    const bolt = createLathedBeveledCylinder(0.011, 0.044, 0.002, 12);
    bolt.rotateZ(-Math.PI * 0.5);
    addPart(doorHinge, bolt, mats.chromeHardware, `ATM_Door_Bolt_${by}`, [doorW - 0.022, by, -0.020]);
  }
  addPart(doorHinge, createTubularHandleGeometry(0.12, 0.028, 0.007), mats.chromeHardware, 'ATM_VaultDoor_Handle', [doorW * 0.84, -0.02, 0.020], [0, 0, Math.PI * 0.5]);
  for (const hy of [-0.22, 0.22]) {
    addPart(doorHinge, createLathedBeveledCylinder(0.012, 0.056, 0.002, 14), mats.chromeHardware, `ATM_DoorHinge_${hy}`, [0, hy - 0.028, 0.016]);
  }
  root.add(doorHinge);

  hingedSet.add(doorHinge);
  hingedParts.push({
    group: doorHinge,
    axis: 'y',
    closedRad: 0,
    openRad: -1.82,
    closedPos: doorHinge.position.clone(),
  });
  if (options.doorOpen) {
    doorHinge.rotation.y = -1.82;
  }

  // 2. Upper Blue-Surround ATM Head Unit, Touchscreen, PIN Pad & Canopy Hood (y = 0.82..1.72)
  const fascia = new THREE.Group();
  fascia.name = 'ATM_Upper_Fascia_Head';
  addPart(fascia, createChamferedBoxGeometry(W + 0.02, 0.72, D - 0.08, 0.008, 2), mats.chaseCobaltBlue, 'ATM_Head_CobaltCabinet', [0, 1.18, -0.04]);
  // Brushed stainless angled operator bezel recessed inside privacy wings
  addPart(fascia, createChamferedBoxGeometry(W - 0.08, 0.62, 0.04, 0.005, 2), mats.scuffedStainless, 'ATM_Operator_Bezel', [0, 1.17, 0.275]);
  // Side privacy blinders flanking PIN & screen
  for (const sx of [-1, 1]) {
    addPart(fascia, createAngledWedgeHousingGeometry(0.032, 0.60, 0.16, 0.05, 0.004), mats.chaseCobaltBlue, `ATM_PrivacyWing_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.018), 1.17, 0.31]);
  }
  // Top backlit CHASE ATM Header Canopy Hood
  addPart(fascia, createChamferedBoxGeometry(W + 0.04, 0.18, D + 0.04, 0.008, 2), mats.chaseCobaltBlue, 'ATM_Header_Canopy', [0, 1.63, 0.01]);
  addPart(fascia, createBeveledDecalCardGeometry(W - 0.06, 0.145, 0.004, 0.002), options.switchesActive ? mats.bankAtmHeaderMat : mats.chaseCobaltBlue, 'ATM_Header_Marquee', [0, 1.63, D * 0.5 + 0.032]);

  // 19" ATM Touchscreen + softkeys on both sides
  addPart(fascia, createChamferedBoxGeometry(0.40, 0.30, 0.016, 0.004, 2), mats.darkAnodizedMetal, 'ATM_Screen_Bezel', [-0.08, 1.29, 0.296]);
  addPart(fascia, createBeveledDecalCardGeometry(0.35, 0.26, 0.003, 0.001), options.switchesActive ? mats.bankAtmScreenMat : mats.consolePianoBlack, 'ATM_Touchscreen', [-0.08, 1.29, 0.306]);
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      addPart(fascia, createChamferedBoxGeometry(0.016, 0.012, 0.008, 0.002, 1), mats.chromeHardware, `ATM_Softkey_${sx}_${k}`, [-0.08 + sx * 0.19, 1.36 - k * 0.05, 0.304]);
    }
  }

  // Green anti-skim EMV card reader + NFC tap reader + receipt printer chute (right side)
  addPart(fascia, createChamferedBoxGeometry(0.115, 0.068, 0.032, 0.005, 2), options.switchesActive ? mats.ledGreenActive : mats.polymerBlack, 'ATM_Card_Reader_Hood', [0.22, 1.24, 0.308]);
  addPart(fascia, createChamferedBoxGeometry(0.072, 0.009, 0.014, 0.001, 1), mats.polymerBlack, 'ATM_Card_Slot', [0.22, 1.24, 0.324]);
  addPart(fascia, createChamferedBoxGeometry(0.095, 0.095, 0.018, 0.004, 2), mats.darkAnodizedMetal, 'ATM_NFC_TapPad', [0.22, 1.36, 0.30]);
  addPart(fascia, createChamferedBoxGeometry(0.058, 0.008, 0.004, 0.001, 1), options.switchesActive ? mats.chaseCobaltGlow : mats.ledDimIdle, 'ATM_NFC_TapGlow', [0.22, 1.385, 0.310]);
  addPart(fascia, createChamferedBoxGeometry(0.115, 0.055, 0.022, 0.003, 1), mats.darkAnodizedMetal, 'ATM_Receipt_Chute', [0.22, 1.13, 0.302]);
  addPart(fascia, createChamferedBoxGeometry(0.068, 0.003, 0.022, 0.001, 1), mats.officePaperWhite, 'ATM_Receipt_Slip', [0.22, 1.125, 0.320], [0.28, 0, 0]);
  addPart(fascia, createLathedBeveledCylinder(0.004, 0.004, 0.001, 10), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'ATM_Receipt_LED', [0.26, 1.148, 0.314], [Math.PI * 0.5, 0, 0]);

  // Angled PIN Pad Shelf + Privacy Shield + Crisp Numeric Keypad + Cash Dispenser Pocket
  addPart(fascia, createAngledWedgeHousingGeometry(0.38, 0.068, 0.19, 0.07, 0.006), mats.darkAnodizedMetal, 'ATM_PIN_Deck', [-0.08, 0.99, 0.34]);
  addPart(fascia, createBeveledDecalCardGeometry(0.165, 0.125, 0.006, 0.002), mats.bankAtmPinPadMat, 'ATM_PIN_Plate', [-0.08, 0.996, 0.378], [-1.055, 0, 0]);
  for (const sx of [-1, 1]) {
    addPart(fascia, createChamferedBoxGeometry(0.014, 0.054, 0.14, 0.002, 1), mats.scuffedStainless, `ATM_PIN_Shield_${sx > 0 ? 'R' : 'L'}`, [-0.08 + sx * 0.092, 1.018, 0.374]);
  }
  // Cash dispenser shutter bay with green indicator strip & stainless bill exit lip
  addPart(fascia, createChamferedBoxGeometry(0.28, 0.078, 0.036, 0.004, 2), mats.darkAnodizedMetal, 'ATM_Cash_DispenserBay', [-0.08, 0.91, 0.302]);
  addPart(fascia, createChamferedBoxGeometry(0.22, 0.016, 0.022, 0.002, 1), mats.scuffedStainless, 'ATM_Cash_ExitLip', [-0.08, 0.892, 0.318]);
  addPart(fascia, createChamferedBoxGeometry(0.22, 0.012, 0.012, 0.002, 1), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'ATM_Cash_ReadyLED', [-0.08, 0.935, 0.320]);
  // Security Pinhole Lens above screen
  addPart(fascia, createLathedBeveledCylinder(0.014, 0.012, 0.002, 14), mats.polymerBlack, 'ATM_Fascia_CamBezel', [-0.08, 1.48, 0.296], [Math.PI * 0.5, 0, 0]);
  root.add(fascia);

  explodableParts.push(
    { object: fascia, restPos: fascia.position.clone(), explodeOffset: new THREE.Vector3(0, 0.16, 0) },
    { object: doorHinge, restPos: doorHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.18) },
  );

  return root;
}

/**
 * #113 — Modular Stainless Safe-Deposit Box Wall Bank (1.38 x 1.88 x 0.44m)
 */
export function buildSafeDepositBoxWall(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit10_113_SafeDeposit_BoxWall';

  const W = 1.38;
  const H = 1.88;
  const D = 0.44;

  // 1. Armored Brushed-Stainless Outer Vault Cabinet Frame grounded cleanly at y = 0 (real hollow front vault bay!)
  const cabinet = new THREE.Group();
  cabinet.name = 'SafeDeposit_Armored_Cabinet';
  addPart(cabinet, createChamferedBoxGeometry(W, 0.08, D, 0.004, 2), mats.darkAnodizedMetal, 'Cabinet_KickPlinth', [0, 0.04, 0]);
  addPart(cabinet, createChamferedBoxGeometry(W, H - 0.08, 0.12, 0.006, 2), mats.officeSlateSteel, 'Cabinet_RearBulkhead', [0, 0.08 + (H - 0.08) * 0.5, -D * 0.5 + 0.06]);
  for (const sx of [-1, 1]) {
    addPart(cabinet, createChamferedBoxGeometry(0.06, H - 0.08, D - 0.03, 0.005, 2), mats.officeSlateSteel, `Cabinet_SideWall_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.03), 0.08 + (H - 0.08) * 0.5, -0.015]);
  }
  addPart(cabinet, createChamferedBoxGeometry(W, 0.07, D - 0.03, 0.005, 2), mats.officeSlateSteel, 'Cabinet_TopRoof', [0, H - 0.035, -0.015]);
  addPart(cabinet, createHollowBeveledFrameGeometry(W + 0.02, H - 0.06, 0.045, 0.055, 0.005, 0.004), mats.darkAnodizedMetal, 'Cabinet_FrontSurround', [0, H * 0.5 + 0.03, D * 0.5 - 0.012]);
  // Top Chase Safe Deposit header plate
  addPart(cabinet, createBeveledDecalCardGeometry(0.46, 0.11, 0.003, 0.001), mats.bankDepositBoxPlateMat, 'Cabinet_Box_SerialPlate', [0, H - 0.14, D * 0.5 + 0.006]);
  root.add(cabinet);

  // 2. Grid of Modular Safe-Deposit Locker Doors (4 columns x 5 rows; Box #114 at col 2, row 2 is hinged!)
  const lockers = new THREE.Group();
  lockers.name = 'SafeDeposit_Locker_Grid';
  const cols = 4;
  const rows = 5;
  const cellW = 0.295;
  const cellH = 0.265;
  const startX = -((cols - 1) * (cellW + 0.016)) * 0.5;
  const startY = 0.28;
  const heroCol = 2;
  const heroRow = 2;

  const lockerPullGeo = createTubularHandleGeometry(0.032, 0.011, 0.0028);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = startX + c * (cellW + 0.016);
      const cy = startY + r * (cellH + 0.016);
      const isHero = r === heroRow && c === heroCol;
      if (isHero) {
        // Brushed stainless sleeve lining Box #114 cavity so opening door reveals crisp interior depth & loot
        addPart(lockers, createHollowBeveledFrameGeometry(cellW, cellH, 0.30, 0.012, 0.002, 0.001), mats.scuffedStainless, 'Box114_InteriorCavity', [cx, cy, D * 0.5 - 0.15]);
        continue;
      }
      addPart(lockers, createChamferedBoxGeometry(cellW, cellH, 0.022, 0.003, 2), mats.scuffedStainless, `DepositDoor_${r}_${c}`, [cx, cy, D * 0.5 - 0.006]);
      // Dual-custody brass keyholes + brushed pull ring + brass number tag
      for (const kx of [-0.045, -0.015]) {
        const lock = buildCamLockAssembly(mats, `BoxLock_${r}_${c}_${kx}`, 0.008, 0.010);
        lock.position.set(cx + kx, cy + 0.02, D * 0.5 + 0.005);
        lockers.add(lock);
      }
      addPart(lockers, createChamferedBoxGeometry(0.052, 0.026, 0.004, 0.001, 1), mats.brassLock, `BoxTag_${r}_${c}`, [cx + 0.075, cy + 0.07, D * 0.5 + 0.006]);
      addPart(lockers, lockerPullGeo, mats.chromeHardware, `BoxPull_${r}_${c}`, [cx + 0.075, cy - 0.04, D * 0.5 + 0.004]);
    }
  }
  // Crisp anodized grid dividers separating safe-deposit locker columns and rows
  for (let c = 0; c < cols - 1; c++) {
    const dx = startX + (c + 0.5) * (cellW + 0.016);
    addPart(lockers, createChamferedBoxGeometry(0.008, rows * (cellH + 0.016), 0.016, 0.001, 1), mats.darkAnodizedMetal, `Locker_DividerV_${c}`, [dx, startY + 2 * (cellH + 0.016), D * 0.5 - 0.006]);
  }
  for (let r = 0; r < rows - 1; r++) {
    const dy = startY + (r + 0.5) * (cellH + 0.016);
    addPart(lockers, createChamferedBoxGeometry(cols * (cellW + 0.016), 0.008, 0.016, 0.001, 1), mats.darkAnodizedMetal, `Locker_DividerH_${r}`, [0, dy, D * 0.5 - 0.006]);
  }
  root.add(lockers);

  // 3. Hinged Hero Locker Door #114 + Pull-Out Bond Box Loot
  const hx = startX + heroCol * (cellW + 0.016);
  const hy = startY + heroRow * (cellH + 0.016);
  const doorHinge = new THREE.Group();
  doorHinge.name = 'SafeDeposit_Door114_Hinge';
  doorHinge.position.set(hx - cellW * 0.5, hy, D * 0.5 - 0.004);
  addPart(doorHinge, createChamferedBoxGeometry(cellW, cellH, 0.024, 0.003, 2), mats.chaseCobaltBlue, 'Box114_DoorSlab', [cellW * 0.5, 0, 0]);
  addPart(doorHinge, createBeveledDecalCardGeometry(0.095, 0.048, 0.003, 0.001), mats.bankDepositBoxPlateMat, 'Box114_Plate', [cellW * 0.5 + 0.06, 0.06, 0.014]);
  for (const kx of [0.05, 0.09]) {
    const lock = buildCamLockAssembly(mats, `Box114_DualLock_${kx}`, 0.009, 0.012);
    lock.position.set(kx, -0.02, 0.012);
    doorHinge.add(lock);
  }
  addPart(doorHinge, createTubularHandleGeometry(0.05, 0.018, 0.005), mats.chromeHardware, 'Box114_PullHandle', [cellW - 0.045, -0.03, 0.011], [0, 0, Math.PI * 0.5]);
  root.add(doorHinge);

  // Pull-Out Black Steel Bond Box sitting neatly behind closed door (z=0.04) and sliding out +0.24m when open
  const bondTray = new THREE.Group();
  bondTray.name = 'SafeDeposit_BondBox_Loot';
  bondTray.position.set(hx, hy - 0.015, 0.04);
  addPart(bondTray, createChamferedBoxGeometry(cellW - 0.036, 0.014, 0.25, 0.002, 1), mats.darkAnodizedMetal, 'BondBox_Floor', [0, -0.075, 0]);
  addPart(bondTray, createChamferedBoxGeometry(cellW - 0.044, 0.006, 0.23, 0.001, 1), mats.velvetCharcoal, 'BondBox_VelvetPad', [0, -0.064, 0]);
  for (const sx of [-1, 1]) {
    addPart(bondTray, createChamferedBoxGeometry(0.012, 0.11, 0.25, 0.002, 1), mats.darkAnodizedMetal, `BondBox_Wall_${sx}`, [sx * (cellW * 0.5 - 0.024), -0.02, 0]);
  }
  addPart(bondTray, createChamferedBoxGeometry(cellW - 0.036, 0.11, 0.012, 0.002, 1), mats.darkAnodizedMetal, 'BondBox_BackWall', [0, -0.02, -0.12]);
  addPart(bondTray, createChamferedBoxGeometry(cellW - 0.036, 0.11, 0.012, 0.002, 1), mats.darkAnodizedMetal, 'BondBox_FrontWall', [0, -0.02, 0.12]);
  addPart(bondTray, createTubularHandleGeometry(0.08, 0.016, 0.004), mats.chromeHardware, 'BondBox_FrontHandle', [0, 0.006, 0.124], [0, 0, 0]);
  addPart(bondTray, createChamferedBoxGeometry(0.024, 0.016, 0.010, 0.002, 1), mats.brassLock, 'BondBox_FrontClasp', [0, 0.030, 0.128]);
  if (options.showReferenceContext) {
    addGoldBullionStack(bondTray, mats.goldBullionBar, 'Box114_GoldBullion', [-0.048, -0.060, 0.01], [0, 0.12, 0]);
    addCashBundle(bondTray, mats, 'Box114_CashBundle', [0.052, -0.052, 0.035], [0, Math.PI * 0.5, 0]);
    addPart(bondTray, createChamferedBoxGeometry(0.11, 0.012, 0.14, 0.002, 1), mats.officePaperWhite, 'Box114_BondFolio', [0.048, -0.056, -0.045], [0, -0.08, 0]);
    addPart(bondTray, createChamferedBoxGeometry(0.112, 0.004, 0.022, 0.001, 1), mats.brassLock, 'Box114_BondRibbon', [0.048, -0.049, -0.045], [0, -0.08, 0]);
  }
  root.add(bondTray);

  hingedSet.add(doorHinge);
  hingedParts.push({
    group: doorHinge,
    axis: 'y',
    closedRad: 0,
    openRad: -1.78,
    closedPos: doorHinge.position.clone(),
  });
  hingedSet.add(bondTray);
  hingedParts.push({
    group: bondTray,
    axis: 'z',
    closedRad: 0,
    openRad: 0,
    closedPos: bondTray.position.clone(),
    openSlideOffset: new THREE.Vector3(0, 0, 0.24),
  });
  if (options.doorOpen) {
    doorHinge.rotation.y = -1.78;
    bondTray.position.z += 0.24;
  }

  explodableParts.push(
    { object: lockers, restPos: lockers.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.14) },
    { object: doorHinge, restPos: doorHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.24) },
  );

  return root;
}

/**
 * #114 — Automated Teller Cash Recycler (TCR) Safe (0.46 x 0.86 x 0.72m)
 */
export function buildTellerCashRecyclerTcr(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit10_114_Teller_CashRecycler';

  const W = 0.46;
  const D = 0.72;

  // 1. Heavy UL-291 Hollow Armored Lower Note Safe Cavity grounded at y = 0 (real walls & drawer rails!)
  const safeBase = new THREE.Group();
  safeBase.name = 'TCR_Armored_VaultBody';
  addPart(safeBase, createChamferedBoxGeometry(W + 0.02, 0.036, D + 0.02, 0.004, 2), mats.darkAnodizedMetal, 'TCR_AnchorPlinth', [0, 0.018, 0]);
  addPart(safeBase, createChamferedBoxGeometry(W, 0.044, D, 0.005, 2), mats.officeSlateSteel, 'TCR_VaultFloor', [0, 0.058, 0]);
  addPart(safeBase, createChamferedBoxGeometry(W, 0.056, D, 0.005, 2), mats.officeSlateSteel, 'TCR_VaultCeiling', [0, 0.568, 0]);
  addPart(safeBase, createChamferedBoxGeometry(W, 0.54, 0.048, 0.005, 2), mats.officeSlateSteel, 'TCR_VaultBack', [0, 0.31, -D * 0.5 + 0.024]);
  for (const sx of [-1, 1]) {
    addPart(safeBase, createChamferedBoxGeometry(0.034, 0.54, D, 0.005, 2), mats.officeSlateSteel, `TCR_VaultSide_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.017), 0.31, 0]);
    addPart(safeBase, createChamferedBoxGeometry(0.024, 0.024, D - 0.10, 0.002, 1), mats.scuffedStainless, `TCR_DrawerRail_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.041), 0.185, 0.03]);
  }
  addPart(safeBase, createChamferedBoxGeometry(W, 0.13, 0.036, 0.004, 2), mats.officeSlateSteel, 'TCR_UpperFasciaSkirt', [0, 0.50, D * 0.5 - 0.018]);
  addPart(safeBase, createChamferedBoxGeometry(W - 0.04, 0.03, D - 0.02, 0.004, 1), mats.chaseCobaltBlue, 'TCR_MidAccentBand', [0, 0.60, 0.008]);
  // Biometric vault dial lock on lower door surround
  const vLock = buildCamLockAssembly(mats, 'TCR_VaultLock', 0.011, 0.016);
  vLock.position.set(0.15, 0.50, D * 0.5 - 0.002);
  safeBase.add(vLock);
  root.add(safeBase);

  // 2. Pull-Out Armored Currency Cassette Tray (`TCR_Cassette_Drawer_Hinge`)
  const cassetteDrawer = new THREE.Group();
  cassetteDrawer.name = 'TCR_Cassette_Drawer_Hinge';
  cassetteDrawer.position.set(0, 0.30, 0.16);
  addPart(cassetteDrawer, createChamferedBoxGeometry(W - 0.05, 0.25, 0.032, 0.004, 2), mats.darkAnodizedMetal, 'Cassette_ArmoredFront', [0, -0.02, 0.20]);
  addPart(cassetteDrawer, createTubularHandleGeometry(0.18, 0.030, 0.008), mats.chromeHardware, 'Cassette_PullHandle', [0, 0.02, 0.214], [0, 0, 0]);
  addPart(cassetteDrawer, createChamferedBoxGeometry(W - 0.09, 0.016, 0.36, 0.002, 1), mats.scuffedStainless, 'Cassette_TrayFloor', [0, -0.14, 0.01]);
  // Low cassette side rails + denomination center divider so stacked currency is prominently showcased
  for (const sx of [-1, 1]) {
    addPart(cassetteDrawer, createChamferedBoxGeometry(0.014, 0.072, 0.36, 0.002, 1), mats.scuffedStainless, `Cassette_Wall_${sx}`, [sx * (W * 0.5 - 0.052), -0.102, 0.01]);
  }
  addPart(cassetteDrawer, createChamferedBoxGeometry(0.010, 0.068, 0.34, 0.002, 1), mats.chaseCobaltBlue, 'Cassette_CenterDivider', [0, -0.104, 0.01]);
  if (options.showReferenceContext) {
    for (let col = 0; col < 2; col++) {
      for (let tier = 0; tier < 4; tier++) {
        addCashBundle(cassetteDrawer, mats, `TCR_BillStack_${col}_${tier}`, [(col - 0.5) * 0.175, -0.123 + tier * 0.0165, 0.03], [0, 0.02, 0]);
      }
    }
  }
  root.add(cassetteDrawer);

  hingedSet.add(cassetteDrawer);
  hingedParts.push({
    group: cassetteDrawer,
    axis: 'z',
    closedRad: 0,
    openRad: 0,
    closedPos: cassetteDrawer.position.clone(),
    openSlideOffset: new THREE.Vector3(0, 0, 0.26),
  });
  if (options.doorOpen) {
    cassetteDrawer.position.z += 0.26;
  }

  // 3. Upper Sculpted Note-Feed Head, Input Hopper with Pinch Rollers, Side Note Guides, Escrow Pocket & Status Display (y = 0.615..0.86)
  const head = new THREE.Group();
  head.name = 'TCR_Note_Handler_Head';
  addPart(head, createChamferedBoxGeometry(W - 0.01, 0.23, D - 0.02, 0.008, 2), mats.clinicalWhiteEnamel, 'TCR_UpperCowling', [0, 0.73, -0.005]);
  // Angled top operator fascia with input hopper + feed pinch rollers + bill guides + output note pocket + OLED status screen
  addPart(head, createAngledWedgeHousingGeometry(W - 0.04, 0.09, 0.26, 0.08, 0.005), mats.darkAnodizedMetal, 'TCR_Hopper_Deck', [0, 0.85, 0.14]);
  addPart(head, createChamferedBoxGeometry(0.185, 0.014, 0.085, 0.002, 1), mats.polymerBlack, 'TCR_Bill_FeedTray', [-0.09, 0.88, 0.15]);
  for (const gx of [-0.182, 0.002]) {
    addPart(head, createChamferedBoxGeometry(0.012, 0.036, 0.092, 0.002, 1), mats.scuffedStainless, `TCR_Hopper_Guide_${gx > 0 ? 'R' : 'L'}`, [gx, 0.896, 0.15]);
  }
  for (const [rIdx, rx] of ([-0.14, -0.04] as const).entries()) {
    const rollerPivot = new THREE.Group();
    rollerPivot.name = `TCR_FeedRoller_${rIdx + 1}`;
    rollerPivot.position.set(rx, 0.892, 0.165);
    const roller = createLathedBeveledCylinder(0.009, 0.046, 0.002, 12);
    roller.translate(0, -0.023, 0);
    roller.rotateZ(Math.PI * 0.5);
    addPart(rollerPivot, roller, mats.rubberGasket, `TCR_RollerShaft_${rIdx + 1}`);
    addPart(rollerPivot, createChamferedBoxGeometry(0.040, 0.020, 0.003, 0.0005, 1), mats.scuffedStainless, `TCR_RollerGripA_${rIdx + 1}`);
    addPart(rollerPivot, createChamferedBoxGeometry(0.040, 0.003, 0.020, 0.0005, 1), mats.scuffedStainless, `TCR_RollerGripB_${rIdx + 1}`);
    head.add(rollerPivot);
  }
  addPart(head, createChamferedBoxGeometry(0.185, 0.014, 0.085, 0.002, 1), mats.polymerBlack, 'TCR_Dispense_Slot', [-0.09, 0.84, 0.25]);
  addPart(head, createChamferedBoxGeometry(0.175, 0.012, 0.016, 0.002, 1), mats.scuffedStainless, 'TCR_Dispense_ExitLip', [-0.09, 0.836, 0.292]);
  addPart(head, createBeveledDecalCardGeometry(0.155, 0.078, 0.003, 0.001), options.switchesActive ? mats.officeBillCounterMat : mats.consolePianoBlack, 'TCR_Status_OLED', [0.11, 0.86, 0.265], [-0.42, 0, 0]);
  addChaseOctagonEmblem(head, mats.chaseCobaltBlue, 'TCR_Chase_Badge', [-0.15, 0.74, 0.348], 0.026, 0.008);
  addPart(head, createLathedBeveledCylinder(0.008, 0.006, 0.001, 12), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'TCR_ReadyLED', [0.17, 0.77, 0.344], [Math.PI * 0.5, 0, 0]);
  root.add(head);

  explodableParts.push(
    { object: head, restPos: head.position.clone(), explodeOffset: new THREE.Vector3(0, 0.15, 0) },
    { object: cassetteDrawer, restPos: cassetteDrawer.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.30) },
  );

  return root;
}

/**
 * #117 — Armored Vault Bullion & Cash Transport Cage Cart (1.06 x 1.38 x 0.62m)
 */
export function buildVaultBullionCashCart(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit10_117_Vault_CashCart';

  const W = 1.06;
  const H = 1.38;
  const D = 0.62;
  const wheelR = 0.058;

  // 1. Heavy Swivel Casters + Welded Steel Chassis grounded at y = 0
  const chassis = new THREE.Group();
  chassis.name = 'CageCart_Chassis_Casters';
  let casterIdx = 0;
  const cartForkGeo = createSwivelCasterForkGeometry(0.036, 0.066, wheelR, 0.052);
  for (const cx of [-W * 0.42, W * 0.42]) {
    for (const cz of [-D * 0.38, D * 0.38]) {
      casterIdx++;
      const wg = new THREE.Group();
      wg.position.set(cx, 0, cz);
      const wheelPivot = new THREE.Group();
      wheelPivot.name = `Cart_Wheel_Pivot_${casterIdx}`;
      wheelPivot.position.set(0, wheelR, 0);
      const wGeo = createLathedBeveledCylinder(wheelR, 0.036, 0.004, 20);
      wGeo.translate(0, -0.018, 0);
      wGeo.rotateZ(Math.PI * 0.5);
      addPart(wheelPivot, wGeo, mats.rubberGasket, `Cart_Wheel_${cx}_${cz}`);
      const hubBolt = buildHexBolt(mats, `Cart_WheelHub_${casterIdx}`, 0.008, 0.058, mats.chromeHardware);
      hubBolt.rotation.z = Math.PI * 0.5;
      hubBolt.position.set(0.029, 0, 0);
      wheelPivot.add(hubBolt);
      wg.add(wheelPivot);
      addPart(wg, cartForkGeo, mats.chromeHardware, `Cart_CasterFork_${cx}_${cz}`, [0, wheelR, 0]);
      addPart(wg, createLathedBeveledCylinder(0.026, 0.008, 0.0015, 16), mats.chromeHardware, `Cart_CasterSwivel_${cx}_${cz}`, [0, 0.121, 0]);
      chassis.add(wg);
    }
  }
  const deckY = 0.15;
  addPart(chassis, createChamferedBoxGeometry(W, 0.044, D, 0.005, 2), mats.darkAnodizedMetal, 'Cart_BottomDeck', [0, deckY, 0]);
  for (const bx of [-W * 0.5 + 0.015, W * 0.5 - 0.015]) {
    for (const bz of [-D * 0.5 + 0.015, D * 0.5 - 0.015]) {
      addPart(chassis, createChamferedBoxGeometry(0.058, 0.048, 0.058, 0.008, 2), mats.rubberGasket, `Cart_Bumper_${bx}_${bz}`, [bx, deckY, bz]);
    }
  }
  // Corner upright cage posts + top frame + horizontal tubular push handle on right
  for (const px of [-W * 0.5 + 0.022, W * 0.5 - 0.022]) {
    for (const pz of [-D * 0.5 + 0.022, D * 0.5 - 0.022]) {
      addPart(chassis, createChamferedBoxGeometry(0.034, H - deckY - 0.02, 0.034, 0.004, 2), mats.officeSlateSteel, `Cart_Post_${px}_${pz}`, [px, (H + deckY) * 0.5, pz]);
    }
  }
  addPart(chassis, createChamferedBoxGeometry(W, 0.036, D, 0.004, 2), mats.officeSlateSteel, 'Cart_RoofDeck', [0, H - 0.018, 0]);
  addPart(chassis, createBeveledDecalCardGeometry(0.24, 0.024, 0.004, 0.001), mats.chromeHardware, 'Cart_TopPlaque', [0, H - 0.018, D * 0.5 + 0.002]);
  addPart(chassis, createTubularHandleGeometry(D - 0.112, 0.085, 0.014), mats.chromeHardware, 'Cart_PushHandle', [W * 0.5 - 0.004, 1.02, 0], [0, Math.PI * 0.5, 0]);
  for (const hz of [-(D - 0.112) * 0.5, (D - 0.112) * 0.5]) {
    addPart(chassis, createChamferedBoxGeometry(0.036, 0.028, 0.044, 0.003, 1), mats.darkAnodizedMetal, `Cart_HandleMount_${hz > 0 ? 'F' : 'R'}`, [W * 0.5 - 0.01, 1.02, hz]);
  }

  // 2 Interior Shelves + Vertical Security Cage Bars on sides/back
  for (const sy of [0.56, 0.96]) {
    addPart(chassis, createChamferedBoxGeometry(W - 0.06, 0.024, D - 0.06, 0.003, 1), mats.industrialSteelGray, `Cart_Shelf_${Math.round(sy * 100)}`, [0, sy, 0]);
  }
  for (let i = 0; i < 9; i++) {
    const bx = -W * 0.42 + i * (W * 0.84 / 8);
    addPart(chassis, createLathedBeveledCylinder(0.007, H - deckY - 0.04, 0.001, 10), mats.gunRackCharcoalSteel, `Cart_RearBar_${i}`, [bx, deckY + 0.02, -D * 0.5 + 0.022]);
  }
  for (const sx of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const bz = -D * 0.34 + j * (D * 0.68 / 3);
      addPart(chassis, createLathedBeveledCylinder(0.007, H - deckY - 0.04, 0.001, 10), mats.gunRackCharcoalSteel, `Cart_SideBar_${sx}_${j}`, [sx * (W * 0.5 - 0.022), deckY + 0.02, bz]);
    }
  }
  root.add(chassis);

  // 2. Twin Hinged Steel Bar Cage Doors on Front (`CageDoor_L_Hinge`, `CageDoor_R_Hinge`)
  const halfDoorW = W * 0.5 - 0.042;
  for (const side of [-1, 1] as const) {
    const door = new THREE.Group();
    door.name = side < 0 ? 'CageDoor_L_Hinge' : 'CageDoor_R_Hinge';
    door.position.set(side * (W * 0.5 - 0.03), (H + deckY) * 0.5, D * 0.5 - 0.018);
    const dir = -side;
    addPart(door, createHollowBeveledFrameGeometry(halfDoorW, H - deckY - 0.05, 0.024, 0.028, 0.003, 0.002), mats.chaseCobaltBlue, `CageDoor_Frame_${side}`, [dir * halfDoorW * 0.5, 0, 0]);
    for (let k = 1; k <= 3; k++) {
      addPart(door, createLathedBeveledCylinder(0.007, H - deckY - 0.08, 0.001, 10), mats.chromeHardware, `CageDoor_Bar_${side}_${k}`, [dir * (k * (halfDoorW / 4)), -(H - deckY - 0.08) * 0.5, 0]);
    }
    addPart(door, createChamferedBoxGeometry(0.042, 0.095, 0.016, 0.002, 1), mats.brassLock, `CageDoor_HaspPlate_${side}`, [dir * (halfDoorW - 0.03), 0, 0.014]);
    if (side > 0) {
      addPart(door, createTubularHandleGeometry(0.018, 0.015, 0.003), mats.brassLock, 'CageDoor_HaspStaple', [dir * (halfDoorW - 0.018), 0.009, 0.018], [0, 0, Math.PI * 0.5]);
      addPart(door, createChamferedBoxGeometry(0.038, 0.048, 0.022, 0.004, 2), mats.brassLock, 'CageDoor_CenterPadlock_Body', [dir * (halfDoorW - 0.018), -0.026, 0.028]);
      addPart(door, createTubularHandleGeometry(0.024, 0.024, 0.005), mats.chromeHardware, 'CageDoor_CenterPadlock_Shackle', [dir * (halfDoorW - 0.018), -0.004, 0.028], [-Math.PI * 0.5, 0, 0]);
    }
    root.add(door);

    const openAng = side < 0 ? -1.85 : 1.85;
    hingedSet.add(door);
    hingedParts.push({
      group: door,
      axis: 'y',
      closedRad: 0,
      openRad: openAng,
      closedPos: door.position.clone(),
    });
    if (options.doorOpen) {
      door.rotation.y = openAng;
    }
  }

  // 3. Vault Loot Stacked Across All 3 Shelves (Cobalt Armored Deposit Bags, $10K Cash Bricks & 24K Gold Bullion)
  const loot = new THREE.Group();
  loot.name = 'Vault_Cash_And_Gold_Load';
  if (options.showReferenceContext) {
    // Bottom deck: Heavy Chase cobalt zipped deposit pouches & strapped cash stacks
    for (let col = 0; col < 2; col++) {
      const bx = -0.28 + col * 0.30;
      const rot = col * 0.08 - 0.04;
      addPart(loot, createZippedDepositPouchGeometry(0.24, 0.095, 0.30, 11 + col * 7), mats.depositBagNavy, `Vault_ArmoredBag_${col}`, [bx, deckY + 0.022, 0.02], [0, rot, 0]);
      addPart(loot, createChamferedBoxGeometry(0.20, 0.010, 0.014, 0.002, 1), mats.brassLock, `Vault_BagSeal_${col}`, [bx, deckY + 0.118, 0.02], [0, rot, 0]);
      addPart(loot, createChamferedBoxGeometry(0.018, 0.012, 0.020, 0.002, 1), mats.brassLock, `Vault_BagLock_${col}`, [bx + 0.095, deckY + 0.118, 0.02], [0, rot, 0]);
    }
    for (let t = 0; t < 4; t++) {
      addCashBundle(loot, mats, `Bottom_CashBrick_${t}`, [0.30, deckY + 0.030 + t * 0.0168, 0.04], [0, (t % 2 - 0.5) * 0.06, 0]);
    }
    // Middle shelf: Stacked currency bricks
    for (let col = 0; col < 3; col++) {
      for (let tier = 0; tier < 3; tier++) {
        addCashBundle(loot, mats, `Mid_CashBrick_${col}_${tier}`, [-0.28 + col * 0.28, 0.580 + tier * 0.0168, 0.02], [0, (col - 1) * 0.05, 0]);
      }
    }
    // Top shelf: 24K Stamped Gold Bullion Ingot Pyramid + Wrapped Reserve Bundle
    addGoldBullionStack(loot, mats.goldBullionBar, 'Vault_GoldPyramid_L', [-0.24, 0.972, 0.02], [0, 0.06, 0]);
    addGoldBullionStack(loot, mats.goldBullionBar, 'Vault_GoldPyramid_C', [0.02, 0.972, -0.02], [0, -0.04, 0]);
    addCashBundle(loot, mats, 'Top_ReserveCash_1', [0.30, 0.980, 0.03], [0, 0.08, 0]);
    addCashBundle(loot, mats, 'Top_ReserveCash_2', [0.30, 0.9968, 0.03], [0, -0.04, 0]);
  }
  root.add(loot);

  explodableParts.push({
    object: loot,
    restPos: loot.position.clone(),
    explodeOffset: new THREE.Vector3(0, 0.14, 0.14),
  });

  return root;
}

/**
 * #120 — Safe-Deposit Customer Privacy Viewing Table & Tray (0.94 x 0.78 x 0.58m)
 */
export function buildBranchVaultViewingTable(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit10_120_Vault_ViewingTable';

  const W = 0.94;
  const H = 0.76;
  const D = 0.58;

  // 1. Sleek Slate Steel Architectural T-Leg Pedestals grounded at y = 0
  const base = new THREE.Group();
  base.name = 'ViewingTable_Steel_Base';
  for (const sx of [-1, 1]) {
    const px = sx * (W * 0.5 - 0.10);
    addPart(base, createChamferedBoxGeometry(0.052, 0.034, D - 0.08, 0.005, 2), mats.officeSlateSteel, `TableFoot_${sx}`, [px, 0.025, 0]);
    for (const sz of [-1, 1]) {
      addPart(base, createLathedBeveledCylinder(0.018, 0.010, 0.002, 12), mats.rubberGasket, `TableGlide_${sx}_${sz}`, [px, 0, sz * (D * 0.36)]);
    }
    addPart(base, createChamferedBoxGeometry(0.048, H - 0.06, 0.062, 0.005, 2), mats.officeSlateSteel, `TableColumn_${sx}`, [px, H * 0.5, 0]);
  }
  addPart(base, createChamferedBoxGeometry(W - 0.18, 0.038, 0.048, 0.004, 1), mats.darkAnodizedMetal, 'Table_UnderStretcher', [0, H - 0.058, -0.06]);
  root.add(base);

  // 2. Rift-Cut Oak Tabletop + Privacy Wrap Lip & Frosted Privacy Glass Shield
  const top = new THREE.Group();
  top.name = 'ViewingTable_Oak_Top';
  addPart(top, createBullnoseCountertopGeometry(W, 0.036, D, 0.014), mats.chaseLightOak, 'Table_OakSlab', [0, H - 0.018, 0]);
  addPart(top, createChamferedBoxGeometry(W - 0.04, 0.14, 0.022, 0.004, 2), mats.chaseCobaltBlue, 'Table_PrivacyRail_Back', [0, H + 0.068, -D * 0.5 + 0.018]);
  addPart(top, createBeveledGlassPanelGeometry(W - 0.08, 0.09, 0.010, 0.002), mats.temperedGlass, 'ViewTable_GlassShield', [0, H + 0.175, -D * 0.5 + 0.018], [0, 0, 0], false, false);
  root.add(top);

  // 3. Curved Inspection Lamp + Hollow Velvet Bond Viewing Tray + Gold Bar, Bond Folio & Cash Stack
  const trayGrp = new THREE.Group();
  trayGrp.name = 'Vault_Viewing_Tray_Loot';
  if (options.showReferenceContext) {
    // Modern LED inspection lamp with brass knuckle, curved arm, toggle switch & curved hood
    addPart(trayGrp, createLathedBeveledCylinder(0.065, 0.018, 0.003, 20), mats.darkAnodizedMetal, 'InspectLamp_Base', [-0.32, H, -0.14]);
    addPart(trayGrp, createLathedBeveledCylinder(0.007, 0.014, 0.001, 10), mats.brassLock, 'InspectLamp_Toggle', [-0.30, H + 0.018, -0.115]);
    addPart(trayGrp, createLathedBeveledCylinder(0.010, 0.22, 0.002, 14), mats.brushedAluminum, 'InspectLamp_Stem', [-0.32, H + 0.016, -0.14]);
    const inspectKnuckleGeo = createLathedBeveledCylinder(0.016, 0.026, 0.003, 14);
    inspectKnuckleGeo.translate(0, -0.013, 0);
    inspectKnuckleGeo.rotateZ(Math.PI * 0.5);
    addPart(trayGrp, inspectKnuckleGeo, mats.brassLock, 'InspectLamp_Knuckle', [-0.32, H + 0.236, -0.14]);
    addPart(
      trayGrp,
      createCurvedWireGeometry(
        [
          [-0.32, H + 0.236, -0.14],
          [-0.29, H + 0.286, -0.125],
          [-0.26, H + 0.296, -0.105],
        ],
        0.007,
        12,
        10,
      ),
      mats.brushedAluminum,
      'InspectLamp_Arm',
    );
    const shadePivot = new THREE.Group();
    shadePivot.name = 'InspectLamp_ShadePivot';
    shadePivot.position.set(-0.26, H + 0.296, -0.105);
    shadePivot.rotation.set(0.16, 0.28, 0);
    addPart(shadePivot, createCurvedBankerLampShadeGeometry(0.18, 0.056, 0.088, 0.004), mats.chaseCobaltBlue, 'InspectLamp_Shade', [0, -0.042, 0]);
    addPart(shadePivot, createChamferedBoxGeometry(0.14, 0.007, 0.018, 0.002, 1), mats.brassLock, 'InspectLamp_ShadeSpine', [0, 0.014, 0]);
    const emit = createLathedBeveledCylinder(0.010, 0.11, 0.003, 12);
    emit.translate(0, -0.055, 0);
    emit.rotateZ(Math.PI * 0.5);
    addPart(shadePivot, emit, options.switchesActive ? mats.ledAmberActive : mats.ledDimIdle, 'InspectLamp_Emitter', [0, -0.016, 0], [0, 0, 0], false, false);
    trayGrp.add(shadePivot);

    // True hollow beveled Safe Deposit Viewing Tray with recessed charcoal velvet liner
    addPart(trayGrp, createChamferedBoxGeometry(0.38, 0.008, 0.26, 0.002, 1), mats.darkAnodizedMetal, 'ViewTray_Base', [0.08, H + 0.004, 0.02]);
    addPart(trayGrp, createHollowBeveledFrameGeometry(0.38, 0.26, 0.024, 0.018, 0.003, 0.003), mats.darkAnodizedMetal, 'ViewTray_Shell', [0.08, H + 0.016, 0.02], [Math.PI * 0.5, 0, 0]);
    addPart(trayGrp, createChamferedBoxGeometry(0.34, 0.006, 0.22, 0.001, 1), mats.velvetCharcoal, 'ViewTray_Velvet', [0.08, H + 0.011, 0.02]);
    addCashBundle(trayGrp, mats, 'ViewTray_Cash_1', [-0.02, H + 0.023, 0.05], [0, 0.08, 0]);
    addGoldBullionStack(trayGrp, mats.goldBullionBar, 'ViewTray_GoldStack', [0.16, H + 0.015, 0.01], [0, -0.14, 0]);
    addPart(trayGrp, createChamferedBoxGeometry(0.11, 0.010, 0.14, 0.002, 1), mats.officePaperWhite, 'ViewTray_BondFolio', [-0.02, H + 0.019, -0.05], [0, 0.12, 0]);
    addPart(trayGrp, createChamferedBoxGeometry(0.112, 0.003, 0.022, 0.001, 1), mats.chaseCobaltBlue, 'ViewTray_BondBand', [-0.02, H + 0.025, -0.05], [0, 0.12, 0]);
  }
  root.add(trayGrp);

  explodableParts.push(
    { object: top, restPos: top.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0) },
    { object: trayGrp, restPos: trayGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0.24, 0) },
  );

  return root;
}

/**
 * #121 — Armored Vestibule Night-Deposit Chute & Receiving Vault Safe (0.76 x 1.48 x 0.68m)
 */
export function buildNightDropVaultChute(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit10_121_NightDrop_VaultChute';

  const W = 0.76;
  const D = 0.62;

  // 1. Anchored Steel Receiving Safe Below (y = 0..0.76) with side anchor flanges & hex bolts
  const recvSafe = new THREE.Group();
  recvSafe.name = 'NightDrop_Receiving_Safe';
  addPart(recvSafe, createChamferedBoxGeometry(W, 0.042, D, 0.005, 2), mats.darkAnodizedMetal, 'RecvSafe_AnchorPlinth', [0, 0.021, 0]);
  for (const sx of [-1, 1]) {
    addPart(recvSafe, createChamferedBoxGeometry(0.06, 0.018, D - 0.08, 0.002, 1), mats.officeSlateSteel, `RecvSafe_Flange_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 + 0.025), 0.009, 0]);
    for (const bz of [-0.18, 0.18]) {
      const bolt = buildHexBolt(mats, `RecvSafe_Anchor_${sx}_${bz}`, 0.009, 0.009);
      bolt.position.set(sx * (W * 0.5 + 0.025), 0.019, bz);
      recvSafe.add(bolt);
    }
  }
  addPart(recvSafe, createChamferedBoxGeometry(W - 0.04, 0.70, D - 0.04, 0.006, 2), mats.officeSlateSteel, 'RecvSafe_ArmoredBody', [0, 0.39, -0.02]);
  addPart(recvSafe, createChamferedBoxGeometry(W - 0.05, 0.046, D - 0.14, 0.004, 2), mats.darkAnodizedMetal, 'RecvSafe_ChuteCollar', [0, 0.755, -0.06]);
  addPart(recvSafe, createChamferedBoxGeometry(W - 0.14, 0.56, 0.028, 0.004, 2), mats.darkAnodizedMetal, 'RecvSafe_ServicePlate', [0, 0.39, D * 0.5 - 0.032]);
  const rLock = buildCamLockAssembly(mats, 'RecvSafe_KeyLock', 0.012, 0.016);
  rLock.position.set(0.22, 0.45, D * 0.5 - 0.020);
  recvSafe.add(rLock);
  if (options.showReferenceContext) {
    // Twin commercial zipped deposit pouches resting flush on floor in front of receiving safe plinth
    addPart(recvSafe, createZippedDepositPouchGeometry(0.22, 0.068, 0.26, 31), mats.depositBagNavy, 'Staged_DepositBag_A', [-0.15, 0, D * 0.5 + 0.17], [0, 0.22, 0]);
    addPart(recvSafe, createChamferedBoxGeometry(0.18, 0.010, 0.014, 0.002, 1), mats.brassLock, 'Staged_BagZip_A', [-0.15, 0.069, D * 0.5 + 0.17], [0, 0.22, 0]);
    addPart(recvSafe, createZippedDepositPouchGeometry(0.20, 0.064, 0.24, 47), mats.officeSlateSteel, 'Staged_DepositBag_B', [0.16, 0, D * 0.5 + 0.18], [0, -0.18, 0]);
    addPart(recvSafe, createChamferedBoxGeometry(0.16, 0.010, 0.014, 0.002, 1), mats.brassLock, 'Staged_BagZip_B', [0.16, 0.065, D * 0.5 + 0.18], [0, -0.18, 0]);
  }
  root.add(recvSafe);

  // 2. Upper Brushed-Stainless Vestibule Depository Fascia & Chute Throat (y = 0.76..1.48)
  const head = new THREE.Group();
  head.name = 'NightDrop_Stainless_Faceplate';
  // Rear hood + top roof + side cheeks enclosing a genuine recessed dark chute throat behind the hopper drum
  addPart(head, createChamferedBoxGeometry(W - 0.02, 0.72, D - 0.26, 0.006, 2), mats.scuffedStainless, 'DropHead_RearBulkhead', [0, 1.12, -0.12]);
  addPart(head, createChamferedBoxGeometry(W - 0.02, 0.24, D - 0.12, 0.006, 2), mats.scuffedStainless, 'DropHead_TopCanopy', [0, 1.36, -0.05]);
  for (const sx of [-1, 1]) {
    addPart(head, createChamferedBoxGeometry(0.12, 0.48, D - 0.12, 0.005, 2), mats.scuffedStainless, `DropHead_SideCheek_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.07), 1.00, -0.05]);
  }
  addPart(head, createHollowBeveledFrameGeometry(0.62, 0.56, 0.048, 0.042, 0.005, 0.004), mats.darkAnodizedMetal, 'DropHead_FrontBezel', [0, 1.12, D * 0.5 - 0.095]);
  addPart(head, createChamferedBoxGeometry(0.50, 0.24, 0.14, 0.002, 1), mats.polymerBlack, 'DropHead_ThroatCavity', [0, 0.99, D * 0.5 - 0.15]);
  addPart(head, createBeveledDecalCardGeometry(0.54, 0.135, 0.004, 0.002), options.switchesActive ? mats.bankNightDropSignMat : mats.chaseCobaltBlue, 'NightDrop_SignPlate', [0, 1.32, D * 0.5 - 0.072]);
  const topKey = buildCamLockAssembly(mats, 'NightDrop_CommercialKey', 0.011, 0.015);
  topKey.position.set(0.21, 1.10, D * 0.5 - 0.070);
  head.add(topKey);
  addPart(head, createLathedBeveledCylinder(0.010, 0.006, 0.001, 14), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'NightDrop_StatusLED', [-0.21, 1.10, D * 0.5 - 0.070], [Math.PI * 0.5, 0, 0]);
  root.add(head);

  // 3. Pivoting Heavy Stainless Hopper Drum (`NightDrop_Hopper_Hinge`) with enclosed side cheeks & anti-fish basket
  const hopperHinge = new THREE.Group();
  hopperHinge.name = 'NightDrop_Hopper_Hinge';
  hopperHinge.position.set(0, 0.88, D * 0.5 - 0.09);
  addPart(hopperHinge, createChamferedBoxGeometry(0.42, 0.22, 0.036, 0.005, 2), mats.scuffedStainless, 'Hopper_FrontDoorPlate', [0, 0.11, 0.02]);
  for (const sx of [-0.195, 0.195]) {
    addPart(hopperHinge, createAngledWedgeHousingGeometry(0.018, 0.21, 0.18, 0.02, 0.003), mats.scuffedStainless, `Hopper_CheekWing_${sx > 0 ? 'R' : 'L'}`, [sx, 0.105, -0.065], [0, Math.PI, 0]);
  }
  addPart(hopperHinge, createChamferedBoxGeometry(0.38, 0.18, 0.016, 0.002, 1), mats.darkAnodizedMetal, 'Hopper_RearBaffle', [0, 0.095, -0.145]);
  addPart(hopperHinge, createChamferedBoxGeometry(0.26, 0.022, 0.016, 0.002, 1), mats.brushedAluminum, 'Hopper_EnvelopeRim', [0, 0.07, 0.036]);
  addPart(hopperHinge, createChamferedBoxGeometry(0.22, 0.010, 0.012, 0.001, 1), mats.polymerBlack, 'Hopper_EnvelopeSlot', [0, 0.07, 0.042]);
  addPart(hopperHinge, createChamferedBoxGeometry(0.38, 0.022, 0.18, 0.003, 1), mats.darkAnodizedMetal, 'Hopper_BagTray', [0, 0.02, -0.06]);
  addPart(hopperHinge, createTubularHandleGeometry(0.26, 0.034, 0.009), mats.chromeHardware, 'Hopper_PullHandle', [0, 0.17, 0.036], [0, 0, 0]);
  if (options.showReferenceContext) {
    addPart(hopperHinge, createZippedDepositPouchGeometry(0.22, 0.052, 0.14, 59), mats.depositBagNavy, 'Hopper_DepositBag', [0, 0.031, -0.055]);
    addPart(hopperHinge, createChamferedBoxGeometry(0.18, 0.008, 0.012, 0.002, 1), mats.brassLock, 'Hopper_BagLock', [0, 0.084, -0.055]);
  }
  root.add(hopperHinge);

  hingedSet.add(hopperHinge);
  hingedParts.push({
    group: hopperHinge,
    axis: 'x',
    closedRad: 0,
    openRad: 0.62,
    closedPos: hopperHinge.position.clone(),
  });
  if (options.doorOpen) {
    hopperHinge.rotation.x = 0.62;
  }

  explodableParts.push(
    { object: head, restPos: head.position.clone(), explodeOffset: new THREE.Vector3(0, 0.16, 0) },
    { object: hopperHinge, restPos: hopperHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.20) },
  );

  return root;
}
