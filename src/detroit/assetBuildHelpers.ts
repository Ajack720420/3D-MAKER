import * as THREE from 'three';
import {
  createBeveledGlassPanelGeometry,
  createBeveledSapiPlateGeometry,
  createBrilliantGemGeometry,
  createChamferedBoxGeometry,
  createFirearmCurvedTriggerGeometry,
  createGlassShardGeometry,
  createHexBoltHeadGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createOpticalRmrHoodGeometry,
  createPistolFrameProfileGeometry,
  createPistolSightProfileGeometry,
  createPistolSlideGeometry,
  createPistolTriggerGuardGeometry,
  createPlateCarrierContourGeometry,
  createTubularHandleGeometry,
  detroitPrng,
  finalizePbrGeometry,
} from './pbrGeometry';
import { DetroitMaterials } from './pbrMaterials';
import { DetroitAnimationClipInfo, DetroitAssetMetrics, DetroitNodeStat } from './detroitTypes';

export interface HingedPartSpec {
  group: THREE.Group;
  axis: 'x' | 'y' | 'z';
  closedRad: number;
  openRad: number;
  closedPos: THREE.Vector3;
  openSlideOffset?: THREE.Vector3;
}

export interface ExplodablePartSpec {
  object: THREE.Object3D;
  restPos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
}

export interface BuiltDetroitAsset {
  root: THREE.Group;
  hingedParts: HingedPartSpec[];
  explodableParts: ExplodablePartSpec[];
  animations: THREE.AnimationClip[];
  metrics: DetroitAssetMetrics;
  dispose: () => void;
}

export function addPart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  name: string,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  parent.add(m);
  return m;
}

/**
 * Builds a realistic brass cam-lock cylinder with outer bezel collar and keyhole slot.
 */
export function buildCamLockAssembly(
  mats: DetroitMaterials,
  name = 'Lock_Cylinder',
  radius = 0.011,
  depth = 0.018,
): THREE.Group {
  const group = new THREE.Group();
  group.name = name;

  const collarGeo = createLathedBeveledCylinder(radius * 1.25, depth * 0.35, 0.0015, 24);
  collarGeo.rotateX(Math.PI * 0.5);
  addPart(group, collarGeo, mats.chromeHardware, `${name}_Bezel`);

  const coreGeo = createLathedBeveledCylinder(radius, depth, 0.0015, 24);
  coreGeo.rotateX(Math.PI * 0.5);
  addPart(group, coreGeo, mats.brassLock, `${name}_BrassCore`, [0, 0, depth * 0.15]);

  const keyholeGeo = createChamferedBoxGeometry(radius * 0.28, radius * 1.1, depth * 0.25, 0.0005, 1);
  addPart(group, keyholeGeo, mats.polymerBlack, `${name}_Keyhole`, [0, 0, depth * 1.08]);

  return group;
}

/**
 * Reusable chamfered hex bolt head fastener.
 */
export function buildHexBolt(
  mats: DetroitMaterials,
  name = 'HexBolt',
  radius = 0.0045,
  height = 0.0035,
  mat?: THREE.Material,
): THREE.Mesh {
  const geo = createHexBoltHeadGeometry(radius, height);
  const m = new THREE.Mesh(geo, mat ?? mats.chromeHardware);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * Heavy laminated-steel padlock with brass keyway & hardened curved shackle.
 */
export function buildPadlockAssembly(
  mats: DetroitMaterials,
  name = 'Steel_Padlock',
  scale = 1.0,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Laminated stacked steel body plates
  for (let i = 0; i < 4; i++) {
    addPart(
      g,
      createChamferedBoxGeometry(0.044 * scale, 0.011 * scale, 0.024 * scale, 0.002 * scale, 1),
      i % 2 === 0 ? mats.brushedAluminum : mats.industrialSteelGray,
      `${name}_Plate_${i}`,
      [0, (-0.016 + i * 0.011) * scale, 0],
    );
  }
  // Brass bottom keyway & blue bumper band
  addPart(g, createChamferedBoxGeometry(0.0455 * scale, 0.009 * scale, 0.0255 * scale, 0.002 * scale, 1), mats.clinicalLightBlueTrim, `${name}_BumperBand`, [0, -0.016 * scale, 0]);
  addPart(g, createLathedBeveledCylinder(0.008 * scale, 0.004 * scale, 0.001 * scale, 18), mats.brassLock, `${name}_KeyCylinder`, [0, -0.024 * scale, 0]);

  // Hardened steel U-shackle
  const shackleGeo = createTubularHandleGeometry(0.026 * scale, 0.024 * scale, 0.0038 * scale);
  shackleGeo.rotateX(-Math.PI * 0.5);
  addPart(g, shackleGeo, mats.chromeHardware, `${name}_Shackle`, [0, 0.02 * scale, 0]);

  return g;
}

/**
 * Brass-cased pistol cartridge prop (.45 ACP / 9mm).
 */
export function buildCartridgeProp(
  mats: DetroitMaterials,
  name = 'Cartridge',
  caliber: '45' | '9mm' = '9mm',
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  const r = caliber === '45' ? 0.006 : 0.005;
  const caseH = caliber === '45' ? 0.022 : 0.019;
  addPart(g, createLathedBeveledCylinder(r, caseH, 0.0008, 16), mats.brassCartridge, `${name}_BrassCase`);
  const bulletGeo = new THREE.SphereGeometry(r * 0.94, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  bulletGeo.scale(1, 1.45, 1);
  finalizePbrGeometry(bulletGeo);
  addPart(g, bulletGeo, mats.copperBusbar, `${name}_FMJBullet`, [0, caseH - 0.001, 0]);
  return g;
}

/**
 * Red ribbed 12-gauge buckshot shotgun shell prop.
 */
export function buildShotgunShellProp(
  mats: DetroitMaterials,
  name = 'Shotshell_12GA',
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  addPart(g, createLathedBeveledCylinder(0.0102, 0.018, 0.001, 20), mats.brassCartridge, `${name}_HighBrassHead`);
  addPart(g, createLathedBeveledCylinder(0.0098, 0.048, 0.0012, 20), mats.shotgunShellRed, `${name}_RibbedHull`, [0, 0.017, 0]);
  return g;
}

export type PistolFinishVariant = 'nitride' | 'two-tone' | 'tactical';

/**
 * Builds a realistic compact semi-auto pistol prop (removable sub-object for Kit 1 & Kit 5).
 * Detailed: angled-shoulder slide, contoured polymer frame, stippled grip panels, hollow combat trigger guard,
 * exposed barrel chamber hood & extractor, crowned hollow muzzle, controls, 3-dot tritium sights, & optional RMR optic.
 */
export function buildCompactPistolProp(
  mats: DetroitMaterials,
  name = 'Pistol_Prop',
  variant: boolean | PistolFinishVariant = false,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const resolved: PistolFinishVariant =
    variant === true ? 'two-tone' : variant === false ? 'nitride' : variant;
  const slideMat = resolved === 'two-tone' ? mats.scuffedStainless : mats.gunNitrideBlack;
  const barrelMat =
    resolved === 'tactical'
      ? mats.bronzeMatchBarrel
      : resolved === 'two-tone'
        ? mats.scuffedStainless
        : mats.parkerizedSteel;

  // 1. Contoured Polymer Frame + Textured Stippled Grip Side Panels
  addPart(g, createPistolFrameProfileGeometry(0.0225), mats.polymerBlack, `${name}_Frame`, [0, 0, 0]);
  for (const sx of [-1, 1]) {
    addPart(
      g,
      createChamferedBoxGeometry(0.0026, 0.042, 0.028, 0.001, 2),
      mats.stippledGripPolymer,
      `${name}_GripPanel_${sx > 0 ? 'R' : 'L'}`,
      [sx * 0.0108, 0.034, -0.049],
      [-0.24, 0, 0],
    );
  }

  // Under-rail 3-slot Picatinny accessory mount
  for (let i = 0; i < 3; i++) {
    addPart(
      g,
      createChamferedBoxGeometry(0.0185, 0.0026, 0.0058, 0.0007, 1),
      mats.darkAnodizedMetal,
      `${name}_RailLug_${i}`,
      [0, 0.0626, 0.056 + i * 0.013],
    );
  }

  // Hollow combat D-loop trigger guard + crescent curved safety-blade trigger
  addPart(g, createPistolTriggerGuardGeometry(0.011), mats.polymerBlack, `${name}_TriggerGuard`, [0, 0, 0]);
  addPart(
    g,
    createFirearmCurvedTriggerGeometry(0.015, 0.004),
    mats.darkAnodizedMetal,
    `${name}_TriggerBlade`,
    [0, 0.0565, -0.002],
  );
  addPart(
    g,
    createFirearmCurvedTriggerGeometry(0.0105, 0.0018),
    mats.pushButtonRed,
    `${name}_TriggerSafety`,
    [0, 0.0555, 0.0002],
  );

  // Frame cross-pins, takedown tab, left-side slide stop lever & magazine release
  for (const [pinName, pz] of [['TriggerPin', -0.022], ['LockPin', 0.022]] as const) {
    const pinGeo = createLathedBeveledCylinder(0.0015, 0.0232, 0.0004, 10);
    pinGeo.rotateZ(Math.PI * 0.5);
    addPart(g, pinGeo, mats.parkerizedSteel, `${name}_${pinName}`, [0.0116, 0.069, pz]);
  }
  addPart(g, createChamferedBoxGeometry(0.0245, 0.0038, 0.0065, 0.0008, 1), mats.darkAnodizedMetal, `${name}_TakedownLever`, [0, 0.0695, 0.025]);
  addPart(g, createChamferedBoxGeometry(0.0026, 0.0038, 0.024, 0.0008, 1), mats.darkAnodizedMetal, `${name}_SlideStop`, [-0.0124, 0.0745, -0.018]);
  addPart(g, createLathedBeveledCylinder(0.003, 0.0245, 0.0006, 12), mats.darkAnodizedMetal, `${name}_MagRelease`, [0.0122, 0.0615, -0.029], [0, 0, Math.PI * 0.5]);

  // Tactile flared magazine baseplate + beveled magwell rim
  addPart(g, createChamferedBoxGeometry(0.0255, 0.0042, 0.047, 0.0018, 2), mats.darkAnodizedMetal, `${name}_MagwellFlare`, [0, 0.0075, -0.049]);
  addPart(g, createChamferedBoxGeometry(0.0235, 0.0082, 0.044, 0.0018, 2), mats.darkAnodizedMetal, `${name}_MagBase`, [0, 0.0038, -0.049]);

  // 2. Angled-Shoulder Sleek Machined Slide (carved sawtooth serrations & deep ejection pocket) + Backplate
  addPart(g, createPistolSlideGeometry(0.178, 0.025, 0.0215), slideMat, `${name}_Slide`, [0, 0.0875, 0.01]);
  addPart(g, createChamferedBoxGeometry(0.0175, 0.0155, 0.0022, 0.0006, 1), mats.darkAnodizedMetal, `${name}_SlideBackplate`, [0, 0.087, -0.079]);

  // 3. Recessed Match Barrel Chamber Hood, Extractor Claw, Hollow Crowned Muzzle & Dual-Hole Recoil Bushing
  addPart(g, createChamferedBoxGeometry(0.0145, 0.0072, 0.036, 0.0016, 2), barrelMat, `${name}_EjectionHood`, [0.0024, 0.0928, 0.016]);
  addPart(g, createChamferedBoxGeometry(0.0022, 0.004, 0.024, 0.0006, 1), mats.darkAnodizedMetal, `${name}_ExtractorClaw`, [0.0118, 0.089, -0.004]);

  const barrelLen = resolved === 'tactical' ? 0.168 : 0.162;
  const barrelGeo = createHollowLathedCylinder(0.0066, 0.0045, barrelLen, 0.0009, 20);
  barrelGeo.rotateX(Math.PI * 0.5);
  addPart(g, barrelGeo, barrelMat, `${name}_Barrel`, [0, 0.088, -0.061]);
  // Dark rifled bore interior cylinder slightly recessed inside muzzle crown
  const boreGeo = createLathedBeveledCylinder(0.0043, 0.04, 0.0002, 14);
  boreGeo.rotateX(Math.PI * 0.5);
  addPart(g, boreGeo, mats.rubberGasket, `${name}_BarrelBore`, [0, 0.088, 0.060]);

  if (resolved === 'tactical') {
    const protectorGeo = createLathedBeveledCylinder(0.0074, 0.0105, 0.0012, 18);
    protectorGeo.rotateX(Math.PI * 0.5);
    addPart(g, protectorGeo, mats.darkAnodizedMetal, `${name}_ThreadProtector`, [0, 0.088, 0.0975]);
  }

  // Guide rod + recessed spring bushing flush inside slide nose
  const guideGeo = createLathedBeveledCylinder(0.004, 0.095, 0.001, 14);
  guideGeo.rotateX(Math.PI * 0.5);
  addPart(g, guideGeo, mats.parkerizedSteel, `${name}_RecoilRod`, [0, 0.079, 0.004]);
  const plugGeo = createHollowLathedCylinder(0.0044, 0.0021, 0.006, 0.0006, 14);
  plugGeo.rotateX(Math.PI * 0.5);
  addPart(g, plugGeo, mats.darkAnodizedMetal, `${name}_RecoilPlug`, [0, 0.079, 0.0935]);

  // 4. Swept Dovetailed 3-Dot Iron Sights (open U-notch rear blades!) & Transparent Coated RMR Micro Red-Dot
  addPart(g, createPistolSightProfileGeometry(0.0032, 0.0052, 0.0082, false), mats.darkAnodizedMetal, `${name}_FrontSight`, [0, 0.0978, 0.087]);
  addPart(g, createLathedBeveledCylinder(0.0008, 0.0014, 0.0002, 8), mats.ledGreenActive, `${name}_FrontTritiumDot`, [0, 0.101, 0.083], [Math.PI * 0.5, 0, 0]);
  for (const sx of [-1, 1]) {
    addPart(g, createPistolSightProfileGeometry(0.0046, 0.0052, 0.0082, true), mats.darkAnodizedMetal, `${name}_RearSightBlade_${sx > 0 ? 'R' : 'L'}`, [sx * 0.0046, 0.0978, -0.067]);
    addPart(g, createLathedBeveledCylinder(0.0007, 0.0014, 0.0002, 8), mats.whiteHdpe, `${name}_RearDot_${sx > 0 ? 'R' : 'L'}`, [sx * 0.0046, 0.1008, -0.070], [Math.PI * 0.5, 0, 0]);
  }
  addPart(g, createChamferedBoxGeometry(0.0138, 0.0018, 0.008, 0.0004, 1), mats.darkAnodizedMetal, `${name}_RearSightBase`, [0, 0.0982, -0.067]);

  if (resolved === 'tactical') {
    // Low-profile owl-ear Trijicon-style RMR Micro Red-Dot Optic housing + clear ruby lens + emitter dot
    addPart(g, createChamferedBoxGeometry(0.022, 0.0034, 0.036, 0.001, 1), mats.darkAnodizedMetal, `${name}_RmrBase`, [0, 0.0992, -0.038]);
    addPart(g, createOpticalRmrHoodGeometry(0.0224, 0.014, 0.034), mats.gunNitrideBlack, `${name}_RmrArch`, [0, 0.0998, -0.034]);
    addPart(g, createChamferedBoxGeometry(0.0148, 0.0085, 0.0012, 0.0003, 1), mats.opticRubyLens, `${name}_RmrLens`, [0, 0.1068, -0.033], [0, 0, 0], true, false);
    addPart(g, createLathedBeveledCylinder(0.0008, 0.001, 0.0002, 8), mats.ledRedActive, `${name}_RmrEmitterDot`, [0, 0.1068, -0.0332], [Math.PI * 0.5, 0, 0]);
    addPart(g, createLathedBeveledCylinder(0.0022, 0.002, 0.0003, 10), mats.brassLock, `${name}_RmrWindage`, [0.0108, 0.1005, -0.042], [0, 0, Math.PI * 0.5]);
  } else {
    // Precision MOS optic cover plate with twin flush screws
    addPart(g, createChamferedBoxGeometry(0.0165, 0.0014, 0.031, 0.0005, 1), mats.darkAnodizedMetal, `${name}_MosCoverPlate`, [0, 0.0984, -0.038]);
    for (const sz of [-0.048, -0.028]) {
      addPart(g, createLathedBeveledCylinder(0.0013, 0.0016, 0.0003, 8), mats.parkerizedSteel, `${name}_MosScrew_${sz}`, [0, 0.0986, sz]);
    }
  }

  return g;
}

/**
 * Builds a large Michigan dispensary deli-style apothecary weed jar packed full of
 * multi-layered frosted bud nuggets, amber pistils, hollow clear glass body, airtight seal & bulk strain label.
 */
export function buildCannabisJarProp(
  mats: DetroitMaterials,
  name = 'Deli_Weed_Jar',
  height = 0.162,
  radius = 0.052,
  strainIndex = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const rand = detroitPrng(name.length * 173 + strainIndex * 41 + 91);
  const labelMats = [mats.strainJarLabelMat, mats.strainGelatoLabelMat, mats.strainRuntzLabelMat];
  const labelMat = labelMats[((strainIndex % 3) + 3) % 3];
  const primaryBudMat = strainIndex % 3 === 2 ? mats.cannabisBudExotic : mats.cannabisBud;
  const accentBudMat = strainIndex % 3 === 1 ? mats.cannabisBudFrost : mats.cannabisBud;

  // 1. Dense packed inner bud mound so the jar reads completely stuffed from all angles
  const coreH = height * 0.54;
  const coreGeo = new THREE.CylinderGeometry(radius * 0.72, radius * 0.80, coreH, 14, 2);
  const corePos = coreGeo.getAttribute('position');
  for (let v = 0; v < corePos.count; v++) {
    const bump = 0.88 + rand() * 0.24;
    corePos.setXYZ(v, corePos.getX(v) * bump, corePos.getY(v), corePos.getZ(v) * bump);
  }
  finalizePbrGeometry(coreGeo);
  addPart(g, coreGeo, primaryBudMat, `${name}_BudMassCore`, [0, height * 0.06 + coreH * 0.5, 0]);

  // 2. 28 sculpted chunky outer & top-mound cannabis nugs + amber pistil flecks packed tight against the glass
  const layers = 4;
  const nugsPerLayer = 7;
  for (let layer = 0; layer < layers; layer++) {
    const tLayer = layer / (layers - 1);
    const ly = height * (0.12 + tLayer * 0.52);
    const ringR = radius * (layer === layers - 1 ? 0.36 : 0.56);
    for (let k = 0; k < nugsPerLayer; k++) {
      const idx = layer * nugsPerLayer + k;
      const theta = (k / nugsPerLayer) * Math.PI * 2 + layer * 0.48 + (rand() - 0.5) * 0.28;
      const nugR = radius * (0.26 + rand() * 0.11);
      const nugGeo = new THREE.DodecahedronGeometry(nugR, 1);
      const pos = nugGeo.getAttribute('position');
      for (let v = 0; v < pos.count; v++) {
        const s = 0.76 + rand() * 0.46;
        pos.setXYZ(v, pos.getX(v) * s, pos.getY(v) * (0.82 + rand() * 0.34), pos.getZ(v) * s);
      }
      finalizePbrGeometry(nugGeo);
      const nugMat = idx % 3 === 0 ? accentBudMat : idx % 5 === 0 ? mats.cannabisBudExotic : primaryBudMat;
      const nx = Math.cos(theta) * (ringR * (0.72 + rand() * 0.28));
      const nz = Math.sin(theta) * (ringR * (0.72 + rand() * 0.28));
      addPart(
        g,
        nugGeo,
        nugMat,
        `${name}_BudNug_${idx}`,
        [nx, ly + (rand() - 0.5) * 0.012, nz],
        [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI],
      );

      // Add subtle orange/amber stigma clusters on visible outer nugs
      if (k % 2 === 0 && layer < 3) {
        const hairGeo = createChamferedBoxGeometry(nugR * 0.35, nugR * 0.18, nugR * 0.42, 0.0005, 1);
        addPart(
          g,
          hairGeo,
          mats.cannabisPistil,
          `${name}_Pistil_${idx}`,
          [nx * 1.12, ly + nugR * 0.18, nz * 1.12],
          [rand(), theta, rand()],
        );
      }
    }
  }

  // 3. Thick wide-mouth apothecary glass base puck + hollow glass body + rolled rim
  addPart(
    g,
    createLathedBeveledCylinder(radius * 0.99, height * 0.06, 0.004, 28),
    mats.temperedGlass,
    `${name}_GlassBase`,
    [0, 0, 0],
    [0, 0, 0],
    false,
    false,
  );
  addPart(
    g,
    createHollowLathedCylinder(radius, radius * 0.91, height * 0.74, 0.0035, 28),
    mats.temperedGlass,
    `${name}_GlassWall`,
    [0, height * 0.04, 0],
    [0, 0, 0],
    false,
    false,
  );
  addPart(
    g,
    createHollowLathedCylinder(radius * 0.94, radius * 0.85, height * 0.055, 0.002, 28),
    mats.temperedGlass,
    `${name}_GlassNeck`,
    [0, height * 0.74, 0],
    [0, 0, 0],
    false,
    false,
  );

  // 4. Lower-front deli strain label (leaves upper 60% clear to showcase packed buds)
  const labelGeo = new THREE.CylinderGeometry(
    radius * 1.012,
    radius * 1.012,
    height * 0.29,
    24,
    1,
    true,
    -Math.PI * 0.42,
    Math.PI * 0.84,
  );
  addPart(g, labelGeo, labelMat, `${name}_DeliLabel`, [0, height * 0.21, 0]);

  // 5. Airtight silicone gasket + wide-mouth knurled metal apothecary lid + top medallion
  addPart(g, createLathedBeveledCylinder(radius * 0.96, height * 0.028, 0.0015, 28), mats.rubberGasket, `${name}_SealGasket`, [0, height * 0.785, 0]);
  addPart(g, createLathedBeveledCylinder(radius * 1.02, height * 0.165, 0.004, 28), mats.darkAnodizedMetal, `${name}_DeliLid`, [0, height * 0.805, 0]);
  addPart(g, createHollowLathedCylinder(radius * 1.035, radius * 0.97, height * 0.095, 0.002, 28), mats.knurledSteelDark, `${name}_LidKnurlCollar`, [0, height * 0.835, 0]);
  addPart(g, createLathedBeveledCylinder(radius * 0.78, height * 0.015, 0.002, 24), mats.brushedAluminum, `${name}_LidTopCap`, [0, height * 0.968, 0]);

  return g;
}

/**
 * Builds a luxury 14K gold cathedral solitaire ring with 6-prong gallery, brilliant-cut diamond & pavé shoulders.
 */
export function buildGoldRingProp(
  mats: DetroitMaterials,
  name = 'Gold_Ring',
  scale = 1.0,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Comfort-fit tapered shank
  const bandGeo = new THREE.TorusGeometry(0.0102 * scale, 0.0021 * scale, 20, 44);
  finalizePbrGeometry(bandGeo);
  addPart(g, bandGeo, mats.goldJewelry, `${name}_Band`, [0, 0.0124 * scale, 0]);

  // Smoothly tapered cylindrical cathedral shoulders sweeping from shank up into gallery
  for (const side of [-1, 1]) {
    const shGeo = createLathedBeveledCylinder(0.00175 * scale, 0.0064 * scale, 0.0006 * scale, 14);
    addPart(
      g,
      shGeo,
      mats.goldJewelry,
      `${name}_Shoulder_${side > 0 ? 'R' : 'L'}`,
      [side * 0.008 * scale, 0.0192 * scale, 0],
      [0, 0, side * 0.72],
    );
    // Flush shoulder pavé accent stone nestled inside the cathedral rise
    const accentGem = createBrilliantGemGeometry(0.0011 * scale, 0.0013 * scale);
    addPart(
      g,
      accentGem,
      mats.diamondGem,
      `${name}_ShoulderGem_${side > 0 ? 'R' : 'L'}`,
      [side * 0.0064 * scale, 0.0226 * scale, 0],
      [0, 0, -side * 0.45],
    );
  }

  // Open under-gallery collar ring
  const galleryGeo = createHollowLathedCylinder(0.0036 * scale, 0.0023 * scale, 0.0024 * scale, 0.0005 * scale, 18);
  addPart(g, galleryGeo, mats.goldJewelry, `${name}_GalleryCollar`, [0, 0.0218 * scale, 0]);

  // 6-prong Tiffany crown claws with rounded platinum bead tips gripping the stone
  for (let p = 0; p < 6; p++) {
    const ang = (p / 6) * Math.PI * 2;
    const pr = 0.0035 * scale;
    const prongGeo = createLathedBeveledCylinder(0.00062 * scale, 0.0046 * scale, 0.0003 * scale, 8);
    addPart(
      g,
      prongGeo,
      mats.chromeHardware,
      `${name}_Prong_${p}`,
      [Math.cos(ang) * pr, 0.0218 * scale, Math.sin(ang) * pr],
      [Math.sin(ang) * 0.22, 0, -Math.cos(ang) * 0.22],
    );
    const tipGeo = new THREE.SphereGeometry(0.00068 * scale, 10, 8);
    finalizePbrGeometry(tipGeo);
    addPart(
      g,
      tipGeo,
      mats.chromeHardware,
      `${name}_ProngTip_${p}`,
      [Math.cos(ang) * (pr + 0.0008 * scale), 0.0265 * scale, Math.sin(ang) * (pr + 0.0008 * scale)],
    );
  }

  // True round brilliant-cut solitaire diamond
  const gemGeo = createBrilliantGemGeometry(0.0039 * scale, 0.0045 * scale);
  addPart(g, gemGeo, mats.diamondGem, `${name}_Diamond`, [0, 0.0252 * scale, 0]);

  return g;
}

/**
 * Builds a luxury chronograph wristwatch prop:
 * lugged case, fluted tachymeter bezel, articulated 3-link Oyster bracelet & clasp,
 * sunken chronograph dial, hour/minute/second hands, domed crystal, screw-down crown & pushers.
 */
export function buildWristwatchProp(
  mats: DetroitMaterials,
  name = 'Wristwatch',
  goldTone = false,
  scale = 1.0,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const caseMat = goldTone ? mats.goldJewelry : mats.brushedAluminum;
  const accentMat = goldTone ? mats.goldJewelry : mats.chromeHardware;
  const r = 0.0215 * scale;

  // Articulated 3-link Oyster bracelet wrapped ergonomically around wrist loop (flush to watch lugs)
  const bracelet = new THREE.Group();
  bracelet.name = `${name}_OysterBracelet`;
  const linkCount = 20;
  const rx = 0.0265 * scale;
  const ry = 0.023 * scale;
  const cy = 0.0265 * scale;

  for (let i = 0; i < linkCount; i++) {
    const theta = (i / linkCount) * Math.PI * 2;
    // Skip only the top crown arc directly occupied by the circular watch case
    if (Math.sin(theta) > 0.78) continue;
    const lx = Math.cos(theta) * rx;
    const ly = cy + Math.sin(theta) * ry;
    const rotZ = theta - Math.PI * 0.5;

    // 3-piece link: two brushed outer rails + polished center link
    const linkGroup = new THREE.Group();
    linkGroup.position.set(lx, ly, 0);
    linkGroup.rotation.z = rotZ;
    addPart(linkGroup, createChamferedBoxGeometry(0.0085 * scale, 0.0028 * scale, 0.0052 * scale, 0.0006 * scale, 1), caseMat, `LinkOuterA_${i}`, [0, 0, -0.0064 * scale]);
    addPart(linkGroup, createChamferedBoxGeometry(0.0088 * scale, 0.0031 * scale, 0.0068 * scale, 0.0006 * scale, 1), accentMat, `LinkCenter_${i}`, [0, 0, 0]);
    addPart(linkGroup, createChamferedBoxGeometry(0.0085 * scale, 0.0028 * scale, 0.0052 * scale, 0.0006 * scale, 1), caseMat, `LinkOuterB_${i}`, [0, 0, 0.0064 * scale]);
    bracelet.add(linkGroup);
  }
  // Solid curved end-links bridging seamlessly between the 12/6 o'clock lugs & case flank
  for (const sx of [-1, 1]) {
    addPart(
      bracelet,
      createChamferedBoxGeometry(0.011 * scale, 0.0052 * scale, 0.0165 * scale, 0.0014 * scale, 2),
      caseMat,
      `${name}_SolidEndLink_${sx > 0 ? '12' : '6'}`,
      [sx * r * 0.96, 0.0445 * scale, 0],
      [0, 0, -sx * 0.42],
    );
  }
  // Folding deployment clasp with buckle safety latch at bottom
  addPart(bracelet, createChamferedBoxGeometry(0.019 * scale, 0.0046 * scale, 0.02 * scale, 0.001 * scale, 2), caseMat, `${name}_DeploymentClasp`, [0, 0.0025 * scale, 0]);
  addPart(bracelet, createChamferedBoxGeometry(0.009 * scale, 0.0022 * scale, 0.014 * scale, 0.0006 * scale, 1), accentMat, `${name}_ClaspFlap`, [0, 0.0008 * scale, 0]);
  g.add(bracelet);

  // Sculpted watch case mid-body + 4 tapered lugs cradling the solid end-links
  const caseGeo = createLathedBeveledCylinder(r, 0.0105 * scale, 0.0022 * scale, 36);
  addPart(g, caseGeo, caseMat, `${name}_Case`, [0, 0.044 * scale, 0]);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(
        g,
        createChamferedBoxGeometry(0.0125 * scale, 0.0076 * scale, 0.0042 * scale, 0.0012 * scale, 2),
        caseMat,
        `${name}_Lug_${sx}_${sz}`,
        [sx * r * 0.95, 0.0468 * scale, sz * 0.0098 * scale],
        [0, 0, -sx * 0.34],
      );
    }
  }

  // Hollow stepped fluted bezel ring around dial
  const bezelRingGeo = createHollowLathedCylinder(r * 0.96, r * 0.82, 0.0032 * scale, 0.0007 * scale, 36);
  addPart(g, bezelRingGeo, mats.knurledChrome, `${name}_FlutedBezel`, [0, 0.054 * scale, 0]);

  // Sunburst chronograph dial + applied center pinion cap
  const dialGeo = new THREE.CylinderGeometry(r * 0.82, r * 0.82, 0.0014 * scale, 36);
  addPart(g, dialGeo, mats.watchDialMat, `${name}_Dial`, [0, 0.0542 * scale, 0]);
  addPart(g, createLathedBeveledCylinder(0.0014 * scale, 0.0018 * scale, 0.0003 * scale, 12), accentMat, `${name}_PinionCap`, [0, 0.055 * scale, 0]);

  // Hour, Minute, and Red-Tipped Chronograph Second Hands (classic 10:10:35)
  addPart(g, createChamferedBoxGeometry(0.0018 * scale, 0.0006 * scale, r * 0.48, 0.0002 * scale, 1), accentMat, `${name}_HourHand`, [-0.0038 * scale, 0.0556 * scale, -0.0022 * scale], [0, 1.05, 0]);
  addPart(g, createChamferedBoxGeometry(0.0015 * scale, 0.0006 * scale, r * 0.68, 0.0002 * scale, 1), accentMat, `${name}_MinuteHand`, [0.0042 * scale, 0.0561 * scale, -0.0042 * scale], [0, -0.78, 0]);
  const secPivot = new THREE.Group();
  secPivot.name = `${name}_ChronoSecondHand_Pivot`;
  secPivot.position.set(0, 0.0566 * scale, 0);
  secPivot.rotation.set(0, 0.25, 0);
  addPart(secPivot, createChamferedBoxGeometry(0.0007 * scale, 0.0005 * scale, r * 0.74, 0.0001 * scale, 1), mats.pushButtonRed, `${name}_ChronoSecondHand`, [0, 0, 0.005 * scale], [0, 0, 0]);
  g.add(secPivot);

  // Domed AR-coated sapphire crystal
  const crystalGeo = createLathedBeveledCylinder(r * 0.84, 0.0022 * scale, 0.0008 * scale, 36);
  addPart(g, crystalGeo, mats.temperedGlass, `${name}_SapphireCrystal`, [0, 0.0562 * scale, 0], [0, 0, 0], false, false);

  // Crown guards, knurled screw-down crown & twin chrono pushers (at 3 o'clock = +Z/+X side)
  addPart(g, createChamferedBoxGeometry(0.004 * scale, 0.0055 * scale, 0.012 * scale, 0.001 * scale, 1), caseMat, `${name}_CrownGuards`, [0, 0.049 * scale, r * 0.98]);
  const crownGeo = createLathedBeveledCylinder(0.0036 * scale, 0.0048 * scale, 0.0008 * scale, 18);
  crownGeo.rotateX(Math.PI * 0.5);
  addPart(g, crownGeo, mats.knurledChrome, `${name}_ScrewCrown`, [0, 0.049 * scale, r * 1.02]);

  const pusherGeo = createLathedBeveledCylinder(0.002 * scale, 0.0042 * scale, 0.0005 * scale, 12);
  pusherGeo.rotateX(Math.PI * 0.5);
  addPart(g, pusherGeo, accentMat, `${name}_PusherStart`, [0.0095 * scale, 0.049 * scale, r * 0.94], [0, 0.42, 0]);
  addPart(g, pusherGeo, accentMat, `${name}_PusherReset`, [-0.0095 * scale, 0.049 * scale, r * 0.94], [0, -0.42, 0]);

  return g;
}

export type TacticalGrenadeVariant = 'frag' | 'flashbang' | 'smoke';

/**
 * Builds a detailed tactical ordnance prop (M67 Frag, M84 Stun Flashbang, or M18 Smoke Canister)
 * with machined fuse assembly, curved striker safety spoon, cotter pin & circular pull ring.
 */
export function buildGrenadeProp(
  mats: DetroitMaterials,
  name = 'Tactical_Grenade',
  variant: TacticalGrenadeVariant = 'frag',
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  let fuseBaseY = 0.064;
  let bodyRadius = 0.031;

  if (variant === 'frag') {
    // Sculpted ovoid M67 fragmentation steel hull + equatorial weld collar
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.014, 0.001),
      new THREE.Vector2(0.025, 0.011),
      new THREE.Vector2(0.031, 0.028),
      new THREE.Vector2(0.0325, 0.034),
      new THREE.Vector2(0.031, 0.040),
      new THREE.Vector2(0.026, 0.056),
      new THREE.Vector2(0.014, 0.065),
      new THREE.Vector2(0.0, 0.065),
    ];
    const hullGeo = new THREE.LatheGeometry(pts, 28);
    finalizePbrGeometry(hullGeo, 6.0);
    addPart(g, hullGeo, mats.oliveDrabSteel, `${name}_FragHull`);

    // Subtle raised cast-iron equatorial weld ring & yellow HE band
    addPart(
      g,
      createHollowLathedCylinder(0.0328, 0.029, 0.004, 0.001, 24),
      mats.yellowPolyStrap,
      `${name}_HEBand`,
      [0, 0.032, 0],
    );
    fuseBaseY = 0.064;
    bodyRadius = 0.031;
  } else if (variant === 'flashbang') {
    // Machined M84 stun canister with dual fluted hex end caps & perforated emission band
    bodyRadius = 0.021;
    fuseBaseY = 0.094;
    addPart(g, createLathedBeveledCylinder(0.022, 0.016, 0.002, 6), mats.parkerizedSteel, `${name}_HexBase`, [0, 0, 0]);
    addPart(g, createLathedBeveledCylinder(0.0195, 0.062, 0.0015, 24), mats.gunNitrideBlack, `${name}_BodyTube`, [0, 0.015, 0]);
    addPart(g, createLathedBeveledCylinder(0.0205, 0.007, 0.001, 24), mats.brassCartridge, `${name}_StunCollar`, [0, 0.058, 0]);
    // Radial port vents around middle sleeve
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addPart(
        g,
        createLathedBeveledCylinder(0.0032, 0.004, 0.0008, 12),
        mats.polymerBlack,
        `${name}_VentPort_${i}`,
        [Math.cos(a) * 0.0185, 0.038, Math.sin(a) * 0.0185],
        [Math.sin(a) * Math.PI * 0.5, 0, -Math.cos(a) * Math.PI * 0.5],
      );
    }
    addPart(g, createLathedBeveledCylinder(0.022, 0.018, 0.002, 6), mats.parkerizedSteel, `${name}_HexTop`, [0, 0.076, 0]);
  } else {
    // Tall M18 tactical smoke canister with rolled crimp seams & yellow smoke band
    bodyRadius = 0.028;
    fuseBaseY = 0.102;
    addPart(g, createLathedBeveledCylinder(0.029, 0.007, 0.002, 24), mats.darkAnodizedMetal, `${name}_BottomCrimp`, [0, 0, 0]);
    addPart(g, createLathedBeveledCylinder(0.0275, 0.088, 0.002, 26), mats.oliveDrabSteel, `${name}_SmokeCylinder`, [0, 0.006, 0]);
    addPart(g, createLathedBeveledCylinder(0.028, 0.012, 0.0008, 26), mats.yellowPolyStrap, `${name}_SmokeStripe`, [0, 0.068, 0]);
    addPart(g, createLathedBeveledCylinder(0.029, 0.009, 0.0025, 24), mats.darkAnodizedMetal, `${name}_TopCrimp`, [0, 0.093, 0]);
  }

  // Threaded brass fuse neck & M213 striker head block
  addPart(g, createLathedBeveledCylinder(0.0095, 0.012, 0.0012, 18), mats.brassLock, `${name}_FuseNeck`, [0, fuseBaseY, 0]);
  addPart(g, createChamferedBoxGeometry(0.018, 0.016, 0.015, 0.002, 2), mats.scuffedStainless, `${name}_FuseHead`, [0, fuseBaseY + 0.016, 0]);

  // Spring-steel curved safety spoon lever hugging right side of grenade
  addPart(g, createChamferedBoxGeometry(0.014, 0.0032, 0.018, 0.0008, 1), mats.oliveDrabSteel, `${name}_SpoonTop`, [0.008, fuseBaseY + 0.024, 0], [0, 0, -0.18]);
  addPart(
    g,
    createChamferedBoxGeometry(0.0035, 0.048, 0.013, 0.0008, 1),
    mats.oliveDrabSteel,
    `${name}_SpoonBlade`,
    [bodyRadius * 0.92, fuseBaseY - 0.006, 0],
    [0, 0, 0.22],
  );

  // Brass cotter pin + circular chrome pull ring
  const pinGeo = createLathedBeveledCylinder(0.0014, 0.024, 0.0004, 10);
  pinGeo.rotateX(Math.PI * 0.5);
  addPart(g, pinGeo, mats.brassCartridge, `${name}_CotterPin`, [0, fuseBaseY + 0.017, 0.003]);

  const ringGeo = new THREE.TorusGeometry(0.0125, 0.0016, 10, 24);
  finalizePbrGeometry(ringGeo);
  addPart(g, ringGeo, mats.chromeHardware, `${name}_PullRing`, [-0.012, fuseBaseY + 0.013, 0.014], [0.42, 0.35, 0.2]);

  return g;
}

/**
 * Builds a Level IV Shooter's-Cut Plate Carrier Body Armor vest prop
 * with 1000D Cordura contour, front SAPI trauma plate pocket, PALS/MOLLE webbing rows,
 * padded shoulder straps with polymer buckles, side cummerbund & NIJ IV ID patch.
 */
export function buildBodyArmorProp(
  mats: DetroitMaterials,
  name = 'Body_Armor_Carrier',
  scale = 1.0,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // 1. Contoured Cordura torso shell (0.28m wide x 0.34m tall)
  addPart(
    g,
    createPlateCarrierContourGeometry(0.28 * scale, 0.34 * scale, 0.036 * scale),
    mats.tacticalCordura,
    `${name}_CorduraShell`,
    [0, 0, 0],
  );

  // 2. Breathable 3D spacer-mesh rear backing pad peeking smoothly under collar & hem
  addPart(
    g,
    createPlateCarrierContourGeometry(0.292 * scale, 0.348 * scale, 0.012 * scale),
    mats.polymerBlack,
    `${name}_PaddingLiner`,
    [0, -0.004 * scale, 0],
  );

  // 3. Raised Shooter's-Cut 10x12 Ceramic SAPI Plate Pocket on chest/belly
  addPart(
    g,
    createBeveledSapiPlateGeometry(0.205 * scale, 0.245 * scale, 0.021 * scale),
    mats.tacticalCordura,
    `${name}_SapiPlatePocket`,
    [0, 0.031 * scale, 0.022 * scale],
  );

  // 4. Three rows of heavy-duty PALS / MOLLE tactical webbing across lower chest & belly
  for (let row = 0; row < 3; row++) {
    const rz = (0.042 + row * 0.036) * scale;
    addPart(
      g,
      createChamferedBoxGeometry(0.194 * scale, 0.0045 * scale, 0.018 * scale, 0.0012 * scale, 1),
      mats.tacticalWebbing,
      `${name}_MolleRow_${row + 1}`,
      [0, 0.052 * scale, rz],
    );
    // Vertical bar-tack stitch dividers
    for (let col = -2; col <= 2; col++) {
      addPart(
        g,
        createChamferedBoxGeometry(0.004 * scale, 0.0052 * scale, 0.019 * scale, 0.0006 * scale, 1),
        mats.darkAnodizedMetal,
        `${name}_BarTack_${row}_${col}`,
        [col * 0.036 * scale, 0.0525 * scale, rz],
      );
    }
  }

  // 5. Upper chest Hook-and-Loop Velcro ID patch ("NIJ LEVEL IV · CERAMIC PLATE")
  addPart(
    g,
    createChamferedBoxGeometry(0.112 * scale, 0.005 * scale, 0.052 * scale, 0.0015 * scale, 1),
    mats.tacticalWebbing,
    `${name}_VelcroBase`,
    [0, 0.051 * scale, -0.026 * scale],
  );
  addPart(
    g,
    createChamferedBoxGeometry(0.104 * scale, 0.003 * scale, 0.046 * scale, 0.0008 * scale, 1, 1.0, true),
    mats.armorPatchMat,
    `${name}_NIJ4Patch`,
    [0, 0.0535 * scale, -0.026 * scale],
  );

  // 6. Padded tactical shoulder straps + polymer tri-glide D-ring buckles
  for (const sx of [-1, 1]) {
    addPart(
      g,
      createChamferedBoxGeometry(0.044 * scale, 0.016 * scale, 0.068 * scale, 0.004 * scale, 2),
      mats.tacticalWebbing,
      `${name}_ShoulderPad_${sx > 0 ? 'R' : 'L'}`,
      [sx * 0.056 * scale, 0.036 * scale, -0.145 * scale],
      [0.24, 0, 0],
    );
    addPart(
      g,
      createChamferedBoxGeometry(0.04 * scale, 0.008 * scale, 0.022 * scale, 0.002 * scale, 1),
      mats.polymerBlack,
      `${name}_ShoulderBuckle_${sx > 0 ? 'R' : 'L'}`,
      [sx * 0.056 * scale, 0.041 * scale, -0.112 * scale],
      [0.14, 0, 0],
    );
  }

  // 7. Side cummerbund wings + quick-release Cobra buckles
  for (const sx of [-1, 1]) {
    addPart(
      g,
      createChamferedBoxGeometry(0.042 * scale, 0.018 * scale, 0.115 * scale, 0.004 * scale, 2),
      mats.tacticalWebbing,
      `${name}_Cummerbund_${sx > 0 ? 'R' : 'L'}`,
      [sx * 0.148 * scale, 0.018 * scale, 0.068 * scale],
      [0, sx * -0.12, sx * 0.18],
    );
    addPart(
      g,
      createChamferedBoxGeometry(0.026 * scale, 0.008 * scale, 0.032 * scale, 0.0018 * scale, 1),
      mats.darkAnodizedMetal,
      `${name}_QuickRelease_${sx > 0 ? 'R' : 'L'}`,
      [sx * 0.118 * scale, 0.044 * scale, 0.068 * scale],
    );
    addPart(
      g,
      createChamferedBoxGeometry(0.012 * scale, 0.009 * scale, 0.01 * scale, 0.001 * scale, 1),
      mats.brassLock,
      `${name}_CobraTab_${sx > 0 ? 'R' : 'L'}`,
      [sx * 0.118 * scale, 0.045 * scale, 0.068 * scale],
    );
  }

  return g;
}

/**
 * Builds a reusable cluster of beveled jagged glass shards resting on a surface.
 */
export function buildGlassShardsCluster(
  mats: DetroitMaterials,
  name = 'Glass_Fragments_Cluster',
  count = 10,
  spreadX = 0.9,
  spreadZ = 0.55,
  seed = 909,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  const rand = detroitPrng(seed);

  for (let i = 0; i < count; i++) {
    const w = 0.04 + rand() * 0.075;
    const l = 0.05 + rand() * 0.095;
    const shardGeo = createGlassShardGeometry(seed + i * 17, w, l, 0.005);
    const sx = (rand() - 0.5) * spreadX;
    const sz = (rand() - 0.5) * spreadZ;
    addPart(
      g,
      shardGeo,
      mats.smashedGlassEdge,
      `${name}_Shard_${i + 1}`,
      [sx, 0.003 + (i % 3) * 0.001, sz],
      [(rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08],
      false,
      true,
    );
  }
  return g;
}

export function isLoopingClipName(name: string): boolean {
  return /(_Loop|_Spin|_Patrol|_Fan|_Sweep|_Pulse|_Carousel)/i.test(name);
}

/**
 * Computes geometry triangle/vertex stats and node hierarchy for the Unity 6 Inspector.
 */
export function computeDetroitAssetMetrics(
  root: THREE.Group,
  hingedGroups: Set<THREE.Object3D>,
  animations: THREE.AnimationClip[] = [],
): DetroitAssetMetrics {
  root.updateMatrixWorld(true);
  const bbox = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  if (!bbox.isEmpty()) {
    bbox.getSize(size);
  }

  let totalTriangles = 0;
  let totalVertices = 0;
  const nodes: DetroitNodeStat[] = [];

  for (const child of root.children) {
    let tris = 0;
    let verts = 0;
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.geometry) {
        const pos = obj.geometry.getAttribute('position');
        if (pos) {
          verts += pos.count;
          tris += obj.geometry.index
            ? Math.floor(obj.geometry.index.count / 3)
            : Math.floor(pos.count / 3);
        }
      }
    });
    totalTriangles += tris;
    totalVertices += verts;
    nodes.push({
      name: child.name || 'Part',
      kind: child instanceof THREE.Group ? 'group' : 'mesh',
      triangles: tris,
      hasPivot: hingedGroups.has(child) || child.name.toLowerCase().includes('hinge') || child.name.toLowerCase().includes('pivot'),
    });
  }

  const animationClips: DetroitAnimationClipInfo[] = animations.map((clip) => ({
    name: clip.name,
    durationSec: Number(clip.duration.toFixed(2)),
    trackCount: clip.tracks.length,
    loop: isLoopingClipName(clip.name),
  }));

  return {
    triangleCount: totalTriangles,
    vertexCount: totalVertices,
    partCount: nodes.length,
    dimensionsMeters: [
      Number(size.x.toFixed(3)),
      Number(size.y.toFixed(3)),
      Number(size.z.toFixed(3)),
    ],
    nodes,
    animationClips,
  };
}

export function disposeBuiltAsset(root: THREE.Group): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      obj.geometry.dispose();
    }
  });
}

export { createBeveledGlassPanelGeometry };
