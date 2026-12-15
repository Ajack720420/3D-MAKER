import * as THREE from 'three';
import { DetroitTextureSet } from './pbrTextures';

export interface DetroitMaterials {
  brushedAluminum: THREE.MeshStandardMaterial;
  darkAnodizedMetal: THREE.MeshStandardMaterial;
  industrialSteelGray: THREE.MeshStandardMaterial;
  clinicalWhiteEnamel: THREE.MeshStandardMaterial;
  clinicalLightBlueTrim: THREE.MeshStandardMaterial;
  gunRackCharcoalSteel: THREE.MeshStandardMaterial;
  gunNitrideBlack: THREE.MeshStandardMaterial;
  parkerizedSteel: THREE.MeshStandardMaterial;
  knurledSteelDark: THREE.MeshStandardMaterial;
  stippledGripPolymer: THREE.MeshStandardMaterial;
  fdePolymer: THREE.MeshStandardMaterial;
  bronzeMatchBarrel: THREE.MeshStandardMaterial;
  opticRubyLens: THREE.MeshPhysicalMaterial;
  scuffedStainless: THREE.MeshStandardMaterial;
  walnutWood: THREE.MeshStandardMaterial;
  laminateCounterTop: THREE.MeshStandardMaterial;
  temperedGlass: THREE.MeshPhysicalMaterial;
  smashedGlassEdge: THREE.MeshPhysicalMaterial;
  amberVialGlass: THREE.MeshPhysicalMaterial;
  stretchWrapFilm: THREE.MeshPhysicalMaterial;
  rubberGasket: THREE.MeshStandardMaterial;
  polymerBlack: THREE.MeshStandardMaterial;
  velvetCharcoal: THREE.MeshStandardMaterial;
  velvetEmerald: THREE.MeshStandardMaterial;
  brassLock: THREE.MeshStandardMaterial;
  goldJewelry: THREE.MeshPhysicalMaterial;
  chromeHardware: THREE.MeshStandardMaterial;
  knurledChrome: THREE.MeshStandardMaterial;
  copperBusbar: THREE.MeshStandardMaterial;
  brassCartridge: THREE.MeshStandardMaterial;
  shotgunShellRed: THREE.MeshStandardMaterial;
  wireBlack: THREE.MeshStandardMaterial;
  wireRed: THREE.MeshStandardMaterial;
  wireWhite: THREE.MeshStandardMaterial;
  wireGreen: THREE.MeshStandardMaterial;
  fresnelLensMat: THREE.MeshPhysicalMaterial;
  diamondGem: THREE.MeshPhysicalMaterial;
  whiteHdpe: THREE.MeshStandardMaterial;
  blisterPvc: THREE.MeshPhysicalMaterial;
  blisterFoil: THREE.MeshStandardMaterial;
  tapeTan: THREE.MeshStandardMaterial;
  plasticWrapWhite: THREE.MeshPhysicalMaterial;
  yellowPolyStrap: THREE.MeshStandardMaterial;
  palletWood: THREE.MeshStandardMaterial;
  cardboardCarton: THREE.MeshStandardMaterial;
  cannabisBud: THREE.MeshStandardMaterial;
  cannabisBudFrost: THREE.MeshStandardMaterial;
  cannabisBudExotic: THREE.MeshStandardMaterial;
  cannabisPistil: THREE.MeshStandardMaterial;
  tacticalCordura: THREE.MeshStandardMaterial;
  tacticalWebbing: THREE.MeshStandardMaterial;
  oliveDrabSteel: THREE.MeshStandardMaterial;
  pillCapsuleA: THREE.MeshStandardMaterial;
  pillCapsuleB: THREE.MeshStandardMaterial;
  ledRedActive: THREE.MeshStandardMaterial;
  ledBlueActive: THREE.MeshStandardMaterial;
  ledAmberActive: THREE.MeshStandardMaterial;
  ledGreenActive: THREE.MeshStandardMaterial;
  ledDimIdle: THREE.MeshStandardMaterial;
  pushButtonRed: THREE.MeshStandardMaterial;
  pushButtonGreen: THREE.MeshStandardMaterial;
  pushButtonBlue: THREE.MeshStandardMaterial;
  pushButtonAmber: THREE.MeshStandardMaterial;
  fingerprintPrismMat: THREE.MeshPhysicalMaterial;
  // Decal/Label materials
  strainJarLabelMat: THREE.MeshStandardMaterial;
  strainGelatoLabelMat: THREE.MeshStandardMaterial;
  strainRuntzLabelMat: THREE.MeshStandardMaterial;
  deliPlacardMat: THREE.MeshStandardMaterial;
  armorPatchMat: THREE.MeshStandardMaterial;
  tacticalPlacardMat: THREE.MeshStandardMaterial;
  ammo45Mat: THREE.MeshStandardMaterial;
  ammo9mmMat: THREE.MeshStandardMaterial;
  ammo12gaMat: THREE.MeshStandardMaterial;
  ammoPriceTagMat: THREE.MeshStandardMaterial;
  breakerDirectoryMat: THREE.MeshStandardMaterial;
  breakerCautionMat: THREE.MeshStandardMaterial;
  biometricFaceMat: THREE.MeshStandardMaterial;
  shutterPlateMat: THREE.MeshStandardMaterial;
  rxSignPickupMat: THREE.MeshStandardMaterial;
  rxSignDropOffMat: THREE.MeshStandardMaterial;
  rxSignConsultMat: THREE.MeshStandardMaterial;
  rxLabelVialMat: THREE.MeshStandardMaterial;
  rxLabelBottleMat: THREE.MeshStandardMaterial;
  rxColdCartonMat: THREE.MeshStandardMaterial;
  fridgeLcdMat: THREE.MeshStandardMaterial;
  storefrontVinylMat: THREE.MeshStandardMaterial;
  scaleLcdMat: THREE.MeshStandardMaterial;
  stashStampMat: THREE.MeshStandardMaterial;
  mylarBlackGoldMat: THREE.MeshStandardMaterial;
  mylarEmeraldMat: THREE.MeshStandardMaterial;
  receivingLabelMat: THREE.MeshStandardMaterial;
  highValueStickerMat: THREE.MeshStandardMaterial;
  watchDialMat: THREE.MeshStandardMaterial;
  syrupBottleAmberGlass: THREE.MeshPhysicalMaterial;
  syrupLiquidPurple: THREE.MeshPhysicalMaterial;
  toteBluePolymer: THREE.MeshStandardMaterial;
  waitingBenchVinyl: THREE.MeshStandardMaterial;
  countingTrayBlue: THREE.MeshPhysicalMaterial;
  narcoticsSafeLcdMat: THREE.MeshStandardMaterial;
  otcValanceSignMat: THREE.MeshStandardMaterial;
  otcCoughCartonMat: THREE.MeshStandardMaterial;
  syrupBottleLabelMat: THREE.MeshStandardMaterial;
  rxKioskScreenMat: THREE.MeshStandardMaterial;
  rxMonitorScreenMat: THREE.MeshStandardMaterial;
  rxPaperBagMat: THREE.MeshStandardMaterial;
  gunStoreHeaderHandgunsMat: THREE.MeshStandardMaterial;
  gunStoreHeaderRiflesMat: THREE.MeshStandardMaterial;
  gunStoreHeaderSnipersMat: THREE.MeshStandardMaterial;
  armorMannequinPlacardMat: THREE.MeshStandardMaterial;
  mannequinMatteCharcoal: THREE.MeshStandardMaterial;
  odGreenPolymer: THREE.MeshStandardMaterial;
  opticEmeraldLens: THREE.MeshPhysicalMaterial;
  alarmKeypadLcdArmedMat: THREE.MeshStandardMaterial;
  alarmKeypadLcdDisarmedMat: THREE.MeshStandardMaterial;
  alarmKeypadFasciaMat: THREE.MeshStandardMaterial;
  cctvLensGlassMat: THREE.MeshPhysicalMaterial;
  consoleWhiteShell: THREE.MeshStandardMaterial;
  consolePianoBlack: THREE.MeshPhysicalMaterial;
  silverAnodizedAluminum: THREE.MeshStandardMaterial;
  dslrLeatherette: THREE.MeshStandardMaterial;
  rgbCyanGlow: THREE.MeshStandardMaterial;
  rgbMagentaGlow: THREE.MeshStandardMaterial;
  tabletScreenMat: THREE.MeshStandardMaterial;
  laptopScreenMat: THREE.MeshStandardMaterial;
  laptopKeyboardMat: THREE.MeshStandardMaterial;
  dslrLcdScreenMat: THREE.MeshStandardMaterial;
  pcMotherboardPcbMat: THREE.MeshStandardMaterial;
  pawnElectronicsHeaderMat: THREE.MeshStandardMaterial;
  pawnElectronicsPlacardMat: THREE.MeshStandardMaterial;
  gameBoxActionMat: THREE.MeshStandardMaterial;
  gameBoxSportsMat: THREE.MeshStandardMaterial;
  gameBoxShooterMat: THREE.MeshStandardMaterial;
  toolSafetyYellow: THREE.MeshStandardMaterial;
  toolCrimsonRed: THREE.MeshStandardMaterial;
  guitarSunburstRed: THREE.MeshPhysicalMaterial;
  rosewoodFretboard: THREE.MeshStandardMaterial;
  pawnToolsHeaderMat: THREE.MeshStandardMaterial;
  pawnToolsPlacardMat: THREE.MeshStandardMaterial;
  pawnMusicHeaderMat: THREE.MeshStandardMaterial;
  pawnMusicPlacardMat: THREE.MeshStandardMaterial;
  pawnBrownHeaderMat: THREE.MeshStandardMaterial;
  pawnBrownPlacardMat: THREE.MeshStandardMaterial;
  clockDialRomanMat: THREE.MeshStandardMaterial;
  goldAwardPlaqueMat: THREE.MeshStandardMaterial;
  luxuryPlacardMat: THREE.MeshStandardMaterial;
  guitarAmpGrilleMat: THREE.MeshStandardMaterial;
  djVinylLabelMat: THREE.MeshStandardMaterial;
  mpcScreenMat: THREE.MeshStandardMaterial;
  rxBpScreenMat: THREE.MeshStandardMaterial;
  rxDriveThruSignMat: THREE.MeshStandardMaterial;
  rxWillCallLabelMat: THREE.MeshStandardMaterial;
  rxDispensaryBayHeaderMat: THREE.MeshStandardMaterial;
  officeSlateSteel: THREE.MeshStandardMaterial;
  officeMeshCharcoal: THREE.MeshStandardMaterial;
  officeLeatherCharcoal: THREE.MeshStandardMaterial;
  officeFolderManila: THREE.MeshStandardMaterial;
  officeFolderTeal: THREE.MeshStandardMaterial;
  officePaperWhite: THREE.MeshStandardMaterial;
  officeCctvScreenMat: THREE.MeshStandardMaterial;
  officePosLedgerScreenMat: THREE.MeshStandardMaterial;
  officeCopierTouchMat: THREE.MeshStandardMaterial;
  officeFileLabelMat: THREE.MeshStandardMaterial;
  cashBundleMat: THREE.MeshStandardMaterial;
  cashEdgeMat: THREE.MeshStandardMaterial;
  officeMagazineMat: THREE.MeshStandardMaterial;
  officePaperReamMat: THREE.MeshStandardMaterial;
  officeSafePlateMat: THREE.MeshStandardMaterial;
  beverageColaRed: THREE.MeshStandardMaterial;
  beverageEnergyCyan: THREE.MeshStandardMaterial;
  coffeeLiquidDark: THREE.MeshStandardMaterial;
  officeWhiteboardMat: THREE.MeshStandardMaterial;
  officeCorkboardMat: THREE.MeshStandardMaterial;
  officeBillCounterMat: THREE.MeshStandardMaterial;
  officeTimeClockMat: THREE.MeshStandardMaterial;
  officeWetFloorMat: THREE.MeshStandardMaterial;
  officeFirstAidMat: THREE.MeshStandardMaterial;
  officeFireHeaderMat: THREE.MeshStandardMaterial;
  officeExtinguisherLabelMat: THREE.MeshStandardMaterial;
  officeVendingBrandMat: THREE.MeshStandardMaterial;
  officeCleanerLabelMat: THREE.MeshStandardMaterial;
  officeShredBinMat: THREE.MeshStandardMaterial;
  officeTrashBinMat: THREE.MeshStandardMaterial;
  officeNetworkTagMat: THREE.MeshStandardMaterial;
  officeTimecardHeaderMat: THREE.MeshStandardMaterial;
  officeShippingBoxMat: THREE.MeshStandardMaterial;
  rxControlledNoticeMat: THREE.MeshStandardMaterial;
  rxFastMoverBinMat: THREE.MeshStandardMaterial;
  fragileHandleStickerMat: THREE.MeshStandardMaterial;
  lithiumWarningStickerMat: THREE.MeshStandardMaterial;
  officeVoipScreenMat: THREE.MeshStandardMaterial;
  waterJugAqua: THREE.MeshPhysicalMaterial;
  depositBagNavy: THREE.MeshStandardMaterial;
  lockerTealBlue: THREE.MeshStandardMaterial;
  vendingChipBlue: THREE.MeshStandardMaterial;
  fireExtinguisherRed: THREE.MeshStandardMaterial;
  chaseCobaltBlue: THREE.MeshStandardMaterial;
  chaseCobaltGlow: THREE.MeshStandardMaterial;
  chaseLightOak: THREE.MeshStandardMaterial;
  chaseWhiteQuartz: THREE.MeshStandardMaterial;
  goldBullionBar: THREE.MeshPhysicalMaterial;
  bankAtmScreenMat: THREE.MeshStandardMaterial;
  bankAtmHeaderMat: THREE.MeshStandardMaterial;
  bankBrandSignMat: THREE.MeshStandardMaterial;
  bankQueueScreenMat: THREE.MeshStandardMaterial;
  bankTellerPosScreenMat: THREE.MeshStandardMaterial;
  bankWaitSignMat: THREE.MeshStandardMaterial;
  bankNightDropSignMat: THREE.MeshStandardMaterial;
  bankDepositBoxPlateMat: THREE.MeshStandardMaterial;
  bankTellerNumberSignMat: THREE.MeshStandardMaterial;
  bankVaultKeypadMat: THREE.MeshStandardMaterial;
  bankAtmPinPadMat: THREE.MeshStandardMaterial;
  bankBrandTextOnlyMat: THREE.MeshStandardMaterial;
  bankWalkInVaultSignMat: THREE.MeshStandardMaterial;
  strobeLensRedMat: THREE.MeshPhysicalMaterial;
  strobeLensBlueMat: THREE.MeshPhysicalMaterial;
  xenonFlashMat: THREE.MeshStandardMaterial;
  bankAlarmPlacardMat: THREE.MeshStandardMaterial;
  bankHornStrobeSignMat: THREE.MeshStandardMaterial;
  bankAlarmHubPlateMat: THREE.MeshStandardMaterial;
  wsCrimsonEnamel: THREE.MeshStandardMaterial;
  wsCrimsonGlow: THREE.MeshStandardMaterial;
  wsGoldBrass: THREE.MeshStandardMaterial;
  wsAntiqueBronze: THREE.MeshStandardMaterial;
  wsCherryWood: THREE.MeshStandardMaterial;
  wsCreamMarble: THREE.MeshStandardMaterial;
  wsBurgundyLeather: THREE.MeshStandardMaterial;
  wsBankerGreenShade: THREE.MeshPhysicalMaterial;
  wsCoinBagCanvas: THREE.MeshStandardMaterial;
  wsBrandCrestMat: THREE.MeshStandardMaterial;
  wsTellerSignMat: THREE.MeshStandardMaterial;
  wsTellerPosScreenMat: THREE.MeshStandardMaterial;
  wsAtmHeaderMat: THREE.MeshStandardMaterial;
  wsAtmScreenMat: THREE.MeshStandardMaterial;
  wsCoinCounterScreenMat: THREE.MeshStandardMaterial;
  wsDriveThruConsoleMat: THREE.MeshStandardMaterial;
  wsMantrapSignMat: THREE.MeshStandardMaterial;
  wsRateBoardMat: THREE.MeshStandardMaterial;
  wsLoanScreenMat: THREE.MeshStandardMaterial;
  wsCitManifestMat: THREE.MeshStandardMaterial;
  mtEmeraldEnamel: THREE.MeshStandardMaterial;
  mtChampagneGlow: THREE.MeshStandardMaterial;
  mtChampagneGold: THREE.MeshStandardMaterial;
  mtGunmetalIron: THREE.MeshStandardMaterial;
  mtSmokedWalnut: THREE.MeshStandardMaterial;
  mtBlackMarble: THREE.MeshStandardMaterial;
  mtIvoryMarble: THREE.MeshStandardMaterial;
  mtEmeraldVelvet: THREE.MeshStandardMaterial;
  mtEmeraldLeather: THREE.MeshStandardMaterial;
  mtFrostedGlass: THREE.MeshPhysicalMaterial;
  mtBrandPlaqueMat: THREE.MeshStandardMaterial;
  mtTellerHeaderMat: THREE.MeshStandardMaterial;
  mtTellerScreenMat: THREE.MeshStandardMaterial;
  mtSecurityGateSignMat: THREE.MeshStandardMaterial;
  mtQueueSignMat: THREE.MeshStandardMaterial;
  mtAtmHeaderMat: THREE.MeshStandardMaterial;
  mtAtmScreenMat: THREE.MeshStandardMaterial;
  mtWealthBoardMat: THREE.MeshStandardMaterial;
  mtConciergeScreenMat: THREE.MeshStandardMaterial;

  // Kit 13 — Microcenter PC Hardware & DDR5 RAM Heist
  mcCobaltEnamel: THREE.MeshStandardMaterial;
  mcNavySteel: THREE.MeshStandardMaterial;
  mcEmberOrange: THREE.MeshStandardMaterial;
  mcCoolLaminate: THREE.MeshStandardMaterial;
  mcEsdFoam: THREE.MeshStandardMaterial;
  mcCobaltGlow: THREE.MeshStandardMaterial;
  mcRgbAmberGlow: THREE.MeshStandardMaterial;
  mcRamPcbGoldMat: THREE.MeshStandardMaterial;
  mcRamHeatsinkStickerMat: THREE.MeshStandardMaterial;
  mcRamBox8000Mat: THREE.MeshStandardMaterial;
  mcRamBox6400Mat: THREE.MeshStandardMaterial;
  mcRamBox128Mat: THREE.MeshStandardMaterial;
  mcAisleRamHeaderMat: THREE.MeshStandardMaterial;
  mcByoDeskBannerMat: THREE.MeshStandardMaterial;
  mcVitrineHeaderMat: THREE.MeshStandardMaterial;
  mcGondolaHeaderMat: THREE.MeshStandardMaterial;
  mcPriceStripMat: THREE.MeshStandardMaterial;
  mcPosScreenMat: THREE.MeshStandardMaterial;
  mcMemtestScreenMat: THREE.MeshStandardMaterial;
  mcGpuBoxMat: THREE.MeshStandardMaterial;
  mcMoboBoxMat: THREE.MeshStandardMaterial;
  mcSsdBoxMat: THREE.MeshStandardMaterial;
  mcCartonStampMat: THREE.MeshStandardMaterial;
  mcEasGateSignMat: THREE.MeshStandardMaterial;
  mcGpuPlacardMat: THREE.MeshStandardMaterial;
  mcByoPickupPlacardMat: THREE.MeshStandardMaterial;
  mcCpuHeaderMat: THREE.MeshStandardMaterial;
  mcCpuBoxMat: THREE.MeshStandardMaterial;
  mcPartPickerScreenMat: THREE.MeshStandardMaterial;
  mcMonitorHeaderMat: THREE.MeshStandardMaterial;
  mcOledDemoScreenMat: THREE.MeshStandardMaterial;
  mcPcShowcasePlacardMat: THREE.MeshStandardMaterial;
  mcPsuBoxMat: THREE.MeshStandardMaterial;
  mcDockSecurityStickerMat: THREE.MeshStandardMaterial;
  mcCoreUltraBoxMat: THREE.MeshStandardMaterial;
  mcBundlePromoMat: THREE.MeshStandardMaterial;
  mcAioLcdScreenMat: THREE.MeshStandardMaterial;
  mcEsportsMonitorMat: THREE.MeshStandardMaterial;
  mcManifestSheetMat: THREE.MeshStandardMaterial;
  mcPalletWaybillMat: THREE.MeshStandardMaterial;

  setWireframe: (enabled: boolean) => void;
  dispose: () => void;
}

export function createDetroitMaterials(
  tex: DetroitTextureSet,
  isSoftwareGl: boolean,
): DetroitMaterials {
  const brushedAluminum = new THREE.MeshStandardMaterial({
    name: 'Brushed_Aluminum_Frame',
    color: 0xffffff,
    map: tex.brushedMetalAlbedo,
    roughnessMap: tex.brushedMetalRoughness,
    normalMap: tex.brushedMetalNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    metalness: 0.86,
    roughness: 0.42,
    envMapIntensity: 1.25,
  });

  const darkAnodizedMetal = new THREE.MeshStandardMaterial({
    name: 'Dark_Anodized_Aluminum',
    color: 0x454e5c,
    map: tex.brushedMetalAlbedo,
    roughnessMap: tex.brushedMetalRoughness,
    normalMap: tex.brushedMetalNormal,
    normalScale: new THREE.Vector2(0.3, 0.3),
    metalness: 0.84,
    roughness: 0.42,
    envMapIntensity: 1.35,
  });

  const industrialSteelGray = new THREE.MeshStandardMaterial({
    name: 'Industrial_Steel_Gray',
    color: 0x5c6470,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.26, 0.26),
    metalness: 0.45,
    roughness: 0.56,
  });

  const clinicalWhiteEnamel = new THREE.MeshStandardMaterial({
    name: 'Clinical_White_Enamel',
    color: 0xdfe5ec,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    metalness: 0.14,
    roughness: 0.42,
  });

  const clinicalLightBlueTrim = new THREE.MeshStandardMaterial({
    name: 'Clinical_Rx_Blue',
    color: 0x0f4c81,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.16, 0.16),
    metalness: 0.12,
    roughness: 0.38,
  });

  const gunRackCharcoalSteel = new THREE.MeshStandardMaterial({
    name: 'GunRack_Charcoal_Steel',
    color: 0x242830,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    metalness: 0.62,
    roughness: 0.52,
  });

  const gunNitrideBlack = new THREE.MeshStandardMaterial({
    name: 'Firearm_Nitride_DLC',
    color: 0x1b2028,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.brushedMetalNormal,
    normalScale: new THREE.Vector2(0.22, 0.22),
    metalness: 0.78,
    roughness: 0.34,
    envMapIntensity: 1.45,
  });

  const parkerizedSteel = new THREE.MeshStandardMaterial({
    name: 'Firearm_Parkerized_Steel',
    color: 0x2e343e,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.36, 0.36),
    metalness: 0.68,
    roughness: 0.5,
    envMapIntensity: 1.25,
  });

  const stippledGripPolymer = new THREE.MeshStandardMaterial({
    name: 'Firearm_Stippled_Polymer',
    color: 0x181b21,
    normalMap: tex.stippledPolymerNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    metalness: 0.04,
    roughness: 0.78,
  });

  const knurledSteelDark = new THREE.MeshStandardMaterial({
    name: 'Firearm_Knurled_Steel_Dark',
    color: 0x262c35,
    normalMap: tex.knurlNormal,
    normalScale: new THREE.Vector2(0.82, 0.82),
    metalness: 0.82,
    roughness: 0.36,
    envMapIntensity: 1.35,
  });

  const fdePolymer = new THREE.MeshStandardMaterial({
    name: 'Firearm_FDE_Polymer',
    color: 0x8a7256,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    metalness: 0.04,
    roughness: 0.62,
  });

  const bronzeMatchBarrel = new THREE.MeshStandardMaterial({
    name: 'Firearm_Bronze_TiN_Barrel',
    color: 0xb28748,
    roughnessMap: tex.brushedMetalRoughness,
    normalMap: tex.brushedMetalNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    metalness: 0.9,
    roughness: 0.22,
    envMapIntensity: 1.45,
  });

  const opticRubyLens = new THREE.MeshPhysicalMaterial({
    name: 'Optic_Coated_Ruby_Lens',
    color: 0x7f1d1d,
    emissive: 0x2a080c,
    emissiveIntensity: 0.08,
    metalness: 0.28,
    roughness: 0.03,
    clearcoat: isSoftwareGl ? 0.0 : 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    envMapIntensity: 2.2,
  });

  const scuffedStainless = new THREE.MeshStandardMaterial({
    name: 'Scuffed_Stainless_Steel',
    color: 0xffffff,
    map: tex.scuffedSteelAlbedo,
    roughnessMap: tex.scuffedSteelRoughness,
    normalMap: tex.brushedMetalNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    metalness: 0.88,
    roughness: 0.38,
    envMapIntensity: 1.3,
  });

  const walnutWood = new THREE.MeshStandardMaterial({
    name: 'Worn_Walnut_Wood',
    color: 0xffffff,
    map: tex.walnutWoodAlbedo,
    roughnessMap: tex.walnutWoodRoughness,
    normalMap: tex.walnutWoodNormal,
    normalScale: new THREE.Vector2(0.36, 0.36),
    metalness: 0.04,
    roughness: 0.72,
  });

  const laminateCounterTop = new THREE.MeshStandardMaterial({
    name: 'Commercial_Laminate_Top',
    color: 0xd0d6de,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.15, 0.15),
    metalness: 0.05,
    roughness: 0.42,
  });

  const temperedGlass = new THREE.MeshPhysicalMaterial({
    name: 'Tempered_Display_Glass',
    color: 0xdbf0f7,
    metalness: 0.04,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 0.22,
    transmission: isSoftwareGl ? 0 : 0.76,
    ior: 1.52,
    thickness: 0.02,
    depthWrite: false,
    envMapIntensity: 1.65,
    side: THREE.DoubleSide,
  });

  const smashedGlassEdge = new THREE.MeshPhysicalMaterial({
    name: 'Shattered_Glass_Shard',
    color: 0xc8eaf4,
    metalness: 0.08,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    envMapIntensity: 2.0,
    side: THREE.DoubleSide,
  });

  const amberVialGlass = new THREE.MeshPhysicalMaterial({
    name: 'Amber_Rx_Plastic_Glass',
    color: 0xb44c0a,
    metalness: 0.02,
    roughness: 0.14,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    envMapIntensity: 1.35,
  });

  const stretchWrapFilm = new THREE.MeshPhysicalMaterial({
    name: 'Pallet_Stretch_Wrap',
    color: 0xe6f2f8,
    metalness: 0.02,
    roughness: 0.16,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const rubberGasket = new THREE.MeshStandardMaterial({
    name: 'Rubber_Gasket_Trim',
    color: 0x16181d,
    metalness: 0.02,
    roughness: 0.86,
  });

  const polymerBlack = new THREE.MeshStandardMaterial({
    name: 'Molded_Polymer_Black',
    color: 0x1f2329,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    metalness: 0.08,
    roughness: 0.58,
  });

  const velvetCharcoal = new THREE.MeshStandardMaterial({
    name: 'Display_Velvet_Charcoal',
    color: 0x1d2028,
    roughnessMap: tex.velvetRoughness,
    normalMap: tex.velvetNormal,
    normalScale: new THREE.Vector2(0.42, 0.42),
    metalness: 0.0,
    roughness: 0.94,
  });

  const velvetEmerald = new THREE.MeshStandardMaterial({
    name: 'Display_Velvet_Emerald',
    color: 0x143b2c,
    roughnessMap: tex.velvetRoughness,
    normalMap: tex.velvetNormal,
    normalScale: new THREE.Vector2(0.42, 0.42),
    metalness: 0.0,
    roughness: 0.92,
  });

  const brassLock = new THREE.MeshStandardMaterial({
    name: 'Worn_Brass_Lock',
    color: 0xc99c3c,
    roughnessMap: tex.brushedMetalRoughness,
    metalness: 0.9,
    roughness: 0.28,
    envMapIntensity: 1.35,
  });

  const goldJewelry = new THREE.MeshPhysicalMaterial({
    name: 'Gold_14K_Jewelry',
    color: 0xe8bc48,
    metalness: 0.96,
    roughness: 0.14,
    clearcoat: 0.5,
    envMapIntensity: 1.7,
  });

  const chromeHardware = new THREE.MeshStandardMaterial({
    name: 'Chrome_Hardware',
    color: 0xdce2ea,
    metalness: 0.95,
    roughness: 0.14,
    envMapIntensity: 1.5,
  });

  const knurledChrome = new THREE.MeshStandardMaterial({
    name: 'Knurled_Chrome_Hardware',
    color: 0xd0d7e2,
    normalMap: tex.knurlNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    metalness: 0.92,
    roughness: 0.28,
    envMapIntensity: 1.4,
  });

  const copperBusbar = new THREE.MeshStandardMaterial({
    name: 'Copper_Busbar',
    color: 0xc87442,
    metalness: 0.92,
    roughness: 0.26,
    envMapIntensity: 1.35,
  });

  const brassCartridge = new THREE.MeshStandardMaterial({
    name: 'Brass_Cartridge_Casing',
    color: 0xd6ae4a,
    metalness: 0.92,
    roughness: 0.22,
    envMapIntensity: 1.45,
  });

  const shotgunShellRed = new THREE.MeshStandardMaterial({
    name: 'Shotshell_Hull_Red',
    color: 0xb91c1c,
    normalMap: tex.knurlNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    metalness: 0.04,
    roughness: 0.42,
  });

  const wireBlack = new THREE.MeshStandardMaterial({ name: 'THHN_Wire_Black', color: 0x16191f, roughness: 0.52, metalness: 0.05 });
  const wireRed = new THREE.MeshStandardMaterial({ name: 'THHN_Wire_Red', color: 0xb91c1c, roughness: 0.48, metalness: 0.05 });
  const wireWhite = new THREE.MeshStandardMaterial({ name: 'THHN_Wire_White', color: 0xe2e8f0, roughness: 0.5, metalness: 0.04 });
  const wireGreen = new THREE.MeshStandardMaterial({ name: 'THHN_Wire_Green', color: 0x15803d, roughness: 0.5, metalness: 0.04 });

  const fresnelLensMat = new THREE.MeshPhysicalMaterial({
    name: 'PIR_Fresnel_Polyethylene',
    color: 0xf1f5f9,
    normalMap: tex.fresnelNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    metalness: 0.0,
    roughness: 0.28,
    clearcoat: 0.6,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });

  const diamondGem = new THREE.MeshPhysicalMaterial({
    name: 'Faceted_Diamond_Gem',
    color: 0xf8fcff,
    metalness: 0.16,
    roughness: 0.01,
    clearcoat: 1.0,
    clearcoatRoughness: 0.01,
    ior: 2.4,
    flatShading: true,
    envMapIntensity: 2.4,
  });

  const whiteHdpe = new THREE.MeshStandardMaterial({
    name: 'White_HDPE_Bottle',
    color: 0xf3f5f8,
    roughnessMap: tex.paintedSteelRoughness,
    metalness: 0.02,
    roughness: 0.38,
  });

  const blisterPvc = new THREE.MeshPhysicalMaterial({
    name: 'Blister_Clear_PVC',
    color: 0xedf6fb,
    metalness: 0.02,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });

  const blisterFoil = new THREE.MeshStandardMaterial({
    name: 'Blister_Foil_Backing',
    color: 0xffffff,
    map: tex.blisterFoilMap,
    metalness: 0.85,
    roughness: 0.28,
  });

  const tapeTan = new THREE.MeshStandardMaterial({
    name: 'Packing_Tape_Tan',
    color: 0xffffff,
    map: tex.tapeCrinkleAlbedo,
    roughnessMap: tex.tapeCrinkleRoughness,
    normalMap: tex.tapeCrinkleNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    metalness: 0.02,
    roughness: 0.48,
  });

  const plasticWrapWhite = new THREE.MeshPhysicalMaterial({
    name: 'Compressed_Wrap_Film',
    color: 0xdfe4e8,
    normalMap: tex.tapeCrinkleNormal,
    normalScale: new THREE.Vector2(0.38, 0.38),
    metalness: 0.04,
    roughness: 0.28,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
  });

  const yellowPolyStrap = new THREE.MeshStandardMaterial({
    name: 'Yellow_Poly_Strapping',
    color: 0xeab308,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.25, 0.25),
    metalness: 0.04,
    roughness: 0.42,
  });

  const palletWood = new THREE.MeshStandardMaterial({
    name: 'Warehouse_Pallet_Wood',
    color: 0xb08a5e,
    map: tex.walnutWoodAlbedo,
    roughnessMap: tex.walnutWoodRoughness,
    normalMap: tex.walnutWoodNormal,
    normalScale: new THREE.Vector2(0.4, 0.4),
    metalness: 0.0,
    roughness: 0.86,
  });

  const cardboardCarton = new THREE.MeshStandardMaterial({
    name: 'Corrugated_Carton',
    color: 0x9b7952,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.3, 0.3),
    metalness: 0.0,
    roughness: 0.84,
  });

  const cannabisBud = new THREE.MeshStandardMaterial({
    name: 'Botanical_Flower_Core',
    color: 0x90b376,
    map: tex.cannabisBudAlbedo,
    normalMap: tex.cannabisBudNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    metalness: 0.0,
    roughness: 0.86,
  });

  const cannabisBudFrost = new THREE.MeshStandardMaterial({
    name: 'Botanical_Flower_Frosted',
    color: 0xb2d194,
    map: tex.cannabisBudAlbedo,
    normalMap: tex.cannabisBudNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    metalness: 0.02,
    roughness: 0.72,
  });

  const cannabisBudExotic = new THREE.MeshStandardMaterial({
    name: 'Botanical_Flower_ExoticPurple',
    color: 0x735b91,
    map: tex.cannabisBudAlbedo,
    normalMap: tex.cannabisBudNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    metalness: 0.0,
    roughness: 0.84,
  });

  const cannabisPistil = new THREE.MeshStandardMaterial({
    name: 'Botanical_Amber_Pistils',
    color: 0xd97706,
    metalness: 0.0,
    roughness: 0.78,
  });

  const tacticalCordura = new THREE.MeshStandardMaterial({
    name: 'Tactical_1000D_Cordura',
    color: 0x2c332d,
    normalMap: tex.corduraNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: tex.velvetRoughness,
    metalness: 0.04,
    roughness: 0.86,
  });

  const tacticalWebbing = new THREE.MeshStandardMaterial({
    name: 'Tactical_MOLLE_Webbing',
    color: 0x1a1e22,
    normalMap: tex.corduraNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    metalness: 0.05,
    roughness: 0.74,
  });

  const oliveDrabSteel = new THREE.MeshStandardMaterial({
    name: 'Ordnance_OliveDrab_Steel',
    color: 0x455336,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    metalness: 0.42,
    roughness: 0.48,
    envMapIntensity: 1.2,
  });

  const pillCapsuleA = new THREE.MeshStandardMaterial({
    name: 'Capsule_Shell_Blue',
    color: 0x1d4ed8,
    metalness: 0.04,
    roughness: 0.24,
  });

  const pillCapsuleB = new THREE.MeshStandardMaterial({
    name: 'Capsule_Shell_White',
    color: 0xf8fafc,
    metalness: 0.02,
    roughness: 0.24,
  });

  const makeLed = (name: string, hex: number, emissiveIntensity = 1.8) =>
    new THREE.MeshStandardMaterial({
      name,
      color: hex,
      emissive: hex,
      emissiveIntensity,
      roughness: 0.2,
      metalness: 0.05,
    });

  const ledRedActive = makeLed('LED_Red_Active', 0xef4444, 2.0);
  const ledBlueActive = makeLed('LED_Blue_Active', 0x3b82f6, 2.0);
  const ledAmberActive = makeLed('LED_Amber_Active', 0xf59e0b, 1.9);
  const ledGreenActive = makeLed('LED_Green_Active', 0x22c55e, 1.9);
  const ledDimIdle = makeLed('LED_Dim_Idle', 0x2c3440, 0.1);

  const makeButtonCap = (name: string, hex: number) =>
    new THREE.MeshStandardMaterial({
      name,
      color: hex,
      roughness: 0.34,
      metalness: 0.06,
      envMapIntensity: 1.1,
    });
  const pushButtonRed = makeButtonCap('PushButton_Red_Polymer', 0xb91c1c);
  const pushButtonGreen = makeButtonCap('PushButton_Green_Polymer', 0x15803d);
  const pushButtonBlue = makeButtonCap('PushButton_Blue_Polymer', 0x1d4ed8);
  const pushButtonAmber = makeButtonCap('PushButton_Amber_Polymer', 0xd97706);

  const fingerprintPrismMat = new THREE.MeshPhysicalMaterial({
    name: 'Biometric_Optical_Prism',
    color: 0xffffff,
    map: tex.fingerprintReticleMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.fingerprintReticleMap,
    emissiveIntensity: 0.42,
    metalness: 0.06,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.6,
  });

  const makeDecalMat = (name: string, map: THREE.CanvasTexture, roughness = 0.44, metalness = 0.04) =>
    new THREE.MeshStandardMaterial({
      name,
      color: 0xffffff,
      map,
      roughness,
      metalness,
    });

  const strainJarLabelMat = makeDecalMat('Label_MotorCityDeli_Kush', tex.strainJarLabel, 0.36);
  const strainGelatoLabelMat = makeDecalMat('Label_BelleIsle_Gelato', tex.strainGelatoLabel, 0.36);
  const strainRuntzLabelMat = makeDecalMat('Label_313Reserve_Runtz', tex.strainRuntzLabel, 0.36);
  const deliPlacardMat = makeDecalMat('Placard_DeliCounterPrice', tex.deliPlacardMap, 0.34);
  const armorPatchMat = makeDecalMat('Patch_BodyArmor_NIJ4', tex.armorPatchMap, 0.72);
  const tacticalPlacardMat = makeDecalMat('Placard_TacticalSurplus', tex.tacticalPlacardMap, 0.34);
  const ammo45Mat = makeDecalMat('Carton_DetroitDefense_45', tex.ammo45Label, 0.78, 0.0);
  const ammo9mmMat = makeDecalMat('Carton_Rustbelt_9mm', tex.ammo9mmLabel, 0.78, 0.0);
  const ammo12gaMat = makeDecalMat('Carton_MotorCity_12GA', tex.ammo12gaLabel, 0.8, 0.0);
  const ammoPriceTagMat = makeDecalMat('PriceRail_AmmoStrip', tex.ammoPriceTagMap, 0.8, 0.0);
  const breakerDirectoryMat = makeDecalMat('Decal_BreakerDirectory', tex.breakerDirectoryMap, 0.56);
  const breakerCautionMat = makeDecalMat('Plate_BreakerCaution240V', tex.breakerCautionMap, 0.38, 0.35);
  const biometricFaceMat = makeDecalMat('Decal_BiometricFace', tex.biometricFaceMap, 0.32, 0.14);
  const shutterPlateMat = makeDecalMat('Decal_ShutterPlate', tex.shutterPlateMap, 0.46, 0.42);
  const rxSignPickupMat = makeDecalMat('Sign_RxPickup', tex.rxSignPickupMap, 0.36);
  const rxSignDropOffMat = makeDecalMat('Sign_DropOff', tex.rxSignDropOffMap, 0.36);
  const rxSignConsultMat = makeDecalMat('Sign_Consultation', tex.rxSignConsultMap, 0.36);
  const rxLabelVialMat = makeDecalMat('Label_RxVial', tex.rxLabelVialMap, 0.56);
  const rxLabelBottleMat = makeDecalMat('Label_RxBottle', tex.rxLabelBottleMap, 0.54);
  const rxColdCartonMat = makeDecalMat('Carton_ColdStorage', tex.rxColdCartonMap, 0.68, 0.0);
  const fridgeLcdMat = new THREE.MeshStandardMaterial({
    name: 'Fridge_LCD_Controller',
    color: 0xffffff,
    map: tex.fridgeLcdMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.fridgeLcdMap,
    emissiveIntensity: 0.72,
    roughness: 0.18,
  });
  const storefrontVinylMat = new THREE.MeshStandardMaterial({
    name: 'Storefront_Window_Vinyl',
    color: 0xffffff,
    map: tex.storefrontVinylMap,
    transparent: true,
    roughness: 0.34,
  });
  const scaleLcdMat = new THREE.MeshStandardMaterial({
    name: 'Scale_LCD_Backlit',
    color: 0xffffff,
    map: tex.scaleLcdMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.scaleLcdMap,
    emissiveIntensity: 0.65,
    roughness: 0.18,
  });
  const stashStampMat = makeDecalMat('Decal_StashStamp', tex.stashStampMap, 0.62);
  const mylarBlackGoldMat = makeDecalMat('Mylar_313_BlackGold', tex.mylarBlackGoldMap, 0.28, 0.25);
  const mylarEmeraldMat = makeDecalMat('Mylar_BelleIsle_Emerald', tex.mylarEmeraldMap, 0.28, 0.25);
  const receivingLabelMat = makeDecalMat('Sticker_ReceivingDock4', tex.receivingLabelMap, 0.52);
  const highValueStickerMat = makeDecalMat('Sticker_HighValue', tex.highValueStickerMap, 0.45);
  const watchDialMat = makeDecalMat('Watch_Dial_Chrono', tex.watchDialMap, 0.22, 0.35);

  const syrupBottleAmberGlass = new THREE.MeshPhysicalMaterial({
    name: 'Syrup_Bottle_AmberGlass',
    color: 0x5c2414,
    metalness: 0.02,
    roughness: 0.12,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    envMapIntensity: 1.4,
  });

  const syrupLiquidPurple = new THREE.MeshPhysicalMaterial({
    name: 'Prometh_Codeine_Syrup',
    color: 0x6d28d9,
    metalness: 0.0,
    roughness: 0.14,
    clearcoat: 0.85,
    envMapIntensity: 1.3,
  });

  const toteBluePolymer = new THREE.MeshStandardMaterial({
    name: 'Pharmacy_Tote_HDPE_Blue',
    color: 0x1e4e79,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    metalness: 0.04,
    roughness: 0.44,
  });

  const waitingBenchVinyl = new THREE.MeshStandardMaterial({
    name: 'WaitingBench_Healthcare_Vinyl',
    color: 0x264b5c,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.22, 0.22),
    metalness: 0.02,
    roughness: 0.48,
  });

  const countingTrayBlue = new THREE.MeshPhysicalMaterial({
    name: 'Pill_Counting_Tray_Blue',
    color: 0x0284c7,
    metalness: 0.02,
    roughness: 0.12,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
  });

  const narcoticsSafeLcdMat = new THREE.MeshStandardMaterial({
    name: 'Narcotics_Safe_LCD',
    color: 0xffffff,
    map: tex.narcoticsSafeLcdMap,
    emissive: 0xf87171,
    emissiveMap: tex.narcoticsSafeLcdMap,
    emissiveIntensity: 0.55,
    roughness: 0.18,
  });

  const otcValanceSignMat = new THREE.MeshStandardMaterial({
    name: 'OTC_Aisle_ValanceSign',
    color: 0xffffff,
    map: tex.otcValanceSignMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.otcValanceSignMap,
    emissiveIntensity: 0.24,
    roughness: 0.34,
  });

  const otcCoughCartonMat = makeDecalMat('Carton_OTC_CoughFlu', tex.otcCoughCartonMap, 0.65, 0.0);
  const syrupBottleLabelMat = makeDecalMat('Label_PromethCodeine', tex.syrupBottleLabelMap, 0.54, 0.0);

  const rxKioskScreenMat = new THREE.MeshStandardMaterial({
    name: 'Rx_CheckIn_Kiosk_Screen',
    color: 0xffffff,
    map: tex.rxKioskScreenMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.rxKioskScreenMap,
    emissiveIntensity: 0.48,
    roughness: 0.14,
  });

  const rxMonitorScreenMat = new THREE.MeshStandardMaterial({
    name: 'Rx_Workstation_Monitor',
    color: 0xffffff,
    map: tex.rxMonitorScreenMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.rxMonitorScreenMap,
    emissiveIntensity: 0.52,
    roughness: 0.16,
  });

  const rxPaperBagMat = makeDecalMat('Rx_WillCall_PaperBag', tex.rxBagPrintMap, 0.84, 0.0);
  const gunStoreHeaderHandgunsMat = makeDecalMat('GunStore_Header_Handguns', tex.gunStoreHeaderHandgunsMap, 0.38, 0.08);
  const gunStoreHeaderRiflesMat = makeDecalMat('GunStore_Header_Rifles', tex.gunStoreHeaderRiflesMap, 0.38, 0.08);
  const gunStoreHeaderSnipersMat = makeDecalMat('GunStore_Header_Snipers', tex.gunStoreHeaderSnipersMap, 0.38, 0.08);
  const armorMannequinPlacardMat = makeDecalMat('Armor_Mannequin_Placard', tex.armorMannequinPlacardMap, 0.4, 0.06);

  const mannequinMatteCharcoal = new THREE.MeshStandardMaterial({
    name: 'Mannequin_Matte_Charcoal',
    color: 0x2a303a,
    roughnessMap: tex.paintedSteelRoughness,
    roughness: 0.56,
    metalness: 0.06,
    envMapIntensity: 0.65,
  });

  const odGreenPolymer = new THREE.MeshStandardMaterial({
    name: 'OD_Green_Tactical_Polymer',
    color: 0x4b5842,
    normalMap: tex.stippledPolymerNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughnessMap: tex.paintedSteelRoughness,
    roughness: 0.64,
    metalness: 0.06,
    envMapIntensity: 0.62,
  });

  const opticEmeraldLens = new THREE.MeshPhysicalMaterial({
    name: 'Optic_Emerald_Coated_Lens',
    color: 0x064e3b,
    emissive: 0x022c22,
    emissiveIntensity: 0.07,
    metalness: 0.42,
    roughness: 0.03,
    clearcoat: isSoftwareGl ? 0.0 : 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 0.98,
    envMapIntensity: 2.1,
  });

  const alarmKeypadLcdArmedMat = new THREE.MeshStandardMaterial({
    name: 'Alarm_Keypad_LCD_Armed',
    color: 0xffffff,
    map: tex.alarmKeypadLcdArmedMap,
    emissive: 0xf87171,
    emissiveMap: tex.alarmKeypadLcdArmedMap,
    emissiveIntensity: 0.62,
    roughness: 0.16,
  });

  const alarmKeypadLcdDisarmedMat = new THREE.MeshStandardMaterial({
    name: 'Alarm_Keypad_LCD_Disarmed',
    color: 0xffffff,
    map: tex.alarmKeypadLcdDisarmedMap,
    emissive: 0x34d399,
    emissiveMap: tex.alarmKeypadLcdDisarmedMap,
    emissiveIntensity: 0.56,
    roughness: 0.16,
  });

  const alarmKeypadFasciaMat = makeDecalMat('Alarm_Keypad_Fascia', tex.alarmKeypadFasciaMap, 0.36, 0.14);

  const cctvLensGlassMat = new THREE.MeshPhysicalMaterial({
    name: 'CCTV_Optical_Lens_Glass',
    color: 0xffffff,
    map: tex.cctvLensReticleMap,
    metalness: 0.22,
    roughness: 0.06,
    clearcoat: isSoftwareGl ? 0.0 : 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.96,
    envMapIntensity: 1.5,
  });

  const consoleWhiteShell = new THREE.MeshStandardMaterial({
    name: 'Console_Matte_White_ABS',
    color: 0xeef2f6,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.14, 0.14),
    metalness: 0.04,
    roughness: 0.36,
    envMapIntensity: 1.05,
  });

  const consolePianoBlack = new THREE.MeshPhysicalMaterial({
    name: 'Console_Gloss_Piano_Black',
    color: 0x0e1118,
    metalness: 0.12,
    roughness: 0.08,
    clearcoat: isSoftwareGl ? 0.0 : 0.95,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.55,
  });

  const silverAnodizedAluminum = new THREE.MeshStandardMaterial({
    name: 'Silver_Unibody_Aluminum',
    color: 0xd4dae2,
    map: tex.brushedMetalAlbedo,
    roughnessMap: tex.brushedMetalRoughness,
    normalMap: tex.brushedMetalNormal,
    normalScale: new THREE.Vector2(0.16, 0.16),
    metalness: 0.88,
    roughness: 0.26,
    envMapIntensity: 1.35,
  });

  const dslrLeatherette = new THREE.MeshStandardMaterial({
    name: 'DSLR_Vulcanite_Leatherette',
    color: 0x17191e,
    normalMap: tex.stippledPolymerNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    metalness: 0.02,
    roughness: 0.84,
  });

  const rgbCyanGlow = makeLed('PC_RGB_Cyan_Glow', 0x22d3ee, 1.75);
  const rgbMagentaGlow = makeLed('PC_RGB_Magenta_Glow', 0xe879f9, 1.65);

  const tabletScreenMat = new THREE.MeshStandardMaterial({
    name: 'Tablet_OLED_Display',
    color: 0xffffff,
    map: tex.tabletScreenMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.tabletScreenMap,
    emissiveIntensity: 0.56,
    roughness: 0.12,
    metalness: 0.06,
  });

  const laptopScreenMat = new THREE.MeshStandardMaterial({
    name: 'Laptop_Retina_Display',
    color: 0xffffff,
    map: tex.laptopScreenMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.laptopScreenMap,
    emissiveIntensity: 0.58,
    roughness: 0.12,
    metalness: 0.06,
  });

  const laptopKeyboardMat = new THREE.MeshStandardMaterial({
    name: 'Laptop_Backlit_Keyboard',
    color: 0xffffff,
    map: tex.laptopKeyboardMap,
    emissive: 0x7dd3fc,
    emissiveMap: tex.laptopKeyboardMap,
    emissiveIntensity: 0.34,
    roughness: 0.42,
    metalness: 0.18,
  });

  const dslrLcdScreenMat = new THREE.MeshStandardMaterial({
    name: 'DSLR_LiveView_LCD',
    color: 0xffffff,
    map: tex.dslrLcdScreenMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.dslrLcdScreenMap,
    emissiveIntensity: 0.52,
    roughness: 0.14,
  });

  const pcMotherboardPcbMat = makeDecalMat('PC_ATX_Motherboard_PCB', tex.pcMotherboardPcbMap, 0.36, 0.24);
  const pawnElectronicsHeaderMat = new THREE.MeshStandardMaterial({
    name: 'Pawn_Electronics_Header_Sign',
    color: 0xffffff,
    map: tex.pawnElectronicsHeaderMap,
    emissive: 0x22d3ee,
    emissiveMap: tex.pawnElectronicsHeaderMap,
    emissiveIntensity: 0.32,
    roughness: 0.32,
  });
  const pawnElectronicsPlacardMat = makeDecalMat('Pawn_Electronics_Placard', tex.pawnElectronicsPlacardMap, 0.36, 0.06);
  const gameBoxActionMat = makeDecalMat('GameCase_Action_Cover', tex.gameBoxActionMap, 0.32, 0.04);
  const gameBoxSportsMat = makeDecalMat('GameCase_Sports_Cover', tex.gameBoxSportsMap, 0.32, 0.04);
  const gameBoxShooterMat = makeDecalMat('GameCase_Shooter_Cover', tex.gameBoxShooterMap, 0.32, 0.04);

  const toolSafetyYellow = new THREE.MeshStandardMaterial({
    name: 'Contractor_Tool_Safety_Yellow',
    color: 0xf59e0b,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.stippledPolymerNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    metalness: 0.06,
    roughness: 0.42,
  });

  const toolCrimsonRed = new THREE.MeshStandardMaterial({
    name: 'Mechanic_Crimson_Enamel',
    color: 0xb91c1c,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.22, 0.22),
    metalness: 0.42,
    roughness: 0.38,
  });

  const guitarSunburstRed = new THREE.MeshPhysicalMaterial({
    name: 'Guitar_Candy_Apple_Lacquer',
    color: 0x991b1b,
    metalness: 0.22,
    roughness: 0.16,
    clearcoat: isSoftwareGl ? 0.0 : 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.45,
  });

  const rosewoodFretboard = new THREE.MeshStandardMaterial({
    name: 'Oiled_Rosewood_Fretboard',
    color: 0x3b1f14,
    map: tex.walnutWoodAlbedo,
    roughnessMap: tex.walnutWoodRoughness,
    normalMap: tex.walnutWoodNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    metalness: 0.04,
    roughness: 0.48,
  });

  const pawnToolsHeaderMat = new THREE.MeshStandardMaterial({
    name: 'Pawn_Tools_Header_Sign',
    color: 0xffffff,
    map: tex.pawnToolsHeaderMap,
    emissive: 0xf59e0b,
    emissiveMap: tex.pawnToolsHeaderMap,
    emissiveIntensity: 0.32,
    roughness: 0.32,
  });
  const pawnToolsPlacardMat = makeDecalMat('Pawn_Tools_Placard', tex.pawnToolsPlacardMap, 0.36, 0.06);

  const pawnMusicHeaderMat = new THREE.MeshStandardMaterial({
    name: 'Pawn_Music_Header_Sign',
    color: 0xffffff,
    map: tex.pawnMusicHeaderMap,
    emissive: 0xd946ef,
    emissiveMap: tex.pawnMusicHeaderMap,
    emissiveIntensity: 0.32,
    roughness: 0.32,
  });
  const pawnMusicPlacardMat = makeDecalMat('Pawn_Music_Placard', tex.pawnMusicPlacardMap, 0.36, 0.06);
  const pawnBrownHeaderMat = new THREE.MeshStandardMaterial({
    name: 'Pawn_Brown_Header_Sign',
    color: 0xffffff,
    map: tex.pawnBrownHeaderMap,
    emissive: 0xf59e0b,
    emissiveMap: tex.pawnBrownHeaderMap,
    emissiveIntensity: 0.28,
    roughness: 0.32,
  });
  const pawnBrownPlacardMat = makeDecalMat('Pawn_Brown_Placard', tex.pawnBrownPlacardMap, 0.36, 0.06);
  const clockDialRomanMat = makeDecalMat('Antique_Clock_Dial_Roman', tex.clockDialRomanMap, 0.48, 0.02);
  const goldAwardPlaqueMat = makeDecalMat('Gold_Record_Award_Plaque', tex.goldAwardPlaqueMap, 0.24, 0.85);
  const luxuryPlacardMat = makeDecalMat('Vault_Bullion_Placard', tex.luxuryPlacardMap, 0.36, 0.06);
  const guitarAmpGrilleMat = makeDecalMat('Guitar_Amp_Woven_Grille', tex.guitarAmpGrilleMap, 0.72, 0.02);
  const djVinylLabelMat = makeDecalMat('DJ_Turntable_Vinyl_Record', tex.djVinylLabelMap, 0.22, 0.18);
  const mpcScreenMat = new THREE.MeshStandardMaterial({
    name: 'MPC_Studio_Color_LCD',
    color: 0xffffff,
    map: tex.mpcScreenMap,
    emissive: 0xf59e0b,
    emissiveMap: tex.mpcScreenMap,
    emissiveIntensity: 0.42,
    roughness: 0.18,
  });
  const rxBpScreenMat = new THREE.MeshStandardMaterial({
    name: 'Rx_BP_Monitor_Display',
    color: 0xffffff,
    map: tex.rxBpScreenMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.rxBpScreenMap,
    emissiveIntensity: 0.48,
    roughness: 0.16,
  });
  const rxDriveThruSignMat = makeDecalMat('Rx_DriveThru_Placard', tex.rxDriveThruSignMap, 0.34, 0.05);
  const rxWillCallLabelMat = makeDecalMat('Rx_WillCall_IndexBanner', tex.rxWillCallLabelMap, 0.36, 0.08);
  const rxDispensaryBayHeaderMat = makeDecalMat('Rx_DispensaryBay_Header', tex.rxDispensaryBayHeaderMap, 0.34, 0.06);

  const officeSlateSteel = new THREE.MeshStandardMaterial({
    name: 'Office_Slate_Powder_Steel',
    color: 0x2a303a,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    metalness: 0.56,
    roughness: 0.48,
    envMapIntensity: 0.95,
  });

  const officeMeshCharcoal = new THREE.MeshStandardMaterial({
    name: 'Office_Breathable_Mesh_Charcoal',
    color: 0xffffff,
    map: tex.officeMeshAlbedo,
    roughnessMap: tex.officeMeshRoughness,
    normalMap: tex.officeMeshNormal,
    normalScale: new THREE.Vector2(0.68, 0.68),
    metalness: 0.05,
    roughness: 0.82,
    envMapIntensity: 0.5,
  });

  const officeLeatherCharcoal = new THREE.MeshStandardMaterial({
    name: 'Office_Leatherette_Charcoal',
    color: 0x1d2128,
    normalMap: tex.officeLeatherNormal,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: tex.officeLeatherRoughness,
    metalness: 0.02,
    roughness: 0.64,
    envMapIntensity: 0.52,
  });

  const officeFolderManila = new THREE.MeshStandardMaterial({
    name: 'Office_Manila_Folder_Kraft',
    color: 0xd9be84,
    roughness: 0.78,
    metalness: 0.0,
    envMapIntensity: 0.35,
  });

  const officeFolderTeal = new THREE.MeshStandardMaterial({
    name: 'Office_Teal_Archive_Folder',
    color: 0x2b6f75,
    roughness: 0.76,
    metalness: 0.02,
    envMapIntensity: 0.42,
  });

  const officePaperWhite = new THREE.MeshStandardMaterial({
    name: 'Office_Bond_Paper_White',
    color: 0xe6eaf0,
    roughness: 0.86,
    metalness: 0.0,
    envMapIntensity: 0.25,
  });

  const officeCctvScreenMat = new THREE.MeshStandardMaterial({
    name: 'Office_CCTV_QuadCam_Screen',
    color: 0xffffff,
    map: tex.officeCctvScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.officeCctvScreenMap,
    emissiveIntensity: 0.68,
    roughness: 0.14,
  });

  const officePosLedgerScreenMat = new THREE.MeshStandardMaterial({
    name: 'Office_POS_Ledger_Screen',
    color: 0xffffff,
    map: tex.officePosLedgerScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.officePosLedgerScreenMap,
    emissiveIntensity: 0.64,
    roughness: 0.14,
  });

  const officeCopierTouchMat = new THREE.MeshStandardMaterial({
    name: 'Office_Copier_Touchscreen',
    color: 0xffffff,
    map: tex.officeCopierTouchMap,
    emissive: 0xffffff,
    emissiveMap: tex.officeCopierTouchMap,
    emissiveIntensity: 0.62,
    roughness: 0.15,
  });

  const officeFileLabelMat = makeDecalMat('Office_File_Index_Label', tex.officeFileLabelMap, 0.55, 0.02);
  const cashBundleMat = makeDecalMat('Office_Cash_Bundle_10K', tex.cashBundleMap, 0.78, 0.0);
  const cashEdgeMat = makeDecalMat('Office_Cash_Bill_Edges', tex.cashEdgeMap, 0.84, 0.0);
  const officeMagazineMat = makeDecalMat('Office_Lounge_Magazine', tex.officeMagazineMap, 0.34, 0.04);
  const officePaperReamMat = makeDecalMat('Office_Copy_Paper_Ream', tex.officePaperReamMap, 0.62, 0.0);
  const officeSafePlateMat = makeDecalMat('Office_Safe_Rating_Plate', tex.officeSafePlateMap, 0.38, 0.42);
  const beverageColaRed = new THREE.MeshStandardMaterial({
    name: 'Beverage_Can_ColaRed',
    color: 0xb91c1c,
    roughness: 0.24,
    metalness: 0.72,
    envMapIntensity: 1.25,
  });
  const beverageEnergyCyan = new THREE.MeshStandardMaterial({
    name: 'Beverage_Can_EnergyCyan',
    color: 0x0284c7,
    roughness: 0.24,
    metalness: 0.72,
    envMapIntensity: 1.25,
  });
  const coffeeLiquidDark = new THREE.MeshStandardMaterial({
    name: 'Espresso_Coffee_Liquid',
    color: 0x26150c,
    roughness: 0.12,
    metalness: 0.04,
  });
  const officeWhiteboardMat = makeDecalMat('Office_DryErase_Whiteboard', tex.officeWhiteboardMap, 0.24, 0.02);
  const officeCorkboardMat = makeDecalMat('Office_Pinned_Corkboard', tex.officeCorkboardMap, 0.88, 0.0);
  const officeBillCounterMat = new THREE.MeshStandardMaterial({
    name: 'Office_BillCounter_OLED',
    color: 0xffffff,
    map: tex.officeBillCounterMap,
    emissive: 0xffffff,
    emissiveMap: tex.officeBillCounterMap,
    emissiveIntensity: 0.72,
    roughness: 0.18,
  });
  const officeTimeClockMat = new THREE.MeshStandardMaterial({
    name: 'Office_TimeClock_LCD',
    color: 0xffffff,
    map: tex.officeTimeClockMap,
    emissive: 0xffffff,
    emissiveMap: tex.officeTimeClockMap,
    emissiveIntensity: 0.68,
    roughness: 0.18,
  });
  const officeWetFloorMat = makeDecalMat('Office_WetFloor_CautionSign', tex.officeWetFloorMap, 0.45, 0.0);
  const officeFirstAidMat = makeDecalMat('Office_FirstAid_Door', tex.officeFirstAidMap, 0.36, 0.08);
  const officeFireHeaderMat = makeDecalMat('Office_FireSafety_Header', tex.officeFireHeaderMap, 0.36, 0.05);
  const officeExtinguisherLabelMat = makeDecalMat('Office_Extinguisher_SpecLabel', tex.officeExtinguisherLabelMap, 0.34, 0.06);
  const officeVendingBrandMat = makeDecalMat('Office_Vending_BrandHeader', tex.officeVendingBrandMap, 0.24, 0.08);
  const officeCleanerLabelMat = makeDecalMat('Office_Cleaner_JugLabel', tex.officeCleanerLabelMap, 0.42, 0.04);
  const officeShredBinMat = makeDecalMat('Office_Shred_BinBadge', tex.officeShredBinMap, 0.36, 0.05);
  const officeTrashBinMat = makeDecalMat('Office_Trash_BinBadge', tex.officeTrashBinMap, 0.36, 0.05);
  const officeNetworkTagMat = makeDecalMat('Office_Network_AssetTag', tex.officeNetworkTagMap, 0.34, 0.08);
  const officeTimecardHeaderMat = makeDecalMat('Office_Timecard_HeaderTag', tex.officeTimecardHeaderMap, 0.36, 0.06);
  const officeShippingBoxMat = makeDecalMat('Office_Backroom_ShippingBox', tex.officeShippingBoxMap, 0.86, 0.0);
  const rxControlledNoticeMat = makeDecalMat('Rx_Controlled_Substances_Notice', tex.rxControlledNoticeMap, 0.34, 0.08);
  const rxFastMoverBinMat = makeDecalMat('Rx_FastMover_BinTag', tex.rxFastMoverBinMap, 0.40, 0.04);
  const fragileHandleStickerMat = makeDecalMat('Sticker_Fragile_Handle', tex.fragileHandleStickerMap, 0.48);
  const lithiumWarningStickerMat = makeDecalMat('Sticker_Lithium_Warning', tex.lithiumWarningStickerMap, 0.46);
  const officeVoipScreenMat = new THREE.MeshStandardMaterial({
    name: 'Office_VoIP_LCD',
    color: 0xffffff,
    map: tex.officeVoipScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.officeVoipScreenMap,
    emissiveIntensity: 0.65,
    roughness: 0.18,
  });
  const waterJugAqua = new THREE.MeshPhysicalMaterial({
    name: 'Office_WaterJug_Aqua',
    color: 0x7dd3fc,
    roughness: 0.14,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.54 : 0.88,
    ior: 1.48,
    thickness: 0.04,
    envMapIntensity: 1.2,
  });
  const depositBagNavy = new THREE.MeshStandardMaterial({
    name: 'Bank_Deposit_CanvasNavy',
    color: 0x1e3a5f,
    normalMap: tex.corduraNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.82,
    metalness: 0.04,
  });
  const lockerTealBlue = new THREE.MeshStandardMaterial({
    name: 'Backroom_Locker_SlateBlue',
    color: 0x334e68,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughness: 0.48,
    metalness: 0.56,
  });
  const vendingChipBlue = new THREE.MeshStandardMaterial({
    name: 'Vending_Snack_BagBlue',
    color: 0x2563eb,
    roughness: 0.34,
    metalness: 0.18,
  });
  const fireExtinguisherRed = new THREE.MeshStandardMaterial({
    name: 'Safety_Extinguisher_Red',
    color: 0xdc2626,
    roughness: 0.24,
    metalness: 0.48,
    envMapIntensity: 1.1,
  });

  const chaseCobaltBlue = new THREE.MeshStandardMaterial({
    name: 'Chase_Architectural_Cobalt',
    color: 0x0a4ebf,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.14, 0.14),
    metalness: 0.16,
    roughness: 0.34,
    envMapIntensity: 1.15,
  });

  const chaseCobaltGlow = new THREE.MeshStandardMaterial({
    name: 'Chase_Backlit_Cobalt_Acrylic',
    color: 0x2563eb,
    emissive: 0x1d4ed8,
    emissiveIntensity: 1.45,
    roughness: 0.2,
    metalness: 0.04,
  });

  const chaseLightOak = new THREE.MeshStandardMaterial({
    name: 'Chase_RiftCut_Light_Oak',
    color: 0xfff8ed,
    map: tex.chaseOakAlbedo,
    roughnessMap: tex.chaseOakRoughness,
    normalMap: tex.chaseOakNormal,
    normalScale: new THREE.Vector2(0.22, 0.22),
    metalness: 0.02,
    roughness: 0.48,
  });

  const chaseWhiteQuartz = new THREE.MeshStandardMaterial({
    name: 'Chase_White_Quartz_Counter',
    color: 0xffffff,
    map: tex.chaseQuartzMap,
    roughnessMap: tex.paintedSteelRoughness,
    metalness: 0.04,
    roughness: 0.22,
    envMapIntensity: 1.25,
  });

  const goldBullionBar = new THREE.MeshPhysicalMaterial({
    name: 'Gold_Bullion_24K_Bar',
    color: 0xffcf48,
    metalness: 0.96,
    roughness: 0.14,
    clearcoat: isSoftwareGl ? 0.0 : 0.45,
    envMapIntensity: 2.0,
  });

  const bankAtmScreenMat = new THREE.MeshStandardMaterial({
    name: 'Bank_ATM_Touchscreen',
    color: 0xffffff,
    map: tex.bankAtmScreenMap,
    emissive: 0x60a5fa,
    emissiveMap: tex.bankAtmScreenMap,
    emissiveIntensity: 0.54,
    roughness: 0.14,
  });

  const bankAtmHeaderMat = new THREE.MeshStandardMaterial({
    name: 'Bank_ATM_Backlit_Header',
    color: 0xffffff,
    map: tex.bankAtmHeaderMap,
    emissive: 0x3b82f6,
    emissiveMap: tex.bankAtmHeaderMap,
    emissiveIntensity: 0.42,
    roughness: 0.26,
  });

  const bankBrandSignMat = new THREE.MeshStandardMaterial({
    name: 'Bank_Chase_Feature_Brand',
    color: 0xffffff,
    map: tex.bankBrandSignMap,
    emissive: 0x2563eb,
    emissiveMap: tex.bankBrandSignMap,
    emissiveIntensity: 0.36,
    roughness: 0.28,
  });

  const bankQueueScreenMat = new THREE.MeshStandardMaterial({
    name: 'Bank_Queue_Display_4K',
    color: 0xffffff,
    map: tex.bankQueueScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.bankQueueScreenMap,
    emissiveIntensity: 0.62,
    roughness: 0.14,
  });

  const bankTellerPosScreenMat = new THREE.MeshStandardMaterial({
    name: 'Bank_Teller_POS_Screen',
    color: 0xffffff,
    map: tex.bankTellerPosScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.bankTellerPosScreenMap,
    emissiveIntensity: 0.6,
    roughness: 0.14,
  });

  const bankWaitSignMat = makeDecalMat('Bank_Lobby_Wait_Sign', tex.bankWaitSignMap, 0.32, 0.04);
  const bankNightDropSignMat = makeDecalMat('Bank_NightDrop_Header', tex.bankNightDropSignMap, 0.32, 0.08);
  const bankDepositBoxPlateMat = makeDecalMat('Bank_SafeDeposit_BoxPlate', tex.bankDepositBoxPlateMap, 0.3, 0.42);
  const bankTellerNumberSignMat = new THREE.MeshStandardMaterial({
    name: 'Bank_Teller_Station_Sign',
    color: 0xffffff,
    map: tex.bankTellerNumberSignMap,
    emissive: 0x3b82f6,
    emissiveMap: tex.bankTellerNumberSignMap,
    emissiveIntensity: 0.42,
    roughness: 0.22,
  });
  const bankVaultKeypadMat = new THREE.MeshStandardMaterial({
    name: 'Bank_Vault_DualCustody_Keypad',
    color: 0xffffff,
    map: tex.bankVaultKeypadMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.bankVaultKeypadMap,
    emissiveIntensity: 0.32,
    roughness: 0.28,
  });
  const bankAtmPinPadMat = makeDecalMat('Bank_ATM_Stainless_PINPad', tex.bankAtmPinPadMap, 0.28, 0.56);
  const bankBrandTextOnlyMat = new THREE.MeshStandardMaterial({
    name: 'Bank_Chase_Wordmark_Banner',
    color: 0xffffff,
    map: tex.bankBrandTextOnlyMap,
    emissive: 0x2563eb,
    emissiveMap: tex.bankBrandTextOnlyMap,
    emissiveIntensity: 0.36,
    roughness: 0.28,
  });
  const bankWalkInVaultSignMat = makeDecalMat('Bank_WalkIn_SafeDeposit_Sign', tex.bankWalkInVaultSignMap, 0.28, 0.48);
  const strobeLensRedMat = new THREE.MeshPhysicalMaterial({
    name: 'Strobe_Lens_Ruby_Glass',
    color: 0xef4444,
    emissive: 0x991b1b,
    emissiveIntensity: 0.42,
    normalMap: tex.fresnelNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    metalness: 0.02,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const strobeLensBlueMat = new THREE.MeshPhysicalMaterial({
    name: 'Strobe_Lens_Cobalt_Glass',
    color: 0x2563eb,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.42,
    normalMap: tex.fresnelNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    metalness: 0.02,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const xenonFlashMat = makeLed('Xenon_Flash_Emitter', 0xf8fafc, 2.5);
  const bankAlarmPlacardMat = makeDecalMat('Bank_Alarm_Siren_Placard', tex.bankAlarmPlacardMap, 0.28, 0.42);
  const bankHornStrobeSignMat = makeDecalMat('Bank_HornStrobe_Faceplate', tex.bankHornStrobeSignMap, 0.36, 0.06);
  const bankAlarmHubPlateMat = makeDecalMat('Bank_Alarm_Controller_Plate', tex.bankAlarmHubPlateMap, 0.30, 0.34);

  // Western Stage Bank (Kit 11) PBR Palette
  const wsCrimsonEnamel = new THREE.MeshStandardMaterial({
    name: 'WesternStage_Crimson_Lacquer',
    color: 0x871122,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.16, 0.16),
    metalness: 0.18,
    roughness: 0.36,
  });
  const wsCrimsonGlow = makeLed('WesternStage_Ruby_Backlight', 0xfbbf24, 1.35);
  const wsGoldBrass = new THREE.MeshStandardMaterial({
    name: 'WesternStage_Brushed_Brass',
    color: 0xd9a834,
    roughnessMap: tex.brushedMetalRoughness,
    normalMap: tex.brushedMetalNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    metalness: 0.92,
    roughness: 0.24,
  });
  const wsAntiqueBronze = new THREE.MeshStandardMaterial({
    name: 'WesternStage_Antique_Bronze',
    color: 0x3b2a20,
    roughnessMap: tex.brushedMetalRoughness,
    normalMap: tex.brushedMetalNormal,
    normalScale: new THREE.Vector2(0.26, 0.26),
    metalness: 0.82,
    roughness: 0.36,
  });
  const wsCherryWood = new THREE.MeshStandardMaterial({
    name: 'WesternStage_Cherry_Mahogany',
    color: 0xfff3eb,
    map: tex.wsCherryAlbedo,
    roughnessMap: tex.wsCherryRoughness,
    normalMap: tex.wsCherryNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    metalness: 0.02,
    roughness: 0.42,
  });
  const wsCreamMarble = new THREE.MeshStandardMaterial({
    name: 'WesternStage_Cream_Travertine',
    color: 0xffffff,
    map: tex.wsCreamMarbleMap,
    roughnessMap: tex.paintedSteelRoughness,
    metalness: 0.03,
    roughness: 0.24,
    envMapIntensity: 1.2,
  });
  const wsBurgundyLeather = new THREE.MeshStandardMaterial({
    name: 'WesternStage_Burgundy_Leather',
    color: 0x6b1d28,
    roughnessMap: tex.officeLeatherRoughness,
    normalMap: tex.officeLeatherNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    metalness: 0.02,
    roughness: 0.56,
  });
  const wsBankerGreenShade = new THREE.MeshPhysicalMaterial({
    name: 'WesternStage_BankerLamp_GreenGlass',
    color: 0x15803d,
    emissive: 0x16a34a,
    emissiveIntensity: 0.48,
    metalness: 0.02,
    roughness: 0.16,
    transparent: true,
    opacity: 0.88,
  });
  const wsCoinBagCanvas = new THREE.MeshStandardMaterial({
    name: 'WesternStage_CoinBag_Canvas',
    color: 0xffffff,
    map: tex.wsCoinBagCanvasMap,
    normalMap: tex.corduraNormal,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.84,
    metalness: 0.02,
  });

  const wsBrandCrestMat = new THREE.MeshStandardMaterial({
    name: 'WesternStage_Brand_Crest_Sign',
    color: 0xffffff,
    map: tex.wsBrandCrestMap,
    emissive: 0xf59e0b,
    emissiveMap: tex.wsBrandCrestMap,
    emissiveIntensity: 0.28,
    roughness: 0.28,
  });
  const wsTellerSignMat = new THREE.MeshStandardMaterial({
    name: 'WesternStage_Teller_Header_Sign',
    color: 0xffffff,
    map: tex.wsTellerSignMap,
    emissive: 0xf59e0b,
    emissiveMap: tex.wsTellerSignMap,
    emissiveIntensity: 0.34,
    roughness: 0.24,
  });
  const wsTellerPosScreenMat = new THREE.MeshStandardMaterial({
    name: 'WesternStage_Teller_POS_Screen',
    color: 0xffffff,
    map: tex.wsTellerPosScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.wsTellerPosScreenMap,
    emissiveIntensity: 0.58,
    roughness: 0.16,
  });
  const wsAtmHeaderMat = new THREE.MeshStandardMaterial({
    name: 'WesternStage_ATM_Marquee',
    color: 0xffffff,
    map: tex.wsAtmHeaderMap,
    emissive: 0xf59e0b,
    emissiveMap: tex.wsAtmHeaderMap,
    emissiveIntensity: 0.36,
    roughness: 0.24,
  });
  const wsAtmScreenMat = new THREE.MeshStandardMaterial({
    name: 'WesternStage_ATM_Touchscreen',
    color: 0xffffff,
    map: tex.wsAtmScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.wsAtmScreenMap,
    emissiveIntensity: 0.56,
    roughness: 0.14,
  });
  const wsCoinCounterScreenMat = new THREE.MeshStandardMaterial({
    name: 'WesternStage_CoinCounter_LCD',
    color: 0xffffff,
    map: tex.wsCoinCounterScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.wsCoinCounterScreenMap,
    emissiveIntensity: 0.62,
    roughness: 0.14,
  });
  const wsDriveThruConsoleMat = new THREE.MeshStandardMaterial({
    name: 'WesternStage_DriveThru_Panel',
    color: 0xffffff,
    map: tex.wsDriveThruConsoleMap,
    emissive: 0xffffff,
    emissiveMap: tex.wsDriveThruConsoleMap,
    emissiveIntensity: 0.54,
    roughness: 0.18,
  });
  const wsMantrapSignMat = new THREE.MeshStandardMaterial({
    name: 'WesternStage_Mantrap_Header',
    color: 0xffffff,
    map: tex.wsMantrapSignMap,
    emissive: 0xef4444,
    emissiveMap: tex.wsMantrapSignMap,
    emissiveIntensity: 0.44,
    roughness: 0.22,
  });
  const wsRateBoardMat = new THREE.MeshStandardMaterial({
    name: 'WesternStage_RateBoard_4K',
    color: 0xffffff,
    map: tex.wsRateBoardMap,
    emissive: 0xffffff,
    emissiveMap: tex.wsRateBoardMap,
    emissiveIntensity: 0.58,
    roughness: 0.14,
  });
  const wsLoanScreenMat = new THREE.MeshStandardMaterial({
    name: 'WesternStage_Loan_Display',
    color: 0xffffff,
    map: tex.wsLoanScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.wsLoanScreenMap,
    emissiveIntensity: 0.56,
    roughness: 0.16,
  });
  const wsCitManifestMat = new THREE.MeshStandardMaterial({
    name: 'WesternStage_CIT_ManifestPad',
    color: 0xffffff,
    map: tex.wsCitManifestMap,
    emissive: 0xffffff,
    emissiveMap: tex.wsCitManifestMap,
    emissiveIntensity: 0.56,
    roughness: 0.16,
  });

  // Metropolitan Trust Bank (Kit 12) PBR Palette
  const mtEmeraldEnamel = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_Forest_Emerald_Enamel',
    color: 0x0c4a38,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.16, 0.16),
    metalness: 0.18,
    roughness: 0.34,
  });
  const mtChampagneGlow = makeLed('MetroTrust_Champagne_Halo', 0xe8d094, 1.35);
  const mtChampagneGold = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_Satin_Champagne_Gold',
    color: 0xd8c088,
    roughnessMap: tex.brushedMetalRoughness,
    normalMap: tex.brushedMetalNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    metalness: 0.90,
    roughness: 0.22,
    envMapIntensity: 1.35,
  });
  const mtGunmetalIron = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_Forged_Gunmetal_Iron',
    color: 0x36404d,
    roughnessMap: tex.brushedMetalRoughness,
    normalMap: tex.brushedMetalNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    metalness: 0.78,
    roughness: 0.34,
    envMapIntensity: 1.35,
  });
  const mtSmokedWalnut = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_Smoked_Espresso_Walnut',
    color: 0xf7eee6,
    map: tex.mtSmokedWalnutAlbedo,
    roughnessMap: tex.mtSmokedWalnutRoughness,
    normalMap: tex.mtSmokedWalnutNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    metalness: 0.02,
    roughness: 0.44,
  });
  const mtBlackMarble = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_Nero_Marquina_Marble',
    color: 0xffffff,
    map: tex.mtBlackMarbleMap,
    roughnessMap: tex.paintedSteelRoughness,
    metalness: 0.04,
    roughness: 0.20,
    envMapIntensity: 1.35,
  });
  const mtIvoryMarble = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_Ivory_Calacatta_Marble',
    color: 0xffffff,
    map: tex.mtIvoryMarbleMap,
    roughnessMap: tex.paintedSteelRoughness,
    metalness: 0.03,
    roughness: 0.22,
    envMapIntensity: 1.25,
  });
  const mtEmeraldVelvet = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_Emerald_Velvet_Cord',
    color: 0x0b5c43,
    roughnessMap: tex.velvetRoughness,
    normalMap: tex.velvetNormal,
    normalScale: new THREE.Vector2(0.52, 0.52),
    metalness: 0.02,
    roughness: 0.82,
  });
  const mtEmeraldLeather = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_Emerald_Leather',
    color: 0x104c39,
    roughnessMap: tex.officeLeatherRoughness,
    normalMap: tex.officeLeatherNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    metalness: 0.02,
    roughness: 0.54,
  });
  const mtFrostedGlass = new THREE.MeshPhysicalMaterial({
    name: 'MetroTrust_Frosted_Privacy_Glass',
    color: 0xd9ece6,
    metalness: 0.02,
    roughness: isSoftwareGl ? 0.24 : 0.18,
    transmission: isSoftwareGl ? 0 : 0.32,
    thickness: 0.014,
    transparent: true,
    opacity: isSoftwareGl ? 0.52 : 0.68,
    ior: 1.5,
  });
  const mtBrandPlaqueMat = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_Brand_Plaque_Sign',
    color: 0xffffff,
    map: tex.mtBrandPlaqueMap,
    emissive: 0xd8c088,
    emissiveMap: tex.mtBrandPlaqueMap,
    emissiveIntensity: 0.26,
    roughness: 0.26,
  });
  const mtTellerHeaderMat = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_Teller_Canopy_Sign',
    color: 0xffffff,
    map: tex.mtTellerHeaderMap,
    emissive: 0xd8c088,
    emissiveMap: tex.mtTellerHeaderMap,
    emissiveIntensity: 0.32,
    roughness: 0.24,
  });
  const mtTellerScreenMat = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_Teller_POS_Screen',
    color: 0xffffff,
    map: tex.mtTellerScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.mtTellerScreenMap,
    emissiveIntensity: 0.58,
    roughness: 0.16,
  });
  const mtSecurityGateSignMat = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_SecurityGate_Transom',
    color: 0xffffff,
    map: tex.mtSecurityGateSignMap,
    emissive: 0x10b981,
    emissiveMap: tex.mtSecurityGateSignMap,
    emissiveIntensity: 0.34,
    roughness: 0.22,
  });
  const mtQueueSignMat = makeDecalMat('MetroTrust_Queue_Wait_Sign', tex.mtQueueSignMap, 0.28, 0.34);
  const mtAtmHeaderMat = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_ATM_Marquee',
    color: 0xffffff,
    map: tex.mtAtmHeaderMap,
    emissive: 0xd8c088,
    emissiveMap: tex.mtAtmHeaderMap,
    emissiveIntensity: 0.34,
    roughness: 0.24,
  });
  const mtAtmScreenMat = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_ATM_Touchscreen',
    color: 0xffffff,
    map: tex.mtAtmScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.mtAtmScreenMap,
    emissiveIntensity: 0.58,
    roughness: 0.14,
  });
  const mtWealthBoardMat = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_Wealth_Board_4K',
    color: 0xffffff,
    map: tex.mtWealthBoardMap,
    emissive: 0xffffff,
    emissiveMap: tex.mtWealthBoardMap,
    emissiveIntensity: 0.58,
    roughness: 0.14,
  });
  const mtConciergeScreenMat = new THREE.MeshStandardMaterial({
    name: 'MetroTrust_PrivateWealth_Display',
    color: 0xffffff,
    map: tex.mtConciergeScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.mtConciergeScreenMap,
    emissiveIntensity: 0.56,
    roughness: 0.16,
  });

  // ── KIT 13: MICROCENTER PC HARDWARE & DDR5 RAM HEIST MATERIALS ──────────────────────────────────
  const mcCobaltEnamel = new THREE.MeshStandardMaterial({
    name: 'Microcenter_Cobalt_Enamel',
    color: 0x0d4ea6,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    metalness: 0.34,
    roughness: 0.36,
    envMapIntensity: 1.05,
  });
  const mcNavySteel = new THREE.MeshStandardMaterial({
    name: 'Microcenter_Navy_Steel',
    color: 0x0a254d,
    roughnessMap: tex.paintedSteelRoughness,
    normalMap: tex.paintedSteelNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    metalness: 0.42,
    roughness: 0.44,
    envMapIntensity: 0.95,
  });
  const mcEmberOrange = new THREE.MeshStandardMaterial({
    name: 'Microcenter_Ember_Orange',
    color: 0xf97316,
    roughnessMap: tex.paintedSteelRoughness,
    metalness: 0.12,
    roughness: 0.36,
    envMapIntensity: 0.85,
  });
  const mcCoolLaminate = new THREE.MeshStandardMaterial({
    name: 'Microcenter_Cool_Laminate',
    color: 0xdbe3ee,
    roughnessMap: tex.paintedSteelRoughness,
    metalness: 0.04,
    roughness: 0.42,
    envMapIntensity: 0.72,
  });
  const mcEsdFoam = new THREE.MeshStandardMaterial({
    name: 'Microcenter_ESD_AntiStatic_Foam',
    color: 0x181c24,
    normalMap: tex.stippledPolymerNormal,
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: tex.paintedSteelRoughness,
    metalness: 0.02,
    roughness: 0.86,
    envMapIntensity: 0.35,
  });
  const mcCobaltGlow = makeLed('Microcenter_Cobalt_Glow', 0x38bdf8, 1.35);
  const mcRgbAmberGlow = makeLed('PC_RGB_Amber_Glow', 0xf59e0b, 1.75);
  const mcRamPcbGoldMat = makeDecalMat('DDR5_RAM_PCB_GoldPins', tex.mcRamPcbGoldMap, 0.42, 0.48);
  const mcRamHeatsinkStickerMat = makeDecalMat('DDR5_RAM_Heatsink_Label', tex.mcRamHeatsinkStickerMap, 0.34, 0.18);
  const mcRamBox8000Mat = makeDecalMat('RetailBox_DDR5_8000_64GB', tex.mcRamBox8000Map, 0.32, 0.04);
  const mcRamBox6400Mat = makeDecalMat('RetailBox_DDR5_6400_32GB', tex.mcRamBox6400Map, 0.32, 0.04);
  const mcRamBox128Mat = makeDecalMat('RetailBox_DDR5_128GB_ECC', tex.mcRamBox128Map, 0.34, 0.04);
  const mcAisleRamHeaderMat = new THREE.MeshStandardMaterial({
    name: 'Microcenter_RAM_Aisle_Marquee',
    color: 0xffffff,
    map: tex.mcAisleRamHeaderMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.mcAisleRamHeaderMap,
    emissiveIntensity: 0.38,
    roughness: 0.24,
  });
  const mcByoDeskBannerMat = new THREE.MeshStandardMaterial({
    name: 'Microcenter_BYO_Desk_Banner',
    color: 0xffffff,
    map: tex.mcByoDeskBannerMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.mcByoDeskBannerMap,
    emissiveIntensity: 0.32,
    roughness: 0.28,
  });
  const mcVitrineHeaderMat = new THREE.MeshStandardMaterial({
    name: 'Microcenter_Vitrine_Header_Sign',
    color: 0xffffff,
    map: tex.mcVitrineHeaderMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.mcVitrineHeaderMap,
    emissiveIntensity: 0.36,
    roughness: 0.24,
  });
  const mcGondolaHeaderMat = new THREE.MeshStandardMaterial({
    name: 'Microcenter_Gondola_Header_Sign',
    color: 0xffffff,
    map: tex.mcGondolaHeaderMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.mcGondolaHeaderMap,
    emissiveIntensity: 0.34,
    roughness: 0.26,
  });
  const mcPriceStripMat = makeDecalMat('Microcenter_Shelf_PriceRail', tex.mcPriceStripMap, 0.44, 0.02);
  const mcPosScreenMat = new THREE.MeshStandardMaterial({
    name: 'Microcenter_POS_Screen',
    color: 0xffffff,
    map: tex.mcPosScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.mcPosScreenMap,
    emissiveIntensity: 0.58,
    roughness: 0.16,
  });
  const mcMemtestScreenMat = new THREE.MeshStandardMaterial({
    name: 'Microcenter_MemTest_BIOS_Screen',
    color: 0xffffff,
    map: tex.mcMemtestScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.mcMemtestScreenMap,
    emissiveIntensity: 0.62,
    roughness: 0.14,
  });
  const mcGpuBoxMat = makeDecalMat('RetailBox_RTX_Pro80_GPU', tex.mcGpuBoxMap, 0.34, 0.04);
  const mcMoboBoxMat = makeDecalMat('RetailBox_ROG_Z890E_Mobo', tex.mcMoboBoxMap, 0.36, 0.04);
  const mcSsdBoxMat = makeDecalMat('RetailBox_NVMe_4TB_SSD', tex.mcSsdBoxMap, 0.36, 0.04);
  const mcCartonStampMat = makeDecalMat('MasterCarton_20x_DDR5_RAM', tex.mcCartonStampMap, 0.72, 0.0);
  const mcEasGateSignMat = new THREE.MeshStandardMaterial({
    name: 'Microcenter_EAS_Gate_Sign',
    color: 0xffffff,
    map: tex.mcEasGateSignMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.mcEasGateSignMap,
    emissiveIntensity: 0.40,
    roughness: 0.22,
  });
  const mcGpuPlacardMat = makeDecalMat('Microcenter_GPU_Spec_Placard', tex.mcGpuPlacardMap, 0.34, 0.04);
  const mcByoPickupPlacardMat = makeDecalMat('Microcenter_BYO_Pickup_Placard', tex.mcByoPickupPlacardMap, 0.34, 0.04);
  const mcCpuHeaderMat = new THREE.MeshStandardMaterial({
    name: 'Microcenter_CPU_Bundle_Header',
    color: 0xffffff,
    map: tex.mcCpuHeaderMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.mcCpuHeaderMap,
    emissiveIntensity: 0.36,
    roughness: 0.24,
  });
  const mcCpuBoxMat = makeDecalMat('RetailBox_Ryzen9_CPU', tex.mcCpuBoxMap, 0.34, 0.04);
  const mcPartPickerScreenMat = new THREE.MeshStandardMaterial({
    name: 'Microcenter_PartPicker_Touchscreen',
    color: 0xffffff,
    map: tex.mcPartPickerScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.mcPartPickerScreenMap,
    emissiveIntensity: 0.60,
    roughness: 0.14,
  });
  const mcMonitorHeaderMat = new THREE.MeshStandardMaterial({
    name: 'Microcenter_Monitor_Header_Sign',
    color: 0xffffff,
    map: tex.mcMonitorHeaderMap,
    emissive: 0x38bdf8,
    emissiveMap: tex.mcMonitorHeaderMap,
    emissiveIntensity: 0.38,
    roughness: 0.24,
  });
  const mcOledDemoScreenMat = new THREE.MeshStandardMaterial({
    name: 'Microcenter_OLED_Demo_Screen',
    color: 0xffffff,
    map: tex.mcOledDemoScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.mcOledDemoScreenMap,
    emissiveIntensity: 0.66,
    roughness: 0.12,
  });
  const mcPcShowcasePlacardMat = makeDecalMat('Microcenter_PC_Showcase_Placard', tex.mcPcShowcasePlacardMap, 0.30, 0.04);
  const mcPsuBoxMat = makeDecalMat('RetailBox_1000W_PSU', tex.mcPsuBoxMap, 0.34, 0.04);
  const mcDockSecurityStickerMat = makeDecalMat('Microcenter_Dock_Security_Sticker', tex.mcDockSecurityStickerMap, 0.34, 0.02);
  const mcCoreUltraBoxMat = makeDecalMat('RetailBox_CoreUltra9_CPU', tex.mcCoreUltraBoxMap, 0.32, 0.04);
  const mcBundlePromoMat = makeDecalMat('Microcenter_Bundle_Promo_Sign', tex.mcBundlePromoMap, 0.28, 0.04);
  const mcAioLcdScreenMat = new THREE.MeshStandardMaterial({
    name: 'Microcenter_AIO_LCD_Telemetry',
    color: 0xffffff,
    map: tex.mcAioLcdScreenMap,
    emissive: 0xffffff,
    emissiveMap: tex.mcAioLcdScreenMap,
    emissiveIntensity: 0.92,
    roughness: 0.12,
  });
  const mcEsportsMonitorMat = new THREE.MeshStandardMaterial({
    name: 'Microcenter_Esports_IPS_Screen',
    color: 0xffffff,
    map: tex.mcEsportsMonitorMap,
    emissive: 0xffffff,
    emissiveMap: tex.mcEsportsMonitorMap,
    emissiveIntensity: 0.68,
    roughness: 0.14,
  });
  const mcManifestSheetMat = makeDecalMat('Microcenter_Dock_Manifest_Sheet', tex.mcManifestSheetMap, 0.72, 0.0);
  const mcPalletWaybillMat = makeDecalMat('Microcenter_Pallet_Waybill_Label', tex.mcPalletWaybillMap, 0.64, 0.0);

  const all: THREE.Material[] = [
    brushedAluminum,
    darkAnodizedMetal,
    industrialSteelGray,
    clinicalWhiteEnamel,
    clinicalLightBlueTrim,
    gunRackCharcoalSteel,
    gunNitrideBlack,
    parkerizedSteel,
    knurledSteelDark,
    stippledGripPolymer,
    fdePolymer,
    bronzeMatchBarrel,
    opticRubyLens,
    scuffedStainless,
    walnutWood,
    laminateCounterTop,
    temperedGlass,
    smashedGlassEdge,
    amberVialGlass,
    stretchWrapFilm,
    rubberGasket,
    polymerBlack,
    velvetCharcoal,
    velvetEmerald,
    brassLock,
    goldJewelry,
    chromeHardware,
    knurledChrome,
    copperBusbar,
    brassCartridge,
    shotgunShellRed,
    wireBlack,
    wireRed,
    wireWhite,
    wireGreen,
    fresnelLensMat,
    diamondGem,
    whiteHdpe,
    blisterPvc,
    blisterFoil,
    tapeTan,
    plasticWrapWhite,
    yellowPolyStrap,
    palletWood,
    cardboardCarton,
    cannabisBud,
    cannabisBudFrost,
    cannabisBudExotic,
    cannabisPistil,
    tacticalCordura,
    tacticalWebbing,
    oliveDrabSteel,
    pillCapsuleA,
    pillCapsuleB,
    ledRedActive,
    ledBlueActive,
    ledAmberActive,
    ledGreenActive,
    ledDimIdle,
    pushButtonRed,
    pushButtonGreen,
    pushButtonBlue,
    pushButtonAmber,
    fingerprintPrismMat,
    strainJarLabelMat,
    strainGelatoLabelMat,
    strainRuntzLabelMat,
    deliPlacardMat,
    armorPatchMat,
    tacticalPlacardMat,
    ammo45Mat,
    ammo9mmMat,
    ammo12gaMat,
    ammoPriceTagMat,
    breakerDirectoryMat,
    breakerCautionMat,
    biometricFaceMat,
    shutterPlateMat,
    rxSignPickupMat,
    rxSignDropOffMat,
    rxSignConsultMat,
    rxLabelVialMat,
    rxLabelBottleMat,
    rxColdCartonMat,
    fridgeLcdMat,
    storefrontVinylMat,
    scaleLcdMat,
    stashStampMat,
    mylarBlackGoldMat,
    mylarEmeraldMat,
    receivingLabelMat,
    highValueStickerMat,
    watchDialMat,
    syrupBottleAmberGlass,
    syrupLiquidPurple,
    toteBluePolymer,
    waitingBenchVinyl,
    countingTrayBlue,
    narcoticsSafeLcdMat,
    otcValanceSignMat,
    otcCoughCartonMat,
    syrupBottleLabelMat,
    rxKioskScreenMat,
    rxMonitorScreenMat,
    rxPaperBagMat,
    gunStoreHeaderHandgunsMat,
    gunStoreHeaderRiflesMat,
    gunStoreHeaderSnipersMat,
    armorMannequinPlacardMat,
    mannequinMatteCharcoal,
    odGreenPolymer,
    opticEmeraldLens,
    alarmKeypadLcdArmedMat,
    alarmKeypadLcdDisarmedMat,
    alarmKeypadFasciaMat,
    cctvLensGlassMat,
    consoleWhiteShell,
    consolePianoBlack,
    silverAnodizedAluminum,
    dslrLeatherette,
    rgbCyanGlow,
    rgbMagentaGlow,
    tabletScreenMat,
    laptopScreenMat,
    laptopKeyboardMat,
    dslrLcdScreenMat,
    pcMotherboardPcbMat,
    pawnElectronicsHeaderMat,
    pawnElectronicsPlacardMat,
    gameBoxActionMat,
    gameBoxSportsMat,
    gameBoxShooterMat,
    toolSafetyYellow,
    toolCrimsonRed,
    guitarSunburstRed,
    rosewoodFretboard,
    pawnToolsHeaderMat,
    pawnToolsPlacardMat,
    pawnMusicHeaderMat,
    pawnMusicPlacardMat,
    pawnBrownHeaderMat,
    pawnBrownPlacardMat,
    clockDialRomanMat,
    goldAwardPlaqueMat,
    luxuryPlacardMat,
    guitarAmpGrilleMat,
    djVinylLabelMat,
    mpcScreenMat,
    rxBpScreenMat,
    rxDriveThruSignMat,
    rxWillCallLabelMat,
    rxDispensaryBayHeaderMat,
    officeSlateSteel,
    officeMeshCharcoal,
    officeLeatherCharcoal,
    officeFolderManila,
    officeFolderTeal,
    officePaperWhite,
    officeCctvScreenMat,
    officePosLedgerScreenMat,
    officeCopierTouchMat,
    officeFileLabelMat,
    cashBundleMat,
    cashEdgeMat,
    officeMagazineMat,
    officePaperReamMat,
    officeSafePlateMat,
    beverageColaRed,
    beverageEnergyCyan,
    coffeeLiquidDark,
    officeWhiteboardMat,
    officeCorkboardMat,
    officeBillCounterMat,
    officeTimeClockMat,
    officeWetFloorMat,
    officeFirstAidMat,
    officeFireHeaderMat,
    officeExtinguisherLabelMat,
    officeVendingBrandMat,
    officeCleanerLabelMat,
    officeShredBinMat,
    officeTrashBinMat,
    officeNetworkTagMat,
    officeTimecardHeaderMat,
    officeShippingBoxMat,
    rxControlledNoticeMat,
    rxFastMoverBinMat,
    fragileHandleStickerMat,
    lithiumWarningStickerMat,
    officeVoipScreenMat,
    waterJugAqua,
    depositBagNavy,
    lockerTealBlue,
    vendingChipBlue,
    fireExtinguisherRed,
    chaseCobaltBlue,
    chaseCobaltGlow,
    chaseLightOak,
    chaseWhiteQuartz,
    goldBullionBar,
    bankAtmScreenMat,
    bankAtmHeaderMat,
    bankBrandSignMat,
    bankQueueScreenMat,
    bankTellerPosScreenMat,
    bankWaitSignMat,
    bankNightDropSignMat,
    bankDepositBoxPlateMat,
    bankTellerNumberSignMat,
    bankVaultKeypadMat,
    bankAtmPinPadMat,
    bankBrandTextOnlyMat,
    bankWalkInVaultSignMat,
    strobeLensRedMat,
    strobeLensBlueMat,
    xenonFlashMat,
    bankAlarmPlacardMat,
    bankHornStrobeSignMat,
    bankAlarmHubPlateMat,
    wsCrimsonEnamel,
    wsCrimsonGlow,
    wsGoldBrass,
    wsAntiqueBronze,
    wsCherryWood,
    wsCreamMarble,
    wsBurgundyLeather,
    wsBankerGreenShade,
    wsCoinBagCanvas,
    wsBrandCrestMat,
    wsTellerSignMat,
    wsTellerPosScreenMat,
    wsAtmHeaderMat,
    wsAtmScreenMat,
    wsCoinCounterScreenMat,
    wsDriveThruConsoleMat,
    wsMantrapSignMat,
    wsRateBoardMat,
    wsLoanScreenMat,
    wsCitManifestMat,
    mtEmeraldEnamel,
    mtChampagneGlow,
    mtChampagneGold,
    mtGunmetalIron,
    mtSmokedWalnut,
    mtBlackMarble,
    mtIvoryMarble,
    mtEmeraldVelvet,
    mtEmeraldLeather,
    mtFrostedGlass,
    mtBrandPlaqueMat,
    mtTellerHeaderMat,
    mtTellerScreenMat,
    mtSecurityGateSignMat,
    mtQueueSignMat,
    mtAtmHeaderMat,
    mtAtmScreenMat,
    mtWealthBoardMat,
    mtConciergeScreenMat,
    mcCobaltEnamel,
    mcNavySteel,
    mcEmberOrange,
    mcCoolLaminate,
    mcEsdFoam,
    mcCobaltGlow,
    mcRgbAmberGlow,
    mcRamPcbGoldMat,
    mcRamHeatsinkStickerMat,
    mcRamBox8000Mat,
    mcRamBox6400Mat,
    mcRamBox128Mat,
    mcAisleRamHeaderMat,
    mcByoDeskBannerMat,
    mcVitrineHeaderMat,
    mcGondolaHeaderMat,
    mcPriceStripMat,
    mcPosScreenMat,
    mcMemtestScreenMat,
    mcGpuBoxMat,
    mcMoboBoxMat,
    mcSsdBoxMat,
    mcCartonStampMat,
    mcEasGateSignMat,
    mcGpuPlacardMat,
    mcByoPickupPlacardMat,
    mcCpuHeaderMat,
    mcCpuBoxMat,
    mcPartPickerScreenMat,
    mcMonitorHeaderMat,
    mcOledDemoScreenMat,
    mcPcShowcasePlacardMat,
    mcPsuBoxMat,
    mcDockSecurityStickerMat,
    mcCoreUltraBoxMat,
    mcBundlePromoMat,
    mcAioLcdScreenMat,
    mcEsportsMonitorMat,
    mcManifestSheetMat,
    mcPalletWaybillMat,
  ];

  return {
    brushedAluminum,
    darkAnodizedMetal,
    industrialSteelGray,
    clinicalWhiteEnamel,
    clinicalLightBlueTrim,
    gunRackCharcoalSteel,
    gunNitrideBlack,
    parkerizedSteel,
    knurledSteelDark,
    stippledGripPolymer,
    fdePolymer,
    bronzeMatchBarrel,
    opticRubyLens,
    scuffedStainless,
    walnutWood,
    laminateCounterTop,
    temperedGlass,
    smashedGlassEdge,
    amberVialGlass,
    stretchWrapFilm,
    rubberGasket,
    polymerBlack,
    velvetCharcoal,
    velvetEmerald,
    brassLock,
    goldJewelry,
    chromeHardware,
    knurledChrome,
    copperBusbar,
    brassCartridge,
    shotgunShellRed,
    wireBlack,
    wireRed,
    wireWhite,
    wireGreen,
    fresnelLensMat,
    diamondGem,
    whiteHdpe,
    blisterPvc,
    blisterFoil,
    tapeTan,
    plasticWrapWhite,
    yellowPolyStrap,
    palletWood,
    cardboardCarton,
    cannabisBud,
    cannabisBudFrost,
    cannabisBudExotic,
    cannabisPistil,
    tacticalCordura,
    tacticalWebbing,
    oliveDrabSteel,
    pillCapsuleA,
    pillCapsuleB,
    ledRedActive,
    ledBlueActive,
    ledAmberActive,
    ledGreenActive,
    ledDimIdle,
    pushButtonRed,
    pushButtonGreen,
    pushButtonBlue,
    pushButtonAmber,
    fingerprintPrismMat,
    strainJarLabelMat,
    strainGelatoLabelMat,
    strainRuntzLabelMat,
    deliPlacardMat,
    armorPatchMat,
    tacticalPlacardMat,
    ammo45Mat,
    ammo9mmMat,
    ammo12gaMat,
    ammoPriceTagMat,
    breakerDirectoryMat,
    breakerCautionMat,
    biometricFaceMat,
    shutterPlateMat,
    rxSignPickupMat,
    rxSignDropOffMat,
    rxSignConsultMat,
    rxLabelVialMat,
    rxLabelBottleMat,
    rxColdCartonMat,
    fridgeLcdMat,
    storefrontVinylMat,
    scaleLcdMat,
    stashStampMat,
    mylarBlackGoldMat,
    mylarEmeraldMat,
    receivingLabelMat,
    highValueStickerMat,
    watchDialMat,
    syrupBottleAmberGlass,
    syrupLiquidPurple,
    toteBluePolymer,
    waitingBenchVinyl,
    countingTrayBlue,
    narcoticsSafeLcdMat,
    otcValanceSignMat,
    otcCoughCartonMat,
    syrupBottleLabelMat,
    rxKioskScreenMat,
    rxMonitorScreenMat,
    rxPaperBagMat,
    gunStoreHeaderHandgunsMat,
    gunStoreHeaderRiflesMat,
    gunStoreHeaderSnipersMat,
    armorMannequinPlacardMat,
    mannequinMatteCharcoal,
    odGreenPolymer,
    opticEmeraldLens,
    alarmKeypadLcdArmedMat,
    alarmKeypadLcdDisarmedMat,
    alarmKeypadFasciaMat,
    cctvLensGlassMat,
    consoleWhiteShell,
    consolePianoBlack,
    silverAnodizedAluminum,
    dslrLeatherette,
    rgbCyanGlow,
    rgbMagentaGlow,
    tabletScreenMat,
    laptopScreenMat,
    laptopKeyboardMat,
    dslrLcdScreenMat,
    pcMotherboardPcbMat,
    pawnElectronicsHeaderMat,
    pawnElectronicsPlacardMat,
    gameBoxActionMat,
    gameBoxSportsMat,
    gameBoxShooterMat,
    toolSafetyYellow,
    toolCrimsonRed,
    guitarSunburstRed,
    rosewoodFretboard,
    pawnToolsHeaderMat,
    pawnToolsPlacardMat,
    pawnMusicHeaderMat,
    pawnMusicPlacardMat,
    pawnBrownHeaderMat,
    pawnBrownPlacardMat,
    clockDialRomanMat,
    goldAwardPlaqueMat,
    luxuryPlacardMat,
    guitarAmpGrilleMat,
    djVinylLabelMat,
    mpcScreenMat,
    rxBpScreenMat,
    rxDriveThruSignMat,
    rxWillCallLabelMat,
    rxDispensaryBayHeaderMat,
    officeSlateSteel,
    officeMeshCharcoal,
    officeLeatherCharcoal,
    officeFolderManila,
    officeFolderTeal,
    officePaperWhite,
    officeCctvScreenMat,
    officePosLedgerScreenMat,
    officeCopierTouchMat,
    officeFileLabelMat,
    cashBundleMat,
    cashEdgeMat,
    officeMagazineMat,
    officePaperReamMat,
    officeSafePlateMat,
    beverageColaRed,
    beverageEnergyCyan,
    coffeeLiquidDark,
    officeWhiteboardMat,
    officeCorkboardMat,
    officeBillCounterMat,
    officeTimeClockMat,
    officeWetFloorMat,
    officeFirstAidMat,
    officeFireHeaderMat,
    officeExtinguisherLabelMat,
    officeVendingBrandMat,
    officeCleanerLabelMat,
    officeShredBinMat,
    officeTrashBinMat,
    officeNetworkTagMat,
    officeTimecardHeaderMat,
    officeShippingBoxMat,
    rxControlledNoticeMat,
    rxFastMoverBinMat,
    fragileHandleStickerMat,
    lithiumWarningStickerMat,
    officeVoipScreenMat,
    waterJugAqua,
    depositBagNavy,
    lockerTealBlue,
    vendingChipBlue,
    fireExtinguisherRed,
    chaseCobaltBlue,
    chaseCobaltGlow,
    chaseLightOak,
    chaseWhiteQuartz,
    goldBullionBar,
    bankAtmScreenMat,
    bankAtmHeaderMat,
    bankBrandSignMat,
    bankQueueScreenMat,
    bankTellerPosScreenMat,
    bankWaitSignMat,
    bankNightDropSignMat,
    bankDepositBoxPlateMat,
    bankTellerNumberSignMat,
    bankVaultKeypadMat,
    bankAtmPinPadMat,
    bankBrandTextOnlyMat,
    bankWalkInVaultSignMat,
    strobeLensRedMat,
    strobeLensBlueMat,
    xenonFlashMat,
    bankAlarmPlacardMat,
    bankHornStrobeSignMat,
    bankAlarmHubPlateMat,
    wsCrimsonEnamel,
    wsCrimsonGlow,
    wsGoldBrass,
    wsAntiqueBronze,
    wsCherryWood,
    wsCreamMarble,
    wsBurgundyLeather,
    wsBankerGreenShade,
    wsCoinBagCanvas,
    wsBrandCrestMat,
    wsTellerSignMat,
    wsTellerPosScreenMat,
    wsAtmHeaderMat,
    wsAtmScreenMat,
    wsCoinCounterScreenMat,
    wsDriveThruConsoleMat,
    wsMantrapSignMat,
    wsRateBoardMat,
    wsLoanScreenMat,
    wsCitManifestMat,
    mtEmeraldEnamel,
    mtChampagneGlow,
    mtChampagneGold,
    mtGunmetalIron,
    mtSmokedWalnut,
    mtBlackMarble,
    mtIvoryMarble,
    mtEmeraldVelvet,
    mtEmeraldLeather,
    mtFrostedGlass,
    mtBrandPlaqueMat,
    mtTellerHeaderMat,
    mtTellerScreenMat,
    mtSecurityGateSignMat,
    mtQueueSignMat,
    mtAtmHeaderMat,
    mtAtmScreenMat,
    mtWealthBoardMat,
    mtConciergeScreenMat,
    mcCobaltEnamel,
    mcNavySteel,
    mcEmberOrange,
    mcCoolLaminate,
    mcEsdFoam,
    mcCobaltGlow,
    mcRgbAmberGlow,
    mcRamPcbGoldMat,
    mcRamHeatsinkStickerMat,
    mcRamBox8000Mat,
    mcRamBox6400Mat,
    mcRamBox128Mat,
    mcAisleRamHeaderMat,
    mcByoDeskBannerMat,
    mcVitrineHeaderMat,
    mcGondolaHeaderMat,
    mcPriceStripMat,
    mcPosScreenMat,
    mcMemtestScreenMat,
    mcGpuBoxMat,
    mcMoboBoxMat,
    mcSsdBoxMat,
    mcCartonStampMat,
    mcEasGateSignMat,
    mcGpuPlacardMat,
    mcByoPickupPlacardMat,
    mcCpuHeaderMat,
    mcCpuBoxMat,
    mcPartPickerScreenMat,
    mcMonitorHeaderMat,
    mcOledDemoScreenMat,
    mcPcShowcasePlacardMat,
    mcPsuBoxMat,
    mcDockSecurityStickerMat,
    mcCoreUltraBoxMat,
    mcBundlePromoMat,
    mcAioLcdScreenMat,
    mcEsportsMonitorMat,
    mcManifestSheetMat,
    mcPalletWaybillMat,
    setWireframe: (enabled: boolean) => {
      for (const m of all) {
        if ('wireframe' in m) {
          (m as THREE.MeshStandardMaterial).wireframe = enabled;
        }
      }
    },
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
