import * as THREE from 'three';
import {
  addPart,
  buildCamLockAssembly,
  buildCompactPistolProp,
  buildGoldRingProp,
  buildHexBolt,
  buildWristwatchProp,
  ExplodablePartSpec,
  HingedPartSpec,
} from '../assetBuildHelpers';
import { DetroitStudioOptions } from '../detroitTypes';
import {
  createBeveledDecalCardGeometry,
  createChamferedBoxGeometry,
  createCurvedPillowGeometry,
  createHollowBeveledFrameGeometry,
  createLathedBeveledCylinder,
  createTubularHandleGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';
import { addCashBundle } from './buildKit9BackOffice';
import { addChaseOctagonEmblem, addGoldBullionStack } from './buildKit10BankVaultAndTech';

type BelongingsTheme = 'watches_rings' | 'passports_bonds' | 'bullion_heirloom' | 'jewelry_cash' | 'deeds_coins';

/**
 * Adds a miniature stamped passport booklet + gold emblem crest.
 */
function addPassportBooklet(
  parent: THREE.Object3D,
  mats: DetroitMaterials,
  name: string,
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
  burgundy = false,
): void {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...pos);
  g.rotation.set(...rot);
  const coverMat = burgundy ? mats.shotgunShellRed : mats.depositBagNavy;
  addPart(g, createChamferedBoxGeometry(0.082, 0.008, 0.114, 0.0015, 1), coverMat, `${name}_Cover`, [0, 0.004, 0]);
  addPart(g, createChamferedBoxGeometry(0.078, 0.005, 0.109, 0.0005, 1), mats.officePaperWhite, `${name}_Pages`, [0.001, 0.004, 0]);
  addPart(g, createLathedBeveledCylinder(0.011, 0.0015, 0.0003, 12), mats.goldJewelry, `${name}_Crest`, [0, 0.0085, 0.004]);
  addPart(g, createChamferedBoxGeometry(0.036, 0.0012, 0.007, 0.0002, 1), mats.goldJewelry, `${name}_TitleBar`, [0, 0.0084, -0.028]);
  parent.add(g);
}

/**
 * Adds an inserted safe-deposit brass/chrome key sticking out of a dual-custody lock.
 */
function addInsertedVaultKey(
  parent: THREE.Object3D,
  mats: DetroitMaterials,
  name: string,
  pos: [number, number, number],
  rotY = 0,
  brass = true,
): void {
  const k = new THREE.Group();
  k.name = name;
  k.position.set(...pos);
  k.rotation.y = rotY;
  const mat = brass ? mats.brassLock : mats.chromeHardware;
  addPart(k, createChamferedBoxGeometry(0.0022, 0.006, 0.024, 0.0004, 1), mat, `${name}_Blade`, [0, 0, 0.012]);
  addPart(k, createLathedBeveledCylinder(0.0042, 0.004, 0.0006, 10), mat, `${name}_HeadCollar`, [0, 0, 0.020], [Math.PI * 0.5, 0, 0]);
  addPart(k, createChamferedBoxGeometry(0.0024, 0.016, 0.014, 0.002, 1), mat, `${name}_Bow`, [0, 0.002, 0.028]);
  parent.add(k);
}

/**
 * Adds a pull-out steel & velvet safe-deposit customer lockbox tray loaded with personal belongings.
 */
function buildPersonalLockboxTray(
  mats: DetroitMaterials,
  name: string,
  trayW: number,
  trayH: number,
  trayD: number,
  theme: BelongingsTheme,
  showItems: boolean,
): THREE.Group {
  const tray = new THREE.Group();
  tray.name = name;

  const wallT = 0.008;
  const floorH = 0.010;
  // Dark painted steel lockbox tray shell + velvet liner + brushed chrome front handle
  addPart(tray, createChamferedBoxGeometry(trayW, floorH, trayD, 0.0015, 1), mats.darkAnodizedMetal, `${name}_Floor`, [0, floorH * 0.5, 0]);
  addPart(tray, createChamferedBoxGeometry(trayW - wallT * 2.2, 0.005, trayD - wallT * 2.2, 0.001, 1), mats.velvetCharcoal, `${name}_VelvetLiner`, [0, floorH + 0.0025, 0]);
  for (const sx of [-1, 1]) {
    addPart(tray, createChamferedBoxGeometry(wallT, trayH, trayD, 0.0015, 1), mats.darkAnodizedMetal, `${name}_Side_${sx > 0 ? 'R' : 'L'}`, [sx * (trayW * 0.5 - wallT * 0.5), trayH * 0.5, 0]);
  }
  addPart(tray, createChamferedBoxGeometry(trayW, trayH, wallT, 0.0015, 1), mats.darkAnodizedMetal, `${name}_BackWall`, [0, trayH * 0.5, -trayD * 0.5 + wallT * 0.5]);
  addPart(tray, createChamferedBoxGeometry(trayW, trayH, wallT, 0.0015, 1), mats.darkAnodizedMetal, `${name}_FrontWall`, [0, trayH * 0.5, trayD * 0.5 - wallT * 0.5]);
  addPart(tray, createTubularHandleGeometry(Math.min(0.082, trayW * 0.42), 0.013, 0.0032), mats.chromeHardware, `${name}_FrontHandle`, [0, trayH * 0.52, trayD * 0.5 - 0.002], [0, 0, 0]);
  addPart(tray, createChamferedBoxGeometry(trayW - 0.006, 0.006, 0.022, 0.001, 1), mats.officeSlateSteel, `${name}_OpenLidRim`, [0, trayH + 0.002, -trayD * 0.5 + 0.014]);

  if (!showItems) {
    return tray;
  }

  const baseY = floorH + 0.005;

  if (theme === 'watches_rings') {
    // Curved velvet cushion + 1 luxury chronograph watch + 2 gold diamond rings + strapped cash reserve
    addPart(tray, createCurvedPillowGeometry(trayW * 0.36, 0.022, 0.052), mats.velvetEmerald, `${name}_WatchPillow`, [-trayW * 0.22, baseY + 0.011, 0.02]);
    const w1 = buildWristwatchProp(mats, `${name}_Watch_Gold`, true, 0.86);
    w1.position.set(-trayW * 0.22, baseY + 0.008, 0.02);
    w1.rotation.y = 0.22;
    tray.add(w1);

    addPart(tray, createChamferedBoxGeometry(trayW * 0.36, 0.014, 0.072, 0.004, 1), mats.velvetCharcoal, `${name}_RingRollPad`, [trayW * 0.18, baseY + 0.007, 0.03]);
    for (let r = 0; r < 2; r++) {
      const ring = buildGoldRingProp(mats, `${name}_Ring_${r + 1}`, 1.12);
      ring.position.set(trayW * 0.11 + r * 0.032, baseY + 0.012, 0.03 + (r % 2) * 0.012);
      ring.rotation.y = (r - 0.5) * 0.35;
      tray.add(ring);
    }
    addCashBundle(tray, mats, `${name}_CashReserve`, [0.02, baseY + 0.010, -0.064], [0, 0.08, 0]);
  } else if (theme === 'passports_bonds') {
    // Navy & Burgundy Passports + Crisp Legal Property Deed + Municipal Bond Certificate + Cash
    addPassportBooklet(tray, mats, `${name}_Passport_US`, [-trayW * 0.20, baseY, 0.03], [0, 0.14, 0], false);
    addPassportBooklet(tray, mats, `${name}_Passport_EU`, [-trayW * 0.16, baseY + 0.008, 0.018], [0, -0.12, 0], true);
    addPart(tray, createChamferedBoxGeometry(0.110, 0.010, 0.144, 0.0015, 1), mats.officePaperWhite, `${name}_DeedEnvelope`, [trayW * 0.18, baseY + 0.005, 0.0], [0, -0.06, 0]);
    addPart(tray, createChamferedBoxGeometry(0.112, 0.003, 0.022, 0.0008, 1), mats.chaseCobaltBlue, `${name}_BondRibbon`, [trayW * 0.18, baseY + 0.011, 0.0], [0, -0.06, 0]);
    addPart(tray, createLathedBeveledCylinder(0.012, 0.002, 0.0004, 12), mats.brassLock, `${name}_NotarySeal`, [trayW * 0.20, baseY + 0.011, 0.044]);
    addCashBundle(tray, mats, `${name}_EmergencyCash`, [-trayW * 0.20, baseY + 0.010, -0.062], [0, 0.04, 0]);
  } else if (theme === 'bullion_heirloom') {
    // Wide lower family heirloom lockbox: Gold bullion stack + twin $100 bricks + keepsake pistol + minted coins
    addGoldBullionStack(tray, mats.goldBullionBar, `${name}_BullionStack`, [-trayW * 0.24, baseY + 0.002, 0.02], [0, 0.10, 0]);
    addCashBundle(tray, mats, `${name}_CashBrick_1`, [0.02, baseY + 0.010, 0.045], [0, 0.05, 0]);
    addCashBundle(tray, mats, `${name}_CashBrick_2`, [0.02, baseY + 0.029, 0.042], [0, -0.04, 0]);
    const heirloomPistol = buildCompactPistolProp(mats, `${name}_Heirloom_Pistol`, 'two-tone');
    heirloomPistol.scale.setScalar(0.82);
    heirloomPistol.position.set(trayW * 0.22, baseY + 0.012, -0.01);
    heirloomPistol.rotation.set(Math.PI * 0.5, 0.28, Math.PI * 0.5);
    tray.add(heirloomPistol);
    for (let c = 0; c < 4; c++) {
      addPart(tray, createLathedBeveledCylinder(0.015, 0.0035, 0.0005, 14), mats.goldJewelry, `${name}_GoldCoin_${c}`, [-0.04 + (c % 2) * 0.028, baseY + Math.floor(c / 2) * 0.0035, -0.066]);
    }
  } else if (theme === 'jewelry_cash') {
    // Velvet jewel box open with diamond solitaire ring + gold bangle bracelet & cash stack
    addPart(tray, createChamferedBoxGeometry(0.088, 0.026, 0.082, 0.004, 1), mats.velvetEmerald, `${name}_JewelBoxBase`, [-0.045, baseY + 0.013, 0.02]);
    addPart(tray, createChamferedBoxGeometry(0.088, 0.012, 0.072, 0.003, 1), mats.velvetEmerald, `${name}_JewelBoxLid`, [-0.045, baseY + 0.052, -0.022], [-1.05, 0, 0]);
    const centerRing = buildGoldRingProp(mats, `${name}_HeirloomRing`, 1.18);
    centerRing.position.set(-0.045, baseY + 0.025, 0.022);
    tray.add(centerRing);
    const bangleGeo = new THREE.TorusGeometry(0.022, 0.0035, 8, 18);
    addPart(tray, bangleGeo, mats.goldJewelry, `${name}_GoldBangle`, [0.048, baseY + 0.005, 0.035], [Math.PI * 0.5, 0, 0]);
    addCashBundle(tray, mats, `${name}_SideCash`, [0.02, baseY + 0.010, -0.054], [0, Math.PI * 0.5 + 0.1, 0]);
  } else {
    // deeds_coins: Confidential folder, estate papers, silver ingot & gold sovereign coin stack
    addPart(tray, createChamferedBoxGeometry(0.14, 0.009, 0.170, 0.0015, 1), mats.officeFolderManila, `${name}_EstateFolder`, [-0.01, baseY + 0.005, -0.01], [0, 0.06, 0]);
    addPart(tray, createChamferedBoxGeometry(0.11, 0.004, 0.140, 0.001, 1), mats.officePaperWhite, `${name}_EstatePaper`, [-0.008, baseY + 0.011, -0.005], [0, 0.09, 0]);
    addPart(tray, createChamferedBoxGeometry(0.052, 0.016, 0.098, 0.003, 1), mats.chromeHardware, `${name}_SilverIngot`, [0.045, baseY + 0.008, 0.035], [0, -0.22, 0]);
    for (let s = 0; s < 5; s++) {
      addPart(tray, createLathedBeveledCylinder(0.014, 0.0035, 0.0005, 12), mats.goldJewelry, `${name}_CoinStack_${s}`, [-0.052, baseY + s * 0.0036, 0.045]);
    }
    addCashBundle(tray, mats, `${name}_DeedCash`, [-0.048, baseY + 0.010, -0.042], [0, 0.25, 0]);
  }

  return tray;
}

interface LockerDoorSpec {
  w: number;
  h: number;
  cx: number;
  cy: number;
  heroIndex?: number;
  labelNum: number;
}

/**
 * Builds a modular wall bank of brushed-stainless safe-deposit "little mailboxes" using
 * compact shared geometries for crisp high-FPS rendering.
 */
function populateLockerWallBank(
  parent: THREE.Object3D,
  mats: DetroitMaterials,
  prefix: string,
  doorFaceLocalZ: number,
  specs: LockerDoorSpec[],
): {
  heroCenters: Map<number, { cx: number; cy: number; w: number; h: number }>;
} {
  const heroCenters = new Map<number, { cx: number; cy: number; w: number; h: number }>();

  // Beveled shared lock & hardware geometries across the static wall grid
  const lockBezelGeo = createLathedBeveledCylinder(0.0075, 0.006, 0.0008, 14);
  lockBezelGeo.rotateX(Math.PI * 0.5);
  const lockCoreGeo = createLathedBeveledCylinder(0.0052, 0.008, 0.0006, 14);
  lockCoreGeo.rotateX(Math.PI * 0.5);
  const tagGeo = createChamferedBoxGeometry(0.034, 0.018, 0.003, 0.0006, 1);
  const pullGeo = createTubularHandleGeometry(0.026, 0.009, 0.0025);

  const doorGeoCache = new Map<string, THREE.BufferGeometry>();
  const getDoorGeo = (w: number, h: number) => {
    const key = `${w.toFixed(3)}_${h.toFixed(3)}`;
    let g = doorGeoCache.get(key);
    if (!g) {
      g = createChamferedBoxGeometry(w, h, 0.018, 0.0025, 1);
      doorGeoCache.set(key, g);
    }
    return g;
  };

  for (const s of specs) {
    if (s.heroIndex !== undefined) {
      heroCenters.set(s.heroIndex, { cx: s.cx, cy: s.cy, w: s.w, h: s.h });
      addPart(
        parent,
        createHollowBeveledFrameGeometry(s.w, s.h, 0.25, 0.010, 0.002, 0.001),
        mats.scuffedStainless,
        `${prefix}_HeroSleeve_${s.heroIndex}`,
        [s.cx, s.cy, doorFaceLocalZ - 0.125],
      );
      addPart(
        parent,
        createChamferedBoxGeometry(s.w - 0.02, s.h - 0.02, 0.012, 0.002, 1),
        mats.polymerBlack,
        `${prefix}_HeroCavityBack_${s.heroIndex}`,
        [s.cx, s.cy, doorFaceLocalZ - 0.245],
      );
      continue;
    }

    const n = s.labelNum;
    const doorGeo = getDoorGeo(s.w, s.h);
    const doorMat = n % 7 === 0 ? mats.brushedAluminum : mats.scuffedStainless;
    addPart(parent, doorGeo, doorMat, `${prefix}_Door_${n}`, [s.cx, s.cy, doorFaceLocalZ - 0.005]);

    const lockY = s.cy + Math.min(0.018, s.h * 0.10);
    for (const kx of [-s.w * 0.22, -s.w * 0.08]) {
      addPart(parent, lockBezelGeo, mats.chromeHardware, `${prefix}_Bezel_${n}_${kx > -s.w * 0.15 ? 'B' : 'A'}`, [s.cx + kx, lockY, doorFaceLocalZ + 0.004]);
      addPart(parent, lockCoreGeo, mats.brassLock, `${prefix}_Core_${n}_${kx > -s.w * 0.15 ? 'B' : 'A'}`, [s.cx + kx, lockY, doorFaceLocalZ + 0.006]);
    }
    addPart(parent, tagGeo, mats.brassLock, `${prefix}_Tag_${n}`, [s.cx + s.w * 0.24, s.cy + s.h * 0.22, doorFaceLocalZ + 0.005]);
    addPart(parent, pullGeo, mats.chromeHardware, `${prefix}_Pull_${n}`, [s.cx + s.w * 0.24, s.cy - s.h * 0.18, doorFaceLocalZ + 0.003]);
  }

  // Framing horizontal locker shelves & vertical divider stiles joining every locker door into the recessed cabinet frame
  const rowBounds = new Map<number, { minX: number; maxX: number; cy: number; h: number }>();
  const colPositions = new Set<number>();
  let globalMinX = Infinity;
  let globalMaxX = -Infinity;
  let globalMinY = Infinity;
  let globalMaxY = -Infinity;
  for (const s of specs) {
    globalMinX = Math.min(globalMinX, s.cx - s.w * 0.5);
    globalMaxX = Math.max(globalMaxX, s.cx + s.w * 0.5);
    globalMinY = Math.min(globalMinY, s.cy - s.h * 0.5);
    globalMaxY = Math.max(globalMaxY, s.cy + s.h * 0.5);
    colPositions.add(Number((s.cx - s.w * 0.5).toFixed(3)));
    colPositions.add(Number((s.cx + s.w * 0.5).toFixed(3)));
    const key = Math.round(s.cy * 1000);
    const rb = rowBounds.get(key) ?? { minX: Infinity, maxX: -Infinity, cy: s.cy, h: s.h };
    rb.minX = Math.min(rb.minX, s.cx - s.w * 0.5);
    rb.maxX = Math.max(rb.maxX, s.cx + s.w * 0.5);
    rowBounds.set(key, rb);
  }
  const spanW = globalMaxX - globalMinX + 0.028;
  const centerX = (globalMinX + globalMaxX) * 0.5;
  const spanH = globalMaxY - globalMinY + 0.04;
  const centerY = (globalMinY + globalMaxY) * 0.5;
  for (const [k, rb] of rowBounds.entries()) {
    addPart(parent, createChamferedBoxGeometry(spanW, 0.022, 0.028, 0.0025, 1), mats.darkAnodizedMetal, `${prefix}_RowShelf_${k}`, [centerX, rb.cy - rb.h * 0.5 - 0.008, doorFaceLocalZ - 0.012]);
  }
  for (const edgeX of Array.from(colPositions)) {
    addPart(parent, createChamferedBoxGeometry(0.018, spanH, 0.25, 0.0025, 1), mats.darkAnodizedMetal, `${prefix}_Stile_${Math.round(edgeX * 1000)}`, [edgeX, centerY, doorFaceLocalZ - 0.125]);
  }

  return { heroCenters };
}

/**
 * #122 — Walk-In Safe-Deposit Vault Room & Personal Belongings Lockboxes (2.36 x 2.24 x 1.54m)
 */
export function buildWalkInSafeDepositVaultRoom(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit10_122_WalkIn_SafeDeposit_Vault';

  const W = 2.36;
  const H = 2.24;
  const D = 1.54;
  const wallT = 0.11;
  const floorH = 0.050;

  // 1. Structural Armored Vault Alcove Shell (grounded cleanly at y = 0)
  const shell = new THREE.Group();
  shell.name = 'VaultRoom_Shell_Alcove';
  addPart(shell, createChamferedBoxGeometry(W, floorH, D, 0.005, 2), mats.officeSlateSteel, 'Vault_Floor_Deck', [0, floorH * 0.5, 0]);
  addPart(shell, createChamferedBoxGeometry(W - 0.24, 0.006, D - 0.16, 0.002, 1), mats.darkAnodizedMetal, 'Vault_Center_RunnerMat', [0, floorH + 0.003, 0.03]);
  addPart(shell, createChamferedBoxGeometry(W - 0.04, 0.012, 0.075, 0.002, 1), mats.scuffedStainless, 'Vault_Entry_ThresholdPlate', [0, floorH + 0.004, D * 0.5 - 0.045]);

  // Rear & Side Armored Bulkheads + Welded Exterior Armor Ribs for rich architectural silhouette
  addPart(shell, createChamferedBoxGeometry(W, H - floorH, wallT, 0.006, 2), mats.officeSlateSteel, 'Vault_Back_Bulkhead', [0, floorH + (H - floorH) * 0.5, -D * 0.5 + wallT * 0.5]);
  for (const sx of [-1, 1]) {
    addPart(shell, createChamferedBoxGeometry(wallT, H - floorH, D - wallT, 0.006, 2), mats.officeSlateSteel, `Vault_Side_Bulkhead_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - wallT * 0.5), floorH + (H - floorH) * 0.5, wallT * 0.5]);
    // Exterior vertical steel armor stiffener ribs & welded base channel
    addPart(shell, createChamferedBoxGeometry(0.018, 0.09, D - 0.04, 0.002, 1), mats.darkAnodizedMetal, `Vault_ExtBaseRail_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 + 0.004), 0.045, 0]);
    for (const rz of [-0.42, 0.08, 0.54]) {
      addPart(shell, createChamferedBoxGeometry(0.016, H - 0.14, 0.064, 0.003, 1), mats.darkAnodizedMetal, `Vault_ExtRib_${sx > 0 ? 'R' : 'L'}_${Math.round(rz * 100)}`, [sx * (W * 0.5 + 0.004), H * 0.5, rz]);
    }
    addPart(shell, createChamferedBoxGeometry(0.14, H - floorH, 0.06, 0.005, 2), mats.scuffedStainless, `Vault_Entry_Pilaster_${sx > 0 ? 'R' : 'L'}`, [sx * (W * 0.5 - 0.07), floorH + (H - floorH) * 0.5, D * 0.5 - 0.01]);
    addPart(shell, createChamferedBoxGeometry(0.068, H - 0.18, 0.068, 0.004, 1), mats.darkAnodizedMetal, `Vault_InnerCornerTrim_${sx > 0 ? 'R' : 'L'}`, [sx * 0.74, 1.08, -0.325]);
  }

  // Vault Overhead Canopy Roof + Chase Cobalt Entrance Fascia + Interior Recessed LED Cove Strips
  addPart(shell, createChamferedBoxGeometry(W, 0.14, D, 0.006, 2), mats.officeSlateSteel, 'Vault_Ceiling_Canopy', [0, H - 0.07, 0]);
  addPart(shell, createChamferedBoxGeometry(W - 0.24, 0.024, D - 0.26, 0.003, 1), mats.clinicalWhiteEnamel, 'Vault_Ceiling_Soffit', [0, H - 0.146, 0.02]);
  addPart(shell, createChamferedBoxGeometry(W - 0.18, 0.11, 0.036, 0.004, 2), mats.chaseCobaltBlue, 'Vault_Front_CobaltBeam', [0, H - 0.085, D * 0.5 + 0.008]);
  addChaseOctagonEmblem(shell, mats.clinicalWhiteEnamel, 'Vault_Arch_Octagon', [-0.72, H - 0.085, D * 0.5 + 0.030], 0.038, 0.010);
  addPart(shell, createBeveledDecalCardGeometry(0.56, 0.105, 0.003, 0.001), mats.bankWalkInVaultSignMat, 'Vault_Front_HeaderPlaque', [0, H - 0.085, D * 0.5 + 0.028]);
  for (const sx of [-1, 1]) {
    for (let b = 0; b < 3; b++) {
      const bolt = buildHexBolt(mats, `Vault_ArchBolt_${sx}_${b}`, 0.011, 0.010);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(sx * (W * 0.5 - 0.07), 0.36 + b * 0.68, D * 0.5 + 0.019);
      shell.add(bolt);
    }
  }
  const ledMat = options.switchesActive ? mats.chaseCobaltGlow : mats.ledDimIdle;
  for (const lz of [-0.18, 0.28]) {
    addPart(shell, createChamferedBoxGeometry(1.42, 0.014, 0.042, 0.002, 1), ledMat, `Vault_Ceiling_LED_${lz > 0 ? 'Front' : 'Back'}`, [0, H - 0.162, lz], [0, 0, 0], false, false);
  }
  const washMat = options.switchesActive ? mats.ledAmberActive : mats.ledDimIdle;
  addPart(shell, createChamferedBoxGeometry(1.32, 0.016, 0.022, 0.002, 1), washMat, 'Vault_BackWall_WashLight', [0, 2.078, -0.36], [0, 0, 0], false, false);
  for (const sx of [-1, 1]) {
    addPart(shell, createChamferedBoxGeometry(0.022, 0.016, 0.86, 0.002, 1), washMat, `Vault_WingWall_WashLight_${sx > 0 ? 'R' : 'L'}`, [sx * 0.70, 2.078, 0.16], [0, 0, 0], false, false);
  }
  root.add(shell);

  // 2. Three Walls of Modular Brushed-Stainless Safe-Deposit "Little Mailboxes"
  const lockerBanks = new THREE.Group();
  lockerBanks.name = 'VaultRoom_Deposit_Banks';

  const bankDepth = 0.28;
  const backFaceZ = -D * 0.5 + wallT + bankDepth;

  addPart(lockerBanks, createChamferedBoxGeometry(1.44, 0.07, bankDepth, 0.004, 1), mats.darkAnodizedMetal, 'BackBank_KickPlinth', [0, floorH + 0.035, backFaceZ - bankDepth * 0.5]);
  addPart(lockerBanks, createChamferedBoxGeometry(1.44, 1.94, 0.04, 0.004, 1), mats.darkAnodizedMetal, 'BackBank_BackingCore', [0, 1.09, backFaceZ - bankDepth + 0.02]);
  addPart(lockerBanks, createChamferedBoxGeometry(1.44, 0.05, bankDepth, 0.004, 1), mats.darkAnodizedMetal, 'BackBank_TopCap', [0, 2.04, backFaceZ - bankDepth * 0.5]);
  addPart(lockerBanks, createBeveledDecalCardGeometry(0.44, 0.044, 0.003, 0.001), mats.bankWalkInVaultSignMat, 'BackBank_SectionBadge', [0, 2.04, backFaceZ + 0.001]);

  const backSpecs: LockerDoorSpec[] = [];
  let boxNum = 101;
  // Bottom row: 3 large heirloom doors (Center Col 1 = Hero #2)
  const wideColW = 0.435;
  for (let c = 0; c < 3; c++) {
    backSpecs.push({
      w: wideColW,
      h: 0.245,
      cx: (c - 1) * (wideColW + 0.016),
      cy: 0.265,
      heroIndex: c === 1 ? 2 : undefined,
      labelNum: boxNum++,
    });
  }
  // Upper 7 tiers: 5 columns of dense brushed-stainless personal "little mailboxes"
  // Hero #1 (passports & bonds) placed at Row 0 Col 4 (below shelf, completely clear of inspection tray!)
  // Hero #0 (watches & rings) placed at Row 3 Col 1
  const backCols = 5;
  const backCellW = 0.258;
  const backRowConfigs: Array<{ y: number; h: number; heroCol?: number; heroIdx?: number }> = [
    { y: 0.525, h: 0.215, heroCol: 4, heroIdx: 1 },
    { y: 0.745, h: 0.175 },
    { y: 1.075, h: 0.175 }, // y=0.86..0.96 clear for pull-out stainless inspection shelf
    { y: 1.275, h: 0.175, heroCol: 1, heroIdx: 0 },
    { y: 1.465, h: 0.155 },
    { y: 1.645, h: 0.155 },
    { y: 1.815, h: 0.135 },
  ];
  for (const row of backRowConfigs) {
    for (let c = 0; c < backCols; c++) {
      const cx = (c - 2) * (backCellW + 0.015);
      backSpecs.push({
        w: backCellW,
        h: row.h,
        cx,
        cy: row.y,
        heroIndex: row.heroCol === c ? row.heroIdx : undefined,
        labelNum: boxNum++,
      });
    }
  }
  const backResult = populateLockerWallBank(lockerBanks, mats, 'BackWall', backFaceZ, backSpecs);

  // Pull-Out Brushed Stainless Inspection Shelf centered in the Back Bank waist strip (y = 0.89m)
  addPart(lockerBanks, createChamferedBoxGeometry(1.36, 0.036, 0.022, 0.003, 1), mats.darkAnodizedMetal, 'BackBank_ShelfEscutcheon', [0, 0.895, backFaceZ - 0.002]);
  addPart(lockerBanks, createChamferedBoxGeometry(0.66, 0.016, 0.29, 0.003, 2), mats.scuffedStainless, 'BackBank_PullOutInspectShelf', [0, 0.90, backFaceZ + 0.135]);
  addPart(lockerBanks, createChamferedBoxGeometry(0.66, 0.018, 0.014, 0.002, 1), mats.polymerBlack, 'InspectShelf_FrontTrim', [0, 0.90, backFaceZ + 0.278]);
  addPart(lockerBanks, createTubularHandleGeometry(0.16, 0.018, 0.004), mats.chromeHardware, 'InspectShelf_PullHandle', [0, 0.90, backFaceZ + 0.283], [0, 0, 0]);

  // 2B. Left & Right Side Wings of Safe-Deposit "Little Mailboxes" (0.90m long along Z)
  const wingLen = 0.90;
  const wingCenterZ = 0.16;
  const sideCols = 3;
  const sideColW = 0.268;
  const sideRowConfigs = [
    { y: 0.26, h: 0.24 },
    { y: 0.52, h: 0.22 },
    { y: 0.76, h: 0.20 },
    { y: 0.99, h: 0.20, leftHero: true },
    { y: 1.21, h: 0.18, rightHero: true },
    { y: 1.41, h: 0.16 },
    { y: 1.59, h: 0.15 },
    { y: 1.76, h: 0.14 },
  ];

  const leftBank = new THREE.Group();
  leftBank.name = 'LeftWing_Locker_Bank';
  leftBank.position.set(-W * 0.5 + wallT + bankDepth, 0, wingCenterZ);
  leftBank.rotation.y = Math.PI * 0.5;
  addPart(leftBank, createChamferedBoxGeometry(wingLen, 0.07, bankDepth, 0.004, 1), mats.darkAnodizedMetal, 'LeftWing_Plinth', [0, floorH + 0.035, -bankDepth * 0.5]);
  addPart(leftBank, createChamferedBoxGeometry(wingLen, 1.94, 0.04, 0.004, 1), mats.darkAnodizedMetal, 'LeftWing_BackCore', [0, 1.09, -bankDepth + 0.02]);
  addPart(leftBank, createChamferedBoxGeometry(wingLen, 0.05, bankDepth, 0.004, 1), mats.darkAnodizedMetal, 'LeftWing_TopCap', [0, 2.04, -bankDepth * 0.5]);

  const leftSpecs: LockerDoorSpec[] = [];
  for (const r of sideRowConfigs) {
    for (let c = 0; c < sideCols; c++) {
      leftSpecs.push({
        w: sideColW,
        h: r.h,
        cx: (c - 1) * (sideColW + 0.015),
        cy: r.y,
        heroIndex: r.leftHero && c === 1 ? 3 : undefined,
        labelNum: boxNum++,
      });
    }
  }
  const leftResult = populateLockerWallBank(leftBank, mats, 'LeftWing', 0, leftSpecs);
  lockerBanks.add(leftBank);

  const rightBank = new THREE.Group();
  rightBank.name = 'RightWing_Locker_Bank';
  rightBank.position.set(W * 0.5 - wallT - bankDepth, 0, wingCenterZ);
  rightBank.rotation.y = -Math.PI * 0.5;
  addPart(rightBank, createChamferedBoxGeometry(wingLen, 0.07, bankDepth, 0.004, 1), mats.darkAnodizedMetal, 'RightWing_Plinth', [0, floorH + 0.035, -bankDepth * 0.5]);
  addPart(rightBank, createChamferedBoxGeometry(wingLen, 1.94, 0.04, 0.004, 1), mats.darkAnodizedMetal, 'RightWing_BackCore', [0, 1.09, -bankDepth + 0.02]);
  addPart(rightBank, createChamferedBoxGeometry(wingLen, 0.05, bankDepth, 0.004, 1), mats.darkAnodizedMetal, 'RightWing_TopCap', [0, 2.04, -bankDepth * 0.5]);

  const rightSpecs: LockerDoorSpec[] = [];
  for (const r of sideRowConfigs) {
    for (let c = 0; c < sideCols; c++) {
      rightSpecs.push({
        w: sideColW,
        h: r.h,
        cx: (c - 1) * (sideColW + 0.015),
        cy: r.y,
        // Place Right Wing hero box at col 0 (closest to back wall) so 3/4 view frames the open box & tray cleanly!
        heroIndex: r.rightHero && c === 0 ? 4 : undefined,
        labelNum: boxNum++,
      });
    }
  }
  const rightResult = populateLockerWallBank(rightBank, mats, 'RightWing', 0, rightSpecs);
  lockerBanks.add(rightBank);
  root.add(lockerBanks);

  // 3. 5 Interactive Hinged Brushed-Stainless Doors (with inserted dual-custody keys!) + Slide-Out Personal Belongings Trays
  interface HeroTrayMount {
    idx: number;
    wall: 'back' | 'left' | 'right';
    worldCenter: [number, number, number];
    w: number;
    h: number;
    theme: BelongingsTheme;
    slideVec: THREE.Vector3;
    hingeOpenRad: number;
  }

  const b0 = backResult.heroCenters.get(0)!;
  const b1 = backResult.heroCenters.get(1)!;
  const b2 = backResult.heroCenters.get(2)!;
  const l3 = leftResult.heroCenters.get(3)!;
  const r4 = rightResult.heroCenters.get(4)!;

  const leftFaceX = -W * 0.5 + wallT + bankDepth;
  const rightFaceX = W * 0.5 - wallT - bankDepth;

  const heroMounts: HeroTrayMount[] = [
    {
      idx: 0,
      wall: 'back',
      worldCenter: [b0.cx, b0.cy, backFaceZ],
      w: b0.w,
      h: b0.h,
      theme: 'watches_rings',
      slideVec: new THREE.Vector3(0, 0, 0.24),
      hingeOpenRad: -1.68,
    },
    {
      idx: 1,
      wall: 'back',
      worldCenter: [b1.cx, b1.cy, backFaceZ],
      w: b1.w,
      h: b1.h,
      theme: 'passports_bonds',
      slideVec: new THREE.Vector3(0, 0, 0.24),
      hingeOpenRad: -1.68,
    },
    {
      idx: 2,
      wall: 'back',
      worldCenter: [b2.cx, b2.cy, backFaceZ],
      w: b2.w,
      h: b2.h,
      theme: 'bullion_heirloom',
      slideVec: new THREE.Vector3(0, 0, 0.24),
      hingeOpenRad: -1.58,
    },
    {
      idx: 3,
      wall: 'left',
      worldCenter: [leftFaceX, l3.cy, wingCenterZ - l3.cx],
      w: l3.w,
      h: l3.h,
      theme: 'jewelry_cash',
      slideVec: new THREE.Vector3(0.24, 0, 0),
      hingeOpenRad: 1.56,
    },
    {
      idx: 4,
      wall: 'right',
      worldCenter: [rightFaceX, r4.cy, wingCenterZ + r4.cx],
      w: r4.w,
      h: r4.h,
      theme: 'deeds_coins',
      slideVec: new THREE.Vector3(-0.24, 0, 0),
      hingeOpenRad: -1.56,
    },
  ];

  for (const m of heroMounts) {
    const [wx, wy, wz] = m.worldCenter;

    // 3A. Hinged Stainless Door Slab + Brass Number Plate + Dual Locks with Inserted Brass Keys + Cobalt Pinstripe Accent
    const doorHinge = new THREE.Group();
    doorHinge.name = `VaultBoxDoor_${m.idx + 1}_Hinge`;

    if (m.wall === 'back') {
      doorHinge.position.set(wx - m.w * 0.5, wy, wz - 0.004);
      addPart(doorHinge, createChamferedBoxGeometry(m.w, m.h, 0.020, 0.003, 1), mats.brushedAluminum, `HeroDoor_Slab_${m.idx + 1}`, [m.w * 0.5, 0, 0]);
      addPart(doorHinge, createChamferedBoxGeometry(m.w * 0.72, 0.008, 0.004, 0.001, 1), mats.chaseCobaltBlue, `HeroDoor_CobaltAccent_${m.idx + 1}`, [m.w * 0.5, -m.h * 0.34, 0.011]);
      addPart(doorHinge, createChamferedBoxGeometry(0.044, 0.022, 0.003, 0.001, 1), mats.brassLock, `HeroDoor_Tag_${m.idx + 1}`, [m.w * 0.72, m.h * 0.24, 0.011]);
      for (const [ki, kx] of ([m.w * 0.24, m.w * 0.40]).entries()) {
        const lock = buildCamLockAssembly(mats, `HeroDoor_Lock_${m.idx + 1}_${ki}`, 0.008, 0.010);
        lock.position.set(kx, 0.01, 0.010);
        doorHinge.add(lock);
        addInsertedVaultKey(doorHinge, mats, `HeroDoor_Key_${m.idx + 1}_${ki}`, [kx, 0.01, 0.018], 0, ki === 0);
      }
      addPart(doorHinge, createTubularHandleGeometry(0.036, 0.014, 0.004), mats.chromeHardware, `HeroDoor_Pull_${m.idx + 1}`, [m.w - 0.036, -0.012, 0.009], [0, 0, Math.PI * 0.5]);
    } else if (m.wall === 'left') {
      doorHinge.position.set(wx - 0.004, wy, wz - m.w * 0.5);
      addPart(doorHinge, createChamferedBoxGeometry(0.020, m.h, m.w, 0.003, 1), mats.brushedAluminum, `HeroDoor_Slab_${m.idx + 1}`, [0, 0, m.w * 0.5]);
      addPart(doorHinge, createChamferedBoxGeometry(0.004, 0.008, m.w * 0.72, 0.001, 1), mats.chaseCobaltBlue, `HeroDoor_CobaltAccent_${m.idx + 1}`, [0.011, -m.h * 0.34, m.w * 0.5]);
      addPart(doorHinge, createChamferedBoxGeometry(0.004, 0.022, 0.044, 0.001, 1), mats.brassLock, `HeroDoor_Tag_${m.idx + 1}`, [0.011, m.h * 0.24, m.w * 0.72]);
      for (const [ki, kz] of ([m.w * 0.24, m.w * 0.40]).entries()) {
        const lock = buildCamLockAssembly(mats, `HeroDoor_Lock_${m.idx + 1}_${ki}`, 0.008, 0.010);
        lock.rotation.y = Math.PI * 0.5;
        lock.position.set(0.010, 0.01, kz);
        doorHinge.add(lock);
        addInsertedVaultKey(doorHinge, mats, `HeroDoor_Key_${m.idx + 1}_${ki}`, [0.018, 0.01, kz], Math.PI * 0.5, ki === 0);
      }
      addPart(doorHinge, createTubularHandleGeometry(0.036, 0.014, 0.004), mats.chromeHardware, `HeroDoor_Pull_${m.idx + 1}`, [0.009, -0.012, m.w - 0.036], [0, Math.PI * 0.5, Math.PI * 0.5]);
    } else {
      doorHinge.position.set(wx + 0.004, wy, wz - m.w * 0.5);
      addPart(doorHinge, createChamferedBoxGeometry(0.020, m.h, m.w, 0.003, 1), mats.brushedAluminum, `HeroDoor_Slab_${m.idx + 1}`, [0, 0, m.w * 0.5]);
      addPart(doorHinge, createChamferedBoxGeometry(0.004, 0.008, m.w * 0.72, 0.001, 1), mats.chaseCobaltBlue, `HeroDoor_CobaltAccent_${m.idx + 1}`, [-0.011, -m.h * 0.34, m.w * 0.5]);
      addPart(doorHinge, createChamferedBoxGeometry(0.004, 0.022, 0.044, 0.001, 1), mats.brassLock, `HeroDoor_Tag_${m.idx + 1}`, [-0.011, m.h * 0.24, m.w * 0.72]);
      for (const [ki, kz] of ([m.w * 0.24, m.w * 0.40]).entries()) {
        const lock = buildCamLockAssembly(mats, `HeroDoor_Lock_${m.idx + 1}_${ki}`, 0.008, 0.010);
        lock.rotation.y = -Math.PI * 0.5;
        lock.position.set(-0.010, 0.01, kz);
        doorHinge.add(lock);
        addInsertedVaultKey(doorHinge, mats, `HeroDoor_Key_${m.idx + 1}_${ki}`, [-0.018, 0.01, kz], -Math.PI * 0.5, ki === 0);
      }
      addPart(doorHinge, createTubularHandleGeometry(0.036, 0.014, 0.004), mats.chromeHardware, `HeroDoor_Pull_${m.idx + 1}`, [-0.009, -0.012, m.w - 0.036], [0, -Math.PI * 0.5, Math.PI * 0.5]);
    }

    root.add(doorHinge);
    hingedSet.add(doorHinge);
    hingedParts.push({
      group: doorHinge,
      axis: 'y',
      closedRad: 0,
      openRad: m.hingeOpenRad,
      closedPos: doorHinge.position.clone(),
    });
    if (options.doorOpen) {
      doorHinge.rotation.y = m.hingeOpenRad;
    }

    // 3B. Matching Slide-Out Steel Personal Belongings Lockbox Tray
    const trayW = m.w - 0.034;
    const trayH = Math.min(0.095, m.h - 0.045);
    const trayD = 0.265;
    const tray = buildPersonalLockboxTray(
      mats,
      `VaultBoxTray_${m.idx + 1}_Loot`,
      trayW,
      trayH,
      trayD,
      m.theme,
      options.showReferenceContext,
    );
    const bottomY = wy - m.h * 0.5 + 0.009;
    if (m.wall === 'back') {
      tray.position.set(wx, bottomY, wz - 0.14);
    } else if (m.wall === 'left') {
      tray.rotation.y = Math.PI * 0.5;
      tray.position.set(wx - 0.14, bottomY, wz);
    } else {
      tray.rotation.y = -Math.PI * 0.5;
      tray.position.set(wx + 0.14, bottomY, wz);
    }

    root.add(tray);
    hingedSet.add(tray);
    hingedParts.push({
      group: tray,
      axis: 'z',
      closedRad: 0,
      openRad: 0,
      closedPos: tray.position.clone(),
      openSlideOffset: m.slideVec,
    });
    if (options.doorOpen) {
      tray.position.add(m.slideVec);
    }

    explodableParts.push({
      object: tray,
      restPos: tray.position.clone(),
      explodeOffset: m.slideVec.clone().multiplyScalar(1.2),
    });
  }

  // 4. Always-Visible Sample Personal Lockbox Resting Open on the Pull-Out Inspection Shelf + Rolling Chrome Step-Stool
  const counterAndStool = new THREE.Group();
  counterAndStool.name = 'Vault_InspectBox_And_StepStool';
  if (options.showReferenceContext) {
    // Open personal safe-deposit box on pulled-out shelf holding steel watch, passport & cash
    const shelfBox = buildPersonalLockboxTray(mats, 'Shelf_Customer_PersonalBox_Loot', 0.30, 0.070, 0.20, 'deeds_coins', true);
    const shelfWatch = buildWristwatchProp(mats, 'Shelf_Steel_Watch', false, 0.84);
    shelfWatch.position.set(0.06, 0.017, -0.025);
    shelfWatch.rotation.y = -0.32;
    shelfBox.add(shelfWatch);
    shelfBox.position.set(-0.12, 0.908, backFaceZ + 0.14);
    shelfBox.rotation.y = 0.10;
    counterAndStool.add(shelfBox);

    addPassportBooklet(counterAndStool, mats, 'Shelf_Extra_Passport', [0.16, 0.908, backFaceZ + 0.16], [0, -0.24, 0], false);
    addCashBundle(counterAndStool, mats, 'Shelf_Cash_Bundle', [0.18, 0.918, backFaceZ + 0.06], [0, 0.18, 0]);

    // Classic Rolling Stainless Vault "Kick-Step" Two-Tier Stool grounded flush at y = 0
    const stool = new THREE.Group();
    stool.name = 'VaultRoom_Rolling_StepStool';
    stool.position.set(-0.44, 0, 0.34);
    addPart(stool, createLathedBeveledCylinder(0.205, 0.022, 0.003, 20), mats.rubberGasket, 'StepStool_BaseBumper', [0, 0.002, 0]);
    addPart(stool, createLathedBeveledCylinder(0.195, 0.175, 0.004, 20), mats.scuffedStainless, 'StepStool_LowerSkirt', [0, 0.020, 0]);
    addPart(stool, createLathedBeveledCylinder(0.180, 0.012, 0.002, 20), mats.polymerBlack, 'StepStool_LowerTread', [0, 0.195, 0]);
    addPart(stool, createLathedBeveledCylinder(0.148, 0.185, 0.004, 20), mats.scuffedStainless, 'StepStool_UpperTier', [0, 0.205, 0]);
    addPart(stool, createLathedBeveledCylinder(0.136, 0.012, 0.002, 20), mats.polymerBlack, 'StepStool_TopTread', [0, 0.390, 0]);
    addPart(stool, createLathedBeveledCylinder(0.138, 0.008, 0.002, 20), mats.chaseCobaltBlue, 'StepStool_BlueBand', [0, 0.382, 0]);
    counterAndStool.add(stool);
  }
  root.add(counterAndStool);

  explodableParts.push(
    { object: lockerBanks, restPos: lockerBanks.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.12) },
    { object: counterAndStool, restPos: counterAndStool.position.clone(), explodeOffset: new THREE.Vector3(0, 0.18, 0.14) },
  );

  return root;
}
