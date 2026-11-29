import * as THREE from 'three';
import { BladePattern, HamonPattern, WrapPattern } from './types';

/**
 * Generates crisp step-quantized 1D DataTextures for Bleach-style cel/toon shading.
 */
export function createToonGradientMap(steps: 3 | 4 = 3): THREE.DataTexture {
  const data =
    steps === 3
      ? new Uint8Array([
          82, 82, 82, 255, // Deep crisp anime shadow band
          176, 176, 176, 255, // Mid-tone
          255, 255, 255, 255, // Crisp lit highlight band
        ])
      : new Uint8Array([
          66, 66, 66, 255,
          138, 138, 138, 255,
          212, 212, 212, 255,
          255, 255, 255, 255,
        ]);

  const texture = new THREE.DataTexture(data, steps, 1, THREE.RGBAFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function mixRgb(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number },
  t: number,
): string {
  const r = Math.round(a.r + (b.r - a.r) * t);
  const g = Math.round(a.g + (b.g - a.g) * t);
  const bl = Math.round(a.b + (b.b - a.b) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

/**
 * Generates procedural cel-shaded Blade Albedo & Bump textures supporting 7 blade patterns
 * and 5 hamon temper lines + battle scratches.
 */
export function createBladeTextures(options: {
  steelColor: string;
  edgeGlowColor: string;
  hamonPattern: HamonPattern;
  bladePattern: BladePattern;
  battleScratches: number;
  energyEdgeActive: boolean;
  isTwoToneDefault: boolean;
  maxAnisotropy: number;
}): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const width = 512;
  const height = 1024;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  const steel = hexToRgb(options.steelColor);
  const glow = hexToRgb(options.edgeGlowColor);
  const effectiveTwoTone = options.bladePattern === 'two_tone' || options.isTwoToneDefault;

  const brightEdge = effectiveTwoTone
    ? { r: 244, g: 247, b: 252 }
    : {
        r: Math.min(255, steel.r + 58),
        g: Math.min(255, steel.g + 62),
        b: Math.min(255, steel.b + 68),
      };

  const darkSpine = effectiveTwoTone
    ? {
        r: Math.max(14, Math.min(46, Math.round(steel.r * 0.25))),
        g: Math.max(16, Math.min(50, Math.round(steel.g * 0.27))),
        b: Math.max(20, Math.min(60, Math.round(steel.b * 0.32))),
      }
    : {
        r: Math.max(18, Math.round(steel.r * 0.72)),
        g: Math.max(20, Math.round(steel.g * 0.74)),
        b: Math.max(24, Math.round(steel.b * 0.78)),
      };

  // Base fill: spine/flat side (u = 0 is cutting edge, u = 1 is spine)
  ctx.fillStyle = effectiveTwoTone ? mixRgb(darkSpine, steel, 0.15) : mixRgb(steel, darkSpine, 0.42);
  ctx.fillRect(0, 0, width, height);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, width, height);

  // --- BLADE SURFACE PATTERNS ---
  if (options.bladePattern === 'damascus') {
    // Rich folded Damascus layered woodgrain ripples
    for (let band = 0; band < 34; band++) {
      const baseX = width * (0.12 + (band / 34) * 0.85);
      ctx.strokeStyle =
        band % 2 === 0
          ? mixRgb(steel, { r: 255, g: 255, b: 255 }, 0.38)
          : mixRgb(steel, { r: 10, g: 12, b: 18 }, 0.45);
      ctx.lineWidth = band % 3 === 0 ? 5 : 3;
      ctx.beginPath();
      for (let y = 0; y <= height; y += 12) {
        const wave =
          Math.sin(y * 0.022 + band * 0.75) * 18 +
          Math.cos(y * 0.055 - band * 1.1) * 7 +
          Math.sin(y * 0.11 + band) * 3;
        if (y === 0) ctx.moveTo(baseX + wave, y);
        else ctx.lineTo(baseX + wave, y);
      }
      ctx.stroke();

      bCtx.strokeStyle = band % 2 === 0 ? '#a8a8a8' : '#585858';
      bCtx.lineWidth = 3;
      bCtx.beginPath();
      for (let y = 0; y <= height; y += 16) {
        const wave = Math.sin(y * 0.022 + band * 0.75) * 18 + Math.cos(y * 0.055 - band * 1.1) * 7;
        if (y === 0) bCtx.moveTo(baseX + wave, y);
        else bCtx.lineTo(baseX + wave, y);
      }
      bCtx.stroke();
    }
  } else if (options.bladePattern === 'segmented') {
    // Zabimaru-inspired interlocking armored segments with rivets & beveled seams
    const segCount = 12;
    const segH = height / segCount;
    for (let i = 0; i < segCount; i++) {
      const y = i * segH;
      // Diagonal armor plate seam
      ctx.strokeStyle = 'rgba(10, 12, 18, 0.82)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(0, y + 26);
      ctx.lineTo(width * 0.48, y);
      ctx.lineTo(width, y + 18);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, y + 32);
      ctx.lineTo(width * 0.48, y + 6);
      ctx.lineTo(width, y + 24);
      ctx.stroke();

      // Mechanical joint rivet dot
      ctx.fillStyle = mixRgb(glow, { r: 255, g: 255, b: 255 }, 0.35);
      ctx.beginPath();
      ctx.arc(width * 0.62, y + segH * 0.5, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(10, 12, 18, 0.85)';
      ctx.lineWidth = 3;
      ctx.stroke();

      bCtx.strokeStyle = '#202020';
      bCtx.lineWidth = 8;
      bCtx.beginPath();
      bCtx.moveTo(0, y + 26);
      bCtx.lineTo(width * 0.48, y);
      bCtx.lineTo(width, y + 18);
      bCtx.stroke();
    }
  } else if (options.bladePattern === 'runes') {
    // Crisp geometric Kidō spirit seal runes & vertical energy channel along the blade flat
    ctx.strokeStyle = mixRgb(glow, { r: 255, g: 255, b: 255 }, 0.25);
    ctx.lineWidth = 4;
    ctx.strokeRect(width * 0.5, 32, width * 0.24, height - 64);

    const glyphCount = 9;
    const step = (height - 120) / glyphCount;
    for (let i = 0; i < glyphCount; i++) {
      const cy = 75 + i * step;
      const cx = width * 0.62;
      ctx.strokeStyle = mixRgb(glow, { r: 255, g: 255, b: 255 }, 0.45);
      ctx.lineWidth = 5;
      // Diamond + crossed rune motif
      ctx.beginPath();
      ctx.moveTo(cx, cy - 28);
      ctx.lineTo(cx + 26, cy);
      ctx.lineTo(cx, cy + 28);
      ctx.lineTo(cx - 26, cy);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx - 22, cy - 18);
      ctx.lineTo(cx + 22, cy + 18);
      ctx.moveTo(cx + 22, cy - 18);
      ctx.lineTo(cx - 22, cy + 18);
      ctx.stroke();

      bCtx.strokeStyle = '#d0d0d0';
      bCtx.lineWidth = 5;
      bCtx.strokeRect(cx - 20, cy - 20, 40, 40);
    }
  } else if (options.bladePattern === 'cracked') {
    // Fractured glowing reiatsu / kintsugi energy veins
    let seed = 918273;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let c = 0; c < 18; c++) {
      let x = width * (0.2 + rand() * 0.72);
      let y = rand() * height;
      ctx.beginPath();
      bCtx.beginPath();
      ctx.moveTo(x, y);
      bCtx.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (rand() - 0.48) * 90;
        y += (rand() - 0.3) * 75;
        ctx.lineTo(x, y);
        bCtx.lineTo(x, y);
      }
      ctx.strokeStyle = mixRgb(glow, { r: 255, g: 255, b: 255 }, 0.2);
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = mixRgb(glow, { r: 255, g: 255, b: 255 }, 0.75);
      ctx.lineWidth = 3;
      ctx.stroke();

      bCtx.strokeStyle = '#242424';
      bCtx.lineWidth = 6;
      bCtx.stroke();
    }
  } else if (options.bladePattern === 'striped') {
    // Bold angular anime lightning / tiger stripes across the flat
    const stripes = 14;
    const step = height / stripes;
    for (let i = 0; i < stripes; i++) {
      const y = i * step;
      ctx.fillStyle =
        i % 2 === 0
          ? mixRgb(darkSpine, { r: 10, g: 12, b: 18 }, 0.6)
          : mixRgb(glow, steel, 0.55);
      ctx.beginPath();
      ctx.moveTo(width * 0.34, y + step * 0.15);
      ctx.lineTo(width, y);
      ctx.lineTo(width, y + step * 0.45);
      ctx.lineTo(width * 0.45, y + step * 0.52);
      ctx.closePath();
      ctx.fill();
    }
  } else if (options.bladePattern === 'clean') {
    // Subtle folded hada sheen
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.strokeStyle = mixRgb(steel, { r: 255, g: 255, b: 255 }, 0.35);
    ctx.lineWidth = 2;
    for (let band = 0; band < 16; band++) {
      const baseX = width * (0.28 + (band / 16) * 0.65);
      ctx.beginPath();
      for (let y = 0; y <= height; y += 16) {
        const wave = Math.sin(y * 0.025 + band * 0.9) * 10 + Math.sin(y * 0.07 - band) * 4;
        if (y === 0) ctx.moveTo(baseX + wave, y);
        else ctx.lineTo(baseX + wave, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- HAMON TEMPER LINE & CUTTING EDGE (Yakiba) ---
  const hamonX = (y: number): number => {
    const ny = y / height;
    if (options.hamonPattern === 'none') {
      return width * (effectiveTwoTone ? 0.34 : 0.24);
    }
    if (options.hamonPattern === 'straight') {
      return width * 0.32;
    }
    if (options.hamonPattern === 'wavy') {
      return width * (0.29 + 0.06 * Math.sin(ny * Math.PI * 16) + 0.022 * Math.cos(ny * Math.PI * 32));
    }
    if (options.hamonPattern === 'sawtooth') {
      const tri = Math.abs(((ny * 20) % 2) - 1);
      return width * (0.2 + 0.18 * tri);
    }
    // Flame (kaen)
    const s1 = Math.abs(Math.sin(ny * Math.PI * 11));
    const s2 = Math.sin(ny * Math.PI * 23);
    return width * (0.22 + 0.17 * Math.pow(s1, 0.7) + 0.04 * s2);
  };

  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let y = 0; y <= height; y += 6) {
    ctx.lineTo(hamonX(y), y);
  }
  ctx.lineTo(0, height);
  ctx.closePath();

  const edgeGrad = ctx.createLinearGradient(0, 0, width * 0.42, 0);
  edgeGrad.addColorStop(0, mixRgb(brightEdge, glow, options.energyEdgeActive ? 0.45 : 0.08));
  edgeGrad.addColorStop(0.65, effectiveTwoTone ? mixRgb(brightEdge, { r: 220, g: 226, b: 236 }, 0.3) : mixRgb(brightEdge, steel, 0.25));
  edgeGrad.addColorStop(1, mixRgb(brightEdge, { r: 255, g: 255, b: 255 }, 0.38));
  ctx.fillStyle = edgeGrad;
  ctx.fill();

  // Crisp anime boundary stroke along hamon
  ctx.beginPath();
  for (let y = 0; y <= height; y += 6) {
    const x = hamonX(y);
    if (y === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = effectiveTwoTone
    ? 'rgba(10, 12, 18, 0.9)'
    : options.energyEdgeActive
      ? mixRgb(glow, { r: 255, g: 255, b: 255 }, 0.45)
      : 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = options.hamonPattern === 'flame' || options.hamonPattern === 'sawtooth' ? 5 : 3.5;
  ctx.stroke();

  // Crisp shinogi ridge divider line at u = 0.46
  const shinogiX = width * 0.46;
  ctx.fillStyle = 'rgba(15, 18, 26, 0.38)';
  ctx.fillRect(shinogiX - 2, 0, 4, height);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(shinogiX + 2, 0, 2, height);

  // Subtle razor edge catchlight at u = 0..0.045
  ctx.fillStyle = options.energyEdgeActive
    ? mixRgb(glow, { r: 255, g: 255, b: 255 }, 0.65)
    : 'rgba(255, 255, 255, 0.78)';
  ctx.fillRect(0, 0, width * 0.045, height);

  // --- BATTLE SCRATCHES ---
  const scratchAmount = Math.max(0, Math.min(1, options.battleScratches));
  if (scratchAmount > 0.02) {
    const count = Math.round(14 + scratchAmount * 95);
    let seed = 48271;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      const startX = nextRand() * width * 0.85;
      const startY = nextRand() * height;
      const len = 18 + nextRand() * (45 + scratchAmount * 75);
      const angle = (nextRand() - 0.5) * 0.9 + (startX < width * 0.35 ? 0.25 : -0.35);
      const endX = startX + Math.cos(angle) * len;
      const endY = startY + Math.sin(angle) * len;

      ctx.strokeStyle = `rgba(12, 14, 20, ${0.28 + scratchAmount * 0.42})`;
      ctx.lineWidth = 1.2 + nextRand() * 2.2;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 255, 255, ${0.25 + scratchAmount * 0.35})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(startX + 1.5, startY + 1.5);
      ctx.lineTo(endX + 1.5, endY + 1.5);
      ctx.stroke();

      bCtx.strokeStyle = '#383838';
      bCtx.lineWidth = 2;
      bCtx.beginPath();
      bCtx.moveTo(startX, startY);
      bCtx.lineTo(endX, endY);
      bCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = options.maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.ClampToEdgeWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = options.maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Generates procedural Tsuka (Hilt) wrap textures for all 7 wrap patterns:
 * diamond, leather, bandages, spiral_rib, hex_scales, cord_rings, chain_wrap
 */
export function createHiltWrapTextures(options: {
  wrapPattern: WrapPattern;
  hiltWrapColor: string;
  samegawaColor: string;
  maxAnisotropy: number;
}): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const wrapRgb = hexToRgb(options.hiltWrapColor);
  const sameRgb = hexToRgb(options.samegawaColor);

  if (options.wrapPattern === 'diamond') {
    ctx.fillStyle = options.samegawaColor;
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#505050';
    bCtx.fillRect(0, 0, size, size);

    const step = 16;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const ox = ((y / step) % 2) * (step * 0.5);
        ctx.fillStyle = mixRgb(sameRgb, { r: 255, g: 255, b: 255 }, 0.22);
        ctx.beginPath();
        ctx.arc(x + ox, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = mixRgb(sameRgb, { r: 0, g: 0, b: 0 }, 0.25);
        ctx.lineWidth = 1.2;
        ctx.stroke();

        bCtx.fillStyle = '#8a8a8a';
        bCtx.beginPath();
        bCtx.arc(x + ox, y, 4.5, 0, Math.PI * 2);
        bCtx.fill();
      }
    }

    const drawBand = (diag: 1 | -1) => {
      const bandWidth = size * 0.21;
      for (let k = -2; k <= 3; k++) {
        ctx.save();
        ctx.translate(size * 0.5, size * 0.5);
        ctx.rotate((diag * Math.PI) / 4);
        const offset = k * (size * 0.355);

        ctx.fillStyle = mixRgb(wrapRgb, { r: 0, g: 0, b: 0 }, 0.58);
        ctx.fillRect(-size, offset - bandWidth * 0.5 - 5, size * 2, bandWidth + 10);

        ctx.fillStyle = options.hiltWrapColor;
        ctx.fillRect(-size, offset - bandWidth * 0.5, size * 2, bandWidth);

        ctx.fillStyle = mixRgb(wrapRgb, { r: 255, g: 255, b: 255 }, 0.18);
        ctx.fillRect(-size, offset - bandWidth * 0.18, size * 2, bandWidth * 0.36);
        ctx.restore();

        bCtx.save();
        bCtx.translate(size * 0.5, size * 0.5);
        bCtx.rotate((diag * Math.PI) / 4);
        bCtx.fillStyle = '#e4e4e4';
        bCtx.fillRect(-size, offset - bandWidth * 0.5, size * 2, bandWidth);
        bCtx.restore();
      }
    };

    drawBand(1);
    drawBand(-1);
  } else if (options.wrapPattern === 'leather') {
    ctx.fillStyle = options.hiltWrapColor;
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#909090';
    bCtx.fillRect(0, 0, size, size);

    const strips = 6;
    const stripH = size / strips;
    for (let i = -2; i <= strips + 2; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * stripH);
      ctx.lineTo(size, (i - 0.65) * stripH);
      ctx.strokeStyle = mixRgb(wrapRgb, { r: 0, g: 0, b: 0 }, 0.6);
      ctx.lineWidth = 8;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i * stripH + 6);
      ctx.lineTo(size, (i - 0.65) * stripH + 6);
      ctx.strokeStyle = mixRgb(wrapRgb, { r: 255, g: 255, b: 255 }, 0.22);
      ctx.lineWidth = 3;
      ctx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(0, i * stripH);
      bCtx.lineTo(size, (i - 0.65) * stripH);
      bCtx.strokeStyle = '#303030';
      bCtx.lineWidth = 8;
      bCtx.stroke();
    }
  } else if (options.wrapPattern === 'spiral_rib') {
    ctx.fillStyle = options.samegawaColor;
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(0, 0, size, size);

    const ribs = 10;
    const step = size / ribs;
    for (let i = -3; i <= ribs + 3; i++) {
      const y = i * step;
      ctx.strokeStyle = mixRgb(wrapRgb, { r: 0, g: 0, b: 0 }, 0.55);
      ctx.lineWidth = step * 0.68;
      ctx.beginPath();
      ctx.moveTo(-20, y);
      ctx.lineTo(size + 20, y + step * 1.4);
      ctx.stroke();

      ctx.strokeStyle = options.hiltWrapColor;
      ctx.lineWidth = step * 0.46;
      ctx.stroke();

      ctx.strokeStyle = mixRgb(wrapRgb, { r: 255, g: 255, b: 255 }, 0.28);
      ctx.lineWidth = step * 0.14;
      ctx.stroke();

      bCtx.strokeStyle = '#f0f0f0';
      bCtx.lineWidth = step * 0.5;
      bCtx.beginPath();
      bCtx.moveTo(-20, y);
      bCtx.lineTo(size + 20, y + step * 1.4);
      bCtx.stroke();
    }
  } else if (options.wrapPattern === 'hex_scales') {
    // Stylized dragon/armor hex scales
    ctx.fillStyle = mixRgb(wrapRgb, { r: 0, g: 0, b: 0 }, 0.55);
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(0, 0, size, size);

    const r = 34;
    const dx = r * 1.75;
    const dy = r * 1.5;
    for (let row = -1; row <= Math.ceil(size / dy) + 1; row++) {
      for (let col = -1; col <= Math.ceil(size / dx) + 1; col++) {
        const cx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
        const cy = row * dy;

        ctx.beginPath();
        bCtx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
          const px = cx + Math.cos(a) * (r * 0.9);
          const py = cy + Math.sin(a) * (r * 0.9);
          if (k === 0) {
            ctx.moveTo(px, py);
            bCtx.moveTo(px, py);
          } else {
            ctx.lineTo(px, py);
            bCtx.lineTo(px, py);
          }
        }
        ctx.closePath();
        bCtx.closePath();

        ctx.fillStyle = (row + col) % 3 === 0 ? mixRgb(wrapRgb, sameRgb, 0.25) : options.hiltWrapColor;
        ctx.fill();
        ctx.strokeStyle = 'rgba(10, 12, 18, 0.85)';
        ctx.lineWidth = 4;
        ctx.stroke();

        bCtx.fillStyle = '#dcdcdc';
        bCtx.fill();
      }
    }
  } else if (options.wrapPattern === 'cord_rings') {
    // Segmented metallic polearm grip rings with dark leather grooves
    ctx.fillStyle = options.hiltWrapColor;
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(0, 0, size, size);

    const bands = 8;
    const bandH = size / bands;
    for (let i = 0; i < bands; i++) {
      const y = i * bandH;
      // Metallic accent collar band
      ctx.fillStyle = mixRgb(sameRgb, { r: 220, g: 225, b: 235 }, 0.35);
      ctx.fillRect(0, y + bandH * 0.18, size, bandH * 0.22);
      ctx.fillStyle = 'rgba(10, 12, 18, 0.78)';
      ctx.fillRect(0, y + bandH * 0.14, size, 4);
      ctx.fillRect(0, y + bandH * 0.4, size, 5);

      bCtx.fillStyle = '#f0f0f0';
      bCtx.fillRect(0, y + bandH * 0.18, size, bandH * 0.22);
    }
  } else if (options.wrapPattern === 'chain_wrap') {
    // Heavy metallic chain links bound tightly over under-wrap
    ctx.fillStyle = options.samegawaColor;
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#484848';
    bCtx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 6;
    const rw = size / cols;
    const rh = size / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c + 0.5) * rw + (r % 2 === 0 ? 0 : rw * 0.35);
        const cy = (r + 0.5) * rh;
        ctx.strokeStyle = 'rgba(8, 10, 14, 0.9)';
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rw * 0.42, rh * 0.32, 0.35, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = options.hiltWrapColor;
        ctx.lineWidth = 11;
        ctx.stroke();

        ctx.strokeStyle = mixRgb(wrapRgb, { r: 255, g: 255, b: 255 }, 0.45);
        ctx.lineWidth = 3;
        ctx.stroke();

        bCtx.strokeStyle = '#ececec';
        bCtx.lineWidth = 13;
        bCtx.beginPath();
        bCtx.ellipse(cx, cy, rw * 0.42, rh * 0.32, 0.35, 0, Math.PI * 2);
        bCtx.stroke();
      }
    }
  } else {
    // Bandages / cloth wrap
    ctx.fillStyle = options.hiltWrapColor;
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#a0a0a0';
    bCtx.fillRect(0, 0, size, size);

    const wraps = 7;
    const step = size / wraps;
    for (let i = -2; i <= wraps + 2; i++) {
      const y0 = i * step;
      const tilt = (i % 2 === 0 ? 1 : -1) * 28;
      ctx.fillStyle =
        i % 2 === 0
          ? mixRgb(wrapRgb, { r: 0, g: 0, b: 0 }, 0.08)
          : mixRgb(wrapRgb, { r: 255, g: 255, b: 255 }, 0.08);
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.lineTo(size, y0 + tilt);
      ctx.lineTo(size, y0 + tilt + step * 0.85);
      ctx.lineTo(0, y0 + step * 0.85);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = mixRgb(wrapRgb, { r: 10, g: 12, b: 18 }, 0.65);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.lineTo(size, y0 + tilt);
      ctx.stroke();

      bCtx.strokeStyle = '#383838';
      bCtx.lineWidth = 7;
      bCtx.beginPath();
      bCtx.moveTo(0, y0);
      bCtx.lineTo(size, y0 + tilt);
      bCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = options.maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = options.maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Generates an Ofuda (Japanese spirit talisman paper charm) texture for Sogyo no Kotowari chains.
 */
export function createOfudaTexture(accentColor: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f5f0e4';
  ctx.fillRect(0, 0, 128, 256);

  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 112, 240);

  // Crimson/accent seal header bar
  ctx.fillStyle = accentColor;
  ctx.fillRect(20, 22, 88, 28);

  // Stylized brush calligraphy strokes down the talisman
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const glyphsY = [82, 130, 178, 218];
  for (const gy of glyphsY) {
    ctx.beginPath();
    ctx.moveTo(34, gy);
    ctx.lineTo(94, gy);
    ctx.moveTo(64, gy - 14);
    ctx.lineTo(64, gy + 18);
    ctx.moveTo(42, gy + 14);
    ctx.lineTo(86, gy + 10);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a soft radial contact shadow disc texture for grounded studio presentation.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.18)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
