import * as THREE from 'three';

export interface DetroitPoliceTextures {
  frontDoorLeft: THREE.CanvasTexture;
  frontDoorRight: THREE.CanvasTexture;
  rearDoorLeft: THREE.CanvasTexture;
  rearDoorRight: THREE.CanvasTexture;
  rearQuarterLeft: THREE.CanvasTexture;
  rearQuarterRight: THREE.CanvasTexture;
  frontFenderLeft: THREE.CanvasTexture;
  frontFenderRight: THREE.CanvasTexture;
  hoodDecal: THREE.CanvasTexture;
  roofNumber: THREE.CanvasTexture;
  rearTrunkDecal: THREE.CanvasTexture;
  rearChevronStrip: THREE.CanvasTexture;
  michiganPlate: THREE.CanvasTexture;
  mdtScreen: THREE.CanvasTexture;
  dispose: () => void;
}

const DPD_NAVY = '#0b2559';
const DPD_NAVY_DEEP = '#07183c';
const DPD_GOLD = '#d9a72e';
const DPD_GOLD_BRIGHT = '#f5d26b';
const DPD_WHITE = '#f6f8fc';

function configureTex(canvas: HTMLCanvasElement, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Draws a crisp authentic Detroit Police Department gold-and-navy shield crest emblem.
 */
function drawDpdShieldCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer gold heraldic police shield silhouette
  ctx.beginPath();
  ctx.moveTo(0, -radius * 1.06);
  ctx.quadraticCurveTo(radius * 0.45, -radius * 0.92, radius * 0.88, -radius * 0.68);
  ctx.quadraticCurveTo(radius * 0.95, 0.12 * radius, 0, radius * 1.08);
  ctx.quadraticCurveTo(-radius * 0.95, 0.12 * radius, -radius * 0.88, -radius * 0.68);
  ctx.quadraticCurveTo(-radius * 0.45, -radius * 0.92, 0, -radius * 1.06);
  ctx.closePath();

  const goldGrad = ctx.createLinearGradient(0, -radius, 0, radius);
  goldGrad.addColorStop(0, DPD_GOLD_BRIGHT);
  goldGrad.addColorStop(0.55, DPD_GOLD);
  goldGrad.addColorStop(1, '#a97a16');
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.lineWidth = Math.max(3, radius * 0.07);
  ctx.strokeStyle = DPD_NAVY_DEEP;
  ctx.stroke();

  // Inner navy enamel shield core
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.86);
  ctx.quadraticCurveTo(radius * 0.36, -radius * 0.74, radius * 0.70, -radius * 0.54);
  ctx.quadraticCurveTo(radius * 0.74, 0.10 * radius, 0, radius * 0.86);
  ctx.quadraticCurveTo(-radius * 0.74, 0.10 * radius, -radius * 0.70, -radius * 0.54);
  ctx.quadraticCurveTo(-radius * 0.36, -radius * 0.74, 0, -radius * 0.86);
  ctx.closePath();
  ctx.fillStyle = DPD_NAVY;
  ctx.fill();

  // Inner gold circular seal ring
  ctx.beginPath();
  ctx.arc(0, 0.04 * radius, radius * 0.36, 0, Math.PI * 2);
  ctx.fillStyle = DPD_GOLD;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0.04 * radius, radius * 0.27, 0, Math.PI * 2);
  ctx.fillStyle = DPD_NAVY_DEEP;
  ctx.fill();

  // Crisp 5-point gold center badge star
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius * 0.22 : radius * 0.095;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * r;
    const y = 0.04 * radius + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = DPD_GOLD_BRIGHT;
  ctx.fill();

  // Top "DETROIT" and bottom "POLICE" micro-ribbons inside badge
  ctx.fillStyle = DPD_GOLD_BRIGHT;
  ctx.font = `900 ${Math.round(radius * 0.22)}px "Arial Black", Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DETROIT', 0, -radius * 0.52);
  ctx.fillText('POLICE', 0, radius * 0.58);

  ctx.restore();
}

/**
 * Draws the shared bold Navy Blue + Metallic Gold Detroit Police speed stripe band across a door canvas.
 */
function drawDoorSpeedStripe(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Upper slim gold pinstripe
  ctx.fillStyle = DPD_GOLD;
  ctx.fillRect(0, h * 0.14, w, h * 0.042);

  // Main commanding Detroit Police Navy Blue door band
  const bandGrad = ctx.createLinearGradient(0, h * 0.20, 0, h * 0.66);
  bandGrad.addColorStop(0, '#10347a');
  bandGrad.addColorStop(0.5, DPD_NAVY);
  bandGrad.addColorStop(1, DPD_NAVY_DEEP);
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, h * 0.20, w, h * 0.45);

  // Lower metallic gold accent stripe + thin navy anchor rule
  const goldGrad = ctx.createLinearGradient(0, h * 0.67, 0, h * 0.76);
  goldGrad.addColorStop(0, DPD_GOLD_BRIGHT);
  goldGrad.addColorStop(1, DPD_GOLD);
  ctx.fillStyle = goldGrad;
  ctx.fillRect(0, h * 0.67, w, h * 0.095);

  ctx.fillStyle = DPD_NAVY;
  ctx.fillRect(0, h * 0.785, w, h * 0.036);
}

function createFrontDoorTexture(side: 'left' | 'right', maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  drawDoorSpeedStripe(ctx, w, h);

  if (side === 'left') {
    // Driver side (+X): Left edge = Front (+Z), Right edge = Rear (-Z)
    // Shield crest sits toward front (left), followed by bold "DETROIT" flowing into rear door's "POLICE"
    drawDpdShieldCrest(ctx, w * 0.20, h * 0.44, h * 0.30);

    ctx.fillStyle = DPD_WHITE;
    ctx.font = 'italic 900 132px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('DETROIT', w * 0.355, h * 0.435);

    ctx.fillStyle = DPD_NAVY_DEEP;
    ctx.font = '700 34px "Arial", sans-serif';
    ctx.fillText('PRECINCT 09 · UNIT 313', w * 0.365, h * 0.90);
  } else {
    // Passenger side (-X): Left edge = Rear (-Z), Right edge = Front (+Z)
    // Rear door reads "DETROIT" -> Front door continues with bold "POLICE" + Shield crest near front (right)!
    ctx.fillStyle = DPD_WHITE;
    ctx.font = 'italic 900 132px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLICE', w * 0.645, h * 0.435);

    drawDpdShieldCrest(ctx, w * 0.80, h * 0.44, h * 0.30);

    ctx.fillStyle = DPD_NAVY_DEEP;
    ctx.font = '700 34px "Arial", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('PRECINCT 09 · UNIT 313', w * 0.635, h * 0.90);
  }

  return configureTex(canvas, maxAniso);
}

function createRearDoorTexture(side: 'left' | 'right', maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  drawDoorSpeedStripe(ctx, w, h);

  ctx.fillStyle = DPD_WHITE;
  ctx.font = 'italic 900 138px "Arial Black", Impact, sans-serif';
  ctx.textBaseline = 'middle';

  if (side === 'left') {
    // Driver side (+X): Left edge = Front (B-pillar seam), continues "DETROIT" -> "POLICE"
    ctx.textAlign = 'left';
    ctx.fillText('POLICE', w * 0.07, h * 0.435);

    ctx.fillStyle = DPD_NAVY_DEEP;
    ctx.font = 'italic 800 36px "Arial", sans-serif';
    ctx.fillText('TO PROTECT & SERVE', w * 0.08, h * 0.90);
  } else {
    // Passenger side (-X): Right edge = Front (B-pillar seam), leads into front door's "POLICE"
    ctx.textAlign = 'right';
    ctx.fillText('DETROIT', w * 0.93, h * 0.435);

    ctx.fillStyle = DPD_NAVY_DEEP;
    ctx.font = 'italic 800 36px "Arial", sans-serif';
    ctx.fillText('TO PROTECT & SERVE', w * 0.92, h * 0.90);
  }

  return configureTex(canvas, maxAniso);
}

function createRearQuarterTexture(side: 'left' | 'right', maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Slept speed accent spear + high-visibility "911" & "EMERGENCY"
  ctx.fillStyle = DPD_NAVY;
  ctx.beginPath();
  if (side === 'left') {
    ctx.moveTo(0, h * 0.18);
    ctx.lineTo(w * 0.92, h * 0.18);
    ctx.lineTo(w * 0.84, h * 0.78);
    ctx.lineTo(0, h * 0.78);
  } else {
    ctx.moveTo(w, h * 0.18);
    ctx.lineTo(w * 0.08, h * 0.18);
    ctx.lineTo(w * 0.16, h * 0.78);
    ctx.lineTo(w, h * 0.78);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = DPD_GOLD;
  ctx.fillRect(side === 'left' ? 0 : w * 0.14, h * 0.78, w * 0.86, h * 0.13);

  ctx.fillStyle = DPD_GOLD_BRIGHT;
  ctx.font = 'italic 900 112px "Arial Black", Impact, sans-serif';
  ctx.textBaseline = 'middle';
  if (side === 'left') {
    ctx.textAlign = 'left';
    ctx.fillText('911', w * 0.08, h * 0.49);
    ctx.fillStyle = DPD_WHITE;
    ctx.font = '800 50px "Arial", sans-serif';
    ctx.fillText('EMERGENCY', w * 0.36, h * 0.49);
  } else {
    ctx.textAlign = 'right';
    ctx.fillText('911', w * 0.92, h * 0.49);
    ctx.fillStyle = DPD_WHITE;
    ctx.font = '800 50px "Arial", sans-serif';
    ctx.fillText('EMERGENCY', w * 0.64, h * 0.49);
  }

  return configureTex(canvas, maxAniso);
}

function createFrontFenderTexture(side: 'left' | 'right', maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Sleek front fender navy/gold unit callout badge ("DPD · 313")
  ctx.fillStyle = DPD_NAVY;
  ctx.fillRect(w * 0.08, h * 0.24, w * 0.84, h * 0.48);
  ctx.fillStyle = DPD_GOLD;
  ctx.fillRect(w * 0.08, h * 0.72, w * 0.84, h * 0.12);

  ctx.fillStyle = DPD_WHITE;
  ctx.font = 'italic 900 66px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(side === 'left' ? 'DPD 313' : 'DPD 313', w * 0.5, h * 0.49);

  return configureTex(canvas, maxAniso);
}

function createHoodDecalTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Subtle crisp Navy & Gold front hood speed accent bars + bold "POLICE"
  ctx.fillStyle = DPD_NAVY;
  ctx.fillRect(w * 0.14, h * 0.58, w * 0.72, h * 0.28);
  ctx.fillStyle = DPD_GOLD;
  ctx.fillRect(w * 0.14, h * 0.52, w * 0.72, h * 0.05);
  ctx.fillRect(w * 0.14, h * 0.86, w * 0.72, h * 0.05);

  ctx.fillStyle = DPD_WHITE;
  ctx.font = '900 108px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('POLICE', w * 0.5, h * 0.725);

  // Small DPD shield crest centered cleanly above the hood lettering
  drawDpdShieldCrest(ctx, w * 0.5, h * 0.26, h * 0.20);

  return configureTex(canvas, maxAniso);
}

function createRoofNumberTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Bold high-visibility aerial roof unit ID for helicopter dispatch
  ctx.fillStyle = DPD_NAVY_DEEP;
  ctx.font = '900 220px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('313', w * 0.5, h * 0.54);

  ctx.fillStyle = DPD_NAVY;
  ctx.font = '900 64px "Arial Black", sans-serif';
  ctx.fillText('DETROIT POLICE', w * 0.5, h * 0.19);

  return configureTex(canvas, maxAniso);
}

function createRearTrunkDecalTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = DPD_NAVY;
  ctx.fillRect(w * 0.05, h * 0.10, w * 0.90, h * 0.68);
  ctx.fillStyle = DPD_GOLD;
  ctx.fillRect(w * 0.05, h * 0.78, w * 0.90, h * 0.13);

  ctx.save();
  ctx.translate(w * 0.5, h * 0.45);
  ctx.scale(0.66, 1.0);
  ctx.fillStyle = DPD_WHITE;
  ctx.font = 'italic 900 116px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DETROIT POLICE', 0, 0);
  ctx.restore();

  return configureTex(canvas, maxAniso);
}

function createRearChevronStripTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Clean uniform 45-degree diagonal Navy & Reflective Gold safety chevron stripes
  // Slants upward from left (u=0, outer corner) toward right (u=1, center plate) so left/right mirror into / / /  [PLATE]  \ \ \!
  ctx.fillStyle = DPD_NAVY;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = DPD_GOLD_BRIGHT;
  const stripeW = 46;
  for (let x = -h; x < w + h; x += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x + stripeW, h);
    ctx.lineTo(x + stripeW + h * 0.85, 0);
    ctx.lineTo(x + h * 0.85, 0);
    ctx.closePath();
    ctx.fill();
  }

  return configureTex(canvas, maxAniso);
}

function createMichiganPlateTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2f5fa';
  ctx.fillRect(0, 0, w, h);

  // Classic Michigan Municipal Police top blue banner & gold accent rule
  ctx.fillStyle = DPD_NAVY;
  ctx.fillRect(0, 0, w, h * 0.25);
  ctx.fillStyle = DPD_GOLD;
  ctx.fillRect(0, h * 0.25, w, h * 0.045);

  ctx.strokeStyle = DPD_NAVY_DEEP;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  ctx.fillStyle = DPD_WHITE;
  ctx.font = '800 34px "Arial", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MICHIGAN', w * 0.5, h * 0.13);

  ctx.fillStyle = DPD_NAVY_DEEP;
  ctx.font = '900 104px "Arial Black", Impact, sans-serif';
  ctx.fillText('DPD 313', w * 0.5, h * 0.58);

  ctx.fillStyle = DPD_NAVY;
  ctx.font = '800 28px "Arial", sans-serif';
  ctx.fillText('MUNICIPAL · POLICE', w * 0.5, h * 0.86);

  return configureTex(canvas, maxAniso);
}

function createMdtScreenTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#071326';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#0f3068';
  ctx.fillRect(0, 0, w, 52);

  ctx.fillStyle = '#5eead4';
  ctx.font = '700 22px monospace';
  ctx.fillText('DPD CAD · UNIT 313 · PRECINCT 9', 18, 33);

  ctx.fillStyle = '#93c5fd';
  ctx.font = '600 20px monospace';
  ctx.fillText('STATUS: ACTIVE PATROL', 20, 96);
  ctx.fillText('SECTOR: DOWNTOWN DETROIT', 20, 132);
  ctx.fillText('RADAR:  STANDBY  [00 MPH]', 20, 168);

  ctx.fillStyle = '#facc15';
  ctx.fillText('DISPATCH: CODE 3 READY', 20, 224);

  // Subtle tactical mini-grid box on bottom right
  ctx.strokeStyle = '#1e40af';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 250, 472, 48);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(28, 258, 120, 32);

  return configureTex(canvas, maxAniso);
}

export function createDetroitPoliceTextures(maxAniso = 4): DetroitPoliceTextures {
  const frontDoorLeft = createFrontDoorTexture('left', maxAniso);
  const frontDoorRight = createFrontDoorTexture('right', maxAniso);
  const rearDoorLeft = createRearDoorTexture('left', maxAniso);
  const rearDoorRight = createRearDoorTexture('right', maxAniso);
  const rearQuarterLeft = createRearQuarterTexture('left', maxAniso);
  const rearQuarterRight = createRearQuarterTexture('right', maxAniso);
  const frontFenderLeft = createFrontFenderTexture('left', maxAniso);
  const frontFenderRight = createFrontFenderTexture('right', maxAniso);
  const hoodDecal = createHoodDecalTexture(maxAniso);
  const roofNumber = createRoofNumberTexture(maxAniso);
  const rearTrunkDecal = createRearTrunkDecalTexture(maxAniso);
  const rearChevronStrip = createRearChevronStripTexture(maxAniso);
  const michiganPlate = createMichiganPlateTexture(maxAniso);
  const mdtScreen = createMdtScreenTexture(maxAniso);

  const all = [
    frontDoorLeft,
    frontDoorRight,
    rearDoorLeft,
    rearDoorRight,
    rearQuarterLeft,
    rearQuarterRight,
    frontFenderLeft,
    frontFenderRight,
    hoodDecal,
    roofNumber,
    rearTrunkDecal,
    rearChevronStrip,
    michiganPlate,
    mdtScreen,
  ];

  return {
    frontDoorLeft,
    frontDoorRight,
    rearDoorLeft,
    rearDoorRight,
    rearQuarterLeft,
    rearQuarterRight,
    frontFenderLeft,
    frontFenderRight,
    hoodDecal,
    roofNumber,
    rearTrunkDecal,
    rearChevronStrip,
    michiganPlate,
    mdtScreen,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
