import * as THREE from 'three';
import {
  addPart,
  buildCamLockAssembly,
  buildGlassShardsCluster,
  buildHexBolt,
  BuiltDetroitAsset,
  createBeveledGlassPanelGeometry,
  ExplodablePartSpec,
  HingedPartSpec,
} from '../assetBuildHelpers';
import { finalizeBuiltDetroitAsset } from '../detroitAnimations';
import { DetroitAssetId, DetroitStudioOptions } from '../detroitTypes';
import {
  createAngledWedgeHousingGeometry,
  createBeveledDecalCardGeometry,
  createBullnoseCountertopGeometry,
  createChamferedBoxGeometry,
  createExtrudedLBracketGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createShatteredPaneWithHoleGeometry,
  createTubularHandleGeometry,
  finalizePbrGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import {
  buildCodeineSyrupCrateTote,
  buildNarcoticsTimeLockSafe,
  buildPharmacyGondolaRack,
  buildPharmacySecurityGate,
  buildRxWaitingBenchKiosk,
  buildRxWorkstationPrinter,
} from './buildKit6PharmacyExtras';
import {
  buildBpMonitorKiosk,
  buildRxDriveThruDrawer,
  buildRxStockBottleRack,
  buildWillCallRxRack,
} from './buildKit6PharmacyAdditions';

function buildPharmacyCounterKit(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const isCorner = options.counterVariant === 'corner';
  const root = new THREE.Group();
  root.name = isCorner ? 'Kit6_27_Pharmacy_Counter_Corner' : 'Kit6_27_Pharmacy_Counter_Straight';

  const baseH = 0.96;
  const counterW = 1.48;
  const counterD = 0.7;

  // 1. Architectural Millwork Carcass, Toe Kick, Vertical Panel Reveals, Stainless Corner Guards & Rear Drawers
  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'Counter_Body_Carcass';

  addPart(bodyGroup, createChamferedBoxGeometry(counterW - 0.06, 0.09, counterD - 0.08, 0.004, 2), mats.polymerBlack, 'Counter_ToeKick', [0, 0.045, 0]);
  addPart(bodyGroup, createChamferedBoxGeometry(counterW, baseH - 0.12, counterD - 0.04, 0.008, 2), mats.clinicalWhiteEnamel, 'Counter_MainCarcass', [0, 0.09 + (baseH - 0.12) * 0.5, 0]);

  // Customer-side vertical millwork reveal strips + continuous rounded stainless L-angle corner bumper guards
  for (const sx of [-0.36, 0.12]) {
    addPart(bodyGroup, createChamferedBoxGeometry(0.01, baseH - 0.14, 0.012, 0.0025, 2), mats.darkAnodizedMetal, `Front_RevealSeam_${sx}`, [sx, 0.51, counterD * 0.5 - 0.018]);
  }
  const cornerGuardGeo = createExtrudedLBracketGeometry(0.032, 0.032, 0.0055, baseH - 0.14, 0.009, 0.0015);
  for (const sx of [-1, 1]) {
    const rotY = sx > 0 ? -Math.PI * 0.5 : Math.PI;
    addPart(
      bodyGroup,
      cornerGuardGeo,
      mats.scuffedStainless,
      `Corner_Bumper_${sx > 0 ? 'R' : 'L'}`,
      [sx * (counterW * 0.5 + 0.003), 0.51, counterD * 0.5 - 0.016],
      [0, rotY, 0],
    );
  }

  // Blue accent wainscot band + brushed aluminum trim line
  addPart(bodyGroup, createChamferedBoxGeometry(counterW + 0.01, 0.115, counterD - 0.018, 0.0055, 3), mats.clinicalLightBlueTrim, 'Counter_BlueAccentBand', [0, 0.73, 0]);
  addPart(bodyGroup, createChamferedBoxGeometry(counterW + 0.014, 0.012, counterD - 0.012, 0.003, 2), mats.brushedAluminum, 'Counter_TrimStrip', [0, 0.67, 0]);

  // Pharmacist rear-side locking under-counter drawer bank & cabinet doors
  const rearZ = -(counterD * 0.5 - 0.016);
  for (let d = 0; d < 3; d++) {
    const dy = 0.77 - d * 0.2;
    addPart(bodyGroup, createChamferedBoxGeometry(0.46, 0.175, 0.02, 0.003, 2), mats.laminateCounterTop, `Rear_DrawerFront_${d + 1}`, [-0.42, dy, rearZ]);
    const pull = createTubularHandleGeometry(0.11, 0.022, 0.0045);
    pull.rotateY(Math.PI);
    addPart(bodyGroup, pull, mats.chromeHardware, `Rear_DrawerPull_${d + 1}`, [-0.42, dy + 0.02, rearZ - 0.008]);
  }
  const drawerLock = buildCamLockAssembly(mats, 'Rear_Narcotic_DrawerLock', 0.009, 0.012);
  drawerLock.rotation.y = Math.PI;
  drawerLock.position.set(-0.24, 0.81, rearZ - 0.008);
  bodyGroup.add(drawerLock);

  // Rear double cabinet doors on right bay
  for (const dx of [0.06, 0.44]) {
    addPart(bodyGroup, createChamferedBoxGeometry(0.36, 0.72, 0.02, 0.003, 2), mats.laminateCounterTop, `Rear_CabDoor_${dx}`, [dx, 0.49, rearZ]);
  }

  if (isCorner) {
    const wingW = 0.72;
    const wingD = 0.9;
    const wingX = counterW * 0.5 - wingW * 0.5;
    const wingZ = counterD * 0.5 + wingD * 0.5 - 0.06;
    addPart(bodyGroup, createChamferedBoxGeometry(wingW - 0.06, 0.09, wingD - 0.04, 0.004, 2), mats.polymerBlack, 'CornerWing_ToeKick', [wingX, 0.045, wingZ]);
    addPart(bodyGroup, createChamferedBoxGeometry(wingW, baseH - 0.12, wingD, 0.008, 2), mats.clinicalWhiteEnamel, 'CornerWing_Body', [wingX, 0.09 + (baseH - 0.12) * 0.5, wingZ]);
    addPart(bodyGroup, createChamferedBoxGeometry(wingW + 0.01, 0.115, wingD + 0.01, 0.004, 2), mats.clinicalLightBlueTrim, 'CornerWing_Accent', [wingX, 0.73, wingZ]);
    addPart(bodyGroup, createChamferedBoxGeometry(wingW + 0.014, 0.012, wingD + 0.014, 0.002, 1), mats.brushedAluminum, 'CornerWing_Trim', [wingX, 0.67, wingZ]);
  }
  root.add(bodyGroup);

  // 2. Post-Formed Bullnose Laminate Countertop + POS Cable Grommet
  const topGroup = new THREE.Group();
  topGroup.name = 'Laminate_Countertop_Beveled';
  addPart(topGroup, createBullnoseCountertopGeometry(counterW + 0.045, 0.04, counterD + 0.055, 0.0), mats.laminateCounterTop, 'Main_Laminate_Top', [0, baseH - 0.012, 0.01]);
  addPart(topGroup, createLathedBeveledCylinder(0.026, 0.006, 0.001, 18), mats.polymerBlack, 'POS_Cable_Grommet', [0.46, baseH + 0.006, -0.18]);
  // Compact pharmacy Rx POS pin-pad & handheld barcode scanner cradle behind pickup window
  addPart(topGroup, createChamferedBoxGeometry(0.11, 0.024, 0.145, 0.006, 3), mats.polymerBlack, 'POS_PinPad_Body', [0.42, baseH + 0.018, 0.23], [0.22, -0.18, 0]);
  addPart(topGroup, createBeveledDecalCardGeometry(0.072, 0.044, 0.003, 0.003), mats.fridgeLcdMat, 'POS_PinPad_Screen', [0.42, baseH + 0.032, 0.21], [-Math.PI * 0.5 + 0.22, 0, -0.18]);
  if (isCorner) {
    addPart(topGroup, createChamferedBoxGeometry(0.76, 0.04, 0.94, 0.012, 3), mats.laminateCounterTop, 'Corner_Laminate_Top', [counterW * 0.5 - 0.36, baseH - 0.012, counterD * 0.5 + 0.4]);
  }
  root.add(topGroup);

  // 3. Recessed Stainless Steel Pass-Through Scoop Deal-Tray (rounded bezel corners)
  const trayGroup = new THREE.Group();
  trayGroup.name = 'Stainless_PassThrough_Tray';
  addPart(trayGroup, createChamferedBoxGeometry(0.46, 0.008, 0.28, 0.004, 3), mats.scuffedStainless, 'PassThrough_PanWell', [-0.21, baseH + 0.007, 0.1]);
  const rimGeo = createHollowBeveledFrameGeometry(0.49, 0.31, 0.016, 0.024, 0.005, 0.022);
  rimGeo.rotateX(Math.PI * 0.5);
  addPart(trayGroup, rimGeo, mats.brushedAluminum, 'PassThrough_Frame', [-0.21, baseH + 0.012, 0.1]);
  root.add(trayGroup);

  // 4. Aluminum Clamp Stanchions (with bolted floor flanges) + Security Sneeze Glass + Acoustic Speak-Thru Port
  const clampsGroup = new THREE.Group();
  clampsGroup.name = 'Aluminum_Post_Clamps';
  const postGeo = createLathedBeveledCylinder(0.016, 0.54, 0.003, 20);
  const flangeGeo = createLathedBeveledCylinder(0.036, 0.01, 0.002, 20);
  for (const px of [-0.63, 0.21, 0.63]) {
    addPart(clampsGroup, flangeGeo, mats.brushedAluminum, `Post_BaseFlange_${px.toFixed(2)}`, [px, baseH + 0.008, 0.1]);
    addPart(clampsGroup, postGeo, mats.brushedAluminum, `Shield_Stanchion_${px.toFixed(2)}`, [px, baseH + 0.01, 0.1]);
  }
  // Top horizontal sign support crossbar connecting the stanchions
  addPart(clampsGroup, createChamferedBoxGeometry(1.3, 0.02, 0.022, 0.004, 2), mats.brushedAluminum, 'Top_Header_Crossbar', [0, baseH + 0.535, 0.1]);
  root.add(clampsGroup);

  const shieldGroup = new THREE.Group();
  shieldGroup.name = 'Glass_Shield_Panel';
  addPart(shieldGroup, createBeveledGlassPanelGeometry(0.8, 0.36, 0.009, 0.005), mats.temperedGlass, 'SneezeGuard_Left', [-0.21, baseH + 0.295, 0.1], [0, 0, 0], false, false);
  addPart(shieldGroup, createBeveledGlassPanelGeometry(0.38, 0.44, 0.009, 0.005), mats.temperedGlass, 'SneezeGuard_Right', [0.42, baseH + 0.245, 0.1], [0, 0, 0], false, false);

  // Perforated stainless acoustic talk-through grille in Pickup glass window
  const voicePort = createHollowLathedCylinder(0.048, 0.036, 0.018, 0.002, 24);
  voicePort.rotateX(Math.PI * 0.5);
  addPart(shieldGroup, voicePort, mats.chromeHardware, 'Acoustic_VoicePort_Ring', [-0.21, baseH + 0.31, 0.1]);
  const voiceDisc = createLathedBeveledCylinder(0.036, 0.012, 0.001, 20);
  voiceDisc.rotateX(Math.PI * 0.5);
  addPart(shieldGroup, voiceDisc, mats.darkAnodizedMetal, 'Acoustic_VoicePort_Mesh', [-0.21, baseH + 0.31, 0.095]);

  if (isCorner) {
    // Side consultation frosted glass privacy wing
    addPart(shieldGroup, createBeveledGlassPanelGeometry(0.009, 0.44, 0.54, 0.004), mats.temperedGlass, 'Consultation_PrivacyWing', [0.63, baseH + 0.24, 0.38], [0, 0, 0], false, false);
  }
  root.add(shieldGroup);

  // 5. Overhead Counter Rx Signage cleanly clamped to the top crossbar ("Rx PICKUP" & "DROP OFF")
  const signGroup = new THREE.Group();
  signGroup.name = 'Rx_Counter_Signage';
  const signBackingLeft = createChamferedBoxGeometry(0.46, 0.16, 0.018, 0.004, 2);
  addPart(signGroup, signBackingLeft, mats.darkAnodizedMetal, 'Sign_Holder_Left', [-0.21, baseH + 0.54, 0.1]);
  addPart(signGroup, createBeveledDecalCardGeometry(0.44, 0.142, 0.004, 0.003), mats.rxSignPickupMat, 'Sign_Face_RxPickup', [-0.21, baseH + 0.54, 0.111]);

  const signBackingRight = createChamferedBoxGeometry(0.4, 0.16, 0.018, 0.004, 2);
  addPart(signGroup, signBackingRight, mats.darkAnodizedMetal, 'Sign_Holder_Right', [0.42, baseH + 0.54, 0.1]);
  addPart(signGroup, createBeveledDecalCardGeometry(0.38, 0.142, 0.004, 0.003), mats.rxSignDropOffMat, 'Sign_Face_DropOff', [0.42, baseH + 0.54, 0.111]);
  root.add(signGroup);

  explodableParts.push(
    { object: topGroup, restPos: topGroup.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, 0) },
    { object: trayGroup, restPos: trayGroup.position.clone(), explodeOffset: new THREE.Vector3(0, 0.22, 0.15) },
    { object: shieldGroup, restPos: shieldGroup.position.clone(), explodeOffset: new THREE.Vector3(0, 0.34, 0.18) },
    { object: signGroup, restPos: signGroup.position.clone(), explodeOffset: new THREE.Vector3(0, 0.5, 0) },
  );

  return root;
}

function buildMedicineCabinet(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_28_Medicine_Cabinet';

  const W = 0.94;
  const H = 1.8;
  const D = 0.48;
  const wallT = 0.026;

  // 1. Enameled Steel Cabinet Shell + Louvered Top Vent Slots + Pilaster Tracks
  const shell = new THREE.Group();
  shell.name = 'Cabinet_Steel_Shell';
  addPart(shell, createChamferedBoxGeometry(W - 0.04, 0.075, D - 0.04, 0.004, 2), mats.polymerBlack, 'Cabinet_Plinth', [0, 0.0375, 0]);
  addPart(shell, createChamferedBoxGeometry(W, wallT, D, 0.004, 2), mats.clinicalWhiteEnamel, 'Cabinet_BottomDeck', [0, 0.085, 0]);
  addPart(shell, createChamferedBoxGeometry(W, wallT, D, 0.004, 2), mats.clinicalWhiteEnamel, 'Cabinet_TopCap', [0, H - wallT * 0.5, 0]);
  addPart(shell, createChamferedBoxGeometry(W - wallT * 2, H - 0.09, wallT, 0.003, 2), mats.clinicalWhiteEnamel, 'Cabinet_BackWall', [0, H * 0.5 + 0.03, -D * 0.5 + wallT * 0.5]);
  addPart(shell, createChamferedBoxGeometry(wallT, H - 0.09, D, 0.004, 2), mats.clinicalWhiteEnamel, 'Cabinet_SideLeft', [-W * 0.5 + wallT * 0.5, H * 0.5 + 0.03, 0]);
  addPart(shell, createChamferedBoxGeometry(wallT, H - 0.09, D, 0.004, 2), mats.clinicalWhiteEnamel, 'Cabinet_SideRight', [W * 0.5 - wallT * 0.5, H * 0.5 + 0.03, 0]);

  // Top medical header trim & ventilation louvers
  addPart(shell, createChamferedBoxGeometry(W - 0.02, 0.045, 0.024, 0.003, 1), mats.clinicalLightBlueTrim, 'Cabinet_Header_Trim', [0, H - 0.03, D * 0.5 - 0.005]);

  // Vertical shelf pilaster tracks with punched adjustment slots
  const pilasterGeo = createChamferedBoxGeometry(0.018, H - 0.18, 0.014, 0.002, 1);
  for (const px of [-W * 0.5 + wallT + 0.01, W * 0.5 - wallT - 0.01]) {
    for (const pz of [-D * 0.5 + 0.06, D * 0.5 - 0.075]) {
      addPart(shell, pilasterGeo, mats.industrialSteelGray, 'Shelf_Pilaster_Track', [px, H * 0.5 + 0.03, pz]);
    }
  }
  root.add(shell);

  // 2. 3 Adjustable Perforated Steel Shelves with Front Retaining Lip & Support Clips
  const shelfNames = ['Adjustable_Shelf_Top', 'Adjustable_Shelf_Mid', 'Adjustable_Shelf_Low'];
  const shelfYs = [1.34, 0.92, 0.5];
  shelfYs.forEach((sy, idx) => {
    const shelfGrp = new THREE.Group();
    shelfGrp.name = shelfNames[idx];
    shelfGrp.position.set(0, sy, -0.01);
    addPart(shelfGrp, createChamferedBoxGeometry(W - wallT * 2 - 0.025, 0.02, D - 0.085, 0.003, 2), mats.clinicalWhiteEnamel, `${shelfNames[idx]}_Deck`);
    // Front label rail lip
    addPart(shelfGrp, createChamferedBoxGeometry(W - wallT * 2 - 0.03, 0.022, 0.008, 0.001, 1), mats.brushedAluminum, `${shelfNames[idx]}_Lip`, [0, 0.014, (D - 0.085) * 0.5 - 0.004]);
    // Shelf clips
    for (const cx of [-W * 0.5 + wallT + 0.016, W * 0.5 - wallT - 0.016]) {
      addPart(shelfGrp, createChamferedBoxGeometry(0.012, 0.024, 0.02, 0.002, 1), mats.chromeHardware, `${shelfNames[idx]}_Clip_${cx.toFixed(2)}`, [cx, -0.014, 0.14]);
    }
    root.add(shelfGrp);
    explodableParts.push({
      object: shelfGrp,
      restPos: shelfGrp.position.clone(),
      explodeOffset: new THREE.Vector3(0, 0, 0.24 + idx * 0.06),
    });
  });

  // 3. Optional Medicine Bottles & Vials Staged Inside Shelves
  if (options.showReferenceContext) {
    const stock = new THREE.Group();
    stock.name = 'Shelf_Pharmacy_Stock';
    for (let s = 0; s < 3; s++) {
      const sy = shelfYs[s] + 0.01;
      for (let i = 0; i < 4; i++) {
        const bx = -0.28 + i * 0.16;
        if ((s + i) % 2 === 0) {
          addPart(stock, createLathedBeveledCylinder(0.022, 0.078, 0.002, 16), mats.amberVialGlass, `Stock_Vial_${s}_${i}`, [bx, sy, 0.05]);
          addPart(stock, createLathedBeveledCylinder(0.024, 0.016, 0.002, 16), mats.whiteHdpe, `Stock_VialCap_${s}_${i}`, [bx, sy + 0.078, 0.05]);
        } else {
          addPart(stock, createLathedBeveledCylinder(0.028, 0.095, 0.003, 18), mats.whiteHdpe, `Stock_Bottle_${s}_${i}`, [bx, sy, 0.04]);
          addPart(stock, createLathedBeveledCylinder(0.021, 0.02, 0.002, 16), mats.clinicalLightBlueTrim, `Stock_BottleCap_${s}_${i}`, [bx, sy + 0.095, 0.04]);
        }
      }
    }
    root.add(stock);
  }

  // 4. Twin Hinged Pan-Folded Doors + Barrel Hinge Knuckles + 3-Point T-Handle Lock & Locking Rods
  const doorW = (W - wallT * 2) * 0.494;
  const doorH = H - 0.15;
  const doorY = 0.095 + doorH * 0.5;
  const frontZ = D * 0.5 - 0.012;

  const doorL = new THREE.Group();
  doorL.name = 'Door_Left_Hinge';
  doorL.position.set(-W * 0.5 + wallT, doorY, frontZ);
  for (const hy of [-0.55, 0, 0.55]) {
    addPart(doorL, createLathedBeveledCylinder(0.0075, 0.052, 0.0015, 14), mats.chromeHardware, `DoorL_Hinge_${hy}`, [0, hy - 0.026, 0]);
  }
  addPart(doorL, createChamferedBoxGeometry(doorW, doorH, 0.022, 0.004, 2), mats.clinicalWhiteEnamel, 'Door_Left_Panel', [doorW * 0.5, 0, 0]);
  addPart(doorL, createHollowBeveledFrameGeometry(doorW - 0.04, doorH - 0.06, 0.008, 0.02, 0.002, 0.004), mats.laminateCounterTop, 'Door_Left_PanTrim', [doorW * 0.5, 0, 0.01]);
  const handleL = createTubularHandleGeometry(0.18, 0.028, 0.006);
  handleL.rotateZ(Math.PI * 0.5);
  addPart(doorL, handleL, mats.chromeHardware, 'Door_Left_Pull', [doorW - 0.045, 0.04, 0.012]);
  root.add(doorL);

  const doorR = new THREE.Group();
  doorR.name = 'Door_Right_Hinge';
  doorR.position.set(W * 0.5 - wallT, doorY, frontZ);
  for (const hy of [-0.55, 0, 0.55]) {
    addPart(doorR, createLathedBeveledCylinder(0.0075, 0.052, 0.0015, 14), mats.chromeHardware, `DoorR_Hinge_${hy}`, [0, hy - 0.026, 0]);
  }
  addPart(doorR, createChamferedBoxGeometry(doorW, doorH, 0.022, 0.004, 2), mats.clinicalWhiteEnamel, 'Door_Right_Panel', [-doorW * 0.5, 0, 0]);
  addPart(doorR, createHollowBeveledFrameGeometry(doorW - 0.04, doorH - 0.06, 0.008, 0.02, 0.002, 0.004), mats.laminateCounterTop, 'Door_Right_PanTrim', [-doorW * 0.5, 0, 0.01]);
  // Internal steel 3-point locking rod on back of right door
  addPart(doorR, createLathedBeveledCylinder(0.0045, doorH - 0.06, 0.001, 10), mats.chromeHardware, 'ThreePoint_LockRod', [-doorW + 0.045, -(doorH - 0.06) * 0.5, -0.014]);
  const handleR = createTubularHandleGeometry(0.18, 0.028, 0.006);
  handleR.rotateZ(Math.PI * 0.5);
  addPart(doorR, handleR, mats.chromeHardware, 'Door_Right_Pull', [-doorW + 0.045, 0.04, 0.012]);
  // Recessed cam lock dish + Schedule II-V notice plate
  addPart(doorR, createChamferedBoxGeometry(0.044, 0.062, 0.006, 0.002, 1), mats.darkAnodizedMetal, 'Lock_Escutcheon', [-doorW + 0.045, 0.21, 0.012]);
  const lock = buildCamLockAssembly(mats, 'Lock_Handle_Assembly', 0.012, 0.018);
  lock.position.set(-doorW + 0.045, 0.21, 0.014);
  doorR.add(lock);
  addPart(doorR, createBeveledDecalCardGeometry(0.16, 0.072, 0.003, 0.002), mats.rxSignConsultMat, 'Door_Control_Tag', [-doorW * 0.5, 0.54, 0.014]);
  root.add(doorR);

  hingedSet.add(doorL);
  hingedSet.add(doorR);
  hingedParts.push(
    { group: doorL, axis: 'y', closedRad: 0, openRad: -1.45, closedPos: doorL.position.clone() },
    { group: doorR, axis: 'y', closedRad: 0, openRad: 1.45, closedPos: doorR.position.clone() },
  );
  if (options.doorOpen) {
    doorL.rotation.y = -1.45;
    doorR.rotation.y = 1.45;
  }

  explodableParts.push(
    { object: doorL, restPos: doorL.position.clone(), explodeOffset: new THREE.Vector3(-0.24, 0, 0.28) },
    { object: doorR, restPos: doorR.position.clone(), explodeOffset: new THREE.Vector3(0.24, 0, 0.28) },
  );

  return root;
}

function buildClinicalRefrigerator(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_29_Clinical_Refrigerator';

  const W = 0.72;
  const H = 1.56;
  const D = 0.64;
  const wallT = 0.048;

  // 1. Insulated Medical Shell + Lower Louvered Compressor Grille + Evaporator Fan Diffuser
  const body = new THREE.Group();
  body.name = 'Fridge_Insulated_Body';
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(body, createLathedBeveledCylinder(0.024, 0.032, 0.004, 16), mats.polymerBlack, `Level_Foot_${sx}_${sz}`, [sx * (W * 0.5 - 0.065), 0, sz * (D * 0.5 - 0.065)]);
    }
  }
  addPart(body, createChamferedBoxGeometry(W, 0.15, D, 0.014, 3), mats.clinicalWhiteEnamel, 'Compressor_Base_Plinth', [0, 0.105, 0]);
  // Louvered front compressor condenser grille (recessed dark bay + 4 angled stainless slats)
  addPart(body, createChamferedBoxGeometry(W - 0.08, 0.105, 0.014, 0.003, 2), mats.polymerBlack, 'Compressor_Bay_Backing', [0, 0.105, D * 0.5 - 0.008]);
  for (let l = 0; l < 4; l++) {
    addPart(body, createChamferedBoxGeometry(W - 0.09, 0.012, 0.016, 0.0025, 2), mats.scuffedStainless, `Compressor_Louver_${l}`, [0, 0.072 + l * 0.022, D * 0.5 + 0.001], [0.32, 0, 0]);
  }

  addPart(body, createChamferedBoxGeometry(W, 0.06, D, 0.014, 3), mats.clinicalWhiteEnamel, 'Fridge_Top_Roof', [0, H - 0.03, 0]);
  addPart(body, createChamferedBoxGeometry(W - wallT * 2, H - 0.2, wallT, 0.006, 2), mats.clinicalWhiteEnamel, 'Fridge_Back_Wall', [0, 0.85, -D * 0.5 + wallT * 0.5]);
  addPart(body, createChamferedBoxGeometry(wallT, H - 0.2, D, 0.01, 3), mats.clinicalWhiteEnamel, 'Fridge_Left_Wall', [-W * 0.5 + wallT * 0.5, 0.85, 0]);
  addPart(body, createChamferedBoxGeometry(wallT, H - 0.2, D, 0.01, 3), mats.clinicalWhiteEnamel, 'Fridge_Right_Wall', [W * 0.5 - wallT * 0.5, 0.85, 0]);

  // Interior rear evaporator cold-air diffuser shroud & vertical cool LED bars
  addPart(body, createChamferedBoxGeometry(W - wallT * 2 - 0.08, 0.22, 0.036, 0.006, 2), mats.laminateCounterTop, 'Evaporator_Air_Shroud', [0, 1.24, -D * 0.5 + wallT + 0.018]);
  for (const lx of [-W * 0.5 + wallT + 0.012, W * 0.5 - wallT - 0.012]) {
    addPart(body, createChamferedBoxGeometry(0.01, H - 0.38, 0.012, 0.0025, 2), mats.ledBlueActive, `Interior_LED_Strip_${lx > 0 ? 'R' : 'L'}`, [lx, 0.8, D * 0.5 - 0.07]);
  }
  root.add(body);

  // 2. Sculpted Sloped Digital Vaccine Temperature Controller Header (Printed LCD `3.4°C`, Keypad & Alarm Beacons)
  const header = new THREE.Group();
  header.name = 'Temp_Controller_Header';
  addPart(header, createAngledWedgeHousingGeometry(W - 0.016, 0.13, 0.048, 0.036, 0.008), mats.clinicalLightBlueTrim, 'Header_Blue_Fascia', [0, H - 0.095, D * 0.5 - 0.014]);
  addPart(header, createChamferedBoxGeometry(0.24, 0.072, 0.014, 0.004, 2), mats.polymerBlack, 'Digital_Temp_Bezel', [0, H - 0.095, D * 0.5 + 0.006]);
  addPart(header, createBeveledDecalCardGeometry(0.14, 0.056, 0.003, 0.003), mats.fridgeLcdMat, 'Temp_LCD_Readout', [-0.035, H - 0.095, D * 0.5 + 0.014]);
  // Membrane tactile buttons + alarm LED
  for (let b = 0; b < 3; b++) {
    addPart(header, createChamferedBoxGeometry(0.018, 0.014, 0.006, 0.0025, 2), mats.brushedAluminum, `Ctrl_Key_${b}`, [0.068 + (b % 2) * 0.024, H - 0.078 - Math.floor(b / 2) * 0.022, D * 0.5 + 0.014]);
  }
  addPart(header, createLathedBeveledCylinder(0.005, 0.006, 0.001, 12), mats.ledGreenActive, 'Alarm_Safe_LED', [0.092, H - 0.114, D * 0.5 + 0.014], [Math.PI * 0.5, 0, 0]);
  root.add(header);

  // 3. 3 Removable Slide-Out Medical Drawer Trays + Acrylic Dividers + Optional Cold-Storage Stock
  const trayYs = [0.46, 0.78, 1.1];
  trayYs.forEach((ty, idx) => {
    const tray = new THREE.Group();
    tray.name = `Removable_Tray_${idx + 1}`;
    addPart(tray, createChamferedBoxGeometry(W - wallT * 2 - 0.03, 0.022, D - 0.13, 0.004, 2), mats.scuffedStainless, `Tray_Pan_${idx + 1}`, [0, 0, 0]);
    addPart(tray, createBeveledGlassPanelGeometry(W - wallT * 2 - 0.04, 0.056, 0.005, 0.003), mats.temperedGlass, `Tray_FrontLip_${idx + 1}`, [0, 0.024, (D - 0.13) * 0.5 - 0.005], [0, 0, 0], false, false);
    // Mid acrylic bin divider
    addPart(tray, createBeveledGlassPanelGeometry(0.005, 0.048, D - 0.15, 0.002), mats.temperedGlass, `Tray_Divider_${idx + 1}`, [0, 0.022, 0], [0, 0, 0], false, false);

    if (options.showReferenceContext) {
      for (let c = 0; c < 2; c++) {
        addPart(tray, createChamferedBoxGeometry(0.145, 0.058, 0.075, 0.003, 2, 1.0, true), mats.rxColdCartonMat, `Cold_Box_${idx}_${c}`, [-0.15 + c * 0.3, 0.04, 0.04]);
      }
    }

    tray.position.set(0, ty, 0);
    root.add(tray);
    explodableParts.push({
      object: tray,
      restPos: tray.position.clone(),
      explodeOffset: new THREE.Vector3(0, 0, 0.34 + idx * 0.05),
    });
  });

  // 4. Separate Hinged Heated Double-Pane Glass Door + Magnetic Bellows Gasket + Stainless D-Handle
  const doorH = H - 0.33;
  const doorW = W - 0.02;
  const doorY = 0.195 + doorH * 0.5;
  const doorHinge = new THREE.Group();
  doorHinge.name = 'Door_Frame_Hinge';
  doorHinge.position.set(-W * 0.5 + 0.01, doorY, D * 0.5 + 0.016);

  // Top & bottom external stainless pivot hinge brackets
  for (const hy of [-doorH * 0.5 + 0.015, doorH * 0.5 - 0.015]) {
    addPart(doorHinge, createLathedBeveledCylinder(0.009, 0.028, 0.002, 14), mats.chromeHardware, `Door_PivotPin_${hy.toFixed(2)}`, [0, hy - 0.014, 0]);
  }
  addPart(doorHinge, createHollowBeveledFrameGeometry(doorW, doorH, 0.036, 0.058, 0.005, 0.012), mats.clinicalWhiteEnamel, 'Fridge_Door_Perimeter', [doorW * 0.5, 0, 0]);
  addPart(doorHinge, createHollowBeveledFrameGeometry(doorW - 0.02, doorH - 0.02, 0.008, 0.012, 0.002, 0.006), mats.rubberGasket, 'Magnetic_Door_Gasket', [doorW * 0.5, 0, -0.02]);
  // Inner low-E aluminum window spacer + tempered double-pane glass
  addPart(doorHinge, createHollowBeveledFrameGeometry(doorW - 0.11, doorH - 0.11, 0.014, 0.008, 0.001, 0.002), mats.brushedAluminum, 'Insulated_Glass_Spacer', [doorW * 0.5, 0, 0]);
  addPart(doorHinge, createBeveledGlassPanelGeometry(doorW - 0.115, doorH - 0.115, 0.012, 0.004), mats.temperedGlass, 'Door_Glass_Pane', [doorW * 0.5, 0, 0], [0, 0, 0], false, false);

  const barHandle = createTubularHandleGeometry(0.46, 0.042, 0.0085);
  barHandle.rotateZ(Math.PI * 0.5);
  addPart(doorHinge, barHandle, mats.scuffedStainless, 'Door_Pull_Handle', [doorW - 0.034, 0, 0.018]);

  const lock = buildCamLockAssembly(mats, 'Door_Security_Lock', 0.011, 0.018);
  lock.position.set(doorW - 0.034, 0.34, 0.018);
  doorHinge.add(lock);

  root.add(doorHinge);
  hingedSet.add(doorHinge);
  hingedParts.push({
    group: doorHinge,
    axis: 'y',
    closedRad: 0,
    openRad: -1.48,
    closedPos: doorHinge.position.clone(),
  });
  if (options.doorOpen) doorHinge.rotation.y = -1.48;

  explodableParts.push({
    object: doorHinge,
    restPos: doorHinge.position.clone(),
    explodeOffset: new THREE.Vector3(-0.18, 0, 0.36),
  });

  return root;
}

function buildAmberVial(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_30_Amber_PrescriptionVial';

  const r = 0.021;
  const h = 0.074;

  // Hollow lathed amber PET body with chamfered shoulder + threaded bayonet neck collar
  const bodyGeo = createHollowLathedCylinder(r, r - 0.0022, h - 0.012, 0.0012, 32);
  addPart(root, bodyGeo, mats.amberVialGlass, 'Vial_Amber_Wall', [0, 0.003, 0], [0, 0, 0], true, false);
  addPart(root, createLathedBeveledCylinder(r * 0.96, 0.005, 0.0015, 28), mats.amberVialGlass, 'Vial_Base_Disc', [0, 0, 0], [0, 0, 0], true, false);
  addPart(root, createHollowLathedCylinder(r * 0.9, r * 0.78, 0.012, 0.001, 28), mats.amberVialGlass, 'Vial_Bayonet_Neck', [0, h - 0.012, 0], [0, 0, 0], true, false);
  // Dual locking thread lugs
  for (const ang of [0, Math.PI]) {
    addPart(root, createChamferedBoxGeometry(0.008, 0.0024, 0.0026, 0.0006, 1), mats.amberVialGlass, `Neck_LockLug_${ang}`, [Math.cos(ang) * r * 0.91, h - 0.006, Math.sin(ang) * r * 0.91], [0, -ang, 0]);
  }

  // Wrapped Cass Corridor Pharmacy Rx Label
  const labelGeo = new THREE.CylinderGeometry(r * 1.015, r * 1.015, h * 0.64, 32, 1, true, -Math.PI * 0.6, Math.PI * 1.2);
  addPart(root, labelGeo, mats.rxLabelVialMat, 'Rx_Label_Wrap', [0, h * 0.44, 0]);

  // Interior pills visible through amber wall
  const pills = new THREE.Group();
  pills.name = 'Interior_Pills';
  const capGeo = createLathedBeveledCylinder(0.0038, 0.011, 0.0022, 12);
  for (let i = 0; i < 10; i++) {
    const a = i * 0.85;
    addPart(
      pills,
      capGeo,
      i % 2 === 0 ? mats.pillCapsuleA : mats.pillCapsuleB,
      `Interior_Pill_${i + 1}`,
      [Math.cos(a) * 0.008, 0.009 + Math.floor(i / 5) * 0.011, Math.sin(a) * 0.008],
      [0.8 + i * 0.3, a, 0.5],
    );
  }
  root.add(pills);

  // Removable Child-Safe White Ribbed Cap with inner seal ring
  const capGroup = new THREE.Group();
  capGroup.name = 'Vial_Safety_Cap';
  capGroup.position.set(0, h - 0.003, 0);
  addPart(capGroup, createLathedBeveledCylinder(r * 1.14, 0.017, 0.002, 28), mats.whiteHdpe, 'Cap_Main_Skirt');
  addPart(capGroup, createHollowLathedCylinder(r * 1.02, r * 0.72, 0.0035, 0.0008, 24), mats.laminateCounterTop, 'Cap_PushTurn_Ring', [0, 0.016, 0]);
  const ribGeo = createChamferedBoxGeometry(0.0018, 0.013, 0.0028, 0.0004, 1);
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    addPart(
      capGroup,
      ribGeo,
      mats.whiteHdpe,
      `Cap_Grip_Rib_${i}`,
      [Math.cos(ang) * r * 1.13, 0.0085, Math.sin(ang) * r * 1.13],
      [0, -ang, 0],
    );
  }
  root.add(capGroup);
  hingedSet.add(capGroup);
  hingedParts.push({
    group: capGroup,
    axis: 'y',
    closedRad: 0,
    openRad: 2.2,
    closedPos: capGroup.position.clone(),
    openSlideOffset: new THREE.Vector3(0.045, 0.015, 0),
  });
  if (options.doorOpen) {
    capGroup.position.set(0.045, h + 0.012, 0);
    capGroup.rotation.y = 2.2;
  }

  explodableParts.push(
    { object: capGroup, restPos: capGroup.position.clone(), explodeOffset: new THREE.Vector3(0, 0.05, 0) },
    { object: pills, restPos: pills.position.clone(), explodeOffset: new THREE.Vector3(0, 0.024, 0) },
  );

  return root;
}

function buildWhiteMedicineBottle(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_31_White_MedicineBottle';

  // Lathed realistic HDPE pharmaceutical shouldered profile + hollow neck opening
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.024, 0),
    new THREE.Vector2(0.0275, 0.004),
    new THREE.Vector2(0.0275, 0.072),
    new THREE.Vector2(0.018, 0.087),
    new THREE.Vector2(0.018, 0.096),
    new THREE.Vector2(0.0155, 0.096),
    new THREE.Vector2(0.0155, 0.085),
  ];
  const bodyGeo = finalizePbrGeometry(new THREE.LatheGeometry(pts, 32));
  addPart(root, bodyGeo, mats.whiteHdpe, 'Bottle_HDPE_Body');
  // Tamper neck collar ring
  addPart(root, createHollowLathedCylinder(0.0205, 0.0175, 0.004, 0.0008, 28), mats.clinicalLightBlueTrim, 'Neck_Tamper_Ring', [0, 0.086, 0]);

  const labelGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.054, 32, 1, true, -Math.PI * 0.65, Math.PI * 1.3);
  addPart(root, labelGeo, mats.rxLabelBottleMat, 'Medicine_Label_Wrap', [0, 0.04, 0]);

  // Ribbed child-resistant screw cap
  const capGroup = new THREE.Group();
  capGroup.name = 'Bottle_Screw_Cap';
  capGroup.position.set(0, 0.089, 0);
  addPart(capGroup, createLathedBeveledCylinder(0.0218, 0.02, 0.0025, 28), mats.clinicalLightBlueTrim, 'Cap_Blue_Crown');
  const ribGeo = createChamferedBoxGeometry(0.0018, 0.014, 0.0028, 0.0004, 1);
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    addPart(capGroup, ribGeo, mats.clinicalLightBlueTrim, `Cap_Rib_${i}`, [Math.cos(ang) * 0.0218, 0.01, Math.sin(ang) * 0.0218], [0, -ang, 0]);
  }
  root.add(capGroup);

  hingedSet.add(capGroup);
  hingedParts.push({
    group: capGroup,
    axis: 'y',
    closedRad: 0,
    openRad: 2.0,
    closedPos: capGroup.position.clone(),
    openSlideOffset: new THREE.Vector3(0.045, 0.018, 0),
  });
  if (options.doorOpen) {
    capGroup.position.set(0.045, 0.107, 0);
    capGroup.rotation.y = 2.0;
  }

  explodableParts.push({
    object: capGroup,
    restPos: capGroup.position.clone(),
    explodeOffset: new THREE.Vector3(0, 0.045, 0),
  });

  return root;
}

function buildBlisterPack(mats: DetroitMaterials, explodableParts: ExplodablePartSpec[]): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_32_Medicine_BlisterPack';

  // Printed aluminum foil backing card + clear die-cut rounded thermoformed base sheet
  const foil = addPart(root, createBeveledDecalCardGeometry(0.108, 0.07, 0.0016, 0.005), mats.blisterFoil, 'Foil_Backing_Card', [0, 0.001, 0], [-Math.PI * 0.5, 0, 0]);
  const baseSheet = addPart(root, createBeveledGlassPanelGeometry(0.106, 0.068, 0.0015, 0.005), mats.blisterPvc, 'PVC_Thermoform_Sheet', [0, 0.0022, 0], [-Math.PI * 0.5, 0, 0], false, false);
  // Center tear perforation ridge
  addPart(root, createChamferedBoxGeometry(0.0015, 0.0018, 0.064, 0.0004, 1), mats.blisterFoil, 'Perf_Snap_Seam', [0, 0.0025, 0]);

  const domes = new THREE.Group();
  domes.name = 'Clear_PVC_Domes';
  const pills = new THREE.Group();
  pills.name = 'Capsule_Pills';

  // Horizontal oval capsule blister pockets & dual-tone capsules lying flat
  const domeGeo = new THREE.CapsuleGeometry(0.0056, 0.009, 6, 14);
  domeGeo.rotateZ(Math.PI * 0.5);
  finalizePbrGeometry(domeGeo);

  const pillHalfGeo = createLathedBeveledCylinder(0.004, 0.0072, 0.0022, 14);

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 5; col++) {
      const px = -0.036 + col * 0.018;
      const pz = -0.016 + row * 0.032;
      addPart(domes, domeGeo, mats.blisterPvc, `PVC_Dome_${row}_${col}`, [px, 0.0048, pz], [0, Math.PI * 0.5, 0], false, false);

      addPart(pills, pillHalfGeo, mats.pillCapsuleA, `Capsule_A_${row}_${col}`, [px, 0.0048, pz - 0.0068], [Math.PI * 0.5, 0, 0]);
      addPart(pills, pillHalfGeo, mats.pillCapsuleB, `Capsule_B_${row}_${col}`, [px, 0.0048, pz + 0.0002], [Math.PI * 0.5, 0, 0]);
    }
  }
  root.add(pills);
  root.add(domes);

  explodableParts.push(
    { object: foil, restPos: foil.position.clone(), explodeOffset: new THREE.Vector3(0, -0.015, 0) },
    { object: baseSheet, restPos: baseSheet.position.clone(), explodeOffset: new THREE.Vector3(0, -0.002, 0) },
    { object: pills, restPos: pills.position.clone(), explodeOffset: new THREE.Vector3(0, 0.014, 0) },
    { object: domes, restPos: domes.position.clone(), explodeOffset: new THREE.Vector3(0, 0.034, 0) },
  );

  return root;
}

function buildColdStorageCarton(mats: DetroitMaterials): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_33_ColdStorage_Carton';

  const W = 0.148;
  const H = 0.06;
  const D = 0.076;
  addPart(root, createChamferedBoxGeometry(W, H, D, 0.0045, 3, 1.0, true), mats.rxColdCartonMat, 'Carton_Beveled_Box', [0, H * 0.5, 0]);
  // Tuck-flap seam groove line + tamper-evident blue thermal seal sticker wrapping over right edge
  addPart(root, createChamferedBoxGeometry(0.0018, H * 0.94, D * 0.96, 0.0004, 1), mats.darkAnodizedMetal, 'Tuck_Flap_Seam', [W * 0.42, H * 0.5, 0]);
  addPart(root, createChamferedBoxGeometry(0.044, 0.002, 0.022, 0.0008, 2), mats.clinicalLightBlueTrim, 'Thermal_Seal_Top', [W * 0.34, H + 0.001, 0]);
  addPart(root, createChamferedBoxGeometry(0.002, 0.022, 0.022, 0.0008, 2), mats.clinicalLightBlueTrim, 'Thermal_Seal_Side', [W * 0.5 + 0.0008, H - 0.011, 0]);

  return root;
}

function buildPharmacySignsSheet(mats: DetroitMaterials, explodableParts: ExplodablePartSpec[]): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_34_Pharmacy_SignsSheet';

  // Modular display sheet showing framed architectural wayfinding signs + die-cut warning stickers
  addPart(root, createChamferedBoxGeometry(1.06, 0.58, 0.008, 0.004, 2), mats.laminateCounterTop, 'SignSheet_DisplayBoard', [0, 0.29, -0.012]);

  const signs: Array<{ name: string; mat: THREE.Material; w: number; h: number; pos: [number, number, number]; standoff: boolean }> = [
    { name: 'Sign_Rx_Pickup', mat: mats.rxSignPickupMat, w: 0.46, h: 0.17, pos: [-0.25, 0.42, 0], standoff: true },
    { name: 'Sign_Drop_Off', mat: mats.rxSignDropOffMat, w: 0.46, h: 0.17, pos: [0.25, 0.42, 0], standoff: true },
    { name: 'Sign_Consultation', mat: mats.rxSignConsultMat, w: 0.5, h: 0.17, pos: [-0.23, 0.17, 0], standoff: true },
    { name: 'Sticker_Controlled_Substances', mat: mats.rxControlledNoticeMat, w: 0.22, h: 0.15, pos: [0.16, 0.17, 0], standoff: false },
    { name: 'Sticker_Refrigerate', mat: mats.rxColdCartonMat, w: 0.21, h: 0.15, pos: [0.39, 0.17, 0], standoff: false },
  ];

  signs.forEach((s, idx) => {
    const grp = new THREE.Group();
    grp.name = s.name;
    grp.position.set(...s.pos);
    addPart(grp, createChamferedBoxGeometry(s.w, s.h, 0.012, 0.003, 2), s.standoff ? mats.darkAnodizedMetal : mats.whiteHdpe, `${s.name}_Backing`);
    addPart(grp, createBeveledDecalCardGeometry(s.w - 0.012, s.h - 0.012, 0.003, 0.002), s.mat, `${s.name}_Face`, [0, 0, 0.007]);
    if (s.standoff) {
      for (const sx of [-s.w * 0.5 + 0.018, s.w * 0.5 - 0.018]) {
        for (const sy of [-s.h * 0.5 + 0.018, s.h * 0.5 - 0.018]) {
          addPart(grp, createLathedBeveledCylinder(0.0045, 0.006, 0.001, 12), mats.chromeHardware, `${s.name}_Pin_${sx.toFixed(2)}_${sy.toFixed(2)}`, [sx, sy, 0.008], [Math.PI * 0.5, 0, 0]);
        }
      }
    }
    root.add(grp);
    explodableParts.push({
      object: grp,
      restPos: grp.position.clone(),
      explodeOffset: new THREE.Vector3((idx - 2) * 0.06, 0.04, 0.08),
    });
  });

  return root;
}

function buildBrokenStorefrontWindow(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = `Kit6_35_StorefrontWindow_${options.caseState}`;

  const W = 1.72;
  const H = 1.92;
  const frameT = 0.068;
  const depth = 0.115;

  // 1. Commercial Extruded Aluminum Storefront Mullions, Bulkhead Sill & Anchor Bolts
  const frameGroup = new THREE.Group();
  frameGroup.name = 'Aluminum_Storefront_Frame';
  addPart(frameGroup, createHollowBeveledFrameGeometry(W, H, depth, frameT, 0.005, 0.008), mats.darkAnodizedMetal, 'Outer_Mullion_Frame', [0, H * 0.5, 0]);
  addPart(frameGroup, createChamferedBoxGeometry(W - frameT * 2, 0.052, depth, 0.004, 2), mats.darkAnodizedMetal, 'Center_Transom_Bar', [0, H * 0.72, 0]);
  // Lower aluminum bulkhead knee-wall kickplate + sloped threshold sill
  addPart(frameGroup, createChamferedBoxGeometry(W - frameT * 2, 0.22, depth * 0.75, 0.004, 2), mats.darkAnodizedMetal, 'Lower_Bulkhead_Panel', [0, 0.145, 0]);
  addPart(frameGroup, createChamferedBoxGeometry(W + 0.07, 0.036, depth + 0.06, 0.005, 2), mats.brushedAluminum, 'Exterior_Sill_Threshold', [0, 0.018, 0.016]);
  for (const bx of [-0.72, -0.24, 0.24, 0.72]) {
    const bolt = buildHexBolt(mats, `Sill_Anchor_${bx.toFixed(2)}`, 0.006, 0.0045);
    bolt.position.set(bx, 0.036, depth * 0.5 + 0.025);
    frameGroup.add(bolt);
  }
  root.add(frameGroup);

  const gasketGroup = new THREE.Group();
  gasketGroup.name = 'Rubber_Glazing_Gaskets';
  addPart(gasketGroup, createHollowBeveledFrameGeometry(W - frameT * 1.9, H * 0.72 - 0.26, 0.032, 0.013, 0.002, 0.004), mats.rubberGasket, 'Lower_Rubber_Beading', [0, 0.255 + (H * 0.72 - 0.26) * 0.5, 0]);
  addPart(gasketGroup, createHollowBeveledFrameGeometry(W - frameT * 1.9, H * 0.28 - frameT, 0.032, 0.012, 0.002, 0.004), mats.rubberGasket, 'Upper_Rubber_Beading', [0, H * 0.86, 0]);
  root.add(gasketGroup);

  // Upper transom window always has crisp Cass Corridor Pharmacy storefront vinyl decal
  addPart(
    root,
    createBeveledGlassPanelGeometry(W - frameT * 2.1, H * 0.28 - frameT * 1.3, 0.009, 0.003),
    mats.temperedGlass,
    'Upper_Transom_Glass',
    [0, H * 0.855, 0],
    [0, 0, 0],
    false,
    false,
  );
  addPart(
    root,
    createBeveledDecalCardGeometry(W - frameT * 2.5, H * 0.18, 0.002, 0.002),
    mats.storefrontVinylMat,
    'Upper_Storefront_Vinyl',
    [0, H * 0.855, 0.006],
  );

  const lowerPaneW = W - frameT * 2.1;
  const lowerPaneH = H * 0.72 - 0.28;
  const lowerMidY = 0.255 + lowerPaneH * 0.5;
  const showIntactOnly = options.caseState === 'open';

  if (showIntactOnly) {
    const pane = addPart(
      root,
      createBeveledGlassPanelGeometry(lowerPaneW, lowerPaneH, 0.01, 0.003),
      mats.temperedGlass,
      'Intact_Lower_Pane',
      [0, lowerMidY, 0],
      [0, 0, 0],
      false,
      false,
    );
    explodableParts.push({ object: pane, restPos: pane.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.25) });
  } else {
    const brokenGlass = new THREE.Group();
    brokenGlass.name = 'Shattered_Perimeter_Glass';

    addPart(
      brokenGlass,
      createShatteredPaneWithHoleGeometry(lowerPaneW, lowerPaneH, 0.01, 6351),
      mats.smashedGlassEdge,
      'Jagged_Glass_Perimeter',
      [0, lowerMidY, 0],
      [0, 0, 0],
      false,
      false,
    );
    root.add(brokenGlass);

    const floorShards = buildGlassShardsCluster(mats, 'Glass_Fragments_Cluster', 22, 1.55, 0.65, 6359);
    floorShards.position.set(0, 0, 0.32);
    root.add(floorShards);

    // Fine glass splinters resting directly along the exterior bulkhead sill ledge
    const sillShards = buildGlassShardsCluster(mats, 'Sill_Glass_Splinters', 8, 1.25, 0.06, 6371);
    sillShards.position.set(0, 0.036, depth * 0.5 + 0.01);
    sillShards.scale.set(1, 1, 0.55);
    root.add(sillShards);

    explodableParts.push(
      { object: brokenGlass, restPos: brokenGlass.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.22) },
      { object: floorShards, restPos: floorShards.position.clone(), explodeOffset: new THREE.Vector3(0, 0.05, 0.32) },
    );
  }

  return root;
}

export function buildKit6Asset(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
): BuiltDetroitAsset {
  const hingedParts: HingedPartSpec[] = [];
  const explodableParts: ExplodablePartSpec[] = [];
  const hingedSet = new Set<THREE.Object3D>();

  let root: THREE.Group;
  switch (assetId) {
    case 'kit6_27_pharmacy_counter_kit':
      root = buildPharmacyCounterKit(mats, options, explodableParts);
      break;
    case 'kit6_28_medicine_cabinet':
      root = buildMedicineCabinet(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit6_29_clinical_refrigerator':
      root = buildClinicalRefrigerator(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit6_30_amber_prescription_vial':
      root = buildAmberVial(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit6_31_white_medicine_bottle':
      root = buildWhiteMedicineBottle(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit6_32_blister_pack':
      root = buildBlisterPack(mats, explodableParts);
      break;
    case 'kit6_33_cold_storage_carton':
      root = buildColdStorageCarton(mats);
      break;
    case 'kit6_34_pharmacy_signs_sheet':
      root = buildPharmacySignsSheet(mats, explodableParts);
      break;
    case 'kit6_35_broken_storefront_window':
      root = buildBrokenStorefrontWindow(mats, options, explodableParts);
      break;
    case 'kit6_43_narcotics_time_lock_safe':
      root = buildNarcoticsTimeLockSafe(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit6_44_pharmacy_gondola_rack':
      root = buildPharmacyGondolaRack(mats, options, explodableParts);
      break;
    case 'kit6_45_rx_waiting_bench_kiosk':
      root = buildRxWaitingBenchKiosk(mats, explodableParts);
      break;
    case 'kit6_46_pharmacy_security_gate':
      root = buildPharmacySecurityGate(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit6_47_rx_workstation_printer':
      root = buildRxWorkstationPrinter(mats, explodableParts);
      break;
    case 'kit6_48_codeine_syrup_crate_tote':
      root = buildCodeineSyrupCrateTote(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit6_106_rx_drive_thru_drawer':
      root = buildRxDriveThruDrawer(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit6_107_will_call_rx_rack':
      root = buildWillCallRxRack(mats, options, explodableParts);
      break;
    case 'kit6_108_rx_stock_bottle_rack':
      root = buildRxStockBottleRack(mats, options, explodableParts);
      break;
    case 'kit6_109_bp_monitor_kiosk':
    default:
      root = buildBpMonitorKiosk(mats, options, explodableParts);
      break;
  }

  return finalizeBuiltDetroitAsset(assetId, root, hingedParts, explodableParts, hingedSet);
}
