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
  createBeverageBottleGeometry,
  createBeverageCanGeometry,
  createBullnoseCountertopGeometry,
  createChamferedBoxGeometry,
  createCurvedChairArmrestGeometry,
  createCurvedWireGeometry,
  createErgonomicBackFrameGeometry,
  createErgonomicChairBackrestGeometry,
  createErgonomicMouseGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createPhoneHandsetArchGeometry,
  createSculptedKeyboardGeometry,
  createSofaCushionGeometry,
  createSwivelCasterForkGeometry,
  createSwivelStarBaseGeometry,
  createTailoredBackCushionGeometry,
  createTubularHandleGeometry,
  createWaterfallSeatCushionGeometry,
  createZippedDepositPouchGeometry,
  finalizePbrGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import {
  buildConferenceMeetingTable,
  buildLShapedManagerDesk,
  buildOfficeGuestArmchair,
  buildRollingStoragePedestal,
  buildRollingWhiteboardEasel,
  buildStandingDeskConverter,
  buildWallCorkboardKeyrack,
  buildWalnutBookcaseShelf,
} from './buildKit9OfficeFurniture';
import {
  buildArmoredWallSafe,
  buildBankDepositBagStash,
  buildBillCounterStation,
  buildCashRegisterTillDrawer,
  buildCheckPrinterLedger,
  buildLockableFireproofChest,
  buildUnderCounterDropBox,
} from './buildKit9CashAndSafes';
import {
  buildBreakroomBistroTable,
  buildBreakroomMicrowaveCounter,
  buildCctvNvrDvrTower,
  buildEmployeeSteelLockers,
  buildFirstAidEyewashCabinet,
  buildFloorUpsBatteryRack,
  buildSnackBeverageVending,
  buildStainlessFullFridge,
  buildThermalReceiptLabelStation,
  buildTimeclockBiometricKiosk,
  buildWallServerNetworkRack,
  buildWaterCoolerDispenser,
  buildWifiRouterModemShelf,
} from './buildKit9ITAndBreakroom';
import {
  buildBackroomUtilityCart,
  buildDualTrashRecyclingBin,
  buildHeavyWireShelvingRack,
  buildMopBucketWetfloorCart,
  buildRollingWarehouseHandtruck,
} from './buildKit9BackroomStorage';

export function addCashBundle(
  parent: THREE.Object3D,
  mats: DetroitMaterials,
  name: string,
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
): void {
  const grp = new THREE.Group();
  grp.name = name;
  grp.position.set(...pos);
  grp.rotation.set(...rot);
  // 0.156m x 0.016m x 0.066m realistic $10,000 US bill stack with striated green-cream edges
  addPart(grp, createChamferedBoxGeometry(0.156, 0.016, 0.066, 0.0018, 1), mats.cashEdgeMat, `${name}_BillEdges`);
  addPart(
    grp,
    createBeveledDecalCardGeometry(0.152, 0.062, 0.0014, 0.001),
    mats.cashBundleMat,
    `${name}_TopNote`,
    [0, 0.0082, 0],
    [-Math.PI * 0.5, 0, 0],
  );
  addPart(
    grp,
    createChamferedBoxGeometry(0.036, 0.0178, 0.0675, 0.001, 1),
    mats.toolSafetyYellow,
    `${name}_CurrencyStrap`,
    [0, 0.0004, 0],
  );
  parent.add(grp);
}

/**
 * #64 Executive Modern Detroit Office Desk (1.56 x 0.76 x 0.76m)
 */
function buildExecutiveOfficeDesk(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_64_Executive_OfficeDesk';

  // 1. Left Matte-Slate Steel Architectural Sled Frame (grounded at y=0)
  const leftFrame = new THREE.Group();
  leftFrame.name = 'Desk_Steel_SledLeg_L';
  leftFrame.position.set(-0.71, 0, 0);
  // Rubber leveling glides
  for (const gz of [-0.30, 0.30]) {
    addPart(leftFrame, createLathedBeveledCylinder(0.018, 0.012, 0.002, 14), mats.rubberGasket, `Glide_L_${gz}`, [0, 0, gz]);
  }
  // Bottom sled bar + vertical front/rear posts + top mount bar
  addPart(leftFrame, createChamferedBoxGeometry(0.044, 0.036, 0.68, 0.005, 2), mats.officeSlateSteel, 'Sled_Runner_L', [0, 0.028, 0]);
  addPart(leftFrame, createChamferedBoxGeometry(0.044, 0.66, 0.044, 0.005, 2), mats.officeSlateSteel, 'Sled_PostFront_L', [0, 0.37, 0.318]);
  addPart(leftFrame, createChamferedBoxGeometry(0.044, 0.66, 0.044, 0.005, 2), mats.officeSlateSteel, 'Sled_PostRear_L', [0, 0.37, -0.318]);
  addPart(leftFrame, createChamferedBoxGeometry(0.048, 0.032, 0.68, 0.004, 2), mats.officeSlateSteel, 'Sled_TopRail_L', [0, 0.706, 0]);
  root.add(leftFrame);

  // 2. Back Perforated Modesty Privacy Panel + Under-Desk Steel Cable Tray
  addPart(root, createChamferedBoxGeometry(1.02, 0.36, 0.018, 0.003, 1), mats.officeSlateSteel, 'Modesty_Privacy_Panel', [-0.19, 0.50, -0.31]);
  addPart(root, createChamferedBoxGeometry(0.92, 0.048, 0.095, 0.004, 1), mats.darkAnodizedMetal, 'UnderDesk_CableTray', [-0.18, 0.66, -0.22]);

  // 3. Right Lockable 3-Drawer Steel Pedestal (x = +0.50, w=0.44, d=0.68, y=0..0.722)
  const ped = new THREE.Group();
  ped.name = 'Desk_Drawer_Pedestal_R';
  ped.position.set(0.50, 0, 0);
  for (const fx of [-0.18, 0.18]) {
    for (const fz of [-0.29, 0.29]) {
      addPart(ped, createLathedBeveledCylinder(0.016, 0.022, 0.002, 12), mats.rubberGasket, `Ped_Foot_${fx}_${fz}`, [fx, 0, fz]);
    }
  }
  // Open-front pedestal cabinet walls (bottom, top, back, left, right, divider rails)
  addPart(ped, createChamferedBoxGeometry(0.44, 0.026, 0.68, 0.004, 2), mats.officeSlateSteel, 'Ped_Bottom', [0, 0.035, 0]);
  addPart(ped, createChamferedBoxGeometry(0.44, 0.024, 0.68, 0.004, 2), mats.officeSlateSteel, 'Ped_Top', [0, 0.71, 0]);
  addPart(ped, createChamferedBoxGeometry(0.44, 0.69, 0.024, 0.004, 2), mats.officeSlateSteel, 'Ped_Back', [0, 0.372, -0.328]);
  addPart(ped, createChamferedBoxGeometry(0.024, 0.69, 0.68, 0.004, 2), mats.officeSlateSteel, 'Ped_SideL', [-0.208, 0.372, 0]);
  addPart(ped, createChamferedBoxGeometry(0.024, 0.69, 0.68, 0.004, 2), mats.officeSlateSteel, 'Ped_SideR', [0.208, 0.372, 0]);
  // Lower drawers (middle utility & deep bottom file) + top lock fascia rail
  addPart(ped, createChamferedBoxGeometry(0.39, 0.044, 0.022, 0.004, 2), mats.officeSlateSteel, 'Pedestal_Lock_Rail', [0, 0.688, 0.336]);
  const deskPullGeo = createTubularHandleGeometry(0.16, 0.020, 0.0045);
  for (const [dName, dy, dh] of [
    ['Drawer_Mid_Utility', 0.435, 0.145],
    ['Drawer_Bot_File', 0.195, 0.30],
  ] as const) {
    addPart(ped, createChamferedBoxGeometry(0.39, dh, 0.022, 0.004, 2), mats.officeSlateSteel, `${dName}_Front`, [0, dy, 0.336]);
    addPart(ped, deskPullGeo, mats.brushedAluminum, `${dName}_Pull`, [0, dy + dh * 0.25, 0.347]);
  }
  // Central brass cam lock flush on top rail of pedestal
  const pedLock = buildCamLockAssembly(mats, 'Pedestal_CamLock', 0.01, 0.015);
  pedLock.position.set(0.155, 0.688, 0.348);
  ped.add(pedLock);
  root.add(ped);

  // 4. Sliding Top Cash & Ledger Drawer (articulated along +Z!)
  const topDrawer = new THREE.Group();
  topDrawer.name = 'Drawer_Top_Cash_Slide';
  topDrawer.position.set(0.50, 0.60, 0.03);
  addPart(topDrawer, createChamferedBoxGeometry(0.39, 0.142, 0.022, 0.004, 2), mats.officeSlateSteel, 'TopDrawer_Front', [0, 0, 0.306]);
  addPart(topDrawer, deskPullGeo, mats.brushedAluminum, 'TopDrawer_Pull', [0, 0.035, 0.317]);
  // Drawer tray interior box (sits inside pedestal when closed)
  addPart(topDrawer, createChamferedBoxGeometry(0.36, 0.012, 0.54, 0.002, 1), mats.darkAnodizedMetal, 'TopDrawer_Floor', [0, -0.056, 0.028]);
  for (const sx of [-0.172, 0.172]) {
    addPart(topDrawer, createChamferedBoxGeometry(0.012, 0.095, 0.54, 0.002, 1), mats.darkAnodizedMetal, `TopDrawer_Rail_${sx}`, [sx, -0.01, 0.028]);
  }
  addPart(topDrawer, createChamferedBoxGeometry(0.36, 0.095, 0.012, 0.002, 1), mats.darkAnodizedMetal, 'TopDrawer_RearWall', [0, -0.01, -0.236]);
  // Molded drawer divider rail + cash stash + spare vault key + ledger clearly visible inside sliding drawer!
  addPart(topDrawer, createChamferedBoxGeometry(0.35, 0.022, 0.01, 0.002, 1), mats.polymerBlack, 'TopDrawer_Divider', [0, -0.04, 0.03]);
  addPart(topDrawer, createChamferedBoxGeometry(0.24, 0.014, 0.18, 0.003, 1), mats.officeFolderManila, 'Drawer_ReceiptEnvelope', [0.045, -0.044, -0.07], [0, 0.05, 0]);
  addCashBundle(topDrawer, mats, 'Drawer_CashBundle_1', [-0.078, -0.042, 0.145], [0, 0.04, 0]);
  addCashBundle(topDrawer, mats, 'Drawer_CashBundle_2', [-0.078, -0.025, 0.145], [0, -0.03, 0]);
  addCashBundle(topDrawer, mats, 'Drawer_CashBundle_3', [0.088, -0.042, 0.135], [0, 0.12, 0]);
  addPart(topDrawer, createHollowLathedCylinder(0.012, 0.009, 0.003, 0.0008, 14), mats.brassLock, 'Drawer_SpareKeyRing', [0.11, -0.048, 0.235]);
  addPart(topDrawer, createChamferedBoxGeometry(0.009, 0.003, 0.034, 0.001, 1), mats.brassLock, 'Drawer_SpareKeyBlade', [0.11, -0.048, 0.212]);
  root.add(topDrawer);

  hingedParts.push({
    group: topDrawer,
    axis: 'y',
    closedRad: 0,
    openRad: 0,
    closedPos: topDrawer.position.clone(),
    openSlideOffset: new THREE.Vector3(0, 0, 0.28),
  });
  explodableParts.push({
    object: topDrawer,
    restPos: topDrawer.position.clone(),
    explodeOffset: new THREE.Vector3(0, 0.02, 0.34),
  });

  // 5. Bullnose Rich Walnut Executive Desktop (1.56 x 0.038 x 0.76 at y=0.722..0.76)
  const top = new THREE.Group();
  top.name = 'Desk_Walnut_Top';
  top.position.set(0, 0.741, 0);
  addPart(top, createBullnoseCountertopGeometry(1.56, 0.038, 0.76, 0.016), mats.walnutWood, 'Walnut_Desktop_Slab');
  // Brushed aluminum cable grommet ring + recessed dual USB-A/Power puck flush on rear desktop
  addPart(top, createHollowLathedCylinder(0.036, 0.024, 0.008, 0.001, 24), mats.brushedAluminum, 'Desktop_Cable_Grommet', [-0.14, 0.018, -0.26]);
  addPart(top, createLathedBeveledCylinder(0.024, 0.005, 0.001, 20), mats.rubberGasket, 'Desktop_Grommet_Seal', [-0.14, 0.017, -0.26]);
  addPart(top, createChamferedBoxGeometry(0.014, 0.006, 0.005, 0.001, 1), mats.chromeHardware, 'Desktop_Grommet_USBC', [-0.14, 0.020, -0.26]);
  root.add(top);

  explodableParts.push({
    object: top,
    restPos: top.position.clone(),
    explodeOffset: new THREE.Vector3(0, 0.18, 0),
  });

  // 6. Optional Desktop Manager Context (Blotter, Articulated Lamp, Pen Cup, Ruled Ledger)
  if (options.showReferenceContext) {
    const ctx = new THREE.Group();
    ctx.name = 'Desktop_Manager_Context';
    ctx.position.set(0, 0.76, 0);
    // Top-grain charcoal leather desk blotter pad
    addPart(ctx, createChamferedBoxGeometry(0.68, 0.006, 0.36, 0.002, 1), mats.officeLeatherCharcoal, 'Desk_Leather_Blotter', [-0.16, 0.003, 0.14]);
    // Matte-black architect desk lamp with machined brass elbow & head knuckles on left
    const lampBasePos = new THREE.Vector3(-0.60, 0, -0.18);
    addPart(ctx, createLathedBeveledCylinder(0.076, 0.015, 0.003, 24), mats.darkAnodizedMetal, 'DeskLamp_Base', [lampBasePos.x, lampBasePos.y, lampBasePos.z]);
    addPart(ctx, createLathedBeveledCylinder(0.014, 0.012, 0.002, 16), mats.brassLock, 'DeskLamp_BaseCollar', [lampBasePos.x, 0.013, lampBasePos.z]);

    const lowerTilt = -0.22;
    const lowerLen = 0.30;
    const lowerOrigin = new THREE.Vector3(lampBasePos.x, 0.012, lampBasePos.z);
    const lowerPivot = new THREE.Group();
    lowerPivot.name = 'DeskLamp_LowerPivot';
    lowerPivot.position.copy(lowerOrigin);
    lowerPivot.rotation.x = lowerTilt;
    addPart(lowerPivot, createChamferedBoxGeometry(0.016, lowerLen, 0.016, 0.003, 1), mats.darkAnodizedMetal, 'DeskLamp_LowerArm', [0, lowerLen * 0.5, 0]);
    ctx.add(lowerPivot);

    // Exact world-space elbow knuckle & upper-arm head joint positions
    const elbowPos = new THREE.Vector3(
      lowerOrigin.x,
      lowerOrigin.y + lowerLen * Math.cos(lowerTilt),
      lowerOrigin.z + lowerLen * Math.sin(lowerTilt),
    );
    const elbowPinGeo = createLathedBeveledCylinder(0.012, 0.026, 0.002, 14);
    elbowPinGeo.translate(0, -0.013, 0);
    elbowPinGeo.rotateZ(Math.PI * 0.5);
    addPart(ctx, elbowPinGeo, mats.brassLock, 'DeskLamp_Elbow_Pin', [elbowPos.x, elbowPos.y, elbowPos.z]);

    const headJointPos = new THREE.Vector3(-0.505, 0.430, -0.125);
    const armVec = new THREE.Vector3().subVectors(headJointPos, elbowPos);
    const armLen = armVec.length();
    const armMid = new THREE.Vector3().addVectors(elbowPos, headJointPos).multiplyScalar(0.5);
    const armQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), armVec.clone().normalize());
    const armEuler = new THREE.Euler().setFromQuaternion(armQuat);

    addPart(
      ctx,
      createChamferedBoxGeometry(0.014, armLen, 0.014, 0.003, 1),
      mats.darkAnodizedMetal,
      'DeskLamp_UpperArm',
      [armMid.x, armMid.y, armMid.z],
      [armEuler.x, armEuler.y, armEuler.z],
    );

    const headPinGeo = createLathedBeveledCylinder(0.010, 0.022, 0.002, 14);
    headPinGeo.translate(0, -0.011, 0);
    headPinGeo.rotateZ(Math.PI * 0.5);
    addPart(ctx, headPinGeo, mats.brassLock, 'DeskLamp_Head_Joint', [headJointPos.x, headJointPos.y, headJointPos.z], [0, 0.35, 0]);

    const lampHeadGrp = new THREE.Group();
    lampHeadGrp.name = 'DeskLamp_Head_Pivot';
    lampHeadGrp.position.copy(headJointPos);
    lampHeadGrp.rotation.set(0.14, 0.35, -0.10);
    addPart(lampHeadGrp, createChamferedBoxGeometry(0.024, 0.020, 0.024, 0.003, 1), mats.darkAnodizedMetal, 'DeskLamp_Head_Clevis', [0, 0.004, 0]);
    addPart(lampHeadGrp, createChamferedBoxGeometry(0.24, 0.016, 0.044, 0.004, 2), mats.darkAnodizedMetal, 'DeskLamp_LightBar', [0.095, 0.008, 0]);
    addPart(
      lampHeadGrp,
      createChamferedBoxGeometry(0.21, 0.005, 0.028, 0.001, 1),
      options.switchesActive ? mats.ledAmberActive : mats.ledDimIdle,
      'DeskLamp_LED_Strip',
      [0.095, -0.001, 0],
      [0, 0, 0],
      false,
      false,
    );
    ctx.add(lampHeadGrp);
    // Brushed pen cup & ledger binder with crisp white page edge block on right
    addPart(ctx, createHollowLathedCylinder(0.036, 0.031, 0.095, 0.002, 24), mats.brushedAluminum, 'Desk_Pen_Cup', [0.32, 0, -0.18]);
    addPart(ctx, createLathedBeveledCylinder(0.004, 0.135, 0.001, 8), mats.polymerBlack, 'Pen_1', [0.315, 0.01, -0.18], [0.18, 0, 0.12]);
    addPart(ctx, createLathedBeveledCylinder(0.004, 0.132, 0.001, 8), mats.brassLock, 'Pen_2', [0.33, 0.01, -0.175], [-0.14, 0, -0.16]);
    addPart(ctx, createChamferedBoxGeometry(0.24, 0.030, 0.31, 0.004, 2), mats.officeLeatherCharcoal, 'Manager_Ledger_Cover', [0.46, 0.015, 0.06], [0, -0.14, 0]);
    addPart(ctx, createChamferedBoxGeometry(0.228, 0.022, 0.296, 0.002, 1), mats.officePaperWhite, 'Manager_Ledger_Pages', [0.463, 0.015, 0.06], [0, -0.14, 0]);
    addPart(ctx, createLathedBeveledCylinder(0.004, 0.145, 0.001, 10), mats.brassLock, 'Manager_Desk_Pen', [0.30, 0.004, 0.15], [Math.PI * 0.5, 0, 0.25]);
    root.add(ctx);
  }

  return root;
}

/**
 * #65 Dual-Monitor Back-Office PC Workstation & CCTV Terminal (1.12 x 0.52 x 0.44m)
 */
function buildOfficePcWorkstation(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_65_Office_PC_Workstation';

  // 1. Articulated Dual-Monitor VESA Stand & Left/Right Displays
  const monitorStand = new THREE.Group();
  monitorStand.name = 'Dual_Monitor_VESA_Rig';
  monitorStand.position.set(-0.14, 0.007, -0.12);
  addPart(monitorStand, createChamferedBoxGeometry(0.22, 0.014, 0.16, 0.004, 2), mats.darkAnodizedMetal, 'MonitorStand_Base');
  addPart(monitorStand, createLathedBeveledCylinder(0.026, 0.010, 0.002, 18), mats.darkAnodizedMetal, 'MonitorStand_BaseCollar', [0, 0.004, -0.03]);
  addPart(monitorStand, createLathedBeveledCylinder(0.018, 0.36, 0.002, 20), mats.brushedAluminum, 'MonitorStand_Pole', [0, 0.003, -0.03]);
  addPart(monitorStand, createChamferedBoxGeometry(0.56, 0.022, 0.024, 0.004, 2), mats.darkAnodizedMetal, 'MonitorStand_Crossbar', [0, 0.27, -0.01]);
  addPart(monitorStand, createChamferedBoxGeometry(0.026, 0.02, 0.056, 0.003, 1), mats.darkAnodizedMetal, 'MonitorStand_ArmLink_L', [-0.24, 0.275, 0.018], [0, 0.22, 0]);
  addPart(monitorStand, createChamferedBoxGeometry(0.026, 0.02, 0.056, 0.003, 1), mats.darkAnodizedMetal, 'MonitorStand_ArmLink_R', [0.24, 0.275, 0.018], [0, -0.22, 0]);
  root.add(monitorStand);

  // Left Monitor: 27" Live Quad-Cam CCTV Security Feed (0.52 x 0.325 = 16:10 matching 512x320)
  const monL = new THREE.Group();
  monL.name = 'Monitor_CCTV_QuadCam';
  monL.position.set(-0.40, 0.285, -0.075);
  monL.rotation.y = 0.22;
  addPart(monL, createChamferedBoxGeometry(0.54, 0.345, 0.02, 0.005, 2), mats.polymerBlack, 'MonitorL_Chassis');
  addPart(monL, createChamferedBoxGeometry(0.09, 0.09, 0.014, 0.003, 1), mats.darkAnodizedMetal, 'MonitorL_VesaHub', [0, 0, -0.015]);
  addPart(
    monL,
    createBeveledDecalCardGeometry(0.512, 0.32, 0.002, 0.001),
    options.switchesActive ? mats.officeCctvScreenMat : mats.consolePianoBlack,
    'MonitorL_Screen',
    [0, 0, 0.011],
  );
  addPart(
    monL,
    createLathedBeveledCylinder(0.003, 0.004, 0.0005, 10),
    options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle,
    'MonitorL_PowerLED',
    [0.23, -0.162, 0.011],
    [Math.PI * 0.5, 0, 0],
  );
  root.add(monL);

  // Right Monitor: 24" Manager POS & Safe Accounting Ledger (0.48 x 0.30 = 16:10)
  const monR = new THREE.Group();
  monR.name = 'Monitor_POS_Ledger';
  monR.position.set(0.11, 0.285, -0.075);
  monR.rotation.y = -0.22;
  addPart(monR, createChamferedBoxGeometry(0.50, 0.32, 0.02, 0.005, 2), mats.polymerBlack, 'MonitorR_Chassis');
  addPart(monR, createChamferedBoxGeometry(0.09, 0.09, 0.014, 0.003, 1), mats.darkAnodizedMetal, 'MonitorR_VesaHub', [0, 0, -0.015]);
  addPart(
    monR,
    createBeveledDecalCardGeometry(0.472, 0.295, 0.002, 0.001),
    options.switchesActive ? mats.officePosLedgerScreenMat : mats.consolePianoBlack,
    'MonitorR_Screen',
    [0, 0, 0.011],
  );
  addPart(
    monR,
    createLathedBeveledCylinder(0.003, 0.004, 0.0005, 10),
    options.switchesActive ? mats.ledBlueActive : mats.ledDimIdle,
    'MonitorR_PowerLED',
    [0.21, -0.15, 0.011],
    [Math.PI * 0.5, 0, 0],
  );
  root.add(monR);

  // 2. SFF Brushed-Aluminum Business Workstation Tower (x = +0.47, grounded at y=0)
  const tower = new THREE.Group();
  tower.name = 'Workstation_PC_Tower';
  tower.position.set(0.46, 0, -0.02);
  addPart(tower, createChamferedBoxGeometry(0.165, 0.35, 0.34, 0.007, 2), mats.officeSlateSteel, 'Tower_SteelChassis', [0, 0.178, 0]);
  addPart(tower, createChamferedBoxGeometry(0.156, 0.34, 0.018, 0.004, 2), mats.brushedAluminum, 'Tower_FrontBezel', [0, 0.178, 0.172]);
  // Intake slots + front USB-C/USB-A I/O cluster + subtle power ring & LED lightbar
  for (let i = 0; i < 6; i++) {
    addPart(tower, createChamferedBoxGeometry(0.095, 0.006, 0.008, 0.001, 1), mats.polymerBlack, `Tower_IntakeSlot_${i}`, [0, 0.055 + i * 0.022, 0.181]);
  }
  addPart(tower, createChamferedBoxGeometry(0.062, 0.016, 0.006, 0.001, 1), mats.darkAnodizedMetal, 'Tower_FrontIO_Plate', [-0.02, 0.255, 0.180]);
  for (let u = 0; u < 2; u++) {
    addPart(tower, createChamferedBoxGeometry(0.014, 0.006, 0.004, 0.0005, 1), mats.polymerBlack, `Tower_USB_${u}`, [-0.036 + u * 0.022, 0.255, 0.182]);
  }
  addPart(
    tower,
    createChamferedBoxGeometry(0.006, 0.088, 0.005, 0.001, 1),
    options.switchesActive ? mats.ledBlueActive : mats.ledDimIdle,
    'Tower_AccentLED',
    [-0.068, 0.278, 0.181],
  );
  addPart(
    tower,
    createLathedBeveledCylinder(0.009, 0.005, 0.001, 16),
    options.switchesActive ? mats.ledBlueActive : mats.ledDimIdle,
    'Tower_PowerBtn',
    [0.042, 0.305, 0.182],
    [Math.PI * 0.5, 0, 0],
  );
  // Rubber feet
  for (const fx of [-0.06, 0.06]) {
    for (const fz of [-0.13, 0.13]) {
      addPart(tower, createLathedBeveledCylinder(0.012, 0.008, 0.001, 12), mats.rubberGasket, `Tower_Foot_${fx}_${fz}`, [fx, 0, fz]);
    }
  }
  root.add(tower);

  // 3. Desk Mat + Sculpted Mechanical Keyboard + Ergonomic Mouse + Routed USB Lead
  const kbGrp = new THREE.Group();
  kbGrp.name = 'Keyboard_Mouse_Pad';
  kbGrp.position.set(-0.14, 0, 0.115);
  addPart(kbGrp, createChamferedBoxGeometry(0.68, 0.004, 0.25, 0.002, 1), mats.officeMeshCharcoal, 'Workstation_DeskMat', [0, 0.002, 0]);
  addPart(kbGrp, createSculptedKeyboardGeometry(0.36, 0.019, 0.13), mats.darkAnodizedMetal, 'Keyboard_Frame', [-0.07, 0.004, 0.01]);
  addPart(
    kbGrp,
    createCurvedWireGeometry(
      [
        [-0.07, 0.013, -0.052],
        [-0.07, 0.009, -0.105],
        [-0.03, 0.008, -0.175],
        [0.0, 0.014, -0.225],
      ],
      0.0024,
      14,
      6,
    ),
    mats.wireBlack,
    'Keyboard_UsbCord',
  );
  // Sculpted ergonomic wireless mouse with aluminum scroll wheel
  addPart(kbGrp, createErgonomicMouseGeometry(0.062, 0.035, 0.108), mats.polymerBlack, 'Wireless_Mouse', [0.21, 0.004, 0.015]);
  addPart(kbGrp, createLathedBeveledCylinder(0.004, 0.012, 0.001, 10), mats.brushedAluminum, 'Mouse_ScrollWheel', [0.21, 0.025, -0.016], [0, 0, Math.PI * 0.5]);
  root.add(kbGrp);

  // 4. VoIP Business Desk Phone (left front corner)
  const phone = new THREE.Group();
  phone.name = 'VoIP_Business_Phone';
  phone.position.set(-0.46, 0.031, 0.10);
  phone.rotation.y = 0.24;
  addPart(phone, createAngledWedgeHousingGeometry(0.165, 0.062, 0.18, 0.075, 0.006), mats.polymerBlack, 'Phone_Base');
  // Phone screen + tactile keypad matrix on lower slope
  addPart(
    phone,
    createBeveledDecalCardGeometry(0.075, 0.044, 0.002, 0.001),
    options.switchesActive ? mats.rxKioskScreenMat : mats.consolePianoBlack,
    'Phone_LCD',
    [0.028, 0.056, -0.02],
    [-0.58, 0, 0],
  );
  for (let pr = 0; pr < 4; pr++) {
    for (let pc = 0; pc < 3; pc++) {
      addPart(
        phone,
        createChamferedBoxGeometry(0.014, 0.006, 0.010, 0.001, 1),
        mats.brushedAluminum,
        `Phone_Key_${pr}_${pc}`,
        [0.008 + pc * 0.020, 0.028 - pr * 0.007, 0.022 + pr * 0.015],
        [0.42, 0, 0],
      );
    }
  }
  // Handset resting flush on angled left cradle slope + coiled handset cord into left base flank
  const handset = new THREE.Group();
  handset.name = 'Phone_Handset';
  handset.position.set(-0.048, 0.048, 0.014);
  handset.rotation.x = 0.52;
  addPart(handset, createPhoneHandsetArchGeometry(0.114, 0.022, 0.011), mats.officeSlateSteel, 'Phone_HandsetGrip', [0, 0.006, 0]);
  const earCupPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.022, 0),
    new THREE.Vector2(0.023, 0.004),
    new THREE.Vector2(0.016, 0.014),
    new THREE.Vector2(0.012, 0.018),
    new THREE.Vector2(0, 0.018),
  ];
  const earCupGeo = finalizePbrGeometry(new THREE.LatheGeometry(earCupPts, 18), 4.0);
  for (const hz of [-0.056, 0.056]) {
    addPart(handset, earCupGeo, mats.officeSlateSteel, `Phone_EarCup_${hz}`, [0, -0.003, hz]);
  }
  phone.add(handset);
  addPart(
    phone,
    createCurvedWireGeometry(
      [
        [-0.048, 0.018, 0.062],
        [-0.072, -0.008, 0.078],
        [-0.095, -0.012, 0.055],
        [-0.088, -0.002, 0.025],
        [-0.076, 0.012, 0.010],
      ],
      0.0036,
      18,
      7,
    ),
    mats.wireBlack,
    'Phone_HandsetCord',
  );
  root.add(phone);

  explodableParts.push(
    { object: monL, restPos: monL.position.clone(), explodeOffset: new THREE.Vector3(-0.08, 0.08, 0) },
    { object: monR, restPos: monR.position.clone(), explodeOffset: new THREE.Vector3(0.04, 0.08, 0) },
    { object: tower, restPos: tower.position.clone(), explodeOffset: new THREE.Vector3(0.14, 0, 0) },
    { object: kbGrp, restPos: kbGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.1) },
  );

  return root;
}

/**
 * #66 Ergonomic Mesh Executive Swivel Chair (0.66 x 1.12 x 0.66m)
 */
function buildErgonomicMeshChair(
  mats: DetroitMaterials,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_66_Ergonomic_MeshChair';

  // 1. 5 Dual-Wheel Hooded Casters seated flush at y=0
  const castersGrp = new THREE.Group();
  castersGrp.name = 'Chair_Caster_Wheels';
  const rWheel = 0.026;
  const casterRadius = 0.285;
  const chairForkGeo = createSwivelCasterForkGeometry(0.042, 0.030, rWheel, 0.046);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    // Match createSwivelStarBaseGeometry (-PI/2 X rotation maps +Y_2d -> -Z_3d)
    const cx = Math.cos(a) * casterRadius;
    const cz = -Math.sin(a) * casterRadius;
    const caster = new THREE.Group();
    caster.position.set(cx, 0, cz);
    caster.rotation.y = a + 0.35;
    // Dual wheels centered along local X around rWheel height so bottom sits at y=0
    for (const wx of [-0.014, 0.014]) {
      const wheelGeo = createLathedBeveledCylinder(rWheel, 0.012, 0.002, 20);
      wheelGeo.translate(0, -0.006, 0);
      wheelGeo.rotateZ(Math.PI * 0.5);
      addPart(caster, wheelGeo, mats.polymerBlack, `Caster_Wheel_${i}_${wx}`, [wx, rWheel, 0]);
    }
    // Contoured caster fork yoke & chrome stem up into star base socket
    addPart(caster, chairForkGeo, mats.officeSlateSteel, `Caster_Hood_${i}`, [0, rWheel, 0]);
    addPart(caster, createLathedBeveledCylinder(0.006, 0.028, 0.001, 12), mats.chromeHardware, `Caster_Stem_${i}`, [0, rWheel + 0.018, 0]);
    castersGrp.add(caster);
  }
  root.add(castersGrp);

  // 2. Cast Brushed-Aluminum 5-Star Spider Base + Pneumatic Chrome Piston
  addPart(root, createSwivelStarBaseGeometry(0.305, 0.044), mats.brushedAluminum, 'Chair_5Star_Base', [0, 0.048, 0]);
  addPart(root, createLathedBeveledCylinder(0.026, 0.16, 0.003, 24), mats.polymerBlack, 'GasLift_Cylinder_Outer', [0, 0.088, 0]);
  addPart(root, createLathedBeveledCylinder(0.015, 0.19, 0.002, 22), mats.chromeHardware, 'GasLift_Piston_Chrome', [0, 0.21, 0]);

  // 3. Rotating Upper Chair Pivot (`hasHingeDoor`: swivels ~55° smoothly!)
  const swivel = new THREE.Group();
  swivel.name = 'Chair_Swivel_Pivot';
  swivel.position.set(0, 0.39, 0);

  // Under-seat synchro-tilt tension housing + paddle levers
  addPart(swivel, createChamferedBoxGeometry(0.18, 0.052, 0.22, 0.008, 2), mats.darkAnodizedMetal, 'Tilt_Mechanism_Box', [0, 0.02, 0]);
  addPart(swivel, createChamferedBoxGeometry(0.14, 0.008, 0.03, 0.002, 1), mats.polymerBlack, 'Height_Paddle_R', [0.14, 0.022, 0.02], [0, -0.2, 0]);
  addPart(swivel, createLathedBeveledCylinder(0.022, 0.036, 0.003, 16), mats.polymerBlack, 'Tilt_Tension_Knob', [0, -0.016, 0.05]);

  // Contoured Waterfall Molded Seat Pan + Cushioned Mesh Pad
  addPart(swivel, createChamferedBoxGeometry(0.45, 0.022, 0.41, 0.01, 2), mats.polymerBlack, 'Seat_Polymer_Shell', [0, 0.048, 0.014]);
  addPart(swivel, createWaterfallSeatCushionGeometry(0.49, 0.066, 0.46), mats.officeMeshCharcoal, 'Seat_Mesh_Cushion', [0, 0.082, 0.024]);

  // Sculpted Aluminum Rear Spine Bracket sweeping back & up to lumbar
  addPart(swivel, createChamferedBoxGeometry(0.078, 0.034, 0.25, 0.008, 2), mats.brushedAluminum, 'Spine_Lower_Arm', [0, 0.03, -0.11]);
  addPart(swivel, createChamferedBoxGeometry(0.074, 0.34, 0.032, 0.008, 2), mats.brushedAluminum, 'Spine_Vertical_Yoke', [0, 0.19, -0.245], [-0.14, 0, 0]);

  // Ergonomic S-Curved Mesh Backrest + Contoured Structural Outer Perimeter Rim + Lumbar Cradle
  const backrest = new THREE.Group();
  backrest.name = 'Ergonomic_Mesh_Backrest';
  backrest.position.set(0, 0.125, -0.225);
  backrest.rotation.x = -0.10;
  addPart(backrest, createErgonomicChairBackrestGeometry(0.47, 0.54, 0.014), mats.officeMeshCharcoal, 'Backrest_BreathableMesh');
  addPart(backrest, createErgonomicBackFrameGeometry(0.47, 0.54, 0.0145), mats.darkAnodizedMetal, 'Backrest_PerimeterFrame');
  addPart(backrest, createChamferedBoxGeometry(0.28, 0.034, 0.014, 0.006, 2), mats.brushedAluminum, 'Lumbar_Rear_SpineClamp', [0, 0.155, 0.006]);
  addPart(backrest, createChamferedBoxGeometry(0.20, 0.056, 0.014, 0.007, 2), mats.officeLeatherCharcoal, 'Lumbar_Support_Pad', [0, 0.155, 0.017]);
  swivel.add(backrest);

  // Adjustable Breathable Headrest (twin wishbone posts anchored cleanly behind top frame crest)
  const headrest = new THREE.Group();
  headrest.name = 'Chair_Adjustable_Headrest';
  headrest.position.set(0, 0.70, -0.285);
  for (const hx of [-0.052, 0.052]) {
    addPart(headrest, createChamferedBoxGeometry(0.018, 0.09, 0.012, 0.004, 1), mats.brushedAluminum, `Headrest_Post_${hx}`, [hx, -0.048, -0.018], [-0.12, 0, 0]);
  }
  addPart(headrest, createChamferedBoxGeometry(0.14, 0.022, 0.014, 0.004, 1), mats.darkAnodizedMetal, 'Headrest_CrossBrace', [0, -0.008, -0.014]);
  addPart(headrest, createChamferedBoxGeometry(0.26, 0.115, 0.044, 0.016, 3), mats.officeMeshCharcoal, 'Headrest_Pillow', [0, 0.025, 0.026], [0.16, 0, 0]);
  swivel.add(headrest);

  // Twin 4D Armrests (L-shaped aluminum stems + height trigger + padded waterfall armrest caps)
  for (const sx of [-1, 1]) {
    const side = sx > 0 ? 'R' : 'L';
    addPart(swivel, createChamferedBoxGeometry(0.088, 0.024, 0.044, 0.005, 2), mats.brushedAluminum, `Arm_UnderBracket_${side}`, [sx * 0.24, 0.048, 0.01]);
    addPart(swivel, createChamferedBoxGeometry(0.026, 0.185, 0.042, 0.005, 2), mats.darkAnodizedMetal, `Arm_VerticalPost_${side}`, [sx * 0.282, 0.145, 0.01]);
    addPart(swivel, createChamferedBoxGeometry(0.016, 0.012, 0.048, 0.002, 1), mats.brushedAluminum, `Arm_HeightTrigger_${side}`, [sx * 0.298, 0.231, 0.03]);
    addPart(swivel, createCurvedChairArmrestGeometry(0.245, 0.074, 0.024), mats.officeLeatherCharcoal, `Armrest_Pad_${side}`, [sx * 0.285, 0.246, 0.035]);
  }

  root.add(swivel);

  hingedParts.push({
    group: swivel,
    axis: 'y',
    closedRad: 0,
    openRad: 0.95,
    closedPos: swivel.position.clone(),
  });
  explodableParts.push(
    { object: swivel, restPos: swivel.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0) },
    { object: castersGrp, restPos: castersGrp.position.clone(), explodeOffset: new THREE.Vector3(0, -0.06, 0) },
  );

  return root;
}

/**
 * #67 4-Drawer Wide Lateral Steel File Cabinet (0.92 x 1.34 x 0.48m)
 */
function buildLateralFileCabinet(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_67_Lateral_FileCabinet';

  // Grounded carcass (w=0.92, h=1.28, d=0.46)
  addPart(root, createChamferedBoxGeometry(0.92, 0.055, 0.45, 0.004, 1), mats.darkAnodizedMetal, 'Cabinet_Plinth', [0, 0.0275, 0]);
  addPart(root, createChamferedBoxGeometry(0.92, 1.22, 0.024, 0.004, 2), mats.officeSlateSteel, 'Cabinet_BackWall', [0, 0.665, -0.218]);
  for (const sx of [-0.448, 0.448]) {
    addPart(root, createChamferedBoxGeometry(0.024, 1.22, 0.46, 0.004, 2), mats.officeSlateSteel, `Cabinet_Side_${sx > 0 ? 'R' : 'L'}`, [sx, 0.665, 0]);
  }
  addPart(root, createChamferedBoxGeometry(0.92, 0.024, 0.46, 0.004, 2), mats.officeSlateSteel, 'Cabinet_SubTop', [0, 1.265, 0]);
  // Modern walnut top cap (y = 1.277..1.307)
  addPart(root, createBullnoseCountertopGeometry(0.932, 0.03, 0.474, 0.012), mats.walnutWood, 'Cabinet_Walnut_Top', [0, 1.292, 0]);

  // Top header lock fascia rail closing the gap above the top lateral drawer
  addPart(root, createChamferedBoxGeometry(0.876, 0.042, 0.024, 0.003, 1), mats.officeSlateSteel, 'Cabinet_TopLockRail', [0, 1.235, 0.218]);

  // Brass cam lock top-right
  const lock = buildCamLockAssembly(mats, 'Cabinet_CamLock', 0.01, 0.016);
  lock.position.set(0.415, 1.235, 0.230);
  root.add(lock);

  // Lower 3 static lateral drawers (with interior side slide channels anchoring each drawer front to cabinet sides)
  const latPullGeo = createTubularHandleGeometry(0.46, 0.020, 0.005);
  for (let i = 0; i < 3; i++) {
    const dy = 0.20 + i * 0.292;
    const dName = `Lateral_Drawer_${i + 2}`;
    addPart(root, createChamferedBoxGeometry(0.862, 0.28, 0.024, 0.004, 2), mats.officeSlateSteel, `${dName}_Front`, [0, dy, 0.222]);
    for (const sx of [-1, 1]) {
      addPart(root, createChamferedBoxGeometry(0.024, 0.024, 0.43, 0.002, 1), mats.darkAnodizedMetal, `${dName}_SlideRail_${sx > 0 ? 'R' : 'L'}`, [sx * 0.432, dy, 0.012]);
    }
    addPart(root, latPullGeo, mats.brushedAluminum, `${dName}_Pull`, [0, dy + 0.095, 0.234]);
    addPart(root, createChamferedBoxGeometry(0.096, 0.052, 0.006, 0.001, 1), mats.chromeHardware, `${dName}_LabelFrame`, [0, dy + 0.015, 0.235]);
    addPart(root, createBeveledDecalCardGeometry(0.086, 0.043, 0.002, 0.001), mats.officeFileLabelMat, `${dName}_IndexCard`, [0, dy + 0.015, 0.238]);
  }

  // Sliding Top Lateral File Drawer (`hasHingeDoor` via openSlideOffset along +Z)
  const topDrawer = new THREE.Group();
  topDrawer.name = 'Drawer_Top_Files_Slide';
  topDrawer.position.set(0, 1.076, 0.02);
  addPart(topDrawer, createChamferedBoxGeometry(0.862, 0.28, 0.024, 0.004, 2), mats.officeSlateSteel, 'TopDrawer_Front', [0, 0, 0.202]);
  addPart(topDrawer, latPullGeo, mats.brushedAluminum, 'TopDrawer_Pull', [0, 0.095, 0.214]);
  addPart(topDrawer, createChamferedBoxGeometry(0.096, 0.052, 0.006, 0.001, 1), mats.chromeHardware, 'TopDrawer_LabelFrame', [0, 0.015, 0.215]);
  addPart(topDrawer, createBeveledDecalCardGeometry(0.086, 0.043, 0.002, 0.001), mats.officeFileLabelMat, 'TopDrawer_IndexCard', [0, 0.015, 0.218]);

  // Steel drawer tub & hanging file folders inside
  addPart(topDrawer, createChamferedBoxGeometry(0.83, 0.014, 0.39, 0.002, 1), mats.darkAnodizedMetal, 'TopDrawer_TubBottom', [0, -0.115, 0.0]);
  for (const sx of [-0.408, 0.408]) {
    addPart(topDrawer, createChamferedBoxGeometry(0.012, 0.18, 0.39, 0.002, 1), mats.darkAnodizedMetal, `TopDrawer_Rail_${sx}`, [sx, -0.02, 0.0]);
  }
  addPart(topDrawer, createChamferedBoxGeometry(0.83, 0.18, 0.012, 0.002, 1), mats.darkAnodizedMetal, 'TopDrawer_RearWall', [0, -0.02, -0.19]);

  // Chrome hanging-folder suspension rails inside drawer tub
  for (const rx of [-0.39, -0.03, 0.03, 0.39]) {
    addPart(topDrawer, createChamferedBoxGeometry(0.005, 0.008, 0.392, 0.001, 1), mats.chromeHardware, `TopDrawer_HangRod_${rx}`, [rx, 0.068, 0]);
  }
  // 14 Hanging Folders across width + protruding white document sheets + hidden $10K cash stash
  for (let f = 0; f < 14; f++) {
    const fz = -0.15 + f * 0.023;
    const fMat = f % 3 === 0 ? mats.officeFolderTeal : mats.officeFolderManila;
    addPart(topDrawer, createChamferedBoxGeometry(0.36, 0.21, 0.006, 0.001, 1), fMat, `File_Left_${f}`, [-0.21, -0.002, fz]);
    addPart(topDrawer, createChamferedBoxGeometry(0.06, 0.022, 0.006, 0.001, 1), mats.officePaperWhite, `FileTab_Left_${f}`, [-0.32 + (f % 3) * 0.1, 0.108, fz]);
    addPart(topDrawer, createChamferedBoxGeometry(0.36, 0.21, 0.006, 0.001, 1), fMat, `File_Right_${f}`, [0.21, -0.002, fz]);
    if (f % 4 === 1) {
      addPart(topDrawer, createChamferedBoxGeometry(0.21, 0.03, 0.003, 0.0005, 1), mats.officePaperWhite, `File_DocPeek_${f}`, [-0.18, 0.10, fz + 0.004]);
    }
  }
  addCashBundle(topDrawer, mats, 'Cabinet_Stash_Cash', [0.21, 0.03, 0.11], [0, 0.08, 0]);
  root.add(topDrawer);

  hingedParts.push({
    group: topDrawer,
    axis: 'y',
    closedRad: 0,
    openRad: 0,
    closedPos: topDrawer.position.clone(),
    openSlideOffset: new THREE.Vector3(0, 0, 0.27),
  });
  explodableParts.push({
    object: topDrawer,
    restPos: topDrawer.position.clone(),
    explodeOffset: new THREE.Vector3(0, 0, 0.34),
  });

  if (options.showReferenceContext) {
    const topCtx = new THREE.Group();
    topCtx.name = 'Cabinet_Archive_Binders';
    topCtx.position.set(0, 1.307, 0);
    addPart(topCtx, createChamferedBoxGeometry(0.32, 0.24, 0.28, 0.006, 2), mats.cardboardCarton, 'Archive_BankerBox', [-0.24, 0.12, 0]);
    addPart(topCtx, createChamferedBoxGeometry(0.33, 0.042, 0.29, 0.004, 1), mats.officePaperWhite, 'Archive_BankerBox_Lid', [-0.24, 0.23, 0]);
    addPart(topCtx, createChamferedBoxGeometry(0.28, 0.004, 0.048, 0.001, 1), mats.tapeTan, 'Archive_Box_Tape', [-0.24, 0.252, 0]);
    addPart(topCtx, createBeveledDecalCardGeometry(0.14, 0.07, 0.002, 0.001), mats.officeFileLabelMat, 'Archive_Box_Label', [-0.24, 0.12, 0.142]);
    // Upright ring binders with index spine labels on right
    for (let b = 0; b < 3; b++) {
      const bx = 0.16 + b * 0.064;
      addPart(
        topCtx,
        createChamferedBoxGeometry(0.056, 0.29, 0.24, 0.004, 1),
        b === 1 ? mats.officeFolderTeal : mats.officeSlateSteel,
        `Ring_Binder_${b + 1}`,
        [bx, 0.145, -0.02],
      );
      addPart(
        topCtx,
        createBeveledDecalCardGeometry(0.038, 0.072, 0.002, 0.001),
        mats.officeFileLabelMat,
        `Binder_SpineLabel_${b + 1}`,
        [bx, 0.18, 0.101],
      );
    }
    root.add(topCtx);
  }

  return root;
}

/**
 * #68 Slim 4-Drawer Vertical Steel File Cabinet (0.44 x 1.32 x 0.58m)
 */
function buildVerticalFileCabinet(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_68_Vertical_FileCabinet';

  addPart(root, createChamferedBoxGeometry(0.44, 0.048, 0.56, 0.004, 1), mats.darkAnodizedMetal, 'VCab_Plinth', [0, 0.024, 0]);
  addPart(root, createChamferedBoxGeometry(0.44, 1.24, 0.022, 0.004, 2), mats.officeSlateSteel, 'VCab_Back', [0, 0.668, -0.269]);
  for (const sx of [-0.209, 0.209]) {
    addPart(root, createChamferedBoxGeometry(0.022, 1.24, 0.56, 0.004, 2), mats.officeSlateSteel, `VCab_Side_${sx > 0 ? 'R' : 'L'}`, [sx, 0.668, 0]);
  }
  addPart(root, createChamferedBoxGeometry(0.44, 0.026, 0.56, 0.004, 2), mats.officeSlateSteel, 'VCab_Top', [0, 1.275, 0]);
  // Top header lock fascia rail closing the gap above the top drawer front
  addPart(root, createChamferedBoxGeometry(0.396, 0.052, 0.022, 0.003, 1), mats.officeSlateSteel, 'VCab_TopLockRail', [0, 1.242, 0.272]);

  const lock = buildCamLockAssembly(mats, 'VCab_CamLock', 0.009, 0.014);
  lock.position.set(0.155, 1.242, 0.284);
  root.add(lock);

  const vPullGeo = createTubularHandleGeometry(0.20, 0.020, 0.0045);
  for (let i = 0; i < 3; i++) {
    const dy = 0.205 + i * 0.292;
    const dName = `Vertical_Drawer_${i + 2}`;
    addPart(root, createChamferedBoxGeometry(0.39, 0.278, 0.022, 0.004, 2), mats.officeSlateSteel, `${dName}_Front`, [0, dy, 0.272]);
    for (const sx of [-1, 1]) {
      addPart(root, createChamferedBoxGeometry(0.018, 0.022, 0.52, 0.002, 1), mats.darkAnodizedMetal, `${dName}_SlideRail_${sx > 0 ? 'R' : 'L'}`, [sx * 0.195, dy, 0.012]);
    }
    addPart(root, vPullGeo, mats.brushedAluminum, `${dName}_Pull`, [0, dy + 0.09, 0.283]);
    addPart(root, createChamferedBoxGeometry(0.09, 0.048, 0.006, 0.001, 1), mats.chromeHardware, `${dName}_LabelFrame`, [0, dy + 0.015, 0.285]);
    addPart(root, createBeveledDecalCardGeometry(0.08, 0.04, 0.002, 0.001), mats.officeFileLabelMat, `${dName}_IndexCard`, [0, dy + 0.015, 0.288]);
  }

  // Sliding top vertical drawer + stationary side slide channels
  for (const sx of [-1, 1]) {
    addPart(root, createChamferedBoxGeometry(0.028, 0.024, 0.52, 0.002, 1), mats.darkAnodizedMetal, `TopDrawer_SlideRail_${sx > 0 ? 'R' : 'L'}`, [sx * 0.190, 1.052, 0.012]);
  }
  const topDrawer = new THREE.Group();
  topDrawer.name = 'Drawer_Top_Vertical_Slide';
  topDrawer.position.set(0, 1.076, 0.02);
  addPart(topDrawer, createChamferedBoxGeometry(0.39, 0.276, 0.022, 0.004, 2), mats.officeSlateSteel, 'TopDrawer_Front', [0, 0, 0.252]);
  addPart(topDrawer, vPullGeo, mats.brushedAluminum, 'TopDrawer_Pull', [0, 0.09, 0.263]);
  addPart(topDrawer, createChamferedBoxGeometry(0.09, 0.048, 0.006, 0.001, 1), mats.chromeHardware, 'TopDrawer_LabelFrame', [0, 0.015, 0.265]);
  addPart(topDrawer, createBeveledDecalCardGeometry(0.08, 0.04, 0.002, 0.001), mats.officeFileLabelMat, 'TopDrawer_IndexCard', [0, 0.015, 0.268]);

  addPart(topDrawer, createChamferedBoxGeometry(0.36, 0.014, 0.48, 0.002, 1), mats.darkAnodizedMetal, 'TopDrawer_TubBottom', [0, -0.115, 0.0]);
  for (const sx of [-0.174, 0.174]) {
    addPart(topDrawer, createChamferedBoxGeometry(0.01, 0.17, 0.48, 0.002, 1), mats.darkAnodizedMetal, `TopDrawer_Rail_${sx}`, [sx, -0.024, 0]);
  }
  for (const sx of [-0.162, 0.162]) {
    addPart(topDrawer, createChamferedBoxGeometry(0.005, 0.008, 0.46, 0.001, 1), mats.chromeHardware, `TopDrawer_HangRod_${sx}`, [sx, 0.074, 0]);
  }
  for (let f = 0; f < 16; f++) {
    const fz = -0.20 + f * 0.026;
    const fMat = f % 2 === 0 ? mats.officeFolderManila : mats.officeFolderTeal;
    addPart(topDrawer, createChamferedBoxGeometry(0.33, 0.185, 0.006, 0.001, 1), fMat, `VFile_Folder_${f}`, [0, -0.014, fz]);
    addPart(topDrawer, createChamferedBoxGeometry(0.06, 0.018, 0.005, 0.001, 1), mats.officePaperWhite, `VFile_Tab_${f}`, [-0.1 + (f % 3) * 0.1, 0.084, fz]);
  }
  root.add(topDrawer);

  hingedParts.push({
    group: topDrawer,
    axis: 'y',
    closedRad: 0,
    openRad: 0,
    closedPos: topDrawer.position.clone(),
    openSlideOffset: new THREE.Vector3(0, 0, 0.28),
  });
  explodableParts.push({
    object: topDrawer,
    restPos: topDrawer.position.clone(),
    explodeOffset: new THREE.Vector3(0, 0, 0.34),
  });

  if (options.showReferenceContext) {
    const tray = new THREE.Group();
    tray.name = 'Top_Document_Inbox_Tray';
    tray.position.set(0, 1.288, 0);
    addPart(tray, createChamferedBoxGeometry(0.26, 0.012, 0.34, 0.003, 1), mats.darkAnodizedMetal, 'Inbox_BaseTray', [0, 0.006, 0]);
    for (const sx of [-0.125, 0.125]) {
      addPart(tray, createChamferedBoxGeometry(0.01, 0.09, 0.34, 0.002, 1), mats.darkAnodizedMetal, `Inbox_Side_${sx}`, [sx, 0.045, 0]);
    }
    addPart(tray, createChamferedBoxGeometry(0.22, 0.024, 0.29, 0.002, 1), mats.officePaperWhite, 'Inbox_InvoiceStack', [0, 0.024, 0.01]);
    root.add(tray);
  }

  return root;
}

/**
 * #69 Commercial Back-Office Cash-Drop Depository Safe (0.56 x 0.96 x 0.52m)
 */
function buildCashDropDepositorySafe(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_69_CashDrop_Safe';

  // Anchor base plate + 4 hex floor bolts
  addPart(root, createChamferedBoxGeometry(0.56, 0.036, 0.52, 0.005, 2), mats.darkAnodizedMetal, 'Safe_AnchorBase', [0, 0.018, 0]);
  for (const bx of [-0.24, 0.24]) {
    for (const bz of [-0.22, 0.22]) {
      const bolt = buildHexBolt(mats, `AnchorBolt_${bx}_${bz}`, 0.009, 0.008);
      bolt.position.set(bx, 0.038, bz);
      root.add(bolt);
    }
  }

  // Hollow Safe Vault Body Walls + Stepped Anti-Pry Jamb Frame (lower main vault y = 0.036..0.696)
  const vault = new THREE.Group();
  vault.name = 'Safe_Vault_Cavity';
  addPart(vault, createChamferedBoxGeometry(0.54, 0.04, 0.48, 0.005, 2), mats.officeSlateSteel, 'Vault_Floor', [0, 0.056, 0]);
  addPart(vault, createChamferedBoxGeometry(0.45, 0.006, 0.40, 0.002, 1), mats.velvetCharcoal, 'Vault_Floor_Carpet', [0, 0.078, 0.01]);
  addPart(vault, createChamferedBoxGeometry(0.54, 0.04, 0.48, 0.005, 2), mats.officeSlateSteel, 'Vault_Ceiling', [0, 0.676, 0]);
  addPart(vault, createChamferedBoxGeometry(0.54, 0.66, 0.042, 0.005, 2), mats.officeSlateSteel, 'Vault_BackWall', [0, 0.366, -0.219]);
  for (const sx of [-0.248, 0.248]) {
    addPart(vault, createChamferedBoxGeometry(0.044, 0.66, 0.48, 0.005, 2), mats.officeSlateSteel, `Vault_Side_${sx > 0 ? 'R' : 'L'}`, [sx, 0.366, 0]);
  }
  // Stepped steel jamb frame around opening so door sits inside an armored recess
  addPart(vault, createChamferedBoxGeometry(0.46, 0.018, 0.028, 0.002, 1), mats.darkAnodizedMetal, 'Vault_Jamb_Top', [0, 0.648, 0.222]);
  addPart(vault, createChamferedBoxGeometry(0.46, 0.018, 0.028, 0.002, 1), mats.darkAnodizedMetal, 'Vault_Jamb_Bot', [0, 0.084, 0.222]);
  addPart(vault, createChamferedBoxGeometry(0.018, 0.56, 0.028, 0.002, 1), mats.darkAnodizedMetal, 'Vault_Jamb_R', [0.218, 0.366, 0.222]);
  // Interior steel divider shelf with charcoal felt carpet pad
  addPart(vault, createChamferedBoxGeometry(0.45, 0.016, 0.38, 0.003, 1), mats.industrialSteelGray, 'Vault_MidShelf', [0, 0.35, -0.01]);
  addPart(vault, createChamferedBoxGeometry(0.44, 0.005, 0.37, 0.001, 1), mats.velvetCharcoal, 'Vault_Shelf_Carpet', [0, 0.360, -0.01]);

  if (options.showReferenceContext) {
    // Stocked cash bundles & bank deposit pouches visible when safe door opens!
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        addCashBundle(vault, mats, `Safe_CashStack_Bot_${row}_${col}`, [-0.095 + col * 0.185, 0.090 + row * 0.019, 0.04], [0, (col - 0.5) * 0.08, 0]);
      }
    }
    for (let row = 0; row < 2; row++) {
      addCashBundle(vault, mats, `Safe_CashStack_Top_${row}`, [-0.08, 0.372 + row * 0.019, 0.02], [0, 0.06, 0]);
    }
    // Sculpted canvas bank deposit pouch seated flush on the felt pad
    addPart(vault, createZippedDepositPouchGeometry(0.16, 0.048, 0.22, 19), mats.tacticalCordura, 'Bank_Deposit_Bag', [0.11, 0.362, 0.0], [0, -0.18, 0]);
    addPart(vault, createChamferedBoxGeometry(0.14, 0.008, 0.012, 0.002, 1), mats.brassLock, 'DepositBag_Zipper', [0.11, 0.414, 0.0], [0, -0.18, 0]);
  }
  root.add(vault);

  // Upper Armored Envelope Drop Chute Head (y = 0.696..0.96)
  const chute = new THREE.Group();
  chute.name = 'Safe_DropChute_Head';
  chute.position.set(0, 0.825, -0.02);
  addPart(chute, createAngledWedgeHousingGeometry(0.54, 0.26, 0.48, 0.36, 0.01), mats.officeSlateSteel, 'Chute_Armored_Hood');
  // Front pull hopper slot + sawtooth anti-fish deflector lip
  addPart(chute, createChamferedBoxGeometry(0.42, 0.095, 0.032, 0.005, 2), mats.darkAnodizedMetal, 'CashDrop_Hopper_Lip', [0, -0.01, 0.22], [-0.36, 0, 0]);
  const dropHandle = createTubularHandleGeometry(0.24, 0.032, 0.008);
  addPart(chute, dropHandle, mats.chromeHardware, 'CashDrop_Hopper_Handle', [0, -0.008, 0.234], [-0.36, 0, 0]);
  addPart(chute, createChamferedBoxGeometry(0.32, 0.016, 0.01, 0.002, 1), mats.brushedAluminum, 'CashDrop_SlotPlate', [0, 0.035, 0.205], [-0.36, 0, 0]);
  root.add(chute);

  // Heavy Hinged Armored Safe Door (`Safe_Door_Hinge`, left pivot at x=-0.225, z=+0.24)
  const doorHinge = new THREE.Group();
  doorHinge.name = 'Safe_Door_Hinge';
  doorHinge.position.set(-0.225, 0.366, 0.24);

  // Heavy Hinge Barrels along pivot edge
  for (const hy of [-0.21, 0.21]) {
    addPart(doorHinge, createLathedBeveledCylinder(0.016, 0.075, 0.002, 18), mats.chromeHardware, `Safe_HingeBarrel_${hy}`, [0, hy - 0.037, 0.01]);
  }
  // Thick steel door slab offset +0.225 in X from left hinge + protective inner boltwork housing cover
  addPart(doorHinge, createChamferedBoxGeometry(0.45, 0.60, 0.044, 0.006, 2), mats.officeSlateSteel, 'Safe_Door_Slab', [0.225, 0, 0.008]);
  addPart(doorHinge, createChamferedBoxGeometry(0.37, 0.51, 0.016, 0.003, 1), mats.darkAnodizedMetal, 'Safe_Door_InnerCover', [0.22, 0, -0.018]);
  // UL TL-15 serial plate & mechanical key override cylinder
  addPart(doorHinge, createBeveledDecalCardGeometry(0.095, 0.048, 0.002, 0.001), mats.officeSafePlateMat, 'Safe_UL_RatingPlate', [0.09, 0.225, 0.031]);
  const keyOvr = buildCamLockAssembly(mats, 'Safe_KeyOverride', 0.011, 0.014);
  keyOvr.position.set(0.355, 0.12, 0.028);
  doorHinge.add(keyOvr);

  // Exterior backlit keypad bezel + LCD + numeric buttons + chrome spoked vault handle
  addPart(doorHinge, createChamferedBoxGeometry(0.12, 0.165, 0.018, 0.004, 2), mats.darkAnodizedMetal, 'Safe_Keypad_Bezel', [0.225, 0.12, 0.036]);
  addPart(
    doorHinge,
    createBeveledDecalCardGeometry(0.088, 0.034, 0.002, 0.001),
    options.switchesActive ? mats.narcoticsSafeLcdMat : mats.consolePianoBlack,
    'Safe_Keypad_LCD',
    [0.225, 0.168, 0.046],
  );
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      addPart(
        doorHinge,
        createChamferedBoxGeometry(0.02, 0.016, 0.008, 0.002, 1),
        mats.brushedAluminum,
        `Safe_Key_${r}_${c}`,
        [0.197 + c * 0.028, 0.125 - r * 0.024, 0.046],
      );
    }
  }
  addPart(
    doorHinge,
    createLathedBeveledCylinder(0.005, 0.005, 0.001, 10),
    options.switchesActive ? mats.ledGreenActive : mats.ledRedActive,
    'Safe_StatusLED',
    [0.27, 0.19, 0.046],
    [Math.PI * 0.5, 0, 0],
  );
  // 3-spoke chrome vault wheel handle with machined knob caps inside centered spin pivot
  const wheelPivot = new THREE.Group();
  wheelPivot.name = 'Safe_Wheel_Pivot';
  wheelPivot.position.set(0.225, -0.06, 0.03);
  addPart(wheelPivot, createLathedBeveledCylinder(0.028, 0.04, 0.003, 20), mats.chromeHardware, 'Safe_Wheel_Hub', [0, 0, 0], [Math.PI * 0.5, 0, 0]);
  for (let s = 0; s < 3; s++) {
    const sa = (s / 3) * Math.PI * 2;
    const spGeo = createLathedBeveledCylinder(0.007, 0.085, 0.002, 14);
    spGeo.rotateZ(-sa);
    addPart(wheelPivot, spGeo, mats.chromeHardware, `Safe_Spoke_${s}`, [0, 0, 0.032]);
    addPart(
      wheelPivot,
      createLathedBeveledCylinder(0.011, 0.016, 0.002, 12),
      mats.knurledChrome,
      `Safe_SpokeCap_${s}`,
      [Math.sin(sa) * 0.082, Math.cos(sa) * 0.082, 0.032],
      [0, 0, -sa],
    );
  }
  doorHinge.add(wheelPivot);

  // 5 Interior solid chrome locking deadbolts (3 right side + 1 top + 1 bottom) grouped for retraction
  const boltsGrp = new THREE.Group();
  boltsGrp.name = 'Safe_Deadbolts_Group';
  for (const by of [-0.18, 0, 0.18]) {
    const boltGeo = createLathedBeveledCylinder(0.014, 0.036, 0.002, 16);
    boltGeo.rotateZ(Math.PI * 0.5);
    addPart(boltsGrp, boltGeo, mats.chromeHardware, `Safe_Deadbolt_${by}`, [0.436, by, -0.014]);
  }
  doorHinge.add(boltsGrp);
  for (const vy of [-0.278, 0.278]) {
    addPart(doorHinge, createLathedBeveledCylinder(0.013, 0.03, 0.002, 16), mats.chromeHardware, `Safe_VertBolt_${vy}`, [0.225, vy, -0.014]);
  }
  root.add(doorHinge);

  hingedParts.push({
    group: doorHinge,
    axis: 'y',
    closedRad: 0,
    openRad: -1.85,
    closedPos: doorHinge.position.clone(),
  });
  explodableParts.push(
    { object: doorHinge, restPos: doorHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.22) },
    { object: chute, restPos: chute.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, 0) },
  );

  return root;
}

/**
 * #70 Modern Detroit Office Credenza + Glass Beverage Mini-Fridge + Coffee Bar (1.44 x 0.86 x 0.46m)
 */
function buildOfficeCredenzaMiniFridge(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_70_Credenza_MiniFridge';

  // Architectural steel frame legs (y=0..0.09)
  for (const lx of [-0.67, 0.67]) {
    for (const lz of [-0.19, 0.19]) {
      addPart(root, createChamferedBoxGeometry(0.036, 0.09, 0.036, 0.004, 1), mats.darkAnodizedMetal, `Credenza_Leg_${lx}_${lz}`, [lx, 0.045, lz]);
    }
  }
  // Lower plinth deck & carcass enclosing left cabinet + center open shelving (left width 0.96, right bay 0.44 for mini-fridge)
  addPart(root, createChamferedBoxGeometry(1.42, 0.026, 0.44, 0.004, 2), mats.officeSlateSteel, 'Credenza_BottomDeck', [0, 0.10, 0]);
  addPart(root, createChamferedBoxGeometry(1.42, 0.72, 0.022, 0.004, 2), mats.officeSlateSteel, 'Credenza_BackPanel', [0, 0.46, -0.209]);
  addPart(root, createChamferedBoxGeometry(0.024, 0.72, 0.44, 0.004, 2), mats.officeSlateSteel, 'Credenza_LeftSide', [-0.698, 0.46, 0]);
  addPart(root, createChamferedBoxGeometry(0.024, 0.72, 0.44, 0.004, 2), mats.officeSlateSteel, 'Credenza_RightSide', [0.698, 0.46, 0]);
  addPart(root, createChamferedBoxGeometry(0.022, 0.72, 0.43, 0.004, 2), mats.officeSlateSteel, 'Credenza_Divider_L', [-0.21, 0.46, 0]);
  addPart(root, createChamferedBoxGeometry(0.022, 0.72, 0.43, 0.004, 2), mats.officeSlateSteel, 'Credenza_Divider_R', [0.23, 0.46, 0]);
  // Interior shelves in left & center bays
  addPart(root, createChamferedBoxGeometry(0.46, 0.02, 0.39, 0.003, 1), mats.walnutWood, 'Credenza_LeftShelf', [-0.455, 0.45, -0.01]);
  addPart(root, createChamferedBoxGeometry(0.42, 0.02, 0.40, 0.003, 1), mats.walnutWood, 'Credenza_CenterShelf', [0.01, 0.46, 0]);
  // Center open cubby binders with spine labels & wrapped printer paper reams
  for (let b = 0; b < 3; b++) {
    const bx = -0.11 + b * 0.065;
    addPart(root, createChamferedBoxGeometry(0.056, 0.28, 0.25, 0.004, 1), b === 1 ? mats.officeFolderTeal : mats.officeSlateSteel, `Cubby_Binder_${b}`, [bx, 0.61, 0.02]);
    addPart(root, createBeveledDecalCardGeometry(0.038, 0.072, 0.002, 0.001), mats.officeFileLabelMat, `Cubby_BinderLabel_${b}`, [bx, 0.65, 0.146]);
  }
  addPart(root, createChamferedBoxGeometry(0.22, 0.055, 0.30, 0.003, 1), mats.officePaperReamMat, 'Paper_Ream_1', [0.02, 0.140, 0.01]);
  addPart(root, createChamferedBoxGeometry(0.22, 0.055, 0.30, 0.003, 1), mats.officePaperReamMat, 'Paper_Ream_2', [0.02, 0.195, 0.01]);
  // Cash bundle & ledger inside left cabinet bay
  addCashBundle(root, mats, 'Credenza_Secret_Cash', [-0.45, 0.47, 0.02], [0, 0.12, 0]);

  // Bullnose Walnut Credenza Top (y=0.824..0.86)
  addPart(root, createBullnoseCountertopGeometry(1.44, 0.036, 0.46, 0.014), mats.walnutWood, 'Credenza_Walnut_Top', [0, 0.842, 0]);

  // Hinged Double Walnut Cabinet Doors on Left Bay (w/ concealed hinge knuckles bridging carcass reveal)
  const credDoorPullGeo = createTubularHandleGeometry(0.15, 0.022, 0.0048);
  const leftDoor = new THREE.Group();
  leftDoor.name = 'Credenza_LeftDoor_Hinge';
  leftDoor.position.set(-0.684, 0.465, 0.224);
  addPart(leftDoor, createChamferedBoxGeometry(0.225, 0.68, 0.022, 0.004, 2), mats.walnutWood, 'LeftDoor_Panel', [0.1125, 0, 0]);
  for (const hy of [-0.24, 0.24]) {
    addPart(leftDoor, createChamferedBoxGeometry(0.028, 0.036, 0.022, 0.002, 1), mats.chromeHardware, `LeftDoor_Hinge_${hy}`, [0.002, hy, -0.010]);
  }
  addPart(leftDoor, credDoorPullGeo, mats.brushedAluminum, 'LeftDoor_Pull', [0.205, 0.04, 0.011], [0, 0, Math.PI * 0.5]);
  root.add(leftDoor);

  const rightDoor = new THREE.Group();
  rightDoor.name = 'Credenza_RightDoor_Hinge';
  rightDoor.position.set(-0.224, 0.465, 0.224);
  addPart(rightDoor, createChamferedBoxGeometry(0.225, 0.68, 0.022, 0.004, 2), mats.walnutWood, 'RightDoor_Panel', [-0.1125, 0, 0]);
  for (const hy of [-0.24, 0.24]) {
    addPart(rightDoor, createChamferedBoxGeometry(0.028, 0.036, 0.022, 0.002, 1), mats.chromeHardware, `RightDoor_Hinge_${hy}`, [-0.002, hy, -0.010]);
  }
  addPart(rightDoor, credDoorPullGeo, mats.brushedAluminum, 'RightDoor_Pull', [-0.205, 0.04, 0.011], [0, 0, Math.PI * 0.5]);
  root.add(rightDoor);

  hingedParts.push(
    { group: leftDoor, axis: 'y', closedRad: 0, openRad: -1.65, closedPos: leftDoor.position.clone() },
    { group: rightDoor, axis: 'y', closedRad: 0, openRad: 1.65, closedPos: rightDoor.position.clone() },
  );

  // Integrated Glass-Door Matte-Black Beverage Mini-Fridge in Right Bay (x = +0.46)
  const fridge = new THREE.Group();
  fridge.name = 'MiniFridge_Unit';
  fridge.position.set(0.46, 0.46, 0.0);
  // Open-front insulated fridge cavity walls (back, top, bottom, left, right)
  addPart(fridge, createChamferedBoxGeometry(0.41, 0.66, 0.032, 0.004, 1), mats.polymerBlack, 'MiniFridge_BackWall', [0, 0, -0.18]);
  addPart(fridge, createChamferedBoxGeometry(0.41, 0.028, 0.38, 0.004, 1), mats.polymerBlack, 'MiniFridge_TopWall', [0, 0.316, -0.006]);
  addPart(fridge, createChamferedBoxGeometry(0.41, 0.032, 0.38, 0.004, 1), mats.polymerBlack, 'MiniFridge_BottomWall', [0, -0.314, -0.006]);
  for (const fx of [-0.19, 0.19]) {
    addPart(fridge, createChamferedBoxGeometry(0.028, 0.65, 0.38, 0.004, 1), mats.polymerBlack, `MiniFridge_SideWall_${fx > 0 ? 'R' : 'L'}`, [fx, 0, -0.006]);
  }
  for (const lx of [-0.16, 0.16]) {
    for (const lz of [-0.14, 0.14]) {
      addPart(fridge, createLathedBeveledCylinder(0.016, 0.022, 0.002, 12), mats.rubberGasket, `MiniFridge_Foot_${lx}_${lz}`, [lx, -0.348, lz]);
    }
  }
  // Crisp reflective cool-white interior cavity liner so chilled beverages read brightly through the glass door
  addPart(fridge, createChamferedBoxGeometry(0.35, 0.59, 0.012, 0.002, 1), mats.clinicalWhiteEnamel, 'MiniFridge_BackLiner', [0, 0, -0.156]);
  // Chrome shelf wire & sculpted chilled drink cans + lathed craft glass bottles inside
  addPart(fridge, createChamferedBoxGeometry(0.35, 0.008, 0.28, 0.002, 1), mats.chromeHardware, 'MiniFridge_WireShelf', [0, -0.04, 0.02]);
  const canMats = [mats.beverageColaRed, mats.brushedAluminum, mats.beverageEnergyCyan];
  for (let c = 0; c < 3; c++) {
    const cx = -0.095 + c * 0.095;
    addPart(fridge, createBeverageCanGeometry(0.031, 0.116), canMats[c], `Chilled_Can_${c}`, [cx, -0.036, 0.05]);
    addPart(fridge, createBeverageBottleGeometry(0.029, 0.192), mats.amberVialGlass, `Chilled_Bottle_${c}`, [cx, -0.298, 0.05]);
    addPart(fridge, createLathedBeveledCylinder(0.012, 0.008, 0.001, 12), mats.brassLock, `Bottle_Cap_${c}`, [cx, -0.106, 0.05]);
  }
  addPart(
    fridge,
    createChamferedBoxGeometry(0.32, 0.014, 0.014, 0.002, 1),
    options.switchesActive ? mats.ledBlueActive : mats.ledDimIdle,
    'MiniFridge_InteriorLED',
    [0, 0.295, 0.06],
    [0, 0, 0],
    false,
    false,
  );
  // Glass door frame & chrome bar handle
  addPart(fridge, createHollowBeveledFrameGeometry(0.40, 0.65, 0.024, 0.038, 0.004), mats.darkAnodizedMetal, 'MiniFridge_DoorFrame', [0, 0, 0.195]);
  addPart(fridge, createBeveledGlassPanelGeometry(0.33, 0.58, 0.007), mats.temperedGlass, 'MiniFridge_DoorGlass', [0, 0, 0.196], [0, 0, 0], false, false);
  const fridgeHandle = createTubularHandleGeometry(0.38, 0.036, 0.008);
  fridgeHandle.rotateZ(Math.PI * 0.5);
  addPart(fridge, fridgeHandle, mats.chromeHardware, 'MiniFridge_Handle', [-0.155, 0, 0.205]);
  root.add(fridge);

  // Optional Tabletop Pod Coffee Machine & Handled Mugs (`showReferenceContext`)
  if (options.showReferenceContext) {
    const coffee = new THREE.Group();
    coffee.name = 'Coffee_Maker_Unit';
    coffee.position.set(-0.46, 0.86, -0.02);
    addPart(coffee, createChamferedBoxGeometry(0.18, 0.024, 0.26, 0.006, 2), mats.polymerBlack, 'Coffee_Base', [0, 0.012, 0]);
    addPart(coffee, createChamferedBoxGeometry(0.14, 0.005, 0.11, 0.001, 1), mats.chromeHardware, 'Coffee_DripGrate', [0, 0.025, 0.06]);
    addPart(coffee, createChamferedBoxGeometry(0.16, 0.24, 0.13, 0.008, 2), mats.officeSlateSteel, 'Coffee_Tower', [0, 0.14, -0.06]);
    addPart(coffee, createChamferedBoxGeometry(0.15, 0.065, 0.18, 0.008, 2), mats.brushedAluminum, 'Coffee_BrewHead', [0, 0.23, 0.04]);
    addPart(coffee, createLathedBeveledCylinder(0.006, 0.024, 0.001, 12), mats.chromeHardware, 'Coffee_Spout', [0, 0.188, 0.06]);
    addPart(
      coffee,
      createLathedBeveledCylinder(0.005, 0.004, 0.001, 10),
      options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle,
      'Coffee_PowerLED',
      [0.045, 0.235, 0.129],
      [Math.PI * 0.5, 0, 0],
    );
    addPart(coffee, createHollowLathedCylinder(0.034, 0.029, 0.088, 0.003, 18), mats.clinicalWhiteEnamel, 'Coffee_Mug_1', [0, 0.026, 0.06]);
    addPart(coffee, createLathedBeveledCylinder(0.028, 0.004, 0.001, 14), mats.coffeeLiquidDark, 'Coffee_Liquid_1', [0, 0.095, 0.06]);
    const mugH1 = createTubularHandleGeometry(0.044, 0.02, 0.0048);
    mugH1.rotateZ(Math.PI * 0.5);
    mugH1.rotateY(Math.PI * 0.5);
    addPart(coffee, mugH1, mats.clinicalWhiteEnamel, 'Coffee_Mug1_Handle', [0.029, 0.070, 0.06]);
    addPart(coffee, createHollowLathedCylinder(0.034, 0.029, 0.088, 0.003, 18), mats.officeSlateSteel, 'Coffee_Mug_2', [0.18, 0, 0.06]);
    addPart(coffee, createLathedBeveledCylinder(0.028, 0.004, 0.001, 14), mats.coffeeLiquidDark, 'Coffee_Liquid_2', [0.18, 0.070, 0.06]);
    const mugH2 = createTubularHandleGeometry(0.044, 0.02, 0.0048);
    mugH2.rotateZ(Math.PI * 0.5);
    mugH2.rotateY(Math.PI * 0.5);
    addPart(coffee, mugH2, mats.officeSlateSteel, 'Coffee_Mug2_Handle', [0.209, 0.044, 0.06]);
    root.add(coffee);
  }

  explodableParts.push(
    { object: fridge, restPos: fridge.position.clone(), explodeOffset: new THREE.Vector3(0.08, 0, 0.18) },
    { object: leftDoor, restPos: leftDoor.position.clone(), explodeOffset: new THREE.Vector3(-0.08, 0, 0.16) },
  );

  return root;
}

/**
 * #71 Commercial Office Multifunction Copier/Scanner + Companion Cross-Cut Shredder (1.10 x 1.34 x 0.58m)
 */
function buildOfficeCopierStation(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_71_Office_Copier_Station';

  const copier = new THREE.Group();
  copier.name = 'Copier_Main_Unit';
  copier.position.set(-0.20, 0, 0);

  // Rolling dual-wheel swivel casters + cabinet base with dual paper cassettes
  const copierForkGeo = createSwivelCasterForkGeometry(0.020, 0.020, 0.015, 0.024);
  for (const cx of [-0.25, 0.25]) {
    for (const cz of [-0.22, 0.22]) {
      const cw = createLathedBeveledCylinder(0.015, 0.020, 0.002, 14);
      cw.translate(0, -0.010, 0);
      cw.rotateZ(Math.PI * 0.5);
      addPart(copier, cw, mats.polymerBlack, `Copier_Caster_${cx}_${cz}`, [cx, 0.015, cz]);
      addPart(copier, copierForkGeo, mats.darkAnodizedMetal, `Copier_CasterFork_${cx}_${cz}`, [cx, 0.015, cz]);
      addPart(copier, createLathedBeveledCylinder(0.007, 0.012, 0.001, 10), mats.chromeHardware, `Copier_CasterStem_${cx}_${cz}`, [cx, 0.030, cz]);
    }
  }
  addPart(copier, createChamferedBoxGeometry(0.60, 0.68, 0.54, 0.008, 2), mats.officeSlateSteel, 'Copier_LowerBody', [0, 0.375, 0]);
  // Two front paper cassettes + tubular tray pulls
  const cassettePullGeo = createTubularHandleGeometry(0.14, 0.018, 0.0045);
  for (let i = 0; i < 2; i++) {
    const cy = 0.20 + i * 0.18;
    addPart(copier, createChamferedBoxGeometry(0.52, 0.155, 0.022, 0.004, 2), mats.clinicalWhiteEnamel, `Paper_Cassette_${i + 1}`, [0, cy, 0.272]);
    addPart(copier, cassettePullGeo, mats.darkAnodizedMetal, `Cassette_Grip_${i + 1}`, [0, cy + 0.035, 0.281]);
  }
  // Open print output bridge pocket + left finisher bypass output tray
  addPart(copier, createChamferedBoxGeometry(0.56, 0.16, 0.18, 0.005, 1), mats.darkAnodizedMetal, 'Output_RearSupport', [0, 0.78, -0.17]);
  addPart(copier, createChamferedBoxGeometry(0.12, 0.16, 0.34, 0.005, 1), mats.darkAnodizedMetal, 'Output_RightColumn', [0.22, 0.78, 0.08]);
  addPart(copier, createChamferedBoxGeometry(0.42, 0.014, 0.36, 0.003, 1), mats.officeSlateSteel, 'Output_Catch_Tray', [-0.06, 0.715, 0.08], [0, 0, 0.04]);
  addPart(copier, createChamferedBoxGeometry(0.24, 0.016, 0.31, 0.002, 1), mats.officePaperWhite, 'Printed_Invoice_Stack', [-0.06, 0.73, 0.09], [0, 0, 0.04]);
  addPart(copier, createChamferedBoxGeometry(0.19, 0.012, 0.34, 0.003, 1), mats.brushedAluminum, 'Copier_Bypass_Tray', [-0.355, 0.722, 0.04], [0, 0, -0.24]);
  // Upper scanner bridge & flat glass platen + ruler trim & document lying flat on platen!
  addPart(copier, createChamferedBoxGeometry(0.60, 0.12, 0.54, 0.006, 2), mats.clinicalWhiteEnamel, 'Scanner_Bed_Module', [0, 0.92, 0]);
  addPart(copier, createChamferedBoxGeometry(0.48, 0.006, 0.38, 0.002, 1), mats.darkAnodizedMetal, 'Scanner_Platen_Bezel', [-0.02, 0.980, 0.02]);
  addPart(copier, createBeveledGlassPanelGeometry(0.44, 0.34, 0.005), mats.temperedGlass, 'Scanner_Glass_Platen', [-0.02, 0.983, 0.02], [-Math.PI * 0.5, 0, 0], false, false);
  addPart(copier, createChamferedBoxGeometry(0.20, 0.002, 0.27, 0.001, 1), mats.officePaperWhite, 'Scanner_Original_Sheet', [-0.04, 0.986, 0.02], [0, 0.08, 0]);

  // Hinged Automatic Document Feeder (ADF) Scanner Lid (tilts up around rear -Z edge)
  const adfLid = new THREE.Group();
  adfLid.name = 'Copier_ADF_Lid_Hinge';
  adfLid.position.set(0, 0.988, -0.25);
  addPart(adfLid, createChamferedBoxGeometry(0.58, 0.042, 0.50, 0.006, 2), mats.clinicalWhiteEnamel, 'ADF_Flatbed_Cover', [0, 0.022, 0.25]);
  addPart(adfLid, createChamferedBoxGeometry(0.42, 0.095, 0.28, 0.01, 2), mats.officeSlateSteel, 'ADF_Feeder_Top', [-0.04, 0.088, 0.24]);
  addPart(adfLid, createChamferedBoxGeometry(0.24, 0.012, 0.18, 0.003, 1), mats.brushedAluminum, 'ADF_Paper_InputTray', [0.22, 0.062, 0.24], [0, 0, -0.24]);
  addPart(adfLid, createChamferedBoxGeometry(0.21, 0.008, 0.16, 0.001, 1), mats.officePaperWhite, 'ADF_Feed_Sheets', [0.23, 0.068, 0.24], [0, 0, -0.24]);
  copier.add(adfLid);

  // Tilted Front-Right Operator Touchscreen Console
  const touchPanel = new THREE.Group();
  touchPanel.name = 'Copier_Control_Console';
  touchPanel.position.set(0.14, 0.96, 0.295);
  touchPanel.rotation.x = -0.62;
  addPart(touchPanel, createChamferedBoxGeometry(0.26, 0.155, 0.026, 0.005, 2), mats.polymerBlack, 'TouchConsole_Frame');
  addPart(
    touchPanel,
    createBeveledDecalCardGeometry(0.18, 0.112, 0.002, 0.001),
    options.switchesActive ? mats.officeCopierTouchMat : mats.consolePianoBlack,
    'TouchConsole_Screen',
    [-0.025, 0, 0.014],
  );
  addPart(
    touchPanel,
    createLathedBeveledCylinder(0.014, 0.008, 0.002, 16),
    options.switchesActive ? mats.pushButtonGreen : mats.ledDimIdle,
    'Copier_Start_Button',
    [0.095, -0.025, 0.014],
    [Math.PI * 0.5, 0, 0],
  );
  addPart(touchPanel, createLathedBeveledCylinder(0.011, 0.008, 0.002, 16), mats.pushButtonRed, 'Copier_Stop_Button', [0.095, 0.028, 0.014], [Math.PI * 0.5, 0, 0]);
  copier.add(touchPanel);
  root.add(copier);

  hingedParts.push({
    group: adfLid,
    axis: 'x',
    closedRad: 0,
    openRad: -0.68,
    closedPos: adfLid.position.clone(),
  });

  // Companion Cross-Cut Paper Shredder (`showReferenceContext`)
  if (options.showReferenceContext) {
    const shredder = new THREE.Group();
    shredder.name = 'CrossCut_Paper_Shredder';
    shredder.position.set(0.32, 0, 0.02);
    const shredForkGeo = createSwivelCasterForkGeometry(0.016, 0.015, 0.010, 0.018);
    for (const sx of [-0.12, 0.12]) {
      for (const sz of [-0.10, 0.10]) {
        const sw = createLathedBeveledCylinder(0.010, 0.016, 0.002, 12);
        sw.translate(0, -0.008, 0);
        sw.rotateZ(Math.PI * 0.5);
        addPart(shredder, sw, mats.polymerBlack, `Shredder_Caster_${sx}_${sz}`, [sx, 0.010, sz]);
        addPart(shredder, shredForkGeo, mats.darkAnodizedMetal, `Shredder_CasterFork_${sx}_${sz}`, [sx, 0.010, sz]);
      }
    }
    addPart(shredder, createChamferedBoxGeometry(0.34, 0.48, 0.28, 0.01, 2), mats.officeSlateSteel, 'Shredder_Bin', [0, 0.26, 0]);
    // Recessed viewing window frame on front face showing crisp shredded paper confetti behind glass!
    addPart(shredder, createHollowBeveledFrameGeometry(0.115, 0.25, 0.014, 0.014, 0.003), mats.darkAnodizedMetal, 'Shredder_WindowFrame', [0, 0.24, 0.141]);
    addPart(shredder, createChamferedBoxGeometry(0.088, 0.14, 0.008, 0.002, 1), mats.officePaperWhite, 'Shredder_PaperFill', [0, 0.18, 0.138]);
    addPart(shredder, createBeveledGlassPanelGeometry(0.092, 0.225, 0.004), mats.temperedGlass, 'Shredder_Window', [0, 0.24, 0.146], [0, 0, 0], false, false);
    addPart(shredder, createTubularHandleGeometry(0.14, 0.018, 0.0045), mats.brushedAluminum, 'Shredder_PullGrip', [0, 0.43, 0.140]);
    addPart(shredder, createChamferedBoxGeometry(0.35, 0.09, 0.29, 0.012, 2), mats.polymerBlack, 'Shredder_Head', [0, 0.535, 0]);
    addPart(shredder, createChamferedBoxGeometry(0.24, 0.008, 0.016, 0.002, 1), mats.brushedAluminum, 'Shredder_FeedSlot', [0, 0.581, 0.01]);
    addPart(shredder, createChamferedBoxGeometry(0.20, 0.06, 0.004, 0.001, 1), mats.officePaperWhite, 'Shredder_HalfFedSheet', [0, 0.605, 0.01], [-0.08, 0, 0]);
    addPart(
      shredder,
      createLathedBeveledCylinder(0.005, 0.004, 0.001, 10),
      options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle,
      'Shredder_ReadyLED',
      [0.12, 0.581, 0.08],
    );
    root.add(shredder);
    explodableParts.push({ object: shredder, restPos: shredder.position.clone(), explodeOffset: new THREE.Vector3(0.14, 0, 0) });
  }

  explodableParts.push({ object: copier, restPos: copier.position.clone(), explodeOffset: new THREE.Vector3(-0.08, 0, 0) });

  return root;
}

/**
 * #72 Modern Detroit Leatherette Office Lounge Loveseat & Walnut/Glass Side Table (1.58 x 0.78 x 0.76m)
 */
function buildOfficeLoungeSofa(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_72_Office_Lounge_Sofa';

  // 1. Modern 2-Seater Charcoal Leatherette Sofa (x = -0.22, w=1.14, d=0.76, h=0.78)
  const sofa = new THREE.Group();
  sofa.name = 'Lounge_Loveseat_Sofa';
  sofa.position.set(-0.22, 0, 0);

  // Welded black steel architectural sled base + cross stretchers + corner legs (y=0..0.22)
  for (const lx of [-0.54, 0.54]) {
    addPart(sofa, createChamferedBoxGeometry(0.032, 0.028, 0.70, 0.004, 1), mats.darkAnodizedMetal, `Sofa_Sled_${lx}`, [lx, 0.018, 0]);
    for (const lz of [-0.31, 0.31]) {
      addPart(sofa, createChamferedBoxGeometry(0.032, 0.19, 0.032, 0.004, 1), mats.darkAnodizedMetal, `Sofa_Leg_${lx}_${lz}`, [lx, 0.11, lz]);
    }
  }
  for (const bz of [-0.31, 0.31]) {
    addPart(sofa, createChamferedBoxGeometry(1.06, 0.024, 0.028, 0.003, 1), mats.darkAnodizedMetal, `Sofa_CrossStretcher_${bz}`, [0, 0.185, bz]);
  }
  addPart(sofa, createChamferedBoxGeometry(1.10, 0.09, 0.72, 0.01, 2), mats.officeLeatherCharcoal, 'Sofa_BaseDeck', [0, 0.245, 0]);
  // Back frame + sculpted track armrests with walnut cap rails
  addPart(sofa, createChamferedBoxGeometry(1.14, 0.50, 0.13, 0.016, 3), mats.officeLeatherCharcoal, 'Sofa_BackFrame', [0, 0.49, -0.305]);
  for (const sx of [-1, 1]) {
    const side = sx > 0 ? 'R' : 'L';
    addPart(sofa, createChamferedBoxGeometry(0.115, 0.40, 0.72, 0.018, 3), mats.officeLeatherCharcoal, `Sofa_Arm_${side}`, [sx * 0.515, 0.42, 0]);
    addPart(sofa, createBullnoseCountertopGeometry(0.125, 0.024, 0.72, 0.008), mats.walnutWood, `Sofa_ArmWalnutCap_${side}`, [sx * 0.515, 0.625, 0]);
  }
  // Twin tailored architectural seat & upright backrest cushions
  for (const cx of [-0.225, 0.225]) {
    const idx = cx > 0 ? 'R' : 'L';
    addPart(sofa, createSofaCushionGeometry(0.44, 0.13, 0.62), mats.officeLeatherCharcoal, `Sofa_SeatCushion_${idx}`, [cx, 0.352, 0.045]);
    addPart(sofa, createTailoredBackCushionGeometry(0.44, 0.37, 0.12), mats.officeLeatherCharcoal, `Sofa_BackCushion_${idx}`, [cx, 0.562, -0.188], [-0.10, 0, 0]);
  }
  root.add(sofa);

  // 2. Square Walnut & Tempered Glass Side/Coffee Table (x = +0.58, w=0.46, h=0.46, d=0.46)
  const table = new THREE.Group();
  table.name = 'Walnut_Glass_SideTable';
  table.position.set(0.56, 0, 0.08);
  for (const tx of [-0.20, 0.20]) {
    for (const tz of [-0.20, 0.20]) {
      addPart(table, createChamferedBoxGeometry(0.026, 0.44, 0.026, 0.004, 1), mats.darkAnodizedMetal, `Table_Post_${tx}_${tz}`, [tx, 0.22, tz]);
    }
  }
  // Lower walnut shelf + upper glass frame + tempered glass tabletop
  addPart(table, createChamferedBoxGeometry(0.42, 0.022, 0.42, 0.004, 1), mats.walnutWood, 'Table_LowerShelf', [0, 0.14, 0]);
  addPart(table, createHollowBeveledFrameGeometry(0.46, 0.46, 0.022, 0.026, 0.004), mats.darkAnodizedMetal, 'Table_TopFrame', [0, 0.445, 0], [Math.PI * 0.5, 0, 0]);
  addPart(table, createBeveledGlassPanelGeometry(0.415, 0.415, 0.008), mats.temperedGlass, 'Table_GlassTop', [0, 0.449, 0], [Math.PI * 0.5, 0, 0], false, false);

  if (options.showReferenceContext) {
    // Motor City Design Magazine + walnut coaster & iced espresso glass tumbler
    addPart(table, createChamferedBoxGeometry(0.190, 0.008, 0.256, 0.001, 1), mats.officePaperWhite, 'SideTable_Magazine', [-0.045, 0.457, 0.02], [0, 0.24, 0]);
    addPart(table, createChamferedBoxGeometry(0.008, 0.011, 0.258, 0.0015, 1), mats.darkAnodizedMetal, 'SideTable_MagSpine', [-0.138, 0.4585, 0.043], [0, 0.24, 0]);
    addPart(table, createBeveledDecalCardGeometry(0.192, 0.258, 0.002, 0.001), mats.officeMagazineMat, 'SideTable_MagCover', [-0.045, 0.462, 0.02], [-Math.PI * 0.5, 0, 0.24]);
    addPart(table, createLathedBeveledCylinder(0.045, 0.005, 0.001, 18), mats.walnutWood, 'SideTable_Coaster', [0.115, 0.455, -0.09]);
    addPart(table, createHollowLathedCylinder(0.032, 0.027, 0.105, 0.002, 20), mats.temperedGlass, 'SideTable_WaterGlass', [0.115, 0.459, -0.09], [0, 0, 0], false, false);
    addPart(table, createLathedBeveledCylinder(0.026, 0.058, 0.002, 16), mats.coffeeLiquidDark, 'SideTable_IcedDrink', [0.115, 0.462, -0.09]);
  }
  root.add(table);

  explodableParts.push(
    { object: sofa, restPos: sofa.position.clone(), explodeOffset: new THREE.Vector3(-0.1, 0, 0) },
    { object: table, restPos: table.position.clone(), explodeOffset: new THREE.Vector3(0.14, 0, 0) },
  );

  return root;
}

export function buildKit9Asset(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
): BuiltDetroitAsset {
  const hingedParts: HingedPartSpec[] = [];
  const explodableParts: ExplodablePartSpec[] = [];

  let root: THREE.Group;
  switch (assetId) {
    case 'kit9_64_executive_office_desk':
      root = buildExecutiveOfficeDesk(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_65_office_pc_workstation':
      root = buildOfficePcWorkstation(mats, options, explodableParts);
      break;
    case 'kit9_66_ergonomic_mesh_chair':
      root = buildErgonomicMeshChair(mats, hingedParts, explodableParts);
      break;
    case 'kit9_67_lateral_file_cabinet':
      root = buildLateralFileCabinet(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_68_vertical_file_cabinet':
      root = buildVerticalFileCabinet(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_69_cash_drop_depository_safe':
      root = buildCashDropDepositorySafe(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_70_office_credenza_minifridge':
      root = buildOfficeCredenzaMiniFridge(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_71_office_copier_station':
      root = buildOfficeCopierStation(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_72_office_lounge_sofa':
      root = buildOfficeLoungeSofa(mats, options, explodableParts);
      break;
    case 'kit9_73_l_shaped_manager_desk':
      root = buildLShapedManagerDesk(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_74_conference_meeting_table':
      root = buildConferenceMeetingTable(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_75_walnut_bookcase_shelf':
      root = buildWalnutBookcaseShelf(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_76_office_guest_armchair':
      root = buildOfficeGuestArmchair(mats, explodableParts);
      break;
    case 'kit9_77_rolling_storage_pedestal':
      root = buildRollingStoragePedestal(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_78_standing_desk_converter':
      root = buildStandingDeskConverter(mats, options, explodableParts);
      break;
    case 'kit9_79_rolling_whiteboard_easel':
      root = buildRollingWhiteboardEasel(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_80_wall_corkboard_keyrack':
      root = buildWallCorkboardKeyrack(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_81_bill_counter_station':
      root = buildBillCounterStation(mats, options, explodableParts);
      break;
    case 'kit9_82_armored_wall_safe':
      root = buildArmoredWallSafe(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_83_under_counter_drop_box':
      root = buildUnderCounterDropBox(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_84_cash_register_till_drawer':
      root = buildCashRegisterTillDrawer(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_85_lockable_fireproof_chest':
      root = buildLockableFireproofChest(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_86_check_printer_safe_ledger':
      root = buildCheckPrinterLedger(mats, options, explodableParts);
      break;
    case 'kit9_87_bank_deposit_bag_stash':
      root = buildBankDepositBagStash(mats, options, explodableParts);
      break;
    case 'kit9_88_wall_server_network_rack':
      root = buildWallServerNetworkRack(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_89_cctv_nvr_dvr_tower':
      root = buildCctvNvrDvrTower(mats, options, explodableParts);
      break;
    case 'kit9_90_floor_ups_battery_rack':
      root = buildFloorUpsBatteryRack(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_91_thermal_receipt_label_station':
      root = buildThermalReceiptLabelStation(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_92_timeclock_biometric_kiosk':
      root = buildTimeclockBiometricKiosk(mats, options, explodableParts);
      break;
    case 'kit9_93_wifi_router_modem_shelf':
      root = buildWifiRouterModemShelf(mats, options, explodableParts);
      break;
    case 'kit9_94_employee_steel_lockers':
      root = buildEmployeeSteelLockers(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_95_breakroom_microwave_counter':
      root = buildBreakroomMicrowaveCounter(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_96_water_cooler_dispenser':
      root = buildWaterCoolerDispenser(mats, options, explodableParts);
      break;
    case 'kit9_97_breakroom_bistro_table':
      root = buildBreakroomBistroTable(mats, options, explodableParts);
      break;
    case 'kit9_98_stainless_full_fridge':
      root = buildStainlessFullFridge(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_99_snack_beverage_vending':
      root = buildSnackBeverageVending(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_100_first_aid_eyewash_cabinet':
      root = buildFirstAidEyewashCabinet(mats, options, hingedParts, explodableParts);
      break;
    case 'kit9_101_heavy_wire_shelving_rack':
      root = buildHeavyWireShelvingRack(mats, options, explodableParts);
      break;
    case 'kit9_102_rolling_warehouse_handtruck':
      root = buildRollingWarehouseHandtruck(mats, options, explodableParts);
      break;
    case 'kit9_103_mop_bucket_wetfloor_cart':
      root = buildMopBucketWetfloorCart(mats, options, explodableParts);
      break;
    case 'kit9_104_dual_trash_recycling_bin':
      root = buildDualTrashRecyclingBin(mats, hingedParts, explodableParts);
      break;
    case 'kit9_105_backroom_utility_cart':
      root = buildBackroomUtilityCart(mats, options, explodableParts);
      break;
    default:
      root = buildOfficeLoungeSofa(mats, options, explodableParts);
      break;
  }

  return finalizeBuiltDetroitAsset(assetId, root, hingedParts, explodableParts);
}
