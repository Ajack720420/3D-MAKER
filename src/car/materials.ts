import * as THREE from 'three';
import { CarTextureSet } from './proceduralTextures';
import { createDetroitPoliceTextures, DetroitPoliceTextures } from './policeLivery';
import { createHeavyTruckTextures, HeavyTruckLiveryTextures } from './heavyTruckLivery';
import { createMotorcycleTextures, MotorcycleTextures } from './motorcycleLivery';

export interface CarMaterials {
  bodyPaint: THREE.MeshPhysicalMaterial;
  chargerBodyPaint: THREE.MeshPhysicalMaterial;
  durangoBodyPaint: THREE.MeshPhysicalMaterial;
  mustangBodyPaint: THREE.MeshPhysicalMaterial;
  mustang06BodyPaint: THREE.MeshPhysicalMaterial;
  cherokeeBodyPaint: THREE.MeshPhysicalMaterial;
  trackhawkBodyPaint: THREE.MeshPhysicalMaterial;
  wranglerBodyPaint: THREE.MeshPhysicalMaterial;
  fusion08BodyPaint: THREE.MeshPhysicalMaterial;
  fusionSilverGrille: THREE.MeshPhysicalMaterial;
  fusionBlueEmblem: THREE.MeshPhysicalMaterial;
  malibu06BodyPaint: THREE.MeshPhysicalMaterial;
  malibu18BodyPaint: THREE.MeshPhysicalMaterial;
  policeWhitePaint: THREE.MeshPhysicalMaterial;
  policeRedLed: THREE.MeshStandardMaterial;
  policeBlueLed: THREE.MeshStandardMaterial;
  policeLightbarGlass: THREE.MeshPhysicalMaterial;
  policeTextures: DetroitPoliceTextures;
  swatTacticalBlack: THREE.MeshPhysicalMaterial;
  brinksSilverArmor: THREE.MeshPhysicalMaterial;
  brinksRoyalBlue: THREE.MeshPhysicalMaterial;
  heavyTruckTextures: HeavyTruckLiveryTextures;
  kurokawaBluePaint: THREE.MeshPhysicalMaterial;
  kurokawaCarbon: THREE.MeshPhysicalMaterial;
  ohlinsGold: THREE.MeshPhysicalMaterial;
  titaniumExhaust: THREE.MeshPhysicalMaterial;
  titaniumBlueTip: THREE.MeshPhysicalMaterial;
  castAluminum: THREE.MeshStandardMaterial;
  alcantaraSeat: THREE.MeshStandardMaterial;
  harleyVividBlack: THREE.MeshPhysicalMaterial;
  harleyOrangeAccent: THREE.MeshPhysicalMaterial;
  atvCrimsonPlastic: THREE.MeshPhysicalMaterial;
  motorcycleTextures: MotorcycleTextures;
  malibuSilverMesh: THREE.MeshStandardMaterial;
  chevyGoldBowtie: THREE.MeshPhysicalMaterial;
  hardtopMatteBlack: THREE.MeshStandardMaterial;
  rubiconRedTowHook: THREE.MeshPhysicalMaterial;
  convertibleSoftTop: THREE.MeshStandardMaterial;
  leatherCharcoal: THREE.MeshStandardMaterial;
  satinBlackTrim: THREE.MeshStandardMaterial;
  glossBlackPanel: THREE.MeshPhysicalMaterial;
  chromeTrim: THREE.MeshStandardMaterial;
  tintedGlass: THREE.MeshPhysicalMaterial;
  ballisticGlass: THREE.MeshPhysicalMaterial;
  interiorDark: THREE.MeshStandardMaterial;
  satinWheelAlloy: THREE.MeshPhysicalMaterial;
  wheelRimLip: THREE.MeshStandardMaterial;
  tireTread: THREE.MeshStandardMaterial;
  tireSidewall: THREE.MeshStandardMaterial;
  brakeRotor: THREE.MeshStandardMaterial;
  brakeCaliper: THREE.MeshStandardMaterial;
  redBrakeCaliper: THREE.MeshPhysicalMaterial;
  yellowBrakeCaliper: THREE.MeshPhysicalMaterial;
  honeycombGrille: THREE.MeshStandardMaterial;
  headlightLed: THREE.MeshStandardMaterial;
  headlightLens: THREE.MeshPhysicalMaterial;
  clearHeadlampGlass: THREE.MeshPhysicalMaterial;
  taillightLed: THREE.MeshStandardMaterial;
  amberMarker: THREE.MeshStandardMaterial;
  redMarker: THREE.MeshStandardMaterial;
  exhaustChrome: THREE.MeshStandardMaterial;
  exhaustInner: THREE.MeshStandardMaterial;
  lightHaloMap: THREE.CanvasTexture;
  setLightsEnabled: (enabled: boolean) => void;
  setNightMode: (isNight: boolean) => void;
  dispose: () => void;
}

function createLightHaloTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.18, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.24)');
  grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.05)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBrightSilverMeshTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  // Cool metallic satin-silver backing so recesses never drop to pitch black
  ctx.fillStyle = '#9aa5b2';
  ctx.fillRect(0, 0, size, size);

  // Subtle recessed dark-silver diamond pores
  const step = 16;
  ctx.fillStyle = '#626c78';
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const ox = ((y / step) % 2) * (step * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + ox, y + 3);
      ctx.lineTo(x + ox + 5, y + step * 0.5);
      ctx.lineTo(x + ox, y + step - 3);
      ctx.lineTo(x + ox - 5, y + step * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Bright polished satin-silver woven mesh lattice lines
  ctx.strokeStyle = '#f2f6fb';
  ctx.lineWidth = 2.6;
  for (let i = -size; i < size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + size, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3);
  tex.needsUpdate = true;
  return tex;
}

export function createCarMaterials(textures: CarTextureSet): CarMaterials {
  // Primary Challenger exterior finish: Deep Gunmetal Metallic matching the reference photo 1:1
  const bodyPaint = new THREE.MeshPhysicalMaterial({
    name: 'Gunmetal_Metallic_Clearcoat',
    color: new THREE.Color('#474c54'),
    metalness: 0.74,
    roughness: 0.24,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.06, 0.06),
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.45,
  });

  // Charger Widebody exterior finish: Deep Indigo-Steel Metallic Clearcoat (Frostbite / Smoke Steel SRT look)
  const chargerBodyPaint = new THREE.MeshPhysicalMaterial({
    name: 'Charger_Indigo_Steel_Metallic_Clearcoat',
    color: new THREE.Color('#273a52'),
    metalness: 0.78,
    roughness: 0.20,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.06, 0.06),
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.55,
  });

  // Durango SRT Hellcat exterior finish: Octane Red Pearl Metallic Clearcoat
  const durangoBodyPaint = new THREE.MeshPhysicalMaterial({
    name: 'Durango_Octane_Red_Pearl_Clearcoat',
    color: new THREE.Color('#7c141d'),
    metalness: 0.72,
    roughness: 0.21,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.06, 0.06),
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.55,
  });

  // S650 Ford Mustang Dark Horse exterior finish: Grabber / Atlas Electric Blue Metallic Clearcoat
  const mustangBodyPaint = new THREE.MeshPhysicalMaterial({
    name: 'Mustang_Atlas_Blue_Metallic_Clearcoat',
    color: new THREE.Color('#1358a8'),
    metalness: 0.76,
    roughness: 0.19,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.06, 0.06),
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.6,
  });

  // 2006 S197 Ford Mustang GT Convertible exterior finish: Factory D3 Screaming Yellow Clearcoat
  const mustang06BodyPaint = new THREE.MeshPhysicalMaterial({
    name: 'Mustang06_Screaming_Yellow_Clearcoat',
    color: new THREE.Color('#e6a60d'),
    metalness: 0.38,
    roughness: 0.20,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.045, 0.045),
    clearcoat: 1.0,
    clearcoatRoughness: 0.035,
    envMapIntensity: 1.5,
  });

  // Grand Cherokee Summit Luxury 4x4 SUV exterior finish: Rocky Mountain Forest Green Metallic Clearcoat
  const cherokeeBodyPaint = new THREE.MeshPhysicalMaterial({
    name: 'Cherokee_Forest_Green_Metallic_Clearcoat',
    color: new THREE.Color('#274437'),
    metalness: 0.68,
    roughness: 0.21,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.055, 0.055),
    clearcoat: 1.0,
    clearcoatRoughness: 0.038,
    envMapIntensity: 1.55,
  });

  // Grand Cherokee Trackhawk SRT exterior finish: Bright White Pearl Clearcoat (high-contrast blackout spec!)
  const trackhawkBodyPaint = new THREE.MeshPhysicalMaterial({
    name: 'Trackhawk_Bright_White_Pearl_Clearcoat',
    color: new THREE.Color('#dfe4ec'),
    metalness: 0.22,
    roughness: 0.18,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.035, 0.035),
    clearcoat: 1.0,
    clearcoatRoughness: 0.032,
    envMapIntensity: 1.35,
  });

  // Jeep Wrangler Rubicon 4x4 exterior finish: Punk'n Metallic Orange Clearcoat
  const wranglerBodyPaint = new THREE.MeshPhysicalMaterial({
    name: 'Wrangler_Punkn_Orange_Metallic_Clearcoat',
    color: new THREE.Color('#d84c14'),
    metalness: 0.52,
    roughness: 0.20,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.05, 0.05),
    clearcoat: 1.0,
    clearcoatRoughness: 0.038,
    envMapIntensity: 1.52,
  });

  // 2008/2009 Ford Fusion SEL exterior finish: Sport Blue Clearcoat Metallic (matching reference photo!)
  const fusion08BodyPaint = new THREE.MeshPhysicalMaterial({
    name: 'Fusion08_Sport_Blue_Metallic_Clearcoat',
    color: new THREE.Color('#235da8'),
    metalness: 0.70,
    roughness: 0.19,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.05, 0.05),
    clearcoat: 1.0,
    clearcoatRoughness: 0.035,
    envMapIntensity: 1.58,
  });

  // Bright mirror-silver/chrome finish for the iconic Ford Fusion 3-bar horizontal grille & chrome accents
  const fusionSilverGrille = new THREE.MeshPhysicalMaterial({
    name: 'Fusion08_3Bar_Silver_Chrome_Grille',
    color: new THREE.Color('#e6ebf2'),
    metalness: 0.94,
    roughness: 0.11,
    clearcoat: 0.85,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.65,
  });

  // Classic deep navy-royal oval grille & trunk emblem enamel
  const fusionBlueEmblem = new THREE.MeshPhysicalMaterial({
    name: 'Fusion08_Blue_Oval_Enamel',
    color: new THREE.Color('#0c3378'),
    metalness: 0.35,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.35,
  });

  // 2009 Chevrolet Malibu LTZ exterior finish: Factory GM Red Jewel Tintcoat (Deep Burgundy Metallic!)
  const malibu06BodyPaint = new THREE.MeshPhysicalMaterial({
    name: 'Malibu09_Red_Jewel_Tintcoat_Clearcoat',
    color: new THREE.Color('#6c1328'),
    metalness: 0.66,
    roughness: 0.19,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.05, 0.05),
    clearcoat: 1.0,
    clearcoatRoughness: 0.034,
    envMapIntensity: 1.62,
  });

  // 2018 Chevrolet Malibu Premier exterior finish: Factory GM Silver Ice Metallic Clearcoat
  const malibu18BodyPaint = new THREE.MeshPhysicalMaterial({
    name: 'Malibu18_Silver_Ice_Metallic_Clearcoat',
    color: new THREE.Color('#bcc5d0'),
    metalness: 0.78,
    roughness: 0.18,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.045, 0.045),
    clearcoat: 1.0,
    clearcoatRoughness: 0.032,
    envMapIntensity: 1.65,
  });

  // Detroit Police Department Dodge Charger Pursuit exterior finish: Factory Gloss Fleet White Clearcoat
  const policeWhitePaint = new THREE.MeshPhysicalMaterial({
    name: 'DPD_Pursuit_Fleet_White_Clearcoat',
    color: new THREE.Color('#edf1f6'),
    metalness: 0.14,
    roughness: 0.16,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.03, 0.03),
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.38,
  });

  // Intense Emergency Police Lightbar & Strobe Crimson Red LED
  const policeRedLed = new THREE.MeshStandardMaterial({
    name: 'Police_Emergency_Red_LED',
    color: new THREE.Color('#e00808'),
    emissive: new THREE.Color('#ff1414'),
    emissiveIntensity: 2.2,
    roughness: 0.14,
    metalness: 0.0,
    toneMapped: false,
  });

  // Intense Emergency Police Lightbar & Strobe Cobalt Blue LED
  const policeBlueLed = new THREE.MeshStandardMaterial({
    name: 'Police_Emergency_Blue_LED',
    color: new THREE.Color('#0c54f0'),
    emissive: new THREE.Color('#1878ff'),
    emissiveIntensity: 2.4,
    roughness: 0.14,
    metalness: 0.0,
    toneMapped: false,
  });

  // Crystal-clear aerodynamic polycarbonate roof lightbar outer dome
  const policeLightbarGlass = new THREE.MeshPhysicalMaterial({
    name: 'Police_Lightbar_Clear_Dome',
    color: new THREE.Color('#f0f5fc'),
    metalness: 0.05,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    envMapIntensity: 1.75,
  });

  const policeTextures = createDetroitPoliceTextures(4);

  // Bright metallic silver woven mesh for the iconic 2009 Chevy Malibu dual-port split grille
  const malibuSilverMeshMap = createBrightSilverMeshTexture();
  const malibuSilverMesh = new THREE.MeshStandardMaterial({
    name: 'Malibu09_Silver_Mesh_Grille',
    color: new THREE.Color('#eef2f7'),
    map: malibuSilverMeshMap,
    bumpMap: textures.honeycombBump,
    bumpScale: 0.008,
    metalness: 0.44,
    roughness: 0.28,
    envMapIntensity: 1.45,
  });

  // Classic Chevrolet Metallic Gold Bowtie Emblem Enamel
  const chevyGoldBowtie = new THREE.MeshPhysicalMaterial({
    name: 'Chevrolet_Gold_Bowtie_Emamel',
    color: new THREE.Color('#d8a024'),
    metalness: 0.68,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.5,
  });

  // Textured Matte-Black Wrangler Freedom 3-Piece Hardtop & High-Clearance Off-Road Fenders
  const hardtopMatteBlack = new THREE.MeshStandardMaterial({
    name: 'Wrangler_Textured_Freedom_Hardtop',
    color: new THREE.Color('#1d2025'),
    metalness: 0.08,
    roughness: 0.84,
    normalMap: textures.trimGrainNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    envMapIntensity: 0.52,
  });

  // Heavy-Duty Ballistic Obsidian Tactical Steel Armor for Detroit Police SWAT Van (rich satin-matte powder coat!)
  const swatTacticalBlack = new THREE.MeshPhysicalMaterial({
    name: 'Detroit_SWAT_Ballistic_Armor',
    color: new THREE.Color('#101318'),
    metalness: 0.30,
    roughness: 0.44,
    clearcoat: 0.16,
    clearcoatRoughness: 0.36,
    normalMap: textures.trimGrainNormal,
    normalScale: new THREE.Vector2(0.10, 0.10),
    envMapIntensity: 0.72,
  });

  // Iconic Brinks Armored Brushed Metallic Aluminum-Silver Vault Panels
  const brinksSilverArmor = new THREE.MeshPhysicalMaterial({
    name: 'Brinks_Armored_Silver_Steel',
    color: new THREE.Color('#cfd7e2'),
    metalness: 0.62,
    roughness: 0.24,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.03, 0.03),
    clearcoat: 0.78,
    clearcoatRoughness: 0.10,
    envMapIntensity: 1.44,
  });

  // Iconic Brinks Deep Metallic Royal Navy Commercial Fleet Clearcoat Paint
  const brinksRoyalBlue = new THREE.MeshPhysicalMaterial({
    name: 'Brinks_Royal_Navy_Fleet_Paint',
    color: new THREE.Color('#08245c'),
    metalness: 0.62,
    roughness: 0.19,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.045, 0.045),
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.52,
  });

  // Deep Glossy Smoked Bullet-Resistant Ballistic Armor Glass (rich dark tint from every angle!)
  const ballisticGlass = new THREE.MeshPhysicalMaterial({
    name: 'Armored_Ballistic_Smoked_Glass',
    color: new THREE.Color('#05080d'),
    metalness: 0.08,
    roughness: 0.14,
    clearcoat: 0.58,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.65,
  });

  const heavyTruckTextures = createHeavyTruckTextures(4);
  const motorcycleTextures = createMotorcycleTextures(4);

  // Kurokawa R1000RR Factory Japanese Superbike Racing Blue Metallic Clearcoat
  const kurokawaBluePaint = new THREE.MeshPhysicalMaterial({
    name: 'Kurokawa_Racing_Blue_Metallic',
    color: new THREE.Color('#0c349c'),
    metalness: 0.78,
    roughness: 0.16,
    roughnessMap: textures.paintFlakeRoughness,
    normalMap: textures.paintFlakeNormal,
    normalScale: new THREE.Vector2(0.055, 0.055),
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.65,
  });

  // Gloss 2x2 Twill Dry Carbon Fiber for MotoGP Winglets, Belly Pan, Front Fender & Exhaust Cap
  const kurokawaCarbon = new THREE.MeshPhysicalMaterial({
    name: 'Kurokawa_Twill_Carbon_Fiber',
    color: new THREE.Color('#ffffff'),
    map: motorcycleTextures.carbonWeaveTex,
    metalness: 0.25,
    roughness: 0.24,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.4,
  });

  // Anodized Ohlins Gold Inverted Front Forks, Rear Monoshock & Radial Brake Calipers
  const ohlinsGold = new THREE.MeshPhysicalMaterial({
    name: 'Ohlins_Anodized_Gold_Alloy',
    color: new THREE.Color('#d8a022'),
    metalness: 0.88,
    roughness: 0.22,
    clearcoat: 0.45,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.55,
  });

  // Brushed Raw Titanium Exhaust Headers & Mid-Pipe
  const titaniumExhaust = new THREE.MeshPhysicalMaterial({
    name: 'Brushed_Titanium_Exhaust',
    color: new THREE.Color('#b4a99a'),
    metalness: 0.92,
    roughness: 0.26,
    clearcoat: 0.25,
    envMapIntensity: 1.45,
  });

  // Heat-Blued Titanium Racing Muffler Tip
  const titaniumBlueTip = new THREE.MeshPhysicalMaterial({
    name: 'Heat_Blued_Titanium_Tip',
    color: new THREE.Color('#3b62c4'),
    metalness: 0.94,
    roughness: 0.18,
    clearcoat: 0.6,
    envMapIntensity: 1.65,
  });

  // Die-Cast Brushed Aluminum Twin-Spar Delta-Box Frame & Swingarm
  const castAluminum = new THREE.MeshStandardMaterial({
    name: 'DeltaBox_Cast_Aluminum',
    color: new THREE.Color('#8e96a2'),
    metalness: 0.78,
    roughness: 0.32,
    envMapIntensity: 1.25,
  });

  // Matte Anti-Slip Alcantara Rider Saddle
  const alcantaraSeat = new THREE.MeshStandardMaterial({
    name: 'Superbike_Alcantara_Saddle',
    color: new THREE.Color('#181a20'),
    metalness: 0.02,
    roughness: 0.92,
    normalMap: textures.trimGrainNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    envMapIntensity: 0.35,
  });

  // Harley-Davidson Vivid Black Deep Mirror Clearcoat Paint
  const harleyVividBlack = new THREE.MeshPhysicalMaterial({
    name: 'Harley_Vivid_Black_Clearcoat',
    color: new THREE.Color('#0c0d10'),
    metalness: 0.28,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    envMapIntensity: 1.85,
  });

  // Harley-Davidson Heritage Racing Orange Accent
  const harleyOrangeAccent = new THREE.MeshPhysicalMaterial({
    name: 'Harley_Racing_Orange',
    color: new THREE.Color('#e85d04'),
    metalness: 0.42,
    roughness: 0.18,
    clearcoat: 0.95,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.5,
  });

  // TrailHawk 700 4x4 ATV High-Impact Gloss Crimson Off-Road Polypropylene Bodywork
  const atvCrimsonPlastic = new THREE.MeshPhysicalMaterial({
    name: 'ATV_Crimson_OffRoad_Plastic',
    color: new THREE.Color('#c8191e'),
    metalness: 0.18,
    roughness: 0.22,
    clearcoat: 0.88,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.38,
  });

  // Powder-Coated Rubicon Red Heavy-Duty Recovery Tow Hooks & Trail Accents
  const rubiconRedTowHook = new THREE.MeshPhysicalMaterial({
    name: 'Rubicon_Red_Tow_Hook',
    color: new THREE.Color('#cf1418'),
    metalness: 0.32,
    roughness: 0.28,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.1,
  });

  // Folded convertible woven black canvas soft-top boot cover
  const convertibleSoftTop = new THREE.MeshStandardMaterial({
    name: 'Convertible_Black_Canvas_Boot',
    color: new THREE.Color('#18191d'),
    metalness: 0.04,
    roughness: 0.88,
    normalMap: textures.trimGrainNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    envMapIntensity: 0.45,
  });

  // Satin dark charcoal leather for open-top convertible sport seats & dual-cowl dash
  const leatherCharcoal = new THREE.MeshStandardMaterial({
    name: 'Interior_Charcoal_Leather',
    color: new THREE.Color('#202227'),
    metalness: 0.06,
    roughness: 0.62,
    normalMap: textures.trimGrainNormal,
    normalScale: new THREE.Vector2(0.14, 0.14),
    envMapIntensity: 0.58,
  });

  // Matte/Satin black trim: grille horizontal slats, rear diffuser, quarter louvers, mirror stalks
  const satinBlackTrim = new THREE.MeshStandardMaterial({
    name: 'Satin_Black_OEM_Trim',
    color: new THREE.Color('#191b1f'),
    metalness: 0.16,
    roughness: 0.62,
    normalMap: textures.trimGrainNormal,
    normalScale: new THREE.Vector2(0.12, 0.12),
    envMapIntensity: 0.85,
  });

  // Gloss black accents: rear taillight panel, headlight housing, door B-pillar cap, handles
  const glossBlackPanel = new THREE.MeshPhysicalMaterial({
    name: 'Gloss_Black_Piano_Trim',
    color: new THREE.Color('#0f1013'),
    metalness: 0.22,
    roughness: 0.14,
    clearcoat: 0.95,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.25,
  });

  // Satin chrome / brushed stainless: window surround trim, grille bezel lip
  const chromeTrim = new THREE.MeshStandardMaterial({
    name: 'Brushed_Chrome_Molding',
    color: new THREE.Color('#d2d6dc'),
    metalness: 0.96,
    roughness: 0.14,
    envMapIntensity: 1.45,
  });

  // Tinted automotive safety glass: deep smoked reflective automotive glass (balanced studio reflections)
  const tintedGlass = new THREE.MeshPhysicalMaterial({
    name: 'Tinted_Automotive_Glass',
    color: new THREE.Color('#080b10'),
    metalness: 0.08,
    roughness: 0.08,
    clearcoat: 0.62,
    clearcoatRoughness: 0.07,
    transparent: true,
    opacity: 0.89,
    depthWrite: false,
    envMapIntensity: 0.78,
    side: THREE.DoubleSide,
  });

  // Dark matte interior tub & door jambs (prevents hollow backfaces when doors open)
  const interiorDark = new THREE.MeshStandardMaterial({
    name: 'Interior_Charcoal_Matte',
    color: new THREE.Color('#15171a'),
    metalness: 0.08,
    roughness: 0.86,
    envMapIntensity: 0.45,
    side: THREE.DoubleSide,
  });

  // Satin matte black forged 5-spoke concave wheel alloy
  const satinWheelAlloy = new THREE.MeshPhysicalMaterial({
    name: 'Satin_Black_Forged_Alloy',
    color: new THREE.Color('#1c1e22'),
    metalness: 0.62,
    roughness: 0.34,
    clearcoat: 0.22,
    clearcoatRoughness: 0.28,
    envMapIntensity: 1.15,
  });

  // Slightly brighter satin outer wheel barrel lip
  const wheelRimLip = new THREE.MeshStandardMaterial({
    name: 'Satin_Wheel_Barrel_Lip',
    color: new THREE.Color('#282b30'),
    metalness: 0.72,
    roughness: 0.26,
    envMapIntensity: 1.25,
  });

  // Performance tire tread
  const tireTread = new THREE.MeshStandardMaterial({
    name: 'Performance_Tire_Tread',
    color: new THREE.Color('#ffffff'),
    map: textures.tireTreadColor,
    bumpMap: textures.tireTreadBump,
    bumpScale: 0.012,
    metalness: 0.02,
    roughness: 0.84,
    envMapIntensity: 0.45,
  });

  // Performance tire sidewall
  const tireSidewall = new THREE.MeshStandardMaterial({
    name: 'Performance_Tire_Sidewall',
    color: new THREE.Color('#ffffff'),
    map: textures.tireSidewallColor,
    bumpMap: textures.tireSidewallBump,
    bumpScale: 0.006,
    metalness: 0.04,
    roughness: 0.74,
    envMapIntensity: 0.55,
  });

  // Cross-drilled steel brake rotor
  const brakeRotor = new THREE.MeshStandardMaterial({
    name: 'Cross_Drilled_Steel_Rotor',
    color: new THREE.Color('#ffffff'),
    map: textures.brakeRotorColor,
    bumpMap: textures.brakeRotorBump,
    bumpScale: 0.004,
    metalness: 0.88,
    roughness: 0.30,
    envMapIntensity: 1.2,
  });

  // Dark anodized gunmetal brake caliper
  const brakeCaliper = new THREE.MeshStandardMaterial({
    name: 'Anodized_Brake_Caliper',
    color: new THREE.Color('#2c3036'),
    metalness: 0.58,
    roughness: 0.36,
    envMapIntensity: 1.0,
  });

  // Gloss crimson Brembo 6-piston brake caliper for Charger Widebody
  const redBrakeCaliper = new THREE.MeshPhysicalMaterial({
    name: 'Crimson_Brembo_Caliper',
    color: new THREE.Color('#c81919'),
    metalness: 0.42,
    roughness: 0.24,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.15,
  });

  // Signature Trackhawk Bright Yellow 6-piston Brembo brake caliper!
  const yellowBrakeCaliper = new THREE.MeshPhysicalMaterial({
    name: 'Trackhawk_Yellow_Brembo_Caliper',
    color: new THREE.Color('#f0b90b'),
    metalness: 0.34,
    roughness: 0.22,
    clearcoat: 0.90,
    clearcoatRoughness: 0.10,
    envMapIntensity: 1.2,
  });

  // Honeycomb lower air intake & hood scoop mesh
  const honeycombGrille = new THREE.MeshStandardMaterial({
    name: 'Honeycomb_Intake_Mesh',
    color: new THREE.Color('#ffffff'),
    map: textures.honeycombColor,
    bumpMap: textures.honeycombBump,
    bumpScale: 0.008,
    metalness: 0.25,
    roughness: 0.55,
    envMapIntensity: 0.7,
  });

  // Crisp pure white LED DRL halo rings (quad front headlights)
  const headlightLed = new THREE.MeshStandardMaterial({
    name: 'Headlight_DRL_White_LED',
    color: new THREE.Color('#ffffff'),
    emissive: new THREE.Color('#eef6ff'),
    emissiveIntensity: 2.6,
    roughness: 0.15,
    metalness: 0.0,
  });

  // Dark optical projector lens inside each headlight ring
  const headlightLens = new THREE.MeshPhysicalMaterial({
    name: 'Headlight_Projector_Lens',
    color: new THREE.Color('#181c22'),
    metalness: 0.2,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.6,
  });

  // Crystal-clear outer polycarbonate headlamp lens cover (flush OEM lens housing glass)
  const clearHeadlampGlass = new THREE.MeshPhysicalMaterial({
    name: 'Clear_Polycarbonate_Headlamp_Cover',
    color: new THREE.Color('#eef4fa'),
    metalness: 0.04,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    envMapIntensity: 1.85,
  });

  // Deep saturated crimson red LED rear taillight halo rings (calibrated for ACES Filmic!)
  const taillightLed = new THREE.MeshStandardMaterial({
    name: 'Taillight_Red_LED',
    color: new THREE.Color('#b80604'),
    emissive: new THREE.Color('#e60502'),
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.0,
    toneMapped: false,
  });

  // Front amber rectangular side-marker reflector
  const amberMarker = new THREE.MeshStandardMaterial({
    name: 'Front_Amber_Side_Marker',
    color: new THREE.Color('#d97706'),
    emissive: new THREE.Color('#b45309'),
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.1,
  });

  // Rear ruby red rectangular side-marker reflector
  const redMarker = new THREE.MeshStandardMaterial({
    name: 'Rear_Red_Side_Marker',
    color: new THREE.Color('#b91c1c'),
    emissive: new THREE.Color('#991b1b'),
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.1,
  });

  // Polished stainless exhaust tip exterior
  const exhaustChrome = new THREE.MeshStandardMaterial({
    name: 'Polished_Exhaust_Tip',
    color: new THREE.Color('#d9dde2'),
    metalness: 0.96,
    roughness: 0.12,
    envMapIntensity: 1.5,
  });

  // Soot-darkened exhaust inner pipe
  const exhaustInner = new THREE.MeshStandardMaterial({
    name: 'Exhaust_Inner_Bore',
    color: new THREE.Color('#0c0d0f'),
    metalness: 0.3,
    roughness: 0.85,
  });

  const lightHaloMap = createLightHaloTexture();

  const allMaterials: THREE.Material[] = [
    bodyPaint,
    chargerBodyPaint,
    durangoBodyPaint,
    mustangBodyPaint,
    mustang06BodyPaint,
    cherokeeBodyPaint,
    trackhawkBodyPaint,
    wranglerBodyPaint,
    fusion08BodyPaint,
    fusionSilverGrille,
    fusionBlueEmblem,
    malibu06BodyPaint,
    malibu18BodyPaint,
    policeWhitePaint,
    policeRedLed,
    policeBlueLed,
    policeLightbarGlass,
    malibuSilverMesh,
    chevyGoldBowtie,
    hardtopMatteBlack,
    rubiconRedTowHook,
    convertibleSoftTop,
    leatherCharcoal,
    satinBlackTrim,
    glossBlackPanel,
    chromeTrim,
    tintedGlass,
    ballisticGlass,
    interiorDark,
    satinWheelAlloy,
    wheelRimLip,
    tireTread,
    tireSidewall,
    brakeRotor,
    brakeCaliper,
    redBrakeCaliper,
    yellowBrakeCaliper,
    honeycombGrille,
    headlightLed,
    headlightLens,
    clearHeadlampGlass,
    taillightLed,
    amberMarker,
    redMarker,
    exhaustChrome,
    exhaustInner,
    swatTacticalBlack,
    brinksSilverArmor,
    brinksRoyalBlue,
    kurokawaBluePaint,
    kurokawaCarbon,
    ohlinsGold,
    titaniumExhaust,
    titaniumBlueTip,
    castAluminum,
    alcantaraSeat,
    harleyVividBlack,
    harleyOrangeAccent,
    atvCrimsonPlastic,
  ];

  let lightsActive = true;
  let nightActive = false;

  const syncLightMaterials = () => {
    const nightBoost = nightActive ? 1.75 : 1.0;
    headlightLed.emissiveIntensity = lightsActive ? 2.6 * nightBoost : 0.08;
    headlightLed.color.set(lightsActive ? '#ffffff' : '#8a929e');
    headlightLed.toneMapped = !lightsActive || !nightActive;

    taillightLed.emissiveIntensity = lightsActive ? (nightActive ? 2.2 : 1.35) : 0.08;
    taillightLed.color.set(lightsActive ? (nightActive ? '#ff1b14' : '#b80604') : '#58100e');

    amberMarker.emissiveIntensity = lightsActive ? (nightActive ? 1.85 : 0.45) : 0.06;
    redMarker.emissiveIntensity = lightsActive ? (nightActive ? 1.85 : 0.45) : 0.06;

    policeRedLed.emissiveIntensity = lightsActive ? (nightActive ? 4.2 : 2.3) : 0.08;
    policeRedLed.color.set(lightsActive ? (nightActive ? '#ff1c1c' : '#e00808') : '#581212');
    policeRedLed.toneMapped = !lightsActive || !nightActive;
    policeBlueLed.emissiveIntensity = lightsActive ? (nightActive ? 4.6 : 2.5) : 0.08;
    policeBlueLed.color.set(lightsActive ? (nightActive ? '#1c88ff' : '#0c54f0') : '#122854');
    policeBlueLed.toneMapped = !lightsActive || !nightActive;
  };

  const setLightsEnabled = (enabled: boolean) => {
    lightsActive = enabled;
    syncLightMaterials();
  };

  const setNightMode = (isNight: boolean) => {
    nightActive = isNight;
    syncLightMaterials();
  };

  return {
    bodyPaint,
    chargerBodyPaint,
    durangoBodyPaint,
    mustangBodyPaint,
    mustang06BodyPaint,
    cherokeeBodyPaint,
    trackhawkBodyPaint,
    wranglerBodyPaint,
    fusion08BodyPaint,
    fusionSilverGrille,
    fusionBlueEmblem,
    malibu06BodyPaint,
    malibu18BodyPaint,
    policeWhitePaint,
    policeRedLed,
    policeBlueLed,
    policeLightbarGlass,
    policeTextures,
    swatTacticalBlack,
    brinksSilverArmor,
    brinksRoyalBlue,
    heavyTruckTextures,
    kurokawaBluePaint,
    kurokawaCarbon,
    ohlinsGold,
    titaniumExhaust,
    titaniumBlueTip,
    castAluminum,
    alcantaraSeat,
    harleyVividBlack,
    harleyOrangeAccent,
    atvCrimsonPlastic,
    motorcycleTextures,
    malibuSilverMesh,
    chevyGoldBowtie,
    hardtopMatteBlack,
    rubiconRedTowHook,
    convertibleSoftTop,
    leatherCharcoal,
    satinBlackTrim,
    glossBlackPanel,
    chromeTrim,
    tintedGlass,
    ballisticGlass,
    interiorDark,
    satinWheelAlloy,
    wheelRimLip,
    tireTread,
    tireSidewall,
    brakeRotor,
    brakeCaliper,
    redBrakeCaliper,
    yellowBrakeCaliper,
    honeycombGrille,
    headlightLed,
    headlightLens,
    clearHeadlampGlass,
    taillightLed,
    amberMarker,
    redMarker,
    exhaustChrome,
    exhaustInner,
    lightHaloMap,
    setLightsEnabled,
    setNightMode,
    dispose: () => {
      lightHaloMap.dispose();
      malibuSilverMeshMap.dispose();
      policeTextures.dispose();
      heavyTruckTextures.dispose();
      motorcycleTextures.dispose();
      for (const m of allMaterials) m.dispose();
    },
  };
}
