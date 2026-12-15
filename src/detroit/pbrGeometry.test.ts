import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAioCoolerTubeGeometry,
  createAkDustCoverGeometry,
  createAkFrontSightTowerGeometry,
  createAkGasBlockGeometry,
  createAkHandguardGeometry,
  createAkMuzzleBrakeGeometry,
  createAkReceiverGeometry,
  createAkStockGeometry,
  createAngledWedgeHousingGeometry,
  createArchSconceHoodGeometry,
  createArChargingHandleGeometry,
  createArFlipSightGeometry,
  createArGasBlockGeometry,
  createArGripGeometry,
  createArHandguardOctagonGeometry,
  createArLowerReceiverGeometry,
  createArTriggerGuardGeometry,
  createArUpperCrownGeometry,
  createBallisticHelmetShellGeometry,
  createBeverageBottleGeometry,
  createBeverageCanGeometry,
  createBeveledDecalCardGeometry,
  createBeveledGlassPanelGeometry,
  createBeveledSapiPlateGeometry,
  createBulletCameraVisorGeometry,
  createBullnoseCountertopGeometry,
  createCarbineStockGeometry,
  createChamferedBoxGeometry,
  createChaseOctagonBarGeometry,
  createCinchedCoinSackGeometry,
  createConsoleFinShellGeometry,
  createContouredBenchShellGeometry,
  createContouredTapeBandGeometry,
  createContrabandBrickGeometry,
  createCordlessDrillBodyGeometry,
  createCorrugatedShutterSlatGeometry,
  createCurvedBankerLampShadeGeometry,
  createCurvedButtPadGeometry,
  createCurvedChairArmrestGeometry,
  createCurvedMagazineGeometry,
  createCurvedPillowGeometry,
  createCurvedSpringClipGeometry,
  createDslrBodyGeometry,
  createElectricGuitarBodyGeometry,
  createErgonomicBackFrameGeometry,
  createErgonomicChairBackrestGeometry,
  createErgonomicMouseGeometry,
  createExtrudedLBracketGeometry,
  createFirearmCurvedTriggerGeometry,
  createFlutedCylinderGeometry,
  createGamepadShellGeometry,
  createGlassShardGeometry,
  createGoldBullionBarGeometry,
  createGuitarHeadstockGeometry,
  createHollowBeveledFrameGeometry,
  createLaptopWedgeBaseGeometry,
  createMannequinTorsoGeometry,
  createOpticalRmrHoodGeometry,
  createOverEarHeadphoneBandGeometry,
  createPharmacyCountingTrayGeometry,
  createPicatinnyRailBarGeometry,
  createPinchedMylarPouchGeometry,
  createPhoneHandsetArchGeometry,
  createPistolFrameProfileGeometry,
  createPistolGripGeometry,
  createPistolSightProfileGeometry,
  createPistolSlideGeometry,
  createPistolTriggerGuardGeometry,
  createPlateCarrierContourGeometry,
  createPrsSniperStockGeometry,
  createRevolverBarrelShroudGeometry,
  createRevolverFrameProfileGeometry,
  createRevolverGripGeometry,
  createRevolverHammerGeometry,
  createRevolverTriggerGuardGeometry,
  createRoundedTabletChassisGeometry,
  createScopeRingClampGeometry,
  createSculptedKeyboardGeometry,
  createSculptedPistolCradleGeometry,
  createSculptedPrinterBodyGeometry,
  createSealedBaggieGeometry,
  createShotgunBarrelClampGeometry,
  createShotgunHeatshieldGeometry,
  createShotgunPumpForendGeometry,
  createShotgunReceiverGeometry,
  createShotgunStockGeometry,
  createSlottedFlashHiderGeometry,
  createSneakerSilhouetteGeometry,
  createSniperChassisForendGeometry,
  createSniperMuzzleBrakeGeometry,
  createSniperPrecisionStockGeometry,
  createSniperReceiverGeometry,
  createSofaCushionGeometry,
  createSweptBoltHandleGeometry,
  createSwivelStarBaseGeometry,
  createTacticalBoltKnobGeometry,
  createTailoredBackCushionGeometry,
  createTaperedAicsMagGeometry,
  createTaperedLeverHandleGeometry,
  createTaperedToteCrateGeometry,
  createTrapezoidHoodGeometry,
  createTrumpetBellGeometry,
  createWaterfallSeatCushionGeometry,
  createZippedDepositPouchGeometry,
} from './pbrGeometry';

test('chamfered box produces centered, bounded, UV-mapped beveled geometry', () => {
  const geo = createChamferedBoxGeometry(0.8, 0.4, 0.5, 0.012, 2);
  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  assert.ok(Math.abs(box.max.x - box.min.x - 0.8) < 0.02);
  assert.ok(Math.abs(box.max.y - box.min.y - 0.4) < 0.02);
  assert.ok(Math.abs(box.max.z - box.min.z - 0.5) < 0.02);
  assert.ok(geo.getAttribute('normal'), 'has vertex normals');
  assert.ok(geo.getAttribute('uv'), 'has UVs');
  assert.ok(geo.getAttribute('position').count > 24, 'has more vertices than a raw 24-vert cube');
});

test('hollow beveled frame, glass shards, bricks, and baggies build cleanly', () => {
  const frame = createHollowBeveledFrameGeometry(1.2, 0.6, 0.05, 0.04, 0.004);
  assert.ok(frame.getAttribute('position').count > 48);

  const glass = createBeveledGlassPanelGeometry(0.5, 0.4, 0.006);
  assert.ok(glass.getAttribute('uv'));

  const shard = createGlassShardGeometry(101, 0.08, 0.12, 0.005);
  assert.ok(shard.getAttribute('normal'));

  const brick = createContrabandBrickGeometry(0.22, 0.068, 0.13, 313);
  assert.ok(brick.getAttribute('position').count > 100);

  const bag = createSealedBaggieGeometry('plump', 701);
  bag.computeBoundingBox();
  assert.ok(Math.abs(bag.boundingBox!.min.y) < 0.001, 'baggie sits flush on y=0');
});

test('precision firearm geometry builders generate bounded, UV-mapped multi-part shapes', () => {
  const slide = createPistolSlideGeometry(0.178, 0.026, 0.024);
  slide.computeBoundingBox();
  assert.ok(Math.abs(slide.boundingBox!.max.z - slide.boundingBox!.min.z - 0.178) < 0.01);
  assert.ok(slide.getAttribute('normal') && slide.getAttribute('uv'));

  const pistolParts = [
    createPistolFrameProfileGeometry(0.024),
    createPistolTriggerGuardGeometry(0.012),
    createCarbineStockGeometry(0.034),
    createArLowerReceiverGeometry(0.032),
    createArUpperCrownGeometry(0.198, 0.034, 0.036),
    createArGripGeometry(0.028),
    createCurvedMagazineGeometry(0.023),
    createArHandguardOctagonGeometry(0.224, 0.0235, 0.017),
    createShotgunStockGeometry(0.035),
  ];

  for (const geo of pistolParts) {
    assert.ok(geo.getAttribute('position').count > 40, 'firearm sub-mesh has sculpted beveled topology');
    assert.ok(geo.getAttribute('normal'), 'has normals');
    assert.ok(geo.getAttribute('uv'), 'has UVs');
  }

  // Verify vertical orientation of curved magazine sweeps forward (+Y) and outward (+Z)
  const mag = pistolParts[6];
  mag.computeBoundingBox();
  assert.ok(mag.boundingBox!.max.z > 0.15, '30rd magazine protrudes forward/outward along +Z');
  assert.ok(mag.boundingBox!.max.y > 0.43, '30rd magazine curves smoothly toward +Y muzzle');
});

test('beveled decal cards use normalized [0..1] UVs so signage and labels never crop', () => {
  const card = createBeveledDecalCardGeometry(0.4, 0.14, 0.004);
  const uv = card.getAttribute('uv');
  assert.ok(uv, 'decal card has UVs');

  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }

  assert.ok(minU >= -0.001 && minU <= 0.01, `minU near 0, got ${minU}`);
  assert.ok(maxU >= 0.99 && maxU <= 1.001, `maxU near 1, got ${maxU}`);
  assert.ok(minV >= -0.001 && minV <= 0.01, `minV near 0, got ${minV}`);
  assert.ok(maxV >= 0.99 && maxV <= 1.001, `maxV near 1, got ${maxV}`);
});

test('tactical plate carrier and SAPI armor geometries build valid bounded meshes', () => {
  const carrier = createPlateCarrierContourGeometry(0.28, 0.34, 0.036);
  carrier.computeBoundingBox();
  const cBox = carrier.boundingBox!;
  assert.ok(cBox.max.x - cBox.min.x > 0.25 && cBox.max.x - cBox.min.x < 0.34);
  assert.ok(cBox.max.z - cBox.min.z > 0.3 && cBox.max.z - cBox.min.z < 0.4);
  assert.ok(carrier.getAttribute('normal') && carrier.getAttribute('uv'));

  const sapi = createBeveledSapiPlateGeometry(0.205, 0.245, 0.021);
  assert.ok(sapi.getAttribute('position').count > 48);
  assert.ok(sapi.getAttribute('normal') && sapi.getAttribute('uv'));
});

test('sculpted polish builders produce non-boxy contoured meshes seated cleanly', () => {
  const mylar = createPinchedMylarPouchGeometry(0.112, 0.148, 0.032, 407);
  mylar.computeBoundingBox();
  assert.ok(Math.abs(mylar.boundingBox!.min.y) < 0.001, 'Mylar pouch sits flush on y=0');
  assert.ok(mylar.getAttribute('position').count > 200, 'Mylar pouch has gusset/pinch subdivision');
  assert.ok(mylar.getAttribute('normal') && mylar.getAttribute('uv'));

  const bandX = createContouredTapeBandGeometry(0.22, 0.068, 0.13, 0.044, 0.0022, 'x', 313);
  const bandZ = createContouredTapeBandGeometry(0.22, 0.068, 0.13, 0.04, 0.0022, 'z', 313);
  assert.ok(bandX.getAttribute('position').count > 100);
  assert.ok(bandZ.getAttribute('position').count > 100);

  const lBracket = createExtrudedLBracketGeometry(0.065, 0.065, 0.009, 1.14, 0.012);
  lBracket.computeBoundingBox();
  assert.ok(lBracket.boundingBox!.min.x < -0.05 && lBracket.boundingBox!.max.z > 0.05);
  assert.ok(lBracket.getAttribute('normal') && lBracket.getAttribute('uv'));

  const shapes = [
    createCurvedPillowGeometry(0.076, 0.036, 0.072),
    createSculptedPistolCradleGeometry(0.026, 0.044, 0.032),
    createAngledWedgeHousingGeometry(0.148, 0.236, 0.052, 0.032, 0.007),
    createTrapezoidHoodGeometry(0.09, 0.138, 0.044, 0.82, 0.008),
    createBullnoseCountertopGeometry(1.48, 0.04, 0.72, 0.024),
    createCurvedSpringClipGeometry(0.11, 0.034),
    createContouredBenchShellGeometry(0.39, 0.39, 0.43, 0.018),
    createCorrugatedShutterSlatGeometry(1.54, 0.068, 0.005),
    createPharmacyCountingTrayGeometry(0.175, 0.02),
    createTaperedToteCrateGeometry(0.52, 0.36, 0.225, 0.018),
    createRevolverFrameProfileGeometry(0.018),
    createRevolverGripGeometry(0.025),
    createRevolverBarrelShroudGeometry(0.118, 0.016),
    createRevolverTriggerGuardGeometry(0.01),
    createFlutedCylinderGeometry(0.019, 0.04, 6, 0.0032),
    createSniperPrecisionStockGeometry(0.036),
    createPrsSniperStockGeometry(0.036),
    createSniperReceiverGeometry(0.195, 0.019),
    createSniperChassisForendGeometry(0.28, 0.036, 0.038),
    createSniperMuzzleBrakeGeometry(0.072, 0.026, 0.022),
    createBulletCameraVisorGeometry(0.045, 0.156),
    createMannequinTorsoGeometry(0.44, 0.62, 0.225),
    createBallisticHelmetShellGeometry(0.123),
    createFirearmCurvedTriggerGeometry(0.016, 0.0042),
    createOpticalRmrHoodGeometry(0.024, 0.016, 0.036),
    createPistolSightProfileGeometry(0.0145, 0.006, 0.0085, true),
    createPicatinnyRailBarGeometry(0.2, 0.021, 0.0085),
    createSlottedFlashHiderGeometry(0.0115, 0.0052, 0.046, 5),
    createArGasBlockGeometry(0.0185, 0.025, 0.032),
    createArChargingHandleGeometry(0.046, 0.024),
    createArFlipSightGeometry(0.023, 0.022, 0.018, true),
    createArTriggerGuardGeometry(0.011),
    createRevolverHammerGeometry(0.0055),
    createScopeRingClampGeometry(0.0178, 0.022, 0.028),
    createSweptBoltHandleGeometry(),
    createTacticalBoltKnobGeometry(0.0098, 0.025),
    createTaperedAicsMagGeometry(0.022, 0.088, 0.068),
    createAkStockGeometry(0.032),
    createAkReceiverGeometry(0.215, 0.035, 0.044),
    createAkDustCoverGeometry(0.205, 0.033, 0.024),
    createAkHandguardGeometry(0.145, 0.036, 0.034),
    createAkFrontSightTowerGeometry(0.015),
    createAkGasBlockGeometry(0.015),
    createAkMuzzleBrakeGeometry(0.013, 0.066),
    createShotgunReceiverGeometry(0.202, 0.038, 0.056),
    createShotgunPumpForendGeometry(0.165, 0.0245),
    createShotgunHeatshieldGeometry(0.285, 0.0156),
    createShotgunBarrelClampGeometry(0.026, 0.0124, 0.0118, 0.022),
    createCurvedButtPadGeometry(0.036, 0.106, 0.018),
  ];
  const scopeRing = createScopeRingClampGeometry(0.0178, 0.022, 0.028);
  scopeRing.computeBoundingBox();
  assert.ok(scopeRing.boundingBox!.max.z >= 0.026, 'Scope ring saddle extends downward (+Z) toward Picatinny rail');
  assert.ok(scopeRing.boundingBox!.min.z <= -0.021, 'Scope ring upper cap wraps upward (-Z) over scope tube');
  for (const s of shapes) {
    assert.ok(s.getAttribute('position').count > 40, 'sculpted polish shape has rounded topology');
    assert.ok(s.getAttribute('normal') && s.getAttribute('uv'));
    s.computeBoundingBox();
    const box = s.boundingBox!;
    assert.ok(Number.isFinite(box.min.x) && Number.isFinite(box.max.x), 'bounding box is finite');
  }

  // Verify subdivided side flats actually carve M-LOK pockets inward (no zero-vertex flat skip)
  const arHg = createArHandguardOctagonGeometry(0.224, 0.0235, 0.017);
  const arPos = arHg.getAttribute('position');
  let arSideMinX = Infinity;
  let arSideMaxX = -Infinity;
  for (let i = 0; i < arPos.count; i++) {
    const x = arPos.getX(i);
    const y = arPos.getY(i);
    const z = arPos.getZ(i);
    if (x > 0.017 && Math.abs(z) < 0.002 && y > 0.03 && y < 0.19) {
      arSideMinX = Math.min(arSideMinX, x);
      arSideMaxX = Math.max(arSideMaxX, x);
    }
  }
  assert.ok(arSideMaxX - arSideMinX > 0.0018, `AR handguard M-LOK slot carves inward (${(arSideMaxX - arSideMinX).toFixed(4)})`);

  const sniperHg = createSniperChassisForendGeometry(0.355, 0.042, 0.036);
  const sniperPos = sniperHg.getAttribute('position');
  let snSideMinX = Infinity;
  let snSideMaxX = -Infinity;
  for (let i = 0; i < sniperPos.count; i++) {
    const x = sniperPos.getX(i);
    const y = sniperPos.getY(i);
    const z = sniperPos.getZ(i);
    if (x > 0.015 && z > 0.002 && z < 0.01 && y > 0.06 && y < 0.30) {
      snSideMinX = Math.min(snSideMinX, x);
      snSideMaxX = Math.max(snSideMaxX, x);
    }
  }
  assert.ok(snSideMaxX - snSideMinX > 0.002, `Sniper chassis M-LOK slot carves inward (${(snSideMaxX - snSideMinX).toFixed(4)})`);
});

test('pawn shop electronics sculpted geometry builders produce bounded contoured meshes', () => {
  const consoleFin = createConsoleFinShellGeometry(0.36, 0.24, 0.011);
  const gamepad = createGamepadShellGeometry(0.156, 0.036, 0.104);
  const dslr = createDslrBodyGeometry(0.142, 0.106, 0.068);
  const tablet = createRoundedTabletChassisGeometry(0.28, 0.21, 0.007, 0.014);
  const laptopBase = createLaptopWedgeBaseGeometry(0.355, 0.245, 0.014, 0.009);
  const headphoneBand = createOverEarHeadphoneBandGeometry(0.088, 0.0085);
  const aioTube = createAioCoolerTubeGeometry(
    [-0.02, 0.04, 0.01],
    [0.04, 0.08, 0.04],
    [0.12, 0.11, 0.02],
    [0.18, 0.02, -0.02],
    0.0062,
  );

  for (const geo of [consoleFin, gamepad, dslr, tablet, laptopBase, headphoneBand, aioTube]) {
    geo.computeBoundingBox();
    const box = geo.boundingBox!;
    assert.ok(geo.getAttribute('position').count > 48, 'sculpted electronics geometry has beveled/contoured topology');
    assert.ok(geo.getAttribute('normal'), 'has normals');
    assert.ok(geo.getAttribute('uv'), 'has UVs');
    assert.ok(Number.isFinite(box.min.x) && Number.isFinite(box.max.y), 'has finite bounding box');
  }

  dslr.computeBoundingBox();
  assert.ok(Math.abs(dslr.boundingBox!.min.y) < 0.002, 'DSLR body base rests flush on y=0');

  laptopBase.computeBoundingBox();
  assert.ok(Math.abs(laptopBase.boundingBox!.min.y) < 0.002, 'Laptop wedge base rests flush on y=0');
  assert.ok(
    Math.abs(laptopBase.boundingBox!.max.x - laptopBase.boundingBox!.min.x - 0.355) < 0.02,
    'Laptop wedge base matches 16-inch width',
  );
});

test('pawn shop power tool and music/streetwear sculpted geometries build bounded meshes', () => {
  const guitarBody = createElectricGuitarBodyGeometry(0.26, 0.32, 0.038);
  const headstock = createGuitarHeadstockGeometry(0.014);
  const drillBody = createCordlessDrillBodyGeometry(0.052);
  const sneaker = createSneakerSilhouetteGeometry(0.090, 0.236, 0.125);
  const trumpetBell = createTrumpetBellGeometry(0.22, 0.054);

  for (const geo of [guitarBody, headstock, drillBody, sneaker, trumpetBell]) {
    geo.computeBoundingBox();
    const box = geo.boundingBox!;
    assert.ok(geo.getAttribute('position').count > 48, 'sculpted tool/music geometry has contoured topology');
    assert.ok(geo.getAttribute('normal'), 'has normals');
    assert.ok(geo.getAttribute('uv'), 'has UVs');
    assert.ok(Number.isFinite(box.min.x) && Number.isFinite(box.max.y), 'has finite bounding box');
  }

  guitarBody.computeBoundingBox();
  assert.ok(Math.abs(guitarBody.boundingBox!.min.y) < 0.002, 'Electric guitar body sits flush on y=0');

  sneaker.computeBoundingBox();
  assert.ok(Math.abs(sneaker.boundingBox!.min.y) < 0.002, 'High-top sneaker rests flush on y=0');
});

test('modern Detroit back-office furniture sculpted geometries build bounded meshes', () => {
  const starBase = createSwivelStarBaseGeometry(0.305, 0.044);
  const chairBack = createErgonomicChairBackrestGeometry(0.47, 0.54, 0.02);
  const backFrame = createErgonomicBackFrameGeometry(0.47, 0.54, 0.015);
  const waterfallSeat = createWaterfallSeatCushionGeometry(0.49, 0.068, 0.46);
  const armrest = createCurvedChairArmrestGeometry(0.245, 0.074, 0.024);
  const sofaCushion = createSofaCushionGeometry(0.44, 0.135, 0.62);
  const tailoredBack = createTailoredBackCushionGeometry(0.44, 0.37, 0.125);
  const bottle = createBeverageBottleGeometry(0.03, 0.195);
  const can = createBeverageCanGeometry(0.032, 0.118);
  const mouse = createErgonomicMouseGeometry(0.062, 0.035, 0.108);

  for (const geo of [
    starBase,
    chairBack,
    backFrame,
    waterfallSeat,
    armrest,
    sofaCushion,
    tailoredBack,
    bottle,
    can,
    mouse,
  ]) {
    geo.computeBoundingBox();
    const box = geo.boundingBox!;
    assert.ok(geo.getAttribute('position').count > 48, 'office furniture geometry has sculpted beveled topology');
    assert.ok(geo.getAttribute('normal'), 'has normals');
    assert.ok(geo.getAttribute('uv'), 'has UVs');
    assert.ok(Number.isFinite(box.min.x) && Number.isFinite(box.max.y), 'has finite bounding box');
  }

  starBase.computeBoundingBox();
  assert.ok(Math.abs(starBase.boundingBox!.min.y) < 0.002, '5-star swivel base rests cleanly on y=0');
  chairBack.computeBoundingBox();
  assert.ok(Math.abs(chairBack.boundingBox!.min.y) < 0.002, 'Ergonomic chair backrest starts cleanly at y=0');
  bottle.computeBoundingBox();
  assert.ok(Math.abs(bottle.boundingBox!.min.y) < 0.002, 'Beverage bottle sits flush on y=0');
  can.computeBoundingBox();
  assert.ok(Math.abs(can.boundingBox!.min.y) < 0.002, 'Beverage can sits flush on y=0');
  mouse.computeBoundingBox();
  assert.ok(Math.abs(mouse.boundingBox!.min.y) < 0.002, 'Ergonomic mouse rests flush on y=0');
});

test('Modern Chase Bank bullion and octagon emblem bar geometries build bounded meshes', () => {
  const bullion = createGoldBullionBarGeometry(0.068, 0.036, 0.155);
  bullion.computeBoundingBox();
  const bBox = bullion.boundingBox!;
  assert.ok(bullion.getAttribute('position').count > 48, 'bullion bar has beveled trapezoidal topology');
  assert.ok(bullion.getAttribute('normal') && bullion.getAttribute('uv'));
  assert.ok(Math.abs(bBox.min.y) < 0.002, 'Gold bullion bar sits flush on y=0');

  const octBar = createChaseOctagonBarGeometry(0.18, 0.064, 0.022);
  octBar.computeBoundingBox();
  assert.ok(octBar.getAttribute('position').count > 36, 'Chase octagon wedge bar has extruded beveled topology');
  assert.ok(octBar.getAttribute('normal') && octBar.getAttribute('uv'));

  const lampShade = createCurvedBankerLampShadeGeometry(0.22, 0.068, 0.11, 0.005);
  const depositPouch = createZippedDepositPouchGeometry(0.22, 0.056, 0.17, 7);
  const coinSack = createCinchedCoinSackGeometry(0.19, 0.14, 0.22, 3);
  const keyboard = createSculptedKeyboardGeometry(0.32, 0.018, 0.11);
  const printer = createSculptedPrinterBodyGeometry(0.125, 0.095, 0.14);
  const sconceHood = createArchSconceHoodGeometry(0.20, 0.036, 0.056);
  for (const [label, geo] of [
    ['Banker lamp shade', lampShade],
    ['Zipped deposit pouch', depositPouch],
    ['Cinched coin sack', coinSack],
    ['Sculpted keyboard', keyboard],
    ['Thermal POS printer body', printer],
    ['Arch sconce hood', sconceHood],
  ] as const) {
    geo.computeBoundingBox();
    const box = geo.boundingBox!;
    assert.ok(geo.getAttribute('position').count > 96, `${label} has sculpted multi-segment topology`);
    assert.ok(geo.getAttribute('normal') && geo.getAttribute('uv'), `${label} has normals and UVs`);
    assert.ok(Number.isFinite(box.min.x) && Number.isFinite(box.max.y), `${label} has finite bounding box`);
    assert.ok(Math.abs(box.min.y) < 0.002, `${label} sits flush on y=0`);
  }
});

test('ergonomic handset arch, tapered lever handle, and pistol grip geometries build bounded meshes', () => {
  const handsetArch = createPhoneHandsetArchGeometry(0.114, 0.022, 0.011);
  const leverHandle = createTaperedLeverHandleGeometry(0.078, 0.018, 0.011, 0.012);
  const pistolGrip = createPistolGripGeometry(0.095, 0.034, 0.028);

  for (const [label, geo] of [
    ['Phone handset arch', handsetArch],
    ['Tapered lever handle', leverHandle],
    ['Ergonomic pistol grip', pistolGrip],
  ] as const) {
    geo.computeBoundingBox();
    const box = geo.boundingBox!;
    assert.ok(geo.getAttribute('position').count > 48, `${label} has beveled/curved topology`);
    assert.ok(geo.getAttribute('normal') && geo.getAttribute('uv'), `${label} has normals and UVs`);
    assert.ok(Number.isFinite(box.min.x) && Number.isFinite(box.max.y) && Number.isFinite(box.max.z));
  }
  leverHandle.computeBoundingBox();
  assert.ok(leverHandle.boundingBox!.max.x > 0.06, 'Tapered lever arm extends along +X');
});



