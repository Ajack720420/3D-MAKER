import * as THREE from 'three';
import {
  addPart,
  buildCamLockAssembly,
  buildHexBolt,
  buildPadlockAssembly,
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
  createBullnoseCountertopGeometry,
  createChamferedBoxGeometry,
  createCurvedSpringClipGeometry,
  createCurvedWireGeometry,
  createErgonomicMouseGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createOverEarHeadphoneBandGeometry,
  createSculptedKeyboardGeometry,
  createSculptedPrinterBodyGeometry,
  createTaperedToteCrateGeometry,
  createTrapezoidHoodGeometry,
  createTubularHandleGeometry,
  finalizePbrGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';

export type RamStickVariant = 'cyan' | 'magenta' | 'amber' | 'cobalt';
export type RamBoxVariant = 'ddr5_8000' | 'ddr5_6400' | 'ddr5_128';

/**
 * Shared standalone/reusable multi-part DDR5 RGB Desktop RAM DIMM stick.
 * Local origin at bottom-center (gold pin base sits at y = 0, height ~0.042m, width 0.134m).
 */
export function buildDdr5RamStickProp(
  mats: DetroitMaterials,
  name = 'DDR5_RGB_RAM_Stick',
  variant: RamStickVariant = 'cyan',
  emissiveOn = true,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const glowMat = !emissiveOn
    ? mats.ledDimIdle
    : variant === 'magenta'
      ? mats.rgbMagentaGlow
      : variant === 'amber'
        ? mats.mcRgbAmberGlow
        : variant === 'cobalt'
          ? mats.mcCobaltGlow
          : mats.rgbCyanGlow;

  const spreaderMat =
    variant === 'magenta' || variant === 'amber' ? mats.darkAnodizedMetal : mats.silverAnodizedAluminum;

  // 1. Gold edge 288-pin connector + PCB strip (grounded at y = 0)
  addPart(
    g,
    createChamferedBoxGeometry(0.130, 0.006, 0.0020, 0.0004, 1),
    mats.mcRamPcbGoldMat,
    `${name}_GoldPinPCB`,
    [0, 0.003, 0],
  );
  // Central keying notch cap on gold edge
  addPart(
    g,
    createChamferedBoxGeometry(0.005, 0.0062, 0.0022, 0.0003, 1),
    mats.polymerBlack,
    `${name}_PinKeyNotch`,
    [0.006, 0.0031, 0],
  );

  // 2. Main internal dark matte PCB substrate rising from gold edge
  addPart(
    g,
    createChamferedBoxGeometry(0.133, 0.026, 0.0020, 0.0005, 1),
    mats.polymerBlack,
    `${name}_SubstratePCB`,
    [0, 0.018, 0],
  );

  // 3. Twin machined aluminum heatspreader armor plates + tapered corner shoulder wings + horizontal trim grooves
  for (const sz of [-0.0026, 0.0026]) {
    addPart(
      g,
      createChamferedBoxGeometry(0.134, 0.027, 0.0030, 0.0010, 2),
      spreaderMat,
      `${name}_Heatspreader_${sz > 0 ? 'F' : 'B'}`,
      [0, 0.0205, sz],
    );
    // Anodized dark thermal rib bar across lower shoulder
    addPart(
      g,
      createChamferedBoxGeometry(0.128, 0.0032, 0.0014, 0.0004, 1),
      mats.gunRackCharcoalSteel,
      `${name}_ShoulderRib_${sz > 0 ? 'F' : 'B'}`,
      [0, 0.030, sz + (sz > 0 ? 0.0012 : -0.0012)],
    );
  }
  // Tapered end shoulder armor caps for sleek gaming DIMM silhouette
  for (const ex of [-0.062, 0.062]) {
    addPart(
      g,
      createTrapezoidHoodGeometry(0.014, 0.023, 0.0086, 0.72, 0.0008),
      spreaderMat,
      `${name}_WingArmor_${ex > 0 ? 'R' : 'L'}`,
      [ex, 0.022, 0],
    );
  }
  // Central brushed chrome brand crest + copper thermal bridge strip
  addPart(
    g,
    createTrapezoidHoodGeometry(0.026, 0.009, 0.0094, 0.78, 0.0008),
    mats.chromeHardware,
    `${name}_CenterCrest`,
    [0, 0.0345, 0],
  );
  addPart(
    g,
    createChamferedBoxGeometry(0.126, 0.0025, 0.0068, 0.0005, 1),
    mats.copperBusbar,
    `${name}_ThermalBridge`,
    [0, 0.0335, 0],
  );
  // Serrated machined cooling teeth along upper edge
  for (let i = -3; i <= 3; i++) {
    addPart(
      g,
      createChamferedBoxGeometry(0.012, 0.0045, 0.0076, 0.0008, 2),
      mats.darkAnodizedMetal,
      `${name}_Fin_${i + 4}`,
      [i * 0.017, 0.0345, 0],
    );
  }

  // 4. Frosted glowing RGB top diffuser bar + sculpted tapered anodized end-caps
  addPart(
    g,
    createChamferedBoxGeometry(0.131, 0.0055, 0.0062, 0.0014, 2),
    glowMat,
    `${name}_RGB_DiffuserBar`,
    [0, 0.0385, 0],
    [0, 0, 0],
    false,
    false,
  );
  for (const ex of [-0.063, 0.063]) {
    addPart(
      g,
      createTrapezoidHoodGeometry(0.008, 0.0068, 0.0074, 0.70, 0.0006),
      mats.darkAnodizedMetal,
      `${name}_DiffuserCap_${ex > 0 ? 'R' : 'L'}`,
      [ex, 0.0385, 0],
    );
  }

  // 5. Dual-sided printed spec sticker decals on front & back heatspreaders
  addPart(
    g,
    createBeveledDecalCardGeometry(0.096, 0.017, 0.0012, 0.0003),
    mats.mcRamHeatsinkStickerMat,
    `${name}_SpecSticker`,
    [0, 0.0205, 0.0042],
  );
  addPart(
    g,
    createBeveledDecalCardGeometry(0.096, 0.017, 0.0012, 0.0003),
    mats.mcRamHeatsinkStickerMat,
    `${name}_SpecSticker_Back`,
    [0, 0.0205, -0.0042],
    [0, Math.PI, 0],
  );

  return g;
}

/**
 * Shared standalone/reusable Microcenter DDR5 twin-pack retail blister box.
 * Grounded at bottom-center (y = 0, ~0.156m W x 0.140m H x 0.024m D).
 */
export function buildDdr5RetailBoxProp(
  mats: DetroitMaterials,
  name = 'DDR5_Retail_Box',
  variant: RamBoxVariant = 'ddr5_8000',
  emissiveOn = true,
  withSpiderTag = true,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const sleeveMat =
    variant === 'ddr5_6400'
      ? mats.mcRamBox6400Mat
      : variant === 'ddr5_128'
        ? mats.mcRamBox128Mat
        : mats.mcRamBox8000Mat;

  const stickVar: RamStickVariant =
    variant === 'ddr5_6400' ? 'magenta' : variant === 'ddr5_128' ? 'amber' : 'cyan';

  // Main retail carton body
  addPart(
    g,
    createChamferedBoxGeometry(0.156, 0.132, 0.022, 0.002, 2),
    mats.mcNavySteel,
    `${name}_SleeveBody`,
    [0, 0.066, 0],
  );
  // Front & back printed retail graphic faces
  addPart(
    g,
    createBeveledDecalCardGeometry(0.150, 0.126, 0.0018, 0.0004),
    sleeveMat,
    `${name}_FrontArt`,
    [0, 0.066, 0.0115],
  );
  addPart(
    g,
    createBeveledDecalCardGeometry(0.148, 0.122, 0.0018, 0.0004),
    sleeveMat,
    `${name}_BackArt`,
    [0, 0.066, -0.0115],
    [0, Math.PI, 0],
  );

  // Recessed blister preview bar showing twin miniature DDR5 heatspreaders & RGB edge rails behind clear PVC
  addPart(
    g,
    createChamferedBoxGeometry(0.136, 0.026, 0.005, 0.001, 1),
    mats.mcEsdFoam,
    `${name}_WindowRecess`,
    [0, 0.036, 0.0115],
  );
  const stickGlow = emissiveOn
    ? stickVar === 'magenta'
      ? mats.rgbMagentaGlow
      : stickVar === 'amber'
        ? mats.mcRgbAmberGlow
        : mats.rgbCyanGlow
    : mats.ledDimIdle;
  for (const [idx, wy] of [[0, 0.030], [1, 0.041]] as const) {
    addPart(g, createChamferedBoxGeometry(0.124, 0.0055, 0.0025, 0.0005, 1), mats.darkAnodizedMetal, `${name}_MiniDimmBody_${idx}`, [0, wy, 0.0132]);
    addPart(g, createChamferedBoxGeometry(0.122, 0.0022, 0.0026, 0.0004, 1), stickGlow, `${name}_BlisterGlowStrip_${idx}`, [0, wy + 0.0032, 0.0135], [0, 0, 0], false, false);
  }
  addPart(
    g,
    createHollowBeveledFrameGeometry(0.138, 0.028, 0.0045, 0.003, 0.0008, 0.0015),
    mats.mcCobaltEnamel,
    `${name}_BlisterBezel`,
    [0, 0.036, 0.0145],
  );
  addPart(
    g,
    createBeveledGlassPanelGeometry(0.134, 0.024, 0.0025, 0.0008),
    mats.blisterPvc,
    `${name}_BlisterWindow`,
    [0, 0.036, 0.016],
    [0, 0, 0],
    false,
    false,
  );

  // Top retail peg-hanger tab collar
  addPart(
    g,
    createChamferedBoxGeometry(0.056, 0.018, 0.004, 0.0014, 2),
    mats.mcCobaltEnamel,
    `${name}_HangTab`,
    [0, 0.137, 0],
  );
  addPart(
    g,
    createHollowBeveledFrameGeometry(0.028, 0.010, 0.005, 0.0025, 0.0007, 0.0012),
    mats.chromeHardware,
    `${name}_PegSlotTrim`,
    [0, 0.138, 0],
  );

  if (withSpiderTag) {
    // Microcenter multi-tiered anti-theft Spider-wrap lock puck + armed LED diode
    const spiderGeo = createLathedBeveledCylinder(0.016, 0.008, 0.002, 22);
    spiderGeo.rotateX(Math.PI * 0.5);
    addPart(g, spiderGeo, mats.polymerBlack, `${name}_SpiderPuck`, [0.044, 0.072, 0.014]);
    const spiderCap = createLathedBeveledCylinder(0.010, 0.004, 0.0015, 18);
    spiderCap.rotateX(Math.PI * 0.5);
    addPart(g, spiderCap, mats.darkAnodizedMetal, `${name}_SpiderCap`, [0.044, 0.072, 0.0185]);
    addPart(g, createLathedBeveledCylinder(0.0025, 0.0025, 0.0006, 12), emissiveOn ? mats.ledRedActive : mats.ledDimIdle, `${name}_SpiderArmedDot`, [0.044, 0.072, 0.0215], [Math.PI * 0.5, 0, 0], false, false);
    addPart(
      g,
      createChamferedBoxGeometry(0.158, 0.0035, 0.025, 0.0008, 1),
      mats.mcEmberOrange,
      `${name}_SpiderWireH`,
      [0, 0.072, 0],
    );
    addPart(
      g,
      createChamferedBoxGeometry(0.0035, 0.134, 0.025, 0.0008, 1),
      mats.mcEmberOrange,
      `${name}_SpiderWireV`,
      [0.044, 0.066, 0],
    );
  }

  return g;
}

function addGpuRetailBox(
  parent: THREE.Object3D,
  mats: DetroitMaterials,
  name: string,
  pos: [number, number, number],
  rotY = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  addPart(g, createChamferedBoxGeometry(0.32, 0.18, 0.082, 0.005, 3), mats.polymerBlack, `${name}_Core`, [0, 0.09, 0]);
  addPart(g, createBeveledDecalCardGeometry(0.308, 0.17, 0.002, 0.0008), mats.mcGpuBoxMat, `${name}_Front`, [0, 0.09, 0.042]);
  addPart(g, createBeveledDecalCardGeometry(0.304, 0.166, 0.002, 0.0006), mats.mcGpuBoxMat, `${name}_Back`, [0, 0.09, -0.042], [0, Math.PI, 0]);
  addPart(g, createHollowBeveledFrameGeometry(0.320, 0.180, 0.006, 0.006, 0.001, 0.003), mats.darkAnodizedMetal, `${name}_EdgeBezel`, [0, 0.09, 0.040]);
  // Brushed spine accent plates & top model bar so oblique angles stay detailed
  for (const sx of [-0.1606, 0.1606]) {
    addPart(g, createChamferedBoxGeometry(0.0025, 0.148, 0.058, 0.0005, 1), mats.darkAnodizedMetal, `${name}_SidePlate_${sx > 0 ? 'R' : 'L'}`, [sx, 0.09, 0]);
    addPart(g, createChamferedBoxGeometry(0.003, 0.016, 0.056, 0.0004, 1), mats.mcCobaltEnamel, `${name}_SideStripe_${sx > 0 ? 'R' : 'L'}`, [sx, 0.144, 0]);
  }
  addPart(g, createBeveledDecalCardGeometry(0.048, 0.032, 0.0012, 0.0003), mats.mcPalletWaybillMat, `${name}_SideBarcode`, [0.1615, 0.052, 0], [0, Math.PI * 0.5, 0]);
  addPart(g, createChamferedBoxGeometry(0.24, 0.0025, 0.014, 0.0004, 1), mats.brushedAluminum, `${name}_TopSpecBar`, [0, 0.1805, 0.018]);
  // Dual-axis anti-theft Spider-wrap security wire + beveled alarm lock puck
  addPart(g, createChamferedBoxGeometry(0.324, 0.004, 0.086, 0.0012, 1), mats.mcEmberOrange, `${name}_SpiderStrap`, [0, 0.09, 0]);
  addPart(g, createChamferedBoxGeometry(0.004, 0.184, 0.086, 0.0012, 1), mats.mcEmberOrange, `${name}_SpiderStrapV`, [0.092, 0.09, 0]);
  const puckGeo = createLathedBeveledCylinder(0.018, 0.009, 0.002, 20);
  puckGeo.rotateX(Math.PI * 0.5);
  addPart(g, puckGeo, mats.polymerBlack, `${name}_SpiderPuck`, [0.092, 0.09, 0.0445]);
  const capGeo = createLathedBeveledCylinder(0.011, 0.0045, 0.0015, 16);
  capGeo.rotateX(Math.PI * 0.5);
  addPart(g, capGeo, mats.darkAnodizedMetal, `${name}_SpiderCap`, [0.092, 0.09, 0.0495]);
  addPart(g, createLathedBeveledCylinder(0.0026, 0.0025, 0.0006, 12), mats.ledRedActive, `${name}_SpiderLed`, [0.092, 0.09, 0.0528], [Math.PI * 0.5, 0, 0], false, false);
  parent.add(g);
  return g;
}

function addMoboRetailBox(
  parent: THREE.Object3D,
  mats: DetroitMaterials,
  name: string,
  pos: [number, number, number],
  rotY = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  addPart(g, createChamferedBoxGeometry(0.30, 0.28, 0.076, 0.005, 3), mats.polymerBlack, `${name}_Core`, [0, 0.14, 0]);
  addPart(g, createBeveledDecalCardGeometry(0.288, 0.268, 0.002, 0.0008), mats.mcMoboBoxMat, `${name}_Front`, [0, 0.14, 0.039]);
  addPart(g, createBeveledDecalCardGeometry(0.284, 0.264, 0.002, 0.0006), mats.mcMoboBoxMat, `${name}_Back`, [0, 0.14, -0.039], [0, Math.PI, 0]);
  addPart(g, createHollowBeveledFrameGeometry(0.300, 0.280, 0.006, 0.006, 0.001, 0.003), mats.darkAnodizedMetal, `${name}_EdgeBezel`, [0, 0.14, 0.037]);
  // Metallic side spine plates, stripe accent & factory serial barcode sticker
  for (const sx of [-0.1506, 0.1506]) {
    addPart(g, createChamferedBoxGeometry(0.0025, 0.242, 0.054, 0.0005, 1), mats.darkAnodizedMetal, `${name}_SidePlate_${sx > 0 ? 'R' : 'L'}`, [sx, 0.14, 0]);
    addPart(g, createChamferedBoxGeometry(0.003, 0.020, 0.052, 0.0004, 1), mats.mcEmberOrange, `${name}_SideAccent_${sx > 0 ? 'R' : 'L'}`, [sx, 0.232, 0]);
  }
  addPart(g, createBeveledDecalCardGeometry(0.044, 0.036, 0.0012, 0.0003), mats.mcPalletWaybillMat, `${name}_SerialLabel`, [0.1515, 0.068, 0], [0, Math.PI * 0.5, 0]);
  // Recessed top retail briefcase carry handle & tamper seal tab
  addPart(g, createHollowBeveledFrameGeometry(0.098, 0.022, 0.004, 0.0045, 0.0008, 0.002), mats.darkAnodizedMetal, `${name}_HandleSlot`, [0, 0.2805, 0], [Math.PI * 0.5, 0, 0]);
  addPart(g, createTubularHandleGeometry(0.084, 0.015, 0.0036), mats.mcCobaltEnamel, `${name}_CarryHandle`, [0, 0.281, 0], [-Math.PI * 0.5, 0, 0]);
  addPart(g, createChamferedBoxGeometry(0.024, 0.003, 0.016, 0.0005, 1), mats.chromeHardware, `${name}_TamperSeal`, [0.105, 0.2806, 0.028]);
  parent.add(g);
  return g;
}

function addSsdRetailBox(
  parent: THREE.Object3D,
  mats: DetroitMaterials,
  name: string,
  pos: [number, number, number],
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(pos[0], pos[1], pos[2]);
  addPart(g, createChamferedBoxGeometry(0.11, 0.14, 0.024, 0.003, 2), mats.mcNavySteel, `${name}_Core`, [0, 0.07, 0]);
  addPart(g, createBeveledDecalCardGeometry(0.102, 0.132, 0.0018, 0.0006), mats.mcSsdBoxMat, `${name}_Front`, [0, 0.07, 0.013]);
  addPart(g, createBeveledDecalCardGeometry(0.100, 0.128, 0.0018, 0.0005), mats.mcSsdBoxMat, `${name}_Back`, [0, 0.07, -0.013], [0, Math.PI, 0]);
  for (const sx of [-0.0556, 0.0556]) {
    addPart(g, createChamferedBoxGeometry(0.002, 0.124, 0.010, 0.0004, 1), mats.mcEmberOrange, `${name}_Spine_${sx > 0 ? 'R' : 'L'}`, [sx, 0.07, 0.003]);
  }
  addPart(g, createChamferedBoxGeometry(0.044, 0.012, 0.004, 0.001, 2), mats.mcCobaltEnamel, `${name}_TabCollar`, [0, 0.143, 0]);
  addPart(g, createHollowBeveledFrameGeometry(0.030, 0.011, 0.005, 0.003, 0.0006, 0.0012), mats.chromeHardware, `${name}_EuroTab`, [0, 0.144, 0]);
  addPart(g, createChamferedBoxGeometry(0.028, 0.008, 0.002, 0.0004, 1), mats.chromeHardware, `${name}_WarrantySeal`, [0.030, 0.012, 0.0138]);
  parent.add(g);
  return g;
}

function addTripleFanGpuCard(
  parent: THREE.Object3D,
  mats: DetroitMaterials,
  name: string,
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
  emissiveOn = true,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);

  // Sculpted beveled shroud + aerodynamic tapered nose cone + machined backplate + fin stack + curved U-bend heatpipes
  addPart(g, createChamferedBoxGeometry(0.258, 0.048, 0.118, 0.007, 3), mats.darkAnodizedMetal, `${name}_Shroud`, [-0.006, 0.024, 0]);
  addPart(g, createTrapezoidHoodGeometry(0.022, 0.046, 0.112, 0.72, 0.006), mats.gunRackCharcoalSteel, `${name}_NoseCone`, [0.128, 0.024, 0], [0, Math.PI * 0.5, 0]);
  addPart(g, createChamferedBoxGeometry(0.258, 0.004, 0.114, 0.0015, 2), mats.silverAnodizedAluminum, `${name}_BackplateTrim`, [0.002, 0.002, 0]);
  addPart(g, createChamferedBoxGeometry(0.254, 0.018, 0.108, 0.002, 2), mats.silverAnodizedAluminum, `${name}_HeatsinkBlock`, [0, 0.022, 0]);
  // Visible vertical stamped aluminum heatsink cooling fin array along front ventilation aperture
  for (let fi = 0; fi < 10; fi++) {
    const fx = -0.042 + fi * 0.0155;
    addPart(g, createChamferedBoxGeometry(0.0025, 0.022, 0.008, 0.0005, 1), mats.brushedAluminum, `${name}_SideFin_${fi + 1}`, [fx, 0.022, 0.0565]);
  }
  // Dual-tone addressable RGB side accent lightbar + anodized frame rail
  addPart(g, createChamferedBoxGeometry(0.132, 0.010, 0.009, 0.0014, 2), mats.gunRackCharcoalSteel, `${name}_LightbarBezel`, [0.02, 0.0435, 0.056]);
  addPart(g, createChamferedBoxGeometry(0.12, 0.0058, 0.011, 0.0014, 2), emissiveOn ? mats.rgbCyanGlow : mats.ledDimIdle, `${name}_SideLightbar`, [0.02, 0.044, 0.0585], [0, 0, 0], false, false);
  // 16-pin 12VHPWR recessed power socket + gold sense pin collar + side & curved U-bend copper heatpipe loops
  addPart(g, createChamferedBoxGeometry(0.024, 0.013, 0.014, 0.0015, 1), mats.polymerBlack, `${name}_PowerSocket`, [-0.07, 0.036, 0.056]);
  addPart(g, createHollowBeveledFrameGeometry(0.025, 0.014, 0.004, 0.0022, 0.0005, 0.001), mats.chromeHardware, `${name}_PowerCollar`, [-0.07, 0.036, 0.062]);
  addPart(g, createChamferedBoxGeometry(0.016, 0.003, 0.003, 0.0004, 1), mats.mcRamPcbGoldMat, `${name}_PowerPins`, [-0.07, 0.036, 0.0625]);
  for (const hx of [-0.095, 0.095]) {
    const hpGeo = createLathedBeveledCylinder(0.0038, 0.024, 0.0008, 14);
    hpGeo.rotateX(Math.PI * 0.5);
    addPart(g, hpGeo, mats.copperBusbar, `${name}_Heatpipe_${hx > 0 ? 'R' : 'L'}`, [hx, 0.024, 0.048]);
  }
  addPart(
    g,
    createCurvedWireGeometry([[0.124, 0.024, -0.030], [0.144, 0.024, -0.020], [0.144, 0.024, -0.006], [0.124, 0.024, 0.002]], 0.0038, 16, 10),
    mats.copperBusbar,
    `${name}_EndPipeLoop_B`,
  );
  addPart(
    g,
    createCurvedWireGeometry([[0.124, 0.024, 0.010], [0.144, 0.024, 0.018], [0.144, 0.024, 0.032], [0.124, 0.024, 0.038]], 0.0038, 16, 10),
    mats.copperBusbar,
    `${name}_EndPipeLoop_F`,
  );
  // Anodized outer chamfered bezel rails, angled corner trim accents & cross-ribs framing fan bay
  for (const bz of [-0.052, 0.052]) {
    addPart(g, createChamferedBoxGeometry(0.248, 0.0055, 0.010, 0.0015, 2), mats.silverAnodizedAluminum, `${name}_BezelRail_${bz > 0 ? 'F' : 'B'}`, [-0.004, 0.049, bz]);
    addPart(g, createChamferedBoxGeometry(0.046, 0.0068, 0.0042, 0.0008, 1), mats.chromeHardware, `${name}_BezelAccent_${bz > 0 ? 'F' : 'B'}`, [0, 0.0496, bz]);
  }
  for (const rx of [-0.041, 0.041]) {
    addPart(g, createChamferedBoxGeometry(0.007, 0.0055, 0.096, 0.0015, 2), mats.silverAnodizedAluminum, `${name}_FanBridge_${rx > 0 ? 'R' : 'L'}`, [rx, 0.049, 0]);
  }
  // Contoured chrome I/O bracket with DisplayPort/HDMI blocks & PCIe fingers
  addPart(g, createChamferedBoxGeometry(0.008, 0.068, 0.120, 0.0015, 2), mats.chromeHardware, `${name}_IOBracket`, [-0.138, 0.024, 0]);
  addPart(g, createChamferedBoxGeometry(0.016, 0.006, 0.118, 0.001, 1), mats.chromeHardware, `${name}_IOFlange`, [-0.143, 0.056, 0]);
  for (const pz of [-0.032, 0, 0.032]) {
    addPart(g, createChamferedBoxGeometry(0.006, 0.009, 0.018, 0.001, 1), mats.polymerBlack, `${name}_DisplayPort_${Math.round(pz * 100)}`, [-0.141, 0.022, pz]);
  }
  addPart(g, createChamferedBoxGeometry(0.095, 0.004, 0.014, 0.0005, 1), mats.mcRamPcbGoldMat, `${name}_PCIeEdge`, [-0.02, 0.002, -0.056]);

  // 3 axial cooling fans seated over dark matte cavity wells with 7 pitched blades & machined chrome spinner caps
  for (const fx of [-0.082, 0, 0.082]) {
    const fanTag = Math.round(fx * 100);
    addPart(g, createLathedBeveledCylinder(0.0335, 0.0024, 0.0005, 24), mats.polymerBlack, `${name}_FanWell_${fanTag}`, [fx, 0.0472, 0]);
    const ringGeo = createHollowLathedCylinder(0.0365, 0.031, 0.0072, 0.0015, 24);
    addPart(g, ringGeo, mats.chromeHardware, `${name}_FanRing_${fanTag}`, [fx, 0.0484, 0]);
    const hubGeo = createLathedBeveledCylinder(0.0112, 0.0072, 0.0015, 18);
    addPart(g, hubGeo, mats.darkAnodizedMetal, `${name}_FanHub_${fanTag}`, [fx, 0.0476, 0]);
    const capGeo = createLathedBeveledCylinder(0.0062, 0.0022, 0.0006, 16);
    addPart(g, capGeo, mats.chromeHardware, `${name}_FanSpinnerCap_${fanTag}`, [fx, 0.0534, 0]);
    for (let b = 0; b < 7; b++) {
      const ang = (b / 7) * Math.PI * 2;
      addPart(
        g,
        createChamferedBoxGeometry(0.0072, 0.0024, 0.022, 0.0006, 1),
        mats.gunRackCharcoalSteel,
        `${name}_FanBlade_${fanTag}_${b + 1}`,
        [fx + Math.cos(ang) * 0.0195, 0.0504, Math.sin(ang) * 0.0195],
        [0.36, -ang + Math.PI * 0.5, 0],
      );
    }
  }

  parent.add(g);
  return g;
}

function addCasterWheel(
  parent: THREE.Object3D,
  mats: DetroitMaterials,
  name: string,
  x: number,
  z: number,
): THREE.Group {
  const pivot = new THREE.Group();
  pivot.name = name;
  pivot.position.set(x, 0.046, z);

  // Beveled top mounting plate + swivel bearing collar + twin contoured fork yoke plates + axle + sloped brake pedal
  addPart(pivot, createChamferedBoxGeometry(0.068, 0.012, 0.068, 0.003, 2), mats.chromeHardware, `${name}_Plate`, [0, 0.052, 0]);
  addPart(pivot, createLathedBeveledCylinder(0.021, 0.010, 0.002, 18), mats.chromeHardware, `${name}_SwivelRace`, [0, 0.041, 0]);
  for (const fx of [-0.019, 0.019]) {
    addPart(pivot, createTrapezoidHoodGeometry(0.008, 0.054, 0.044, 0.72, 0.002), mats.industrialSteelGray, `${name}_Fork_${fx > 0 ? 'R' : 'L'}`, [fx, 0.020, 0]);
  }
  const axleGeo = createLathedBeveledCylinder(0.006, 0.048, 0.001, 14);
  axleGeo.translate(0, -0.024, 0);
  axleGeo.rotateZ(Math.PI * 0.5);
  addPart(pivot, axleGeo, mats.chromeHardware, `${name}_Axle`, [0, 0, 0]);
  addPart(pivot, createAngledWedgeHousingGeometry(0.034, 0.012, 0.028, 0.014, 0.002), mats.mcEmberOrange, `${name}_BrakeLever`, [0, 0.024, -0.028], [0.24, Math.PI, 0]);

  const wheelGeo = createLathedBeveledCylinder(0.046, 0.028, 0.005, 24);
  wheelGeo.translate(0, -0.014, 0);
  wheelGeo.rotateZ(Math.PI * 0.5);
  addPart(pivot, wheelGeo, mats.rubberGasket, `${name}_Tire`, [0, 0, 0]);
  const hubGeo = createLathedBeveledCylinder(0.024, 0.032, 0.0025, 18);
  hubGeo.translate(0, -0.016, 0);
  hubGeo.rotateZ(Math.PI * 0.5);
  addPart(pivot, hubGeo, mats.chromeHardware, `${name}_Hub`, [0, 0, 0]);

  parent.add(pivot);
  return pivot;
}

/**
 * #145 — Microcenter Locked DDR5 RAM Glass Showcase Gondola (Hero Target: 1.44 x 2.04 x 0.56m)
 */
function buildMicrocenterRamAisleCase(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): BuiltDetroitAsset {
  const root = new THREE.Group();
  root.name = 'Kit13_145_Microcenter_RAM_Case';

  const W = 1.44;
  const H = 2.04;
  const D = 0.56;
  const baseH = 0.38;
  const headerH = 0.24;

  // 1. Primary Cobalt-Navy Steel Showcase Carcass (`MC_RAMCase_Steel_Carcass`)
  const carcass = new THREE.Group();
  carcass.name = 'MC_RAMCase_Steel_Carcass';

  // Grounded kick base + brushed scuff bar with hex bolts + cobalt storage plinth with twin recessed framed overstock doors
  addPart(carcass, createChamferedBoxGeometry(W - 0.04, 0.07, D - 0.04, 0.004, 2), mats.polymerBlack, 'MC_RAMCase_KickPlinth', [0, 0.035, 0]);
  addPart(carcass, createChamferedBoxGeometry(W - 0.05, 0.028, 0.006, 0.0015, 1), mats.brushedAluminum, 'MC_RAMCase_KickScuffRail', [0, 0.024, D * 0.5 - 0.018]);
  for (const bx of [-0.58, -0.20, 0.20, 0.58]) {
    const bolt = buildHexBolt(mats, `MC_RAMCase_KickBolt_${Math.round(bx * 100)}`, 0.0045, 0.005);
    bolt.rotation.x = Math.PI * 0.5;
    bolt.position.set(bx, 0.024, D * 0.5 - 0.014);
    carcass.add(bolt);
  }
  addPart(carcass, createChamferedBoxGeometry(W, baseH - 0.07, D, 0.006, 2), mats.mcCobaltEnamel, 'MC_RAMCase_BaseCabinet', [0, 0.07 + (baseH - 0.07) * 0.5, 0]);
  for (const side of [-1, 1]) {
    const px = side * (W * 0.235);
    const panelTag = side > 0 ? 'R' : 'L';
    addPart(carcass, createChamferedBoxGeometry(W * 0.43, baseH - 0.14, 0.014, 0.003, 2), mats.mcNavySteel, `MC_RAMCase_BaseDoor_${panelTag}`, [px, 0.225, D * 0.5 - 0.002]);
    addPart(carcass, createHollowBeveledFrameGeometry(W * 0.436, baseH - 0.134, 0.008, 0.010, 0.0015, 0.003), mats.brushedAluminum, `MC_RAMCase_BaseDoorTrim_${panelTag}`, [px, 0.225, D * 0.5 + 0.004]);
    addPart(carcass, createTubularHandleGeometry(0.11, 0.018, 0.005), mats.chromeHardware, `MC_RAMCase_BasePull_${panelTag}`, [px - side * 0.22, 0.24, D * 0.5 + 0.005], [0, 0, Math.PI * 0.5]);
    const bLock = buildCamLockAssembly(mats, `MC_RAMCase_BaseLock_${panelTag}`, 0.009, 0.015);
    bLock.position.set(px - side * 0.22, 0.15, D * 0.5 + 0.004);
    carcass.add(bLock);
    // Recessed louvered side cooling vent inset on lower base cabinet walls
    const sx = side * (W * 0.5 + 0.001);
    addPart(carcass, createHollowBeveledFrameGeometry(0.32, 0.15, 0.008, 0.012, 0.0015, 0.003), mats.mcNavySteel, `MC_RAMCase_SideVentFrame_${panelTag}`, [sx, 0.225, 0], [0, Math.PI * 0.5, 0]);
    for (let li = 0; li < 4; li++) {
      addPart(carcass, createChamferedBoxGeometry(0.008, 0.010, 0.28, 0.001, 1), mats.darkAnodizedMetal, `MC_RAMCase_SideLouver_${panelTag}_${li + 1}`, [sx, 0.178 + li * 0.031, 0], [0, 0, side * 0.28]);
    }
  }
  addPart(carcass, createChamferedBoxGeometry(W + 0.02, 0.028, D + 0.02, 0.004, 2), mats.mcNavySteel, 'MC_RAMCase_DeckTrim', [0, baseH + 0.014, 0]);
  addPart(carcass, createBeveledDecalCardGeometry(W - 0.08, 0.020, 0.002, 0.0006), mats.mcPriceStripMat, 'MC_RAMCase_DeckPriceRail', [0, baseH + 0.014, D * 0.5 + 0.0115]);

  // Rear perforated steel pegboard panel + white slotted backboard + full-height brushed aluminum slatwall channel rails
  const showcaseH = H - baseH - headerH;
  addPart(carcass, createChamferedBoxGeometry(W - 0.06, showcaseH, 0.036, 0.004, 2), mats.mcNavySteel, 'MC_RAMCase_BackWall', [0, baseH + showcaseH * 0.5, -D * 0.5 + 0.03]);
  addPart(carcass, createChamferedBoxGeometry(W - 0.14, showcaseH - 0.08, 0.014, 0.002, 1), mats.mcCoolLaminate, 'MC_RAMCase_PegboardSheet', [0, baseH + showcaseH * 0.5, -D * 0.5 + 0.054]);
  for (let sr = 0; sr < 11; sr++) {
    addPart(carcass, createChamferedBoxGeometry(W - 0.15, 0.008, 0.006, 0.001, 1), mats.brushedAluminum, `MC_RAMCase_SlatRail_${sr + 1}`, [0, 0.52 + sr * 0.12, -D * 0.5 + 0.062]);
  }

  // 4 Vertical perimeter steel posts + brushed aluminum outer corner extrusions + vertical interior LED strips + side tempered glass + 3 hinge knuckles
  for (const sx of [-W * 0.5 + 0.028, W * 0.5 - 0.028]) {
    const sideTag = sx > 0 ? 'R' : 'L';
    const sign = sx > 0 ? 1 : -1;
    addPart(carcass, createChamferedBoxGeometry(0.056, showcaseH, 0.056, 0.004, 2), mats.mcNavySteel, `MC_RAMCase_FrontPost_${sideTag}`, [sx, baseH + showcaseH * 0.5, D * 0.5 - 0.028]);
    addPart(carcass, createChamferedBoxGeometry(0.056, showcaseH, 0.056, 0.004, 2), mats.mcNavySteel, `MC_RAMCase_RearPost_${sideTag}`, [sx, baseH + showcaseH * 0.5, -D * 0.5 + 0.028]);
    // Full-height brushed aluminum vertical corner guards across both plinth & showcase tiers
    for (const cz of [-D * 0.5 + 0.004, D * 0.5 - 0.004]) {
      addPart(carcass, createChamferedBoxGeometry(0.018, H - headerH - 0.07, 0.018, 0.003, 2), mats.brushedAluminum, `MC_RAMCase_CornerTrim_${sideTag}_${cz > 0 ? 'F' : 'B'}`, [sign * (W * 0.5 - 0.004), 0.07 + (H - headerH - 0.07) * 0.5, cz]);
    }
    // Vertical showcase interior cobalt LED edge light bar
    addPart(carcass, createChamferedBoxGeometry(0.008, showcaseH - 0.06, 0.008, 0.001, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_RAMCase_PostLED_${sideTag}`, [sx - sign * 0.028, baseH + showcaseH * 0.5, D * 0.5 - 0.048], [0, 0, 0], false, false);
    addPart(carcass, createBeveledGlassPanelGeometry(D - 0.11, showcaseH - 0.04, 0.010, 0.002), mats.temperedGlass, `MC_RAMCase_SideGlass_${sideTag}`, [sx, baseH + showcaseH * 0.5, 0], [0, Math.PI * 0.5, 0], false, false);
    for (const hy of [baseH + 0.06, baseH + showcaseH * 0.5, H - headerH - 0.06]) {
      addPart(carcass, createLathedBeveledCylinder(0.009, 0.028, 0.0015, 14), mats.chromeHardware, `MC_RAM_HingePin_${sideTag}_${Math.round(hy * 100)}`, [sx - sign * 0.024, hy - 0.014, D * 0.5 - 0.018]);
    }
  }
  // Center divider mullion post + illuminated security spec plate + security vault decal + deck lock strike keepers
  addPart(carcass, createChamferedBoxGeometry(0.044, showcaseH, 0.044, 0.003, 1), mats.mcNavySteel, 'MC_RAMCase_CenterMullion', [0, baseH + showcaseH * 0.5, D * 0.5 - 0.026]);
  addPart(carcass, createChamferedBoxGeometry(0.026, 0.14, 0.010, 0.002, 1), mats.mcCobaltEnamel, 'MC_RAMCase_MullionPlaque', [0, baseH + showcaseH * 0.62, D * 0.5 - 0.003]);
  addPart(carcass, createChamferedBoxGeometry(0.016, 0.11, 0.004, 0.001, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_RAMCase_MullionLED', [0, baseH + showcaseH * 0.62, D * 0.5 + 0.003], [0, 0, 0], false, false);
  addPart(carcass, createBeveledDecalCardGeometry(0.036, 0.048, 0.0015, 0.0004), mats.mcDockSecurityStickerMat, 'MC_RAMCase_MullionSecSticker', [0, baseH + showcaseH * 0.28, D * 0.5 - 0.0025]);
  for (const kx of [-0.048, 0.048]) {
    addPart(carcass, createChamferedBoxGeometry(0.028, 0.008, 0.018, 0.001, 1), mats.chromeHardware, `MC_RAMCase_DeckKeeper_${kx > 0 ? 'R' : 'L'}`, [kx, baseH + 0.030, D * 0.5 - 0.026]);
  }
  // Twin overhead magnetic reed door-alarm sensors under canopy front edge
  for (const rx of [-0.14, 0.14]) {
    addPart(carcass, createTrapezoidHoodGeometry(0.052, 0.014, 0.016, 0.80, 0.0015), mats.polymerBlack, `MC_RAMCase_ReedSensor_${rx > 0 ? 'R' : 'L'}`, [rx, H - headerH - 0.008, D * 0.5 - 0.036]);
  }

  // Backlit Overhead Marquee Header Canopy + Stepped Beveled Crown + Recessed Aluminum Sign Bezel + Corner Bolts + Twin Illuminated Side Aisle Fins
  const headerY = H - headerH * 0.5;
  addPart(carcass, createChamferedBoxGeometry(W + 0.02, headerH, D + 0.02, 0.008, 3), mats.mcCobaltEnamel, 'MC_RAMCase_HeaderBox', [0, headerY, 0]);
  addPart(carcass, createChamferedBoxGeometry(W + 0.048, 0.022, D + 0.048, 0.010, 3), mats.mcNavySteel, 'MC_RAMCase_CrownCap', [0, H - 0.004, 0]);
  addPart(carcass, createChamferedBoxGeometry(W + 0.024, 0.018, D + 0.024, 0.003, 2), mats.mcEmberOrange, 'MC_RAMCase_HeaderAccent', [0, H - headerH + 0.009, 0]);
  addPart(carcass, createHollowBeveledFrameGeometry(W - 0.036, headerH - 0.026, 0.010, 0.014, 0.0025, 0.005), mats.brushedAluminum, 'MC_RAMCase_HeaderBezel', [0, headerY + 0.005, D * 0.5 + 0.011]);
  addPart(carcass, createBeveledDecalCardGeometry(W - 0.06, headerH - 0.05, 0.004, 0.002), options.switchesActive ? mats.mcAisleRamHeaderMat : mats.mcNavySteel, 'MC_RAMCase_HeaderSign', [0, headerY + 0.005, D * 0.5 + 0.012]);
  for (const bx of [-W * 0.5 + 0.030, W * 0.5 - 0.030]) {
    for (const by of [headerY - headerH * 0.5 + 0.024, headerY + headerH * 0.5 - 0.016]) {
      const bolt = buildHexBolt(mats, `MC_RAMCase_HeaderBolt_${bx > 0 ? 'R' : 'L'}_${by > headerY ? 'T' : 'B'}`, 0.0045, 0.005);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(bx, by, D * 0.5 + 0.0155);
      carcass.add(bolt);
    }
  }
  for (const side of [-1, 1]) {
    const finX = side * (W * 0.5 + 0.019);
    const finTag = side > 0 ? 'R' : 'L';
    addPart(carcass, createChamferedBoxGeometry(0.018, headerH - 0.034, 0.14, 0.003, 2), mats.mcNavySteel, `MC_RAMCase_SideFin_${finTag}`, [finX, headerY + 0.004, 0.10]);
    addPart(carcass, createChamferedBoxGeometry(0.012, headerH - 0.056, 0.010, 0.0015, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_RAMCase_SideFinLED_${finTag}`, [finX + side * 0.005, headerY + 0.004, 0.168], [0, 0, 0], false, false);
  }
  // Twin recessed overhead soffit spotlight downlight pucks + main LED bar
  addPart(carcass, createChamferedBoxGeometry(W - 0.12, 0.014, 0.024, 0.002, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_RAMCase_CeilingLED', [0, H - headerH - 0.007, 0.04], [0, 0, 0], false, false);
  for (const sx of [-0.42, 0.42]) {
    addPart(carcass, createHollowLathedCylinder(0.034, 0.025, 0.009, 0.0015, 20), mats.brushedAluminum, `MC_RAMCase_SpotRing_${sx > 0 ? 'R' : 'L'}`, [sx, H - headerH - 0.005, -0.04]);
    addPart(carcass, createLathedBeveledCylinder(0.024, 0.004, 0.001, 18), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_RAMCase_SpotLens_${sx > 0 ? 'R' : 'L'}`, [sx, H - headerH - 0.008, -0.04], [0, 0, 0], false, false);
  }

  // 2 heavy steel display shelves + bullnose shelf nosing + clear acrylic front riser lips + clips + angled gusset brackets + price rails
  const shelfYs = [0.76, 1.18];
  shelfYs.forEach((sy, idx) => {
    addPart(carcass, createChamferedBoxGeometry(W - 0.10, 0.024, D - 0.12, 0.004, 2), mats.mcNavySteel, `MC_RAMCase_Shelf_${idx + 1}`, [0, sy, -0.01]);
    addPart(carcass, createChamferedBoxGeometry(W - 0.11, 0.026, 0.012, 0.004, 2), mats.brushedAluminum, `MC_RAMCase_ShelfNosing_${idx + 1}`, [0, sy, D * 0.5 - 0.072]);
    addPart(carcass, createChamferedBoxGeometry(W - 0.18, 0.008, 0.016, 0.001, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_RAMCase_ShelfLED_${idx + 1}`, [0, sy - 0.014, 0.14], [0, 0, 0], false, false);
    addPart(carcass, createBeveledDecalCardGeometry(W - 0.14, 0.022, 0.002, 0.0005), mats.mcPriceStripMat, `MC_RAMCase_PriceRail_${idx + 1}`, [0, sy, D * 0.5 - 0.065]);
    addPart(carcass, createBeveledGlassPanelGeometry(W - 0.14, 0.024, 0.005, 0.0015), mats.blisterPvc, `MC_RAMCase_ShelfLip_${idx + 1}`, [0, sy + 0.023, D * 0.5 - 0.075], [0, 0, 0], false, false);
    for (const cx of [-0.62, 0, 0.62]) {
      addPart(carcass, createChamferedBoxGeometry(0.012, 0.028, 0.014, 0.0015, 2), mats.chromeHardware, `MC_RAMCase_LipClip_${idx + 1}_${Math.round(cx * 100)}`, [cx, sy + 0.021, D * 0.5 - 0.075]);
    }
    for (const bx of [-W * 0.5 + 0.065, W * 0.5 - 0.065]) {
      addPart(carcass, createAngledWedgeHousingGeometry(0.022, 0.062, D - 0.18, 0.028, 0.002), mats.industrialSteelGray, `MC_RAMCase_ShelfBracket_${idx + 1}_${bx > 0 ? 'R' : 'L'}`, [bx, sy - 0.040, -0.03], [Math.PI, 0, 0]);
    }
  });

  // 2 horizontal pegboard mounting bars at upper showcase tier
  for (const py of [1.48, 1.66]) {
    addPart(carcass, createChamferedBoxGeometry(W - 0.16, 0.022, 0.022, 0.002, 1), mats.gunRackCharcoalSteel, `MC_RAMCase_PegRail_${Math.round(py * 100)}`, [0, py, -D * 0.5 + 0.070]);
  }
  root.add(carcass);

  // 2. Twin Hinged Tempered-Glass Locking Doors (`MC_RAM_Door_L_Hinge` & `MC_RAM_Door_R_Hinge`)
  const doorW = (W - 0.14) * 0.5;
  const doorH = showcaseH - 0.03;
  const doorZ = D * 0.5 - 0.022;

  const buildGlassDoor = (side: 'L' | 'R') => {
    const sign = side === 'L' ? -1 : 1;
    const hingeX = sign * (W * 0.5 - 0.052);
    const door = new THREE.Group();
    door.name = `MC_RAM_Door_${side}_Hinge`;
    door.position.set(hingeX, baseH + showcaseH * 0.5, doorZ);

    const cx = -sign * (doorW * 0.5);
    addPart(door, createHollowBeveledFrameGeometry(doorW, doorH, 0.022, 0.028, 0.002, 0.003), mats.brushedAluminum, `MC_RAM_DoorFrame_${side}`, [cx, 0, 0]);
    addPart(door, createBeveledGlassPanelGeometry(doorW - 0.048, doorH - 0.048, 0.010, 0.002), mats.temperedGlass, `MC_RAM_DoorGlass_${side}`, [cx, 0, 0], [0, 0, 0], false, false);
    // Overhead steel magnetic reed strike bar matching canopy alarm sensor
    addPart(door, createChamferedBoxGeometry(0.050, 0.012, 0.014, 0.0015, 1), mats.chromeHardware, `MC_RAM_DoorStrike_${side}`, [-sign * (doorW - 0.12), doorH * 0.5 - 0.014, -0.010]);

    // Chrome pull handle + escutcheon pads + brass cam lock near center mullion edge
    const edgeX = -sign * (doorW - 0.048);
    addPart(door, createTubularHandleGeometry(0.16, 0.032, 0.0065), mats.chromeHardware, `MC_RAM_DoorHandle_${side}`, [edgeX, -0.02, 0.012], [0, 0, Math.PI * 0.5]);
    const camLock = buildCamLockAssembly(mats, `MC_RAM_DoorLock_${side}`, 0.011, 0.020);
    camLock.position.set(edgeX, -0.20, 0.006);
    door.add(camLock);

    const openRad = side === 'L' ? -1.78 : 1.78;
    door.rotation.y = options.doorOpen ? openRad : 0;
    root.add(door);
    hingedParts.push({ group: door, axis: 'y', closedRad: 0, openRad, closedPos: door.position.clone() });
    hingedSet.add(door);
    return door;
  };
  buildGlassDoor('L');
  buildGlassDoor('R');

  // 3. Lootable Pegboard Rows & Bulk RAM Boxes (`Lootable_RAM_PegBoxes`)
  const pegBoxes = new THREE.Group();
  pegBoxes.name = 'Lootable_RAM_PegBoxes';
  if (options.showReferenceContext) {
    // Upper pegboard rows: 10 hanging DDR5-8000 / DDR5-6400 twin-pack retail cartons on steel peg hooks with chrome slatwall backplates
    const hookXs = [-0.52, -0.26, 0.0, 0.26, 0.52];
    const rowConfigs = [
      { py: 1.66, variant: 'ddr5_8000' as RamBoxVariant },
      { py: 1.48, variant: 'ddr5_6400' as RamBoxVariant },
    ];
    rowConfigs.forEach((rc, rIdx) => {
      hookXs.forEach((hx, cIdx) => {
        addPart(pegBoxes, createChamferedBoxGeometry(0.026, 0.036, 0.008, 0.0015, 1), mats.chromeHardware, `MC_PegPlate_${rIdx}_${cIdx}`, [hx, rc.py, -D * 0.5 + 0.080]);
        addPart(pegBoxes, createChamferedBoxGeometry(0.006, 0.006, 0.20, 0.001, 1), mats.chromeHardware, `MC_PegArm_${rIdx}_${cIdx}`, [hx, rc.py, -0.11]);
        addPart(pegBoxes, createChamferedBoxGeometry(0.018, 0.020, 0.016, 0.002, 1), mats.mcEmberOrange, `MC_PegLockTip_${rIdx}_${cIdx}`, [hx, rc.py + 0.005, -0.014]);
        for (let d = 0; d < 2; d++) {
          const box = buildDdr5RetailBoxProp(mats, `Lootable_RAM_Box_${rIdx}_${cIdx}_${d}`, rc.variant, options.switchesActive, true);
          box.position.set(hx, rc.py - 0.138, -0.055 - d * 0.042);
          pegBoxes.add(box);
        }
      });
    });

    // Mid shelf (y = 1.192): High-capacity 128GB ECC boxes & stacked DDR5-8000 dual kits
    for (let i = 0; i < 6; i++) {
      const box = buildDdr5RetailBoxProp(mats, `Lootable_ShelfRAM_Mid_${i + 1}`, i % 2 === 0 ? 'ddr5_128' : 'ddr5_8000', options.switchesActive, true);
      box.position.set(-0.52 + i * 0.208, 1.192, 0.04);
      box.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.08;
      pegBoxes.add(box);
      const backBox = buildDdr5RetailBoxProp(mats, `Lootable_ShelfRAM_MidBack_${i + 1}`, 'ddr5_8000', options.switchesActive, false);
      backBox.position.set(-0.52 + i * 0.208, 1.192, -0.06);
      pegBoxes.add(backBox);
    }

    // Lower display shelf (y = 0.772): Strapped Microcenter master RAM shipping carton w/ corner guards, chrome buckle & waybill + stacked packs
    const mcX = -0.36;
    const mcY = 0.882;
    const mcZ = -0.02;
    addPart(pegBoxes, createChamferedBoxGeometry(0.42, 0.22, 0.30, 0.004, 2), mats.cardboardCarton, 'MC_Shelf_BulkCarton', [mcX, mcY, mcZ]);
    addPart(pegBoxes, createChamferedBoxGeometry(0.055, 0.006, 0.304, 0.001, 1), mats.tapeTan, 'MC_Shelf_CartonTape', [mcX, 0.993, mcZ]);
    for (const sx of [-0.208, 0.208]) {
      for (const sz of [-0.148, 0.148]) {
        addPart(pegBoxes, createChamferedBoxGeometry(0.016, 0.222, 0.016, 0.002, 1), mats.tapeTan, `MC_Shelf_CartonGuard_${sx > 0 ? 'R' : 'L'}_${sz > 0 ? 'F' : 'B'}`, [mcX + sx, mcY, mcZ + sz]);
      }
    }
    for (const bx of [-0.11, 0.11]) {
      addPart(pegBoxes, createHollowBeveledFrameGeometry(0.306, 0.226, 0.011, 0.004, 0.0008, 0.0015), mats.mcEmberOrange, `MC_Shelf_CartonStrap_${bx > 0 ? 'R' : 'L'}`, [mcX + bx, mcY, mcZ], [0, Math.PI * 0.5, 0]);
      addPart(pegBoxes, createChamferedBoxGeometry(0.016, 0.018, 0.006, 0.001, 1), mats.chromeHardware, `MC_Shelf_CartonBuckle_${bx > 0 ? 'R' : 'L'}`, [mcX + bx, mcY + 0.048, mcZ + 0.153]);
    }
    addPart(pegBoxes, createBeveledDecalCardGeometry(0.268, 0.155, 0.002, 0.0005), mats.mcCartonStampMat, 'MC_Shelf_CartonLabel', [mcX - 0.048, mcY - 0.004, mcZ + 0.152]);
    addPart(pegBoxes, createBeveledDecalCardGeometry(0.066, 0.050, 0.0015, 0.0004), mats.mcPalletWaybillMat, 'MC_Shelf_CartonWaybill', [mcX + 0.158, mcY + 0.032, mcZ + 0.1525]);
    addPart(pegBoxes, createBeveledDecalCardGeometry(0.046, 0.046, 0.0015, 0.0004), mats.mcDockSecurityStickerMat, 'MC_Shelf_CartonSecBadge', [mcX + 0.158, mcY - 0.040, mcZ + 0.1525]);
    addPart(pegBoxes, createBeveledDecalCardGeometry(0.24, 0.14, 0.002, 0.0005), mats.mcCartonStampMat, 'MC_Shelf_CartonSideLabel', [mcX + 0.212, mcY - 0.010, mcZ], [0, Math.PI * 0.5, 0]);
    addPart(pegBoxes, createChamferedBoxGeometry(0.004, 0.022, 0.078, 0.003, 2), mats.polymerBlack, 'MC_Shelf_CartonGripR', [mcX + 0.212, mcY + 0.072, mcZ]);
    for (let s = 0; s < 4; s++) {
      const box = buildDdr5RetailBoxProp(mats, `Lootable_ShelfRAM_Low_${s + 1}`, s < 2 ? 'ddr5_8000' : 'ddr5_6400', options.switchesActive, true);
      box.position.set(0.08 + s * 0.175, 0.772, 0.04);
      pegBoxes.add(box);
    }

    // Bottom showcase deck left side (y = 0.408): Illuminated stepped flagship DDR5 hero riser + 2 boxed ECC kits + angled promo placard
    addPart(pegBoxes, createChamferedBoxGeometry(0.46, 0.026, 0.25, 0.004, 2), mats.mcNavySteel, 'MC_Case_HeroRiserBase', [-0.35, 0.421, -0.015]);
    addPart(pegBoxes, createChamferedBoxGeometry(0.452, 0.008, 0.242, 0.002, 2), mats.brushedAluminum, 'MC_Case_HeroRiserTrim', [-0.35, 0.436, -0.015]);
    addPart(pegBoxes, createChamferedBoxGeometry(0.40, 0.006, 0.006, 0.001, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_Case_HeroRiserLED', [-0.35, 0.415, 0.111], [0, 0, 0], false, false);
    for (let h = 0; h < 2; h++) {
      const hx = -0.46 + h * 0.22;
      const eccBox = buildDdr5RetailBoxProp(mats, `Lootable_Deck_HeroBox_${h + 1}`, h === 0 ? 'ddr5_128' : 'ddr5_8000', options.switchesActive, true);
      eccBox.position.set(hx, 0.440, -0.068);
      eccBox.rotation.y = h === 0 ? 0.12 : -0.12;
      pegBoxes.add(eccBox);
      // Chrome easel saddle cradling a glowing loose flagship DIMM front-and-center
      addPart(pegBoxes, createChamferedBoxGeometry(0.144, 0.010, 0.024, 0.002, 1), mats.chromeHardware, `MC_Case_HeroEasel_${h + 1}`, [hx, 0.445, 0.042], [0, h === 0 ? 0.08 : -0.08, 0]);
      const heroDimm = buildDdr5RamStickProp(mats, `Lootable_Deck_HeroDIMM_${h + 1}`, h === 0 ? 'cyan' : 'magenta', options.switchesActive);
      heroDimm.position.set(hx, 0.449, 0.042);
      heroDimm.rotation.set(-0.24, h === 0 ? 0.08 : -0.08, 0);
      pegBoxes.add(heroDimm);
    }
    const deckPromo = new THREE.Group();
    deckPromo.name = 'MC_Case_DeckPromoGroup';
    deckPromo.position.set(-0.35, 0.408, 0.160);
    const dpSlope = Math.atan2(0.044 - 0.008, 0.040);
    addPart(deckPromo, createAngledWedgeHousingGeometry(0.148, 0.040, 0.044, 0.008, 0.002), mats.mcCobaltEnamel, 'MC_Case_DeckPromoBase', [0, 0.020, 0]);
    addPart(deckPromo, createChamferedBoxGeometry(0.136, 0.036, 0.003, 0.001, 1), mats.mcNavySteel, 'MC_Case_DeckPromoBezel', [0, 0.020 + Math.sin(dpSlope) * 0.0018, 0.004 + Math.cos(dpSlope) * 0.0018], [-dpSlope, 0, 0]);
    addPart(deckPromo, createBeveledDecalCardGeometry(0.128, 0.030, 0.0014, 0.0003), mats.mcBundlePromoMat, 'MC_Case_DeckPromoCard', [0, 0.020 + Math.sin(dpSlope) * 0.0038, 0.004 + Math.cos(dpSlope) * 0.0038], [-dpSlope, 0, 0]);
    pegBoxes.add(deckPromo);
  }
  root.add(pegBoxes);

  // 4. Sliding ESD Anti-Static Foam Tray of Bare DDR5 RGB Sticks (`Lootable_RAM_ESDTray_Hinge`)
  const esdTray = new THREE.Group();
  esdTray.name = 'Lootable_RAM_ESDTray_Hinge';
  const trayClosedPos = new THREE.Vector3(0.28, 0.408, -0.02);
  esdTray.position.copy(trayClosedPos);

  addPart(esdTray, createChamferedBoxGeometry(0.54, 0.028, 0.34, 0.003, 2), mats.mcEsdFoam, 'MC_Case_ESDTray_Base', [0, 0.014, 0]);
  addPart(esdTray, createHollowBeveledFrameGeometry(0.544, 0.344, 0.012, 0.012, 0.002, 0.002), mats.mcCobaltEnamel, 'MC_Case_ESDTray_Rim', [0, 0.026, 0], [Math.PI * 0.5, 0, 0]);
  addPart(esdTray, createTubularHandleGeometry(0.11, 0.016, 0.0045), mats.chromeHardware, 'MC_Case_ESDTray_Pull', [0, 0.022, 0.176], [Math.PI * 0.5, 0, 0]);
  // Telescoping chrome drawer slide rails, milled foam divider ridges & brass ESD ground snap stud
  for (const sx of [-0.274, 0.274]) {
    addPart(esdTray, createChamferedBoxGeometry(0.009, 0.014, 0.32, 0.0015, 1), mats.chromeHardware, `MC_Case_ESDTray_Slide_${sx > 0 ? 'R' : 'L'}`, [sx, 0.014, 0]);
  }
  for (let ri = 0; ri < 6; ri++) {
    addPart(esdTray, createChamferedBoxGeometry(0.010, 0.006, 0.308, 0.0012, 1), mats.polymerBlack, `MC_Case_ESDTray_Rib_${ri + 1}`, [-0.225 + ri * 0.090, 0.029, 0]);
  }
  addPart(esdTray, createChamferedBoxGeometry(0.512, 0.006, 0.012, 0.0012, 1), mats.polymerBlack, 'MC_Case_ESDTray_CenterRib', [0, 0.029, 0]);
  addPart(esdTray, createLathedBeveledCylinder(0.0075, 0.006, 0.001, 14), mats.brassLock, 'MC_Case_ESDTray_GroundSnap', [-0.244, 0.028, 0.146]);

  if (options.showReferenceContext) {
    const vars: RamStickVariant[] = ['cyan', 'magenta', 'amber', 'cobalt'];
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 5; col++) {
        const idx = row * 5 + col;
        const stick = buildDdr5RamStickProp(mats, `Lootable_TrayStick_${idx + 1}`, vars[idx % vars.length], options.switchesActive);
        stick.position.set(-0.18 + col * 0.090, 0.024, -0.08 + row * 0.16);
        stick.rotation.y = Math.PI * 0.5;
        esdTray.add(stick);
      }
    }
  }

  const trayOffset = new THREE.Vector3(0, 0, 0.30);
  if (options.doorOpen) esdTray.position.copy(trayClosedPos).add(trayOffset);
  root.add(esdTray);
  hingedParts.push({
    group: esdTray,
    axis: 'y',
    closedRad: 0,
    openRad: 0,
    closedPos: trayClosedPos.clone(),
    openSlideOffset: trayOffset,
  });
  hingedSet.add(esdTray);

  explodableParts.push(
    { object: carcass, restPos: carcass.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.08) },
    { object: pegBoxes, restPos: pegBoxes.position.clone(), explodeOffset: new THREE.Vector3(0, 0.04, 0.16) },
    { object: esdTray, restPos: trayClosedPos.clone(), explodeOffset: new THREE.Vector3(0, 0.08, 0.34) },
  );

  return finalizeBuiltDetroitAsset('kit13_145_microcenter_ram_aisle_case', root, hingedParts, explodableParts, hingedSet);
}

/**
 * #146 — DDR5 RGB RAM Bulk Loot Tray & Stick Cluster (0.56 x 0.24 x 0.38m)
 */
function buildMicrocenterRamLootTray(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): BuiltDetroitAsset {
  const root = new THREE.Group();
  root.name = 'Kit13_146_Microcenter_RAM_LootCluster';

  const matTop = 0.008;

  // 1. Grounded Anti-Static Workbench Staging Mat & ESD Carrier Tray (`ESD_RAM_Carrier_Tray`)
  const esdBase = new THREE.Group();
  esdBase.name = 'ESD_RAM_Carrier_Tray';
  esdBase.position.set(-0.16, matTop, 0.045);

  // Full-footprint beveled dark ESD staging mat uniting tray, carton, loose DIMMs & cutter at y = 0
  addPart(esdBase, createChamferedBoxGeometry(0.74, matTop, 0.48, 0.0025, 2), mats.mcEsdFoam, 'MC_Loot_StageMat', [0.17, -matTop * 0.5, -0.015]);
  addPart(esdBase, createHollowBeveledFrameGeometry(0.746, 0.486, 0.006, 0.008, 0.0012, 0.003), mats.mcCobaltEnamel, 'MC_Loot_StageMatRim', [0.17, -matTop * 0.5, -0.015], [Math.PI * 0.5, 0, 0]);
  addPart(esdBase, createLathedBeveledCylinder(0.007, 0.004, 0.001, 14), mats.brassLock, 'MC_Loot_MatGroundStud', [-0.165, 0.001, 0.180]);
  addPart(esdBase, createLathedBeveledCylinder(0.007, 0.004, 0.001, 14), mats.brassLock, 'MC_Loot_MatGroundStud_R', [0.505, 0.001, 0.180]);

  // Widened ESD foam carrier bin so both 134mm-wide DDR5 stick columns clear the central partition rib cleanly
  const binW = 0.336;
  const binD = 0.240;
  addPart(esdBase, createChamferedBoxGeometry(binW, 0.030, binD, 0.006, 3), mats.mcCobaltEnamel, 'MC_ESDBin_Shell', [0, 0.015, 0]);
  addPart(esdBase, createHollowBeveledFrameGeometry(binW + 0.002, binD + 0.002, 0.008, 0.012, 0.002, 0.005), mats.mcNavySteel, 'MC_ESDBin_TopRim', [0, 0.029, 0], [Math.PI * 0.5, 0, 0]);
  addPart(esdBase, createChamferedBoxGeometry(binW - 0.028, 0.022, binD - 0.024, 0.003, 2), mats.mcEsdFoam, 'MC_ESDBin_FoamBlock', [0, 0.024, 0]);
  // Sculpted ESD foam row divider ridges + central vertical column spine separating left/right DDR5 sticks
  for (let r = 0; r < 6; r++) {
    addPart(esdBase, createChamferedBoxGeometry(binW - 0.036, 0.007, 0.010, 0.0015, 2), mats.polymerBlack, `MC_ESDBin_SlotRidge_${r + 1}`, [0, 0.036, -0.090 + r * 0.036]);
  }
  addPart(esdBase, createChamferedBoxGeometry(0.012, 0.009, binD - 0.036, 0.0015, 2), mats.polymerBlack, 'MC_ESDBin_CenterDivider', [0, 0.0365, 0]);
  for (const bx of [-binW * 0.5 + 0.008, binW * 0.5 - 0.008]) {
    for (const bz of [-binD * 0.5 + 0.008, binD * 0.5 - 0.008]) {
      addPart(esdBase, createLathedBeveledCylinder(0.014, 0.035, 0.0025, 18), mats.mcNavySteel, `MC_ESDBin_Corner_${bx > 0 ? 'R' : 'L'}_${bz > 0 ? 'F' : 'B'}`, [bx, 0, bz]);
      const rivet = buildHexBolt(mats, `MC_ESDBin_CornerBolt_${bx > 0 ? 'R' : 'L'}_${bz > 0 ? 'F' : 'B'}`, 0.0035, 0.003);
      rivet.position.set(bx, 0.035, bz);
      esdBase.add(rivet);
    }
  }
  // Ergonomic side chrome grab handles, corner brass ESD ground snap, active safe LED & routed grounding lead
  for (const sx of [-binW * 0.5 - 0.001, binW * 0.5 + 0.001]) {
    addPart(esdBase, createTubularHandleGeometry(0.088, 0.016, 0.0045), mats.chromeHardware, `MC_ESDBin_SideHandle_${sx > 0 ? 'R' : 'L'}`, [sx, 0.018, 0], [0, sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0]);
  }
  addPart(esdBase, createLathedBeveledCylinder(0.008, 0.007, 0.001, 16), mats.brassLock, 'MC_ESDBin_GroundSnap', [-0.142, 0.030, 0.102]);
  addPart(esdBase, createLathedBeveledCylinder(0.005, 0.006, 0.001, 14), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'MC_ESDBin_SafeLED', [0.142, 0.030, 0.102], [0, 0, 0], false, false);
  addPart(
    esdBase,
    createCurvedWireGeometry(
      [[-0.142, 0.035, 0.102], [-0.158, 0.026, 0.138], [-0.148, 0.006, 0.162], [-0.165, 0.004, 0.180]],
      0.0028,
      20,
      10,
    ),
    mats.wireBlack,
    'MC_ESDBin_GroundCord',
  );
  addPart(esdBase, createBeveledDecalCardGeometry(0.24, 0.021, 0.0015, 0.0004), mats.mcRamHeatsinkStickerMat, 'MC_ESDBin_FrontSpec', [0, 0.015, binD * 0.5 + 0.001]);
  addPart(esdBase, createBeveledDecalCardGeometry(0.056, 0.020, 0.0012, 0.0003), mats.mcPalletWaybillMat, 'MC_ESDBin_SideTag', [-binW * 0.5 - 0.001, 0.015, 0.072], [0, -Math.PI * 0.5, 0]);

  // Sculpted ember-orange utility box cutter resting cleanly in front of the raided master carton
  if (options.showReferenceContext) {
    const cutter = new THREE.Group();
    cutter.name = 'MC_Loot_BoxCutter';
    cutter.position.set(0.35, 0.007, 0.140);
    cutter.rotation.y = -0.46;
    addPart(cutter, createChamferedBoxGeometry(0.118, 0.014, 0.026, 0.0035, 2), mats.mcEmberOrange, 'MC_Cutter_Body', [0, 0, 0]);
    addPart(cutter, createChamferedBoxGeometry(0.068, 0.0155, 0.012, 0.002, 1), mats.rubberGasket, 'MC_Cutter_GripPad', [-0.016, 0, 0]);
    addPart(cutter, createChamferedBoxGeometry(0.044, 0.004, 0.008, 0.001, 1), mats.polymerBlack, 'MC_Cutter_SliderTrack', [0.020, 0.0072, 0]);
    addPart(cutter, createChamferedBoxGeometry(0.016, 0.006, 0.011, 0.0012, 1), mats.darkAnodizedMetal, 'MC_Cutter_ThumbLatch', [0.032, 0.009, 0]);
    addPart(cutter, createChamferedBoxGeometry(0.014, 0.012, 0.018, 0.0015, 1), mats.chromeHardware, 'MC_Cutter_NoseCollar', [0.060, 0, 0]);
    addPart(cutter, createChamferedBoxGeometry(0.032, 0.002, 0.014, 0.0004, 1), mats.silverAnodizedAluminum, 'MC_Cutter_Blade', [0.080, 0, 0]);
    esdBase.add(cutter);
  }
  root.add(esdBase);

  // 2. 10x Slotted DDR5-8000 RGB RAM Sticks standing upright in ESD foam (`Lootable_DDR5_Sticks_Array`)
  const sticksArray = new THREE.Group();
  sticksArray.name = 'Lootable_DDR5_Sticks_Array';
  sticksArray.position.set(-0.16, matTop + 0.032, 0.045);
  const vars: RamStickVariant[] = ['cyan', 'magenta', 'amber', 'cobalt'];
  for (let i = 0; i < 10; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const stick = buildDdr5RamStickProp(mats, `Lootable_DDR5_Stick_${i + 1}`, vars[i % vars.length], options.switchesActive);
    stick.position.set(-0.078 + col * 0.156, 0, -0.072 + row * 0.036);
    sticksArray.add(stick);
  }
  // Optional 2 loose bare DIMMs laid diagonally on the anti-static staging mat in front of tray
  if (options.showReferenceContext) {
    const looseA = buildDdr5RamStickProp(mats, 'Lootable_LooseStick_HeroA', 'cyan', options.switchesActive);
    looseA.position.set(-0.04, -0.027, 0.168);
    looseA.rotation.set(Math.PI * 0.5, 0, 0.14);
    sticksArray.add(looseA);

    const looseB = buildDdr5RamStickProp(mats, 'Lootable_LooseStick_HeroB', 'magenta', options.switchesActive);
    looseB.position.set(0.14, -0.027, 0.162);
    looseB.rotation.set(Math.PI * 0.5, 0, -0.22);
    sticksArray.add(looseB);
  }
  root.add(sticksArray);

  // 3. Open 20-Pack Microcenter Master RAM Carton (`Master_RAM_Carton_Box` + `MC_Carton_Lid_Hinge`)
  const carton = new THREE.Group();
  carton.name = 'Master_RAM_Carton_Box';
  carton.position.set(0.195, matTop, -0.035);
  const cW = 0.24;
  const cH = 0.15;
  const cD = 0.22;
  addPart(carton, createChamferedBoxGeometry(cW, 0.012, cD, 0.002, 1), mats.cardboardCarton, 'MC_Carton_Floor', [0, 0.006, 0]);
  addPart(carton, createChamferedBoxGeometry(cW, cH, 0.010, 0.002, 1), mats.cardboardCarton, 'MC_Carton_FrontWall', [0, cH * 0.5, cD * 0.5 - 0.005]);
  addPart(carton, createChamferedBoxGeometry(cW, cH, 0.010, 0.002, 1), mats.cardboardCarton, 'MC_Carton_BackWall', [0, cH * 0.5, -cD * 0.5 + 0.005]);
  for (const sx of [-cW * 0.5 + 0.005, cW * 0.5 - 0.005]) {
    const tag = sx > 0 ? 'R' : 'L';
    addPart(carton, createChamferedBoxGeometry(0.010, cH, cD - 0.016, 0.002, 1), mats.cardboardCarton, `MC_Carton_SideWall_${tag}`, [sx, cH * 0.5, 0]);
    // Corrugated side tuck flaps folded cleanly upward along the carton rims
    addPart(carton, createChamferedBoxGeometry(0.046, 0.007, cD - 0.024, 0.001, 1), mats.cardboardCarton, `MC_Carton_SideFlap_${tag}`, [sx + (sx > 0 ? -0.008 : 0.008), cH + 0.018, 0], [0, 0, sx > 0 ? 1.18 : -1.18]);
    for (const sz of [-cD * 0.5 + 0.004, cD * 0.5 - 0.004]) {
      addPart(carton, createChamferedBoxGeometry(0.012, cH + 0.002, 0.012, 0.0015, 1), mats.tapeTan, `MC_Carton_CornerGuard_${tag}_${sz > 0 ? 'F' : 'B'}`, [sx, cH * 0.5, sz]);
    }
  }
  // Inner ESD foam protective frame collar, lower horizontal poly band w/ crimped chrome seal, printed manifest pouch & waybill
  addPart(carton, createHollowBeveledFrameGeometry(cW - 0.024, cD - 0.024, 0.016, 0.014, 0.0015, 0.003), mats.mcEsdFoam, 'MC_Carton_InnerFoam', [0, cH - 0.022, 0], [Math.PI * 0.5, 0, 0]);
  addPart(carton, createHollowBeveledFrameGeometry(cW + 0.008, cD + 0.008, 0.010, 0.0035, 0.0008, 0.0015), mats.mcEmberOrange, 'MC_Carton_BellyStrap', [0, 0.036, 0], [Math.PI * 0.5, 0, 0]);
  addPart(carton, createChamferedBoxGeometry(0.018, 0.014, 0.005, 0.001, 1), mats.chromeHardware, 'MC_Carton_StrapBuckle', [0.058, 0.036, cD * 0.5 + 0.005]);
  addPart(carton, createChamferedBoxGeometry(0.052, 0.018, 0.004, 0.001, 1), mats.tapeTan, 'MC_Carton_BottomTape', [0, 0.012, cD * 0.5 + 0.001]);
  // Translucent shipping-manifest document pouch carrying printed Dock 04 manifest sheet
  addPart(carton, createBeveledDecalCardGeometry(0.112, 0.082, 0.0015, 0.0004), mats.mcManifestSheetMat, 'MC_Carton_PackingSlip', [-cW * 0.5 - 0.0018, cH * 0.52, 0], [0, -Math.PI * 0.5, 0]);
  addPart(carton, createHollowBeveledFrameGeometry(0.118, 0.088, 0.003, 0.004, 0.0006, 0.0015), mats.mcEmberOrange, 'MC_Carton_SlipPouchRim', [-cW * 0.5 - 0.0016, cH * 0.52, 0], [0, -Math.PI * 0.5, 0]);
  for (const hx of [-cW * 0.5 - 0.001, cW * 0.5 + 0.001]) {
    addPart(carton, createChamferedBoxGeometry(0.004, 0.020, 0.072, 0.003, 2), mats.polymerBlack, `MC_Carton_HandSlot_${hx > 0 ? 'R' : 'L'}`, [hx, cH * 0.78, 0]);
  }
  addPart(carton, createBeveledDecalCardGeometry(0.148, 0.082, 0.0015, 0.0004), mats.mcCartonStampMat, 'MC_Carton_FrontStamp', [-0.029, 0.094, cD * 0.5 + 0.0012]);
  addPart(carton, createBeveledDecalCardGeometry(0.052, 0.038, 0.0015, 0.0003), mats.mcPalletWaybillMat, 'MC_Carton_FrontWaybill', [0.077, 0.073, cD * 0.5 + 0.0014]);
  addPart(carton, createBeveledDecalCardGeometry(0.038, 0.038, 0.0015, 0.0003), mats.mcDockSecurityStickerMat, 'MC_Carton_SecBadge', [0.077, 0.116, cD * 0.5 + 0.0014]);
  addPart(carton, createBeveledDecalCardGeometry(0.18, 0.10, 0.0015, 0.0004), mats.mcCartonStampMat, 'MC_Carton_SideStamp', [cW * 0.5 + 0.001, cH * 0.52, 0], [0, Math.PI * 0.5, 0]);

  // Hinged Carton Lid Flap (`MC_Carton_Lid_Hinge`)
  const lid = new THREE.Group();
  lid.name = 'MC_Carton_Lid_Hinge';
  lid.position.set(0, cH, -cD * 0.5 + 0.005);
  addPart(lid, createChamferedBoxGeometry(cW, 0.008, cD, 0.0015, 1), mats.cardboardCarton, 'MC_Carton_TopFlap', [0, 0, cD * 0.5]);
  addPart(lid, createChamferedBoxGeometry(0.055, 0.010, cD * 0.9, 0.001, 1), mats.tapeTan, 'MC_Carton_TapeStrip', [0, 0.001, cD * 0.5]);
  const openLidRad = -2.05;
  lid.rotation.x = options.doorOpen ? openLidRad : -0.82;
  carton.add(lid);
  hingedParts.push({ group: lid, axis: 'x', closedRad: -0.82, openRad: openLidRad, closedPos: lid.position.clone() });
  hingedSet.add(lid);
  root.add(carton);

  // 4. Sealed Retail DDR5-8000 / 6400 Twin-Packs inside carton (`Lootable_Retail_RAM_Packs`)
  const retailPacks = new THREE.Group();
  retailPacks.name = 'Lootable_Retail_RAM_Packs';
  if (options.showReferenceContext) {
    for (let i = 0; i < 4; i++) {
      const box = buildDdr5RetailBoxProp(mats, `Lootable_Carton_RAMPack_${i + 1}`, i % 2 === 0 ? 'ddr5_8000' : 'ddr5_6400', options.switchesActive, true);
      box.position.set(0.195 + (i % 2 === 0 ? -0.004 : 0.004), matTop + 0.012, -0.095 + i * 0.042);
      box.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.03;
      retailPacks.add(box);
    }
  }
  root.add(retailPacks);

  explodableParts.push(
    { object: sticksArray, restPos: sticksArray.position.clone(), explodeOffset: new THREE.Vector3(-0.08, 0.14, 0.04) },
    { object: retailPacks, restPos: retailPacks.position.clone(), explodeOffset: new THREE.Vector3(0.08, 0.16, 0) },
  );

  return finalizeBuiltDetroitAsset('kit13_146_microcenter_ram_loot_tray', root, hingedParts, explodableParts, hingedSet);
}

/**
 * #147 — Microcenter Build-Your-Own PC Parts Counter (1.72 x 1.16 x 0.78m)
 */
function buildMicrocenterByoDesk(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): BuiltDetroitAsset {
  const root = new THREE.Group();
  root.name = 'Kit13_147_Microcenter_BYO_Counter';

  const W = 1.72;
  const counterH = 0.96;
  const D = 0.76;
  const matTop = counterH + 0.006;

  // 1. Cobalt & Slate Millwork Desk Base (`MC_BYODesk_Millwork_Base`)
  const base = new THREE.Group();
  base.name = 'MC_BYODesk_Millwork_Base';
  addPart(base, createChamferedBoxGeometry(W - 0.06, 0.08, D - 0.08, 0.004, 2), mats.polymerBlack, 'MC_BYO_KickPlinth', [0, 0.04, 0]);
  const frontZ = (D - 0.12) * 0.5;
  // Brushed aluminum front kick-plinth scuff rail + dome anchor bolts + recessed under-apron wash LED
  addPart(base, createChamferedBoxGeometry(W - 0.11, 0.042, 0.010, 0.002, 2), mats.brushedAluminum, 'MC_BYO_KickScuffRail', [0, 0.024, (D - 0.08) * 0.5 + 0.004]);
  for (let kb = 0; kb < 5; kb++) {
    const bolt = buildHexBolt(mats, `MC_BYO_KickBolt_${kb + 1}`, 0.0045, 0.0045);
    bolt.rotation.x = Math.PI * 0.5;
    bolt.position.set(-0.68 + kb * 0.34, 0.024, (D - 0.08) * 0.5 + 0.0095);
    base.add(bolt);
  }
  addPart(base, createChamferedBoxGeometry(W - 0.16, 0.010, 0.012, 0.0015, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_BYO_ToeKickLED', [0, 0.082, frontZ + 0.006], [0, 0, 0], false, false);

  addPart(base, createChamferedBoxGeometry(W, counterH - 0.12, D - 0.12, 0.006, 2), mats.mcNavySteel, 'MC_BYO_CoreCabinet', [0, 0.08 + (counterH - 0.12) * 0.5, 0]);
  addPart(base, createChamferedBoxGeometry(W - 0.08, counterH - 0.24, 0.024, 0.005, 3), mats.mcCobaltEnamel, 'MC_BYO_FrontApron', [0, 0.50, frontZ + 0.010]);
  for (const px of [-W * 0.5 + 0.11, W * 0.5 - 0.11]) {
    const tag = px > 0 ? 'R' : 'L';
    addPart(base, createChamferedBoxGeometry(0.09, counterH - 0.22, 0.028, 0.005, 3), mats.mcNavySteel, `MC_BYO_FrontPilaster_${tag}`, [px, 0.50, frontZ + 0.012]);
    addPart(base, createChamferedBoxGeometry(0.016, counterH - 0.30, 0.006, 0.0012, 1), mats.brushedAluminum, `MC_BYO_PilasterTrim_${tag}`, [px, 0.50, frontZ + 0.027]);
    addPart(base, createChamferedBoxGeometry(0.018, 0.044, 0.007, 0.001, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_BYO_PilasterPip_${tag}`, [px, 0.78, frontZ + 0.0275], [0, 0, 0], false, false);
  }
  for (const cx of [-W * 0.5 + 0.012, W * 0.5 - 0.012]) {
    const tag = cx > 0 ? 'R' : 'L';
    addPart(base, createChamferedBoxGeometry(0.026, counterH - 0.12, 0.026, 0.006, 3), mats.brushedAluminum, `MC_BYO_CornerTrim_${tag}`, [cx, 0.08 + (counterH - 0.12) * 0.5, frontZ + 0.002]);
    addPart(base, createChamferedBoxGeometry(0.024, counterH - 0.12, 0.024, 0.005, 2), mats.brushedAluminum, `MC_BYO_RearCornerTrim_${tag}`, [cx, 0.08 + (counterH - 0.12) * 0.5, -frontZ - 0.001]);
    // Side end-panel framed cobalt inlay, vertical ember architectural pinstripe & lower tower cooling vent grille
    const side = cx > 0 ? 1 : -1;
    const sx = side * (W * 0.5 + 0.002);
    addPart(base, createHollowBeveledFrameGeometry(D - 0.24, counterH - 0.26, 0.010, 0.014, 0.002, 0.004), mats.brushedAluminum, `MC_BYO_SideFrame_${tag}`, [sx, 0.50, 0], [0, side * Math.PI * 0.5, 0]);
    addPart(base, createChamferedBoxGeometry(0.006, counterH - 0.29, D - 0.27, 0.002, 1), mats.mcCobaltEnamel, `MC_BYO_SidePanel_${tag}`, [sx + side * 0.001, 0.50, 0]);
    addPart(base, createChamferedBoxGeometry(0.008, counterH - 0.29, 0.028, 0.0012, 1), mats.mcEmberOrange, `MC_BYO_SideStripe_${tag}`, [sx + side * 0.003, 0.50, 0.175]);
    addPart(base, createChamferedBoxGeometry(0.008, 0.15, 0.28, 0.002, 1), mats.darkAnodizedMetal, `MC_BYO_SideVentBox_${tag}`, [sx + side * 0.003, 0.265, -0.04]);
    for (let lv = 0; lv < 5; lv++) {
      addPart(base, createChamferedBoxGeometry(0.009, 0.010, 0.248, 0.001, 1), mats.gunRackCharcoalSteel, `MC_BYO_SideLouver_${tag}_${lv + 1}`, [sx + side * 0.005, 0.212 + lv * 0.026, -0.04], [0, 0, side * 0.24]);
    }
  }
  addPart(base, createChamferedBoxGeometry(W + 0.01, 0.016, 0.018, 0.003, 2), mats.brushedAluminum, 'MC_BYO_UnderLipTrim', [0, counterH - 0.048, frontZ + 0.046]);
  addPart(base, createChamferedBoxGeometry(W - 0.04, 0.014, 0.024, 0.0025, 2), mats.mcEmberOrange, 'MC_BYO_BeltStripe', [0, counterH - 0.068, frontZ + 0.014]);
  addPart(base, createHollowBeveledFrameGeometry(1.284, 0.264, 0.010, 0.014, 0.0025, 0.005), mats.brushedAluminum, 'MC_BYO_FrontSignBezel', [0, 0.60, frontZ + 0.022]);
  addPart(base, createBeveledDecalCardGeometry(1.26, 0.24, 0.004, 0.002), options.switchesActive ? mats.mcByoDeskBannerMat : mats.mcNavySteel, 'MC_BYO_FrontSign', [0, 0.60, frontZ + 0.024]);
  for (const bx of [-0.618, 0.618]) {
    for (const by of [0.492, 0.708]) {
      const bolt = buildHexBolt(mats, `MC_BYO_SignBolt_${bx > 0 ? 'R' : 'L'}_${by > 0.6 ? 'T' : 'B'}`, 0.0045, 0.0045);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(bx, by, frontZ + 0.028);
      base.add(bolt);
    }
  }
  // Lower front architectural fluted slat bands + chrome tubular customer shopping-bag / parcel rail
  addPart(base, createChamferedBoxGeometry(1.28, 0.22, 0.008, 0.002, 1), mats.mcNavySteel, 'MC_BYO_LowerApronInset', [0, 0.295, frontZ + 0.021]);
  for (let sr = 0; sr < 4; sr++) {
    addPart(base, createChamferedBoxGeometry(1.24, 0.009, 0.006, 0.001, 1), mats.brushedAluminum, `MC_BYO_LowerSlat_${sr + 1}`, [0, 0.225 + sr * 0.046, frontZ + 0.026]);
  }
  const bagRail = createLathedBeveledCylinder(0.011, 1.24, 0.003, 18);
  bagRail.translate(0, -0.62, 0);
  bagRail.rotateZ(Math.PI * 0.5);
  addPart(base, bagRail, mats.chromeHardware, 'MC_BYO_CustomerBagRail', [0, 0.295, frontZ + 0.068]);
  for (const rx of [-0.52, 0, 0.52]) {
    const tag = rx < 0 ? 'L' : rx > 0 ? 'R' : 'C';
    const post = createLathedBeveledCylinder(0.0075, 0.046, 0.0015, 14);
    post.rotateX(Math.PI * 0.5);
    addPart(base, post, mats.chromeHardware, `MC_BYO_BagRailPost_${tag}`, [rx, 0.295, frontZ + 0.024]);
    addPart(base, createLathedBeveledCylinder(0.017, 0.006, 0.0015, 16), mats.darkAnodizedMetal, `MC_BYO_BagRailFlange_${tag}`, [rx, 0.295, frontZ + 0.024], [Math.PI * 0.5, 0, 0]);
  }
  addPart(base, createChamferedBoxGeometry(W - 0.12, 0.014, 0.014, 0.002, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_BYO_ApronLED', [0, 0.86, frontZ + 0.012], [0, 0, 0], false, false);

  // Rear associate-side cabinet detailing: recessed lockable storage doors + cash drawer trim collar
  const rearZ = -frontZ;
  addPart(base, createHollowBeveledFrameGeometry(0.49, 0.122, 0.010, 0.014, 0.002, 0.004), mats.brushedAluminum, 'MC_BYO_RearDrawerCollar', [-0.36, counterH - 0.11, rearZ - 0.003], [0, Math.PI, 0]);
  for (const dx of [-0.36, 0.36]) {
    const tag = dx > 0 ? 'R' : 'L';
    const doorH = dx > 0 ? 0.68 : 0.56;
    const doorY = dx > 0 ? 0.46 : 0.40;
    addPart(base, createChamferedBoxGeometry(0.58, doorH, 0.016, 0.003, 2), mats.mcCobaltEnamel, `MC_BYO_RearCabDoor_${tag}`, [dx, doorY, rearZ - 0.008]);
    addPart(base, createHollowBeveledFrameGeometry(0.54, doorH - 0.04, 0.008, 0.012, 0.0018, 0.003), mats.brushedAluminum, `MC_BYO_RearCabTrim_${tag}`, [dx, doorY, rearZ - 0.015], [0, Math.PI, 0]);
    addPart(base, createTubularHandleGeometry(0.14, 0.020, 0.0045), mats.chromeHardware, `MC_BYO_RearCabPull_${tag}`, [dx + (dx > 0 ? -0.21 : 0.21), doorY + 0.08, rearZ - 0.018], [0, Math.PI, Math.PI * 0.5]);
    const rLock = buildCamLockAssembly(mats, `MC_BYO_RearCabLock_${tag}`, 0.009, 0.012);
    rLock.rotation.y = Math.PI;
    rLock.position.set(dx + (dx > 0 ? -0.21 : 0.21), doorY + 0.19, rearZ - 0.017);
    base.add(rLock);
  }

  // Thick Bullnose Cool-Laminate Countertop + corner kick guards + Cobalt-rimmed anti-static ESD work mat w/ grounding studs
  for (const gx of [-W * 0.5 + 0.035, W * 0.5 - 0.035]) {
    addPart(base, createChamferedBoxGeometry(0.024, 0.078, 0.024, 0.004, 2), mats.chromeHardware, `MC_BYO_PlinthGuard_${gx > 0 ? 'R' : 'L'}`, [gx, 0.040, frontZ + 0.018]);
  }
  addPart(base, createBullnoseCountertopGeometry(W + 0.04, 0.044, D, 0.016), mats.mcCoolLaminate, 'MC_BYO_Countertop', [0, counterH - 0.022, 0]);
  addPart(base, createChamferedBoxGeometry(0.76, 0.006, 0.44, 0.0025, 2), mats.mcEsdFoam, 'MC_BYO_ESDMat', [0.34, counterH + 0.003, 0.04]);
  addPart(base, createHollowBeveledFrameGeometry(0.768, 0.448, 0.007, 0.007, 0.0012, 0.003), mats.mcCobaltEnamel, 'MC_BYO_ESDMatRim', [0.34, counterH + 0.0035, 0.04], [Math.PI * 0.5, 0, 0]);
  for (const sx of [0.00, 0.68]) {
    addPart(base, createLathedBeveledCylinder(0.0075, 0.004, 0.001, 14), mats.brassLock, `MC_BYO_ESDStud_${sx > 0.3 ? 'R' : 'L'}`, [sx, matTop - 0.0005, 0.225]);
  }
  addPart(base, createLathedBeveledCylinder(0.024, 0.006, 0.002, 16), mats.chromeHardware, 'MC_BYO_RightGrommet', [0.68, counterH, -0.24]);
  root.add(base);

  // 2. Sliding POS Cash & Voucher Drawer (`MC_Counter_CashDrawer_Hinge`) with cash till, banknote straps & coin cup tray
  const drawer = new THREE.Group();
  drawer.name = 'MC_Counter_CashDrawer_Hinge';
  const drawerClosedPos = new THREE.Vector3(-0.36, counterH - 0.11, -0.14);
  drawer.position.copy(drawerClosedPos);
  addPart(drawer, createChamferedBoxGeometry(0.46, 0.096, 0.022, 0.004, 2), mats.mcCobaltEnamel, 'MC_Drawer_Face', [0, 0, -0.172]);
  addPart(drawer, createTubularHandleGeometry(0.18, 0.020, 0.0055), mats.chromeHardware, 'MC_Drawer_Pull', [0, 0.012, -0.182], [0, Math.PI, 0]);
  addPart(drawer, createChamferedBoxGeometry(0.44, 0.014, 0.34, 0.002, 1), mats.darkAnodizedMetal, 'MC_Drawer_Tray', [0, -0.040, 0]);
  addPart(drawer, createChamferedBoxGeometry(0.44, 0.068, 0.014, 0.002, 1), mats.darkAnodizedMetal, 'MC_Drawer_Back', [0, -0.008, 0.165]);
  for (const sx of [-0.213, 0.213]) {
    addPart(drawer, createChamferedBoxGeometry(0.014, 0.068, 0.33, 0.002, 1), mats.darkAnodizedMetal, `MC_Drawer_Side_${sx > 0 ? 'R' : 'L'}`, [sx, -0.008, 0]);
    addPart(drawer, createChamferedBoxGeometry(0.006, 0.016, 0.32, 0.001, 1), mats.chromeHardware, `MC_Drawer_Slide_${sx > 0 ? 'R' : 'L'}`, [sx + (sx > 0 ? 0.009 : -0.009), -0.010, 0]);
  }
  for (const dx of [-0.11, 0, 0.11]) {
    addPart(drawer, createChamferedBoxGeometry(0.008, 0.042, 0.28, 0.001, 1), mats.polymerBlack, `MC_Drawer_Divider_${Math.round(dx * 100)}`, [dx, -0.016, 0]);
  }
  for (const bx of [-0.16, -0.055, 0.055]) {
    addPart(drawer, createChamferedBoxGeometry(0.088, 0.016, 0.15, 0.001, 1), mats.cashBundleMat, `MC_Drawer_CashStack_${Math.round(bx * 100)}`, [bx, -0.025, -0.06]);
    addPart(drawer, createChamferedBoxGeometry(0.090, 0.017, 0.022, 0.001, 1), mats.mcCobaltEnamel, `MC_Drawer_CashStrap_${Math.round(bx * 100)}`, [bx, -0.025, -0.06]);
  }
  addPart(drawer, createChamferedBoxGeometry(0.088, 0.022, 0.14, 0.002, 1), mats.polymerBlack, 'MC_Drawer_CoinTray', [0.16, -0.022, -0.06]);
  const openSlide = new THREE.Vector3(0, 0, -0.26);
  if (options.doorOpen) drawer.position.copy(drawerClosedPos).add(openSlide);
  root.add(drawer);
  hingedParts.push({
    group: drawer,
    axis: 'y',
    closedRad: 0,
    openRad: 0,
    closedPos: drawerClosedPos.clone(),
    openSlideOffset: openSlide,
  });
  hingedSet.add(drawer);

  // 3. Dual Associate / Customer POS Terminal + Printer + EMV + Spider Detacher + Build Clipboard (`MC_Dual_POS_Workstation`)
  const pos = new THREE.Group();
  pos.name = 'MC_Dual_POS_Workstation';
  addPart(pos, createChamferedBoxGeometry(0.185, 0.014, 0.165, 0.003, 2), mats.darkAnodizedMetal, 'MC_POS_BasePlate', [-0.42, counterH + 0.007, 0.02]);
  addPart(pos, createHollowLathedCylinder(0.036, 0.023, 0.016, 0.0025, 20), mats.chromeHardware, 'MC_POS_BaseCollar', [-0.42, counterH + 0.013, 0.02]);
  addPart(pos, createLathedBeveledCylinder(0.022, 0.30, 0.003, 20), mats.darkAnodizedMetal, 'MC_POS_StandPost', [-0.42, counterH + 0.012, 0.02]);
  addPart(pos, createHollowLathedCylinder(0.0255, 0.0225, 0.012, 0.0015, 20), mats.mcEmberOrange, 'MC_POS_PostAccentRing', [-0.42, counterH + 0.155, 0.02]);
  addPart(pos, createChamferedBoxGeometry(0.10, 0.048, 0.11, 0.004, 1), mats.darkAnodizedMetal, 'MC_POS_VesaCrossbar', [-0.42, counterH + 0.29, 0.02]);
  // Associate screen (rear facing -Z) & customer facing screen (+Z) with beveled hollow outer display bezels & status LEDs
  addPart(pos, createChamferedBoxGeometry(0.42, 0.26, 0.026, 0.006, 3), mats.polymerBlack, 'MC_POS_AssociateChassis', [-0.42, counterH + 0.30, -0.02], [-0.14, Math.PI, 0]);
  addPart(pos, createHollowBeveledFrameGeometry(0.422, 0.262, 0.010, 0.014, 0.0025, 0.006), mats.darkAnodizedMetal, 'MC_POS_AssociateBezel', [-0.42, counterH + 0.302, -0.033], [-0.14, Math.PI, 0]);
  addPart(pos, createBeveledDecalCardGeometry(0.39, 0.23, 0.002, 0.001), options.switchesActive ? mats.mcPosScreenMat : mats.polymerBlack, 'MC_POS_AssociateScreen', [-0.42, counterH + 0.302, -0.035], [-0.14, Math.PI, 0]);
  addPart(pos, createChamferedBoxGeometry(0.32, 0.20, 0.024, 0.006, 3), mats.polymerBlack, 'MC_POS_CustomerChassis', [-0.42, counterH + 0.28, 0.06], [-0.14, 0, 0]);
  addPart(pos, createHollowBeveledFrameGeometry(0.322, 0.202, 0.010, 0.012, 0.0025, 0.005), mats.darkAnodizedMetal, 'MC_POS_CustomerBezel', [-0.42, counterH + 0.282, 0.072], [-0.14, 0, 0]);
  addPart(pos, createBeveledDecalCardGeometry(0.295, 0.176, 0.002, 0.001), options.switchesActive ? mats.mcPosScreenMat : mats.polymerBlack, 'MC_POS_CustomerScreen', [-0.42, counterH + 0.282, 0.074], [-0.14, 0, 0]);
  addPart(pos, createLathedBeveledCylinder(0.0032, 0.004, 0.0008, 12), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'MC_POS_CustomerPowerLED', [-0.282, counterH + 0.193, 0.088], [Math.PI * 0.5 - 0.14, 0, 0], false, false);

  // Sculpted keyboard & mouse behind monitor for associate (grounded at y=0 in local geometry)
  addPart(pos, createSculptedKeyboardGeometry(0.36, 0.018, 0.13), mats.polymerBlack, 'MC_POS_Keyboard', [-0.42, counterH, -0.20]);
  addPart(pos, createErgonomicMouseGeometry(0.056, 0.030, 0.095), mats.polymerBlack, 'MC_POS_Mouse', [-0.18, counterH, -0.20]);

  // Thermal Receipt Printer + chrome tear bar + printed thermal paper curl + green status LED + routed cable grommet
  addPart(pos, createSculptedPrinterBodyGeometry(0.125, 0.095, 0.14), mats.polymerBlack, 'MC_POS_ReceiptPrinter', [-0.24, counterH, 0.06]);
  addPart(pos, createChamferedBoxGeometry(0.082, 0.004, 0.008, 0.0005, 1), mats.chromeHardware, 'MC_POS_PrinterTearBar', [-0.24, counterH + 0.082, 0.092]);
  addPart(pos, createBeveledDecalCardGeometry(0.074, 0.058, 0.0025, 0.0005), mats.mcManifestSheetMat, 'MC_POS_ReceiptStrip', [-0.24, counterH + 0.094, 0.098], [0.58, 0, 0]);
  addPart(pos, createLathedBeveledCylinder(0.003, 0.003, 0.0006, 10), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'MC_POS_PrinterLED', [-0.195, counterH + 0.074, 0.126], [Math.PI * 0.5, 0, 0], false, false);
  addPart(pos, createLathedBeveledCylinder(0.026, 0.006, 0.002, 16), mats.chromeHardware, 'MC_POS_CableGrommet', [-0.42, counterH, -0.07]);
  addPart(
    pos,
    createCurvedWireGeometry([[-0.42, counterH + 0.06, 0.01], [-0.43, counterH + 0.02, -0.04], [-0.42, counterH + 0.003, -0.07]], 0.0045, 14),
    mats.wireBlack,
    'MC_POS_MainHarness',
  );
  addPart(
    pos,
    createCurvedWireGeometry([[-0.24, counterH + 0.02, 0.02], [-0.32, counterH + 0.012, -0.03], [-0.42, counterH + 0.003, -0.07]], 0.0035, 12),
    mats.wireBlack,
    'MC_POS_PrinterHarness',
  );

  // Customer EMV / NFC Tap Card Reader on swivel pedestal w/ base flange & tactile numeric keypad pips
  addPart(pos, createLathedBeveledCylinder(0.038, 0.008, 0.002, 20), mats.gunRackCharcoalSteel, 'MC_EMV_BaseFlange', [-0.62, counterH, 0.14]);
  addPart(pos, createLathedBeveledCylinder(0.024, 0.078, 0.002, 18), mats.darkAnodizedMetal, 'MC_EMV_Pedestal', [-0.62, counterH + 0.004, 0.14]);
  const emvHead = new THREE.Group();
  emvHead.name = 'MC_EMV_Head';
  emvHead.position.set(-0.62, counterH + 0.084, 0.14);
  emvHead.rotation.set(0.38, 0.22, 0);
  addPart(emvHead, createAngledWedgeHousingGeometry(0.078, 0.042, 0.135, 0.024, 0.004), mats.polymerBlack, 'MC_EMV_Terminal', [0, 0, 0]);
  addPart(emvHead, createBeveledDecalCardGeometry(0.058, 0.046, 0.002, 0.0004), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_EMV_Screen', [0, 0.022, -0.024], [-Math.PI * 0.5, 0, 0], false, false);
  addPart(emvHead, createChamferedBoxGeometry(0.054, 0.004, 0.044, 0.001, 1), mats.gunRackCharcoalSteel, 'MC_EMV_Keypad', [0, 0.015, 0.028], [0.32, 0, 0]);
  for (let kr = 0; kr < 3; kr++) {
    for (let kc = 0; kc < 3; kc++) {
      addPart(emvHead, createChamferedBoxGeometry(0.010, 0.003, 0.006, 0.0005, 1), mats.brushedAluminum, `MC_EMV_Key_${kr}_${kc}`, [-0.015 + kc * 0.015, 0.0195 - kr * 0.0028, 0.013 + kr * 0.009], [0.32, 0, 0]);
    }
  }
  addPart(emvHead, createChamferedBoxGeometry(0.012, 0.004, 0.008, 0.001, 1), mats.mcEmberOrange, 'MC_EMV_CancelKey', [-0.016, 0.012, 0.044], [0.32, 0, 0]);
  addPart(emvHead, createChamferedBoxGeometry(0.012, 0.004, 0.008, 0.001, 1), options.switchesActive ? mats.ledGreenActive : mats.darkAnodizedMetal, 'MC_EMV_EnterKey', [0.016, 0.012, 0.044], [0.32, 0, 0], false, false);
  pos.add(emvHead);

  // Printed BYO parts-list build order clipboard + ember pen resting on front-left customer zone
  const buildBoard = new THREE.Group();
  buildBoard.name = 'MC_BYO_BuildClipboard';
  buildBoard.position.set(-0.40, counterH + 0.004, 0.24);
  buildBoard.rotation.y = 0.18;
  addPart(buildBoard, createChamferedBoxGeometry(0.145, 0.007, 0.195, 0.002, 2), mats.mcNavySteel, 'MC_BYO_ClipBoardBase', [0, 0, 0]);
  addPart(buildBoard, createBeveledDecalCardGeometry(0.125, 0.165, 0.0015, 0.0004), mats.mcManifestSheetMat, 'MC_BYO_ClipBoardSheet', [0, 0.0042, 0.006], [-Math.PI * 0.5, 0, 0]);
  addPart(buildBoard, createChamferedBoxGeometry(0.058, 0.008, 0.018, 0.0015, 1), mats.chromeHardware, 'MC_BYO_ClipBoardClamp', [0, 0.0065, -0.078]);
  const clipPen = createLathedBeveledCylinder(0.0036, 0.115, 0.001, 10);
  clipPen.rotateX(Math.PI * 0.5);
  addPart(buildBoard, clipPen, mats.mcEmberOrange, 'MC_BYO_ClipBoardPen', [0.058, 0.0072, -0.050], [0, -0.06, 0]);
  pos.add(buildBoard);

  // Angled left bundle promo placard flanking the EMV tap reader
  const leftPromo = new THREE.Group();
  leftPromo.name = 'MC_BYO_LeftPromoGroup';
  leftPromo.position.set(-0.74, counterH, -0.06);
  leftPromo.rotation.y = 0.36;
  const promoSlope = Math.atan2(0.054 - 0.008, 0.048);
  addPart(leftPromo, createAngledWedgeHousingGeometry(0.132, 0.048, 0.054, 0.008, 0.002), mats.mcNavySteel, 'MC_BYO_LeftPromoBase', [0, 0.024, 0]);
  addPart(leftPromo, createBeveledDecalCardGeometry(0.116, 0.036, 0.0015, 0.0003), mats.mcBundlePromoMat, 'MC_BYO_LeftPromoArt', [0, 0.024 + Math.sin(promoSlope) * 0.0035, 0.004 + Math.cos(promoSlope) * 0.0035], [-promoSlope, 0, 0]);
  pos.add(leftPromo);

  // Ember Orange Spider-Wrap Security Detacher Dock + dark magnet well + coiled black tether wire
  addPart(pos, createLathedBeveledCylinder(0.056, 0.008, 0.002, 24), mats.darkAnodizedMetal, 'MC_Spider_BaseFlange', [0.05, counterH, 0.16]);
  addPart(pos, createLathedBeveledCylinder(0.050, 0.030, 0.004, 24), mats.mcEmberOrange, 'MC_Spider_DetacherPad', [0.05, counterH + 0.004, 0.16]);
  addPart(pos, createHollowLathedCylinder(0.038, 0.024, 0.010, 0.002, 24), mats.chromeHardware, 'MC_Spider_MagnetRing', [0.05, counterH + 0.032, 0.16]);
  addPart(pos, createLathedBeveledCylinder(0.023, 0.005, 0.001, 20), mats.polymerBlack, 'MC_Spider_MagnetWell', [0.05, counterH + 0.033, 0.16]);
  addPart(pos, createLathedBeveledCylinder(0.005, 0.006, 0.001, 12), options.switchesActive ? mats.ledGreenActive : mats.ledRedActive, 'MC_Spider_StatusLED', [0.084, counterH + 0.031, 0.182], [0, 0, 0], false, false);
  addPart(
    pos,
    createCurvedWireGeometry([[0.05, counterH + 0.018, 0.115], [0.01, counterH + 0.012, 0.03], [-0.04, counterH + 0.006, -0.04]], 0.004, 14),
    mats.wireBlack,
    'MC_Spider_TetherCable',
  );

  // Sculpted pistol-grip wireless barcode scanner cradle, rubberized grip, flared hood & laser scan bezel
  addPart(pos, createAngledWedgeHousingGeometry(0.074, 0.056, 0.112, 0.022, 0.004), mats.polymerBlack, 'MC_Scanner_Cradle', [-0.09, counterH + 0.028, 0.14]);
  addPart(pos, createLathedBeveledCylinder(0.017, 0.108, 0.003, 18), mats.mcCobaltEnamel, 'MC_Scanner_Handle', [-0.09, counterH + 0.036, 0.132], [0.34, 0, 0]);
  addPart(pos, createHollowLathedCylinder(0.0195, 0.0155, 0.028, 0.002, 18), mats.polymerBlack, 'MC_Scanner_GripCollar', [-0.09, counterH + 0.074, 0.145], [0.34, 0, 0]);
  addPart(pos, createTrapezoidHoodGeometry(0.054, 0.044, 0.088, 0.80, 0.006), mats.polymerBlack, 'MC_Scanner_Head', [-0.09, counterH + 0.138, 0.162], [0.18, 0, 0]);
  addPart(pos, createHollowBeveledFrameGeometry(0.046, 0.030, 0.008, 0.005, 0.001, 0.003), mats.mcCobaltEnamel, 'MC_Scanner_LensFrame', [-0.09, counterH + 0.132, 0.205], [0.18, 0, 0]);
  addPart(pos, createChamferedBoxGeometry(0.034, 0.018, 0.004, 0.001, 1), options.switchesActive ? mats.ledRedActive : mats.darkAnodizedMetal, 'MC_Scanner_ScanLens', [-0.09, counterH + 0.132, 0.206], [0.18, 0, 0], false, false);

  const byoPlacard = new THREE.Group();
  byoPlacard.name = 'MC_BYO_PlacardGroup';
  byoPlacard.position.set(0.78, counterH, 0.18);
  byoPlacard.rotation.y = -0.30;
  const byoSlope = Math.atan2(0.056 - 0.008, 0.052);
  addPart(byoPlacard, createAngledWedgeHousingGeometry(0.115, 0.052, 0.056, 0.008, 0.002), mats.mcCobaltEnamel, 'MC_BYO_PlacardBase', [0, 0.026, 0]);
  addPart(byoPlacard, createChamferedBoxGeometry(0.102, 0.044, 0.003, 0.001, 1), mats.mcNavySteel, 'MC_BYO_PlacardBezel', [0, 0.026 + Math.sin(byoSlope) * 0.0018, 0.004 + Math.cos(byoSlope) * 0.0018], [-byoSlope, 0, 0]);
  addPart(byoPlacard, createBeveledDecalCardGeometry(0.094, 0.036, 0.0015, 0.0003), mats.mcByoPickupPlacardMat, 'MC_BYO_PlacardTag', [0, 0.026 + Math.sin(byoSlope) * 0.0038, 0.004 + Math.cos(byoSlope) * 0.0038], [-byoSlope, 0, 0]);
  pos.add(byoPlacard);
  root.add(pos);

  // 4. Staged Flagship CPU Box, DDR5 RAM Boxes, Framed ESD Stick Tray & Thermal Paste on ESD Mat (`Lootable_Counter_RAM_Staging`)
  const staged = new THREE.Group();
  staged.name = 'Lootable_Counter_RAM_Staging';
  if (options.showReferenceContext) {
    addCpuRetailBox(staged, mats, 'Lootable_Counter_CPUBox', [0.085, matTop, -0.075], 0.28, 'ryzen');
    for (let i = 0; i < 3; i++) {
      const box = buildDdr5RetailBoxProp(mats, `Lootable_Counter_RAMBox_${i + 1}`, i === 1 ? 'ddr5_6400' : 'ddr5_8000', options.switchesActive, true);
      box.position.set(0.27 + i * 0.168, matTop, -0.04);
      box.rotation.y = (i - 1) * 0.10;
      staged.add(box);
    }
    // Cobalt-rimmed 4-stick ESD pickup carrier tray w/ milled polymer slot dividers & corner hex bolts
    const tX = 0.41;
    const tZ = 0.155;
    addPart(staged, createChamferedBoxGeometry(0.214, 0.018, 0.148, 0.003, 2), mats.mcEsdFoam, 'MC_Counter_ESDTray', [tX, matTop + 0.009, tZ]);
    addPart(staged, createHollowBeveledFrameGeometry(0.222, 0.156, 0.012, 0.008, 0.0015, 0.003), mats.mcCobaltEnamel, 'MC_Counter_ESDTray_Rim', [tX, matTop + 0.015, tZ], [Math.PI * 0.5, 0, 0]);
    for (const bx of [-0.098, 0.098]) {
      for (const bz of [-0.066, 0.066]) {
        const bolt = buildHexBolt(mats, `MC_Counter_TrayBolt_${bx > 0 ? 'R' : 'L'}_${bz > 0 ? 'F' : 'B'}`, 0.0028, 0.0024);
        bolt.position.set(tX + bx, matTop + 0.021, tZ + bz);
        staged.add(bolt);
      }
    }
    for (let r = 0; r < 3; r++) {
      addPart(staged, createChamferedBoxGeometry(0.184, 0.004, 0.005, 0.0008, 1), mats.polymerBlack, `MC_Counter_TrayRidge_${r + 1}`, [tX, matTop + 0.019, tZ - 0.030 + r * 0.030]);
    }
    const vars: RamStickVariant[] = ['cyan', 'magenta', 'amber', 'cobalt'];
    for (let s = 0; s < 4; s++) {
      const stick = buildDdr5RamStickProp(mats, `Lootable_Counter_RAMStick_${s + 1}`, vars[s], options.switchesActive);
      stick.position.set(tX, matTop + 0.018, tZ - 0.045 + s * 0.030);
      staged.add(stick);
    }
    // Thermal compound applicator syringe resting flat beside pickup tray
    const paste = new THREE.Group();
    paste.name = 'MC_Counter_ThermalPaste';
    paste.position.set(0.60, matTop + 0.006, 0.155);
    paste.rotation.y = -0.34;
    const barrel = createLathedBeveledCylinder(0.0062, 0.072, 0.0012, 14);
    barrel.rotateZ(Math.PI * 0.5);
    addPart(paste, barrel, mats.silverAnodizedAluminum, 'MC_Paste_Barrel', [0.015, 0, 0]);
    const cap = createLathedBeveledCylinder(0.0046, 0.020, 0.001, 12);
    cap.rotateZ(Math.PI * 0.5);
    addPart(paste, cap, mats.mcEmberOrange, 'MC_Paste_NozzleCap', [-0.055, 0, 0]);
    const plunger = createLathedBeveledCylinder(0.0036, 0.028, 0.0008, 12);
    plunger.rotateZ(Math.PI * 0.5);
    addPart(paste, plunger, mats.mcCobaltEnamel, 'MC_Paste_Plunger', [0.040, 0, 0]);
    staged.add(paste);
  }
  root.add(staged);

  explodableParts.push(
    { object: pos, restPos: pos.position.clone(), explodeOffset: new THREE.Vector3(-0.08, 0.14, 0) },
    { object: staged, restPos: staged.position.clone(), explodeOffset: new THREE.Vector3(0.08, 0.16, 0.06) },
  );

  return finalizeBuiltDetroitAsset('kit13_147_microcenter_byo_desk', root, hingedParts, explodableParts, hingedSet);
}

/**
 * #148 — Rolling PC Hardware Stocking Cage Cart (1.12 x 1.48 x 0.64m)
 */
function buildMicrocenterRollingRestockCage(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): BuiltDetroitAsset {
  const root = new THREE.Group();
  root.name = 'Kit13_148_Microcenter_RestockCage';

  const W = 1.06;
  const D = 0.60;
  const deckY = 0.12;
  const H = 1.46;

  // 1. Heavy-Duty Swivel Casters + Front Foot-Brake Pedals (`MC_Cart_Casters_Assembly`)
  const casters = new THREE.Group();
  casters.name = 'MC_Cart_Casters_Assembly';
  const cPts: Array<[number, number]> = [
    [-W * 0.5 + 0.07, -D * 0.5 + 0.07],
    [W * 0.5 - 0.07, -D * 0.5 + 0.07],
    [-W * 0.5 + 0.07, D * 0.5 - 0.07],
    [W * 0.5 - 0.07, D * 0.5 - 0.07],
  ];
  cPts.forEach(([cx, cz], i) => {
    addCasterWheel(casters, mats, `MC_Cart_Wheel_Pivot_${i + 1}`, cx, cz);
    addPart(casters, createChamferedBoxGeometry(0.078, 0.008, 0.078, 0.0015, 1), mats.gunRackCharcoalSteel, `MC_Cart_CasterPlate_${i + 1}`, [cx, deckY - 0.021, cz]);
    if (cz > 0) {
      addPart(casters, createChamferedBoxGeometry(0.024, 0.008, 0.032, 0.0015, 1), mats.mcEmberOrange, `MC_Cart_BrakePedal_${cx > 0 ? 'R' : 'L'}`, [cx, 0.056, cz + 0.036], [0.28, 0, 0]);
    }
  });
  root.add(casters);

  // 2. Heavy Cobalt Tubular Steel Security Cage Frame (`MC_CageCart_Chassis`)
  const chassis = new THREE.Group();
  chassis.name = 'MC_CageCart_Chassis';
  addPart(chassis, createChamferedBoxGeometry(W, 0.036, D, 0.005, 2), mats.mcCobaltEnamel, 'MC_Cart_BottomDeck', [0, deckY, 0]);
  // Perimeter brushed-aluminum scuff band & ember accent edge on bottom deck
  addPart(chassis, createChamferedBoxGeometry(W - 0.06, 0.014, 0.006, 0.001, 1), mats.brushedAluminum, 'MC_Cart_DeckEdgeF', [0, deckY - 0.004, D * 0.5 + 0.002]);
  addPart(chassis, createChamferedBoxGeometry(W - 0.06, 0.007, 0.006, 0.001, 1), mats.mcEmberOrange, 'MC_Cart_DeckStripeF', [0, deckY + 0.008, D * 0.5 + 0.002]);
  addPart(chassis, createChamferedBoxGeometry(0.006, 0.014, D - 0.06, 0.001, 1), mats.brushedAluminum, 'MC_Cart_DeckEdgeR', [W * 0.5 + 0.002, deckY - 0.004, 0]);
  addPart(chassis, createChamferedBoxGeometry(0.006, 0.007, D - 0.06, 0.001, 1), mats.mcEmberOrange, 'MC_Cart_DeckStripeR', [W * 0.5 + 0.002, deckY + 0.008, 0]);
  // 4 rubberized corner dock-bumper guards bolted around bottom deck
  for (const bx of [-W * 0.5 + 0.008, W * 0.5 - 0.008]) {
    for (const bz of [-D * 0.5 + 0.008, D * 0.5 - 0.008]) {
      addPart(chassis, createChamferedBoxGeometry(0.046, 0.040, 0.046, 0.006, 2), mats.rubberGasket, `MC_Cart_Bumper_${bx > 0 ? 'R' : 'L'}_${bz > 0 ? 'F' : 'B'}`, [bx, deckY, bz]);
    }
  }
  for (const sy of [0.54, 0.96, H - 0.02]) {
    addPart(chassis, createChamferedBoxGeometry(W - 0.02, 0.028, D - 0.02, 0.004, 2), mats.mcNavySteel, `MC_Cart_Shelf_${Math.round(sy * 100)}`, [0, sy, 0]);
    if (sy < H - 0.1) {
      addPart(chassis, createChamferedBoxGeometry(W - 0.04, 0.022, 0.010, 0.001, 1), mats.industrialSteelGray, `MC_Cart_ShelfLip_${Math.round(sy * 100)}`, [0, sy + 0.020, -D * 0.5 + 0.022]);
      addPart(chassis, createChamferedBoxGeometry(W - 0.06, 0.024, 0.008, 0.0015, 1), mats.brushedAluminum, `MC_Cart_ShelfEdgeF_${Math.round(sy * 100)}`, [0, sy, D * 0.5 - 0.010]);
      addPart(chassis, createBeveledDecalCardGeometry(W - 0.12, 0.018, 0.0015, 0.0004), mats.mcPriceStripMat, `MC_Cart_ShelfBinLabel_${Math.round(sy * 100)}`, [0, sy, D * 0.5 - 0.005]);
    } else {
      // Roof deck aluminum & ember edge crown collar + low-profile raised perimeter retaining gallery rail + aisle safety beacon
      addPart(chassis, createHollowBeveledFrameGeometry(W + 0.008, D + 0.008, 0.028, 0.012, 0.002, 0.004), mats.brushedAluminum, 'MC_Cart_RoofRimTrim', [0, sy, 0], [Math.PI * 0.5, 0, 0]);
      addPart(chassis, createHollowBeveledFrameGeometry(W + 0.012, D + 0.012, 0.008, 0.006, 0.001, 0.002), mats.mcEmberOrange, 'MC_Cart_RoofEmberBand', [0, sy - 0.010, 0], [Math.PI * 0.5, 0, 0]);
      addPart(chassis, createHollowBeveledFrameGeometry(W - 0.06, D - 0.06, 0.010, 0.010, 0.002, 0.003), mats.brushedAluminum, 'MC_Cart_RoofGalleryRail', [0, H + 0.026, 0], [Math.PI * 0.5, 0, 0]);
      for (const gx of [-W * 0.5 + 0.035, 0, W * 0.5 - 0.035]) {
        for (const gz of [-D * 0.5 + 0.035, D * 0.5 - 0.035]) {
          addPart(chassis, createLathedBeveledCylinder(0.006, 0.034, 0.001, 12), mats.chromeHardware, `MC_Cart_GalleryPost_${Math.round(gx * 100)}_${Math.round(gz * 100)}`, [gx, H - 0.008, gz]);
        }
      }
      addPart(chassis, createLathedBeveledCylinder(0.024, 0.012, 0.002, 16), mats.darkAnodizedMetal, 'MC_Cart_BeaconBase', [W * 0.5 - 0.095, H - 0.006, D * 0.5 - 0.095]);
      addPart(chassis, createLathedBeveledCylinder(0.018, 0.030, 0.005, 16), options.switchesActive ? mats.mcCobaltGlow : mats.mcRgbAmberGlow, 'MC_Cart_BeaconDome', [W * 0.5 - 0.095, H + 0.005, D * 0.5 - 0.095], [0, 0, 0], false, false);
    }
  }
  // 4 Vertical corner posts w/ top hex fasteners
  for (const px of [-W * 0.5 + 0.024, W * 0.5 - 0.024]) {
    for (const pz of [-D * 0.5 + 0.024, D * 0.5 - 0.024]) {
      addPart(chassis, createChamferedBoxGeometry(0.036, H - deckY, 0.036, 0.004, 2), mats.mcCobaltEnamel, `MC_Cart_Post_${Math.round(px * 100)}_${Math.round(pz * 100)}`, [px, deckY + (H - deckY) * 0.5, pz]);
    }
  }
  // Back & side steel welded cage grid bars + horizontal tie-rails
  for (let b = -4; b <= 4; b++) {
    addPart(chassis, createChamferedBoxGeometry(0.010, H - deckY - 0.04, 0.010, 0.001, 1), mats.industrialSteelGray, `MC_Cart_BackBar_${b + 5}`, [b * 0.11, deckY + (H - deckY) * 0.5, -D * 0.5 + 0.022]);
  }
  for (const sx of [-W * 0.5 + 0.022, W * 0.5 - 0.022]) {
    for (const sz of [-0.16, 0, 0.16]) {
      addPart(chassis, createChamferedBoxGeometry(0.010, H - deckY - 0.04, 0.010, 0.001, 1), mats.industrialSteelGray, `MC_Cart_SideBar_${sx > 0 ? 'R' : 'L'}_${Math.round(sz * 100)}`, [sx, deckY + (H - deckY) * 0.5, sz]);
    }
  }
  for (const wy of [0.36, 0.74, 1.18]) {
    addPart(chassis, createChamferedBoxGeometry(W - 0.05, 0.009, 0.009, 0.001, 1), mats.industrialSteelGray, `MC_Cart_BackCross_${Math.round(wy * 100)}`, [0, wy, -D * 0.5 + 0.022]);
    for (const sx of [-W * 0.5 + 0.022, W * 0.5 - 0.022]) {
      addPart(chassis, createChamferedBoxGeometry(0.009, 0.009, D - 0.05, 0.001, 1), mats.industrialSteelGray, `MC_Cart_SideCross_${sx > 0 ? 'R' : 'L'}_${Math.round(wy * 100)}`, [sx, wy, 0]);
    }
  }
  // Angled corner reinforcement gussets joining vertical posts cleanly to bottom deck & roof deck
  for (const px of [-W * 0.5 + 0.042, W * 0.5 - 0.042]) {
    for (const pz of [-D * 0.5 + 0.026, D * 0.5 - 0.026]) {
      addPart(chassis, createAngledWedgeHousingGeometry(0.034, 0.042, 0.042, 0.008, 0.002), mats.mcNavySteel, `MC_Cart_Gusset_${px > 0 ? 'R' : 'L'}_${pz > 0 ? 'F' : 'B'}`, [px, deckY + 0.036, pz], [0, px > 0 ? -Math.PI * 0.5 : Math.PI * 0.5, 0]);
    }
  }
  // Ergonomic push handle bar + molded dark rubber grip sleeves anchored cleanly into right corner posts
  addPart(chassis, createTubularHandleGeometry(0.54, 0.075, 0.012), mats.mcEmberOrange, 'MC_Cart_PushHandle', [W * 0.5 - 0.014, 1.04, 0], [0, Math.PI * 0.5, 0]);
  for (const gz of [-0.14, 0.14]) {
    const grip = createLathedBeveledCylinder(0.0145, 0.14, 0.0025, 16);
    grip.translate(0, -0.07, 0);
    grip.rotateX(Math.PI * 0.5);
    addPart(chassis, grip, mats.rubberGasket, `MC_Cart_HandleGrip_${gz > 0 ? 'F' : 'B'}`, [W * 0.5 + 0.061, 1.04, gz]);
  }
  for (const fz of [-0.27, 0.27]) {
    addPart(chassis, createChamferedBoxGeometry(0.012, 0.042, 0.042, 0.003, 2), mats.chromeHardware, `MC_Cart_HandleFlange_${fz > 0 ? 'F' : 'B'}`, [W * 0.5 - 0.004, 1.04, fz]);
  }
  // Holstered rugged handheld RF inventory barcode scanner mounted on right front upright below push handle
  const rfGroup = new THREE.Group();
  rfGroup.name = 'MC_Cart_RFHolsterGroup';
  rfGroup.position.set(W * 0.5 + 0.004, 1.19, D * 0.5 - 0.045);
  rfGroup.rotation.x = -0.14;
  addPart(rfGroup, createChamferedBoxGeometry(0.042, 0.112, 0.056, 0.004, 2), mats.darkAnodizedMetal, 'MC_Cart_RFHolster', [0.014, 0, 0]);
  addPart(rfGroup, createChamferedBoxGeometry(0.032, 0.135, 0.044, 0.004, 2), mats.mcEmberOrange, 'MC_Cart_RFUnitBody', [0.016, 0.032, 0]);
  addPart(rfGroup, createBeveledDecalCardGeometry(0.036, 0.048, 0.0015, 0.0003), options.switchesActive ? mats.mcCobaltGlow : mats.polymerBlack, 'MC_Cart_RFScreen', [0.033, 0.054, 0], [0, Math.PI * 0.5, 0], false, false);
  chassis.add(rfGroup);
  root.add(chassis);

  // 3. Twin Swinging Cage Doors (`MC_Cage_DoorL_Hinge` & `MC_Cage_DoorR_Hinge`)
  const dW = (W - 0.08) * 0.5;
  const dH = H - deckY - 0.05;
  const buildCageDoor = (side: 'L' | 'R') => {
    const sign = side === 'L' ? -1 : 1;
    const door = new THREE.Group();
    door.name = `MC_Cage_Door${side}_Hinge`;
    door.position.set(sign * (W * 0.5 - 0.024), deckY + dH * 0.5 + 0.02, D * 0.5 - 0.022);
    const cx = -sign * (dW * 0.5);
    addPart(door, createHollowBeveledFrameGeometry(dW, dH, 0.020, 0.024, 0.0025, 0.005), mats.mcCobaltEnamel, `MC_CageDoor_Frame_${side}`, [cx, 0, 0]);
    for (let i = 1; i <= 3; i++) {
      const bx = -sign * (dW * (i / 4));
      addPart(door, createChamferedBoxGeometry(0.008, dH - 0.04, 0.008, 0.0015, 1), mats.industrialSteelGray, `MC_CageDoor_Bar_${side}_${i}`, [bx, 0, 0]);
    }
    for (const cy of [-0.36, 0.04, 0.42]) {
      addPart(door, createChamferedBoxGeometry(dW - 0.04, 0.008, 0.008, 0.0015, 1), mats.industrialSteelGray, `MC_CageDoor_Cross_${side}_${Math.round(cy * 100)}`, [cx, cy, 0]);
    }
    for (const hy of [-dH * 0.36, 0, dH * 0.36]) {
      const hTag = hy > 0.1 ? 'T' : hy < -0.1 ? 'B' : 'M';
      addPart(door, createLathedBeveledCylinder(0.008, 0.028, 0.0015, 14), mats.chromeHardware, `MC_CageDoor_Hinge_${side}_${hTag}`, [0, hy - 0.014, 0.008]);
    }
    // Steel hasp staple plate on inner door stile + top/bottom vertical chrome slide-bolt latches
    addPart(door, createChamferedBoxGeometry(0.024, 0.044, 0.014, 0.0025, 2), mats.chromeHardware, `MC_CageDoor_Hasp_${side}`, [-sign * (dW - 0.012), -0.02, 0.012]);
    for (const ly of [-dH * 0.44, dH * 0.44]) {
      addPart(door, createChamferedBoxGeometry(0.012, 0.054, 0.012, 0.002, 1), mats.chromeHardware, `MC_CageDoor_SlideBolt_${side}_${ly > 0 ? 'T' : 'B'}`, [-sign * (dW - 0.012), ly, 0.011]);
    }
    if (side === 'L') {
      // Framed security vault ID plaque balancing the manifest clipboard on the opposite door
      addPart(door, createChamferedBoxGeometry(0.146, 0.112, 0.008, 0.0025, 2), mats.mcNavySteel, 'MC_Cart_SecurityPlaqueBack', [cx, 0.255, 0.013]);
      addPart(door, createHollowBeveledFrameGeometry(0.140, 0.106, 0.006, 0.007, 0.0012, 0.0025), mats.brushedAluminum, 'MC_Cart_SecurityPlaqueRim', [cx, 0.255, 0.017]);
      addPart(door, createBeveledDecalCardGeometry(0.122, 0.088, 0.0016, 0.0004), mats.mcDockSecurityStickerMat, 'MC_Cart_SecurityPlaqueArt', [cx, 0.255, 0.0185]);
    } else {
      const padlock = buildPadlockAssembly(mats, 'MC_CageDoor_Padlock', 0.85);
      padlock.position.set(-dW + 0.022, -0.05, 0.018);
      door.add(padlock);
      // Laminated Dock 04 printed inventory manifest clipboard hooked to upper right cage frame w/ steel spring clip & pen
      addPart(door, createChamferedBoxGeometry(0.144, 0.186, 0.008, 0.003, 2), mats.mcNavySteel, 'MC_Cart_ManifestBoard', [cx, 0.24, 0.014]);
      addPart(door, createBeveledDecalCardGeometry(0.124, 0.158, 0.002, 0.0008), mats.mcManifestSheetMat, 'MC_Cart_ManifestTag', [cx, 0.236, 0.0195]);
      addPart(door, createCurvedSpringClipGeometry(0.068, 0.024), mats.chromeHardware, 'MC_Cart_ManifestClip', [cx, 0.326, 0.0185]);
      const pen = createLathedBeveledCylinder(0.0036, 0.108, 0.001, 10);
      addPart(door, pen, mats.mcEmberOrange, 'MC_Cart_ManifestPen', [cx + 0.056, 0.21, 0.021], [0, 0, 0.04]);
    }
    const openRad = side === 'L' ? -1.85 : 1.85;
    door.rotation.y = options.doorOpen ? openRad : 0;
    root.add(door);
    hingedParts.push({ group: door, axis: 'y', closedRad: 0, openRad, closedPos: door.position.clone() });
    hingedSet.add(door);
  };
  buildCageDoor('L');
  buildCageDoor('R');

  // 4. Bulk Lootable Cargo (`Lootable_Cart_RAM_GPU_Stock`)
  const cargo = new THREE.Group();
  cargo.name = 'Lootable_Cart_RAM_GPU_Stock';
  if (options.showReferenceContext) {
    // Bottom deck (y = 0.138): 2 strapped 20x DDR5-8000 master cartons w/ cleanly separated stencil & right shipping-label bays + RTX GPU box
    for (let c = 0; c < 2; c++) {
      const cx = -0.28 + c * 0.36;
      addPart(cargo, createChamferedBoxGeometry(0.32, 0.24, 0.42, 0.004, 2), mats.cardboardCarton, `MC_Cart_MasterCarton_${c + 1}`, [cx, 0.258, 0]);
      addPart(cargo, createChamferedBoxGeometry(0.055, 0.006, 0.422, 0.001, 1), mats.tapeTan, `MC_Cart_CartonTape_${c + 1}`, [cx, 0.379, 0]);
      addPart(cargo, createHollowBeveledFrameGeometry(0.426, 0.246, 0.011, 0.004, 0.0008, 0.0015), mats.mcEmberOrange, `MC_Cart_CartonStrap_${c + 1}`, [cx + 0.045, 0.258, 0], [0, Math.PI * 0.5, 0]);
      addPart(cargo, createChamferedBoxGeometry(0.016, 0.018, 0.005, 0.001, 1), mats.chromeHardware, `MC_Cart_CartonBuckle_${c + 1}`, [cx + 0.045, 0.305, 0.213]);
      for (const gx of [-0.158, 0.158]) {
        for (const gz of [-0.208, 0.208]) {
          addPart(cargo, createChamferedBoxGeometry(0.014, 0.242, 0.014, 0.0015, 1), mats.tapeTan, `MC_Cart_CartonGuard_${c + 1}_${gx > 0 ? 'R' : 'L'}_${gz > 0 ? 'F' : 'B'}`, [cx + gx, 0.258, gz]);
        }
      }
      addPart(cargo, createBeveledDecalCardGeometry(0.172, 0.132, 0.0018, 0.0004), mats.mcCartonStampMat, `MC_Cart_CartonStamp_${c + 1}`, [cx - 0.056, 0.258, 0.212]);
      addPart(cargo, createBeveledDecalCardGeometry(0.072, 0.050, 0.0014, 0.0003), mats.mcPalletWaybillMat, `MC_Cart_CartonWaybill_${c + 1}`, [cx + 0.100, 0.292, 0.2125]);
      addPart(cargo, createBeveledDecalCardGeometry(0.048, 0.048, 0.0014, 0.0003), mats.mcDockSecurityStickerMat, `MC_Cart_CartonSec_${c + 1}`, [cx + 0.100, 0.228, 0.2125]);
    }
    addGpuRetailBox(cargo, mats, 'Lootable_Cart_GPUBox_Bot', [0.32, 0.138, 0], 0.12);

    // Mid shelf 1 (y = 0.554): Rows of DDR5-8000 / 128GB retail boxes & framed ESD tray of bare RAM sticks w/ milled dividers
    for (let r = 0; r < 4; r++) {
      const box = buildDdr5RetailBoxProp(mats, `Lootable_Cart_RAMBox_${r + 1}`, r % 2 === 0 ? 'ddr5_8000' : 'ddr5_128', options.switchesActive, true);
      box.position.set(-0.38 + r * 0.168, 0.554, 0.04);
      cargo.add(box);
    }
    addPart(cargo, createChamferedBoxGeometry(0.24, 0.020, 0.34, 0.003, 2), mats.mcEsdFoam, 'MC_Cart_ESDTray', [0.32, 0.564, 0]);
    addPart(cargo, createHollowBeveledFrameGeometry(0.244, 0.344, 0.010, 0.010, 0.001, 0.002), mats.mcCobaltEnamel, 'MC_Cart_ESDTray_Rim', [0.32, 0.573, 0], [Math.PI * 0.5, 0, 0]);
    for (let d = 0; d < 4; d++) {
      addPart(cargo, createChamferedBoxGeometry(0.20, 0.005, 0.006, 0.001, 1), mats.polymerBlack, `MC_Cart_ESDRidge_${d + 1}`, [0.32, 0.575, -0.075 + d * 0.05]);
    }
    const vars: RamStickVariant[] = ['cyan', 'magenta', 'amber', 'cobalt'];
    for (let s = 0; s < 5; s++) {
      const stick = buildDdr5RamStickProp(mats, `Lootable_Cart_Stick_${s + 1}`, vars[s % vars.length], options.switchesActive);
      stick.position.set(0.32, 0.574, -0.10 + s * 0.05);
      cargo.add(stick);
    }

    // Mid shelf 2 (y = 0.974): Motherboard box + GPU carton + DDR5-6400 packs + Core Ultra cutaway CPU box
    addMoboRetailBox(cargo, mats, 'Lootable_Cart_MoboBox_1', [-0.30, 0.974, -0.02], 0.06);
    addGpuRetailBox(cargo, mats, 'Lootable_Cart_GPUBox_Mid', [0.06, 0.974, 0.02], -0.06);
    for (let r = 0; r < 2; r++) {
      const box = buildDdr5RetailBoxProp(mats, `Lootable_Cart_TopRAM_${r + 1}`, 'ddr5_6400', options.switchesActive, true);
      box.position.set(0.36, 0.974, -0.10 + r * 0.11);
      cargo.add(box);
    }
    addCpuRetailBox(cargo, mats, 'Lootable_Cart_CoreCpuBox', [0.35, 0.974, 0.165], -0.16, 'core');
  }
  root.add(cargo);

  explodableParts.push(
    { object: chassis, restPos: chassis.position.clone(), explodeOffset: new THREE.Vector3(0, 0.06, 0) },
    { object: cargo, restPos: cargo.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0.18) },
  );

  return finalizeBuiltDetroitAsset('kit13_148_microcenter_rolling_restock_cage', root, hingedParts, explodableParts, hingedSet);
}

/**
 * #149 — Locked High-Value GPU & Memory Vault Tower (0.84 x 1.94 x 0.56m)
 */
function buildMicrocenterLockedGpuVitrine(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): BuiltDetroitAsset {
  const root = new THREE.Group();
  root.name = 'Kit13_149_Microcenter_GPU_Vitrine';

  const W = 0.84;
  const H = 1.94;
  const D = 0.54;
  const baseH = 0.44;
  const topH = 0.20;
  const glassH = H - baseH - topH;

  // 1. Tower Carcass (`MC_Vitrine_Steel_Tower`)
  const tower = new THREE.Group();
  tower.name = 'MC_Vitrine_Steel_Tower';
  addPart(tower, createChamferedBoxGeometry(W - 0.04, 0.07, D - 0.04, 0.004, 2), mats.polymerBlack, 'MC_Vitrine_KickBase', [0, 0.035, 0]);
  addPart(tower, createChamferedBoxGeometry(W - 0.05, 0.028, 0.006, 0.0015, 1), mats.brushedAluminum, 'MC_Vitrine_KickScuffRail', [0, 0.024, D * 0.5 - 0.018]);
  for (const bx of [-0.30, 0, 0.30]) {
    const bolt = buildHexBolt(mats, `MC_Vitrine_KickBolt_${Math.round(bx * 100)}`, 0.0045, 0.005);
    bolt.rotation.x = Math.PI * 0.5;
    bolt.position.set(bx, 0.024, D * 0.5 - 0.014);
    tower.add(bolt);
  }
  addPart(tower, createChamferedBoxGeometry(W, baseH - 0.07, D - 0.02, 0.005, 2), mats.mcCobaltEnamel, 'MC_Vitrine_OverstockBase', [0, 0.07 + (baseH - 0.07) * 0.5, 0]);
  // Recessed louvered cooling ventilation panels on both lower side walls
  for (const side of [-1, 1]) {
    const tag = side > 0 ? 'R' : 'L';
    const sx = side * (W * 0.5 + 0.001);
    addPart(tower, createHollowBeveledFrameGeometry(0.30, 0.18, 0.008, 0.012, 0.0015, 0.003), mats.mcNavySteel, `MC_Vitrine_SideVentFrame_${tag}`, [sx, 0.255, 0], [0, Math.PI * 0.5, 0]);
    for (let li = 0; li < 5; li++) {
      addPart(tower, createChamferedBoxGeometry(0.008, 0.010, 0.26, 0.001, 1), mats.darkAnodizedMetal, `MC_Vitrine_SideLouver_${tag}_${li + 1}`, [sx, 0.193 + li * 0.031, 0], [0, 0, side * 0.28]);
    }
  }
  addPart(tower, createChamferedBoxGeometry(W + 0.02, 0.024, D + 0.02, 0.003, 2), mats.mcNavySteel, 'MC_Vitrine_MidCollar', [0, baseH + 0.012, 0]);
  addPart(tower, createBeveledDecalCardGeometry(W - 0.08, 0.018, 0.002, 0.0005), mats.mcPriceStripMat, 'MC_Vitrine_DeckPriceRail', [0, baseH + 0.012, D * 0.5 + 0.0115]);

  for (const px of [-W * 0.5 + 0.026, W * 0.5 - 0.026]) {
    const side = px > 0 ? 1 : -1;
    const sTag = side > 0 ? 'R' : 'L';
    for (const pz of [-D * 0.5 + 0.026, D * 0.5 - 0.026]) {
      const zSign = pz > 0 ? 1 : -1;
      addPart(tower, createChamferedBoxGeometry(0.048, glassH, 0.048, 0.004, 2), mats.mcNavySteel, `MC_Vitrine_Post_${Math.round(px * 100)}_${Math.round(pz * 100)}`, [px, baseH + glassH * 0.5, pz]);
      addPart(tower, createChamferedBoxGeometry(0.016, H - topH - 0.07, 0.016, 0.003, 2), mats.brushedAluminum, `MC_Vitrine_CornerTrim_${sTag}_${zSign > 0 ? 'F' : 'B'}`, [side * (W * 0.5 - 0.003), 0.07 + (H - topH - 0.07) * 0.5, zSign * (D * 0.5 - 0.004)]);
    }
    addPart(tower, createBeveledGlassPanelGeometry(D - 0.10, glassH - 0.04, 0.010, 0.002), mats.temperedGlass, `MC_Vitrine_SideGlass_${sTag}`, [px, baseH + glassH * 0.5, 0], [0, Math.PI * 0.5, 0], false, false);
  }
  addPart(tower, createChamferedBoxGeometry(W - 0.10, glassH - 0.02, 0.016, 0.002, 1), mats.mcNavySteel, 'MC_Vitrine_BackPanel', [0, baseH + glassH * 0.5, -D * 0.5 + 0.028]);
  // Fluted architectural brushed-aluminum vertical showcase wall ribs & central recessed cobalt spine light
  for (let ri = 0; ri < 7; ri++) {
    const rx = -0.30 + ri * 0.10;
    addPart(tower, createChamferedBoxGeometry(0.012, glassH - 0.06, 0.008, 0.0015, 1), ri === 3 ? mats.darkAnodizedMetal : mats.brushedAluminum, `MC_Vitrine_BackRib_${ri + 1}`, [rx, baseH + glassH * 0.5, -D * 0.5 + 0.038]);
  }
  addPart(tower, createChamferedBoxGeometry(0.008, glassH - 0.10, 0.005, 0.001, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_Vitrine_BackSpineLED', [0, baseH + glassH * 0.5, -D * 0.5 + 0.042], [0, 0, 0], false, false);

  // Top illuminated canopy header + stepped beveled crown + recessed marquee bezel + corner bolts + side fins + spot downlights
  const capY = H - topH * 0.5;
  addPart(tower, createChamferedBoxGeometry(W + 0.02, topH, D + 0.02, 0.008, 3), mats.mcCobaltEnamel, 'MC_Vitrine_TopCanopy', [0, capY, 0]);
  addPart(tower, createChamferedBoxGeometry(W + 0.044, 0.020, D + 0.044, 0.009, 3), mats.mcNavySteel, 'MC_Vitrine_CrownCap', [0, H - 0.004, 0]);
  addPart(tower, createChamferedBoxGeometry(W + 0.024, 0.014, D + 0.024, 0.0025, 2), mats.mcEmberOrange, 'MC_Vitrine_HeaderAccent', [0, H - topH + 0.007, 0]);
  addPart(tower, createHollowBeveledFrameGeometry(W - 0.058, topH - 0.028, 0.010, 0.012, 0.002, 0.004), mats.brushedAluminum, 'MC_Vitrine_CanopyBezel', [0, capY + 0.004, D * 0.5 + 0.011]);
  addPart(tower, createBeveledDecalCardGeometry(W - 0.08, topH - 0.05, 0.003, 0.0015), options.switchesActive ? mats.mcVitrineHeaderMat : mats.mcNavySteel, 'MC_Vitrine_CanopySign', [0, capY + 0.004, D * 0.5 + 0.012]);
  for (const bx of [-W * 0.5 + 0.036, W * 0.5 - 0.036]) {
    for (const by of [capY - topH * 0.5 + 0.022, capY + topH * 0.5 - 0.016]) {
      const bolt = buildHexBolt(mats, `MC_Vitrine_CanopyBolt_${bx > 0 ? 'R' : 'L'}_${by > capY ? 'T' : 'B'}`, 0.0042, 0.0045);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(bx, by, D * 0.5 + 0.0155);
      tower.add(bolt);
    }
  }
  for (const side of [-1, 1]) {
    const finX = side * (W * 0.5 + 0.017);
    const finTag = side > 0 ? 'R' : 'L';
    addPart(tower, createChamferedBoxGeometry(0.016, topH - 0.032, 0.13, 0.003, 2), mats.mcNavySteel, `MC_Vitrine_SideFin_${finTag}`, [finX, capY + 0.004, 0.09]);
    addPart(tower, createChamferedBoxGeometry(0.010, topH - 0.050, 0.009, 0.0015, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_Vitrine_SideFinLED_${finTag}`, [finX + side * 0.004, capY + 0.004, 0.153], [0, 0, 0], false, false);
  }
  addPart(tower, createChamferedBoxGeometry(W - 0.14, 0.012, 0.028, 0.002, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_Vitrine_TopLED', [0, H - topH - 0.005, 0.02], [0, 0, 0], false, false);
  for (const sx of [-0.20, 0.20]) {
    addPart(tower, createHollowLathedCylinder(0.032, 0.023, 0.008, 0.0015, 20), mats.brushedAluminum, `MC_Vitrine_SpotRing_${sx > 0 ? 'R' : 'L'}`, [sx, H - topH - 0.004, -0.05]);
    addPart(tower, createLathedBeveledCylinder(0.022, 0.004, 0.001, 18), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_Vitrine_SpotLens_${sx > 0 ? 'R' : 'L'}`, [sx, H - topH - 0.007, -0.05], [0, 0, 0], false, false);
  }
  addPart(tower, createTrapezoidHoodGeometry(0.054, 0.014, 0.016, 0.80, 0.0015), mats.polymerBlack, 'MC_Vitrine_ReedSensor', [0.24, H - topH - 0.008, D * 0.5 - 0.032]);

  // 2 glass interior display shelves + aluminum front edge nosing rails + price strips + clear acrylic riser lips + chrome corner cleats + under-shelf LED strips
  for (const sy of [0.88, 1.32]) {
    const shelfTag = Math.round(sy * 100);
    addPart(tower, createBeveledGlassPanelGeometry(W - 0.10, D - 0.10, 0.012, 0.003), mats.temperedGlass, `MC_Vitrine_GlassShelf_${shelfTag}`, [0, sy, 0], [Math.PI * 0.5, 0, 0], false, false);
    addPart(tower, createChamferedBoxGeometry(W - 0.11, 0.017, 0.009, 0.002, 2), mats.brushedAluminum, `MC_Vitrine_ShelfEdgeTrim_${shelfTag}`, [0, sy, D * 0.5 - 0.052]);
    addPart(tower, createBeveledDecalCardGeometry(W - 0.15, 0.013, 0.0016, 0.0004), mats.mcPriceStripMat, `MC_Vitrine_ShelfPrice_${shelfTag}`, [0, sy, D * 0.5 - 0.047]);
    addPart(tower, createBeveledGlassPanelGeometry(W - 0.14, 0.020, 0.0045, 0.0014), mats.blisterPvc, `MC_Vitrine_ShelfLip_${shelfTag}`, [0, sy + 0.017, D * 0.5 - 0.055], [0, 0, 0], false, false);
    for (const cx of [-0.31, 0.31]) {
      addPart(tower, createChamferedBoxGeometry(0.011, 0.024, 0.013, 0.0015, 2), mats.chromeHardware, `MC_Vitrine_LipClip_${shelfTag}_${cx > 0 ? 'R' : 'L'}`, [cx, sy + 0.015, D * 0.5 - 0.055]);
    }
    addPart(tower, createChamferedBoxGeometry(W - 0.16, 0.008, 0.014, 0.001, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_Vitrine_ShelfLED_${shelfTag}`, [0, sy - 0.010, 0.14], [0, 0, 0], false, false);
    for (const bx of [-W * 0.5 + 0.046, W * 0.5 - 0.046]) {
      for (const bz of [-D * 0.5 + 0.046, D * 0.5 - 0.046]) {
        addPart(tower, createChamferedBoxGeometry(0.024, 0.016, 0.024, 0.002, 1), mats.chromeHardware, `MC_Vitrine_Cleat_${shelfTag}_${bx > 0 ? 'R' : 'L'}_${bz > 0 ? 'F' : 'B'}`, [bx, sy - 0.011, bz]);
      }
    }
  }
  // Twin vertical interior cobalt LED light bars along front corner posts
  for (const lx of [-W * 0.5 + 0.052, W * 0.5 - 0.052]) {
    addPart(tower, createChamferedBoxGeometry(0.008, glassH - 0.04, 0.008, 0.001, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_Vitrine_PostLED_${lx > 0 ? 'R' : 'L'}`, [lx, baseH + glassH * 0.5, D * 0.5 - 0.046], [0, 0, 0], false, false);
  }
  root.add(tower);

  // 2. Hinged Full-Height Tempered-Glass Front Door (`MC_Vitrine_GlassDoor_Hinge`)
  const glassDoor = new THREE.Group();
  glassDoor.name = 'MC_Vitrine_GlassDoor_Hinge';
  glassDoor.position.set(-W * 0.5 + 0.048, baseH + glassH * 0.5, D * 0.5 - 0.022);
  const gdW = W - 0.096;
  addPart(glassDoor, createHollowBeveledFrameGeometry(gdW, glassH - 0.03, 0.020, 0.026, 0.002, 0.003), mats.brushedAluminum, 'MC_Vitrine_DoorFrame', [gdW * 0.5, 0, 0]);
  addPart(glassDoor, createBeveledGlassPanelGeometry(gdW - 0.046, glassH - 0.076, 0.010, 0.002), mats.temperedGlass, 'MC_Vitrine_DoorGlass', [gdW * 0.5, 0, 0], [0, 0, 0], false, false);
  addPart(glassDoor, createChamferedBoxGeometry(0.052, 0.012, 0.014, 0.0015, 1), mats.chromeHardware, 'MC_Vitrine_DoorReedStrike', [gdW - 0.13, (glassH - 0.03) * 0.5 - 0.014, -0.010]);
  addPart(glassDoor, createTubularHandleGeometry(0.14, 0.030, 0.006), mats.chromeHardware, 'MC_Vitrine_DoorHandle', [gdW - 0.042, -0.02, 0.012], [0, 0, Math.PI * 0.5]);
  for (const hy of [-glassH * 0.42, 0, glassH * 0.42]) {
    addPart(glassDoor, createLathedBeveledCylinder(0.008, 0.026, 0.001, 12), mats.chromeHardware, `MC_Vitrine_GlassHinge_${Math.round(hy * 100)}`, [0, hy - 0.013, 0.006]);
  }
  const gLock = buildCamLockAssembly(mats, 'MC_Vitrine_GlassCamLock', 0.011, 0.020);
  gLock.position.set(gdW - 0.042, -0.20, 0.006);
  glassDoor.add(gLock);
  glassDoor.rotation.y = options.doorOpen ? -1.80 : 0;
  root.add(glassDoor);
  hingedParts.push({ group: glassDoor, axis: 'y', closedRad: 0, openRad: -1.80, closedPos: glassDoor.position.clone() });
  hingedSet.add(glassDoor);

  // 3. Hinged Lower Overstock Cabinet Door (`MC_Vitrine_BaseDoor_Hinge`) + brushed trim bezel, barrel hinges & security badge
  const baseDoor = new THREE.Group();
  baseDoor.name = 'MC_Vitrine_BaseDoor_Hinge';
  baseDoor.position.set(-W * 0.5 + 0.048, 0.245, D * 0.5 - 0.012);
  addPart(baseDoor, createChamferedBoxGeometry(gdW, 0.30, 0.022, 0.004, 2), mats.mcNavySteel, 'MC_Vitrine_BaseDoorPanel', [gdW * 0.5, 0, 0]);
  addPart(baseDoor, createHollowBeveledFrameGeometry(gdW + 0.004, 0.304, 0.008, 0.012, 0.0015, 0.003), mats.brushedAluminum, 'MC_Vitrine_BaseDoorTrim', [gdW * 0.5, 0, 0.009]);
  addPart(baseDoor, createBeveledDecalCardGeometry(0.11, 0.095, 0.0015, 0.0004), mats.mcDockSecurityStickerMat, 'MC_Vitrine_BaseVaultBadge', [0.11, 0.0, 0.0122]);
  for (const hy of [-0.10, 0.10]) {
    addPart(baseDoor, createLathedBeveledCylinder(0.007, 0.024, 0.001, 12), mats.chromeHardware, `MC_Vitrine_BaseHinge_${hy > 0 ? 'T' : 'B'}`, [0, hy - 0.012, 0.008]);
  }
  addPart(baseDoor, createTubularHandleGeometry(0.14, 0.020, 0.0055), mats.chromeHardware, 'MC_Vitrine_BasePull', [gdW - 0.052, 0.03, 0.012], [0, 0, Math.PI * 0.5]);
  const bLock = buildCamLockAssembly(mats, 'MC_Vitrine_BaseLock', 0.010, 0.018);
  bLock.position.set(gdW - 0.052, -0.08, 0.006);
  baseDoor.add(bLock);
  baseDoor.rotation.y = options.doorOpen ? -1.75 : 0;
  root.add(baseDoor);
  hingedParts.push({ group: baseDoor, axis: 'y', closedRad: 0, openRad: -1.75, closedPos: baseDoor.position.clone() });
  hingedSet.add(baseDoor);

  // 4. Stocked Hardware on Glass Tiers (`Lootable_Vitrine_Hardware_Tiers`)
  const stock = new THREE.Group();
  stock.name = 'Lootable_Vitrine_Hardware_Tiers';
  if (options.showReferenceContext) {
    // Bottom showcase deck (y = 0.452): Flagship triple-fan RTX GPU on backlit stepped acrylic riser + flush price placard + RTX retail box + promo badge
    addPart(stock, createChamferedBoxGeometry(0.28, 0.024, 0.14, 0.006, 3), mats.blisterPvc, 'MC_Vitrine_GpuRiser', [-0.14, 0.464, 0.02]);
    addPart(stock, createChamferedBoxGeometry(0.272, 0.008, 0.132, 0.003, 2), mats.brushedAluminum, 'MC_Vitrine_GpuRiserTrim', [-0.14, 0.478, 0.02]);
    addPart(stock, createChamferedBoxGeometry(0.24, 0.0055, 0.006, 0.001, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_Vitrine_GpuRiserLED', [-0.14, 0.457, 0.091], [0, 0, 0], false, false);
    addTripleFanGpuCard(stock, mats, 'Lootable_Vitrine_FlagshipGPU', [-0.14, 0.482, 0.02], [0, 0.14, 0], options.switchesActive);
    const gpuSpec = new THREE.Group();
    gpuSpec.name = 'MC_Vitrine_GpuSpecGroup';
    gpuSpec.position.set(-0.14, 0.452, 0.142);
    gpuSpec.rotation.y = 0.08;
    const vitSlope = Math.atan2(0.048 - 0.008, 0.042);
    addPart(gpuSpec, createAngledWedgeHousingGeometry(0.130, 0.042, 0.048, 0.008, 0.002), mats.mcCobaltEnamel, 'MC_Vitrine_SpecStand', [0, 0.021, 0]);
    addPart(gpuSpec, createChamferedBoxGeometry(0.116, 0.036, 0.003, 0.001, 1), mats.mcNavySteel, 'MC_Vitrine_SpecBezel', [0, 0.021 + Math.sin(vitSlope) * 0.0018, 0.004 + Math.cos(vitSlope) * 0.0018], [-vitSlope, 0, 0]);
    addPart(gpuSpec, createBeveledDecalCardGeometry(0.108, 0.028, 0.0015, 0.0003), mats.mcGpuPlacardMat, 'MC_Vitrine_GpuSpecCard', [0, 0.021 + Math.sin(vitSlope) * 0.0038, 0.004 + Math.cos(vitSlope) * 0.0038], [-vitSlope, 0, 0]);
    stock.add(gpuSpec);
    addGpuRetailBox(stock, mats, 'Lootable_Vitrine_GPUBox', [0.18, 0.452, -0.02], -0.20);
    const promoSpec = new THREE.Group();
    promoSpec.name = 'MC_Vitrine_BundlePromoGroup';
    promoSpec.position.set(0.18, 0.452, 0.142);
    promoSpec.rotation.y = -0.10;
    addPart(promoSpec, createAngledWedgeHousingGeometry(0.122, 0.040, 0.044, 0.008, 0.002), mats.mcNavySteel, 'MC_Vitrine_PromoStand', [0, 0.020, 0]);
    addPart(promoSpec, createChamferedBoxGeometry(0.110, 0.034, 0.003, 0.001, 1), mats.mcCobaltEnamel, 'MC_Vitrine_PromoBezel', [0, 0.020 + Math.sin(vitSlope) * 0.0018, 0.004 + Math.cos(vitSlope) * 0.0018], [-vitSlope, 0, 0]);
    addPart(promoSpec, createBeveledDecalCardGeometry(0.102, 0.026, 0.0014, 0.0003), mats.mcBundlePromoMat, 'MC_Vitrine_PromoCard', [0, 0.020 + Math.sin(vitSlope) * 0.0038, 0.004 + Math.cos(vitSlope) * 0.0038], [-vitSlope, 0, 0]);
    stock.add(promoSpec);

    // Mid glass shelf (y = 0.886): 3x High-density DDR5-8000 / 128GB ECC boxes + 2 loose hero DDR5 sticks displayed on beveled ESD presentation pads
    for (let i = 0; i < 3; i++) {
      const box = buildDdr5RetailBoxProp(mats, `Lootable_Vitrine_RAMBox_${i + 1}`, i === 1 ? 'ddr5_128' : 'ddr5_8000', options.switchesActive, true);
      box.position.set(-0.22 + i * 0.21, 0.886, -0.05);
      stock.add(box);
    }
    const heroVars: RamStickVariant[] = ['cyan', 'magenta'];
    for (let h = 0; h < 2; h++) {
      const hx = -0.15 + h * 0.30;
      const yaw = h === 0 ? 0.14 : -0.14;
      addPart(stock, createChamferedBoxGeometry(0.158, 0.005, 0.058, 0.0015, 2), mats.mcEsdFoam, `MC_Vitrine_StickPad_${h + 1}`, [hx, 0.8885, 0.108], [0, yaw, 0]);
      const flatStick = buildDdr5RamStickProp(mats, `Lootable_Vitrine_HeroStick_${h + 1}`, heroVars[h], options.switchesActive);
      flatStick.position.set(hx, 0.896, 0.108);
      flatStick.rotation.set(Math.PI * 0.5, 0, yaw);
      stock.add(flatStick);
    }

    // Upper glass shelf (y = 1.326): Framed backlit ESD hero stand with 4 vertical glowing DDR5 sticks + 4TB NVMe SSDs + stepped flagship Core Ultra box
    addPart(stock, createChamferedBoxGeometry(0.28, 0.018, 0.14, 0.003, 1), mats.mcEsdFoam, 'MC_Vitrine_RAMBlock', [-0.14, 1.335, 0.02]);
    addPart(stock, createHollowBeveledFrameGeometry(0.286, 0.146, 0.010, 0.008, 0.0015, 0.003), mats.brushedAluminum, 'MC_Vitrine_RAMBlockTrim', [-0.14, 1.341, 0.02], [Math.PI * 0.5, 0, 0]);
    addPart(stock, createChamferedBoxGeometry(0.24, 0.005, 0.005, 0.001, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_Vitrine_RAMBlockLED', [-0.14, 1.330, 0.092], [0, 0, 0], false, false);
    const vars: RamStickVariant[] = ['cyan', 'magenta', 'amber', 'cobalt'];
    for (let s = 0; s < 4; s++) {
      const stick = buildDdr5RamStickProp(mats, `Lootable_Vitrine_RAMStick_${s + 1}`, vars[s], options.switchesActive);
      stick.position.set(-0.14, 1.344, -0.025 + s * 0.030);
      stock.add(stick);
    }
    addSsdRetailBox(stock, mats, 'Lootable_Vitrine_SSDBox_1', [0.13, 1.326, 0.055]);
    addSsdRetailBox(stock, mats, 'Lootable_Vitrine_SSDBox_2', [0.27, 1.326, 0.055]);
    addPart(stock, createChamferedBoxGeometry(0.18, 0.022, 0.072, 0.003, 2), mats.mcNavySteel, 'MC_Vitrine_CpuStepRiser', [0.20, 1.337, -0.092]);
    addCpuRetailBox(stock, mats, 'Lootable_Vitrine_HeroCPU', [0.20, 1.348, -0.092], -0.10, 'core');
  }
  root.add(stock);

  explodableParts.push(
    { object: tower, restPos: tower.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.08) },
    { object: stock, restPos: stock.position.clone(), explodeOffset: new THREE.Vector3(0, 0.06, 0.18) },
  );

  return finalizeBuiltDetroitAsset('kit13_149_microcenter_locked_gpu_vitrine', root, hingedParts, explodableParts, hingedSet);
}

/**
 * #150 — GPU, Motherboard & RAM Retail Aisle Gondola (1.46 x 1.96 x 0.62m)
 */
function buildMicrocenterHardwareGondola(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): BuiltDetroitAsset {
  const root = new THREE.Group();
  root.name = 'Kit13_150_Microcenter_HardwareGondola';

  const W = 1.44;
  const H = 1.96;
  const D = 0.58;

  // 1. Heavy Retail Gondola Steel Spine (`MC_Gondola_Steel_Frame`)
  const frame = new THREE.Group();
  frame.name = 'MC_Gondola_Steel_Frame';
  addPart(frame, createChamferedBoxGeometry(W, 0.07, D, 0.004, 2), mats.polymerBlack, 'MC_Gondola_BasePlinth', [0, 0.035, 0]);
  addPart(frame, createChamferedBoxGeometry(W - 0.04, 0.028, 0.006, 0.0015, 1), mats.brushedAluminum, 'MC_Gondola_KickScuffRail', [0, 0.024, D * 0.5 + 0.001]);
  for (const bx of [-0.56, -0.18, 0.18, 0.56]) {
    const bolt = buildHexBolt(mats, `MC_Gondola_KickBolt_${Math.round(bx * 100)}`, 0.0045, 0.005);
    bolt.rotation.x = Math.PI * 0.5;
    bolt.position.set(bx, 0.024, D * 0.5 + 0.005);
    frame.add(bolt);
  }
  addPart(frame, createChamferedBoxGeometry(W, 0.028, D, 0.004, 2), mats.mcCobaltEnamel, 'MC_Gondola_BaseDeck', [0, 0.084, 0]);
  addPart(frame, createBeveledDecalCardGeometry(W - 0.08, 0.020, 0.002, 0.0006), mats.mcPriceStripMat, 'MC_Gondola_BasePriceRail', [0, 0.084, D * 0.5 + 0.0025]);
  // Rear slotted upright posts, chrome pilaster tracks & architectural side end-shroud cheeks
  const spineH = H - 0.24;
  for (const sx of [-W * 0.5 + 0.035, 0, W * 0.5 - 0.035]) {
    addPart(frame, createChamferedBoxGeometry(0.056, spineH, 0.056, 0.004, 2), mats.mcNavySteel, `MC_Gondola_Upright_${Math.round(sx * 100)}`, [sx, spineH * 0.5 + 0.07, -D * 0.5 + 0.034]);
    addPart(frame, createChamferedBoxGeometry(0.018, spineH - 0.06, 0.008, 0.0012, 1), mats.chromeHardware, `MC_Gondola_Pilaster_${Math.round(sx * 100)}`, [sx, spineH * 0.5 + 0.07, -D * 0.5 + 0.076]);
  }
  for (const side of [-1, 1]) {
    const tag = side > 0 ? 'R' : 'L';
    const wx = side * (W * 0.5 - 0.011);
    const cheekH = H - 0.29;
    const cheekY = 0.096 + cheekH * 0.5;
    addPart(frame, createChamferedBoxGeometry(0.022, cheekH, 0.34, 0.004, 2), mats.mcNavySteel, `MC_Gondola_SideCheek_${tag}`, [wx, cheekY, -D * 0.5 + 0.175]);
    addPart(frame, createChamferedBoxGeometry(0.024, cheekH, 0.014, 0.003, 2), mats.brushedAluminum, `MC_Gondola_SideCheekTrim_${tag}`, [wx, cheekY, -D * 0.5 + 0.346]);
    addPart(frame, createChamferedBoxGeometry(0.005, cheekH - 0.08, 0.024, 0.001, 1), mats.mcEmberOrange, `MC_Gondola_SideStripe_${tag}`, [wx + side * 0.011, cheekY, -D * 0.5 + 0.304]);
    addPart(frame, createChamferedBoxGeometry(0.005, cheekH - 0.12, 0.132, 0.0015, 1), mats.mcCobaltEnamel, `MC_Gondola_SideInlay_${tag}`, [wx + side * 0.010, cheekY, -D * 0.5 + 0.194]);
  }
  addPart(frame, createChamferedBoxGeometry(W - 0.08, H - 0.28, 0.020, 0.002, 1), mats.mcCoolLaminate, 'MC_Gondola_Slatwall', [0, (H - 0.28) * 0.5 + 0.08, -D * 0.5 + 0.068]);
  // Full-height brushed aluminum horizontal slatwall channel rails
  for (let sr = 0; sr < 13; sr++) {
    addPart(frame, createChamferedBoxGeometry(W - 0.10, 0.008, 0.006, 0.001, 1), mats.brushedAluminum, `MC_Gondola_SlatRail_${sr + 1}`, [0, 0.26 + sr * 0.12, -D * 0.5 + 0.079]);
  }

  // 3 Stepped Display Shelves + yellow price rails + under-shelf LED strips + angled gondola brackets + clear front security risers
  const shelves = [
    { y: 0.46, depth: 0.46 },
    { y: 0.90, depth: 0.42 },
    { y: 1.32, depth: 0.36 },
  ];
  shelves.forEach((sh, idx) => {
    const zCenter = -D * 0.5 + 0.076 + sh.depth * 0.5;
    addPart(frame, createChamferedBoxGeometry(W - 0.04, 0.026, sh.depth, 0.005, 3), mats.mcNavySteel, `MC_Gondola_Shelf_${idx + 1}`, [0, sh.y, zCenter]);
    addPart(frame, createChamferedBoxGeometry(W - 0.05, 0.028, 0.009, 0.002, 2), mats.brushedAluminum, `MC_Gondola_ShelfEdge_${idx + 1}`, [0, sh.y, zCenter + sh.depth * 0.5 - 0.001]);
    addPart(frame, createBeveledDecalCardGeometry(W - 0.08, 0.022, 0.002, 0.0008), mats.mcPriceStripMat, `MC_Gondola_PriceRail_${idx + 1}`, [0, sh.y, zCenter + sh.depth * 0.5 + 0.0045]);
    addPart(frame, createChamferedBoxGeometry(W - 0.14, 0.008, 0.015, 0.001, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_Gondola_ShelfLED_${idx + 1}`, [0, sh.y - 0.014, zCenter + sh.depth * 0.34], [0, 0, 0], false, false);
    addPart(frame, createBeveledGlassPanelGeometry(W - 0.08, 0.024, 0.006, 0.002), mats.blisterPvc, `MC_Gondola_FrontLip_${idx + 1}`, [0, sh.y + 0.022, zCenter + sh.depth * 0.5 - 0.010], [0, 0, 0], false, false);
    for (const bx of [-W * 0.5 + 0.036, 0, W * 0.5 - 0.036]) {
      addPart(frame, createChamferedBoxGeometry(0.012, 0.030, 0.016, 0.002, 2), mats.chromeHardware, `MC_Gondola_LipClip_${idx + 1}_${Math.round(bx * 100)}`, [bx, sh.y + 0.020, zCenter + sh.depth * 0.5 - 0.010]);
      if (bx !== 0) {
        addPart(frame, createAngledWedgeHousingGeometry(0.024, 0.072, sh.depth - 0.06, 0.032, 0.002), mats.industrialSteelGray, `MC_Gondola_ShelfBracket_${idx + 1}_${bx > 0 ? 'R' : 'L'}`, [bx, sh.y - 0.046, zCenter - 0.03], [Math.PI, 0, 0]);
      }
    }
    if (idx === 1 || idx === 2) {
      const divXs = idx === 1 ? [-0.18, 0.24] : [-0.21, 0.21];
      divXs.forEach((dx, di) => {
        addPart(frame, createBeveledGlassPanelGeometry(sh.depth - 0.08, 0.056, 0.005, 0.0015), mats.blisterPvc, `MC_Gondola_Divider_${idx + 1}_${di + 1}`, [dx, sh.y + 0.041, zCenter - 0.01], [0, Math.PI * 0.5, 0], false, false);
      });
    }
  });
  // Twin left/right support arms anchored via beveled aluminum flange plates + chrome pivot sleeve & catch lug
  for (const ax of [-W * 0.5 + 0.038, W * 0.5 - 0.038]) {
    const tag = ax > 0 ? 'R' : 'L';
    addPart(frame, createChamferedBoxGeometry(0.044, 0.054, 0.010, 0.002, 1), mats.brushedAluminum, `MC_Gondola_LockFlange_${tag}`, [ax, 1.54, -D * 0.5 + 0.072]);
    addPart(frame, createChamferedBoxGeometry(0.022, 0.026, 0.28, 0.004, 2), mats.mcNavySteel, `MC_Gondola_LockArm_${tag}`, [ax, 1.54, -0.105]);
  }
  addPart(frame, createLathedBeveledCylinder(0.016, 0.036, 0.002, 16), mats.chromeHardware, 'MC_Gondola_BarPivotSleeve', [-W * 0.5 + 0.04, 1.54, 0.002], [Math.PI * 0.5, 0, 0]);
  addPart(frame, createChamferedBoxGeometry(0.028, 0.042, 0.034, 0.003, 2), mats.chromeHardware, 'MC_Gondola_BarCatchLug', [W * 0.5 - 0.038, 1.54, 0.022]);
  root.add(frame);

  // 2. Overhead Illuminated Component Aisle Header Canopy (`MC_Gondola_Header_Canopy`) + Stepped Crown + Sign Bezel + Side Fins + Soffit LED
  const canopy = new THREE.Group();
  canopy.name = 'MC_Gondola_Header_Canopy';
  addPart(canopy, createChamferedBoxGeometry(W + 0.04, 0.22, D * 0.85, 0.008, 3), mats.mcCobaltEnamel, 'MC_Gondola_HeaderBox', [0, H - 0.11, -0.02]);
  addPart(canopy, createChamferedBoxGeometry(W + 0.064, 0.020, D * 0.89, 0.009, 3), mats.mcNavySteel, 'MC_Gondola_CrownCap', [0, H - 0.004, -0.02]);
  addPart(canopy, createChamferedBoxGeometry(W + 0.044, 0.016, D * 0.86, 0.0025, 2), mats.mcEmberOrange, 'MC_Gondola_HeaderAccent', [0, H - 0.215, -0.02]);
  addPart(canopy, createHollowBeveledFrameGeometry(W - 0.018, 0.192, 0.010, 0.012, 0.002, 0.004), mats.brushedAluminum, 'MC_Gondola_HeaderBezel', [0, H - 0.11, D * 0.425 - 0.020]);
  addPart(canopy, createBeveledDecalCardGeometry(W - 0.04, 0.17, 0.003, 0.0015), options.switchesActive ? mats.mcGondolaHeaderMat : mats.mcNavySteel, 'MC_Gondola_HeaderSign', [0, H - 0.11, D * 0.425 - 0.019]);
  for (const bx of [-W * 0.5 + 0.022, W * 0.5 - 0.022]) {
    for (const by of [H - 0.194, H - 0.026]) {
      const bolt = buildHexBolt(mats, `MC_Gondola_HeaderBolt_${bx > 0 ? 'R' : 'L'}_${by > H - 0.11 ? 'T' : 'B'}`, 0.0045, 0.005);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(bx, by, D * 0.425 - 0.0155);
      canopy.add(bolt);
    }
  }
  for (const side of [-1, 1]) {
    const finX = side * (W * 0.5 + 0.029);
    const tag = side > 0 ? 'R' : 'L';
    addPart(canopy, createChamferedBoxGeometry(0.018, 0.19, 0.14, 0.003, 2), mats.mcNavySteel, `MC_Gondola_SideFin_${tag}`, [finX, H - 0.106, 0.08]);
    addPart(canopy, createChamferedBoxGeometry(0.011, 0.168, 0.009, 0.0015, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_Gondola_SideFinLED_${tag}`, [finX + side * 0.004, H - 0.106, 0.149], [0, 0, 0], false, false);
  }
  addPart(canopy, createChamferedBoxGeometry(W - 0.12, 0.012, 0.024, 0.002, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_Gondola_SoffitLED', [0, H - 0.226, 0.12], [0, 0, 0], false, false);
  root.add(canopy);

  // 3. Hinged Anti-Theft Peg Lockbar across top peg row (`MC_Gondola_LockBar_Hinge`)
  const lockBar = new THREE.Group();
  lockBar.name = 'MC_Gondola_LockBar_Hinge';
  lockBar.position.set(-W * 0.5 + 0.04, 1.54, 0.02);
  addPart(lockBar, createChamferedBoxGeometry(W - 0.08, 0.024, 0.024, 0.003, 1), mats.mcEmberOrange, 'MC_Gondola_SecurityBar', [(W - 0.08) * 0.5, 0, 0]);
  addPart(lockBar, createChamferedBoxGeometry(W - 0.12, 0.006, 0.004, 0.0008, 1), mats.brushedAluminum, 'MC_Gondola_SecurityBarTrim', [(W - 0.08) * 0.5, 0, 0.0125]);
  const barLock = buildCamLockAssembly(mats, 'MC_Gondola_BarLock', 0.010, 0.016);
  barLock.position.set(W - 0.11, 0, 0.010);
  lockBar.add(barLock);
  const openBarRad = 0.88;
  lockBar.rotation.z = options.doorOpen ? openBarRad : 0;
  root.add(lockBar);
  hingedParts.push({ group: lockBar, axis: 'z', closedRad: 0, openRad: openBarRad, closedPos: lockBar.position.clone() });
  hingedSet.add(lockBar);

  // 4. Stocked PC Component Inventory (`Lootable_Gondola_Stock`)
  const stock = new THREE.Group();
  stock.name = 'Lootable_Gondola_Stock';
  if (options.showReferenceContext) {
    // Bottom deck (y = 0.098): Motherboard cartons + aisle promo talker + strapped Master 20x RAM carton w/ corner guards, chrome buckles & waybill
    addMoboRetailBox(stock, mats, 'Lootable_Gondola_Mobo_1', [-0.46, 0.098, 0.02], 0.04);
    addMoboRetailBox(stock, mats, 'Lootable_Gondola_Mobo_2', [-0.12, 0.098, 0.02], -0.02);
    const dealCard = new THREE.Group();
    dealCard.name = 'MC_Gondola_PromoTalker';
    dealCard.position.set(-0.29, 0.098, 0.215);
    const gSlope = Math.atan2(0.048 - 0.008, 0.044);
    addPart(dealCard, createAngledWedgeHousingGeometry(0.165, 0.044, 0.048, 0.008, 0.002), mats.mcCobaltEnamel, 'MC_Gondola_PromoBase', [0, 0.022, 0]);
    addPart(dealCard, createChamferedBoxGeometry(0.152, 0.038, 0.003, 0.001, 1), mats.mcNavySteel, 'MC_Gondola_PromoBezel', [0, 0.022 + Math.sin(gSlope) * 0.0018, 0.004 + Math.cos(gSlope) * 0.0018], [-gSlope, 0, 0]);
    addPart(dealCard, createBeveledDecalCardGeometry(0.142, 0.031, 0.0014, 0.0003), mats.mcBundlePromoMat, 'MC_Gondola_PromoArt', [0, 0.022 + Math.sin(gSlope) * 0.0038, 0.004 + Math.cos(gSlope) * 0.0038], [-gSlope, 0, 0]);
    stock.add(dealCard);
    const bcX = 0.34;
    const bcY = 0.218;
    const bcZ = 0.02;
    addPart(stock, createChamferedBoxGeometry(0.46, 0.24, 0.34, 0.004, 2), mats.cardboardCarton, 'MC_Gondola_BulkCarton', [bcX, bcY, bcZ]);
    addPart(stock, createChamferedBoxGeometry(0.06, 0.006, 0.344, 0.001, 1), mats.tapeTan, 'MC_Gondola_CartonTape', [bcX, 0.339, bcZ]);
    for (const sx of [-0.228, 0.228]) {
      for (const sz of [-0.168, 0.168]) {
        addPart(stock, createChamferedBoxGeometry(0.016, 0.242, 0.016, 0.002, 1), mats.tapeTan, `MC_Gondola_CartonGuard_${sx > 0 ? 'R' : 'L'}_${sz > 0 ? 'F' : 'B'}`, [bcX + sx, bcY, bcZ + sz]);
      }
    }
    for (const sx of [-0.125, 0.125]) {
      addPart(stock, createHollowBeveledFrameGeometry(0.346, 0.246, 0.012, 0.004, 0.0008, 0.0015), mats.mcEmberOrange, `MC_Gondola_CartonStrap_${sx > 0 ? 'R' : 'L'}`, [bcX + sx, bcY, bcZ], [0, Math.PI * 0.5, 0]);
      addPart(stock, createChamferedBoxGeometry(0.017, 0.020, 0.006, 0.001, 1), mats.chromeHardware, `MC_Gondola_CartonBuckle_${sx > 0 ? 'R' : 'L'}`, [bcX + sx, bcY + 0.052, bcZ + 0.173]);
    }
    addPart(stock, createBeveledDecalCardGeometry(0.30, 0.165, 0.002, 0.0005), mats.mcCartonStampMat, 'MC_Gondola_CartonStamp', [bcX - 0.052, bcY - 0.004, bcZ + 0.172]);
    addPart(stock, createBeveledDecalCardGeometry(0.074, 0.054, 0.0015, 0.0004), mats.mcPalletWaybillMat, 'MC_Gondola_CartonWaybill', [bcX + 0.174, bcY + 0.036, bcZ + 0.1725]);
    addPart(stock, createBeveledDecalCardGeometry(0.052, 0.052, 0.0015, 0.0004), mats.mcDockSecurityStickerMat, 'MC_Gondola_CartonSecBadge', [bcX + 0.174, bcY - 0.042, bcZ + 0.1725]);
    addPart(stock, createBeveledDecalCardGeometry(0.28, 0.15, 0.002, 0.0005), mats.mcCartonStampMat, 'MC_Gondola_CartonSideStamp', [bcX - 0.232, bcY - 0.010, bcZ], [0, -Math.PI * 0.5, 0]);
    addPart(stock, createChamferedBoxGeometry(0.004, 0.024, 0.082, 0.003, 2), mats.polymerBlack, 'MC_Gondola_CartonGripL', [bcX - 0.232, bcY + 0.082, bcZ]);

    // Shelf 1 (y = 0.473): 3x RTX Pro 80 GPU retail cartons
    for (let g = 0; g < 3; g++) {
      addGpuRetailBox(stock, mats, `Lootable_Gondola_GPU_${g + 1}`, [-0.42 + g * 0.40, 0.473, 0.02], (g - 1) * 0.05);
    }

    // Shelf 2 (y = 0.913): DDR5-8000 / 128GB RAM cartons + Motherboard bundle
    for (let r = 0; r < 4; r++) {
      const box = buildDdr5RetailBoxProp(mats, `Lootable_Gondola_RAM_${r + 1}`, r % 2 === 0 ? 'ddr5_8000' : 'ddr5_128', options.switchesActive, true);
      box.position.set(-0.48 + r * 0.20, 0.913, -0.02);
      stock.add(box);
    }
    addMoboRetailBox(stock, mats, 'Lootable_Gondola_Mobo_3', [0.42, 0.913, -0.02], -0.08);

    // Shelf 3 (y = 1.333): Balanced row of 6 NVMe SSD boxes + full 6-hook top pegboard row with chrome slatwall backplates behind security lock bar
    for (let s = 0; s < 6; s++) {
      addSsdRetailBox(stock, mats, `Lootable_Gondola_SSD_${s + 1}`, [-0.52 + s * 0.208, 1.333, -0.06]);
    }
    const pegXs = [-0.54, -0.32, -0.10, 0.12, 0.34, 0.56];
    pegXs.forEach((px, pIdx) => {
      addPart(stock, createChamferedBoxGeometry(0.028, 0.036, 0.008, 0.0015, 1), mats.chromeHardware, `MC_Gondola_PegPlate_${pIdx + 1}`, [px, 1.66, -D * 0.5 + 0.080]);
      addPart(stock, createChamferedBoxGeometry(0.006, 0.006, 0.20, 0.001, 1), mats.chromeHardware, `MC_Gondola_Peg_${pIdx + 1}`, [px, 1.66, -0.12]);
      addPart(stock, createChamferedBoxGeometry(0.016, 0.018, 0.014, 0.002, 1), mats.mcEmberOrange, `MC_Gondola_PegLock_${pIdx + 1}`, [px, 1.665, -0.022]);
      addPart(stock, createBeveledDecalCardGeometry(0.044, 0.020, 0.0015, 0.0004), mats.mcPriceStripMat, `MC_Gondola_PegSkuTag_${pIdx + 1}`, [px, 1.682, -0.018]);
      const ram = buildDdr5RetailBoxProp(mats, `Lootable_Gondola_PegRAM_${pIdx + 1}`, pIdx < 3 ? 'ddr5_8000' : 'ddr5_6400', options.switchesActive, true);
      ram.position.set(px, 1.522, -0.055);
      stock.add(ram);
    });
  }
  root.add(stock);

  explodableParts.push(
    { object: canopy, restPos: canopy.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0) },
    { object: stock, restPos: stock.position.clone(), explodeOffset: new THREE.Vector3(0, 0.06, 0.20) },
  );

  return finalizeBuiltDetroitAsset('kit13_150_microcenter_hardware_gondola', root, hingedParts, explodableParts, hingedSet);
}

/**
 * #151 — BYO PC Diagnostics & Memory Test Bench (1.14 x 1.24 x 0.68m)
 */
function buildMicrocenterTestBench(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): BuiltDetroitAsset {
  const root = new THREE.Group();
  root.name = 'Kit13_151_Microcenter_TestBench';

  const W = 1.14;
  const tableH = 0.78;
  const D = 0.66;
  const matTop = tableH + 0.006;

  // 1. Heavy Industrial Cobalt & Slate ESD Service Bench (`MC_Bench_Service_Table`)
  const desk = new THREE.Group();
  desk.name = 'MC_Bench_Service_Table';
  for (const lx of [-W * 0.5 + 0.06, W * 0.5 - 0.06]) {
    const xTag = lx > 0 ? 'R' : 'L';
    const xSign = lx > 0 ? 1 : -1;
    for (const lz of [-D * 0.5 + 0.06, D * 0.5 - 0.06]) {
      const idTag = `${Math.round(lx * 100)}_${Math.round(lz * 100)}`;
      addPart(desk, createLathedBeveledCylinder(0.028, 0.014, 0.0025, 18), mats.rubberGasket, `MC_Bench_Foot_${idTag}`, [lx, 0, lz]);
      addPart(desk, createLathedBeveledCylinder(0.010, 0.018, 0.0015, 14), mats.chromeHardware, `MC_Bench_LevelStud_${idTag}`, [lx, 0.012, lz]);
      addPart(desk, createLathedBeveledCylinder(0.016, 0.007, 0.0015, 6), mats.brushedAluminum, `MC_Bench_LevelNut_${idTag}`, [lx, 0.019, lz]);
      addPart(desk, createChamferedBoxGeometry(0.058, 0.008, 0.058, 0.0015, 1), mats.gunRackCharcoalSteel, `MC_Bench_LegPlate_${idTag}`, [lx, 0.030, lz]);
      addPart(desk, createChamferedBoxGeometry(0.048, tableH - 0.066, 0.048, 0.006, 3), mats.mcNavySteel, `MC_Bench_Leg_${idTag}`, [lx, 0.032 + (tableH - 0.066) * 0.5, lz]);
      addPart(desk, createChamferedBoxGeometry(0.006, tableH - 0.16, 0.014, 0.001, 1), mats.mcCobaltEnamel, `MC_Bench_LegInlay_${idTag}`, [lx + xSign * 0.023, 0.08 + (tableH - 0.16) * 0.5, lz]);
      addPart(desk, createAngledWedgeHousingGeometry(0.036, 0.048, 0.048, 0.010, 0.002), mats.mcCobaltEnamel, `MC_Bench_LegGusset_${idTag}`, [lx, tableH - 0.072, lz + (lz > 0 ? -0.028 : 0.028)], [Math.PI, lz > 0 ? Math.PI : 0, 0]);
    }
    addPart(desk, createChamferedBoxGeometry(0.032, 0.032, D - 0.12, 0.004, 2), mats.mcNavySteel, `MC_Bench_SideRail_${xTag}`, [lx, 0.16, 0]);
    addPart(desk, createChamferedBoxGeometry(0.024, 0.046, D - 0.14, 0.003, 2), mats.mcNavySteel, `MC_Bench_ApronSide_${xTag}`, [lx, tableH - 0.058, 0]);
  }
  // Full perimeter recessed steel apron skirt directly below laminate slab w/ aluminum & ember front highlight trim
  addPart(desk, createChamferedBoxGeometry(W - 0.12, 0.046, 0.026, 0.003, 2), mats.mcNavySteel, 'MC_Bench_ApronFront', [0, tableH - 0.058, D * 0.5 - 0.06]);
  addPart(desk, createChamferedBoxGeometry(W - 0.16, 0.012, 0.006, 0.001, 1), mats.brushedAluminum, 'MC_Bench_ApronTrimF', [0, tableH - 0.048, D * 0.5 - 0.046]);
  addPart(desk, createChamferedBoxGeometry(W - 0.16, 0.007, 0.006, 0.001, 1), mats.mcEmberOrange, 'MC_Bench_ApronStripeF', [0, tableH - 0.062, D * 0.5 - 0.046]);
  addPart(desk, createChamferedBoxGeometry(W - 0.12, 0.046, 0.026, 0.003, 2), mats.mcNavySteel, 'MC_Bench_ApronRear', [0, tableH - 0.058, -D * 0.5 + 0.06]);
  addPart(desk, createChamferedBoxGeometry(W - 0.12, 0.036, 0.040, 0.004, 2), mats.mcCobaltEnamel, 'MC_Bench_FootRail', [0, 0.16, -D * 0.5 + 0.06]);

  // Right-side slatted brushed-aluminum under-bench spare parts shelf grounded on inner leveling support legs
  addPart(desk, createChamferedBoxGeometry(0.028, 0.028, D - 0.12, 0.003, 2), mats.mcNavySteel, 'MC_Bench_ShelfMidBearer', [0.005, 0.16, 0]);
  addPart(desk, createChamferedBoxGeometry(0.51, 0.028, 0.028, 0.003, 2), mats.mcNavySteel, 'MC_Bench_ShelfFrontBearer', [0.258, 0.16, D * 0.5 - 0.06]);
  for (const sz of [-D * 0.5 + 0.06, D * 0.5 - 0.06]) {
    const sTag = sz > 0 ? 'F' : 'R';
    addPart(desk, createLathedBeveledCylinder(0.022, 0.014, 0.0022, 16), mats.rubberGasket, `MC_Bench_ShelfFoot_${sTag}`, [0.005, 0, sz]);
    addPart(desk, createLathedBeveledCylinder(0.0085, 0.018, 0.0014, 14), mats.chromeHardware, `MC_Bench_ShelfLevelStud_${sTag}`, [0.005, 0.012, sz]);
    addPart(desk, createLathedBeveledCylinder(0.013, 0.007, 0.0012, 6), mats.brushedAluminum, `MC_Bench_ShelfLevelNut_${sTag}`, [0.005, 0.019, sz]);
    addPart(desk, createChamferedBoxGeometry(0.044, 0.008, 0.044, 0.0015, 1), mats.gunRackCharcoalSteel, `MC_Bench_ShelfLegPlate_${sTag}`, [0.005, 0.030, sz]);
    addPart(desk, createChamferedBoxGeometry(0.034, 0.132, 0.034, 0.004, 2), mats.mcNavySteel, `MC_Bench_ShelfLeg_${sTag}`, [0.005, 0.098, sz]);
    addPart(desk, createChamferedBoxGeometry(0.005, 0.092, 0.010, 0.0008, 1), mats.mcCobaltEnamel, `MC_Bench_ShelfLegInlay_${sTag}`, [-0.012, 0.098, sz]);
  }
  addPart(desk, createChamferedBoxGeometry(0.49, 0.012, 0.50, 0.0025, 2), mats.mcNavySteel, 'MC_Bench_LowerShelfFrame', [0.258, 0.178, 0]);
  for (let sl = 0; sl < 5; sl++) {
    addPart(desk, createChamferedBoxGeometry(0.46, 0.005, 0.074, 0.001, 1), mats.brushedAluminum, `MC_Bench_LowerShelfSlat_${sl + 1}`, [0.258, 0.185, -0.19 + sl * 0.095]);
  }
  addPart(desk, createChamferedBoxGeometry(0.49, 0.014, 0.008, 0.0015, 1), mats.mcCobaltEnamel, 'MC_Bench_LowerShelfEdge', [0.258, 0.178, 0.252]);
  addPart(desk, createChamferedBoxGeometry(0.47, 0.005, 0.006, 0.0008, 1), mats.brushedAluminum, 'MC_Bench_LowerShelfLip', [0.258, 0.184, 0.255]);
  addPart(desk, createChamferedBoxGeometry(0.008, 0.014, 0.50, 0.0015, 1), mats.mcCobaltEnamel, 'MC_Bench_LowerShelfEdgeL', [0.012, 0.178, 0]);
  if (options.showReferenceContext) {
    addPsuRetailBox(desk, mats, 'MC_Bench_SparePSUBox', [0.168, 0.187, 0.02], 0.12);
    addCpuRetailBox(desk, mats, 'MC_Bench_SpareCPUBox', [0.365, 0.187, 0.035], -0.24, 'core');
  }

  // Mounted surge power strip bar along rear-left stretcher rail + illuminated rocker switch + plugged adapters & routed mains leads
  addPart(desk, createChamferedBoxGeometry(0.34, 0.028, 0.042, 0.003, 2), mats.darkAnodizedMetal, 'MC_Bench_PowerStrip', [-0.22, 0.184, -D * 0.5 + 0.062]);
  addPart(desk, createChamferedBoxGeometry(0.022, 0.008, 0.014, 0.001, 1), options.switchesActive ? mats.ledRedActive : mats.polymerBlack, 'MC_Bench_StripSwitch', [-0.35, 0.199, -D * 0.5 + 0.062], [0, 0, 0], false, false);
  for (let oi = 0; oi < 5; oi++) {
    addPart(desk, createChamferedBoxGeometry(0.028, 0.004, 0.024, 0.0006, 1), mats.polymerBlack, `MC_Bench_Outlet_${oi + 1}`, [-0.28 + oi * 0.048, 0.199, -D * 0.5 + 0.062]);
  }
  for (const px of [-0.232, -0.136]) {
    addPart(desk, createChamferedBoxGeometry(0.026, 0.022, 0.024, 0.002, 1), mats.polymerBlack, `MC_Bench_PlugHead_${Math.round(px * 100)}`, [px, 0.210, -D * 0.5 + 0.062]);
  }
  addPart(
    desk,
    createCurvedWireGeometry([[-0.232, 0.220, -0.268], [-0.46, 0.34, -0.272], [-0.48, 0.62, -0.268], [-0.34, 0.74, -0.18]], 0.0045, 18),
    mats.wireBlack,
    'MC_Bench_PSUAcLead',
  );
  addPart(
    desk,
    createCurvedWireGeometry([[-0.136, 0.220, -0.268], [0.02, 0.36, -0.270], [0.28, 0.58, -0.260], [0.34, 0.74, -0.17]], 0.004, 18),
    mats.wireBlack,
    'MC_Bench_MonAcLead',
  );

  // Thick bullnose laminate benchtop + full cobalt-rimmed ESD anti-static work mat w/ brass grounding studs & wrist-strap cuff
  addPart(desk, createBullnoseCountertopGeometry(W, 0.038, D, 0.014), mats.mcCoolLaminate, 'MC_Bench_TopSlab', [0, tableH - 0.019, 0]);
  addPart(desk, createChamferedBoxGeometry(0.75, 0.006, 0.46, 0.0025, 2), mats.mcEsdFoam, 'MC_Bench_WorkMat', [-0.145, tableH + 0.003, 0.02]);
  addPart(desk, createHollowBeveledFrameGeometry(0.758, 0.468, 0.007, 0.007, 0.0012, 0.003), mats.mcCobaltEnamel, 'MC_Bench_WorkMatRim', [-0.145, tableH + 0.0035, 0.02], [Math.PI * 0.5, 0, 0]);
  for (const sx of [-0.495, 0.205]) {
    addPart(desk, createLathedBeveledCylinder(0.0075, 0.004, 0.001, 14), mats.brassLock, `MC_Bench_MatStud_${sx > 0 ? 'R' : 'L'}`, [sx, matTop - 0.0005, 0.222]);
  }
  addPart(desk, createHollowLathedCylinder(0.028, 0.022, 0.014, 0.002, 18), mats.mcCobaltEnamel, 'MC_Bench_WristStrapCuff', [-0.365, matTop, 0.210]);
  addPart(desk, createChamferedBoxGeometry(0.018, 0.008, 0.018, 0.0015, 1), mats.darkAnodizedMetal, 'MC_Bench_WristStrapClasp', [-0.393, matTop + 0.007, 0.212]);
  addPart(
    desk,
    createCurvedWireGeometry([[-0.495, matTop + 0.003, 0.222], [-0.465, matTop + 0.010, 0.206], [-0.440, matTop + 0.004, 0.228], [-0.415, matTop + 0.010, 0.208], [-0.394, matTop + 0.007, 0.212]], 0.0026, 20),
    mats.wireBlack,
    'MC_Bench_WristStrapCord',
  );

  // 24" MemTest86 Diagnostic Monitor on right rear w/ cobalt neck channel, VESA collar, hollow bezel & power LED
  addPart(desk, createChamferedBoxGeometry(0.165, 0.012, 0.145, 0.004, 2), mats.darkAnodizedMetal, 'MC_Bench_MonBase', [0.34, tableH + 0.006, -0.14]);
  addPart(desk, createChamferedBoxGeometry(0.145, 0.003, 0.014, 0.0006, 1), mats.brushedAluminum, 'MC_Bench_MonBaseTrim', [0.34, tableH + 0.0125, -0.078]);
  addPart(desk, createAngledWedgeHousingGeometry(0.040, 0.24, 0.056, 0.026, 0.003), mats.darkAnodizedMetal, 'MC_Bench_MonNeck', [0.34, tableH + 0.13, -0.17]);
  addPart(desk, createChamferedBoxGeometry(0.012, 0.19, 0.005, 0.001, 1), mats.mcCobaltEnamel, 'MC_Bench_MonNeckStripe', [0.34, tableH + 0.13, -0.148]);
  addPart(desk, createChamferedBoxGeometry(0.088, 0.072, 0.018, 0.003, 1), mats.gunRackCharcoalSteel, 'MC_Bench_MonVesaPlate', [0.34, tableH + 0.295, -0.155], [0, -0.22, 0]);
  addPart(desk, createChamferedBoxGeometry(0.46, 0.28, 0.024, 0.006, 3), mats.polymerBlack, 'MC_Bench_MonFrame', [0.34, tableH + 0.30, -0.14], [0, -0.22, 0]);
  addPart(desk, createHollowBeveledFrameGeometry(0.462, 0.282, 0.010, 0.015, 0.0025, 0.006), mats.darkAnodizedMetal, 'MC_Bench_MonBezel', [0.34, tableH + 0.30, -0.128], [0, -0.22, 0]);
  addPart(desk, createBeveledDecalCardGeometry(0.43, 0.25, 0.002, 0.001), options.switchesActive ? mats.mcMemtestScreenMat : mats.polymerBlack, 'MC_Bench_MemTestScreen', [0.34, tableH + 0.30, -0.126], [0, -0.22, 0]);
  addPart(desk, createLathedBeveledCylinder(0.0035, 0.0035, 0.0008, 12), options.switchesActive ? mats.ledGreenActive : mats.ledDimIdle, 'MC_Bench_MonPowerLED', [0.535, tableH + 0.168, -0.082], [Math.PI * 0.5, 0, 0], false, false);
  root.add(desk);

  // 2. Open-Air Aluminum Test Chassis + Motherboard + GPU + PSU (`MC_OpenAir_TestChassis`)
  const bench = new THREE.Group();
  bench.name = 'MC_OpenAir_TestChassis';
  bench.position.set(-0.18, matTop, 0.02);

  // Open-air anodized aluminum frame rails, knurled chrome thumbscrew pillars & detailed 1000W ATX PSU
  addPart(bench, createChamferedBoxGeometry(0.38, 0.016, 0.34, 0.003, 2), mats.silverAnodizedAluminum, 'MC_Bench_LowerPlate', [0, 0.008, 0]);
  addPart(bench, createChamferedBoxGeometry(0.36, 0.016, 0.30, 0.003, 2), mats.darkAnodizedMetal, 'MC_Bench_MoboTray', [0, 0.095, 0]);
  for (const sx of [-0.15, 0.15]) {
    for (const sz of [-0.12, 0.12]) {
      const pTag = `${Math.round(sx * 100)}_${Math.round(sz * 100)}`;
      addPart(bench, createLathedBeveledCylinder(0.010, 0.074, 0.002, 16), mats.chromeHardware, `MC_Bench_Pillar_${pTag}`, [sx, 0.015, sz]);
      addPart(bench, createLathedBeveledCylinder(0.0115, 0.007, 0.0018, 16), mats.brushedAluminum, `MC_Bench_Thumbscrew_${pTag}`, [sx, 0.102, sz]);
    }
  }
  addPart(bench, createChamferedBoxGeometry(0.15, 0.072, 0.16, 0.003, 2), mats.polymerBlack, 'MC_Bench_PSU_1000W', [-0.08, 0.052, 0.02]);
  addPart(bench, createBeveledDecalCardGeometry(0.118, 0.044, 0.0014, 0.0003), mats.mcPsuBoxMat, 'MC_Bench_PSUBadge', [-0.08, 0.054, 0.101]);
  addPart(bench, createChamferedBoxGeometry(0.146, 0.005, 0.004, 0.0008, 1), mats.mcEmberOrange, 'MC_Bench_PSUStripe', [-0.08, 0.026, 0.101]);
  // ATX Motherboard slab seated on tray + VRM heatsink blocks + M.2 armored heatsink
  addPart(bench, createChamferedBoxGeometry(0.30, 0.008, 0.24, 0.002, 1), mats.polymerBlack, 'MC_Bench_ATX_PCB', [0, 0.107, 0]);
  addPart(bench, createBeveledDecalCardGeometry(0.29, 0.23, 0.001, 0.0003), mats.pcMotherboardPcbMat, 'MC_Bench_ATX_Art', [0, 0.1115, 0], [-Math.PI * 0.5, 0, 0]);
  addPart(bench, createChamferedBoxGeometry(0.026, 0.022, 0.12, 0.002, 1), mats.gunRackCharcoalSteel, 'MC_Bench_VRM_Left', [-0.105, 0.120, -0.02]);
  addPart(bench, createChamferedBoxGeometry(0.095, 0.020, 0.024, 0.002, 1), mats.gunRackCharcoalSteel, 'MC_Bench_VRM_Top', [-0.03, 0.119, -0.085]);
  addPart(bench, createChamferedBoxGeometry(0.088, 0.008, 0.022, 0.001, 1), mats.silverAnodizedAluminum, 'MC_Bench_NVMe_Cover', [0.02, 0.114, 0.022]);

  // AIO CPU waterblock pump head + brushed chrome bezel + glowing 34C LCD telemetry dial + chrome hose barb fittings & clamp rings
  addPart(bench, createLathedBeveledCylinder(0.036, 0.034, 0.004, 26), mats.darkAnodizedMetal, 'MC_Bench_AIO_Block', [-0.03, 0.111, -0.02]);
  addPart(bench, createHollowLathedCylinder(0.034, 0.027, 0.006, 0.0015, 24), mats.chromeHardware, 'MC_Bench_AIO_LcdBezel', [-0.03, 0.144, -0.02]);
  addPart(bench, createHollowLathedCylinder(0.0365, 0.0335, 0.004, 0.0008, 24), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, 'MC_Bench_AIO_GlowRing', [-0.03, 0.143, -0.02], [0, 0, 0], false, false);
  const lcdDisc = new THREE.CylinderGeometry(0.0265, 0.0265, 0.002, 24);
  addPart(bench, lcdDisc, options.switchesActive ? mats.mcAioLcdScreenMat : mats.polymerBlack, 'MC_Bench_AIO_LcdDial', [-0.03, 0.1465, -0.02], [0, 0, 0], false, false);
  for (const fx of [-0.02, 0.01]) {
    addPart(bench, createLathedBeveledCylinder(0.0085, 0.012, 0.0015, 14), mats.chromeHardware, `MC_Bench_AIO_Fitting_${fx > 0 ? 'R' : 'L'}`, [fx, 0.136, -0.04], [-0.45, 0, 0]);
  }
  const hose1 = createCurvedWireGeometry(
    [[-0.02, 0.14, -0.04], [-0.06, 0.22, -0.10], [-0.08, 0.24, -0.14]],
    0.0065,
    18,
  );
  const hose2 = createCurvedWireGeometry(
    [[0.01, 0.14, -0.04], [0.02, 0.22, -0.10], [0.04, 0.24, -0.14]],
    0.0065,
    18,
  );
  addPart(bench, hose1, mats.polymerBlack, 'MC_Bench_AIO_Hose1');
  addPart(bench, hose2, mats.polymerBlack, 'MC_Bench_AIO_Hose2');
  for (const [hx, hz, tag] of [[-0.08, -0.136, 'L'], [0.04, -0.136, 'R']] as Array<[number, number, string]>) {
    addPart(bench, createHollowLathedCylinder(0.009, 0.0062, 0.010, 0.0012, 14), mats.chromeHardware, `MC_Bench_HoseClamp_${tag}`, [hx, 0.24, hz], [Math.PI * 0.5, 0, 0]);
  }

  // 24-pin ATX & 16-pin GPU braided power cables routed from PSU up to motherboard & GPU
  addPart(
    bench,
    createCurvedWireGeometry([[-0.01, 0.06, 0.02], [0.155, 0.085, -0.02], [0.135, 0.114, -0.035]], 0.006, 16),
    mats.wireBlack,
    'MC_Bench_Cable24Pin',
  );
  addPart(
    bench,
    createCurvedWireGeometry([[-0.04, 0.06, 0.08], [-0.05, 0.135, 0.148], [-0.05, 0.148, 0.132]], 0.005, 16),
    mats.wireBlack,
    'MC_Bench_CableGPU',
  );

  // Front diagnostic POST & Power/Reset switch pod + OLED POST readout strip mounted cleanly on lower chassis lip
  addPart(bench, createChamferedBoxGeometry(0.11, 0.026, 0.024, 0.002, 1), mats.mcNavySteel, 'MC_Bench_FrontIOPod', [0.07, 0.020, 0.158]);
  addPart(bench, createLathedBeveledCylinder(0.006, 0.006, 0.001, 12), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_Bench_PowerBtn', [0.042, 0.020, 0.171], [Math.PI * 0.5, 0, 0], false, false);
  addPart(bench, createLathedBeveledCylinder(0.004, 0.005, 0.001, 12), options.switchesActive ? mats.mcRgbAmberGlow : mats.ledDimIdle, 'MC_Bench_ResetBtn', [0.064, 0.020, 0.171], [Math.PI * 0.5, 0, 0], false, false);
  addPart(bench, createChamferedBoxGeometry(0.032, 0.012, 0.003, 0.0005, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_Bench_PostCodeOLED', [0.096, 0.020, 0.171], [0, 0, 0], false, false);

  // Triple-fan GPU plugged into PCIe slot + DisplayPort video cable connecting GPU to MemTest monitor
  addTripleFanGpuCard(bench, mats, 'MC_Bench_TestGPU', [0.02, 0.112, 0.078], [0, 0, 0], options.switchesActive);
  addPart(
    bench,
    createCurvedWireGeometry([[-0.12, 0.132, 0.06], [-0.16, 0.04, -0.02], [0.22, 0.005, -0.14], [0.52, 0.005, -0.16]], 0.004, 18),
    mats.wireBlack,
    'MC_Bench_DisplayCable',
  );

  // Rimmed spare ESD RAM tray, chrome magnetic screw dish w/ loose screws, test-kit DDR5 box, digital multimeter, keyboard, mouse & screwdriver
  if (options.showReferenceContext) {
    // Left bench zone (clear of chassis left edge x = -0.19): reference DDR5-8000 kit box + handheld ember digital multimeter
    const refKit = buildDdr5RetailBoxProp(mats, 'MC_Bench_TestKitBox', 'ddr5_8000', options.switchesActive, true);
    refKit.position.set(-0.285, 0, -0.105);
    refKit.rotation.y = 0.44;
    bench.add(refKit);

    const meter = new THREE.Group();
    meter.name = 'MC_Bench_Multimeter';
    meter.position.set(-0.275, 0.011, 0.088);
    meter.rotation.y = 0.24;
    addPart(meter, createChamferedBoxGeometry(0.068, 0.022, 0.122, 0.004, 2), mats.mcEmberOrange, 'MC_Meter_Boot', [0, 0, 0]);
    addPart(meter, createChamferedBoxGeometry(0.056, 0.024, 0.108, 0.0025, 1), mats.darkAnodizedMetal, 'MC_Meter_Face', [0, 0.001, 0]);
    addPart(meter, createBeveledDecalCardGeometry(0.044, 0.028, 0.0014, 0.0003), options.switchesActive ? mats.rgbCyanGlow : mats.polymerBlack, 'MC_Meter_LCD', [0, 0.0135, -0.030], [-Math.PI * 0.5, 0, 0], false, false);
    addPart(meter, createLathedBeveledCylinder(0.016, 0.006, 0.0015, 16), mats.gunRackCharcoalSteel, 'MC_Meter_Dial', [0, 0.012, 0.006]);
    addPart(meter, createChamferedBoxGeometry(0.004, 0.007, 0.026, 0.0008, 1), mats.brushedAluminum, 'MC_Meter_DialPointer', [0, 0.0155, 0.006], [0, -0.45, 0]);
    for (const [jx, jm] of [[-0.015, mats.ledRedActive], [0, mats.polymerBlack], [0.015, mats.mcCobaltEnamel]] as Array<[number, THREE.Material]>) {
      addPart(meter, createHollowLathedCylinder(0.0045, 0.0024, 0.004, 0.0006, 12), jm, `MC_Meter_Jack_${Math.round(jx * 1000)}`, [jx, 0.0125, 0.038]);
    }
    bench.add(meter);

    addPart(bench, createChamferedBoxGeometry(0.18, 0.016, 0.14, 0.0025, 2), mats.mcEsdFoam, 'MC_Bench_SpareTray', [0.29, 0.008, 0.115]);
    addPart(bench, createHollowBeveledFrameGeometry(0.188, 0.148, 0.010, 0.007, 0.0012, 0.0025), mats.mcCobaltEnamel, 'MC_Bench_SpareTrayRim', [0.29, 0.013, 0.115], [Math.PI * 0.5, 0, 0]);
    for (let s = 0; s < 2; s++) {
      const spare = buildDdr5RamStickProp(mats, `Lootable_Bench_SpareRAM_${s + 1}`, s === 0 ? 'amber' : 'cobalt', options.switchesActive);
      spare.position.set(0.29, 0.016, 0.082 + s * 0.056);
      bench.add(spare);
    }
    addPart(bench, createHollowLathedCylinder(0.036, 0.028, 0.010, 0.001, 20), mats.chromeHardware, 'MC_Bench_PartsDish', [0.25, 0.002, -0.04]);
    addPart(bench, createLathedBeveledCylinder(0.028, 0.003, 0.001, 18), mats.darkAnodizedMetal, 'MC_Bench_PartsDishBase', [0.25, 0.0005, -0.04]);
    for (const [sx, sz] of [[-0.011, -0.008], [0.009, -0.010], [-0.004, 0.011], [0.013, 0.006]]) {
      addPart(bench, createLathedBeveledCylinder(0.0026, 0.0035, 0.0006, 8), mats.chromeHardware, `MC_Bench_DishScrew_${Math.round(sx * 1000)}`, [0.25 + sx, 0.0035, -0.04 + sz]);
    }
    addPart(bench, createSculptedKeyboardGeometry(0.26, 0.018, 0.105), mats.polymerBlack, 'MC_Bench_DiagKeyboard', [0.54, -0.006, 0.14], [0, -0.14, 0]);
    addPart(bench, createErgonomicMouseGeometry(0.054, 0.030, 0.095), mats.polymerBlack, 'MC_Bench_DiagMouse', [0.71, -0.006, 0.14], [0, -0.14, 0]);
    addPart(
      bench,
      createCurvedWireGeometry([[0.52, 0.002, 0.085], [0.46, 0.002, -0.04], [0.32, 0.002, -0.12]], 0.0025, 12),
      mats.wireBlack,
      'MC_Bench_KbdCable',
    );
    addPart(bench, createLathedBeveledCylinder(0.010, 0.075, 0.0025, 18), mats.mcEmberOrange, 'MC_Bench_DriverGrip', [0.34, 0.004, -0.08], [Math.PI * 0.5, 0.25, 0]);
    addPart(bench, createLathedBeveledCylinder(0.007, 0.012, 0.0015, 16), mats.chromeHardware, 'MC_Bench_DriverFerrule', [0.352, 0.004, -0.038], [Math.PI * 0.5, 0.25, 0]);
    addPart(bench, createChamferedBoxGeometry(0.004, 0.004, 0.09, 0.001, 1), mats.chromeHardware, 'MC_Bench_DriverShaft', [0.36, 0.004, -0.01], [0, 0.25, 0]);
  }
  root.add(bench);

  // 3. 4x Slotted DDR5 RGB RAM Sticks plugged cleanly into Motherboard DIMM sockets (`MC_Slotted_DDR5_RAM_Group`)
  const ramGroup = new THREE.Group();
  ramGroup.name = 'MC_Slotted_DDR5_RAM_Group';
  ramGroup.position.set(-0.18, matTop, 0.02);
  addPart(ramGroup, createChamferedBoxGeometry(0.142, 0.010, 0.048, 0.001, 1), mats.darkAnodizedMetal, 'MC_Bench_DIMMSockets', [0.05, 0.116, -0.045]);
  const vars: RamStickVariant[] = ['cyan', 'magenta', 'cyan', 'magenta'];
  for (let d = 0; d < 4; d++) {
    const dimm = buildDdr5RamStickProp(mats, `Lootable_Slotted_DDR5_${d + 1}`, vars[d], options.switchesActive);
    dimm.position.set(0.05, 0.120, -0.063 + d * 0.012);
    ramGroup.add(dimm);
  }
  root.add(ramGroup);

  // 4. Rear Upright 360mm Radiator + Louvered Fin Core + Thumbscrews + 3x 7-Blade RGB Cooling Fans (`MC_Radiator_Fans_Array`)
  const radGroup = new THREE.Group();
  radGroup.name = 'MC_Radiator_Fans_Array';
  radGroup.position.set(-0.18, matTop, -0.145);
  addPart(radGroup, createChamferedBoxGeometry(0.36, 0.135, 0.032, 0.003, 2), mats.darkAnodizedMetal, 'MC_Bench_360Rad', [0, 0.19, 0]);
  addPart(radGroup, createChamferedBoxGeometry(0.33, 0.11, 0.006, 0.001, 1), mats.gunRackCharcoalSteel, 'MC_Bench_360FinCore', [0, 0.19, 0.015]);
  for (let rf = 0; rf < 5; rf++) {
    addPart(radGroup, createChamferedBoxGeometry(0.324, 0.003, 0.004, 0.0005, 1), mats.silverAnodizedAluminum, `MC_Bench_360FinRib_${rf + 1}`, [0, 0.146 + rf * 0.022, 0.0175]);
  }
  for (const px of [-0.155, 0.155]) {
    addPart(radGroup, createChamferedBoxGeometry(0.018, 0.18, 0.028, 0.002, 1), mats.silverAnodizedAluminum, `MC_Bench_RadBracket_${px > 0 ? 'R' : 'L'}`, [px, 0.095, 0]);
    for (const ty of [0.135, 0.245]) {
      addPart(radGroup, createLathedBeveledCylinder(0.005, 0.012, 0.001, 12), mats.chromeHardware, `MC_Bench_RadBolt_${px > 0 ? 'R' : 'L'}_${Math.round(ty * 100)}`, [px, ty, 0.016], [Math.PI * 0.5, 0, 0]);
    }
  }
  for (let f = 0; f < 3; f++) {
    const fx = -0.105 + f * 0.105;
    addPart(radGroup, createHollowBeveledFrameGeometry(0.096, 0.096, 0.022, 0.012, 0.002, 0.002), mats.polymerBlack, `MC_Bench_FanFrame_${f + 1}`, [fx, 0.19, 0.022]);
    addPart(radGroup, createHollowLathedCylinder(0.040, 0.036, 0.008, 0.001, 20), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, `MC_Bench_FanHalo_${f + 1}`, [fx, 0.19, 0.034], [Math.PI * 0.5, 0, 0], false, false);
    const spinner = new THREE.Group();
    spinner.name = `MC_Fan_Spinner_${f + 1}`;
    spinner.position.set(fx, 0.19, 0.026);
    addPart(spinner, createLathedBeveledCylinder(0.014, 0.014, 0.002, 16), mats.darkAnodizedMetal, `MC_Bench_FanHub_${f + 1}`, [0, 0, -0.007], [Math.PI * 0.5, 0, 0]);
    addPart(spinner, createLathedBeveledCylinder(0.009, 0.003, 0.0008, 16), mats.chromeHardware, `MC_Bench_FanCap_${f + 1}`, [0, 0, 0.006], [Math.PI * 0.5, 0, 0]);
    for (let b = 0; b < 7; b++) {
      const ang = (b / 7) * Math.PI * 2;
      addPart(spinner, createChamferedBoxGeometry(0.0075, 0.031, 0.0028, 0.0009, 1), mats.silverAnodizedAluminum, `MC_Bench_Blade_${f + 1}_${b + 1}`, [Math.cos(ang) * 0.022, Math.sin(ang) * 0.022, 0], [0.38, 0, ang]);
    }
    radGroup.add(spinner);
  }
  root.add(radGroup);

  // 5. Hinged Clear Acrylic Safety Test Guard mounted on twin anodized hinge risers (`MC_Bench_Shield_Hinge`)
  for (const sx of [-0.365, 0.005]) {
    const tag = sx > -0.1 ? 'R' : 'L';
    addPart(desk, createChamferedBoxGeometry(0.022, 0.225, 0.022, 0.002, 1), mats.silverAnodizedAluminum, `MC_Bench_ShieldRiser_${tag}`, [sx, tableH + 0.1125, -0.12]);
    addPart(desk, createLathedBeveledCylinder(0.013, 0.026, 0.0015, 14), mats.chromeHardware, `MC_Bench_ShieldKnuckle_${tag}`, [sx > -0.1 ? sx - 0.013 : sx + 0.013, tableH + 0.225, -0.12], [0, 0, Math.PI * 0.5]);
  }
  const shield = new THREE.Group();
  shield.name = 'MC_Bench_Shield_Hinge';
  shield.position.set(-0.18, tableH + 0.225, -0.12);
  addPart(shield, createHollowBeveledFrameGeometry(0.38, 0.25, 0.012, 0.016, 0.001, 0.002), mats.mcCobaltEnamel, 'MC_Bench_ShieldFrame', [0, 0, 0.125], [Math.PI * 0.5, 0, 0]);
  addPart(shield, createBeveledGlassPanelGeometry(0.35, 0.22, 0.006, 0.001), mats.temperedGlass, 'MC_Bench_ShieldGlass', [0, 0, 0.125], [Math.PI * 0.5, 0, 0], false, false);
  addPart(shield, createChamferedBoxGeometry(0.08, 0.010, 0.020, 0.002, 1), mats.chromeHardware, 'MC_Bench_ShieldTab', [0, 0, 0.254]);
  const openShieldRad = -1.15;
  shield.rotation.x = options.doorOpen ? openShieldRad : 0.04;
  root.add(shield);
  hingedParts.push({ group: shield, axis: 'x', closedRad: 0.04, openRad: openShieldRad, closedPos: shield.position.clone() });
  hingedSet.add(shield);

  explodableParts.push(
    { object: ramGroup, restPos: ramGroup.position.clone(), explodeOffset: new THREE.Vector3(0, 0.16, 0.06) },
    { object: radGroup, restPos: radGroup.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, -0.12) },
  );

  return finalizeBuiltDetroitAsset('kit13_151_microcenter_test_bench', root, hingedParts, explodableParts, hingedSet);
}

/**
 * #152 — Microcenter Exit EAS RFID Security Gate & Portal (1.84 x 2.18 x 0.36m)
 */
function buildMicrocenterEasSecurityGate(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): BuiltDetroitAsset {
  const root = new THREE.Group();
  root.name = 'Kit13_152_Microcenter_EAS_Gate';

  const spanW = 1.84;
  const H = 2.18;
  const postX = 0.78;
  const pedestalH = 1.82;
  const tripped = !options.switchesActive; // switchesActive=true -> Armed Cobalt Blue; false -> Tripped Red Strobe!
  const statusMat = tripped ? mats.ledRedActive : mats.mcCobaltGlow;

  // 1. Twin RFID Pedestals & Anti-Slip Cable Threshold (`MC_EAS_Pedestals_Base`)
  const pedestals = new THREE.Group();
  pedestals.name = 'MC_EAS_Pedestals_Base';
  for (const px of [-postX, postX]) {
    const tag = px > 0 ? 'R' : 'L';
    const side = px > 0 ? 1 : -1;
    // Heavy 4-bolt steel footplate + upright post gussets grounded on y = 0
    addPart(pedestals, createChamferedBoxGeometry(0.24, 0.044, 0.36, 0.005, 2), mats.mcNavySteel, `MC_EAS_FootPlate_${tag}`, [px, 0.022, 0]);
    addPart(pedestals, createChamferedBoxGeometry(0.244, 0.008, 0.364, 0.0015, 1), mats.brushedAluminum, `MC_EAS_FootPlateTrim_${tag}`, [px, 0.009, 0]);
    for (const bx of [-0.075, 0.075]) {
      for (const bz of [-0.14, 0.14]) {
        const bolt = buildHexBolt(mats, `MC_EAS_AnchorBolt_${tag}_${bx > 0 ? 'R' : 'L'}_${bz > 0 ? 'F' : 'B'}`, 0.007, 0.008);
        bolt.position.set(px + bx, 0.044, bz);
        pedestals.add(bolt);
      }
    }

    // Twin sleek brushed aluminum uprights w/ outer cobalt accent inlays + steel collar gussets + tapered transceiver housing
    addPart(pedestals, createChamferedBoxGeometry(0.056, pedestalH, 0.068, 0.006, 3), mats.brushedAluminum, `MC_EAS_PostFront_${tag}`, [px, 0.044 + pedestalH * 0.5, 0.11]);
    addPart(pedestals, createChamferedBoxGeometry(0.056, pedestalH, 0.068, 0.006, 3), mats.brushedAluminum, `MC_EAS_PostRear_${tag}`, [px, 0.044 + pedestalH * 0.5, -0.11]);
    for (const pz of [-0.11, 0.11]) {
      const zTag = pz > 0 ? 'F' : 'B';
      addPart(pedestals, createTrapezoidHoodGeometry(0.076, 0.052, 0.088, 0.80, 0.004), mats.gunRackCharcoalSteel, `MC_EAS_PostCollar_${tag}_${zTag}`, [px, 0.066, pz]);
      addPart(pedestals, createChamferedBoxGeometry(0.006, pedestalH - 0.16, 0.020, 0.001, 1), mats.mcCobaltEnamel, `MC_EAS_PostInlay_${tag}_${zTag}`, [px + side * 0.027, 0.044 + pedestalH * 0.5 + 0.02, pz]);
    }
    // Outer upper beacon edge status lightpipe along the front post edge for aisle-wide alarm visibility
    addPart(pedestals, createChamferedBoxGeometry(0.008, 0.52, 0.014, 0.0015, 1), statusMat, `MC_EAS_OuterStatusBar_${tag}`, [px + side * 0.029, 1.50, 0.11], [0, 0, 0], false, false);
    addPart(pedestals, createTrapezoidHoodGeometry(0.112, 0.18, 0.24, 0.86, 0.006), mats.mcNavySteel, `MC_EAS_TxRxBox_${tag}`, [px, 0.134, 0]);
    // Mount security compliance badge cleanly on the exposed outer transceiver wall & slotted cooling louver below
    addPart(pedestals, createBeveledDecalCardGeometry(0.088, 0.064, 0.0014, 0.0003), mats.mcDockSecurityStickerMat, `MC_EAS_TxRxBadge_${tag}`, [px + side * 0.054, 0.138, 0], [0, side * Math.PI * 0.5, 0]);
    addPart(pedestals, createChamferedBoxGeometry(0.005, 0.012, 0.14, 0.001, 1), mats.gunRackCharcoalSteel, `MC_EAS_TxRxVent_${tag}`, [px + side * 0.055, 0.084, 0]);
    addPart(pedestals, createChamferedBoxGeometry(0.114, 0.012, 0.12, 0.0015, 1), statusMat, `MC_EAS_TxRxLED_${tag}`, [px, 0.19, 0], [0, 0, 0], false, false);
    for (const cy of [0.56, 1.12, 1.66]) {
      addPart(pedestals, createChamferedBoxGeometry(0.036, 0.024, 0.22, 0.003, 2), mats.brushedAluminum, `MC_EAS_CrossBrace_${tag}_${Math.round(cy * 100)}`, [px, cy, 0]);
      for (const bz of [-0.072, 0.072]) {
        const cBolt = buildHexBolt(mats, `MC_EAS_BraceBolt_${tag}_${Math.round(cy * 100)}_${bz > 0 ? 'F' : 'B'}`, 0.0035, 0.003);
        cBolt.rotation.z = -side * Math.PI * 0.5;
        cBolt.position.set(px + side * 0.019, cy, bz);
        pedestals.add(cBolt);
      }
    }
    // Inner walkway security status lightpipe strip
    addPart(pedestals, createChamferedBoxGeometry(0.008, pedestalH - 0.34, 0.012, 0.001, 1), statusMat, `MC_EAS_WalkwayLED_${tag}`, [px - side * 0.029, 0.044 + pedestalH * 0.5 + 0.06, 0.11], [0, 0, 0], false, false);
    addPart(pedestals, createBeveledGlassPanelGeometry(0.16, pedestalH - 0.10, 0.016, 0.004), mats.temperedGlass, `MC_EAS_SensorFin_${tag}`, [px, 0.044 + pedestalH * 0.5, 0], [0, Math.PI * 0.5, 0], false, false);
    // Dual concentric copper RFID induction loop coils + bottom RF tuning coupler module inside acrylic fin
    addPart(pedestals, createHollowBeveledFrameGeometry(0.126, pedestalH - 0.22, 0.006, 0.007, 0.0012, 0.003), mats.copperBusbar, `MC_EAS_RFIDCoil_${tag}`, [px, 0.044 + pedestalH * 0.5, 0], [0, Math.PI * 0.5, 0]);
    addPart(pedestals, createHollowBeveledFrameGeometry(0.084, pedestalH - 0.38, 0.005, 0.005, 0.001, 0.002), mats.copperBusbar, `MC_EAS_RFIDCoilInner_${tag}`, [px, 0.044 + pedestalH * 0.5, 0], [0, Math.PI * 0.5, 0]);
    addPart(pedestals, createChamferedBoxGeometry(0.022, 0.056, 0.088, 0.002, 1), mats.darkAnodizedMetal, `MC_EAS_RFCoupler_${tag}`, [px, 0.245, 0]);
    // Cobalt top pedestal cap collar connecting firmly into overhead RFID header beam
    addPart(pedestals, createChamferedBoxGeometry(0.145, 0.082, 0.305, 0.008, 3), mats.mcCobaltEnamel, `MC_EAS_Cap_${tag}`, [px, 0.044 + pedestalH + 0.04, 0]);
    addPart(pedestals, createChamferedBoxGeometry(0.150, 0.010, 0.310, 0.0015, 1), mats.mcNavySteel, `MC_EAS_CapTrim_${tag}`, [px, 0.044 + pedestalH + 0.004, 0]);
  }
  // Left gate pivot mounting lug + right U-jaw magnetic drop-latch strike receiver w/ armed lock LED + paired IR beam pods
  addPart(pedestals, createChamferedBoxGeometry(0.08, 0.058, 0.058, 0.004, 2), mats.chromeHardware, 'MC_EAS_ArmMountLug', [-postX + 0.032, 0.88, 0.11]);
  addPart(pedestals, createChamferedBoxGeometry(0.032, 0.084, 0.058, 0.003, 2), mats.chromeHardware, 'MC_EAS_ArmCatchBracket', [postX - 0.032, 0.902, 0.11]);
  for (const jz of [-0.020, 0.020]) {
    addPart(pedestals, createChamferedBoxGeometry(0.036, 0.068, 0.012, 0.002, 1), mats.darkAnodizedMetal, `MC_EAS_CatchJaw_${jz > 0 ? 'F' : 'B'}`, [postX - 0.050, 0.902, 0.11 + jz]);
  }
  addPart(pedestals, createLathedBeveledCylinder(0.006, 0.006, 0.001, 14), statusMat, 'MC_EAS_CatchLockLED', [postX - 0.032, 0.930, 0.140], [Math.PI * 0.5, 0, 0], false, false);
  for (const px of [-postX, postX]) {
    const tag = px > 0 ? 'R' : 'L';
    const ix = px > 0 ? px - 0.034 : px + 0.034;
    addPart(pedestals, createTrapezoidHoodGeometry(0.024, 0.048, 0.036, 0.82, 0.003), mats.darkAnodizedMetal, `MC_EAS_IRPod_${tag}`, [ix, 0.88, -0.11]);
    addPart(pedestals, createLathedBeveledCylinder(0.008, 0.008, 0.001, 14), statusMat, `MC_EAS_IRLens_${tag}`, [ix + (px > 0 ? -0.013 : 0.013), 0.88, -0.11], [0, 0, Math.PI * 0.5], false, false);
  }
  if (options.showReferenceContext) {
    addPart(pedestals, createChamferedBoxGeometry(postX * 2, 0.012, 0.24, 0.004, 2), mats.polymerBlack, 'MC_EAS_ThresholdBridge', [0, 0.006, 0]);
    for (let tr = 0; tr < 5; tr++) {
      addPart(pedestals, createChamferedBoxGeometry(postX * 2 - 0.24, 0.003, 0.010, 0.0005, 1), mats.brushedAluminum, `MC_EAS_TreadRib_${tr + 1}`, [0, 0.0122, -0.056 + tr * 0.028]);
    }
    for (const hx of [-postX + 0.128, postX - 0.128]) {
      addPart(pedestals, createChamferedBoxGeometry(0.020, 0.004, 0.22, 0.0008, 1), mats.mcEmberOrange, `MC_EAS_ThresholdEdge_${hx > 0 ? 'R' : 'L'}`, [hx, 0.0125, 0]);
    }
    for (const rz of [-0.145, 0.145]) {
      addPart(pedestals, createAngledWedgeHousingGeometry(postX * 2 - 0.08, 0.010, 0.06, 0.012, 0.0015), mats.gunRackCharcoalSteel, `MC_EAS_ThresholdRamp_${rz > 0 ? 'F' : 'B'}`, [0, 0.005, rz], [0, rz > 0 ? 0 : Math.PI, 0]);
    }
    for (const lz of [-0.092, 0.092]) {
      addPart(pedestals, createChamferedBoxGeometry(postX * 2 - 0.18, 0.006, 0.014, 0.001, 1), statusMat, `MC_EAS_FloorStripLED_${lz > 0 ? 'F' : 'B'}`, [0, 0.0125, lz], [0, 0, 0], false, false);
    }
  }
  root.add(pedestals);

  // 2. Overhead Illuminated RFID Portal Beam (`MC_EAS_Portal_Beam`) + stepped crown + navy/ember/LED end shrouds + siren pod
  const portal = new THREE.Group();
  portal.name = 'MC_EAS_Portal_Beam';
  addPart(portal, createChamferedBoxGeometry(spanW, 0.28, 0.22, 0.008, 3), mats.mcCobaltEnamel, 'MC_EAS_HeaderBeam', [0, H - 0.14, 0]);
  addPart(portal, createChamferedBoxGeometry(spanW + 0.036, 0.024, 0.252, 0.009, 3), mats.mcNavySteel, 'MC_EAS_HeaderCrown', [0, H - 0.006, 0]);
  addPart(portal, createChamferedBoxGeometry(spanW + 0.012, 0.022, 0.232, 0.003, 2), mats.mcEmberOrange, 'MC_EAS_BeamAccent', [0, H - 0.28, 0]);
  for (const side of [-1, 1]) {
    const tag = side > 0 ? 'R' : 'L';
    const cx = side * (spanW * 0.5 - 0.010);
    addPart(portal, createChamferedBoxGeometry(0.032, 0.284, 0.230, 0.005, 2), mats.mcNavySteel, `MC_EAS_HeaderCorner_${tag}`, [cx, H - 0.14, 0]);
    addPart(portal, createChamferedBoxGeometry(0.008, 0.232, 0.128, 0.0015, 1), mats.mcCobaltEnamel, `MC_EAS_HeaderEndInlay_${tag}`, [cx + side * 0.015, H - 0.14, -0.012]);
    addPart(portal, createChamferedBoxGeometry(0.009, 0.232, 0.020, 0.0012, 1), mats.mcEmberOrange, `MC_EAS_HeaderEndStripe_${tag}`, [cx + side * 0.0155, H - 0.14, 0.068]);
    addPart(portal, createChamferedBoxGeometry(0.010, 0.210, 0.012, 0.0015, 1), statusMat, `MC_EAS_HeaderEndLED_${tag}`, [cx + side * 0.016, H - 0.14, 0.094], [0, 0, 0], false, false);
  }
  addPart(portal, createHollowBeveledFrameGeometry(spanW - 0.10, 0.230, 0.010, 0.012, 0.002, 0.004), mats.brushedAluminum, 'MC_EAS_PortalFrontBezel', [0, H - 0.135, 0.110]);
  addPart(portal, createHollowBeveledFrameGeometry(spanW - 0.10, 0.230, 0.010, 0.012, 0.002, 0.004), mats.brushedAluminum, 'MC_EAS_PortalBackBezel', [0, H - 0.135, -0.110], [0, Math.PI, 0]);
  addPart(portal, createBeveledDecalCardGeometry(spanW - 0.12, 0.21, 0.003, 0.0015), mats.mcEasGateSignMat, 'MC_EAS_PortalFrontSign', [0, H - 0.135, 0.111]);
  addPart(portal, createBeveledDecalCardGeometry(spanW - 0.12, 0.21, 0.003, 0.0015), mats.mcEasGateSignMat, 'MC_EAS_PortalBackSign', [0, H - 0.135, -0.111], [0, Math.PI, 0]);
  // Corner hex fasteners on portal bezel + full-width overhead scanner soffit LED bar + central piezo siren pod + twin foot-traffic camera domes
  for (const bx of [-spanW * 0.5 + 0.064, spanW * 0.5 - 0.064]) {
    for (const by of [H - 0.236, H - 0.034]) {
      const bolt = buildHexBolt(mats, `MC_EAS_PortalBolt_${bx > 0 ? 'R' : 'L'}_${by > H - 0.135 ? 'T' : 'B'}`, 0.0045, 0.0045);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(bx, by, 0.1155);
      portal.add(bolt);
    }
  }
  addPart(portal, createChamferedBoxGeometry(spanW - 0.34, 0.010, 0.026, 0.0015, 1), statusMat, 'MC_EAS_SoffitGateLED', [0, H - 0.292, 0], [0, 0, 0], false, false);
  // Central overhead alarm siren speaker housing
  addPart(portal, createTrapezoidHoodGeometry(0.145, 0.022, 0.072, 0.84, 0.003), mats.darkAnodizedMetal, 'MC_EAS_SirenPod', [0, H - 0.298, 0.056], [Math.PI, 0, 0]);
  addPart(portal, createHollowLathedCylinder(0.018, 0.012, 0.006, 0.001, 16), statusMat, 'MC_EAS_SirenRingLED', [0, H - 0.311, 0.056], [0, 0, 0], false, false);
  for (const cx of [-0.38, 0.38]) {
    addPart(portal, createLathedBeveledCylinder(0.026, 0.012, 0.003, 18), mats.darkAnodizedMetal, `MC_EAS_CounterCamBase_${cx > 0 ? 'R' : 'L'}`, [cx, H - 0.298, 0.055]);
    addPart(portal, createLathedBeveledCylinder(0.016, 0.010, 0.006, 16), mats.polymerBlack, `MC_EAS_CounterCamDome_${cx > 0 ? 'R' : 'L'}`, [cx, H - 0.305, 0.055]);
  }
  root.add(portal);

  // 3. Full-Span Swinging Clear Exit Barrier Gate Arm (`MC_ExitGate_Arm_Hinge`) closing flush into right magnetic catch jaw
  const arm = new THREE.Group();
  arm.name = 'MC_ExitGate_Arm_Hinge';
  arm.position.set(-postX + 0.06, 0.88, 0.11);
  const armLen = 1.43;
  addPart(arm, createLathedBeveledCylinder(0.036, 0.10, 0.0035, 22), mats.chromeHardware, 'MC_EAS_ArmPivotHub', [0, -0.05, 0]);
  addPart(arm, createLathedBeveledCylinder(0.022, 0.070, 0.0025, 18), mats.gunRackCharcoalSteel, 'MC_EAS_ArmDamper', [0, -0.12, 0]);
  addPart(arm, createChamferedBoxGeometry(armLen, 0.044, 0.024, 0.006, 3), mats.brushedAluminum, 'MC_EAS_ArmRailTop', [armLen * 0.5, 0.022, 0]);
  addPart(arm, createLathedBeveledCylinder(0.020, 0.018, 0.006, 18), mats.mcEmberOrange, 'MC_EAS_ArmDomeCap', [armLen - 0.004, 0.022, 0], [0, 0, -Math.PI * 0.5]);
  addPart(arm, createChamferedBoxGeometry(0.16, 0.047, 0.027, 0.0035, 2), mats.mcEmberOrange, 'MC_EAS_ArmWarningTip', [armLen - 0.09, 0.022, 0]);
  for (const cx of [0.16, 0.53, 0.90, 1.26]) {
    addPart(arm, createChamferedBoxGeometry(0.036, 0.030, 0.028, 0.003, 2), mats.chromeHardware, `MC_EAS_ArmClamp_${Math.round(cx * 100)}`, [cx, -0.006, 0]);
  }
  addPart(arm, createBeveledGlassPanelGeometry(armLen - 0.08, 0.29, 0.012, 0.004), mats.temperedGlass, 'MC_EAS_ArmAcrylicFin', [armLen * 0.5, -0.145, 0], [0, 0, 0], false, false);
  addPart(arm, createChamferedBoxGeometry(armLen - 0.10, 0.018, 0.018, 0.003, 2), mats.brushedAluminum, 'MC_EAS_ArmRailBottom', [armLen * 0.5, -0.292, 0]);
  addPart(arm, createChamferedBoxGeometry(armLen - 0.28, 0.042, 0.018, 0.003, 2), mats.mcCobaltEnamel, 'MC_EAS_ArmSafetyBar', [armLen * 0.5, -0.140, 0]);
  addPart(arm, createChamferedBoxGeometry(armLen - 0.32, 0.011, 0.020, 0.001, 1), statusMat, 'MC_EAS_ArmEdgeLED', [armLen * 0.5, -0.140, 0], [0, 0, 0], false, false);
  const armOpenRad = -1.48;
  arm.rotation.y = options.doorOpen ? armOpenRad : 0;
  root.add(arm);
  hingedParts.push({ group: arm, axis: 'y', closedRad: 0, openRad: armOpenRad, closedPos: arm.position.clone() });
  hingedSet.add(arm);

  // 4. Strobe Alarm Beacons w/ Protective Chrome Wire Guard Cages mounted on Overhead Portal Crown (`MC_EAS_Beacon_Domes`)
  const beacons = new THREE.Group();
  beacons.name = 'MC_EAS_Beacon_Domes';
  for (const px of [-postX, postX]) {
    const tag = px > 0 ? 'R' : 'L';
    addPart(beacons, createLathedBeveledCylinder(0.044, 0.024, 0.003, 20), mats.darkAnodizedMetal, `MC_EAS_BeaconBase_${tag}`, [px, H - 0.002, 0]);
    addPart(beacons, createHollowLathedCylinder(0.042, 0.034, 0.012, 0.001, 20), mats.chromeHardware, `MC_EAS_BeaconCollar_${tag}`, [px, H + 0.018, 0]);
    addPart(beacons, createLathedBeveledCylinder(0.032, 0.078, 0.006, 20), tripped ? mats.strobeLensRedMat : mats.strobeLensBlueMat, `MC_EAS_BeaconDome_${tag}`, [px, H + 0.020, 0], [0, 0, 0], false, false);
    addPart(beacons, createLathedBeveledCylinder(0.016, 0.052, 0.004, 16), statusMat, `MC_EAS_BeaconCore_${tag}`, [px, H + 0.022, 0], [0, 0, 0], false, false);
    for (const ry of [H + 0.056, H + 0.094]) {
      addPart(beacons, createHollowLathedCylinder(0.041, 0.0375, 0.0045, 0.001, 20), mats.chromeHardware, `MC_EAS_BeaconCageRing_${tag}_${Math.round(ry * 100)}`, [px, ry, 0]);
    }
    for (let s = 0; s < 3; s++) {
      const ang = (s / 3) * Math.PI * 2 + Math.PI * 0.16;
      addPart(beacons, createLathedBeveledCylinder(0.0024, 0.076, 0.0006, 8), mats.chromeHardware, `MC_EAS_BeaconCageStrut_${tag}_${s + 1}`, [px + Math.cos(ang) * 0.039, H + 0.022, Math.sin(ang) * 0.039]);
    }
  }
  root.add(beacons);

  explodableParts.push(
    { object: portal, restPos: portal.position.clone(), explodeOffset: new THREE.Vector3(0, 0.18, 0) },
    { object: beacons, restPos: beacons.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, 0) },
  );

  return finalizeBuiltDetroitAsset('kit13_152_microcenter_eas_security_gate', root, hingedParts, explodableParts, hingedSet);
}

function addCpuRetailBox(
  parent: THREE.Object3D,
  mats: DetroitMaterials,
  name: string,
  pos: [number, number, number],
  rotY = 0,
  accent: 'ryzen' | 'core' = 'ryzen',
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  const trimMat = accent === 'ryzen' ? mats.mcEmberOrange : mats.mcCobaltEnamel;
  const faceMat = accent === 'core' ? mats.mcCoreUltraBoxMat : mats.mcCpuBoxMat;
  addPart(g, createChamferedBoxGeometry(0.145, 0.145, 0.044, 0.003, 2), mats.polymerBlack, `${name}_Core`, [0, 0.0725, 0]);
  addPart(g, createBeveledDecalCardGeometry(0.138, 0.138, 0.002, 0.0005), faceMat, `${name}_FrontArt`, [0, 0.0725, 0.0225]);
  addPart(g, createHollowBeveledFrameGeometry(0.145, 0.145, 0.005, 0.005, 0.0008, 0.002), trimMat, `${name}_FrontTrim`, [0, 0.0725, 0.021]);
  // Colored vertical accent bands along left/right retail box spines
  for (const sx of [-0.0728, 0.0728]) {
    addPart(g, createChamferedBoxGeometry(0.002, 0.132, 0.012, 0.0004, 1), trimMat, `${name}_SideStrip_${sx > 0 ? 'R' : 'L'}`, [sx, 0.0725, 0.006]);
  }
  // Cutaway crystal window showcasing dark/gold PCB substrate and brushed nickel CPU IHS
  addPart(g, createChamferedBoxGeometry(0.050, 0.050, 0.002, 0.0004, 1), mats.darkAnodizedMetal, `${name}_CpuRecess`, [0.028, 0.044, 0.0228]);
  addPart(g, createChamferedBoxGeometry(0.042, 0.042, 0.0024, 0.0006, 1), mats.mcRamPcbGoldMat, `${name}_CpuSubstrate`, [0.028, 0.044, 0.0234]);
  addPart(g, createChamferedBoxGeometry(0.033, 0.033, 0.0030, 0.001, 1), mats.silverAnodizedAluminum, `${name}_CpuIHS`, [0.028, 0.044, 0.0243]);
  addPart(g, createHollowBeveledFrameGeometry(0.056, 0.056, 0.004, 0.004, 0.0008, 0.002), mats.darkAnodizedMetal, `${name}_CpuWindowFrame`, [0.028, 0.044, 0.0248]);
  addPart(g, createBeveledGlassPanelGeometry(0.050, 0.050, 0.0018, 0.0008), mats.blisterPvc, `${name}_CpuBlister`, [0.028, 0.044, 0.0260], [0, 0, 0], false, false);
  // Top retail euro hang tab
  addPart(g, createHollowBeveledFrameGeometry(0.034, 0.012, 0.005, 0.003, 0.0007, 0.0012), mats.chromeHardware, `${name}_HangTab`, [0, 0.148, 0]);
  parent.add(g);
  return g;
}

function addPsuRetailBox(
  parent: THREE.Object3D,
  mats: DetroitMaterials,
  name: string,
  pos: [number, number, number],
  rotY = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  addPart(g, createChamferedBoxGeometry(0.28, 0.19, 0.14, 0.005, 3), mats.polymerBlack, `${name}_Core`, [0, 0.095, 0]);
  addPart(g, createBeveledDecalCardGeometry(0.266, 0.176, 0.002, 0.0006), mats.mcPsuBoxMat, `${name}_Front`, [0, 0.095, 0.0706]);
  addPart(g, createHollowBeveledFrameGeometry(0.278, 0.188, 0.006, 0.006, 0.001, 0.0025), mats.darkAnodizedMetal, `${name}_FrontBezel`, [0, 0.095, 0.0695]);
  addPart(g, createBeveledDecalCardGeometry(0.266, 0.176, 0.002, 0.0006), mats.mcPsuBoxMat, `${name}_Back`, [0, 0.095, -0.0706], [0, Math.PI, 0]);
  for (const sx of [-0.1408, 0.1408]) {
    addPart(g, createChamferedBoxGeometry(0.0025, 0.135, 0.095, 0.0005, 1), mats.darkAnodizedMetal, `${name}_SidePlate_${sx > 0 ? 'R' : 'L'}`, [sx, 0.095, 0]);
    addPart(g, createChamferedBoxGeometry(0.003, 0.016, 0.088, 0.0004, 1), mats.brushedAluminum, `${name}_SideSpec_${sx > 0 ? 'R' : 'L'}`, [sx, 0.145, 0]);
  }
  // Top retail carry handle recess + molded strap
  addPart(g, createHollowBeveledFrameGeometry(0.095, 0.026, 0.004, 0.005, 0.0008, 0.002), mats.darkAnodizedMetal, `${name}_HandleSlot`, [0, 0.1905, 0], [Math.PI * 0.5, 0, 0]);
  addPart(g, createTubularHandleGeometry(0.082, 0.014, 0.0035), mats.polymerBlack, `${name}_CarryHandle`, [0, 0.191, 0], [-Math.PI * 0.5, 0, 0]);
  addPart(g, createChamferedBoxGeometry(0.284, 0.0045, 0.144, 0.001, 1), mats.mcEmberOrange, `${name}_SpiderStrap`, [0, 0.095, 0]);
  parent.add(g);
  return g;
}

/**
 * #153 — Microcenter CPU & Motherboard Combo Island Kiosk (1.42 x 1.88 x 0.72m)
 */
function buildMicrocenterCpuBundleRack(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): BuiltDetroitAsset {
  const root = new THREE.Group();
  root.name = 'Kit13_153_Microcenter_CPU_BundleRack';

  const W = 1.42;
  const H = 1.88;
  const D = 0.72;
  const baseH = 0.48;
  const deckY = baseH + 0.021;
  const lockBarY = 1.445;

  // 1. Cobalt-Navy Island Kiosk Frame & Sloped Bundle Shelves (`MC_Bundle_Island_Frame`)
  const frame = new THREE.Group();
  frame.name = 'MC_Bundle_Island_Frame';

  // Grounded kick plinth w/ brushed aluminum scuff rail & anchor bolts
  addPart(frame, createChamferedBoxGeometry(W - 0.04, 0.07, D - 0.06, 0.004, 2), mats.polymerBlack, 'MC_Bundle_KickPlinth', [0, 0.035, 0]);
  addPart(frame, createChamferedBoxGeometry(W - 0.06, 0.024, 0.008, 0.0015, 1), mats.brushedAluminum, 'MC_Bundle_KickScuffRail', [0, 0.028, (D - 0.06) * 0.5 + 0.002]);
  for (const bx of [-0.58, -0.18, 0.22, 0.58]) {
    const bolt = buildHexBolt(mats, `MC_Bundle_KickBolt_${Math.round(bx * 100)}`, 0.004, 0.003);
    bolt.position.set(bx, 0.028, (D - 0.06) * 0.5 + 0.007);
    bolt.rotation.x = Math.PI * 0.5;
    frame.add(bolt);
  }
  addPart(frame, createChamferedBoxGeometry(W, 0.024, D, 0.004, 2), mats.mcNavySteel, 'MC_Bundle_BottomFloor', [0, 0.082, 0]);

  // Left closed compartment + rear wall + right endwall + brushed vertical front edge corners
  const cabBodyH = baseH - 0.10;
  const cabBodyY = 0.082 + cabBodyH * 0.5;
  addPart(frame, createChamferedBoxGeometry(0.76, cabBodyH, D - 0.04, 0.005, 2), mats.mcCobaltEnamel, 'MC_Bundle_LeftCabBody', [-0.31, cabBodyY, 0]);
  addPart(frame, createChamferedBoxGeometry(W - 0.04, cabBodyH, 0.032, 0.004, 2), mats.mcNavySteel, 'MC_Bundle_BaseRearWall', [0, cabBodyY, -D * 0.5 + 0.028]);
  addPart(frame, createChamferedBoxGeometry(0.030, cabBodyH, D - 0.04, 0.003, 2), mats.mcCobaltEnamel, 'MC_Bundle_RightEndWall', [W * 0.5 - 0.025, cabBodyY, 0]);
  for (const cx of [-W * 0.5 + 0.024, W * 0.5 - 0.024]) {
    addPart(frame, createChamferedBoxGeometry(0.020, cabBodyH, 0.020, 0.003, 2), mats.brushedAluminum, `MC_Bundle_CabCorner_${cx > 0 ? 'R' : 'L'}`, [cx, cabBodyY, D * 0.5 - 0.022]);
  }
  // Proper-aspect BYO Bundle promo placard (640x280 -> 0.58 x 0.254m) framed in beveled aluminum w/ corner hex bolts & cam lock
  addPart(frame, createChamferedBoxGeometry(0.68, 0.30, 0.012, 0.003, 2), mats.mcNavySteel, 'MC_Bundle_LeftFrontTrim', [-0.31, 0.27, D * 0.5 - 0.016]);
  addPart(frame, createHollowBeveledFrameGeometry(0.606, 0.276, 0.012, 0.013, 0.002, 0.004), mats.brushedAluminum, 'MC_Bundle_PromoBezel', [-0.31, 0.27, D * 0.5 - 0.008]);
  addPart(frame, createBeveledDecalCardGeometry(0.58, 0.250, 0.002, 0.0005), mats.mcBundlePromoMat, 'MC_Bundle_FrontDecalBadge', [-0.31, 0.27, D * 0.5 - 0.007]);
  for (const dx of [-0.292, 0.292]) {
    for (const dy of [-0.126, 0.126]) {
      const b = buildHexBolt(mats, `MC_Bundle_PromoBolt_${dx > 0 ? 'R' : 'L'}_${dy > 0 ? 'T' : 'B'}`, 0.004, 0.003);
      b.position.set(-0.31 + dx, 0.27 + dy, D * 0.5 - 0.001);
      b.rotation.x = Math.PI * 0.5;
      frame.add(b);
    }
  }
  const leftDoorLock = buildCamLockAssembly(mats, 'MC_Bundle_LeftCabLock', 0.009, 0.014);
  leftDoorLock.position.set(0.012, 0.27, D * 0.5 - 0.010);
  frame.add(leftDoorLock);
  // Stepped navy reveal molding framing right-side sliding drawer opening
  addPart(frame, createHollowBeveledFrameGeometry(0.596, 0.324, 0.022, 0.018, 0.0025, 0.004), mats.mcNavySteel, 'MC_Bundle_DrawerRevealFrame', [0.36, 0.254, D * 0.5 - 0.030]);

  // Bullnose cool-laminate work & kiosk deck across top of base cabinet
  addPart(frame, createBullnoseCountertopGeometry(W + 0.03, 0.042, D + 0.02, 0.020), mats.mcCoolLaminate, 'MC_Bundle_CounterLedge', [0, baseH, 0.01]);
  addPart(frame, createChamferedBoxGeometry(W + 0.01, 0.014, D - 0.02, 0.002, 1), mats.mcEmberOrange, 'MC_Bundle_CounterTrimStripe', [0, baseH - 0.026, 0.01]);

  // Rear heavy steel uprights, sculpted tapered side end-shroud cheeks & full-height aluminum slatwall channel rails
  const upperH = H - baseH - 0.20;
  const upperMidY = baseH + upperH * 0.5;
  for (const sx of [-W * 0.5 + 0.045, 0, W * 0.5 - 0.045]) {
    addPart(frame, createChamferedBoxGeometry(0.056, upperH, 0.060, 0.004, 2), mats.mcNavySteel, `MC_Bundle_Post_${Math.round(sx * 100)}`, [sx, upperMidY, -0.14]);
  }
  for (const side of [-1, 1] as const) {
    const tag = side > 0 ? 'R' : 'L';
    const ex = side * (W * 0.5 - 0.024);
    addPart(frame, createChamferedBoxGeometry(0.028, upperH, 0.24, 0.004, 2), mats.mcCobaltEnamel, `MC_Bundle_SideCheek_${tag}`, [ex, upperMidY, -0.055]);
    addPart(frame, createAngledWedgeHousingGeometry(0.026, upperH * 0.72, 0.16, 0.024, 0.003), mats.mcNavySteel, `MC_Bundle_SideGusset_${tag}`, [ex, baseH + upperH * 0.36, 0.11]);
    addPart(frame, createChamferedBoxGeometry(0.010, upperH - 0.02, 0.014, 0.002, 1), mats.brushedAluminum, `MC_Bundle_SideEdgeTrim_${tag}`, [ex + side * 0.006, upperMidY, 0.062]);
    addPart(frame, createChamferedBoxGeometry(0.006, upperH * 0.55, 0.008, 0.001, 1), mats.mcEmberOrange, `MC_Bundle_SideStripe_${tag}`, [ex + side * 0.013, upperMidY, -0.02]);
  }
  addPart(frame, createChamferedBoxGeometry(W - 0.08, H - baseH - 0.24, 0.022, 0.002, 1), mats.mcCoolLaminate, 'MC_Bundle_PegboardWall', [0, baseH + (H - baseH - 0.24) * 0.5, -0.105]);
  for (let r = 0; r < 14; r++) {
    const ry = 0.58 + r * 0.078;
    addPart(frame, createChamferedBoxGeometry(W - 0.12, 0.007, 0.006, 0.001, 1), mats.brushedAluminum, `MC_Bundle_SlatRail_${r + 1}`, [0, ry, -0.092]);
  }

  // 2 Display bundle shelves w/ price channel, under-LED, gusset brackets & clear acrylic front security riser lip
  const shelfDefs = [
    { x: -0.22, w: 0.90, y: 0.80, d: 0.36 },
    { x: 0.0, w: 1.30, y: 1.12, d: 0.34 },
  ];
  shelfDefs.forEach((sh, idx) => {
    const cz = -0.095 + sh.d * 0.5;
    const frontZ = cz + sh.d * 0.5;
    addPart(frame, createChamferedBoxGeometry(sh.w, 0.024, sh.d, 0.004, 2), mats.mcNavySteel, `MC_Bundle_Shelf_${idx + 1}`, [sh.x, sh.y, cz]);
    addPart(frame, createBeveledDecalCardGeometry(sh.w - 0.04, 0.022, 0.002, 0.0005), mats.mcPriceStripMat, `MC_Bundle_PriceStrip_${idx + 1}`, [sh.x, sh.y, frontZ + 0.002]);
    // Clear acrylic front retainer lip & chrome clips
    addPart(frame, createBeveledGlassPanelGeometry(sh.w - 0.04, 0.030, 0.004, 0.001), mats.blisterPvc, `MC_Bundle_ShelfRiser_${idx + 1}`, [sh.x, sh.y + 0.024, frontZ - 0.008], [0, 0, 0], false, false);
    for (const cx of [sh.x - sh.w * 0.5 + 0.06, sh.x, sh.x + sh.w * 0.5 - 0.06]) {
      addPart(frame, createChamferedBoxGeometry(0.018, 0.032, 0.012, 0.0015, 1), mats.chromeHardware, `MC_Bundle_RiserClip_${idx + 1}_${Math.round(cx * 100)}`, [cx, sh.y + 0.022, frontZ - 0.008]);
    }
    addPart(frame, createChamferedBoxGeometry(sh.w - 0.08, 0.008, 0.012, 0.001, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_Bundle_ShelfLED_${idx + 1}`, [sh.x, sh.y - 0.015, cz + 0.08], [0, 0, 0], false, false);
    for (const bx of [sh.x - sh.w * 0.5 + 0.04, sh.x + sh.w * 0.5 - 0.04]) {
      addPart(frame, createAngledWedgeHousingGeometry(0.022, 0.064, sh.d - 0.06, 0.028, 0.002), mats.industrialSteelGray, `MC_Bundle_Bracket_${idx + 1}_${bx > sh.x ? 'R' : 'L'}`, [bx, sh.y - 0.042, cz - 0.03], [Math.PI, 0, 0]);
    }
  });

  // Left counter deck staging ESD mat, mini bundle wedge placard, barcode scanner puck & PartPicker cable grommet
  addPart(frame, createHollowBeveledFrameGeometry(0.56, 0.34, 0.008, 0.012, 0.0015, 0.004), mats.brushedAluminum, 'MC_Bundle_DeckMatTrim', [-0.30, deckY + 0.003, 0.14], [Math.PI * 0.5, 0, 0]);
  addPart(frame, createChamferedBoxGeometry(0.54, 0.005, 0.32, 0.0015, 1), mats.mcEsdFoam, 'MC_Bundle_DeckEsdMat', [-0.30, deckY + 0.0025, 0.14]);
  const deckSign = new THREE.Group();
  deckSign.name = 'MC_Bundle_DeckMiniPlacard';
  deckSign.position.set(0.07, deckY, 0.21);
  deckSign.rotation.y = -0.18;
  const dsSlope = Math.atan2(0.056 - 0.008, 0.056);
  addPart(deckSign, createAngledWedgeHousingGeometry(0.135, 0.056, 0.056, 0.008, 0.0025), mats.mcCobaltEnamel, 'MC_Bundle_DeckSignBody', [0, 0.028, 0]);
  addPart(deckSign, createChamferedBoxGeometry(0.124, 0.050, 0.0025, 0.0008, 1), mats.mcNavySteel, 'MC_Bundle_DeckSignBezel', [0, 0.032, 0.011], [-dsSlope, 0, 0]);
  addPart(deckSign, createBeveledDecalCardGeometry(0.116, 0.044, 0.0015, 0.0004), mats.mcBundlePromoMat, 'MC_Bundle_DeckSignArt', [0, 0.0335, 0.0128], [-dsSlope, 0, 0]);
  frame.add(deckSign);
  // Desktop omni barcode price-scanner puck beside PartPicker kiosk
  const scanX = 0.22;
  const scanZ = 0.18;
  addPart(frame, createLathedBeveledCylinder(0.036, 0.016, 0.003, 18), mats.darkAnodizedMetal, 'MC_Bundle_ScannerBase', [scanX, deckY, scanZ]);
  addPart(frame, createAngledWedgeHousingGeometry(0.056, 0.072, 0.050, 0.024, 0.004), mats.polymerBlack, 'MC_Bundle_ScannerHead', [scanX, deckY + 0.048, scanZ - 0.004]);
  addPart(frame, createBeveledGlassPanelGeometry(0.038, 0.038, 0.004, 0.001), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, 'MC_Bundle_ScannerWindow', [scanX, deckY + 0.054, scanZ + 0.015], [-0.34, 0, 0], false, false);
  addPart(frame, createCurvedWireGeometry([[scanX, deckY + 0.014, scanZ - 0.022], [scanX + 0.05, deckY + 0.008, scanZ - 0.10], [0.44, deckY + 0.008, -0.02]], 0.0032, 12), mats.polymerBlack, 'MC_Bundle_ScannerCable');

  // Angled Custom PC PartPicker Interactive Touchscreen Kiosk + deck power grommet & braided wire
  const kioskX = 0.44;
  const kioskZ = 0.14;
  addPart(frame, createLathedBeveledCylinder(0.056, 0.016, 0.003, 20), mats.darkAnodizedMetal, 'MC_Bundle_KioskFoot', [kioskX, deckY, kioskZ]);
  addPart(frame, createLathedBeveledCylinder(0.022, 0.007, 0.002, 18), mats.brushedAluminum, 'MC_Bundle_DeckGrommet', [kioskX, deckY, -0.02]);
  addPart(frame, createLathedBeveledCylinder(0.014, 0.009, 0.001, 16), mats.polymerBlack, 'MC_Bundle_DeckGrommetCore', [kioskX, deckY, -0.02]);
  addPart(frame, createCurvedWireGeometry([[kioskX, baseH + 0.18, kioskZ - 0.055], [kioskX, baseH + 0.08, 0.02], [kioskX, deckY + 0.006, -0.02]], 0.0048, 14), mats.mcCobaltEnamel, 'MC_Bundle_KioskDataCable');
  addPart(frame, createAngledWedgeHousingGeometry(0.11, 0.19, 0.12, 0.055, 0.005), mats.mcNavySteel, 'MC_Bundle_KioskPedestal', [kioskX, baseH + 0.12, kioskZ - 0.01]);
  const scrGroup = new THREE.Group();
  scrGroup.name = 'MC_Bundle_PartPickerTerminal';
  scrGroup.position.set(kioskX, baseH + 0.25, kioskZ + 0.01);
  scrGroup.rotation.x = -0.52;
  addPart(scrGroup, createChamferedBoxGeometry(0.32, 0.23, 0.024, 0.005, 3), mats.polymerBlack, 'MC_Bundle_KioskChassis', [0, 0, 0]);
  addPart(scrGroup, createHollowBeveledFrameGeometry(0.322, 0.232, 0.010, 0.014, 0.0025, 0.006), mats.mcCobaltEnamel, 'MC_Bundle_KioskBezel', [0, 0, 0.012]);
  addPart(scrGroup, createBeveledDecalCardGeometry(0.292, 0.202, 0.002, 0.001), options.switchesActive ? mats.mcPartPickerScreenMat : mats.polymerBlack, 'MC_Bundle_KioskScreen', [0, 0, 0.014]);
  frame.add(scrGroup);

  // Overhead Illuminated CPU + MOBO Marquee Header Canopy + soffit LED strip + twin aisle end-fins
  const headerH = 0.22;
  const headerY = H - headerH * 0.5;
  addPart(frame, createChamferedBoxGeometry(W + 0.02, headerH, 0.42, 0.008, 3), mats.mcCobaltEnamel, 'MC_Bundle_HeaderBox', [0, headerY, -0.04]);
  addPart(frame, createChamferedBoxGeometry(W + 0.046, 0.022, 0.448, 0.010, 3), mats.mcNavySteel, 'MC_Bundle_CrownCap', [0, H - 0.004, -0.04]);
  addPart(frame, createChamferedBoxGeometry(W + 0.024, 0.016, 0.424, 0.0025, 2), mats.mcEmberOrange, 'MC_Bundle_HeaderAccent', [0, H - headerH + 0.008, -0.04]);
  addPart(frame, createChamferedBoxGeometry(W - 0.14, 0.010, 0.026, 0.002, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_Bundle_SoffitLED', [0, H - headerH - 0.002, 0.08], [0, 0, 0], false, false);
  for (const side of [-1, 1] as const) {
    addPart(frame, createChamferedBoxGeometry(0.018, headerH - 0.03, 0.14, 0.003, 2), mats.brushedAluminum, `MC_Bundle_HeaderFin_${side > 0 ? 'R' : 'L'}`, [side * (W * 0.5 + 0.018), headerY, 0.04]);
    addPart(frame, createChamferedBoxGeometry(0.008, headerH - 0.07, 0.016, 0.0015, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_Bundle_HeaderFinLED_${side > 0 ? 'R' : 'L'}`, [side * (W * 0.5 + 0.025), headerY, 0.095], [0, 0, 0], false, false);
  }
  addPart(frame, createHollowBeveledFrameGeometry(W - 0.036, headerH - 0.028, 0.010, 0.014, 0.0025, 0.005), mats.brushedAluminum, 'MC_Bundle_HeaderBezel', [0, headerY + 0.004, 0.171]);
  addPart(frame, createBeveledDecalCardGeometry(W - 0.06, headerH - 0.052, 0.003, 0.0015), options.switchesActive ? mats.mcCpuHeaderMat : mats.mcNavySteel, 'MC_Bundle_HeaderSign', [0, headerY + 0.004, 0.172]);
  for (const lx of [-W * 0.5 + 0.056, W * 0.5 - 0.056]) {
    const tag = lx > 0 ? 'R' : 'L';
    addPart(frame, createChamferedBoxGeometry(0.022, 0.028, 0.18, 0.003, 2), mats.mcNavySteel, `MC_Bundle_LockArm_${tag}`, [lx, lockBarY, -0.02]);
  }
  // Chrome pivot barrel knuckle (left) & steel catch bumper lug (right)
  addPart(frame, createLathedBeveledCylinder(0.014, 0.034, 0.002, 16), mats.chromeHardware, 'MC_Bundle_LockPivotKnuckle', [-W * 0.5 + 0.056, lockBarY, 0.048], [Math.PI * 0.5, 0, 0]);
  addPart(frame, createChamferedBoxGeometry(0.028, 0.038, 0.026, 0.003, 2), mats.chromeHardware, 'MC_Bundle_LockCatchLug', [W * 0.5 - 0.056, lockBarY, 0.066]);

  // 2. Hinged Anti-Theft Peg Lockbar (`MC_Bundle_CpuLockBar_Hinge`) raised to mid-CPU face
  const lockBar = new THREE.Group();
  lockBar.name = 'MC_Bundle_CpuLockBar_Hinge';
  lockBar.position.set(-W * 0.5 + 0.056, lockBarY, 0.065);
  addPart(lockBar, createChamferedBoxGeometry(W - 0.11, 0.022, 0.022, 0.003, 2), mats.mcEmberOrange, 'MC_Bundle_SecurityBar', [(W - 0.11) * 0.5, 0, 0]);
  addPart(lockBar, createChamferedBoxGeometry(W - 0.16, 0.006, 0.004, 0.001, 1), mats.brushedAluminum, 'MC_Bundle_SecurityBarStripe', [(W - 0.11) * 0.5, 0, 0.011]);
  const barLock = buildCamLockAssembly(mats, 'MC_Bundle_BarCamLock', 0.010, 0.016);
  barLock.position.set(W - 0.14, 0, 0.010);
  lockBar.add(barLock);
  const openBarRad = 0.88;
  lockBar.rotation.z = options.doorOpen ? openBarRad : 0;
  root.add(lockBar);
  hingedParts.push({ group: lockBar, axis: 'z', closedRad: 0, openRad: openBarRad, closedPos: lockBar.position.clone() });
  hingedSet.add(lockBar);

  // 3. Sliding Lower CPU & RAM Overstock Drawer (`MC_Bundle_OverstockDrawer_Hinge`) + Telescopic Side Slide Rails
  for (const [rx, rw] of [[0.090, 0.048], [0.642, 0.068]] as const) {
    addPart(frame, createChamferedBoxGeometry(rw, 0.024, 0.44, 0.002, 1), mats.chromeHardware, `MC_Bundle_DrawerSlideRail_${rx > 0.3 ? 'R' : 'L'}`, [rx, 0.19, 0.08]);
  }
  root.add(frame);

  const drawer = new THREE.Group();
  drawer.name = 'MC_Bundle_OverstockDrawer_Hinge';
  const drawerClosedPos = new THREE.Vector3(0.36, 0.25, 0.06);
  drawer.position.copy(drawerClosedPos);
  addPart(drawer, createChamferedBoxGeometry(0.56, 0.28, 0.024, 0.004, 2), mats.mcCobaltEnamel, 'MC_Bundle_DrawerFace', [0, 0, 0.245]);
  addPart(drawer, createHollowBeveledFrameGeometry(0.52, 0.24, 0.007, 0.008, 0.0015, 0.003), mats.brushedAluminum, 'MC_Bundle_DrawerFaceTrim', [0, 0, 0.256]);
  addPart(drawer, createTubularHandleGeometry(0.18, 0.022, 0.0055), mats.chromeHardware, 'MC_Bundle_DrawerPull', [0, 0.04, 0.258]);
  // Brushed aluminum magnetic SKU tag holder left of handle
  addPart(drawer, createHollowBeveledFrameGeometry(0.11, 0.036, 0.006, 0.006, 0.001, 0.002), mats.brushedAluminum, 'MC_Bundle_DrawerSkuFrame', [-0.175, 0.04, 0.258]);
  addPart(drawer, createBeveledDecalCardGeometry(0.098, 0.024, 0.0015, 0.0004), mats.mcPriceStripMat, 'MC_Bundle_DrawerSkuCard', [-0.175, 0.04, 0.2585]);
  const dLock = buildCamLockAssembly(mats, 'MC_Bundle_DrawerLock', 0.010, 0.018);
  dLock.position.set(0.20, 0.04, 0.254);
  drawer.add(dLock);
  addPart(drawer, createChamferedBoxGeometry(0.52, 0.016, 0.46, 0.002, 1), mats.darkAnodizedMetal, 'MC_Bundle_DrawerTray', [0, -0.132, 0.01]);
  for (const sx of [-0.253, 0.253]) {
    addPart(drawer, createChamferedBoxGeometry(0.014, 0.16, 0.46, 0.002, 1), mats.darkAnodizedMetal, `MC_Bundle_DrawerSide_${sx > 0 ? 'R' : 'L'}`, [sx, -0.06, 0.01]);
    for (const bz of [-0.12, 0.04, 0.18]) {
      const b = buildHexBolt(mats, `MC_Bundle_DrawerBolt_${sx > 0 ? 'R' : 'L'}_${Math.round(bz * 100)}`, 0.0035, 0.0025);
      b.position.set(sx + (sx > 0 ? 0.008 : -0.008), -0.06, bz);
      b.rotation.z = sx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      drawer.add(b);
    }
  }
  addPart(drawer, createChamferedBoxGeometry(0.52, 0.16, 0.014, 0.002, 1), mats.darkAnodizedMetal, 'MC_Bundle_DrawerBack', [0, -0.06, -0.215]);
  if (options.showReferenceContext) {
    addCpuRetailBox(drawer, mats, 'Lootable_Bundle_DrawerCPU_1', [-0.14, -0.124, 0.08], 0.04, 'ryzen');
    addCpuRetailBox(drawer, mats, 'Lootable_Bundle_DrawerCPU_2', [0.06, -0.124, 0.08], -0.06, 'core');
    const drRam = buildDdr5RetailBoxProp(mats, 'Lootable_Bundle_DrawerRAM', 'ddr5_8000', options.switchesActive, true);
    drRam.position.set(0.18, -0.124, -0.08);
    drawer.add(drRam);
  }
  const drawerSlide = new THREE.Vector3(0, 0, 0.28);
  if (options.doorOpen) drawer.position.copy(drawerClosedPos).add(drawerSlide);
  root.add(drawer);
  hingedParts.push({
    group: drawer,
    axis: 'y',
    closedRad: 0,
    openRad: 0,
    closedPos: drawerClosedPos.clone(),
    openSlideOffset: drawerSlide,
  });
  hingedSet.add(drawer);

  // 4. Stocked Combo Deals: Hanging CPU Pegs, Mobo + RAM + CPU Bundle Tiers & Deck Showcase (`Lootable_Bundle_Stock`)
  const stock = new THREE.Group();
  stock.name = 'Lootable_Bundle_Stock';
  if (options.showReferenceContext) {
    // Upper pegboard row (5 alternating Ryzen 9 orange / Core Ultra 9 cobalt CPU jewel boxes w/ slatwall peg backplates)
    const cpuXs = [-0.50, -0.25, 0.0, 0.25, 0.50];
    cpuXs.forEach((cx, idx) => {
      addPart(stock, createChamferedBoxGeometry(0.036, 0.044, 0.008, 0.0015, 1), mats.chromeHardware, `MC_Bundle_PegPlate_${idx + 1}`, [cx, 1.54, -0.090]);
      addPart(stock, createChamferedBoxGeometry(0.006, 0.006, 0.17, 0.001, 1), mats.chromeHardware, `MC_Bundle_Peg_${idx + 1}`, [cx, 1.54, -0.01]);
      addPart(stock, createChamferedBoxGeometry(0.016, 0.018, 0.014, 0.002, 1), mats.mcEmberOrange, `MC_Bundle_PegStop_${idx + 1}`, [cx, 1.545, 0.072]);
      addCpuRetailBox(stock, mats, `Lootable_Bundle_PegCPU_${idx + 1}`, [cx, 1.39, 0.01], 0, idx % 2 === 0 ? 'ryzen' : 'core');
    });

    // Mid shelf (y = 1.132): 3 Side-by-side Microcenter Combo Stacks (ATX Motherboard + DDR5 Kit)
    for (let b = 0; b < 3; b++) {
      const bx = -0.44 + b * 0.44;
      addMoboRetailBox(stock, mats, `Lootable_Bundle_Mobo_${b + 1}`, [bx - 0.05, 1.132, -0.01], 0.03);
      const ramKit = buildDdr5RetailBoxProp(mats, `Lootable_Bundle_KitRAM_${b + 1}`, b === 1 ? 'ddr5_128' : 'ddr5_8000', options.switchesActive, true);
      ramKit.position.set(bx + 0.14, 1.132, 0.08);
      ramKit.rotation.y = -0.14;
      stock.add(ramKit);
    }

    // Lower shelf (y = 0.812): Ryzen + Core Ultra + ATX Mobo bundle row
    addCpuRetailBox(stock, mats, 'Lootable_Bundle_LowCPU_1', [-0.50, 0.812, 0.05], 0.06, 'ryzen');
    addCpuRetailBox(stock, mats, 'Lootable_Bundle_LowCPU_2', [-0.32, 0.812, 0.05], -0.04, 'core');
    addMoboRetailBox(stock, mats, 'Lootable_Bundle_LowMobo', [0.02, 0.812, 0.02], -0.05);

    // Counter deck ESD mat promo trio (Ryzen 9 + Core Ultra 9 + NVMe SSD seated at deckY + 0.005)
    addCpuRetailBox(stock, mats, 'Lootable_Bundle_DeckCPU_1', [-0.44, deckY + 0.005, 0.14], 0.14, 'ryzen');
    addCpuRetailBox(stock, mats, 'Lootable_Bundle_DeckCPU_2', [-0.26, deckY + 0.005, 0.12], -0.08, 'core');
    const deckSsd = addSsdRetailBox(stock, mats, 'Lootable_Bundle_DeckSSD_1', [-0.11, deckY + 0.005, 0.15]);
    deckSsd.rotation.y = -0.18;
  }
  root.add(stock);

  explodableParts.push(
    { object: frame, restPos: frame.position.clone(), explodeOffset: new THREE.Vector3(0, 0, -0.08) },
    { object: stock, restPos: stock.position.clone(), explodeOffset: new THREE.Vector3(0, 0.08, 0.18) },
    { object: drawer, restPos: drawerClosedPos.clone(), explodeOffset: new THREE.Vector3(0, 0.04, 0.30) },
  );

  return finalizeBuiltDetroitAsset('kit13_153_microcenter_cpu_bundle_display', root, hingedParts, explodableParts, hingedSet);
}

/**
 * #154 — Custom Liquid-Cooled Gaming PC & Case Display Podium (0.86 x 1.50 x 0.70m)
 */
function buildMicrocenterPcCasePodium(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): BuiltDetroitAsset {
  const root = new THREE.Group();
  root.name = 'Kit13_154_Microcenter_PC_Showcase';

  const W = 0.86;
  const D = 0.70;
  const pedH = 0.90;

  // 1. Dual-Tier Cobalt Retail Showcase Pedestal (`MC_PCShowcase_Podium_Base`)
  const podium = new THREE.Group();
  podium.name = 'MC_PCShowcase_Podium_Base';
  addPart(podium, createChamferedBoxGeometry(W - 0.04, 0.07, D - 0.04, 0.004, 2), mats.polymerBlack, 'MC_PCPod_KickPlinth', [0, 0.035, 0]);
  addPart(podium, createChamferedBoxGeometry(W - 0.06, 0.024, 0.008, 0.0015, 1), mats.brushedAluminum, 'MC_PCPod_KickScuffBar', [0, 0.028, (D - 0.04) * 0.5 + 0.002]);
  for (const bx of [-0.32, 0, 0.32]) {
    const bolt = buildHexBolt(mats, `MC_PCPod_KickBolt_${Math.round(bx * 100)}`, 0.004, 0.003);
    bolt.position.set(bx, 0.028, (D - 0.04) * 0.5 + 0.007);
    bolt.rotation.x = Math.PI * 0.5;
    podium.add(bolt);
  }
  addPart(podium, createChamferedBoxGeometry(W, 0.030, D, 0.004, 2), mats.mcNavySteel, 'MC_PCPod_LowDeck', [0, 0.085, 0]);
  addPart(podium, createBeveledDecalCardGeometry(W - 0.14, 0.022, 0.002, 0.0005), mats.mcPriceStripMat, 'MC_PCPod_LowPriceRail', [0, 0.086, D * 0.5 + 0.002]);

  // Lower merchandise showcase alcove walls + overhead LED bar + front chrome retainer safety bar
  for (const sx of [-W * 0.5 + 0.032, W * 0.5 - 0.032]) {
    const tag = sx > 0 ? 'R' : 'L';
    const side = sx > 0 ? 1 : -1;
    addPart(podium, createChamferedBoxGeometry(0.064, 0.44, D - 0.02, 0.004, 2), mats.mcCobaltEnamel, `MC_PCPod_SideWall_${tag}`, [sx, 0.32, 0]);
    // Recessed dark-navy slatted acoustic/vent grille inset along outer podium sides
    addPart(podium, createHollowBeveledFrameGeometry(0.46, 0.62, 0.010, 0.016, 0.002, 0.004), mats.mcNavySteel, `MC_PCPod_SideInsetFrame_${tag}`, [sx + side * 0.031, 0.48, 0], [0, side * Math.PI * 0.5, 0]);
    addPart(podium, createChamferedBoxGeometry(0.006, 0.58, 0.42, 0.001, 1), mats.darkAnodizedMetal, `MC_PCPod_SideInsetBack_${tag}`, [sx + side * 0.030, 0.48, 0]);
    for (let s = 0; s < 6; s++) {
      const lz = -0.175 + s * 0.070;
      addPart(podium, createChamferedBoxGeometry(0.010, 0.56, 0.018, 0.002, 1), mats.mcNavySteel, `MC_PCPod_SideLouver_${tag}_${s + 1}`, [sx + side * 0.034, 0.48, lz]);
    }
  }
  addPart(podium, createChamferedBoxGeometry(W - 0.04, 0.44, 0.036, 0.004, 2), mats.mcNavySteel, 'MC_PCPod_BackWall', [0, 0.32, -D * 0.5 + 0.028]);
  addPart(podium, createChamferedBoxGeometry(W - 0.16, 0.010, 0.020, 0.0015, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_PCPod_AlcoveLED', [0, 0.534, 0.16], [0, 0, 0], false, false);
  // Chrome horizontal alcove retainer guard bar anchored into left & right alcove sidewalls
  addPart(podium, createLathedBeveledCylinder(0.007, W - 0.11, 0.0015, 14), mats.chromeHardware, 'MC_PCPod_AlcoveGuardBar', [-(W - 0.11) * 0.5, 0.21, D * 0.5 - 0.036], [0, 0, -Math.PI * 0.5]);
  for (const gx of [-W * 0.5 + 0.064, W * 0.5 - 0.064]) {
    addPart(podium, createLathedBeveledCylinder(0.014, 0.010, 0.002, 14), mats.darkAnodizedMetal, `MC_PCPod_GuardFlange_${gx > 0 ? 'R' : 'L'}`, [gx - (gx > 0 ? 0.010 : 0), 0.21, D * 0.5 - 0.036], [0, 0, -Math.PI * 0.5]);
  }

  addPart(podium, createChamferedBoxGeometry(W, 0.34, D, 0.006, 2), mats.mcCobaltEnamel, 'MC_PCPod_UpperPedestal', [0, 0.71, 0]);
  addPart(podium, createChamferedBoxGeometry(W + 0.02, 0.036, D + 0.02, 0.006, 2), mats.mcCoolLaminate, 'MC_PCPod_TopCap', [0, pedH - 0.018, 0]);
  addPart(podium, createChamferedBoxGeometry(W + 0.01, 0.014, D + 0.01, 0.002, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_PCPod_UnderGlowStrip', [0, pedH - 0.044, 0], [0, 0, 0], false, false);

  // Full-height brushed aluminum vertical corner extrusions (front & rear)
  for (const cx of [-W * 0.5 + 0.014, W * 0.5 - 0.014]) {
    for (const cz of [-D * 0.5 + 0.014, D * 0.5 - 0.012]) {
      addPart(podium, createChamferedBoxGeometry(0.026, 0.785, 0.026, 0.004, 2), mats.brushedAluminum, `MC_PCPod_Corner_${cx > 0 ? 'R' : 'L'}_${cz > 0 ? 'F' : 'B'}`, [cx, 0.492, cz]);
    }
  }

  // Front upper pedestal accent fascia: ember orange trim strip + brushed bezel + crisp 768x288 showcase placard + corner bolts
  addPart(podium, createChamferedBoxGeometry(W - 0.06, 0.014, 0.012, 0.002, 1), mats.mcEmberOrange, 'MC_PCPod_FrontAccentBar', [0, 0.822, D * 0.5 + 0.002]);
  addPart(podium, createHollowBeveledFrameGeometry(0.568, 0.214, 0.012, 0.013, 0.002, 0.004), mats.brushedAluminum, 'MC_PCPod_FrontBadgeFrame', [0, 0.684, D * 0.5 + 0.004]);
  addPart(podium, createBeveledDecalCardGeometry(0.544, 0.190, 0.003, 0.001), options.switchesActive ? mats.mcPcShowcasePlacardMat : mats.mcNavySteel, 'MC_PCPod_FrontBadgeCard', [0, 0.684, D * 0.5 + 0.005]);
  for (const dx of [-0.274, 0.274]) {
    for (const dy of [-0.097, 0.097]) {
      const bolt = buildHexBolt(mats, `MC_PCPod_PlacardBolt_${dx > 0 ? 'R' : 'L'}_${dy > 0 ? 'T' : 'B'}`, 0.004, 0.003);
      bolt.position.set(dx, 0.684 + dy, D * 0.5 + 0.011);
      bolt.rotation.x = Math.PI * 0.5;
      podium.add(bolt);
    }
  }

  // Stepped chamfered dark-navy display plinth w/ cobalt LED edge wrap & 4 corner aluminum clamping cleats
  const pcX = -0.05;
  const pcZ = -0.02;
  addPart(podium, createChamferedBoxGeometry(0.47, 0.018, 0.59, 0.005, 2), mats.mcNavySteel, 'MC_PCPod_PC_PlinthPad', [pcX, pedH + 0.009, pcZ]);
  addPart(podium, createChamferedBoxGeometry(0.476, 0.006, 0.596, 0.0015, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_PCPod_PC_PlinthLED', [pcX, pedH + 0.019, pcZ], [0, 0, 0], false, false);
  addPart(podium, createChamferedBoxGeometry(0.43, 0.009, 0.56, 0.003, 2), mats.brushedAluminum, 'MC_PCPod_PC_PlinthTrim', [pcX, pedH + 0.024, pcZ]);
  for (const kx of [-0.185, 0.185]) {
    for (const kz of [-0.265, 0.265]) {
      addPart(podium, createChamferedBoxGeometry(0.036, 0.014, 0.024, 0.002, 1), mats.chromeHardware, `MC_PCPod_PlinthCleat_${kx > 0 ? 'R' : 'L'}_${kz > 0 ? 'F' : 'B'}`, [pcX + kx, pedH + 0.028, pcZ + kz]);
    }
  }

  // Rear podium deck cable grommet + DisplayPort & AC power cords + anti-theft security tether lock puck
  addPart(podium, createLathedBeveledCylinder(0.024, 0.008, 0.002, 18), mats.brushedAluminum, 'MC_PCPod_RearGrommet', [pcX - 0.04, pedH, -0.325]);
  addPart(podium, createLathedBeveledCylinder(0.016, 0.010, 0.001, 14), mats.polymerBlack, 'MC_PCPod_RearGrommetCore', [pcX - 0.04, pedH, -0.325]);
  addPart(podium, createLathedBeveledCylinder(0.020, 0.014, 0.003, 18), mats.chromeHardware, 'MC_PCPod_TetherPuck', [0.27, pedH, -0.20]);
  addPart(podium, createCurvedWireGeometry([[pcX + 0.145, pedH + 0.11, pcZ - 0.255], [0.21, pedH + 0.06, -0.27], [0.27, pedH + 0.012, -0.20]], 0.0032, 14), mats.industrialSteelGray, 'MC_PCPod_SecurityTether');

  // Front-right angled spec placard wedge stand
  const placard = new THREE.Group();
  placard.name = 'MC_PCPod_PlacardGroup';
  placard.position.set(0.295, pedH, 0.22);
  placard.rotation.y = -0.28;
  const pSlope = Math.atan2(0.068 - 0.010, 0.062);
  addPart(placard, createAngledWedgeHousingGeometry(0.165, 0.062, 0.068, 0.010, 0.003), mats.mcCobaltEnamel, 'MC_PCPod_PlacardBase', [0, 0.031, 0]);
  addPart(placard, createChamferedBoxGeometry(0.148, 0.052, 0.003, 0.001, 1), mats.mcNavySteel, 'MC_PCPod_PlacardBezel', [0, 0.031 + Math.sin(pSlope) * 0.002, 0.004 + Math.cos(pSlope) * 0.002], [-pSlope, 0, 0]);
  addPart(placard, createBeveledDecalCardGeometry(0.138, 0.044, 0.0015, 0.0003), mats.mcPcShowcasePlacardMat, 'MC_PCPod_PlacardCard', [0, 0.031 + Math.sin(pSlope) * 0.004, 0.004 + Math.cos(pSlope) * 0.004], [-pSlope, 0, 0]);
  podium.add(placard);
  root.add(podium);

  // 2. Upscaled Custom Dual-Chamber Panoramic Gaming PC (`MC_PCShowcase_Tower_Chassis`)
  const pc = new THREE.Group();
  pc.name = 'MC_PCShowcase_Tower_Chassis';
  const pcBaseY = pedH + 0.026;
  const cW = 0.33;
  const cH = 0.57;
  const cD = 0.52;
  pc.position.set(pcX, pcBaseY, pcZ);

  // Machined aluminum chassis feet + bottom floor + PSU chamber shroud + accent LED strip & badge
  for (const fx of [-cW * 0.5 + 0.036, cW * 0.5 - 0.036]) {
    for (const fz of [-cD * 0.5 + 0.048, cD * 0.5 - 0.048]) {
      addPart(pc, createLathedBeveledCylinder(0.022, 0.018, 0.0025, 18), mats.chromeHardware, `MC_PCCase_Foot_${fx > 0 ? 'R' : 'L'}_${fz > 0 ? 'F' : 'B'}`, [fx, 0, fz]);
    }
  }
  addPart(pc, createChamferedBoxGeometry(cW, 0.024, cD, 0.004, 2), mats.darkAnodizedMetal, 'MC_PCCase_FloorPlate', [0, 0.026, 0]);
  addPart(pc, createChamferedBoxGeometry(cW - 0.02, 0.102, cD - 0.02, 0.004, 2), mats.polymerBlack, 'MC_PCCase_PSUShroud', [0, 0.086, 0]);
  addPart(pc, createChamferedBoxGeometry(0.005, 0.008, cD - 0.08, 0.001, 1), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, 'MC_PCCase_PsuLedStrip', [cW * 0.5 - 0.012, 0.128, 0], [0, 0, 0], false, false);
  addPart(pc, createHollowBeveledFrameGeometry(0.155, 0.056, 0.004, 0.005, 0.001, 0.002), mats.brushedAluminum, 'MC_PCCase_PsuBadgeFrame', [cW * 0.5 - 0.011, 0.078, -0.06], [0, Math.PI * 0.5, 0]);
  addPart(pc, createBeveledDecalCardGeometry(0.145, 0.046, 0.0015, 0.0004), mats.mcPcShowcasePlacardMat, 'MC_PCCase_PsuBadgeCard', [cW * 0.5 - 0.010, 0.078, -0.06], [0, Math.PI * 0.5, 0]);

  // Top plate, magnetic honeycomb vent mesh filter w/ pull tab & front-top I/O panel (power ring, USB-C, 2x USB-A)
  addPart(pc, createChamferedBoxGeometry(cW, 0.024, cD, 0.005, 2), mats.darkAnodizedMetal, 'MC_PCCase_TopPlate', [0, cH - 0.012, 0]);
  addPart(pc, createHollowBeveledFrameGeometry(cW - 0.072, cD - 0.105, 0.005, 0.008, 0.001, 0.003), mats.brushedAluminum, 'MC_PCCase_TopMeshRim', [-0.008, cH + 0.001, -0.012], [Math.PI * 0.5, 0, 0]);
  addPart(pc, createChamferedBoxGeometry(cW - 0.086, 0.004, cD - 0.12, 0.001, 1), mats.knurledSteelDark, 'MC_PCCase_TopMesh', [-0.008, cH + 0.001, -0.012]);
  addPart(pc, createChamferedBoxGeometry(0.038, 0.005, 0.014, 0.001, 1), mats.mcEmberOrange, 'MC_PCCase_TopFilterTab', [-0.008, cH + 0.003, -cD * 0.5 + 0.042]);
  // Top-right I/O strip
  addPart(pc, createLathedBeveledCylinder(0.0085, 0.004, 0.001, 16), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, 'MC_PCCase_PowerBtn', [cW * 0.5 - 0.032, cH, cD * 0.5 - 0.036], [0, 0, 0], false, false);
  addPart(pc, createChamferedBoxGeometry(0.010, 0.004, 0.005, 0.0006, 1), mats.chromeHardware, 'MC_PCCase_UsbC', [cW * 0.5 - 0.064, cH, cD * 0.5 - 0.036]);
  for (const ux of [-0.090, -0.114]) {
    addPart(pc, createChamferedBoxGeometry(0.014, 0.004, 0.007, 0.0006, 1), mats.mcCobaltEnamel, `MC_PCCase_UsbA_${Math.round(-ux * 100)}`, [cW * 0.5 + ux, cH, cD * 0.5 - 0.036]);
  }

  // Dual-chamber solid cable-management bulkhead tray positioned cleanly inside panoramic window
  const trayX = -cW * 0.5 + 0.088;
  const moboZ = -0.072;
  addPart(pc, createChamferedBoxGeometry(0.022, cH - 0.03, cD, 0.004, 2), mats.darkAnodizedMetal, 'MC_PCCase_RightPanel', [-cW * 0.5 + 0.011, cH * 0.5 + 0.005, 0]);
  addPart(pc, createChamferedBoxGeometry(0.012, cH - 0.05, cD - 0.05, 0.002, 1), mats.mcNavySteel, 'MC_PCCase_DualChamberWall', [trayX - 0.010, cH * 0.5 + 0.005, -0.005]);
  addPart(pc, createChamferedBoxGeometry(0.070, 0.018, cD - 0.06, 0.002, 1), mats.darkAnodizedMetal, 'MC_PCCase_ChamberBrace', [-cW * 0.5 + 0.048, 0.30, -0.01]);
  addPart(pc, createChamferedBoxGeometry(cW - 0.02, cH - 0.03, 0.022, 0.004, 2), mats.darkAnodizedMetal, 'MC_PCCase_RearWall', [0, cH * 0.5 + 0.005, -cD * 0.5 + 0.011]);
  // Inner upper panoramic glass rim ambient RGB LED strip illuminating showcase hardware
  addPart(pc, createChamferedBoxGeometry(0.008, 0.008, cD - 0.08, 0.001, 1), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, 'MC_PCCase_TopCoveLED', [cW * 0.5 - 0.026, cH - 0.028, 0], [0, 0, 0], false, false);
  addPart(pc, createCurvedWireGeometry([[-0.03, 0.085, -cD * 0.5], [-0.04, 0.055, -0.305], [-0.04, -0.020, -0.305]], 0.0055, 14), mats.polymerBlack, 'MC_PCCase_RearAcCord');
  addPart(pc, createCurvedWireGeometry([[0.01, 0.215, -cD * 0.5], [-0.02, 0.14, -0.31], [-0.036, -0.020, -0.305]], 0.0038, 14), mats.mcCobaltEnamel, 'MC_PCCase_RearDpCord');

  // Front panoramic corner bezel glass
  addPart(pc, createHollowBeveledFrameGeometry(cW, cH - 0.03, 0.018, 0.022, 0.002, 0.004), mats.darkAnodizedMetal, 'MC_PCCase_FrontBezel', [0, cH * 0.5 + 0.005, cD * 0.5 - 0.009]);
  addPart(pc, createBeveledGlassPanelGeometry(cW - 0.044, cH - 0.074, 0.008, 0.002), mats.temperedGlass, 'MC_PCCase_FrontGlass', [0, cH * 0.5 + 0.005, cD * 0.5 - 0.009], [0, 0, 0], false, false);

  // Full ATX Motherboard w/ anodized I/O shroud, brushed VRM heatsinks, PCH fin block & dual armored M.2 heatsinks
  addPart(pc, createChamferedBoxGeometry(0.010, 0.32, 0.255, 0.002, 1), mats.polymerBlack, 'MC_PCCase_MoboPCB', [trayX, 0.328, moboZ]);
  addPart(pc, createBeveledDecalCardGeometry(0.244, 0.308, 0.0015, 0.0004), mats.pcMotherboardPcbMat, 'MC_PCCase_MoboArt', [trayX + 0.006, 0.328, moboZ], [0, Math.PI * 0.5, 0]);
  addPart(pc, createChamferedBoxGeometry(0.032, 0.13, 0.036, 0.003, 2), mats.darkAnodizedMetal, 'MC_PCCase_IoArmor', [trayX + 0.016, 0.368, moboZ - 0.102]);
  addPart(pc, createChamferedBoxGeometry(0.024, 0.12, 0.026, 0.002, 1), mats.silverAnodizedAluminum, 'MC_PCCase_VrmRear', [trayX + 0.014, 0.368, moboZ - 0.078]);
  addPart(pc, createChamferedBoxGeometry(0.024, 0.026, 0.108, 0.002, 1), mats.silverAnodizedAluminum, 'MC_PCCase_VrmTop', [trayX + 0.014, 0.448, moboZ - 0.004]);
  addPart(pc, createChamferedBoxGeometry(0.016, 0.068, 0.078, 0.002, 2), mats.brushedAluminum, 'MC_PCCase_PchHeatsink', [trayX + 0.011, 0.218, moboZ + 0.078]);
  for (const my of [0.286, 0.248]) {
    addPart(pc, createChamferedBoxGeometry(0.012, 0.022, 0.095, 0.0015, 1), mats.silverAnodizedAluminum, `MC_PCCase_M2Shield_${Math.round(my * 100)}`, [trayX + 0.009, my, moboZ - 0.008]);
  }

  // Top 360mm liquid radiator + 3 mounted underside RGB cooling fans (halos angled cleanly into showcase view)
  addPart(pc, createChamferedBoxGeometry(0.128, 0.034, 0.36, 0.003, 2), mats.darkAnodizedMetal, 'MC_PCCase_Top360Rad', [0.022, cH - 0.040, -0.01]);
  for (let tf = 0; tf < 3; tf++) {
    const fz = -0.125 + tf * 0.115;
    addPart(pc, createHollowBeveledFrameGeometry(0.106, 0.106, 0.022, 0.012, 0.002, 0.002), mats.polymerBlack, `MC_PCCase_TopFanFrame_${tf + 1}`, [0.022, cH - 0.068, fz], [Math.PI * 0.5, 0, 0]);
    addPart(pc, createHollowLathedCylinder(0.045, 0.040, 0.007, 0.001, 20), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, `MC_PCCase_TopFanHalo_${tf + 1}`, [0.022, cH - 0.082, fz], [0, 0, 0], false, false);
    addPart(pc, createLathedBeveledCylinder(0.016, 0.014, 0.002, 14), mats.darkAnodizedMetal, `MC_PCCase_TopFanHub_${tf + 1}`, [0.022, cH - 0.075, fz]);
  }

  // Rear 120mm RGB exhaust fan on inner rear wall
  addPart(pc, createHollowBeveledFrameGeometry(0.108, 0.108, 0.022, 0.012, 0.002, 0.002), mats.polymerBlack, 'MC_PCCase_RearFanFrame', [0.032, 0.375, -cD * 0.5 + 0.034]);
  addPart(pc, createHollowLathedCylinder(0.044, 0.040, 0.006, 0.001, 20), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_PCCase_RearFanHalo', [0.032, 0.375, -cD * 0.5 + 0.046], [Math.PI * 0.5, 0, 0], false, false);
  addPart(pc, createLathedBeveledCylinder(0.015, 0.014, 0.002, 14), mats.darkAnodizedMetal, 'MC_PCCase_RearFanHub', [0.032, 0.375, -cD * 0.5 + 0.028], [Math.PI * 0.5, 0, 0]);
  for (let b = 0; b < 5; b++) {
    const ang = (b / 5) * Math.PI * 2;
    addPart(pc, createChamferedBoxGeometry(0.009, 0.036, 0.003, 0.001, 1), mats.silverAnodizedAluminum, `MC_PCCase_RearFanBlade_${b + 1}`, [0.032 + Math.cos(ang) * 0.023, 0.375 + Math.sin(ang) * 0.023, -cD * 0.5 + 0.036], [0.35, 0, ang]);
  }

  // Prominent Circular LCD AIO CPU waterblock pump head (34°C telemetry dial) + chrome compression fittings + braided tubes
  addPart(pc, createLathedBeveledCylinder(0.045, 0.040, 0.0035, 28), mats.darkAnodizedMetal, 'MC_PCCase_AIOBlock', [trayX + 0.008, 0.368, moboZ - 0.008], [0, 0, -Math.PI * 0.5]);
  addPart(pc, createHollowLathedCylinder(0.042, 0.035, 0.006, 0.0012, 24), mats.chromeHardware, 'MC_PCCase_AIOBezel', [trayX + 0.045, 0.368, moboZ - 0.008], [0, 0, -Math.PI * 0.5]);
  addPart(pc, createHollowLathedCylinder(0.037, 0.032, 0.005, 0.0008, 24), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, 'MC_PCCase_AIORing', [trayX + 0.048, 0.368, moboZ - 0.008], [0, 0, -Math.PI * 0.5], false, false);
  addPart(pc, new THREE.CircleGeometry(0.033, 28), options.switchesActive ? mats.mcAioLcdScreenMat : mats.polymerBlack, 'MC_PCCase_AIOLcdDial', [trayX + 0.051, 0.368, moboZ - 0.008], [0, Math.PI * 0.5, 0], false, false);
  for (const [tz, rx, rz, idx] of [[moboZ + 0.015, 0.010, 0.122, 1], [moboZ + 0.030, 0.034, 0.136, 2]] as const) {
    addPart(pc, createLathedBeveledCylinder(0.0085, 0.014, 0.0015, 12), mats.chromeHardware, `MC_PCCase_PumpFit_${idx}`, [trayX + 0.032, 0.334, tz - 0.005], [Math.PI * 0.5, 0, 0]);
    addPart(pc, createLathedBeveledCylinder(0.0085, 0.016, 0.0015, 12), mats.chromeHardware, `MC_PCCase_RadFit_${idx}`, [rx, cH - 0.068, rz]);
  }
  addPart(pc, createAioCoolerTubeGeometry([trayX + 0.032, 0.336, moboZ + 0.022], [0.024, 0.312, 0.068], [0.038, 0.422, 0.124], [0.010, cH - 0.056, 0.122], 0.0072), mats.polymerBlack, 'MC_PCCase_AIOTube_1');
  addPart(pc, createAioCoolerTubeGeometry([trayX + 0.032, 0.324, moboZ + 0.036], [0.046, 0.296, 0.084], [0.058, 0.406, 0.138], [0.034, cH - 0.056, 0.136], 0.0072), mats.polymerBlack, 'MC_PCCase_AIOTube_2');

  // Braided RGB Strimer 24-pin ATX motherboard cable + 8-pin EPS top cable
  addPart(pc, createCurvedWireGeometry([[trayX + 0.012, 0.348, moboZ + 0.120], [trayX + 0.054, 0.348, moboZ + 0.156], [trayX + 0.002, 0.338, moboZ + 0.184]], 0.0085, 12), mats.consoleWhiteShell, 'MC_PCCase_AtX24Cable');
  addPart(pc, createCurvedWireGeometry([[trayX + 0.016, 0.361, moboZ + 0.120], [trayX + 0.058, 0.361, moboZ + 0.156], [trayX + 0.006, 0.351, moboZ + 0.184]], 0.0038, 12), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, 'MC_PCCase_StrimerGlow_1');
  addPart(pc, createCurvedWireGeometry([[trayX + 0.016, 0.335, moboZ + 0.120], [trayX + 0.058, 0.335, moboZ + 0.156], [trayX + 0.006, 0.325, moboZ + 0.184]], 0.0038, 12), options.switchesActive ? mats.rgbMagentaGlow : mats.ledDimIdle, 'MC_PCCase_StrimerGlow_2');
  addPart(pc, createCurvedWireGeometry([[trayX + 0.012, 0.460, moboZ - 0.072], [trayX + 0.032, 0.488, moboZ - 0.075], [trayX - 0.004, 0.506, moboZ - 0.072]], 0.0055, 10), mats.polymerBlack, 'MC_PCCase_Eps8Cable');

  // Vertical-mount Flagship Triple-Fan RTX GPU sitting cleanly atop PSU shroud riser bracket (fans facing +X glass)
  addPart(pc, createChamferedBoxGeometry(0.058, 0.024, 0.15, 0.002, 1), mats.darkAnodizedMetal, 'MC_PCCase_GpuRiser', [0.024, 0.148, -0.02]);
  addTripleFanGpuCard(pc, mats, 'MC_PCCase_FlagshipGPU', [0.026, 0.222, -0.01], [Math.PI * 0.5, 0, -Math.PI * 0.5], options.switchesActive);
  addPart(pc, createCurvedWireGeometry([[0.048, 0.278, 0.028], [0.088, 0.245, 0.046], [0.072, 0.165, 0.042], [0.042, 0.132, 0.028]], 0.0062, 14), mats.polymerBlack, 'MC_PCCase_Gpu12Vhpwr');
  for (const [cx, cy, cz, idx] of [[0.082, 0.236, 0.045, 1], [0.072, 0.180, 0.042, 2]] as const) {
    addPart(pc, createChamferedBoxGeometry(0.018, 0.008, 0.020, 0.001, 1), mats.brushedAluminum, `MC_PCCase_CableComb_${idx}`, [cx, cy, cz]);
  }

  // 3 Spinning Front RGB Intake Fans (`MC_PCCase_Fan_1..3`, oriented with local Z facing forward inside front glass chamber)
  for (let f = 0; f < 3; f++) {
    const fy = 0.178 + f * 0.118;
    addPart(pc, createHollowBeveledFrameGeometry(0.108, 0.108, 0.022, 0.012, 0.002, 0.002), mats.polymerBlack, `MC_PCCase_FanFrame_${f + 1}`, [0.010, fy, cD * 0.5 - 0.042]);
    addPart(pc, createHollowLathedCylinder(0.045, 0.040, 0.007, 0.001, 22), options.switchesActive ? mats.rgbMagentaGlow : mats.ledDimIdle, `MC_PCCase_FanHalo_${f + 1}`, [0.010, fy, cD * 0.5 - 0.031], [Math.PI * 0.5, 0, 0], false, false);
    const fanSpin = new THREE.Group();
    fanSpin.name = `MC_PCCase_Fan_${f + 1}`;
    fanSpin.position.set(0.010, fy, cD * 0.5 - 0.040);
    addPart(fanSpin, createLathedBeveledCylinder(0.015, 0.014, 0.002, 16), mats.darkAnodizedMetal, `MC_PCCase_FanHub_${f + 1}`, [0, 0, -0.007], [Math.PI * 0.5, 0, 0]);
    for (let b = 0; b < 5; b++) {
      const ang = (b / 5) * Math.PI * 2;
      addPart(fanSpin, createChamferedBoxGeometry(0.009, 0.036, 0.003, 0.001, 1), mats.silverAnodizedAluminum, `MC_PCCase_FanBlade_${f + 1}_${b + 1}`, [Math.cos(ang) * 0.023, Math.sin(ang) * 0.023, 0], [0.35, 0, ang]);
    }
    pc.add(fanSpin);
  }
  root.add(pc);

  // 3. Hinged Panoramic Tempered-Glass Left Door (`MC_PCShowcase_GlassPanel_Hinge`)
  const glassDoor = new THREE.Group();
  glassDoor.name = 'MC_PCShowcase_GlassPanel_Hinge';
  glassDoor.position.set(pcX + cW * 0.5 - 0.009, pcBaseY + cH * 0.5 + 0.005, pcZ - cD * 0.5 + 0.02);
  addPart(glassDoor, createHollowBeveledFrameGeometry(cD - 0.04, cH - 0.03, 0.016, 0.020, 0.002, 0.004), mats.darkAnodizedMetal, 'MC_PCPanel_Frame', [0, 0, (cD - 0.04) * 0.5], [0, Math.PI * 0.5, 0]);
  addPart(glassDoor, createBeveledGlassPanelGeometry(cD - 0.08, cH - 0.07, 0.008, 0.002), mats.temperedGlass, 'MC_PCPanel_Glass', [0, 0, (cD - 0.04) * 0.5], [0, Math.PI * 0.5, 0], false, false);
  for (const hy of [-cH * 0.34, cH * 0.34]) {
    addPart(glassDoor, createLathedBeveledCylinder(0.008, 0.026, 0.0012, 14), mats.chromeHardware, `MC_PCPanel_Hinge_${hy > 0 ? 'T' : 'B'}`, [0.004, hy - 0.013, 0]);
  }
  addPart(glassDoor, createLathedBeveledCylinder(0.0095, 0.015, 0.0015, 16), mats.chromeHardware, 'MC_PCPanel_ThumbLatch', [0.008, 0, cD - 0.072], [0, 0, -Math.PI * 0.5]);
  const openPanelRad = 1.75;
  glassDoor.rotation.y = options.doorOpen ? openPanelRad : 0;
  root.add(glassDoor);
  hingedParts.push({ group: glassDoor, axis: 'y', closedRad: 0, openRad: openPanelRad, closedPos: glassDoor.position.clone() });
  hingedSet.add(glassDoor);

  // 4. Lootable Internal DDR5 RAM Array + Lower Merch Bay Cartons (`MC_PCShowcase_Internal_Loot`)
  const loot = new THREE.Group();
  loot.name = 'MC_PCShowcase_Internal_Loot';
  // 4 slotted glowing RGB DDR5 sticks plugged into front-of-CPU ATX DIMM sockets cleanly clear of rear VRM & AIO tubes
  addPart(loot, createChamferedBoxGeometry(0.014, 0.142, 0.054, 0.001, 1), mats.darkAnodizedMetal, 'MC_PCCase_DimmSlots', [pcX + trayX + 0.006, pcBaseY + 0.368, pcZ + moboZ + 0.072]);
  const ramVars: RamStickVariant[] = ['cyan', 'magenta', 'cyan', 'magenta'];
  for (let d = 0; d < 4; d++) {
    const dimm = buildDdr5RamStickProp(mats, `Lootable_PC_DDR5_${d + 1}`, ramVars[d], options.switchesActive);
    dimm.position.set(pcX + trayX + 0.012, pcBaseY + 0.368, pcZ + moboZ + 0.054 + d * 0.012);
    dimm.rotation.set(0, Math.PI * 0.5, -Math.PI * 0.5);
    loot.add(dimm);
  }
  if (options.showReferenceContext) {
    // Lower pedestal display alcove stock (y = 0.10): 1000W Modular PSU Carton + Boxed ATX PC Case w/ waybill & grip cutouts + DDR5-8000 Kit
    addPsuRetailBox(loot, mats, 'Lootable_Podium_PSU_Box', [-0.18, 0.10, 0.04], 0.06);
    addPart(loot, createChamferedBoxGeometry(0.28, 0.36, 0.28, 0.005, 2), mats.cardboardCarton, 'Lootable_Podium_CaseCarton', [0.18, 0.28, -0.02]);
    addPart(loot, createChamferedBoxGeometry(0.055, 0.006, 0.284, 0.001, 1), mats.tapeTan, 'MC_PCPod_CaseTape', [0.18, 0.461, -0.02]);
    addPart(loot, createBeveledDecalCardGeometry(0.24, 0.18, 0.002, 0.0005), mats.mcCartonStampMat, 'MC_PCPod_CaseLabel', [0.18, 0.24, 0.122]);
    addPart(loot, createBeveledDecalCardGeometry(0.11, 0.075, 0.002, 0.0004), mats.mcPalletWaybillMat, 'MC_PCPod_CaseWaybill', [0.245, 0.395, 0.122]);
    for (const hx of [0.039, 0.321]) {
      addPart(loot, createChamferedBoxGeometry(0.004, 0.024, 0.088, 0.006, 2), mats.polymerBlack, `MC_PCPod_CaseGrip_${hx > 0.2 ? 'R' : 'L'}`, [hx, 0.36, -0.02]);
    }
    const lowRam = buildDdr5RetailBoxProp(mats, 'Lootable_Podium_RAM_Kit', 'ddr5_8000', options.switchesActive, true);
    lowRam.position.set(-0.18, 0.29, 0.04);
    lowRam.rotation.y = -0.10;
    loot.add(lowRam);
  }
  root.add(loot);

  explodableParts.push(
    { object: pc, restPos: pc.position.clone(), explodeOffset: new THREE.Vector3(0, 0.16, 0) },
    { object: loot, restPos: loot.position.clone(), explodeOffset: new THREE.Vector3(0.14, 0.08, 0.12) },
  );

  return finalizeBuiltDetroitAsset('kit13_154_microcenter_pc_case_podium', root, hingedParts, explodableParts, hingedSet);
}

/**
 * #155 — Ultrawide OLED Gaming Monitor & Peripherals Wall Bay (1.62 x 1.98 x 0.64m)
 */
function buildMicrocenterMonitorArcadeBay(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): BuiltDetroitAsset {
  const root = new THREE.Group();
  root.name = 'Kit13_155_Microcenter_MonitorWall';

  const W = 1.62;
  const H = 1.98;
  const D = 0.64;
  const cabH = 0.74;

  // 1. Cobalt-Navy Display Wall & Lockable Base Carcass (`MC_MonBay_Wall_Carcass`)
  const carcass = new THREE.Group();
  carcass.name = 'MC_MonBay_Wall_Carcass';

  addPart(carcass, createChamferedBoxGeometry(W - 0.04, 0.07, D - 0.06, 0.004, 2), mats.polymerBlack, 'MC_MonBay_KickPlinth', [0, 0.035, 0]);
  addPart(carcass, createChamferedBoxGeometry(W - 0.06, 0.024, 0.008, 0.0015, 1), mats.brushedAluminum, 'MC_MonBay_KickScuffStrip', [0, 0.028, (D - 0.06) * 0.5 + 0.002]);
  for (const bx of [-0.66, -0.22, 0.22, 0.66]) {
    const bolt = buildHexBolt(mats, `MC_MonBay_KickBolt_${Math.round(bx * 100)}`, 0.004, 0.003);
    bolt.position.set(bx, 0.028, (D - 0.06) * 0.5 + 0.007);
    bolt.rotation.x = Math.PI * 0.5;
    carcass.add(bolt);
  }

  // Hollow lower overstock cabinet shell (bottom deck, left/right/back walls, center mullion, aluminum corner trims)
  const cabShellH = cabH - 0.12;
  const cabShellY = 0.085 + cabShellH * 0.5;
  addPart(carcass, createChamferedBoxGeometry(W, 0.030, D - 0.02, 0.004, 2), mats.mcNavySteel, 'MC_MonBay_CabFloor', [0, 0.085, 0]);
  for (const sx of [-W * 0.5 + 0.030, W * 0.5 - 0.030]) {
    const tag = sx > 0 ? 'R' : 'L';
    addPart(carcass, createChamferedBoxGeometry(0.060, cabShellH, D - 0.02, 0.004, 2), mats.mcCobaltEnamel, `MC_MonBay_CabSide_${tag}`, [sx, cabShellY, 0]);
    addPart(carcass, createChamferedBoxGeometry(0.018, cabShellH, 0.018, 0.003, 2), mats.brushedAluminum, `MC_MonBay_CabCorner_${tag}`, [sx + (sx > 0 ? 0.022 : -0.022), cabShellY, D * 0.5 - 0.014]);
  }
  addPart(carcass, createChamferedBoxGeometry(W - 0.04, cabShellH, 0.036, 0.004, 2), mats.mcNavySteel, 'MC_MonBay_CabBack', [0, cabShellY, -D * 0.5 + 0.028]);
  addPart(carcass, createChamferedBoxGeometry(0.040, cabShellH, 0.040, 0.003, 2), mats.mcNavySteel, 'MC_MonBay_CabMullion', [0, cabShellY, D * 0.5 - 0.030]);

  // Bullnose cool-laminate peripherals demo counter deck
  addPart(carcass, createBullnoseCountertopGeometry(W + 0.02, 0.044, D + 0.02, 0.020), mats.mcCoolLaminate, 'MC_MonBay_CounterTop', [0, cabH - 0.022, 0]);
  addPart(carcass, createChamferedBoxGeometry(W + 0.01, 0.014, D - 0.01, 0.002, 1), mats.mcEmberOrange, 'MC_MonBay_CounterStripe', [0, cabH - 0.046, 0]);

  // Rear Display Wall Uprights + Architectural Vertical Acoustic Baffle Slats + Side Canopy Gussets + Cobalt Lightbars
  const wallH = H - cabH - 0.22;
  const wallMidY = cabH + wallH * 0.5;
  for (const px of [-W * 0.5 + 0.042, 0, W * 0.5 - 0.042]) {
    addPart(carcass, createChamferedBoxGeometry(0.058, wallH, 0.062, 0.004, 2), mats.mcNavySteel, `MC_MonBay_Post_${Math.round(px * 100)}`, [px, wallMidY, -0.20]);
  }
  addPart(carcass, createChamferedBoxGeometry(W - 0.10, wallH - 0.02, 0.026, 0.003, 1), mats.mcNavySteel, 'MC_MonBay_BackPanel', [0, wallMidY, -0.175]);
  // 18 crisp dark-anodized vertical architectural acoustic baffle slats across feature wall
  const slatCount = 18;
  for (let s = 0; s < slatCount; s++) {
    const sx = -0.68 + (s / (slatCount - 1)) * 1.36;
    addPart(carcass, createChamferedBoxGeometry(0.020, wallH - 0.04, 0.010, 0.002, 1), mats.darkAnodizedMetal, `MC_MonBay_AcousticSlat_${s + 1}`, [sx, wallMidY, -0.160]);
  }
  for (const side of [-1, 1] as const) {
    const tag = side > 0 ? 'R' : 'L';
    const lx = side * (W * 0.5 - 0.072);
    addPart(carcass, createChamferedBoxGeometry(0.012, wallH - 0.06, 0.014, 0.002, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_MonBay_WallLED_${tag}`, [lx, wallMidY, -0.152], [0, 0, 0], false, false);
    addPart(carcass, createChamferedBoxGeometry(0.026, wallH, 0.16, 0.004, 2), mats.mcCobaltEnamel, `MC_MonBay_WallCheek_${tag}`, [side * (W * 0.5 - 0.024), wallMidY, -0.135]);
    addPart(carcass, createChamferedBoxGeometry(0.010, wallH - 0.02, 0.012, 0.002, 1), mats.brushedAluminum, `MC_MonBay_WallCheekTrim_${tag}`, [side * (W * 0.5 - 0.016), wallMidY, -0.055]);
    // Angled steel canopy suspension gussets beneath marquee sides
    addPart(carcass, createAngledWedgeHousingGeometry(0.022, 0.16, 0.22, 0.032, 0.003), mats.industrialSteelGray, `MC_MonBay_CanopyGusset_${tag}`, [side * (W * 0.5 - 0.042), H - 0.30, -0.09], [Math.PI, 0, 0]);
  }
  // Full-width yellow spec price strip across wall waist + 3 angled mini spec tag cards below the 3 monitors
  addPart(carcass, createChamferedBoxGeometry(W - 0.14, 0.036, 0.012, 0.002, 1), mats.darkAnodizedMetal, 'MC_MonBay_WallRailBacking', [0, cabH + 0.22, -0.156]);
  addPart(carcass, createBeveledDecalCardGeometry(W - 0.16, 0.028, 0.003, 0.0008), mats.mcPriceStripMat, 'MC_MonBay_WallPriceRail', [0, cabH + 0.22, -0.149]);
  for (const [tx, tag] of [[-0.56, 'L'], [0, 'C'], [0.56, 'R']] as const) {
    addPart(carcass, createChamferedBoxGeometry(0.115, 0.056, 0.006, 0.0015, 1), mats.mcCobaltEnamel, `MC_MonBay_SpecTag_${tag}`, [tx, cabH + 0.22, -0.140], [-0.26, 0, 0]);
    addPart(carcass, createBeveledDecalCardGeometry(0.102, 0.044, 0.0015, 0.0003), mats.mcPriceStripMat, `MC_MonBay_SpecTagArt_${tag}`, [tx, cabH + 0.221, -0.136], [-0.26, 0, 0]);
  }

  // Overhead Illuminated QD-OLED Marquee Header Canopy + soffit downlight LED + side brushed accent caps
  const headerH = 0.22;
  const headerY = H - headerH * 0.5;
  addPart(carcass, createChamferedBoxGeometry(W + 0.02, headerH, 0.36, 0.008, 3), mats.mcCobaltEnamel, 'MC_MonBay_HeaderBox', [0, headerY, -0.08]);
  addPart(carcass, createChamferedBoxGeometry(W + 0.046, 0.022, 0.386, 0.010, 3), mats.mcNavySteel, 'MC_MonBay_CrownCap', [0, H - 0.004, -0.08]);
  addPart(carcass, createChamferedBoxGeometry(W + 0.024, 0.016, 0.364, 0.0025, 2), mats.mcEmberOrange, 'MC_MonBay_HeaderAccent', [0, H - headerH + 0.008, -0.08]);
  addPart(carcass, createChamferedBoxGeometry(W - 0.14, 0.010, 0.026, 0.002, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_MonBay_SoffitLED', [0, H - headerH - 0.002, 0.02], [0, 0, 0], false, false);
  for (const side of [-1, 1] as const) {
    addPart(carcass, createChamferedBoxGeometry(0.016, headerH - 0.036, 0.12, 0.003, 2), mats.brushedAluminum, `MC_MonBay_HeaderCap_${side > 0 ? 'R' : 'L'}`, [side * (W * 0.5 + 0.016), headerY, 0.01]);
  }
  addPart(carcass, createHollowBeveledFrameGeometry(W - 0.036, headerH - 0.028, 0.010, 0.014, 0.0025, 0.005), mats.brushedAluminum, 'MC_MonBay_HeaderBezel', [0, headerY + 0.004, 0.101]);
  addPart(carcass, createBeveledDecalCardGeometry(W - 0.06, headerH - 0.052, 0.003, 0.0015), options.switchesActive ? mats.mcMonitorHeaderMat : mats.mcNavySteel, 'MC_MonBay_HeaderSign', [0, headerY + 0.004, 0.102]);
  root.add(carcass);

  // 2. Curved 34" QD-OLED Ultrawide + Flanking 27" 360Hz Fast-IPS Monitors (`MC_MonBay_Monitors_Rig`)
  const monRig = new THREE.Group();
  monRig.name = 'MC_MonBay_Monitors_Rig';
  const railY = cabH + 0.49;
  addPart(monRig, createChamferedBoxGeometry(W - 0.24, 0.040, 0.034, 0.004, 2), mats.darkAnodizedMetal, 'MC_MonBay_VesaRail', [0, railY, -0.145]);
  for (const bx of [-0.62, -0.22, 0.22, 0.62]) {
    const bolt = buildHexBolt(mats, `MC_MonBay_RailBolt_${Math.round(bx * 100)}`, 0.0045, 0.003);
    bolt.position.set(bx, railY, -0.127);
    bolt.rotation.x = Math.PI * 0.5;
    monRig.add(bolt);
  }

  const bendAlongCurve = (geo: THREE.BufferGeometry, curveR = 1.45) => {
    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setZ(i, z + curveR * (1 - Math.cos(x / curveR)));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  };
  const uwGroup = new THREE.Group();
  uwGroup.name = 'MC_MonBay_UltrawideCenter';
  uwGroup.position.set(0, railY + 0.02, -0.095);
  // Dual-link cylindrical chrome VESA clamp collar & swivel knuckle
  addPart(uwGroup, createChamferedBoxGeometry(0.11, 0.11, 0.022, 0.004, 2), mats.darkAnodizedMetal, 'MC_MonBay_CenterVesaPlate', [0, -0.015, -0.016]);
  addPart(uwGroup, createLathedBeveledCylinder(0.024, 0.056, 0.003, 18), mats.chromeHardware, 'MC_MonBay_CenterArm', [0, -0.02, -0.062], [Math.PI * 0.5, 0, 0]);
  addPart(uwGroup, createHollowLathedCylinder(0.032, 0.026, 0.016, 0.002, 16), mats.brushedAluminum, 'MC_MonBay_CenterCollar', [0, -0.02, -0.044], [Math.PI * 0.5, 0, 0]);
  // Rear ambient cyan/magenta bias-light ring behind the curved OLED panel
  addPart(uwGroup, createHollowLathedCylinder(0.125, 0.112, 0.010, 0.002, 28), options.switchesActive ? mats.rgbMagentaGlow : mats.ledDimIdle, 'MC_UW_RearBiasHalo', [0, 0, -0.018], [Math.PI * 0.5, 0, 0], false, false);
  addPart(uwGroup, createChamferedBoxGeometry(0.54, 0.012, 0.010, 0.002, 1), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, 'MC_UW_RearBiasTop', [0, 0.118, -0.014], [0, 0, 0], false, false);

  const uwBodyGeo = bendAlongCurve(new THREE.BoxGeometry(0.74, 0.30, 0.022, 18, 1, 1), 1.45);
  addPart(uwGroup, uwBodyGeo, mats.polymerBlack, 'MC_UW_CurvedBody', [0, 0, 0]);
  const uwFrameGeo = bendAlongCurve(new THREE.BoxGeometry(0.746, 0.306, 0.008, 18, 1, 1), 1.45);
  addPart(uwGroup, uwFrameGeo, mats.darkAnodizedMetal, 'MC_UW_CurvedTrim', [0, 0, 0.009]);
  const uwScreenGeo = bendAlongCurve(new THREE.PlaneGeometry(0.714, 0.274, 18, 1), 1.45);
  addPart(uwGroup, uwScreenGeo, options.switchesActive ? mats.mcOledDemoScreenMat : mats.polymerBlack, 'MC_UW_CurvedScreen', [0, 0.003, 0.014], [0, 0, 0], false, false);
  addPart(uwGroup, createChamferedBoxGeometry(0.32, 0.012, 0.008, 0.001, 1), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, 'MC_UW_UnderGlow', [0, -0.156, 0.008], [0, 0, 0], false, false);
  addPart(uwGroup, createChamferedBoxGeometry(0.024, 0.005, 0.004, 0.001, 1), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, 'MC_UW_ChinLED', [0, -0.145, 0.0145], [0, 0, 0], false, false);
  monRig.add(uwGroup);

  // Flanking 27" 360Hz Fast-IPS Esports Monitors w/ distinct teal tactical screens & articulated cylindrical VESA arms
  for (const sx of [-0.60, 0.60]) {
    const sideTag = sx > 0 ? 'R' : 'L';
    const flank = new THREE.Group();
    flank.name = `MC_MonBay_FlankMon_${sideTag}`;
    flank.position.set(sx, railY + 0.02, -0.075);
    flank.rotation.y = sx > 0 ? -0.24 : 0.24;
    addPart(flank, createChamferedBoxGeometry(0.086, 0.086, 0.018, 0.003, 2), mats.darkAnodizedMetal, `MC_Flank_VesaPlate_${sideTag}`, [0, 0, -0.016]);
    addPart(flank, createLathedBeveledCylinder(0.018, 0.068, 0.0025, 16), mats.chromeHardware, `MC_Flank_Vesa_${sideTag}`, [0, -0.01, -0.082], [Math.PI * 0.5, 0, 0]);
    addPart(flank, createLathedBeveledCylinder(0.016, 0.048, 0.0025, 14), mats.brushedAluminum, `MC_Flank_Knuckle_${sideTag}`, [0, -0.034, -0.048]);
    addPart(flank, createChamferedBoxGeometry(0.38, 0.24, 0.022, 0.005, 3), mats.polymerBlack, `MC_Flank_Body_${sideTag}`, [0, 0, 0]);
    addPart(flank, createHollowBeveledFrameGeometry(0.382, 0.242, 0.010, 0.012, 0.002, 0.005), mats.darkAnodizedMetal, `MC_Flank_Bezel_${sideTag}`, [0, 0, 0.011]);
    addPart(flank, createBeveledDecalCardGeometry(0.358, 0.218, 0.002, 0.0008), options.switchesActive ? mats.mcEsportsMonitorMat : mats.polymerBlack, `MC_Flank_Screen_${sideTag}`, [0, 0.002, 0.013]);
    addPart(flank, createChamferedBoxGeometry(0.018, 0.0045, 0.0035, 0.0008, 1), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, `MC_Flank_ChinLED_${sideTag}`, [0, -0.114, 0.0175], [0, 0, 0], false, false);
    addPart(flank, createChamferedBoxGeometry(0.24, 0.010, 0.008, 0.0015, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, `MC_Flank_RearBias_${sideTag}`, [0, 0.095, -0.014], [0, 0, 0], false, false);
    monRig.add(flank);
  }
  root.add(monRig);

  // 3. Twin Hinged Lower Cabinet Doors (`MC_MonBay_CabDoor_L_Hinge` & `MC_MonBay_CabDoor_R_Hinge`) w/ aluminum trim & barrel hinges
  const dW = (W - 0.10) * 0.5;
  const dH = cabH - 0.14;
  for (const side of ['L', 'R'] as const) {
    const sign = side === 'L' ? -1 : 1;
    const door = new THREE.Group();
    door.name = `MC_MonBay_CabDoor_${side}_Hinge`;
    door.position.set(sign * (W * 0.5 - 0.044), 0.085 + dH * 0.5, D * 0.5 - 0.020);
    const cx = -sign * (dW * 0.5);
    addPart(door, createChamferedBoxGeometry(dW, dH, 0.022, 0.004, 2), mats.mcNavySteel, `MC_MonBay_DoorLeaf_${side}`, [cx, 0, 0]);
    addPart(door, createChamferedBoxGeometry(dW - 0.08, dH - 0.10, 0.008, 0.002, 2), mats.mcCobaltEnamel, `MC_MonBay_DoorInlay_${side}`, [cx, 0, 0.010]);
    addPart(door, createHollowBeveledFrameGeometry(dW - 0.072, dH - 0.092, 0.007, 0.009, 0.0015, 0.003), mats.brushedAluminum, `MC_MonBay_DoorTrim_${side}`, [cx, 0, 0.013]);
    for (const hy of [-dH * 0.32, dH * 0.32]) {
      addPart(door, createLathedBeveledCylinder(0.0085, 0.036, 0.0015, 14), mats.chromeHardware, `MC_MonBay_DoorHinge_${side}_${hy > 0 ? 'T' : 'B'}`, [0, hy - 0.018, 0.010]);
    }
    const edgeX = -sign * (dW - 0.052);
    addPart(door, createTubularHandleGeometry(0.16, 0.022, 0.0055), mats.chromeHardware, `MC_MonBay_DoorPull_${side}`, [edgeX, 0.04, 0.014], [0, 0, Math.PI * 0.5]);
    const cLock = buildCamLockAssembly(mats, `MC_MonBay_DoorLock_${side}`, 0.010, 0.018);
    cLock.position.set(edgeX, -0.10, 0.006);
    door.add(cLock);
    const openRad = side === 'L' ? -1.75 : 1.75;
    door.rotation.y = options.doorOpen ? openRad : 0;
    root.add(door);
    hingedParts.push({ group: door, axis: 'y', closedRad: 0, openRad, closedPos: door.position.clone() });
    hingedSet.add(door);
  }

  // 4. Demo Gaming Peripherals, Audio DAC, Bungee, Plush Headset & Lower Overstock (`Lootable_MonBay_Peripherals`)
  const loot = new THREE.Group();
  loot.name = 'Lootable_MonBay_Peripherals';
  const deckY = cabH + 0.001;
  // Wide XXL ESD desk pad w/ twin recessed aluminum/rubber cable pass-through grommets along rear edge
  addPart(loot, createChamferedBoxGeometry(1.18, 0.006, 0.34, 0.0025, 2), mats.mcEsdFoam, 'MC_MonBay_XXLDeskPad', [-0.03, deckY + 0.003, 0.08]);
  for (const [gx, tag] of [[-0.18, 'L'], [0.28, 'R']] as const) {
    addPart(loot, createLathedBeveledCylinder(0.020, 0.007, 0.0015, 16), mats.brushedAluminum, `MC_MonBay_DeskGrommet_${tag}`, [gx, deckY, -0.135]);
    addPart(loot, createLathedBeveledCylinder(0.013, 0.009, 0.001, 14), mats.polymerBlack, `MC_MonBay_DeskGrommetCore_${tag}`, [gx, deckY, -0.135]);
  }

  // Desktop USB Rotary Audio DAC Volume Knob on far left of XXL pad
  const dacX = -0.52;
  const dacZ = 0.04;
  addPart(loot, createChamferedBoxGeometry(0.082, 0.018, 0.082, 0.004, 2), mats.darkAnodizedMetal, 'MC_MonBay_DacBase', [dacX, deckY + 0.015, dacZ]);
  addPart(loot, createHollowLathedCylinder(0.027, 0.023, 0.005, 0.001, 20), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, 'MC_MonBay_DacRing', [dacX, deckY + 0.024, dacZ], [0, 0, 0], false, false);
  addPart(loot, createLathedBeveledCylinder(0.022, 0.022, 0.003, 22), mats.brushedAluminum, 'MC_MonBay_DacKnob', [dacX, deckY + 0.024, dacZ]);
  addPart(loot, createCurvedWireGeometry([[dacX, deckY + 0.016, dacZ - 0.038], [dacX + 0.12, deckY + 0.010, -0.09], [-0.18, deckY + 0.008, -0.135]], 0.0028, 12), mats.polymerBlack, 'MC_MonBay_DacCable');

  // Full-size Mechanical RGB Keyboard + padded dark leatherette wrist rest + coiled USB aviator cable w/ chrome coupler
  addPart(loot, createSculptedKeyboardGeometry(0.36, 0.022, 0.135), mats.polymerBlack, 'Lootable_MonBay_Keyboard_Full', [-0.24, deckY + 0.006, 0.075], [0, 0.04, 0]);
  addPart(loot, createChamferedBoxGeometry(0.352, 0.004, 0.005, 0.001, 1), options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, 'MC_MonBay_KB_GlowStrip', [-0.24, deckY + 0.012, 0.009], [0, 0.04, 0], false, false);
  addPart(loot, createChamferedBoxGeometry(0.36, 0.014, 0.068, 0.006, 3), mats.darkAnodizedMetal, 'MC_MonBay_KB_WristRest', [-0.236, deckY + 0.013, 0.184], [0, 0.04, 0]);
  addPart(loot, createCurvedWireGeometry([[-0.24, deckY + 0.014, 0.009], [-0.22, deckY + 0.014, -0.068], [-0.18, deckY + 0.008, -0.135]], 0.0042, 14), mats.mcCobaltEnamel, 'MC_MonBay_KB_Cable');
  addPart(loot, createLathedBeveledCylinder(0.0075, 0.036, 0.0015, 14), mats.chromeHardware, 'MC_MonBay_KB_Aviator_1', [-0.228, deckY + 0.014, -0.048], [Math.PI * 0.5, 0, -0.28]);

  // Ergonomic Gaming Mouse #1 + compact desktop spring mouse bungee & cord
  addPart(loot, createErgonomicMouseGeometry(0.062, 0.036, 0.112), mats.polymerBlack, 'Lootable_MonBay_Mouse_1', [0.04, deckY + 0.006, 0.105], [0, -0.06, 0]);
  addPart(loot, createAngledWedgeHousingGeometry(0.048, 0.032, 0.064, 0.024, 0.004), mats.darkAnodizedMetal, 'MC_MonBay_MouseBungeeBase', [0.045, deckY + 0.022, -0.045]);
  addPart(loot, createCurvedWireGeometry([[0.045, deckY + 0.034, -0.030], [0.043, deckY + 0.095, -0.002]], 0.0032, 8), mats.chromeHardware, 'MC_MonBay_MouseBungeeArm');
  addPart(loot, createCurvedWireGeometry([[0.04, deckY + 0.020, 0.052], [0.042, deckY + 0.072, 0.018], [0.043, deckY + 0.095, -0.002], [0.045, deckY + 0.022, -0.072], [-0.18, deckY + 0.008, -0.135]], 0.0024, 16), mats.polymerBlack, 'MC_MonBay_Mouse1Cable');

  // 65% Aluminum Compact Keyboard + magenta RGB edge glow + second aviator cable w/ chrome coupler + white mouse
  addPart(loot, createSculptedKeyboardGeometry(0.28, 0.020, 0.115), mats.silverAnodizedAluminum, 'Lootable_MonBay_Keyboard_65', [0.29, deckY + 0.006, 0.095], [0, -0.08, 0]);
  addPart(loot, createChamferedBoxGeometry(0.272, 0.004, 0.005, 0.001, 1), options.switchesActive ? mats.rgbMagentaGlow : mats.ledDimIdle, 'MC_MonBay_KB65_GlowStrip', [0.29, deckY + 0.011, 0.038], [0, -0.08, 0], false, false);
  addPart(loot, createCurvedWireGeometry([[0.285, deckY + 0.013, 0.038], [0.282, deckY + 0.013, -0.055], [0.28, deckY + 0.008, -0.135]], 0.0040, 14), mats.mcEmberOrange, 'MC_MonBay_KB65_Cable');
  addPart(loot, createLathedBeveledCylinder(0.0072, 0.034, 0.0015, 14), mats.chromeHardware, 'MC_MonBay_KB_Aviator_2', [0.282, deckY + 0.013, -0.045], [Math.PI * 0.5, 0, 0.05]);
  addPart(loot, createErgonomicMouseGeometry(0.058, 0.034, 0.104), mats.consoleWhiteShell, 'Lootable_MonBay_Mouse_2', [0.495, deckY + 0.006, 0.11], [0, 0.08, 0]);

  // 2 Mini angled peripheral spec price tents sitting behind the keyboards
  for (const [px, tag] of [[-0.36, 'L'], [0.40, 'R']] as const) {
    const tSlope = Math.atan2(0.042 - 0.006, 0.044);
    addPart(loot, createAngledWedgeHousingGeometry(0.096, 0.044, 0.042, 0.006, 0.002), mats.mcCobaltEnamel, `MC_MonBay_DeskTent_${tag}`, [px, deckY + 0.028, -0.042]);
    addPart(loot, createBeveledDecalCardGeometry(0.084, 0.034, 0.0012, 0.0003), mats.mcPriceStripMat, `MC_MonBay_DeskTentCard_${tag}`, [px, deckY + 0.029, -0.035], [-tSlope, 0, 0]);
  }

  // Brushed Aluminum Headset Stand & Plush Over-Ear RGB Wireless Gaming Headset (`Lootable_MonBay_GamingHeadset`)
  const hsX = 0.65;
  const hsZ = -0.02;
  addPart(loot, createLathedBeveledCylinder(0.060, 0.014, 0.003, 22), mats.darkAnodizedMetal, 'MC_MonBay_HeadsetBase', [hsX, deckY, hsZ]);
  addPart(loot, createHollowLathedCylinder(0.056, 0.051, 0.004, 0.001, 22), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_MonBay_HeadsetBaseRing', [hsX, deckY + 0.014, hsZ], [0, 0, 0], false, false);
  addPart(loot, createLathedBeveledCylinder(0.009, 0.246, 0.002, 14), mats.chromeHardware, 'MC_MonBay_HeadsetStem', [hsX, deckY + 0.012, hsZ]);
  addPart(loot, createChamferedBoxGeometry(0.056, 0.014, 0.046, 0.003, 2), mats.darkAnodizedMetal, 'MC_MonBay_HeadsetCradle', [hsX, deckY + 0.258, hsZ]);
  const headset = new THREE.Group();
  headset.name = 'Lootable_MonBay_GamingHeadset';
  headset.position.set(hsX, deckY + 0.165, hsZ + 0.006);
  headset.rotation.y = -0.35;
  addPart(headset, createOverEarHeadphoneBandGeometry(0.082, 0.009), mats.polymerBlack, 'MC_Headset_Arch', [0, 0, 0]);
  addPart(headset, createChamferedBoxGeometry(0.082, 0.014, 0.026, 0.006, 2), mats.mcEsdFoam, 'MC_Headset_BandPad', [0, 0.072, 0]);
  for (const ex of [-0.078, 0.078]) {
    const sign = ex > 0 ? 1 : -1;
    const tag = ex > 0 ? 'R' : 'L';
    // Brushed aluminum yoke gimbal arm bridging band end to earcup housing
    addPart(headset, createChamferedBoxGeometry(0.008, 0.040, 0.016, 0.002, 1), mats.brushedAluminum, `MC_Headset_Yoke_${tag}`, [ex + sign * 0.014, 0.012, 0]);
    const cup = createLathedBeveledCylinder(0.039, 0.026, 0.005, 22);
    cup.rotateZ(sign * Math.PI * 0.5);
    addPart(headset, cup, mats.darkAnodizedMetal, `MC_Headset_Cup_${tag}`, [ex + sign * 0.012, -0.015, 0]);
    // Thick inward-facing plush memory-foam leatherette earcup cushion
    const pad = createHollowLathedCylinder(0.041, 0.023, 0.020, 0.006, 22);
    pad.rotateZ(sign * Math.PI * 0.5);
    addPart(headset, pad, mats.polymerBlack, `MC_Headset_Cushion_${tag}`, [ex - sign * 0.010, -0.015, 0]);
    const ring = createHollowLathedCylinder(0.032, 0.027, 0.005, 0.001, 20);
    ring.rotateZ(sign * Math.PI * 0.5);
    addPart(headset, ring, options.switchesActive ? mats.rgbCyanGlow : mats.ledDimIdle, `MC_Headset_Glow_${tag}`, [ex + sign * 0.016, -0.015, 0], [0, 0, 0], false, false);
    const badge = createLathedBeveledCylinder(0.014, 0.004, 0.001, 16);
    badge.rotateZ(sign * Math.PI * 0.5);
    addPart(headset, badge, mats.brushedAluminum, `MC_Headset_Medallion_${tag}`, [ex + sign * 0.017, -0.015, 0]);
  }
  addPart(headset, createCurvedWireGeometry([[-0.078, -0.028, 0.010], [-0.068, -0.045, 0.048], [-0.032, -0.042, 0.068]], 0.0032, 12), mats.polymerBlack, 'MC_Headset_BoomMic');
  addPart(headset, createLathedBeveledCylinder(0.0052, 0.010, 0.002, 12), options.switchesActive ? mats.ledRedActive : mats.ledDimIdle, 'MC_Headset_MicMuteLED', [-0.030, -0.042, 0.070], [0, 0, -Math.PI * 0.5], false, false);
  loot.add(headset);

  if (options.showReferenceContext) {
    // Boxed Monitors w/ freight waybill + PSU & dual DDR5 Overstock inside lower lockable cabinet
    addPart(loot, createChamferedBoxGeometry(0.56, 0.42, 0.14, 0.005, 2), mats.cardboardCarton, 'Lootable_MonBay_MonitorBox_1', [-0.36, 0.31, 0.02], [0, 0.04, 0]);
    addPart(loot, createBeveledDecalCardGeometry(0.46, 0.26, 0.002, 0.0005), mats.mcCartonStampMat, 'MC_MonBay_BoxLabel_1', [-0.36, 0.28, 0.092], [0, 0.04, 0]);
    addPart(loot, createBeveledDecalCardGeometry(0.13, 0.088, 0.002, 0.0004), mats.mcPalletWaybillMat, 'MC_MonBay_BoxWaybill_1', [-0.18, 0.45, 0.086], [0, 0.04, 0]);
    addPart(loot, createChamferedBoxGeometry(0.56, 0.42, 0.13, 0.005, 2), mats.cardboardCarton, 'Lootable_MonBay_MonitorBox_2', [-0.36, 0.31, -0.14], [0, -0.02, 0]);
    addPsuRetailBox(loot, mats, 'Lootable_MonBay_CabPSU', [0.28, 0.10, -0.02], -0.08);
    const ramCab = buildDdr5RetailBoxProp(mats, 'Lootable_MonBay_CabRAM', 'ddr5_8000', options.switchesActive, true);
    ramCab.position.set(0.52, 0.10, 0.05);
    loot.add(ramCab);
    const ramCab2 = buildDdr5RetailBoxProp(mats, 'Lootable_MonBay_CabRAM_2', 'ddr5_128', options.switchesActive, true);
    ramCab2.position.set(0.28, 0.29, -0.02);
    ramCab2.rotation.y = 0.09;
    loot.add(ramCab2);
  }
  root.add(loot);

  explodableParts.push(
    { object: monRig, restPos: monRig.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0.12) },
    { object: loot, restPos: loot.position.clone(), explodeOffset: new THREE.Vector3(0, 0.08, 0.18) },
  );

  return finalizeBuiltDetroitAsset('kit13_155_microcenter_monitor_arcade_bay', root, hingedParts, explodableParts, hingedSet);
}

/**
 * #156 — Backroom High-Value Hardware Pallet & Security Tote Stack (1.20 x 0.90 x 1.00m)
 */
function buildMicrocenterBackroomCagePallet(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): BuiltDetroitAsset {
  const root = new THREE.Group();
  root.name = 'Kit13_156_Microcenter_StockPallet';

  const PW = 1.20;
  const PD = 1.00;
  const deckY = 0.14;

  // 1. 9-Block 4-Way Hardwood Shipping Pallet w/ steel corner nail plates & heat-treated cobalt strips (`MC_Pallet_Hardwood_Base`)
  const pallet = new THREE.Group();
  pallet.name = 'MC_Pallet_Hardwood_Base';
  for (const rz of [-PD * 0.5 + 0.06, 0, PD * 0.5 - 0.06]) {
    addPart(pallet, createChamferedBoxGeometry(PW, 0.022, 0.12, 0.002, 1), mats.palletWood, `MC_Pallet_BottomRunner_${Math.round(rz * 100)}`, [0, 0.011, rz]);
  }
  for (const bx of [-PW * 0.5 + 0.075, 0, PW * 0.5 - 0.075]) {
    for (const bz of [-PD * 0.5 + 0.06, 0, PD * 0.5 - 0.06]) {
      addPart(pallet, createChamferedBoxGeometry(0.14, 0.092, 0.11, 0.002, 1), mats.palletWood, `MC_Pallet_Block_${Math.round(bx * 100)}_${Math.round(bz * 100)}`, [bx, 0.068, bz]);
    }
  }
  for (const jx of [-PW * 0.5 + 0.075, 0, PW * 0.5 - 0.075]) {
    addPart(pallet, createChamferedBoxGeometry(0.12, 0.014, PD, 0.0015, 1), mats.palletWood, `MC_Pallet_Joist_${Math.round(jx * 100)}`, [jx, 0.119, 0]);
  }
  // Subtle cobalt-blue painted heat-treated identification strips along left/right runner sides
  for (const side of [-1, 1] as const) {
    addPart(pallet, createChamferedBoxGeometry(0.004, 0.018, PD - 0.04, 0.0008, 1), mats.mcCobaltEnamel, `MC_Pallet_EdgeIdStrip_${side > 0 ? 'R' : 'L'}`, [side * (PW * 0.5 + 0.001), 0.126, 0]);
  }
  for (let d = 0; d < 7; d++) {
    const dz = -PD * 0.5 + 0.07 + d * ((PD - 0.14) / 6);
    addPart(pallet, createChamferedBoxGeometry(PW, 0.018, 0.105, 0.002, 1), mats.palletWood, `MC_Pallet_TopDeck_${d + 1}`, [0, 0.131, dz]);
  }
  // Galvanized steel corner reinforcement nail plates w/ dome bolts on the 4 outer top deck corners
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const px = sx * (PW * 0.5 - 0.055);
      const pz = sz * (PD * 0.5 - 0.052);
      const tag = `${sx > 0 ? 'R' : 'L'}_${sz > 0 ? 'F' : 'B'}`;
      addPart(pallet, createChamferedBoxGeometry(0.095, 0.004, 0.088, 0.0008, 1), mats.industrialSteelGray, `MC_Pallet_NailPlate_${tag}`, [px, deckY + 0.001, pz]);
      for (const ox of [-0.028, 0.028]) {
        const bolt = buildHexBolt(mats, `MC_Pallet_CornerStud_${tag}_${ox > 0 ? '1' : '2'}`, 0.0038, 0.0022, mats.chromeHardware);
        bolt.position.set(px + ox, deckY + 0.0035, pz);
        pallet.add(bolt);
      }
    }
  }
  // Dock 4 security sticker (front-left block) & priority freight waybill sticker (front-right block)
  addPart(pallet, createBeveledDecalCardGeometry(0.145, 0.074, 0.002, 0.0005), mats.mcDockSecurityStickerMat, 'MC_Pallet_DockSticker', [-PW * 0.5 + 0.075, 0.072, PD * 0.5 - 0.004]);
  addPart(pallet, createBeveledDecalCardGeometry(0.138, 0.074, 0.002, 0.0005), mats.mcPalletWaybillMat, 'MC_Pallet_BlockWaybill', [PW * 0.5 - 0.075, 0.072, PD * 0.5 - 0.004]);
  root.add(pallet);

  // 2. High-Value Corrugated Hardware Cartons, Edge Protectors, Straps w/ Buckles & Ribbed Stretch Wrap (`MC_Pallet_Cargo_Stack`)
  const cargo = new THREE.Group();
  cargo.name = 'MC_Pallet_Cargo_Stack';

  const addCornerGuard = (tag: string, cx: number, cy: number, cz: number, h: number, sx: number, sz: number) => {
    addPart(cargo, createChamferedBoxGeometry(0.042, h, 0.006, 0.001, 1), mats.tapeTan, `MC_Pallet_GuardX_${tag}`, [cx - sx * 0.018, cy, cz + sz * 0.002]);
    addPart(cargo, createChamferedBoxGeometry(0.006, h, 0.042, 0.001, 1), mats.tapeTan, `MC_Pallet_GuardZ_${tag}`, [cx + sx * 0.002, cy, cz - sz * 0.018]);
  };

  // Left-rear Master 20x DDR5 RAM Carton #1 (0.50 x 0.36 x 0.44m)
  addPart(cargo, createChamferedBoxGeometry(0.50, 0.36, 0.44, 0.005, 2), mats.cardboardCarton, 'MC_Pallet_MasterCarton_1', [-0.28, deckY + 0.18, -0.22]);
  addPart(cargo, createChamferedBoxGeometry(0.06, 0.006, 0.444, 0.001, 1), mats.tapeTan, 'MC_Pallet_Tape_1', [-0.28, deckY + 0.361, -0.22]);
  addPart(cargo, createBeveledDecalCardGeometry(0.42, 0.24, 0.002, 0.0005), mats.mcCartonStampMat, 'MC_Pallet_Stamp_1', [-0.28, deckY + 0.18, 0.002]);
  addPart(cargo, createBeveledDecalCardGeometry(0.24, 0.16, 0.002, 0.0005), mats.mcDockSecurityStickerMat, 'MC_Pallet_SecLabel_1', [-0.532, deckY + 0.14, -0.27], [0, -Math.PI * 0.5, 0]);
  addPart(cargo, createBeveledDecalCardGeometry(0.14, 0.095, 0.002, 0.0004), mats.mcPalletWaybillMat, 'MC_Pallet_Waybill_1', [-0.532, deckY + 0.27, -0.11], [0, -Math.PI * 0.5, 0]);
  addPart(cargo, createChamferedBoxGeometry(0.004, 0.026, 0.095, 0.006, 2), mats.polymerBlack, 'MC_Pallet_Grip_1', [-0.531, deckY + 0.295, -0.26]);
  addCornerGuard('C1_LB', -0.530, deckY + 0.18, -0.440, 0.358, -1, -1);
  addCornerGuard('C1_RB', -0.030, deckY + 0.18, -0.440, 0.358, 1, -1);

  // Left-front Master 20x DDR5 RAM Carton #2 (0.48 x 0.34 x 0.40m)
  addPart(cargo, createChamferedBoxGeometry(0.48, 0.34, 0.40, 0.005, 2), mats.cardboardCarton, 'MC_Pallet_MasterCarton_2', [-0.28, deckY + 0.17, 0.24]);
  addPart(cargo, createChamferedBoxGeometry(0.06, 0.006, 0.404, 0.001, 1), mats.tapeTan, 'MC_Pallet_Tape_2', [-0.28, deckY + 0.341, 0.24]);
  addPart(cargo, createBeveledDecalCardGeometry(0.36, 0.20, 0.002, 0.0005), mats.mcCartonStampMat, 'MC_Pallet_Stamp_2', [-0.28, deckY + 0.145, 0.442]);
  addPart(cargo, createBeveledDecalCardGeometry(0.135, 0.092, 0.002, 0.0004), mats.mcPalletWaybillMat, 'MC_Pallet_Waybill_2', [-0.145, deckY + 0.272, 0.442]);
  addPart(cargo, createBeveledDecalCardGeometry(0.20, 0.13, 0.002, 0.0004), mats.mcDockSecurityStickerMat, 'MC_Pallet_SecLabel_2', [-0.522, deckY + 0.15, 0.24], [0, -Math.PI * 0.5, 0]);
  addPart(cargo, createChamferedBoxGeometry(0.004, 0.025, 0.090, 0.006, 2), mats.polymerBlack, 'MC_Pallet_Grip_2', [-0.521, deckY + 0.275, 0.24]);
  addCornerGuard('C2_LF', -0.520, deckY + 0.17, 0.440, 0.338, -1, 1);
  addCornerGuard('C2_RF', -0.040, deckY + 0.17, 0.440, 0.338, 1, 1);

  // Right-rear 1000W PSU Master Stack + Center-rear filler hardware carton + Upper Motherboard, GPU, RAM & CPU Stack
  addPsuRetailBox(cargo, mats, 'MC_Pallet_PSU_Stack_1', [0.28, deckY, -0.24], 0.02);
  addPsuRetailBox(cargo, mats, 'MC_Pallet_PSU_Stack_2', [0.28, deckY + 0.19, -0.24], -0.02);
  addPart(cargo, createChamferedBoxGeometry(0.16, 0.28, 0.24, 0.004, 2), mats.cardboardCarton, 'MC_Pallet_RearSubCarton', [0.055, deckY + 0.14, -0.28]);
  addPart(cargo, createBeveledDecalCardGeometry(0.11, 0.075, 0.002, 0.0004), mats.mcPalletWaybillMat, 'MC_Pallet_RearSubWaybill', [0.055, deckY + 0.19, -0.402], [0, Math.PI, 0]);

  addMoboRetailBox(cargo, mats, 'MC_Pallet_Upper_Mobo_1', [-0.34, deckY + 0.36, -0.22], 0.05);
  const topRam = buildDdr5RetailBoxProp(mats, 'MC_Pallet_Upper_RAM_128', 'ddr5_128', options.switchesActive, true);
  topRam.position.set(-0.12, deckY + 0.36, -0.20);
  topRam.rotation.y = -0.14;
  cargo.add(topRam);
  addCpuRetailBox(cargo, mats, 'MC_Pallet_Upper_CPU_Core', [-0.14, deckY + 0.36, -0.34], 0.12, 'core');
  addGpuRetailBox(cargo, mats, 'MC_Pallet_Upper_GPU_1', [-0.28, deckY + 0.34, 0.135], -0.04);
  addGpuRetailBox(cargo, mats, 'MC_Pallet_Top_GPU_2', [-0.28, deckY + 0.52, 0.135], 0.05);

  // Hollow thin yellow poly strapping bands + crimped chrome steel buckle seals around Carton #1, Carton #2 & PSU pair
  for (const sx of [-0.42, -0.14]) {
    const tag = sx > -0.25 ? 'R' : 'L';
    addPart(cargo, createHollowBeveledFrameGeometry(0.454, 0.370, 0.015, 0.007, 0.001, 0.002), mats.yellowPolyStrap, `MC_Pallet_StrapRear_${tag}`, [sx, deckY + 0.184, -0.22], [0, Math.PI * 0.5, 0]);
    addPart(cargo, createChamferedBoxGeometry(0.022, 0.006, 0.032, 0.001, 1), mats.chromeHardware, `MC_Pallet_BuckleRear_${tag}`, [sx, deckY + 0.366, -0.22]);
  }
  addPart(cargo, createHollowBeveledFrameGeometry(0.512, 0.370, 0.015, 0.007, 0.001, 0.002), mats.yellowPolyStrap, 'MC_Pallet_StrapCross', [-0.28, deckY + 0.184, -0.22]);
  for (const sx of [-0.40, -0.16]) {
    const tag = sx > -0.25 ? 'R' : 'L';
    addPart(cargo, createHollowBeveledFrameGeometry(0.414, 0.350, 0.015, 0.007, 0.001, 0.002), mats.yellowPolyStrap, `MC_Pallet_StrapFront_${tag}`, [sx, deckY + 0.174, 0.24], [0, Math.PI * 0.5, 0]);
    addPart(cargo, createChamferedBoxGeometry(0.022, 0.030, 0.006, 0.001, 1), mats.chromeHardware, `MC_Pallet_BuckleFront_${tag}`, [sx, deckY + 0.22, 0.445]);
  }
  addPart(cargo, createHollowBeveledFrameGeometry(0.154, 0.388, 0.013, 0.006, 0.001, 0.002), mats.yellowPolyStrap, 'MC_Pallet_StrapPsu', [0.28, deckY + 0.192, -0.24], [0, Math.PI * 0.5, 0]);
  addPart(cargo, createChamferedBoxGeometry(0.020, 0.006, 0.028, 0.001, 1), mats.chromeHardware, 'MC_Pallet_BucklePsu', [0.28, deckY + 0.384, -0.24]);

  // Taut low-profile polyethylene stretch-wrap collar hugging lower cartons closely + printed manifest clipboard flat on Carton #2 front ledge
  if (options.showReferenceContext) {
    addPart(cargo, createHollowBeveledFrameGeometry(0.512, 0.888, 0.22, 0.0035, 0.0008, 0.006), mats.stretchWrapFilm, 'MC_Pallet_StretchWrapBand', [-0.280, deckY + 0.114, 0.0], [Math.PI * 0.5, 0, 0], false, false);
    for (const [ry, tag] of [[0.016, 'Bot'], [0.214, 'Top']] as const) {
      addPart(cargo, createHollowBeveledFrameGeometry(0.516, 0.892, 0.010, 0.0045, 0.0012, 0.008), mats.stretchWrapFilm, `MC_Pallet_WrapRib_${tag}`, [-0.280, deckY + ry, 0.0], [Math.PI * 0.5, 0, 0], false, false);
    }

    // Warehouse receiving manifest clipboard resting squarely w/ zero overhang on Master Carton #2's front top deck
    const clipBoard = new THREE.Group();
    clipBoard.name = 'MC_Pallet_ClipboardGroup';
    clipBoard.position.set(-0.26, deckY + 0.346, 0.315);
    clipBoard.rotation.y = 0.22;
    addPart(clipBoard, createChamferedBoxGeometry(0.168, 0.008, 0.215, 0.002, 1), mats.mcNavySteel, 'MC_Pallet_Clipboard', [0, 0, 0]);
    addPart(clipBoard, createBeveledDecalCardGeometry(0.144, 0.184, 0.002, 0.0004), mats.mcManifestSheetMat, 'MC_Pallet_ManifestSheet', [0, 0.005, 0.008], [-Math.PI * 0.5, 0, 0]);
    addPart(clipBoard, createCurvedSpringClipGeometry(0.074, 0.022), mats.chromeHardware, 'MC_Pallet_ClipClamp', [0, 0.010, -0.084], [-Math.PI * 0.5, 0, 0]);
    cargo.add(clipBoard);

    // Sculpted rugged warehouse RF barcode laser scanner w/ keypad, red laser emitter lens & wrist lanyard
    const rf = new THREE.Group();
    rf.name = 'MC_Pallet_RFScannerGroup';
    rf.position.set(0.28, deckY + 0.382, -0.24);
    rf.rotation.y = -0.35;
    addPart(rf, createChamferedBoxGeometry(0.044, 0.016, 0.068, 0.003, 1), mats.polymerBlack, 'MC_Pallet_RFGrip', [0, 0.008, 0.018]);
    addPart(rf, createTrapezoidHoodGeometry(0.060, 0.036, 0.148, 0.82, 0.004), mats.mcEmberOrange, 'MC_Pallet_RFScanner', [0, 0.028, 0]);
    for (const bx of [-0.028, 0.028]) {
      addPart(rf, createChamferedBoxGeometry(0.008, 0.028, 0.046, 0.002, 1), mats.polymerBlack, `MC_Pallet_RFBumper_${bx > 0 ? 'R' : 'L'}`, [bx, 0.028, -0.046]);
    }
    addPart(rf, createChamferedBoxGeometry(0.038, 0.014, 0.006, 0.001, 1), options.switchesActive ? mats.ledRedActive : mats.ledDimIdle, 'MC_Pallet_RFLaserLens', [0, 0.028, -0.075], [0, 0, 0], false, false);
    addPart(rf, createChamferedBoxGeometry(0.042, 0.004, 0.056, 0.001, 1), options.switchesActive ? mats.mcCobaltGlow : mats.ledDimIdle, 'MC_Pallet_RFScreen', [0, 0.047, -0.022], [0, 0, 0], false, false);
    addPart(rf, createChamferedBoxGeometry(0.040, 0.004, 0.044, 0.001, 1), mats.darkAnodizedMetal, 'MC_Pallet_RFKeypad', [0, 0.047, 0.036]);
    for (let kr = 0; kr < 3; kr++) {
      addPart(rf, createChamferedBoxGeometry(0.032, 0.0025, 0.006, 0.0006, 1), mats.brushedAluminum, `MC_Pallet_RFKeyRow_${kr + 1}`, [0, 0.0495, 0.024 + kr * 0.012]);
    }
    addPart(rf, createCurvedWireGeometry([[0, 0.022, 0.072], [0.042, 0.008, 0.105], [0.068, 0.006, 0.076], [0.008, 0.020, 0.068]], 0.0024, 14), mats.yellowPolyStrap, 'MC_Pallet_RFLanyard');
    cargo.add(rf);
  }
  root.add(cargo);

  // 3. Stacked Ribbed ESD High-Value Hardware Security Totes (`MC_Pallet_Security_Tote`) + Hinged Top Lid (`MC_Pallet_ToteLid_Hinge`)
  const toteStack = new THREE.Group();
  toteStack.name = 'MC_Pallet_Security_Tote';
  const toteX = 0.28;
  const toteZ = 0.22;

  const addToteRibsAndHandles = (prefix: string, baseY: number, mat: THREE.Material) => {
    for (const side of [-1, 1] as const) {
      const ftag = side > 0 ? 'F' : 'B';
      for (const rx of [-0.185, -0.125, 0.125, 0.185]) {
        addPart(toteStack, createChamferedBoxGeometry(0.011, 0.205, 0.010, 0.0015, 1), mat, `${prefix}_Rib_${ftag}_${Math.round(rx * 100)}`, [toteX + rx, baseY + 0.118, toteZ + side * 0.158], [side * -0.085, 0, 0]);
      }
      const stag = side > 0 ? 'R' : 'L';
      for (const rz of [-0.095, 0, 0.095]) {
        addPart(toteStack, createChamferedBoxGeometry(0.010, 0.205, 0.011, 0.0015, 1), mat, `${prefix}_Rib_${stag}_${Math.round(rz * 100)}`, [toteX + side * 0.228, baseY + 0.118, toteZ + rz], [0, 0, side * 0.085]);
      }
      // Molded recessed side carry handle grip tucked cleanly under flared rim
      addPart(toteStack, createChamferedBoxGeometry(0.014, 0.026, 0.118, 0.003, 1), mats.darkAnodizedMetal, `${prefix}_SideHandle_${stag}`, [toteX + side * 0.236, baseY + 0.206, toteZ]);
    }
  };

  // Bottom sealed ESD distribution tote (y = deckY .. deckY + 0.24)
  addPart(toteStack, createChamferedBoxGeometry(0.42, 0.018, 0.30, 0.003, 1), mats.toteBluePolymer, 'MC_Pallet_BotToteFloor', [toteX, deckY + 0.009, toteZ]);
  addPart(toteStack, createTaperedToteCrateGeometry(0.48, 0.34, 0.24, 0.016), mats.toteBluePolymer, 'MC_Pallet_BotToteShell', [toteX, deckY, toteZ]);
  addToteRibsAndHandles('MC_Pallet_BotTote', deckY, mats.toteBluePolymer);
  addPart(toteStack, createChamferedBoxGeometry(0.49, 0.016, 0.35, 0.003, 2), mats.mcNavySteel, 'MC_Pallet_BotToteLid', [toteX, deckY + 0.244, toteZ]);
  addPart(toteStack, createBeveledDecalCardGeometry(0.18, 0.085, 0.002, 0.0005), mats.mcDockSecurityStickerMat, 'MC_Pallet_BotToteTag', [toteX, deckY + 0.13, toteZ + 0.162], [-0.085, 0, 0]);

  // Upper Lootable ESD Security Tote seated directly on bottom tote lid (y = deckY + 0.252)
  const topToteY = deckY + 0.252;
  addPart(toteStack, createChamferedBoxGeometry(0.42, 0.018, 0.30, 0.003, 1), mats.mcCobaltEnamel, 'MC_Pallet_TopToteFloor', [toteX, topToteY + 0.009, toteZ]);
  addPart(toteStack, createTaperedToteCrateGeometry(0.48, 0.34, 0.24, 0.016), mats.mcCobaltEnamel, 'MC_Pallet_TopToteShell', [toteX, topToteY, toteZ]);
  addToteRibsAndHandles('MC_Pallet_TopTote', topToteY, mats.mcCobaltEnamel);
  addPart(toteStack, createChamferedBoxGeometry(0.38, 0.036, 0.26, 0.003, 2), mats.mcEsdFoam, 'MC_Pallet_TopToteFoam', [toteX, topToteY + 0.032, toteZ]);
  // Milled internal ESD foam compartment divider rails
  addPart(toteStack, createChamferedBoxGeometry(0.014, 0.064, 0.252, 0.002, 1), mats.mcEsdFoam, 'MC_Pallet_FoamDividerMain', [toteX - 0.018, topToteY + 0.068, toteZ]);
  addPart(toteStack, createChamferedBoxGeometry(0.195, 0.056, 0.012, 0.002, 1), mats.mcEsdFoam, 'MC_Pallet_FoamDividerSub', [toteX + 0.082, topToteY + 0.064, toteZ + 0.005]);
  addPart(toteStack, createBeveledDecalCardGeometry(0.18, 0.085, 0.002, 0.0005), mats.mcDockSecurityStickerMat, 'MC_Pallet_TopToteTag', [toteX, topToteY + 0.13, toteZ + 0.162], [-0.085, 0, 0]);
  // Front lower hasp staple bolted to upper tote rim catching hanging padlock
  addPart(toteStack, createChamferedBoxGeometry(0.032, 0.022, 0.016, 0.002, 1), mats.chromeHardware, 'MC_Pallet_TopToteStaple', [toteX, topToteY + 0.222, toteZ + 0.172]);
  root.add(toteStack);

  // Hinged Upper Tote Security Lid (`MC_Pallet_ToteLid_Hinge`) w/ waffle ribs, rear hinges, underside ESD foam liner & padlock
  const toteLid = new THREE.Group();
  toteLid.name = 'MC_Pallet_ToteLid_Hinge';
  toteLid.position.set(toteX, topToteY + 0.244, toteZ - 0.17);
  addPart(toteLid, createChamferedBoxGeometry(0.49, 0.018, 0.35, 0.004, 2), mats.mcNavySteel, 'MC_Pallet_TopLidPanel', [0, 0, 0.17]);
  addPart(toteLid, createChamferedBoxGeometry(0.44, 0.006, 0.30, 0.002, 1), mats.polymerBlack, 'MC_Pallet_TopLidRibs', [0, 0.009, 0.17]);
  for (const wx of [-0.15, -0.05, 0.05, 0.15]) {
    addPart(toteLid, createChamferedBoxGeometry(0.012, 0.006, 0.292, 0.001, 1), mats.mcNavySteel, `MC_Pallet_LidWaffleX_${Math.round(wx * 100)}`, [wx, 0.013, 0.17]);
  }
  for (const wz of [0.075, 0.17, 0.265]) {
    addPart(toteLid, createChamferedBoxGeometry(0.432, 0.006, 0.012, 0.001, 1), mats.mcNavySteel, `MC_Pallet_LidWaffleZ_${Math.round(wz * 100)}`, [0, 0.013, wz]);
  }
  // Underside dark ESD foam protective wave-liner pad
  addPart(toteLid, createChamferedBoxGeometry(0.40, 0.012, 0.265, 0.002, 1), mats.mcEsdFoam, 'MC_Pallet_LidFoamLiner', [0, -0.012, 0.17]);
  // 3 Chrome rear barrel hinge knuckles along pivot line
  for (const hx of [-0.16, 0, 0.16]) {
    addPart(toteLid, createLathedBeveledCylinder(0.0085, 0.036, 0.0015, 14), mats.chromeHardware, `MC_Pallet_LidHinge_${Math.round(hx * 100)}`, [hx - 0.018, -0.002, 0], [0, 0, -Math.PI * 0.5]);
  }
  addPart(toteLid, createChamferedBoxGeometry(0.044, 0.028, 0.016, 0.002, 1), mats.chromeHardware, 'MC_Pallet_TopLidHasp', [0, -0.008, 0.348]);
  const totePadlock = buildPadlockAssembly(mats, 'MC_Pallet_TotePadlock', 0.82);
  totePadlock.position.set(0, -0.044, 0.356);
  toteLid.add(totePadlock);
  const openLidRad = -1.92;
  toteLid.rotation.x = options.doorOpen ? openLidRad : 0;
  root.add(toteLid);
  hingedParts.push({ group: toteLid, axis: 'x', closedRad: 0, openRad: openLidRad, closedPos: toteLid.position.clone() });
  hingedSet.add(toteLid);

  // 4. High-Value DDR5 RAM & CPU Stash Inside Upper Security Tote (`Lootable_Pallet_HighValue_Loot`)
  const toteLoot = new THREE.Group();
  toteLoot.name = 'Lootable_Pallet_HighValue_Loot';
  toteLoot.position.set(toteX, topToteY + 0.048, toteZ);
  const ramVars: RamStickVariant[] = ['cyan', 'magenta', 'amber', 'cobalt'];
  for (let s = 0; s < 6; s++) {
    const stick = buildDdr5RamStickProp(mats, `Lootable_Pallet_Stick_${s + 1}`, ramVars[s % ramVars.length], options.switchesActive);
    stick.position.set(-0.11, 0, -0.08 + s * 0.032);
    toteLoot.add(stick);
  }
  const totePack1 = buildDdr5RetailBoxProp(mats, 'Lootable_Pallet_ToteRAM_1', 'ddr5_8000', options.switchesActive, true);
  totePack1.position.set(0.082, 0, -0.062);
  totePack1.rotation.y = 0.06;
  toteLoot.add(totePack1);
  addCpuRetailBox(toteLoot, mats, 'Lootable_Pallet_ToteCPU_1', [0.082, 0, 0.064], -0.06, 'ryzen');
  root.add(toteLoot);

  explodableParts.push(
    { object: toteStack, restPos: toteStack.position.clone(), explodeOffset: new THREE.Vector3(0.14, 0.12, 0.08) },
    { object: toteLoot, restPos: toteLoot.position.clone(), explodeOffset: new THREE.Vector3(0.14, 0.26, 0.08) },
    { object: cargo, restPos: cargo.position.clone(), explodeOffset: new THREE.Vector3(-0.08, 0.10, 0) },
  );

  return finalizeBuiltDetroitAsset('kit13_156_microcenter_backroom_cage_pallet', root, hingedParts, explodableParts, hingedSet);
}

/**
 * Dispatcher for all 12 Kit 13 Microcenter PC Hardware & DDR5 RAM Heist Assets (#145-#156).
 */
export function buildKit13Asset(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
): BuiltDetroitAsset {
  const hingedParts: HingedPartSpec[] = [];
  const explodableParts: ExplodablePartSpec[] = [];
  const hingedSet = new Set<THREE.Object3D>();

  switch (assetId) {
    case 'kit13_145_microcenter_ram_aisle_case':
      return buildMicrocenterRamAisleCase(mats, options, hingedParts, explodableParts, hingedSet);
    case 'kit13_146_microcenter_ram_loot_tray':
      return buildMicrocenterRamLootTray(mats, options, hingedParts, explodableParts, hingedSet);
    case 'kit13_147_microcenter_byo_desk':
      return buildMicrocenterByoDesk(mats, options, hingedParts, explodableParts, hingedSet);
    case 'kit13_148_microcenter_rolling_restock_cage':
      return buildMicrocenterRollingRestockCage(mats, options, hingedParts, explodableParts, hingedSet);
    case 'kit13_149_microcenter_locked_gpu_vitrine':
      return buildMicrocenterLockedGpuVitrine(mats, options, hingedParts, explodableParts, hingedSet);
    case 'kit13_150_microcenter_hardware_gondola':
      return buildMicrocenterHardwareGondola(mats, options, hingedParts, explodableParts, hingedSet);
    case 'kit13_151_microcenter_test_bench':
      return buildMicrocenterTestBench(mats, options, hingedParts, explodableParts, hingedSet);
    case 'kit13_152_microcenter_eas_security_gate':
      return buildMicrocenterEasSecurityGate(mats, options, hingedParts, explodableParts, hingedSet);
    case 'kit13_153_microcenter_cpu_bundle_display':
      return buildMicrocenterCpuBundleRack(mats, options, hingedParts, explodableParts, hingedSet);
    case 'kit13_154_microcenter_pc_case_podium':
      return buildMicrocenterPcCasePodium(mats, options, hingedParts, explodableParts, hingedSet);
    case 'kit13_155_microcenter_monitor_arcade_bay':
      return buildMicrocenterMonitorArcadeBay(mats, options, hingedParts, explodableParts, hingedSet);
    case 'kit13_156_microcenter_backroom_cage_pallet':
      return buildMicrocenterBackroomCagePallet(mats, options, hingedParts, explodableParts, hingedSet);
    default:
      return buildMicrocenterRamAisleCase(mats, options, hingedParts, explodableParts, hingedSet);
  }
}

export { finalizePbrGeometry };
