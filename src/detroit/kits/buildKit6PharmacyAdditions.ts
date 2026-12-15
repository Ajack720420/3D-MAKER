import * as THREE from 'three';
import {
  addPart,
  ExplodablePartSpec,
  HingedPartSpec,
} from '../assetBuildHelpers';
import { DetroitStudioOptions } from '../detroitTypes';
import {
  createAioCoolerTubeGeometry,
  createAngledWedgeHousingGeometry,
  createBeveledDecalCardGeometry,
  createBeveledGlassPanelGeometry,
  createChamferedBoxGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createShoulderedBottleGeometry,
  createTubularHandleGeometry,
  finalizePbrGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import { buildCodeineSyrupBottleProp } from './buildKit6PharmacyExtras';

/**
 * #106 — Pneumatic Drive-Thru Pharmacy Window, Sliding Deal Drawer & Capsule Tube
 */
export function buildRxDriveThruDrawer(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_106_Rx_DriveThru_Drawer';

  const W = 1.06;
  const baseH = 0.40;
  const D = 0.44;

  // 1. Armored Steel Lower Teller Bulkhead grounded cleanly at y = 0
  const bulkhead = new THREE.Group();
  bulkhead.name = 'DriveThru_Bulkhead_Base';
  addPart(bulkhead, createChamferedBoxGeometry(W, 0.042, D + 0.04, 0.004, 2), mats.officeSlateSteel, 'Bulkhead_KickPlinth', [0, 0.021, 0]);
  addPart(bulkhead, createChamferedBoxGeometry(W - 0.02, baseH - 0.042, D, 0.006, 2), mats.scuffedStainless, 'Bulkhead_ArmoredBody', [0, 0.042 + (baseH - 0.042) * 0.5, 0]);
  // Recessed brushed stainless & anodized collar framing the pass-through drawer opening
  addPart(bulkhead, createHollowBeveledFrameGeometry(0.47, 0.156, 0.040, 0.022, 0.004, 0.004), mats.darkAnodizedMetal, 'DealDrawer_OuterCollar', [-0.14, baseH - 0.082, D * 0.5 + 0.010]);
  addPart(bulkhead, createChamferedBoxGeometry(0.43, 0.122, D - 0.06, 0.004, 1), mats.officeSlateSteel, 'DealDrawer_InnerHousing', [-0.14, baseH - 0.082, -0.02]);
  // Top continuous stainless counter sill deck at y = baseH
  addPart(bulkhead, createChamferedBoxGeometry(W + 0.02, 0.026, D + 0.06, 0.005, 2), mats.brushedAluminum, 'Teller_Sill_Counter', [0, baseH + 0.013, 0.01]);
  // Customer drive-thru placard & backlit Call Intercom Station
  addPart(bulkhead, createBeveledDecalCardGeometry(0.42, 0.105, 0.004, 0.002), mats.rxDriveThruSignMat, 'DriveThru_Lane_Sign', [-0.14, 0.125, D * 0.5 + 0.001]);

  const intercom = new THREE.Group();
  intercom.name = 'DriveThru_Call_Intercom';
  intercom.position.set(0.24, 0.24, D * 0.5 + 0.006);
  addPart(intercom, createChamferedBoxGeometry(0.115, 0.145, 0.018, 0.004, 2), mats.darkAnodizedMetal, 'Intercom_Plate', [0, 0, 0]);
  for (let s = 0; s < 4; s++) {
    addPart(intercom, createChamferedBoxGeometry(0.072, 0.006, 0.004, 0.001, 1), mats.polymerBlack, `Intercom_Grill_${s + 1}`, [0, 0.036 - s * 0.014, 0.010]);
  }
  const callBtnMat = options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle;
  addPart(intercom, createLathedBeveledCylinder(0.014, 0.012, 0.002, 16), callBtnMat, 'Intercom_CallButton', [0, -0.038, 0.008], [Math.PI * 0.5, 0, 0]);
  bulkhead.add(intercom);
  root.add(bulkhead);

  // 2. Upper Bullet-Resistant Laminated Window Frame & Acoustic Speak-Thru Port (left-center bay)
  const frameGrp = new THREE.Group();
  frameGrp.name = 'DriveThru_Armored_Frame';
  const winW = 0.66;
  const winH = 0.54;
  const winX = -0.14;
  const winY = baseH + 0.026 + winH * 0.5;
  addPart(frameGrp, createHollowBeveledFrameGeometry(winW, winH, 0.068, 0.048, 0.005, 0.008), mats.darkAnodizedMetal, 'Ballistic_Window_Perimeter', [winX, winY, 0.02]);
  addPart(frameGrp, createBeveledGlassPanelGeometry(winW - 0.09, winH - 0.09, 0.016, 0.003), mats.temperedGlass, 'Ballistic_Glass_Pane', [winX, winY, 0.02], [0, 0, 0], false, false);

  // Brushed stainless acoustic bullseye speak-thru port mounted cleanly in center of ballistic glass
  const speakRing = createHollowLathedCylinder(0.058, 0.040, 0.024, 0.003, 24);
  speakRing.rotateX(Math.PI * 0.5);
  addPart(frameGrp, speakRing, mats.scuffedStainless, 'SpeakThru_OuterRing', [winX, winY + 0.03, 0.008]);
  const speakCore = createLathedBeveledCylinder(0.038, 0.020, 0.002, 20);
  speakCore.rotateX(Math.PI * 0.5);
  addPart(frameGrp, speakCore, mats.brushedAluminum, 'SpeakThru_AcousticBaffle', [winX, winY + 0.03, 0.010]);
  // Overhead LED canopy light bar
  addPart(frameGrp, createChamferedBoxGeometry(winW - 0.14, 0.012, 0.024, 0.002, 1), options.switchesActive ? mats.ledBlueActive : mats.ledDimIdle, 'Window_Canopy_LED', [winX, baseH + winH - 0.024, 0.052]);
  root.add(frameGrp);

  // 3. Sliding Open-Top Stainless Pass-Through Deal Drawer (slides along +Z on doorOpen)
  const drawer = new THREE.Group();
  drawer.name = 'Sliding_Deal_Drawer_Hinge';
  drawer.position.set(-0.14, baseH - 0.082, 0.078);
  const dW = 0.41;
  const dH = 0.106;
  const dD = 0.36;
  // Open-top hollow tray tub (bottom + 4 perimeter walls so contents inside are clearly visible!)
  addPart(drawer, createChamferedBoxGeometry(dW, 0.016, dD, 0.003, 2), mats.scuffedStainless, 'DealDrawer_BottomPlate', [0, -dH * 0.5 + 0.008, 0]);
  addPart(drawer, createChamferedBoxGeometry(dW, dH, 0.024, 0.004, 2), mats.scuffedStainless, 'DealDrawer_FrontWall', [0, 0, dD * 0.5 - 0.012]);
  addPart(drawer, createChamferedBoxGeometry(dW, dH, 0.020, 0.004, 2), mats.scuffedStainless, 'DealDrawer_BackWall', [0, 0, -dD * 0.5 + 0.010]);
  for (const sx of [-1, 1]) {
    addPart(drawer, createChamferedBoxGeometry(0.020, dH, dD - 0.02, 0.003, 2), mats.scuffedStainless, `DealDrawer_SideWall_${sx > 0 ? 'R' : 'L'}`, [sx * (dW * 0.5 - 0.010), 0, 0]);
  }
  addPart(drawer, createChamferedBoxGeometry(dW - 0.044, 0.006, dD - 0.044, 0.002, 1), mats.polymerBlack, 'DealDrawer_WellFloor', [0, -dH * 0.5 + 0.018, 0]);
  // Heavy tubular pull handle standing proud on front face
  addPart(drawer, createTubularHandleGeometry(0.22, 0.034, 0.009), mats.chromeHardware, 'DealDrawer_PullHandle', [0, -0.004, dD * 0.5 - 0.002], [0, 0, 0]);

  // Clear hinged flip-guard top shield articulated smoothly with drawer state
  const clearGuardHinge = new THREE.Group();
  clearGuardHinge.name = 'DealDrawer_ClearGuard_Hinge';
  clearGuardHinge.position.set(0, dH * 0.5 + 0.004, -dD * 0.5 + 0.028);
  addPart(clearGuardHinge, createBeveledGlassPanelGeometry(dW - 0.04, dD - 0.06, 0.008, 0.002), mats.temperedGlass, 'DealDrawer_ClearGuard', [0, 0, (dD - 0.06) * 0.5], [Math.PI * 0.5, 0, 0], false, false);
  drawer.add(clearGuardHinge);

  if (options.showReferenceContext) {
    // Tapered Rx pickup bag & amber vial riding inside open tray
    const rxBagGeo = createAngledWedgeHousingGeometry(0.11, 0.16, 0.044, 0.012, 0.002);
    rxBagGeo.rotateX(Math.PI * 0.5);
    addPart(drawer, rxBagGeo, mats.whiteHdpe, 'Drawer_RxBag_Body', [-0.055, -0.014, 0.01], [0, 0.10, 0]);
    addPart(drawer, createBeveledDecalCardGeometry(0.088, 0.125, 0.002, 0.001), mats.rxPaperBagMat, 'Drawer_RxBag_Label', [-0.055, 0.008, 0.01], [-Math.PI * 0.5, 0, 0.10]);
    const vial = createLathedBeveledCylinder(0.021, 0.078, 0.002, 16);
    addPart(drawer, vial, mats.amberVialGlass, 'Drawer_AmberVial', [0.125, -0.015, 0.055], [0, 0, Math.PI * 0.5]);
    const vCap = createLathedBeveledCylinder(0.023, 0.016, 0.002, 16);
    addPart(drawer, vCap, mats.whiteHdpe, 'Drawer_AmberVialCap', [0.047, -0.015, 0.055], [0, 0, Math.PI * 0.5]);
  }
  root.add(drawer);

  const drawerClosedPos = drawer.position.clone();
  const drawerSlideOffset = new THREE.Vector3(0, 0, 0.24);
  hingedSet.add(drawer);
  hingedParts.push({
    group: drawer,
    axis: 'z',
    closedRad: 0,
    openRad: 0,
    closedPos: drawerClosedPos,
    openSlideOffset: drawerSlideOffset,
  });
  hingedSet.add(clearGuardHinge);
  hingedParts.push({
    group: clearGuardHinge,
    axis: 'x',
    closedRad: 0,
    openRad: -0.68,
    closedPos: clearGuardHinge.position.clone(),
  });
  if (options.doorOpen) {
    drawer.position.copy(drawerClosedPos).add(drawerSlideOffset);
    clearGuardHinge.rotation.x = -0.68;
  }

  // 4. Right-Side Pneumatic Dispatch Tube Column & Capsule Carrier
  const manifold = new THREE.Group();
  manifold.name = 'Pneumatic_Tube_Manifold';
  const tubeX = 0.36;
  addPart(manifold, createLathedBeveledCylinder(0.088, 0.028, 0.004, 24), mats.darkAnodizedMetal, 'Tube_BaseFlange', [tubeX, baseH + 0.026, 0.01]);
  addPart(manifold, createLathedBeveledCylinder(0.062, 0.50, 0.002, 26), mats.temperedGlass, 'Tube_ClearAcrylicShaft', [tubeX, baseH + 0.052, 0.01], [0, 0, 0], false, false);
  // Twin machined collar clamps + rear overhead pneumatic return bend
  for (const cy of [baseH + 0.16, baseH + 0.42, baseH + 0.55]) {
    addPart(manifold, createHollowLathedCylinder(0.070, 0.060, 0.022, 0.002, 24), mats.brushedAluminum, `Tube_Collar_${Math.round(cy * 100)}`, [tubeX, cy, 0.01]);
  }
  addPart(
    manifold,
    createAioCoolerTubeGeometry([tubeX, baseH + 0.56, 0.01], [tubeX, baseH + 0.66, -0.04], [tubeX, baseH + 0.64, -0.14], [tubeX, baseH + 0.46, -0.18], 0.046),
    mats.industrialSteelGray,
    'Pneumatic_Overhead_Elbow',
  );
  root.add(manifold);

  const capsuleGrp = new THREE.Group();
  capsuleGrp.name = 'Pneumatic_Rx_Capsule';
  if (options.showReferenceContext) {
    // Capsule visible inside clear acrylic tube
    addPart(capsuleGrp, createLathedBeveledCylinder(0.044, 0.165, 0.003, 20), mats.blisterPvc, 'TubeCapsule_Shell', [tubeX, baseH + 0.14, 0.01], [0, 0, 0], false, false);
    addPart(capsuleGrp, createLathedBeveledCylinder(0.047, 0.024, 0.003, 20), mats.toolCrimsonRed, 'TubeCapsule_BottomBumper', [tubeX, baseH + 0.125, 0.01]);
    addPart(capsuleGrp, createLathedBeveledCylinder(0.047, 0.024, 0.003, 20), mats.clinicalLightBlueTrim, 'TubeCapsule_TopBumper', [tubeX, baseH + 0.30, 0.01]);
    addPart(capsuleGrp, createLathedBeveledCylinder(0.022, 0.085, 0.002, 14), mats.amberVialGlass, 'TubeCapsule_InnerVial', [tubeX, baseH + 0.17, 0.01]);

    // Second capsule docked neatly on front-right stainless sill beside drawer
    const spareCap = new THREE.Group();
    spareCap.name = 'Spare_Pneumatic_Capsule';
    spareCap.position.set(0.18, baseH + 0.068, 0.18);
    spareCap.rotation.set(0, 0.28, Math.PI * 0.5);
    addPart(spareCap, createLathedBeveledCylinder(0.040, 0.155, 0.003, 20), mats.blisterPvc, 'SpareCap_ClearBody', [0, -0.075, 0], [0, 0, 0], false, false);
    addPart(spareCap, createLathedBeveledCylinder(0.043, 0.022, 0.003, 20), mats.toolCrimsonRed, 'SpareCap_EndA', [0, -0.086, 0]);
    addPart(spareCap, createLathedBeveledCylinder(0.043, 0.022, 0.003, 20), mats.clinicalLightBlueTrim, 'SpareCap_EndB', [0, 0.074, 0]);
    capsuleGrp.add(spareCap);
  }
  root.add(capsuleGrp);

  explodableParts.push(
    { object: frameGrp, restPos: frameGrp.position.clone(), explodeOffset: new THREE.Vector3(-0.08, 0.14, 0) },
    { object: drawer, restPos: drawerClosedPos.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.24) },
    { object: manifold, restPos: manifold.position.clone(), explodeOffset: new THREE.Vector3(0.14, 0.1, 0) },
    { object: capsuleGrp, restPos: capsuleGrp.position.clone(), explodeOffset: new THREE.Vector3(0.18, 0.18, 0.12) },
  );

  return root;
}

/**
 * #107 — Behind-the-Counter Will-Call Hanging Rx Bag Carousel Rack
 */
export function buildWillCallRxRack(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_107_WillCall_RxRack';

  const W = 1.12;
  const H = 1.54;
  const D = 0.44;

  // 1. Heavy Clinical Tubular Steel H-Frame grounded cleanly at y = 0
  const frame = new THREE.Group();
  frame.name = 'WillCall_Steel_Frame';
  for (const sx of [-1, 1]) {
    const px = sx * (W * 0.5 - 0.026);
    addPart(frame, createChamferedBoxGeometry(0.044, 0.036, D, 0.005, 2), mats.officeSlateSteel, `Frame_BaseSkid_${sx > 0 ? 'R' : 'L'}`, [px, 0.028, 0]);
    for (const sz of [-1, 1]) {
      addPart(frame, createLathedBeveledCylinder(0.018, 0.012, 0.002, 14), mats.rubberGasket, `Leveling_Pad_${sx}_${sz}`, [px, 0, sz * (D * 0.42)]);
    }
    addPart(frame, createChamferedBoxGeometry(0.038, H - 0.06, 0.038, 0.004, 2), mats.clinicalWhiteEnamel, `Upright_Column_${sx > 0 ? 'R' : 'L'}`, [px, H * 0.5 + 0.01, 0]);
  }
  addPart(frame, createChamferedBoxGeometry(W - 0.05, 0.034, 0.032, 0.003, 1), mats.officeSlateSteel, 'Lower_Stabilizer_Bar', [0, 0.12, 0]);
  root.add(frame);

  // 2. Top Will-Call Index Header Banner (A-G | H-P | Q-Z)
  const banner = new THREE.Group();
  banner.name = 'WillCall_Header_Banner';
  addPart(banner, createChamferedBoxGeometry(W + 0.01, 0.088, 0.052, 0.004, 2), mats.clinicalLightBlueTrim, 'Header_Housing', [0, H - 0.044, 0]);
  addPart(banner, createBeveledDecalCardGeometry(W - 0.04, 0.072, 0.003, 0.001), mats.rxWillCallLabelMat, 'Header_AlphaBanner', [0, H - 0.044, 0.028]);
  root.add(banner);

  // 3. 3 Chrome Hanging Bag Crossbars + Color-Coded Alpha Section Dividers
  const railYs = [0.46, 0.88, 1.28];
  const rails = new THREE.Group();
  rails.name = 'Slotted_Alpha_Crossbars';
  const dividerMats = [mats.clinicalLightBlueTrim, mats.ledGreenActive, mats.pushButtonAmber];
  railYs.forEach((ry, idx) => {
    const bar = createLathedBeveledCylinder(0.011, W - 0.04, 0.002, 16);
    bar.rotateZ(Math.PI * 0.5);
    addPart(rails, bar, mats.chromeHardware, `Hanging_Bar_${idx + 1}`, [W * 0.5 - 0.02, ry, 0.016]);
    // Back anti-swing wire stop bar
    const rearBar = createLathedBeveledCylinder(0.006, W - 0.04, 0.001, 12);
    rearBar.rotateZ(Math.PI * 0.5);
    addPart(rails, rearBar, mats.industrialSteelGray, `Stop_Bar_${idx + 1}`, [W * 0.5 - 0.02, ry - 0.16, -0.018]);
    // 2 plastic alphabetical tab dividers per row
    for (let d = 0; d < 2; d++) {
      addPart(rails, createChamferedBoxGeometry(0.010, 0.19, 0.13, 0.002, 1), dividerMats[(idx + d) % 3], `Alpha_Tab_${idx + 1}_${d + 1}`, [-0.17 + d * 0.34, ry - 0.095, 0.016]);
    }
  });
  root.add(rails);

  // 4. 18 Hanging Folded-Lip Paper Rx Bags on Chrome S-Hooks (broad face forward +Z)
  const bagsGrp = new THREE.Group();
  bagsGrp.name = 'Hanging_Rx_Bag_Cluster';
  if (options.showReferenceContext) {
    const rxBagGeo = createAngledWedgeHousingGeometry(0.114, 0.195, 0.048, 0.012, 0.002);

    railYs.forEach((ry, rowIdx) => {
      for (let col = 0; col < 6; col++) {
        const bx = -0.42 + col * 0.168 + (col >= 2 ? 0.01 : 0) + (col >= 4 ? 0.01 : 0);
        const bag = new THREE.Group();
        bag.name = `Hanging_RxBag_${rowIdx * 6 + col + 1}`;
        bag.position.set(bx, ry - 0.125, 0.018);
        bag.rotation.set(0.03, ((col + rowIdx) % 3 - 1) * 0.06, ((col % 2 === 0 ? 1 : -1) * 0.02));

        // Chrome J-hook clip engaging cleanly around the hanging rail
        addPart(bag, createChamferedBoxGeometry(0.018, 0.042, 0.022, 0.003, 1), mats.chromeHardware, 'Hook_Clip', [0, 0.118, 0]);
        addPart(bag, rxBagGeo, mats.whiteHdpe, 'Bag_TaperedShell', [0, 0, 0]);
        addPart(bag, createBeveledDecalCardGeometry(0.088, 0.132, 0.002, 0.001), mats.rxPaperBagMat, 'Bag_RxPrint', [0, -0.012, 0.018], [-0.09, 0, 0]);
        addPart(bag, createChamferedBoxGeometry(0.114, 0.014, 0.014, 0.002, 1), mats.whiteHdpe, 'Bag_FoldedCrimp', [0, 0.096, 0.002]);
        addPart(bag, createChamferedBoxGeometry(0.018, 0.004, 0.006, 0.001, 1), mats.chromeHardware, 'Bag_Staple', [0, 0.098, 0.011]);
        bagsGrp.add(bag);
      }
    });
  }
  root.add(bagsGrp);

  explodableParts.push(
    { object: banner, restPos: banner.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0) },
    { object: rails, restPos: rails.position.clone(), explodeOffset: new THREE.Vector3(0, 0.04, 0.08) },
    { object: bagsGrp, restPos: bagsGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.22) },
  );

  return root;
}

/**
 * #108 — Behind-the-Counter Dispensary Stock Bottle & Fast-Mover Shelf Bay
 */
export function buildRxStockBottleRack(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_108_Rx_Stock_Bay';

  const W = 1.18;
  const H = 1.82;
  const D = 0.36;

  // 1. Clinical White-Enamel Slotted Apothecary Bay Frame grounded at y = 0
  const frame = new THREE.Group();
  frame.name = 'Dispensary_Bay_Frame';
  addPart(frame, createChamferedBoxGeometry(W, 0.082, D, 0.005, 2), mats.officeSlateSteel, 'Bay_KickBase', [0, 0.041, 0]);
  for (const sx of [-1, 1]) {
    addPart(frame, createChamferedBoxGeometry(0.036, H - 0.082, D - 0.02, 0.004, 2), mats.clinicalWhiteEnamel, `Bay_SidePanel_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.018), H * 0.5 + 0.041, 0]);
  }
  addPart(frame, createChamferedBoxGeometry(W - 0.04, H - 0.14, 0.016, 0.003, 1), mats.clinicalWhiteEnamel, 'Bay_BackPanel', [0, H * 0.5 + 0.02, -D * 0.5 + 0.012]);
  addPart(frame, createChamferedBoxGeometry(W + 0.01, 0.095, D + 0.01, 0.004, 2), mats.clinicalLightBlueTrim, 'Bay_TopFascia', [0, H - 0.048, 0]);
  addPart(frame, createBeveledDecalCardGeometry(W - 0.10, 0.076, 0.003, 0.001), mats.rxDispensaryBayHeaderMat, 'Bay_HeaderPlacard', [0, H - 0.048, D * 0.5 + 0.006]);
  root.add(frame);

  // 2. 5 Angled Gravity-Feed Apothecary Shelves w/ Front Retention Lip
  const shelfYs = [0.22, 0.54, 0.86, 1.18, 1.48];
  const shelves = new THREE.Group();
  shelves.name = 'Dispensary_Shelves_1..5';
  shelfYs.forEach((sy, i) => {
    const sh = new THREE.Group();
    sh.name = `Dispensary_Shelf_${i + 1}`;
    sh.position.set(0, sy, 0.01);
    sh.rotation.x = i === 0 ? 0 : 0.06;
    addPart(sh, createChamferedBoxGeometry(W - 0.064, 0.016, D - 0.04, 0.003, 1), mats.clinicalWhiteEnamel, 'Shelf_Deck', [0, 0, 0]);
    addPart(sh, createChamferedBoxGeometry(W - 0.064, 0.022, 0.008, 0.002, 1), mats.clinicalLightBlueTrim, 'Shelf_FrontLip', [0, 0.014, (D - 0.04) * 0.5 - 0.004]);
    shelves.add(sh);
  });
  root.add(shelves);

  // 3. Red Open-Front Fast-Mover Akro Bins on Shelf 2 (y = 0.54)
  const bins = new THREE.Group();
  bins.name = 'FastMover_Akro_Bins';
  for (let b = 0; b < 4; b++) {
    const bx = -0.39 + b * 0.26;
    const bin = new THREE.Group();
    bin.name = `FastMover_Bin_${b + 1}`;
    bin.position.set(bx, shelfYs[1] + 0.010, 0.02);
    addPart(bin, createChamferedBoxGeometry(0.22, 0.012, 0.28, 0.002, 1), mats.toolCrimsonRed, 'Bin_Base', [0, 0.006, 0]);
    addPart(bin, createChamferedBoxGeometry(0.22, 0.11, 0.012, 0.002, 1), mats.toolCrimsonRed, 'Bin_RearWall', [0, 0.055, -0.134]);
    for (const sx of [-1, 1]) {
      addPart(bin, createChamferedBoxGeometry(0.012, 0.11, 0.28, 0.002, 1), mats.toolCrimsonRed, `Bin_Side_${sx > 0 ? 'R' : 'L'}`, [sx * 0.104, 0.055, 0]);
    }
    addPart(bin, createChamferedBoxGeometry(0.22, 0.052, 0.012, 0.002, 1), mats.toolCrimsonRed, 'Bin_FrontScoop', [0, 0.026, 0.134]);
    addPart(bin, createBeveledDecalCardGeometry(0.14, 0.032, 0.002, 0.001), mats.rxFastMoverBinMat, 'Bin_LabelTag', [0, 0.028, 0.142]);
    bins.add(bin);
  }
  root.add(bins);

  // 4. Stocked Dispensary Bottles, Fast-Mover Vials & Liquid Pint Suspensions
  const stockGrp = new THREE.Group();
  stockGrp.name = 'Stock_Rx_Bottles_Cluster';
  if (options.showReferenceContext) {
    const capColors = [mats.clinicalLightBlueTrim, mats.whiteHdpe, mats.toolCrimsonRed, mats.pushButtonAmber];
    // Top 3 shelves (indices 2, 3, 4): 500ct & 100ct shouldered stock bottles in double rows
    const bottleGeos = new Map<number, { body: THREE.BufferGeometry; cap: THREE.BufferGeometry; label: THREE.BufferGeometry }>();
    [2, 3, 4].forEach((sIdx, tier) => {
      const sy = shelfYs[sIdx] + 0.010;
      const r = tier === 2 ? 0.032 : 0.026;
      const h = tier === 2 ? 0.135 : 0.105;
      let pair = bottleGeos.get(tier);
      if (!pair) {
        pair = {
          body: createShoulderedBottleGeometry(r, h, 0.0025, 16),
          cap: createLathedBeveledCylinder(r * 0.66, 0.022, 0.002, 16),
          label: finalizePbrGeometry(new THREE.CylinderGeometry(r + 0.0008, r + 0.0008, h * 0.48, 16, 1, true, -Math.PI * 0.65, Math.PI * 1.3)),
        };
        bottleGeos.set(tier, pair);
      }
      for (let col = 0; col < 10; col++) {
        const bx = -0.46 + col * 0.102;
        for (let row = 0; row < 2; row++) {
          const bz = 0.08 - row * 0.115;
          const b = new THREE.Group();
          b.name = `Stock_RxBottle_${tier}_${col}_${row}`;
          b.position.set(bx, sy, bz);
          addPart(b, pair.body, mats.whiteHdpe, 'Body', [0, 0, 0]);
          addPart(b, pair.cap, capColors[(col + tier) % capColors.length], 'Cap', [0, h * 0.90, 0]);
          addPart(b, pair.label, mats.rxLabelBottleMat, 'Label', [0, h * 0.38, 0]);
          stockGrp.add(b);
        }
      }
    });

    // Shelf 2 (Fast-Mover Bins): clusters of amber vials & blister cartons inside red bins
    for (let b = 0; b < 4; b++) {
      const bx = -0.39 + b * 0.26;
      for (let v = 0; v < 4; v++) {
        const vx = bx - 0.055 + (v % 2) * 0.065;
        const vz = 0.04 - Math.floor(v / 2) * 0.075;
        addPart(stockGrp, createLathedBeveledCylinder(0.018, 0.076, 0.002, 12), mats.amberVialGlass, `BinVial_${b}_${v}`, [vx, shelfYs[1] + 0.022, vz]);
        addPart(stockGrp, createLathedBeveledCylinder(0.020, 0.014, 0.001, 12), mats.whiteHdpe, `BinVialCap_${b}_${v}`, [vx, shelfYs[1] + 0.098, vz]);
      }
    }

    // Bottom shelf (index 0): 6 tall amber liquid pint bottles + 4 cold-storage Rx bulk cartons
    for (let p = 0; p < 6; p++) {
      const bottle = buildCodeineSyrupBottleProp(mats, `Dispensary_LiquidPint_${p + 1}`, 0.98);
      bottle.position.set(-0.46 + p * 0.092, shelfYs[0] + 0.008, 0.04);
      stockGrp.add(bottle);
    }
    for (let c = 0; c < 3; c++) {
      addPart(stockGrp, createChamferedBoxGeometry(0.14, 0.145, 0.20, 0.004, 2, 1.0, true), mats.rxColdCartonMat, `Dispensary_BulkCarton_${c + 1}`, [0.16 + c * 0.16, shelfYs[0] + 0.080, 0.02]);
    }
  }
  root.add(stockGrp);

  explodableParts.push(
    { object: shelves, restPos: shelves.position.clone(), explodeOffset: new THREE.Vector3(0, 0.04, 0.08) },
    { object: bins, restPos: bins.position.clone(), explodeOffset: new THREE.Vector3(0, 0.06, 0.14) },
    { object: stockGrp, restPos: stockGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0.08, 0.22) },
  );

  return root;
}

/**
 * #109 — Pharmacy Automated Sit-Down Blood Pressure & Health Monitor Kiosk
 */
export function buildBpMonitorKiosk(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit6_109_BP_Monitor_Kiosk';

  // 1. Integrated Non-Slip Steel Base Platform grounded cleanly at y = 0
  const deck = new THREE.Group();
  deck.name = 'Kiosk_Base_Deck';
  addPart(deck, createChamferedBoxGeometry(0.92, 0.030, 0.68, 0.008, 2), mats.officeSlateSteel, 'Platform_Plate', [0, 0.015, 0]);
  addPart(deck, createChamferedBoxGeometry(0.86, 0.008, 0.62, 0.003, 1), mats.rubberGasket, 'Platform_AntiSlipMat', [0, 0.032, 0]);
  addPart(deck, createChamferedBoxGeometry(0.925, 0.010, 0.028, 0.002, 1), mats.toolSafetyYellow, 'Platform_FrontSafetyStrip', [0, 0.024, 0.33]);
  root.add(deck);

  // 2. Contoured Patient Swivel Seat (front-left, facing diagnostic column & cuff tunnel!)
  const seat = new THREE.Group();
  seat.name = 'Patient_Seat_Assembly';
  const seatX = -0.24;
  const seatZ = 0.08;
  addPart(seat, createLathedBeveledCylinder(0.11, 0.016, 0.003, 20), mats.brushedAluminum, 'Seat_BaseFlange', [seatX, 0.034, seatZ]);
  addPart(seat, createLathedBeveledCylinder(0.032, 0.42, 0.002, 16), mats.chromeHardware, 'Seat_Column', [seatX, 0.048, seatZ]);
  addPart(seat, createChamferedBoxGeometry(0.36, 0.072, 0.34, 0.022, 3), mats.waitingBenchVinyl, 'Seat_PaddedCushion', [seatX, 0.495, seatZ]);
  addPart(seat, createChamferedBoxGeometry(0.048, 0.24, 0.28, 0.012, 2), mats.waitingBenchVinyl, 'Seat_LumbarBack', [seatX - 0.165, 0.635, seatZ], [0, 0, -0.10]);
  addPart(seat, createChamferedBoxGeometry(0.022, 0.16, 0.06, 0.004, 1), mats.officeSlateSteel, 'Seat_BackSpineBracket', [seatX - 0.175, 0.535, seatZ], [0, 0, -0.12]);
  root.add(seat);

  // 3. Sculpted Clinical Instrument Column & Diagnostic Display Head (rear-right, angled toward front-left camera & seat!)
  const column = new THREE.Group();
  column.name = 'BP_Monitor_Column';
  const colX = 0.24;
  const colZ = -0.11;
  addPart(column, createChamferedBoxGeometry(0.32, 0.90, 0.34, 0.022, 3), mats.clinicalWhiteEnamel, 'Kiosk_LowerPedestal', [colX, 0.48, colZ]);
  addPart(column, createChamferedBoxGeometry(0.33, 0.10, 0.35, 0.012, 2), mats.clinicalLightBlueTrim, 'Kiosk_AccentBelt', [colX, 0.72, colZ]);
  addPart(column, createChamferedBoxGeometry(0.24, 0.08, 0.018, 0.004, 1), mats.officeSlateSteel, 'Kiosk_SideServiceVent', [colX, 0.28, colZ + 0.172]);
  // Angled upper monitor hood facing forward (+Z / slight -X) so LCD readout & controls read cleanly from hero view
  const head = new THREE.Group();
  head.name = 'Diagnostic_Display_Head';
  head.position.set(colX - 0.02, 1.09, colZ + 0.02);
  head.rotation.set(0, -0.35, 0);
  addPart(head, createChamferedBoxGeometry(0.34, 0.32, 0.18, 0.016, 3), mats.clinicalWhiteEnamel, 'Monitor_Shell', [0, 0, 0]);
  addPart(head, createChamferedBoxGeometry(0.28, 0.20, 0.016, 0.006, 2), mats.darkAnodizedMetal, 'Monitor_Bezel', [0, 0.04, 0.088]);
  addPart(head, createBeveledDecalCardGeometry(0.255, 0.172, 0.003, 0.001), mats.rxBpScreenMat, 'Monitor_BpLcdScreen', [0, 0.04, 0.098]);
  const startMat = options.switchesActive ? mats.ledGreenActive : mats.pushButtonGreen;
  addPart(head, createLathedBeveledCylinder(0.024, 0.018, 0.003, 18), startMat, 'Button_StartMeasurement', [-0.055, -0.095, 0.092], [Math.PI * 0.5, 0, 0]);
  addPart(head, createLathedBeveledCylinder(0.018, 0.016, 0.003, 16), mats.pushButtonRed, 'Button_EmergencyStop', [0.025, -0.095, 0.092], [Math.PI * 0.5, 0, 0]);
  addPart(head, createChamferedBoxGeometry(0.068, 0.012, 0.014, 0.002, 1), mats.polymerBlack, 'Printer_Slot', [0.095, -0.095, 0.092]);
  addPart(head, createChamferedBoxGeometry(0.048, 0.048, 0.002, 0.0005, 1), mats.officePaperWhite, 'Printer_ReceiptSlip', [0.095, -0.122, 0.098], [0.28, 0, 0]);
  column.add(head);
  root.add(column);

  // 4. Sculpted Cylindrical Arm-Cuff Tunnel mounted openly on front-left of column facing the patient & camera!
  const cuff = new THREE.Group();
  cuff.name = 'Padded_Arm_Cuff_Tunnel';
  cuff.position.set(colX - 0.18, 0.78, colZ + 0.16);
  cuff.rotation.set(0.22, -0.58, 0.14);
  const tunnelOuter = createHollowLathedCylinder(0.095, 0.066, 0.24, 0.006, 26);
  tunnelOuter.rotateX(Math.PI * 0.5);
  addPart(cuff, tunnelOuter, mats.clinicalWhiteEnamel, 'Cuff_OuterBarrel', [0, 0, -0.10]);
  const innerBladder = createHollowLathedCylinder(0.068, 0.052, 0.21, 0.004, 24);
  innerBladder.rotateX(Math.PI * 0.5);
  addPart(cuff, innerBladder, mats.waitingBenchVinyl, 'Cuff_InnerFabricSleeve', [0, 0, -0.085]);
  addPart(cuff, createChamferedBoxGeometry(0.11, 0.028, 0.16, 0.008, 2), mats.waitingBenchVinyl, 'Cuff_ForearmRestTray', [0, -0.072, 0.16]);
  addPart(cuff, createChamferedBoxGeometry(0.11, 0.062, 0.085, 0.008, 2), mats.industrialSteelGray, 'Cuff_SwivelNeckMount', [0.11, -0.02, -0.06]);
  root.add(cuff);

  explodableParts.push(
    { object: seat, restPos: seat.position.clone(), explodeOffset: new THREE.Vector3(-0.18, 0.06, 0) },
    { object: column, restPos: column.position.clone(), explodeOffset: new THREE.Vector3(0.14, 0.08, 0) },
    { object: cuff, restPos: cuff.position.clone(), explodeOffset: new THREE.Vector3(-0.08, 0.12, 0.16) },
  );

  return root;
}
