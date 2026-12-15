import * as THREE from 'three';
import { detroitPrng } from './pbrGeometry';

function configureTex(
  tex: THREE.CanvasTexture,
  maxAniso: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(maxAniso, 8);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

export interface DetroitTextureSet {
  // Surface PBR sets
  brushedMetalAlbedo: THREE.CanvasTexture;
  brushedMetalRoughness: THREE.CanvasTexture;
  brushedMetalNormal: THREE.CanvasTexture;

  walnutWoodAlbedo: THREE.CanvasTexture;
  walnutWoodRoughness: THREE.CanvasTexture;
  walnutWoodNormal: THREE.CanvasTexture;

  paintedSteelRoughness: THREE.CanvasTexture;
  paintedSteelNormal: THREE.CanvasTexture;

  velvetNormal: THREE.CanvasTexture;
  velvetRoughness: THREE.CanvasTexture;

  tapeCrinkleAlbedo: THREE.CanvasTexture;
  tapeCrinkleNormal: THREE.CanvasTexture;
  tapeCrinkleRoughness: THREE.CanvasTexture;

  scuffedSteelAlbedo: THREE.CanvasTexture;
  scuffedSteelRoughness: THREE.CanvasTexture;

  fresnelNormal: THREE.CanvasTexture;
  knurlNormal: THREE.CanvasTexture;
  stippledPolymerNormal: THREE.CanvasTexture;
  corduraNormal: THREE.CanvasTexture;
  cannabisBudAlbedo: THREE.CanvasTexture;
  cannabisBudNormal: THREE.CanvasTexture;

  contactShadowMap: THREE.CanvasTexture;

  // Fictional brand & UI/Hardware artwork maps
  strainJarLabel: THREE.CanvasTexture;
  strainGelatoLabel: THREE.CanvasTexture;
  strainRuntzLabel: THREE.CanvasTexture;
  deliPlacardMap: THREE.CanvasTexture;
  armorPatchMap: THREE.CanvasTexture;
  tacticalPlacardMap: THREE.CanvasTexture;
  ammo45Label: THREE.CanvasTexture;
  ammo9mmLabel: THREE.CanvasTexture;
  ammo12gaLabel: THREE.CanvasTexture;
  ammoPriceTagMap: THREE.CanvasTexture;
  breakerDirectoryMap: THREE.CanvasTexture;
  breakerCautionMap: THREE.CanvasTexture;
  biometricFaceMap: THREE.CanvasTexture;
  fingerprintReticleMap: THREE.CanvasTexture;
  shutterPlateMap: THREE.CanvasTexture;
  rxSignPickupMap: THREE.CanvasTexture;
  rxSignDropOffMap: THREE.CanvasTexture;
  rxSignConsultMap: THREE.CanvasTexture;
  rxLabelVialMap: THREE.CanvasTexture;
  rxLabelBottleMap: THREE.CanvasTexture;
  rxColdCartonMap: THREE.CanvasTexture;
  fridgeLcdMap: THREE.CanvasTexture;
  storefrontVinylMap: THREE.CanvasTexture;
  blisterFoilMap: THREE.CanvasTexture;
  scaleLcdMap: THREE.CanvasTexture;
  stashStampMap: THREE.CanvasTexture;
  mylarBlackGoldMap: THREE.CanvasTexture;
  mylarEmeraldMap: THREE.CanvasTexture;
  receivingLabelMap: THREE.CanvasTexture;
  highValueStickerMap: THREE.CanvasTexture;
  watchDialMap: THREE.CanvasTexture;
  narcoticsSafeLcdMap: THREE.CanvasTexture;
  otcValanceSignMap: THREE.CanvasTexture;
  otcCoughCartonMap: THREE.CanvasTexture;
  syrupBottleLabelMap: THREE.CanvasTexture;
  rxKioskScreenMap: THREE.CanvasTexture;
  rxMonitorScreenMap: THREE.CanvasTexture;
  rxBagPrintMap: THREE.CanvasTexture;
  gunStoreHeaderHandgunsMap: THREE.CanvasTexture;
  gunStoreHeaderRiflesMap: THREE.CanvasTexture;
  gunStoreHeaderSnipersMap: THREE.CanvasTexture;
  armorMannequinPlacardMap: THREE.CanvasTexture;
  alarmKeypadLcdArmedMap: THREE.CanvasTexture;
  alarmKeypadLcdDisarmedMap: THREE.CanvasTexture;
  alarmKeypadFasciaMap: THREE.CanvasTexture;
  cctvLensReticleMap: THREE.CanvasTexture;
  tabletScreenMap: THREE.CanvasTexture;
  laptopScreenMap: THREE.CanvasTexture;
  laptopKeyboardMap: THREE.CanvasTexture;
  dslrLcdScreenMap: THREE.CanvasTexture;
  pcMotherboardPcbMap: THREE.CanvasTexture;
  pawnElectronicsHeaderMap: THREE.CanvasTexture;
  pawnElectronicsPlacardMap: THREE.CanvasTexture;
  gameBoxActionMap: THREE.CanvasTexture;
  gameBoxSportsMap: THREE.CanvasTexture;
  gameBoxShooterMap: THREE.CanvasTexture;
  pawnToolsHeaderMap: THREE.CanvasTexture;
  pawnToolsPlacardMap: THREE.CanvasTexture;
  pawnMusicHeaderMap: THREE.CanvasTexture;
  pawnMusicPlacardMap: THREE.CanvasTexture;
  pawnBrownHeaderMap: THREE.CanvasTexture;
  pawnBrownPlacardMap: THREE.CanvasTexture;
  clockDialRomanMap: THREE.CanvasTexture;
  goldAwardPlaqueMap: THREE.CanvasTexture;
  luxuryPlacardMap: THREE.CanvasTexture;
  guitarAmpGrilleMap: THREE.CanvasTexture;
  djVinylLabelMap: THREE.CanvasTexture;
  mpcScreenMap: THREE.CanvasTexture;
  rxBpScreenMap: THREE.CanvasTexture;
  rxDriveThruSignMap: THREE.CanvasTexture;
  rxWillCallLabelMap: THREE.CanvasTexture;
  rxDispensaryBayHeaderMap: THREE.CanvasTexture;
  officeCctvScreenMap: THREE.CanvasTexture;
  officePosLedgerScreenMap: THREE.CanvasTexture;
  officeCopierTouchMap: THREE.CanvasTexture;
  officeFileLabelMap: THREE.CanvasTexture;
  cashBundleMap: THREE.CanvasTexture;
  cashEdgeMap: THREE.CanvasTexture;
  officeMeshAlbedo: THREE.CanvasTexture;
  officeMeshRoughness: THREE.CanvasTexture;
  officeMeshNormal: THREE.CanvasTexture;
  officeLeatherRoughness: THREE.CanvasTexture;
  officeLeatherNormal: THREE.CanvasTexture;
  officeMagazineMap: THREE.CanvasTexture;
  officePaperReamMap: THREE.CanvasTexture;
  officeSafePlateMap: THREE.CanvasTexture;
  officeWhiteboardMap: THREE.CanvasTexture;
  officeCorkboardMap: THREE.CanvasTexture;
  officeBillCounterMap: THREE.CanvasTexture;
  officeTimeClockMap: THREE.CanvasTexture;
  officeWetFloorMap: THREE.CanvasTexture;
  officeFirstAidMap: THREE.CanvasTexture;
  officeFireHeaderMap: THREE.CanvasTexture;
  officeExtinguisherLabelMap: THREE.CanvasTexture;
  officeVendingBrandMap: THREE.CanvasTexture;
  officeCleanerLabelMap: THREE.CanvasTexture;
  officeShredBinMap: THREE.CanvasTexture;
  officeTrashBinMap: THREE.CanvasTexture;
  officeNetworkTagMap: THREE.CanvasTexture;
  officeTimecardHeaderMap: THREE.CanvasTexture;
  officeShippingBoxMap: THREE.CanvasTexture;
  rxControlledNoticeMap: THREE.CanvasTexture;
  rxFastMoverBinMap: THREE.CanvasTexture;
  fragileHandleStickerMap: THREE.CanvasTexture;
  lithiumWarningStickerMap: THREE.CanvasTexture;
  officeVoipScreenMap: THREE.CanvasTexture;
  bankAtmScreenMap: THREE.CanvasTexture;
  bankAtmHeaderMap: THREE.CanvasTexture;
  bankBrandSignMap: THREE.CanvasTexture;
  bankQueueScreenMap: THREE.CanvasTexture;
  bankTellerPosScreenMap: THREE.CanvasTexture;
  bankWaitSignMap: THREE.CanvasTexture;
  bankNightDropSignMap: THREE.CanvasTexture;
  bankDepositBoxPlateMap: THREE.CanvasTexture;
  chaseOakAlbedo: THREE.CanvasTexture;
  chaseOakRoughness: THREE.CanvasTexture;
  chaseOakNormal: THREE.CanvasTexture;
  chaseQuartzMap: THREE.CanvasTexture;
  bankTellerNumberSignMap: THREE.CanvasTexture;
  bankVaultKeypadMap: THREE.CanvasTexture;
  bankAtmPinPadMap: THREE.CanvasTexture;
  bankBrandTextOnlyMap: THREE.CanvasTexture;
  bankWalkInVaultSignMap: THREE.CanvasTexture;
  bankAlarmPlacardMap: THREE.CanvasTexture;
  bankHornStrobeSignMap: THREE.CanvasTexture;
  bankAlarmHubPlateMap: THREE.CanvasTexture;
  wsCherryAlbedo: THREE.CanvasTexture;
  wsCherryRoughness: THREE.CanvasTexture;
  wsCherryNormal: THREE.CanvasTexture;
  wsCreamMarbleMap: THREE.CanvasTexture;
  wsBrandCrestMap: THREE.CanvasTexture;
  wsTellerSignMap: THREE.CanvasTexture;
  wsTellerPosScreenMap: THREE.CanvasTexture;
  wsAtmHeaderMap: THREE.CanvasTexture;
  wsAtmScreenMap: THREE.CanvasTexture;
  wsCoinCounterScreenMap: THREE.CanvasTexture;
  wsCoinBagCanvasMap: THREE.CanvasTexture;
  wsDriveThruConsoleMap: THREE.CanvasTexture;
  wsMantrapSignMap: THREE.CanvasTexture;
  wsRateBoardMap: THREE.CanvasTexture;
  wsLoanScreenMap: THREE.CanvasTexture;
  wsCitManifestMap: THREE.CanvasTexture;
  mtSmokedWalnutAlbedo: THREE.CanvasTexture;
  mtSmokedWalnutRoughness: THREE.CanvasTexture;
  mtSmokedWalnutNormal: THREE.CanvasTexture;
  mtBlackMarbleMap: THREE.CanvasTexture;
  mtIvoryMarbleMap: THREE.CanvasTexture;
  mtBrandPlaqueMap: THREE.CanvasTexture;
  mtTellerHeaderMap: THREE.CanvasTexture;
  mtTellerScreenMap: THREE.CanvasTexture;
  mtSecurityGateSignMap: THREE.CanvasTexture;
  mtQueueSignMap: THREE.CanvasTexture;
  mtAtmHeaderMap: THREE.CanvasTexture;
  mtAtmScreenMap: THREE.CanvasTexture;
  mtWealthBoardMap: THREE.CanvasTexture;
  mtConciergeScreenMap: THREE.CanvasTexture;

  // Kit 13 — Microcenter PC Hardware & DDR5 RAM Heist Storefront
  mcRamPcbGoldMap: THREE.CanvasTexture;
  mcRamHeatsinkStickerMap: THREE.CanvasTexture;
  mcRamBox8000Map: THREE.CanvasTexture;
  mcRamBox6400Map: THREE.CanvasTexture;
  mcRamBox128Map: THREE.CanvasTexture;
  mcAisleRamHeaderMap: THREE.CanvasTexture;
  mcByoDeskBannerMap: THREE.CanvasTexture;
  mcVitrineHeaderMap: THREE.CanvasTexture;
  mcGondolaHeaderMap: THREE.CanvasTexture;
  mcPriceStripMap: THREE.CanvasTexture;
  mcPosScreenMap: THREE.CanvasTexture;
  mcMemtestScreenMap: THREE.CanvasTexture;
  mcGpuBoxMap: THREE.CanvasTexture;
  mcMoboBoxMap: THREE.CanvasTexture;
  mcSsdBoxMap: THREE.CanvasTexture;
  mcCartonStampMap: THREE.CanvasTexture;
  mcEasGateSignMap: THREE.CanvasTexture;
  mcGpuPlacardMap: THREE.CanvasTexture;
  mcByoPickupPlacardMap: THREE.CanvasTexture;
  mcCpuHeaderMap: THREE.CanvasTexture;
  mcCpuBoxMap: THREE.CanvasTexture;
  mcPartPickerScreenMap: THREE.CanvasTexture;
  mcMonitorHeaderMap: THREE.CanvasTexture;
  mcOledDemoScreenMap: THREE.CanvasTexture;
  mcPcShowcasePlacardMap: THREE.CanvasTexture;
  mcPsuBoxMap: THREE.CanvasTexture;
  mcDockSecurityStickerMap: THREE.CanvasTexture;
  mcCoreUltraBoxMap: THREE.CanvasTexture;
  mcBundlePromoMap: THREE.CanvasTexture;
  mcAioLcdScreenMap: THREE.CanvasTexture;
  mcEsportsMonitorMap: THREE.CanvasTexture;
  mcManifestSheetMap: THREE.CanvasTexture;
  mcPalletWaybillMap: THREE.CanvasTexture;

  dispose: () => void;
}

function buildBrushedMetalSet(maxAniso: number, wear: number) {
  const size = 256;
  const [ac, actx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);
  const [nc, nctx] = makeCanvas(size, size);

  actx.fillStyle = '#c8cdd4';
  actx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#5a5a5a';
  rctx.fillRect(0, 0, size, size);

  const rand = detroitPrng(1042);
  for (let y = 0; y < size; y++) {
    const streak = (rand() - 0.5) * 24;
    const base = Math.round(196 + streak);
    actx.fillStyle = `rgb(${base},${base + 2},${base + 5})`;
    actx.fillRect(0, y, size, 1);

    const rv = Math.round(78 + (rand() - 0.5) * (28 + wear * 34));
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(0, y, size, 1);
  }

  // Subtle handling micro-scratches
  const scratchCount = Math.round(18 + wear * 46);
  for (let i = 0; i < scratchCount; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 12 + rand() * 38;
    const ang = (rand() - 0.5) * 0.4;
    actx.strokeStyle = 'rgba(235,240,245,0.22)';
    actx.lineWidth = 1;
    actx.beginPath();
    actx.moveTo(x, y);
    actx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    actx.stroke();

    rctx.strokeStyle = 'rgba(130,130,130,0.45)';
    rctx.beginPath();
    rctx.moveTo(x, y);
    rctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    rctx.stroke();
  }

  const nImg = nctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const rowJitter = (rand() - 0.5) * 18;
    for (let x = 0; x < size; x++) {
      const p = (y * size + x) * 4;
      nImg.data[p] = Math.round(128 + (rand() - 0.5) * 8);
      nImg.data[p + 1] = Math.round(128 + rowJitter);
      nImg.data[p + 2] = 255;
      nImg.data[p + 3] = 255;
    }
  }
  nctx.putImageData(nImg, 0, 0);

  return {
    albedo: configureTex(new THREE.CanvasTexture(ac), maxAniso, true, 2, 2),
    roughness: configureTex(new THREE.CanvasTexture(rc), maxAniso, false, 2, 2),
    normal: configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 2, 2),
  };
}

function buildWalnutWoodSet(maxAniso: number, wear: number) {
  const size = 256;
  const [ac, actx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);
  const [nc, nctx] = makeCanvas(size, size);

  actx.fillStyle = '#4e3424';
  actx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#929292';
  rctx.fillRect(0, 0, size, size);

  const rand = detroitPrng(2219);
  for (let y = 0; y < size; y++) {
    const wave = Math.sin(y * 0.08) * 10 + Math.sin(y * 0.27) * 5;
    const tone = Math.round((rand() - 0.5) * 18 + wave);
    const r = THREE.MathUtils.clamp(78 + tone, 36, 118);
    const g = THREE.MathUtils.clamp(50 + Math.round(tone * 0.68), 24, 82);
    const b = THREE.MathUtils.clamp(34 + Math.round(tone * 0.45), 16, 58);
    actx.fillStyle = `rgb(${r},${g},${b})`;
    actx.fillRect(0, y, size, 1);

    const rv = THREE.MathUtils.clamp(Math.round(126 + (rand() - 0.5) * 32 + wear * 28), 75, 220);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(0, y, size, 1);
  }

  // Subtle counter wear scuffs
  for (let i = 0; i < Math.round(10 + wear * 32); i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 12 + rand() * 34;
    actx.fillStyle = 'rgba(130, 98, 74, 0.16)';
    actx.fillRect(x, y, w, 2);
    rctx.fillStyle = 'rgba(205, 205, 205, 0.25)';
    rctx.fillRect(x, y, w, 3);
  }

  const nImg = nctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const grain = Math.sin(y * 0.35) * 14 + (rand() - 0.5) * 12;
    for (let x = 0; x < size; x++) {
      const p = (y * size + x) * 4;
      nImg.data[p] = 128;
      nImg.data[p + 1] = Math.round(128 + grain);
      nImg.data[p + 2] = 255;
      nImg.data[p + 3] = 255;
    }
  }
  nctx.putImageData(nImg, 0, 0);

  return {
    albedo: configureTex(new THREE.CanvasTexture(ac), maxAniso, true, 1.5, 1.5),
    roughness: configureTex(new THREE.CanvasTexture(rc), maxAniso, false, 1.5, 1.5),
    normal: configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 1.5, 1.5),
  };
}

function buildChaseOakSet(maxAniso: number, wear: number) {
  const size = 256;
  const [ac, actx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);
  const [nc, nctx] = makeCanvas(size, size);

  actx.fillStyle = '#d7be98';
  actx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#848484';
  rctx.fillRect(0, 0, size, size);

  const rand = detroitPrng(4921);
  // Vertical rift-cut blonde European oak grain
  for (let x = 0; x < size; x++) {
    const band = Math.sin(x * 0.11) * 7 + Math.sin(x * 0.43) * 4;
    const tone = Math.round((rand() - 0.5) * 14 + band);
    const r = THREE.MathUtils.clamp(216 + tone, 186, 240);
    const g = THREE.MathUtils.clamp(191 + Math.round(tone * 0.92), 162, 218);
    const b = THREE.MathUtils.clamp(151 + Math.round(tone * 0.82), 124, 182);
    actx.fillStyle = `rgb(${r},${g},${b})`;
    actx.fillRect(x, 0, 1, size);

    const rv = THREE.MathUtils.clamp(Math.round(124 + (rand() - 0.5) * 24 + wear * 20), 86, 195);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, 0, 1, size);
  }

  // Fine quarter-sawn vertical medullary pores
  for (let i = 0; i < 160; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    const len = 14 + Math.floor(rand() * 38);
    actx.fillStyle = 'rgba(154, 122, 82, 0.22)';
    actx.fillRect(px, py, 1, len);
  }

  const nImg = nctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const grain = Math.sin(x * 0.42) * 9 + (rand() - 0.5) * 6;
      const p = (y * size + x) * 4;
      nImg.data[p] = Math.round(128 + grain);
      nImg.data[p + 1] = 128;
      nImg.data[p + 2] = 255;
      nImg.data[p + 3] = 255;
    }
  }
  nctx.putImageData(nImg, 0, 0);

  return {
    albedo: configureTex(new THREE.CanvasTexture(ac), maxAniso, true, 1.5, 1.5),
    roughness: configureTex(new THREE.CanvasTexture(rc), maxAniso, false, 1.5, 1.5),
    normal: configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 1.5, 1.5),
  };
}

function buildChaseQuartzMap(maxAniso: number) {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#f6f8fb';
  ctx.fillRect(0, 0, size, size);

  const rand = detroitPrng(7741);
  // Subtle Calacatta diagonal mineral veins
  for (let v = 0; v < 9; v++) {
    ctx.strokeStyle = v % 2 === 0 ? 'rgba(203, 213, 225, 0.46)' : 'rgba(182, 194, 210, 0.28)';
    ctx.lineWidth = 1.2 + rand() * 1.8;
    ctx.beginPath();
    let x = 0;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 1; s <= 8; s++) {
      x = (s / 8) * size;
      y += (rand() - 0.45) * 28;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Micro-mineral sparkle flecks
  for (let f = 0; f < 280; f++) {
    ctx.fillStyle = f % 3 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(200,210,224,0.45)';
    ctx.fillRect(rand() * size, rand() * size, 1.5, 1.5);
  }
  return configureTex(new THREE.CanvasTexture(c), maxAniso, true, 1.6, 1.6);
}

function buildWesternCherryWoodSet(maxAniso: number, wear: number) {
  const size = 256;
  const [ac, actx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);
  const [nc, nctx] = makeCanvas(size, size);

  actx.fillStyle = '#6f2f1e';
  actx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#707070';
  rctx.fillRect(0, 0, size, size);

  const rand = detroitPrng(6134);
  for (let x = 0; x < size; x++) {
    const wave = Math.sin(x * 0.14) * 9 + Math.sin(x * 0.39) * 5;
    const tone = Math.round((rand() - 0.5) * 14 + wave);
    const r = THREE.MathUtils.clamp(112 + tone, 72, 148);
    const g = THREE.MathUtils.clamp(48 + Math.round(tone * 0.55), 26, 76);
    const b = THREE.MathUtils.clamp(30 + Math.round(tone * 0.38), 16, 52);
    actx.fillStyle = `rgb(${r},${g},${b})`;
    actx.fillRect(x, 0, 1, size);

    const rv = THREE.MathUtils.clamp(Math.round(108 + (rand() - 0.5) * 24 + wear * 22), 70, 185);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, 0, 1, size);
  }
  for (let i = 0; i < 140; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    actx.fillStyle = 'rgba(42, 16, 10, 0.28)';
    actx.fillRect(px, py, 1, 14 + Math.floor(rand() * 34));
  }
  const nImg = nctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const grain = Math.sin(x * 0.38) * 10 + (rand() - 0.5) * 6;
      const p = (y * size + x) * 4;
      nImg.data[p] = Math.round(128 + grain);
      nImg.data[p + 1] = 128;
      nImg.data[p + 2] = 255;
      nImg.data[p + 3] = 255;
    }
  }
  nctx.putImageData(nImg, 0, 0);
  return {
    albedo: configureTex(new THREE.CanvasTexture(ac), maxAniso, true, 1.5, 1.5),
    roughness: configureTex(new THREE.CanvasTexture(rc), maxAniso, false, 1.5, 1.5),
    normal: configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 1.5, 1.5),
  };
}

function buildCreamTravertineMarbleMap(maxAniso: number) {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#efe7d6';
  ctx.fillRect(0, 0, size, size);

  const rand = detroitPrng(8823);
  for (let y = 0; y < size; y += 3) {
    const warm = Math.round((rand() - 0.5) * 12);
    ctx.fillStyle = `rgba(${226 + warm}, ${212 + warm}, ${188 + warm}, 0.32)`;
    ctx.fillRect(0, y, size, 2);
  }
  for (let v = 0; v < 11; v++) {
    ctx.strokeStyle = v % 2 === 0 ? 'rgba(176, 146, 104, 0.36)' : 'rgba(205, 178, 134, 0.28)';
    ctx.lineWidth = 1.1 + rand() * 2.1;
    ctx.beginPath();
    let x = 0;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 1; s <= 8; s++) {
      x = (s / 8) * size;
      y += (rand() - 0.45) * 20;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return configureTex(new THREE.CanvasTexture(c), maxAniso, true, 1.6, 1.6);
}

function buildMetroSmokedWalnutSet(maxAniso: number, wear: number) {
  const size = 256;
  const [ac, actx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);
  const [nc, nctx] = makeCanvas(size, size);

  actx.fillStyle = '#362419';
  actx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#787878';
  rctx.fillRect(0, 0, size, size);

  const rand = detroitPrng(1924);
  for (let x = 0; x < size; x++) {
    const wave = Math.sin(x * 0.16) * 7 + Math.sin(x * 0.43) * 4;
    const tone = Math.round((rand() - 0.5) * 12 + wave);
    const r = THREE.MathUtils.clamp(56 + tone, 32, 86);
    const g = THREE.MathUtils.clamp(38 + Math.round(tone * 0.72), 20, 62);
    const b = THREE.MathUtils.clamp(27 + Math.round(tone * 0.55), 14, 46);
    actx.fillStyle = `rgb(${r},${g},${b})`;
    actx.fillRect(x, 0, 1, size);

    const rv = THREE.MathUtils.clamp(Math.round(112 + (rand() - 0.5) * 24 + wear * 20), 72, 184);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, 0, 1, size);
  }
  for (let i = 0; i < 120; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    actx.fillStyle = 'rgba(20, 12, 8, 0.34)';
    actx.fillRect(px, py, 1, 12 + Math.floor(rand() * 28));
  }
  const nImg = nctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const grain = Math.sin(x * 0.42) * 10 + (rand() - 0.5) * 6;
      const p = (y * size + x) * 4;
      nImg.data[p] = Math.round(128 + grain);
      nImg.data[p + 1] = 128;
      nImg.data[p + 2] = 255;
      nImg.data[p + 3] = 255;
    }
  }
  nctx.putImageData(nImg, 0, 0);
  return {
    albedo: configureTex(new THREE.CanvasTexture(ac), maxAniso, true, 1.5, 1.5),
    roughness: configureTex(new THREE.CanvasTexture(rc), maxAniso, false, 1.5, 1.5),
    normal: configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 1.5, 1.5),
  };
}

function buildNeroMarquinaMarbleMap(maxAniso: number) {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#15181e';
  ctx.fillRect(0, 0, size, size);

  const rand = detroitPrng(1928);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(34, 39, 48, 0.25)' : 'rgba(12, 14, 18, 0.25)';
    ctx.fillRect(rand() * size, rand() * size, 8 + rand() * 18, 4 + rand() * 12);
  }
  for (let v = 0; v < 12; v++) {
    ctx.strokeStyle = v % 3 === 0 ? 'rgba(216, 192, 136, 0.42)' : 'rgba(236, 234, 228, 0.34)';
    ctx.lineWidth = v % 3 === 0 ? 1.0 + rand() * 1.4 : 1.4 + rand() * 2.2;
    ctx.beginPath();
    let x = 0;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 1; s <= 9; s++) {
      x = (s / 9) * size;
      y += (rand() - 0.35) * 26;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return configureTex(new THREE.CanvasTexture(c), maxAniso, true, 1.5, 1.5);
}

function buildIvoryCalacattaMarbleMap(maxAniso: number) {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#f5f1e8';
  ctx.fillRect(0, 0, size, size);

  const rand = detroitPrng(1932);
  for (let y = 0; y < size; y += 3) {
    const shift = Math.round((rand() - 0.5) * 8);
    ctx.fillStyle = `rgba(${238 + shift}, ${232 + shift}, ${220 + shift}, 0.28)`;
    ctx.fillRect(0, y, size, 2);
  }
  for (let v = 0; v < 10; v++) {
    ctx.strokeStyle = v % 2 === 0 ? 'rgba(182, 152, 98, 0.32)' : 'rgba(148, 152, 160, 0.26)';
    ctx.lineWidth = 1.2 + rand() * 2.4;
    ctx.beginPath();
    let x = 0;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 1; s <= 8; s++) {
      x = (s / 8) * size;
      y += (rand() - 0.45) * 22;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return configureTex(new THREE.CanvasTexture(c), maxAniso, true, 1.6, 1.6);
}

function buildPaintedSteelSet(maxAniso: number, wear: number) {
  const size = 256;
  const [rc, rctx] = makeCanvas(size, size);
  const [nc, nctx] = makeCanvas(size, size);
  const rand = detroitPrng(3377);

  const rImg = rctx.createImageData(size, size);
  const nImg = nctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const p = i * 4;
    const rv = THREE.MathUtils.clamp(Math.round(98 + (rand() - 0.5) * (24 + wear * 45)), 55, 210);
    rImg.data[p] = rv;
    rImg.data[p + 1] = rv;
    rImg.data[p + 2] = rv;
    rImg.data[p + 3] = 255;

    nImg.data[p] = Math.round(128 + (rand() - 0.5) * 18);
    nImg.data[p + 1] = Math.round(128 + (rand() - 0.5) * 18);
    nImg.data[p + 2] = 255;
    nImg.data[p + 3] = 255;
  }
  rctx.putImageData(rImg, 0, 0);
  nctx.putImageData(nImg, 0, 0);

  return {
    roughness: configureTex(new THREE.CanvasTexture(rc), maxAniso, false, 2, 2),
    normal: configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 2, 2),
  };
}

function buildVelvetSet(maxAniso: number) {
  const size = 128;
  const [rc, rctx] = makeCanvas(size, size);
  const [nc, nctx] = makeCanvas(size, size);
  const rand = detroitPrng(4488);
  const rImg = rctx.createImageData(size, size);
  const nImg = nctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const p = i * 4;
    const rv = Math.round(218 + rand() * 34);
    rImg.data[p] = rv;
    rImg.data[p + 1] = rv;
    rImg.data[p + 2] = rv;
    rImg.data[p + 3] = 255;

    nImg.data[p] = Math.round(128 + (rand() - 0.5) * 44);
    nImg.data[p + 1] = Math.round(128 + (rand() - 0.5) * 44);
    nImg.data[p + 2] = 255;
    nImg.data[p + 3] = 255;
  }
  rctx.putImageData(rImg, 0, 0);
  nctx.putImageData(nImg, 0, 0);
  return {
    roughness: configureTex(new THREE.CanvasTexture(rc), maxAniso, false, 6, 6),
    normal: configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 6, 6),
  };
}

function buildTapeCrinkleSet(maxAniso: number) {
  const size = 256;
  const [ac, actx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);
  const [nc, nctx] = makeCanvas(size, size);
  const rand = detroitPrng(5599);

  actx.fillStyle = '#b98f5c';
  actx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#707070';
  rctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 65; i++) {
    const x0 = rand() * size;
    const y0 = rand() * size;
    const x1 = x0 + (rand() - 0.5) * 90;
    const y1 = y0 + (rand() - 0.5) * 90;
    actx.strokeStyle = rand() > 0.5 ? 'rgba(220,185,140,0.22)' : 'rgba(130,90,50,0.2)';
    actx.lineWidth = 2 + rand() * 3;
    actx.beginPath();
    actx.moveTo(x0, y0);
    actx.lineTo(x1, y1);
    actx.stroke();

    rctx.strokeStyle = rand() > 0.5 ? 'rgba(180,180,180,0.35)' : 'rgba(60,60,60,0.35)';
    rctx.lineWidth = 2 + rand() * 4;
    rctx.beginPath();
    rctx.moveTo(x0, y0);
    rctx.lineTo(x1, y1);
    rctx.stroke();
  }

  const nImg = nctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p = (y * size + x) * 4;
      const cr = Math.sin(x * 0.12 + Math.cos(y * 0.09) * 2.5) * 26;
      nImg.data[p] = Math.round(128 + cr + (rand() - 0.5) * 14);
      nImg.data[p + 1] = Math.round(128 - cr * 0.8 + (rand() - 0.5) * 14);
      nImg.data[p + 2] = 255;
      nImg.data[p + 3] = 255;
    }
  }
  nctx.putImageData(nImg, 0, 0);

  return {
    albedo: configureTex(new THREE.CanvasTexture(ac), maxAniso, true, 1, 1),
    roughness: configureTex(new THREE.CanvasTexture(rc), maxAniso, false, 1, 1),
    normal: configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 1, 1),
  };
}

function buildScuffedSteelSet(maxAniso: number, wear: number) {
  const size = 256;
  const [ac, actx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);
  const rand = detroitPrng(6677);

  actx.fillStyle = '#aeb5be';
  actx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#626262';
  rctx.fillRect(0, 0, size, size);

  const nScuffs = Math.round(35 + wear * 65);
  for (let i = 0; i < nScuffs; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 30;
    const a = rand() * Math.PI;
    actx.strokeStyle = rand() > 0.4 ? 'rgba(72,78,86,0.22)' : 'rgba(235,240,248,0.22)';
    actx.lineWidth = 1 + rand() * 1.6;
    actx.beginPath();
    actx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
    actx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    actx.stroke();

    rctx.strokeStyle = 'rgba(170,170,170,0.4)';
    rctx.lineWidth = 1.5;
    rctx.beginPath();
    rctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
    rctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    rctx.stroke();
  }

  return {
    albedo: configureTex(new THREE.CanvasTexture(ac), maxAniso, true, 1, 1),
    roughness: configureTex(new THREE.CanvasTexture(rc), maxAniso, false, 1, 1),
  };
}

function buildFresnelNormalMap(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const [nc, nctx] = makeCanvas(size, size);
  const img = nctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p = (y * size + x) * 4;
      const cellX = ((x % 32) / 32) - 0.5;
      const cellY = ((y % 48) / 48) - 0.5;
      const r = Math.sqrt(cellX * cellX + cellY * cellY);
      const ridge = Math.sin(r * 34) * 48;
      const nx = Math.round(128 + cellX * 64 + ridge * 0.4);
      const ny = Math.round(128 + cellY * 64 + ridge * 0.6);
      img.data[p] = THREE.MathUtils.clamp(nx, 20, 235);
      img.data[p + 1] = THREE.MathUtils.clamp(ny, 20, 235);
      img.data[p + 2] = 245;
      img.data[p + 3] = 255;
    }
  }
  nctx.putImageData(img, 0, 0);
  return configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 2, 2);
}

function buildKnurlNormalMap(maxAniso: number): THREE.CanvasTexture {
  const size = 128;
  const [nc, nctx] = makeCanvas(size, size);
  const img = nctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p = (y * size + x) * 4;
      const ridge = Math.sin((x / size) * Math.PI * 32) * 58;
      img.data[p] = THREE.MathUtils.clamp(Math.round(128 + ridge), 20, 235);
      img.data[p + 1] = 128;
      img.data[p + 2] = 245;
      img.data[p + 3] = 255;
    }
  }
  nctx.putImageData(img, 0, 0);
  return configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 2, 1);
}

function buildGripStippleNormalMap(maxAniso: number): THREE.CanvasTexture {
  const size = 128;
  const [nc, nctx] = makeCanvas(size, size);
  const img = nctx.createImageData(size, size);
  const rand = detroitPrng(7717);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p = (y * size + x) * 4;
      // Diamond checkering + organic micro-stipple dimples
      const gx = ((x + (y % 8 < 4 ? 2 : 0)) % 8) - 4;
      const gy = (y % 8) - 4;
      const dist = Math.sqrt(gx * gx + gy * gy);
      const jitter = (rand() - 0.5) * 28;
      const nx = Math.round(128 + (dist < 3.2 ? gx * 22 : 0) + jitter);
      const ny = Math.round(128 + (dist < 3.2 ? gy * 22 : 0) + jitter);
      img.data[p] = THREE.MathUtils.clamp(nx, 24, 232);
      img.data[p + 1] = THREE.MathUtils.clamp(ny, 24, 232);
      img.data[p + 2] = 246;
      img.data[p + 3] = 255;
    }
  }
  nctx.putImageData(img, 0, 0);
  return configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 6, 6);
}

function buildCorduraNormalMap(maxAniso: number): THREE.CanvasTexture {
  const size = 128;
  const [nc, nctx] = makeCanvas(size, size);
  const img = nctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p = (y * size + x) * 4;
      // 1000D Cordura basket-weave warp/weft pattern
      const blockX = Math.floor(x / 4);
      const blockY = Math.floor(y / 4);
      const isWarp = (blockX + blockY) % 2 === 0;
      const local = isWarp ? ((x % 4) - 1.5) : ((y % 4) - 1.5);
      const nx = isWarp ? 128 + local * 30 : 128;
      const ny = isWarp ? 128 : 128 + local * 30;
      img.data[p] = THREE.MathUtils.clamp(Math.round(nx), 24, 232);
      img.data[p + 1] = THREE.MathUtils.clamp(Math.round(ny), 24, 232);
      img.data[p + 2] = 244;
      img.data[p + 3] = 255;
    }
  }
  nctx.putImageData(img, 0, 0);
  return configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 8, 8);
}

function buildCannabisBudSet(maxAniso: number) {
  const size = 256;
  const [ac, actx] = makeCanvas(size, size);
  const [nc, nctx] = makeCanvas(size, size);
  const rand = detroitPrng(4207);

  actx.fillStyle = '#2d5228';
  actx.fillRect(0, 0, size, size);
  nctx.fillStyle = '#8080ff';
  nctx.fillRect(0, 0, size, size);

  // Overlapping botanical calyx clusters
  for (let i = 0; i < 190; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = 6 + rand() * 14;
    const ry = 5 + rand() * 11;
    const shade = rand();
    actx.fillStyle =
      shade > 0.72
        ? 'rgba(116, 168, 86, 0.76)'
        : shade > 0.35
          ? 'rgba(64, 114, 52, 0.78)'
          : 'rgba(34, 62, 30, 0.82)';
    actx.beginPath();
    actx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    actx.fill();

    // Subtle bumpy calyx normal highlight
    const nx = Math.round(128 + (rand() - 0.5) * 90);
    const ny = Math.round(128 + (rand() - 0.5) * 90);
    nctx.fillStyle = `rgb(${nx},${ny},242)`;
    nctx.beginPath();
    nctx.ellipse(cx, cy, rx * 0.8, ry * 0.8, 0, 0, Math.PI * 2);
    nctx.fill();
  }

  // Amber/orange stigmas (hairs)
  for (let i = 0; i < 95; i++) {
    const x0 = rand() * size;
    const y0 = rand() * size;
    const ang = rand() * Math.PI * 2;
    const len = 5 + rand() * 9;
    actx.strokeStyle = rand() > 0.4 ? 'rgba(217, 119, 6, 0.86)' : 'rgba(180, 83, 9, 0.84)';
    actx.lineWidth = 1.6;
    actx.beginPath();
    actx.moveTo(x0, y0);
    actx.quadraticCurveTo(x0 + Math.cos(ang + 0.5) * len * 0.6, y0 + Math.sin(ang + 0.5) * len * 0.6, x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
    actx.stroke();
  }

  // Frosted white-gold trichome crystal speckles
  for (let i = 0; i < 360; i++) {
    const x = rand() * size;
    const y = rand() * size;
    actx.fillStyle = rand() > 0.35 ? 'rgba(236, 253, 224, 0.72)' : 'rgba(250, 240, 200, 0.6)';
    actx.fillRect(x, y, 1.8, 1.8);
  }

  return {
    albedo: configureTex(new THREE.CanvasTexture(ac), maxAniso, true, 2, 2),
    normal: configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 2, 2),
  };
}

function buildContactShadowMap(): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(6, 8, 12, 0.72)');
  grad.addColorStop(0.55, 'rgba(8, 10, 14, 0.34)');
  grad.addColorStop(1.0, 'rgba(8, 10, 14, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeLabelTexture(
  maxAniso: number,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(w, h);
  draw(ctx, w, h);
  return configureTex(new THREE.CanvasTexture(c), maxAniso, true, 1, 1);
}

export function createDetroitTextures(maxAniso: number, wear = 0.45): DetroitTextureSet {
  const brushed = buildBrushedMetalSet(maxAniso, wear);
  const walnut = buildWalnutWoodSet(maxAniso, wear);
  const chaseOak = buildChaseOakSet(maxAniso, wear);
  const chaseQuartzMap = buildChaseQuartzMap(maxAniso);
  const wsCherry = buildWesternCherryWoodSet(maxAniso, wear);
  const wsCreamMarbleMap = buildCreamTravertineMarbleMap(maxAniso);
  const mtSmokedWalnut = buildMetroSmokedWalnutSet(maxAniso, wear);
  const mtBlackMarbleMap = buildNeroMarquinaMarbleMap(maxAniso);
  const mtIvoryMarbleMap = buildIvoryCalacattaMarbleMap(maxAniso);
  const steel = buildPaintedSteelSet(maxAniso, wear);
  const velvet = buildVelvetSet(maxAniso);
  const tape = buildTapeCrinkleSet(maxAniso);
  const scuffed = buildScuffedSteelSet(maxAniso, wear);
  const fresnelNormal = buildFresnelNormalMap(maxAniso);
  const knurlNormal = buildKnurlNormalMap(maxAniso);
  const stippledPolymerNormal = buildGripStippleNormalMap(maxAniso);
  const corduraNormal = buildCorduraNormalMap(maxAniso);
  const bud = buildCannabisBudSet(maxAniso);
  const contactShadowMap = buildContactShadowMap();

  const makeDeliLabel = (
    bg: string,
    accent: string,
    brand: string,
    strain: string,
    meta: string,
    thc: string,
    weightBadge: string,
  ) =>
    makeLabelTexture(maxAniso, 512, 192, (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = accent;
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(brand, 24, 42);
      // Bulk weight tag pill on top right
      ctx.fillStyle = accent;
      ctx.fillRect(w - 134, 18, 112, 34);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(weightBadge, w - 122, 41);
      // Strain headline
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 38px sans-serif';
      ctx.fillText(strain, 24, 96);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 18px monospace';
      ctx.fillText(meta, 24, 134);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(24, 148, 170, 28);
      ctx.fillStyle = '#f0fdf4';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText(thc, 34, 168);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 15px monospace';
      ctx.fillText('DELI STYLE · WEIGH TO ORDER', 210, 168);
    });

  const strainJarLabel = makeDeliLabel(
    '#121614',
    '#d4af37',
    'MOTOR CITY EXOTICS · DELI',
    'WOODWARD KUSH',
    'INDICA · BULK APOTHECARY · DETROIT MI',
    '31.4% THC',
    '112G QP',
  );
  const strainGelatoLabel = makeDeliLabel(
    '#131420',
    '#34d399',
    'BELLE ISLE TOP SHELF',
    'EASTSIDE GELATO',
    'HYBRID · FROSTED EXOTIC · DETROIT MI',
    '32.8% THC',
    '224G HP',
  );
  const strainRuntzLabel = makeDeliLabel(
    '#1b1318',
    '#f59e0b',
    '313 RESERVE CANNABIS',
    '8 MILE RUNTZ',
    'EXOTIC · HAND-TRIMMED · DETROIT MI',
    '33.1% THC',
    '448G LB',
  );
  const deliPlacardMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#0f1216';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#d4af37';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('DELI TOP SHELF', 18, 38);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('$10 / G · $180 OZ', 18, 78);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('FRESH BULK JARS · 31%+ THC', 18, 108);
  });

  const armorPatchMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#181b20';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#eab308';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('NIJ LEVEL IV', 42, 48);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('CERAMIC PLATE', 42, 82);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('MOTOR CITY ARMOR · 313', 28, 108);
  });

  const tacticalPlacardMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#0f1216';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('TACTICAL & SURPLUS', 18, 38);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 19px monospace';
    ctx.fillText('LEVEL IV · ORDNANCE', 18, 74);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('CARRIER $499 · M67/M84', 18, 106);
  });

  const makeAmmoTex = (bg: string, stripe: string, accent: string, brand: string, cal: string, sub: string, isShell = false) =>
    makeLabelTexture(maxAniso, 512, 256, (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      // Fold/crease cardboard edge frame
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      // Top header stripe
      ctx.fillStyle = stripe;
      ctx.fillRect(0, 0, w, 54);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 52, w, 5);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(brand, 24, 36);
      // Caliber headline
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 58px sans-serif';
      ctx.fillText(cal, 24, 134);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 19px monospace';
      ctx.fillText(sub, 24, 174);
      // Graphic cartridge / shell badge on right
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(w - 134, 72, 110, 110);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(w - 134, 72, 110, 110);
      if (isShell) {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(w - 94, 86, 30, 56);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(w - 94, 142, 30, 26);
      } else {
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(w - 79, 102, 12, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#eab308';
        ctx.fillRect(w - 91, 102, 24, 62);
      }
      // Bottom safety & barcode strip
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(24, 198, 160, 38);
      ctx.fillStyle = '#111827';
      for (let x = 32; x < 176; x += 6) {
        ctx.fillRect(x, 203, x % 12 === 0 ? 3 : 1.5, 28);
      }
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('KEEP OUT OF REACH OF CHILDREN', 202, 222);
    });

  const ammo45Label = makeAmmoTex('#1d222b', '#991b1b', '#f59e0b', 'DETROIT DEFENSE', '.45 ACP', '230 GR FMJ · 50 RDS', false);
  const ammo9mmLabel = makeAmmoTex('#172030', '#b45309', '#38bdf8', 'RUSTBELT BALLISTICS', '9MM LUGER', '115 GR JHP · 50 RDS', false);
  const ammo12gaLabel = makeAmmoTex('#281618', '#b91c1c', '#facc15', 'MOTOR CITY MAGNUM', '12 GAUGE', '00 BUCK · 25 SHELLS', true);

  const ammoPriceTagMap = makeLabelTexture(maxAniso, 1024, 96, (ctx, w, h) => {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, w, h);
    const items = [
      { x: 18, w: 300, bg: '#991b1b', title: '.45 ACP 230GR FMJ', price: '$34.99' },
      { x: 362, w: 300, bg: '#b45309', title: '9MM LUGER 115GR', price: '$24.99' },
      { x: 706, w: 300, bg: '#111827', title: '12GA 00 BUCKSHOT', price: '$19.99' },
    ];
    items.forEach((it) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(it.x, 8, it.w, h - 16);
      ctx.fillStyle = it.bg;
      ctx.fillRect(it.x, 8, 92, h - 16);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(it.price, it.x + 8, 58);
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(it.title, it.x + 104, 55);
    });
  });

  const breakerDirectoryMap = makeLabelTexture(maxAniso, 256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(14, 14, w - 28, 56);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('CIRCUIT DIRECTORY', 34, 38);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 12px monospace';
    ctx.fillText('120/240V · MOTOR CITY ELEC', 28, 58);
    const labels = [
      '01 MAIN DISCONNECT',
      '02 DISPLAY VITRINES',
      '03 SHUTTER MOTOR',
      '04 BIOMETRIC ACCESS',
      '05 CCTV DVR RACK',
      '06 SIREN / STROBE',
      '07 RX COOLER UNIT',
      '08 SIGNAGE / EXTERIOR',
      '09 REGISTER POS',
      '10 REAR DOOR MAGLOCK',
    ];
    labels.forEach((lbl, idx) => {
      const y = 90 + idx * 40;
      ctx.fillStyle = idx % 2 === 0 ? '#e2e8f0' : '#ffffff';
      ctx.fillRect(16, y, w - 32, 34);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.strokeRect(16, y, w - 32, 34);
      ctx.fillStyle = idx === 0 ? '#b91c1c' : '#0f172a';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(lbl, 24, y + 22);
    });
  });

  const breakerCautionMap = makeLabelTexture(maxAniso, 512, 192, (ctx, w, h) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(12, 12, w - 24, 52);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('WARNING · 240V', 102, 49);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('SECURITY POWER PANEL', 92, 108);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 17px monospace';
    ctx.fillText('ARC FLASH HAZARD · LOCKOUT BEFORE SERVICE', 30, 150);
    // Corner rivet heads
    for (const [rx, ry] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(rx, ry, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const biometricFaceMap = makeLabelTexture(maxAniso, 256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0f141c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    // Upper OLED & RFID Card Reader Graphic
    ctx.fillStyle = '#16202e';
    ctx.fillRect(20, 22, w - 40, 104);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('WOLVERINE SEC', 56, 46);
    // RFID wave arcs
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(46, 86, i * 8, -0.7, 0.7);
      ctx.stroke();
    }
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('TAP HID CARD', 82, 82);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '600 13px monospace';
    ctx.fillText('OR SCAN FINGER', 82, 104);
    // Lower sensor surround graphic
    ctx.fillStyle = '#08111c';
    ctx.fillRect(36, 360, w - 72, 128);
  });

  const fingerprintReticleMap = makeLabelTexture(maxAniso, 256, 256, (ctx, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 128);
    grad.addColorStop(0, '#0c4a6e');
    grad.addColorStop(0.65, '#072233');
    grad.addColorStop(1, '#030d14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Optical etched fingerprint whorls & target reticle
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 7; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, i * 11, i * 15, 0, 0.25, Math.PI * 1.82);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, w - 36, h - 36);
  });

  const shutterPlateMap = makeLabelTexture(maxAniso, 256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#242933';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    // Header nameplate
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(22, 22, w - 44, 58);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('ROLL-DOWN GATE', 44, 48);
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('MOTOR CITY SHUTTER CTRL', 34, 68);

    // Clean legend badges positioned cleanly ABOVE each switch/lamp (zero hardware overlap)
    const drawLegendBadge = (x: number, y: number, bw: number, text: string, bg: string, fg: string) => {
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, bw, 22);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, bw, 22);
      ctx.fillStyle = fg;
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(text, x + bw * 0.5, y + 16);
    };

    // Left column (buttons at y_3d = 0.184, 0.122, 0.058 -> uv top badges)
    drawLegendBadge(28, 102, 86, 'OPEN', '#0f172a', '#4ade80');
    drawLegendBadge(28, 214, 86, 'E-STOP', '#7f1d1d', '#fecaca');
    drawLegendBadge(28, 344, 86, 'CLOSE', '#0f172a', '#e2e8f0');

    // Right column (pilot lamps & key override)
    drawLegendBadge(146, 102, 82, 'ARMED', '#0f172a', '#fbbf24');
    drawLegendBadge(146, 214, 82, 'KEY OVR', '#0f172a', '#cbd5e1');
    drawLegendBadge(146, 344, 82, 'LOCKED', '#0f172a', '#f87171');
    ctx.textAlign = 'left';
  });

  const makeRxSign = (bg: string, fg: string, accent: string, title: string, sub: string) =>
    makeLabelTexture(maxAniso, 512, 192, (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 22, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      // Rx symbol badge
      ctx.fillStyle = accent;
      ctx.fillRect(36, 36, 76, 76);
      ctx.fillStyle = bg;
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText('Rx', 48, 88);
      // Title & subtitle
      ctx.fillStyle = fg;
      ctx.font = 'bold 48px sans-serif';
      ctx.fillText(title, 128, 86);
      ctx.font = '600 18px sans-serif';
      ctx.fillStyle = accent;
      ctx.fillText(sub, 128, 132);
    });

  const rxSignPickupMap = makeRxSign('#0c4a6e', '#ffffff', '#38bdf8', 'Rx PICKUP', 'CASS CORRIDOR PHARMACY · WINDOW 1');
  const rxSignDropOffMap = makeRxSign('#14532d', '#ffffff', '#4ade80', 'DROP OFF', 'PRESCRIPTIONS & INSURANCE · WINDOW 2');
  const rxSignConsultMap = makeRxSign('#f8fafc', '#0f172a', '#0284c7', 'CONSULTATION', 'CLINICAL PHARMACIST · PRIVATE BAY');

  const rxLabelVialMap = makeLabelTexture(maxAniso, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f4c81';
    ctx.fillRect(0, 0, w, 50);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('CASS CORRIDOR PHARMACY · DETROIT MI', 18, 33);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('Rx #409281   QTY: 30', 18, 92);
    ctx.font = '600 21px sans-serif';
    ctx.fillText('HYDROCODONE / APAP 10-325MG', 18, 128);
    ctx.font = '600 18px sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText('TAKE 1 TABLET EVERY 6 HOURS AS NEEDED', 18, 158);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(18, 178, 256, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('C-II CONTROLLED SUBSTANCE', 26, 207);
    // Mini barcode on right
    ctx.fillStyle = '#0f172a';
    for (let x = 304; x < 488; x += 6) {
      ctx.fillRect(x, 180, x % 12 === 0 ? 4 : 2, 44);
    }
  });

  const rxLabelBottleMap = makeLabelTexture(maxAniso, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, 0, w, 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('GREAT LAKES PHARMA · NDC 0313-402', 20, 38);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('AMOXICILLIN', 20, 112);
    ctx.fillStyle = '#334155';
    ctx.font = '600 22px monospace';
    ctx.fillText('500 MG CAPSULES · 100 CT', 20, 150);
    ctx.fillStyle = '#0f172a';
    for (let x = 20; x < 240; x += 6) {
      ctx.fillRect(x, 174, x % 12 === 0 ? 3.5 : 1.5, 52);
    }
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('LOT DET-904  EXP 09/28', 264, 206);
  });

  const rxColdCartonMap = makeLabelTexture(maxAniso, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 154, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('2°C - 8°C', 16, 106);
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('REFRIGERATE', 20, 138);
    ctx.fillText('DO NOT FREEZE', 16, 162);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('GL-BIOLOGICS', 174, 62);
    ctx.font = '600 24px sans-serif';
    ctx.fillText('INSULIN GLARGINE 10mL', 174, 108);
    ctx.fillStyle = '#475569';
    ctx.font = '600 18px monospace';
    ctx.fillText('LOT 313-DET · EXP 11/28', 174, 154);
    ctx.fillStyle = '#0f172a';
    for (let x = 174; x < 430; x += 6) {
      ctx.fillRect(x, 180, x % 12 === 0 ? 3.5 : 1.5, 44);
    }
  });

  const fridgeLcdMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#071b24';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 54px monospace';
    ctx.fillText('3.4°C', 18, 70);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('SAFE · 2-8°C', 18, 106);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('ALARM OK', 158, 106);
  });

  const storefrontVinylMap = makeLabelTexture(maxAniso, 1024, 192, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(12, 74, 110, 0.88)';
    ctx.fillRect(24, 24, w - 48, h - 48);
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, w - 64, h - 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText('CASS CORRIDOR PHARMACY', 64, 102);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('PRESCRIPTIONS · VACCINES · 24HR CCTV MONITORED', 68, 142);
  });

  const blisterFoilMap = makeLabelTexture(maxAniso, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(0, (h / 5) * i);
      ctx.lineTo(w, (h / 5) * i);
      ctx.stroke();
    }
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('CASS RX 50MG', 18, 28);
    ctx.fillText('LOT 8821-DET', 18, 236);
  });

  const scaleLcdMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#143847';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 58px monospace';
    ctx.fillText('28.4 g', 28, 84);
  });

  const stashStampMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#c9a677';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 38px monospace';
    ctx.fillText('313-MC', 48, 78);
  });

  const mylarBlackGoldMap = makeLabelTexture(maxAniso, 256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#111318';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#d4af37';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('313', 92, 118);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('RESERVE', 58, 158);
    ctx.fillStyle = '#e5e7eb';
    ctx.font = '600 18px monospace';
    ctx.fillText('TOP SHELF · 3.5G', 36, 300);
  });

  const mylarEmeraldMap = makeLabelTexture(maxAniso, 256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#ecfdf5';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('BELLE ISLE', 40, 122);
    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('EXOTICS', 64, 162);
    ctx.font = '600 18px monospace';
    ctx.fillText('HYBRID · 7.0G', 52, 300);
  });

  const receivingLabelMap = makeLabelTexture(maxAniso, 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('GREAT LAKES SUPERCENTER', 24, 40);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('DOCK 04 · RECEIVING', 24, 114);
    ctx.font = '600 22px monospace';
    ctx.fillText('PALLET ID: GL-8841-ELECTRONICS', 24, 156);
    // Faux barcode
    for (let x = 24; x < w - 24; x += 9) {
      const bw = x % 18 === 0 ? 5 : 2;
      ctx.fillRect(x, 192, bw, 92);
    }
  });

  const highValueStickerMap = makeLabelTexture(maxAniso, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('SECURITY SEALED', 52, 92);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('HIGH VALUE ELECTRONICS', 44, 152);
    ctx.font = '600 20px monospace';
    ctx.fillText('DO NOT BREAK WRAP BEFORE FLOOR', 42, 206);
  });

  const watchDialMap = makeLabelTexture(maxAniso, 512, 512, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 240);
    grad.addColorStop(0, '#172554');
    grad.addColorStop(1, '#090e1a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 252, 0, Math.PI * 2);
    ctx.fill();
    // Outer tachymeter track
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 238, 0, Math.PI * 2);
    ctx.stroke();
    // Minute ticks & gold applied indices
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const isHour = i % 5 === 0;
      ctx.strokeStyle = isHour ? '#facc15' : '#64748b';
      ctx.lineWidth = isHour ? 7 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (isHour ? 186 : 210), cy + Math.sin(a) * (isHour ? 186 : 210));
      ctx.lineTo(cx + Math.cos(a) * 230, cy + Math.sin(a) * 230);
      ctx.stroke();
    }
    // Chronograph subdials (3, 6, 9)
    for (const [sx, sy] of [[cx - 78, cy], [cx + 78, cy], [cx, cy + 82]]) {
      ctx.fillStyle = '#070b14';
      ctx.beginPath();
      ctx.arc(sx, sy, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 16, sy - 24);
      ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MOTOR CITY', cx, cy - 86);
    ctx.fillStyle = '#facc15';
    ctx.font = '600 17px monospace';
    ctx.fillText('CHRONOMASTER · 200M', cx, cy - 58);
  });

  const narcoticsSafeLcdMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#091119';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('C-II TIME-LOCK', 18, 36);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 42px monospace';
    ctx.fillText('15:00', 18, 84);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('ARMED · WAIT DELAY', 18, 110);
  });

  const otcValanceSignMap = makeLabelTexture(maxAniso, 1024, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0f4c81';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('COUGH · COLD · PAIN RELIEF', 52, 86);
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('AISLE 03  ·  PHARMACY OTC  ·  24HR SURVEILLANCE', 54, 124);
  });

  const otcCoughCartonMap = makeLabelTexture(maxAniso, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, w, 72);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('313 RELIEF', 18, 34);
    ctx.font = 'bold 16px monospace';
    ctx.fillText('MAX COUGH + FLU', 18, 60);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('DAY / NIGHT', 18, 124);
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(18, 148, 220, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('24 LIQUIDGELS', 34, 173);
    ctx.fillStyle = '#334155';
    ctx.font = '600 14px monospace';
    ctx.fillText('GREAT LAKES OTC · $14.99', 18, 222);
  });

  const syrupBottleLabelMap = makeLabelTexture(maxAniso, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#581c87';
    ctx.fillRect(0, 0, w, 60);
    ctx.fillStyle = '#f3e8ff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('GREAT LAKES RX PHARMA · NDC 0313-473', 18, 39);
    ctx.fillStyle = '#1e1b4b';
    ctx.font = 'bold 31px sans-serif';
    ctx.fillText('PROMETHAZINE-CODEINE', 18, 108);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(18, 124, 152, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px monospace';
    ctx.fillText('C-V ORAL SOL', 26, 147);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('1 PINT (473 mL)', 186, 149);
    // Faux barcode & Rx warning
    ctx.fillStyle = '#0f172a';
    for (let x = 20; x < 236; x += 6) {
      ctx.fillRect(x, 180, x % 12 === 0 ? 4 : 2, 52);
    }
    ctx.fillStyle = '#4c1d95';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('KEEP TIGHTLY CLOSED · RX ONLY', 252, 212);
  });

  const rxKioskScreenMap = makeLabelTexture(maxAniso, 512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#0a2540';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, w, 74);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('CASS CORRIDOR PHARMACY', 26, 48);
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(28, 102, 270, 120);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 102, 270, 120);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Rx PICKUP', 48, 154);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '600 18px monospace';
    ctx.fillText('TAP TO CHECK IN', 48, 192);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(28, 240, 270, 110);
    ctx.strokeStyle = '#4ade80';
    ctx.strokeRect(28, 240, 270, 110);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('DROP OFF / SCAN', 48, 294);
    // Faux QR box on right
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(326, 118, 154, 154);
    ctx.fillStyle = '#0f172a';
    for (let qx = 340; qx < 466; qx += 18) {
      for (let qy = 132; qy < 258; qy += 18) {
        if ((qx + qy) % 36 === 0) ctx.fillRect(qx, qy, 12, 12);
      }
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('SCAN QR CODE', 342, 302);
  });

  const rxMonitorScreenMap = makeLabelTexture(maxAniso, 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f4c81';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('RxVERIFY v4.2  ·  CASS CORRIDOR STATION 01', 16, 30);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(16, 62, w - 32, 42);
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('C-II VAULT DELAY: 15 MIN  ·  LOCKED', 28, 89);
    const rows = [
      'RX #409281  HYDROCODONE 10/325  QTY 30  [VERIFY]',
      'RX #409284  PROMETH-COD 473ML   QTY 01  [READY]',
      'RX #409289  ALPRAZOLAM 2MG      QTY 60  [HOLD]',
      'RX #409295  INSULIN GLARGINE    QTY 02  [FRIDGE]',
    ];
    rows.forEach((r, i) => {
      const ry = 120 + i * 44;
      ctx.fillStyle = i % 2 === 0 ? '#172536' : '#111c2b';
      ctx.fillRect(16, ry, w - 32, 36);
      ctx.fillStyle = i === 0 ? '#fbbf24' : '#e2e8f0';
      ctx.font = '600 15px monospace';
      ctx.fillText(r, 26, ry + 24);
    });
  });

  const rxBagPrintMap = makeLabelTexture(maxAniso, 256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f4c81';
    ctx.fillRect(0, 0, w, 68);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('CASS CORRIDOR', 28, 34);
    ctx.font = 'bold 18px monospace';
    ctx.fillText('PHARMACY · DETROIT', 28, 56);
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 86, w - 32, 130);
    ctx.fillStyle = '#0f4c81';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('Rx', 30, 146);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('FILLED &', 100, 134);
    ctx.fillText('VERIFIED', 100, 164);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(28, 178, w - 56, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('CONSULT PHARMACIST', 42, 196);
    // Faux white prescription receipt stapled at bottom
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(24, 244, w - 48, 114);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('BIN: A-14  #409284', 36, 272);
    for (let x = 36; x < w - 36; x += 6) {
      ctx.fillRect(x, 294, x % 12 === 0 ? 4 : 2, 46);
    }
  });

  const makeGunHeader = (title: string, subtitle: string, accent: string) =>
    makeLabelTexture(maxAniso, 1024, 160, (ctx, w, h) => {
      ctx.fillStyle = '#11161f';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 18, h);
      ctx.fillRect(w - 18, 0, 18, h);
      ctx.fillRect(28, h - 14, w - 56, 4);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 46px sans-serif';
      ctx.fillText(title, 44, 72);
      ctx.fillStyle = accent;
      ctx.font = 'bold 26px monospace';
      ctx.fillText(subtitle, 46, 122);
    });

  const gunStoreHeaderHandgunsMap = makeGunHeader(
    'HANDGUNS  ·  PISTOLS & REVOLVERS',
    'DETROIT ARMORY & PAWN  ·  LOCKED DISPLAY WALL',
    '#f59e0b',
  );
  const gunStoreHeaderRiflesMap = makeGunHeader(
    'TACTICAL RIFLES  &  12GA SHOTGUNS',
    'CARBINES  ·  AK PLATFORM  ·  PUMP & COMBAT 12GA',
    '#ef4444',
  );
  const gunStoreHeaderSnipersMap = makeGunHeader(
    'PRECISION  &  LONG-RANGE RIFLES',
    'CHASSIS BOLT-ACTION  ·  .338 / .308  ·  DMR OPTICS',
    '#38bdf8',
  );
  const armorMannequinPlacardMap = makeLabelTexture(maxAniso, 512, 224, (ctx, w, h) => {
    ctx.fillStyle = '#141923';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(22, 22, w - 44, 48);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('NIJ LEVEL IV RIG', 38, 56);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('CERAMIC SAPI + HELMET', 34, 114);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('COMPLETE SET   $1,250', 34, 162);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('MOTOR CITY TACTICAL', 34, 194);
  });

  const makeAlarmLcd = (armed: boolean) =>
    makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
      ctx.fillStyle = armed ? '#1c0b0e' : '#061f18';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = armed ? '#f87171' : '#34d399';
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = armed ? '#7f1d1d' : '#064e3b';
      ctx.fillRect(10, 10, w - 20, 26);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px monospace';
      ctx.fillText('313 ALARM PRO · ZN-01', 18, 28);
      ctx.fillStyle = armed ? '#fca5a5' : '#6ee7b7';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(armed ? 'ARMED · DELAY 15S' : 'SYSTEM DISARMED', 18, 66);
      ctx.fillStyle = armed ? '#fbbf24' : '#a7f3d0';
      ctx.font = 'bold 17px monospace';
      ctx.fillText(armed ? 'ENTER PIN: * * _ _' : 'ALARMS SILENCED', 18, 100);
    });

  const alarmKeypadLcdArmedMap = makeAlarmLcd(true);
  const alarmKeypadLcdDisarmedMap = makeAlarmLcd(false);

  const alarmKeypadFasciaMap = makeLabelTexture(maxAniso, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#181e28';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    // Top branding banner (left side reserved for LEDs, brand shifted right)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(24, 22, w - 48, 50);
    ctx.fillStyle = '#334155';
    ctx.fillRect(32, 32, 106, 30);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('DETROIT SECURITY · 313', 152, 55);
    // Subtle divider panels around keypad matrix & quick-action zone
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(26, 198, 294, 286);
    ctx.fillRect(332, 198, 154, 286);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('DISARM PIN', 38, 220);
    ctx.fillText('MODE / PANIC', 344, 220);
    const keyLabels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    keyLabels.forEach((lbl, idx) => {
      const r = Math.floor(idx / 3);
      const c = idx % 3;
      const kx = 42 + c * 88;
      const ky = 250 + r * 58;
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(lbl, kx, ky + 28);
    });
    const fnLabels = [
      { label: 'STAY', color: '#38bdf8', y: 274 },
      { label: 'AWAY', color: '#fbbf24', y: 332 },
      { label: 'BYP', color: '#a78bfa', y: 390 },
      { label: 'PANIC', color: '#f87171', y: 448 },
    ];
    fnLabels.forEach((f) => {
      ctx.fillStyle = f.color;
      ctx.font = 'bold 16px monospace';
      ctx.fillText(f.label, 342, f.y);
    });
  });

  const cctvLensReticleMap = makeLabelTexture(maxAniso, 256, 256, (ctx, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 128);
    bg.addColorStop(0, '#04070d');
    bg.addColorStop(0.32, '#0f2342');
    bg.addColorStop(0.58, '#08101c');
    bg.addColorStop(0.84, '#132a46');
    bg.addColorStop(1, '#090d14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Concentric optical multi-coating reflection rings & iris blades
    const rings = [94, 74, 54, 34, 18];
    rings.forEach((r, idx) => {
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(56,189,248,0.42)' : 'rgba(167,139,250,0.34)';
      ctx.lineWidth = idx === 1 ? 3 : 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    // Specular optical coating glint
    ctx.fillStyle = 'rgba(186,230,253,0.48)';
    ctx.beginPath();
    ctx.ellipse(cx - 26, cy - 28, 18, 9, -0.65, 0, Math.PI * 2);
    ctx.fill();
  });

  const tabletScreenMap = makeLabelTexture(maxAniso, 512, 384, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#1e3a8a');
    grad.addColorStop(1, '#0891b2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Status bar
    ctx.fillStyle = 'rgba(15,23,42,0.55)';
    ctx.fillRect(0, 0, w, 26);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('9:41 AM', 16, 18);
    ctx.fillText('5G · 94%', w - 82, 18);

    // Clock & Weather widget
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(26, 44, 210, 112);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 44, 210, 112);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('09:41', 42, 98);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('DETROIT MI · 54°F CLEAR', 42, 134);

    // App icon grid
    const appColors = ['#ef4444', '#22c55e', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899', '#3b82f6', '#10b981'];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const ax = 264 + c * 56;
        const ay = 48 + r * 62;
        ctx.fillStyle = appColors[r * 4 + c];
        ctx.fillRect(ax, ay, 42, 42);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(ax + 8, ay + 8, 26, 14);
      }
    }

    // Bottom stock / media strip + floating dock
    ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
    ctx.fillRect(26, 178, w - 52, 116);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('MOTOR CITY PAWN · PRO SLATE TESTED OK', 42, 210);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('256GB NVMe · FACE ID CLEAR · WIFI 6E', 42, 244);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('PRICE: $649.00', 42, 274);

    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(96, h - 62, w - 192, 44);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = appColors[i];
      ctx.fillRect(114 + i * 58, h - 54, 30, 28);
    }
  });

  const laptopScreenMap = makeLabelTexture(maxAniso, 640, 400, (ctx, w, h) => {
    ctx.fillStyle = '#0b111b';
    ctx.fillRect(0, 0, w, h);

    // Top OS menu bar
    ctx.fillStyle = '#182234';
    ctx.fillRect(0, 0, w, 28);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('PRO STUDIO OS  ·  File   Edit   Mix   Render   Export', 16, 19);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('BAT 98%  10:14', w - 122, 19);

    // Left inspector sidebar
    ctx.fillStyle = '#111827';
    ctx.fillRect(12, 40, 152, h - 84);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 40, 152, h - 84);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('MASTER TRACKS', 22, 66);
    const trackNames = ['01 808 SUB', '02 DETROIT KEYS', '03 SNARE CRACK', '04 VOCAL BUS', '05 SYNTH LEAD'];
    trackNames.forEach((t, i) => {
      ctx.fillStyle = i % 2 === 0 ? '#1e293b' : '#172030';
      ctx.fillRect(20, 82 + i * 44, 136, 36);
      ctx.fillStyle = i === 1 ? '#38bdf8' : '#cbd5e1';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(t, 26, 104 + i * 44);
    });

    // Main timeline waveform canvas
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(176, 40, w - 188, h - 84);
    ctx.strokeRect(176, 40, w - 188, h - 84);
    const waveColors = ['#38bdf8', '#a855f7', '#22c55e', '#f59e0b', '#ef4444'];
    for (let r = 0; r < 5; r++) {
      const wy = 82 + r * 44;
      ctx.fillStyle = 'rgba(30,41,59,0.75)';
      ctx.fillRect(186, wy, w - 208, 36);
      ctx.fillStyle = waveColors[r];
      for (let x = 196; x < w - 34; x += 7) {
        const amp = 6 + ((Math.sin(x * 0.11 + r * 1.9) + 1) * 0.5) * 20;
        ctx.fillRect(x, wy + 18 - amp * 0.5, 4, amp);
      }
    }
    // Red playhead line
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(368, 40, 3, h - 84);

    // Bottom floating dock
    ctx.fillStyle = 'rgba(30,41,59,0.92)';
    ctx.fillRect(160, h - 36, w - 320, 30);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = waveColors[i % waveColors.length];
      ctx.fillRect(182 + i * 48, h - 31, 24, 20);
    }
  });

  const laptopKeyboardMap = makeLabelTexture(maxAniso, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#11151d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    const rows = [14, 14, 13, 12, 9];
    const rowY = [16, 62, 108, 154, 200];
    rows.forEach((count, rIdx) => {
      const y = rowY[rIdx];
      const kh = rIdx === 0 ? 34 : 38;
      const pad = 16;
      const avail = w - pad * 2;
      let curX = pad;
      for (let c = 0; c < count; c++) {
        let kw = (avail - (count - 1) * 6) / count;
        if (rIdx === 4 && c === 4) {
          kw = 156;
        } else if (rIdx === 4) {
          kw = (avail - 156 - (count - 1) * 6) / (count - 1);
        }
        ctx.fillStyle = '#1e2430';
        ctx.fillRect(curX, y, kw, kh);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1;
        ctx.strokeRect(curX + 1, y + 1, kw - 2, kh - 2);
        // Subtle backlit glyph dot
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(curX + 5, y + 7, Math.min(8, kw * 0.4), 4);
        curX += kw + 6;
      }
    });
  });

  const dslrLcdScreenMap = makeLabelTexture(maxAniso, 320, 224, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#1e293b');
    grad.addColorStop(1, '#090d14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle skyline live preview silhouette
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(36, 64, 34, 96);
    ctx.fillRect(78, 42, 46, 118);
    ctx.fillRect(132, 74, 38, 86);
    ctx.fillRect(182, 52, 54, 108);

    // Rule of thirds lines + Green AF focus reticle
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 3, 28);
    ctx.lineTo(w / 3, h - 36);
    ctx.moveTo((w * 2) / 3, 28);
    ctx.lineTo((w * 2) / 3, h - 36);
    ctx.moveTo(0, h / 3);
    ctx.lineTo(w, h / 3);
    ctx.moveTo(0, (h * 2) / 3);
    ctx.lineTo(w, (h * 2) / 3);
    ctx.stroke();

    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.5 - 28, h * 0.5 - 24, 56, 48);

    // Camera HUD top/bottom bars
    ctx.fillStyle = '#05080d';
    ctx.fillRect(0, 0, w, 28);
    ctx.fillRect(0, h - 36, w, 36);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('MANUAL · RAW+JPG', 12, 19);
    ctx.fillStyle = '#4ade80';
    ctx.fillText('[92%]', w - 58, 19);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('1/250   F2.8   ISO 400', 14, h - 13);
  });

  const pcMotherboardPcbMap = makeLabelTexture(maxAniso, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0d1118';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    // Copper PCB trace lines
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.moveTo(42, 120 + i * 18);
      ctx.lineTo(180, 120 + i * 18);
      ctx.lineTo(220, 150 + i * 14);
      ctx.lineTo(w - 40, 150 + i * 14);
      ctx.stroke();
    }

    // VRM Heatsinks (top & left)
    ctx.fillStyle = '#334155';
    ctx.fillRect(28, 32, 92, 210);
    ctx.fillRect(140, 28, 220, 56);
    ctx.fillStyle = '#475569';
    for (let y = 42; y < 226; y += 18) ctx.fillRect(36, y, 76, 8);

    // CPU Socket frame
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(160, 120, 130, 130);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.strokeRect(160, 120, 130, 130);

    // M.2 NVMe Shield + PCIe armored slots + CMOS battery
    ctx.fillStyle = '#27303f';
    ctx.fillRect(150, 290, 240, 34);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('M.2 GEN4 NVMe', 170, 313);

    for (let s = 0; s < 3; s++) {
      ctx.fillStyle = s === 0 ? '#94a3b8' : '#1e293b';
      ctx.fillRect(96, 346 + s * 42, 260, 22);
    }

    // Silver CR2032 CMOS battery
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(396, 420, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  const pawnElectronicsHeaderMap = makeLabelTexture(maxAniso, 1024, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0d131d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(0, 0, 20, h);
    ctx.fillRect(w - 20, 0, 20, h);
    ctx.fillRect(28, h - 14, w - 56, 5);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('PAWN SHOP  ·  ELECTRONICS & TECH', 46, 72);
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('CONSOLES  ·  GAMING PCs  ·  DSLRs  ·  TABLETS  ·  LAPTOPS', 48, 122);
  });

  const pawnElectronicsPlacardMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#0f131a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('PAWN ELECTRONICS', 18, 36);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 21px monospace';
    ctx.fillText('TESTED · WARRANTY', 18, 72);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('CONSOLE $399 · PRO $799', 18, 106);
  });

  const makeGameBox = (bg: string, band: string, accent: string, title: string, sub: string) =>
    makeLabelTexture(maxAniso, 256, 384, (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = band;
      ctx.fillRect(0, 0, w, 54);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('NEXT-GEN DISC EDITION', 16, 35);
      // Graphic art block
      const artGrad = ctx.createLinearGradient(0, 54, w, h - 90);
      artGrad.addColorStop(0, bg);
      artGrad.addColorStop(1, accent);
      ctx.fillStyle = artGrad;
      ctx.fillRect(16, 70, w - 32, 190);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(title, 24, 152);
      ctx.font = 'bold 16px monospace';
      ctx.fillText(sub, 24, 190);
      // ESRB badge & price tag
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(20, h - 92, 46, 66);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('M', 30, h - 46);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(w - 118, h - 82, 98, 46);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('$39.99', w - 112, h - 50);
    });

  const gameBoxActionMap = makeGameBox('#0f172a', '#1d4ed8', '#38bdf8', 'RUSTLINE', 'DETROIT STREET OPS');
  const gameBoxSportsMap = makeGameBox('#141e18', '#15803d', '#fbbf24', 'GRIDIRON', 'PRO BOWL 26');
  const gameBoxShooterMap = makeGameBox('#240d14', '#b91c1c', '#f97316', 'BLACKOUT', 'ZERO HOUR EDITION');

  const pawnToolsHeaderMap = makeLabelTexture(maxAniso, 1024, 160, (ctx, w, h) => {
    ctx.fillStyle = '#111318';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 20, h);
    ctx.fillRect(w - 20, 0, 20, h);
    ctx.fillRect(28, h - 14, w - 56, 6);
    // Hazard diagonal accent stripes strictly on top-right tab away from text
    ctx.fillStyle = '#d97706';
    for (let x = w - 132; x < w - 32; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 14);
      ctx.lineTo(x + 11, 14);
      ctx.lineTo(x + 3, 38);
      ctx.lineTo(x - 8, 38);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 38px sans-serif';
    ctx.fillText('PAWN SHOP · POWER TOOLS & GARAGE', 44, 72, w - 190);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 21px monospace';
    ctx.fillText('20V DRILLS · SAWS · TOOL CHESTS · SOCKETS · IMPACT WRENCH', 46, 120, w - 96);
  });

  const pawnToolsPlacardMap = makeLabelTexture(maxAniso, 1024, 64, (ctx, w, h) => {
    ctx.fillStyle = '#141311';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 120, h);
    ctx.fillRect(w - 120, 0, 120, h);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#111318';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('TOOLS', 18, 42);
    ctx.fillText('TESTED', w - 108, 42);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('20V BRUSHLESS $89  ·  TOOL CHESTS $189  ·  SOCKET SETS $149', 150, 41, w - 300);
  });

  const pawnMusicHeaderMap = makeLabelTexture(maxAniso, 1024, 160, (ctx, w, h) => {
    ctx.fillStyle = '#120f1c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 20, h);
    ctx.fillRect(w - 20, 0, 20, h);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(28, h - 14, w - 56, 6);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 37px sans-serif';
    ctx.fillText('PAWN SHOP · INSTRUMENTS, KICKS & GOLD', 44, 72, w - 92);
    ctx.fillStyle = '#e879f9';
    ctx.font = 'bold 21px monospace';
    ctx.fillText('GUITARS · MPC SAMPLERS · DJ DECKS · SNEAKERS · CUBAN CHAINS', 46, 120, w - 92);
  });

  const pawnMusicPlacardMap = makeLabelTexture(maxAniso, 1024, 64, (ctx, w, h) => {
    ctx.fillStyle = '#14111b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(0, 0, 120, h);
    ctx.fillRect(w - 120, 0, 120, h);
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('14K', 34, 42);
    ctx.fillText('LEGIT', w - 100, 42);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('GUITARS $349  ·  MPC 313 $499  ·  HIGH-TOPS $280  ·  14K GOLD', 150, 41, w - 300);
  });

  const pawnBrownHeaderMap = makeLabelTexture(maxAniso, 1024, 160, (ctx, w, h) => {
    ctx.fillStyle = '#24160e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 0, 20, h);
    ctx.fillRect(w - 20, 0, 20, h);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(28, h - 14, w - 56, 6);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.36)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 10, w - 48, h - 24);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText('PAWN SHOP · OPTICS, WATCHES & COLLECTIBLES', 44, 72, w - 92);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('SPOTTING SCOPES · GOLD BULLION · WATCH VALETS · CLOCKS · CHIPS', 46, 120, w - 92);
  });

  const pawnBrownPlacardMap = makeLabelTexture(maxAniso, 1024, 64, (ctx, w, h) => {
    ctx.fillStyle = '#24160e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 0, 120, h);
    ctx.fillRect(w - 120, 0, 120, h);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('VAULT', 20, 42);
    ctx.fillText('ESTATE', w - 108, 42);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 23px monospace';
    ctx.fillText('OPTICS $420  ·  24K BULLION  ·  CHRONO CHEST $950  ·  TROPHIES', 148, 41, w - 296);
  });

  const clockDialRomanMap = makeLabelTexture(maxAniso, 256, 256, (ctx, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.fillStyle = '#f8f2e4';
    ctx.beginPath();
    ctx.arc(cx, cy, 126, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.stroke();
    const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    ctx.fillStyle = '#1c1917';
    ctx.font = 'bold 18px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    romans.forEach((lbl, idx) => {
      const a = (idx / 12) * Math.PI * 2 - Math.PI * 0.5;
      ctx.fillText(lbl, cx + Math.cos(a) * 86, cy + Math.sin(a) * 86);
    });
    ctx.fillStyle = '#78350f';
    ctx.font = 'bold 12px serif';
    ctx.fillText('DETROIT · 1924', cx, cy - 34);
    // Clock hands (at 10:10)
    ctx.strokeStyle = '#1c1917';
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - 38, cy - 26);
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 48, cy - 36);
    ctx.stroke();
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  const goldAwardPlaqueMap = makeLabelTexture(maxAniso, 320, 128, (ctx, w, h) => {
    ctx.fillStyle = '#c89b32';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3b240a';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#1c1917';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px serif';
    ctx.fillText('DETROIT SOUND ARCHIVE', w * 0.5, 44);
    ctx.font = 'bold 17px monospace';
    ctx.fillText('CERTIFIED GOLD · 500K UNITS', w * 0.5, 76);
    ctx.font = 'bold 14px serif';
    ctx.fillText('MOTOWN COLLECTOR EDITION', w * 0.5, 102);
  });

  const luxuryPlacardMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#141311';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(14, 14, w - 28, 30);
    ctx.fillStyle = '#111318';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('24K BULLION & VAULT', 24, 34);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('CERTIFIED FINE GOLD', 18, 76);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('$10K RESERVE  ·  .999', 18, 106);
  });

  const guitarAmpGrilleMap = makeLabelTexture(maxAniso, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1f1c1a';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? '#37322d' : '#141210';
      ctx.fillRect(0, y, w, 3);
    }
    for (let x = 0; x < w; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? 'rgba(212,184,138,0.22)' : 'rgba(20,18,16,0.45)';
      ctx.fillRect(x, 0, 3, h);
    }
    // Silver amp badge logo plate
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(68, 22, 120, 28);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('DETROIT AMP', 76, 42);
  });

  const djVinylLabelMap = makeLabelTexture(maxAniso, 256, 256, (ctx, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.fillStyle = '#0b0d12';
    ctx.fillRect(0, 0, w, h);
    for (let r = 48; r < 124; r += 5) {
      ctx.strokeStyle = r % 10 === 0 ? '#272c38' : '#161922';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('313 WAX', cx, cy - 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('45 RPM', cx, cy + 22);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  const mpcScreenMap = makeLabelTexture(maxAniso, 320, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, 0, w, 26);
    ctx.fillStyle = '#0b1220';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('MPC-313 STUDIO  ·  94.0 BPM  ·  SEQ 04', 10, 18);
    // Chop waveform slices
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 12; x < w - 12; x += 4) {
      const amp = 12 + Math.abs(Math.sin(x * 0.14) * Math.cos(x * 0.037)) * 32;
      ctx.moveTo(x, 76 - amp);
      ctx.lineTo(x, 76 + amp);
    }
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    for (let s = 48; s < w - 30; s += 56) {
      ctx.beginPath();
      ctx.moveTo(s, 36);
      ctx.lineTo(s, 114);
      ctx.stroke();
    }
    const labels = ['PAD A01 KICK', 'PAD A02 SNARE', 'PAD A03 CHOP1', 'PAD A04 HATS'];
    labels.forEach((lbl, idx) => {
      const bx = 10 + idx * 76;
      ctx.fillStyle = idx === 2 ? '#f59e0b' : '#1e293b';
      ctx.fillRect(bx, 124, 70, 26);
      ctx.fillStyle = idx === 2 ? '#0b1220' : '#cbd5e1';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(lbl, bx + 4, 141, 62);
    });
  });

  const rxBpScreenMap = makeLabelTexture(maxAniso, 384, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0a192f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, w, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('DETROIT HEALTH · BLOOD PRESSURE', 18, 26);
    // SYS / DIA / PULSE readout cards
    const cards = [
      { x: 18, label: 'SYSTOLIC mmHg', val: '118', color: '#4ade80' },
      { x: 140, label: 'DIASTOLIC mmHg', val: '76', color: '#38bdf8' },
      { x: 262, label: 'PULSE / MIN', val: '72', color: '#fbbf24' },
    ];
    for (const c of cards) {
      ctx.fillStyle = '#112240';
      ctx.fillRect(c.x, 56, 106, 112);
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(c.x, 56, 106, 112);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(c.label, c.x + 8, 76, 90);
      ctx.fillStyle = c.color;
      ctx.font = 'bold 42px monospace';
      ctx.fillText(c.val, c.x + 14, 140);
    }
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(18, 184, w - 36, 52);
    ctx.fillStyle = '#042f1a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('PRESS GREEN BUTTON TO START', 30, 218, w - 60);
  });

  const rxDriveThruSignMap = makeLabelTexture(maxAniso, 512, 144, (ctx, w, h) => {
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(10, 10, w - 20, 48);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Rx DRIVE-THRU · LANE 1', 26, 42);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('PRESS CALL · PLACE ID & SCRIPT IN DRAWER', 24, 92, w - 48);
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('24HR SURVEILLANCE · TIME-DELAY NARCOTICS SAFE ON SITE', 24, 120, w - 48);
  });

  const rxWillCallLabelMap = makeLabelTexture(maxAniso, 512, 64, (ctx, w, h) => {
    ctx.fillStyle = '#0f4c81';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('WILL-CALL Rx   ·   A - G   |   H - P   |   Q - Z', 22, 42, w - 44);
  });

  const rxDispensaryBayHeaderMap = makeLabelTexture(maxAniso, 768, 96, (ctx, w, h) => {
    ctx.fillStyle = '#0f4c81';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#0f4c81';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('DISPENSARY STOCK · C-III–V', 24, 46, w - 220);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(w - 190, 14, 174, h - 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('FAST MOVERS', w - 172, 55);
    ctx.fillStyle = '#0284c7';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('PHARMACIST ACCESS ONLY · CHECK EXPIRATION DATES', 24, 76, w - 230);
  });

  const officeCctvScreenMap = makeLabelTexture(maxAniso, 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#070b11';
    ctx.fillRect(0, 0, w, h);
    const hw = w * 0.5;
    const hh = h * 0.5;
    const cams = [
      { x: 0, y: 0, label: 'CAM-01 STOREFRONT', tint: '#12202d', boxColor: '#38bdf8' },
      { x: hw, y: 0, label: 'CAM-02 SAFE ROOM', tint: '#141e27', boxColor: '#f59e0b' },
      { x: 0, y: hh, label: 'CAM-03 BACK ALLEY', tint: '#101a22', boxColor: '#22c55e' },
      { x: hw, y: hh, label: 'CAM-04 COUNTER', tint: '#161c26', boxColor: '#38bdf8' },
    ];
    for (const cam of cams) {
      ctx.fillStyle = cam.tint;
      ctx.fillRect(cam.x + 4, cam.y + 4, hw - 8, hh - 8);
      // Perspective interior room lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cam.x + 28, cam.y + 24, hw - 56, hh - 48);
      ctx.beginPath();
      ctx.moveTo(cam.x + 4, cam.y + 4);
      ctx.lineTo(cam.x + 28, cam.y + 24);
      ctx.moveTo(cam.x + hw - 4, cam.y + 4);
      ctx.lineTo(cam.x + hw - 28, cam.y + 24);
      ctx.moveTo(cam.x + 4, cam.y + hh - 4);
      ctx.lineTo(cam.x + 28, cam.y + hh - 24);
      ctx.moveTo(cam.x + hw - 4, cam.y + hh - 4);
      ctx.lineTo(cam.x + hw - 28, cam.y + hh - 24);
      ctx.stroke();

      // Target silhouette box
      ctx.strokeStyle = cam.boxColor;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cam.x + hw * 0.36, cam.y + hh * 0.38, hw * 0.26, hh * 0.34);

      // Camera HUD label + red REC dot
      ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
      ctx.fillRect(cam.x + 8, cam.y + 8, hw - 16, 22);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(cam.x + 19, cam.y + 19, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(cam.label, cam.x + 28, cam.y + 23);
    }
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hw, 0);
    ctx.lineTo(hw, h);
    ctx.moveTo(0, hh);
    ctx.lineTo(w, hh);
    ctx.stroke();
  });

  const officePosLedgerScreenMap = makeLabelTexture(maxAniso, 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0b1018';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111827';
    ctx.fillRect(14, 14, w - 28, 42);
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('DETROIT OPS · SAFE & PAYROLL LEDGER', 26, 40);

    // KPI Cards
    const cards = [
      { label: 'SAFE DROP CASH', val: '$18,450', color: '#22c55e' },
      { label: 'SHIFT REGISTER', val: '$3,920', color: '#38bdf8' },
      { label: 'ALARM STATUS', val: 'ARMED', color: '#ef4444' },
    ];
    cards.forEach((c, idx) => {
      const cx = 14 + idx * 164;
      ctx.fillStyle = '#172030';
      ctx.fillRect(cx, 68, 152, 74);
      ctx.strokeStyle = '#2b384e';
      ctx.strokeRect(cx, 68, 152, 74);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(c.label, cx + 10, 90);
      ctx.fillStyle = c.color;
      ctx.font = 'bold 21px monospace';
      ctx.fillText(c.val, cx + 10, 124);
    });

    // Bar chart + ledger lines
    ctx.fillStyle = '#141c29';
    ctx.fillRect(14, 156, w - 28, 148);
    for (let i = 0; i < 8; i++) {
      const barH = 32 + ((i * 29) % 74);
      ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#0ea5e9';
      ctx.fillRect(32 + i * 26, 286 - barH, 16, barH);
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px monospace';
    ctx.fillText('DROP #104  +$2,400  OK', 268, 186);
    ctx.fillText('DROP #105  +$3,150  OK', 268, 214);
    ctx.fillText('PAYROLL    -$4,800  PAID', 268, 242);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('VAULT PIN: ****  LOCKED', 268, 272);
  });

  const officeCopierTouchMap = makeLabelTexture(maxAniso, 256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(8, 8, w - 16, 28);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('DETROIT MFP · READY', 16, 26);

    const tiles = [
      { x: 12, y: 46, label: 'COPY', bg: '#2563eb' },
      { x: 92, y: 46, label: 'SCAN', bg: '#0d9488' },
      { x: 172, y: 46, label: 'LEDGER', bg: '#d97706' },
    ];
    for (const t of tiles) {
      ctx.fillStyle = t.bg;
      ctx.fillRect(t.x, t.y, 72, 68);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(t.label, t.x + 12, t.y + 40);
    }
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(12, 124, w - 24, 24);
    ctx.fillStyle = '#052e16';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('START JOB  [ TRAY 1: A4 ]', 26, 140);
  });

  const officeFileLabelMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAYROLL · TAX', w * 0.5, 54);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('SAFE RECEIPTS · 2026', w * 0.5, 90);
  });

  const cashBundleMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    // Rich engraved Federal Reserve green $100 banknote top face + $10,000 belly strap
    ctx.fillStyle = '#6f8e69';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#5c7c57';
    ctx.fillRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = '#18301c';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.strokeStyle = '#2d4b31';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    // Subtle engraved portrait oval & Treasury seal
    ctx.fillStyle = '#3f5b41';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.5, 34, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f4d2d';
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.56, 14, 0, Math.PI * 2);
    ctx.fill();
    // Crisp corner 100 denominations
    ctx.fillStyle = '#102414';
    ctx.font = 'bold 20px serif';
    ctx.fillText('100', 18, 32);
    ctx.fillText('100', w - 54, 32);
    ctx.fillText('100', 18, h - 18);
    ctx.fillText('100', w - 54, h - 18);
    // Mustard-amber $10,000 currency belly band down center
    ctx.fillStyle = '#e5940a';
    ctx.fillRect(w * 0.37, 0, w * 0.26, h);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.37, 1, w * 0.26, h - 2);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('$10,000', w * 0.5, h * 0.5 + 5);
  });

  const cashEdgeMap = makeLabelTexture(maxAniso, 128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#9aa890';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? '#5b6c55' : '#b4c1aa';
      ctx.fillRect(0, y, w, 1.5);
    }
  });

  // Ergonomic breathable mesh weave set (micro-perforated dark weave)
  const buildOfficeMeshSet = () => {
    const size = 128;
    const [ac, actx] = makeCanvas(size, size);
    const [rc, rctx] = makeCanvas(size, size);
    const [nc, nctx] = makeCanvas(size, size);

    actx.fillStyle = '#222730';
    actx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#b4b4b4';
    rctx.fillRect(0, 0, size, size);
    nctx.fillStyle = 'rgb(128,128,255)';
    nctx.fillRect(0, 0, size, size);

    const step = 8;
    for (let y = 0; y < size; y += step) {
      const offset = ((y / step) % 2) * (step * 0.5);
      for (let x = -step; x < size + step; x += step) {
        const cx = x + offset;
        const cy = y + step * 0.5;
        // Dark pore pocket
        actx.fillStyle = '#0e1116';
        actx.beginPath();
        actx.arc(cx, cy, 2.2, 0, Math.PI * 2);
        actx.fill();
        // Woven thread highlight around pore
        actx.strokeStyle = '#323946';
        actx.lineWidth = 1.2;
        actx.beginPath();
        actx.arc(cx, cy, 3.0, 0, Math.PI * 2);
        actx.stroke();

        rctx.fillStyle = '#e2e2e2';
        rctx.beginPath();
        rctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
        rctx.fill();

        nctx.fillStyle = 'rgb(148,142,245)';
        nctx.fillRect(cx - 2, cy - 3, 2, 2);
        nctx.fillStyle = 'rgb(108,114,245)';
        nctx.fillRect(cx + 1, cy + 1, 2, 2);
      }
    }
    return {
      albedo: configureTex(new THREE.CanvasTexture(ac), maxAniso, true, 6, 6),
      roughness: configureTex(new THREE.CanvasTexture(rc), maxAniso, false, 6, 6),
      normal: configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 6, 6),
    };
  };
  const officeMeshSet = buildOfficeMeshSet();

  // Architectural pebble-grain matte leatherette set
  const buildOfficeLeatherSet = () => {
    const size = 128;
    const [rc, rctx] = makeCanvas(size, size);
    const [nc, nctx] = makeCanvas(size, size);
    const rand = detroitPrng(9044);
    const rImg = rctx.createImageData(size, size);
    const nImg = nctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const p = (y * size + x) * 4;
        const cell = Math.sin(x * 0.55) * Math.cos(y * 0.55) + (rand() - 0.5) * 0.6;
        const rv = THREE.MathUtils.clamp(Math.round(154 + cell * 22), 115, 200);
        rImg.data[p] = rv;
        rImg.data[p + 1] = rv;
        rImg.data[p + 2] = rv;
        rImg.data[p + 3] = 255;

        nImg.data[p] = THREE.MathUtils.clamp(Math.round(128 + Math.cos(x * 0.55) * 18 + (rand() - 0.5) * 10), 90, 166);
        nImg.data[p + 1] = THREE.MathUtils.clamp(Math.round(128 + Math.sin(y * 0.55) * 18 + (rand() - 0.5) * 10), 90, 166);
        nImg.data[p + 2] = 255;
        nImg.data[p + 3] = 255;
      }
    }
    rctx.putImageData(rImg, 0, 0);
    nctx.putImageData(nImg, 0, 0);
    return {
      roughness: configureTex(new THREE.CanvasTexture(rc), maxAniso, false, 5, 5),
      normal: configureTex(new THREE.CanvasTexture(nc), maxAniso, false, 5, 5),
    };
  };
  const officeLeatherSet = buildOfficeLeatherSet();

  const officeMagazineMap = makeLabelTexture(maxAniso, 256, 340, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#141821');
    grad.addColorStop(0.55, '#1e293b');
    grad.addColorStop(1, '#0b0e14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, w, 10);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('MOTOR CITY', 18, 56);
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('DETROIT DESIGN & OPS', 18, 80);

    // Stylized sleek architectural coupe silhouette illustration
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(18, 100, w - 36, 150);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 100, w - 36, 150);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(42, 206);
    ctx.quadraticCurveTo(96, 148, 160, 154);
    ctx.quadraticCurveTo(205, 160, 224, 206);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('2026 EXECUTIVE', 22, 282);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('BACK OFFICE ISSUE · $9.95', 22, 308);
  });

  const officePaperReamMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('DETROIT BOND 20LB', 18, 30);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('8.5×11 · 500 CT', 18, 88);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('BRIGHT COPY PAPER', 18, 112);
  });

  const officeSafePlateMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1e242c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(14, 14, w - 28, 34);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('WOLVERINE VAULT', 24, 38);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('UL TL-15 · CLASS B', 20, 74);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('SN: DET-313-8840', 20, 102);
  });

  const officeWhiteboardMap = makeLabelTexture(maxAniso, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f3f5f8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    for (let x = 24; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 48);
      ctx.lineTo(x, h - 18);
      ctx.stroke();
    }
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('DETROIT OPS · SHIFT & DROP SCHEDULE', 22, 32);
    ctx.fillStyle = '#2563eb';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('MON  ARMORED PICKUP 18:00   $42.8K', 26, 76);
    ctx.fillText('TUE  INVENTORY AUDIT · SAFE B', 26, 106);
    ctx.fillStyle = '#dc2626';
    ctx.fillText('ALERT: BACK DOOR CAM #3 OFFLINE!', 26, 146);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(20, 126, 360, 30);
    ctx.fillStyle = '#0f766e';
    ctx.fillText('SAFE COMBO CHANGED -> MANAGER BOOK', 26, 186);
    // Quick floorplan doodle on right side
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(402, 58, 88, 124);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('VAULT', 426, 98);
    ctx.fillText('DOCK', 428, 162);
  });

  const officeCorkboardMap = makeLabelTexture(maxAniso, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b48252';
    ctx.fillRect(0, 0, w, h);
    const rand = detroitPrng(7711);
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#9c6c3e' : '#c99866';
      ctx.fillRect(rand() * w, rand() * h, 2.5, 2.5);
    }
    // Pinned OSHA / License sheet
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(24, 24, 150, 196);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('MICHIGAN LICENSE', 34, 48);
    ctx.fillStyle = '#64748b';
    for (let l = 0; l < 7; l++) {
      ctx.fillRect(34, 66 + l * 18, 118 - (l % 3) * 18, 5);
    }
    // Shift roster sheet
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(198, 30, 176, 178);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('CLOSING CHECKLIST', 210, 52);
    ctx.fillStyle = '#334155';
    for (let l = 0; l < 6; l++) {
      ctx.fillRect(212, 72 + l * 20, 136, 6);
    }
    // Yellow sticky note
    ctx.fillStyle = '#fde047';
    ctx.fillRect(398, 44, 86, 86);
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('CODE:', 412, 74);
    ctx.fillText('3139#', 412, 98);
    // Red pushpins
    for (const [px, py] of [[98, 30], [286, 36], [440, 50]]) {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const officeBillCounterMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#07140d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#166534';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('USD · AUTO · UV/MG', 16, 28);
    ctx.font = 'bold 42px monospace';
    ctx.fillText('$42,800', 16, 80);
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('BATCH: 428 PCS · $100', 16, 110);
  });

  const officeTimeClockMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#091526';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('MOTOR CITY TIMECLOCK', 16, 28);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('20:14 PM', 16, 74);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('TAP BADGE OR PIN ->', 16, 108);
  });

  const officeWetFloorMap = makeLabelTexture(maxAniso, 256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('CAUTION', w * 0.5, 92);
    // Warning triangle
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 145);
    ctx.lineTo(w * 0.78, 300);
    ctx.lineTo(w * 0.22, 300);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText('!', w * 0.5, 278);
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('WET FLOOR', w * 0.5, 378);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('PISO MOJADO', w * 0.5, 424);
  });

  const officeFirstAidMap = makeLabelTexture(maxAniso, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(w * 0.41, 48, w * 0.18, 108);
    ctx.fillRect(w * 0.28, 84, w * 0.44, 36);
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('FIRST AID', w * 0.5, 198);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('OSHA ANSI CLASS B', w * 0.5, 226);
  });

  const officeFireHeaderMap = makeLabelTexture(maxAniso, 256, 80, (ctx, w, h) => {
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('FIRE EXTINGUISHER', w * 0.5, 36);
    ctx.fillStyle = '#fecaca';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('ABC DRY CHEMICAL · PULL PIN', w * 0.5, 60);
  });

  const officeExtinguisherLabelMap = makeLabelTexture(maxAniso, 256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, w, 58);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('INSTRUCTIONS', w * 0.5, 28);
    ctx.font = 'bold 13px monospace';
    ctx.fillText('CLASS A · B · C DRY CHEM', w * 0.5, 48);

    // A / B / C classification squares
    const badges: Array<[string, string, string]> = [
      ['A', '#15803d', 'TRASH / WOOD'],
      ['B', '#b91c1c', 'FLAMMABLE LIQ'],
      ['C', '#1d4ed8', 'ELECTRICAL'],
    ];
    badges.forEach(([letter, color, sub], idx) => {
      const bx = 22 + idx * 74;
      ctx.fillStyle = color;
      ctx.fillRect(bx, 72, 64, 52);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(letter, bx + 32, 102);
      ctx.font = 'bold 8px monospace';
      ctx.fillText(sub, bx + 32, 118);
    });

    // P.A.S.S. instructions
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('1. PULL THE PIN', 22, 158);
    ctx.fillText('2. AIM AT BASE OF FIRE', 22, 184);
    ctx.fillText('3. SQUEEZE LEVER SLOWLY', 22, 210);
    ctx.fillText('4. SWEEP SIDE TO SIDE', 22, 236);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 252, w - 32, 46);
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('PRESSURIZED 195 PSI · 10 LB', w * 0.5, 272);
    ctx.fillText('UL LISTED · OSHA 1910.157', w * 0.5, 290);
  });

  const officeVendingBrandMap = makeLabelTexture(maxAniso, 256, 80, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, w, 10);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, h - 8, w, 8);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('SNACKS & DRINKS', w * 0.5, 38);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('DETROIT VENDING · CARD / CASH', w * 0.5, 58);
  });

  const officeCleanerLabelMap = makeLabelTexture(maxAniso, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, w, 62);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('SANITARY', w * 0.5, 30);
    ctx.font = 'bold 13px monospace';
    ctx.fillText('COMMERCIAL DEGREASER', w * 0.5, 50);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(20, 80, w - 40, 44);
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 80, w - 40, 44);
    ctx.fillStyle = '#713f12';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('CAUTION: CONCENTRATE', w * 0.5, 108);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('DILUTE 1:10 WITH WATER', w * 0.5, 160);
    ctx.fillText('1 GALLON · 3.78 LITERS', w * 0.5, 192);
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, h - 26, w, 26);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('DETROIT JANITORIAL SUPPLY', w * 0.5, h - 9);
  });

  const officeShredBinMap = makeLabelTexture(maxAniso, 256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ccfbf1';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('SHRED PAPER', w * 0.5, 42);
    ctx.fillStyle = '#99f6e4';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('CONFIDENTIAL DOCS ONLY', w * 0.5, 70);
  });

  const officeTrashBinMap = makeLabelTexture(maxAniso, 256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('GENERAL TRASH', w * 0.5, 42);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('NON-RECYCLABLE WASTE', w * 0.5, 70);
  });

  const officeNetworkTagMap = makeLabelTexture(maxAniso, 256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('LAN / FIBER ONT', w * 0.5, 40);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('MAC: A4:31:3B:90 · 10G', w * 0.5, 68);
  });

  const officeTimecardHeaderMap = makeLabelTexture(maxAniso, 256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, w, 6);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('TIME CARDS · IN / OUT', w * 0.5, 40);
  });

  const officeShippingBoxMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#c49d70';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(18, 18, 128, 76);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('DETROIT SUPPLY', 26, 38);
    ctx.fillText('PO #313-9042', 26, 56);
    // Barcode lines
    for (let x = 26; x < 134; x += 5) {
      ctx.fillRect(x, 66, x % 10 === 0 ? 3 : 1.5, 20);
    }
    ctx.fillStyle = '#7c2d12';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('BACKROOM STOCK', 156, 58);
    ctx.fillText('KEEP DRY', 156, 82);
  });

  const rxControlledNoticeMap = makeLabelTexture(maxAniso, 512, 224, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, w, 58);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('DEA SCHEDULE II · C-II VAULT', w * 0.5, 40);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('CONTROLLED SUBSTANCES', w * 0.5, 114);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 18px monospace';
    ctx.fillText('15-MIN TIME-LOCK DELAY ACTIVE', w * 0.5, 158);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('AUTHORIZED PHARMACIST ACCESS ONLY', w * 0.5, 194);
  });

  const rxFastMoverBinMap = makeLabelTexture(maxAniso, 256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 18, h);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'left';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('FAST MOVER · RX BAY', 28, 28);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('NDC 0093-3109 · HIGH TURN', 28, 50);
  });

  const fragileHandleStickerMap = makeLabelTexture(maxAniso, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, w, 72);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('FRAGILE', w * 0.5, 51);
    // Upward arrows on left & right
    for (const ax of [58, w - 58]) {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(ax, 102);
      ctx.lineTo(ax - 18, 134);
      ctx.lineTo(ax - 7, 134);
      ctx.lineTo(ax - 7, 174);
      ctx.lineTo(ax + 7, 174);
      ctx.lineTo(ax + 7, 134);
      ctx.lineTo(ax + 18, 134);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('HANDLE WITH CARE', w * 0.5, 136);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('THIS SIDE UP · DO NOT STACK', w * 0.5, 198);
  });

  const lithiumWarningStickerMap = makeLabelTexture(maxAniso, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 14;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.fillStyle = '#111827';
    ctx.fillRect(26, 26, 136, h - 52);
    ctx.fillStyle = '#f59e0b';
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('UN', 94, 98);
    ctx.font = 'bold 38px monospace';
    ctx.fillText('3481', 94, 152);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('LI-ION', 94, 192);
    ctx.fillStyle = '#dc2626';
    ctx.textAlign = 'left';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('CAUTION · LITHIUM ION', 180, 86);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('BATTERY PACKS INSIDE', 180, 128);
    ctx.fillStyle = '#475569';
    ctx.font = '600 17px monospace';
    ctx.fillText('DO NOT DROP OR CRUSH', 180, 174);
    ctx.fillText('TEL: 313-555-0194', 180, 206);
  });

  const officeVoipScreenMap = makeLabelTexture(maxAniso, 384, 224, (ctx, w, h) => {
    ctx.fillStyle = '#0b1628';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'left';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('EXT 104 · MGR DESK', 16, 30);
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'right';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('09:42', w - 16, 30);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(16, 62, w - 32, 84);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('LINE 1: CONNECTED', 28, 96);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 18px monospace';
    ctx.fillText('DETROIT OPS DISPATCH', 28, 128);
    // Softkeys along bottom
    const keys = ['HOLD', 'XFER', 'CONF', 'MUTE'];
    keys.forEach((k, i) => {
      const kx = 16 + i * 90;
      ctx.fillStyle = '#1e3a5f';
      ctx.fillRect(kx, 166, 82, 42);
      ctx.fillStyle = '#e0f2fe';
      ctx.textAlign = 'center';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(k, kx + 41, 193);
    });
  });

  // Helper drawing the 4-bar Chase-inspired geometric octagon logo
  const drawOctagonIcon = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = color;
    const w = r * 1.15;
    const t = r * 0.44;
    const off = r * 0.46;
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(-w * 0.56, -off);
      ctx.lineTo(w * 0.56, -off);
      ctx.lineTo(w * 0.34, -(off + t));
      ctx.lineTo(-w * 0.34, -(off + t));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  const bankAtmHeaderMap = makeLabelTexture(maxAniso, 512, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#073c9e');
    g.addColorStop(1, '#0b5ed7');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    drawOctagonIcon(ctx, 56, h * 0.5, 34, '#ffffff');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('CHASE', 106, 66);
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('24-HOUR ATM · CHIP / TAP', 108, 98);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(w - 110, 26, 84, 76);
    ctx.fillStyle = '#073c9e';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('ATM', w - 102, 76);
  });

  const bankAtmScreenMap = makeLabelTexture(maxAniso, 512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#082c6e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0d47b8';
    ctx.fillRect(0, 0, w, 68);
    drawOctagonIcon(ctx, 42, 34, 20, '#ffffff');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('CHASE EXPRESS ATM', 76, 44);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('CHECKING · SAVINGS · DEPOSIT', 28, 102);

    const cards = [
      ['FAST CASH  $100', 28, 128],
      ['WITHDRAWAL $300', 268, 128],
      ['FAST CASH  $500', 28, 224],
      ['CHECK DEPOSIT', 268, 224],
    ] as const;
    for (const [label, x, y] of cards) {
      ctx.fillStyle = '#1254cc';
      ctx.fillRect(x, y, 214, 74);
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, 214, 74);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(label, x + 16, y + 44);
    }
    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('TAP CARD OR INSERT CHIP ->', 28, 346);
  });

  const bankBrandSignMap = makeLabelTexture(maxAniso, 512, 192, (ctx, w, h) => {
    ctx.fillStyle = '#0a46b0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    drawOctagonIcon(ctx, 98, h * 0.5, 52, '#ffffff');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 78px sans-serif';
    ctx.fillText('CHASE', 174, 114);
    ctx.fillStyle = '#bfdbfe';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('DETROIT FINANCIAL CENTER', 176, 152);
  });

  const bankQueueScreenMap = makeLabelTexture(maxAniso, 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0c192f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0a46b0';
    ctx.fillRect(0, 0, w, 64);
    drawOctagonIcon(ctx, 36, 32, 18, '#ffffff');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('BRANCH QUEUE · NOW SERVING', 68, 41);

    ctx.fillStyle = '#16294a';
    ctx.fillRect(22, 84, 290, 212);
    ctx.fillStyle = '#60a5fa';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('NEXT TICKET', 38, 114);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 58px monospace';
    ctx.fillText('A-14', 38, 178);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('-> TELLER WINDOW 2', 38, 224);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('B-08   PRIVATE BANKER 1', 38, 266);

    ctx.fillStyle = '#11223e';
    ctx.fillRect(326, 84, 164, 212);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('CD / MORTGAGE', 340, 114);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('4.85%', 340, 164);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('9-MO APY', 340, 188);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('PRIVATE CLIENT', 340, 236);
    ctx.fillText('OPEN MON-SAT', 340, 262);
  });

  const bankTellerPosScreenMap = makeLabelTexture(maxAniso, 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0a46b0';
    ctx.fillRect(0, 0, w, 50);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('TELLER POD 02 · CHASE CORE', 18, 32);

    ctx.fillStyle = '#172a45';
    ctx.fillRect(18, 66, 476, 72);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('TILL CASH: $48,200.00', 32, 108);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('TCR VAULT SYNCED · DUAL AUTH ACTIVE', 32, 128);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('DENOM   QTY      VALUE', 24, 174);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('$100    340    $34,000', 24, 204);
    ctx.fillText('$50     160     $8,000', 24, 232);
    ctx.fillText('$20     310     $6,200', 24, 260);
    ctx.fillStyle = '#f87171';
    ctx.fillText('SILENT PANIC BAR: ARMED', 24, 298);
  });

  const bankWaitSignMap = makeLabelTexture(maxAniso, 256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#091f42';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0a46b0';
    ctx.fillRect(0, 0, w, 86);
    drawOctagonIcon(ctx, 48, 43, 22, '#ffffff');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('CHASE', 86, 55);
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 102, w - 28, h - 118);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('PLEASE WAIT', w * 0.5, 152);
    ctx.fillText('HERE', w * 0.5, 184);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('NEXT AVAILABLE', w * 0.5, 224);
    ctx.fillText('TELLER POD', w * 0.5, 248);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(36, 276, w - 72, 10);
  });

  const bankNightDropSignMap = makeLabelTexture(maxAniso, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#0a46b0';
    ctx.fillRect(0, 0, w, h);
    drawOctagonIcon(ctx, 56, h * 0.5, 30, '#ffffff');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('24-HR NIGHT DEPOSITORY', 102, 54);
    ctx.fillStyle = '#bfdbfe';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('COMMERCIAL LOCKBAGS ONLY · VIDEO MONITORED', 102, 88);
  });

  const bankDepositBoxPlateMap = makeLabelTexture(maxAniso, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#0a46b0';
    ctx.fillRect(16, 16, w - 32, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('CHASE SAFE DEPOSIT', 26, 40);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('BOX #114', 28, 96);
  });

  const bankTellerNumberSignMap = makeLabelTexture(maxAniso, 384, 96, (ctx, w, h) => {
    ctx.fillStyle = '#083a94';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    drawOctagonIcon(ctx, 44, h * 0.5, 22, '#ffffff');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('TELLER 02', 82, 54);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(w - 94, 24, 74, 48);
    ctx.fillStyle = '#052e16';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('OPEN', w - 81, 55);
  });

  const bankVaultKeypadMap = makeLabelTexture(maxAniso, 192, 320, (ctx, w, h) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(18, 18, w - 36, 54);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('DUAL CUSTODY', 30, 40);
    ctx.fillStyle = '#4ade80';
    ctx.fillText('TIME-LOCK OK', 30, 62);
    // 3x4 keypad grid
    const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    for (let idx = 0; idx < 12; idx++) {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const kx = 24 + col * 50;
      const ky = 90 + row * 40;
      ctx.fillStyle = '#334155';
      ctx.fillRect(kx, ky, 42, 32);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(labels[idx], kx + 15, ky + 22);
    }
    // Badge reader target at bottom
    ctx.fillStyle = '#0a46b0';
    ctx.fillRect(24, 256, w - 48, 44);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('TAP SUPERVISOR', 34, 282);
  });

  const bankAtmPinPadMap = makeLabelTexture(maxAniso, 256, 224, (ctx, w, h) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    for (let i = 0; i < 12; i++) {
      const c = i % 3;
      const r = Math.floor(i / 3);
      const x = 18 + c * 46;
      const y = 18 + r * 48;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x, y, 38, 38);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, 38, 38);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(digits[i], x + 13, y + 26);
    }
    const fnKeys: Array<[string, string, number]> = [
      ['CANCEL', '#dc2626', 18],
      ['CLEAR', '#eab308', 66],
      ['ENTER', '#16a34a', 114],
    ];
    for (const [label, col, y] of fnKeys) {
      ctx.fillStyle = col;
      ctx.fillRect(164, y, 74, 38);
      ctx.fillStyle = label === 'CLEAR' ? '#0f172a' : '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(label, 173, y + 24);
    }
  });

  const bankBrandTextOnlyMap = makeLabelTexture(maxAniso, 512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0a46b0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 76px sans-serif';
    ctx.fillText('CHASE', w * 0.5, 94);
    ctx.fillStyle = '#bfdbfe';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('DETROIT FINANCIAL CENTER', w * 0.5, 134);
  });

  const bankWalkInVaultSignMap = makeLabelTexture(maxAniso, 512, 112, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#117aca';
    ctx.fillRect(10, 10, w - 20, 32);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('CHASE  ·  SAFE DEPOSIT VAULT', w * 0.5, 33);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('VAULT BAY B  ·  BOXES 101–208', w * 0.5, 82);
  });

  const bankAlarmPlacardMap = makeLabelTexture(maxAniso, 512, 224, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(10, 10, w - 20, 56);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('SECURITY ALARM SIREN', w * 0.5, 48);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('CHASE BANK  ·  118 dB HORN', w * 0.5, 114);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('TAMPER CIRCUIT PROTECTED', w * 0.5, 158);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('UL-609 BURGLAR & HOLD-UP', w * 0.5, 196);
  });

  const bankHornStrobeSignMap = makeLabelTexture(maxAniso, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(28, 34, w - 56, 86);
    ctx.fillStyle = '#b91c1c';
    ctx.textAlign = 'center';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('ALARM', w * 0.5, 96);
    // Acoustic louver grille texture across bottom half
    ctx.fillStyle = '#450a0a';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(64, 304 + i * 28, w - 128, 14);
    }
    ctx.fillStyle = '#fef2f2';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('HOLD-UP / INTRUSION', w * 0.5, 490);
  });

  const bankAlarmHubPlateMap = makeLabelTexture(maxAniso, 512, 224, (ctx, w, h) => {
    ctx.fillStyle = '#0b162a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#117aca';
    ctx.fillRect(10, 10, w - 20, 48);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('CHASE ALARM CONTROLLER', w * 0.5, 42);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('SIREN & STROBE DRIVER', w * 0.5, 102);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '18px monospace';
    ctx.fillText('24V DC · SILENT DISPATCH BUS', w * 0.5, 144);
    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('SUPERVISORY LOOP: ACTIVE', w * 0.5, 186);
  });

  const drawStageWheelCrest = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, gold = '#f5c438') => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = gold;
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
    ctx.fillStyle = gold;
    ctx.fill();
    for (let s = 0; s < 6; s++) {
      const a = (s * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
      ctx.stroke();
    }
    ctx.restore();
  };

  const wsBrandCrestMap = makeLabelTexture(maxAniso, 512, 192, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#6e0d1a');
    g.addColorStop(0.5, '#961527');
    g.addColorStop(1, '#6e0d1a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f5c438';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    drawStageWheelCrest(ctx, 74, h * 0.5, 40);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 35px Georgia, serif';
    ctx.fillText('WESTERN STAGE', 132, 90);
    ctx.fillStyle = '#f5c438';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('HERITAGE TRUST BANK · EST. 1852', 134, 130);
  });

  const wsTellerSignMap = makeLabelTexture(maxAniso, 512, 96, (ctx, w, h) => {
    ctx.fillStyle = '#8b1224';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f5c438';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    drawStageWheelCrest(ctx, 42, h * 0.5, 22);
    ctx.fillStyle = '#fef9c3';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText('TELLER WINDOWS 1 & 2', 78, 56);
    ctx.fillStyle = '#f5c438';
    ctx.fillRect(w - 104, 22, 84, 52);
    ctx.fillStyle = '#450a0a';
    ctx.font = 'bold 21px monospace';
    ctx.fillText('OPEN', w - 88, 56);
  });

  const wsTellerPosScreenMap = makeLabelTexture(maxAniso, 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#1c1214';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 0, w, 52);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('WESTERN STAGE · TELLER LEDGER v4', 18, 34);
    ctx.fillStyle = '#2d1a1e';
    ctx.fillRect(18, 68, 476, 72);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('DRAWER BALANCE: $62,450.00', 32, 108);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('BAIT MONEY CLIP LOCKED · VAULT SYNCED', 32, 130);
    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('LANE 1 TUBE: IDLE      LANE 2: LOADED', 24, 180);
    ctx.fillText('$100 STRAPS: 420      $20 STRAPS: 622', 24, 214);
    ctx.fillStyle = '#f87171';
    ctx.fillText('HOLD-UP TRAP CLIP: ARMED', 24, 266);
  });

  const wsAtmHeaderMap = makeLabelTexture(maxAniso, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#9b1528';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f5c438';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    drawStageWheelCrest(ctx, 56, h * 0.5, 32);
    ctx.fillStyle = '#fef9c3';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText('WESTERN STAGE', 102, 58);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('24-HOUR EXPRESS ATM', 104, 94);
    ctx.fillStyle = '#f5c438';
    ctx.fillRect(w - 108, 26, 84, 76);
    ctx.fillStyle = '#7f1120';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('ATM', w - 100, 76);
  });

  const wsAtmScreenMap = makeLabelTexture(maxAniso, 512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#240b10';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#9b1528';
    ctx.fillRect(0, 0, w, 68);
    drawStageWheelCrest(ctx, 40, 34, 20);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('WESTERN STAGE BANK', 72, 43);
    const cards = [
      ['FAST CASH  $100', 28, 108],
      ['WITHDRAWAL $500', 268, 108],
      ['COIN VOUCHER', 28, 208],
      ['CHECK DEPOSIT', 268, 208],
    ] as const;
    for (const [label, x, y] of cards) {
      ctx.fillStyle = '#7f1120';
      ctx.fillRect(x, y, 214, 76);
      ctx.strokeStyle = '#f5c438';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, 214, 76);
      ctx.fillStyle = '#fef9c3';
      ctx.font = 'bold 19px monospace';
      ctx.fillText(label, x + 16, y + 46);
    }
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('INSERT CHIP OR TAP STAGE PASS ->', 28, 336);
  });

  const wsCoinCounterScreenMap = makeLabelTexture(maxAniso, 384, 256, (ctx, w, h) => {
    ctx.fillStyle = '#180d0e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a6192e';
    ctx.fillRect(0, 0, w, 50);
    ctx.fillStyle = '#f5c438';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('LOBBY COIN SORTER', 18, 32);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(20, 68, w - 40, 96);
    ctx.strokeStyle = '#f5c438';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 68, w - 40, 96);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 42px monospace';
    ctx.fillText('$384.75', 38, 122);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('25¢: 1120   10¢: 810   5¢: 475', 38, 150);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('0% FEE · STAGE CUSTOMERS', 24, 206);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('DEPOSIT DIRECT OR PRINT SLIP', 24, 232);
  });

  const wsCoinBagCanvasMap = makeLabelTexture(maxAniso, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d6cab4';
    ctx.fillRect(0, 0, w, h);
    const rand = detroitPrng(9912);
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(180,164,138,0.35)' : 'rgba(232,224,206,0.35)';
      ctx.fillRect(rand() * w, rand() * h, 4, 2);
    }
    ctx.strokeStyle = '#a6192e';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#a6192e';
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('WESTERN STAGE', w * 0.5, 68);
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('$1,000', w * 0.5, 134);
    ctx.font = 'bold 20px monospace';
    ctx.fillText('QUARTERS · 25¢', w * 0.5, 174);
    ctx.fillStyle = '#7f1120';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('FEDERAL RESERVE SEAL', w * 0.5, 214);
  });

  const wsDriveThruConsoleMap = makeLabelTexture(maxAniso, 512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a6192e';
    ctx.fillRect(0, 0, w, 40);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 19px monospace';
    ctx.fillText('PNEUMATIC VACUUM TUBE CONTROL · LANES 1–2', 18, 27);
    for (const [lane, x, state, col] of [
      ['LANE 1', 20, 'POD ARRIVED', '#4ade80'],
      ['LANE 2', 266, 'VACUUM SEND', '#fbbf24'],
    ] as const) {
      ctx.fillStyle = '#27272a';
      ctx.fillRect(x, 54, 226, 88);
      ctx.strokeStyle = '#f5c438';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 54, 226, 88);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(lane, x + 16, 86);
      ctx.fillStyle = col;
      ctx.font = 'bold 18px monospace';
      ctx.fillText(state, x + 16, 120);
    }
  });

  const wsMantrapSignMap = makeLabelTexture(maxAniso, 512, 112, (ctx, w, h) => {
    ctx.fillStyle = '#1f0b0e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(8, 8, w - 16, 36);
    ctx.strokeStyle = '#f5c438';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('MANTRAP AIRLOCK · AUTHORIZED BANK STAFF ONLY', w * 0.5, 33);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('INTERLOCKED DOORS · BADGE & PIN REQUIRED', w * 0.5, 80);
  });

  const wsRateBoardMap = makeLabelTexture(maxAniso, 384, 512, (ctx, w, h) => {
    ctx.fillStyle = '#1e0d12';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a6192e';
    ctx.fillRect(0, 0, w, 92);
    drawStageWheelCrest(ctx, 48, 46, 24);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('WESTERN STAGE', 84, 44);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('TODAY\'S BRANCH RATES', 84, 72);
    const rows = [
      ['12-MO STAGE CD', '5.10% APY'],
      ['HIGH-YIELD MMA', '4.65% APY'],
      ['30-YR MORTGAGE', '6.25% APR'],
      ['AUTO FINANCING', '5.49% APR'],
      ['SAFE DEPOSIT', 'OPEN NOW'],
    ] as const;
    rows.forEach(([label, val], idx) => {
      const y = 114 + idx * 74;
      ctx.fillStyle = '#2d141b';
      ctx.fillRect(20, y, w - 40, 60);
      ctx.strokeStyle = '#d4a017';
      ctx.lineWidth = 2;
      ctx.strokeRect(20, y, w - 40, 60);
      ctx.fillStyle = '#e5e7eb';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(label, 34, y + 36);
      ctx.fillStyle = '#f5c438';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(val, 224, y + 38);
    });
  });

  const wsLoanScreenMap = makeLabelTexture(maxAniso, 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#1f1014';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 0, w, 50);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('WESTERN STAGE · COMMERCIAL & MORTGAGE DESK', 18, 32);
    ctx.fillStyle = '#2d191e';
    ctx.fillRect(18, 68, 476, 156);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('ESCROW WIRE: $285,000 READY', 32, 108);
    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('DEED PORTFOLIO #WS-8841  ·  NOTARIZED', 32, 146);
    ctx.fillText('VAULT SAFE DRAWER B      ·  UNLOCKED', 32, 180);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('STATUS: APPROVED FOR CLOSING', 32, 266);
  });

  const wsCitManifestMap = makeLabelTexture(maxAniso, 256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a6192e';
    ctx.fillRect(8, 8, w - 16, 48);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('CIT ARMORED AIRLOCK', 22, 38);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(14, 70, w - 28, 128);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('ROUTE #412 DETROIT', 26, 104);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('BAGS LOADED: 04', 26, 136);
    ctx.fillText('VALUE: $420,000', 26, 166);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('DUAL KEY + PIN LOCK', 26, 232);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('COURIER BADGE SCAN ->', 26, 266);
  });

  const drawMetroKeystoneCrest = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, gold = '#d8c088') => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = gold;
    ctx.fillStyle = gold;
    ctx.lineWidth = Math.max(2, r * 0.11);
    // Outer chamfered octagon medallion border
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const px = Math.cos(a) * r * 0.92;
      const py = Math.sin(a) * r * 0.92;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    // Stepped Doric Keystone pediment & twin pillars
    ctx.fillRect(-r * 0.56, -r * 0.46, r * 1.12, r * 0.15);
    ctx.fillRect(-r * 0.40, -r * 0.25, r * 0.22, r * 0.58);
    ctx.fillRect(r * 0.18, -r * 0.25, r * 0.22, r * 0.58);
    ctx.fillRect(-r * 0.11, -r * 0.25, r * 0.22, r * 0.42);
    ctx.fillRect(-r * 0.52, r * 0.38, r * 1.04, r * 0.12);
    ctx.restore();
  };

  const mtBrandPlaqueMap = makeLabelTexture(maxAniso, 512, 192, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#073528');
    g.addColorStop(0.5, '#0c4a38');
    g.addColorStop(1, '#073528');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d8c088';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    drawMetroKeystoneCrest(ctx, 76, h * 0.5, 42);
    ctx.fillStyle = '#f8f3e6';
    ctx.font = 'bold 31px Georgia, serif';
    ctx.fillText('METROPOLITAN TRUST', 136, 86, w - 154);
    ctx.fillStyle = '#d8c088';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('EST. 1924 · PRIVATE BANKING & TRUST', 138, 126, w - 156);
  });

  const mtTellerHeaderMap = makeLabelTexture(maxAniso, 512, 96, (ctx, w, h) => {
    ctx.fillStyle = '#083b2d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d8c088';
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    drawMetroKeystoneCrest(ctx, 44, h * 0.5, 22);
    ctx.fillStyle = '#f8f3e6';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('METROPOLITAN TRUST · TELLER LINE', 80, 57, w - 186);
    ctx.fillStyle = '#d8c088';
    ctx.fillRect(w - 94, 22, 74, 52);
    ctx.fillStyle = '#072a20';
    ctx.font = 'bold 19px monospace';
    ctx.fillText('OPEN', w - 82, 55, 62);
  });

  const mtTellerScreenMap = makeLabelTexture(maxAniso, 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0b1815';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0c4a38';
    ctx.fillRect(0, 0, w, 52);
    ctx.fillStyle = '#f8f3e6';
    ctx.font = 'bold 19px monospace';
    ctx.fillText('METROPOLITAN TRUST · TELLER CORE v6', 18, 34, w - 36);
    ctx.fillStyle = '#122922';
    ctx.fillRect(18, 68, w - 36, 76);
    ctx.strokeStyle = '#d8c088';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 68, w - 36, 76);
    ctx.fillStyle = '#e7cf98';
    ctx.font = 'bold 25px monospace';
    ctx.fillText('VAULT DRAWER: $84,900.00', 32, 108, w - 64);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('PRIVATE CLIENT ESCROW · BIOMETRIC LOCKED', 32, 132, w - 64);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('WINDOW 01: PRIVATE TRUST   ACTIVE', 24, 184, w - 48);
    ctx.fillText('WINDOW 02: WIRE / BULLION  READY', 24, 218, w - 48);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('SILENT DURESS TRIPWIRE: ARMED', 24, 272, w - 48);
  });

  const mtSecurityGateSignMap = makeLabelTexture(maxAniso, 512, 112, (ctx, w, h) => {
    ctx.fillStyle = '#10151c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0c4a38';
    ctx.fillRect(8, 8, w - 16, 40);
    ctx.strokeStyle = '#d8c088';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    drawMetroKeystoneCrest(ctx, 40, 28, 15);
    ctx.fillStyle = '#f8f3e6';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('METROPOLITAN TRUST · SECURITY GATE', w * 0.5 + 16, 35, w - 96);
    ctx.fillStyle = '#d8c088';
    ctx.font = 'bold 21px monospace';
    ctx.fillText('AUTHORIZED PERSONNEL · VAULT CORRIDOR', w * 0.5, 84, w - 32);
  });

  const mtQueueSignMap = makeLabelTexture(maxAniso, 256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0c1218';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0c4a38';
    ctx.fillRect(0, 0, w, 86);
    drawMetroKeystoneCrest(ctx, 46, 43, 22);
    ctx.fillStyle = '#f8f3e6';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('METRO TRUST', 80, 51, w - 92);
    ctx.strokeStyle = '#d8c088';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 102, w - 28, h - 118);
    ctx.fillStyle = '#f8f3e6';
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('PLEASE WAIT', w * 0.5, 150, w - 44);
    ctx.fillText('HERE', w * 0.5, 182, w - 44);
    ctx.fillStyle = '#d8c088';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('NEXT AVAILABLE', w * 0.5, 224, w - 44);
    ctx.fillText('TRUST OFFICER', w * 0.5, 248, w - 44);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(36, 276, w - 72, 10);
  });

  const mtAtmHeaderMap = makeLabelTexture(maxAniso, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#093e2f';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d8c088';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    drawMetroKeystoneCrest(ctx, 56, h * 0.5, 32);
    ctx.fillStyle = '#f8f3e6';
    ctx.font = 'bold 29px Georgia, serif';
    ctx.fillText('METROPOLITAN TRUST', 102, 56, w - 214);
    ctx.fillStyle = '#d8c088';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('24/7 CONCIERGE ATM', 104, 92, w - 214);
    ctx.fillStyle = '#d8c088';
    ctx.fillRect(w - 104, 24, 82, 80);
    ctx.fillStyle = '#072a20';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('ATM', w - 98, 76, 70);
  });

  const mtAtmScreenMap = makeLabelTexture(maxAniso, 512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#0a1614';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0c4a38';
    ctx.fillRect(0, 0, w, 68);
    drawMetroKeystoneCrest(ctx, 40, 34, 20);
    ctx.fillStyle = '#f8f3e6';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('METROPOLITAN TRUST', 74, 43, w - 92);
    const cards = [
      ['FAST CASH  $200', 28, 108],
      ['PRIVATE WIRE $1K', 268, 108],
      ['CHECK DEPOSIT', 28, 208],
      ['TRUST BALANCES', 268, 208],
    ] as const;
    for (const [label, x, y] of cards) {
      ctx.fillStyle = '#113a2e';
      ctx.fillRect(x, y, 214, 76);
      ctx.strokeStyle = '#d8c088';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, 214, 76);
      ctx.fillStyle = '#f8f3e6';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(label, x + 14, y + 45, 186);
    }
    ctx.fillStyle = '#d8c088';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('INSERT PLATINUM CHIP OR TAP BADGE ->', 28, 336, w - 56);
  });

  const mtWealthBoardMap = makeLabelTexture(maxAniso, 384, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0d1518';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0c4a38';
    ctx.fillRect(0, 0, w, 92);
    drawMetroKeystoneCrest(ctx, 46, 46, 24);
    ctx.fillStyle = '#f8f3e6';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.fillText('METROPOLITAN TRUST', 82, 42, w - 98);
    ctx.fillStyle = '#d8c088';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('PRIVATE WEALTH & BULLION DESK', 82, 70, w - 98);
    const rows = [
      ['9-MO TRUST CD', '5.35% APY'],
      ['TREASURY RESERVE', '4.92% APY'],
      ['GOLD SPOT (OZ)', '$2,742.50'],
      ['JUMBO MORTGAGE', '5.95% APR'],
      ['PRIVATE VAULT', 'BY APPT'],
    ] as const;
    rows.forEach(([label, val], idx) => {
      const y = 114 + idx * 74;
      ctx.fillStyle = '#132220';
      ctx.fillRect(20, y, w - 40, 60);
      ctx.strokeStyle = '#d8c088';
      ctx.lineWidth = 2;
      ctx.strokeRect(20, y, w - 40, 60);
      ctx.fillStyle = '#e5e7eb';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(label, 32, y + 36, 168);
      ctx.fillStyle = '#d8c088';
      ctx.font = 'bold 19px monospace';
      ctx.fillText(val, 224, y + 38, 128);
    });
  });

  const mtConciergeScreenMap = makeLabelTexture(maxAniso, 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0c1615';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0c4a38';
    ctx.fillRect(0, 0, w, 50);
    ctx.fillStyle = '#f8f3e6';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText('METROPOLITAN TRUST · PRIVATE WEALTH DESK', 18, 32, w - 36);
    ctx.fillStyle = '#142923';
    ctx.fillRect(18, 68, 476, 156);
    ctx.strokeStyle = '#d8c088';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 68, 476, 156);
    ctx.fillStyle = '#d8c088';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('TRUST PORTFOLIO: $4.28M VERIFIED', 32, 108, 448);
    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('DOSSIER SEAL #MT-1924  ·  CUSTODY CLEARED', 32, 146, 448);
    ctx.fillText('BULLION SAFE DRAWER    ·  KEYED ACCESS', 32, 180, 448);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('STATUS: ESCROW SETTLEMENT READY', 32, 266, 448);
  });

  // ── KIT 13: MICROCENTER PC HARDWARE & DDR5 RAM HEIST ─────────────────────────────────────────────
  const mcRamPcbGoldMap = makeLabelTexture(maxAniso, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#0d1b14';
    ctx.fillRect(0, 0, w, h);
    // PCB traces & SMD capacitors
    ctx.strokeStyle = '#1f5c3a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const x = 14 + i * 20;
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x + 6, 44);
      ctx.lineTo(x + 6, 78);
      ctx.stroke();
    }
    // 288-pin Gold Edge Connector finger array along bottom edge
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, h - 42, w, 42);
    for (let p = 0; p < 72; p++) {
      const px = 8 + p * 6.9;
      // DDR5 key notch at center-right
      if (px > 268 && px < 292) continue;
      ctx.fillStyle = p % 2 === 0 ? '#facc15' : '#eab308';
      ctx.fillRect(px, h - 36, 4.2, 34);
    }
    ctx.fillStyle = '#090d12';
    ctx.fillRect(270, h - 42, 20, 42);
  });

  const mcRamHeatsinkStickerMap = makeLabelTexture(maxAniso, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#0d4ea6';
    ctx.fillRect(6, 6, 118, h - 12);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(124, 6, 8, h - 12);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(132, h - 18, w - 138, 10);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('DDR5', 22, 56, 86);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('RGB PRO', 22, 88, 86);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 25px sans-serif';
    ctx.fillText('DOMINATOR Z · 64GB', 148, 50, w - 252);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('DDR5-8000 CL36  ·  1.45V EXPO', 148, 84, w - 252);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(w - 94, 16, 76, 94);
    ctx.fillStyle = '#0f172a';
    for (let i = 0; i < 12; i++) {
      ctx.fillRect(w - 86 + i * 5, 24, i % 3 === 0 ? 3 : 2, 58);
    }
    ctx.font = 'bold 10px monospace';
    ctx.fillText('SN-31308', w - 88, 98, 64);
  });

  const makeRamBoxTexture = (
    title: string,
    spec: string,
    capacity: string,
    accentHex: string,
    priceTag: string,
  ) =>
    makeLabelTexture(maxAniso, 384, 320, (ctx, w, h) => {
      ctx.fillStyle = '#0f1623';
      ctx.fillRect(0, 0, w, h);
      // Top cobalt retail band
      ctx.fillStyle = '#0d4ea6';
      ctx.fillRect(0, 0, w, 58);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 58, w, 6);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('MICROCENTER', 16, 38, 195);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(priceTag, w - 16, 36, 120);
      ctx.textAlign = 'left';

      // Specs area
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 25px sans-serif';
      ctx.fillText(title, 18, 102, w - 36);
      ctx.fillStyle = accentHex;
      ctx.font = 'bold 34px monospace';
      ctx.fillText(capacity, 18, 146, w - 36);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 17px monospace';
      ctx.fillText(spec, 18, 178, w - 36);

      // Stylized twin RGB DIMM window graphic
      ctx.fillStyle = '#070b12';
      ctx.fillRect(20, 196, w - 40, 86);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 196, w - 40, 86);
      const grad = ctx.createLinearGradient(34, 210, w - 34, 210);
      grad.addColorStop(0, '#22d3ee');
      grad.addColorStop(0.5, '#c084fc');
      grad.addColorStop(1, '#f97316');
      ctx.fillStyle = grad;
      ctx.fillRect(36, 212, w - 72, 10);
      ctx.fillRect(36, 244, w - 72, 10);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(36, 222, w - 72, 16);
      ctx.fillRect(36, 254, w - 72, 16);

      // Footer
      ctx.fillStyle = '#f97316';
      ctx.fillRect(0, h - 26, w, 26);
      ctx.fillStyle = '#090d14';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('INTEL XMP 3.0 · AMD EXPO · EAS PROTECTED', 16, h - 8, w - 32);
    });

  const mcRamBox8000Map = makeRamBoxTexture(
    'DOMINATOR TITANIUM RGB',
    'DDR5-8000  CL36  ·  DUAL CHANNEL',
    '64GB (2x32GB)',
    '#22d3ee',
    '$329.99',
  );

  const mcRamBox6400Map = makeRamBoxTexture(
    'TRIDENT Z5 NEO RGB',
    'DDR5-6400  CL30  ·  LOW LATENCY',
    '32GB (2x16GB)',
    '#f43f5e',
    '$189.99',
  );

  const mcRamBox128Map = makeRamBoxTexture(
    'WORKSTATION ECC KIT',
    'DDR5-6000  RDIMM  ·  QUAD CHANNEL',
    '128GB (4x32GB)',
    '#f59e0b',
    '$649.99',
  );

  const mcAisleRamHeaderMap = makeLabelTexture(maxAniso, 1024, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0a2b5c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0d4ea6';
    ctx.fillRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(10, h - 24, w - 20, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(28, 30, 260, 86);
    ctx.fillStyle = '#0a2b5c';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('MICROCENTER', 40, 84, 236);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('DDR5 MEMORY & OVERCLOCKING', 318, 76, w - 348);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 21px monospace';
    ctx.fillText('AISLE 04  ·  LOCKED HIGH-CAPACITY RGB KITS  ·  ASK ASSOCIATE', 318, 114, w - 348);
  });

  const mcByoDeskBannerMap = makeLabelTexture(maxAniso, 1024, 192, (ctx, w, h) => {
    ctx.fillStyle = '#092248';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(20, 22, 18, h - 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText('MICROCENTER', 58, 82, 420);
    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('BUILD YOUR OWN PC  ·  PARTS COUNTER', 58, 128, w - 120);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('MEMORY · GPUs · CPUs · DETROIT STORE #042', 58, 160, w - 120);
  });

  const mcVitrineHeaderMap = makeLabelTexture(maxAniso, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#0a2b5c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('HIGH-VALUE PC HARDWARE', w * 0.5, 54, w - 32);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('LOCKED SHOWCASE · GPU / CPU / DDR5', w * 0.5, 92, w - 32);
  });

  const mcGondolaHeaderMap = makeLabelTexture(maxAniso, 1024, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0d4ea6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, 0, w, 18);
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('MICROCENTER  ·  GPUs, MOTHERBOARDS & SSDs', 34, 82, w - 68);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('BYO PC BAY 03  ·  ANTI-THEFT LOCK PEGS ACTIVE', 34, 124, w - 68);
  });

  const mcPriceStripMap = makeLabelTexture(maxAniso, 1024, 64, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(172, 4, w - 176, h - 8);
    ctx.fillStyle = '#0d4ea6';
    ctx.fillRect(4, 4, 164, h - 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('BYO DEAL', 28, 40, 128);
    const items = [
      { name: 'DDR5-8000', price: '$329.99' },
      { name: 'DDR5-6400', price: '$189.99' },
      { name: 'RTX PRO 80', price: '$999.99' },
      { name: 'Z890-E ATX', price: '$349.99' },
    ];
    items.forEach((it, idx) => {
      const tx = 182 + idx * 210;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(tx - 6, 4, 3, h - 8);
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(it.name, tx + 6, 26, 124);
      ctx.fillStyle = '#b91c1c';
      ctx.font = 'bold 22px monospace';
      ctx.fillText(it.price, tx + 6, 51, 124);
      // Mini SKU barcode on right of each shelf tag
      ctx.fillStyle = '#0f172a';
      for (let b = 0; b < 8; b++) {
        ctx.fillRect(tx + 142 + b * 6, 14, b % 2 === 0 ? 3 : 2, 36);
      }
    });
  });

  const mcGpuPlacardMap = makeLabelTexture(maxAniso, 384, 128, (ctx, w, h) => {
    ctx.fillStyle = '#091529';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0d4ea6';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, 34, w, 5);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('MICROCENTER · LOCKED VAULT', 14, 24, w - 28);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('RTX PRO 80  24GB', 14, 72, w - 138);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('GDDR7  ·  PCIe 5.0  ·  SKU #8042', 14, 102, w - 138);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(w - 118, 50, 104, 62);
    ctx.fillStyle = '#091529';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('$999.99', w - 112, 90, 92);
  });

  const mcByoPickupPlacardMap = makeLabelTexture(maxAniso, 384, 144, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0d4ea6';
    ctx.fillRect(6, 6, w - 12, 42);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(6, 48, w - 12, 6);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('BYO EXPRESS PICKUP', 18, 35, w - 36);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('DDR5 & GPU STAGING', 18, 86, w - 36);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('PRESENT TICKET · SPIDER TAG ARMED', 18, 118, w - 36);
  });

  const mcPosScreenMap = makeLabelTexture(maxAniso, 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#091529';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0d4ea6';
    ctx.fillRect(0, 0, w, 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('MICROCENTER POS · BYO CHECKOUT', 16, 34, w - 32);
    ctx.fillStyle = '#11223d';
    ctx.fillRect(16, 66, w - 32, 168);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('1x DOMINATOR DDR5-8000 64GB     $329.99', 28, 102, w - 56);
    ctx.fillText('1x TRIDENT Z5 DDR5-6400 32GB    $189.99', 28, 136, w - 56);
    ctx.fillText('1x RTX PRO 80 16GB GDDR7        $999.99', 28, 170, w - 56);
    ctx.fillStyle = '#f97316';
    ctx.fillText('SECURITY SPIDER TAG: ARMED', 28, 214, w - 56);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('TOTAL DUE: $1,611.17  [SCAN READY]', 16, 286, w - 32);
  });

  const mcMemtestScreenMap = makeLabelTexture(maxAniso, 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#071324';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('MICROCENTER BENCH · DDR5 MEMTEST PRO', 16, 30, w - 32);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('RAM: 128GB DDR5-8000 MT/s PASS', 20, 92, w - 40);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('SLOT A1/A2/B1/B2 : 4x32GB XMP ACTIVE', 20, 132, w - 40);
    ctx.fillText('TIMINGS          : 36-46-46-112 @ 1.45V', 20, 164, w - 40);
    ctx.fillText('GPU CORE / VRAM  : 2850 MHz / 34°C', 20, 196, w - 40);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('STRESS TEST LOOP : 100% PASS (0 ERR)', 20, 232, w - 40);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(20, 260, w - 40, 26);
    ctx.fillStyle = '#06101e';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('READY FOR CUSTOMER HANDOFF', 92, 279, w - 120);
  });

  const mcGpuBoxMap = makeLabelTexture(maxAniso, 384, 280, (ctx, w, h) => {
    ctx.fillStyle = '#0d131d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('GEFORCE RTX PRO 80', 18, 32, w - 36);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('16GB GDDR7', 18, 92, w - 36);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('TRIPLE AXIAL COOLER · DLSS 4', 18, 120, w - 36);
    ctx.fillStyle = '#161e2b';
    ctx.fillRect(24, 140, w - 48, 114);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 140, w - 48, 114);
    // Stylized GPU shroud + 3 axial fan rings inside preview window
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(42, 154, w - 84, 58);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const cx = 92 + i * 100;
      const cy = 183;
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#334155';
      ctx.fill();
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('MICROCENTER  $999.99', 64, 240, w - 128);
  });

  const mcMoboBoxMap = makeLabelTexture(maxAniso, 384, 320, (ctx, w, h) => {
    ctx.fillStyle = '#141923';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 22, h);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('ROG STRIX Z890-E', 38, 56, w - 54);
    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 19px monospace';
    ctx.fillText('GAMING WIFI · ATX', 38, 88, w - 54);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('4x DDR5 DIMM SLOTS · PCIe 5.0', 38, 122, w - 54);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(38, 144, w - 62, 148);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.strokeRect(38, 144, w - 62, 148);
    // Stylized CPU LGA socket + 4 DIMM slots schematic
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 166, 68, 72);
    ctx.fillStyle = '#334155';
    ctx.fillRect(82, 176, 48, 52);
    for (let d = 0; d < 4; d++) {
      ctx.fillStyle = d % 2 === 0 ? '#38bdf8' : '#1e293b';
      ctx.fillRect(162 + d * 14, 162, 8, 78);
    }
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(242, 166, 62, 66);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('BYO BUNDLE SAVE $70', 62, 276, w - 108);
  });

  const mcSsdBoxMap = makeLabelTexture(maxAniso, 256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, 0, w, 54);
    ctx.fillStyle = '#090d16';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('990 PRO NVMe', 24, 36, w - 48);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 38px monospace';
    ctx.fillText('4TB', 24, 112, w - 48);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('M.2 PCIe 5.0 · 14GB/s', 24, 146, w - 48);
    ctx.fillStyle = '#111827';
    ctx.fillRect(22, 166, w - 44, 130);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 166, w - 44, 130);
    // Detailed M.2 2280 NVMe module & copper-fin heatsink illustration
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(42, 184, w - 84, 50);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(36, 192, 10, 34);
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(58, 192, w - 120, 34);
    ctx.fillStyle = '#94a3b8';
    for (let r = 0; r < 6; r++) {
      ctx.fillRect(66 + r * 18, 196, 8, 26);
    }
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('MC PRICE  $279.99', 42, 276, w - 84);
  });

  const mcCartonStampMap = makeLabelTexture(maxAniso, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b48a5a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#0a2b5c';
    ctx.fillRect(26, 26, w - 52, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('MICROCENTER DISTRIBUTION', 42, 62, w - 84);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 29px monospace';
    ctx.fillText('MASTER CASE: 20x DDR5-8000', 32, 124, w - 64);
    ctx.font = 'bold 19px monospace';
    ctx.fillText('HIGH-VALUE MEMORY · 64GB KITS', 32, 162, w - 170);
    ctx.fillStyle = '#991b1b';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('SEALED LOT #MC-313 · ESD', 32, 204, w - 170);
    // Crisp barcode shipping label block
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(w - 134, 146, 102, 76);
    ctx.fillStyle = '#0f172a';
    for (let i = 0; i < 16; i++) {
      ctx.fillRect(w - 126 + i * 5.4, 154, i % 3 === 0 ? 3 : 2, 46);
    }
    ctx.font = 'bold 10px monospace';
    ctx.fillText('MC-DDR5-8000', w - 126, 214, 88);
  });

  const mcEasGateSignMap = makeLabelTexture(maxAniso, 1024, 144, (ctx, w, h) => {
    ctx.fillStyle = '#091f42';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0d4ea6';
    ctx.fillRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(10, h - 22, w - 20, 12);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('MICROCENTER  ·  RFID SECURITY CHECKPOINT', w * 0.5, 68, w - 80);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('THANK YOU FOR SHOPPING DETROIT BYO STORE #042', w * 0.5, 106, w - 80);
  });

  const mcCpuHeaderMap = makeLabelTexture(maxAniso, 1024, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0a254d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0d4ea6';
    ctx.fillRect(8, 12, w - 16, h - 24);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(8, h - 22, w - 16, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('MICROCENTER  ·  CPU + MOBO + DDR5 BUNDLES', 34, 78, w - 68);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('RYZEN 9 9950X3D  &  CORE ULTRA 9  ·  SAVE $150', 34, 118, w - 68);
  });

  const mcCpuBoxMap = makeLabelTexture(maxAniso, 320, 320, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#181c26');
    bg.addColorStop(1, '#0d1017');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // Diagonal metallic ember accent band
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 0, w, 66);
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(0, 66, w, 7);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('RYZEN 9', 18, 34, w - 36);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('9950X3D · 16-CORE', 18, 57, w - 36);
    // Left technical spec stack leaving lower-right clear for 3D CPU crystal window
    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('AM5 SOCKET', 18, 108, 150);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('5.7 GHz BOOST', 18, 134, 150);
    ctx.fillText('144MB 3D CACHE', 18, 158, 150);
    ctx.fillText('DDR5 · PCIe 5.0', 18, 182, 150);
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(82, 234, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('9000', 62, 232, 42);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('SERIES', 61, 248, 44);
    // Bottom price rail
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, h - 38, w, 38);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('BYO BUNDLE  ·  $649.99', 22, h - 13, w - 44);
  });

  const mcCoreUltraBoxMap = makeLabelTexture(maxAniso, 320, 320, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0a1c38');
    bg.addColorStop(1, '#071122');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, w, 66);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 66, w, 7);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('CORE ULTRA 9', 18, 34, w - 36);
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('285K · 24-CORE', 18, 57, w - 36);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('LGA1851 · UNLOCK', 18, 108, 152);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('5.7 GHz TURBO', 18, 134, 150);
    ctx.fillText('AI NPU BOOST', 18, 158, 150);
    ctx.fillText('DDR5 · PCIe 5.0', 18, 182, 150);
    // Wafer emblem accent
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 202, 66, 62);
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(56, 210, 50, 46);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('ULTRA', 60, 238, 44);
    ctx.fillStyle = '#050b16';
    ctx.fillRect(0, h - 38, w, 38);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('BYO BUNDLE  ·  $589.99', 22, h - 13, w - 44);
  });

  const mcBundlePromoMap = makeLabelTexture(maxAniso, 640, 280, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#091b38');
    bg.addColorStop(1, '#0e3a78');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(14, 14, w - 28, 54);
    ctx.fillStyle = '#090d16';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('EXCLUSIVE IN-STORE BYO BUNDLES', 34, 51, w - 68);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('CPU + MOTHERBOARD + DDR5', 34, 118, w - 68);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 54px monospace';
    ctx.fillText('SAVE UP TO $200', 34, 186, w - 68);
    ctx.fillStyle = '#071324';
    ctx.fillRect(14, h - 56, w - 28, 42);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('3-IN-1 VERIFIED · SEE ASSOCIATE TO UNLOCK', 34, h - 28, w - 68);
  });

  const mcPartPickerScreenMap = makeLabelTexture(maxAniso, 640, 400, (ctx, w, h) => {
    ctx.fillStyle = '#061121';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0d4ea6';
    ctx.fillRect(0, 0, w, 58);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 58, w, 4);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('BYO PC PART PICKER · BUNDLE BUILDER', 22, 38, w - 44);
    const rows = [
      { label: 'CPU : RYZEN 9 9950X3D', price: '$649.99', color: '#fb923c' },
      { label: 'MOBO: ROG STRIX X870E WIFI', price: '$349.99', color: '#38bdf8' },
      { label: 'RAM : 64GB DDR5-8000 RGB', price: 'FREE BUNDLE', color: '#4ade80' },
      { label: 'COMPATIBILITY · BIOS', price: '100% VERIFIED', color: '#facc15' },
    ];
    rows.forEach((r, idx) => {
      const y = 84 + idx * 62;
      ctx.fillStyle = '#0d1e38';
      ctx.fillRect(20, y, w - 40, 50);
      ctx.fillStyle = r.color;
      ctx.fillRect(20, y, 6, 50);
      ctx.font = 'bold 20px monospace';
      ctx.fillText(r.label, 38, y + 32, 360);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(r.price, 428, y + 32, 172);
    });
    ctx.fillStyle = '#f97316';
    ctx.fillRect(20, 342, w - 40, 38);
    ctx.fillStyle = '#090d16';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('TOUCH TO PRINT BUNDLE PICK TICKET · AISLE 02', 64, 368, w - 120);
  });

  const mcMonitorHeaderMap = makeLabelTexture(maxAniso, 1024, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0a254d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0d4ea6';
    ctx.fillRect(8, 10, w - 16, h - 20);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(8, 10, w - 16, 12);
    ctx.fillRect(8, h - 22, w - 16, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('MICROCENTER  ·  OLED GAMING MONITORS', 34, 78, w - 68);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('34" ULTRAWIDE 240Hz  ·  ESPORTS PERIPHERALS DEMO', 34, 120, w - 68);
  });

  const mcOledDemoScreenMap = makeLabelTexture(maxAniso, 1024, 384, (ctx, w, h) => {
    // Vibrant HDR True-Black panoramic sunset synthwave / telemetry showcase
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, '#040814');
    sky.addColorStop(0.55, '#17113b');
    sky.addColorStop(1, '#3b1046');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const floor = ctx.createLinearGradient(0, h * 0.60, 0, h);
    floor.addColorStop(0, '#0b1026');
    floor.addColorStop(1, '#020612');
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.60, w, h * 0.40);
    // Glowing segmented HDR sun disc
    const sunGrad = ctx.createLinearGradient(0, 92, 0, 232);
    sunGrad.addColorStop(0, '#fde047');
    sunGrad.addColorStop(0.55, '#f97316');
    sunGrad.addColorStop(1, '#ec4899');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(w * 0.5, 224, 118, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#251040';
    for (let s = 0; s < 5; s++) {
      ctx.fillRect(w * 0.5 - 125, 168 + s * 13, 250, 3 + s * 0.8);
    }
    // Mountain ridge silhouettes
    ctx.fillStyle = '#070c1c';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.60);
    const peaks = [
      [110, 152], [210, 198], [320, 144], [430, 208], [512, 188],
      [615, 206], [718, 138], [842, 194], [938, 158], [1024, 212],
    ];
    for (const [px, py] of peaks) ctx.lineTo(px, py);
    ctx.lineTo(w, h * 0.60);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Perspective neon grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 2;
    const horizY = h * 0.60;
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      const y = horizY + t * t * (h - horizY);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let gx = -8; gx <= 8; gx++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + gx * 36, horizY);
      ctx.lineTo(w * 0.5 + gx * 145, h);
      ctx.stroke();
    }
    // Crisp panoramic typography
    ctx.fillStyle = 'rgba(4, 9, 20, 0.55)';
    ctx.fillRect(28, 22, w - 56, 76);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('34" QD-OLED  ·  240Hz  ·  0.03ms', 112, 74, w - 224);
    // Color gamut calibration bar + HDR readout strip
    const swatch = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7'];
    swatch.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(36 + i * 26, h - 38, 22, 14);
    });
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('DCI-P3 99.3%  ·  HDR TRUE BLACK 400  ·  G-SYNC', 252, h - 24, w - 284);
  });

  const mcEsportsMonitorMap = makeLabelTexture(maxAniso, 512, 288, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#04121d');
    bg.addColorStop(0.55, '#091f36');
    bg.addColorStop(1, '#042f2e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // Subtle dark tactical grid
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    // Center precision reticle
    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.48, 54, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.48, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - 74, h * 0.48); ctx.lineTo(w * 0.5 - 32, h * 0.48);
    ctx.moveTo(w * 0.5 + 32, h * 0.48); ctx.lineTo(w * 0.5 + 74, h * 0.48);
    ctx.moveTo(w * 0.5, h * 0.48 - 74); ctx.lineTo(w * 0.5, h * 0.48 - 32);
    ctx.moveTo(w * 0.5, h * 0.48 + 32); ctx.lineTo(w * 0.5, h * 0.48 + 74);
    ctx.stroke();
    // Live FPS telemetry waveform bar
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const pts = [232, 224, 228, 216, 220, 214, 218, 212, 219, 211, 216, 210, 215];
    pts.forEach((py, i) => {
      const px = 22 + (i / (pts.length - 1)) * (w - 44);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.fillStyle = '#061523';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#2dd4bf';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('27" FAST-IPS · 360Hz', 20, 31, 320);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('412 FPS', 382, 31, 114);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('LATENCY 0.4ms  ·  REFLEX ULTRA', 78, h - 18, w - 156);
  });

  const mcAioLcdScreenMap = makeLabelTexture(maxAniso, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#040812';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, 102, 0, Math.PI * 2); ctx.stroke();
    const arcGrad = ctx.createLinearGradient(20, 20, 236, 236);
    arcGrad.addColorStop(0, '#06b6d4');
    arcGrad.addColorStop(0.6, '#38bdf8');
    arcGrad.addColorStop(1, '#e879f9');
    ctx.strokeStyle = arcGrad;
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, 102, Math.PI * 0.72, Math.PI * 2.08); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CPU TEMP', w * 0.5, 86);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 68px monospace';
    ctx.fillText('34°', w * 0.5 + 8, 152);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('5.8GHz · LIQUID', w * 0.5, 192);
    ctx.textAlign = 'left';
  });

  const mcPcShowcasePlacardMap = makeLabelTexture(maxAniso, 768, 288, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#071122');
    bg.addColorStop(1, '#0c203d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0d4ea6';
    ctx.fillRect(10, 10, w - 20, 78);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(10, 88, w - 20, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('POWERSPEC · CUSTOM FLAGSHIP RIG', 32, 64, w - 64);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 44px monospace';
    ctx.fillText('RTX PRO 80 · 128GB DDR5', 32, 166, w - 64);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('RYZEN 9 9950X3D · 360mm LCD AIO · 1000W ATX 3.1', 32, 210, w - 64);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('SHOWCASE BUILD  ·  $3,499.99', 32, 256, w - 64);
  });

  const mcPsuBoxMap = makeLabelTexture(maxAniso, 512, 360, (ctx, w, h) => {
    ctx.fillStyle = '#11161f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, w, 66);
    ctx.fillStyle = '#090d16';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('RM1000x · 1000W ATX 3.1', 24, 44, w - 48);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 42px monospace';
    ctx.fillText('80+ GOLD MODULAR', 24, 130, w - 48);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('NATIVE 12V-2x6 PCIe 5.1 CABLE', 24, 168, w - 48);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(34, 192, w - 68, 126);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(34, 192, w - 68, 126);
    // Decorative PSU fan grille emblem
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.5;
    for (const r of [20, 34, 48]) {
      ctx.beginPath(); ctx.arc(106, 255, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('ZERO RPM FAN', 180, 240, 270);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('$189.99', 180, 286, 200);
  });

  const mcDockSecurityStickerMap = makeLabelTexture(maxAniso, 512, 192, (ctx, w, h) => {
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#091529';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#091529';
    ctx.fillRect(20, 20, w - 40, 56);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('HIGH-VALUE ESD RECEIVING', 44, 58, w - 88);
    ctx.fillStyle = '#091529';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('DDR5 & GPU CAGE LOT #MC-042', 32, 118, w - 64);
    ctx.font = 'bold 20px monospace';
    ctx.fillText('DO NOT BREAK SEAL BEFORE SECURITY', 42, 158, w - 84);
  });

  const mcManifestSheetMap = makeLabelTexture(maxAniso, 300, 390, (ctx, w, h) => {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0d4ea6';
    ctx.fillRect(14, 16, w - 28, 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('MICROCENTER · DOCK 04', 28, 37, w - 56);
    ctx.font = 'bold 12px monospace';
    ctx.fillText('INBOUND SECURITY MANIFEST', 28, 53, w - 56);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('BOL: #MC-88412-DET', 18, 82);
    ctx.fillText('PALLET: 04 / 06', 176, 82);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(14, 92); ctx.lineTo(w - 14, 92); ctx.stroke();
    const lines = [
      '[X] 40x DDR5-8000 64GB',
      '[X]  8x RTX PRO 80 GPU',
      '[X] 12x RYZEN 9 9950X3D',
      '[X]  6x ROG X870E MOBO',
      '[X]  8x RM1000x ATX 3.1',
      '[X]  2x ESD LOCK TOTES',
    ];
    lines.forEach((ln, i) => {
      const y = 120 + i * 28;
      ctx.fillStyle = i % 2 === 0 ? '#e2e8f0' : '#f8fafc';
      ctx.fillRect(14, y - 16, w - 28, 22);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(ln, 20, y, w - 40);
    });
    // Diagonal red HIGH VALUE stamp
    ctx.save();
    ctx.translate(152, 298);
    ctx.rotate(-0.18);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3;
    ctx.strokeRect(-86, -18, 172, 34);
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('HIGH VALUE · HOLD', -76, 6);
    ctx.restore();
    // Bottom barcode stripes
    ctx.fillStyle = '#0f172a';
    for (let bx = 24; bx < w - 24; bx += 5) {
      const bw = ((bx * 7) % 3) + 1;
      ctx.fillRect(bx, h - 48, bw, 32);
    }
  });

  const mcPalletWaybillMap = makeLabelTexture(maxAniso, 320, 220, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(6, 6, w - 12, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px monospace';
    ctx.fillText('PRIORITY FREIGHT · DET #042', 18, 34, w - 36);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('FROM: HILLIARD OH HUB #01', 18, 72, w - 36);
    ctx.fillText('ZONE: BYO LOCKUP CAGE B', 18, 94, w - 36);
    ctx.fillText('WT: 184 KG  ·  ESD CLASS 1', 18, 116, w - 36);
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('↑↑ THIS SIDE UP · FRAGILE ↑↑', 34, 144, w - 68);
    ctx.fillStyle = '#0f172a';
    for (let bx = 20; bx < w - 20; bx += 5) {
      const bw = ((bx * 11) % 3) + 1;
      ctx.fillRect(bx, 158, bw, 44);
    }
  });

  const all: THREE.Texture[] = [
    brushed.albedo,
    brushed.roughness,
    brushed.normal,
    walnut.albedo,
    walnut.roughness,
    walnut.normal,
    steel.roughness,
    steel.normal,
    velvet.roughness,
    velvet.normal,
    tape.albedo,
    tape.roughness,
    tape.normal,
    scuffed.albedo,
    scuffed.roughness,
    fresnelNormal,
    knurlNormal,
    stippledPolymerNormal,
    corduraNormal,
    bud.albedo,
    bud.normal,
    contactShadowMap,
    strainJarLabel,
    strainGelatoLabel,
    strainRuntzLabel,
    deliPlacardMap,
    armorPatchMap,
    tacticalPlacardMap,
    ammo45Label,
    ammo9mmLabel,
    ammo12gaLabel,
    ammoPriceTagMap,
    breakerDirectoryMap,
    breakerCautionMap,
    biometricFaceMap,
    fingerprintReticleMap,
    shutterPlateMap,
    rxSignPickupMap,
    rxSignDropOffMap,
    rxSignConsultMap,
    rxLabelVialMap,
    rxLabelBottleMap,
    rxColdCartonMap,
    fridgeLcdMap,
    storefrontVinylMap,
    blisterFoilMap,
    scaleLcdMap,
    stashStampMap,
    mylarBlackGoldMap,
    mylarEmeraldMap,
    receivingLabelMap,
    highValueStickerMap,
    watchDialMap,
    narcoticsSafeLcdMap,
    otcValanceSignMap,
    otcCoughCartonMap,
    syrupBottleLabelMap,
    rxKioskScreenMap,
    rxMonitorScreenMap,
    rxBagPrintMap,
    gunStoreHeaderHandgunsMap,
    gunStoreHeaderRiflesMap,
    gunStoreHeaderSnipersMap,
    armorMannequinPlacardMap,
    alarmKeypadLcdArmedMap,
    alarmKeypadLcdDisarmedMap,
    alarmKeypadFasciaMap,
    cctvLensReticleMap,
    tabletScreenMap,
    laptopScreenMap,
    laptopKeyboardMap,
    dslrLcdScreenMap,
    pcMotherboardPcbMap,
    pawnElectronicsHeaderMap,
    pawnElectronicsPlacardMap,
    gameBoxActionMap,
    gameBoxSportsMap,
    gameBoxShooterMap,
    pawnToolsHeaderMap,
    pawnToolsPlacardMap,
    pawnMusicHeaderMap,
    pawnMusicPlacardMap,
    pawnBrownHeaderMap,
    pawnBrownPlacardMap,
    clockDialRomanMap,
    goldAwardPlaqueMap,
    luxuryPlacardMap,
    guitarAmpGrilleMap,
    djVinylLabelMap,
    mpcScreenMap,
    rxBpScreenMap,
    rxDriveThruSignMap,
    rxWillCallLabelMap,
    rxDispensaryBayHeaderMap,
    officeCctvScreenMap,
    officePosLedgerScreenMap,
    officeCopierTouchMap,
    officeFileLabelMap,
    cashBundleMap,
    cashEdgeMap,
    officeMeshSet.albedo,
    officeMeshSet.roughness,
    officeMeshSet.normal,
    officeLeatherSet.roughness,
    officeLeatherSet.normal,
    officeMagazineMap,
    officePaperReamMap,
    officeSafePlateMap,
    officeWhiteboardMap,
    officeCorkboardMap,
    officeBillCounterMap,
    officeTimeClockMap,
    officeWetFloorMap,
    officeFirstAidMap,
    officeFireHeaderMap,
    officeExtinguisherLabelMap,
    officeVendingBrandMap,
    officeCleanerLabelMap,
    officeShredBinMap,
    officeTrashBinMap,
    officeNetworkTagMap,
    officeTimecardHeaderMap,
    officeShippingBoxMap,
    rxControlledNoticeMap,
    rxFastMoverBinMap,
    fragileHandleStickerMap,
    lithiumWarningStickerMap,
    officeVoipScreenMap,
    bankAtmScreenMap,
    bankAtmHeaderMap,
    bankBrandSignMap,
    bankQueueScreenMap,
    bankTellerPosScreenMap,
    bankWaitSignMap,
    bankNightDropSignMap,
    bankDepositBoxPlateMap,
    chaseOak.albedo,
    chaseOak.roughness,
    chaseOak.normal,
    chaseQuartzMap,
    bankTellerNumberSignMap,
    bankVaultKeypadMap,
    bankAtmPinPadMap,
    bankBrandTextOnlyMap,
    bankWalkInVaultSignMap,
    bankAlarmPlacardMap,
    bankHornStrobeSignMap,
    bankAlarmHubPlateMap,
    wsCherry.albedo,
    wsCherry.roughness,
    wsCherry.normal,
    wsCreamMarbleMap,
    wsBrandCrestMap,
    wsTellerSignMap,
    wsTellerPosScreenMap,
    wsAtmHeaderMap,
    wsAtmScreenMap,
    wsCoinCounterScreenMap,
    wsCoinBagCanvasMap,
    wsDriveThruConsoleMap,
    wsMantrapSignMap,
    wsRateBoardMap,
    wsLoanScreenMap,
    wsCitManifestMap,
    mtSmokedWalnut.albedo,
    mtSmokedWalnut.roughness,
    mtSmokedWalnut.normal,
    mtBlackMarbleMap,
    mtIvoryMarbleMap,
    mtBrandPlaqueMap,
    mtTellerHeaderMap,
    mtTellerScreenMap,
    mtSecurityGateSignMap,
    mtQueueSignMap,
    mtAtmHeaderMap,
    mtAtmScreenMap,
    mtWealthBoardMap,
    mtConciergeScreenMap,
    mcRamPcbGoldMap,
    mcRamHeatsinkStickerMap,
    mcRamBox8000Map,
    mcRamBox6400Map,
    mcRamBox128Map,
    mcAisleRamHeaderMap,
    mcByoDeskBannerMap,
    mcVitrineHeaderMap,
    mcGondolaHeaderMap,
    mcPriceStripMap,
    mcPosScreenMap,
    mcMemtestScreenMap,
    mcGpuBoxMap,
    mcMoboBoxMap,
    mcSsdBoxMap,
    mcCartonStampMap,
    mcEasGateSignMap,
    mcGpuPlacardMap,
    mcByoPickupPlacardMap,
    mcCpuHeaderMap,
    mcCpuBoxMap,
    mcPartPickerScreenMap,
    mcMonitorHeaderMap,
    mcOledDemoScreenMap,
    mcPcShowcasePlacardMap,
    mcPsuBoxMap,
    mcDockSecurityStickerMap,
    mcCoreUltraBoxMap,
    mcBundlePromoMap,
    mcAioLcdScreenMap,
    mcEsportsMonitorMap,
    mcManifestSheetMap,
    mcPalletWaybillMap,
  ];

  return {
    brushedMetalAlbedo: brushed.albedo,
    brushedMetalRoughness: brushed.roughness,
    brushedMetalNormal: brushed.normal,
    walnutWoodAlbedo: walnut.albedo,
    walnutWoodRoughness: walnut.roughness,
    walnutWoodNormal: walnut.normal,
    paintedSteelRoughness: steel.roughness,
    paintedSteelNormal: steel.normal,
    velvetNormal: velvet.normal,
    velvetRoughness: velvet.roughness,
    tapeCrinkleAlbedo: tape.albedo,
    tapeCrinkleNormal: tape.normal,
    tapeCrinkleRoughness: tape.roughness,
    scuffedSteelAlbedo: scuffed.albedo,
    scuffedSteelRoughness: scuffed.roughness,
    fresnelNormal,
    knurlNormal,
    stippledPolymerNormal,
    corduraNormal,
    cannabisBudAlbedo: bud.albedo,
    cannabisBudNormal: bud.normal,
    contactShadowMap,
    strainJarLabel,
    strainGelatoLabel,
    strainRuntzLabel,
    deliPlacardMap,
    armorPatchMap,
    tacticalPlacardMap,
    ammo45Label,
    ammo9mmLabel,
    ammo12gaLabel,
    ammoPriceTagMap,
    breakerDirectoryMap,
    breakerCautionMap,
    biometricFaceMap,
    fingerprintReticleMap,
    shutterPlateMap,
    rxSignPickupMap,
    rxSignDropOffMap,
    rxSignConsultMap,
    rxLabelVialMap,
    rxLabelBottleMap,
    rxColdCartonMap,
    fridgeLcdMap,
    storefrontVinylMap,
    blisterFoilMap,
    scaleLcdMap,
    stashStampMap,
    mylarBlackGoldMap,
    mylarEmeraldMap,
    receivingLabelMap,
    highValueStickerMap,
    watchDialMap,
    narcoticsSafeLcdMap,
    otcValanceSignMap,
    otcCoughCartonMap,
    syrupBottleLabelMap,
    rxKioskScreenMap,
    rxMonitorScreenMap,
    rxBagPrintMap,
    gunStoreHeaderHandgunsMap,
    gunStoreHeaderRiflesMap,
    gunStoreHeaderSnipersMap,
    armorMannequinPlacardMap,
    alarmKeypadLcdArmedMap,
    alarmKeypadLcdDisarmedMap,
    alarmKeypadFasciaMap,
    cctvLensReticleMap,
    tabletScreenMap,
    laptopScreenMap,
    laptopKeyboardMap,
    dslrLcdScreenMap,
    pcMotherboardPcbMap,
    pawnElectronicsHeaderMap,
    pawnElectronicsPlacardMap,
    gameBoxActionMap,
    gameBoxSportsMap,
    gameBoxShooterMap,
    pawnToolsHeaderMap,
    pawnToolsPlacardMap,
    pawnMusicHeaderMap,
    pawnMusicPlacardMap,
    pawnBrownHeaderMap,
    pawnBrownPlacardMap,
    clockDialRomanMap,
    goldAwardPlaqueMap,
    luxuryPlacardMap,
    guitarAmpGrilleMap,
    djVinylLabelMap,
    mpcScreenMap,
    rxBpScreenMap,
    rxDriveThruSignMap,
    rxWillCallLabelMap,
    rxDispensaryBayHeaderMap,
    officeCctvScreenMap,
    officePosLedgerScreenMap,
    officeCopierTouchMap,
    officeFileLabelMap,
    cashBundleMap,
    cashEdgeMap,
    officeMeshAlbedo: officeMeshSet.albedo,
    officeMeshRoughness: officeMeshSet.roughness,
    officeMeshNormal: officeMeshSet.normal,
    officeLeatherRoughness: officeLeatherSet.roughness,
    officeLeatherNormal: officeLeatherSet.normal,
    officeMagazineMap,
    officePaperReamMap,
    officeSafePlateMap,
    officeWhiteboardMap,
    officeCorkboardMap,
    officeBillCounterMap,
    officeTimeClockMap,
    officeWetFloorMap,
    officeFirstAidMap,
    officeFireHeaderMap,
    officeExtinguisherLabelMap,
    officeVendingBrandMap,
    officeCleanerLabelMap,
    officeShredBinMap,
    officeTrashBinMap,
    officeNetworkTagMap,
    officeTimecardHeaderMap,
    officeShippingBoxMap,
    rxControlledNoticeMap,
    rxFastMoverBinMap,
    fragileHandleStickerMap,
    lithiumWarningStickerMap,
    officeVoipScreenMap,
    bankAtmScreenMap,
    bankAtmHeaderMap,
    bankBrandSignMap,
    bankQueueScreenMap,
    bankTellerPosScreenMap,
    bankWaitSignMap,
    bankNightDropSignMap,
    bankDepositBoxPlateMap,
    chaseOakAlbedo: chaseOak.albedo,
    chaseOakRoughness: chaseOak.roughness,
    chaseOakNormal: chaseOak.normal,
    chaseQuartzMap,
    bankTellerNumberSignMap,
    bankVaultKeypadMap,
    bankAtmPinPadMap,
    bankBrandTextOnlyMap,
    bankWalkInVaultSignMap,
    bankAlarmPlacardMap,
    bankHornStrobeSignMap,
    bankAlarmHubPlateMap,
    wsCherryAlbedo: wsCherry.albedo,
    wsCherryRoughness: wsCherry.roughness,
    wsCherryNormal: wsCherry.normal,
    wsCreamMarbleMap,
    wsBrandCrestMap,
    wsTellerSignMap,
    wsTellerPosScreenMap,
    wsAtmHeaderMap,
    wsAtmScreenMap,
    wsCoinCounterScreenMap,
    wsCoinBagCanvasMap,
    wsDriveThruConsoleMap,
    wsMantrapSignMap,
    wsRateBoardMap,
    wsLoanScreenMap,
    wsCitManifestMap,
    mtSmokedWalnutAlbedo: mtSmokedWalnut.albedo,
    mtSmokedWalnutRoughness: mtSmokedWalnut.roughness,
    mtSmokedWalnutNormal: mtSmokedWalnut.normal,
    mtBlackMarbleMap,
    mtIvoryMarbleMap,
    mtBrandPlaqueMap,
    mtTellerHeaderMap,
    mtTellerScreenMap,
    mtSecurityGateSignMap,
    mtQueueSignMap,
    mtAtmHeaderMap,
    mtAtmScreenMap,
    mtWealthBoardMap,
    mtConciergeScreenMap,
    mcRamPcbGoldMap,
    mcRamHeatsinkStickerMap,
    mcRamBox8000Map,
    mcRamBox6400Map,
    mcRamBox128Map,
    mcAisleRamHeaderMap,
    mcByoDeskBannerMap,
    mcVitrineHeaderMap,
    mcGondolaHeaderMap,
    mcPriceStripMap,
    mcPosScreenMap,
    mcMemtestScreenMap,
    mcGpuBoxMap,
    mcMoboBoxMap,
    mcSsdBoxMap,
    mcCartonStampMap,
    mcEasGateSignMap,
    mcGpuPlacardMap,
    mcByoPickupPlacardMap,
    mcCpuHeaderMap,
    mcCpuBoxMap,
    mcPartPickerScreenMap,
    mcMonitorHeaderMap,
    mcOledDemoScreenMap,
    mcPcShowcasePlacardMap,
    mcPsuBoxMap,
    mcDockSecurityStickerMap,
    mcCoreUltraBoxMap,
    mcBundlePromoMap,
    mcAioLcdScreenMap,
    mcEsportsMonitorMap,
    mcManifestSheetMap,
    mcPalletWaybillMap,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
