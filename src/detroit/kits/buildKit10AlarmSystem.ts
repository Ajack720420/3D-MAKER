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
  createChamferedBoxGeometry,
  createCurvedWireGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createTrapezoidHoodGeometry,
  finalizePbrGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';

/**
 * Helper: builds a curved U-tube xenon flash emitter seated on y = 0.
 */
function createXenonUTubeGeometry(span = 0.022, height = 0.032, tubeR = 0.0038): THREE.BufferGeometry {
  const hs = span * 0.5;
  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-hs, 0, 0),
      new THREE.Vector3(-hs, height * 0.72, 0),
      new THREE.Vector3(-hs * 0.55, height, 0),
      new THREE.Vector3(0, height * 1.04, 0),
      new THREE.Vector3(hs * 0.55, height, 0),
      new THREE.Vector3(hs, height * 0.72, 0),
      new THREE.Vector3(hs, 0, 0),
    ],
    false,
    'centripetal',
    0.35,
  );
  const geo = new THREE.TubeGeometry(curve, 22, tubeR, 10, false);
  return finalizePbrGeometry(geo, 6.0);
}

/**
 * Helper: builds a ribbed Fresnel polycarbonate strobe dome seated at y = 0.
 */
function createStrobeFresnelDomeGeometry(radius = 0.056, height = 0.098): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(radius * 0.88, 0),
    new THREE.Vector2(radius, 0.004),
    new THREE.Vector2(radius * 0.99, height * 0.14),
    new THREE.Vector2(radius * 1.015, height * 0.17),
    new THREE.Vector2(radius * 0.96, height * 0.21),
    new THREE.Vector2(radius * 0.955, height * 0.34),
    new THREE.Vector2(radius * 0.985, height * 0.37),
    new THREE.Vector2(radius * 0.925, height * 0.41),
    new THREE.Vector2(radius * 0.92, height * 0.55),
    new THREE.Vector2(radius * 0.945, height * 0.58),
    new THREE.Vector2(radius * 0.87, height * 0.62),
  ];
  // Smooth hemispherical crown
  const crownSteps = 6;
  const crownStartY = height * 0.62;
  const crownH = height - crownStartY;
  const crownR = radius * 0.87;
  for (let i = 1; i <= crownSteps; i++) {
    const a = (i / crownSteps) * Math.PI * 0.5;
    pts.push(new THREE.Vector2(Math.cos(a) * crownR, crownStartY + Math.sin(a) * crownH));
  }
  pts.push(new THREE.Vector2(0, height));
  const geo = new THREE.LatheGeometry(pts, 28);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Helper: builds a flared exponential acoustic horn cone opening along +Y (base y = 0).
 */
function createExponentialHornGeometry(
  throatR = 0.012,
  mouthR = 0.044,
  length = 0.046,
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(throatR, 0),
    new THREE.Vector2(throatR * 1.18, length * 0.28),
    new THREE.Vector2(throatR * 1.65, length * 0.58),
    new THREE.Vector2(mouthR * 0.82, length * 0.84),
    new THREE.Vector2(mouthR, length),
    new THREE.Vector2(mouthR - 0.0025, length),
    new THREE.Vector2(throatR * 1.45, length * 0.58),
    new THREE.Vector2(throatR * 0.88, length * 0.14),
    new THREE.Vector2(0, length * 0.12),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  return finalizePbrGeometry(geo, 5.0);
}

/**
 * Helper: builds an internal conical parabolic strobe reflector seated at y = 0.
 */
function createParabolicReflectorGeometry(baseR = 0.016, topR = 0.042, height = 0.034): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(baseR, 0),
    new THREE.Vector2(topR * 0.72, height * 0.45),
    new THREE.Vector2(topR, height),
    new THREE.Vector2(topR - 0.002, height),
    new THREE.Vector2(baseR * 0.85, 0.003),
    new THREE.Vector2(0, 0.003),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Standalone Prop 1: Heavy-Duty Exterior Armored Bank Siren & Tamper Bell Box (0.24 x 0.34 x 0.14m)
 * Bottom-grounded at y = 0 so it can be placed standalone anywhere in Unity 6 or Chase exterior walls.
 */
export function buildExteriorArmoredSirenProp(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts?: HingedPartSpec[],
  hingedSet?: Set<THREE.Object3D>,
  name = 'Prop_Exterior_Armored_Siren',
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const active = options.switchesActive;
  const W = 0.24;
  const H = 0.32;
  const D = 0.13;
  const baseFootH = 0.012;

  // Grounded rubber vibration isolation foot + lower steel mounting cradle (y = 0..0.024)
  addPart(g, createChamferedBoxGeometry(W + 0.02, baseFootH, D + 0.016, 0.003, 1), mats.rubberGasket, `${name}_BaseIsolationPad`, [0, baseFootH * 0.5, 0]);
  addPart(g, createChamferedBoxGeometry(W + 0.012, 0.012, D + 0.008, 0.003, 1), mats.darkAnodizedMetal, `${name}_BaseFlange`, [0, baseFootH + 0.006, 0]);

  const boxBaseY = baseFootH + 0.012;

  // Heavy NEMA Steel Armored Backbox (hollow 5-wall acoustic housing so interior horn is visible when open)
  const wallT = 0.012;
  addPart(g, createChamferedBoxGeometry(W, H, wallT, 0.003, 2), mats.officeSlateSteel, `${name}_BackWall`, [0, boxBaseY + H * 0.5, -D * 0.5 + wallT * 0.5]);
  addPart(g, createChamferedBoxGeometry(wallT, H, D - 0.022, 0.003, 2), mats.officeSlateSteel, `${name}_SideWallL`, [-W * 0.5 + wallT * 0.5, boxBaseY + H * 0.5, -0.011]);
  addPart(g, createChamferedBoxGeometry(wallT, H, D - 0.022, 0.003, 2), mats.officeSlateSteel, `${name}_SideWallR`, [W * 0.5 - wallT * 0.5, boxBaseY + H * 0.5, -0.011]);
  addPart(g, createChamferedBoxGeometry(W, wallT, D - 0.022, 0.003, 2), mats.officeSlateSteel, `${name}_TopWall`, [0, boxBaseY + H - wallT * 0.5, -0.011]);
  addPart(g, createChamferedBoxGeometry(W, wallT, D - 0.022, 0.003, 2), mats.officeSlateSteel, `${name}_BotWall`, [0, boxBaseY + wallT * 0.5, -0.011]);

  // Sloped brushed-stainless weather/rain visor hood projecting forward over the cover (sheds rain forward)
  addPart(
    g,
    createAngledWedgeHousingGeometry(W + 0.018, 0.032, D + 0.044, D + 0.014, 0.004),
    mats.scuffedStainless,
    `${name}_RainVisorHood`,
    [0, boxBaseY + H + 0.016, 0.008],
  );

  // Internal 118 dB Exponential Siren Horn Driver + Motor Drum + Tamper Microswitch (revealed when cover opens!)
  const hornCone = createExponentialHornGeometry(0.014, 0.048, 0.052);
  hornCone.rotateX(Math.PI * 0.5);
  addPart(g, hornCone, mats.toolCrimsonRed, `${name}_InternalHornCone`, [0, boxBaseY + H * 0.54, -0.016]);
  const phasePlug = createLathedBeveledCylinder(0.011, 0.022, 0.003, 16);
  phasePlug.rotateX(Math.PI * 0.5);
  addPart(g, phasePlug, mats.chromeHardware, `${name}_HornPhasePlug`, [0, boxBaseY + H * 0.54, 0.014]);
  const motorDrum = createLathedBeveledCylinder(0.032, 0.028, 0.003, 18);
  motorDrum.rotateX(Math.PI * 0.5);
  addPart(g, motorDrum, mats.darkAnodizedMetal, `${name}_SirenDriverMotor`, [0, boxBaseY + H * 0.54, -0.044]);

  // Internal green tamper microswitch PCB, brass terminals & red/black driver wires
  addPart(g, createChamferedBoxGeometry(0.068, 0.046, 0.006, 0.001, 1), mats.pcMotherboardPcbMat, `${name}_DriverPCB`, [0, boxBaseY + 0.068, -0.048]);
  for (const sx of [-0.024, 0.024]) {
    addPart(g, createChamferedBoxGeometry(0.007, 0.007, 0.008, 0.001, 1), mats.brassLock, `${name}_PcbStandoff_${sx > 0 ? 'R' : 'L'}`, [sx, boxBaseY + 0.068, -0.052]);
  }
  addPart(g, createChamferedBoxGeometry(0.024, 0.010, 0.008, 0.001, 1), mats.brassLock, `${name}_DriverTerminalBlock`, [0, boxBaseY + 0.052, -0.043]);
  addPart(g, createChamferedBoxGeometry(0.026, 0.024, 0.038, 0.002, 1), mats.darkAnodizedMetal, `${name}_TamperBracket`, [0.072, boxBaseY + H - 0.048, -0.040]);
  addPart(g, createChamferedBoxGeometry(0.016, 0.020, 0.016, 0.002, 1), mats.pushButtonRed, `${name}_TamperPlunger`, [0.072, boxBaseY + H - 0.048, -0.022]);
  addPart(
    g,
    createCurvedWireGeometry([[-0.018, boxBaseY + 0.088, -0.044], [-0.036, boxBaseY + 0.13, -0.028], [-0.014, boxBaseY + H * 0.52, -0.034]], 0.0028, 12, 6),
    mats.wireRed,
    `${name}_HornLeadRed`,
  );
  addPart(
    g,
    createCurvedWireGeometry([[0.018, boxBaseY + 0.088, -0.044], [0.038, boxBaseY + 0.13, -0.028], [0.014, boxBaseY + H * 0.52, -0.034]], 0.0028, 12, 6),
    mats.wireBlack,
    `${name}_HornLeadBlk`,
  );

  // Hinged Armored Perforated Tamper Grille & Placard Door (`Siren_TamperCover_Hinge`)
  const coverHinge = new THREE.Group();
  coverHinge.name = 'Siren_TamperCover_Hinge';
  coverHinge.position.set(-W * 0.5 + 0.006, boxBaseY + H * 0.5, D * 0.5 - 0.012);

  addPart(coverHinge, createHollowBeveledFrameGeometry(W - 0.008, H - 0.008, 0.024, 0.026, 0.004, 0.008), mats.scuffedStainless, `${name}_CoverFrame`, [W * 0.5 - 0.006, 0, 0]);
  // Louvered acoustic grille slats protecting the upper horn throat
  for (let i = 0; i < 4; i++) {
    addPart(
      coverHinge,
      createChamferedBoxGeometry(W - 0.068, 0.010, 0.014, 0.002, 1),
      mats.darkAnodizedMetal,
      `${name}_AcousticLouver_${i + 1}`,
      [W * 0.5 - 0.006, 0.048 + i * 0.024, 0.003],
      [-0.32, 0, 0],
    );
  }
  // Security Alarm Warning Placard backed by solid anodized plate (prevents mirrored back UV when door swings open) + Chase Cobalt Trim Bar
  addPart(coverHinge, createChamferedBoxGeometry(W - 0.064, 0.012, 0.008, 0.002, 1), mats.chaseCobaltBlue, `${name}_CobaltTrim`, [W * 0.5 - 0.006, 0.014, 0.012]);
  addPart(coverHinge, createChamferedBoxGeometry(W - 0.056, 0.094, 0.006, 0.002, 1), mats.darkAnodizedMetal, `${name}_PlacardBacking`, [W * 0.5 - 0.006, -0.056, 0.007]);
  addPart(coverHinge, createBeveledDecalCardGeometry(W - 0.064, 0.088, 0.003, 0.002), mats.bankAlarmPlacardMat, `${name}_Placard`, [W * 0.5 - 0.006, -0.056, 0.012]);
  // Guarded tamper jewel LED at bottom-right of cover
  const ledCollar = createHollowLathedCylinder(0.010, 0.006, 0.008, 0.001, 14);
  ledCollar.rotateX(Math.PI * 0.5);
  addPart(coverHinge, ledCollar, mats.chromeHardware, `${name}_PilotBezel`, [W - 0.046, -0.116, 0.010]);
  const ledJewel = createLathedBeveledCylinder(0.0055, 0.009, 0.002, 12);
  ledJewel.rotateX(Math.PI * 0.5);
  addPart(coverHinge, ledJewel, active ? mats.ledRedActive : mats.ledDimIdle, `${name}_ArmedJewelLED`, [W - 0.046, -0.116, 0.011]);

  // Security tamper hex screw on right edge + barrel hinge pins on left
  const lockScrew = buildHexBolt(mats, `${name}_TamperScrew`, 0.0055, 0.0045, mats.brassLock);
  lockScrew.rotation.x = Math.PI * 0.5;
  lockScrew.position.set(W - 0.022, 0, 0.011);
  coverHinge.add(lockScrew);
  for (const hy of [-0.095, 0.095]) {
    addPart(g, createChamferedBoxGeometry(0.014, 0.022, 0.020, 0.002, 1), mats.chromeHardware, `${name}_BoxHingeLeaf_${hy > 0 ? 'T' : 'B'}`, [-W * 0.5 + 0.006, boxBaseY + H * 0.5 + hy - 0.012, D * 0.5 - 0.018]);
    addPart(coverHinge, createLathedBeveledCylinder(0.0065, 0.024, 0.0015, 10), mats.chromeHardware, `${name}_HingePin_${hy > 0 ? 'T' : 'B'}`, [0, hy - 0.012, 0]);
  }
  g.add(coverHinge);

  if (hingedParts && hingedSet) {
    hingedSet.add(coverHinge);
    hingedParts.push({
      group: coverHinge,
      axis: 'y',
      closedRad: 0,
      openRad: -1.58,
      closedPos: coverHinge.position.clone(),
    });
  }
  if (options.doorOpen) {
    coverHinge.rotation.y = -1.58;
  }

  // Context hardware: wall mounting flanges + rear/side EMT conduit gland stub (kept >= y=0)
  if (options.showReferenceContext) {
    for (const sx of [-1, 1]) {
      for (const sy of [0.055, H - 0.055]) {
        addPart(g, createChamferedBoxGeometry(0.026, 0.036, 0.008, 0.002, 1), mats.darkAnodizedMetal, `${name}_WallTab_${sx}_${sy}`, [sx * (W * 0.5 + 0.012), boxBaseY + sy, -D * 0.5 + 0.005]);
        const wb = buildHexBolt(mats, `${name}_WallBolt_${sx}_${sy}`, 0.0045, 0.004);
        wb.rotation.x = Math.PI * 0.5;
        wb.position.set(sx * (W * 0.5 + 0.012), boxBaseY + sy, -D * 0.5 + 0.009);
        g.add(wb);
      }
    }
    addPart(g, createLathedBeveledCylinder(0.014, 0.010, 0.002, 14), mats.knurledChrome, `${name}_TopConduitNut`, [0.06, boxBaseY + H + 0.028, -0.028]);
    addPart(g, createHollowLathedCylinder(0.010, 0.007, 0.048, 0.001, 14), mats.scuffedStainless, `${name}_TopEMTStub`, [0.06, boxBaseY + H + 0.032, -0.028]);
  }

  return g;
}

/**
 * Standalone Prop 2: Interior Bank Lobby Dual-Piezo Sounder Siren (0.22 x 0.18 x 0.11m)
 * Grounded at y = 0 on brushed aluminum mounting cradle.
 */
export function buildInteriorPiezoSirenProp(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  name = 'Prop_Interior_Piezo_Siren',
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const active = options.switchesActive;
  const W = 0.22;
  const H = 0.175;
  const D = 0.105;

  // Grounded brushed aluminum base collar + rubber isolation pad (y = 0..0.018)
  addPart(g, createChamferedBoxGeometry(W + 0.012, 0.008, D + 0.010, 0.002, 1), mats.rubberGasket, `${name}_RubberFoot`, [0, 0.004, 0]);
  addPart(g, createChamferedBoxGeometry(W, 0.014, D, 0.003, 1), mats.brushedAluminum, `${name}_MountBackplate`, [0, 0.015, 0]);

  const bodyBaseY = 0.022;

  // Angled dark-anodized trapezoid acoustic enclosure
  addPart(
    g,
    createTrapezoidHoodGeometry(W - 0.008, H - 0.022, D - 0.014, 0.88, 0.008),
    mats.darkAnodizedMetal,
    `${name}_AcousticHousing`,
    [0, bodyBaseY + (H - 0.022) * 0.5, -0.004],
  );

  // Front sculpted brushed stainless fascia bezel
  addPart(
    g,
    createHollowBeveledFrameGeometry(W - 0.024, H - 0.044, 0.016, 0.018, 0.003, 0.006),
    mats.brushedAluminum,
    `${name}_FrontBezel`,
    [0, bodyBaseY + (H - 0.022) * 0.5, D * 0.5 - 0.006],
  );

  // Dual deep exponential piezo horn throats recessed cleanly in front face
  for (const sx of [-1, 1]) {
    const px = sx * 0.048;
    const py = bodyBaseY + 0.072;
    const ring = createHollowLathedCylinder(0.036, 0.028, 0.018, 0.002, 22);
    ring.rotateX(Math.PI * 0.5);
    addPart(g, ring, mats.scuffedStainless, `${name}_HornTrim_${sx > 0 ? 'R' : 'L'}`, [px, py, D * 0.5 - 0.012]);

    const cone = createExponentialHornGeometry(0.009, 0.030, 0.028);
    cone.rotateX(Math.PI * 0.5);
    addPart(g, cone, mats.polymerBlack, `${name}_PiezoThroat_${sx > 0 ? 'R' : 'L'}`, [px, py, D * 0.5 - 0.022]);

    const plug = createLathedBeveledCylinder(0.0075, 0.016, 0.002, 14);
    plug.rotateX(Math.PI * 0.5);
    addPart(g, plug, mats.chromeHardware, `${name}_PiezoPlug_${sx > 0 ? 'R' : 'L'}`, [px, py, D * 0.5 - 0.008]);
  }

  // Top Chase cobalt accent trim + slotted top sounder vents
  addPart(g, createChamferedBoxGeometry(W - 0.056, 0.012, 0.010, 0.002, 1), mats.chaseCobaltBlue, `${name}_CobaltStrip`, [0, bodyBaseY + H - 0.044, D * 0.5 - 0.001]);
  for (let v = 0; v < 4; v++) {
    addPart(g, createChamferedBoxGeometry(0.088, 0.004, 0.026, 0.001, 1), mats.polymerBlack, `${name}_TopVent_${v + 1}`, [0, bodyBaseY + H - 0.020, -0.022 + v * 0.012]);
  }

  // Status indicator LEDs (Armed Blue + Alarm Red)
  addPart(g, createLathedBeveledCylinder(0.0045, 0.006, 0.001, 12), active ? mats.ledBlueActive : mats.ledDimIdle, `${name}_ArmedLED`, [-0.018, bodyBaseY + 0.024, D * 0.5 + 0.001], [Math.PI * 0.5, 0, 0]);
  addPart(g, createLathedBeveledCylinder(0.0045, 0.006, 0.001, 12), active ? mats.ledRedActive : mats.ledDimIdle, `${name}_AlarmLED`, [0.018, bodyBaseY + 0.024, D * 0.5 + 0.001], [Math.PI * 0.5, 0, 0]);

  return g;
}

/**
 * Standalone Prop 3: Emergency Crimson Xenon Strobe Beacon (0.16 x 0.22 x 0.16m)
 * Bottom-grounded at y = 0 on die-cast pedestal with translucent ruby Fresnel dome & chrome wire guard.
 */
export function buildRedStrobeBeaconProp(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  name = 'Prop_Red_Strobe_Beacon',
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const active = options.switchesActive;

  // 1. Rubber gasket base (y = 0..0.008) & die-cast anodized cylindrical pedestal + 4 mounting ears
  addPart(g, createLathedBeveledCylinder(0.078, 0.008, 0.002, 24), mats.rubberGasket, `${name}_BaseGasket`, [0, 0, 0]);
  addPart(g, createLathedBeveledCylinder(0.072, 0.044, 0.004, 24), mats.darkAnodizedMetal, `${name}_CastBase`, [0, 0.008, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ex = Math.cos(a) * 0.068;
    const ez = Math.sin(a) * 0.068;
    addPart(g, createLathedBeveledCylinder(0.014, 0.012, 0.002, 12), mats.darkAnodizedMetal, `${name}_MountEar_${i + 1}`, [ex, 0.008, ez]);
    const eb = buildHexBolt(mats, `${name}_EarBolt_${i + 1}`, 0.0048, 0.004, mats.scuffedStainless);
    eb.position.set(ex, 0.020, ez);
    g.add(eb);
  }

  // Finned brushed-aluminum heatsink collar + safety red trim band (y = 0.052..0.092)
  addPart(g, createLathedBeveledCylinder(0.064, 0.032, 0.003, 24), mats.brushedAluminum, `${name}_HeatsinkCollar`, [0, 0.052, 0]);
  for (let f = 0; f < 3; f++) {
    addPart(g, createHollowLathedCylinder(0.068, 0.062, 0.004, 0.001, 24), mats.chromeHardware, `${name}_CoolingFin_${f + 1}`, [0, 0.057 + f * 0.009, 0]);
  }
  addPart(g, createHollowLathedCylinder(0.065, 0.058, 0.012, 0.002, 24), mats.toolCrimsonRed, `${name}_CrimsonCollarBand`, [0, 0.082, 0]);

  // 2. Rotating Beacon Mirror Spinner Pivot + Parabolic Reflector + U-Tube Xenon Flash Lamp + Strobe Core
  const spinner = new THREE.Group();
  spinner.name = `${name}_BeaconSpinner_Pivot`;
  spinner.position.set(0, 0.092, 0);
  addPart(spinner, createParabolicReflectorGeometry(0.018, 0.044, 0.036), mats.chromeHardware, `${name}_ParabolicReflector`, [0, 0, 0]);
  addPart(
    spinner,
    createChamferedBoxGeometry(0.004, 0.046, 0.028, 0.001, 1),
    mats.chromeHardware,
    `${name}_SweepMirrorVane`,
    [0.018, 0.024, 0],
    [0, 0, -0.38],
  );
  addPart(
    spinner,
    createLathedBeveledCylinder(0.016, 0.014, 0.002, 16),
    active ? mats.ledRedActive : mats.ledDimIdle,
    `${name}_RubyBeaconCore`,
    [0, 0.006, 0],
    [0, 0, 0],
    false,
    false,
  );
  g.add(spinner);

  addPart(
    g,
    createXenonUTubeGeometry(0.022, 0.036, 0.0042),
    active ? mats.xenonFlashMat : mats.ledDimIdle,
    `${name}_XenonFlashTube`,
    [0, 0.112, 0],
    [0, 0.4, 0],
    false,
    false,
  );

  // 3. Translucent Fluted Ruby Fresnel Polycarbonate Dome
  addPart(
    g,
    createStrobeFresnelDomeGeometry(0.056, 0.108),
    mats.strobeLensRedMat,
    `${name}_RubyFresnel_GlassDome`,
    [0, 0.094, 0],
    [0, 0, 0],
    false,
    false,
  );

  // 4. Chrome Steel Protective Wire Guard Cage (4 vertical guard ribs + crown ring)
  addPart(g, createHollowLathedCylinder(0.064, 0.056, 0.008, 0.001, 22), mats.chromeHardware, `${name}_CageTopRing`, [0, 0.168, 0]);
  for (let w = 0; w < 4; w++) {
    const wa = (w / 4) * Math.PI * 2;
    const wire = createCurvedWireGeometry(
      [
        [Math.cos(wa) * 0.064, 0.088, Math.sin(wa) * 0.064],
        [Math.cos(wa) * 0.066, 0.145, Math.sin(wa) * 0.066],
        [Math.cos(wa) * 0.054, 0.194, Math.sin(wa) * 0.054],
        [Math.cos(wa) * 0.016, 0.214, Math.sin(wa) * 0.016],
      ],
      0.0026,
      14,
      6,
    );
    addPart(g, wire, mats.chromeHardware, `${name}_GuardRib_${w + 1}`);
  }
  addPart(g, createLathedBeveledCylinder(0.020, 0.008, 0.002, 14), mats.chromeHardware, `${name}_CageApexCap`, [0, 0.211, 0]);

  return g;
}

/**
 * Standalone Prop 4: Signature Chase Cobalt-Blue Security Strobe Beacon (0.16 x 0.22 x 0.16m)
 * Bottom-grounded at y = 0 with translucent cobalt dome & chrome safety straps.
 */
export function buildCobaltStrobeBeaconProp(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  name = 'Prop_Cobalt_Strobe_Beacon',
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const active = options.switchesActive;

  // 1. Rubber gasket base + clinical white & stainless pedestal housing (y = 0..0.094)
  addPart(g, createLathedBeveledCylinder(0.076, 0.008, 0.002, 24), mats.rubberGasket, `${name}_BaseGasket`, [0, 0, 0]);
  addPart(g, createLathedBeveledCylinder(0.070, 0.042, 0.004, 24), mats.scuffedStainless, `${name}_StainlessBase`, [0, 0.008, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ex = Math.cos(a) * 0.064;
    const ez = Math.sin(a) * 0.064;
    const bolt = buildHexBolt(mats, `${name}_BaseBolt_${i + 1}`, 0.0045, 0.004, mats.darkAnodizedMetal);
    bolt.position.set(ex, 0.050, ez);
    g.add(bolt);
  }
  addPart(g, createLathedBeveledCylinder(0.062, 0.036, 0.003, 24), mats.clinicalWhiteEnamel, `${name}_WhiteHousing`, [0, 0.050, 0]);
  addPart(g, createHollowLathedCylinder(0.064, 0.056, 0.012, 0.002, 24), mats.chaseCobaltBlue, `${name}_CobaltSecurityRing`, [0, 0.084, 0]);

  // 2. Rotating Mirror Spinner Pivot + Chrome Reflector + High-Output Cobalt LED Beacon Tower
  const cobaltSpinner = new THREE.Group();
  cobaltSpinner.name = `${name}_BeaconSpinner_Pivot`;
  cobaltSpinner.position.set(0, 0.094, 0);
  addPart(cobaltSpinner, createParabolicReflectorGeometry(0.018, 0.042, 0.030), mats.chromeHardware, `${name}_ReflectorBowl`, [0, 0, 0]);
  addPart(
    cobaltSpinner,
    createChamferedBoxGeometry(0.004, 0.044, 0.028, 0.001, 1),
    mats.chromeHardware,
    `${name}_SweepMirrorVane`,
    [0.018, 0.024, 0],
    [0, 0, -0.38],
  );
  addPart(
    cobaltSpinner,
    createLathedBeveledCylinder(0.016, 0.048, 0.003, 16),
    active ? mats.chaseCobaltGlow : mats.ledDimIdle,
    `${name}_CobaltEmitterCore`,
    [0, 0.010, 0],
    [0, 0, 0],
    false,
    false,
  );
  g.add(cobaltSpinner);

  addPart(
    g,
    createLathedBeveledCylinder(0.009, 0.056, 0.002, 12),
    active ? mats.xenonFlashMat : mats.ledDimIdle,
    `${name}_CenterStrobeArc`,
    [0, 0.106, 0],
    [0, 0, 0],
    false,
    false,
  );

  // 3. Translucent Cobalt Fresnel Strobe Glass Dome
  addPart(
    g,
    createStrobeFresnelDomeGeometry(0.056, 0.108),
    mats.strobeLensBlueMat,
    `${name}_CobaltFresnel_GlassDome`,
    [0, 0.096, 0],
    [0, 0, 0],
    false,
    false,
  );

  // 4. Brushed Chrome Twin Cross-Over Guard Straps + Top Medallion
  for (const ang of [0, Math.PI * 0.5]) {
    const arch = createCurvedWireGeometry(
      [
        [Math.cos(ang) * 0.063, 0.090, Math.sin(ang) * 0.063],
        [Math.cos(ang) * 0.065, 0.155, Math.sin(ang) * 0.065],
        [Math.cos(ang) * 0.040, 0.205, Math.sin(ang) * 0.040],
        [0, 0.215, 0],
        [-Math.cos(ang) * 0.040, 0.205, -Math.sin(ang) * 0.040],
        [-Math.cos(ang) * 0.065, 0.155, -Math.sin(ang) * 0.065],
        [-Math.cos(ang) * 0.063, 0.090, -Math.sin(ang) * 0.063],
      ],
      0.0028,
      20,
      6,
    );
    addPart(g, arch, mats.chromeHardware, `${name}_GuardArch_${ang === 0 ? 'X' : 'Z'}`);
  }
  addPart(g, createLathedBeveledCylinder(0.018, 0.008, 0.002, 14), mats.chaseCobaltBlue, `${name}_TopBadge`, [0, 0.212, 0]);

  return g;
}

/**
 * Standalone Prop 5: Wall-Mount Emergency Horn-Strobe Annunciator Combo (0.17 x 0.23 x 0.105m)
 * Bottom-grounded at y = 0 with slotted acoustic horn grille & protruding clear Fresnel xenon lens.
 */
export function buildWallHornStrobeComboProp(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  name = 'Prop_Wall_HornStrobe_Combo',
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const active = options.switchesActive;
  const W = 0.165;
  const H = 0.22;
  const D = 0.065;

  // Grounded steel electrical junction backbox + side conduit gland (y = 0..0.22)
  addPart(g, createChamferedBoxGeometry(W - 0.012, 0.008, D + 0.014, 0.002, 1), mats.rubberGasket, `${name}_WallMountPad`, [0, 0.004, -0.005]);
  addPart(g, createChamferedBoxGeometry(W - 0.016, H - 0.008, D - 0.012, 0.004, 2), mats.darkAnodizedMetal, `${name}_JunctionBackbox`, [0, 0.008 + (H - 0.008) * 0.5, -0.014]);
  const sideNut = createLathedBeveledCylinder(0.012, 0.010, 0.002, 14);
  sideNut.rotateZ(Math.PI * 0.5);
  addPart(g, sideNut, mats.knurledChrome, `${name}_SideConduitNut`, [W * 0.5 - 0.006, 0.11, -0.016]);

  // Crimson beveled Horn-Strobe Faceplate Body
  addPart(g, createChamferedBoxGeometry(W, H - 0.012, 0.026, 0.005, 2), mats.toolCrimsonRed, `${name}_CrimsonBody`, [0, 0.012 + (H - 0.012) * 0.5, 0.018]);
  addPart(g, createBeveledDecalCardGeometry(W - 0.018, H - 0.024, 0.002, 0.003), mats.bankHornStrobeSignMat, `${name}_FaceplateLabel`, [0, 0.012 + (H - 0.012) * 0.5, 0.0315]);

  // Lower Horn Chamber (positioned cleanly below middle strobe so ALARM header & bottom text stay visible)
  addPart(g, createChamferedBoxGeometry(W - 0.044, 0.044, 0.005, 0.0015, 1), mats.polymerBlack, `${name}_HornRecessWell`, [0, 0.060, 0.0335]);
  const piezoDisc = createLathedBeveledCylinder(0.018, 0.006, 0.001, 18);
  piezoDisc.rotateX(Math.PI * 0.5);
  addPart(g, piezoDisc, mats.brassLock, `${name}_PiezoTransducerDisc`, [0, 0.060, 0.033]);
  for (let l = 0; l < 4; l++) {
    addPart(
      g,
      createChamferedBoxGeometry(W - 0.048, 0.0055, 0.008, 0.001, 1),
      mats.toolCrimsonRed,
      `${name}_HornGrilleSlat_${l + 1}`,
      [0, 0.043 + l * 0.011, 0.0375],
      [-0.35, 0, 0],
    );
  }

  // Center-Upper Protruding Xenon Strobe Prism Head (nested cleanly below ALARM white banner)
  const strobeY = 0.132;
  addPart(g, createHollowBeveledFrameGeometry(0.090, 0.064, 0.020, 0.011, 0.003, 0.008), mats.darkAnodizedMetal, `${name}_StrobeBezel`, [0, strobeY, 0.037]);
  addPart(g, createChamferedBoxGeometry(0.066, 0.042, 0.012, 0.003, 1), mats.chromeHardware, `${name}_ReflectorMirror`, [0, strobeY, 0.037]);
  addPart(
    g,
    createXenonUTubeGeometry(0.018, 0.024, 0.0034),
    active ? mats.xenonFlashMat : mats.ledDimIdle,
    `${name}_XenonFlashArc`,
    [0, strobeY - 0.011, 0.045],
    [0, 0, 0],
    false,
    false,
  );
  addPart(
    g,
    createBeveledGlassPanelGeometry(0.070, 0.046, 0.026, 0.008),
    mats.fresnelLensMat,
    `${name}_FresnelPrism_GlassLens`,
    [0, strobeY, 0.051],
    [0, 0, 0],
    false,
    false,
  );

  // Small red status/trouble test jewel LED
  addPart(g, createLathedBeveledCylinder(0.004, 0.006, 0.001, 10), active ? mats.ledRedActive : mats.ledDimIdle, `${name}_StrobeStatusLED`, [0.059, 0.132, 0.033], [Math.PI * 0.5, 0, 0]);

  return g;
}

/**
 * Standalone Prop 6: Armored Bank Alarm Control Hub & Strobe Driver Cabinet (0.30 x 0.36 x 0.14m)
 * Bottom-grounded at y = 0 with hinged steel front door exposing motherboard PCB, 12V battery & THHN wires.
 */
export function buildArmoredAlarmControlHubProp(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts?: HingedPartSpec[],
  hingedSet?: Set<THREE.Object3D>,
  name = 'Prop_Armored_Alarm_ControlHub',
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const active = options.switchesActive;
  const W = 0.29;
  const H = 0.33;
  const D = 0.125;
  const wallT = 0.012;
  const footH = 0.012;
  const boxY = footH;

  // 1. Four Rubber/Steel Isolation Feet at y = 0..0.012
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(g, createLathedBeveledCylinder(0.016, footH, 0.002, 14), mats.rubberGasket, `${name}_Foot_${sx}_${sz}`, [sx * (W * 0.5 - 0.032), 0, sz * (D * 0.5 - 0.024)]);
    }
  }

  // 2. Hollow 5-Wall NEMA Armored Slate-Steel Enclosure Tub
  addPart(g, createChamferedBoxGeometry(W, H, wallT, 0.004, 2), mats.officeSlateSteel, `${name}_CabinetBack`, [0, boxY + H * 0.5, -D * 0.5 + wallT * 0.5]);
  addPart(g, createChamferedBoxGeometry(wallT, H, D - 0.018, 0.004, 2), mats.officeSlateSteel, `${name}_CabinetLeft`, [-W * 0.5 + wallT * 0.5, boxY + H * 0.5, -0.009]);
  addPart(g, createChamferedBoxGeometry(wallT, H, D - 0.018, 0.004, 2), mats.officeSlateSteel, `${name}_CabinetRight`, [W * 0.5 - wallT * 0.5, boxY + H * 0.5, -0.009]);
  addPart(g, createChamferedBoxGeometry(W, wallT, D - 0.018, 0.004, 2), mats.officeSlateSteel, `${name}_CabinetTop`, [0, boxY + H - wallT * 0.5, -0.009]);
  addPart(g, createChamferedBoxGeometry(W, wallT, D - 0.018, 0.004, 2), mats.officeSlateSteel, `${name}_CabinetBottom`, [0, boxY + wallT * 0.5, -0.009]);

  // Top EMT Conduit Hubs & Conduit Stubs
  for (const cx of [-0.075, 0.075]) {
    addPart(g, createLathedBeveledCylinder(0.014, 0.010, 0.002, 16), mats.knurledChrome, `${name}_ConduitLocknut_${cx > 0 ? 'R' : 'L'}`, [cx, boxY + H, -0.012]);
    const stubH = options.showReferenceContext ? 0.056 : 0.024;
    addPart(g, createHollowLathedCylinder(0.0105, 0.0075, stubH, 0.001, 16), mats.scuffedStainless, `${name}_EMTPipe_${cx > 0 ? 'R' : 'L'}`, [cx, boxY + H + 0.004, -0.012]);
  }

  // Interior Galvanized Backpan, Alarm Motherboard PCB, Copper Busbar, 12V SLA Backup Battery & THHN Driver Wires
  addPart(g, createChamferedBoxGeometry(W - 0.044, H - 0.044, 0.006, 0.002, 1), mats.darkAnodizedMetal, `${name}_InteriorBackpan`, [0, boxY + H * 0.5, -D * 0.5 + 0.018]);
  addPart(g, createChamferedBoxGeometry(0.16, 0.11, 0.008, 0.002, 1), mats.pcMotherboardPcbMat, `${name}_ControllerPCB`, [-0.032, boxY + H * 0.68, -D * 0.5 + 0.026]);
  addPart(g, createChamferedBoxGeometry(0.016, 0.11, 0.014, 0.002, 1), mats.copperBusbar, `${name}_RelayBusbar`, [0.088, boxY + H * 0.68, -D * 0.5 + 0.030]);
  // 12V Sealed Lead-Acid Backup Battery sitting on bottom floor of cabinet
  addPart(g, createChamferedBoxGeometry(0.14, 0.088, 0.058, 0.004, 2), mats.polymerBlack, `${name}_BackupBattery12V`, [-0.042, boxY + 0.056, -0.014]);
  for (const bx of [-0.088, 0.004]) {
    addPart(g, createChamferedBoxGeometry(0.010, 0.014, 0.008, 0.001, 1), mats.brassLock, `${name}_BattTerminal_${bx > 0 ? 'Pos' : 'Neg'}`, [bx, boxY + 0.106, -0.014]);
  }
  // Curved zone & strobe driver wiring inside cabinet
  const hubWires: Array<{ pts: Array<[number, number, number]>; mat: THREE.Material }> = [
    { pts: [[-0.075, boxY + H - 0.01, -0.012], [-0.078, boxY + H * 0.84, -0.018], [-0.052, boxY + H * 0.72, -D * 0.5 + 0.034]], mat: mats.wireRed },
    { pts: [[0.075, boxY + H - 0.01, -0.012], [0.082, boxY + H * 0.84, -0.018], [0.088, boxY + H * 0.72, -D * 0.5 + 0.038]], mat: mats.wireGreen },
    { pts: [[0.004, boxY + 0.11, -0.014], [0.034, boxY + 0.145, -0.016], [0.022, boxY + H * 0.56, -D * 0.5 + 0.034]], mat: mats.wireRed },
    { pts: [[-0.088, boxY + 0.11, -0.014], [-0.095, boxY + 0.15, -0.016], [-0.075, boxY + H * 0.56, -D * 0.5 + 0.034]], mat: mats.wireBlack },
  ];
  hubWires.forEach((w, idx) => {
    addPart(g, createCurvedWireGeometry(w.pts, 0.0032, 14, 6), w.mat, `${name}_DriverWire_${idx + 1}`);
  });

  // 3. Hinged Front Armored Control Door (`AlarmHub_Door_Hinge`, hinged at left edge)
  const doorHinge = new THREE.Group();
  doorHinge.name = 'AlarmHub_Door_Hinge';
  doorHinge.position.set(-W * 0.5 + 0.004, boxY + H * 0.5, D * 0.5 - 0.010);

  addPart(doorHinge, createChamferedBoxGeometry(W - 0.008, H - 0.008, 0.018, 0.004, 2), mats.officeSlateSteel, `${name}_DoorSlab`, [W * 0.5 - 0.004, 0, 0]);
  addPart(doorHinge, createChamferedBoxGeometry(W - 0.032, 0.018, 0.008, 0.002, 1), mats.chaseCobaltBlue, `${name}_DoorCobaltStripe`, [W * 0.5 - 0.004, H * 0.5 - 0.028, 0.010]);
  addPart(doorHinge, createBeveledDecalCardGeometry(W - 0.056, 0.105, 0.004, 0.002), mats.bankAlarmHubPlateMat, `${name}_ControllerPlacard`, [W * 0.5 - 0.004, 0.054, 0.011]);

  // 3 Guarded Jewel Pilot Lamps (Armed / Siren / Strobe) across lower-center front door
  const pilotSpecs: Array<{ label: string; x: number; onMat: THREE.Material }> = [
    { label: 'Armed', x: -0.058, onMat: mats.ledGreenActive },
    { label: 'Siren', x: 0.0, onMat: mats.ledRedActive },
    { label: 'Strobe', x: 0.058, onMat: mats.ledBlueActive },
  ];
  pilotSpecs.forEach((p) => {
    const px = W * 0.5 - 0.004 + p.x;
    const collar = createHollowLathedCylinder(0.012, 0.007, 0.008, 0.001, 14);
    collar.rotateX(Math.PI * 0.5);
    addPart(doorHinge, collar, mats.chromeHardware, `${name}_PilotBezel_${p.label}`, [px, -0.058, 0.009]);
    const lamp = createLathedBeveledCylinder(0.0065, 0.010, 0.002, 12);
    lamp.rotateX(Math.PI * 0.5);
    addPart(doorHinge, lamp, active ? p.onMat : mats.ledDimIdle, `${name}_PilotLamp_${p.label}`, [px, -0.058, 0.010]);
  });

  // Keyed cam lock on right side of door + left hinge barrels
  const camLock = buildCamLockAssembly(mats, `${name}_DoorCamLock`, 0.010, 0.015);
  camLock.position.set(W - 0.032, 0, 0.009);
  doorHinge.add(camLock);
  for (const hy of [-0.10, 0.10]) {
    addPart(doorHinge, createLathedBeveledCylinder(0.006, 0.024, 0.0015, 10), mats.chromeHardware, `${name}_DoorHingePin_${hy > 0 ? 'T' : 'B'}`, [0, hy - 0.012, 0]);
  }
  g.add(doorHinge);

  if (hingedParts && hingedSet) {
    hingedSet.add(doorHinge);
    hingedParts.push({
      group: doorHinge,
      axis: 'y',
      closedRad: 0,
      openRad: -1.68,
      closedPos: doorHinge.position.clone(),
    });
  }
  if (options.doorOpen) {
    doorHinge.rotation.y = -1.68;
  }

  return g;
}

/**
 * #123 — Chase Bank Alarm Siren & Emergency Strobe Suite (1.14 x 0.42 x 0.72m)
 * Organized directly as 6 independently grounded (`min.y === 0`) modular props so every siren unit,
 * strobe beacon, horn-strobe annunciator & alarm control hub can be placed individually or unpacked directly in Unity 6.
 */
export function buildBankAlarmSystemSuite(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit10_123_Bank_Alarm_System';

  // Back Row (z = -0.28): Armored Exterior Siren, Armored Alarm Control Hub, Interior Dual-Piezo Siren
  const exteriorSiren = buildExteriorArmoredSirenProp(mats, options, hingedParts, hingedSet, 'Prop_Exterior_Armored_Siren');
  exteriorSiren.position.set(-0.46, 0, -0.28);
  root.add(exteriorSiren);

  const alarmHub = buildArmoredAlarmControlHubProp(mats, options, hingedParts, hingedSet, 'Prop_Armored_Alarm_ControlHub');
  alarmHub.position.set(0.01, 0, -0.28);
  root.add(alarmHub);

  const interiorSiren = buildInteriorPiezoSirenProp(mats, options, 'Prop_Interior_Piezo_Siren');
  interiorSiren.position.set(0.45, 0, -0.28);
  root.add(interiorSiren);

  // Front Row (z = +0.24): Crimson Strobe Beacon, Wall Horn-Strobe Combo, Cobalt Security Strobe Beacon
  const redStrobe = buildRedStrobeBeaconProp(mats, options, 'Prop_Red_Strobe_Beacon');
  redStrobe.position.set(-0.34, 0, 0.24);
  root.add(redStrobe);

  const hornStrobe = buildWallHornStrobeComboProp(mats, options, 'Prop_Wall_HornStrobe_Combo');
  hornStrobe.position.set(0, 0, 0.24);
  root.add(hornStrobe);

  const cobaltStrobe = buildCobaltStrobeBeaconProp(mats, options, 'Prop_Cobalt_Strobe_Beacon');
  cobaltStrobe.position.set(0.34, 0, 0.24);
  root.add(cobaltStrobe);

  explodableParts.push(
    { object: exteriorSiren, restPos: exteriorSiren.position.clone(), explodeOffset: new THREE.Vector3(-0.14, 0.04, -0.10) },
    { object: alarmHub, restPos: alarmHub.position.clone(), explodeOffset: new THREE.Vector3(0, 0.08, -0.14) },
    { object: interiorSiren, restPos: interiorSiren.position.clone(), explodeOffset: new THREE.Vector3(0.14, 0.04, -0.10) },
    { object: redStrobe, restPos: redStrobe.position.clone(), explodeOffset: new THREE.Vector3(-0.14, 0.04, 0.12) },
    { object: hornStrobe, restPos: hornStrobe.position.clone(), explodeOffset: new THREE.Vector3(0, 0.06, 0.14) },
    { object: cobaltStrobe, restPos: cobaltStrobe.position.clone(), explodeOffset: new THREE.Vector3(0.14, 0.04, 0.12) },
  );

  return root;
}
