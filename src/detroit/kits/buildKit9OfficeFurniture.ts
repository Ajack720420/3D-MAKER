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
  createBeveledDecalCardGeometry,
  createBeveledGlassPanelGeometry,
  createBullnoseCountertopGeometry,
  createChamferedBoxGeometry,
  createCurvedChairArmrestGeometry,
  createCurvedPillowGeometry,
  createCurvedWireGeometry,
  createErgonomicMouseGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLaptopWedgeBaseGeometry,
  createLathedBeveledCylinder,
  createSofaCushionGeometry,
  createSwivelCasterForkGeometry,
  createTailoredBackCushionGeometry,
  createTubularHandleGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import { addCashBundle } from './buildKit9BackOffice';

/**
 * #73 L-Shaped Corner Manager Desk & Return (1.76 x 0.76 x 1.52m)
 */
export function buildLShapedManagerDesk(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_73_LShaped_ManagerDesk';

  // 1. Main Executive Walnut Top (front-left-to-right, w=1.76, d=0.72, top y=0.76)
  const mainTop = new THREE.Group();
  mainTop.name = 'MainDesk_Walnut_Top';
  addPart(mainTop, createBullnoseCountertopGeometry(1.76, 0.036, 0.72, 0.012), mats.walnutWood, 'MainDesk_Slab', [0, 0.742, -0.36]);
  for (const gx of [-0.62, 0.62]) {
    addPart(mainTop, createHollowLathedCylinder(0.032, 0.024, 0.008, 0.004, 18), mats.brushedAluminum, `Main_Grommet_${gx}`, [gx, 0.761, -0.60]);
  }
  root.add(mainTop);

  // 2. Perpendicular Return Wing Top (x=+0.20..+0.88 -> width=0.68, z=0..+0.82, top y=0.758)
  const returnTop = new THREE.Group();
  returnTop.name = 'ReturnWing_Walnut_Top';
  addPart(returnTop, createBullnoseCountertopGeometry(0.68, 0.036, 0.82, 0.008), mats.walnutWood, 'Return_Slab', [0.54, 0.740, 0.41]);
  root.add(returnTop);

  // 3. Welded Steel Sled Legs & Modesty Privacy Baffles (y=0..0.724)
  const legs = new THREE.Group();
  legs.name = 'Desk_Steel_Legs';
  // Left sled frame
  addPart(legs, createChamferedBoxGeometry(0.042, 0.032, 0.66, 0.004, 1), mats.officeSlateSteel, 'Leg_Left_Sled', [-0.82, 0.016, -0.36]);
  for (const lz of [-0.65, -0.07]) {
    addPart(legs, createChamferedBoxGeometry(0.042, 0.68, 0.042, 0.004, 1), mats.officeSlateSteel, `Leg_Left_Post_${lz}`, [-0.82, 0.37, lz]);
  }
  addPart(legs, createChamferedBoxGeometry(0.046, 0.030, 0.66, 0.004, 1), mats.officeSlateSteel, 'Leg_Left_TopBar', [-0.82, 0.71, -0.36]);
  // Rear corner support leg & return end sled frame
  addPart(legs, createChamferedBoxGeometry(0.042, 0.72, 0.042, 0.004, 1), mats.officeSlateSteel, 'Leg_Corner_Post', [0.83, 0.36, -0.67]);
  addPart(legs, createChamferedBoxGeometry(0.62, 0.032, 0.042, 0.004, 1), mats.officeSlateSteel, 'Leg_Return_Sled', [0.54, 0.016, 0.71]);
  for (const rx of [0.25, 0.83]) {
    addPart(legs, createChamferedBoxGeometry(0.042, 0.68, 0.042, 0.004, 1), mats.officeSlateSteel, `Leg_Return_Post_${rx}`, [rx, 0.37, 0.71]);
  }
  addPart(legs, createChamferedBoxGeometry(1.65, 0.36, 0.018, 0.003, 1), mats.officeSlateSteel, 'Main_Modesty_Panel', [0.005, 0.55, -0.67]);
  addPart(legs, createChamferedBoxGeometry(0.018, 0.36, 1.38, 0.003, 1), mats.officeSlateSteel, 'Return_Modesty_Panel', [0.83, 0.55, 0.02]);
  root.add(legs);

  // 4. Right Return 2-Drawer Pedestal (x=0.54, z=0.38) + Sliding Top Cash Drawer
  const ped = new THREE.Group();
  ped.name = 'Return_Drawer_Pedestal';
  ped.position.set(0.54, 0, 0.38);
  addPart(ped, createChamferedBoxGeometry(0.42, 0.028, 0.58, 0.004, 1), mats.officeSlateSteel, 'Ped_Bottom', [0, 0.044, 0]);
  addPart(ped, createChamferedBoxGeometry(0.42, 0.024, 0.58, 0.004, 1), mats.officeSlateSteel, 'Ped_Top', [0, 0.712, 0]);
  addPart(ped, createChamferedBoxGeometry(0.024, 0.65, 0.58, 0.004, 1), mats.officeSlateSteel, 'Ped_Side_R', [0.198, 0.378, 0]);
  addPart(ped, createChamferedBoxGeometry(0.42, 0.65, 0.022, 0.004, 1), mats.officeSlateSteel, 'Ped_Side_Back', [0, 0.378, -0.279]);
  addPart(ped, createChamferedBoxGeometry(0.42, 0.65, 0.022, 0.004, 1), mats.officeSlateSteel, 'Ped_Side_Front', [0, 0.378, 0.279]);
  // Lower deep file drawer closed (with recessed steel drawer tub anchoring front to pedestal)
  addPart(ped, createChamferedBoxGeometry(0.39, 0.24, 0.50, 0.003, 1), mats.darkAnodizedMetal, 'Lower_Drawer_Tub', [0, 0.25, 0]);
  addPart(ped, createChamferedBoxGeometry(0.024, 0.38, 0.53, 0.004, 1), mats.officeSlateSteel, 'Lower_File_DrawerFace', [-0.20, 0.27, 0]);
  addPart(ped, createTubularHandleGeometry(0.16, 0.022, 0.0048), mats.brushedAluminum, 'Lower_Drawer_Handle', [-0.210, 0.40, 0], [0, -Math.PI * 0.5, 0]);
  const lock = buildCamLockAssembly(mats, 'Ped_CamLock', 0.010, 0.016);
  lock.rotation.y = -Math.PI * 0.5;
  lock.position.set(-0.214, 0.675, 0.22);
  ped.add(lock);
  root.add(ped);

  const topDrawer = new THREE.Group();
  topDrawer.name = 'Drawer_Top_Cash_Slide';
  topDrawer.position.set(0.54, 0.585, 0.38);
  addPart(topDrawer, createChamferedBoxGeometry(0.38, 0.10, 0.51, 0.003, 1), mats.darkAnodizedMetal, 'Drawer_Tray_Box', [0, 0, 0]);
  addPart(topDrawer, createChamferedBoxGeometry(0.024, 0.185, 0.53, 0.004, 1), mats.officeSlateSteel, 'Drawer_Front_Face', [-0.20, 0.02, 0]);
  addPart(topDrawer, createTubularHandleGeometry(0.16, 0.022, 0.0048), mats.brushedAluminum, 'Drawer_Top_Handle', [-0.210, 0.06, 0], [0, -Math.PI * 0.5, 0]);
  addCashBundle(topDrawer, mats, 'LDesk_Cash_1', [0, 0.025, 0.08], [0, Math.PI * 0.5, 0]);
  addCashBundle(topDrawer, mats, 'LDesk_Cash_2', [0, 0.043, 0.08], [0, Math.PI * 0.5 + 0.08, 0]);
  addPart(topDrawer, createChamferedBoxGeometry(0.14, 0.012, 0.20, 0.002, 1), mats.officeFolderManila, 'LDesk_Envelope', [0, 0.022, -0.12]);
  root.add(topDrawer);

  hingedParts.push({
    group: topDrawer,
    axis: 'x',
    closedRad: 0,
    openRad: 0,
    closedPos: topDrawer.position.clone(),
    openSlideOffset: new THREE.Vector3(-0.34, 0, 0),
  });

  if (options.showReferenceContext) {
    const props = new THREE.Group();
    props.name = 'Corner_Manager_Props';
    addPart(props, createChamferedBoxGeometry(0.68, 0.006, 0.36, 0.002, 1), mats.officeLeatherCharcoal, 'Desk_Leather_Blotter', [-0.18, 0.764, -0.24]);
    const ledgerGroup = new THREE.Group();
    ledgerGroup.name = 'Desk_Manager_Ledger';
    ledgerGroup.position.set(0.34, 0.760, -0.26);
    ledgerGroup.rotation.y = -0.14;
    addPart(ledgerGroup, createChamferedBoxGeometry(0.26, 0.008, 0.30, 0.002, 1), mats.polymerBlack, 'Desk_Ledger_Cover', [0, 0.004, 0]);
    for (const px of [-0.060, 0.060]) {
      addPart(ledgerGroup, createCurvedPillowGeometry(0.115, 0.018, 0.275), mats.officePaperWhite, `Desk_Ledger_Page_${px > 0 ? 'R' : 'L'}`, [px, 0.016, 0]);
    }
    addPart(ledgerGroup, createChamferedBoxGeometry(0.010, 0.004, 0.31, 0.001, 1), mats.pushButtonRed, 'Desk_Ledger_Ribbon', [0.004, 0.025, 0.015]);
    props.add(ledgerGroup);
    // Standing binders on return shelf
    for (let b = 0; b < 3; b++) {
      const mat = b === 1 ? mats.officeFolderTeal : mats.polymerBlack;
      addPart(props, createChamferedBoxGeometry(0.24, 0.31, 0.062, 0.004, 1), mat, `Return_Binder_${b}`, [0.68, 0.915, 0.55 + b * 0.07]);
      addPart(props, createChamferedBoxGeometry(0.003, 0.08, 0.042, 0.001, 1), mats.officePaperWhite, `Return_Binder_Label_${b}`, [0.5595, 0.96, 0.55 + b * 0.07]);
      const ring = createHollowLathedCylinder(0.008, 0.005, 0.004, 0.001, 12);
      ring.rotateZ(Math.PI * 0.5);
      addPart(props, ring, mats.chromeHardware, `Return_Binder_Ring_${b}`, [0.561, 0.84, 0.55 + b * 0.07]);
    }
    root.add(props);
    explodableParts.push({ object: props, restPos: props.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0) });
  }

  explodableParts.push(
    { object: mainTop, restPos: mainTop.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, 0) },
    { object: returnTop, restPos: returnTop.position.clone(), explodeOffset: new THREE.Vector3(0.08, 0.12, 0.08) },
  );

  return root;
}

/**
 * #74 Back-Office Briefing & Conference Table (1.84 x 0.76 x 0.96m)
 */
export function buildConferenceMeetingTable(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_74_Conference_Table';

  // 1. Twin Welded Matte-Slate Trapezoidal A-Frame Legs
  const legs = new THREE.Group();
  legs.name = 'Table_AFrame_Legs';
  for (const lx of [-0.66, 0.66]) {
    addPart(legs, createChamferedBoxGeometry(0.044, 0.032, 0.78, 0.004, 1), mats.officeSlateSteel, `AFrame_FloorBar_${lx}`, [lx, 0.024, 0]);
    for (const tz of [-0.35, 0.35]) {
      addPart(legs, createLathedBeveledCylinder(0.018, 0.012, 0.002, 12), mats.rubberGasket, `AFrame_Glide_${lx}_${tz}`, [lx, 0, tz]);
      addPart(legs, createChamferedBoxGeometry(0.042, 0.70, 0.042, 0.004, 1), mats.officeSlateSteel, `AFrame_Pillar_${lx}_${tz}`, [lx, 0.375, tz * 0.84], [tz > 0 ? 0.14 : -0.14, 0, 0]);
    }
    addPart(legs, createChamferedBoxGeometry(0.048, 0.034, 0.66, 0.004, 1), mats.officeSlateSteel, `AFrame_TopMount_${lx}`, [lx, 0.708, 0]);
  }
  root.add(legs);

  // 2. Central Steel Cable Spine Beam
  const beam = new THREE.Group();
  beam.name = 'Table_UnderBeam';
  addPart(beam, createChamferedBoxGeometry(1.36, 0.056, 0.14, 0.004, 1), mats.darkAnodizedMetal, 'Spine_Channel', [0, 0.68, 0]);
  root.add(beam);

  // 3. Walnut Bullnose Conference Slab
  const top = new THREE.Group();
  top.name = 'Conference_Walnut_Top';
  addPart(top, createBullnoseCountertopGeometry(1.84, 0.038, 0.96, 0.008), mats.walnutWood, 'Conference_Slab', [0, 0.741, 0]);
  // Recessed anodized power-data hub basin in center
  addPart(top, createHollowBeveledFrameGeometry(0.24, 0.13, 0.018, 0.018, 0.003), mats.brushedAluminum, 'PowerHub_Bezel', [0, 0.758, 0], [Math.PI * 0.5, 0, 0]);
  addPart(top, createChamferedBoxGeometry(0.19, 0.012, 0.09, 0.002, 1), mats.polymerBlack, 'PowerHub_Sockets', [0, 0.752, 0]);
  for (const sx of [-0.05, 0.0, 0.05]) {
    addPart(top, createChamferedBoxGeometry(0.024, 0.004, 0.026, 0.001, 1), mats.brushedAluminum, `Outlet_Face_${sx}`, [sx, 0.759, 0]);
  }
  root.add(top);

  // 4. Hinged Power-Data Box Flip Cover
  const lid = new THREE.Group();
  lid.name = 'PowerBox_Lid_Hinge';
  lid.position.set(0, 0.764, -0.048);
  addPart(lid, createChamferedBoxGeometry(0.20, 0.005, 0.096, 0.0015, 1), mats.brushedAluminum, 'PowerBox_Cover', [0, 0, 0.048]);
  root.add(lid);

  hingedParts.push({
    group: lid,
    axis: 'x',
    closedRad: 0,
    openRad: -1.15,
    closedPos: lid.position.clone(),
  });

  // 5. Briefing Floorplan Blueprint & Coffee Cups
  if (options.showReferenceContext) {
    const props = new THREE.Group();
    props.name = 'Briefing_Blueprint_Props';
    addPart(props, createChamferedBoxGeometry(0.56, 0.004, 0.38, 0.001, 1), mats.officePaperWhite, 'Blueprint_Sheet', [-0.44, 0.763, 0.12], [0, 0.08, 0]);
    addPart(props, createBeveledDecalCardGeometry(0.52, 0.34, 0.0015, 0.001), mats.officePosLedgerScreenMat, 'Blueprint_Print', [-0.44, 0.766, 0.12], [-Math.PI * 0.5, 0, 0.08]);
    addPart(props, createChamferedBoxGeometry(0.22, 0.022, 0.28, 0.003, 1), mats.polymerBlack, 'Meeting_Binder', [0.46, 0.772, 0.16], [0, -0.18, 0]);
    addPart(props, createChamferedBoxGeometry(0.016, 0.024, 0.12, 0.002, 1), mats.chromeHardware, 'Meeting_Binder_Clasp', [0.355, 0.773, 0.14], [0, -0.18, 0]);
    for (const [mx, mz] of [[0.42, -0.22], [-0.36, -0.24]]) {
      addPart(props, createHollowLathedCylinder(0.036, 0.033, 0.088, 0.003, 18), mats.whiteHdpe, `Meeting_Mug_${mx}`, [mx, 0.761, mz]);
      addPart(props, createLathedBeveledCylinder(0.031, 0.068, 0.002, 16), mats.coffeeLiquidDark, `Meeting_Coffee_${mx}`, [mx, 0.764, mz]);
      const mugHandle = createTubularHandleGeometry(0.058, 0.028, 0.0052);
      mugHandle.rotateZ(Math.PI * 0.5);
      mugHandle.rotateY(Math.PI * 0.5);
      addPart(props, mugHandle, mats.whiteHdpe, `Meeting_MugHandle_${mx}`, [mx + 0.032, 0.805, mz]);
    }
    root.add(props);
    explodableParts.push({ object: props, restPos: props.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0) });
  }

  explodableParts.push({ object: top, restPos: top.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0) });
  return root;
}

/**
 * #75 Tall Walnut & Steel Office Bookcase (0.90 x 1.84 x 0.38m)
 */
export function buildWalnutBookcaseShelf(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_75_Walnut_Bookcase';

  const frame = new THREE.Group();
  frame.name = 'Bookcase_Steel_Frame';
  for (const fx of [-0.43, 0.43]) {
    for (const fz of [-0.17, 0.17]) {
      addPart(frame, createChamferedBoxGeometry(0.028, 1.82, 0.028, 0.004, 1), mats.officeSlateSteel, `BC_Post_${fx}_${fz}`, [fx, 0.91, fz]);
    }
  }
  addPart(frame, createChamferedBoxGeometry(0.86, 1.74, 0.016, 0.002, 1), mats.darkAnodizedMetal, 'BC_BackPanel', [0, 0.91, -0.175]);
  // Lower cabinet sides
  for (const sx of [-0.425, 0.425]) {
    addPart(frame, createChamferedBoxGeometry(0.020, 0.56, 0.34, 0.002, 1), mats.officeSlateSteel, `BC_LowerSide_${sx}`, [sx, 0.32, 0]);
  }
  root.add(frame);

  const shelves = new THREE.Group();
  shelves.name = 'Walnut_Shelves_Stack';
  const shelfYs = [0.05, 0.60, 0.96, 1.32, 1.68, 1.82];
  for (let i = 0; i < shelfYs.length; i++) {
    addPart(shelves, createBullnoseCountertopGeometry(0.88, 0.024, 0.37, 0.004), mats.walnutWood, `BC_Shelf_${i}`, [0, shelfYs[i], 0]);
  }
  root.add(shelves);

  // Lower Hinged Cabinet Doors
  const doorL = new THREE.Group();
  doorL.name = 'Door_Left_Hinge';
  doorL.position.set(-0.415, 0.325, 0.175);
  addPart(doorL, createChamferedBoxGeometry(0.41, 0.52, 0.022, 0.004, 1), mats.walnutWood, 'BC_DoorL_Leaf', [0.205, 0, 0]);
  addPart(doorL, createTubularHandleGeometry(0.13, 0.022, 0.0045), mats.brushedAluminum, 'BC_DoorL_Pull', [0.37, 0.10, 0.009], [0, 0, Math.PI * 0.5]);
  root.add(doorL);

  const doorR = new THREE.Group();
  doorR.name = 'Door_Right_Hinge';
  doorR.position.set(0.415, 0.325, 0.175);
  addPart(doorR, createChamferedBoxGeometry(0.41, 0.52, 0.022, 0.004, 1), mats.walnutWood, 'BC_DoorR_Leaf', [-0.205, 0, 0]);
  addPart(doorR, createTubularHandleGeometry(0.13, 0.022, 0.0045), mats.brushedAluminum, 'BC_DoorR_Pull', [-0.37, 0.10, 0.009], [0, 0, Math.PI * 0.5]);
  root.add(doorR);

  hingedParts.push(
    { group: doorL, axis: 'y', closedRad: 0, openRad: -1.55, closedPos: doorL.position.clone() },
    { group: doorR, axis: 'y', closedRad: 0, openRad: 1.55, closedPos: doorR.position.clone() },
  );

  if (options.showReferenceContext) {
    const stash = new THREE.Group();
    stash.name = 'Shelf_Binders_Stash';
    // Cash stash inside lower cabinet
    addCashBundle(stash, mats, 'Bookcase_LowerCash_1', [-0.14, 0.072, 0.02]);
    addCashBundle(stash, mats, 'Bookcase_LowerCash_2', [-0.14, 0.090, 0.02], [0, 0.1, 0]);
    // Open shelf binders & archive box
    for (let b = 0; b < 5; b++) {
      const m = b % 2 === 0 ? mats.polymerBlack : mats.officeFolderTeal;
      addPart(stash, createChamferedBoxGeometry(0.062, 0.29, 0.25, 0.004, 1), m, `BC_Binder_${b}`, [-0.30 + b * 0.07, 1.115, -0.02]);
      addPart(stash, createChamferedBoxGeometry(0.042, 0.08, 0.003, 0.001, 1), mats.officePaperWhite, `BC_BinderLabel_${b}`, [-0.30 + b * 0.07, 1.18, 0.106]);
    }
    // Matte-steel L-shaped bookend beside upright binders
    addPart(stash, createChamferedBoxGeometry(0.014, 0.19, 0.16, 0.002, 1), mats.darkAnodizedMetal, 'BC_Bookend_Vert', [0.024, 1.065, -0.02]);
    addPart(stash, createChamferedBoxGeometry(0.09, 0.008, 0.16, 0.002, 1), mats.darkAnodizedMetal, 'BC_Bookend_Base', [-0.015, 0.976, -0.02]);
    // Banker archive box w/ finger cutouts & crisp front label
    addPart(stash, createChamferedBoxGeometry(0.32, 0.23, 0.30, 0.006, 1), mats.cardboardCarton, 'BC_ArchiveBox', [-0.16, 1.445, 0]);
    addPart(stash, createChamferedBoxGeometry(0.335, 0.046, 0.315, 0.004, 1), mats.officePaperWhite, 'BC_ArchiveLid', [-0.16, 1.555, 0]);
    addPart(stash, createBeveledDecalCardGeometry(0.14, 0.075, 0.002, 0.001), mats.officeFileLabelMat, 'BC_ArchiveFrontLabel', [-0.16, 1.44, 0.152]);
    // Wrapped copy paper reams stacked flush with crisp top/front ream decals
    for (let r = 0; r < 2; r++) {
      const ry = 0.638 + r * 0.051;
      addPart(stash, createChamferedBoxGeometry(0.22, 0.050, 0.28, 0.003, 1), mats.officePaperWhite, `BC_Ream_${r}`, [0.22, ry, 0]);
      addPart(stash, createBeveledDecalCardGeometry(0.18, 0.24, 0.0015, 0.001), mats.officePaperReamMat, `BC_ReamTopLabel_${r}`, [0.22, ry + 0.0252, 0], [-Math.PI * 0.5, 0, 0]);
    }
    root.add(stash);
    explodableParts.push({ object: stash, restPos: stash.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.18) });
  }

  return root;
}

/**
 * #76 Modern Sled-Base Guest Armchair (0.62 x 0.82 x 0.60m)
 */
export function buildOfficeGuestArmchair(
  mats: DetroitMaterials,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_76_Office_GuestChair';

  // 1. Cantilever Matte-Black Steel Sled Frame
  const frame = new THREE.Group();
  frame.name = 'Chair_Cantilever_SledFrame';
  for (const sx of [-0.275, 0.275]) {
    addPart(frame, createChamferedBoxGeometry(0.026, 0.026, 0.56, 0.004, 1), mats.darkAnodizedMetal, `Sled_Runner_${sx}`, [sx, 0.015, 0]);
    addPart(frame, createChamferedBoxGeometry(0.026, 0.63, 0.026, 0.004, 1), mats.darkAnodizedMetal, `Sled_FrontPost_${sx}`, [sx, 0.33, 0.24]);
    addPart(frame, createChamferedBoxGeometry(0.026, 0.27, 0.026, 0.004, 1), mats.darkAnodizedMetal, `Sled_RearStub_${sx}`, [sx, 0.505, -0.22]);
    addPart(frame, createChamferedBoxGeometry(0.026, 0.026, 0.48, 0.004, 1), mats.darkAnodizedMetal, `Sled_ArmSupport_${sx}`, [sx, 0.63, 0.01]);
  }
  for (const bz of [-0.22, 0.22]) {
    addPart(frame, createChamferedBoxGeometry(0.55, 0.024, 0.026, 0.004, 1), mats.darkAnodizedMetal, `Sled_CrossBar_${bz}`, [0, 0.388, bz]);
  }
  root.add(frame);

  // 2. Tailored Leatherette Seat Cushion
  const seat = new THREE.Group();
  seat.name = 'GuestChair_SeatCushion';
  addPart(seat, createSofaCushionGeometry(0.51, 0.11, 0.50), mats.officeLeatherCharcoal, 'Seat_Pad', [0, 0.445, 0.02]);
  root.add(seat);

  // 3. Tailored Upright Lumbar Backrest Cushion
  const back = new THREE.Group();
  back.name = 'GuestChair_BackCushion';
  addPart(back, createTailoredBackCushionGeometry(0.49, 0.41, 0.10), mats.officeLeatherCharcoal, 'Back_Pad', [0, 0.67, -0.205], [-0.10, 0, 0]);
  addPart(back, createChamferedBoxGeometry(0.36, 0.22, 0.022, 0.004, 1), mats.darkAnodizedMetal, 'Back_Spine_Plate', [0, 0.58, -0.245], [-0.10, 0, 0]);
  root.add(back);

  // 4. Walnut Armrest Caps
  const arms = new THREE.Group();
  arms.name = 'Walnut_Armrest_Caps';
  for (const sx of [-0.275, 0.275]) {
    addPart(arms, createCurvedChairArmrestGeometry(0.36, 0.062, 0.024), mats.walnutWood, `Walnut_ArmCap_${sx}`, [sx, 0.652, 0.03]);
  }
  root.add(arms);

  explodableParts.push(
    { object: seat, restPos: seat.position.clone(), explodeOffset: new THREE.Vector3(0, 0.1, 0.04) },
    { object: back, restPos: back.position.clone(), explodeOffset: new THREE.Vector3(0, 0.1, -0.1) },
  );

  return root;
}

/**
 * #77 Under-Desk Rolling 3-Drawer Pedestal (0.42 x 0.60 x 0.54m)
 */
export function buildRollingStoragePedestal(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_77_Rolling_Pedestal';

  // 1. 4 Dual-Wheel Casters with Stamped Steel U-Forks
  const casters = new THREE.Group();
  casters.name = 'Pedestal_Caster_Wheels';
  const pedForkGeo = createSwivelCasterForkGeometry(0.024, 0.027, 0.022, 0.026);
  for (const cx of [-0.16, 0.16]) {
    for (const cz of [-0.21, 0.21]) {
      const wGeo = createLathedBeveledCylinder(0.022, 0.024, 0.003, 14);
      wGeo.translate(0, -0.012, 0);
      wGeo.rotateZ(Math.PI * 0.5);
      addPart(casters, wGeo, mats.polymerBlack, `Caster_Wheel_${cx}_${cz}`, [cx, 0.022, cz]);
      addPart(casters, pedForkGeo, mats.darkAnodizedMetal, `Caster_Fork_${cx}_${cz}`, [cx, 0.022, cz]);
      addPart(casters, createLathedBeveledCylinder(0.010, 0.007, 0.001, 12), mats.chromeHardware, `Caster_Stem_${cx}_${cz}`, [cx, 0.047, cz]);
    }
  }
  root.add(casters);

  // 2. Matte-Slate Steel Pedestal Carcass (y=0.05..0.60)
  const carcass = new THREE.Group();
  carcass.name = 'Pedestal_Steel_Carcass';
  addPart(carcass, createChamferedBoxGeometry(0.42, 0.024, 0.54, 0.004, 1), mats.officeSlateSteel, 'Ped_Bottom', [0, 0.064, 0]);
  addPart(carcass, createChamferedBoxGeometry(0.42, 0.024, 0.54, 0.004, 1), mats.officeSlateSteel, 'Ped_Top', [0, 0.588, 0]);
  addPart(carcass, createChamferedBoxGeometry(0.022, 0.52, 0.54, 0.004, 1), mats.officeSlateSteel, 'Ped_WallL', [-0.199, 0.326, 0]);
  addPart(carcass, createChamferedBoxGeometry(0.022, 0.52, 0.54, 0.004, 1), mats.officeSlateSteel, 'Ped_WallR', [0.199, 0.326, 0]);
  addPart(carcass, createChamferedBoxGeometry(0.40, 0.52, 0.022, 0.004, 1), mats.officeSlateSteel, 'Ped_WallBack', [0, 0.326, -0.259]);
  const lock = buildCamLockAssembly(mats, 'Ped_TopLock', 0.009, 0.015);
  lock.position.set(0.16, 0.558, 0.268);
  carcass.add(lock);
  root.add(carcass);

  // 3. Sliding Top Supply Drawer
  const topD = new THREE.Group();
  topD.name = 'Drawer_Top_Supply_Slide';
  topD.position.set(0, 0.505, 0);
  addPart(topD, createChamferedBoxGeometry(0.36, 0.08, 0.49, 0.003, 1), mats.darkAnodizedMetal, 'TopD_Tray', [0, -0.01, 0.005]);
  addPart(topD, createChamferedBoxGeometry(0.38, 0.125, 0.022, 0.004, 1), mats.officeSlateSteel, 'TopD_Face', [0, 0, 0.258]);
  addPart(topD, createTubularHandleGeometry(0.14, 0.020, 0.0045), mats.brushedAluminum, 'TopD_Pull', [0, 0.036, 0.267]);
  if (options.showReferenceContext) {
    addCashBundle(topD, mats, 'Ped_Cash_Stash', [-0.07, 0.038, 0.08], [0, 0.14, 0]);
    addPart(topD, createLathedBeveledCylinder(0.016, 0.003, 0.0006, 12), mats.chromeHardware, 'Ped_KeyRing', [0.09, 0.032, 0.10]);
    addPart(topD, createChamferedBoxGeometry(0.012, 0.004, 0.044, 0.001, 1), mats.brassLock, 'Ped_SpareKey', [0.09, 0.033, 0.13]);
  }
  root.add(topD);

  // 4 & 5. Mid and Bottom Drawer Fronts
  const midD = new THREE.Group();
  midD.name = 'Drawer_Mid_Front';
  addPart(midD, createChamferedBoxGeometry(0.38, 0.125, 0.022, 0.004, 1), mats.officeSlateSteel, 'MidD_Face', [0, 0.37, 0.258]);
  addPart(midD, createTubularHandleGeometry(0.14, 0.020, 0.0045), mats.brushedAluminum, 'MidD_Pull', [0, 0.405, 0.267]);
  root.add(midD);

  const botD = new THREE.Group();
  botD.name = 'Drawer_Bottom_File';
  addPart(botD, createChamferedBoxGeometry(0.38, 0.22, 0.022, 0.004, 1), mats.officeSlateSteel, 'BotD_Face', [0, 0.19, 0.258]);
  addPart(botD, createTubularHandleGeometry(0.14, 0.020, 0.0045), mats.brushedAluminum, 'BotD_Pull', [0, 0.268, 0.267]);
  root.add(botD);

  hingedParts.push({
    group: topD,
    axis: 'z',
    closedRad: 0,
    openRad: 0,
    closedPos: topD.position.clone(),
    openSlideOffset: new THREE.Vector3(0, 0, 0.30),
  });

  explodableParts.push({ object: topD, restPos: topD.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.25) });
  return root;
}

/**
 * #78 Electric Sit-Stand Desk & Monitor Riser (1.44 x 0.94 x 0.72m)
 */
export function buildStandingDeskConverter(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_78_Electric_StandingDesk';

  // 1. Motorized Dual-Column Steel T-Legs (standing height y=0..0.82)
  const legs = new THREE.Group();
  legs.name = 'Desk_Motorized_TLegs';
  for (const lx of [-0.58, 0.58]) {
    addPart(legs, createChamferedBoxGeometry(0.068, 0.028, 0.66, 0.005, 2), mats.officeSlateSteel, `FootBar_${lx}`, [lx, 0.016, 0]);
    addPart(legs, createChamferedBoxGeometry(0.068, 0.44, 0.088, 0.005, 2), mats.officeSlateSteel, `OuterCol_${lx}`, [lx, 0.25, -0.04]);
    addPart(legs, createChamferedBoxGeometry(0.056, 0.36, 0.074, 0.004, 1), mats.darkAnodizedMetal, `InnerLiftCol_${lx}`, [lx, 0.63, -0.04]);
    addPart(legs, createChamferedBoxGeometry(0.058, 0.032, 0.56, 0.004, 1), mats.officeSlateSteel, `TopBracket_${lx}`, [lx, 0.805, 0]);
  }
  addPart(legs, createChamferedBoxGeometry(1.14, 0.044, 0.064, 0.004, 1), mats.darkAnodizedMetal, 'Cross_MotorBeam', [0, 0.79, -0.04]);
  root.add(legs);

  // 2. Digital Height Handset Keypad + Articulated Under-Desk Cable Spine
  const keypad = new THREE.Group();
  keypad.name = 'Height_Keypad_Controller';
  addPart(keypad, createChamferedBoxGeometry(0.115, 0.024, 0.068, 0.004, 1), mats.polymerBlack, 'Keypad_Body', [0.54, 0.81, 0.34]);
  addPart(
    keypad,
    createChamferedBoxGeometry(0.042, 0.006, 0.018, 0.001, 1),
    options.switchesActive ? mats.ledBlueActive : mats.ledDimIdle,
    'Keypad_LED_Readout',
    [0.52, 0.82, 0.368],
  );
  for (const bx of [0.558, 0.578]) {
    addPart(keypad, createChamferedBoxGeometry(0.012, 0.006, 0.014, 0.001, 1), mats.brushedAluminum, `Keypad_PresetBtn_${bx}`, [bx, 0.82, 0.368]);
  }
  // Grounded cable management spine: weighted floor base -> continuous S-curved conduit + vertebra collars -> under-desk bracket
  addPart(keypad, createLathedBeveledCylinder(0.044, 0.018, 0.003, 18), mats.polymerBlack, 'CableSpine_FloorBoot', [-0.46, 0, -0.24]);
  addPart(
    keypad,
    createCurvedWireGeometry(
      [
        [-0.46, 0.014, -0.24],
        [-0.46, 0.22, -0.27],
        [-0.46, 0.52, -0.22],
        [-0.46, 0.824, -0.24],
      ],
      0.015,
      20,
      12,
    ),
    mats.polymerBlack,
    'CableSpine_MainConduit',
  );
  addPart(keypad, createLathedBeveledCylinder(0.032, 0.022, 0.003, 16), mats.darkAnodizedMetal, 'CableSpine_TopMount', [-0.46, 0.806, -0.24]);
  root.add(keypad);

  // 3. Walnut Bullnose Desktop Slab w/ Recessed Grommets
  const top = new THREE.Group();
  top.name = 'Walnut_Desktop_Slab';
  addPart(top, createBullnoseCountertopGeometry(1.44, 0.034, 0.72, 0.008), mats.walnutWood, 'StandDesk_Slab', [0, 0.838, 0]);
  for (const gx of [-0.46, 0.46]) {
    addPart(top, createHollowLathedCylinder(0.028, 0.020, 0.008, 0.003, 16), mats.brushedAluminum, `StandDesk_Grommet_${gx}`, [gx, 0.855, -0.24]);
  }
  root.add(top);

  // 4. Elevated Walnut & Aluminum Monitor Riser Shelf
  const riser = new THREE.Group();
  riser.name = 'Monitor_Riser_Shelf';
  for (const rx of [-0.36, 0.36]) {
    addPart(riser, createChamferedBoxGeometry(0.028, 0.088, 0.22, 0.003, 1), mats.brushedAluminum, `Riser_Foot_${rx}`, [rx, 0.898, -0.18]);
  }
  addPart(riser, createChamferedBoxGeometry(0.84, 0.022, 0.24, 0.004, 1), mats.walnutWood, 'Riser_Shelf_Top', [0, 0.946, -0.18]);
  root.add(riser);

  // 5. 27" Monitor on Riser + Detailed Laptop (Keyboard/Trackpad) + Wireless Mouse + Mug
  if (options.showReferenceContext) {
    const props = new THREE.Group();
    props.name = 'StandingDesk_Work_Props';
    // 27" Monitor centered on riser (y_shelfTop = 0.957)
    addPart(props, createChamferedBoxGeometry(0.18, 0.010, 0.14, 0.003, 1), mats.darkAnodizedMetal, 'Riser_Monitor_Base', [0.02, 0.962, -0.18]);
    addPart(props, createChamferedBoxGeometry(0.032, 0.19, 0.022, 0.003, 1), mats.brushedAluminum, 'Riser_Monitor_Neck', [0.02, 1.055, -0.22]);
    addPart(props, createChamferedBoxGeometry(0.072, 0.072, 0.020, 0.003, 1), mats.brushedAluminum, 'Riser_Monitor_VesaBracket', [0.02, 1.15, -0.214]);
    addPart(props, createChamferedBoxGeometry(0.56, 0.33, 0.018, 0.004, 2), mats.polymerBlack, 'Riser_Monitor_Chassis', [0.02, 1.19, -0.20]);
    addPart(
      props,
      createBeveledDecalCardGeometry(0.535, 0.305, 0.002, 0.001),
      options.switchesActive ? mats.officePosLedgerScreenMat : mats.consolePianoBlack,
      'Riser_Monitor_Screen',
      [0.02, 1.19, -0.189],
    );
    addPart(props, createChamferedBoxGeometry(0.014, 0.005, 0.006, 0.001, 1), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'Riser_Monitor_PowerLED', [0.24, 1.032, -0.192], [0, 0, 0], false, false);

    // Desk Mat + Detailed Open Aluminum Laptop + Wireless Mouse + Ceramic Coffee Mug
    addPart(props, createChamferedBoxGeometry(0.74, 0.005, 0.32, 0.002, 1), mats.officeLeatherCharcoal, 'Stand_DeskMat', [0, 0.858, 0.14]);
    addPart(props, createLaptopWedgeBaseGeometry(0.34, 0.23, 0.013, 0.008), mats.silverAnodizedAluminum, 'Manager_Laptop_Base', [-0.08, 0.860, 0.12]);
    addPart(props, createBeveledDecalCardGeometry(0.285, 0.105, 0.002, 0.001), mats.laptopKeyboardMat, 'Manager_Laptop_Keys', [-0.08, 0.873, 0.075], [-Math.PI * 0.5, 0, 0]);
    addPart(props, createChamferedBoxGeometry(0.105, 0.002, 0.068, 0.001, 1), mats.darkAnodizedMetal, 'Manager_Laptop_Trackpad', [-0.08, 0.872, 0.178]);
    const laptopClutchGeo = createLathedBeveledCylinder(0.006, 0.22, 0.0015, 12);
    laptopClutchGeo.translate(0, -0.11, 0);
    laptopClutchGeo.rotateZ(Math.PI * 0.5);
    addPart(props, laptopClutchGeo, mats.darkAnodizedMetal, 'Manager_Laptop_HingeClutch', [-0.08, 0.873, 0.008]);
    const laptopLidPivot = new THREE.Group();
    laptopLidPivot.name = 'Manager_Laptop_LidPivot';
    laptopLidPivot.position.set(-0.08, 0.873, 0.008);
    laptopLidPivot.rotation.x = -0.22;
    addPart(laptopLidPivot, createChamferedBoxGeometry(0.34, 0.22, 0.008, 0.002, 1), mats.silverAnodizedAluminum, 'Manager_Laptop_Lid', [0, 0.11, 0]);
    addPart(laptopLidPivot, createBeveledDecalCardGeometry(0.315, 0.195, 0.002, 0.001), options.switchesActive ? mats.laptopScreenMat : mats.consolePianoBlack, 'Manager_Laptop_Screen', [0, 0.11, 0.0045]);
    props.add(laptopLidPivot);
    // Sculpted wireless mouse & handled ceramic coffee mug
    addPart(props, createErgonomicMouseGeometry(0.056, 0.030, 0.098), mats.polymerBlack, 'Stand_WirelessMouse', [0.20, 0.860, 0.14]);
    addPart(props, createHollowLathedCylinder(0.036, 0.031, 0.092, 0.003, 18), mats.officeSlateSteel, 'Stand_CoffeeMug', [0.46, 0.856, 0.16]);
    addPart(props, createLathedBeveledCylinder(0.029, 0.068, 0.002, 14), mats.coffeeLiquidDark, 'Stand_CoffeeLiquid', [0.46, 0.860, 0.16]);
    const standMugHandle = createTubularHandleGeometry(0.060, 0.028, 0.0052);
    standMugHandle.rotateZ(Math.PI * 0.5);
    standMugHandle.rotateY(Math.PI * 0.5);
    addPart(props, standMugHandle, mats.officeSlateSteel, 'Stand_CoffeeMugHandle', [0.492, 0.902, 0.16]);
    root.add(props);
    explodableParts.push({ object: props, restPos: props.position.clone(), explodeOffset: new THREE.Vector3(0, 0.16, 0) });
  }

  return root;
}

/**
 * #79 Rolling Dry-Erase Strategy Whiteboard (1.24 x 1.78 x 0.54m)
 */
export function buildRollingWhiteboardEasel(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_79_Rolling_Whiteboard';

  // 1. Caster H-Base Frame
  const base = new THREE.Group();
  base.name = 'Easel_Caster_Base';
  const wbForkGeo = createSwivelCasterForkGeometry(0.022, 0.028, 0.024, 0.026);
  for (const sx of [-0.58, 0.58]) {
    addPart(base, createChamferedBoxGeometry(0.036, 0.032, 0.52, 0.004, 1), mats.officeSlateSteel, `WB_Foot_${sx}`, [sx, 0.068, 0]);
    for (const cz of [-0.22, 0.22]) {
      const w = createLathedBeveledCylinder(0.024, 0.022, 0.003, 14);
      w.translate(0, -0.011, 0);
      w.rotateZ(Math.PI * 0.5);
      addPart(base, w, mats.polymerBlack, `WB_Wheel_${sx}_${cz}`, [sx, 0.024, cz]);
      addPart(base, wbForkGeo, mats.darkAnodizedMetal, `WB_CasterFork_${sx}_${cz}`, [sx, 0.024, cz]);
      addPart(base, createLathedBeveledCylinder(0.010, 0.007, 0.001, 12), mats.chromeHardware, `WB_Stem_${sx}_${cz}`, [sx, 0.048, cz]);
    }
  }
  addPart(base, createChamferedBoxGeometry(1.16, 0.028, 0.036, 0.004, 1), mats.officeSlateSteel, 'WB_CrossBrace', [0, 0.12, 0]);
  root.add(base);

  // 2. Twin Vertical Uprights + Clamp Knobs
  const posts = new THREE.Group();
  posts.name = 'Easel_Side_Posts';
  for (const sx of [-0.58, 0.58]) {
    addPart(posts, createChamferedBoxGeometry(0.034, 1.32, 0.036, 0.004, 1), mats.officeSlateSteel, `WB_Post_${sx}`, [sx, 0.74, 0]);
    const axle = createLathedBeveledCylinder(0.008, 0.048, 0.001, 14);
    axle.translate(0, -0.024, 0);
    axle.rotateZ(Math.PI * 0.5);
    addPart(posts, axle, mats.chromeHardware, `WB_PivotAxle_${sx}`, [sx - Math.sign(sx) * 0.012, 1.32, 0]);
    const knob = createLathedBeveledCylinder(0.022, 0.024, 0.003, 16);
    knob.translate(0, -0.012, 0);
    knob.rotateZ(Math.PI * 0.5);
    addPart(posts, knob, mats.polymerBlack, `WB_PivotKnob_${sx}`, [sx + Math.sign(sx) * 0.022, 1.32, 0]);
  }
  root.add(posts);

  // 3. Reversible Magnetic Whiteboard Panel (pivots on horizontal axis at y=1.32)
  const panel = new THREE.Group();
  panel.name = 'Whiteboard_Magnetic_Panel';
  panel.position.set(0, 1.32, 0);
  addPart(panel, createHollowBeveledFrameGeometry(1.12, 0.84, 0.032, 0.024, 0.004), mats.brushedAluminum, 'WB_AlumFrame', [0, 0, 0]);
  addPart(panel, createChamferedBoxGeometry(1.07, 0.79, 0.018, 0.002, 1), mats.whiteHdpe, 'WB_Core', [0, 0, 0]);
  addPart(panel, createBeveledDecalCardGeometry(1.05, 0.77, 0.002, 0.001), mats.officeWhiteboardMat, 'WB_Front_Schedule', [0, 0, 0.010]);
  addPart(panel, createBeveledDecalCardGeometry(1.05, 0.77, 0.002, 0.001), mats.officeWhiteboardMat, 'WB_Rear_Schedule', [0, 0, -0.010], [0, Math.PI, 0]);
  root.add(panel);

  hingedParts.push({
    group: panel,
    axis: 'x',
    closedRad: 0,
    openRad: 0.42,
    closedPos: panel.position.clone(),
  });

  // 4. Aluminum Marker Tray & Colored Markers + Magnetic Eraser (attached directly to board frame)
  const tray = new THREE.Group();
  tray.name = 'Marker_Tray_And_Pens';
  addPart(tray, createChamferedBoxGeometry(0.68, 0.014, 0.056, 0.002, 1), mats.brushedAluminum, 'WB_MarkerTray', [0, -0.412, 0.036]);
  if (options.showReferenceContext) {
    const markerMats = [mats.pushButtonRed, mats.pushButtonBlue, mats.polymerBlack];
    for (let m = 0; m < 3; m++) {
      const mGeo = createLathedBeveledCylinder(0.008, 0.12, 0.001, 12);
      mGeo.rotateZ(Math.PI * 0.5);
      addPart(tray, mGeo, markerMats[m], `WB_Marker_${m}`, [-0.22 + m * 0.14, -0.397, 0.040]);
    }
    addPart(tray, createChamferedBoxGeometry(0.12, 0.032, 0.042, 0.004, 1), mats.darkAnodizedMetal, 'WB_Eraser', [0.22, -0.391, 0.040]);
  }
  panel.add(tray);

  explodableParts.push({ object: panel, restPos: panel.position.clone(), explodeOffset: new THREE.Vector3(0, 0.15, 0) });
  return root;
}

/**
 * #80 Backroom Corkboard & Key Lockbox (1.12 x 0.76 x 0.14m)
 */
export function buildWallCorkboardKeyrack(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_80_Corkboard_KeyRack';

  // 1. Left Framed Corkboard (x=-0.22, w=0.66, h=0.46) seated on low display base/wall bracket
  const frame = new THREE.Group();
  frame.name = 'Corkboard_Walnut_Frame';
  addPart(frame, createHollowBeveledFrameGeometry(0.68, 0.48, 0.026, 0.028, 0.004), mats.walnutWood, 'Cork_Frame', [-0.20, 0.38, -0.02]);
  addPart(frame, createChamferedBoxGeometry(0.63, 0.43, 0.014, 0.002, 1), mats.palletWood, 'Cork_Backboard', [-0.20, 0.38, -0.025]);
  // Wall mounting rail behind both assemblies (grounded cleanly with subtle bottom stand lip at y=0 for studio preview)
  addPart(frame, createChamferedBoxGeometry(1.08, 0.024, 0.12, 0.003, 1), mats.officeSlateSteel, 'Studio_Display_Plinth', [0, 0.012, 0]);
  addPart(frame, createChamferedBoxGeometry(1.06, 0.56, 0.014, 0.002, 1), mats.darkAnodizedMetal, 'Wall_Mount_Backplate', [0, 0.30, -0.042]);
  root.add(frame);

  const cork = new THREE.Group();
  cork.name = 'Pinned_Notices_Cork';
  addPart(cork, createBeveledDecalCardGeometry(0.62, 0.42, 0.004, 0.001), mats.officeCorkboardMat, 'Cork_Notices_Face', [-0.20, 0.38, -0.016]);
  // 3D colored pushpins tacked into notices & sticky note
  for (const [px, py, pm] of [
    [-0.37, 0.52, mats.pushButtonRed],
    [-0.19, 0.50, mats.pushButtonBlue],
    [0.01, 0.45, mats.toolSafetyYellow],
    [-0.38, 0.25, mats.pushButtonGreen],
  ] as const) {
    addPart(cork, createLathedBeveledCylinder(0.006, 0.010, 0.001, 10), pm, `Cork_Pushpin_${px}`, [px, py, -0.009], [Math.PI * 0.5, 0, 0]);
  }
  root.add(cork);

  // 2. Right Hinged Glass-Front Steel Key Lockbox (x=+0.34, w=0.34, h=0.46, d=0.09)
  const keyBox = new THREE.Group();
  keyBox.name = 'KeyCabinet_Steel_Box';
  keyBox.position.set(0.34, 0.38, -0.005);
  addPart(keyBox, createChamferedBoxGeometry(0.34, 0.46, 0.016, 0.002, 1), mats.officeSlateSteel, 'KeyBox_Back', [0, 0, -0.036]);
  for (const sx of [-0.16, 0.16]) {
    addPart(keyBox, createChamferedBoxGeometry(0.018, 0.46, 0.088, 0.003, 1), mats.officeSlateSteel, `KeyBox_Side_${sx}`, [sx, 0, 0]);
  }
  for (const sy of [-0.22, 0.22]) {
    addPart(keyBox, createChamferedBoxGeometry(0.34, 0.018, 0.088, 0.003, 1), mats.officeSlateSteel, `KeyBox_Cap_${sy}`, [0, sy, 0]);
  }
  // 2 horizontal hook rails + individual brass hook pins
  for (const hy of [-0.04, 0.12]) {
    addPart(keyBox, createChamferedBoxGeometry(0.28, 0.016, 0.012, 0.002, 1), mats.brushedAluminum, `Key_HookBar_${hy}`, [0, hy, -0.02]);
    for (let col = 0; col < 4; col++) {
      addPart(keyBox, createLathedBeveledCylinder(0.003, 0.012, 0.001, 8), mats.brassLock, `Key_HookPin_${hy}_${col}`, [-0.10 + col * 0.066, hy, -0.016], [Math.PI * 0.5, 0, 0]);
    }
  }
  root.add(keyBox);

  // Hinged Steel + Glass KeyBox Front Door w/ Piano Hinges
  const door = new THREE.Group();
  door.name = 'KeyBox_GlassDoor_Hinge';
  door.position.set(0.17, 0.38, 0.042);
  for (const hy of [-0.14, 0.14]) {
    addPart(door, createLathedBeveledCylinder(0.006, 0.036, 0.001, 12), mats.chromeHardware, `KeyDoor_HingeBarrel_${hy}`, [0, hy - 0.018, 0]);
  }
  addPart(door, createHollowBeveledFrameGeometry(0.34, 0.46, 0.016, 0.032, 0.003), mats.officeSlateSteel, 'KeyDoor_Frame', [0.17, 0, 0]);
  addPart(door, createBeveledGlassPanelGeometry(0.275, 0.395, 0.005), mats.temperedGlass, 'KeyDoor_Glass', [0.17, 0, 0], [0, 0, 0], false, false);
  const lock = buildCamLockAssembly(mats, 'KeyDoor_CamLock', 0.008, 0.014);
  lock.position.set(0.315, 0, 0.006);
  door.add(lock);
  root.add(door);

  hingedParts.push({
    group: door,
    axis: 'y',
    closedRad: 0,
    openRad: -1.65,
    closedPos: door.position.clone(),
  });

  // 3. Hooked Store & Safe Keys w/ Brass Rings & Colored Tags
  if (options.showReferenceContext) {
    const keys = new THREE.Group();
    keys.name = 'Hooked_Store_Keys';
    const tagMats = [mats.toolSafetyYellow, mats.pushButtonRed, mats.pushButtonBlue, mats.ledGreenActive];
    for (let row = 0; row < 2; row++) {
      const hy = row === 0 ? 0.50 : 0.34;
      for (let col = 0; col < 4; col++) {
        const kx = 0.24 + col * 0.066;
        addPart(keys, createHollowLathedCylinder(0.007, 0.0045, 0.003, 0.001, 12), mats.chromeHardware, `KeyRing_${row}_${col}`, [kx, hy - 0.007, -0.017], [Math.PI * 0.5, 0, 0]);
        addPart(keys, createChamferedBoxGeometry(0.024, 0.036, 0.004, 0.001, 1), tagMats[(row * 4 + col) % 4], `KeyTag_${row}_${col}`, [kx, hy - 0.028, -0.018]);
        addPart(keys, createChamferedBoxGeometry(0.008, 0.034, 0.003, 0.001, 1), mats.brassLock, `KeyBlade_${row}_${col}`, [kx, hy - 0.062, -0.018]);
      }
    }
    root.add(keys);
    explodableParts.push({ object: keys, restPos: keys.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.14) });
  }

  for (const bx of [-0.46, 0.46]) {
    const b = buildHexBolt(mats, `Mount_Bolt_${bx}`, 0.005, 0.004);
    b.rotation.x = Math.PI * 0.5;
    b.position.set(bx, 0.56, -0.032);
    frame.add(b);
  }

  return root;
}
