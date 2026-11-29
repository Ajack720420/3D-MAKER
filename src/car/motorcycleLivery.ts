import * as THREE from 'three';

export interface MotorcycleTextures {
  fairingSideTex: THREE.CanvasTexture;
  tftDashTex: THREE.CanvasTexture;
  jpPlateTex: THREE.CanvasTexture;
  carbonWeaveTex: THREE.CanvasTexture;
  motoContactShadowTex: THREE.CanvasTexture;
  harleyTankTex: THREE.CanvasTexture;
  harleySpeedoTex: THREE.CanvasTexture;
  harleyPlateTex: THREE.CanvasTexture;
  atvGraphicTex: THREE.CanvasTexture;
  atvContactShadowTex: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeColorTex(canvas: HTMLCanvasElement, maxAniso: number, repeat?: [number, number]): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates crisp Japanese Factory Racing Superbike fairing graphic:
 * "KUROKAWA / R1000RR / クロカワ" with razor-sharp white & electric crimson racing slash accents.
 */
function createKurokawaFairingTex(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.clearRect(0, 0, 1024, 512);

  // Diagonal futuristic Japanese racing speed slash (Pearl White + Electric Crimson)
  ctx.save();
  ctx.fillStyle = '#f3f6fb';
  ctx.beginPath();
  ctx.moveTo(110, 390);
  ctx.lineTo(890, 130);
  ctx.lineTo(930, 185);
  ctx.lineTo(150, 440);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e6192e';
  ctx.beginPath();
  ctx.moveTo(135, 435);
  ctx.lineTo(915, 178);
  ctx.lineTo(930, 206);
  ctx.lineTo(152, 462);
  ctx.closePath();
  ctx.fill();

  // Sharp cyan-electric pinstripe accent
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(100, 376);
  ctx.lineTo(875, 118);
  ctx.lineTo(883, 128);
  ctx.lineTo(108, 386);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Bold Italic Japanese Superbike Marque Title: KUROKAWA
  ctx.save();
  ctx.translate(490, 220);
  ctx.rotate(-0.24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 900 92px "Inter", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KUROKAWA', 0, 0);

  // Subtitle: R1000RR · FACTORY RACING
  ctx.fillStyle = '#e6192e';
  ctx.font = 'italic 900 44px "Inter", "Arial Black", sans-serif';
  ctx.fillText('R1000RR', -115, 76);

  ctx.fillStyle = '#dbe4f5';
  ctx.font = '700 32px "Inter", sans-serif';
  ctx.fillText('クロカワ · 999cc', 115, 76);
  ctx.restore();

  return finalizeColorTex(c, maxAniso);
}

/**
 * Generates glowing full-color MotoGP-style TFT Digital Superbike Instrument Cluster!
 */
function createTftDashTex(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#070a10';
  ctx.fillRect(0, 0, 512, 256);

  // Outer subtle bezel border
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 240);

  // Segmented RPM Bar Graph sweeping across top (cyan -> amber -> redline 14,500 RPM!)
  const segments = 24;
  for (let i = 0; i < segments; i++) {
    const x = 32 + i * 18.8;
    const h = 18 + Math.min(26, i * 1.3);
    const y = 66 - h;
    if (i < 13) ctx.fillStyle = '#22d3ee';
    else if (i < 18) ctx.fillStyle = '#f59e0b';
    else ctx.fillStyle = '#ef4444';
    ctx.globalAlpha = i < 15 ? 0.95 : 0.30;
    ctx.fillRect(x, y, 13, h);
  }
  ctx.globalAlpha = 1.0;

  // Center Gear Indicator Box ("N" in vivid emerald green)
  ctx.fillStyle = '#111827';
  ctx.fillRect(36, 92, 92, 126);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 92, 92, 126);
  ctx.fillStyle = '#10b981';
  ctx.font = '900 84px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 82, 158);

  // Center Digital Speed Readout ("000 km/h")
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 88px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('000', 262, 148);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 22px sans-serif';
  ctx.fillText('KM/H', 262, 204);

  // Right Telemetry Block: TRACK MODE / TCS / TEMP
  ctx.fillStyle = '#e6192e';
  ctx.fillRect(378, 92, 102, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px sans-serif';
  ctx.fillText('TRACK', 429, 110);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 19px monospace';
  ctx.fillText('TCS  1', 429, 152);
  ctx.fillText('QS  ON', 429, 180);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('82°C', 429, 208);

  return finalizeColorTex(c, maxAniso);
}

/**
 * Generates an authentic modern Japanese Motorcycle License Plate (white with forest-green border & kanji/kana).
 */
function createJapaneseBikePlateTex(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(384, 256);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 384, 256);

  // Authentic green Japanese motorcycle plate border (251cc+ class)
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 364, 236);

  // Top Prefecture & Class code ("品川 C 100")
  ctx.fillStyle = '#15803d';
  ctx.font = '800 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('品川  R10', 192, 68);

  // Left hiragana + large registration number ("く  10-00")
  ctx.font = '900 42px sans-serif';
  ctx.fillText('く', 56, 168);

  ctx.font = '900 84px monospace';
  ctx.fillText('10-00', 216, 166);

  return finalizeColorTex(c, maxAniso);
}

/**
 * Generates crisp 2x2 diagonal twill carbon-fiber weave albedo texture for winglets, belly pan & exhaust cap.
 */
function createCarbonWeaveTex(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#111318';
  ctx.fillRect(0, 0, 128, 128);

  const cell = 16;
  for (let y = 0; y < 128; y += cell) {
    for (let x = 0; x < 128; x += cell) {
      const idx = ((x / cell) + (y / cell)) % 4;
      const bright = idx === 0 || idx === 1;
      const grad = ctx.createLinearGradient(x, y, x + cell, y + cell);
      if (bright) {
        grad.addColorStop(0, '#2a2f3a');
        grad.addColorStop(0.5, '#3b4250');
        grad.addColorStop(1, '#1d2028');
      } else {
        grad.addColorStop(0, '#12151b');
        grad.addColorStop(0.5, '#1e232c');
        grad.addColorStop(1, '#0d0f14');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, cell - 1, cell - 1);
    }
  }

  return finalizeColorTex(c, maxAniso, [6, 6]);
}

/**
 * Generates a clean single-track motorcycle ground contact shadow (strictly inline front + rear
 * tire ovals + soft central under-chassis shadow, with ZERO 4-wheel side shadow blobs!).
 */
function createMotoContactShadowTex(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.clearRect(0, 0, 256, 512);

  // Soft elongated central bike chassis ambient shadow
  const bodyGrad = ctx.createRadialGradient(128, 256, 12, 128, 256, 118);
  bodyGrad.addColorStop(0, 'rgba(10, 12, 16, 0.44)');
  bodyGrad.addColorStop(0.55, 'rgba(10, 12, 16, 0.22)');
  bodyGrad.addColorStop(1, 'rgba(10, 12, 16, 0.0)');
  ctx.save();
  ctx.translate(128, 256);
  ctx.scale(0.55, 1.78);
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.restore();

  // Tight dark inline tire contact patches at rear (y=112) & front (y=400)
  for (const [cy, rx, ry] of [
    [110, 32, 74],
    [402, 26, 68],
  ] as const) {
    ctx.save();
    ctx.translate(128, cy);
    ctx.scale(rx / 64, ry / 64);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 64);
    g.addColorStop(0, 'rgba(5, 7, 10, 0.72)');
    g.addColorStop(0.45, 'rgba(8, 10, 14, 0.36)');
    g.addColorStop(1, 'rgba(10, 12, 16, 0.0)');
    ctx.beginPath();
    ctx.arc(0, 0, 64, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates classic Harley-Davidson Vivid Black teardrop tank racing emblem graphic:
 * Iconic Orange/Gold horizontal bar-and-shield heritage stripe + bold "HARLEY-DAVIDSON" lettering.
 */
function createHarleyTankTex(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 384);
  ctx.clearRect(0, 0, 1024, 384);

  // Classic heritage orange & cream speed bar behind badge
  ctx.fillStyle = '#e85d04';
  ctx.fillRect(72, 162, 880, 62);
  ctx.fillStyle = '#f8f4e8';
  ctx.fillRect(72, 148, 880, 9);
  ctx.fillRect(72, 229, 880, 9);

  // Dark enamel center crest shield pill
  ctx.fillStyle = '#0d0e12';
  ctx.strokeStyle = '#d4a64a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(110, 128, 804, 128, 22);
  ctx.fill();
  ctx.stroke();

  // Bold metallic gold/white "HARLEY-DAVIDSON" wordmark
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 72px "Arial Black", "Impact", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HARLEY-DAVIDSON', 512, 184);

  // Heritage sub-text
  ctx.fillStyle = '#f59e0b';
  ctx.font = '800 26px "Arial", sans-serif';
  ctx.fillText('MILWAUKEE · 114 CUBIC INCH', 512, 232);

  return finalizeColorTex(c, maxAniso);
}

/**
 * Generates classic chrome-bezel analog tank-mounted Harley dial speedometer with glowing amber needle.
 */
function createHarleySpeedoTex(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#0a0c10';
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#d4d8e0';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.stroke();

  // Radial MPH tick marks
  for (let i = 0; i <= 12; i++) {
    const ang = Math.PI * 0.78 + (i / 12) * Math.PI * 1.44;
    const x1 = 128 + Math.cos(ang) * 90;
    const y1 = 128 + Math.sin(ang) * 90;
    const x2 = 128 + Math.cos(ang) * 108;
    const y2 = 128 + Math.sin(ang) * 108;
    ctx.strokeStyle = i >= 10 ? '#ef4444' : '#f1f5f9';
    ctx.lineWidth = i % 2 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Digital odometer box
  ctx.fillStyle = '#182620';
  ctx.fillRect(78, 162, 100, 30);
  ctx.fillStyle = '#f59e0b';
  ctx.font = '700 20px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('00114 MI', 128, 178);

  // Orange pointer needle resting at 0 MPH
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(66, 176);
  ctx.stroke();

  ctx.fillStyle = '#e5e7eb';
  ctx.beginPath();
  ctx.arc(128, 128, 14, 0, Math.PI * 2);
  ctx.fill();

  return finalizeColorTex(c, maxAniso);
}

/**
 * Generates authentic Wisconsin Harley-Davidson cruiser plate ("WISCONSIN / HD 114").
 */
function createHarleyPlateTex(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(384, 256);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 384, 256);

  ctx.fillStyle = '#c2410c';
  ctx.fillRect(0, 0, 384, 54);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 368, 240);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MILWAUKEE · WI', 192, 29);

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 102px "Arial Black", sans-serif';
  ctx.fillText('HD 114', 192, 148);

  ctx.fillStyle = '#c2410c';
  ctx.font = '700 24px sans-serif';
  ctx.fillText('AMERICAN CRUISER', 192, 222);

  return finalizeColorTex(c, maxAniso);
}

/**
 * Generates bold off-road ATV side shroud graphic ("TRAILHAWK 700 · 4x4 EFI").
 */
function createAtvGraphicTex(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 384);
  ctx.clearRect(0, 0, 1024, 384);

  // Aggressive angled dark carbon-slate graphic plate with metallic silver edge trim
  ctx.fillStyle = '#0f1217';
  ctx.beginPath();
  ctx.moveTo(64, 86);
  ctx.lineTo(968, 56);
  ctx.lineTo(920, 304);
  ctx.lineTo(32, 330);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Sharp metallic gold/amber diagonal racing stripe
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(46, 250);
  ctx.lineTo(936, 220);
  ctx.lineTo(920, 268);
  ctx.lineTo(34, 298);
  ctx.closePath();
  ctx.fill();

  // Subtle crimson accent slash on upper left corner
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(68, 92);
  ctx.lineTo(175, 88);
  ctx.lineTo(148, 240);
  ctx.lineTo(44, 244);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 900 84px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TRAILHAWK', 536, 158);

  ctx.fillStyle = '#0f1217';
  ctx.font = '900 38px "Arial Black", sans-serif';
  ctx.fillText('700  ·  4x4  EFI', 506, 260);

  return finalizeColorTex(c, maxAniso);
}

/**
 * Generates a compact wide-stance 4-wheel off-road ATV floor contact shadow texture!
 */
function createAtvContactShadowTex(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  // Soft under-chassis ambient shadow
  const bodyGrad = ctx.createRadialGradient(128, 128, 16, 128, 128, 112);
  bodyGrad.addColorStop(0, 'rgba(10, 12, 16, 0.44)');
  bodyGrad.addColorStop(0.6, 'rgba(10, 12, 16, 0.20)');
  bodyGrad.addColorStop(1, 'rgba(10, 12, 16, 0.0)');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Four chunky corner ATV tire contact ovals
  for (const [cx, cy] of [
    [62, 66],
    [194, 66],
    [60, 190],
    [196, 190],
  ] as const) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(0.65, 0.85);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
    g.addColorStop(0, 'rgba(6, 8, 12, 0.72)');
    g.addColorStop(0.45, 'rgba(8, 10, 14, 0.34)');
    g.addColorStop(1, 'rgba(10, 12, 16, 0.0)');
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createMotorcycleTextures(maxAniso: number): MotorcycleTextures {
  const fairingSideTex = createKurokawaFairingTex(maxAniso);
  const tftDashTex = createTftDashTex(maxAniso);
  const jpPlateTex = createJapaneseBikePlateTex(maxAniso);
  const carbonWeaveTex = createCarbonWeaveTex(maxAniso);
  const motoContactShadowTex = createMotoContactShadowTex();
  const harleyTankTex = createHarleyTankTex(maxAniso);
  const harleySpeedoTex = createHarleySpeedoTex(maxAniso);
  const harleyPlateTex = createHarleyPlateTex(maxAniso);
  const atvGraphicTex = createAtvGraphicTex(maxAniso);
  const atvContactShadowTex = createAtvContactShadowTex();

  return {
    fairingSideTex,
    tftDashTex,
    jpPlateTex,
    carbonWeaveTex,
    motoContactShadowTex,
    harleyTankTex,
    harleySpeedoTex,
    harleyPlateTex,
    atvGraphicTex,
    atvContactShadowTex,
    dispose: () => {
      fairingSideTex.dispose();
      tftDashTex.dispose();
      jpPlateTex.dispose();
      carbonWeaveTex.dispose();
      motoContactShadowTex.dispose();
      harleyTankTex.dispose();
      harleySpeedoTex.dispose();
      harleyPlateTex.dispose();
      atvGraphicTex.dispose();
      atvContactShadowTex.dispose();
    },
  };
}
