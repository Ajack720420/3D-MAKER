import * as THREE from 'three';
import {
  addPart,
  BuiltDetroitAsset,
  ExplodablePartSpec,
  HingedPartSpec,
} from '../assetBuildHelpers';
import { finalizeBuiltDetroitAsset } from '../detroitAnimations';
import { DetroitAssetId, DetroitStudioOptions } from '../detroitTypes';
import {
  createAioCoolerTubeGeometry,
  createAngledWedgeHousingGeometry,
  createBeveledDecalCardGeometry,
  createBeveledGlassPanelGeometry,
  createChamferedBoxGeometry,
  createConsoleFinShellGeometry,
  createDslrBodyGeometry,
  createGamepadShellGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLaptopWedgeBaseGeometry,
  createLathedBeveledCylinder,
  createOverEarHeadphoneBandGeometry,
  createRoundedTabletChassisGeometry,
  createSculptedPistolCradleGeometry,
  createTrapezoidHoodGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';

/**
 * Reusable upright next-gen console tower grounded cleanly at y = 0.
 */
export function buildGameConsoleProp(
  mats: DetroitMaterials,
  name = 'Gaming_Console_Tower',
  scale = 1.0,
  ledActive = true,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Circular anti-slip stand base seated at y=0..0.012
  addPart(g, createLathedBeveledCylinder(0.082, 0.010, 0.002, 28), mats.polymerBlack, `${name}_StandBase`, [0, 0, 0]);
  addPart(g, createLathedBeveledCylinder(0.068, 0.004, 0.001, 24), mats.darkAnodizedMetal, `${name}_StandCollar`, [0, 0.009, 0]);

  // Gloss piano-black contoured inner thermal chassis
  addPart(g, createChamferedBoxGeometry(0.066, 0.348, 0.214, 0.014, 3), mats.consolePianoBlack, `${name}_InnerCore`, [0, 0.184, 0]);

  // Top louvered exhaust vents
  for (let v = 0; v < 5; v++) {
    addPart(g, createChamferedBoxGeometry(0.056, 0.005, 0.012, 0.001, 1), mats.rubberGasket, `${name}_TopVent_${v + 1}`, [0, 0.357, -0.072 + v * 0.034]);
  }

  // Sculpted flared outer white shell fins (left & right wings)
  const finGeo = createConsoleFinShellGeometry(0.362, 0.244, 0.011);
  addPart(g, finGeo, mats.consoleWhiteShell, `${name}_LeftFin`, [-0.040, 0.010, 0]);
  addPart(g, finGeo, mats.consoleWhiteShell, `${name}_RightFin`, [0.040, 0.010, 0]);

  // Optical disc drive bump & front slot on right flank
  addPart(g, createChamferedBoxGeometry(0.016, 0.175, 0.022, 0.005, 2), mats.consoleWhiteShell, `${name}_DiscDriveBulge`, [0.044, 0.115, 0.092]);
  addPart(g, createChamferedBoxGeometry(0.004, 0.125, 0.005, 0.001, 1), mats.rubberGasket, `${name}_DiscSlot`, [0.048, 0.115, 0.112]);

  // Glowing front power lightbar strips along inner bevel
  const ledMat = ledActive ? mats.ledBlueActive : mats.ledDimIdle;
  for (const sx of [-1, 1]) {
    addPart(g, createChamferedBoxGeometry(0.004, 0.23, 0.006, 0.001, 1), ledMat, `${name}_StatusStrip_${sx > 0 ? 'R' : 'L'}`, [sx * 0.032, 0.215, 0.106]);
  }

  // Front USB-C / USB-A / power/eject micro-buttons
  addPart(g, createChamferedBoxGeometry(0.012, 0.018, 0.004, 0.001, 1), mats.chromeHardware, `${name}_FrontUsbC`, [0, 0.115, 0.108]);
  addPart(g, createLathedBeveledCylinder(0.0032, 0.004, 0.0008, 12), mats.silverAnodizedAluminum, `${name}_PowerBtn`, [0, 0.068, 0.107], [Math.PI * 0.5, 0, 0]);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Reusable ergonomic wireless gamepad controller grounded at y = 0.
 */
export function buildWirelessControllerProp(
  mats: DetroitMaterials,
  name = 'Wireless_Controller',
  variant: 'white' | 'obsidian' = 'white',
  scale = 1.0,
  ledActive = true,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const shellMat = variant === 'white' ? mats.consoleWhiteShell : mats.polymerBlack;
  addPart(g, createGamepadShellGeometry(0.156, 0.038, 0.104), shellMat, `${name}_Shell`, [0, 0.002, 0]);

  // Contoured black lower grip inlay & front touchpad slab
  addPart(g, createChamferedBoxGeometry(0.074, 0.010, 0.036, 0.003, 2), mats.consolePianoBlack, `${name}_TouchpadPlate`, [0, 0.036, -0.022]);
  const barMat = ledActive ? mats.rgbCyanGlow : mats.ledDimIdle;
  for (const sx of [-1, 1]) {
    addPart(g, createChamferedBoxGeometry(0.003, 0.003, 0.032, 0.0005, 1), barMat, `${name}_Lightbar_${sx > 0 ? 'R' : 'L'}`, [sx * 0.038, 0.038, -0.022]);
  }

  // Twin concave analog thumbsticks (shafts + rubberized caps)
  for (const sx of [-1, 1]) {
    addPart(g, createLathedBeveledCylinder(0.0055, 0.010, 0.001, 14), mats.darkAnodizedMetal, `${name}_StickShaft_${sx > 0 ? 'R' : 'L'}`, [sx * 0.023, 0.036, 0.008]);
    addPart(g, createLathedBeveledCylinder(0.0115, 0.005, 0.002, 18), mats.rubberGasket, `${name}_StickCap_${sx > 0 ? 'R' : 'L'}`, [sx * 0.023, 0.045, 0.008]);
  }

  // Left cross D-pad
  addPart(g, createChamferedBoxGeometry(0.024, 0.005, 0.0075, 0.0015, 1), mats.darkAnodizedMetal, `${name}_DPadH`, [-0.044, 0.038, -0.012]);
  addPart(g, createChamferedBoxGeometry(0.0075, 0.005, 0.024, 0.0015, 1), mats.darkAnodizedMetal, `${name}_DPadV`, [-0.044, 0.038, -0.012]);

  // Right 4 face action buttons
  const faceColors = [mats.ledGreenActive, mats.ledRedActive, mats.ledBlueActive, mats.ledAmberActive];
  const faceOffsets: Array<[number, number]> = [
    [0.044, -0.002],
    [0.054, -0.012],
    [0.034, -0.012],
    [0.044, -0.022],
  ];
  faceOffsets.forEach(([bx, bz], idx) => {
    addPart(g, createLathedBeveledCylinder(0.0044, 0.0045, 0.001, 12), mats.consolePianoBlack, `${name}_Btn_${idx + 1}`, [bx, 0.037, bz]);
    addPart(g, createLathedBeveledCylinder(0.0024, 0.0015, 0.0004, 10), faceColors[idx], `${name}_BtnDot_${idx + 1}`, [bx, 0.041, bz]);
  });

  // Shoulder bumpers (L1/R1) & triggers (L2/R2)
  for (const sx of [-1, 1]) {
    addPart(g, createChamferedBoxGeometry(0.032, 0.009, 0.012, 0.003, 2), mats.polymerBlack, `${name}_Bumper_${sx > 0 ? 'R' : 'L'}`, [sx * 0.046, 0.030, -0.047]);
    addPart(g, createChamferedBoxGeometry(0.028, 0.014, 0.014, 0.0035, 2), mats.darkAnodizedMetal, `${name}_Trigger_${sx > 0 ? 'R' : 'L'}`, [sx * 0.046, 0.016, -0.049], [0.28, 0, 0]);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Reusable pro DSLR camera with sculpted grip, pentaprism hump, live-view LCD & 24-70mm zoom lens.
 */
export function buildDslrCameraProp(
  mats: DetroitMaterials,
  name = 'DSLR_Camera',
  scale = 1.0,
  withHood = true,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Sculpted magnesium chassis + vulcanite grip wrap
  addPart(g, createDslrBodyGeometry(0.144, 0.106, 0.068), mats.gunRackCharcoalSteel, `${name}_MagnesiumBody`, [0, 0, 0]);
  addPart(g, createChamferedBoxGeometry(0.030, 0.064, 0.028, 0.008, 3), mats.dslrLeatherette, `${name}_FingerGrip`, [-0.048, 0.038, 0.022]);
  // Front red pro badge stripe & shutter release button
  addPart(g, createChamferedBoxGeometry(0.004, 0.022, 0.004, 0.001, 1), mats.pushButtonRed, `${name}_GripBadgeStripe`, [-0.038, 0.056, 0.032]);
  addPart(g, createLathedBeveledCylinder(0.0062, 0.006, 0.0015, 14), mats.chromeHardware, `${name}_ShutterButton`, [-0.046, 0.078, 0.018], [0.22, 0, 0]);

  // Top pentaprism optical viewfinder hump + silver flash hot-shoe rails + knurled mode & ISO dials
  addPart(g, createTrapezoidHoodGeometry(0.054, 0.030, 0.056, 0.68, 0.005), mats.gunRackCharcoalSteel, `${name}_PentaprismHump`, [0.008, 0.090, -0.004]);
  addPart(g, createChamferedBoxGeometry(0.024, 0.004, 0.024, 0.001, 1), mats.chromeHardware, `${name}_HotShoeMount`, [0.008, 0.106, -0.006]);
  addPart(g, createLathedBeveledCylinder(0.0125, 0.010, 0.0018, 20), mats.knurledSteelDark, `${name}_ModeDial`, [0.044, 0.077, -0.006]);
  addPart(g, createLathedBeveledCylinder(0.0095, 0.008, 0.0015, 18), mats.knurledSteelDark, `${name}_ExposureDial`, [-0.034, 0.077, -0.008]);

  // Rear 3.2" tilting Live-View LCD screen + d-pad selector wheel
  addPart(g, createChamferedBoxGeometry(0.078, 0.056, 0.006, 0.002, 1), mats.polymerBlack, `${name}_LcdBezel`, [0.008, 0.038, -0.024]);
  const lcdCard = createBeveledDecalCardGeometry(0.070, 0.048, 0.002, 0.001);
  lcdCard.rotateY(Math.PI);
  addPart(g, lcdCard, mats.dslrLcdScreenMat, `${name}_LiveViewLCD`, [0.008, 0.038, -0.027]);

  // Side chrome strap eyelets (centered symmetrically around bracket)
  for (const sx of [-1, 1]) {
    const lug = createLathedBeveledCylinder(0.005, 0.008, 0.001, 12);
    lug.translate(0, -0.004, 0);
    lug.rotateZ(Math.PI * 0.5);
    addPart(g, lug, mats.chromeHardware, `${name}_StrapLug_${sx > 0 ? 'L' : 'R'}`, [sx * 0.072, 0.064, -0.004]);
  }

  // Detachable 24-70mm f/2.8 Pro Zoom Lens Assembly extending along +Z
  const lensGrp = new THREE.Group();
  lensGrp.name = `${name}_ZoomLens_24_70`;
  lensGrp.position.set(0.008, 0.044, 0.014);

  const bayonet = createLathedBeveledCylinder(0.034, 0.012, 0.002, 28);
  bayonet.rotateX(Math.PI * 0.5);
  addPart(lensGrp, bayonet, mats.chromeHardware, `${name}_BayonetMount`, [0, 0, 0]);

  const rearBarrel = createLathedBeveledCylinder(0.036, 0.036, 0.002, 28);
  rearBarrel.rotateX(Math.PI * 0.5);
  addPart(lensGrp, rearBarrel, mats.gunRackCharcoalSteel, `${name}_LensBarrelRear`, [0, 0, 0.010]);

  const zoomRing = createLathedBeveledCylinder(0.0385, 0.032, 0.002, 28);
  zoomRing.rotateX(Math.PI * 0.5);
  addPart(lensGrp, zoomRing, mats.knurledSteelDark, `${name}_ZoomRing`, [0, 0, 0.044]);

  const goldRing = createLathedBeveledCylinder(0.0372, 0.004, 0.0005, 28);
  goldRing.rotateX(Math.PI * 0.5);
  addPart(lensGrp, goldRing, mats.goldJewelry, `${name}_ProGoldStripe`, [0, 0, 0.076]);

  const focusRing = createLathedBeveledCylinder(0.0375, 0.022, 0.002, 28);
  focusRing.rotateX(Math.PI * 0.5);
  addPart(lensGrp, focusRing, mats.knurledSteelDark, `${name}_FocusRing`, [0, 0, 0.080]);

  const frontHousing = createHollowLathedCylinder(0.0365, 0.0315, 0.018, 0.0015, 28);
  frontHousing.rotateX(Math.PI * 0.5);
  addPart(lensGrp, frontHousing, mats.gunNitrideBlack, `${name}_FrontLensCollar`, [0, 0, 0.098]);

  // Deep multi-coated camera lens optics: recessed dark iris baffle + dark glass core + subtle emerald AR coating ring
  const innerBaffle = createHollowLathedCylinder(0.031, 0.019, 0.006, 0.001, 24);
  innerBaffle.rotateX(Math.PI * 0.5);
  addPart(lensGrp, innerBaffle, mats.gunRackCharcoalSteel, `${name}_ApertureIris`, [0, 0, 0.101]);

  const deepOptic = createLathedBeveledCylinder(0.029, 0.003, 0.001, 24);
  deepOptic.rotateX(Math.PI * 0.5);
  addPart(lensGrp, deepOptic, mats.consolePianoBlack, `${name}_OpticalGlassCore`, [0, 0, 0.103]);

  const arRing = createHollowLathedCylinder(0.025, 0.021, 0.002, 0.0005, 24);
  arRing.rotateX(Math.PI * 0.5);
  addPart(lensGrp, arRing, mats.opticEmeraldLens, `${name}_ARCoatingSheen`, [0, 0, 0.1065]);

  const frontGlass = createLathedBeveledCylinder(0.0305, 0.003, 0.001, 24);
  frontGlass.rotateX(Math.PI * 0.5);
  addPart(lensGrp, frontGlass, mats.temperedGlass, `${name}_FrontElementGlass`, [0, 0, 0.107], [0, 0, 0], false, false);

  if (withHood) {
    const hood = createHollowLathedCylinder(0.041, 0.037, 0.026, 0.0015, 28);
    hood.rotateX(Math.PI * 0.5);
    addPart(lensGrp, hood, mats.polymerBlack, `${name}_LensHood`, [0, 0, 0.108]);
  }
  g.add(lensGrp);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Reusable ultra-slim CNC unibody tablet slate (centered at local origin, width x height in XY, facing +Z).
 */
export function buildTabletProp(
  mats: DetroitMaterials,
  name = 'Pro_Tablet',
  width = 0.28,
  height = 0.21,
  screenOn = true,
  withStylus = true,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Rounded CNC silver aluminum unibody chassis
  addPart(g, createRoundedTabletChassisGeometry(width, height, 0.0075, 0.014), mats.silverAnodizedAluminum, `${name}_AluminumUnibody`, [0, 0, 0]);
  // Dark glass display bezel + vibrant OS screen card
  addPart(g, createRoundedTabletChassisGeometry(width - 0.008, height - 0.008, 0.002, 0.011), mats.consolePianoBlack, `${name}_GlassBezel`, [0, 0, 0.0038]);
  addPart(
    g,
    createBeveledDecalCardGeometry(width - 0.024, height - 0.024, 0.0016, 0.0005),
    screenOn ? mats.tabletScreenMat : mats.consolePianoBlack,
    `${name}_OLED_Screen`,
    [0, 0, 0.0052],
  );

  // Rear triple-lens Pro camera square island (-Z side)
  addPart(g, createChamferedBoxGeometry(0.036, 0.036, 0.004, 0.005, 2), mats.darkAnodizedMetal, `${name}_RearCamBump`, [-width * 0.34, height * 0.32, -0.0048]);
  const camPositions: Array<[number, number]> = [
    [-width * 0.34 - 0.008, height * 0.32 + 0.008],
    [-width * 0.34 - 0.008, height * 0.32 - 0.008],
    [-width * 0.34 + 0.008, height * 0.32],
  ];
  camPositions.forEach(([cx, cy], idx) => {
    addPart(g, createLathedBeveledCylinder(0.0055, 0.003, 0.0006, 14), mats.opticEmeraldLens, `${name}_RearLens_${idx + 1}`, [cx, cy, -0.007], [Math.PI * 0.5, 0, 0]);
  });

  if (withStylus) {
    const stylus = createLathedBeveledCylinder(0.0042, 0.162, 0.0014, 16);
    stylus.translate(0, -0.081, 0);
    stylus.rotateZ(Math.PI * 0.5);
    const stylusY = height * 0.5 + 0.0038;
    addPart(g, stylus, mats.whiteHdpe, `${name}_MagneticStylus`, [0, stylusY, 0]);
    const tip = new THREE.ConeGeometry(0.0042, 0.014, 14);
    tip.rotateZ(-Math.PI * 0.5);
    addPart(g, tip, mats.consoleWhiteShell, `${name}_StylusTip`, [0.088, stylusY, 0]);
  }

  return g;
}

/**
 * Reusable machined silver unibody 16" laptop grounded at y = 0, returning lid hinge for articulation.
 */
export function buildLaptopProp(
  mats: DetroitMaterials,
  name = 'Pro_Laptop',
  screenOn = true,
  scale = 1.0,
): { root: THREE.Group; lidHinge: THREE.Group } {
  const root = new THREE.Group();
  root.name = name;

  const W = 0.356;
  const D = 0.246;

  // Tapered unibody wedge base seated at y=0
  addPart(root, createLaptopWedgeBaseGeometry(W, D, 0.014, 0.009), mats.silverAnodizedAluminum, `${name}_UnibodyBase`, [0, 0, 0]);

  // 4 black anti-slip bottom feet
  const footGeo = createLathedBeveledCylinder(0.010, 0.002, 0.0005, 14);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(root, footGeo, mats.rubberGasket, `${name}_RubberFoot_${sx}_${sz}`, [sx * (W * 0.42), 0, sz * (D * 0.4)]);
    }
  }

  // Recessed backlit Chiclet QWERTY keyboard deck + side speaker micro-perforation strips
  const kbCard = createBeveledDecalCardGeometry(0.278, 0.106, 0.0018, 0.0005);
  kbCard.rotateX(-Math.PI * 0.5);
  addPart(root, kbCard, screenOn ? mats.laptopKeyboardMat : mats.polymerBlack, `${name}_KeyboardDeck`, [0, 0.0128, -0.032]);

  for (const sx of [-1, 1]) {
    addPart(root, createChamferedBoxGeometry(0.022, 0.001, 0.104, 0.0004, 1), mats.darkAnodizedMetal, `${name}_SpeakerGrille_${sx > 0 ? 'R' : 'L'}`, [sx * 0.158, 0.0126, -0.032]);
  }

  // Oversized dark-tinted glass Force Touch trackpad
  addPart(root, createChamferedBoxGeometry(0.144, 0.0016, 0.088, 0.002, 2), mats.darkAnodizedMetal, `${name}_ForceTrackpad`, [0, 0.0112, 0.068]);

  // Dual Thunderbolt USB-C ports on left flank + SD/HDMI on right
  for (const pz of [-0.06, -0.036]) {
    addPart(root, createChamferedBoxGeometry(0.002, 0.004, 0.010, 0.0008, 1), mats.rubberGasket, `${name}_Thunderbolt_${pz}`, [-W * 0.5, 0.008, pz]);
  }

  // Black clutch hinge barrel centered symmetrically along rear hinge cutout
  const clutch = createLathedBeveledCylinder(0.0065, 0.242, 0.0015, 16);
  clutch.translate(0, -0.121, 0);
  clutch.rotateZ(Math.PI * 0.5);
  addPart(root, clutch, mats.polymerBlack, `${name}_ClutchBarrel`, [0, 0.014, -D * 0.5 + 0.008]);

  // Articulated Display Lid Pivot placed directly on clutch axis
  const lidHinge = new THREE.Group();
  lidHinge.name = 'Lid_Display_Hinge';
  lidHinge.position.set(0, 0.014, -D * 0.5 + 0.008);

  // Ultra-slim rounded CNC aluminum lid shell extending along +Z (0 .. D-0.012) when closed
  const lidLen = D - 0.010;
  const lidShellGeo = createRoundedTabletChassisGeometry(W, lidLen, 0.0055, 0.012);
  lidShellGeo.rotateX(Math.PI * 0.5);
  addPart(lidHinge, lidShellGeo, mats.silverAnodizedAluminum, `${name}_LidShell`, [0, 0.003, lidLen * 0.5]);

  // Dark glass display fascia & backlit workstation screen facing inward (-Y when closed -> +Z when open!)
  const bezelGeo = createRoundedTabletChassisGeometry(W - 0.006, lidLen - 0.006, 0.0018, 0.009);
  bezelGeo.rotateX(Math.PI * 0.5);
  addPart(lidHinge, bezelGeo, mats.consolePianoBlack, `${name}_ScreenGlassBezel`, [0, 0.0005, lidLen * 0.5]);

  const screenGeo = createBeveledDecalCardGeometry(W - 0.022, lidLen - 0.026, 0.0014, 0.0004);
  screenGeo.rotateX(Math.PI * 0.5);
  addPart(lidHinge, screenGeo, screenOn ? mats.laptopScreenMat : mats.consolePianoBlack, `${name}_RetinaDisplay`, [0, -0.0008, lidLen * 0.5]);

  // Polished dark chrome lid emblem on exterior back lid (+Y face when closed)
  addPart(lidHinge, createLathedBeveledCylinder(0.016, 0.0012, 0.0004, 24), mats.darkAnodizedMetal, `${name}_LidBadge`, [0, 0.0058, lidLen * 0.5]);

  root.add(lidHinge);
  root.scale.setScalar(scale);
  return { root, lidHinge };
}

/**
 * Reusable studio over-ear wireless headphones on curved steel stand grounded at y = 0.
 */
export function buildOverEarHeadphonesProp(
  mats: DetroitMaterials,
  name = 'OverEar_Headphones',
  scale = 1.0,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Weighted brushed-steel display stand
  addPart(g, createLathedBeveledCylinder(0.056, 0.008, 0.002, 24), mats.darkAnodizedMetal, `${name}_StandBase`, [0, 0, 0]);
  addPart(g, createLathedBeveledCylinder(0.0055, 0.25, 0.001, 14), mats.chromeHardware, `${name}_StandPost`, [0, 0.006, -0.025]);
  addPart(g, createChamferedBoxGeometry(0.044, 0.012, 0.036, 0.004, 2), mats.polymerBlack, `${name}_StandRest`, [0, 0.252, -0.012]);

  // Headphones suspended on top saddle (center arch at y=0.258)
  const hp = new THREE.Group();
  hp.name = `${name}_Headset`;
  hp.position.set(0, 0.155, 0.004);
  addPart(hp, createOverEarHeadphoneBandGeometry(0.082, 0.009), mats.polymerBlack, `${name}_HeadbandArch`, [0, 0, 0]);
  for (const sx of [-1, 1]) {
    addPart(hp, createLathedBeveledCylinder(0.034, 0.018, 0.003, 22), mats.silverAnodizedAluminum, `${name}_EarCupShell_${sx > 0 ? 'R' : 'L'}`, [sx * 0.078, -0.015, 0], [0, 0, sx * Math.PI * 0.5]);
    addPart(hp, createLathedBeveledCylinder(0.036, 0.016, 0.004, 22), mats.dslrLeatherette, `${name}_EarPad_${sx > 0 ? 'R' : 'L'}`, [sx * 0.064, -0.015, 0], [0, 0, sx * Math.PI * 0.5]);
  }
  g.add(hp);

  g.scale.setScalar(scale);
  return g;
}

function buildGamingConsoleBundleAsset(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit5_56_GamingConsole_Bundle';

  // Stepped velvet & anodized aluminum retail display riser
  const riser = new THREE.Group();
  riser.name = 'Retail_Display_Riser';
  addPart(riser, createChamferedBoxGeometry(0.64, 0.028, 0.34, 0.006, 2), mats.darkAnodizedMetal, 'Display_Plinth', [0, 0.014, 0]);
  addPart(riser, createChamferedBoxGeometry(0.60, 0.008, 0.30, 0.003, 2), mats.velvetCharcoal, 'Velvet_Deck', [0, 0.030, 0]);
  addPart(riser, createChamferedBoxGeometry(0.22, 0.022, 0.26, 0.004, 2), mats.gunRackCharcoalSteel, 'Console_Stage_Step', [-0.16, 0.044, -0.02]);
  root.add(riser);

  // Upright Console Tower on left pedestal
  const consoleGrp = buildGameConsoleProp(mats, 'Lootable_Console_Tower', 1.0, options.switchesActive);
  consoleGrp.position.set(-0.16, 0.055, -0.02);
  consoleGrp.rotation.y = 0.22;
  root.add(consoleGrp);

  // Dual Wireless Controllers mounted on angled display cradles
  const cradleGeo = createSculptedPistolCradleGeometry(0.056, 0.036, 0.046);
  const pad1 = buildWirelessControllerProp(mats, 'Lootable_Controller_1', 'white', 1.0, options.switchesActive);
  addPart(riser, cradleGeo, mats.polymerBlack, 'Controller_Cradle_1', [0.05, 0.050, 0.05]);
  pad1.position.set(0.05, 0.042, 0.065);
  pad1.rotation.set(0.32, -0.14, 0);
  root.add(pad1);

  const pad2 = buildWirelessControllerProp(mats, 'Lootable_Controller_2', 'obsidian', 1.0, options.switchesActive);
  addPart(riser, cradleGeo, mats.polymerBlack, 'Controller_Cradle_2', [0.22, 0.050, 0.05]);
  pad2.position.set(0.22, 0.042, 0.065);
  pad2.rotation.set(0.32, -0.26, 0);
  root.add(pad2);

  // Optional 3 standing game cases + pawn price placard
  if (options.showReferenceContext) {
    const games = new THREE.Group();
    games.name = 'Game_Cases_Trio';
    const boxMats = [mats.gameBoxActionMat, mats.gameBoxSportsMat, mats.gameBoxShooterMat];
    boxMats.forEach((bm, idx) => {
      const gx = 0.06 + idx * 0.088;
      const gz = -0.095;
      const caseGrp = new THREE.Group();
      caseGrp.name = `Game_Case_${idx + 1}`;
      caseGrp.position.set(gx, 0.119, gz);
      caseGrp.rotation.y = -0.34;
      addPart(caseGrp, createChamferedBoxGeometry(0.135, 0.172, 0.015, 0.002, 2), mats.pushButtonBlue, `GameSpine_${idx + 1}`, [0, 0, 0]);
      addPart(caseGrp, createBeveledDecalCardGeometry(0.128, 0.164, 0.002, 0.0005), bm, `GameCover_${idx + 1}`, [0, 0, 0.0085]);
      games.add(caseGrp);
    });
    root.add(games);

    const placard = new THREE.Group();
    placard.name = 'Electronics_Price_Placard';
    addPart(placard, createAngledWedgeHousingGeometry(0.124, 0.016, 0.04, 0.024, 0.003), mats.polymerBlack, 'Placard_Stand', [-0.16, 0.042, 0.138]);
    addPart(placard, createBeveledDecalCardGeometry(0.116, 0.054, 0.003, 0.001), mats.pawnElectronicsPlacardMat, 'Placard_Face', [-0.16, 0.066, 0.138], [-0.4, 0, 0]);
    root.add(placard);

    explodableParts.push({ object: games, restPos: games.position.clone(), explodeOffset: new THREE.Vector3(0.08, 0.06, -0.08) });
  }

  explodableParts.push(
    { object: consoleGrp, restPos: consoleGrp.position.clone(), explodeOffset: new THREE.Vector3(-0.08, 0.12, 0) },
    { object: pad1, restPos: pad1.position.clone(), explodeOffset: new THREE.Vector3(0, 0.08, 0.08) },
    { object: pad2, restPos: pad2.position.clone(), explodeOffset: new THREE.Vector3(0.08, 0.08, 0.08) },
  );
  return root;
}

function buildGamingPcTowerAsset(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit5_57_Gaming_PC_Tower';

  const W = 0.236;
  const H = 0.485;
  const D = 0.465;

  const chassis = new THREE.Group();
  chassis.name = 'PC_Chassis_Frame';

  // 4 Machined aluminum case feet seated at y=0
  const footGeo = createLathedBeveledCylinder(0.022, 0.018, 0.002, 18);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(chassis, footGeo, mats.brushedAluminum, `PC_Foot_${sx}_${sz}`, [sx * (W * 0.5 - 0.032), 0, sz * (D * 0.5 - 0.04)]);
    }
  }

  // Steel bottom floor, top roof, rear panel, & right solid side panel (leaving +X side open for tempered glass!)
  const bodyY = 0.018;
  const bodyH = H - bodyY;
  addPart(chassis, createChamferedBoxGeometry(W, 0.018, D, 0.004, 2), mats.gunRackCharcoalSteel, 'PC_Bottom_Deck', [0, bodyY + 0.009, 0]);
  addPart(chassis, createChamferedBoxGeometry(W, 0.020, D, 0.005, 2), mats.gunRackCharcoalSteel, 'PC_Top_Roof', [0, H - 0.010, 0]);
  addPart(chassis, createChamferedBoxGeometry(W - 0.008, bodyH - 0.02, 0.018, 0.003, 2), mats.gunRackCharcoalSteel, 'PC_Rear_Panel', [0, bodyY + bodyH * 0.5, -D * 0.5 + 0.009]);
  addPart(chassis, createChamferedBoxGeometry(0.014, bodyH - 0.016, D - 0.008, 0.004, 2), mats.gunRackCharcoalSteel, 'PC_SolidSide_Left', [-W * 0.5 + 0.007, bodyY + bodyH * 0.5, 0]);
  // Internal motherboard tray bulkhead
  addPart(chassis, createChamferedBoxGeometry(0.010, bodyH - 0.04, D - 0.04, 0.002, 1), mats.darkAnodizedMetal, 'PC_Mobo_Tray', [-0.045, bodyY + bodyH * 0.5, 0]);
  // PSU basement shroud chamber
  addPart(chassis, createChamferedBoxGeometry(W - 0.024, 0.098, D - 0.036, 0.004, 2), mats.polymerBlack, 'PC_PSU_Shroud', [-0.004, bodyY + 0.062, -0.005]);

  // Perforated beveled front intake bezel + open vertical airflow slats revealing RGB fans + top power I/O cluster
  addPart(chassis, createHollowBeveledFrameGeometry(W - 0.006, bodyH - 0.016, 0.026, 0.022, 0.004, 0.008), mats.darkAnodizedMetal, 'PC_Front_BezelFrame', [0, bodyY + bodyH * 0.5, D * 0.5 + 0.006]);
  for (let s = -3; s <= 3; s++) {
    addPart(chassis, createChamferedBoxGeometry(0.0055, bodyH - 0.056, 0.007, 0.001, 1), mats.gunNitrideBlack, `PC_Front_AirflowSlat_${s + 4}`, [s * 0.024, bodyY + bodyH * 0.5, D * 0.5 + 0.011]);
  }
  // Top-front I/O ports & glowing power button
  addPart(chassis, createChamferedBoxGeometry(0.096, 0.006, 0.026, 0.002, 1), mats.darkAnodizedMetal, 'PC_Top_IO_Bar', [0, H + 0.001, D * 0.5 - 0.038]);
  const pwrMat = options.switchesActive ? mats.ledBlueActive : mats.ledDimIdle;
  addPart(chassis, createLathedBeveledCylinder(0.007, 0.004, 0.001, 16), pwrMat, 'PC_Power_Button', [-0.03, H + 0.003, D * 0.5 - 0.038]);
  root.add(chassis);

  // 3 Front 120mm RGB Intake Fans clearly visible through front intake slats (spinning hub + 7 angled impeller blades!)
  const fansGrp = new THREE.Group();
  fansGrp.name = 'Front_RGB_Fans_Array';
  const ringMat = options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle;
  const fanMat2 = options.switchesActive ? mats.rgbMagentaGlow : mats.ledDimIdle;
  const bladeGeo = createChamferedBoxGeometry(0.036, 0.0022, 0.011, 0.0005, 1);
  for (let f = 0; f < 3; f++) {
    const fy = 0.115 + f * 0.125;
    const fRing = createHollowLathedCylinder(0.052, 0.043, 0.014, 0.002, 24);
    fRing.rotateX(Math.PI * 0.5);
    addPart(fansGrp, fRing, f === 1 ? fanMat2 : ringMat, `Front_Fan_Ring_${f + 1}`, [0, fy, D * 0.5 - 0.002]);

    const spinner = new THREE.Group();
    spinner.name = `Front_Fan_Spinner_${f + 1}`;
    spinner.position.set(0, fy, D * 0.5 - 0.002);
    const fHub = createLathedBeveledCylinder(0.017, 0.014, 0.002, 16);
    fHub.translate(0, -0.007, 0);
    fHub.rotateX(Math.PI * 0.5);
    addPart(spinner, fHub, mats.polymerBlack, `Front_Fan_Hub_${f + 1}`, [0, 0, 0]);
    for (let b = 0; b < 7; b++) {
      const a = (b / 7) * Math.PI * 2;
      addPart(
        spinner,
        bladeGeo,
        mats.gunRackCharcoalSteel,
        `Front_Fan_Blade_${f + 1}_${b + 1}`,
        [Math.cos(a) * 0.025, Math.sin(a) * 0.025, 0],
        [0.42, 0, a],
      );
    }
    fansGrp.add(spinner);
  }
  root.add(fansGrp);

  // Internal ATX Motherboard PCB
  const mobo = new THREE.Group();
  mobo.name = 'Motherboard_ATX_PCB';
  const moboCard = createBeveledDecalCardGeometry(0.245, 0.305, 0.004, 0.001);
  moboCard.rotateY(Math.PI * 0.5);
  addPart(mobo, moboCard, mats.pcMotherboardPcbMat, 'ATX_PCB_Board', [-0.036, 0.295, -0.058]);
  root.add(mobo);

  // 4 Vertical RGB DDR5 RAM Sticks
  const ramGrp = new THREE.Group();
  ramGrp.name = 'RGB_RAM_Sticks';
  for (let r = 0; r < 4; r++) {
    const rz = -0.018 + r * 0.011;
    addPart(ramGrp, createChamferedBoxGeometry(0.036, 0.092, 0.005, 0.001, 1), mats.darkAnodizedMetal, `RAM_Heatspreader_${r + 1}`, [-0.018, 0.345, rz]);
    addPart(ramGrp, createChamferedBoxGeometry(0.005, 0.090, 0.004, 0.001, 1), ringMat, `RAM_RGB_Strip_${r + 1}`, [0.001, 0.345, rz]);
  }
  root.add(ramGrp);

  // AIO Liquid CPU Cooler Pump + Dual Curved Braided Hoses to Top Radiator
  const aio = new THREE.Group();
  aio.name = 'CPU_AIO_Cooler_Block';
  const pump = createLathedBeveledCylinder(0.032, 0.032, 0.003, 22);
  pump.rotateZ(-Math.PI * 0.5);
  addPart(aio, pump, mats.gunNitrideBlack, 'AIO_Pump_Housing', [-0.034, 0.345, -0.088]);
  const pumpRing = createHollowLathedCylinder(0.026, 0.021, 0.004, 0.001, 20);
  pumpRing.rotateZ(-Math.PI * 0.5);
  addPart(aio, pumpRing, ringMat, 'AIO_Pump_RGB_Ring', [0.001, 0.345, -0.088]);
  addPart(aio, createChamferedBoxGeometry(0.118, 0.028, 0.245, 0.003, 2), mats.polymerBlack, 'Top_240_Radiator', [-0.01, H - 0.036, -0.035]);
  addPart(aio, createAioCoolerTubeGeometry([0.002, 0.335, -0.085], [0.055, 0.345, -0.015], [0.055, 0.425, 0.035], [0.004, H - 0.045, 0.058], 0.0058), mats.rubberGasket, 'AIO_Tube_1');
  addPart(aio, createAioCoolerTubeGeometry([0.002, 0.355, -0.085], [0.062, 0.375, -0.005], [0.062, 0.435, 0.048], [0.004, H - 0.045, 0.074], 0.0058), mats.rubberGasket, 'AIO_Tube_2');
  root.add(aio);

  // Heavy Triple-Slot Lootable Graphics Card (GPU) with Backplate, Copper Heatpipes & RGB Logo
  const gpu = new THREE.Group();
  gpu.name = 'Lootable_GPU_Card';
  gpu.position.set(0.016, 0.225, -0.068);
  addPart(gpu, createChamferedBoxGeometry(0.112, 0.046, 0.268, 0.005, 2), mats.darkAnodizedMetal, 'GPU_Shroud', [0, 0, 0]);
  addPart(gpu, createChamferedBoxGeometry(0.114, 0.004, 0.268, 0.001, 1), mats.brushedAluminum, 'GPU_Backplate', [0, 0.024, 0]);
  addPart(gpu, createChamferedBoxGeometry(0.004, 0.008, 0.088, 0.001, 1), fanMat2, 'GPU_RGB_LogoStrip', [0.056, 0.004, 0.02]);
  const hpPipe = createLathedBeveledCylinder(0.0032, 0.23, 0.0006, 10);
  hpPipe.translate(0, -0.115, 0);
  hpPipe.rotateX(Math.PI * 0.5);
  addPart(gpu, hpPipe, mats.copperBusbar, 'GPU_CopperHeatpipe', [0.055, -0.012, 0]);
  root.add(gpu);

  // Hinged Smoked Tempered-Glass Side Door (pivots along rear edge [-Z] of +X side!)
  const glassDoorHinge = new THREE.Group();
  glassDoorHinge.name = 'Glass_SidePanel_Hinge';
  glassDoorHinge.position.set(W * 0.5 - 0.005, bodyY + bodyH * 0.5, -D * 0.5 + 0.014);

  const paneW = D - 0.032;
  const paneH = bodyH - 0.044;
  addPart(
    glassDoorHinge,
    createHollowBeveledFrameGeometry(paneW, paneH, 0.009, 0.018, 0.002, 0.004),
    mats.darkAnodizedMetal,
    'GlassDoor_TrimFrame',
    [0, 0, paneW * 0.5],
    [0, Math.PI * 0.5, 0],
  );
  addPart(
    glassDoorHinge,
    createBeveledGlassPanelGeometry(paneW - 0.028, paneH - 0.028, 0.005, 0.0015),
    mats.temperedGlass,
    'GlassDoor_Pane',
    [0, 0, paneW * 0.5],
    [0, Math.PI * 0.5, 0],
    false,
    false,
  );
  // Knurled thumbscrews at front corners
  for (const sy of [-1, 1]) {
    const screw = createLathedBeveledCylinder(0.0055, 0.008, 0.001, 14);
    screw.rotateZ(-Math.PI * 0.5);
    addPart(glassDoorHinge, screw, mats.knurledChrome, `GlassDoor_Thumbscrew_${sy > 0 ? 'T' : 'B'}`, [0.005, sy * (paneH * 0.5 - 0.016), paneW - 0.014]);
  }

  root.add(glassDoorHinge);
  hingedSet.add(glassDoorHinge);
  hingedParts.push({
    group: glassDoorHinge,
    axis: 'y',
    closedRad: 0,
    openRad: 1.38,
    closedPos: glassDoorHinge.position.clone(),
  });

  explodableParts.push(
    { object: glassDoorHinge, restPos: glassDoorHinge.position.clone(), explodeOffset: new THREE.Vector3(0.18, 0, 0) },
    { object: gpu, restPos: gpu.position.clone(), explodeOffset: new THREE.Vector3(0.10, -0.02, 0.08) },
    { object: ramGrp, restPos: ramGrp.position.clone(), explodeOffset: new THREE.Vector3(0.07, 0.04, 0) },
    { object: aio, restPos: aio.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, 0) },
    { object: fansGrp, restPos: fansGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.14) },
  );

  return root;
}

function buildDslrCameraKitAsset(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit5_58_DSLR_CameraKit';

  // Velvet-topped anodized retail camera pad seated at y=0
  const base = new THREE.Group();
  base.name = 'Velvet_Display_Base';
  addPart(base, createChamferedBoxGeometry(0.44, 0.024, 0.28, 0.005, 2), mats.darkAnodizedMetal, 'Display_Base_Frame', [0, 0.012, 0]);
  addPart(base, createChamferedBoxGeometry(0.41, 0.006, 0.25, 0.002, 2), mats.velvetCharcoal, 'Display_Velvet_Top', [0, 0.025, 0]);
  root.add(base);

  // Main Hero DSLR Body + Detachable 24-70mm f/2.8 Zoom Lens
  const camera = buildDslrCameraProp(mats, 'Lootable_DSLR_Camera', 1.0, options.showReferenceContext);
  camera.position.set(-0.075, 0.028, -0.015);
  camera.rotation.y = 0.28;
  root.add(camera);

  // Secondary Compact 50mm f/1.4 Prime Lens standing upright on velvet pad
  const prime = new THREE.Group();
  prime.name = 'Lootable_Prime_Lens_50mm';
  prime.position.set(0.115, 0.028, -0.045);
  addPart(prime, createLathedBeveledCylinder(0.032, 0.010, 0.0015, 24), mats.chromeHardware, 'Prime_Mount', [0, 0, 0]);
  addPart(prime, createLathedBeveledCylinder(0.035, 0.042, 0.002, 26), mats.knurledSteelDark, 'Prime_FocusBarrel', [0, 0.010, 0]);
  addPart(prime, createLathedBeveledCylinder(0.0335, 0.003, 0.0005, 24), mats.pushButtonRed, 'Prime_RedRing', [0, 0.048, 0]);
  addPart(prime, createHollowLathedCylinder(0.0335, 0.026, 0.014, 0.0015, 24), mats.gunNitrideBlack, 'Prime_HoodCollar', [0, 0.052, 0]);
  addPart(prime, createLathedBeveledCylinder(0.025, 0.003, 0.001, 20), mats.consolePianoBlack, 'Prime_OpticalCore', [0, 0.055, 0]);
  addPart(prime, createHollowLathedCylinder(0.022, 0.017, 0.0015, 0.0004, 20), mats.opticRubyLens, 'Prime_ARRing', [0, 0.058, 0]);
  addPart(prime, createLathedBeveledCylinder(0.025, 0.002, 0.0008, 20), mats.temperedGlass, 'Prime_FrontElement', [0, 0.0585, 0], [0, 0, 0], false, false);
  root.add(prime);

  if (options.showReferenceContext) {
    const acc = new THREE.Group();
    acc.name = 'SD_Card_And_Charger';
    // Battery charger brick + gold-contact SDXC card
    addPart(acc, createChamferedBoxGeometry(0.068, 0.022, 0.052, 0.004, 2), mats.polymerBlack, 'Battery_Charger_Brick', [0.125, 0.039, 0.062]);
    addPart(acc, createChamferedBoxGeometry(0.024, 0.003, 0.032, 0.001, 1), mats.pushButtonBlue, 'Pro_SDXC_Card', [0.045, 0.030, 0.088], [0, 0.25, 0]);
    addPart(acc, createChamferedBoxGeometry(0.018, 0.001, 0.012, 0.0002, 1), mats.goldJewelry, 'SD_Gold_Label', [0.045, 0.032, 0.088], [0, 0.25, 0]);
    root.add(acc);

    const placard = new THREE.Group();
    placard.name = 'Camera_Price_Placard';
    addPart(placard, createAngledWedgeHousingGeometry(0.112, 0.014, 0.036, 0.022, 0.003), mats.polymerBlack, 'Placard_Stand', [-0.145, 0.035, 0.098]);
    addPart(placard, createBeveledDecalCardGeometry(0.104, 0.048, 0.003, 0.001), mats.pawnElectronicsPlacardMat, 'Placard_Card', [-0.145, 0.057, 0.098], [-0.42, 0, 0]);
    root.add(placard);
  }

  explodableParts.push(
    { object: camera, restPos: camera.position.clone(), explodeOffset: new THREE.Vector3(-0.08, 0.08, 0.04) },
    { object: prime, restPos: prime.position.clone(), explodeOffset: new THREE.Vector3(0.08, 0.10, -0.04) },
  );
  return root;
}

function buildTabletDisplayStandAsset(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit5_59_Tablet_DisplayStand';

  const stand = new THREE.Group();
  stand.name = 'Tablet_Security_Riser_Base';
  addPart(stand, createChamferedBoxGeometry(0.62, 0.022, 0.24, 0.005, 2), mats.darkAnodizedMetal, 'Display_Base_Rail', [0, 0.011, 0]);
  addPart(stand, createChamferedBoxGeometry(0.58, 0.006, 0.20, 0.002, 2), mats.velvetCharcoal, 'Velvet_Mat', [0, 0.024, 0]);

  // Two angled CNC aluminum pedestal stems + puck docks
  for (const sx of [-0.155, 0.155]) {
    addPart(stand, createLathedBeveledCylinder(0.042, 0.008, 0.002, 24), mats.silverAnodizedAluminum, `Pedestal_Foot_${sx > 0 ? 'R' : 'L'}`, [sx, 0.026, -0.025]);
    addPart(stand, createChamferedBoxGeometry(0.028, 0.115, 0.016, 0.004, 2), mats.silverAnodizedAluminum, `Pedestal_Arm_${sx > 0 ? 'R' : 'L'}`, [sx, 0.084, -0.032], [-0.28, 0, 0]);
  }
  root.add(stand);

  // 12.9" Pro Tablet (left) & 11" Compact Tablet (right) tilted backward at -0.34 rad
  const proTab = buildTabletProp(mats, 'Lootable_ProTablet_129', 0.28, 0.215, options.switchesActive, true);
  proTab.position.set(-0.155, 0.155, 0.005);
  proTab.rotation.set(-0.34, 0.12, 0);
  root.add(proTab);

  const miniTab = buildTabletProp(mats, 'Lootable_CompactTablet_11', 0.235, 0.175, options.switchesActive, true);
  miniTab.position.set(0.155, 0.138, 0.005);
  miniTab.rotation.set(-0.34, -0.14, 0);
  root.add(miniTab);

  if (options.showReferenceContext) {
    const cableGrp = new THREE.Group();
    cableGrp.name = 'Security_Tether_Cable';
    cableGrp.add(
      addPart(
        cableGrp,
        createAioCoolerTubeGeometry([-0.155, 0.032, -0.01], [-0.075, 0.036, 0.06], [0.075, 0.036, 0.06], [0.155, 0.032, -0.01], 0.0032),
        mats.chromeHardware,
        'Coiled_Tether_Line',
      ),
    );
    addPart(cableGrp, createAngledWedgeHousingGeometry(0.116, 0.014, 0.036, 0.022, 0.003), mats.polymerBlack, 'Placard_Stand', [0, 0.034, 0.082]);
    addPart(cableGrp, createBeveledDecalCardGeometry(0.108, 0.048, 0.003, 0.001), mats.pawnElectronicsPlacardMat, 'Placard_Card', [0, 0.056, 0.082], [-0.42, 0, 0]);
    root.add(cableGrp);
  }

  explodableParts.push(
    { object: proTab, restPos: proTab.position.clone(), explodeOffset: new THREE.Vector3(-0.08, 0.10, 0.06) },
    { object: miniTab, restPos: miniTab.position.clone(), explodeOffset: new THREE.Vector3(0.08, 0.10, 0.06) },
  );
  return root;
}

function buildPawnLaptopStationAsset(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit5_60_Pawn_LaptopStation';

  const { root: laptop, lidHinge } = buildLaptopProp(mats, 'Lootable_Laptop_Base', options.switchesActive, 1.0);
  laptop.position.set(-0.045, 0, -0.015);
  laptop.rotation.y = 0.18;
  root.add(laptop);

  // Set showcase open stance (104° default) and wide 136° tilt when toggled
  lidHinge.rotation.x = -1.82;
  hingedSet.add(lidHinge);
  hingedParts.push({
    group: lidHinge,
    axis: 'x',
    closedRad: -1.82,
    openRad: -2.36,
    closedPos: lidHinge.position.clone(),
  });

  if (options.showReferenceContext) {
    const charger = new THREE.Group();
    charger.name = 'MagSafe_Power_Brick';
    addPart(charger, createChamferedBoxGeometry(0.072, 0.028, 0.072, 0.007, 3), mats.whiteHdpe, 'PowerBrick_Body', [0.205, 0.014, 0.025]);
    addPart(charger, createChamferedBoxGeometry(0.014, 0.012, 0.020, 0.002, 1), mats.chromeHardware, 'PowerBrick_Prongs', [0.245, 0.014, 0.025]);
    addPart(charger, createAioCoolerTubeGeometry([0.172, 0.012, 0.025], [0.135, 0.008, -0.045], [0.065, 0.008, -0.095], [-0.015, 0.010, -0.075], 0.0024), mats.wireWhite, 'Braided_MagSafe_Lead');
    root.add(charger);

    const placard = new THREE.Group();
    placard.name = 'Laptop_Price_Placard';
    addPart(placard, createAngledWedgeHousingGeometry(0.112, 0.014, 0.036, 0.022, 0.003), mats.polymerBlack, 'Placard_Stand', [0.195, 0.007, 0.118], [0, -0.22, 0]);
    addPart(placard, createBeveledDecalCardGeometry(0.104, 0.048, 0.003, 0.001), mats.pawnElectronicsPlacardMat, 'Placard_Card', [0.195, 0.029, 0.118], [-0.42, -0.22, 0]);
    root.add(placard);

    explodableParts.push({ object: charger, restPos: charger.position.clone(), explodeOffset: new THREE.Vector3(0.12, 0.05, 0.05) });
  }

  explodableParts.push({ object: laptop, restPos: laptop.position.clone(), explodeOffset: new THREE.Vector3(-0.04, 0.08, 0) });
  return root;
}

function buildElectronicsPawnShelfAsset(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit5_61_Electronics_PawnShelf';

  const W = 1.32;
  const H = 1.72;
  const D = 0.46;

  // 1. Powder-coated Steel Retail Display Frame + Perforated Backboard
  const frame = new THREE.Group();
  frame.name = 'Shelf_Steel_Frame';
  addPart(frame, createChamferedBoxGeometry(W, 0.052, D, 0.006, 2), mats.gunRackCharcoalSteel, 'Showcase_Base_Plinth', [0, 0.026, 0]);
  const postGeo = createChamferedBoxGeometry(0.034, H - 0.05, 0.034, 0.005, 2);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(frame, postGeo, mats.darkAnodizedMetal, `Frame_Upright_${sx}_${sz}`, [sx * (W * 0.5 - 0.017), H * 0.5 + 0.025, sz * (D * 0.5 - 0.017)]);
    }
  }
  addPart(frame, createChamferedBoxGeometry(W - 0.05, H - 0.24, 0.018, 0.003, 2), mats.industrialSteelGray, 'Showcase_BackWall', [0, H * 0.5 - 0.02, -D * 0.5 + 0.022]);
  root.add(frame);

  // Backlit Pawn Electronics Header Valance
  const header = new THREE.Group();
  header.name = 'Electronics_Header_Valance';
  addPart(header, createChamferedBoxGeometry(W + 0.02, 0.18, D + 0.016, 0.006, 2), mats.darkAnodizedMetal, 'Valance_Hood', [0, H - 0.09, 0]);
  addPart(header, createBeveledDecalCardGeometry(W - 0.04, 0.145, 0.004, 0.001), mats.pawnElectronicsHeaderMat, 'Valance_Sign', [0, H - 0.09, D * 0.5 + 0.010]);
  root.add(header);

  // 2. Three Tempered-Glass Retail Shelves + Aluminum Front Price Strips
  const shelfYs = [0.46, 0.88, 1.24];
  const shelves = new THREE.Group();
  shelves.name = 'Tempered_Glass_Shelves';
  shelfYs.forEach((sy, idx) => {
    addPart(shelves, createChamferedBoxGeometry(W - 0.04, 0.014, D - 0.04, 0.003, 2), mats.brushedAluminum, `Shelf_Rail_${idx + 1}`, [0, sy - 0.008, 0]);
    addPart(shelves, createBeveledGlassPanelGeometry(W - 0.05, D - 0.05, 0.008, 0.002), mats.temperedGlass, `Shelf_Glass_${idx + 1}`, [0, sy, 0], [Math.PI * 0.5, 0, 0], false, false);
    addPart(shelves, createBeveledDecalCardGeometry(W - 0.12, 0.022, 0.002, 0.0005), mats.pawnElectronicsPlacardMat, `Shelf_PriceRail_${idx + 1}`, [0, sy - 0.008, D * 0.5 - 0.0195]);
  });
  root.add(shelves);

  // 3. Stocked Pawnable Electronics (Top: Console + Controller + Games; Mid: Laptop + Tablet; Bottom: DSLR + Headphones)
  if (options.showReferenceContext) {
    const topGrp = new THREE.Group();
    topGrp.name = 'Lootable_Top_Console_Bundle';
    const consoleProp = buildGameConsoleProp(mats, 'Shelf_Console', 0.86, true);
    consoleProp.position.set(-0.36, shelfYs[2] + 0.004, 0.02);
    consoleProp.rotation.y = 0.25;
    topGrp.add(consoleProp);

    const padProp = buildWirelessControllerProp(mats, 'Shelf_Controller', 'white', 0.96, true);
    padProp.position.set(-0.06, shelfYs[2] + 0.004, 0.06);
    padProp.rotation.set(0.18, -0.22, 0);
    topGrp.add(padProp);

    [mats.gameBoxActionMat, mats.gameBoxShooterMat].forEach((gm, idx) => {
      const shelfCase = new THREE.Group();
      shelfCase.name = `Shelf_Game_Case_${idx + 1}`;
      shelfCase.position.set(0.22 + idx * 0.14, shelfYs[2] + 0.084, -0.02);
      shelfCase.rotation.y = -0.25;
      addPart(shelfCase, createChamferedBoxGeometry(0.12, 0.16, 0.014, 0.002, 1), mats.pushButtonBlue, `Shelf_GameCase_${idx + 1}`, [0, 0, 0]);
      addPart(shelfCase, createBeveledDecalCardGeometry(0.114, 0.152, 0.002, 0.0004), gm, `Shelf_GameArt_${idx + 1}`, [0, 0, 0.008]);
      topGrp.add(shelfCase);
    });
    root.add(topGrp);

    const midGrp = new THREE.Group();
    midGrp.name = 'Lootable_Mid_Laptop_Tablet';
    const { root: lapProp, lidHinge } = buildLaptopProp(mats, 'Shelf_Laptop', true, 0.92);
    lidHinge.rotation.x = -1.85;
    lapProp.position.set(-0.26, shelfYs[1] + 0.004, 0.02);
    lapProp.rotation.y = 0.22;
    midGrp.add(lapProp);

    const tabProp = buildTabletProp(mats, 'Shelf_Tablet', 0.24, 0.18, true, true);
    addPart(midGrp, createChamferedBoxGeometry(0.08, 0.018, 0.08, 0.003, 2), mats.silverAnodizedAluminum, 'Shelf_Tablet_Stand', [0.26, shelfYs[1] + 0.013, 0]);
    tabProp.position.set(0.26, shelfYs[1] + 0.115, 0.01);
    tabProp.rotation.set(-0.32, -0.22, 0);
    midGrp.add(tabProp);
    root.add(midGrp);

    const botGrp = new THREE.Group();
    botGrp.name = 'Lootable_Bot_DSLR_Headphones';
    const dslr = buildDslrCameraProp(mats, 'Shelf_DSLR', 0.95, true);
    dslr.position.set(-0.32, shelfYs[0] + 0.004, 0.02);
    dslr.rotation.y = 0.35;
    botGrp.add(dslr);

    const hp = buildOverEarHeadphonesProp(mats, 'Shelf_Headphones', 1.0);
    hp.position.set(0.28, shelfYs[0] + 0.004, 0.02);
    hp.rotation.y = -0.28;
    botGrp.add(hp);

    // Extra boxed console / deck prop on bottom center
    const miniPad = buildWirelessControllerProp(mats, 'Shelf_Spare_Pad', 'obsidian', 0.96, true);
    miniPad.position.set(0.0, shelfYs[0] + 0.004, 0.05);
    miniPad.rotation.y = 0.14;
    botGrp.add(miniPad);
    root.add(botGrp);

    explodableParts.push(
      { object: topGrp, restPos: topGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0.08, 0.10) },
      { object: midGrp, restPos: midGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0.04, 0.12) },
      { object: botGrp, restPos: botGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0.02, 0.12) },
    );
  }

  return root;
}

export function buildKit5ElectronicsAsset(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  if (assetId === 'kit5_56_gaming_console_bundle') {
    return buildGamingConsoleBundleAsset(mats, options, explodableParts);
  }
  if (assetId === 'kit5_57_gaming_pc_tower') {
    return buildGamingPcTowerAsset(mats, options, hingedParts, explodableParts, hingedSet);
  }
  if (assetId === 'kit5_58_dslr_camera_kit') {
    return buildDslrCameraKitAsset(mats, options, explodableParts);
  }
  if (assetId === 'kit5_59_tablet_display_stand') {
    return buildTabletDisplayStandAsset(mats, options, explodableParts);
  }
  if (assetId === 'kit5_60_pawn_laptop_station') {
    return buildPawnLaptopStationAsset(mats, options, hingedParts, explodableParts, hingedSet);
  }
  return buildElectronicsPawnShelfAsset(mats, options, explodableParts);
}

export function buildKit5ElectronicsStandalone(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
): BuiltDetroitAsset {
  const hingedParts: HingedPartSpec[] = [];
  const explodableParts: ExplodablePartSpec[] = [];
  const hingedSet = new Set<THREE.Object3D>();
  const root = buildKit5ElectronicsAsset(assetId, mats, options, hingedParts, explodableParts, hingedSet);
  return finalizeBuiltDetroitAsset(assetId, root, hingedParts, explodableParts, hingedSet);
}
