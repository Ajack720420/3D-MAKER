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
  createBulletCameraVisorGeometry,
  createChamferedBoxGeometry,
  createCurvedWireGeometry,
  createExtrudedLBracketGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createTrapezoidHoodGeometry,
  finalizePbrGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';

function buildBreakerPanel(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit2_05_Breaker_Panel';

  const W = 0.44;
  const H = 0.68;
  const D = 0.135;
  const wallT = 0.016;
  const active = options.switchesActive;

  // 1. Hollow 5-Wall NEMA Industrial Steel Enclosure Tub + Conduit Fittings
  const enclosure = new THREE.Group();
  enclosure.name = 'Breaker_Cabinet_Enclosure';

  // Rear backwall + 4 flanged perimeter walls (hollow tub so breakers/wires sit cleanly inside)
  addPart(enclosure, createChamferedBoxGeometry(W, H, wallT, 0.004, 2), mats.industrialSteelGray, 'Enclosure_BackWall', [0, H * 0.5, wallT * 0.5]);
  addPart(enclosure, createChamferedBoxGeometry(wallT, H, D, 0.004, 2), mats.industrialSteelGray, 'Enclosure_SideLeft', [-W * 0.5 + wallT * 0.5, H * 0.5, D * 0.5]);
  addPart(enclosure, createChamferedBoxGeometry(wallT, H, D, 0.004, 2), mats.industrialSteelGray, 'Enclosure_SideRight', [W * 0.5 - wallT * 0.5, H * 0.5, D * 0.5]);
  addPart(enclosure, createChamferedBoxGeometry(W, wallT, D, 0.004, 2), mats.industrialSteelGray, 'Enclosure_TopCap', [0, H - wallT * 0.5, D * 0.5]);
  addPart(enclosure, createChamferedBoxGeometry(W, wallT, D, 0.004, 2), mats.industrialSteelGray, 'Enclosure_BottomCap', [0, wallT * 0.5, D * 0.5]);

  // Mounting wall-anchor ears + hex lag bolts
  for (const sx of [-1, 1]) {
    for (const sy of [0.055, H - 0.055]) {
      addPart(enclosure, createChamferedBoxGeometry(0.036, 0.044, 0.008, 0.003, 1), mats.darkAnodizedMetal, `Wall_Tab_${sx}_${sy.toFixed(2)}`, [sx * (W * 0.5 + 0.014), sy, 0.005]);
      const bolt = buildHexBolt(mats, `Mount_Bolt_${sx}_${sy.toFixed(2)}`, 0.0055, 0.0045);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(sx * (W * 0.5 + 0.014), sy, 0.01);
      enclosure.add(bolt);
    }
  }

  // Top & Bottom EMT Conduit Hubs, Threaded Locknuts & Rising Steel Conduit Pipes
  for (const cx of [-0.12, 0, 0.12]) {
    addPart(enclosure, createLathedBeveledCylinder(0.019, 0.012, 0.002, 18), mats.knurledChrome, `Top_ConduitNut_${cx.toFixed(2)}`, [cx, H, D * 0.45]);
    addPart(enclosure, createHollowLathedCylinder(0.014, 0.01, 0.055, 0.001, 18), mats.scuffedStainless, `Top_EMT_Pipe_${cx.toFixed(2)}`, [cx, H + 0.01, D * 0.45]);
  }
  addPart(enclosure, createLathedBeveledCylinder(0.022, 0.012, 0.002, 18), mats.knurledChrome, 'Bottom_Feeder_Hub', [0, -0.01, D * 0.45]);

  // Interior galvanized backpan + insulated standoff cylinders + vertical copper main busbars + neutral/ground terminal strips
  addPart(enclosure, createChamferedBoxGeometry(W - 0.05, H - 0.18, 0.008, 0.002, 2), mats.darkAnodizedMetal, 'Interior_Mounting_Pan', [0, 0.27, 0.022]);
  for (const bx of [-0.024, 0.024]) {
    for (const sy of [0.13, 0.25, 0.37]) {
      const standoff = createLathedBeveledCylinder(0.007, 0.01, 0.0012, 14);
      standoff.rotateX(Math.PI * 0.5);
      addPart(enclosure, standoff, mats.polymerBlack, `Busbar_Insulator_${bx > 0 ? 'B' : 'A'}_${sy}`, [bx, sy, 0.023]);
    }
    addPart(enclosure, createChamferedBoxGeometry(0.014, 0.34, 0.006, 0.0018, 2), mats.copperBusbar, `Copper_Main_Busbar_${bx > 0 ? 'B' : 'A'}`, [bx, 0.25, 0.032]);
  }
  addPart(enclosure, createChamferedBoxGeometry(0.016, 0.26, 0.014, 0.0025, 2), mats.brassLock, 'Neutral_Terminal_Bar', [-0.155, 0.24, 0.034]);
  addPart(enclosure, createChamferedBoxGeometry(0.016, 0.26, 0.014, 0.0025, 2), mats.chromeHardware, 'Ground_Terminal_Bar', [0.155, 0.24, 0.034]);

  // Curved THHN insulated feeder & branch wires inside wireways
  const wirePaths: Array<{ pts: Array<[number, number, number]>; mat: THREE.Material; r: number }> = [
    { pts: [[-0.12, H - 0.01, 0.058], [-0.13, 0.52, 0.052], [-0.08, 0.43, 0.048], [-0.024, 0.41, 0.04]], mat: mats.wireBlack, r: 0.0052 },
    { pts: [[0, H - 0.01, 0.058], [0.02, 0.51, 0.052], [0.03, 0.43, 0.048], [0.024, 0.41, 0.04]], mat: mats.wireRed, r: 0.0052 },
    { pts: [[0.12, H - 0.01, 0.058], [0.155, 0.48, 0.05], [0.155, 0.36, 0.04]], mat: mats.wireGreen, r: 0.0042 },
    { pts: [[-0.11, 0.32, 0.052], [-0.15, 0.3, 0.046], [-0.155, 0.24, 0.042]], mat: mats.wireWhite, r: 0.0032 },
    { pts: [[0.11, 0.28, 0.052], [0.155, 0.24, 0.044], [0.145, 0.14, 0.048], [0, 0.02, 0.052]], mat: mats.wireBlack, r: 0.0034 },
    { pts: [[-0.11, 0.21, 0.052], [-0.15, 0.18, 0.046], [-0.14, 0.09, 0.048], [-0.04, 0.02, 0.052]], mat: mats.wireRed, r: 0.0034 },
  ];
  wirePaths.forEach((wp, idx) => {
    addPart(enclosure, createCurvedWireGeometry(wp.pts, wp.r, 18, 8), wp.mat, `Interior_Wire_${idx + 1}`);
  });

  // Recessed deadfront shield framing the breakers inside the cabinet
  addPart(enclosure, createHollowBeveledFrameGeometry(W - 0.042, 0.43, 0.012, 0.046, 0.002, 0.004), mats.industrialSteelGray, 'Interior_Deadfront_Trim', [0, 0.255, 0.088]);

  root.add(enclosure);

  // 2. Separate Toggleable Breaker Switches Bank (200A Main + 10 Branch Breakers inside tub at z ~ 0.068)
  const switchBank = new THREE.Group();
  switchBank.name = 'Breaker_Switches_Bank';

  // Top 200A Main Disconnect Breaker
  addPart(switchBank, createChamferedBoxGeometry(0.14, 0.054, 0.038, 0.004, 2), mats.polymerBlack, 'Main_200A_Breaker_Body', [0, 0.405, 0.058]);
  addPart(
    switchBank,
    createChamferedBoxGeometry(0.056, 0.018, 0.026, 0.003, 2),
    mats.pushButtonRed,
    'Main_200A_Handle',
    [active ? 0.016 : -0.016, 0.405, 0.084],
    [0, active ? 0.28 : -0.28, 0],
  );

  // 2 columns x 5 rows of branch breakers
  for (let row = 0; row < 5; row++) {
    const sy = 0.335 - row * 0.044;
    for (const col of [-1, 1]) {
      const bx = col * 0.068;
      addPart(switchBank, createChamferedBoxGeometry(0.112, 0.036, 0.034, 0.003, 2), mats.polymerBlack, `Breaker_Body_R${row + 1}_C${col > 0 ? 'R' : 'L'}`, [bx, sy, 0.056]);
      const tripped = !active && row >= 3;
      const handleX = col < 0 ? bx + 0.032 : bx - 0.032;
      addPart(
        switchBank,
        createChamferedBoxGeometry(0.022, 0.016, 0.024, 0.002, 2),
        row === 0 ? mats.brassLock : mats.industrialSteelGray,
        `Breaker_Toggle_R${row + 1}_C${col > 0 ? 'R' : 'L'}`,
        [handleX, sy, 0.078],
        [0, tripped ? -0.35 * col : 0.35 * col, 0],
      );
    }
  }
  root.add(switchBank);

  // 3. Exterior Upper Armored Control & Indicator Pod (above lower hinged door, NEVER clipping through door!)
  const upperHoodY = 0.585;
  addPart(enclosure, createChamferedBoxGeometry(W - 0.024, 0.132, 0.028, 0.005, 2), mats.darkAnodizedMetal, 'Upper_Control_Fascia', [0, upperHoodY, D - 0.002]);
  addPart(enclosure, createHollowBeveledFrameGeometry(W - 0.016, 0.14, 0.034, 0.014, 0.003, 0.005), mats.brushedAluminum, 'Upper_Control_Shroud', [0, upperHoodY, D + 0.008]);

  const controlsGroup = new THREE.Group();
  controlsGroup.name = 'Control_Buttons_RBA';
  const rbaDefs = [
    { name: 'Red_Cutoff', x: -0.115, capMat: mats.pushButtonRed, ledMat: active ? mats.ledRedActive : mats.ledDimIdle },
    { name: 'Blue_Aux', x: 0, capMat: mats.pushButtonBlue, ledMat: active ? mats.ledBlueActive : mats.ledDimIdle },
    { name: 'Amber_Alarm', x: 0.115, capMat: mats.pushButtonAmber, ledMat: active ? mats.ledAmberActive : mats.ledDimIdle },
  ];

  rbaDefs.forEach((btn) => {
    const bezelGeo = createHollowLathedCylinder(0.02, 0.013, 0.014, 0.002, 24);
    bezelGeo.rotateX(Math.PI * 0.5);
    addPart(controlsGroup, bezelGeo, mats.knurledChrome, `Button_GuardRing_${btn.name}`, [btn.x, upperHoodY + 0.022, D + 0.01]);

    const capGeo = createLathedBeveledCylinder(0.0125, 0.016, 0.003, 24);
    capGeo.rotateX(Math.PI * 0.5);
    addPart(controlsGroup, capGeo, btn.capMat, `Button_Plunger_${btn.name}`, [btn.x, upperHoodY + 0.022, D + 0.011]);
  });
  root.add(controlsGroup);

  const lightsGroup = new THREE.Group();
  lightsGroup.name = 'Indicator_Lights_RBA';
  rbaDefs.forEach((led, idx) => {
    const ringGeo = createHollowLathedCylinder(0.014, 0.009, 0.01, 0.0015, 20);
    ringGeo.rotateX(Math.PI * 0.5);
    addPart(lightsGroup, ringGeo, mats.knurledChrome, `Pilot_Bezel_${idx + 1}`, [led.x, upperHoodY - 0.028, D + 0.01]);

    const lensGeo = new THREE.SphereGeometry(0.0092, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65);
    lensGeo.rotateX(Math.PI * 0.5);
    finalizePbrGeometry(lensGeo);
    addPart(lightsGroup, lensGeo, led.ledMat, `Indicator_Jewel_${idx + 1}_${led.name}`, [led.x, upperHoodY - 0.028, D + 0.016]);
  });
  root.add(lightsGroup);

  // 4. Separate Hinged Lower Steel Access Door (y = 0.02..0.505, with barrel hinges, gasket, latch & interior directory)
  const doorW = W - 0.016;
  const doorH = 0.485;
  const doorY = 0.02 + doorH * 0.5;
  const doorHinge = new THREE.Group();
  doorHinge.name = 'Cover_Door_Hinge';
  doorHinge.position.set(-W * 0.5 + 0.012, doorY, D + 0.006);

  // 3 steel barrel hinge knuckles along left hinge axis
  for (const hy of [-0.17, 0, 0.17]) {
    addPart(doorHinge, createLathedBeveledCylinder(0.0085, 0.046, 0.0015, 16), mats.chromeHardware, `Door_Hinge_Barrel_${hy}`, [0, hy - 0.023, 0]);
  }

  // Main beveled door leaf + stamped embossed front perimeter frame + inner rubber weather gasket
  addPart(doorHinge, createChamferedBoxGeometry(doorW, doorH, 0.018, 0.007, 3), mats.industrialSteelGray, 'Door_Steel_Leaf', [doorW * 0.5 - 0.004, 0, 0.006]);
  addPart(doorHinge, createHollowBeveledFrameGeometry(doorW - 0.036, doorH - 0.036, 0.008, 0.018, 0.003, 0.01), mats.industrialSteelGray, 'Door_Embossed_PanelFrame', [doorW * 0.5 - 0.004, 0, 0.015]);
  addPart(doorHinge, createHollowBeveledFrameGeometry(doorW - 0.02, doorH - 0.02, 0.006, 0.01, 0.0015, 0.006), mats.rubberGasket, 'Door_Weather_Gasket', [doorW * 0.5 - 0.004, 0, -0.003]);

  // Engraved Warning Placard on exterior door + Quarter-turn T-latch handle & Cam lock
  addPart(doorHinge, createBeveledDecalCardGeometry(0.24, 0.095, 0.003, 0.003), mats.breakerCautionMat, 'Cover_Warning_Plate', [doorW * 0.5 - 0.004, 0.105, 0.017]);

  const latch = buildCamLockAssembly(mats, 'Door_Cam_Lock', 0.013, 0.02);
  latch.position.set(doorW - 0.044, -0.02, 0.016);
  doorHinge.add(latch);
  addPart(doorHinge, createChamferedBoxGeometry(0.012, 0.036, 0.009, 0.003, 2), mats.chromeHardware, 'Door_Latch_Lever', [doorW - 0.044, -0.038, 0.032]);
  // Steel padlock staple ear beside cam lock
  addPart(doorHinge, createChamferedBoxGeometry(0.018, 0.034, 0.02, 0.003, 2), mats.darkAnodizedMetal, 'Door_Padlock_Hasp', [doorW - 0.044, -0.082, 0.018]);

  // Interior Laminated Circuit Directory mounted inside door (facing inward when closed, clearly legible when opened)
  addPart(
    doorHinge,
    createBeveledDecalCardGeometry(0.18, 0.34, 0.003, 0.002),
    mats.breakerDirectoryMat,
    'Circuit_Directory_Label',
    [doorW * 0.5 - 0.004, 0, -0.006],
    [0, Math.PI, 0],
  );

  root.add(doorHinge);
  hingedSet.add(doorHinge);
  hingedParts.push({
    group: doorHinge,
    axis: 'y',
    closedRad: 0,
    openRad: -1.65,
    closedPos: doorHinge.position.clone(),
  });

  explodableParts.push(
    { object: doorHinge, restPos: doorHinge.position.clone(), explodeOffset: new THREE.Vector3(-0.12, 0, 0.24) },
    { object: switchBank, restPos: switchBank.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.14) },
    { object: controlsGroup, restPos: controlsGroup.position.clone(), explodeOffset: new THREE.Vector3(0, 0.06, 0.14) },
    { object: lightsGroup, restPos: lightsGroup.position.clone(), explodeOffset: new THREE.Vector3(0, 0.03, 0.18) },
  );

  return root;
}

function buildBiometricReader(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit2_06_Biometric_Reader';

  const W = 0.148;
  const H = 0.236;
  const D = 0.058;

  // 1. Cast-Aluminum Tapered & Rounded Rain-Hood Armored Enclosure + Rear Conduit Gland
  const hood = new THREE.Group();
  hood.name = 'Reader_Hood_Housing';
  addPart(hood, createChamferedBoxGeometry(W, H, 0.008, 0.004, 2), mats.rubberGasket, 'Wall_Seal_Gasket', [0, H * 0.5, 0.004]);
  addPart(hood, createTrapezoidHoodGeometry(W - 0.004, H - 0.004, D * 0.68, 0.9, 0.006), mats.darkAnodizedMetal, 'Reader_Chassis_Body', [0, H * 0.5, D * 0.35]);
  // Protective deep radiused armored rain visor frame + sloped overhang brow hood
  addPart(hood, createHollowBeveledFrameGeometry(W + 0.008, H + 0.008, D * 0.58, 0.013, 0.005, 0.016), mats.brushedAluminum, 'Reader_ArmorBezel', [0, H * 0.5, D * 0.72]);
  addPart(hood, createAngledWedgeHousingGeometry(W + 0.012, 0.022, 0.018, 0.042, 0.005), mats.brushedAluminum, 'Top_Rain_Visor', [0, H + 0.001, D * 0.62]);
  // Rear armored cable whip gland
  const gland = createLathedBeveledCylinder(0.012, 0.024, 0.002, 16);
  gland.rotateX(-Math.PI * 0.5);
  addPart(hood, gland, mats.knurledChrome, 'Rear_Conduit_Gland', [0, H * 0.5, 0.004]);
  // Top & bottom Torx tamper screws
  for (const sy of [0.014, H - 0.014]) {
    const bolt = buildHexBolt(mats, `Tamper_Screw_${sy.toFixed(2)}`, 0.0032, 0.003);
    bolt.rotation.x = Math.PI * 0.5;
    bolt.position.set(0, sy, D * 0.88);
    hood.add(bolt);
  }
  root.add(hood);

  // 2. Smoked Glass Card-Reader & OLED Faceplate
  const cardPlate = addPart(
    root,
    createChamferedBoxGeometry(W - 0.026, H - 0.028, 0.009, 0.0045, 3, 1.0, true),
    mats.biometricFaceMat,
    'Card_Reader_Plate',
    [0, H * 0.5, D * 0.74],
  );

  // Glossy smoked acrylic OLED cover lens over card-reader banner
  addPart(
    root,
    createBeveledGlassPanelGeometry(W - 0.044, 0.046, 0.004, 0.005),
    mats.temperedGlass,
    'RFID_Glass_Window',
    [0, H - 0.056, D * 0.84],
    [0, 0, 0],
    false,
    false,
  );

  // 3. Recessed 3x4 Domed Backlit Keypad Array inside metallic key surround
  const keypad = new THREE.Group();
  keypad.name = 'Tactile_Keypad';
  addPart(keypad, createHollowBeveledFrameGeometry(0.098, 0.088, 0.008, 0.007, 0.0025, 0.008), mats.darkAnodizedMetal, 'Keypad_Pocket_Frame', [0, 0.118, D * 0.82]);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const kx = (c - 1) * 0.026;
      const ky = 0.146 - r * 0.0185;
      addPart(keypad, createChamferedBoxGeometry(0.019, 0.013, 0.008, 0.0035, 3), mats.darkAnodizedMetal, `KeyCap_${r}_${c}`, [kx, ky, D * 0.84]);
      addPart(keypad, createChamferedBoxGeometry(0.013, 0.0026, 0.002, 0.0006, 2), options.switchesActive ? mats.ledBlueActive : mats.ledDimIdle, `KeyGlow_${r}_${c}`, [kx, ky - 0.003, D * 0.89]);
    }
  }
  root.add(keypad);

  // 4. Sculpted Angled Optical Fingerprint Prism Cradle + Top Finger-Guide Scoop Hood
  const fpPad = new THREE.Group();
  fpPad.name = 'Fingerprint_Prism_Module';
  fpPad.position.set(0, 0.044, D * 0.78);
  addPart(fpPad, createHollowBeveledFrameGeometry(0.068, 0.056, 0.014, 0.009, 0.0035, 0.01), mats.chromeHardware, 'Prism_Chrome_Cradle');
  addPart(fpPad, createAngledWedgeHousingGeometry(0.066, 0.014, 0.016, 0.028, 0.003), mats.brushedAluminum, 'Prism_Hood_Arch', [0, 0.024, 0.008]);
  addPart(fpPad, createAngledWedgeHousingGeometry(0.046, 0.036, 0.014, 0.007, 0.0035), mats.polymerBlack, 'Prism_Backing_Well', [0, 0, 0.001]);
  addPart(
    fpPad,
    createBeveledDecalCardGeometry(0.042, 0.032, 0.004, 0.005),
    options.switchesActive ? mats.fingerprintPrismMat : mats.temperedGlass,
    'Fingerprint_Pad_Glass',
    [0, 0, 0.0075],
    [-0.14, 0, 0],
  );
  root.add(fpPad);

  // 5. Separate Tri-Segment Frosted Status Light Bar at top
  const statusLed = new THREE.Group();
  statusLed.name = 'Status_Light_LED';
  statusLed.position.set(0, H - 0.022, D * 0.85);
  addPart(statusLed, createHollowBeveledFrameGeometry(0.082, 0.016, 0.01, 0.0035, 0.001, 0.003), mats.darkAnodizedMetal, 'Status_Bezel');
  addPart(
    statusLed,
    createChamferedBoxGeometry(0.072, 0.009, 0.009, 0.003, 2),
    options.switchesActive ? mats.ledGreenActive : mats.ledRedActive,
    'Status_Diffuser_Lens',
    [0, 0, 0.002],
  );
  root.add(statusLed);

  explodableParts.push(
    { object: cardPlate, restPos: cardPlate.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.05) },
    { object: keypad, restPos: keypad.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.09) },
    { object: fpPad, restPos: fpPad.position.clone(), explodeOffset: new THREE.Vector3(0, -0.02, 0.11) },
    { object: statusLed, restPos: statusLed.position.clone(), explodeOffset: new THREE.Vector3(0, 0.03, 0.11) },
  );

  return root;
}

function buildShutterControlBox(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit2_07_Shutter_ControlBox';

  const W = 0.175;
  const H = 0.285;
  const D = 0.098;

  // 1. Heavy Die-Cast NEMA-4X Enclosure (generous cast corner radius) + Lag-Bolt Mount Tabs + Armored Flex Conduit
  const enclosure = new THREE.Group();
  enclosure.name = 'Cast_Metal_Enclosure';
  addPart(enclosure, createChamferedBoxGeometry(W, H, D * 0.82, 0.016, 3), mats.industrialSteelGray, 'Shutter_BoxBody', [0, H * 0.5, D * 0.41]);
  // Perimeter cover seam gasket + top angled cast weather brow + side guard cheeks
  addPart(enclosure, createHollowBeveledFrameGeometry(W - 0.008, H - 0.008, 0.006, 0.008, 0.0025, 0.012), mats.rubberGasket, 'Cover_Seam_Gasket', [0, H * 0.5, D * 0.8]);
  addPart(enclosure, createAngledWedgeHousingGeometry(W + 0.008, 0.022, 0.024, 0.044, 0.005), mats.industrialSteelGray, 'Cast_Weather_Hood', [0, H + 0.002, D * 0.72]);
  for (const sx of [-1, 1]) {
    const legX = sx > 0 ? 0.044 : 0.008;
    const legZ = sx > 0 ? 0.008 : 0.044;
    const rotY = sx > 0 ? -Math.PI * 0.5 : Math.PI;
    addPart(
      enclosure,
      createExtrudedLBracketGeometry(legX, legZ, 0.006, H - 0.036, 0.006, 0.0015),
      mats.darkAnodizedMetal,
      `Control_Guard_Cheek_${sx > 0 ? 'R' : 'L'}`,
      [sx * (W * 0.5 + 0.004), H * 0.5, D * 0.86 + 0.028],
      [0, rotY, 0],
    );
  }

  for (const sy of [0.022, H - 0.022]) {
    addPart(enclosure, createChamferedBoxGeometry(W + 0.044, 0.03, 0.009, 0.005, 3), mats.darkAnodizedMetal, `Mount_Tab_${sy.toFixed(2)}`, [0, sy, 0.0045]);
    for (const sx of [-1, 1]) {
      const bolt = buildHexBolt(mats, `Lag_Bolt_${sx}_${sy.toFixed(2)}`, 0.0048, 0.004);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(sx * (W * 0.5 + 0.012), sy, 0.009);
      enclosure.add(bolt);
    }
  }
  // Bottom compression cable gland + armored MC whip curve
  addPart(enclosure, createLathedBeveledCylinder(0.016, 0.022, 0.002, 18), mats.knurledChrome, 'Bottom_Cable_Gland', [0, -0.016, D * 0.45]);
  addPart(enclosure, createCurvedWireGeometry([[0, -0.016, D * 0.45], [0, -0.065, D * 0.42], [0.035, -0.09, 0.015]], 0.0085, 16, 10), mats.brushedAluminum, 'Armored_MC_Conduit');
  root.add(enclosure);

  // 2. Beveled Front Cover Plate + Corner Cover Screws + Engraved Stainless Legend Plate
  const plate = new THREE.Group();
  plate.name = 'Front_Faceplate_Door';
  plate.position.set(0, H * 0.5, D * 0.86);
  addPart(plate, createChamferedBoxGeometry(W - 0.01, H - 0.01, 0.018, 0.007, 3), mats.industrialSteelGray, 'Door_Cover_Casting');
  addPart(plate, createBeveledDecalCardGeometry(W - 0.028, H - 0.028, 0.004, 0.006), mats.shutterPlateMat, 'Engraved_Legend_Plate', [0, 0, 0.009]);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const scr = buildHexBolt(mats, `Cover_Screw_${sx}_${sy}`, 0.0036, 0.0032);
      scr.rotation.x = Math.PI * 0.5;
      scr.position.set(sx * (W * 0.5 - 0.018), sy * (H * 0.5 - 0.018), 0.011);
      plate.add(scr);
    }
  }
  root.add(plate);

  // 3. Separate Industrial 22mm Pushbuttons (aligned cleanly under OPEN / E-STOP / CLOSE legend badges)
  const btnDefs = [
    { name: 'Button_Up', y: 0.182, mat: mats.pushButtonGreen, mushroom: false },
    { name: 'Button_Stop', y: 0.12, mat: mats.pushButtonRed, mushroom: true },
    { name: 'Button_Down', y: 0.058, mat: mats.polymerBlack, mushroom: false },
  ];
  btnDefs.forEach((b) => {
    const btnGroup = new THREE.Group();
    btnGroup.name = b.name;
    btnGroup.position.set(-0.033, b.y, D * 0.96);

    if (b.mushroom) {
      // High-vis yellow E-Stop shroud collar + flared crimson mushroom cap (clear of CLOSE badge)
      const guardGeo = createHollowLathedCylinder(0.019, 0.0148, 0.015, 0.002, 24);
      guardGeo.rotateX(Math.PI * 0.5);
      addPart(btnGroup, guardGeo, mats.yellowPolyStrap, `${b.name}_SafetyGuard`, [0, 0.002, 0]);

      const stemGeo = createLathedBeveledCylinder(0.0085, 0.014, 0.001, 18);
      stemGeo.rotateX(Math.PI * 0.5);
      addPart(btnGroup, stemGeo, mats.chromeHardware, `${b.name}_Stem`, [0, 0.002, 0]);

      const mushGeo = createLathedBeveledCylinder(0.016, 0.012, 0.0035, 24);
      mushGeo.rotateX(Math.PI * 0.5);
      addPart(btnGroup, mushGeo, b.mat, `${b.name}_MushroomHead`, [0, 0.002, 0.009]);
    } else {
      const collarGeo = createHollowLathedCylinder(0.0165, 0.012, 0.015, 0.002, 20);
      collarGeo.rotateX(Math.PI * 0.5);
      addPart(btnGroup, collarGeo, mats.knurledChrome, `${b.name}_ShroudCollar`);

      const capGeo = createLathedBeveledCylinder(0.0115, 0.014, 0.003, 20);
      capGeo.rotateX(Math.PI * 0.5);
      addPart(btnGroup, capGeo, b.mat, `${b.name}_Cap`, [0, 0, 0.003]);
    }
    root.add(btnGroup);
    explodableParts.push({
      object: btnGroup,
      restPos: btnGroup.position.clone(),
      explodeOffset: new THREE.Vector3(0, 0, 0.08),
    });
  });

  // 4. Key Override Switch Cylinder + Knurled Bezel Jewel Pilot Lamps (aligned cleanly under ARMED / KEY OVR / LOCKED)
  const keyLock = buildCamLockAssembly(mats, 'Key_Switch_Cylinder', 0.0125, 0.02);
  keyLock.position.set(0.034, 0.12, D * 0.96);
  root.add(keyLock);

  const lights = new THREE.Group();
  lights.name = 'Indicator_Lights';
  const pilotDefs = [
    { name: 'Armed_Beacon_Amber', y: 0.182, mat: options.switchesActive ? mats.ledAmberActive : mats.ledDimIdle },
    { name: 'Lock_Beacon', y: 0.058, mat: options.switchesActive ? mats.ledRedActive : mats.ledGreenActive },
  ];
  pilotDefs.forEach((p) => {
    const bezel = createHollowLathedCylinder(0.013, 0.0085, 0.01, 0.0015, 20);
    bezel.rotateX(Math.PI * 0.5);
    addPart(lights, bezel, mats.knurledChrome, `${p.name}_Bezel`, [0.034, p.y, D * 0.96]);

    const dome = new THREE.SphereGeometry(0.0082, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65);
    dome.rotateX(Math.PI * 0.5);
    finalizePbrGeometry(dome);
    addPart(lights, dome, p.mat, p.name, [0.034, p.y, D * 0.96 + 0.006]);
  });
  root.add(lights);

  explodableParts.push(
    { object: plate, restPos: plate.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.045) },
    { object: keyLock, restPos: keyLock.position.clone(), explodeOffset: new THREE.Vector3(0.03, 0, 0.09) },
    { object: lights, restPos: lights.position.clone(), explodeOffset: new THREE.Vector3(0.03, 0.02, 0.09) },
  );

  return root;
}

function buildMotionSensor(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit2_08_Motion_Sensor';

  // 1. Articulated Wall/Ceiling Mount Rose + Knurled Locking Collar + Swivel Ball Joint
  const bracket = new THREE.Group();
  bracket.name = 'Wall_Mount_Bracket';
  bracket.position.set(0, 0.095, 0);
  const roseGeo = createLathedBeveledCylinder(0.036, 0.012, 0.003, 28);
  roseGeo.rotateX(Math.PI * 0.5);
  addPart(bracket, roseGeo, mats.clinicalWhiteEnamel, 'Wall_Rose_Base');
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const scr = buildHexBolt(mats, `Rose_Screw_${i}`, 0.0026, 0.0024, mats.brushedAluminum);
    scr.rotation.x = Math.PI * 0.5;
    scr.position.set(Math.cos(a) * 0.025, Math.sin(a) * 0.025, 0.012);
    bracket.add(scr);
  }
  const stalkGeo = createLathedBeveledCylinder(0.011, 0.022, 0.002, 18);
  stalkGeo.rotateX(Math.PI * 0.5);
  addPart(bracket, stalkGeo, mats.polymerBlack, 'Swivel_Stalk', [0, 0, 0.01]);
  const nutGeo = createLathedBeveledCylinder(0.015, 0.009, 0.0015, 20);
  nutGeo.rotateX(Math.PI * 0.5);
  addPart(bracket, nutGeo, mats.knurledChrome, 'Swivel_LockCollar', [0, 0, 0.022]);
  root.add(bracket);

  const ballGeo = new THREE.SphereGeometry(0.013, 18, 14);
  finalizePbrGeometry(ballGeo);
  const ball = addPart(root, ballGeo, mats.polymerBlack, 'Swivel_Ball_Joint', [0, 0.095, 0.034]);

  // 2. Sculpted Two-Piece Tapered Trapezoidal PIR Shell + Sloped Brow Overhang + Side Louver Vents
  const housing = new THREE.Group();
  housing.name = 'Sensor_Body_Shell';
  housing.position.set(0, 0.084, 0.068);
  housing.rotation.x = 0.24;

  // Tapered trapezoidal rear housing + contoured crowned front cover + overhanging brow hood
  addPart(housing, createTrapezoidHoodGeometry(0.088, 0.138, 0.034, 0.80, 0.004), mats.clinicalWhiteEnamel, 'Sensor_Rear_Casing', [0, 0, -0.008]);
  addPart(housing, createTrapezoidHoodGeometry(0.080, 0.128, 0.024, 0.80, 0.009), mats.laminateCounterTop, 'Sensor_Front_Bezel', [0, 0, 0.009]);
  addPart(housing, createAngledWedgeHousingGeometry(0.072, 0.018, 0.014, 0.032, 0.005), mats.clinicalWhiteEnamel, 'Sensor_Brow_Overhang', [0, 0.062, 0.012]);
  // Recessed dark acoustic/ventilation side louvers angled cleanly along flanks
  for (let v = 0; v < 4; v++) {
    for (const sx of [-1, 1]) {
      addPart(housing, createChamferedBoxGeometry(0.004, 0.0045, 0.016, 0.0014, 2), mats.darkAnodizedMetal, `Side_Louver_${sx}_${v}`, [sx * 0.04, 0.02 + v * 0.009, 0], [0, 0, sx * 0.14]);
    }
  }
  // Recessed dark interior PIR chamber & gold pyroelectric sensor eye (visible through Fresnel lens)
  addPart(housing, createChamferedBoxGeometry(0.056, 0.062, 0.012, 0.004, 2), mats.polymerBlack, 'Interior_PIR_Chamber', [0, -0.014, 0.019]);
  addPart(housing, createChamferedBoxGeometry(0.016, 0.014, 0.004, 0.0015, 2), mats.brassLock, 'Pyroelectric_Element', [0, -0.014, 0.026]);

  // Curved Multi-Zone Segmented Fresnel PIR Optical Dome + Smooth Rounded Framing Collar
  addPart(housing, createHollowBeveledFrameGeometry(0.068, 0.078, 0.012, 0.007, 0.003, 0.014), mats.darkAnodizedMetal, 'Fresnel_Bezel_Ring', [0, -0.014, 0.024]);
  const domeGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.06, 24, 1, true, -Math.PI * 0.34, Math.PI * 0.68);
  finalizePbrGeometry(domeGeo, 14.0);
  const lens = addPart(housing, domeGeo, mats.fresnelLensMat, 'Fresnel_Lens_Dome', [0, -0.014, 0.008], [0, 0, 0], false, false);

  // Top-center recessed tri-color status light-pipe lens
  addPart(housing, createHollowBeveledFrameGeometry(0.022, 0.011, 0.006, 0.003, 0.0012, 0.004), mats.darkAnodizedMetal, 'LED_Collar', [0, 0.044, 0.023]);
  const led = addPart(
    housing,
    createChamferedBoxGeometry(0.015, 0.006, 0.007, 0.0025, 3),
    options.switchesActive ? mats.ledRedActive : mats.ledDimIdle,
    'Status_Indicator_LED',
    [0, 0.044, 0.024],
  );

  root.add(housing);

  explodableParts.push(
    { object: bracket, restPos: bracket.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.045) },
    { object: ball, restPos: ball.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.01) },
    { object: housing, restPos: housing.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.05) },
    { object: lens, restPos: lens.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.045) },
    { object: led, restPos: led.position.clone(), explodeOffset: new THREE.Vector3(0, 0.025, 0.045) },
  );

  return root;
}

function buildDomeSecurityCamera(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit2_53_Dome_SecurityCamera';

  const armed = options.switchesActive;

  // 1. Cast-Aluminum Wall Mounting Rose Flange + Swept Gooseneck Pendant Arm
  const arm = new THREE.Group();
  arm.name = 'Wall_Gooseneck_Arm';

  const wallGasketGeo = createLathedBeveledCylinder(0.055, 0.008, 0.002, 28);
  wallGasketGeo.rotateX(Math.PI * 0.5);
  addPart(arm, wallGasketGeo, mats.rubberGasket, 'Wall_Mount_Gasket', [0, 0.165, 0.004]);

  const flangeGeo = createLathedBeveledCylinder(0.052, 0.014, 0.004, 28);
  flangeGeo.rotateX(Math.PI * 0.5);
  addPart(arm, flangeGeo, mats.clinicalWhiteEnamel, 'Wall_Mount_Flange', [0, 0.165, 0.008]);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const bolt = buildHexBolt(mats, `Wall_LagBolt_${i}`, 0.0036, 0.0032, mats.chromeHardware);
    bolt.rotation.x = Math.PI * 0.5;
    bolt.position.set(Math.cos(a) * 0.037, 0.165 + Math.sin(a) * 0.037, 0.016);
    arm.add(bolt);
  }

  // Bottom EMT conduit knockout hub on wall rose
  addPart(arm, createLathedBeveledCylinder(0.011, 0.014, 0.002, 18), mats.knurledChrome, 'Conduit_Entry_Hub', [0, 0.104, 0.014]);
  addPart(
    arm,
    createCurvedWireGeometry(
      [
        [0, 0.165, 0.014],
        [0, 0.205, 0.068],
        [0, 0.214, 0.145],
        [0, 0.202, 0.178],
        [0, 0.168, 0.182],
      ],
      0.016,
      28,
      16,
    ),
    mats.clinicalWhiteEnamel,
    'Gooseneck_Tube_Arm',
  );
  // Machined pendant collar adapter between gooseneck and dome cap
  addPart(arm, createLathedBeveledCylinder(0.028, 0.024, 0.004, 24), mats.darkAnodizedMetal, 'Pendant_Adapter_Collar', [0, 0.165, 0.182]);
  root.add(arm);

  // 2. Heavy Die-Cast Dome Shroud & Trim Skirt
  const shroud = new THREE.Group();
  shroud.name = 'Dome_Cast_Shroud';
  shroud.position.set(0, 0.132, 0.182);

  addPart(shroud, createLathedBeveledCylinder(0.074, 0.032, 0.007, 32), mats.clinicalWhiteEnamel, 'Shroud_Upper_Bell', [0, 0.01, 0]);
  addPart(shroud, createHollowLathedCylinder(0.078, 0.064, 0.02, 0.003, 32), mats.darkAnodizedMetal, 'Dome_Trim_Skirt', [0, 0.002, 0]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const scr = buildHexBolt(mats, `Tamper_Screw_${i}`, 0.0022, 0.0018, mats.chromeHardware);
    scr.rotation.z = -Math.PI * 0.5;
    scr.rotation.y = a;
    scr.position.set(Math.cos(a) * 0.076, 0.002, Math.sin(a) * 0.076);
    shroud.add(scr);
  }
  root.add(shroud);

  // 3. Interior 3-Axis U-Yoke Gimbal + Tilted Optical Varifocal Camera Eye
  const gimbal = new THREE.Group();
  gimbal.name = 'Gimbal_Camera_Eye';
  gimbal.position.set(0, 0.104, 0.182);

  // Dark matte interior light-baffle bowl
  const linerGeo = new THREE.SphereGeometry(0.056, 24, 14, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48);
  finalizePbrGeometry(linerGeo);
  addPart(gimbal, linerGeo, mats.polymerBlack, 'Inner_Baffle_Liner', [0, 0.018, 0]);

  // U-Yoke gimbal arms
  for (const sx of [-1, 1]) {
    addPart(gimbal, createChamferedBoxGeometry(0.007, 0.044, 0.018, 0.002, 2), mats.darkAnodizedMetal, `Yoke_Arm_${sx > 0 ? 'R' : 'L'}`, [sx * 0.038, 0.006, 0]);
  }
  // Tilted camera sphere & stepped optical lens barrel pointing forward/down (+Z / -Y)
  const camEye = new THREE.Group();
  camEye.name = 'Tilted_Optics_Module';
  camEye.rotation.x = 0.48;

  const ballGeo = new THREE.SphereGeometry(0.033, 24, 18);
  finalizePbrGeometry(ballGeo);
  addPart(camEye, ballGeo, mats.polymerBlack, 'Camera_Optic_Orb');

  const barrelGeo = createHollowLathedCylinder(0.017, 0.013, 0.018, 0.0015, 24);
  barrelGeo.rotateX(Math.PI * 0.5);
  addPart(camEye, barrelGeo, mats.darkAnodizedMetal, 'Varifocal_Lens_Barrel', [0, 0, 0.028]);

  const lensDiskGeo = new THREE.CylinderGeometry(0.0132, 0.0132, 0.004, 24);
  lensDiskGeo.rotateX(Math.PI * 0.5);
  finalizePbrGeometry(lensDiskGeo);
  addPart(camEye, lensDiskGeo, mats.cctvLensGlassMat, 'Optical_Glass_Element', [0, 0, 0.034]);
  gimbal.add(camEye);
  root.add(gimbal);

  // 4. IR Night-Vision LED Emitter Ring inside tilted eye (moves in unison with Tilted_Optics_Module & Gimbal_Camera_Eye)
  const irRing = new THREE.Group();
  irRing.name = 'IR_NightVision_Ring';
  const irBaseGeo = createHollowLathedCylinder(0.026, 0.0175, 0.005, 0.001, 24);
  irBaseGeo.rotateX(Math.PI * 0.5);
  addPart(irRing, irBaseGeo, mats.polymerBlack, 'IR_Ring_Carrier', [0, 0, 0.028]);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const ledGeo = new THREE.SphereGeometry(0.0022, 8, 8);
    finalizePbrGeometry(ledGeo);
    addPart(irRing, ledGeo, armed ? mats.ledRedActive : mats.ledDimIdle, `IR_Diode_${i}`, [Math.cos(a) * 0.0215, Math.sin(a) * 0.0215, 0.03]);
  }
  camEye.add(irRing);

  // 5. Smoked Polycarbonate Hemispherical Protective Dome
  const domeGeo = new THREE.SphereGeometry(0.065, 32, 20, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
  finalizePbrGeometry(domeGeo);
  const smokedDome = addPart(root, domeGeo, mats.temperedGlass, 'Smoked_Poly_Dome', [0, 0.128, 0.182], [0, 0, 0], false, false);

  // 6. Front Skirt Recording / Armed Status LED
  const statusLed = new THREE.Group();
  statusLed.name = 'Status_Light_LED';
  statusLed.position.set(0, 0.132, 0.258);
  const bezelGeo = createHollowLathedCylinder(0.007, 0.0042, 0.005, 0.001, 16);
  bezelGeo.rotateX(Math.PI * 0.5);
  addPart(statusLed, bezelGeo, mats.knurledChrome, 'Status_LED_Bezel');
  const jewelGeo = new THREE.SphereGeometry(0.004, 12, 10);
  finalizePbrGeometry(jewelGeo);
  addPart(statusLed, jewelGeo, armed ? mats.ledRedActive : mats.ledDimIdle, 'Status_LED_Jewel', [0, 0, 0.002]);
  root.add(statusLed);

  explodableParts.push(
    { object: arm, restPos: arm.position.clone(), explodeOffset: new THREE.Vector3(0, 0.03, -0.05) },
    { object: shroud, restPos: shroud.position.clone(), explodeOffset: new THREE.Vector3(0, 0.035, 0) },
    { object: gimbal, restPos: gimbal.position.clone(), explodeOffset: new THREE.Vector3(0, -0.02, 0.02) },
    { object: irRing, restPos: irRing.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.03) },
    { object: smokedDome, restPos: smokedDome.position.clone(), explodeOffset: new THREE.Vector3(0, -0.08, 0.03) },
    { object: statusLed, restPos: statusLed.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.04) },
  );

  return root;
}

function buildBulletSecurityCamera(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit2_54_Bullet_SecurityCamera';

  const armed = options.switchesActive;

  // 1. Die-Cast Weatherproof Wall Junction Box + Cable Gland
  const jBox = new THREE.Group();
  jBox.name = 'Wall_Junction_Box';
  jBox.position.set(0, 0.082, 0.02);

  addPart(jBox, createChamferedBoxGeometry(0.102, 0.102, 0.006, 0.003, 2), mats.rubberGasket, 'Junction_Wall_Gasket', [0, 0, -0.017]);
  addPart(jBox, createChamferedBoxGeometry(0.096, 0.096, 0.038, 0.008, 3), mats.industrialSteelGray, 'Junction_Box_Body');
  addPart(jBox, createChamferedBoxGeometry(0.088, 0.088, 0.008, 0.004, 2), mats.clinicalWhiteEnamel, 'Junction_Face_Cover', [0, 0, 0.019]);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const bolt = buildHexBolt(mats, `Box_Bolt_${sx}_${sy}`, 0.003, 0.0028, mats.chromeHardware);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(sx * 0.033, sy * 0.033, 0.024);
      jBox.add(bolt);
    }
  }
  addPart(jBox, createLathedBeveledCylinder(0.011, 0.016, 0.002, 16), mats.knurledChrome, 'Bottom_EMT_Gland', [0, -0.056, 0]);
  root.add(jBox);

  // 2. Articulated Swivel Ball/Knuckle Arm + Braided Armored Flex Whip
  const swivel = new THREE.Group();
  swivel.name = 'Swivel_Arm_Link';
  const baseRingGeo = createLathedBeveledCylinder(0.024, 0.012, 0.002, 22);
  baseRingGeo.rotateX(Math.PI * 0.5);
  addPart(swivel, baseRingGeo, mats.darkAnodizedMetal, 'Arm_Mount_Flange', [0, 0.082, 0.044]);
  addPart(
    swivel,
    createCurvedWireGeometry(
      [
        [0, 0.082, 0.048],
        [0, 0.086, 0.085],
        [0, 0.096, 0.125],
      ],
      0.011,
      16,
      12,
    ),
    mats.darkAnodizedMetal,
    'Articulated_Arm_Neck',
  );
  const knuckleGeo = new THREE.SphereGeometry(0.015, 16, 12);
  finalizePbrGeometry(knuckleGeo);
  addPart(swivel, knuckleGeo, mats.darkAnodizedMetal, 'Swivel_Ball_Knuckle', [0, 0.096, 0.128]);
  addPart(
    swivel,
    createCurvedWireGeometry(
      [
        [0, 0.026, 0.02],
        [0, 0.016, 0.072],
        [0, 0.046, 0.118],
        [0, 0.082, 0.145],
      ],
      0.0048,
      18,
      10,
    ),
    mats.wireBlack,
    'Armored_Flex_Cable',
  );
  root.add(swivel);

  // Articulated Swivel Ball Pivot (centered cleanly at Swivel_Ball_Knuckle [0, 0.096, 0.128])
  const panPivot = new THREE.Group();
  panPivot.name = 'BulletCam_PanPivot';
  panPivot.position.set(0, 0.096, 0.128);
  const camPivotPos = new THREE.Vector3(0, 0.008, 0.070);
  const camTiltX = 0.14;

  // 3. Sculpted Aluminum Camera Body Shell + Rear Cap + Cooling Fins
  const shell = new THREE.Group();
  shell.name = 'Camera_Body_Shell';
  shell.position.copy(camPivotPos);
  shell.rotation.x = camTiltX;

  addPart(shell, createTrapezoidHoodGeometry(0.074, 0.07, 0.134, 0.9, 0.009), mats.darkAnodizedMetal, 'Camera_Main_Chassis', [0, 0, 0]);
  const rearCapGeo = createLathedBeveledCylinder(0.032, 0.016, 0.003, 24);
  rearCapGeo.rotateX(Math.PI * 0.5);
  addPart(shell, rearCapGeo, mats.industrialSteelGray, 'Camera_Rear_Cap', [0, 0, -0.075]);
  // Machined heatsink ribs along lower flanks
  for (let f = 0; f < 4; f++) {
    for (const sx of [-1, 1]) {
      addPart(shell, createChamferedBoxGeometry(0.005, 0.004, 0.072, 0.0012, 2), mats.industrialSteelGray, `Heatsink_Fin_${sx}_${f}`, [sx * 0.036, -0.012 + f * 0.007, -0.01]);
    }
  }
  addPart(shell, createChamferedBoxGeometry(0.026, 0.018, 0.034, 0.004, 2), mats.darkAnodizedMetal, 'Lower_Swivel_Foot', [0, -0.036, -0.045]);
  panPivot.add(shell);

  // 4. Contoured Wraparound White Sunshield Visor Hood
  const visor = addPart(
    panPivot,
    createBulletCameraVisorGeometry(0.045, 0.156),
    mats.clinicalWhiteEnamel,
    'Sunshield_Visor_Hood',
    [camPivotPos.x, camPivotPos.y + 0.004, camPivotPos.z + 0.018],
    [camTiltX, 0, 0],
  );

  // 5. Recessed Varifocal Optical Lens Assembly + Glass Element
  const optics = new THREE.Group();
  optics.name = 'Optical_Lens_Assembly';
  optics.position.copy(camPivotPos);
  optics.rotation.x = camTiltX;

  const bezelGeo = createHollowLathedCylinder(0.032, 0.026, 0.012, 0.002, 28);
  bezelGeo.rotateX(Math.PI * 0.5);
  addPart(optics, bezelGeo, mats.polymerBlack, 'Front_Optics_Baffle', [0, 0, 0.068]);

  const lensRingGeo = createHollowLathedCylinder(0.016, 0.012, 0.014, 0.0015, 24);
  lensRingGeo.rotateX(Math.PI * 0.5);
  addPart(optics, lensRingGeo, mats.darkAnodizedMetal, 'Lens_Barrel_Collar', [0, 0, 0.07]);

  const glassGeo = new THREE.CylinderGeometry(0.0124, 0.0124, 0.004, 24);
  glassGeo.rotateX(Math.PI * 0.5);
  finalizePbrGeometry(glassGeo);
  addPart(optics, glassGeo, mats.cctvLensGlassMat, 'Front_Optical_Lens', [0, 0, 0.075]);
  panPivot.add(optics);

  // 6. IR Night-Vision Emitter Ring
  const irRing = new THREE.Group();
  irRing.name = 'IR_Emitter_Ring';
  irRing.position.copy(camPivotPos);
  irRing.rotation.x = camTiltX;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const diodeGeo = new THREE.SphereGeometry(0.0024, 8, 8);
    finalizePbrGeometry(diodeGeo);
    addPart(irRing, diodeGeo, armed ? mats.ledRedActive : mats.ledDimIdle, `IR_Emitter_${i}`, [Math.cos(a) * 0.0215, Math.sin(a) * 0.0215, 0.073]);
  }
  panPivot.add(irRing);

  // 7. Chin Armed Status LED
  const statusLed = new THREE.Group();
  statusLed.name = 'Status_Light_LED';
  statusLed.position.copy(camPivotPos);
  statusLed.rotation.x = camTiltX;
  const ledGeo = new THREE.SphereGeometry(0.0036, 10, 8);
  finalizePbrGeometry(ledGeo);
  addPart(statusLed, ledGeo, armed ? mats.ledRedActive : mats.ledDimIdle, 'Status_LED_Indicator', [0, -0.024, 0.072]);
  panPivot.add(statusLed);
  root.add(panPivot);

  explodableParts.push(
    { object: jBox, restPos: jBox.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.05) },
    { object: swivel, restPos: swivel.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.02) },
    { object: shell, restPos: shell.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.02) },
    { object: visor, restPos: visor.position.clone(), explodeOffset: new THREE.Vector3(0, 0.045, 0.04) },
    { object: optics, restPos: optics.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.07) },
    { object: irRing, restPos: irRing.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.09) },
    { object: statusLed, restPos: statusLed.position.clone(), explodeOffset: new THREE.Vector3(0, -0.02, 0.09) },
  );

  return root;
}

function buildAlarmKeypadPanel(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit2_55_Alarm_Keypad';

  const W = 0.194;
  const H = 0.148;
  const armed = options.switchesActive;

  // 1. Wall-Mounted Backbox, Tapered Console Shell, Sounder Vents & Fascia Plate
  const housing = new THREE.Group();
  housing.name = 'Keypad_Back_Housing';
  addPart(housing, createChamferedBoxGeometry(W - 0.004, H - 0.004, 0.006, 0.003, 2), mats.rubberGasket, 'Wall_Mount_Gasket', [0, H * 0.5, 0.003]);
  addPart(housing, createChamferedBoxGeometry(W - 0.006, H - 0.006, 0.018, 0.006, 3), mats.darkAnodizedMetal, 'Rear_Backplate_Box', [0, H * 0.5, 0.014]);
  addPart(housing, createAngledWedgeHousingGeometry(W, H, 0.032, 0.022, 0.006), mats.industrialSteelGray, 'Console_Wedge_Shell', [0, H * 0.5, 0.027]);
  addPart(housing, createHollowBeveledFrameGeometry(W + 0.002, H + 0.002, 0.012, 0.009, 0.003, 0.007), mats.darkAnodizedMetal, 'Perimeter_Armor_Bezel', [0, H * 0.5, 0.036]);

  // Piezo alarm sounder louver vents on left/right sides
  for (const sx of [-1, 1]) {
    for (let v = 0; v < 3; v++) {
      addPart(housing, createChamferedBoxGeometry(0.004, 0.005, 0.014, 0.001, 1), mats.polymerBlack, `Piezo_Vent_${sx}_${v}`, [sx * (W * 0.5 - 0.001), 0.048 + v * 0.014, 0.024]);
    }
  }
  // Bottom EMT cable gland
  addPart(housing, createLathedBeveledCylinder(0.009, 0.014, 0.0015, 16), mats.knurledChrome, 'Bottom_Conduit_Gland', [0, -0.007, 0.016]);
  // Printed fascia legend card
  addPart(housing, createBeveledDecalCardGeometry(W - 0.02, H - 0.02, 0.003, 0.004), mats.alarmKeypadFasciaMat, 'Keypad_Fascia_Legend', [0, H * 0.5, 0.038]);
  root.add(housing);

  // 2. Backlit Alarm Status LCD Display (Armed Delay vs Disarmed)
  const lcd = new THREE.Group();
  lcd.name = 'Alarm_LCD_Display';
  lcd.position.set(-0.022, 0.104, 0.041);
  addPart(lcd, createHollowBeveledFrameGeometry(0.114, 0.036, 0.007, 0.004, 0.0015, 0.004), mats.polymerBlack, 'LCD_Bezel_Frame');
  addPart(
    lcd,
    createBeveledDecalCardGeometry(0.104, 0.028, 0.003, 0.002),
    armed ? mats.alarmKeypadLcdArmedMat : mats.alarmKeypadLcdDisarmedMat,
    'LCD_Screen_Panel',
    [0, 0, 0.001],
  );
  addPart(lcd, createBeveledGlassPanelGeometry(0.106, 0.03, 0.002, 0.002), mats.temperedGlass, 'LCD_Cover_Lens', [0, 0, 0.0035], [0, 0, 0], false, false);
  root.add(lcd);

  // 3. 3x4 Tactile Polymer Numeric Dialpad Keys (1-9, *, 0, #) positioned cleanly beside digit labels
  const dialpad = new THREE.Group();
  dialpad.name = 'Numeric_Dialpad_Keys';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const kx = -0.05 + c * 0.0295;
      const ky = 0.072 - r * 0.0145;
      addPart(dialpad, createChamferedBoxGeometry(0.0155, 0.0095, 0.007, 0.0022, 2), mats.polymerBlack, `DialKey_${r}_${c}`, [kx, ky, 0.042]);
      addPart(dialpad, createChamferedBoxGeometry(0.01, 0.002, 0.002, 0.0005, 1), armed ? mats.ledAmberActive : mats.ledGreenActive, `DialKey_Backlight_${r}_${c}`, [kx, ky - 0.0026, 0.046]);
    }
  }
  root.add(dialpad);

  // 4. Right Column Quick-Function & Panic Buttons (STAY / AWAY / BYP / PANIC) beside labels
  const fnKeys = new THREE.Group();
  fnKeys.name = 'Function_Quick_Keys';
  const fnDefs = [
    { name: 'Key_Stay', y: 0.072, mat: mats.pushButtonBlue },
    { name: 'Key_Away', y: 0.0575, mat: mats.pushButtonAmber },
    { name: 'Key_Bypass', y: 0.043, mat: mats.industrialSteelGray },
    { name: 'Key_Panic', y: 0.0285, mat: mats.pushButtonRed },
  ];
  fnDefs.forEach((fk) => {
    if (fk.name === 'Key_Panic') {
      addPart(fnKeys, createHollowBeveledFrameGeometry(0.024, 0.013, 0.006, 0.0025, 0.001, 0.003), mats.yellowPolyStrap, 'Panic_Guard_Collar', [0.065, fk.y, 0.041]);
    }
    addPart(fnKeys, createChamferedBoxGeometry(0.018, 0.009, 0.007, 0.0022, 2), fk.mat, fk.name, [0.065, fk.y, 0.043]);
  });
  root.add(fnKeys);

  // 5. RFID Keyfob Tap Zone
  const rfid = new THREE.Group();
  rfid.name = 'RFID_Tap_Zone';
  rfid.position.set(0.056, 0.104, 0.041);
  addPart(rfid, createHollowBeveledFrameGeometry(0.036, 0.034, 0.006, 0.004, 0.0015, 0.006), mats.brushedAluminum, 'RFID_Reader_Bezel');
  addPart(rfid, createChamferedBoxGeometry(0.028, 0.026, 0.004, 0.004, 2), mats.polymerBlack, 'RFID_Tap_Pad', [0, 0, 0.001]);
  root.add(rfid);

  // 6. Status LEDs Bank (Armed / Ready / Trouble) inside top-left LED bezel pocket
  const leds = new THREE.Group();
  leds.name = 'Status_LEDs_Bank';
  const ledSpecs = [
    { name: 'LED_Armed', x: -0.068, mat: armed ? mats.ledRedActive : mats.ledDimIdle },
    { name: 'LED_Ready', x: -0.056, mat: armed ? mats.ledDimIdle : mats.ledGreenActive },
    { name: 'LED_Trouble', x: -0.044, mat: armed ? mats.ledAmberActive : mats.ledDimIdle },
  ];
  ledSpecs.forEach((l) => {
    const lGeo = new THREE.SphereGeometry(0.0032, 10, 8);
    finalizePbrGeometry(lGeo);
    addPart(leds, lGeo, l.mat, l.name, [l.x, 0.129, 0.042]);
  });
  root.add(leds);

  // 7. Hinged Smoked Polycarbonate Protective Flip-Cover Flap (centered hinge spine pin!)
  const flapHinge = new THREE.Group();
  flapHinge.name = 'Cover_Flap_Hinge';
  flapHinge.position.set(0, H - 0.004, 0.047);

  const spineGeo = createLathedBeveledCylinder(0.0045, 0.148, 0.001, 14);
  spineGeo.rotateZ(Math.PI * 0.5);
  addPart(flapHinge, spineGeo, mats.chromeHardware, 'Cover_Hinge_Pin', [0.074, 0, 0]);
  addPart(flapHinge, createHollowBeveledFrameGeometry(W - 0.008, H - 0.016, 0.007, 0.006, 0.002, 0.006), mats.darkAnodizedMetal, 'Cover_Flap_Rim', [0, -H * 0.5 + 0.008, 0.002]);
  addPart(flapHinge, createBeveledGlassPanelGeometry(W - 0.018, H - 0.026, 0.003, 0.005), mats.temperedGlass, 'Cover_Smoked_Shield', [0, -H * 0.5 + 0.008, 0.002], [0, 0, 0], false, false);
  addPart(flapHinge, createChamferedBoxGeometry(0.042, 0.008, 0.01, 0.002, 2), mats.polymerBlack, 'Cover_Lift_Tab', [0, -H + 0.016, 0.006]);

  root.add(flapHinge);
  hingedSet.add(flapHinge);
  hingedParts.push({
    group: flapHinge,
    axis: 'x',
    closedRad: 0,
    openRad: -1.95,
    closedPos: flapHinge.position.clone(),
  });

  explodableParts.push(
    { object: flapHinge, restPos: flapHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0.02, 0.08) },
    { object: lcd, restPos: lcd.position.clone(), explodeOffset: new THREE.Vector3(0, 0.02, 0.045) },
    { object: dialpad, restPos: dialpad.position.clone(), explodeOffset: new THREE.Vector3(-0.015, 0, 0.05) },
    { object: fnKeys, restPos: fnKeys.position.clone(), explodeOffset: new THREE.Vector3(0.02, 0, 0.05) },
    { object: rfid, restPos: rfid.position.clone(), explodeOffset: new THREE.Vector3(0.02, 0.02, 0.045) },
    { object: leds, restPos: leds.position.clone(), explodeOffset: new THREE.Vector3(-0.02, 0.02, 0.045) },
  );

  return root;
}

export function buildKit2Asset(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
): BuiltDetroitAsset {
  const hingedParts: HingedPartSpec[] = [];
  const explodableParts: ExplodablePartSpec[] = [];
  const hingedSet = new Set<THREE.Object3D>();

  let root: THREE.Group;
  if (assetId === 'kit2_05_breaker_panel') {
    root = buildBreakerPanel(mats, options, hingedParts, explodableParts, hingedSet);
  } else if (assetId === 'kit2_06_biometric_reader') {
    root = buildBiometricReader(mats, options, explodableParts);
  } else if (assetId === 'kit2_07_shutter_control_box') {
    root = buildShutterControlBox(mats, options, explodableParts);
  } else if (assetId === 'kit2_53_dome_security_camera') {
    root = buildDomeSecurityCamera(mats, options, explodableParts);
  } else if (assetId === 'kit2_54_bullet_security_camera') {
    root = buildBulletSecurityCamera(mats, options, explodableParts);
  } else if (assetId === 'kit2_55_alarm_keypad') {
    root = buildAlarmKeypadPanel(mats, options, hingedParts, explodableParts, hingedSet);
  } else {
    root = buildMotionSensor(mats, options, explodableParts);
  }

  return finalizeBuiltDetroitAsset(assetId, root, hingedParts, explodableParts, hingedSet);
}
