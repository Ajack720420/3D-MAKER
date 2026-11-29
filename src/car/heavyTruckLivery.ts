import * as THREE from 'three';

export interface HeavyTruckLiveryTextures {
  // Detroit Police SWAT Van procedural graphics
  swatSideFlank: THREE.CanvasTexture;
  swatFrontDoorLeft: THREE.CanvasTexture;
  swatFrontDoorRight: THREE.CanvasTexture;
  swatRearDoorLeft: THREE.CanvasTexture;
  swatRearDoorRight: THREE.CanvasTexture;
  swatHood: THREE.CanvasTexture;
  swatRearDoors: THREE.CanvasTexture;
  swatPlate: THREE.CanvasTexture;

  // Brink's Armored Truck procedural graphics
  brinksVaultMainSide: THREE.CanvasTexture;
  brinksVaultDoor: THREE.CanvasTexture;
  brinksCabDoor: THREE.CanvasTexture;
  brinksRearVault: THREE.CanvasTexture;
  brinksPlate: THREE.CanvasTexture;

  dispose: () => void;
}

const DPD_NAVY = '#0b2559';
const DPD_GOLD = '#d9a72e';
const DPD_GOLD_BRIGHT = '#f2c84b';
const BRINKS_BLUE = '#0c3075';
const BRINKS_BLUE_DARK = '#071d4a';
const BRINKS_SILVER = '#e2e7ee';

function configureTex(canvas: HTMLCanvasElement, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

function drawDpdSwatBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);

  ctx.beginPath();
  ctx.moveTo(0, -r * 1.06);
  ctx.quadraticCurveTo(r * 0.56, -r * 0.90, r * 0.90, -r * 0.62);
  ctx.lineTo(r * 0.78, r * 0.30);
  ctx.quadraticCurveTo(r * 0.45, r * 0.84, 0, r * 1.08);
  ctx.quadraticCurveTo(-r * 0.45, r * 0.84, -r * 0.78, r * 0.30);
  ctx.lineTo(-r * 0.90, -r * 0.62);
  ctx.quadraticCurveTo(-r * 0.56, -r * 0.90, 0, -r * 1.06);
  ctx.closePath();
  ctx.fillStyle = DPD_GOLD_BRIGHT;
  ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.08);
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  ctx.scale(0.84, 0.84);
  ctx.fillStyle = DPD_NAVY;
  ctx.fill();

  // Inner tactical star
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r * 0.36 : r * 0.16;
    const a = -Math.PI * 0.5 + (i * Math.PI) / 5;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad + r * 0.06;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = DPD_GOLD_BRIGHT;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round(r * 0.25)}px "Arial Black", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DETROIT', 0, -r * 0.48);
  ctx.fillStyle = DPD_GOLD_BRIGHT;
  ctx.font = `900 ${Math.round(r * 0.24)}px "Arial Black", sans-serif`;
  ctx.fillText('S.R.T.', 0, r * 0.62);

  ctx.restore();
}

function drawBrinksEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  // Clean crisp Brink's geometric hexagonal security shield emblem in deep navy & metallic silver
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 3;
    const x = Math.cos(a) * size;
    const y = Math.sin(a) * size;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = BRINKS_BLUE;
  ctx.fill();
  ctx.lineWidth = Math.max(4, size * 0.11);
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // Inner bold "B" lock monogram
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round(size * 1.15)}px "Arial Black", Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('B', 0, size * 0.06);
  ctx.restore();
}

function createSwatFrontDoorTex(side: 'left' | 'right', maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Subtle gold tactical pin-stripe
  ctx.fillStyle = DPD_GOLD;
  ctx.fillRect(w * 0.04, h * 0.14, w * 0.92, h * 0.032);
  ctx.fillRect(w * 0.04, h * 0.84, w * 0.92, h * 0.032);

  drawDpdSwatBadge(ctx, w * 0.50, h * 0.44, 112);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(side === 'left' ? 'DETROIT' : 'DETROIT', w * 0.50, h * 0.72);
  ctx.fillStyle = DPD_GOLD_BRIGHT;
  ctx.font = '800 32px "Arial", sans-serif';
  ctx.fillText('POLICE · UNIT 313', w * 0.50, h * 0.80);

  return configureTex(canvas, maxAniso);
}

function createSwatRearDoorTex(maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = DPD_GOLD;
  ctx.fillRect(0, h * 0.14, w, h * 0.032);
  ctx.fillRect(0, h * 0.84, w, h * 0.032);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 900 132px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SWAT', w * 0.50, h * 0.47);

  ctx.fillStyle = DPD_GOLD_BRIGHT;
  ctx.font = '800 34px "Arial", sans-serif';
  ctx.fillText('SPECIAL RESPONSE', w * 0.50, h * 0.72);

  return configureTex(canvas, maxAniso);
}

function createSwatSideFlankTex(maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Crisp tactical navy & gold reflective flank band with generous safe margins (zero clipping!)
  ctx.fillStyle = DPD_NAVY;
  ctx.fillRect(w * 0.04, h * 0.18, w * 0.92, h * 0.60);
  ctx.fillStyle = DPD_GOLD;
  ctx.fillRect(w * 0.04, h * 0.13, w * 0.92, h * 0.045);
  ctx.fillRect(w * 0.04, h * 0.78, w * 0.92, h * 0.05);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 900 86px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DETROIT POLICE', w * 0.50, h * 0.40);

  ctx.fillStyle = DPD_GOLD_BRIGHT;
  ctx.font = '900 42px "Arial Black", sans-serif';
  ctx.fillText('SPECIAL RESPONSE TEAM · 911', w * 0.50, h * 0.64);

  return configureTex(canvas, maxAniso);
}

function createSwatHoodTex(maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = DPD_GOLD;
  ctx.fillRect(w * 0.14, h * 0.54, w * 0.72, h * 0.04);
  ctx.fillRect(w * 0.14, h * 0.88, w * 0.72, h * 0.04);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 124px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SWAT', w * 0.50, h * 0.72);

  drawDpdSwatBadge(ctx, w * 0.50, h * 0.27, 102);

  return configureTex(canvas, maxAniso);
}

function createSwatRearDoorsTex(maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = DPD_NAVY;
  ctx.fillRect(w * 0.06, h * 0.14, w * 0.88, h * 0.42);
  ctx.fillStyle = DPD_GOLD;
  ctx.fillRect(w * 0.06, h * 0.56, w * 0.88, h * 0.055);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 78px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DETROIT POLICE', w * 0.50, h * 0.29);

  ctx.fillStyle = DPD_GOLD_BRIGHT;
  ctx.font = 'italic 900 84px "Arial Black", Impact, sans-serif';
  ctx.fillText('S.W.A.T.', w * 0.50, h * 0.46);

  ctx.fillStyle = '#e5e7eb';
  ctx.font = '800 38px "Arial", sans-serif';
  ctx.fillText('RESCUE UNIT 313 · STAY BACK', w * 0.50, h * 0.76);

  return configureTex(canvas, maxAniso);
}

function createPlateTex(
  topLabel: string,
  code: string,
  bottomLabel: string,
  accentColor: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f3f6fa';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, w, h * 0.26);
  ctx.fillStyle = DPD_GOLD;
  ctx.fillRect(0, h * 0.26, w, h * 0.045);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 36px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(topLabel, w * 0.50, h * 0.13);

  ctx.fillStyle = '#0d1b38';
  const codeFontPx = code.length >= 7 ? 78 : 92;
  ctx.font = `900 ${codeFontPx}px "Arial Black", Impact, sans-serif`;
  ctx.fillText(code, w * 0.50, h * 0.60);

  ctx.fillStyle = '#334155';
  ctx.font = '700 24px "Arial", sans-serif';
  ctx.fillText(bottomLabel, w * 0.50, h * 0.89);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  return configureTex(canvas, maxAniso);
}

function createBrinksVaultMainSideTex(maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Iconic Brink's Royal Navy Blue top header band + bold lower accent stripe!
  ctx.fillStyle = BRINKS_BLUE;
  ctx.fillRect(0, h * 0.05, w, h * 0.10);
  ctx.fillRect(0, h * 0.78, w, h * 0.15);

  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, h * 0.74, w, h * 0.025);

  // Geometric Brink's Security Emblem + Properly Padded "BRINK'S" wordmark (zero edge clipping!)
  drawBrinksEmblem(ctx, w * 0.14, h * 0.45, 70);

  ctx.fillStyle = BRINKS_BLUE_DARK;
  ctx.font = '900 132px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText("BRINK'S", w * 0.24, h * 0.43);

  ctx.fillStyle = '#1e293b';
  ctx.font = '800 29px "Arial", sans-serif';
  ctx.fillText('ARMORED SECURITY · CASH-IN-TRANSIT', w * 0.245, h * 0.61);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "Arial", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TRUSTED GLOBAL SECURITY · UNIT 408', w * 0.50, h * 0.855);

  return configureTex(canvas, maxAniso);
}

function createBrinksVaultDoorTex(maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Continuous matching Brink's navy blue stripes aligned seamlessly across the vault side door!
  ctx.fillStyle = BRINKS_BLUE;
  ctx.fillRect(0, h * 0.05, w, h * 0.10);
  ctx.fillRect(0, h * 0.78, w, h * 0.15);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, h * 0.74, w, h * 0.025);

  ctx.fillStyle = BRINKS_BLUE_DARK;
  ctx.font = '900 54px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ARMORED', w * 0.50, h * 0.54);

  ctx.fillStyle = '#475569';
  ctx.font = '700 28px "Arial", sans-serif';
  ctx.fillText('TIME-DELAY LOCK', w * 0.50, h * 0.64);

  return configureTex(canvas, maxAniso);
}

function createBrinksCabDoorTex(maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Classic Brink's cab door blue accent band + shield emblem + USDOT number
  ctx.fillStyle = BRINKS_BLUE;
  ctx.fillRect(w * 0.04, h * 0.14, w * 0.92, h * 0.20);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 66px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText("BRINK'S", w * 0.50, h * 0.245);

  ctx.fillStyle = '#1e293b';
  ctx.font = '800 32px "Arial", sans-serif';
  ctx.fillText('DETROIT BRANCH', w * 0.50, h * 0.52);
  ctx.fillStyle = '#475569';
  ctx.font = '700 26px "Arial", sans-serif';
  ctx.fillText('USDOT 085432 · #408', w * 0.50, h * 0.64);

  // Subtle metallic silver lower trim rule
  ctx.fillStyle = BRINKS_SILVER;
  ctx.fillRect(w * 0.04, h * 0.78, w * 0.92, h * 0.05);

  return configureTex(canvas, maxAniso);
}

function createBrinksRearVaultTex(maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = BRINKS_BLUE;
  ctx.fillRect(w * 0.05, h * 0.12, w * 0.90, h * 0.44);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 132px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText("BRINK'S", w * 0.50, h * 0.34);

  ctx.fillStyle = BRINKS_BLUE_DARK;
  ctx.font = '800 36px "Arial", sans-serif';
  ctx.fillText('CAUTION · VEHICLE MAKES FREQUENT STOPS', w * 0.50, h * 0.68);

  ctx.fillStyle = '#b91c1c';
  ctx.font = '800 30px "Arial", sans-serif';
  ctx.fillText('GPS TRACKED · TIME-DELAY SECURITY VAULT', w * 0.50, h * 0.80);

  return configureTex(canvas, maxAniso);
}

export function createHeavyTruckTextures(maxAniso = 4): HeavyTruckLiveryTextures {
  const swatSideFlank = createSwatSideFlankTex(maxAniso);
  const swatFrontDoorLeft = createSwatFrontDoorTex('left', maxAniso);
  const swatFrontDoorRight = createSwatFrontDoorTex('right', maxAniso);
  const swatRearDoorLeft = createSwatRearDoorTex(maxAniso);
  const swatRearDoorRight = createSwatRearDoorTex(maxAniso);
  const swatHood = createSwatHoodTex(maxAniso);
  const swatRearDoors = createSwatRearDoorsTex(maxAniso);
  const swatPlate = createPlateTex('MICHIGAN', 'DPD SWAT', 'SPECIAL RESPONSE', DPD_NAVY, maxAniso);

  const brinksVaultMainSide = createBrinksVaultMainSideTex(maxAniso);
  const brinksVaultDoor = createBrinksVaultDoorTex(maxAniso);
  const brinksCabDoor = createBrinksCabDoorTex(maxAniso);
  const brinksRearVault = createBrinksRearVaultTex(maxAniso);
  const brinksPlate = createPlateTex('MICHIGAN', 'BRK 408', 'COMMERCIAL ARMORED', BRINKS_BLUE, maxAniso);

  const all = [
    swatSideFlank,
    swatFrontDoorLeft,
    swatFrontDoorRight,
    swatRearDoorLeft,
    swatRearDoorRight,
    swatHood,
    swatRearDoors,
    swatPlate,
    brinksVaultMainSide,
    brinksVaultDoor,
    brinksCabDoor,
    brinksRearVault,
    brinksPlate,
  ];

  return {
    swatSideFlank,
    swatFrontDoorLeft,
    swatFrontDoorRight,
    swatRearDoorLeft,
    swatRearDoorRight,
    swatHood,
    swatRearDoors,
    swatPlate,
    brinksVaultMainSide,
    brinksVaultDoor,
    brinksCabDoor,
    brinksRearVault,
    brinksPlate,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
