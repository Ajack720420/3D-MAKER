import * as THREE from 'three';
import {
  addPart,
  buildBodyArmorProp,
  buildCamLockAssembly,
  buildCannabisJarProp,
  buildCompactPistolProp,
  buildGlassShardsCluster,
  buildGoldRingProp,
  buildGrenadeProp,
  buildWristwatchProp,
  createBeveledGlassPanelGeometry,
  ExplodablePartSpec,
  HingedPartSpec,
  BuiltDetroitAsset,
} from '../assetBuildHelpers';
import { finalizeBuiltDetroitAsset } from '../detroitAnimations';
import { DetroitAssetId, DetroitStudioOptions, DisplayInsertType } from '../detroitTypes';
import {
  createAngledWedgeHousingGeometry,
  createBeveledDecalCardGeometry,
  createBullnoseCountertopGeometry,
  createChamferedBoxGeometry,
  createCurvedPillowGeometry,
  createExtrudedLBracketGeometry,
  createHollowBeveledFrameGeometry,
  createJaggedPerimeterPaneGeometry,
  createLathedBeveledCylinder,
  createSculptedPistolCradleGeometry,
  createTubularHandleGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import {
  buildDslrCameraProp,
  buildOverEarHeadphonesProp,
  buildTabletProp,
  buildWirelessControllerProp,
} from './buildKit5PawnElectronics';
import { addCashBundle } from './buildKit9BackOffice';
import { addGoldBullionStack } from './buildKit10BankVaultAndTech';

/**
 * Builds an interchangeable display insert tray (Cannabis Jars / Pistols / Jewelry)
 * sized to drop cleanly into either the Dispensary Case or Pawn Counter.
 */
export function buildDisplayInsertTray(
  mats: DetroitMaterials,
  insertType: DisplayInsertType,
  width = 0.64,
  depth = 0.36,
  name = 'Removable_Display_Tray',
): THREE.Group {
  const tray = new THREE.Group();
  tray.name = name;

  // Beveled hardwood/anodized outer tray frame
  const baseGeo = createChamferedBoxGeometry(width, 0.022, depth, 0.004, 2);
  addPart(tray, baseGeo, mats.walnutWood, `${name}_WoodBase`, [0, 0.011, 0]);

  const linerMat = insertType === 'cannabis' ? mats.velvetEmerald : mats.velvetCharcoal;
  const linerGeo = createChamferedBoxGeometry(width - 0.024, 0.01, depth - 0.024, 0.002, 2);
  addPart(tray, linerGeo, linerMat, `${name}_VelvetLiner`, [0, 0.024, 0]);

  const contents = new THREE.Group();
  contents.name = 'Insert_Contents_Group';
  tray.add(contents);

  if (insertType === 'cannabis') {
    // Stepped deli display riser + 4 large wide-mouth Michigan dispensary Deli Weed Jars + tilted strain placard
    const riserGeo = createChamferedBoxGeometry(width - 0.05, 0.032, depth * 0.42, 0.003, 2);
    addPart(contents, riserGeo, mats.darkAnodizedMetal, 'Display_Riser_Step', [0, 0.042, -depth * 0.2]);

    const xs = [-width * 0.33, -width * 0.11, width * 0.11, width * 0.33];
    xs.forEach((jx, idx) => {
      const isBack = idx % 2 === 1;
      const jar = buildCannabisJarProp(
        mats,
        `Deli_Weed_Jar_${idx + 1}`,
        0.162,
        0.05,
        idx,
      );
      jar.position.set(jx, isBack ? 0.058 : 0.028, isBack ? -depth * 0.2 : depth * 0.18);
      jar.rotation.y = (idx - 1.5) * 0.12;
      contents.add(jar);
    });

    // Front counter sloped deli pricing placard (normalized [0..1] decal UVs)
    addPart(contents, createAngledWedgeHousingGeometry(0.118, 0.014, 0.036, 0.022, 0.003), mats.polymerBlack, 'Deli_Placard_Base', [0, 0.035, depth * 0.34]);
    addPart(contents, createBeveledDecalCardGeometry(0.112, 0.05, 0.004, 0.002), mats.deliPlacardMat, 'Deli_Placard_Card', [0, 0.056, depth * 0.34], [-0.38, 0, 0]);
  } else if (insertType === 'tactical') {
    // Tactical Pawn & Gun Store Tray: Level IV Plate Carrier Body Armor + M67 Frag, M84 Flashbang & M18 Smoke Grenades
    const vestStandGeo = createAngledWedgeHousingGeometry(0.24, 0.036, depth * 0.62, depth * 0.44, 0.007);
    addPart(contents, vestStandGeo, mats.polymerBlack, 'BodyArmor_Display_Wedge', [-width * 0.2, 0.044, -0.015]);

    const armor = buildBodyArmorProp(mats, 'Body_Armor_Carrier', 0.92);
    armor.position.set(-width * 0.2, 0.068, -0.015);
    armor.rotation.set(0.24, 0.06, 0);
    contents.add(armor);

    // Molded foam ordnance cradle on right half + 3 distinct tactical grenades
    addPart(
      contents,
      createChamferedBoxGeometry(width * 0.36, 0.018, depth * 0.56, 0.006, 3),
      mats.darkAnodizedMetal,
      'Ordnance_Foam_Cradle',
      [width * 0.23, 0.038, -0.028],
    );

    const frag = buildGrenadeProp(mats, 'Tactical_Grenade_Frag_M67', 'frag');
    frag.position.set(width * 0.135, 0.047, 0.018);
    frag.rotation.y = 0.42;
    contents.add(frag);

    const flash = buildGrenadeProp(mats, 'Tactical_Grenade_Flashbang_M84', 'flashbang');
    flash.position.set(width * 0.235, 0.047, -0.048);
    flash.rotation.y = -0.32;
    contents.add(flash);

    const smoke = buildGrenadeProp(mats, 'Tactical_Grenade_Smoke_M18', 'smoke');
    smoke.position.set(width * 0.34, 0.047, -0.015);
    smoke.rotation.y = -0.58;
    contents.add(smoke);

    // Front counter sloped tactical surplus pricing placard
    addPart(contents, createAngledWedgeHousingGeometry(0.118, 0.014, 0.036, 0.022, 0.003), mats.polymerBlack, 'Tactical_Placard_Base', [width * 0.23, 0.035, depth * 0.34]);
    addPart(contents, createBeveledDecalCardGeometry(0.112, 0.05, 0.004, 0.002), mats.tacticalPlacardMat, 'Tactical_Placard_Card', [width * 0.23, 0.056, depth * 0.34], [-0.38, 0, 0]);
  } else if (insertType === 'pistols') {
    // Angled gun-shop cradle rail + sculpted Y-cradle trigger-guard pedestals + 3 removable compact pistols
    const railGeo = createAngledWedgeHousingGeometry(width - 0.06, 0.016, 0.034, 0.022, 0.004);
    addPart(contents, railGeo, mats.polymerBlack, 'Pistol_Cradle_Rail', [0, 0.036, -0.045]);

    const xs = [-width * 0.3, 0, width * 0.3];
    const variants: Array<'nitride' | 'two-tone' | 'tactical'> = ['nitride', 'two-tone', 'tactical'];
    const standGeo = createSculptedPistolCradleGeometry(0.026, 0.044, 0.03);
    xs.forEach((px, idx) => {
      addPart(contents, standGeo, mats.darkAnodizedMetal, `Pistol_Stand_${idx + 1}`, [px, 0.048, -0.02]);
      const pistol = buildCompactPistolProp(mats, `Pistol_Prop_${idx + 1}`, variants[idx]);
      pistol.position.set(px, 0.034, 0.018);
      pistol.rotation.set(-0.22, 0.44, 0.04);
      contents.add(pistol);
    });
  } else if (insertType === 'electronics') {
    // Pawn Shop Electronics Velvet Tray: Pro Tablet + Stylus on angled wedge, DSLR Camera + 24-70mm Lens, Wireless Gamepad & Compact Headphones + Price Card
    const riserGeo = createAngledWedgeHousingGeometry(0.24, 0.022, 0.14, 0.09, 0.004);
    addPart(contents, riserGeo, mats.polymerBlack, 'Tablet_Riser_Stand', [-width * 0.25, 0.036, -0.045]);

    const tablet = buildTabletProp(mats, 'Display_ProTablet', 0.21, 0.15, true, true);
    tablet.position.set(-width * 0.25, 0.105, -0.018);
    tablet.rotation.set(-0.46, 0.12, 0);
    contents.add(tablet);

    const pad = buildWirelessControllerProp(mats, 'Display_Wireless_Gamepad', 'white', 0.85, true);
    pad.position.set(-width * 0.24, 0.028, depth * 0.22);
    pad.rotation.set(0.16, 0.22, 0);
    contents.add(pad);

    const dslr = buildDslrCameraProp(mats, 'Display_DSLR_Camera', 0.82, false);
    dslr.position.set(width * 0.11, 0.029, -0.025);
    dslr.rotation.y = 0.28;
    contents.add(dslr);

    const headphones = buildOverEarHeadphonesProp(mats, 'Display_Headphones', 0.68);
    headphones.position.set(width * 0.34, 0.029, -0.035);
    headphones.rotation.y = -0.35;
    contents.add(headphones);

    addPart(contents, createAngledWedgeHousingGeometry(0.116, 0.014, 0.036, 0.022, 0.003), mats.polymerBlack, 'Electronics_Placard_Base', [width * 0.22, 0.035, depth * 0.34]);
    addPart(contents, createBeveledDecalCardGeometry(0.11, 0.048, 0.004, 0.002), mats.pawnElectronicsPlacardMat, 'Electronics_Placard_Card', [width * 0.22, 0.056, depth * 0.34], [-0.38, 0, 0]);
  } else if (insertType === 'luxury') {
    // Luxury Vault Pawn Tray: 24K Gold Bullion Ingot Pyramid + Twin $10K Cash Bundles + Hinged Jewel Ring Box + Chronograph Watch on Pillow + Placard
    addPart(contents, createChamferedBoxGeometry(0.22, 0.014, depth * 0.62, 0.004, 2), mats.velvetEmerald, 'Luxury_Bullion_Pad', [-width * 0.24, 0.033, -0.025]);
    addGoldBullionStack(contents, mats.goldBullionBar, 'Luxury_GoldBullion_Pyramid', [-width * 0.24, 0.039, -0.042], [0, 0.14, 0]);

    // Twin strapped $10K cash stacks stacked neatly beside the bullion
    addCashBundle(contents, mats, 'Luxury_CashStack_1', [-width * 0.24, 0.047, 0.068], [0, -0.06, 0]);
    addCashBundle(contents, mats, 'Luxury_CashStack_2', [-width * 0.24, 0.063, 0.066], [0, 0.04, 0]);

    // Open emerald velvet solitaire ring coffret in center bay
    addPart(contents, createChamferedBoxGeometry(0.088, 0.026, 0.082, 0.004, 2), mats.velvetEmerald, 'JewelBox_Base', [0.015, 0.041, -0.028]);
    const jLidHinge = new THREE.Group();
    jLidHinge.name = 'JewelBox_OpenLid';
    jLidHinge.position.set(0.015, 0.052, -0.067);
    jLidHinge.rotation.x = -1.05;
    addPart(jLidHinge, createChamferedBoxGeometry(0.088, 0.012, 0.080, 0.003, 2), mats.velvetEmerald, 'JewelBox_LidShell', [0, 0.005, 0.038]);
    contents.add(jLidHinge);
    const solitaire = buildGoldRingProp(mats, 'Luxury_Solitaire_Ring', 1.24);
    solitaire.position.set(0.015, 0.052, -0.024);
    solitaire.rotation.x = 0.28;
    contents.add(solitaire);

    // Brushed gold chronograph watch on plush velvet pillow (right bay)
    const watchPillow = createCurvedPillowGeometry(0.082, 0.038, 0.078);
    addPart(contents, watchPillow, mats.velvetCharcoal, 'Luxury_Watch_Pillow', [width * 0.29, 0.044, -0.025]);
    const chrono = buildWristwatchProp(mats, 'Luxury_Gold_Chronograph', true, 1.12);
    chrono.position.set(width * 0.29, 0.036, -0.025);
    chrono.rotation.set(0.38, -0.18, 0);
    contents.add(chrono);

    // Front counter sloped bullion/vault pricing placard
    addPart(contents, createAngledWedgeHousingGeometry(0.118, 0.014, 0.036, 0.022, 0.003), mats.polymerBlack, 'Luxury_Placard_Base', [width * 0.22, 0.035, depth * 0.34]);
    addPart(contents, createBeveledDecalCardGeometry(0.112, 0.05, 0.004, 0.002), mats.luxuryPlacardMat, 'Luxury_Placard_Card', [width * 0.22, 0.056, depth * 0.34], [-0.38, 0, 0]);
  } else {
    // Jewelry insert: contoured ring rolls + curved plush wristwatch pillows
    const ringPadGeo = createChamferedBoxGeometry(width * 0.46, 0.022, depth - 0.07, 0.008, 3);
    addPart(contents, ringPadGeo, mats.velvetCharcoal, 'Ring_Roll_Pad', [-width * 0.22, 0.034, 0]);

    for (let r = 0; r < 4; r++) {
      const ring = buildGoldRingProp(mats, `Display_Ring_${r + 1}`, 1.15);
      ring.position.set(
        -width * 0.34 + (r % 2) * 0.11,
        0.044,
        r < 2 ? -0.055 : 0.055,
      );
      ring.rotation.x = 0.25;
      contents.add(ring);
    }

    const cushionGeo = createCurvedPillowGeometry(0.076, 0.036, 0.072);
    for (let w = 0; w < 2; w++) {
      const wx = width * 0.14 + w * 0.14;
      addPart(contents, cushionGeo, mats.velvetCharcoal, `Watch_Cushion_${w + 1}`, [wx, 0.044, 0]);
      const watch = buildWristwatchProp(mats, `Display_Watch_${w + 1}`, w === 1, 1.08);
      watch.position.set(wx, 0.036, 0);
      watch.rotation.x = 0.38;
      contents.add(watch);
    }
  }

  return tray;
}

function buildDispensaryCounterCase(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit1_01_Dispensary_CounterCase';

  const W = 0.74;
  const H = 0.36;
  const D = 0.44;
  const postT = 0.026;

  // 1. Base Plinth & Rubber Feet
  const baseGroup = new THREE.Group();
  baseGroup.name = 'Frame_Base_Assembly';
  const plinthGeo = createChamferedBoxGeometry(W, 0.044, D, 0.006, 2);
  addPart(baseGroup, plinthGeo, mats.darkAnodizedMetal, 'CounterCase_BasePlinth', [0, 0.026, 0]);

  const deckGeo = createChamferedBoxGeometry(W - 0.04, 0.012, D - 0.04, 0.003, 2);
  addPart(baseGroup, deckGeo, mats.brushedAluminum, 'CounterCase_InteriorDeck', [0, 0.05, 0]);

  // 4 rounded rubber feet
  const footGeo = createLathedBeveledCylinder(0.019, 0.009, 0.002, 18);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(
        baseGroup,
        footGeo,
        mats.rubberGasket,
        `Rubber_Foot_${sx > 0 ? 'R' : 'L'}${sz > 0 ? 'F' : 'B'}`,
        [sx * (W * 0.5 - 0.036), 0, sz * (D * 0.5 - 0.036)],
      );
    }
  }

  // 4 beveled corner posts + cast L-angle corner gusset caps + horizontal rails
  const postGeo = createChamferedBoxGeometry(postT, H - 0.06, postT, 0.0055, 3);
  const gussetGeo = createExtrudedLBracketGeometry(0.038, 0.038, 0.005, 0.055, 0.008, 0.0015);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(
        baseGroup,
        postGeo,
        mats.darkAnodizedMetal,
        `Frame_Post_${sx > 0 ? 'R' : 'L'}${sz > 0 ? 'F' : 'B'}`,
        [sx * (W * 0.5 - postT * 0.5), H * 0.5 + 0.014, sz * (D * 0.5 - postT * 0.5)],
      );
      const rotY = sx > 0 && sz < 0 ? 0 : sx > 0 && sz > 0 ? -Math.PI * 0.5 : sx < 0 && sz > 0 ? Math.PI : Math.PI * 0.5;
      addPart(
        baseGroup,
        gussetGeo,
        mats.brushedAluminum,
        `Corner_Gusset_${sx > 0 ? 'R' : 'L'}${sz > 0 ? 'F' : 'B'}`,
        [sx * (W * 0.5 + 0.002), H - 0.028, sz * (D * 0.5 + 0.002)],
        [0, rotY, 0],
      );
    }
  }

  const topRailZGeo = createChamferedBoxGeometry(W, postT, postT, 0.0055, 3);
  addPart(baseGroup, topRailZGeo, mats.darkAnodizedMetal, 'Top_Rail_Front', [0, H - postT * 0.5, D * 0.5 - postT * 0.5]);
  addPart(baseGroup, topRailZGeo, mats.darkAnodizedMetal, 'Top_Rail_Rear', [0, H - postT * 0.5, -D * 0.5 + postT * 0.5]);

  const sideRailGeo = createChamferedBoxGeometry(postT, postT, D - postT * 2, 0.0055, 3);
  addPart(baseGroup, sideRailGeo, mats.darkAnodizedMetal, 'Top_Rail_Left', [-W * 0.5 + postT * 0.5, H - postT * 0.5, 0]);
  addPart(baseGroup, sideRailGeo, mats.darkAnodizedMetal, 'Top_Rail_Right', [W * 0.5 - postT * 0.5, H - postT * 0.5, 0]);

  root.add(baseGroup);

  // 2. Separate Tempered Glass Panels (Front, Left, Right)
  const frontGlass = addPart(
    root,
    createBeveledGlassPanelGeometry(W - postT * 2 + 0.004, H - 0.08, 0.006, 0.002),
    mats.temperedGlass,
    'Glass_Panel_Front',
    [0, H * 0.5 + 0.012, D * 0.5 - postT * 0.5],
    [0, 0, 0],
    false,
    false,
  );
  const leftGlass = addPart(
    root,
    createBeveledGlassPanelGeometry(D - postT * 2 + 0.004, H - 0.08, 0.006, 0.002),
    mats.temperedGlass,
    'Glass_Panel_Left',
    [-W * 0.5 + postT * 0.5, H * 0.5 + 0.012, 0],
    [0, Math.PI * 0.5, 0],
    false,
    false,
  );
  const rightGlass = addPart(
    root,
    createBeveledGlassPanelGeometry(D - postT * 2 + 0.004, H - 0.08, 0.006, 0.002),
    mats.temperedGlass,
    'Glass_Panel_Right',
    [W * 0.5 - postT * 0.5, H * 0.5 + 0.012, 0],
    [0, Math.PI * 0.5, 0],
    false,
    false,
  );

  // 3. Hinged Top Access Lid (Pivot at rear rail so lid swings UPWARD cleanly)
  const lidHinge = new THREE.Group();
  lidHinge.name = 'Lid_Hinge_Pivot';
  const hingeY = H - postT * 0.4;
  const rearHingeZ = -D * 0.5 + postT * 0.5;
  lidHinge.position.set(0, hingeY, rearHingeZ);

  const lidFrameGeo = createHollowBeveledFrameGeometry(W - 0.012, D - 0.012, 0.02, 0.028, 0.003, 0.006);
  lidFrameGeo.rotateX(Math.PI * 0.5);
  addPart(lidHinge, lidFrameGeo, mats.brushedAluminum, 'Lid_Metal_Frame', [0, 0.012, D * 0.5 - postT * 0.5]);

  const lidGlassGeo = createBeveledGlassPanelGeometry(W - 0.06, D - 0.06, 0.006, 0.002);
  lidGlassGeo.rotateX(Math.PI * 0.5);
  addPart(
    lidHinge,
    lidGlassGeo,
    mats.temperedGlass,
    'Lid_Glass_Panel',
    [0, 0.013, D * 0.5 - postT * 0.5],
    [0, 0, 0],
    false,
    false,
  );

  // Front brass cam lock on the lid latch lip
  const lockAsm = buildCamLockAssembly(mats, 'Lock_Cylinder', 0.011, 0.016);
  lockAsm.position.set(0, 0.012, D - postT * 1.1);
  lidHinge.add(lockAsm);

  // Rear vertical glass panel
  addPart(
    root,
    createBeveledGlassPanelGeometry(W - postT * 2 + 0.004, H - 0.08, 0.006, 0.002),
    mats.temperedGlass,
    'Glass_Panel_Rear',
    [0, H * 0.5 + 0.012, -D * 0.5 + postT * 0.5],
    [0, 0, 0],
    false,
    false,
  );

  root.add(lidHinge);
  hingedSet.add(lidHinge);
  hingedParts.push({
    group: lidHinge,
    axis: 'x',
    closedRad: 0,
    openRad: -0.96,
    closedPos: lidHinge.position.clone(),
  });

  // 4. Removable Display Tray Inside
  const tray = buildDisplayInsertTray(mats, options.insertType, W - 0.1, D - 0.1, 'Removable_Display_Tray');
  tray.position.set(0, 0.056, 0);
  root.add(tray);

  explodableParts.push(
    { object: lidHinge, restPos: lidHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0.24, 0) },
    { object: frontGlass, restPos: frontGlass.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.16) },
    { object: leftGlass, restPos: leftGlass.position.clone(), explodeOffset: new THREE.Vector3(-0.16, 0, 0) },
    { object: rightGlass, restPos: rightGlass.position.clone(), explodeOffset: new THREE.Vector3(0.16, 0, 0) },
    { object: tray, restPos: tray.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, -0.18) },
  );

  return root;
}

function buildPawnDisplayCounter(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  forceBreakableStates: boolean,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
  isBlackTheme = false,
): THREE.Group {
  const root = new THREE.Group();
  const state = forceBreakableStates ? options.caseState : options.doorOpen ? 'open' : 'intact';
  root.name = isBlackTheme
    ? 'Kit1_143_Black_DisplayCounter'
    : forceBreakableStates
      ? `Kit1_04_Pawn_Counter_${state}`
      : 'Kit1_02_Pawn_DisplayCounter';

  const W = 1.52;
  const baseH = 0.62;
  const vitrineH = 0.36;
  const totalH = baseH + vitrineH;
  const D = 0.62;

  // Color-flipped theme palette: #02 uses walnut + dark anodized trim + silver aluminum vitrine;
  // #143 flips to sleek matte-black carcass/shaker panels + gunmetal trim + black anodized vitrine with brass corner gussets.
  const cabinetBodyMat = isBlackTheme ? mats.polymerBlack : mats.walnutWood;
  const cabinetTrimMat = isBlackTheme ? mats.gunRackCharcoalSteel : mats.darkAnodizedMetal;
  const cabinetShakerMat = isBlackTheme ? mats.gunNitrideBlack : mats.walnutWood;
  const cabinetCornerMat = isBlackTheme ? mats.gunNitrideBlack : mats.darkAnodizedMetal;
  const drawerPullMat = isBlackTheme ? mats.brassLock : mats.brushedAluminum;
  const deckMat = isBlackTheme ? mats.gunRackCharcoalSteel : mats.darkAnodizedMetal;
  const vitrineFrameMat = isBlackTheme ? mats.gunNitrideBlack : mats.brushedAluminum;
  const vitrineBracketMat = isBlackTheme ? mats.brassLock : mats.darkAnodizedMetal;

  // 1. Lower Cabinet Base with Recessed Toe-Kick & Rear Drawers
  const baseGroup = new THREE.Group();
  baseGroup.name = 'Counter_Cabinet_Base';

  const kickGeo = createChamferedBoxGeometry(W - 0.06, 0.075, D - 0.08, 0.005, 2);
  addPart(baseGroup, kickGeo, isBlackTheme ? mats.rubberGasket : mats.polymerBlack, 'Cabinet_ToeKick', [0, 0.0375, 0]);

  const mainCarcassGeo = createChamferedBoxGeometry(W, baseH - 0.08, D, 0.01, 3);
  addPart(baseGroup, mainCarcassGeo, cabinetBodyMat, 'Cabinet_MainBody', [0, 0.075 + (baseH - 0.08) * 0.5, 0]);

  // Decorative mitered shaker panels + perimeter trim + L-corner protectors
  const trimBezelGeo = createHollowBeveledFrameGeometry(W - 0.06, baseH - 0.16, 0.018, 0.04, 0.004, 0.01);
  addPart(baseGroup, trimBezelGeo, cabinetTrimMat, 'Cabinet_FrontTrim', [0, 0.075 + (baseH - 0.08) * 0.5, D * 0.5 + 0.004]);
  const shakerGeo = createHollowBeveledFrameGeometry(W * 0.42, baseH - 0.24, 0.012, 0.032, 0.003, 0.008);
  for (const sx of [-1, 1]) {
    addPart(baseGroup, shakerGeo, cabinetShakerMat, `Cabinet_ShakerPanel_${sx > 0 ? 'R' : 'L'}`, [sx * W * 0.23, 0.075 + (baseH - 0.08) * 0.5, D * 0.5 + 0.005]);
  }
  const cabCornerGeo = createExtrudedLBracketGeometry(0.032, 0.032, 0.005, baseH - 0.09, 0.008, 0.0015);
  for (const sx of [-1, 1]) {
    const rotY = sx > 0 ? -Math.PI * 0.5 : Math.PI;
    addPart(baseGroup, cabCornerGeo, cabinetCornerMat, `Cabinet_CornerGuard_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 + 0.002), 0.075 + (baseH - 0.08) * 0.5, D * 0.5 + 0.002], [0, rotY, 0]);
  }

  // 2 Rear storage drawers with tubular pulls
  for (const sx of [-1, 1]) {
    const drawerGeo = createChamferedBoxGeometry(W * 0.44, 0.19, 0.022, 0.005, 3);
    addPart(baseGroup, drawerGeo, cabinetBodyMat, `Rear_Drawer_${sx < 0 ? 'L' : 'R'}`, [sx * W * 0.24, 0.44, -D * 0.5 - 0.008]);
    const pullGeo = createTubularHandleGeometry(0.16, 0.026, 0.005);
    pullGeo.rotateY(Math.PI);
    addPart(baseGroup, pullGeo, drawerPullMat, `Drawer_Handle_${sx < 0 ? 'L' : 'R'}`, [sx * W * 0.24, 0.44, -D * 0.5 - 0.018]);
  }

  // Rolled bullnose upper vitrine floor deck
  const deckGeo = createBullnoseCountertopGeometry(W + 0.024, 0.026, D + 0.032, 0.0);
  addPart(baseGroup, deckGeo, deckMat, 'Vitrine_Deck_Platform', [0, baseH, 0.008]);

  root.add(baseGroup);

  // 2. Upper Vitrine Metal Frame (Intact vs Smashed bent rails + cast L-corner gussets!)
  const frameGroup = new THREE.Group();
  frameGroup.name = state === 'smashed' ? 'Vitrine_Frame_Smashed' : 'Vitrine_Metal_Frame';
  const postT = 0.03;
  const postH = vitrineH - 0.02;

  const postGeo = createChamferedBoxGeometry(postT, postH, postT, 0.006, 3);
  const vitrineGusset = createExtrudedLBracketGeometry(0.044, 0.044, 0.0055, 0.062, 0.01, 0.0015);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bend = state === 'smashed' && sx === 1 && sz === 1 ? 0.06 : 0;
      addPart(
        frameGroup,
        postGeo,
        vitrineFrameMat,
        `Vitrine_Post_${sx > 0 ? 'R' : 'L'}${sz > 0 ? 'F' : 'B'}`,
        [sx * (W * 0.5 - postT * 0.5), baseH + postH * 0.5 + 0.006, sz * (D * 0.5 - postT * 0.5)],
        [bend, 0, -bend * 0.8],
      );
      if (bend === 0) {
        const rotY = sx > 0 && sz < 0 ? 0 : sx > 0 && sz > 0 ? -Math.PI * 0.5 : sx < 0 && sz > 0 ? Math.PI : Math.PI * 0.5;
        addPart(
          frameGroup,
          vitrineGusset,
          vitrineBracketMat,
          `Vitrine_CornerBracket_${sx > 0 ? 'R' : 'L'}${sz > 0 ? 'F' : 'B'}`,
          [sx * (W * 0.5 + 0.002), totalH - 0.032, sz * (D * 0.5 + 0.002)],
          [0, rotY, 0],
        );
      }
    }
  }

  // Top perimeter metal rails
  const longRailGeo = createChamferedBoxGeometry(W, postT, postT, 0.004, 2);
  const frontTopRail = addPart(
    frameGroup,
    longRailGeo,
    vitrineFrameMat,
    'Vitrine_TopRail_Front',
    [0, totalH - postT * 0.5 - (state === 'smashed' ? 0.025 : 0), D * 0.5 - postT * 0.5],
    [state === 'smashed' ? 0.06 : 0, 0, state === 'smashed' ? -0.045 : 0],
  );
  if (state === 'smashed') {
    frontTopRail.position.x += 0.015;
  }
  addPart(
    frameGroup,
    longRailGeo,
    vitrineFrameMat,
    'Vitrine_TopRail_Rear',
    [0, totalH - postT * 0.5, -D * 0.5 + postT * 0.5],
  );

  const sideRailGeo = createChamferedBoxGeometry(postT, postT, D - postT * 2, 0.004, 2);
  addPart(frameGroup, sideRailGeo, vitrineFrameMat, 'Vitrine_TopRail_Left', [-W * 0.5 + postT * 0.5, totalH - postT * 0.5, 0]);
  addPart(frameGroup, sideRailGeo, vitrineFrameMat, 'Vitrine_TopRail_Right', [W * 0.5 - postT * 0.5, totalH - postT * 0.5, 0]);

  root.add(frameGroup);

  // 3. Glass Panels (Intact vs Smashed jagged stubs + shards)
  const glassGroup = new THREE.Group();
  glassGroup.name = state === 'smashed' ? 'Broken_Glass_Stubs' : 'Glass_Panels_Intact';

  const vMidY = baseH + vitrineH * 0.5;
  if (state === 'smashed') {
    // Jagged remaining perimeter shards in front and top channels
    const frontStub = createJaggedPerimeterPaneGeometry(W - postT * 2, vitrineH - 0.04, 0.007, 'bottom', 401);
    addPart(glassGroup, frontStub, mats.smashedGlassEdge, 'Smashed_Front_Stub_Bot', [0, vMidY, D * 0.5 - postT * 0.5], [0, 0, 0], false, false);

    const topStubL = createJaggedPerimeterPaneGeometry(W - postT * 2, D - postT * 2, 0.007, 'left', 402);
    topStubL.rotateX(Math.PI * 0.5);
    addPart(glassGroup, topStubL, mats.smashedGlassEdge, 'Smashed_Top_Stub_Left', [0, totalH - postT * 0.5, 0], [0, 0, 0], false, false);

    // Side panels cracked/intact
    addPart(
      glassGroup,
      createBeveledGlassPanelGeometry(D - postT * 2, vitrineH - 0.04, 0.007, 0.002),
      mats.temperedGlass,
      'Glass_Panel_Left',
      [-W * 0.5 + postT * 0.5, vMidY, 0],
      [0, Math.PI * 0.5, 0],
      false,
      false,
    );
    addPart(
      glassGroup,
      createJaggedPerimeterPaneGeometry(D - postT * 2, vitrineH - 0.04, 0.007, 'bottom', 405),
      mats.smashedGlassEdge,
      'Smashed_Right_Stub',
      [W * 0.5 - postT * 0.5, vMidY, 0],
      [0, Math.PI * 0.5, 0],
      false,
      false,
    );

    // Reusable glass fragments scattered inside deck & on the floor in front
    const deckShards = buildGlassShardsCluster(mats, 'Glass_Fragments_Deck', 8, 1.15, 0.42, 412);
    deckShards.position.set(0.08, baseH + 0.012, 0.04);
    root.add(deckShards);

    const floorShards = buildGlassShardsCluster(mats, 'Glass_Fragments_Cluster', 10, 1.35, 0.45, 429);
    floorShards.position.set(0.05, 0, D * 0.5 + 0.24);
    root.add(floorShards);
  } else {
    addPart(
      glassGroup,
      createBeveledGlassPanelGeometry(W - postT * 2, vitrineH - 0.04, 0.007, 0.002),
      mats.temperedGlass,
      'Glass_Panel_Front',
      [0, vMidY, D * 0.5 - postT * 0.5],
      [0, 0, 0],
      false,
      false,
    );
    const topGlassGeo = createBeveledGlassPanelGeometry(W - postT * 2, D - postT * 2, 0.007, 0.002);
    topGlassGeo.rotateX(Math.PI * 0.5);
    addPart(glassGroup, topGlassGeo, mats.temperedGlass, 'Glass_Panel_Top', [0, totalH - postT * 0.5, 0], [0, 0, 0], false, false);
    addPart(
      glassGroup,
      createBeveledGlassPanelGeometry(D - postT * 2, vitrineH - 0.04, 0.007, 0.002),
      mats.temperedGlass,
      'Glass_Panel_Left',
      [-W * 0.5 + postT * 0.5, vMidY, 0],
      [0, Math.PI * 0.5, 0],
      false,
      false,
    );
    addPart(
      glassGroup,
      createBeveledGlassPanelGeometry(D - postT * 2, vitrineH - 0.04, 0.007, 0.002),
      mats.temperedGlass,
      'Glass_Panel_Right',
      [W * 0.5 - postT * 0.5, vMidY, 0],
      [0, Math.PI * 0.5, 0],
      false,
      false,
    );
  }
  root.add(glassGroup);

  // 4. Twin Rear Hinged Access Doors + Brass Lock
  const doorW = (W - postT * 2) * 0.495;
  const doorH = vitrineH - 0.045;
  const rearZ = -D * 0.5 + postT * 0.5;

  const doorL = new THREE.Group();
  doorL.name = 'Door_Left_Hinge';
  doorL.position.set(-(W * 0.5 - postT), vMidY, rearZ);
  const doorFrameL = createHollowBeveledFrameGeometry(doorW, doorH, 0.016, 0.022, 0.0025, 0.004);
  addPart(doorL, doorFrameL, vitrineFrameMat, 'Door_Left_Frame', [doorW * 0.5, 0, 0]);
  addPart(
    doorL,
    createBeveledGlassPanelGeometry(doorW - 0.036, doorH - 0.036, 0.005, 0.002),
    mats.temperedGlass,
    'Door_Left_Glass',
    [doorW * 0.5, 0, 0],
    [0, 0, 0],
    false,
    false,
  );
  const lockAsm = buildCamLockAssembly(mats, 'Lock_Assembly', 0.011, 0.016);
  lockAsm.position.set(doorW - 0.028, 0, -0.01);
  lockAsm.rotation.y = Math.PI;
  doorL.add(lockAsm);
  root.add(doorL);

  const doorR = new THREE.Group();
  doorR.name = 'Door_Right_Hinge';
  doorR.position.set(W * 0.5 - postT, vMidY, rearZ);
  const doorFrameR = createHollowBeveledFrameGeometry(doorW, doorH, 0.016, 0.022, 0.0025, 0.004);
  addPart(doorR, doorFrameR, vitrineFrameMat, 'Door_Right_Frame', [-doorW * 0.5, 0, 0]);
  addPart(
    doorR,
    createBeveledGlassPanelGeometry(doorW - 0.036, doorH - 0.036, 0.005, 0.002),
    mats.temperedGlass,
    'Door_Right_Glass',
    [-doorW * 0.5, 0, 0],
    [0, 0, 0],
    false,
    false,
  );
  root.add(doorR);

  hingedSet.add(doorL);
  hingedSet.add(doorR);
  hingedParts.push(
    { group: doorL, axis: 'y', closedRad: 0, openRad: 1.32, closedPos: doorL.position.clone() },
    { group: doorR, axis: 'y', closedRad: 0, openRad: -1.32, closedPos: doorR.position.clone() },
  );

  if (state === 'open') {
    doorL.rotation.y = 1.32;
    doorR.rotation.y = -1.32;
  }

  // 5. Removable Interior Trays (#02 defaults to Body Armor + Pistols; #143 Black Display defaults to 24K Bullion/Cash/Jewels + Luxury Electronics)
  const primaryInsert: DisplayInsertType = isBlackTheme
    ? options.insertType === 'cannabis'
      ? 'luxury'
      : options.insertType
    : options.insertType === 'cannabis'
      ? 'tactical'
      : options.insertType;
  const trayL = buildDisplayInsertTray(mats, primaryInsert, 0.64, 0.42, 'Removable_Tray_Left');
  trayL.position.set(-0.36, baseH + 0.014, state === 'open' ? -0.14 : state === 'smashed' ? 0.04 : 0);
  if (state === 'smashed') trayL.rotation.y = 0.08;
  root.add(trayL);

  const secondaryInsert: DisplayInsertType = isBlackTheme
    ? primaryInsert === 'electronics'
      ? 'luxury'
      : primaryInsert === 'luxury'
        ? 'electronics'
        : primaryInsert === 'jewelry'
          ? 'luxury'
          : 'electronics'
    : primaryInsert === 'pistols'
      ? 'tactical'
      : 'pistols';
  const trayR = buildDisplayInsertTray(mats, secondaryInsert, 0.64, 0.42, 'Removable_Tray_Right');
  trayR.position.set(0.36, baseH + 0.014, 0);
  root.add(trayR);

  explodableParts.push(
    { object: frameGroup, restPos: frameGroup.position.clone(), explodeOffset: new THREE.Vector3(0, 0.22, 0) },
    { object: glassGroup, restPos: glassGroup.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0.22) },
    { object: doorL, restPos: doorL.position.clone(), explodeOffset: new THREE.Vector3(-0.18, 0.05, -0.22) },
    { object: doorR, restPos: doorR.position.clone(), explodeOffset: new THREE.Vector3(0.18, 0.05, -0.22) },
    { object: trayL, restPos: trayL.position.clone(), explodeOffset: new THREE.Vector3(-0.1, 0.16, 0) },
    { object: trayR, restPos: trayR.position.clone(), explodeOffset: new THREE.Vector3(0.1, 0.16, 0) },
  );

  return root;
}

export function buildKit1Asset(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
): BuiltDetroitAsset {
  const hingedParts: HingedPartSpec[] = [];
  const explodableParts: ExplodablePartSpec[] = [];
  const hingedSet = new Set<THREE.Object3D>();

  let root: THREE.Group;

  if (assetId === 'kit1_01_dispensary_counter_case') {
    root = buildDispensaryCounterCase(mats, options, hingedParts, explodableParts, hingedSet);
  } else if (assetId === 'kit1_03_display_inserts') {
    root = new THREE.Group();
    root.name = `Kit1_03_Display_Insert_${options.insertType}`;
    const tray = buildDisplayInsertTray(mats, options.insertType, 0.68, 0.4, 'Insert_Tray_Assembly');
    root.add(tray);
    for (const child of tray.children) {
      explodableParts.push({
        object: child,
        restPos: child.position.clone(),
        explodeOffset: new THREE.Vector3(0, child.name.includes('Contents') ? 0.12 : 0.03, 0),
      });
    }
  } else if (assetId === 'kit1_04_pawn_case_states') {
    root = buildPawnDisplayCounter(mats, options, true, hingedParts, explodableParts, hingedSet, false);
  } else if (assetId === 'kit1_143_black_display_counter') {
    root = buildPawnDisplayCounter(mats, options, false, hingedParts, explodableParts, hingedSet, true);
  } else {
    root = buildPawnDisplayCounter(mats, options, false, hingedParts, explodableParts, hingedSet, false);
  }

  return finalizeBuiltDetroitAsset(assetId, root, hingedParts, explodableParts, hingedSet);
}
