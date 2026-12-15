import * as THREE from 'three';
import {
  addPart,
  buildCamLockAssembly,
  buildCartridgeProp,
  buildCompactPistolProp,
  buildGoldRingProp,
  buildHexBolt,
  buildPadlockAssembly,
  buildShotgunShellProp,
  buildWristwatchProp,
  BuiltDetroitAsset,
  ExplodablePartSpec,
  HingedPartSpec,
} from '../assetBuildHelpers';
import { finalizeBuiltDetroitAsset } from '../detroitAnimations';
import { DetroitAssetId, DetroitStudioOptions } from '../detroitTypes';
import {
  createAngledWedgeHousingGeometry,
  createArChargingHandleGeometry,
  createArFlipSightGeometry,
  createArGasBlockGeometry,
  createArGripGeometry,
  createArHandguardOctagonGeometry,
  createArLowerReceiverGeometry,
  createArTriggerGuardGeometry,
  createArUpperCrownGeometry,
  createBeveledDecalCardGeometry,
  createCarbineStockGeometry,
  createChamferedBoxGeometry,
  createCurvedButtPadGeometry,
  createCurvedMagazineGeometry,
  createCurvedPillowGeometry,
  createExtrudedLBracketGeometry,
  createFirearmCurvedTriggerGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createPicatinnyRailBarGeometry,
  createRevolverTriggerGuardGeometry,
  createScopeRingClampGeometry,
  createSculptedPistolCradleGeometry,
  createShotgunBarrelClampGeometry,
  createShotgunPumpForendGeometry,
  createShotgunReceiverGeometry,
  createShotgunStockGeometry,
  createSlottedFlashHiderGeometry,
  createTrapezoidHoodGeometry,
  createTubularHandleGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import {
  buildArmorDisplayMannequin,
  buildPistolWallRack,
  buildRifleShotgunWallRack,
  buildSniperWallRack,
} from './buildKit5Extras';
import { buildKit5ElectronicsAsset } from './buildKit5PawnElectronics';
import { buildKit5PawnShelvesAsset } from './buildKit5PawnShelves';

export function buildPreviewLongGun(
  mats: DetroitMaterials,
  isShotgun: boolean,
  name: string,
  twoToneFde = false,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  if (!isShotgun) {
    const furnitureMat = twoToneFde ? mats.fdePolymer : mats.polymerBlack;
    // 1. Tactical Carbine Rifle (AR-15 / M4 style): Sculpted collapsible stock, 6-pos buffer tube,
    // forged upper & lower receivers, curved 30rd PMAG w/ brass window, octagonal M-LOK handguard,
    // gas tube + gas block, ruby-coated reflex optic, flip-up BUIS, & slotted A2 birdcage flash hider.
    addPart(g, createCurvedButtPadGeometry(0.034, 0.106, 0.015), mats.rubberGasket, `${name}_ButtPad`, [0, 0.002, 0.042]);
    addPart(g, createCarbineStockGeometry(0.034), furnitureMat, `${name}_CarbineStock`, [0, 0, 0]);
    addPart(g, createChamferedBoxGeometry(0.018, 0.038, 0.016, 0.002, 1), mats.darkAnodizedMetal, `${name}_StockLatch`, [0, 0.088, 0.044], [0.22, 0, 0]);

    // 6-Position Buffer Tube + Slotted Castle Nut + Endplate
    addPart(g, createLathedBeveledCylinder(0.014, 0.165, 0.002, 18), mats.parkerizedSteel, `${name}_BufferTube`, [0, 0.068, 0.002]);
    addPart(g, createLathedBeveledCylinder(0.0175, 0.012, 0.002, 16), mats.knurledSteelDark, `${name}_CastleNut`, [0, 0.214, 0.002]);
    addPart(g, createChamferedBoxGeometry(0.034, 0.005, 0.034, 0.001, 1), mats.darkAnodizedMetal, `${name}_Endplate`, [0, 0.222, 0.006]);

    // Forged Lower Receiver + Contoured Trigger Guard + Crescent Curved Match Trigger + Safety + Bolt Catch + Pins
    addPart(g, createArLowerReceiverGeometry(0.032), mats.gunNitrideBlack, `${name}_LowerReceiver`, [0, 0, 0]);
    addPart(g, createArTriggerGuardGeometry(0.011), mats.darkAnodizedMetal, `${name}_TriggerGuard`, [0, 0, 0]);
    addPart(g, createFirearmCurvedTriggerGeometry(0.018, 0.0044), mats.chromeHardware, `${name}_MatchTrigger`, [0, 0.305, 0.034], [-Math.PI * 0.5, 0, 0]);
    for (const py of [0.238, 0.404]) {
      const pinGeo = createLathedBeveledCylinder(0.0024, 0.0335, 0.0005, 10);
      pinGeo.rotateZ(Math.PI * 0.5);
      addPart(g, pinGeo, mats.parkerizedSteel, `${name}_ReceiverPin_${py}`, [0.0168, py, 0.018]);
    }
    addPart(g, createChamferedBoxGeometry(0.004, 0.018, 0.007, 0.001, 1), mats.darkAnodizedMetal, `${name}_BoltCatch`, [-0.0175, 0.348, 0.014]);
    addPart(g, createChamferedBoxGeometry(0.036, 0.005, 0.016, 0.001, 1), mats.darkAnodizedMetal, `${name}_SafetySelector`, [0, 0.254, 0.022], [0.65, 0, 0]);
    addPart(g, createChamferedBoxGeometry(0.004, 0.014, 0.010, 0.001, 1), mats.darkAnodizedMetal, `${name}_MagRelease`, [0.0175, 0.365, 0.032]);

    // Ergonomic Swept Contoured Pistol Grip w/ elliptical palm swell & stippled side texture
    addPart(g, createArGripGeometry(0.027), furnitureMat, `${name}_Grip`, [0, 0, 0]);

    // Curved 30-Round Polymer PMAG with Floorplate & Recessed Brass Witness Sliver
    addPart(g, createCurvedMagazineGeometry(0.0215), furnitureMat, `${name}_Mag30Rd`, [0, 0, 0]);
    addPart(g, createChamferedBoxGeometry(0.023, 0.060, 0.007, 0.002, 1), mats.darkAnodizedMetal, `${name}_MagFloorplate`, [0, 0.422, 0.194], [-0.22, 0, 0]);
    for (const sx of [-1, 1]) {
      addPart(g, createChamferedBoxGeometry(0.0016, 0.0085, 0.044, 0.0004, 1), mats.darkAnodizedMetal, `${name}_MagWindowFrame_${sx > 0 ? 'R' : 'L'}`, [sx * 0.0102, 0.414, 0.145], [-0.24, 0, 0]);
      addPart(g, createChamferedBoxGeometry(0.0014, 0.0048, 0.036, 0.0003, 1), mats.brassCartridge, `${name}_MagWindow_${sx > 0 ? 'R' : 'L'}`, [sx * 0.0106, 0.414, 0.145], [-0.24, 0, 0]);
    }

    // Arched Forged Upper Receiver + Carved Ejection Port + Recessed Chrome Bolt Carrier + Dust Cover + Deflector + Forward Assist + Charging Handle
    addPart(g, createArUpperCrownGeometry(0.198, 0.034, 0.036), mats.gunNitrideBlack, `${name}_UpperReceiver`, [0, 0.222, 0]);
    addPart(g, createChamferedBoxGeometry(0.007, 0.056, 0.015, 0.0015, 1), mats.chromeHardware, `${name}_BoltCarrier`, [0.0118, 0.348, -0.005]);
    addPart(g, createChamferedBoxGeometry(0.0025, 0.060, 0.015, 0.0005, 1), mats.darkAnodizedMetal, `${name}_DustCover`, [0.0185, 0.348, 0.005], [0, 0, 0.36]);
    addPart(g, createChamferedBoxGeometry(0.013, 0.017, 0.015, 0.002, 1), mats.gunNitrideBlack, `${name}_BrassDeflector`, [0.0175, 0.295, -0.007]);
    const faGeo = createLathedBeveledCylinder(0.0058, 0.026, 0.001, 12);
    faGeo.rotateZ(-0.42);
    addPart(g, faGeo, mats.parkerizedSteel, `${name}_ForwardAssist`, [0.015, 0.258, -0.003]);
    addPart(g, createArChargingHandleGeometry(0.044, 0.023), mats.darkAnodizedMetal, `${name}_ChargingHandle`, [0, 0.214, -0.016]);

    // Continuous CNC 1913 Picatinny Top Rail + Peep Flip-Up BUIS + Low-1/3 Cowitness Ruby Red-Dot Optic
    addPart(g, createPicatinnyRailBarGeometry(0.415, 0.021, 0.0085, 0.0115), mats.darkAnodizedMetal, `${name}_TopPicatinnyRail`, [0, 0.226, -0.0285]);
    addPart(g, createArFlipSightGeometry(0.022, 0.021, 0.018, true), mats.darkAnodizedMetal, `${name}_RearBUIS`, [0, 0.236, -0.0305]);
    addPart(g, createArFlipSightGeometry(0.020, 0.020, 0.016, false), mats.darkAnodizedMetal, `${name}_FrontBUIS`, [0, 0.618, -0.0305]);

    const optic = new THREE.Group();
    optic.name = `${name}_RedDotOptic`;
    optic.position.set(0, 0.355, -0.056);
    addPart(optic, createScopeRingClampGeometry(0.0155, 0.024, 0.023), mats.darkAnodizedMetal, `${name}_OpticMount`, [0, 0, 0]);
    addPart(optic, createChamferedBoxGeometry(0.024, 0.028, 0.006, 0.0015, 1), mats.darkAnodizedMetal, `${name}_OpticRailClamp`, [0, 0, 0.022]);
    addPart(optic, createLathedBeveledCylinder(0.0042, 0.008, 0.0008, 10), mats.parkerizedSteel, `${name}_OpticClampNut`, [0.013, 0, 0.022], [0, 0, -Math.PI * 0.5]);
    const tubeGeo = createHollowLathedCylinder(0.0155, 0.0124, 0.058, 0.001, 22);
    addPart(optic, tubeGeo, mats.gunNitrideBlack, `${name}_OpticTube`, [0, -0.029, 0]);
    // Recessed transparent coated ruby reflex lenses, tiny 2 MOA LED reticle, & target turrets
    const lensGeo = createLathedBeveledCylinder(0.0120, 0.0014, 0.0004, 18);
    addPart(optic, lensGeo, mats.opticRubyLens, `${name}_OpticFrontLens`, [0, 0.020, 0], [0, 0, 0], false, false);
    addPart(optic, lensGeo, mats.opticRubyLens, `${name}_OpticRearLens`, [0, -0.021, 0], [0, 0, 0], false, false);
    addPart(optic, createLathedBeveledCylinder(0.0011, 0.0014, 0.0002, 8), mats.ledRedActive, `${name}_OpticRedDot`, [0, 0, 0], [0, 0, 0], false, false);
    addPart(optic, createLathedBeveledCylinder(0.0044, 0.0055, 0.0008, 12), mats.knurledSteelDark, `${name}_ElevTurret`, [0, 0, -0.0175], [Math.PI * 0.5, 0, 0]);
    addPart(optic, createLathedBeveledCylinder(0.0042, 0.005, 0.0008, 12), mats.knurledSteelDark, `${name}_WindTurret`, [0.0175, 0, 0], [0, 0, -Math.PI * 0.5]);
    g.add(optic);

    // Barrel Nut Collar + Hollow Octagonal M-LOK Handguard + Angled Handstop + Gas Tube + Gas Block + Barrel + A2 Birdcage Flash Hider
    addPart(g, createLathedBeveledCylinder(0.0215, 0.016, 0.0012, 18), mats.darkAnodizedMetal, `${name}_BarrelNut`, [0, 0.415, -0.002]);
    addPart(g, createArHandguardOctagonGeometry(0.224, 0.0235, 0.017), twoToneFde ? mats.fdePolymer : mats.parkerizedSteel, `${name}_MLokHandguard`, [0, 0.420, -0.002]);
    addPart(g, createSculptedPistolCradleGeometry(0.014, 0.018, 0.022), mats.polymerBlack, `${name}_Handstop`, [0, 0.585, 0.021], [Math.PI * 0.5, 0, 0]);

    // Stainless Gas Tube + Contoured Low-Profile Gas Block + Heavy Barrel + Slotted A2 Birdcage Flash Hider
    addPart(g, createLathedBeveledCylinder(0.0022, 0.24, 0.0003, 10), mats.scuffedStainless, `${name}_GasTube`, [0, 0.415, -0.014]);
    addPart(g, createArGasBlockGeometry(0.0185, 0.025, 0.032), mats.darkAnodizedMetal, `${name}_GasBlock`, [0, 0.642, -0.005]);
    addPart(g, createHollowLathedCylinder(0.0094, 0.0038, 0.385, 0.0008, 18), mats.gunNitrideBlack, `${name}_Barrel`, [0, 0.420, -0.002]);
    addPart(g, createLathedBeveledCylinder(0.0108, 0.005, 0.001, 14), mats.darkAnodizedMetal, `${name}_CrushWasher`, [0, 0.802, -0.002]);
    addPart(g, createSlottedFlashHiderGeometry(0.0112, 0.0050, 0.046, 5), mats.gunNitrideBlack, `${name}_FlashHider`, [0, 0.806, -0.002]);
    addPart(g, createLathedBeveledCylinder(0.0048, 0.015, 0.0002, 12), mats.rubberGasket, `${name}_BarrelBore`, [0, 0.838, -0.002]);
  } else {
    // 2. Classic Pump-Action 12GA Wingmaster Shotgun: Sculpted walnut Monte Carlo stock, vented recoil pad,
    // blued steel rounded receiver w/ recessed ejection port + jeweled chrome bolt & shell lifter, exposed trigger guard,
    // sleek 13-rib corncob walnut pump + chrome action bars, vent-rib barrel + brass bead + mag tube & figure-8 clamp.
    addPart(g, createCurvedButtPadGeometry(0.034, 0.102, 0.015), mats.rubberGasket, `${name}_RecoilPad`, [0, 0.003, 0.038]);
    addPart(g, createChamferedBoxGeometry(0.0345, 0.003, 0.094, 0.001, 1), mats.whiteHdpe, `${name}_RecoilSpacer`, [0, 0.019, 0.038]);
    addPart(g, createShotgunStockGeometry(0.034), mats.walnutWood, `${name}_WalnutStock`, [0, 0, 0]);
    addPart(g, createLathedBeveledCylinder(0.0035, 0.008, 0.0006, 10), mats.darkAnodizedMetal, `${name}_RearSlingStud`, [0, 0.045, 0.088], [Math.PI * 0.5, 0, 0]);

    // Rich Blued Steel Receiver + Recessed Jeweled Chrome Bolt + Bottom Shell Lifter + Clear Open Trigger Guard + Safety
    addPart(g, createShotgunReceiverGeometry(0.202, 0.035, 0.050), mats.gunNitrideBlack, `${name}_Receiver`, [0, 0.240, 0.008]);
    addPart(g, createChamferedBoxGeometry(0.007, 0.054, 0.018, 0.0018, 1), mats.chromeHardware, `${name}_ChromeBolt`, [0.0125, 0.354, 0.002]);
    addPart(g, createChamferedBoxGeometry(0.020, 0.052, 0.004, 0.001, 1), mats.chromeHardware, `${name}_ShellLifter`, [0, 0.344, 0.0305]);
    addPart(g, createRevolverTriggerGuardGeometry(0.011), mats.darkAnodizedMetal, `${name}_TriggerGuard`, [0, 0.270, -0.012], [Math.PI * 0.5, 0, 0]);
    addPart(g, createFirearmCurvedTriggerGeometry(0.016, 0.0042), mats.chromeHardware, `${name}_TriggerBlade`, [0, 0.270, 0.043], [-Math.PI * 0.5, 0, 0]);
    addPart(g, createLathedBeveledCylinder(0.0032, 0.016, 0.0005, 10), mats.pushButtonRed, `${name}_CrossboltSafety`, [0.0075, 0.248, 0.035], [0, 0, Math.PI * 0.5]);
    for (const py of [0.262, 0.302]) {
      const pinGeo = createLathedBeveledCylinder(0.0022, 0.0358, 0.0005, 10);
      pinGeo.rotateZ(Math.PI * 0.5);
      addPart(g, pinGeo, mats.scuffedStainless, `${name}_ReceiverPin_${py}`, [0.0179, py, 0.020]);
    }

    // Sleek 13-Rib Lathed Corncob Walnut Pump Forend + Steel Collars + Dual Parallel Action Bars
    addPart(g, createShotgunPumpForendGeometry(0.165, 0.0205), mats.walnutWood, `${name}_PumpForend`, [0, 0.492, 0.030]);
    addPart(g, createLathedBeveledCylinder(0.0195, 0.008, 0.0015, 20), mats.darkAnodizedMetal, `${name}_ForendRearCollar`, [0, 0.490, 0.030]);
    addPart(g, createLathedBeveledCylinder(0.0195, 0.008, 0.0015, 20), mats.darkAnodizedMetal, `${name}_ForendFrontCollar`, [0, 0.656, 0.030]);
    for (const sx of [-1, 1]) {
      addPart(g, createChamferedBoxGeometry(0.0035, 0.125, 0.007, 0.0008, 1), mats.chromeHardware, `${name}_ActionBar_${sx > 0 ? 'R' : 'L'}`, [sx * 0.0135, 0.445, 0.024]);
    }

    // Stepped 12GA Barrel + Raised Multi-Post Ventilated Sighting Rib + Ivory & Brass Beads + Mag Tube & Figure-8 Clamp
    addPart(g, createHollowLathedCylinder(0.0142, 0.0094, 0.092, 0.0012, 20), mats.gunNitrideBlack, `${name}_BarrelChamber`, [0, 0.435, 0.004]);
    addPart(g, createHollowLathedCylinder(0.0114, 0.0092, 0.455, 0.0012, 20), mats.gunNitrideBlack, `${name}_Barrel`, [0, 0.435, 0.004]);
    addPart(g, createLathedBeveledCylinder(0.0090, 0.04, 0.0002, 14), mats.rubberGasket, `${name}_BarrelBore`, [0, 0.851, 0.004]);

    // True Raised Ventilated Sighting Rib with 11 open stanchion posts
    addPart(g, createChamferedBoxGeometry(0.0082, 0.435, 0.0032, 0.0006, 1), mats.gunNitrideBlack, `${name}_VentRibTop`, [0, 0.665, -0.0125]);
    for (let p = 0; p < 11; p++) {
      addPart(g, createChamferedBoxGeometry(0.0062, 0.011, 0.0075, 0.0008, 1), mats.gunNitrideBlack, `${name}_VentPost_${p}`, [0, 0.458 + p * 0.041, -0.0075]);
    }
    addPart(g, createLathedBeveledCylinder(0.0016, 0.003, 0.0004, 8), mats.whiteHdpe, `${name}_IvoryMidBead`, [0, 0.665, -0.0145], [-Math.PI * 0.5, 0, 0]);
    addPart(g, createLathedBeveledCylinder(0.0024, 0.0045, 0.0006, 10), mats.brassLock, `${name}_BrassBead`, [0, 0.878, -0.0145], [-Math.PI * 0.5, 0, 0]);

    // Magazine Tube + Contoured Figure-8 Barrel Clamp + Smooth Blued Endcap & Swivel Stud
    addPart(g, createLathedBeveledCylinder(0.0112, 0.355, 0.0015, 18), mats.gunNitrideBlack, `${name}_MagTube`, [0, 0.435, 0.030]);
    addPart(g, createShotgunBarrelClampGeometry(0.026, 0.0116, 0.0114, 0.022), mats.darkAnodizedMetal, `${name}_BarrelClamp`, [0, 0.745, 0.017]);
    addPart(g, createLathedBeveledCylinder(0.0128, 0.018, 0.0015, 18), mats.darkAnodizedMetal, `${name}_MagTubeCap`, [0, 0.785, 0.030]);
    addPart(g, createLathedBeveledCylinder(0.003, 0.009, 0.0005, 10), mats.darkAnodizedMetal, `${name}_FrontSlingStud`, [0, 0.804, 0.030]);
  }
  return g;
}

function buildLongGunWallRack(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit5_21_LongGun_WallRack';

  const W = 1.18;
  const H = 0.96;
  const slots = [-0.42, -0.14, 0.14, 0.42];

  // 1. Framed Heavy-Duty Steel Slatwall Backplate + Mounting Flanges & Lag Bolts
  const backplate = new THREE.Group();
  backplate.name = 'Slatwall_Backplate';
  addPart(backplate, createChamferedBoxGeometry(W, H, 0.026, 0.006, 2), mats.industrialSteelGray, 'Rack_BackPanel', [0, H * 0.5, 0.013]);
  addPart(backplate, createHollowBeveledFrameGeometry(W + 0.016, H + 0.016, 0.034, 0.026, 0.004, 0.006), mats.darkAnodizedMetal, 'Perimeter_Steel_Frame', [0, H * 0.5, 0.02]);

  for (let i = 0; i < 6; i++) {
    addPart(
      backplate,
      createChamferedBoxGeometry(W - 0.045, 0.018, 0.014, 0.0025, 2),
      mats.darkAnodizedMetal,
      `Slat_Channel_${i + 1}`,
      [0, 0.13 + i * 0.14, 0.03],
    );
  }
  for (const sx of [-1, 1]) {
    for (const sy of [0.08, H - 0.08]) {
      const bolt = buildHexBolt(mats, `Wall_Anchor_${sx}_${sy.toFixed(2)}`, 0.006, 0.005);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(sx * (W * 0.5 - 0.014), sy, 0.038);
      backplate.add(bolt);
    }
  }
  root.add(backplate);

  // 2. Removable Vinyl-Coated Buttstock Cradles & Upper Barrel Forks
  const buttCradles = new THREE.Group();
  buttCradles.name = 'Removable_Butt_Cradles';
  const barrelHooks = new THREE.Group();
  barrelHooks.name = 'Removable_Barrel_Hooks';

  slots.forEach((sx, idx) => {
    // Steel clip plate + contoured U-cup rubber buttstock cradle + smooth lip
    addPart(buttCradles, createChamferedBoxGeometry(0.134, 0.054, 0.014, 0.004, 2), mats.darkAnodizedMetal, `Cradle_Clip_${idx + 1}`, [sx, 0.115, 0.04]);
    const cupGeo = createSculptedPistolCradleGeometry(0.128, 0.042, 0.145);
    addPart(buttCradles, cupGeo, mats.rubberGasket, `Butt_Pad_${idx + 1}`, [sx, 0.114, 0.105]);
    addPart(buttCradles, createChamferedBoxGeometry(0.13, 0.042, 0.018, 0.005, 3), mats.gunRackCharcoalSteel, `Butt_FrontLip_${idx + 1}`, [sx, 0.125, 0.172]);

    // Upper steel bracket + thick rubber-dipped barrel fork hook seated along upper barrel zone (y=0.80)
    addPart(barrelHooks, createChamferedBoxGeometry(0.072, 0.046, 0.014, 0.004, 2), mats.darkAnodizedMetal, `Hook_Bracket_${idx + 1}`, [sx, 0.80, 0.04]);
    const hookGeo = createTubularHandleGeometry(0.068, 0.132, 0.0085);
    addPart(barrelHooks, hookGeo, mats.rubberGasket, `Barrel_Fork_${idx + 1}`, [sx, 0.80, 0.042]);
  });
  root.add(buttCradles);
  root.add(barrelHooks);

  // 3. Hinged Steel Locking Crossbar with Vinyl Gun-Contact Sleeves + Steel Padlock (positioned at y=0.625 across handguard/forend, completely clear of 30rd PMAG)
  addPart(root, createChamferedBoxGeometry(0.042, 0.068, 0.135, 0.004, 2), mats.darkAnodizedMetal, 'Hinge_Left_Bracket', [-W * 0.5 + 0.038, 0.625, 0.095]);
  addPart(root, createChamferedBoxGeometry(0.042, 0.068, 0.135, 0.004, 2), mats.darkAnodizedMetal, 'Lock_Right_Staple', [W * 0.5 - 0.038, 0.625, 0.095]);

  const lockBarHinge = new THREE.Group();
  lockBarHinge.name = 'Locking_Bar_Hinge';
  lockBarHinge.position.set(-W * 0.5 + 0.048, 0.625, 0.155);

  // Hinge pin knuckle + main square steel crossbar + vinyl protective sleeves aligned at each firearm bay
  addPart(lockBarHinge, createLathedBeveledCylinder(0.009, 0.064, 0.0015, 16), mats.chromeHardware, 'Bar_Hinge_Pin', [0, -0.032, 0]);
  addPart(lockBarHinge, createChamferedBoxGeometry(W - 0.096, 0.032, 0.024, 0.005, 2), mats.brushedAluminum, 'Locking_Crossbar', [(W - 0.096) * 0.5, 0, 0]);
  slots.forEach((sx, idx) => {
    const localX = sx - (-W * 0.5 + 0.048);
    addPart(lockBarHinge, createChamferedBoxGeometry(0.085, 0.038, 0.032, 0.005, 2), mats.rubberGasket, `Bar_VinylSleeve_${idx + 1}`, [localX, 0, 0]);
  });

  // Padlock & cam latch at right end of crossbar
  const lockHasp = buildCamLockAssembly(mats, 'Keyed_Lock_Hasps', 0.011, 0.018);
  lockHasp.position.set(W - 0.105, 0.006, 0.01);
  lockBarHinge.add(lockHasp);

  const padlock = buildPadlockAssembly(mats, 'Crossbar_Padlock', 0.95);
  padlock.position.set(W - 0.105, -0.046, 0.012);
  lockBarHinge.add(padlock);

  root.add(lockBarHinge);
  hingedSet.add(lockBarHinge);
  hingedParts.push({
    group: lockBarHinge,
    axis: 'y',
    closedRad: 0,
    openRad: -1.35,
    closedPos: lockBarHinge.position.clone(),
  });

  // 4. Removable Long-Gun Preview Fit (Rifles & Shotguns)
  if (options.showReferenceContext) {
    const gunPreview = new THREE.Group();
    gunPreview.name = 'Rifle_Shotgun_Preview_Fit';
    slots.forEach((sx, idx) => {
      const gun = buildPreviewLongGun(mats, idx % 2 === 1, `LongGun_Slot_${idx + 1}`, idx === 2);
      gun.position.set(sx + 0.016, 0.118, 0.088);
      gun.rotation.y = -0.58;
      gunPreview.add(gun);
    });
    root.add(gunPreview);
  }

  explodableParts.push(
    { object: lockBarHinge, restPos: lockBarHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.18) },
    { object: buttCradles, restPos: buttCradles.position.clone(), explodeOffset: new THREE.Vector3(0, -0.05, 0.1) },
    { object: barrelHooks, restPos: barrelHooks.position.clone(), explodeOffset: new THREE.Vector3(0, 0.05, 0.1) },
  );

  return root;
}

function buildAmmoShelfInsert(
  mats: DetroitMaterials,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit5_22_Ammo_ShelfInsert';

  const W = 0.9;
  const D = 0.34;

  // 1. Gondola Heavy Steel Retail Shelf + Stamped Brackets + Wire Dividers + Price Tag Rail
  const shelfBase = new THREE.Group();
  shelfBase.name = 'Steel_Shelf_Base';
  addPart(shelfBase, createChamferedBoxGeometry(W, 0.024, D, 0.004, 2), mats.gunRackCharcoalSteel, 'Shelf_Deck', [0, 0.012, 0]);
  addPart(shelfBase, createChamferedBoxGeometry(W, 0.054, 0.012, 0.003, 2), mats.darkAnodizedMetal, 'Shelf_BackLip', [0, 0.038, -D * 0.5 + 0.006]);
  // Stamped tapered gondola brackets underneath left/right edges
  const bracketGeo = createAngledWedgeHousingGeometry(0.016, 0.068, 0.14, D - 0.04, 0.003);
  for (const sx of [-1, 1]) {
    addPart(shelfBase, bracketGeo, mats.darkAnodizedMetal, `Shelf_Bracket_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.012), -0.022, -0.01]);
  }
  // Chrome wire caliber dividers
  for (const dx of [-0.155, 0.135]) {
    const divGeo = createTubularHandleGeometry(D - 0.06, 0.052, 0.0028);
    divGeo.rotateY(Math.PI * 0.5);
    divGeo.rotateZ(Math.PI * 0.5);
    addPart(shelfBase, divGeo, mats.chromeHardware, `Wire_Divider_${dx.toFixed(2)}`, [dx, 0.024, 0]);
  }
  // Front aluminum C-channel + printed price strip
  addPart(shelfBase, createChamferedBoxGeometry(W, 0.034, 0.012, 0.002, 2), mats.brushedAluminum, 'Price_Channel_Strip', [0, 0.017, D * 0.5 + 0.004], [-0.18, 0, 0]);
  addPart(shelfBase, createBeveledDecalCardGeometry(W - 0.02, 0.026, 0.002, 0.001), mats.ammoPriceTagMat, 'Price_Tag_Graphic', [0, 0.017, D * 0.5 + 0.01], [-0.18, 0, 0]);
  root.add(shelfBase);

  // 2. Stocked Fictional Ammunition Boxes (3 groups: .45 ACP, 9mm, 12GA)
  const addAmmoGroup = (
    groupName: string,
    mat: THREE.Material,
    startX: number,
    boxDims: [number, number, number],
    cols: number,
    rows: number,
  ) => {
    const grp = new THREE.Group();
    grp.name = groupName;
    const [bw, bh, bd] = boxDims;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        for (let z = 0; z < 2; z++) {
          const boxGeo = createChamferedBoxGeometry(bw, bh, bd, 0.003, 2, 1.0, true);
          addPart(
            grp,
            boxGeo,
            mat,
            `${groupName}_Box_${r}_${c}_${z}`,
            [startX + c * (bw + 0.01) + (r % 2) * 0.003, 0.024 + bh * 0.5 + r * bh, 0.035 - z * (bd + 0.014)],
            [0, (c % 2 === 0 ? 0.035 : -0.025) + r * 0.015, 0],
          );
        }
      }
    }
    root.add(grp);
    explodableParts.push({
      object: grp,
      restPos: grp.position.clone(),
      explodeOffset: new THREE.Vector3(0, 0.09, 0.04),
    });
  };

  addAmmoGroup('Ammo_Boxes_45ACP', mats.ammo45Mat, -0.35, [0.105, 0.052, 0.072], 2, 3);
  addAmmoGroup('Ammo_Boxes_9mm', mats.ammo9mmMat, -0.08, [0.095, 0.046, 0.066], 2, 3);
  addAmmoGroup('Ammo_Boxes_12GA', mats.ammo12gaMat, 0.21, [0.118, 0.068, 0.09], 2, 2);

  // 3. Front Open Display Cartridge Tray + Loose Brass Rounds & 12GA Shotgun Shells
  const openTray = new THREE.Group();
  openTray.name = 'Open_Display_Cartridges';
  addPart(openTray, createChamferedBoxGeometry(0.11, 0.014, 0.065, 0.002, 1), mats.polymerBlack, 'Cartridge_Grid_Tray', [-0.02, 0.031, 0.118]);
  for (let i = 0; i < 6; i++) {
    const round = buildCartridgeProp(mats, `Display_Round_${i + 1}`, i < 3 ? '45' : '9mm');
    round.position.set(-0.058 + i * 0.015, 0.038, 0.118 + (i % 2 === 0 ? -0.01 : 0.01));
    openTray.add(round);
  }
  for (let s = 0; s < 3; s++) {
    const shell = buildShotgunShellProp(mats, `Display_Shell_12GA_${s + 1}`);
    shell.position.set(0.24 + s * 0.032, 0.024, 0.12);
    openTray.add(shell);
  }
  root.add(openTray);
  explodableParts.push({
    object: openTray,
    restPos: openTray.position.clone(),
    explodeOffset: new THREE.Vector3(0, 0.08, 0.12),
  });

  return root;
}

function buildJewelryDisplayTrayAsset(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit5_23_Jewelry_DisplayTray';

  const W = 0.42;
  const D = 0.28;
  const H = 0.032;

  // Mitered walnut outer tray frame (hollow perimeter + bottom deck) + continuous rounded brass L-corner splines
  const frame = new THREE.Group();
  frame.name = 'Wood_Mitered_Frame';
  addPart(frame, createChamferedBoxGeometry(W - 0.02, 0.01, D - 0.02, 0.003, 2), mats.walnutWood, 'Tray_Bottom_Deck', [0, 0.005, 0]);
  addPart(frame, createHollowBeveledFrameGeometry(W, D, H, 0.02, 0.005, 0.012), mats.walnutWood, 'Tray_Outer_Walls', [0, H * 0.5, 0], [Math.PI * 0.5, 0, 0]);
  const brassL = createExtrudedLBracketGeometry(0.032, 0.032, 0.004, H + 0.002, 0.01, 0.001);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const rotY = sx > 0 && sz < 0 ? 0 : sx > 0 && sz > 0 ? -Math.PI * 0.5 : sx < 0 && sz > 0 ? Math.PI : Math.PI * 0.5;
      addPart(
        frame,
        brassL,
        mats.brassLock,
        `Brass_Corner_${sx > 0 ? 'R' : 'L'}${sz > 0 ? 'F' : 'B'}`,
        [sx * (W * 0.5 + 0.002), H * 0.5, sz * (D * 0.5 + 0.002)],
        [0, rotY, 0],
      );
    }
  }
  root.add(frame);

  // Charcoal velvet pad + slotted ring rail bars (left) + watch compartment dividers (right)
  const liner = new THREE.Group();
  liner.name = 'Velvet_Ring_Pad';
  addPart(liner, createChamferedBoxGeometry(W - 0.044, 0.012, D - 0.044, 0.003, 2), mats.velvetCharcoal, 'Velvet_Deck', [0, 0.016, 0]);
  for (let row = 0; row < 3; row++) {
    addPart(liner, createLathedBeveledCylinder(0.014, 0.15, 0.003, 18), mats.velvetCharcoal, `Ring_Roll_${row + 1}`, [-0.095, 0.026, -0.06 + row * 0.06], [0, 0, Math.PI * 0.5]);
  }
  // Center divider strip
  addPart(liner, createChamferedBoxGeometry(0.01, 0.018, D - 0.05, 0.003, 2), mats.walnutWood, 'Compartment_Divider', [0.0, 0.024, 0]);
  root.add(liner);

  // Contoured curved velvet watch pillows seated in right compartment
  const cushions = new THREE.Group();
  cushions.name = 'Watch_Cushions';
  const pillowGeo = createCurvedPillowGeometry(0.068, 0.036, 0.072);
  for (let i = 0; i < 2; i++) {
    addPart(cushions, pillowGeo, mats.velvetCharcoal, `Cushion_${i + 1}`, [0.062 + i * 0.088, 0.038, 0]);
  }
  root.add(cushions);

  if (options.showReferenceContext) {
    for (let r = 0; r < 6; r++) {
      const ring = buildGoldRingProp(mats, `Tray_Ring_${r + 1}`, 1.05);
      ring.position.set(-0.13 + (r % 2) * 0.065, 0.028, -0.06 + Math.floor(r / 2) * 0.06);
      root.add(ring);
    }
    for (let w = 0; w < 2; w++) {
      const watch = buildWristwatchProp(mats, `Tray_Watch_${w + 1}`, w === 0, 1.0);
      watch.position.set(0.062 + w * 0.088, 0.024, 0);
      watch.rotation.x = 0.25;
      root.add(watch);
    }
  }

  explodableParts.push(
    { object: frame, restPos: frame.position.clone(), explodeOffset: new THREE.Vector3(0, -0.025, 0) },
    { object: liner, restPos: liner.position.clone(), explodeOffset: new THREE.Vector3(0, 0.03, 0) },
    { object: cushions, restPos: cushions.position.clone(), explodeOffset: new THREE.Vector3(0, 0.065, 0) },
  );

  return root;
}

function buildFirearmHardCase(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit5_24_Firearm_HardCase';

  const W = 0.46;
  const H = 0.128;
  const D = 0.34;

  // 1. Lower Pelican-Style Injection-Molded Polymer Tub + Deep Corner Radii + Tapered Ribs + Hinge Knuckles
  const lower = new THREE.Group();
  lower.name = 'Case_Lower_Shell';
  addPart(lower, createChamferedBoxGeometry(W, H * 0.54, D, 0.016, 3), mats.polymerBlack, 'Lower_Polymer_Tray', [0, H * 0.27, 0]);
  // Recessed rubber O-ring perimeter seal gasket
  addPart(lower, createHollowBeveledFrameGeometry(W - 0.018, D - 0.018, 0.008, 0.012, 0.0025, 0.014), mats.rubberGasket, 'Perimeter_ORing_Seal', [0, H * 0.54, 0], [Math.PI * 0.5, 0, 0]);
  // Tapered structural reinforcing ribs (no blunt boxy ends)
  const baseRibGeo = createTrapezoidHoodGeometry(0.022, H * 0.46, D + 0.01, 0.72, 0.003);
  for (const rx of [-0.155, -0.055, 0.055, 0.155]) {
    addPart(lower, baseRibGeo, mats.polymerBlack, `Base_Rib_${rx}`, [rx, H * 0.26, 0]);
  }
  // Rear spine barrel hinge knuckles
  for (const hx of [-0.14, 0.14]) {
    const hPin = createLathedBeveledCylinder(0.008, 0.038, 0.0015, 14);
    hPin.rotateZ(Math.PI * 0.5);
    addPart(lower, hPin, mats.polymerBlack, `Spine_Hinge_${hx}`, [hx + 0.019, H * 0.54, -D * 0.5]);
  }
  // Steel-sleeved padlock protector hasp eyes at front corners
  for (const px of [-0.185, 0.185]) {
    addPart(lower, createChamferedBoxGeometry(0.024, 0.022, 0.018, 0.004, 2), mats.darkAnodizedMetal, `Padlock_Eye_${px > 0 ? 'R' : 'L'}`, [px, H * 0.5, D * 0.5 + 0.004]);
  }
  // Gore-Tex pressure-equalization purge valve front center (black housing + brass vent core)
  const purge = createLathedBeveledCylinder(0.011, 0.014, 0.002, 18);
  purge.rotateX(Math.PI * 0.5);
  addPart(lower, purge, mats.darkAnodizedMetal, 'Pressure_Purge_Valve', [0, H * 0.32, D * 0.5]);
  const purgeCore = createLathedBeveledCylinder(0.0045, 0.004, 0.001, 12);
  purgeCore.rotateX(Math.PI * 0.5);
  addPart(lower, purgeCore, mats.brassLock, 'Pressure_Purge_Port', [0, H * 0.32, D * 0.5 + 0.012]);
  // Folding rubberized carry handle between contoured clevises
  for (const hx of [-0.075, 0.075]) {
    addPart(lower, createChamferedBoxGeometry(0.018, 0.028, 0.022, 0.0045, 2), mats.polymerBlack, `Handle_Clevis_${hx}`, [hx, H * 0.36, D * 0.5 + 0.006]);
  }
  const handleGeo = createTubularHandleGeometry(0.14, 0.044, 0.01);
  addPart(lower, handleGeo, mats.rubberGasket, 'Carry_Handle', [0, H * 0.36, D * 0.5 + 0.006]);
  root.add(lower);

  // 2. Two-Tone Closed-Cell Die-Cut Foam Insert (recessed cutout shelf + magazine slots)
  const foam = new THREE.Group();
  foam.name = 'Foam_Cutout_Insert';
  addPart(foam, createChamferedBoxGeometry(W - 0.036, 0.024, D - 0.036, 0.005, 2), mats.velvetCharcoal, 'Foam_SubFloor', [0, H * 0.38, 0]);
  // Perimeter foam frame leaving open central pocket for pistol + spare mags
  addPart(foam, createHollowBeveledFrameGeometry(W - 0.036, D - 0.036, 0.024, 0.036, 0.004, 0.012), mats.velvetCharcoal, 'Foam_Cavity_Border', [0, H * 0.5, 0], [Math.PI * 0.5, 0, 0]);
  root.add(foam);

  // 3. Optional Removable Compact Pistol + 2 Spare Double-Stack Magazines seated inside foam
  if (options.showReferenceContext) {
    const pistol = buildCompactPistolProp(mats, 'Removable_Pistol_Prop', 'tactical');
    pistol.position.set(-0.045, H * 0.54, 0.015);
    pistol.rotation.set(0, 0.22, Math.PI * 0.5);
    root.add(pistol);

    for (let m = 0; m < 2; m++) {
      const mag = new THREE.Group();
      mag.name = `Spare_Magazine_${m + 1}`;
      addPart(mag, createChamferedBoxGeometry(0.021, 0.014, 0.108, 0.003, 2), mats.gunNitrideBlack, `MagBody_${m + 1}`);
      addPart(mag, createChamferedBoxGeometry(0.025, 0.018, 0.014, 0.003, 2), mats.polymerBlack, `MagBase_${m + 1}`, [0, 0, 0.056]);
      addPart(mag, createChamferedBoxGeometry(0.014, 0.002, 0.036, 0.0005, 1), mats.darkAnodizedMetal, `MagFollower_${m + 1}`, [0, 0.007, -0.028]);
      addPart(mag, createLathedBeveledCylinder(0.0045, 0.016, 0.001, 10), mats.brassCartridge, `MagTopRound_${m + 1}`, [0, 0.003, -0.046], [Math.PI * 0.5, 0, 0]);
      mag.position.set(0.11 + m * 0.045, H * 0.51, -0.02);
      mag.rotation.y = 0.15;
      root.add(mag);
    }
  }

  // 4. Hinged Ribbed Upper Lid + Two-Stage Draw Latches + Convoluted Egg-Crate Lid Foam
  const lidHinge = new THREE.Group();
  lidHinge.name = 'Case_Lid_Hinge';
  lidHinge.position.set(0, H * 0.54, -D * 0.5);

  addPart(lidHinge, createChamferedBoxGeometry(W, H * 0.46, D, 0.016, 3), mats.polymerBlack, 'Upper_Lid_Shell', [0, H * 0.23, D * 0.5]);
  const lidRibGeo = createTrapezoidHoodGeometry(0.022, 0.014, D - 0.028, 0.72, 0.002);
  for (const rx of [-0.155, -0.055, 0.055, 0.155]) {
    addPart(lidHinge, lidRibGeo, mats.polymerBlack, `Lid_Rib_${rx}`, [rx, H * 0.46, D * 0.5]);
  }
  // Brushed metallic armory ID plate + inner engraved trim
  addPart(lidHinge, createChamferedBoxGeometry(0.118, 0.004, 0.044, 0.002, 2), mats.darkAnodizedMetal, 'Case_ID_Plate', [0, H * 0.464, D * 0.5]);
  addPart(lidHinge, createChamferedBoxGeometry(0.098, 0.002, 0.028, 0.001, 2), mats.brushedAluminum, 'Case_Serial_Plate', [0, H * 0.467, D * 0.5]);
  // Inner lid convoluted egg-crate foam pad + horizontal rib ridges
  addPart(lidHinge, createChamferedBoxGeometry(W - 0.044, 0.016, D - 0.044, 0.005, 2), mats.velvetCharcoal, 'Lid_Foam_Pad', [0, 0.012, D * 0.5]);
  for (let r = 0; r < 5; r++) {
    addPart(lidHinge, createChamferedBoxGeometry(W - 0.064, 0.009, 0.024, 0.004, 3), mats.velvetCharcoal, `Lid_EggCrate_Rib_${r}`, [0, 0.004, D * 0.22 + r * 0.048]);
  }
  // Contoured Two-Stage Draw Latches on front lip
  for (const lx of [-0.125, 0.125]) {
    addPart(lidHinge, createChamferedBoxGeometry(0.052, 0.044, 0.016, 0.0055, 3), mats.darkAnodizedMetal, `Latch_Body_${lx > 0 ? 'R' : 'L'}`, [lx, -0.006, D + 0.006]);
    addPart(lidHinge, createAngledWedgeHousingGeometry(0.04, 0.016, 0.012, 0.006, 0.003), mats.brushedAluminum, `Latch_Trigger_${lx > 0 ? 'R' : 'L'}`, [lx, -0.022, D + 0.012]);
  }

  root.add(lidHinge);
  hingedSet.add(lidHinge);
  hingedParts.push({
    group: lidHinge,
    axis: 'x',
    closedRad: 0,
    openRad: -1.45,
    closedPos: lidHinge.position.clone(),
  });

  explodableParts.push(
    { object: lidHinge, restPos: lidHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0) },
    { object: foam, restPos: foam.position.clone(), explodeOffset: new THREE.Vector3(0, 0.06, 0) },
  );

  return root;
}

export function buildKit5Asset(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
): BuiltDetroitAsset {
  const hingedParts: HingedPartSpec[] = [];
  const explodableParts: ExplodablePartSpec[] = [];
  const hingedSet = new Set<THREE.Object3D>();

  let root: THREE.Group;
  if (assetId === 'kit5_21_long_gun_rack') {
    root = buildLongGunWallRack(mats, options, hingedParts, explodableParts, hingedSet);
  } else if (assetId === 'kit5_22_ammo_shelf_insert') {
    root = buildAmmoShelfInsert(mats, explodableParts);
  } else if (assetId === 'kit5_23_jewelry_display_tray') {
    root = buildJewelryDisplayTrayAsset(mats, options, explodableParts);
  } else if (assetId === 'kit5_24_firearm_hard_case') {
    root = buildFirearmHardCase(mats, options, hingedParts, explodableParts, hingedSet);
  } else if (assetId === 'kit5_25_gold_ring') {
    root = new THREE.Group();
    root.name = 'Kit5_25_Gold_Ring';
    const ring = buildGoldRingProp(mats, 'Hero_Gold_Ring', 1.0);
    root.add(ring);
  } else if (assetId === 'kit5_26_wristwatch') {
    root = new THREE.Group();
    root.name = 'Kit5_26_Wristwatch';
    const watch = buildWristwatchProp(mats, 'Hero_Chronograph_Watch', false, 1.0);
    root.add(watch);
  } else if (assetId === 'kit5_49_pistol_wall_rack') {
    root = buildPistolWallRack(mats, options, hingedParts, explodableParts, hingedSet);
  } else if (assetId === 'kit5_50_rifle_shotgun_rack') {
    root = buildRifleShotgunWallRack(mats, options, hingedParts, explodableParts, hingedSet);
  } else if (assetId === 'kit5_51_sniper_wall_rack') {
    root = buildSniperWallRack(mats, options, hingedParts, explodableParts, hingedSet);
  } else if (assetId === 'kit5_52_body_armor_mannequin') {
    root = buildArmorDisplayMannequin(mats, options, explodableParts);
  } else if (
    assetId === 'kit5_62_tools_pawn_shelf' ||
    assetId === 'kit5_63_music_street_pawn_shelf' ||
    assetId === 'kit5_144_brown_pawn_shelf'
  ) {
    root = buildKit5PawnShelvesAsset(assetId, mats, options, explodableParts);
  } else {
    root = buildKit5ElectronicsAsset(assetId, mats, options, hingedParts, explodableParts, hingedSet);
  }

  return finalizeBuiltDetroitAsset(assetId, root, hingedParts, explodableParts, hingedSet);
}
