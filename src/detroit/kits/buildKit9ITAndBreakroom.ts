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
  createBeverageBottleGeometry,
  createBeverageCanGeometry,
  createBullnoseCountertopGeometry,
  createChamferedBoxGeometry,
  createCurvedWireGeometry,
  createErgonomicMouseGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createPistolGripGeometry,
  createShoulderedBottleGeometry,
  createSwivelCasterForkGeometry,
  createTaperedLeverHandleGeometry,
  createTubularHandleGeometry,
  finalizePbrGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import { addCashBundle } from './buildKit9BackOffice';

/**
 * #88 12U Wall-Mount Server & Network Rack (0.60 x 0.72 x 0.48m)
 */
export function buildWallServerNetworkRack(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_88_Wall_ServerRack';

  // 1. Perforated Matte-Black Steel 12U Cabinet (grounded y=0..0.72)
  const cab = new THREE.Group();
  cab.name = 'Rack_Steel_Cabinet';
  addPart(cab, createChamferedBoxGeometry(0.60, 0.028, 0.46, 0.004, 1), mats.darkAnodizedMetal, 'Rack_Bottom', [0, 0.014, 0]);
  addPart(cab, createChamferedBoxGeometry(0.60, 0.028, 0.46, 0.004, 1), mats.darkAnodizedMetal, 'Rack_Top', [0, 0.706, 0]);
  addPart(cab, createChamferedBoxGeometry(0.60, 0.70, 0.024, 0.004, 1), mats.officeSlateSteel, 'Rack_BackWall', [0, 0.36, -0.218]);
  for (const sx of [-0.288, 0.288]) {
    addPart(cab, createChamferedBoxGeometry(0.024, 0.68, 0.44, 0.004, 1), mats.officeSlateSteel, `Rack_Side_${sx}`, [sx, 0.36, -0.005]);
  }
  // Vertical 19-inch mounting rails anchored into bottom and top enclosure plates
  for (const rx of [-0.245, 0.245]) {
    addPart(cab, createChamferedBoxGeometry(0.024, 0.68, 0.020, 0.002, 1), mats.brushedAluminum, `Rack_19Inch_Rail_${rx}`, [rx, 0.36, 0.145]);
  }
  // Top cooling fan grille slots
  addPart(cab, createChamferedBoxGeometry(0.32, 0.008, 0.16, 0.002, 1), mats.polymerBlack, 'Rack_FanTopGrille', [0, 0.721, -0.04]);
  root.add(cab);

  // 2. 24-Port Patch Panel + Cat6 Jumpers
  const patch = new THREE.Group();
  patch.name = 'PatchPanel_24Port';
  addPart(patch, createChamferedBoxGeometry(0.49, 0.055, 0.06, 0.003, 1), mats.polymerBlack, 'Patch_Chassis', [0, 0.56, 0.12]);
  for (let p = 0; p < 12; p++) {
    const px = -0.17 + p * 0.031;
    const cableMat = p % 3 === 0 ? mats.ledBlueActive : p % 3 === 1 ? mats.toolSafetyYellow : mats.beverageEnergyCyan;
    addPart(patch, createChamferedBoxGeometry(0.014, 0.012, 0.012, 0.001, 1), mats.brushedAluminum, `RJ45_Jack_${p}`, [px, 0.56, 0.152]);
    addPart(
      patch,
      createCurvedWireGeometry(
        [
          [px, 0.56, 0.155],
          [px, 0.545, 0.184 + (p % 2) * 0.010],
          [px, 0.495, 0.192 + (p % 2) * 0.012],
          [px, 0.455, 0.160],
        ],
        0.0034,
        14,
        6,
      ),
      cableMat,
      `Cat6_PatchLoop_${p}`,
    );
  }
  root.add(patch);

  // 3. Managed 1U Switch & Rackmount Firewall Router Blades
  const blades = new THREE.Group();
  blades.name = 'Switch_And_Router_Blades';
  const ledGrp = new THREE.Group();
  ledGrp.name = 'Blinking_Link_LEDs';
  for (const [by, bh, label] of [
    [0.44, 0.062, 'Managed_PoE_Switch'],
    [0.32, 0.075, 'Business_Firewall_Router'],
    [0.16, 0.115, 'Rack_UPS_PowerUnit'],
  ] as const) {
    addPart(blades, createChamferedBoxGeometry(0.49, bh, 0.28, 0.004, 2), mats.officeSlateSteel, label, [0, by, 0.015]);
    addPart(blades, createChamferedBoxGeometry(0.46, bh * 0.72, 0.008, 0.002, 1), mats.darkAnodizedMetal, `${label}_Faceplate`, [0, by, 0.157]);
  }
  for (let i = 0; i < 10; i++) {
    const lx = -0.16 + i * 0.032;
    addPart(
      ledGrp,
      createChamferedBoxGeometry(0.010, 0.006, 0.004, 0.0005, 1),
      options.switchesActive ? (i % 3 === 0 ? mats.ledAmberActive : mats.ledGreenActive) : mats.ledDimIdle,
      `Switch_LED_${i}`,
      [lx, 0.445, 0.162],
    );
  }
  addPart(
    ledGrp,
    createLathedBeveledCylinder(0.006, 0.004, 0.001, 10),
    options.switchesActive ? mats.ledGreenActive : mats.ledRedActive,
    'UPS_Status_LED',
    [0.18, 0.16, 0.162],
    [Math.PI * 0.5, 0, 0],
  );
  root.add(blades);
  root.add(ledGrp);

  // 4. Hinged Smoked-Glass Front Door (`Rack_GlassDoor_Hinge`)
  const door = new THREE.Group();
  door.name = 'Rack_GlassDoor_Hinge';
  door.position.set(-0.295, 0.36, 0.232);
  addPart(door, createHollowBeveledFrameGeometry(0.59, 0.69, 0.022, 0.056, 0.004), mats.darkAnodizedMetal, 'GlassDoor_Frame', [0.295, 0, 0]);
  addPart(door, createBeveledGlassPanelGeometry(0.48, 0.58, 0.007), mats.temperedGlass, 'GlassDoor_Pane', [0.295, 0, 0], [0, 0, 0], false, false);
  const lock = buildCamLockAssembly(mats, 'Rack_Door_CamLock', 0.009, 0.014);
  lock.position.set(0.555, 0, 0.012);
  door.add(lock);
  root.add(door);

  hingedParts.push({
    group: door,
    axis: 'y',
    closedRad: 0,
    openRad: -1.75,
    closedPos: door.position.clone(),
  });
  explodableParts.push(
    { object: door, restPos: door.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.20) },
    { object: blades, restPos: blades.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.14) },
  );

  return root;
}

/**
 * #89 16-Channel CCTV NVR Recorder & Monitor (0.56 x 0.62 x 0.42m)
 */
export function buildCctvNvrDvrTower(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_89_CCTV_NVR_Station';

  // 1. Heavy Steel Wall Shelf Bracket (grounded bottom at y=0..0.28)
  const shelf = new THREE.Group();
  shelf.name = 'Wall_Equipment_Shelf';
  addPart(shelf, createChamferedBoxGeometry(0.54, 0.28, 0.018, 0.003, 1), mats.darkAnodizedMetal, 'Shelf_WallPlate', [0, 0.14, -0.19]);
  for (const bx of [-0.21, 0.21]) {
    addPart(shelf, createChamferedBoxGeometry(0.022, 0.18, 0.24, 0.003, 1), mats.officeSlateSteel, `Shelf_Gusset_${bx}`, [bx, 0.09, -0.07]);
  }
  addPart(shelf, createChamferedBoxGeometry(0.56, 0.022, 0.40, 0.004, 2), mats.officeSlateSteel, 'Shelf_Steel_Deck', [0, 0.19, 0]);
  root.add(shelf);

  // 2. 16-Channel NVR Security Hard-Drive Recorder Box (y=0.201..0.295)
  const nvr = new THREE.Group();
  nvr.name = 'CCTV_NVR_Recorder_Box';
  nvr.position.set(0, 0.201, 0.01);
  addPart(nvr, createChamferedBoxGeometry(0.44, 0.088, 0.32, 0.005, 2), mats.polymerBlack, 'NVR_Chassis', [0, 0.044, 0]);
  addPart(nvr, createChamferedBoxGeometry(0.42, 0.074, 0.014, 0.003, 1), mats.darkAnodizedMetal, 'NVR_Lock_Faceplate', [0, 0.044, 0.162]);
  // Two front hot-swap HDD bay bezels + vent grille & tactile transport buttons
  for (let bay = 0; bay < 2; bay++) {
    addPart(nvr, createChamferedBoxGeometry(0.11, 0.032, 0.006, 0.001, 1), mats.officeSlateSteel, `NVR_HddBay_${bay}`, [-0.07 + bay * 0.125, 0.036, 0.170]);
    addPart(nvr, createChamferedBoxGeometry(0.085, 0.006, 0.003, 0.0005, 1), mats.polymerBlack, `NVR_HddLatch_${bay}`, [-0.07 + bay * 0.125, 0.028, 0.173]);
  }
  addPart(nvr, createChamferedBoxGeometry(0.022, 0.014, 0.006, 0.001, 1), mats.pushButtonRed, 'NVR_RecBtn', [0.125, 0.034, 0.170]);
  const cam = buildCamLockAssembly(mats, 'NVR_KeyLock', 0.007, 0.010);
  cam.position.set(0.175, 0.044, 0.170);
  nvr.add(cam);
  // Coax camera pigtail cables running smoothly from rear NVR BNC ports to wall plate
  for (let c = 0; c < 3; c++) {
    const cx = -0.12 + c * 0.04;
    addPart(
      nvr,
      createCurvedWireGeometry(
        [
          [cx, 0.044, -0.158],
          [cx, 0.038, -0.188],
          [cx, 0.068, -0.200],
          [cx, 0.105, -0.198],
        ],
        0.0032,
        14,
        6,
      ),
      mats.wireBlack,
      `NVR_BncLead_${c}`,
    );
  }
  root.add(nvr);

  // 3. Status LEDs Array on NVR Front
  const leds = new THREE.Group();
  leds.name = 'NVR_Status_LEDs';
  for (let i = 0; i < 4; i++) {
    addPart(
      leds,
      createChamferedBoxGeometry(0.016, 0.008, 0.004, 0.0005, 1),
      options.switchesActive ? (i === 1 ? mats.ledRedActive : mats.ledGreenActive) : mats.ledDimIdle,
      `NVR_LED_${i}`,
      [-0.14 + i * 0.028, 0.264, 0.174],
    );
  }
  root.add(leds);

  // 4. 22" Security Quad-Cam Display Monitor Mounted Above NVR
  const monitor = new THREE.Group();
  monitor.name = 'CCTV_QuadCam_Monitor';
  monitor.position.set(0, 0.455, -0.04);
  addPart(monitor, createChamferedBoxGeometry(0.18, 0.012, 0.14, 0.003, 1), mats.darkAnodizedMetal, 'CCTV_StandBase', [0, -0.16, 0.02]);
  addPart(monitor, createChamferedBoxGeometry(0.036, 0.17, 0.022, 0.003, 1), mats.darkAnodizedMetal, 'CCTV_StandNeck', [0, -0.075, -0.01]);
  addPart(monitor, createChamferedBoxGeometry(0.084, 0.084, 0.014, 0.003, 1), mats.darkAnodizedMetal, 'CCTV_VesaHub', [0, -0.01, -0.015]);
  addPart(monitor, createChamferedBoxGeometry(0.50, 0.315, 0.020, 0.004, 2), mats.polymerBlack, 'CCTV_DisplayBezel');
  addPart(
    monitor,
    createBeveledDecalCardGeometry(0.47, 0.285, 0.002, 0.001),
    options.switchesActive ? mats.officeCctvScreenMat : mats.consolePianoBlack,
    'CCTV_ScreenFeed',
    [0, 0, 0.011],
  );
  root.add(monitor);

  if (options.showReferenceContext) {
    const usb = new THREE.Group();
    usb.name = 'Backup_USB_And_Mouse';
    addPart(usb, createChamferedBoxGeometry(0.016, 0.008, 0.045, 0.002, 1), mats.brushedAluminum, 'Evidence_USB_Drive', [-0.11, 0.245, 0.195]);
    addPart(usb, createErgonomicMouseGeometry(0.056, 0.028, 0.095), mats.polymerBlack, 'NVR_Control_Mouse', [0.23, 0.201, 0.11]);
    addPart(usb, createLathedBeveledCylinder(0.0035, 0.010, 0.001, 10), mats.brushedAluminum, 'NVR_Mouse_Wheel', [0.23, 0.219, 0.082], [0, 0, Math.PI * 0.5]);
    root.add(usb);
  }

  explodableParts.push(
    { object: monitor, restPos: monitor.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0) },
    { object: nvr, restPos: nvr.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.16) },
  );

  return root;
}

/**
 * #90 Commercial Floor Server & UPS Battery Rack (0.64 x 1.24 x 0.68m)
 */
export function buildFloorUpsBatteryRack(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_90_Floor_UPS_Rack';

  // 1. Heavy 24U Floor-Standing Rack Frame on Casters
  const frame = new THREE.Group();
  frame.name = 'FloorRack_Main_Frame';
  const rackForkGeo = createSwivelCasterForkGeometry(0.022, 0.024, 0.018, 0.024);
  for (const cx of [-0.26, 0.26]) {
    for (const cz of [-0.26, 0.26]) {
      const rw = createLathedBeveledCylinder(0.018, 0.022, 0.002, 14);
      rw.translate(0, -0.011, 0);
      rw.rotateZ(Math.PI * 0.5);
      addPart(frame, rw, mats.polymerBlack, `Rack_Caster_${cx}_${cz}`, [cx, 0.018, cz]);
      addPart(frame, rackForkGeo, mats.darkAnodizedMetal, `Rack_CasterFork_${cx}_${cz}`, [cx, 0.018, cz]);
      addPart(frame, createLathedBeveledCylinder(0.008, 0.012, 0.001, 10), mats.chromeHardware, `Rack_CasterStem_${cx}_${cz}`, [cx, 0.036, cz]);
    }
  }
  addPart(frame, createChamferedBoxGeometry(0.64, 0.036, 0.66, 0.005, 2), mats.darkAnodizedMetal, 'FloorRack_BaseDeck', [0, 0.062, 0]);
  addPart(frame, createChamferedBoxGeometry(0.64, 0.036, 0.66, 0.005, 2), mats.darkAnodizedMetal, 'FloorRack_TopDeck', [0, 1.222, 0]);
  addPart(frame, createChamferedBoxGeometry(0.62, 1.15, 0.024, 0.004, 1), mats.officeSlateSteel, 'FloorRack_BackPanel', [0, 0.64, -0.318]);
  for (const sx of [-0.308, 0.308]) {
    addPart(frame, createChamferedBoxGeometry(0.024, 1.15, 0.64, 0.004, 1), mats.officeSlateSteel, `FloorRack_Side_${sx}`, [sx, 0.64, 0]);
  }
  for (const rx of [-0.278, 0.278]) {
    addPart(frame, createChamferedBoxGeometry(0.038, 1.13, 0.024, 0.002, 1), mats.brushedAluminum, `FloorRack_19InPost_${rx > 0 ? 'R' : 'L'}`, [rx, 0.64, 0.225]);
  }
  root.add(frame);

  // 2. Server Blades Array (3 x 2U Blades) with rackmount ears bolted onto 19-inch vertical posts
  const blades = new THREE.Group();
  blades.name = 'Server_Blades_Array';
  for (let b = 0; b < 3; b++) {
    const by = 0.72 + b * 0.145;
    addPart(blades, createChamferedBoxGeometry(0.52, 0.11, 0.48, 0.004, 2), mats.officeSlateSteel, `Server_2U_Blade_${b}`, [0, by, -0.02]);
    addPart(blades, createChamferedBoxGeometry(0.49, 0.09, 0.014, 0.002, 1), mats.polymerBlack, `Server_DriveBays_${b}`, [0, by, 0.225]);
    for (const sx of [-1, 1]) {
      addPart(blades, createChamferedBoxGeometry(0.056, 0.098, 0.012, 0.002, 1), mats.brushedAluminum, `Server_BladeEar_${b}_${sx > 0 ? 'R' : 'L'}`, [sx * 0.268, by, 0.225]);
    }
    // Drive caddy handles + asset ID tag strip
    for (let d = 0; d < 4; d++) {
      addPart(blades, createChamferedBoxGeometry(0.072, 0.042, 0.006, 0.001, 1), mats.darkAnodizedMetal, `Blade_${b}_Caddy_${d}`, [-0.15 + d * 0.095, by - 0.008, 0.233]);
      addPart(
        blades,
        createChamferedBoxGeometry(0.012, 0.008, 0.004, 0.0005, 1),
        options.switchesActive ? (d === 0 ? mats.ledBlueActive : mats.ledGreenActive) : mats.ledDimIdle,
        `Blade_${b}_LED_${d}`,
        [-0.16 + d * 0.095, by + 0.026, 0.234],
      );
    }
    addPart(blades, createBeveledDecalCardGeometry(0.046, 0.018, 0.002, 0.001), mats.officeNetworkTagMat, `Blade_${b}_AssetTag`, [0.20, by + 0.02, 0.234]);
  }
  root.add(blades);

  // 3. Heavy 3000VA UPS Battery Pack Unit at Bottom (resting on FloorRack_BaseDeck via heavy support feet)
  const ups = new THREE.Group();
  ups.name = 'UPS_Battery_Pack_3000VA';
  addPart(ups, createChamferedBoxGeometry(0.52, 0.22, 0.50, 0.006, 2), mats.polymerBlack, 'UPS_Chassis', [0, 0.22, -0.01]);
  for (const fx of [-0.21, 0.21]) {
    for (const fz of [-0.19, 0.17]) {
      addPart(ups, createChamferedBoxGeometry(0.044, 0.036, 0.044, 0.002, 1), mats.darkAnodizedMetal, `UPS_DeckFoot_${fx}_${fz}`, [fx, 0.096, fz]);
    }
  }
  addPart(ups, createChamferedBoxGeometry(0.44, 0.042, 0.012, 0.002, 1), mats.darkAnodizedMetal, 'UPS_VentBand', [0, 0.16, 0.240]);
  addPart(ups, createChamferedBoxGeometry(0.11, 0.056, 0.008, 0.002, 1), mats.darkAnodizedMetal, 'UPS_LcdBezel', [-0.12, 0.24, 0.241]);
  addPart(
    ups,
    createBeveledDecalCardGeometry(0.088, 0.036, 0.002, 0.001),
    options.switchesActive ? mats.ledBlueActive : mats.consolePianoBlack,
    'UPS_Load_LCD',
    [-0.12, 0.24, 0.246],
  );
  addPart(
    ups,
    createBeveledDecalCardGeometry(0.088, 0.036, 0.002, 0.001),
    options.switchesActive ? mats.ledGreenActive : mats.ledRedActive,
    'UPS_Charge_Bar',
    [0.14, 0.24, 0.242],
  );
  addPart(ups, createChamferedBoxGeometry(0.020, 0.020, 0.008, 0.002, 1), mats.pushButtonGreen, 'UPS_PowerBtn', [0.02, 0.24, 0.242]);
  root.add(ups);

  // 4. Hinged Perforated Mesh Front Door (`FloorRack_MeshDoor_Hinge`)
  const door = new THREE.Group();
  door.name = 'FloorRack_MeshDoor_Hinge';
  door.position.set(-0.31, 0.64, 0.33);
  addPart(door, createHollowBeveledFrameGeometry(0.62, 1.13, 0.024, 0.055, 0.004), mats.darkAnodizedMetal, 'MeshDoor_Frame', [0.31, 0, 0]);
  addPart(door, createChamferedBoxGeometry(0.51, 1.02, 0.006, 0.001, 1), mats.officeMeshCharcoal, 'MeshDoor_PerforatedScreen', [0.31, 0, 0]);
  const lock = buildCamLockAssembly(mats, 'FloorRack_Lock', 0.010, 0.014);
  lock.position.set(0.585, 0, 0.010);
  door.add(lock);
  root.add(door);

  hingedParts.push({
    group: door,
    axis: 'y',
    closedRad: 0,
    openRad: -1.80,
    closedPos: door.position.clone(),
  });
  explodableParts.push(
    { object: door, restPos: door.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.24) },
    { object: ups, restPos: ups.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.16) },
  );

  return root;
}

/**
 * #91 Backroom Barcode & Shipping Label Station (0.48 x 0.32 x 0.36m)
 */
export function buildThermalReceiptLabelStation(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_91_Shipping_Label_Station';

  // 1. Printer Metal Base Chassis (shifted slightly left)
  const base = new THREE.Group();
  base.name = 'Printer_Metal_Base';
  base.position.set(-0.08, 0, 0);
  addPart(base, createChamferedBoxGeometry(0.24, 0.11, 0.30, 0.008, 2), mats.officeSlateSteel, 'Printer_LowerBody', [0, 0.056, 0]);
  addPart(base, createChamferedBoxGeometry(0.244, 0.010, 0.304, 0.002, 1), mats.polymerBlack, 'Printer_RubberSkirt', [0, 0.008, 0]);
  addPart(base, createChamferedBoxGeometry(0.14, 0.014, 0.036, 0.002, 1), mats.brushedAluminum, 'Thermal_Peel_Bar', [0, 0.105, 0.145]);
  addPart(base, createChamferedBoxGeometry(0.105, 0.003, 0.14, 0.001, 1), mats.officePaperWhite, 'Printed_Shipping_Label', [0, 0.088, 0.185], [0.22, 0, 0]);
  addPart(
    base,
    createBeveledDecalCardGeometry(0.092, 0.124, 0.002, 0.001),
    mats.receivingLabelMat,
    'Printed_Shipping_Barcode',
    [0, 0.0905, 0.1855],
    [-Math.PI * 0.5 + 0.22, 0, 0],
  );
  root.add(base);

  // 2. Interior White Thermal Label Roll w/ Brown Cardboard Core
  const roll = new THREE.Group();
  roll.name = 'Label_Roll_Core';
  roll.position.set(-0.08, 0.135, -0.02);
  const rGeo = createHollowLathedCylinder(0.056, 0.023, 0.105, 0.002, 22);
  rGeo.translate(0, -0.0525, 0);
  rGeo.rotateZ(Math.PI * 0.5);
  addPart(roll, rGeo, mats.officePaperWhite, 'Thermal_Label_Roll');
  const rCoreGeo = createHollowLathedCylinder(0.023, 0.017, 0.110, 0.001, 18);
  rCoreGeo.translate(0, -0.055, 0);
  rCoreGeo.rotateZ(Math.PI * 0.5);
  addPart(roll, rCoreGeo, mats.cardboardCarton, 'Thermal_Roll_CardboardCore');
  root.add(roll);

  // 3. Hinged Clamshell Printer Cover (`Printer_Cover_Hinge`)
  const cover = new THREE.Group();
  cover.name = 'Printer_Cover_Hinge';
  cover.position.set(-0.08, 0.112, -0.145);
  addPart(cover, createChamferedBoxGeometry(0.236, 0.115, 0.28, 0.016, 2), mats.polymerBlack, 'Clamshell_Lid', [0, 0.058, 0.142]);
  addPart(cover, createBeveledGlassPanelGeometry(0.12, 0.068, 0.005), mats.temperedGlass, 'Clamshell_MediaWindow', [0, 0.116, 0.125], [Math.PI * 0.5, 0, 0], false, false);
  for (const lx of [-0.118, 0.118]) {
    addPart(cover, createChamferedBoxGeometry(0.010, 0.024, 0.038, 0.002, 1), mats.brushedAluminum, `Clamshell_ReleaseTab_${lx}`, [lx, 0.036, 0.215]);
  }
  addPart(
    cover,
    createChamferedBoxGeometry(0.044, 0.010, 0.020, 0.002, 1),
    mats.pushButtonGreen,
    'Printer_Feed_Button',
    [0.072, 0.116, 0.242],
  );
  addPart(
    cover,
    createLathedBeveledCylinder(0.006, 0.006, 0.001, 12),
    options.switchesActive ? mats.ledGreenActive : mats.ledAmberActive,
    'Printer_Feed_LED',
    [0.032, 0.116, 0.242],
  );
  root.add(cover);

  hingedParts.push({
    group: cover,
    axis: 'x',
    closedRad: 0,
    openRad: -1.15,
    closedPos: cover.position.clone(),
  });

  if (options.showReferenceContext) {
    // 4. Contoured 2D Barcode Scanner in Cradle + Pistol-Grip Packing Tape Gun
    const scanner = new THREE.Group();
    scanner.name = 'Barcode_Scanner_Stand';
    scanner.position.set(0.14, 0, -0.055);
    addPart(scanner, createChamferedBoxGeometry(0.115, 0.016, 0.135, 0.005, 1), mats.polymerBlack, 'Scanner_StandBase', [0, 0.008, 0]);
    addPart(scanner, createLathedBeveledCylinder(0.0065, 0.175, 0.001, 12), mats.brushedAluminum, 'Scanner_Gooseneck', [0, 0.016, -0.035], [0.24, 0, 0]);
    addPart(scanner, createChamferedBoxGeometry(0.044, 0.022, 0.046, 0.004, 1), mats.polymerBlack, 'Scanner_CradleCup', [0, 0.175, 0.005], [0.32, 0, 0]);
    // Contoured pistol grip handle + trigger + rubberized yellow nose shroud
    addPart(scanner, createPistolGripGeometry(0.095, 0.034, 0.028), mats.polymerBlack, 'Scanner_GripHandle', [0, 0.150, -0.008], [-0.30, 0, 0]);
    addPart(scanner, createChamferedBoxGeometry(0.014, 0.026, 0.016, 0.002, 1), mats.toolCrimsonRed, 'Scanner_TriggerBtn', [0, 0.172, 0.014], [-0.20, 0, 0]);
    addPart(scanner, createChamferedBoxGeometry(0.052, 0.042, 0.118, 0.012, 2), mats.polymerBlack, 'Scanner_Head', [0, 0.198, 0.018], [0.35, 0, 0]);
    addPart(scanner, createHollowBeveledFrameGeometry(0.062, 0.050, 0.018, 0.009, 0.003), mats.toolSafetyYellow, 'Scanner_YellowBumper', [0, 0.179, 0.070], [0.35, 0, 0]);
    addPart(scanner, createChamferedBoxGeometry(0.038, 0.024, 0.006, 0.001, 1), options.switchesActive ? mats.ledRedActive : mats.ledDimIdle, 'Scanner_LaserWindow', [0, 0.177, 0.075], [0.35, 0, 0]);
    addPart(
      scanner,
      createCurvedWireGeometry(
        [
          [0, 0.106, -0.022],
          [-0.016, 0.058, -0.042],
          [-0.024, 0.016, -0.052],
          [-0.048, 0.008, -0.068],
        ],
        0.0028,
        14,
        6,
      ),
      mats.wireBlack,
      'Scanner_UsbLead',
    );
    root.add(scanner);

    const tapeGun = new THREE.Group();
    tapeGun.name = 'Tape_Dispenser_Dock';
    tapeGun.position.set(0.145, 0, 0.105);
    // Pistol grip + twin stamped steel frame plates + front wipe roller & chrome blade guard
    addPart(tapeGun, createChamferedBoxGeometry(0.026, 0.088, 0.032, 0.006, 2), mats.polymerBlack, 'TapeGun_Grip', [0, 0.046, -0.058], [0.32, 0, 0]);
    for (const sx of [-0.031, 0.031]) {
      addPart(tapeGun, createChamferedBoxGeometry(0.005, 0.052, 0.125, 0.002, 1), mats.toolCrimsonRed, `TapeGun_SidePlate_${sx}`, [sx, 0.048, 0.006]);
    }
    const roller = createLathedBeveledCylinder(0.014, 0.056, 0.002, 14);
    roller.translate(0, -0.028, 0);
    roller.rotateZ(Math.PI * 0.5);
    addPart(tapeGun, roller, mats.polymerBlack, 'TapeGun_PressRoller', [0, 0.020, 0.068]);
    addPart(tapeGun, createChamferedBoxGeometry(0.058, 0.024, 0.008, 0.001, 1), mats.chromeHardware, 'TapeGun_SerratedBlade', [0, 0.048, 0.070], [-0.35, 0, 0]);
    // Tan packing tape roll with real brown cardboard inner core
    const tRoll = createHollowLathedCylinder(0.050, 0.036, 0.052, 0.002, 22);
    tRoll.translate(0, -0.026, 0);
    tRoll.rotateZ(Math.PI * 0.5);
    addPart(tapeGun, tRoll, mats.tapeTan, 'Packing_Tape_Roll', [0, 0.062, -0.008]);
    const tCore = createHollowLathedCylinder(0.036, 0.030, 0.054, 0.001, 20);
    tCore.translate(0, -0.027, 0);
    tCore.rotateZ(Math.PI * 0.5);
    addPart(tapeGun, tCore, mats.cardboardCarton, 'Tape_CardboardCore', [0, 0.062, -0.008]);
    root.add(tapeGun);

    explodableParts.push({ object: scanner, restPos: scanner.position.clone(), explodeOffset: new THREE.Vector3(0.10, 0.06, 0) });
  }

  return root;
}

/**
 * #92 Employee Punch Timeclock & Card Rack (0.46 x 0.58 x 0.14m)
 */
export function buildTimeclockBiometricKiosk(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_92_Timeclock_CardRack';

  // 1 & 2 & 3. Timeclock Terminal Housing + LCD + RFID/PIN Zone (grounded bottom at y=0..0.56 via steel backboard)
  const housing = new THREE.Group();
  housing.name = 'TimeClock_Housing';
  addPart(housing, createChamferedBoxGeometry(0.46, 0.56, 0.014, 0.003, 1), mats.officeSlateSteel, 'Timeclock_Backplate', [0, 0.28, -0.05]);
  for (const bx of [-0.205, 0.205]) {
    for (const by of [0.028, 0.532]) {
      const bolt = buildHexBolt(mats, `Clock_Bolt_${bx}_${by}`, 0.005, 0.004);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(bx, by, -0.044);
      housing.add(bolt);
    }
  }
  addPart(housing, createChamferedBoxGeometry(0.19, 0.26, 0.058, 0.010, 2), mats.polymerBlack, 'TimeClock_TerminalBody', [-0.11, 0.34, -0.015]);

  const lcd = new THREE.Group();
  lcd.name = 'TimeClock_LCD_Face';
  addPart(
    lcd,
    createBeveledDecalCardGeometry(0.145, 0.088, 0.002, 0.001),
    options.switchesActive ? mats.officeTimeClockMat : mats.consolePianoBlack,
    'TimeClock_Screen',
    [-0.11, 0.405, 0.016],
  );
  addPart(
    lcd,
    createLathedBeveledCylinder(0.005, 0.004, 0.001, 10),
    options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle,
    'TimeClock_StatusLED',
    [-0.045, 0.456, 0.015],
    [Math.PI * 0.5, 0, 0],
  );
  root.add(lcd);

  const keypad = new THREE.Group();
  keypad.name = 'Keypad_RFID_Zone';
  addPart(keypad, createChamferedBoxGeometry(0.135, 0.095, 0.008, 0.002, 1), mats.darkAnodizedMetal, 'Keypad_Plate', [-0.11, 0.295, 0.016]);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      addPart(keypad, createChamferedBoxGeometry(0.018, 0.014, 0.006, 0.001, 1), mats.brushedAluminum, `ClockKey_${r}_${c}`, [-0.148 + c * 0.024, 0.322 - r * 0.024, 0.022]);
    }
  }
  addPart(keypad, createChamferedBoxGeometry(0.070, 0.026, 0.005, 0.001, 1), mats.darkAnodizedMetal, 'RFID_TrimCollar', [-0.11, 0.233, 0.015]);
  addPart(keypad, createChamferedBoxGeometry(0.056, 0.015, 0.005, 0.001, 1), options.switchesActive ? mats.ledBlueActive : mats.ledDimIdle, 'RFID_TapZone', [-0.11, 0.233, 0.018]);
  root.add(housing);
  root.add(keypad);

  if (options.showReferenceContext) {
    // 4 & 5. 8-Pocket Steel Timecard Rack & Stamped Manila Cards (strict Z separation: spine -0.028, cards -0.005, pocket lips +0.004)
    const rack = new THREE.Group();
    rack.name = 'Steel_Timecard_Rack';
    addPart(rack, createChamferedBoxGeometry(0.16, 0.50, 0.022, 0.003, 1), mats.industrialSteelGray, 'Timecard_Spine', [0.12, 0.28, -0.028]);
    for (const rx of [0.048, 0.192]) {
      addPart(rack, createChamferedBoxGeometry(0.010, 0.49, 0.026, 0.002, 1), mats.officeSlateSteel, `Timecard_SideFlange_${rx}`, [rx, 0.28, -0.006]);
    }
    addPart(rack, createBeveledDecalCardGeometry(0.12, 0.022, 0.002, 0.001), mats.officeTimecardHeaderMat, 'Timecard_HeaderLabel', [0.12, 0.512, -0.017]);
    const cards = new THREE.Group();
    cards.name = 'Paper_Timecards_Stack';
    for (let s = 0; s < 8; s++) {
      const sy = 0.088 + s * 0.052;
      addPart(rack, createChamferedBoxGeometry(0.136, 0.036, 0.006, 0.0015, 1), mats.officeSlateSteel, `CardSlot_Pocket_${s}`, [0.12, sy, 0.004]);
      if (s % 2 === 0 || s < 5) {
        addPart(cards, createChamferedBoxGeometry(0.108, 0.066, 0.004, 0.001, 1), mats.officeFolderManila, `TimeCard_${s}`, [0.12, sy + 0.026, -0.005], [0.03, 0, 0]);
        addPart(cards, createChamferedBoxGeometry(0.088, 0.008, 0.002, 0.0005, 1), mats.toolCrimsonRed, `TimeCard_HeaderStripe_${s}`, [0.12, sy + 0.050, -0.002], [0.03, 0, 0]);
      }
    }
    root.add(rack);
    root.add(cards);
    explodableParts.push({ object: rack, restPos: rack.position.clone(), explodeOffset: new THREE.Vector3(0.12, 0, 0) });
  }

  return root;
}

/**
 * #93 Commercial Wi-Fi Router, Fiber ONT & Surge Hub (0.52 x 0.36 x 0.18m)
 */
export function buildWifiRouterModemShelf(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_93_Router_Modem_Board';

  // 1. Galvanized IT Backboard (grounded at y=0..0.36)
  const board = new THREE.Group();
  board.name = 'IT_Steel_Backboard';
  addPart(board, createChamferedBoxGeometry(0.52, 0.36, 0.018, 0.004, 1), mats.industrialSteelGray, 'IT_Backplate', [0, 0.18, -0.07]);
  for (const bx of [-0.23, 0.23]) {
    for (const by of [0.03, 0.33]) {
      const bolt = buildHexBolt(mats, `Board_Bolt_${bx}_${by}`, 0.006, 0.004);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(bx, by, -0.062);
      board.add(bolt);
    }
  }
  root.add(board);

  // 2. Dual-Antenna Commercial Wi-Fi Router
  const router = new THREE.Group();
  router.name = 'DualAntenna_Router';
  router.position.set(-0.11, 0.22, -0.02);
  addPart(router, createChamferedBoxGeometry(0.22, 0.11, 0.044, 0.006, 2), mats.polymerBlack, 'Router_Body');
  addPart(router, createChamferedBoxGeometry(0.18, 0.014, 0.006, 0.001, 1), mats.darkAnodizedMetal, 'Router_VentStrip', [0, 0.040, 0.022]);
  addPart(router, createBeveledDecalCardGeometry(0.068, 0.022, 0.002, 0.001), mats.officeNetworkTagMat, 'Router_MacLabel', [0.055, -0.024, 0.023]);
  for (const ax of [-0.085, 0.085]) {
    addPart(router, createLathedBeveledCylinder(0.006, 0.145, 0.001, 10), mats.polymerBlack, `Router_Antenna_${ax}`, [ax, 0.055, -0.01], [0, 0, ax > 0 ? -0.14 : 0.14]);
  }
  for (let i = 0; i < 4; i++) {
    addPart(
      router,
      createLathedBeveledCylinder(0.004, 0.004, 0.001, 8),
      options.switchesActive ? mats.ledBlueActive : mats.ledDimIdle,
      `Router_LED_${i}`,
      [-0.06 + i * 0.025, 0.016, 0.023],
      [Math.PI * 0.5, 0, 0],
    );
  }
  root.add(router);

  // 3. Fiber Optic ONT Modem
  const ont = new THREE.Group();
  ont.name = 'Fiber_ONT_Modem';
  ont.position.set(0.13, 0.21, -0.025);
  addPart(ont, createChamferedBoxGeometry(0.17, 0.13, 0.036, 0.005, 2), mats.clinicalWhiteEnamel, 'ONT_Chassis');
  addPart(ont, createChamferedBoxGeometry(0.14, 0.020, 0.004, 0.001, 1), mats.officeSlateSteel, 'ONT_Louvers', [0, 0.042, 0.018]);
  addPart(ont, createBeveledDecalCardGeometry(0.072, 0.024, 0.002, 0.001), mats.officeNetworkTagMat, 'ONT_FiberTag', [0, -0.032, 0.019]);
  for (let i = 0; i < 3; i++) {
    addPart(
      ont,
      createChamferedBoxGeometry(0.014, 0.006, 0.004, 0.0005, 1),
      options.switchesActive ? mats.ledGreenActive : mats.ledRedActive,
      `ONT_LED_${i}`,
      [-0.04 + i * 0.032, 0.012, 0.019],
    );
  }
  root.add(ont);

  // 4 & 5. Metal 6-Outlet Yellow Surge Strip w/ Rocker Switch & Patch Harness
  const surge = new THREE.Group();
  surge.name = 'Metal_Surge_Strip';
  addPart(surge, createChamferedBoxGeometry(0.42, 0.052, 0.036, 0.004, 1), mats.toolSafetyYellow, 'Surge_Body', [0, 0.068, -0.04]);
  for (const ex of [-0.222, 0.222]) {
    addPart(surge, createChamferedBoxGeometry(0.026, 0.042, 0.012, 0.002, 1), mats.industrialSteelGray, `Surge_MountEar_${ex}`, [ex, 0.068, -0.054]);
  }
  addPart(surge, createChamferedBoxGeometry(0.024, 0.030, 0.010, 0.002, 1), mats.pushButtonRed, 'Surge_RockerSwitch', [-0.185, 0.068, -0.021]);
  for (let o = 0; o < 6; o++) {
    const ox = -0.12 + o * 0.052;
    addPart(surge, createChamferedBoxGeometry(0.028, 0.028, 0.008, 0.002, 1), mats.polymerBlack, `Outlet_${o}`, [ox, 0.068, -0.020]);
    for (const sx of [-0.006, 0.006]) {
      addPart(surge, createChamferedBoxGeometry(0.003, 0.010, 0.003, 0.0005, 1), mats.chromeHardware, `OutletSlot_${o}_${sx}`, [ox + sx, 0.071, -0.015]);
    }
  }
  root.add(surge);

  const cables = new THREE.Group();
  cables.name = 'Patch_Cables_Harness';
  addPart(
    cables,
    createCurvedWireGeometry(
      [
        [0.13, 0.146, -0.025],
        [0.11, 0.115, -0.042],
        [0.01, 0.120, -0.046],
        [-0.055, 0.145, -0.030],
        [-0.085, 0.165, -0.020],
      ],
      0.0036,
      18,
      7,
    ),
    mats.wireGreen,
    'Fiber_Patch_Cord',
  );
  addPart(
    cables,
    createCurvedWireGeometry(
      [
        [0.085, 0.146, -0.022],
        [0.045, 0.132, -0.032],
        [0.01, 0.120, -0.044],
        [-0.04, 0.130, -0.028],
        [-0.055, 0.165, -0.020],
      ],
      0.0036,
      18,
      7,
    ),
    mats.ledBlueActive,
    'Ethernet_Uplink_Cord',
  );
  addPart(
    cables,
    createCurvedWireGeometry(
      [
        [-0.135, 0.165, -0.020],
        [-0.135, 0.125, -0.044],
        [-0.120, 0.092, -0.042],
      ],
      0.0044,
      14,
      7,
    ),
    mats.wireBlack,
    'Power_Cord_Drop',
  );
  addPart(cables, createChamferedBoxGeometry(0.024, 0.014, 0.016, 0.002, 1), mats.polymerBlack, 'Cable_TieMount', [0.01, 0.12, -0.054]);
  root.add(cables);

  explodableParts.push({ object: router, restPos: router.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.10) });

  return root;
}

/**
 * #94 3-Column Employee Steel Lockers Bank (0.92 x 1.82 x 0.46m)
 */
export function buildEmployeeSteelLockers(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_94_Employee_Lockers';

  // 1. Hollow Triple-Column Locker Carcass (w=0.92, h=1.82, d=0.46)
  const carcass = new THREE.Group();
  carcass.name = 'Lockers_Steel_Carcass';
  addPart(carcass, createChamferedBoxGeometry(0.92, 0.08, 0.44, 0.004, 1), mats.darkAnodizedMetal, 'Locker_PlinthBase', [0, 0.04, 0]);
  addPart(carcass, createChamferedBoxGeometry(0.92, 0.032, 0.46, 0.004, 1), mats.lockerTealBlue, 'Locker_TopRoof', [0, 1.804, 0]);
  addPart(carcass, createChamferedBoxGeometry(0.92, 1.72, 0.022, 0.004, 1), mats.lockerTealBlue, 'Locker_BackWall', [0, 0.94, -0.218]);
  for (const sx of [-0.449, -0.15, 0.15, 0.449]) {
    addPart(carcass, createChamferedBoxGeometry(0.022, 1.72, 0.44, 0.003, 1), mats.lockerTealBlue, `Locker_Wall_${sx}`, [sx, 0.94, 0]);
  }
  // Upper shelf inside center locker + chrome coat hook
  addPart(carcass, createChamferedBoxGeometry(0.28, 0.016, 0.38, 0.002, 1), mats.industrialSteelGray, 'CenterLocker_Shelf', [0, 1.44, -0.02]);
  root.add(carcass);

  // Helper to build a louvered steel locker door
  const buildLockerDoor = (grp: THREE.Group, prefix: string, offsetX: number, numTag: number, includeMirror = false) => {
    addPart(grp, createChamferedBoxGeometry(0.276, 1.68, 0.020, 0.004, 2), mats.lockerTealBlue, `${prefix}_Panel`, [offsetX, 0, 0]);
    addPart(grp, createChamferedBoxGeometry(0.022, 1.48, 0.008, 0.002, 1), mats.darkAnodizedMetal, `${prefix}_InnerRib`, [offsetX, -0.02, -0.012]);
    if (includeMirror) {
      addPart(grp, createChamferedBoxGeometry(0.13, 0.18, 0.004, 0.001, 1), mats.chromeHardware, `${prefix}_DoorMirror`, [offsetX, 0.36, -0.015]);
    }
    for (let v = 0; v < 5; v++) {
      addPart(grp, createChamferedBoxGeometry(0.16, 0.012, 0.006, 0.001, 1), mats.darkAnodizedMetal, `${prefix}_Vent_${v}`, [offsetX, 0.62 - v * 0.032, 0.011]);
    }
    addPart(grp, createChamferedBoxGeometry(0.056, 0.032, 0.005, 0.001, 1), mats.chromeHardware, `${prefix}_NumTag_${numTag}`, [offsetX, 0.74, 0.012]);
    addPart(grp, createChamferedBoxGeometry(0.018, 0.11, 0.022, 0.003, 1), mats.brushedAluminum, `${prefix}_LatchHasp`, [offsetX + 0.108, 0.04, 0.016]);
  };

  // Left & Right closed doors (with hanging brass padlock on right locker)
  const leftDoor = new THREE.Group();
  leftDoor.name = 'Locker_Door_Left';
  leftDoor.position.set(-0.30, 0.94, 0.222);
  buildLockerDoor(leftDoor, 'DoorL', 0, 101);
  root.add(leftDoor);

  const rightDoor = new THREE.Group();
  rightDoor.name = 'Locker_Door_Right';
  rightDoor.position.set(0.30, 0.94, 0.222);
  buildLockerDoor(rightDoor, 'DoorR', 0, 103);
  addPart(rightDoor, createChamferedBoxGeometry(0.032, 0.036, 0.016, 0.003, 1), mats.brassLock, 'DoorR_PadlockBody', [0.108, -0.026, 0.026]);
  const shackleGeo = createTubularHandleGeometry(0.022, 0.020, 0.003);
  shackleGeo.rotateX(-Math.PI * 0.5);
  addPart(rightDoor, shackleGeo, mats.chromeHardware, 'DoorR_PadlockShackle', [0.108, -0.008, 0.026]);
  root.add(rightDoor);

  // Center Hinged Door (`Locker_Door_Mid_Hinge`)
  const midDoor = new THREE.Group();
  midDoor.name = 'Locker_Door_Mid_Hinge';
  midDoor.position.set(-0.142, 0.94, 0.222);
  buildLockerDoor(midDoor, 'DoorMid', 0.142, 102, true);
  root.add(midDoor);

  hingedParts.push({
    group: midDoor,
    axis: 'y',
    closedRad: 0,
    openRad: -1.50,
    closedPos: midDoor.position.clone(),
  });

  if (options.showReferenceContext) {
    const gear = new THREE.Group();
    gear.name = 'Interior_Locker_Gear';
    // Backpack with front pocket, dual shoulder straps & upright top haul loop
    addPart(gear, createChamferedBoxGeometry(0.20, 0.34, 0.15, 0.026, 3), mats.tacticalCordura, 'Employee_Backpack', [0, 0.25, 0.01]);
    addPart(gear, createChamferedBoxGeometry(0.14, 0.06, 0.12, 0.012, 2), mats.polymerBlack, 'Backpack_Pocket', [0, 0.20, 0.095]);
    for (const sx of [-0.055, 0.055]) {
      addPart(gear, createChamferedBoxGeometry(0.032, 0.26, 0.014, 0.003, 1), mats.tacticalWebbing, `Backpack_Strap_${sx}`, [sx, 0.25, -0.072]);
    }
    const topLoopGeo = createTubularHandleGeometry(0.075, 0.026, 0.005);
    topLoopGeo.rotateX(-Math.PI * 0.5);
    addPart(gear, topLoopGeo, mats.tacticalWebbing, 'Backpack_TopLoop', [0, 0.415, -0.02]);
    // Hung safety vest & chrome coat hook inside center bay
    addPart(gear, createChamferedBoxGeometry(0.014, 0.026, 0.042, 0.002, 1), mats.chromeHardware, 'Locker_CoatHook', [-0.04, 1.38, -0.188]);
    addPart(gear, createChamferedBoxGeometry(0.20, 0.38, 0.028, 0.008, 2), mats.toolSafetyYellow, 'Employee_SafetyVest', [-0.04, 1.15, -0.16]);
    addPart(gear, createChamferedBoxGeometry(0.19, 0.026, 0.032, 0.002, 1), mats.brushedAluminum, 'SafetyVest_Stripe', [-0.04, 1.07, -0.16]);
    addCashBundle(gear, mats, 'Locker_Cash_Stash', [0.02, 1.458, 0.04], [0, 0.12, 0]);
    root.add(gear);
    explodableParts.push({ object: gear, restPos: gear.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.25) });
  }

  return root;
}

/**
 * #95 Breakroom Countertop, Sink & Microwave (1.18 x 1.18 x 0.60m)
 */
export function buildBreakroomMicrowaveCounter(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_95_Breakroom_Counter';

  // 1. Base Cabinet Body (w=1.16, h=0.84, d=0.58)
  const cab = new THREE.Group();
  cab.name = 'Breakroom_Base_Cabinet';
  addPart(cab, createChamferedBoxGeometry(1.16, 0.09, 0.52, 0.004, 1), mats.darkAnodizedMetal, 'Cab_ToeKick', [0, 0.045, -0.02]);
  addPart(cab, createChamferedBoxGeometry(1.16, 0.024, 0.56, 0.004, 1), mats.officeSlateSteel, 'Cab_Floor', [0, 0.10, 0]);
  addPart(cab, createChamferedBoxGeometry(1.16, 0.74, 0.024, 0.004, 1), mats.officeSlateSteel, 'Cab_Back', [0, 0.47, -0.268]);
  for (const sx of [-0.568, 0.568]) {
    addPart(cab, createChamferedBoxGeometry(0.024, 0.74, 0.56, 0.004, 1), mats.officeSlateSteel, `Cab_Side_${sx}`, [sx, 0.47, 0]);
  }
  addPart(cab, createChamferedBoxGeometry(1.12, 0.020, 0.48, 0.003, 1), mats.industrialSteelGray, 'Cab_InnerShelf', [0, 0.44, -0.02]);
  // Right trash bag / cleaner jug under sink
  addPart(cab, createShoulderedBottleGeometry(0.060, 0.205, 0.004, 16), mats.whiteHdpe, 'Cleaner_Gallon_Jug', [0.30, 0.112, 0.02]);
  addPart(cab, createLathedBeveledCylinder(0.024, 0.022, 0.002, 14), mats.clinicalLightBlueTrim, 'Cleaner_Gallon_Cap', [0.30, 0.302, 0.02]);
  addPart(cab, createTubularHandleGeometry(0.075, 0.026, 0.006), mats.whiteHdpe, 'Cleaner_Gallon_Grip', [0.354, 0.215, 0.02], [0, Math.PI * 0.5, Math.PI * 0.5]);
  root.add(cab);

  // 2 & 3. Hinged Walnut Double Doors
  const cabPullGeo = createTubularHandleGeometry(0.16, 0.022, 0.005);
  const doorL = new THREE.Group();
  doorL.name = 'Door_Left_Hinge';
  doorL.position.set(-0.555, 0.47, 0.278);
  addPart(doorL, createChamferedBoxGeometry(0.552, 0.71, 0.022, 0.004, 2), mats.walnutWood, 'DoorL_Panel', [0.276, 0, 0]);
  addPart(doorL, cabPullGeo, mats.brushedAluminum, 'DoorL_Handle', [0.51, 0.18, 0.011], [0, 0, Math.PI * 0.5]);
  root.add(doorL);

  const doorR = new THREE.Group();
  doorR.name = 'Door_Right_Hinge';
  doorR.position.set(0.555, 0.47, 0.278);
  addPart(doorR, createChamferedBoxGeometry(0.552, 0.71, 0.022, 0.004, 2), mats.walnutWood, 'DoorR_Panel', [-0.276, 0, 0]);
  addPart(doorR, cabPullGeo, mats.brushedAluminum, 'DoorR_Handle', [-0.51, 0.18, 0.011], [0, 0, Math.PI * 0.5]);
  root.add(doorR);

  hingedParts.push(
    { group: doorL, axis: 'y', closedRad: 0, openRad: -1.65, closedPos: doorL.position.clone() },
    { group: doorR, axis: 'y', closedRad: 0, openRad: 1.65, closedPos: doorR.position.clone() },
  );

  // 4. Stainless Sink Countertop + Backsplash + Gooseneck Chrome Faucet
  const counter = new THREE.Group();
  counter.name = 'Stainless_Sink_Countertop';
  addPart(counter, createBullnoseCountertopGeometry(1.18, 0.038, 0.60, 0.012), mats.brushedAluminum, 'Counter_StainlessTop', [0, 0.859, 0]);
  addPart(counter, createChamferedBoxGeometry(1.18, 0.086, 0.022, 0.004, 1), mats.brushedAluminum, 'Counter_Backsplash', [0, 0.920, -0.288]);
  addPart(counter, createHollowBeveledFrameGeometry(0.40, 0.36, 0.020, 0.032, 0.004), mats.chromeHardware, 'Sink_Rim_Left', [-0.31, 0.880, 0.02], [Math.PI * 0.5, 0, 0]);
  addPart(counter, createChamferedBoxGeometry(0.34, 0.006, 0.30, 0.002, 1), mats.darkAnodizedMetal, 'Sink_BasinFloor', [-0.31, 0.878, 0.02]);
  addPart(counter, createLathedBeveledCylinder(0.032, 0.005, 0.001, 14), mats.chromeHardware, 'Sink_DrainStrainer', [-0.31, 0.881, 0.02]);
  addPart(counter, createLathedBeveledCylinder(0.024, 0.014, 0.003, 16), mats.chromeHardware, 'Faucet_Riser', [-0.31, 0.878, -0.19]);
  addPart(
    counter,
    createCurvedWireGeometry(
      [
        [-0.31, 0.892, -0.19],
        [-0.31, 1.045, -0.188],
        [-0.31, 1.115, -0.135],
        [-0.31, 1.110, -0.065],
        [-0.31, 1.045, -0.022],
      ],
      0.0095,
      20,
      12,
    ),
    mats.chromeHardware,
    'Faucet_Spout',
  );
  addPart(counter, createLathedBeveledCylinder(0.012, 0.016, 0.002, 12), mats.knurledChrome, 'Faucet_AeratorTip', [-0.31, 1.032, -0.022]);
  addPart(counter, createLathedBeveledCylinder(0.020, 0.014, 0.003, 16), mats.chromeHardware, 'Faucet_BaseCollar', [-0.31, 0.878, -0.19]);
  addPart(counter, createLathedBeveledCylinder(0.011, 0.034, 0.002, 14), mats.chromeHardware, 'Faucet_MixerValve', [-0.285, 0.880, -0.19]);
  const faucetLeverGeo = createTaperedLeverHandleGeometry(0.056, 0.014, 0.007, 0.008);
  faucetLeverGeo.rotateX(Math.PI * 0.5);
  addPart(counter, faucetLeverGeo, mats.chromeHardware, 'Faucet_MixerLever', [-0.285, 0.916, -0.19]);
  // Dish soap pump & yellow sponge on rear counter island
  addPart(counter, createBeverageBottleGeometry(0.027, 0.115), mats.beverageEnergyCyan, 'Dish_Soap_Bottle', [-0.015, 0.878, -0.15]);
  addPart(counter, createLathedBeveledCylinder(0.008, 0.022, 0.002, 10), mats.whiteHdpe, 'Dish_Soap_Pump', [-0.015, 0.990, -0.15]);
  addPart(counter, createChamferedBoxGeometry(0.075, 0.024, 0.048, 0.003, 1), mats.toolSafetyYellow, 'Sink_Sponge', [-0.015, 0.890, -0.05], [0, 0.14, 0]);
  root.add(counter);

  // 5. Recessed Stainless Commercial Microwave & Standing Chrome Paper Towel Roll (`showReferenceContext`)
  if (options.showReferenceContext) {
    const micro = new THREE.Group();
    micro.name = 'Stainless_Microwave_Unit';
    micro.position.set(0.33, 0.878, -0.02);
    // Hollow stainless enclosure around dark steel cooking cavity (left side x = -0.22..+0.10) + keypad bay (+0.10..+0.22)
    addPart(micro, createChamferedBoxGeometry(0.44, 0.020, 0.36, 0.004, 1), mats.brushedAluminum, 'Microwave_Bottom', [0, 0.010, 0]);
    addPart(micro, createChamferedBoxGeometry(0.44, 0.024, 0.36, 0.005, 1), mats.brushedAluminum, 'Microwave_Top', [0, 0.268, 0]);
    addPart(micro, createChamferedBoxGeometry(0.44, 0.24, 0.024, 0.004, 1), mats.brushedAluminum, 'Microwave_Back', [0, 0.14, -0.168]);
    addPart(micro, createChamferedBoxGeometry(0.022, 0.24, 0.36, 0.004, 1), mats.brushedAluminum, 'Microwave_LeftWall', [-0.209, 0.14, 0]);
    addPart(micro, createChamferedBoxGeometry(0.12, 0.24, 0.36, 0.005, 1), mats.brushedAluminum, 'Microwave_KeypadBay', [0.16, 0.14, 0]);
    // Recessed cooking cavity interior walls + glowing top bulb + glass turntable + coffee mug
    addPart(micro, createChamferedBoxGeometry(0.29, 0.22, 0.008, 0.001, 1), mats.clinicalWhiteEnamel, 'Microwave_CavityBack', [-0.055, 0.14, -0.150]);
    addPart(micro, createChamferedBoxGeometry(0.29, 0.006, 0.31, 0.001, 1), mats.darkAnodizedMetal, 'Microwave_CavityFloor', [-0.055, 0.022, 0]);
    addPart(
      micro,
      createChamferedBoxGeometry(0.10, 0.012, 0.036, 0.002, 1),
      options.switchesActive ? mats.ledAmberActive : mats.ledDimIdle,
      'Microwave_CavityLamp',
      [-0.055, 0.251, -0.02],
    );
    const platterPivot = new THREE.Group();
    platterPivot.name = 'Microwave_Turntable_Pivot';
    platterPivot.position.set(-0.055, 0.032, 0);
    addPart(platterPivot, createLathedBeveledCylinder(0.056, 0.009, 0.002, 18), mats.darkAnodizedMetal, 'Microwave_TurntableRollerRing', [0, -0.008, 0]);
    addPart(platterPivot, createLathedBeveledCylinder(0.100, 0.008, 0.002, 20), mats.temperedGlass, 'Microwave_Turntable', [0, 0, 0], [0, 0, 0], false, false);
    addPart(platterPivot, createHollowLathedCylinder(0.034, 0.027, 0.082, 0.003, 18), mats.officePaperWhite, 'Microwave_CoffeeMug', [0.022, 0.008, 0.01]);
    const microMugHandle = createTubularHandleGeometry(0.042, 0.018, 0.0045);
    microMugHandle.rotateZ(Math.PI * 0.5);
    microMugHandle.rotateY(Math.PI * 0.5);
    addPart(platterPivot, microMugHandle, mats.officePaperWhite, 'Microwave_MugHandle', [0.050, 0.049, 0.01]);
    addPart(platterPivot, createLathedBeveledCylinder(0.026, 0.004, 0.001, 14), mats.coffeeLiquidDark, 'Microwave_MugCoffee', [0.022, 0.076, 0.01]);
    micro.add(platterPivot);
    // Door frame + clear smoked tempered glass window (reveals turntable & mug inside)
    addPart(micro, createHollowBeveledFrameGeometry(0.29, 0.23, 0.018, 0.026, 0.004), mats.polymerBlack, 'Microwave_WindowFrame', [-0.055, 0.14, 0.180]);
    addPart(
      micro,
      createBeveledGlassPanelGeometry(0.235, 0.175, 0.006),
      mats.temperedGlass,
      'Microwave_DoorGlass',
      [-0.055, 0.14, 0.182],
      [0, 0, 0],
      false,
      false,
    );
    // Keypad panel w/ green LED clock + tactile membrane buttons + start key
    addPart(micro, createChamferedBoxGeometry(0.095, 0.23, 0.014, 0.003, 1), mats.polymerBlack, 'Microwave_Keypad', [0.16, 0.14, 0.180]);
    addPart(
      micro,
      createChamferedBoxGeometry(0.068, 0.028, 0.004, 0.001, 1),
      options.switchesActive ? mats.ledGreenActive : mats.consolePianoBlack,
      'Microwave_ClockLED',
      [0.16, 0.21, 0.188],
    );
    for (let mr = 0; mr < 3; mr++) {
      for (let mc = 0; mc < 3; mc++) {
        addPart(micro, createChamferedBoxGeometry(0.016, 0.013, 0.005, 0.001, 1), mats.brushedAluminum, `MicroBtn_${mr}_${mc}`, [0.136 + mc * 0.024, 0.155 - mr * 0.022, 0.188]);
      }
    }
    addPart(micro, createChamferedBoxGeometry(0.064, 0.018, 0.006, 0.001, 1), mats.pushButtonGreen, 'Microwave_StartBtn', [0.16, 0.068, 0.188]);
    const microH = createTubularHandleGeometry(0.18, 0.024, 0.007);
    microH.rotateZ(Math.PI * 0.5);
    addPart(micro, microH, mats.chromeHardware, 'Microwave_Handle', [0.075, 0.14, 0.187]);
    root.add(micro);

    // Chrome standing paper towel dispenser centered cleanly on counter island between sink & microwave
    const towels = new THREE.Group();
    towels.name = 'Breakroom_PaperTowels_Holder';
    towels.position.set(-0.015, 0.878, 0.10);
    addPart(towels, createLathedBeveledCylinder(0.066, 0.012, 0.003, 18), mats.chromeHardware, 'TowelStand_Base');
    addPart(towels, createLathedBeveledCylinder(0.008, 0.29, 0.002, 12), mats.chromeHardware, 'TowelStand_Rod', [0, 0.012, 0]);
    addPart(towels, createHollowLathedCylinder(0.052, 0.018, 0.25, 0.003, 20), mats.officePaperWhite, 'Breakroom_PaperTowels', [0, 0.014, 0]);
    root.add(towels);
    explodableParts.push({ object: micro, restPos: micro.position.clone(), explodeOffset: new THREE.Vector3(0, 0.15, 0) });
  }

  return root;
}

/**
 * #96 5-Gallon Office Water Cooler Dispenser (0.34 x 1.36 x 0.36m)
 */
export function buildWaterCoolerDispenser(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_96_Water_Cooler';

  // 1. Tower Chassis
  const tower = new THREE.Group();
  tower.name = 'Cooler_Tower_Chassis';
  addPart(tower, createChamferedBoxGeometry(0.32, 0.94, 0.34, 0.014, 2), mats.officeSlateSteel, 'Cooler_Body', [0, 0.47, 0]);
  addPart(tower, createChamferedBoxGeometry(0.30, 0.52, 0.016, 0.004, 1), mats.brushedAluminum, 'Cooler_FrontPanel', [0, 0.45, 0.168]);
  root.add(tower);

  // 2. Recessed Hot/Cold Spigot Alcove + Drip Tray
  const spigot = new THREE.Group();
  spigot.name = 'HotCold_Spigot_Recess';
  addPart(spigot, createChamferedBoxGeometry(0.22, 0.175, 0.010, 0.003, 1), mats.polymerBlack, 'Spigot_Alcove', [0, 0.78, 0.168]);
  addPart(spigot, createHollowBeveledFrameGeometry(0.24, 0.195, 0.030, 0.014, 0.004), mats.polymerBlack, 'Spigot_AlcoveFrame', [0, 0.78, 0.180]);
  addPart(spigot, createChamferedBoxGeometry(0.24, 0.016, 0.068, 0.003, 1), mats.chromeHardware, 'Drip_Grate_Tray', [0, 0.678, 0.194]);
  const coolerPaddleGeo = createTaperedLeverHandleGeometry(0.032, 0.022, 0.015, 0.005);
  coolerPaddleGeo.rotateX(Math.PI * 0.5);
  coolerPaddleGeo.rotateY(-Math.PI * 0.5);
  for (const [sx, sLabel, sMat] of [
    [-0.055, 'Hot', mats.pushButtonRed],
    [0.055, 'Cold', mats.pushButtonBlue],
  ] as Array<[number, string, THREE.MeshStandardMaterial]>) {
    addPart(spigot, createChamferedBoxGeometry(0.030, 0.036, 0.026, 0.004, 2), mats.polymerBlack, `${sLabel}_Spigot_Housing`, [sx, 0.844, 0.184]);
    addPart(spigot, createLathedBeveledCylinder(0.006, 0.020, 0.001, 12), mats.chromeHardware, `${sLabel}_Spigot_Nozzle`, [sx, 0.808, 0.188]);
    addPart(spigot, coolerPaddleGeo, sMat, `${sLabel}_Spigot_Lever`, [sx, 0.834, 0.190], [0.22, 0, 0]);
  }
  addPart(
    spigot,
    createLathedBeveledCylinder(0.005, 0.004, 0.001, 10),
    options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle,
    'Cold_Ready_LED',
    [0.055, 0.90, 0.169],
    [Math.PI * 0.5, 0, 0],
  );
  root.add(spigot);

  // 3. Translucent Aqua 5-Gallon Water Jug Seated on Collar (continuous flared shoulder + grooved ribs)
  const jug = new THREE.Group();
  jug.name = 'Aqua_5Gal_WaterJug';
  jug.position.set(0, 0.94, 0);
  const jugPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.044, 0),
    new THREE.Vector2(0.044, 0.045),
    new THREE.Vector2(0.056, 0.068),
    new THREE.Vector2(0.098, 0.095),
    new THREE.Vector2(0.128, 0.118),
    new THREE.Vector2(0.132, 0.145),
    new THREE.Vector2(0.132, 0.175),
    new THREE.Vector2(0.125, 0.184),
    new THREE.Vector2(0.132, 0.193),
    new THREE.Vector2(0.132, 0.242),
    new THREE.Vector2(0.125, 0.251),
    new THREE.Vector2(0.132, 0.260),
    new THREE.Vector2(0.132, 0.309),
    new THREE.Vector2(0.125, 0.318),
    new THREE.Vector2(0.132, 0.327),
    new THREE.Vector2(0.132, 0.382),
    new THREE.Vector2(0.122, 0.398),
    new THREE.Vector2(0.096, 0.405),
    new THREE.Vector2(0, 0.406),
  ];
  const jugGeo = finalizePbrGeometry(new THREE.LatheGeometry(jugPts, 24), 2.5);
  addPart(jug, jugGeo, mats.waterJugAqua, 'WaterJug_Barrel', [0, 0, 0], [0, 0, 0], false, false);
  addPart(jug, createLathedBeveledCylinder(0.048, 0.018, 0.002, 18), mats.clinicalLightBlueTrim, 'WaterJug_SealCap', [0, 0.012, 0]);
  addPart(jug, createLathedBeveledCylinder(0.136, 0.014, 0.003, 24), mats.officeSlateSteel, 'Cooler_BottleCollar', [0, 0, 0]);
  root.add(jug);

  if (options.showReferenceContext) {
    const cups = new THREE.Group();
    cups.name = 'Cup_Dispenser_Tube';
    addPart(cups, createHollowLathedCylinder(0.038, 0.034, 0.32, 0.002, 18), mats.temperedGlass, 'Cup_Sleeve_Tube', [0.195, 0.52, 0.02], [0, 0, 0], false, false);
    addPart(cups, createLathedBeveledCylinder(0.032, 0.18, 0.002, 16), mats.officePaperWhite, 'Stacked_Paper_Cups', [0.195, 0.54, 0.02]);
    root.add(cups);
  }

  explodableParts.push({ object: jug, restPos: jug.position.clone(), explodeOffset: new THREE.Vector3(0, 0.22, 0) });

  return root;
}

/**
 * #97 Breakroom Walnut Bistro Table & Stools (1.26 x 0.76 x 0.76m)
 */
export function buildBreakroomBistroTable(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_97_Breakroom_BistroSet';

  // 1. Center Pedestal Walnut Table
  const table = new THREE.Group();
  table.name = 'Bistro_Pedestal_Table';
  addPart(table, createChamferedBoxGeometry(0.46, 0.024, 0.46, 0.006, 2), mats.darkAnodizedMetal, 'Table_FloorBase', [0, 0.012, 0]);
  addPart(table, createLathedBeveledCylinder(0.072, 0.026, 0.006, 20), mats.darkAnodizedMetal, 'Table_BaseBell', [0, 0.024, 0]);
  addPart(table, createLathedBeveledCylinder(0.038, 0.70, 0.003, 18), mats.darkAnodizedMetal, 'Table_PedestalPost', [0, 0.024, 0]);
  addPart(table, createBullnoseCountertopGeometry(0.76, 0.034, 0.76, 0.012), mats.walnutWood, 'Table_WalnutTop', [0, 0.742, 0]);
  root.add(table);

  // 2 & 3. Two Steel-and-Walnut Cafe Stools (hollow tubular perimeter footrest ring + floor glides)
  for (const [sx, sName] of [
    [-0.50, 'Breakroom_Stool_Left'],
    [0.50, 'Breakroom_Stool_Right'],
  ] as const) {
    const stool = new THREE.Group();
    stool.name = sName;
    stool.position.set(sx, 0, 0);
    for (const lx of [-0.14, 0.14]) {
      for (const lz of [-0.14, 0.14]) {
        addPart(stool, createLathedBeveledCylinder(0.014, 0.012, 0.002, 12), mats.rubberGasket, `${sName}_Glide_${lx}_${lz}`, [lx, 0, lz]);
        addPart(stool, createChamferedBoxGeometry(0.022, 0.43, 0.022, 0.003, 1), mats.darkAnodizedMetal, `${sName}_Leg_${lx}_${lz}`, [lx, 0.225, lz]);
      }
    }
    addPart(stool, createHollowBeveledFrameGeometry(0.285, 0.285, 0.016, 0.020, 0.003, 0.004), mats.darkAnodizedMetal, `${sName}_FootBrace`, [0, 0.16, 0], [Math.PI * 0.5, 0, 0]);
    addPart(stool, createChamferedBoxGeometry(0.32, 0.030, 0.32, 0.008, 2), mats.walnutWood, `${sName}_Seat`, [0, 0.455, 0]);
    root.add(stool);
    explodableParts.push({ object: stool, restPos: stool.position.clone(), explodeOffset: new THREE.Vector3(sx > 0 ? 0.16 : -0.16, 0, 0) });
  }

  if (options.showReferenceContext) {
    const lunch = new THREE.Group();
    lunch.name = 'Lunch_Takeout_Props';
    addPart(lunch, createChamferedBoxGeometry(0.18, 0.22, 0.12, 0.008, 2), mats.cardboardCarton, 'Takeout_Lunch_Bag', [-0.10, 0.87, -0.06], [0, 0.15, 0]);
    addPart(lunch, createBeverageCanGeometry(0.032, 0.118), mats.beverageColaRed, 'Lunch_SodaCan', [0.14, 0.759, 0.09]);
    addPart(lunch, createChamferedBoxGeometry(0.21, 0.014, 0.27, 0.002, 1), mats.officeFolderTeal, 'Employee_Handbook', [0.10, 0.766, -0.14], [0, -0.22, 0]);
    root.add(lunch);
  }

  return root;
}

/**
 * #98 Commercial Breakroom Double-Door Fridge (0.78 x 1.78 x 0.74m)
 */
export function buildStainlessFullFridge(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_98_Stainless_Fridge';

  // 1. Hollow Refrigerated Cabinet (w=0.78, h=1.78, d=0.66)
  const cab = new THREE.Group();
  cab.name = 'Fridge_Insulated_Cabinet';
  addPart(cab, createChamferedBoxGeometry(0.76, 0.04, 0.64, 0.004, 1), mats.darkAnodizedMetal, 'Fridge_BaseGrille', [0, 0.02, 0]);
  for (let lv = 0; lv < 3; lv++) {
    addPart(cab, createChamferedBoxGeometry(0.68, 0.006, 0.010, 0.001, 1), mats.polymerBlack, `Fridge_KickLouver_${lv}`, [0, 0.010 + lv * 0.010, 0.322]);
  }
  addPart(cab, createChamferedBoxGeometry(0.78, 0.04, 0.66, 0.006, 2), mats.brushedAluminum, 'Fridge_TopCap', [0, 1.76, 0]);
  addPart(cab, createChamferedBoxGeometry(0.78, 1.74, 0.036, 0.004, 1), mats.brushedAluminum, 'Fridge_BackWall', [0, 0.89, -0.312]);
  for (const sx of [-0.372, 0.372]) {
    addPart(cab, createChamferedBoxGeometry(0.036, 1.74, 0.66, 0.004, 1), mats.brushedAluminum, `Fridge_Side_${sx}`, [sx, 0.89, 0]);
  }
  addPart(cab, createChamferedBoxGeometry(0.72, 0.032, 0.64, 0.003, 1), mats.clinicalWhiteEnamel, 'Fridge_MidMullion', [0, 1.24, 0]);
  addPart(cab, createChamferedBoxGeometry(0.70, 1.66, 0.012, 0.002, 1), mats.clinicalWhiteEnamel, 'Fridge_InnerLiner', [0, 0.89, -0.286]);
  addPart(
    cab,
    createChamferedBoxGeometry(0.46, 0.018, 0.022, 0.003, 1),
    options.switchesActive ? mats.ledBlueActive : mats.ledDimIdle,
    'Fridge_Interior_LED',
    [0, 1.218, 0.08],
  );
  root.add(cab);

  // 2. Top Freezer Door (closed static)
  const freezer = new THREE.Group();
  freezer.name = 'Freezer_Top_Door';
  addPart(freezer, createChamferedBoxGeometry(0.77, 0.49, 0.046, 0.008, 2), mats.brushedAluminum, 'Freezer_DoorSlab', [0, 1.505, 0.352]);
  const fHandle = createTubularHandleGeometry(0.32, 0.036, 0.009);
  fHandle.rotateZ(Math.PI * 0.5);
  addPart(freezer, fHandle, mats.chromeHardware, 'Freezer_BarHandle', [-0.31, 1.505, 0.373]);
  root.add(freezer);

  // 3. Hinged Main Lower Fridge Door w/ Interior Condiment Bins (`Fridge_MainDoor_Hinge`)
  const mainDoor = new THREE.Group();
  mainDoor.name = 'Fridge_MainDoor_Hinge';
  mainDoor.position.set(0.385, 0.635, 0.352);
  addPart(mainDoor, createChamferedBoxGeometry(0.77, 1.18, 0.046, 0.008, 2), mats.brushedAluminum, 'Fridge_DoorSlab', [-0.385, 0, 0]);
  for (const by of [-0.18, 0.22]) {
    addPart(mainDoor, createChamferedBoxGeometry(0.62, 0.014, 0.075, 0.002, 1), mats.clinicalWhiteEnamel, `Door_BinFloor_${by}`, [-0.385, by, -0.056]);
    addPart(mainDoor, createChamferedBoxGeometry(0.62, 0.036, 0.006, 0.001, 1), mats.temperedGlass, `Door_BinRail_${by}`, [-0.385, by + 0.022, -0.090], [0, 0, 0], false, false);
  }
  addPart(mainDoor, createBeverageBottleGeometry(0.024, 0.145), mats.pushButtonRed, 'Door_KetchupBottle', [-0.52, -0.172, -0.056]);
  addPart(mainDoor, createLathedBeveledCylinder(0.009, 0.016, 0.002, 10), mats.whiteHdpe, 'Door_KetchupCap', [-0.52, -0.028, -0.056]);
  addPart(mainDoor, createBeverageBottleGeometry(0.022, 0.135), mats.toolSafetyYellow, 'Door_MustardBottle', [-0.44, -0.172, -0.056]);
  addPart(mainDoor, createLathedBeveledCylinder(0.008, 0.016, 0.002, 10), mats.toolSafetyYellow, 'Door_MustardCap', [-0.44, -0.038, -0.056]);
  const mHandle = createTubularHandleGeometry(0.68, 0.036, 0.009);
  mHandle.rotateZ(Math.PI * 0.5);
  addPart(mainDoor, mHandle, mats.chromeHardware, 'Fridge_BarHandle', [-0.70, 0.14, 0.021]);
  root.add(mainDoor);

  hingedParts.push({
    group: mainDoor,
    axis: 'y',
    closedRad: 0,
    openRad: 1.75,
    closedPos: mainDoor.position.clone(),
  });

  if (options.showReferenceContext) {
    const items = new THREE.Group();
    items.name = 'Fridge_Shelves_Drinks';
    for (const sy of [0.38, 0.68, 0.96]) {
      addPart(items, createBeveledGlassPanelGeometry(0.68, 0.52, 0.008), mats.temperedGlass, `Fridge_Shelf_${sy}`, [0, sy, -0.02], [Math.PI * 0.5, 0, 0], false, false);
    }
    for (let c = 0; c < 4; c++) {
      addPart(items, createBeverageCanGeometry(0.032, 0.118), c % 2 === 0 ? mats.beverageColaRed : mats.beverageEnergyCyan, `Fridge_Can_${c}`, [-0.21 + c * 0.12, 0.965, 0.06]);
    }
    addPart(items, createChamferedBoxGeometry(0.24, 0.14, 0.18, 0.008, 2), mats.toteBluePolymer, 'Employee_LunchBox', [-0.14, 0.755, 0.04]);
    addPart(items, createBeverageBottleGeometry(0.050, 0.215), mats.whiteHdpe, 'Milk_Jug_HalfGal', [0.18, 0.385, 0.05]);
    addPart(items, createLathedBeveledCylinder(0.019, 0.016, 0.002, 12), mats.clinicalLightBlueTrim, 'Milk_Jug_Cap', [0.18, 0.598, 0.05]);
    const milkH = createTubularHandleGeometry(0.072, 0.020, 0.006);
    milkH.rotateZ(Math.PI * 0.5);
    milkH.rotateY(Math.PI * 0.5);
    addPart(items, milkH, mats.whiteHdpe, 'Milk_Jug_Handle', [0.218, 0.495, 0.05]);
    root.add(items);
  }

  explodableParts.push({ object: mainDoor, restPos: mainDoor.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.26) });

  return root;
}

/**
 * #99 Backroom Glass-Front Snack Vending Machine (0.96 x 1.86 x 0.78m)
 */
export function buildSnackBeverageVending(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_99_Snack_Vending_Machine';

  // 1. Hollow Outer Steel Cabinet (w=0.96, h=1.86, d=0.76)
  const cab = new THREE.Group();
  cab.name = 'Vending_Steel_Cabinet';
  addPart(cab, createChamferedBoxGeometry(0.96, 0.06, 0.74, 0.004, 1), mats.darkAnodizedMetal, 'Vending_Plinth', [0, 0.03, 0]);
  addPart(cab, createChamferedBoxGeometry(0.96, 0.06, 0.76, 0.005, 1), mats.polymerBlack, 'Vending_Roof', [0, 1.83, 0]);
  addPart(cab, createChamferedBoxGeometry(0.96, 1.80, 0.04, 0.004, 1), mats.polymerBlack, 'Vending_BackWall', [0, 0.93, -0.36]);
  for (const sx of [-0.46, 0.46]) {
    addPart(cab, createChamferedBoxGeometry(0.04, 1.80, 0.76, 0.004, 1), mats.polymerBlack, `Vending_Side_${sx}`, [sx, 0.93, 0]);
  }
  // Inner right column housing bill validator & keypad
  addPart(cab, createChamferedBoxGeometry(0.24, 1.76, 0.72, 0.004, 1), mats.officeSlateSteel, 'Vending_RightModule', [0.34, 0.93, 0.02]);
  root.add(cab);

  // 2. Tempered Glass Showcase Window & LED Strip
  const showcase = new THREE.Group();
  showcase.name = 'Tempered_Glass_Showcase';
  addPart(showcase, createHollowBeveledFrameGeometry(0.66, 1.24, 0.026, 0.045, 0.004), mats.darkAnodizedMetal, 'Showcase_Bezel', [-0.11, 1.15, 0.375]);
  addPart(showcase, createBeveledGlassPanelGeometry(0.57, 1.15, 0.008), mats.temperedGlass, 'Showcase_Glass', [-0.11, 1.15, 0.378], [0, 0, 0], false, false);
  addPart(
    showcase,
    createChamferedBoxGeometry(0.54, 0.018, 0.018, 0.002, 1),
    options.switchesActive ? mats.ledBlueActive : mats.ledDimIdle,
    'Showcase_Top_LED',
    [-0.11, 1.732, 0.360],
  );
  root.add(showcase);

  // 3. Bill Validator, Digital Readout, Coin Return, Keypad & Service T-Lock
  const validator = new THREE.Group();
  validator.name = 'Bill_Acceptor_Keypad';
  addPart(validator, createChamferedBoxGeometry(0.18, 0.068, 0.016, 0.003, 1), mats.toolCrimsonRed, 'Vending_TopHeaderBand', [0.34, 1.66, 0.382]);
  addPart(validator, createBeveledDecalCardGeometry(0.145, 0.046, 0.002, 0.001), mats.officeVendingBrandMat, 'Vending_BrandCard', [0.34, 1.66, 0.391]);
  addPart(validator, createChamferedBoxGeometry(0.16, 0.48, 0.022, 0.003, 1), mats.darkAnodizedMetal, 'Validator_Plate', [0.34, 1.12, 0.382]);
  addPart(validator, createChamferedBoxGeometry(0.088, 0.026, 0.008, 0.001, 1), options.switchesActive ? mats.ledGreenActive : mats.consolePianoBlack, 'Vending_PriceLCD', [0.34, 1.32, 0.394]);
  addPart(validator, createChamferedBoxGeometry(0.10, 0.026, 0.018, 0.002, 1), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'Bill_Throat_LED', [0.34, 1.24, 0.394]);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      addPart(validator, createChamferedBoxGeometry(0.018, 0.016, 0.008, 0.001, 1), mats.brushedAluminum, `VendKey_${r}_${c}`, [0.305 + c * 0.032, 1.14 - r * 0.028, 0.394]);
    }
  }
  addPart(validator, createChamferedBoxGeometry(0.012, 0.032, 0.014, 0.002, 1), mats.chromeHardware, 'Coin_InsertSlot', [0.38, 0.96, 0.394]);
  addPart(validator, createChamferedBoxGeometry(0.068, 0.056, 0.024, 0.004, 1), mats.chromeHardware, 'Coin_ReturnCup', [0.32, 0.92, 0.394]);
  // Service door T-handle cylinder lock below keypad
  addPart(validator, createLathedBeveledCylinder(0.014, 0.020, 0.002, 14), mats.chromeHardware, 'Vending_LockEscutcheon', [0.34, 0.72, 0.382], [Math.PI * 0.5, 0, 0]);
  const vendTHandle = createLathedBeveledCylinder(0.0065, 0.056, 0.002, 12);
  vendTHandle.translate(0, -0.028, 0);
  vendTHandle.rotateZ(Math.PI * 0.5);
  addPart(validator, vendTHandle, mats.chromeHardware, 'Vending_THandle', [0.34, 0.72, 0.402]);
  root.add(validator);

  // 4. Hinged Lower Delivery Flap (`Delivery_Flap_Hinge`) + Armored Chute Surround Frame
  addPart(cab, createHollowBeveledFrameGeometry(0.668, 0.25, 0.036, 0.044, 0.004), mats.darkAnodizedMetal, 'Delivery_Chute_Bezel', [-0.11, 0.345, 0.365]);
  addPart(cab, createChamferedBoxGeometry(0.58, 0.165, 0.14, 0.003, 1), mats.polymerBlack, 'Delivery_Chute_Well', [-0.11, 0.345, 0.295]);
  const flap = new THREE.Group();
  flap.name = 'Delivery_Flap_Hinge';
  flap.position.set(-0.11, 0.44, 0.365);
  addPart(flap, createLathedBeveledCylinder(0.006, 0.62, 0.001, 10), mats.chromeHardware, 'Delivery_HingeRod', [0, 0, 0], [0, 0, Math.PI * 0.5]);
  addPart(flap, createChamferedBoxGeometry(0.58, 0.19, 0.018, 0.004, 1), mats.brushedAluminum, 'Delivery_PushFlap', [0, -0.095, 0]);
  addPart(flap, createChamferedBoxGeometry(0.24, 0.024, 0.006, 0.001, 1), mats.polymerBlack, 'Delivery_PushBar', [0, -0.095, 0.010]);
  root.add(flap);

  hingedParts.push({
    group: flap,
    axis: 'x',
    closedRad: 0,
    openRad: 0.72,
    closedPos: flap.position.clone(),
  });

  if (options.showReferenceContext) {
    const snacks = new THREE.Group();
    snacks.name = 'Stocked_Snack_Coils';
    const bagMats = [mats.vendingChipBlue, mats.beverageColaRed, mats.toolSafetyYellow, mats.beverageEnergyCyan];
    const labelMats = [mats.officePaperWhite, mats.toolSafetyYellow, mats.toolCrimsonRed, mats.vendingChipBlue];
    for (let row = 0; row < 4; row++) {
      const ry = 0.70 + row * 0.25;
      addPart(snacks, createChamferedBoxGeometry(0.668, 0.012, 0.64, 0.002, 1), mats.darkAnodizedMetal, `Snack_Shelf_${row}`, [-0.11, ry, -0.02]);
      addPart(snacks, createChamferedBoxGeometry(0.668, 0.016, 0.008, 0.001, 1), mats.brushedAluminum, `Snack_PriceRail_${row}`, [-0.11, ry + 0.004, 0.302]);
      for (let col = 0; col < 4; col++) {
        const cx = -0.31 + col * 0.135;
        if (row === 0) {
          // Bottom row stocked with cold soda cans & sports drink bottles
          if (col % 2 === 0) {
            addPart(snacks, createBeverageCanGeometry(0.028, 0.108), col === 0 ? mats.beverageColaRed : mats.beverageEnergyCyan, `Vend_Can_${col}`, [cx, ry + 0.005, 0.18]);
          } else {
            addPart(snacks, createBeverageBottleGeometry(0.030, 0.155), col === 1 ? mats.vendingChipBlue : mats.beverageColaRed, `Vend_Bottle_${col}`, [cx, ry + 0.005, 0.18]);
          }
        } else {
          // Top 3 rows stocked with metallic-crimped foil snack bags & distinct flavor front decals
          const bMat = bagMats[(row + col) % bagMats.length];
          const lMat = labelMats[(row + col) % labelMats.length];
          addPart(snacks, createChamferedBoxGeometry(0.095, 0.138, 0.052, 0.014, 2), bMat, `Snack_Bag_${row}_${col}`, [cx, ry + 0.072, 0.18], [-0.14, 0, 0]);
          addPart(snacks, createChamferedBoxGeometry(0.092, 0.012, 0.010, 0.002, 1), mats.brushedAluminum, `Snack_TopCrimp_${row}_${col}`, [cx, ry + 0.138, 0.171], [-0.14, 0, 0]);
          addPart(snacks, createChamferedBoxGeometry(0.092, 0.012, 0.010, 0.002, 1), mats.brushedAluminum, `Snack_BotCrimp_${row}_${col}`, [cx, ry + 0.008, 0.189], [-0.14, 0, 0]);
          addPart(snacks, createBeveledDecalCardGeometry(0.068, 0.056, 0.002, 0.001), lMat, `Snack_Label_${row}_${col}`, [cx, ry + 0.075, 0.206], [-0.14, 0, 0]);
        }
        for (let sp = 0; sp < 2; sp++) {
          addPart(
            snacks,
            createHollowLathedCylinder(0.036, 0.030, 0.010, 0.001, 14),
            mats.chromeHardware,
            `Snack_Coil_${row}_${col}_${sp}`,
            [cx, ry + 0.040, 0.22 + sp * 0.036],
            [Math.PI * 0.5, 0, 0],
          );
        }
      }
    }
    root.add(snacks);
  }

  explodableParts.push({ object: showcase, restPos: showcase.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.24) });

  return root;
}

/**
 * #100 Wall First-Aid Cabinet & Fire Extinguisher (0.68 x 0.78 x 0.22m)
 */
export function buildFirstAidEyewashCabinet(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_100_FirstAid_Extinguisher';

  // 1. White Steel First-Aid Cabinet (left side, grounded via wall mount backplate)
  const cab = new THREE.Group();
  cab.name = 'FirstAid_Steel_Box';
  addPart(cab, createChamferedBoxGeometry(0.68, 0.76, 0.014, 0.003, 1), mats.officeSlateSteel, 'Safety_Backplate', [0, 0.38, -0.09]);
  for (const bx of [-0.305, 0.305]) {
    for (const by of [0.035, 0.725]) {
      const bolt = buildHexBolt(mats, `Safety_Bolt_${bx}_${by}`, 0.005, 0.004);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(bx, by, -0.084);
      cab.add(bolt);
    }
  }
  addPart(cab, createChamferedBoxGeometry(0.32, 0.42, 0.014, 0.003, 1), mats.clinicalWhiteEnamel, 'FA_Rear', [-0.14, 0.45, -0.078]);
  addPart(cab, createChamferedBoxGeometry(0.32, 0.016, 0.12, 0.002, 1), mats.clinicalWhiteEnamel, 'FA_Top', [-0.14, 0.652, -0.018]);
  addPart(cab, createChamferedBoxGeometry(0.32, 0.016, 0.12, 0.002, 1), mats.clinicalWhiteEnamel, 'FA_Bottom', [-0.14, 0.248, -0.018]);
  for (const fx of [-0.292, 0.012]) {
    addPart(cab, createChamferedBoxGeometry(0.016, 0.42, 0.12, 0.002, 1), mats.clinicalWhiteEnamel, `FA_Side_${fx}`, [fx, 0.45, -0.018]);
  }
  addPart(cab, createChamferedBoxGeometry(0.30, 0.010, 0.106, 0.002, 1), mats.industrialSteelGray, 'FA_MidShelf', [-0.14, 0.44, -0.025]);
  // Red-framed fire safety inspection header plate mounted cleanly above extinguisher bracket
  addPart(cab, createChamferedBoxGeometry(0.18, 0.068, 0.006, 0.002, 1), mats.toolCrimsonRed, 'Extinguisher_HeaderPlate', [0.20, 0.64, -0.080]);
  addPart(cab, createBeveledDecalCardGeometry(0.155, 0.044, 0.002, 0.001), mats.officeFireHeaderMat, 'Extinguisher_HeaderSign', [0.20, 0.64, -0.076]);
  root.add(cab);

  // 2. Hinged Cross-Printed First-Aid Door
  const door = new THREE.Group();
  door.name = 'FirstAid_Door_Hinge';
  door.position.set(-0.295, 0.45, 0.044);
  addPart(door, createChamferedBoxGeometry(0.315, 0.415, 0.016, 0.004, 2), mats.clinicalWhiteEnamel, 'FA_DoorPanel', [0.157, 0, 0]);
  addPart(door, createBeveledDecalCardGeometry(0.24, 0.32, 0.002, 0.001), mats.officeFirstAidMat, 'FA_CrossGraphic', [0.157, 0, 0.009]);
  addPart(door, createTubularHandleGeometry(0.058, 0.014, 0.0038), mats.chromeHardware, 'FA_Latch', [0.296, 0, 0.008], [0, 0, Math.PI * 0.5]);
  root.add(door);

  hingedParts.push({
    group: door,
    axis: 'y',
    closedRad: 0,
    openRad: -1.75,
    closedPos: door.position.clone(),
  });

  // 3. Stocked Interior Medical Supplies
  const supplies = new THREE.Group();
  supplies.name = 'Stocked_Med_Supplies';
  addPart(supplies, createChamferedBoxGeometry(0.11, 0.14, 0.065, 0.004, 1), mats.clinicalLightBlueTrim, 'Gauze_Box', [-0.19, 0.514, -0.02]);
  addPart(supplies, createBeverageBottleGeometry(0.028, 0.112), mats.whiteHdpe, 'Antiseptic_Bottle', [-0.07, 0.445, -0.02]);
  addPart(supplies, createLathedBeveledCylinder(0.011, 0.014, 0.002, 12), mats.clinicalLightBlueTrim, 'Antiseptic_Cap', [-0.07, 0.553, -0.02]);
  addPart(supplies, createChamferedBoxGeometry(0.16, 0.095, 0.065, 0.004, 1), mats.officePaperWhite, 'Bandage_Kit', [-0.14, 0.303, -0.02]);
  root.add(supplies);

  // 4. Red ABC Fire Extinguisher Mounted on Right
  if (options.showReferenceContext) {
    const ext = new THREE.Group();
    ext.name = 'Fire_Extinguisher_Unit';
    ext.position.set(0.20, 0.02, 0.0);
    addPart(ext, createLathedBeveledCylinder(0.072, 0.46, 0.022, 24), mats.fireExtinguisherRed, 'Extinguisher_Tank');
    const curvedLabelGeo = finalizePbrGeometry(new THREE.CylinderGeometry(0.0728, 0.0728, 0.125, 24, 1, true, -0.62, 1.24));
    addPart(ext, curvedLabelGeo, mats.officeExtinguisherLabelMat, 'Extinguisher_SpecLabel', [0, 0.165, 0]);
    addPart(ext, createHollowLathedCylinder(0.076, 0.071, 0.024, 0.002, 20), mats.polymerBlack, 'Extinguisher_WallBracketStrap', [0, 0.26, 0]);
    addPart(ext, createChamferedBoxGeometry(0.044, 0.056, 0.055, 0.003, 1), mats.polymerBlack, 'Extinguisher_WallMountArm', [0, 0.26, -0.068]);
    addPart(ext, createLathedBeveledCylinder(0.024, 0.055, 0.003, 14), mats.brassLock, 'Extinguisher_ValveNeck', [0, 0.46, 0]);
    addPart(ext, createChamferedBoxGeometry(0.022, 0.014, 0.088, 0.003, 1), mats.chromeHardware, 'Extinguisher_CarryHandle', [0, 0.502, -0.018], [0.06, 0, 0]);
    addPart(ext, createChamferedBoxGeometry(0.024, 0.016, 0.095, 0.003, 1), mats.chromeHardware, 'Extinguisher_Trigger', [0, 0.525, -0.02], [-0.18, 0, 0]);
    addPart(ext, createTubularHandleGeometry(0.026, 0.020, 0.003), mats.toolSafetyYellow, 'Extinguisher_PullPinRing', [-0.022, 0.495, 0.012], [0, -Math.PI * 0.5, 0]);
    addPart(ext, createHollowLathedCylinder(0.020, 0.015, 0.018, 0.002, 14), mats.polymerBlack, 'Pressure_Gauge_Bezel', [0, 0.49, 0.026], [Math.PI * 0.5, 0, 0]);
    addPart(ext, createLathedBeveledCylinder(0.015, 0.016, 0.001, 14), mats.officePaperWhite, 'Pressure_Gauge', [0, 0.49, 0.028], [Math.PI * 0.5, 0, 0]);
    addPart(
      ext,
      createCurvedWireGeometry(
        [
          [0.018, 0.482, 0.0],
          [0.078, 0.478, 0.012],
          [0.088, 0.360, 0.024],
          [0.084, 0.210, 0.030],
          [0.078, 0.118, 0.032],
        ],
        0.010,
        20,
        10,
      ),
      mats.polymerBlack,
      'Discharge_Hose',
    );
    const hornPts = [
      new THREE.Vector2(0.025, 0),
      new THREE.Vector2(0.025, 0.005),
      new THREE.Vector2(0.019, 0.024),
      new THREE.Vector2(0.013, 0.044),
      new THREE.Vector2(0.011, 0.058),
      new THREE.Vector2(0, 0.058),
    ];
    const hornGeo = finalizePbrGeometry(new THREE.LatheGeometry(hornPts, 16), 6.0);
    addPart(ext, hornGeo, mats.polymerBlack, 'Discharge_HornNozzle', [0.078, 0.064, 0.032]);
    addPart(ext, createChamferedBoxGeometry(0.020, 0.018, 0.016, 0.002, 1), mats.polymerBlack, 'Hose_RetainerClip', [0.076, 0.165, 0.018]);
    root.add(ext);
    explodableParts.push({ object: ext, restPos: ext.position.clone(), explodeOffset: new THREE.Vector3(0.12, 0, 0) });
  }

  return root;
}
