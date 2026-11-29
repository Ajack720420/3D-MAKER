import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function configureTexture(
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

export interface CarTextureSet {
  paintFlakeNormal: THREE.CanvasTexture;
  paintFlakeRoughness: THREE.CanvasTexture;
  tireTreadColor: THREE.CanvasTexture;
  tireTreadBump: THREE.CanvasTexture;
  tireSidewallColor: THREE.CanvasTexture;
  tireSidewallBump: THREE.CanvasTexture;
  brakeRotorColor: THREE.CanvasTexture;
  brakeRotorBump: THREE.CanvasTexture;
  honeycombColor: THREE.CanvasTexture;
  honeycombBump: THREE.CanvasTexture;
  trimGrainNormal: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates fine metallic flake tangent-space normal + roughness textures for gunmetal clearcoat car paint.
 */
function createPaintFlakeTextures(maxAniso: number): {
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 256;
  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const rand = mulberry32(42071);
  for (let i = 0; i < size * size; i++) {
    const p = i * 4;
    const isFlake = rand() > 0.62;
    const nx = isFlake ? (rand() - 0.5) * 0.24 : (rand() - 0.5) * 0.04;
    const ny = isFlake ? (rand() - 0.5) * 0.24 : (rand() - 0.5) * 0.04;
    nImg.data[p] = Math.round(128 + nx * 127);
    nImg.data[p + 1] = Math.round(128 + ny * 127);
    nImg.data[p + 2] = 255;
    nImg.data[p + 3] = 255;

    // Subtle metallic flake roughness shimmer (around 0.20 - 0.28)
    const rv = isFlake ? Math.round(48 + rand() * 34) : Math.round(66 + rand() * 14);
    rImg.data[p] = rv;
    rImg.data[p + 1] = rv;
    rImg.data[p + 2] = rv;
    rImg.data[p + 3] = 255;
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    normal: configureTexture(new THREE.CanvasTexture(nCanvas), maxAniso, false, 10, 10),
    roughness: configureTexture(new THREE.CanvasTexture(rCanvas), maxAniso, false, 10, 10),
  };
}

/**
 * Generates high-detail asymmetric performance tire tread color and bump textures.
 */
function createTireTreadTextures(maxAniso: number): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;

  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = w;
  bCanvas.height = h;
  const bCtx = bCanvas.getContext('2d')!;

  // Base vulcanized dark rubber
  cCtx.fillStyle = '#232528';
  cCtx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#d4d4d4';
  bCtx.fillRect(0, 0, w, h);

  // Add fine rubber grain noise
  const rand = mulberry32(9911);
  for (let i = 0; i < 4500; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const s = 1 + rand() * 2;
    cCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    cCtx.fillRect(x, y, s, s);
  }

  // 4 deep circumferential drainage grooves (vertical along V = circumference)
  const grooves = [0.22, 0.39, 0.58, 0.77];
  for (const gx of grooves) {
    const px = gx * w;
    const gw = 20;
    cCtx.fillStyle = '#0e0f11';
    cCtx.fillRect(px - gw * 0.5, 0, gw, h);
    bCtx.fillStyle = '#181818';
    bCtx.fillRect(px - gw * 0.5, 0, gw, h);
  }

  // Angled performance tread sipes & shoulder blocks repeating along circumference
  const rows = 16;
  const step = h / rows;

  const drawSipe = (
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    widthPx: number,
    stroke: string,
  ) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = widthPx;
    ctx.lineCap = 'round';
    for (const dy of [-h, 0, h]) {
      ctx.beginPath();
      ctx.moveTo(x0, y0 + dy);
      ctx.lineTo(x1, y1 + dy);
      ctx.stroke();
    }
  };

  for (let r = 0; r < rows; r++) {
    const y = r * step;
    // Left shoulder angled blocks
    drawSipe(cCtx, 6, y, 0.21 * w, y + step * 0.65, 8, '#101113');
    drawSipe(bCtx, 6, y, 0.21 * w, y + step * 0.65, 9, '#242424');

    // Right shoulder angled blocks
    drawSipe(cCtx, w - 6, y + step * 0.35, 0.79 * w, y + step * 0.95, 8, '#101113');
    drawSipe(bCtx, w - 6, y + step * 0.35, 0.79 * w, y + step * 0.95, 9, '#242424');

    // Center rib crisp diagonal sipes
    drawSipe(cCtx, 0.25 * w, y + step * 0.15, 0.37 * w, y + step * 0.65, 5, '#131416');
    drawSipe(bCtx, 0.25 * w, y + step * 0.15, 0.37 * w, y + step * 0.65, 6, '#363636');

    drawSipe(cCtx, 0.42 * w, y + step * 0.5, 0.55 * w, y + step * 0.1, 4, '#141517');
    drawSipe(bCtx, 0.42 * w, y + step * 0.5, 0.55 * w, y + step * 0.1, 5, '#424242');

    drawSipe(cCtx, 0.61 * w, y + step * 0.2, 0.74 * w, y + step * 0.7, 5, '#131416');
    drawSipe(bCtx, 0.61 * w, y + step * 0.2, 0.74 * w, y + step * 0.7, 6, '#363636');
  }

  return {
    color: configureTexture(new THREE.CanvasTexture(cCanvas), maxAniso, true, 1, 5),
    bump: configureTexture(new THREE.CanvasTexture(bCanvas), maxAniso, false, 1, 5),
  };
}

/**
 * Generates radial tire sidewall texture with subtle molded lettering & shoulder serrations.
 */
function createTireSidewallTextures(maxAniso: number): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const cx = size * 0.5;
  const cy = size * 0.5;

  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  cCtx.fillStyle = '#202226';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle concentric molded sidewall ribs
  for (const r of [190, 212, 232, 242]) {
    cCtx.strokeStyle = 'rgba(255,255,255,0.04)';
    cCtx.lineWidth = 2;
    cCtx.beginPath();
    cCtx.arc(cx, cy, r, 0, Math.PI * 2);
    cCtx.stroke();

    bCtx.strokeStyle = '#a8a8a8';
    bCtx.lineWidth = 2.5;
    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.stroke();
  }

  // Outer shoulder serration notches (visible in the wheel close-up!)
  const notches = 72;
  for (let i = 0; i < notches; i++) {
    const a = (i / notches) * Math.PI * 2;
    const x0 = cx + Math.cos(a) * 234;
    const y0 = cy + Math.sin(a) * 234;
    const x1 = cx + Math.cos(a) * 250;
    const y1 = cy + Math.sin(a) * 250;
    bCtx.strokeStyle = '#4a4a4a';
    bCtx.lineWidth = 3;
    bCtx.beginPath();
    bCtx.moveTo(x0, y0);
    bCtx.lineTo(x1, y1);
    bCtx.stroke();
  }

  // Molded sidewall typography arcs
  const drawArcText = (
    ctx: CanvasRenderingContext2D,
    text: string,
    radius: number,
    startAngle: number,
    fill: string,
  ) => {
    ctx.save();
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = fill;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const step = 0.068;
    for (let i = 0; i < text.length; i++) {
      const a = startAngle + i * step;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      ctx.rotate(a + Math.PI * 0.5);
      ctx.fillText(text[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  };

  drawArcText(cCtx, 'APEX SPORT CUP  315/30 ZR20', 222, -0.8, 'rgba(220,224,230,0.14)');
  drawArcText(bCtx, 'APEX SPORT CUP  315/30 ZR20', 222, -0.8, '#d8d8d8');
  drawArcText(cCtx, 'RADIAL TUBELESS  EXTRA LOAD', 222, Math.PI - 0.8, 'rgba(220,224,230,0.12)');
  drawArcText(bCtx, 'RADIAL TUBELESS  EXTRA LOAD', 222, Math.PI - 0.8, '#d0d0d0');

  return {
    color: configureTexture(new THREE.CanvasTexture(cCanvas), maxAniso, true),
    bump: configureTexture(new THREE.CanvasTexture(bCanvas), maxAniso, false),
  };
}

/**
 * Generates cross-drilled & slotted steel brake rotor textures.
 */
function createBrakeRotorTextures(maxAniso: number): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const cx = size * 0.5;
  const cy = size * 0.5;

  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  cCtx.fillStyle = '#6c7076';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#b4b4b4';
  bCtx.fillRect(0, 0, size, size);

  // Dark inner rotor hat
  cCtx.fillStyle = '#24272c';
  cCtx.beginPath();
  cCtx.arc(cx, cy, 118, 0, Math.PI * 2);
  cCtx.fill();

  // Concentric machined brake pad wear striations
  const rand = mulberry32(5513);
  for (let r = 124; r < 246; r += 1.5) {
    const shade = Math.round(92 + (rand() - 0.5) * 32);
    cCtx.strokeStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    cCtx.lineWidth = 1.2;
    cCtx.beginPath();
    cCtx.arc(cx, cy, r, 0, Math.PI * 2);
    cCtx.stroke();

    const bShade = Math.round(165 + (rand() - 0.5) * 40);
    bCtx.strokeStyle = `rgb(${bShade},${bShade},${bShade})`;
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.stroke();
  }

  // Cross-drilled cooling holes (10 radial sweeps x 3 holes each)
  const spokes = 10;
  for (let i = 0; i < spokes; i++) {
    const baseAngle = (i / spokes) * Math.PI * 2;
    for (let j = 0; j < 3; j++) {
      const rad = 148 + j * 34;
      const ang = baseAngle + j * 0.14;
      const hx = cx + Math.cos(ang) * rad;
      const hy = cy + Math.sin(ang) * rad;

      cCtx.fillStyle = '#121417';
      cCtx.beginPath();
      cCtx.arc(hx, hy, 5.5, 0, Math.PI * 2);
      cCtx.fill();

      bCtx.fillStyle = '#080808';
      bCtx.beginPath();
      bCtx.arc(hx, hy, 6, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  return {
    color: configureTexture(new THREE.CanvasTexture(cCanvas), maxAniso, true),
    bump: configureTexture(new THREE.CanvasTexture(bCanvas), maxAniso, false),
  };
}

/**
 * Generates crisp honeycomb mesh texture for the lower front bumper intakes and twin hood scoop nostrils.
 */
function createHoneycombMeshTextures(maxAniso: number): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  cCtx.fillStyle = '#090a0c';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#121212';
  bCtx.fillRect(0, 0, size, size);

  const hexR = 12;
  const dx = hexR * 1.5;
  const dy = hexR * Math.sqrt(3);

  const drawHex = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const vx = x + Math.cos(a) * r;
      const vy = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.stroke();
  };

  cCtx.strokeStyle = '#25282e';
  cCtx.lineWidth = 3.2;
  bCtx.strokeStyle = '#e6e6e6';
  bCtx.lineWidth = 3.5;

  for (let row = -1; row < size / dy + 2; row++) {
    for (let col = -1; col < size / dx + 2; col++) {
      const x = col * dx;
      const y = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
      drawHex(cCtx, x, y, hexR - 1.2);
      drawHex(bCtx, x, y, hexR - 1.2);
    }
  }

  return {
    color: configureTexture(new THREE.CanvasTexture(cCanvas), maxAniso, true, 5, 2),
    bump: configureTexture(new THREE.CanvasTexture(bCanvas), maxAniso, false, 5, 2),
  };
}

/**
 * Generates subtle stippled polymer grain normal map for matte black OEM trim & rear diffuser.
 */
function createTrimGrainNormalMap(maxAniso: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const rand = mulberry32(7731);

  for (let i = 0; i < size * size; i++) {
    const p = i * 4;
    img.data[p] = Math.round(128 + (rand() - 0.5) * 26);
    img.data[p + 1] = Math.round(128 + (rand() - 0.5) * 26);
    img.data[p + 2] = 255;
    img.data[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return configureTexture(new THREE.CanvasTexture(canvas), maxAniso, false, 14, 14);
}

/**
 * Generates a realistic studio floor contact-shadow alpha map under the chassis and 4 tires.
 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Soft wide ambient bounce shadow under the entire chassis
  const bodyGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 45, w * 0.5, h * 0.5, 240);
  bodyGrad.addColorStop(0, 'rgba(12, 14, 18, 0.72)');
  bodyGrad.addColorStop(0.55, 'rgba(14, 16, 20, 0.48)');
  bodyGrad.addColorStop(0.82, 'rgba(18, 20, 24, 0.14)');
  bodyGrad.addColorStop(1, 'rgba(18, 20, 24, 0.0)');

  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.scale(0.88, 1.92);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 240, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Deep tight contact shadows directly under each of the 4 wide tires
  const tireSpots: Array<[number, number]> = [
    [w * 0.24, h * 0.27],
    [w * 0.76, h * 0.27],
    [w * 0.23, h * 0.73],
    [w * 0.77, h * 0.73],
  ];
  for (const [tx, ty] of tireSpots) {
    const tGrad = ctx.createRadialGradient(tx, ty, 6, tx, ty, 62);
    tGrad.addColorStop(0, 'rgba(6, 7, 10, 0.85)');
    tGrad.addColorStop(0.55, 'rgba(8, 9, 12, 0.45)');
    tGrad.addColorStop(1, 'rgba(8, 9, 12, 0)');
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.ellipse(tx, ty, 52, 74, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createCarTextures(maxAniso: number): CarTextureSet {
  const paint = createPaintFlakeTextures(maxAniso);
  const tread = createTireTreadTextures(maxAniso);
  const sidewall = createTireSidewallTextures(maxAniso);
  const rotor = createBrakeRotorTextures(maxAniso);
  const honeycomb = createHoneycombMeshTextures(maxAniso);
  const trimGrainNormal = createTrimGrainNormalMap(maxAniso);
  const contactShadowMap = createContactShadowTexture();

  const all: THREE.Texture[] = [
    paint.normal,
    paint.roughness,
    tread.color,
    tread.bump,
    sidewall.color,
    sidewall.bump,
    rotor.color,
    rotor.bump,
    honeycomb.color,
    honeycomb.bump,
    trimGrainNormal,
    contactShadowMap,
  ];

  return {
    paintFlakeNormal: paint.normal,
    paintFlakeRoughness: paint.roughness,
    tireTreadColor: tread.color,
    tireTreadBump: tread.bump,
    tireSidewallColor: sidewall.color,
    tireSidewallBump: sidewall.bump,
    brakeRotorColor: rotor.color,
    brakeRotorBump: rotor.bump,
    honeycombColor: honeycomb.color,
    honeycombBump: honeycomb.bump,
    trimGrainNormal,
    contactShadowMap,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
