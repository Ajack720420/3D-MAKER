import * as THREE from 'three';
import {
  addPart,
  buildWristwatchProp,
  ExplodablePartSpec,
} from '../assetBuildHelpers';
import { DetroitAssetId, DetroitStudioOptions } from '../detroitTypes';
import {
  createAioCoolerTubeGeometry,
  createAngledWedgeHousingGeometry,
  createBeveledDecalCardGeometry,
  createBeveledGlassPanelGeometry,
  createChamferedBoxGeometry,
  createCordlessDrillBodyGeometry,
  createCurvedPillowGeometry,
  createElectricGuitarBodyGeometry,
  createGuitarHeadstockGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createSculptedPistolCradleGeometry,
  createSneakerSilhouetteGeometry,
  createTrumpetBellGeometry,
  createTubularHandleGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import { addCashBundle } from './buildKit9BackOffice';
import { addGoldBullionStack } from './buildKit10BankVaultAndTech';

function buildBaseShelfFrame(
  mats: DetroitMaterials,
  rootName: string,
  headerName: string,
  headerMat: THREE.Material,
  priceRailMat: THREE.Material,
  isBrownTheme = false,
): { root: THREE.Group; frame: THREE.Group; shelves: THREE.Group; shelfYs: number[] } {
  const root = new THREE.Group();
  root.name = rootName;

  const W = 1.32;
  const H = 1.72;
  const D = 0.46;

  const basePlinthMat = isBrownTheme ? mats.walnutWood : mats.gunRackCharcoalSteel;
  const uprightMat = isBrownTheme ? mats.walnutWood : mats.darkAnodizedMetal;
  const backWallMat = isBrownTheme ? mats.wsCherryWood : mats.industrialSteelGray;
  const valanceMat = isBrownTheme ? mats.walnutWood : mats.darkAnodizedMetal;
  const shelfRailMat = isBrownTheme ? mats.walnutWood : mats.brushedAluminum;

  const frame = new THREE.Group();
  frame.name = isBrownTheme ? 'Shelf_Walnut_Frame' : 'Shelf_Steel_Frame';
  addPart(frame, createChamferedBoxGeometry(W, 0.052, D, 0.006, 2), basePlinthMat, 'Showcase_Base_Plinth', [0, 0.026, 0]);
  const postGeo = createChamferedBoxGeometry(0.034, H - 0.05, 0.034, 0.005, 2);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * (W * 0.5 - 0.017);
      const pz = sz * (D * 0.5 - 0.017);
      addPart(frame, postGeo, uprightMat, `Frame_Upright_${sx}_${sz}`, [px, H * 0.5 + 0.025, pz]);
      if (isBrownTheme) {
        addPart(frame, createChamferedBoxGeometry(0.038, 0.028, 0.038, 0.003, 1), mats.brassLock, `Frame_BrassCollar_Bot_${sx}_${sz}`, [px, 0.064, pz]);
        addPart(frame, createChamferedBoxGeometry(0.038, 0.028, 0.038, 0.003, 1), mats.brassLock, `Frame_BrassCollar_Top_${sx}_${sz}`, [px, H - 0.194, pz]);
      }
    }
  }
  addPart(frame, createChamferedBoxGeometry(W - 0.05, H - 0.24, 0.018, 0.003, 2), backWallMat, 'Showcase_BackWall', [0, H * 0.5 - 0.02, -D * 0.5 + 0.022]);
  root.add(frame);

  const header = new THREE.Group();
  header.name = headerName;
  addPart(header, createChamferedBoxGeometry(W + 0.02, 0.18, D + 0.016, 0.006, 2), valanceMat, 'Valance_Hood', [0, H - 0.09, 0]);
  addPart(header, createBeveledDecalCardGeometry(W - 0.04, 0.145, 0.004, 0.001), headerMat, 'Valance_Sign', [0, H - 0.09, D * 0.5 + 0.010]);
  root.add(header);

  const shelfYs = [0.46, 0.88, 1.24];
  const shelves = new THREE.Group();
  shelves.name = 'Tempered_Glass_Shelves';
  shelfYs.forEach((sy, idx) => {
    addPart(shelves, createChamferedBoxGeometry(W - 0.04, 0.014, D - 0.04, 0.003, 2), shelfRailMat, `Shelf_Rail_${idx + 1}`, [0, sy - 0.008, 0]);
    addPart(shelves, createBeveledGlassPanelGeometry(W - 0.05, D - 0.05, 0.008, 0.002), mats.temperedGlass, `Shelf_Glass_${idx + 1}`, [0, sy, 0], [Math.PI * 0.5, 0, 0], false, false);
    addPart(shelves, createBeveledDecalCardGeometry(W - 0.12, 0.022, 0.002, 0.0005), priceRailMat, `Shelf_PriceRail_${idx + 1}`, [0, sy - 0.008, D * 0.5 - 0.0195]);
  });
  root.add(shelves);

  return { root, frame, shelves, shelfYs };
}

// ======================= TOOL PROPS (#62) =======================

function buildCordlessDrillProp(mats: DetroitMaterials, name = 'Lootable_Cordless_Drill'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // 20V Lithium-Ion slide battery pack seated at y=0
  addPart(g, createChamferedBoxGeometry(0.078, 0.042, 0.116, 0.006, 2), mats.polymerBlack, `${name}_BatteryPack`, [0, 0.021, -0.006]);
  addPart(g, createChamferedBoxGeometry(0.080, 0.010, 0.088, 0.002, 1), mats.toolSafetyYellow, `${name}_BatteryAccent`, [0, 0.032, -0.002]);
  addPart(g, createChamferedBoxGeometry(0.016, 0.005, 0.008, 0.001, 1), mats.ledGreenActive, `${name}_ChargeLEDs`, [0, 0.024, 0.052]);

  // Sculpted ergonomic yellow/black brushless hammer-drill body
  addPart(g, createCordlessDrillBodyGeometry(0.052), mats.toolSafetyYellow, `${name}_MotorHousing`, [0, 0, 0]);
  addPart(g, createChamferedBoxGeometry(0.036, 0.072, 0.046, 0.008, 2), mats.rubberGasket, `${name}_GripOvermold`, [0, 0.078, -0.006], [0.1, 0, 0]);
  addPart(g, createChamferedBoxGeometry(0.010, 0.016, 0.018, 0.002, 1), mats.toolCrimsonRed, `${name}_TriggerSwitch`, [0, 0.108, 0.030]);

  // Stepped keyless 1/2" steel chuck & Phillips hex driver bit (+Z forward)
  const clutchRing = createLathedBeveledCylinder(0.024, 0.024, 0.002, 20);
  clutchRing.rotateX(Math.PI * 0.5);
  addPart(g, clutchRing, mats.knurledSteelDark, `${name}_TorqueCollar`, [0, 0.147, 0.064]);

  const chuckPivot = new THREE.Group();
  chuckPivot.name = `${name}_Chuck_Pivot`;
  chuckPivot.position.set(0, 0.147, 0.086);
  const chuck = createLathedBeveledCylinder(0.019, 0.036, 0.002, 20);
  chuck.rotateX(Math.PI * 0.5);
  addPart(chuckPivot, chuck, mats.darkAnodizedMetal, `${name}_KeylessChuck`, [0, 0, 0]);
  addPart(chuckPivot, createChamferedBoxGeometry(0.038, 0.003, 0.016, 0.0006, 1), mats.chromeHardware, `${name}_ChuckKeySlot`, [0, 0, 0.014]);

  const bit = createLathedBeveledCylinder(0.0035, 0.042, 0.0005, 10);
  bit.rotateX(Math.PI * 0.5);
  addPart(chuckPivot, bit, mats.chromeHardware, `${name}_HexBit`, [0, 0, 0.034]);
  g.add(chuckPivot);

  return g;
}

function buildAngleGrinderProp(mats: DetroitMaterials, name = 'Lootable_Angle_Grinder'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Rubber cradle base seated cleanly on glass shelf
  addPart(g, createSculptedPistolCradleGeometry(0.056, 0.034, 0.044), mats.polymerBlack, `${name}_Stand`, [0, 0.017, 0]);

  const tool = new THREE.Group();
  tool.position.set(0, 0.048, 0);
  tool.rotation.set(-0.18, 0.2, 0);

  // Barrel motor body along Z
  const barrel = createLathedBeveledCylinder(0.027, 0.195, 0.004, 22);
  barrel.translate(0, -0.097, 0);
  barrel.rotateX(Math.PI * 0.5);
  addPart(tool, barrel, mats.toolCrimsonRed, `${name}_MotorBarrel`, [0, 0, 0]);
  addPart(tool, createChamferedBoxGeometry(0.048, 0.038, 0.072, 0.006, 2), mats.rubberGasket, `${name}_PaddleGrip`, [0, -0.004, -0.015]);
  // Rear battery shoe
  addPart(tool, createChamferedBoxGeometry(0.068, 0.044, 0.076, 0.005, 2), mats.polymerBlack, `${name}_BatteryBase`, [0, -0.008, -0.115]);

  // Cast aluminum gear head + side handle + spark guard + cutting disc
  addPart(tool, createChamferedBoxGeometry(0.064, 0.056, 0.066, 0.008, 2), mats.silverAnodizedAluminum, `${name}_GearHead`, [0, 0.002, 0.112]);
  const sideHandle = createLathedBeveledCylinder(0.011, 0.088, 0.002, 14);
  sideHandle.rotateZ(Math.PI * 0.5);
  addPart(tool, sideHandle, mats.rubberGasket, `${name}_SideHandle`, [-0.032, 0.005, 0.112]);

  const guard = createHollowLathedCylinder(0.064, 0.058, 0.014, 0.001, 24);
  addPart(tool, guard, mats.darkAnodizedMetal, `${name}_WheelGuard`, [0, -0.032, 0.118]);

  const discPivot = new THREE.Group();
  discPivot.name = `${name}_Disc_Pivot`;
  discPivot.position.set(0, -0.034, 0.118);
  const disc = createLathedBeveledCylinder(0.058, 0.003, 0.0005, 28);
  addPart(discPivot, disc, mats.knurledSteelDark, `${name}_AbrasiveDisc`, [0, 0, 0]);
  addPart(discPivot, createChamferedBoxGeometry(0.098, 0.0036, 0.008, 0.0005, 1), mats.toolCrimsonRed, `${name}_DiscLabelStripe`, [0, 0, 0]);
  const nut = createLathedBeveledCylinder(0.012, 0.006, 0.001, 16);
  addPart(discPivot, nut, mats.chromeHardware, `${name}_ArborNut`, [0, -0.003, 0]);
  tool.add(discPivot);

  g.add(tool);
  return g;
}

function buildCircularSawProp(mats: DetroitMaterials, name = 'Lootable_Circular_Saw'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Flat brushed-steel base shoe plate resting on glass shelf
  addPart(g, createChamferedBoxGeometry(0.145, 0.008, 0.240, 0.003, 1), mats.silverAnodizedAluminum, `${name}_BaseShoe`, [0, 0.004, 0]);
  addPart(g, createChamferedBoxGeometry(0.022, 0.036, 0.044, 0.003, 1), mats.darkAnodizedMetal, `${name}_BevelBracket`, [-0.015, 0.026, 0.086]);

  // Center-aligned yellow brushless motor barrel & black rear cap
  const motor = createLathedBeveledCylinder(0.042, 0.112, 0.004, 22);
  motor.translate(0, -0.056, 0);
  motor.rotateZ(Math.PI * 0.5);
  addPart(g, motor, mats.toolSafetyYellow, `${name}_MotorPod`, [-0.014, 0.088, 0.004]);
  const motorCap = createLathedBeveledCylinder(0.038, 0.018, 0.003, 20);
  motorCap.translate(0, -0.009, 0);
  motorCap.rotateZ(Math.PI * 0.5);
  addPart(g, motorCap, mats.polymerBlack, `${name}_MotorEndCap`, [-0.072, 0.088, 0.004]);

  // Top ergonomic D-handle + crimson trigger + front pommel grip
  addPart(g, createTubularHandleGeometry(0.095, 0.042, 0.011), mats.rubberGasket, `${name}_TopDHandle`, [-0.022, 0.132, -0.042], [0, Math.PI * 0.5, 0]);
  addPart(g, createChamferedBoxGeometry(0.012, 0.018, 0.018, 0.002, 1), mats.toolCrimsonRed, `${name}_Trigger`, [-0.022, 0.142, -0.030]);
  const pommel = createLathedBeveledCylinder(0.017, 0.032, 0.003, 16);
  addPart(g, pommel, mats.rubberGasket, `${name}_FrontPommel`, [-0.018, 0.110, 0.068]);

  // Exposed 7-1/4" silver carbide circular saw blade dipping into shoe slot (centered spin pivot!)
  const bladePivot = new THREE.Group();
  bladePivot.name = `${name}_Blade_Pivot`;
  bladePivot.position.set(0.046, 0.086, 0.008);
  const blade = createLathedBeveledCylinder(0.080, 0.003, 0.0004, 36);
  blade.translate(0, -0.0015, 0);
  blade.rotateZ(Math.PI * 0.5);
  addPart(bladePivot, blade, mats.chromeHardware, `${name}_CarbideBlade`, [0, 0, 0]);
  for (let slot = 0; slot < 4; slot++) {
    const ang = (slot / 4) * Math.PI * 2;
    addPart(bladePivot, createChamferedBoxGeometry(0.0038, 0.026, 0.005, 0.0004, 1), mats.darkAnodizedMetal, `${name}_BladeSlot_${slot + 1}`, [0, Math.sin(ang) * 0.048, Math.cos(ang) * 0.048], [ang, 0, 0]);
  }
  const arbor = createLathedBeveledCylinder(0.018, 0.007, 0.0015, 18);
  arbor.translate(0, -0.0035, 0);
  arbor.rotateZ(Math.PI * 0.5);
  addPart(bladePivot, arbor, mats.darkAnodizedMetal, `${name}_ArborFlange`, [0.002, 0, 0]);
  g.add(bladePivot);

  // Upper semicircular C-hood blade guard covering only top half so gleaming blade is clearly visible below
  const guardShape = new THREE.Shape();
  const rOut = 0.089;
  const rIn = 0.066;
  guardShape.absarc(0, 0, rOut, -0.10, Math.PI + 0.10, false);
  guardShape.absarc(0, 0, rIn, Math.PI + 0.10, -0.10, true);
  guardShape.closePath();
  const guardGeo = new THREE.ExtrudeGeometry(guardShape, {
    depth: 0.022,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.0018,
    bevelSegments: 2,
    curveSegments: 24,
  });
  guardGeo.translate(0, 0, -0.011);
  guardGeo.rotateY(Math.PI * 0.5);
  guardGeo.computeVertexNormals();
  addPart(g, guardGeo, mats.toolSafetyYellow, `${name}_UpperBladeGuard`, [0.046, 0.086, 0.008]);

  // Lower retractable spring guard edge strip along rear underside
  addPart(g, createChamferedBoxGeometry(0.018, 0.024, 0.062, 0.003, 1), mats.darkAnodizedMetal, `${name}_LowerRetractShoe`, [0.046, 0.024, -0.058], [0.35, 0, 0]);

  return g;
}

function buildMechanicToolboxProp(mats: DetroitMaterials, name = 'Lootable_Mechanic_Toolbox'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const W = 0.42;
  const H = 0.155;
  const D = 0.21;

  // Powder-coated crimson steel chest lower tub + hinged hip-roof lid
  addPart(g, createChamferedBoxGeometry(W, H * 0.68, D, 0.005, 2), mats.toolCrimsonRed, `${name}_LowerChest`, [0, H * 0.34, 0]);
  const lidHinge = new THREE.Group();
  lidHinge.name = `${name}_Lid_Hinge`;
  lidHinge.position.set(0, H * 0.68, -D * 0.5);
  addPart(lidHinge, createChamferedBoxGeometry(W + 0.006, 0.044, D + 0.006, 0.006, 2), mats.toolCrimsonRed, `${name}_TopLid`, [0, H * 0.12, D * 0.5]);
  // Twin chrome draw latches & padlock hasp
  for (const sx of [-1, 1]) {
    addPart(g, createChamferedBoxGeometry(0.032, 0.042, 0.008, 0.002, 1), mats.chromeHardware, `${name}_Latch_${sx > 0 ? 'R' : 'L'}`, [sx * 0.125, H * 0.65, D * 0.5 + 0.004]);
  }
  addPart(g, createChamferedBoxGeometry(0.072, 0.022, 0.004, 0.001, 1), mats.silverAnodizedAluminum, `${name}_SpecPlate`, [0, H * 0.40, D * 0.5 + 0.003]);
  // Chrome tubular carry handle on top ridge (arched +Y)
  addPart(lidHinge, createTubularHandleGeometry(0.18, 0.038, 0.009), mats.chromeHardware, `${name}_CarryHandle`, [0, H * 0.26, D * 0.5], [-Math.PI * 0.5, 0, 0]);
  g.add(lidHinge);

  return g;
}

function buildJumpStarterProp(mats: DetroitMaterials, name = 'Lootable_Jump_Starter'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Molded rugged 2000A booster case
  addPart(g, createChamferedBoxGeometry(0.22, 0.175, 0.145, 0.012, 3), mats.polymerBlack, `${name}_Body`, [0, 0.088, 0]);
  addPart(g, createChamferedBoxGeometry(0.18, 0.115, 0.150, 0.006, 2), mats.toolCrimsonRed, `${name}_FrontPanel`, [0, 0.076, 0]);
  addPart(g, createTubularHandleGeometry(0.14, 0.032, 0.011), mats.polymerBlack, `${name}_TopArchHandle`, [0, 0.172, 0], [-Math.PI * 0.5, 0, 0]);

  // Analog PSI gauge + voltage LED readout + red/black clamps docked on sides
  const dial = createLathedBeveledCylinder(0.024, 0.010, 0.002, 18);
  dial.rotateX(Math.PI * 0.5);
  addPart(g, dial, mats.chromeHardware, `${name}_PressureGauge`, [-0.042, 0.088, 0.075]);
  addPart(g, createChamferedBoxGeometry(0.044, 0.024, 0.005, 0.001, 1), mats.ledRedActive, `${name}_VoltDisplay`, [0.036, 0.092, 0.076]);

  // Heavy alligator booster clamps docked left (red) & right (black)
  for (const [sx, mat, tag] of [[-1, mats.wireRed, 'RedClamp'], [1, mats.rubberGasket, 'BlackClamp']] as const) {
    addPart(g, createChamferedBoxGeometry(0.028, 0.075, 0.032, 0.004, 2), mat, `${name}_${tag}`, [sx * 0.118, 0.088, 0.01]);
    addPart(g, createChamferedBoxGeometry(0.014, 0.024, 0.024, 0.002, 1), mats.copperBusbar, `${name}_${tag}Jaw`, [sx * 0.118, 0.132, 0.01]);
  }
  return g;
}

function buildImpactSocketSetProp(mats: DetroitMaterials, name = 'Lootable_Impact_Socket_Kit'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // 1. Open Blow-Molded Crimson & Charcoal Mechanic Socket Wrench Case (left side)
  const sockCase = new THREE.Group();
  sockCase.name = `${name}_SocketCase`;
  sockCase.position.set(-0.10, 0, 0);

  const cw = 0.34;
  const cd = 0.22;
  // Lower case shell + dark EVA foam insert tray
  addPart(sockCase, createChamferedBoxGeometry(cw, 0.038, cd, 0.006, 2), mats.toolCrimsonRed, `${name}_CaseBase`, [0, 0.019, 0]);
  addPart(sockCase, createChamferedBoxGeometry(cw - 0.022, 0.012, cd - 0.022, 0.003, 1), mats.polymerBlack, `${name}_FoamInsert`, [0, 0.036, 0]);
  // Twin front chrome snap latches
  for (const sx of [-1, 1]) {
    addPart(sockCase, createChamferedBoxGeometry(0.034, 0.022, 0.010, 0.002, 1), mats.chromeHardware, `${name}_Latch_${sx > 0 ? 'R' : 'L'}`, [sx * 0.095, 0.022, cd * 0.5 + 0.003]);
  }
  // Propped-open rear hinged lid showcasing sockets & ratchet cleanly
  const lid = new THREE.Group();
  lid.name = `${name}_OpenLid`;
  lid.position.set(0, 0.038, -cd * 0.5 + 0.006);
  lid.rotation.x = -1.08;
  addPart(lid, createChamferedBoxGeometry(cw, 0.024, cd, 0.005, 2), mats.toolCrimsonRed, `${name}_LidShell`, [0, 0.012, cd * 0.5 - 0.006]);
  addPart(lid, createChamferedBoxGeometry(cw - 0.03, 0.008, cd - 0.03, 0.002, 1), mats.polymerBlack, `${name}_LidFoam`, [0, -0.001, cd * 0.5 - 0.006]);
  sockCase.add(lid);

  // Two anodized socket rails carrying 10 graduated chrome 1/2" impact & deep sockets
  addPart(sockCase, createChamferedBoxGeometry(0.28, 0.008, 0.014, 0.002, 1), mats.darkAnodizedMetal, `${name}_SocketRail_Back`, [0, 0.044, -0.042]);
  addPart(sockCase, createChamferedBoxGeometry(0.28, 0.008, 0.014, 0.002, 1), mats.darkAnodizedMetal, `${name}_SocketRail_Front`, [0, 0.044, 0.010]);
  for (let i = 0; i < 6; i++) {
    const sx = -0.115 + i * 0.046;
    const rad = 0.0135 - i * 0.001;
    addPart(sockCase, createLathedBeveledCylinder(rad, 0.038, 0.0015, 16), mats.chromeHardware, `${name}_DeepSocket_${i + 1}`, [sx, 0.047, -0.042]);
  }
  for (let i = 0; i < 6; i++) {
    const sx = -0.115 + i * 0.046;
    const rad = 0.0125 - i * 0.0008;
    addPart(sockCase, createLathedBeveledCylinder(rad, 0.026, 0.0015, 16), mats.knurledSteelDark, `${name}_ImpactSocket_${i + 1}`, [sx, 0.047, 0.010]);
  }

  // Forged chrome 1/2" drive ratchet wrench + knurled rubber handle resting in front recess
  const ratchetHead = createLathedBeveledCylinder(0.022, 0.016, 0.002, 20);
  addPart(sockCase, ratchetHead, mats.chromeHardware, `${name}_RatchetHead`, [-0.11, 0.048, 0.062]);
  const shaft = createLathedBeveledCylinder(0.007, 0.135, 0.001, 12);
  shaft.rotateZ(Math.PI * 0.5);
  addPart(sockCase, shaft, mats.chromeHardware, `${name}_RatchetShaft`, [0.032, 0.048, 0.062]);
  const rGrip = createLathedBeveledCylinder(0.0115, 0.095, 0.002, 14);
  rGrip.rotateZ(Math.PI * 0.5);
  addPart(sockCase, rGrip, mats.toolCrimsonRed, `${name}_RatchetGrip`, [0.128, 0.048, 0.062]);
  g.add(sockCase);

  // 2. Standing Cordless 1/2" High-Torque Impact Wrench (right side)
  const impact = new THREE.Group();
  impact.name = `${name}_ImpactWrench`;
  impact.position.set(0.18, 0, 0.02);
  impact.rotation.y = -0.34;

  // Heavy 5.0Ah battery foot + rubberized pistol grip
  addPart(impact, createChamferedBoxGeometry(0.082, 0.048, 0.122, 0.006, 2), mats.polymerBlack, `${name}_ImpactBattery`, [0, 0.024, -0.008]);
  addPart(impact, createChamferedBoxGeometry(0.084, 0.012, 0.094, 0.002, 1), mats.toolSafetyYellow, `${name}_ImpactPackStripe`, [0, 0.036, -0.004]);
  addPart(impact, createChamferedBoxGeometry(0.038, 0.088, 0.048, 0.008, 2), mats.rubberGasket, `${name}_ImpactGrip`, [0, 0.092, -0.008], [0.10, 0, 0]);
  addPart(impact, createChamferedBoxGeometry(0.012, 0.018, 0.020, 0.002, 1), mats.toolCrimsonRed, `${name}_ImpactTrigger`, [0, 0.124, 0.028]);

  // Sculpted upper brushless motor body + brushed aluminum hammer anvil housing + 1/2" square drive
  const body = createLathedBeveledCylinder(0.036, 0.125, 0.006, 20);
  body.rotateX(Math.PI * 0.5);
  addPart(impact, body, mats.toolCrimsonRed, `${name}_MotorBody`, [0, 0.166, -0.058]);

  const hammerCase = createLathedBeveledCylinder(0.034, 0.068, 0.005, 22);
  hammerCase.rotateX(Math.PI * 0.5);
  addPart(impact, hammerCase, mats.silverAnodizedAluminum, `${name}_HammerHousing`, [0, 0.166, 0.066]);

  addPart(impact, createChamferedBoxGeometry(0.016, 0.016, 0.032, 0.002, 1), mats.knurledChrome, `${name}_HalfInchAnvil`, [0, 0.166, 0.148]);
  addPart(impact, createLathedBeveledCylinder(0.019, 0.008, 0.001, 16), mats.ledGreenActive, `${name}_WorkLedRing`, [0, 0.134, 0.048], [Math.PI * 0.35, 0, 0]);

  g.add(impact);
  return g;
}

function buildBoltCuttersProp(mats: DetroitMaterials, name = 'Lootable_Bolt_Cutters'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Heavy forged steel cutting jaws + pivot plates
  addPart(g, createChamferedBoxGeometry(0.048, 0.016, 0.075, 0.003, 2), mats.darkAnodizedMetal, `${name}_PivotPlates`, [0, 0.014, 0.14]);
  for (const sx of [-1, 1]) {
    addPart(g, createChamferedBoxGeometry(0.022, 0.012, 0.068, 0.002, 1), mats.knurledSteelDark, `${name}_CuttingJaw_${sx > 0 ? 'R' : 'L'}`, [sx * 0.014, 0.014, 0.195], [0, -sx * 0.12, 0]);
    const arm = createLathedBeveledCylinder(0.009, 0.28, 0.002, 12);
    arm.rotateX(Math.PI * 0.5);
    addPart(g, arm, mats.toolCrimsonRed, `${name}_HandleArm_${sx > 0 ? 'R' : 'L'}`, [sx * 0.032, 0.014, -0.14], [0, sx * 0.08, 0]);
    const grip = createLathedBeveledCylinder(0.0135, 0.12, 0.003, 14);
    grip.rotateX(Math.PI * 0.5);
    addPart(g, grip, mats.rubberGasket, `${name}_RubberGrip_${sx > 0 ? 'R' : 'L'}`, [sx * 0.044, 0.014, -0.15], [0, sx * 0.08, 0]);
  }

  return g;
}

// ======================= MUSIC / STREETWEAR PROPS (#63) =======================

function buildGuitarAmpProp(mats: DetroitMaterials, name = 'Lootable_Guitar_Amp'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const W = 0.34;
  const H = 0.25;
  const D = 0.19;

  // Classic black tolex combo cabinet
  addPart(g, createChamferedBoxGeometry(W, H, D, 0.008, 2), mats.dslrLeatherette, `${name}_Cabinet`, [0, H * 0.5, 0]);
  addPart(g, createBeveledDecalCardGeometry(W - 0.042, H - 0.085, 0.004, 0.001), mats.guitarAmpGrilleMat, `${name}_WovenGrille`, [0, H * 0.42, D * 0.5 + 0.002]);
  // Top control panel face + brass chicken-head knobs + red pilot jewel lamp
  addPart(g, createChamferedBoxGeometry(W - 0.042, 0.040, 0.008, 0.002, 1), mats.brushedAluminum, `${name}_ControlPlate`, [0, H - 0.032, D * 0.5 - 0.002]);
  addPart(g, createLathedBeveledCylinder(0.005, 0.006, 0.001, 10), mats.ledRedActive, `${name}_PilotLamp`, [-0.11, H - 0.032, D * 0.5 + 0.003], [Math.PI * 0.5, 0, 0]);
  for (let k = 0; k < 5; k++) {
    const knob = createLathedBeveledCylinder(0.0075, 0.010, 0.001, 14);
    knob.rotateX(Math.PI * 0.5);
    addPart(g, knob, mats.brassLock, `${name}_Knob_${k + 1}`, [-0.06 + k * 0.038, H - 0.032, D * 0.5 + 0.002]);
  }
  const ampHandle = createTubularHandleGeometry(0.135, 0.018, 0.0065);
  ampHandle.rotateX(-Math.PI * 0.5);
  addPart(g, ampHandle, mats.polymerBlack, `${name}_TopStrapHandle`, [0, H + 0.002, 0]);
  for (const sx of [-1, 1]) {
    addPart(g, createChamferedBoxGeometry(0.022, 0.009, 0.024, 0.002, 1), mats.chromeHardware, `${name}_StrapCap_${sx > 0 ? 'R' : 'L'}`, [sx * 0.068, H + 0.0045, 0]);
  }

  return g;
}

function buildCubanChainBustProp(mats: DetroitMaterials, name = 'Lootable_Cuban_Chain_Bust'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Velvet necklace bust pedestal
  addPart(g, createLathedBeveledCylinder(0.052, 0.014, 0.002, 20), mats.walnutWood, `${name}_PedestalBase`, [0, 0, 0]);
  addPart(g, createChamferedBoxGeometry(0.125, 0.185, 0.055, 0.016, 3), mats.velvetCharcoal, `${name}_VelvetTorso`, [0, 0.102, 0], [-0.24, 0, 0]);
  addPart(g, createLathedBeveledCylinder(0.032, 0.058, 0.006, 18), mats.velvetCharcoal, `${name}_NeckColumn`, [0, 0.175, -0.022], [-0.24, 0, 0]);

  // Heavy 14K Cuban link gold chain loop resting cleanly across collar + diamond-iced medallion
  const ringCount = 16;
  const linkGeo = new THREE.TorusGeometry(0.0085, 0.0034, 8, 14);
  for (let i = 0; i < ringCount; i++) {
    const t = i / (ringCount - 1);
    const ang = THREE.MathUtils.lerp(-Math.PI * 0.65, Math.PI * 0.65, t);
    const lx = Math.sin(ang) * 0.044;
    const ly = 0.158 - Math.cos(ang) * 0.048;
    const lz = 0.028 - Math.abs(Math.sin(ang)) * 0.026;
    const m = new THREE.Mesh(linkGeo, mats.goldJewelry);
    m.name = `${name}_CubanLink_${i + 1}`;
    m.position.set(lx, ly, lz);
    m.rotation.set(0.35, ang * 0.4, i % 2 === 0 ? 0.3 : -0.3);
    g.add(m);
  }
  // Iced-out circular medallion pendant hanging at chest center
  const medallion = createLathedBeveledCylinder(0.022, 0.006, 0.0015, 20);
  medallion.rotateX(Math.PI * 0.5 - 0.24);
  addPart(g, medallion, mats.goldJewelry, `${name}_IcedMedallion`, [0, 0.095, 0.034]);
  const stone = createLathedBeveledCylinder(0.015, 0.004, 0.001, 16);
  stone.rotateX(Math.PI * 0.5 - 0.24);
  addPart(g, stone, mats.diamondGem, `${name}_MedallionDiamonds`, [0, 0.095, 0.039]);

  return g;
}

function buildHightopSneakersPairProp(mats: DetroitMaterials, name = 'Lootable_Hightop_Sneakers'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Low beveled acrylic showcase baseplate + stepped rear display riser
  addPart(g, createChamferedBoxGeometry(0.32, 0.012, 0.28, 0.003, 2), mats.polymerBlack, `${name}_DisplayMat`, [0, 0.006, 0]);
  addPart(g, createChamferedBoxGeometry(0.24, 0.020, 0.12, 0.003, 2), mats.darkAnodizedMetal, `${name}_RearRiser`, [0.02, 0.020, -0.055], [0, -0.45, 0]);

  const specs = [
    { idx: 1, x: -0.04, y: 0.012, z: 0.045, ry: -0.92 },
    { idx: 2, x: 0.03, y: 0.030, z: -0.048, ry: -0.58 },
  ] as const;

  for (const s of specs) {
    const shoe = new THREE.Group();
    shoe.name = `${name}_Shoe_${s.idx}`;
    shoe.position.set(s.x, s.y, s.z);
    shoe.rotation.y = s.ry;

    // Crimson rubber tread rim + thick white Jordan-style cupsole midsole
    addPart(shoe, createChamferedBoxGeometry(0.092, 0.006, 0.242, 0.003, 1), mats.toolCrimsonRed, `${name}_Outsole_${s.idx}`, [0, 0.003, 0]);
    addPart(shoe, createChamferedBoxGeometry(0.091, 0.018, 0.240, 0.007, 2), mats.consoleWhiteShell, `${name}_Midsole_${s.idx}`, [0, 0.014, 0]);

    // Sculpted high-top crimson leather body
    addPart(shoe, createSneakerSilhouetteGeometry(0.088, 0.234, 0.124), mats.toolCrimsonRed, `${name}_Upper_${s.idx}`, [0, 0.018, 0]);

    // Clean white leather toe vamp overlay (low & flush with vamp slope)
    addPart(shoe, createChamferedBoxGeometry(0.064, 0.012, 0.052, 0.005, 2), mats.consoleWhiteShell, `${name}_ToeVamp_${s.idx}`, [0, 0.038, 0.068], [0.22, 0, 0]);

    // Bold black side swoosh-style quarter slash & heel collar strap on both flanks
    for (const sx of [-1, 1]) {
      addPart(shoe, createChamferedBoxGeometry(0.006, 0.016, 0.092, 0.002, 1), mats.polymerBlack, `${name}_SideSlash_${s.idx}_${sx > 0 ? 'R' : 'L'}`, [sx * 0.044, 0.066, -0.010], [-0.26, 0, 0]);
    }
    addPart(shoe, createChamferedBoxGeometry(0.091, 0.024, 0.084, 0.006, 2), mats.polymerBlack, `${name}_AnkleCollar_${s.idx}`, [0, 0.118, -0.046]);

    // Raised white tongue + 4 crisp white lace bars along throat
    addPart(shoe, createChamferedBoxGeometry(0.042, 0.056, 0.014, 0.004, 2), mats.consoleWhiteShell, `${name}_Tongue_${s.idx}`, [0, 0.096, 0.018], [-0.52, 0, 0]);
    for (let l = 0; l < 4; l++) {
      addPart(shoe, createChamferedBoxGeometry(0.038, 0.005, 0.007, 0.002, 1), mats.consoleWhiteShell, `${name}_Lace_${s.idx}_${l + 1}`, [0, 0.056 + l * 0.015, 0.048 - l * 0.015]);
    }
    g.add(shoe);
  }
  return g;
}

function buildElectricGuitarProp(mats: DetroitMaterials, name = 'Lootable_Electric_Guitar'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Horizontal angled retail twin-cradle display stand (fits cleanly inside 0.36m shelf height)
  addPart(g, createChamferedBoxGeometry(0.46, 0.016, 0.15, 0.004, 2), mats.darkAnodizedMetal, `${name}_CradleRail`, [-0.02, 0.008, 0]);
  addPart(g, createSculptedPistolCradleGeometry(0.056, 0.054, 0.062), mats.polymerBlack, `${name}_BodyCradle`, [-0.14, 0.036, 0]);
  addPart(g, createSculptedPistolCradleGeometry(0.040, 0.155, 0.052), mats.polymerBlack, `${name}_NeckStand`, [0.14, 0.088, 0]);

  // Guitar body/neck/headstock tilted ~19 degrees proudly facing camera without touching shelf above
  const guitar = new THREE.Group();
  guitar.name = `${name}_Instrument`;
  guitar.position.set(-0.10, 0.125, 0.016);
  guitar.rotation.set(-0.16, 0.10, -1.24);
  guitar.scale.setScalar(0.84);

  // Candy-Apple Red double-cutaway contoured body
  addPart(guitar, createElectricGuitarBodyGeometry(0.26, 0.32, 0.038), mats.guitarSunburstRed, `${name}_GuitarBody`, [0, -0.15, 0]);
  // High-contrast dark 3-ply pickguard + 3 cream/ivory single-coil pickups + chrome bridge + 3 gold speed knobs
  addPart(guitar, createChamferedBoxGeometry(0.118, 0.138, 0.004, 0.002, 1), mats.gunRackCharcoalSteel, `${name}_PickguardMain`, [0.004, -0.014, 0.020]);
  addPart(guitar, createChamferedBoxGeometry(0.062, 0.086, 0.004, 0.002, 1), mats.gunRackCharcoalSteel, `${name}_PickguardLower`, [0.052, -0.072, 0.020], [0, 0, 0.32]);
  for (let p = 0; p < 3; p++) {
    addPart(guitar, createChamferedBoxGeometry(0.060, 0.014, 0.007, 0.002, 1), mats.consoleWhiteShell, `${name}_Pickup_${p + 1}`, [0, -0.055 + p * 0.044, 0.024], [0, 0, p === 0 ? 0.14 : 0]);
  }
  addPart(guitar, createChamferedBoxGeometry(0.068, 0.028, 0.009, 0.002, 1), mats.chromeHardware, `${name}_TremoloBridge`, [0, -0.095, 0.024]);
  for (let k = 0; k < 3; k++) {
    const knob = createLathedBeveledCylinder(0.007, 0.008, 0.001, 12);
    knob.rotateX(Math.PI * 0.5);
    addPart(guitar, knob, mats.brassLock, `${name}_ToneKnob_${k + 1}`, [0.054 + k * 0.016, -0.070 - k * 0.016, 0.024]);
  }

  // Rosewood fretboard neck + 14 nickel frets + sculpted 6-in-line headstock + 6 tuning pegs
  addPart(guitar, createChamferedBoxGeometry(0.042, 0.36, 0.015, 0.003, 1), mats.rosewoodFretboard, `${name}_NeckFretboard`, [0, 0.25, 0.008]);
  for (let f = 0; f < 14; f++) {
    addPart(guitar, createChamferedBoxGeometry(0.038, 0.002, 0.002, 0.0004, 1), mats.chromeHardware, `${name}_Fret_${f + 1}`, [0, 0.09 + f * 0.022, 0.017]);
  }
  addPart(guitar, createGuitarHeadstockGeometry(0.014), mats.walnutWood, `${name}_Headstock`, [0, 0.425, 0.004]);
  for (let t = 0; t < 6; t++) {
    const peg = createLathedBeveledCylinder(0.0042, 0.014, 0.001, 10);
    peg.rotateZ(Math.PI * 0.5);
    addPart(guitar, peg, mats.chromeHardware, `${name}_Tuner_${t + 1}`, [-0.026 - t * 0.002, 0.452 + t * 0.019, 0.004]);
  }

  g.add(guitar);
  return g;
}

function buildDjTurntableProp(mats: DetroitMaterials, name = 'Lootable_DJ_Turntable'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const W = 0.38;
  const H = 0.056;
  const D = 0.30;

  // Brushed charcoal Technics-style direct-drive plinth
  addPart(g, createChamferedBoxGeometry(W, H, D, 0.006, 2), mats.gunRackCharcoalSteel, `${name}_Plinth`, [0, H * 0.5 + 0.006, 0]);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(g, createLathedBeveledCylinder(0.018, 0.008, 0.002, 14), mats.chromeHardware, `${name}_IsoFoot_${sx}_${sz}`, [sx * (W * 0.4), 0, sz * (D * 0.4)]);
    }
  }
  // Machined aluminum strobe platter + 12" LP vinyl record inside centered spin pivot
  const platterPivot = new THREE.Group();
  platterPivot.name = `${name}_Platter_Pivot`;
  platterPivot.position.set(-0.042, H + 0.006, 0);
  addPart(platterPivot, createLathedBeveledCylinder(0.128, 0.012, 0.002, 32), mats.brushedAluminum, `${name}_StrobePlatter`, [0, 0, 0]);
  addPart(platterPivot, createLathedBeveledCylinder(0.120, 0.004, 0.0006, 32), mats.djVinylLabelMat, `${name}_VinylRecord`, [0, 0.012, 0]);
  addPart(platterPivot, createChamferedBoxGeometry(0.072, 0.002, 0.010, 0.0005, 1), mats.officePaperWhite, `${name}_SlipmatMarker`, [0.068, 0.016, 0]);
  addPart(platterPivot, createLathedBeveledCylinder(0.0035, 0.014, 0.0005, 10), mats.chromeHardware, `${name}_CenterSpindle`, [0, 0.012, 0]);
  g.add(platterPivot);

  // Gimbal tonearm base, S-shaped chrome tonearm, counterweight & headshell cartridge
  addPart(g, createLathedBeveledCylinder(0.028, 0.016, 0.002, 18), mats.darkAnodizedMetal, `${name}_TonearmBase`, [0.125, H + 0.006, -0.075]);
  const armPivot = new THREE.Group();
  armPivot.name = `${name}_Tonearm_Pivot`;
  armPivot.position.set(0.125, H + 0.026, -0.075);
  addPart(armPivot, createAioCoolerTubeGeometry([0, 0, 0], [-0.013, 0, 0.075], [-0.047, 0, 0.117], [-0.073, -0.002, 0.153], 0.0032), mats.chromeHardware, `${name}_S_Tonearm`);
  addPart(armPivot, createChamferedBoxGeometry(0.016, 0.010, 0.028, 0.002, 1), mats.gunNitrideBlack, `${name}_CartridgeHeadshell`, [-0.077, -0.003, 0.163], [0, 0.35, 0]);
  g.add(armPivot);
  // Pitch tempo slider + blue strobe dot + Start/Stop button
  addPart(g, createChamferedBoxGeometry(0.026, 0.004, 0.115, 0.001, 1), mats.darkAnodizedMetal, `${name}_PitchTrack`, [0.155, H + 0.007, 0.032]);
  addPart(g, createChamferedBoxGeometry(0.018, 0.009, 0.014, 0.001, 1), mats.silverAnodizedAluminum, `${name}_PitchFader`, [0.155, H + 0.012, 0.022]);
  addPart(g, createChamferedBoxGeometry(0.036, 0.006, 0.026, 0.002, 1), mats.silverAnodizedAluminum, `${name}_StartStopBtn`, [-0.145, H + 0.008, 0.11]);
  addPart(g, createLathedBeveledCylinder(0.006, 0.012, 0.001, 12), mats.ledBlueActive, `${name}_StrobeTower`, [-0.155, H + 0.006, 0.072]);

  return g;
}

function buildMpcBeatSamplerProp(mats: DetroitMaterials, name = 'Lootable_MPC_Beat_Sampler'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const W = 0.39;
  const H = 0.048;
  const D = 0.29;

  // Rubber isolation feet seated flush at y=0
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(g, createLathedBeveledCylinder(0.014, 0.008, 0.0015, 12), mats.rubberGasket, `${name}_Foot_${sx}_${sz}`, [sx * (W * 0.42), 0, sz * (D * 0.40)]);
    }
  }

  // Brushed dark gunmetal desktop chassis + oiled walnut wood side cheeks
  addPart(g, createChamferedBoxGeometry(W - 0.028, H, D, 0.006, 2), mats.gunRackCharcoalSteel, `${name}_MainChassis`, [0, H * 0.5 + 0.008, 0]);
  for (const sx of [-1, 1]) {
    addPart(g, createChamferedBoxGeometry(0.018, H + 0.014, D + 0.010, 0.004, 2), mats.walnutWood, `${name}_WalnutCheek_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.009), H * 0.5 + 0.010, 0]);
  }

  // Top-left articulated tilting waveform LCD monitor
  const lcdHolder = new THREE.Group();
  lcdHolder.name = `${name}_TiltingScreen`;
  lcdHolder.position.set(-0.075, H + 0.044, -0.078);
  lcdHolder.rotation.x = -0.52;
  addPart(lcdHolder, createChamferedBoxGeometry(0.185, 0.098, 0.012, 0.004, 2), mats.darkAnodizedMetal, `${name}_LcdBezel`, [0, 0, 0]);
  addPart(lcdHolder, createBeveledDecalCardGeometry(0.168, 0.082, 0.003, 0.001), mats.mpcScreenMat, `${name}_WaveformDisplay`, [0, 0, 0.007]);
  g.add(lcdHolder);
  // Dual screen hinge brackets anchoring into chassis rear
  for (const sx of [-1, 1]) {
    addPart(g, createChamferedBoxGeometry(0.014, 0.026, 0.022, 0.002, 1), mats.brushedAluminum, `${name}_LcdArm_${sx > 0 ? 'R' : 'L'}`, [-0.075 + sx * 0.068, H + 0.018, -0.088]);
  }

  // Iconic 4x4 grid of 16 backlit silicone drum pads (front-left deck)
  const bankMats = [mats.toolCrimsonRed, mats.pushButtonAmber, mats.ledBlueActive, mats.ledGreenActive];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const px = -0.135 + col * 0.040;
      const pz = 0.005 + row * 0.036;
      const bezelMat = mats.darkAnodizedMetal;
      addPart(g, createChamferedBoxGeometry(0.034, 0.005, 0.030, 0.002, 1), bezelMat, `${name}_PadWell_${row}_${col}`, [px, H + 0.009, pz]);
      addPart(g, createChamferedBoxGeometry(0.029, 0.008, 0.025, 0.003, 1), bankMats[row], `${name}_DrumPad_${row * 4 + col + 1}`, [px, H + 0.012, pz]);
    }
  }

  // Right control section: 4 Q-Link rotary encoders, large aluminum data jog wheel & transport buttons
  for (let q = 0; q < 4; q++) {
    const qx = 0.056 + (q % 2) * 0.062;
    const qz = -0.085 + Math.floor(q / 2) * 0.052;
    addPart(g, createLathedBeveledCylinder(0.014, 0.016, 0.002, 16), mats.silverAnodizedAluminum, `${name}_QLinkKnob_${q + 1}`, [qx, H + 0.007, qz]);
    addPart(g, createChamferedBoxGeometry(0.012, 0.004, 0.004, 0.001, 1), mats.ledAmberActive, `${name}_QLinkBar_${q + 1}`, [qx, H + 0.012, qz + 0.020]);
  }
  // Master jog dial wheel in centered Y spin pivot
  const jogPivot = new THREE.Group();
  jogPivot.name = `${name}_DataJog_Pivot`;
  jogPivot.position.set(0.095, H + 0.008, 0.032);
  addPart(jogPivot, createLathedBeveledCylinder(0.032, 0.014, 0.002, 24), mats.chromeHardware, `${name}_DataJogWheel`, [0, 0, 0]);
  addPart(jogPivot, createLathedBeveledCylinder(0.0055, 0.004, 0.001, 10), mats.darkAnodizedMetal, `${name}_DataJogDimple`, [0.019, 0.014, 0]);
  g.add(jogPivot);
  // Transport strip (REC / OVERDUB / STOP / PLAY)
  const transportMats = [mats.toolCrimsonRed, mats.pushButtonAmber, mats.silverAnodizedAluminum, mats.ledGreenActive];
  for (let t = 0; t < 4; t++) {
    addPart(g, createChamferedBoxGeometry(0.024, 0.008, 0.018, 0.002, 1), transportMats[t], `${name}_TransportBtn_${t + 1}`, [0.048 + t * 0.030, H + 0.011, 0.105]);
  }
  // Front-lip master headphone jack + gold 1/4" stereo I/O barrels along back panel
  const hpJack = createLathedBeveledCylinder(0.0055, 0.008, 0.001, 12);
  hpJack.rotateX(Math.PI * 0.5);
  addPart(g, hpJack, mats.brassLock, `${name}_PhoneJack`, [-0.12, 0.026, D * 0.5 + 0.002]);
  for (let j = 0; j < 4; j++) {
    const jack = createLathedBeveledCylinder(0.006, 0.010, 0.001, 12);
    jack.rotateX(-Math.PI * 0.5);
    addPart(g, jack, mats.brassLock, `${name}_RearTRS_${j + 1}`, [0.04 + j * 0.032, 0.034, -D * 0.5 - 0.001]);
  }

  return g;
}

function buildBrassTrumpetProp(mats: DetroitMaterials, name = 'Lootable_Brass_Trumpet'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Velvet-lined cradle pad on glass shelf
  addPart(g, createChamferedBoxGeometry(0.36, 0.018, 0.15, 0.005, 2), mats.velvetCharcoal, `${name}_VelvetPad`, [0, 0.009, 0]);
  addPart(g, createSculptedPistolCradleGeometry(0.042, 0.036, 0.045), mats.velvetCharcoal, `${name}_Cradle_1`, [-0.09, 0.028, 0]);
  addPart(g, createSculptedPistolCradleGeometry(0.042, 0.036, 0.045), mats.velvetCharcoal, `${name}_Cradle_2`, [0.09, 0.028, 0]);

  const horn = new THREE.Group();
  horn.name = `${name}_Instrument`;
  horn.position.set(0, 0.072, 0);
  horn.rotation.set(0.15, 0.08, 0);

  // Spun flared brass bell pointing toward +X
  const bell = createTrumpetBellGeometry(0.22, 0.054);
  bell.rotateZ(-Math.PI * 0.5);
  addPart(horn, bell, mats.goldJewelry, `${name}_FlaredBell`, [-0.02, 0.026, 0]);

  // Leadpipe, tuning slide loop & mouthpiece (-X to +X)
  addPart(horn, createAioCoolerTubeGeometry([-0.22, 0.005, 0], [-0.14, 0.005, 0], [0.06, 0.005, 0], [0.12, 0.015, 0], 0.0055), mats.goldJewelry, `${name}_Leadpipe`);
  addPart(horn, createAioCoolerTubeGeometry([0.12, 0.015, 0], [0.16, 0.018, 0], [0.16, 0.032, 0], [0.08, 0.028, 0], 0.0055), mats.goldJewelry, `${name}_TuningCrook`);

  // 3 vertical brass & pearl-top piston valve casings
  for (let v = 0; v < 3; v++) {
    const vx = -0.055 + v * 0.024;
    addPart(horn, createLathedBeveledCylinder(0.009, 0.072, 0.001, 14), mats.goldJewelry, `${name}_ValveCasing_${v + 1}`, [vx, -0.024, 0]);
    addPart(horn, createLathedBeveledCylinder(0.006, 0.008, 0.001, 12), mats.consoleWhiteShell, `${name}_ValveCap_${v + 1}`, [vx, 0.047, 0]);
  }
  const mouthpiece = createLathedBeveledCylinder(0.010, 0.028, 0.002, 14);
  mouthpiece.rotateZ(Math.PI * 0.5);
  addPart(horn, mouthpiece, mats.chromeHardware, `${name}_Mouthpiece`, [-0.22, 0.005, 0]);

  g.add(horn);
  return g;
}

// ======================= BROWN COLLECTIBLES & LUXURY PAWN PROPS (#144) =======================

function buildSpottingScopeProp(mats: DetroitMaterials, name = 'Lootable_Spotting_Scope'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Tabletop 3-leg splayed tripod collar & anodized legs with rubber feet seated at y=0
  addPart(g, createLathedBeveledCylinder(0.016, 0.016, 0.002, 16), mats.darkAnodizedMetal, `${name}_TripodCollar`, [0, 0.080, 0]);
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 0.25;
    const footPos = new THREE.Vector3(Math.cos(ang) * 0.068, 0.005, Math.sin(ang) * 0.068);
    const headPos = new THREE.Vector3(Math.cos(ang) * 0.011, 0.084, Math.sin(ang) * 0.011);
    const dir = new THREE.Vector3().subVectors(headPos, footPos);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(footPos, headPos).multiplyScalar(0.5);

    addPart(g, createLathedBeveledCylinder(0.0075, 0.009, 0.002, 12), mats.rubberGasket, `${name}_TripodFoot_${i + 1}`, [footPos.x, 0, footPos.z]);
    const legGeo = new THREE.CylinderGeometry(0.0045, 0.0055, len + 0.008, 12);
    const legMesh = new THREE.Mesh(legGeo, mats.gunRackCharcoalSteel);
    legMesh.name = `${name}_TripodLeg_${i + 1}`;
    legMesh.position.copy(mid);
    legMesh.quaternion.setFromUnitVectors(up, dir.clone().normalize());
    g.add(legMesh);
  }

  // Pan-head pedestal riser + mounting shoe cradling optical tube
  addPart(g, createLathedBeveledCylinder(0.012, 0.022, 0.002, 14), mats.darkAnodizedMetal, `${name}_PanStem`, [0, 0.094, 0]);
  addPart(g, createChamferedBoxGeometry(0.026, 0.020, 0.036, 0.003, 1), mats.brassLock, `${name}_MountingCradle`, [0, 0.120, 0]);

  const scope = new THREE.Group();
  scope.name = `${name}_OpticBarrel`;
  scope.position.set(0, 0.146, 0);
  scope.rotation.set(-0.08, 0, 0);

  // Main stepped olive-drab armored optical barrel along +Z
  const tubeMain = createLathedBeveledCylinder(0.019, 0.092, 0.003, 20);
  tubeMain.translate(0, -0.046, 0);
  tubeMain.rotateX(Math.PI * 0.5);
  addPart(scope, tubeMain, mats.odGreenPolymer, `${name}_MainTube`, [0, 0, -0.015]);

  const bell = createTrumpetBellGeometry(0.072, 0.029);
  bell.rotateX(Math.PI * 0.5);
  addPart(scope, bell, mats.odGreenPolymer, `${name}_ObjectiveBell`, [0, 0, 0.030]);

  const brassTrim = createHollowLathedCylinder(0.030, 0.026, 0.014, 0.001, 22);
  brassTrim.rotateX(Math.PI * 0.5);
  addPart(scope, brassTrim, mats.brassLock, `${name}_ObjectiveBezel`, [0, 0, 0.098]);

  const lens = createLathedBeveledCylinder(0.025, 0.004, 0.001, 22);
  lens.rotateX(Math.PI * 0.5);
  addPart(scope, lens, mats.opticEmeraldLens, `${name}_ObjectiveLens`, [0, 0, 0.100], [0, 0, 0], false, false);

  // Top knurled focus dial & angled 45-degree ocular eyepiece (-Z side)
  addPart(scope, createLathedBeveledCylinder(0.010, 0.012, 0.0015, 16), mats.brassLock, `${name}_FocusWheel`, [0, 0.020, -0.016]);
  addPart(scope, createChamferedBoxGeometry(0.030, 0.032, 0.034, 0.004, 2), mats.polymerBlack, `${name}_PrismBox`, [0, 0.004, -0.068]);

  const eyePiece = createLathedBeveledCylinder(0.011, 0.042, 0.002, 16);
  eyePiece.rotateX(-Math.PI * 0.25);
  addPart(scope, eyePiece, mats.rubberGasket, `${name}_AngledEyepiece`, [0, 0.014, -0.082]);

  g.add(scope);
  return g;
}

function buildFieldBinocularsProp(mats: DetroitMaterials, name = 'Lootable_Field_Binoculars'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Velvet cushioned exhibition cradle seated at y=0
  addPart(g, createChamferedBoxGeometry(0.165, 0.018, 0.145, 0.004, 2), mats.walnutWood, `${name}_CradleBase`, [0, 0.009, 0]);
  addPart(g, createSculptedPistolCradleGeometry(0.095, 0.032, 0.062), mats.velvetEmerald, `${name}_VelvetCradle`, [0, 0.030, 0]);

  const binos = new THREE.Group();
  binos.name = `${name}_OpticalBody`;
  binos.position.set(0, 0.056, 0);
  binos.rotation.x = -0.24;

  // Twin armored Porro-prism optical barrels + prism shoulders + brass lens trim + emerald lenses
  for (const sx of [-1, 1]) {
    const bx = sx * 0.036;
    const prism = createChamferedBoxGeometry(0.046, 0.036, 0.052, 0.007, 2);
    addPart(binos, prism, mats.rubberGasket, `${name}_Prism_${sx > 0 ? 'R' : 'L'}`, [bx, 0, -0.018]);

    const barrel = createLathedBeveledCylinder(0.021, 0.068, 0.003, 18);
    barrel.translate(0, -0.034, 0);
    barrel.rotateX(Math.PI * 0.5);
    addPart(binos, barrel, mats.odGreenPolymer, `${name}_ObjectiveTube_${sx > 0 ? 'R' : 'L'}`, [bx * 1.06, -0.002, 0.002]);

    const bezel = createHollowLathedCylinder(0.0225, 0.018, 0.008, 0.001, 20);
    bezel.rotateX(Math.PI * 0.5);
    addPart(binos, bezel, mats.brassLock, `${name}_ObjectiveRing_${sx > 0 ? 'R' : 'L'}`, [bx * 1.06, -0.002, 0.036]);

    const objLens = createLathedBeveledCylinder(0.0175, 0.003, 0.0005, 18);
    objLens.rotateX(Math.PI * 0.5);
    addPart(binos, objLens, mats.opticEmeraldLens, `${name}_Lens_${sx > 0 ? 'R' : 'L'}`, [bx * 1.06, -0.002, 0.038], [0, 0, 0], false, false);

    const eyecup = createLathedBeveledCylinder(0.013, 0.022, 0.002, 16);
    eyecup.translate(0, -0.011, 0);
    eyecup.rotateX(-Math.PI * 0.5);
    addPart(binos, eyecup, mats.rubberGasket, `${name}_Eyecup_${sx > 0 ? 'R' : 'L'}`, [bx * 0.85, 0.002, -0.044]);
  }

  // Center bridge axle & knurled brass focus wheel connecting left and right barrels cleanly
  addPart(binos, createChamferedBoxGeometry(0.056, 0.014, 0.026, 0.003, 1), mats.darkAnodizedMetal, `${name}_BridgeArm`, [0, 0.004, -0.010]);
  const axle = createLathedBeveledCylinder(0.009, 0.052, 0.0015, 14);
  axle.translate(0, -0.026, 0);
  axle.rotateX(Math.PI * 0.5);
  addPart(binos, axle, mats.brassLock, `${name}_CenterFocusAxle`, [0, 0.014, -0.026]);

  g.add(binos);
  return g;
}

function buildBullionCashTrayProp(mats: DetroitMaterials, name = 'Lootable_Bullion_Cash_Tray'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const W = 0.34;
  const D = 0.22;
  // Mitered walnut presentation valet tray with emerald velvet insert seated at y=0
  addPart(g, createChamferedBoxGeometry(W, 0.012, D, 0.003, 2), mats.walnutWood, `${name}_TrayFloor`, [0, 0.006, 0]);
  const rim = createHollowBeveledFrameGeometry(W, D, 0.022, 0.012, 0.002, 0.004);
  rim.rotateX(Math.PI * 0.5);
  addPart(g, rim, mats.walnutWood, `${name}_TrayRim`, [0, 0.012, 0]);
  addPart(g, createChamferedBoxGeometry(W - 0.022, 0.008, D - 0.022, 0.002, 1), mats.velvetEmerald, `${name}_VelvetBed`, [0, 0.014, 0]);

  // 24K Gold Bullion 3-bar stack on left half + twin strapped $10K cash bundles on right half
  addGoldBullionStack(g, mats.goldBullionBar, `${name}_BullionPyramid`, [-0.074, 0.017, -0.004], [0, 0.08, 0]);
  addCashBundle(g, mats, `${name}_CashBundle_1`, [0.072, 0.025, -0.026], [0, -0.06, 0]);
  addCashBundle(g, mats, `${name}_CashBundle_2`, [0.072, 0.041, -0.024], [0, 0.05, 0]);

  // Small brass-backed vault lot tag in front bay
  addPart(g, createAngledWedgeHousingGeometry(0.095, 0.012, 0.032, 0.020, 0.002), mats.polymerBlack, `${name}_TagWedge`, [0.072, 0.023, 0.052]);
  addPart(g, createBeveledDecalCardGeometry(0.090, 0.040, 0.003, 0.0015), mats.luxuryPlacardMat, `${name}_TagCard`, [0.072, 0.040, 0.052], [-0.38, 0, 0]);

  return g;
}

function buildGoldRecordAwardProp(mats: DetroitMaterials, name = 'Lootable_Gold_Record_Award'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Brass A-frame tabletop easel supporting award cleanly from behind (leaving full frame front unobstructed)
  for (const sx of [-1, 1]) {
    addPart(g, createChamferedBoxGeometry(0.012, 0.22, 0.012, 0.002, 1), mats.brassLock, `${name}_EaselLeg_${sx > 0 ? 'R' : 'L'}`, [sx * 0.062, 0.110, -0.006], [-0.18, 0, 0]);
    // Short front cradle lips hooking under frame bottom edge
    addPart(g, createChamferedBoxGeometry(0.014, 0.018, 0.012, 0.002, 1), mats.brassLock, `${name}_FrontLip_${sx > 0 ? 'R' : 'L'}`, [sx * 0.062, 0.025, 0.032], [-0.18, 0, 0]);
  }
  addPart(g, createChamferedBoxGeometry(0.15, 0.012, 0.032, 0.002, 1), mats.brassLock, `${name}_EaselLedge`, [0, 0.018, 0.016], [-0.18, 0, 0]);
  addPart(g, createChamferedBoxGeometry(0.012, 0.165, 0.012, 0.002, 1), mats.brassLock, `${name}_EaselRearStrut`, [0, 0.082, -0.042], [0.42, 0, 0]);

  // Tilted walnut shadowbox award frame resting directly on the easel ledge
  const plaque = new THREE.Group();
  plaque.name = `${name}_FrameAssembly`;
  plaque.position.set(0, 0.142, 0.008);
  plaque.rotation.x = -0.18;

  const fw = 0.21;
  const fh = 0.245;
  addPart(plaque, createChamferedBoxGeometry(fw - 0.016, fh - 0.016, 0.010, 0.002, 1), mats.velvetCharcoal, `${name}_VelvetMat`, [0, 0, -0.002]);
  addPart(plaque, createHollowBeveledFrameGeometry(fw, fh, 0.018, 0.018, 0.003, 0.004), mats.walnutWood, `${name}_WalnutFrame`, [0, 0, 0.002]);

  // Grooved 12" Certified Gold LP Record + black spindle label + embossed gold citation plaque
  const lpOuter = createLathedBeveledCylinder(0.072, 0.004, 0.0005, 32);
  lpOuter.rotateX(Math.PI * 0.5);
  addPart(plaque, lpOuter, mats.goldJewelry, `${name}_GoldRecordDisc`, [0, 0.032, 0.004]);

  const lpRing = createHollowLathedCylinder(0.056, 0.044, 0.0046, 0.0004, 28);
  lpRing.rotateX(Math.PI * 0.5);
  addPart(plaque, lpRing, mats.brassLock, `${name}_RecordGrooveRing`, [0, 0.032, 0.005]);

  const lpLabel = createLathedBeveledCylinder(0.022, 0.005, 0.0004, 20);
  lpLabel.rotateX(Math.PI * 0.5);
  addPart(plaque, lpLabel, mats.polymerBlack, `${name}_CenterLabel`, [0, 0.032, 0.006]);

  addPart(plaque, createBeveledDecalCardGeometry(0.135, 0.038, 0.004, 0.001), mats.goldAwardPlaqueMat, `${name}_CitationPlaque`, [0, -0.072, 0.006]);

  g.add(plaque);
  return g;
}

function buildWatchCollectorChestProp(mats: DetroitMaterials, name = 'Lootable_Watch_Collector_Chest'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const W = 0.285;
  const H = 0.056;
  const D = 0.165;

  // Rich walnut chest base seated flush at y=0 + front brass clasp & rear hinges
  addPart(g, createChamferedBoxGeometry(W, H, D, 0.005, 2), mats.walnutWood, `${name}_ChestBody`, [0, H * 0.5, 0]);
  addPart(g, createChamferedBoxGeometry(W - 0.024, 0.022, D - 0.024, 0.003, 1), mats.velvetCharcoal, `${name}_VelvetTray`, [0, H - 0.008, 0]);
  addPart(g, createChamferedBoxGeometry(0.032, 0.018, 0.006, 0.001, 1), mats.brassLock, `${name}_FrontClasp`, [0, H - 0.012, D * 0.5 + 0.002]);
  for (const sx of [-1, 1]) {
    addPart(g, createChamferedBoxGeometry(0.024, 0.014, 0.008, 0.001, 1), mats.brassLock, `${name}_RearHinge_${sx > 0 ? 'R' : 'L'}`, [sx * 0.085, H, -D * 0.5 - 0.001]);
  }

  // 3 padded velvet watch pillows holding 3 luxury wristwatches with sweeping second hands
  const cushionGeo = createCurvedPillowGeometry(0.068, 0.030, 0.068);
  const xs = [-0.082, 0, 0.082];
  xs.forEach((wx, idx) => {
    addPart(g, cushionGeo, mats.velvetCharcoal, `${name}_WatchPillow_${idx + 1}`, [wx, H + 0.006, 0]);
    const watch = buildWristwatchProp(mats, `${name}_CollectorWatch_${idx + 1}`, idx === 1, 0.90);
    watch.position.set(wx, H - 0.002, 0);
    watch.rotation.x = 0.36;
    g.add(watch);
  });

  // Open display lid hinged cleanly at rear top edge with tempered glass top window
  const lidHinge = new THREE.Group();
  lidHinge.name = `${name}_Lid_Hinge`;
  lidHinge.position.set(0, H, -D * 0.5 + 0.006);
  lidHinge.rotation.x = -1.04;
  const lidFrame = createHollowBeveledFrameGeometry(W, D, 0.018, 0.022, 0.003, 0.004);
  lidFrame.rotateX(Math.PI * 0.5);
  addPart(lidHinge, lidFrame, mats.walnutWood, `${name}_LidFrame`, [0, 0.009, D * 0.5 - 0.006]);
  const lidGlass = createBeveledGlassPanelGeometry(W - 0.04, D - 0.04, 0.005, 0.0015);
  lidGlass.rotateX(Math.PI * 0.5);
  addPart(lidHinge, lidGlass, mats.temperedGlass, `${name}_LidGlass`, [0, 0.009, D * 0.5 - 0.006], [0, 0, 0], false, false);
  g.add(lidHinge);

  return g;
}

function buildChampionshipTrophyProp(mats: DetroitMaterials, name = 'Lootable_Championship_Trophy'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Stepped solid walnut trophy plinth seated at y=0 + front brass award nameplate
  addPart(g, createChamferedBoxGeometry(0.132, 0.044, 0.132, 0.005, 2), mats.walnutWood, `${name}_PlinthBase`, [0, 0.022, 0]);
  addPart(g, createChamferedBoxGeometry(0.104, 0.020, 0.104, 0.004, 2), mats.walnutWood, `${name}_PlinthStep`, [0, 0.052, 0]);
  addPart(g, createBeveledDecalCardGeometry(0.088, 0.028, 0.003, 0.001), mats.goldAwardPlaqueMat, `${name}_FrontPlaque`, [0, 0.022, 0.067]);

  // Turned 18K gold pedestal stem & knops joining cleanly into flared chalice bowl
  addPart(g, createLathedBeveledCylinder(0.034, 0.016, 0.002, 24), mats.goldJewelry, `${name}_CupFoot`, [0, 0.062, 0]);
  addPart(g, createLathedBeveledCylinder(0.012, 0.036, 0.002, 20), mats.goldJewelry, `${name}_CupStem`, [0, 0.076, 0]);
  addPart(g, createLathedBeveledCylinder(0.020, 0.014, 0.002, 20), mats.goldJewelry, `${name}_StemKnop`, [0, 0.094, 0]);

  const bowl = createTrumpetBellGeometry(0.116, 0.056);
  addPart(g, bowl, mats.goldJewelry, `${name}_ChaliceBowl`, [0, 0.104, 0]);

  // Twin sculpted C-scroll handles penetrating directly into bowl rim & lower body
  for (const sx of [-1, 1]) {
    addPart(
      g,
      createAioCoolerTubeGeometry(
        [sx * 0.050, 0.212, 0],
        [sx * 0.078, 0.194, 0],
        [sx * 0.072, 0.158, 0],
        [sx * 0.018, 0.142, 0],
        0.0055,
      ),
      mats.goldJewelry,
      `${name}_Handle_${sx > 0 ? 'R' : 'L'}`,
    );
  }

  // Stepped gold dome lid & spire finial seated cleanly over chalice mouth (max y ~ 0.265m)
  addPart(g, createLathedBeveledCylinder(0.054, 0.012, 0.003, 24), mats.goldJewelry, `${name}_DomeLid`, [0, 0.216, 0]);
  addPart(g, createLathedBeveledCylinder(0.026, 0.014, 0.002, 20), mats.goldJewelry, `${name}_LidCrown`, [0, 0.228, 0]);
  addPart(g, createLathedBeveledCylinder(0.009, 0.022, 0.002, 14), mats.goldJewelry, `${name}_FinialSpire`, [0, 0.240, 0]);

  return g;
}

function buildMantleClockProp(mats: DetroitMaterials, name = 'Lootable_Mantle_Clock'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const W = 0.215;
  const H = 0.232;
  const D = 0.105;

  // Stepped walnut base plinth & corner feet seated at y=0
  addPart(g, createChamferedBoxGeometry(W + 0.024, 0.024, D + 0.018, 0.004, 2), mats.walnutWood, `${name}_BasePlinth`, [0, 0.012, 0]);
  // Main walnut clock tower + stepped arched crown cap
  addPart(g, createChamferedBoxGeometry(W, H - 0.044, D, 0.008, 3), mats.walnutWood, `${name}_CabinetBody`, [0, 0.024 + (H - 0.044) * 0.5, 0]);
  addPart(g, createChamferedBoxGeometry(W + 0.014, 0.022, D + 0.012, 0.005, 2), mats.walnutWood, `${name}_CorniceCap`, [0, H - 0.022, 0]);
  const dome = createLathedBeveledCylinder(W * 0.36, 0.022, 0.004, 24);
  dome.scale(1, 1, 0.55);
  addPart(g, dome, mats.walnutWood, `${name}_TopArch`, [0, H - 0.012, 0]);

  // Brass bezel ring framing classic Roman numeral porcelain dial (CircleGeometry gives exact [0..1] radial UV)
  const dialY = 0.156;
  const bezel = createHollowLathedCylinder(0.058, 0.048, 0.012, 0.0015, 28);
  bezel.rotateX(Math.PI * 0.5);
  addPart(g, bezel, mats.brassLock, `${name}_BrassBezel`, [0, dialY, D * 0.5]);

  addPart(g, createLathedBeveledCylinder(0.049, 0.004, 0.0005, 28).rotateX(Math.PI * 0.5), mats.walnutWood, `${name}_DialBackplate`, [0, dialY, D * 0.5]);
  addPart(g, new THREE.CircleGeometry(0.048, 32), mats.clockDialRomanMat, `${name}_RomanDial`, [0, dialY, D * 0.5 + 0.003]);

  // 3D brass center pinion + hour & minute hands
  addPart(g, createLathedBeveledCylinder(0.004, 0.005, 0.0005, 12).rotateX(Math.PI * 0.5), mats.brassLock, `${name}_CenterPinion`, [0, dialY, D * 0.5 + 0.003]);
  addPart(g, createChamferedBoxGeometry(0.003, 0.026, 0.002, 0.0004, 1), mats.polymerBlack, `${name}_HourHand`, [-0.008, dialY + 0.008, D * 0.5 + 0.005], [0, 0, 0.72]);
  addPart(g, createChamferedBoxGeometry(0.0025, 0.036, 0.002, 0.0004, 1), mats.polymerBlack, `${name}_MinuteHand`, [0.011, dialY + 0.012, D * 0.5 + 0.005], [0, 0, -0.64]);

  // Lower recessed glass pendulum bay with swinging brass rod & bob inside
  const bayW = 0.074;
  const bayH = 0.068;
  const bayY = 0.064;
  addPart(g, createChamferedBoxGeometry(bayW - 0.012, bayH - 0.012, 0.008, 0.001, 1), mats.velvetCharcoal, `${name}_PendulumWell`, [0, bayY, D * 0.5 - 0.002]);
  addPart(g, createHollowBeveledFrameGeometry(bayW, bayH, 0.010, 0.008, 0.0015, 0.002), mats.brassLock, `${name}_PendulumFrame`, [0, bayY, D * 0.5 + 0.002]);

  const pendPivot = new THREE.Group();
  pendPivot.name = `${name}_Pendulum_Pivot`;
  pendPivot.position.set(0, bayY + 0.024, D * 0.5 + 0.003);
  addPart(pendPivot, createChamferedBoxGeometry(0.003, 0.036, 0.002, 0.0004, 1), mats.brassLock, `${name}_PendulumRod`, [0, -0.018, 0]);
  const bob = createLathedBeveledCylinder(0.013, 0.004, 0.001, 18);
  bob.rotateX(Math.PI * 0.5);
  addPart(pendPivot, bob, mats.goldJewelry, `${name}_PendulumBob`, [0, -0.034, 0]);
  g.add(pendPivot);

  addPart(g, createBeveledGlassPanelGeometry(bayW - 0.014, bayH - 0.014, 0.003, 0.001), mats.temperedGlass, `${name}_BayGlass`, [0, bayY, D * 0.5 + 0.007], [0, 0, 0], false, false);

  return g;
}

function buildPokerChipBriefcaseProp(mats: DetroitMaterials, name = 'Lootable_Poker_Chip_Briefcase'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const W = 0.31;
  const H = 0.044;
  const D = 0.195;

  // Leatherette & brass-cornered attache case bottom seated at y=0
  addPart(g, createChamferedBoxGeometry(W, H, D, 0.005, 2), mats.dslrLeatherette, `${name}_LowerShell`, [0, H * 0.5, 0]);
  addPart(g, createChamferedBoxGeometry(W - 0.016, 0.010, D - 0.016, 0.002, 1), mats.velvetEmerald, `${name}_GreenFeltLiner`, [0, H - 0.004, 0]);
  for (const sx of [-1, 1]) {
    addPart(g, createChamferedBoxGeometry(0.024, 0.016, 0.008, 0.002, 1), mats.brassLock, `${name}_FrontLatch_${sx > 0 ? 'R' : 'L'}`, [sx * 0.088, H * 0.65, D * 0.5 + 0.003]);
  }
  const frontHandle = createTubularHandleGeometry(0.092, 0.022, 0.0055);
  addPart(g, frontHandle, mats.polymerBlack, `${name}_CarryHandle`, [0, H * 0.5, D * 0.5 + 0.002]);

  // 4 slotted stacks of tournament poker chips (Crimson, Cobalt, Charcoal, Ivory)
  const chipCols = [mats.toolCrimsonRed, mats.chaseCobaltBlue, mats.polymerBlack, mats.consoleWhiteShell];
  for (let c = 0; c < 4; c++) {
    const cx = -0.108 + c * 0.048;
    addPart(g, createChamferedBoxGeometry(0.038, 0.008, 0.135, 0.002, 1), mats.velvetCharcoal, `${name}_ChipTraySlot_${c + 1}`, [cx, H + 0.002, -0.010]);
    for (let r = 0; r < 6; r++) {
      const chip = createLathedBeveledCylinder(0.0155, 0.005, 0.001, 16);
      chip.rotateX(Math.PI * 0.5);
      addPart(g, chip, chipCols[c], `${name}_PokerChip_${c + 1}_${r + 1}`, [cx, H + 0.016, -0.056 + r * 0.020]);
    }
  }

  // Twin boxed casino card decks + white bone dealer puck on right bay
  addPart(g, createChamferedBoxGeometry(0.058, 0.018, 0.082, 0.002, 1), mats.toolCrimsonRed, `${name}_CardDeck_Red`, [0.098, H + 0.009, -0.024]);
  addPart(g, createChamferedBoxGeometry(0.058, 0.018, 0.082, 0.002, 1), mats.chaseCobaltBlue, `${name}_CardDeck_Blue`, [0.098, H + 0.027, -0.022], [0, 0.08, 0]);
  addPart(g, createLathedBeveledCylinder(0.021, 0.008, 0.0015, 20), mats.consoleWhiteShell, `${name}_DealerButton`, [0.098, H, 0.054]);

  // Open propped lid hinged at rear edge (height <= 0.225m so comfortably under 0.36m shelf clearance)
  const lid = new THREE.Group();
  lid.name = `${name}_Lid_Hinge`;
  lid.position.set(0, H, -D * 0.5 + 0.006);
  lid.rotation.x = -1.06;
  addPart(lid, createChamferedBoxGeometry(W, 0.020, D, 0.004, 2), mats.dslrLeatherette, `${name}_LidShell`, [0, 0.010, D * 0.5 - 0.006]);
  addPart(lid, createChamferedBoxGeometry(W - 0.026, 0.006, D - 0.026, 0.002, 1), mats.velvetCharcoal, `${name}_LidFoam`, [0, -0.001, D * 0.5 - 0.006]);
  g.add(lid);

  return g;
}

function buildCombinationStrongboxProp(mats: DetroitMaterials, name = 'Lootable_Combination_Strongbox'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const W = 0.245;
  const H = 0.145;
  const D = 0.195;

  // Rubber feet seated flush at y=0
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(g, createLathedBeveledCylinder(0.012, 0.008, 0.0015, 12), mats.rubberGasket, `${name}_Foot_${sx}_${sz}`, [sx * (W * 0.40), 0, sz * (D * 0.38)]);
    }
  }

  // Heavy antique-bronze / forged gunmetal steel safe cabinet & recessed front security door plate
  addPart(g, createChamferedBoxGeometry(W, H, D, 0.007, 2), mats.wsAntiqueBronze, `${name}_SafeBody`, [0, 0.008 + H * 0.5, 0]);
  addPart(g, createChamferedBoxGeometry(W - 0.028, H - 0.026, 0.012, 0.003, 2), mats.gunRackCharcoalSteel, `${name}_DoorPlate`, [0, 0.008 + H * 0.5, D * 0.5 + 0.002]);

  // Knurled brass combination dial + keyhole escutcheon + chrome T-bar latch lever + plate
  const dial = createLathedBeveledCylinder(0.024, 0.014, 0.002, 22);
  dial.rotateX(Math.PI * 0.5);
  addPart(g, dial, mats.brassLock, `${name}_ComboDial`, [-0.042, 0.008 + H * 0.52, D * 0.5 + 0.010]);
  addPart(g, createLathedBeveledCylinder(0.011, 0.006, 0.001, 14), mats.polymerBlack, `${name}_DialHub`, [-0.042, 0.008 + H * 0.52, D * 0.5 + 0.016], [Math.PI * 0.5, 0, 0]);

  addPart(g, createChamferedBoxGeometry(0.022, 0.018, 0.014, 0.003, 1), mats.chromeHardware, `${name}_LeverBoss`, [0.048, 0.008 + H * 0.52, D * 0.5 + 0.010]);
  addPart(g, createChamferedBoxGeometry(0.048, 0.009, 0.009, 0.002, 1), mats.chromeHardware, `${name}_LatchBar`, [0.062, 0.008 + H * 0.52, D * 0.5 + 0.018]);
  addPart(g, createBeveledDecalCardGeometry(0.072, 0.022, 0.003, 0.001), mats.goldAwardPlaqueMat, `${name}_SerialBadge`, [0.044, 0.008 + H * 0.24, D * 0.5 + 0.009]);

  // Top chrome heavy carry handle folded flush in stamped top recess
  const bail = createTubularHandleGeometry(0.118, 0.024, 0.007);
  bail.rotateX(-Math.PI * 0.5);
  addPart(g, bail, mats.chromeHardware, `${name}_TopBailHandle`, [0, 0.008 + H + 0.001, 0]);
  for (const sx of [-1, 1]) {
    addPart(g, createChamferedBoxGeometry(0.018, 0.009, 0.022, 0.002, 1), mats.brassLock, `${name}_BailLug_${sx > 0 ? 'R' : 'L'}`, [sx * 0.059, 0.008 + H + 0.004, 0]);
  }

  return g;
}

// ======================= FULL SHELF ASSETS =======================

function buildToolsPowerPawnShelfAsset(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const { root, shelfYs } = buildBaseShelfFrame(
    mats,
    'Kit5_62_Tools_PawnShelf',
    'Tools_Header_Valance',
    mats.pawnToolsHeaderMat,
    mats.pawnToolsPlacardMat,
  );

  if (options.showReferenceContext) {
    // Top Shelf: Cordless Hammer Drill + Angle Grinder + Circular Saw
    const topGrp = new THREE.Group();
    topGrp.name = 'Lootable_Top_Power_Tools';
    const drill = buildCordlessDrillProp(mats, 'Lootable_Cordless_Drill');
    drill.position.set(-0.38, shelfYs[2] + 0.004, 0.02);
    drill.rotation.y = 0.38;
    topGrp.add(drill);

    const grinder = buildAngleGrinderProp(mats, 'Lootable_Angle_Grinder');
    grinder.position.set(0.0, shelfYs[2] + 0.004, 0.02);
    topGrp.add(grinder);

    const saw = buildCircularSawProp(mats, 'Lootable_Circular_Saw');
    saw.position.set(0.35, shelfYs[2] + 0.004, 0.01);
    saw.rotation.y = -0.68;
    topGrp.add(saw);
    root.add(topGrp);

    // Middle Shelf: Crimson Steel Mechanic Toolbox + Molded Hard Tool Case + 2000A Jump Starter
    const midGrp = new THREE.Group();
    midGrp.name = 'Lootable_Mid_Toolboxes_JumpPack';
    const chest = buildMechanicToolboxProp(mats, 'Lootable_Mechanic_Toolbox');
    chest.position.set(-0.34, shelfYs[1] + 0.004, 0);
    chest.rotation.y = 0.14;
    midGrp.add(chest);

    const hardCase = new THREE.Group();
    hardCase.name = 'Lootable_Contractor_ToolCase';
    hardCase.position.set(0.06, shelfYs[1] + 0.004, 0.02);
    hardCase.rotation.y = -0.08;
    addPart(hardCase, createChamferedBoxGeometry(0.26, 0.082, 0.21, 0.007, 2), mats.polymerBlack, 'Case_LowerShell', [0, 0.041, 0]);
    addPart(hardCase, createChamferedBoxGeometry(0.255, 0.028, 0.205, 0.006, 2), mats.toolSafetyYellow, 'Case_UpperLid', [0, 0.088, 0]);
    for (const sx of [-1, 1]) {
      addPart(hardCase, createChamferedBoxGeometry(0.028, 0.028, 0.010, 0.002, 1), mats.toolCrimsonRed, `Case_Latch_${sx > 0 ? 'R' : 'L'}`, [sx * 0.075, 0.068, 0.105]);
    }
    midGrp.add(hardCase);

    const jumper = buildJumpStarterProp(mats, 'Lootable_Jump_Starter');
    jumper.position.set(0.40, shelfYs[1] + 0.004, 0.01);
    jumper.rotation.y = -0.26;
    midGrp.add(jumper);
    root.add(midGrp);

    // Bottom Shelf: Open Chrome Socket Set Case + 1/2" High-Torque Impact Wrench + Heavy Bolt Cutters
    const botGrp = new THREE.Group();
    botGrp.name = 'Lootable_Bot_Impact_Cutters';
    const impactKit = buildImpactSocketSetProp(mats, 'Lootable_Impact_Socket_Kit');
    impactKit.position.set(-0.22, shelfYs[0] + 0.004, 0.01);
    impactKit.rotation.y = 0.08;
    botGrp.add(impactKit);

    const cutters = buildBoltCuttersProp(mats, 'Lootable_Bolt_Cutters');
    cutters.position.set(0.37, shelfYs[0] + 0.004, 0.02);
    cutters.rotation.y = -0.45;
    botGrp.add(cutters);
    root.add(botGrp);

    explodableParts.push(
      { object: topGrp, restPos: topGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0.08, 0.10) },
      { object: midGrp, restPos: midGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0.04, 0.12) },
      { object: botGrp, restPos: botGrp.position.clone(), explodeOffset: new THREE.Vector3(0, -0.04, 0.12) },
    );
  }

  return root;
}

function buildMusicStreetPawnShelfAsset(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const { root, shelfYs } = buildBaseShelfFrame(
    mats,
    'Kit5_63_MusicStreet_PawnShelf',
    'MusicStreet_Header_Valance',
    mats.pawnMusicHeaderMat,
    mats.pawnMusicPlacardMat,
  );

  if (options.showReferenceContext) {
    // Top Shelf: Guitar Combo Amp + Gold Cuban Link Bust + Collector High-Top Sneakers
    const topGrp = new THREE.Group();
    topGrp.name = 'Lootable_Top_Amp_Chains_Kicks';
    const amp = buildGuitarAmpProp(mats, 'Lootable_Guitar_Amp');
    amp.position.set(-0.38, shelfYs[2] + 0.004, 0);
    amp.rotation.y = 0.22;
    topGrp.add(amp);

    const chainBust = buildCubanChainBustProp(mats, 'Lootable_Cuban_Chain_Bust');
    chainBust.position.set(0.02, shelfYs[2] + 0.004, 0.02);
    topGrp.add(chainBust);

    const sneakers = buildHightopSneakersPairProp(mats, 'Lootable_Hightop_Sneakers');
    sneakers.position.set(0.37, shelfYs[2] + 0.004, 0.01);
    sneakers.rotation.y = -0.10;
    topGrp.add(sneakers);
    root.add(topGrp);

    // Middle Shelf: Candy-Apple Electric Guitar on Display Stand + Direct-Drive DJ Turntable
    const midGrp = new THREE.Group();
    midGrp.name = 'Lootable_Mid_Guitar_Turntable';
    const guitar = buildElectricGuitarProp(mats, 'Lootable_Electric_Guitar');
    guitar.position.set(-0.22, shelfYs[1] + 0.004, 0.01);
    midGrp.add(guitar);

    const dj = buildDjTurntableProp(mats, 'Lootable_DJ_Turntable');
    dj.position.set(0.36, shelfYs[1] + 0.004, 0.02);
    dj.rotation.y = -0.18;
    midGrp.add(dj);
    root.add(midGrp);

    // Bottom Shelf: Detroit 16-Pad MPC Beat-Maker Sampler + Brass Alto Trumpet
    const botGrp = new THREE.Group();
    botGrp.name = 'Lootable_Bot_MPC_Trumpet';
    const mpc = buildMpcBeatSamplerProp(mats, 'Lootable_MPC_Beat_Sampler');
    mpc.position.set(-0.27, shelfYs[0] + 0.004, 0.02);
    mpc.rotation.y = 0.16;
    botGrp.add(mpc);

    const trumpet = buildBrassTrumpetProp(mats, 'Lootable_Brass_Trumpet');
    trumpet.position.set(0.30, shelfYs[0] + 0.004, 0.01);
    trumpet.rotation.y = -0.22;
    botGrp.add(trumpet);
    root.add(botGrp);

    explodableParts.push(
      { object: topGrp, restPos: topGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0.08, 0.10) },
      { object: midGrp, restPos: midGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0.04, 0.12) },
      { object: botGrp, restPos: botGrp.position.clone(), explodeOffset: new THREE.Vector3(0, -0.04, 0.12) },
    );
  }

  return root;
}

function buildBrownCollectiblesPawnShelfAsset(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const { root, shelfYs } = buildBaseShelfFrame(
    mats,
    'Kit5_144_Brown_Walnut_PawnShelf',
    'Collectibles_Header_Valance',
    mats.pawnBrownHeaderMat,
    mats.pawnBrownPlacardMat,
    true,
  );

  if (options.showReferenceContext) {
    // Top Shelf (clear height <= 0.27m): Tripod Spotting Scope + Field Binoculars + Gold Bullion & Cash Tray
    const topGrp = new THREE.Group();
    topGrp.name = 'Lootable_Top_Optics_Bullion';
    const scope = buildSpottingScopeProp(mats, 'Lootable_Spotting_Scope');
    scope.position.set(-0.39, shelfYs[2] + 0.004, 0.01);
    scope.rotation.y = 0.28;
    topGrp.add(scope);

    const binos = buildFieldBinocularsProp(mats, 'Lootable_Field_Binoculars');
    binos.position.set(-0.02, shelfYs[2] + 0.004, 0.02);
    binos.rotation.y = -0.14;
    topGrp.add(binos);

    const bullionTray = buildBullionCashTrayProp(mats, 'Lootable_Bullion_Cash_Tray');
    bullionTray.position.set(0.37, shelfYs[2] + 0.004, 0.01);
    bullionTray.rotation.y = -0.12;
    topGrp.add(bullionTray);
    root.add(topGrp);

    // Middle Shelf (clear height <= 0.30m): Gold Record Award + 3-Watch Collector Chest + Championship Trophy
    const midGrp = new THREE.Group();
    midGrp.name = 'Lootable_Mid_Awards_Watches';
    const recordAward = buildGoldRecordAwardProp(mats, 'Lootable_Gold_Record_Award');
    recordAward.position.set(-0.39, shelfYs[1] + 0.004, 0.01);
    recordAward.rotation.y = 0.20;
    midGrp.add(recordAward);

    const watchChest = buildWatchCollectorChestProp(mats, 'Lootable_Watch_Collector_Chest');
    watchChest.position.set(0.02, shelfYs[1] + 0.004, 0.01);
    midGrp.add(watchChest);

    const trophy = buildChampionshipTrophyProp(mats, 'Lootable_Championship_Trophy');
    trophy.position.set(0.41, shelfYs[1] + 0.004, 0.01);
    trophy.rotation.y = -0.22;
    midGrp.add(trophy);
    root.add(midGrp);

    // Bottom Shelf (clear height <= 0.36m): Walnut Mantle Clock + Open Poker Chip Briefcase + Combination Strongbox
    const botGrp = new THREE.Group();
    botGrp.name = 'Lootable_Bot_Clock_Chips_Vault';
    const clock = buildMantleClockProp(mats, 'Lootable_Mantle_Clock');
    clock.position.set(-0.39, shelfYs[0] + 0.004, 0.01);
    clock.rotation.y = 0.18;
    botGrp.add(clock);

    const pokerCase = buildPokerChipBriefcaseProp(mats, 'Lootable_Poker_Chip_Briefcase');
    pokerCase.position.set(0.02, shelfYs[0] + 0.004, 0.02);
    botGrp.add(pokerCase);

    const strongbox = buildCombinationStrongboxProp(mats, 'Lootable_Combination_Strongbox');
    strongbox.position.set(0.41, shelfYs[0] + 0.004, 0.01);
    strongbox.rotation.y = -0.24;
    botGrp.add(strongbox);
    root.add(botGrp);

    explodableParts.push(
      { object: topGrp, restPos: topGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0.08, 0.10) },
      { object: midGrp, restPos: midGrp.position.clone(), explodeOffset: new THREE.Vector3(0, 0.04, 0.12) },
      { object: botGrp, restPos: botGrp.position.clone(), explodeOffset: new THREE.Vector3(0, -0.04, 0.12) },
    );
  }

  return root;
}

export function buildKit5PawnShelvesAsset(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  if (assetId === 'kit5_62_tools_pawn_shelf') {
    return buildToolsPowerPawnShelfAsset(mats, options, explodableParts);
  }
  if (assetId === 'kit5_144_brown_pawn_shelf') {
    return buildBrownCollectiblesPawnShelfAsset(mats, options, explodableParts);
  }
  return buildMusicStreetPawnShelfAsset(mats, options, explodableParts);
}
