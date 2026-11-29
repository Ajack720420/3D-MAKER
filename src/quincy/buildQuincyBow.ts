import * as THREE from 'three';
import { BuiltZanpakuto, meshDataToBufferGeometry } from '../zanpakuto/buildZanpakuto';
import { createHiltWrapTextures, createToonGradientMap } from '../zanpakuto/proceduralTextures';
import {
  buildArrowMeshData,
  buildBowLimbsMeshData,
  buildBowRiserMeshData,
  buildBowstringMeshData,
  buildQuincyCrossMeshData,
  buildVollstandigHaloMeshData,
  buildVollstandigWingsMeshData,
  computeQuincyMetrics,
  getBowNockTips,
} from './quincyMath';
import { QuincySurfacePattern, ResolvedQuincyParams } from './quincyTypes';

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
 * Generates procedural Wandenreich / Sternritter bow surface textures (albedo + bump)
 * for Physical and Hybrid bow constructions.
 */
function createQuincySurfaceTextures(options: {
  pattern: QuincySurfacePattern;
  frameColor: string;
  accentColor: string;
  reishiColor: string;
  maxAnisotropy: number;
}): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  const frame = hexToRgb(options.frameColor);
  const accent = hexToRgb(options.accentColor);
  const reishi = hexToRgb(options.reishiColor);

  ctx.fillStyle = options.frameColor;
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  // Subtle metallic bevel highlight down center spine
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, mixRgb(frame, { r: 255, g: 255, b: 255 }, 0.25));
  grad.addColorStop(0.5, options.frameColor);
  grad.addColorStop(1, mixRgb(frame, { r: 15, g: 20, b: 32 }, 0.28));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (options.pattern === 'filigree') {
    // Imperial Wandenreich gold/silver geometric trim borders & diamond lozenges
    ctx.strokeStyle = options.accentColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(24, 16, w - 48, h - 32);

    bCtx.strokeStyle = '#d4d4d4';
    bCtx.lineWidth = 8;
    bCtx.strokeRect(24, 16, w - 48, h - 32);

    const segs = 10;
    const step = h / segs;
    for (let i = 0; i < segs; i++) {
      const cy = (i + 0.5) * step;
      ctx.strokeStyle = options.accentColor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, cy - 34);
      ctx.lineTo(w * 0.78, cy);
      ctx.lineTo(w * 0.5, cy + 34);
      ctx.lineTo(w * 0.22, cy);
      ctx.closePath();
      ctx.stroke();

      // Inner Quincy cross accent
      ctx.strokeStyle = mixRgb(accent, reishi, 0.35);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, cy - 18);
      ctx.lineTo(w * 0.5, cy + 18);
      ctx.moveTo(w * 0.36, cy);
      ctx.lineTo(w * 0.64, cy);
      ctx.stroke();

      bCtx.strokeStyle = '#e6e6e6';
      bCtx.lineWidth = 6;
      bCtx.strokeRect(w * 0.32, cy - 22, w * 0.36, 44);
    }
  } else if (options.pattern === 'runic_seal') {
    // Glowing Kirchenlied / Quincy rune circles along limb length
    const count = 8;
    const step = h / count;
    for (let i = 0; i < count; i++) {
      const cy = (i + 0.5) * step;
      ctx.strokeStyle = options.reishiColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(w * 0.5, cy, 42, 0, Math.PI * 2);
      ctx.stroke();

      // 5-point star glyph inside circle
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI * 0.5 + (k * 2 * Math.PI * 2) / 5;
        const px = w * 0.5 + Math.cos(a) * 38;
        const py = cy + Math.sin(a) * 38;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      bCtx.strokeStyle = '#383838';
      bCtx.lineWidth = 6;
      bCtx.beginPath();
      bCtx.arc(w * 0.5, cy, 42, 0, Math.PI * 2);
      bCtx.stroke();
    }
  } else if (options.pattern === 'cracked_reishi') {
    // Luminous Reishi energy fractures running through dark/white armor
    let seed = 42197;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let c = 0; c < 18; c++) {
      let x = w * (0.15 + rand() * 0.7);
      let y = rand() * h;
      ctx.beginPath();
      bCtx.beginPath();
      ctx.moveTo(x, y);
      bCtx.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (rand() - 0.5) * 95;
        y += (rand() - 0.25) * 85;
        ctx.lineTo(x, y);
        bCtx.lineTo(x, y);
      }
      ctx.strokeStyle = options.reishiColor;
      ctx.lineWidth = 9;
      ctx.stroke();
      ctx.strokeStyle = mixRgb(reishi, { r: 255, g: 255, b: 255 }, 0.72);
      ctx.lineWidth = 3.5;
      ctx.stroke();

      bCtx.strokeStyle = '#202020';
      bCtx.lineWidth = 7;
      bCtx.stroke();
    }
  } else if (options.pattern === 'fluted_steel') {
    // Crisp architectural fluted armor channels
    const flutes = 5;
    const spacing = w / (flutes + 1);
    for (let i = 1; i <= flutes; i++) {
      const fx = i * spacing;
      ctx.fillStyle = mixRgb(frame, { r: 10, g: 14, b: 24 }, 0.42);
      ctx.fillRect(fx - 10, 0, 20, h);
      ctx.fillStyle = mixRgb(frame, { r: 255, g: 255, b: 255 }, 0.32);
      ctx.fillRect(fx + 10, 0, 5, h);

      bCtx.fillStyle = '#383838';
      bCtx.fillRect(fx - 10, 0, 20, h);
    }
    // Horizontal collar bands
    for (let y = 80; y < h; y += 160) {
      ctx.fillStyle = options.accentColor;
      ctx.fillRect(0, y, w, 16);
      bCtx.fillStyle = '#e0e0e0';
      bCtx.fillRect(0, y, w, 16);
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
 * Crisp cel-shaded MeshToonMaterial with anime Fresnel rim light for Physical Sternritter bow components.
 */
function createPhysicalBowMaterial(options: {
  color: string;
  gradientMap: THREE.DataTexture;
  map?: THREE.Texture;
  bumpMap?: THREE.Texture;
  rimColor: string;
  rimStrength?: number;
  emissive?: string;
  emissiveIntensity?: number;
  wireframe: boolean;
}): THREE.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color: new THREE.Color(options.color),
    gradientMap: options.gradientMap,
    map: options.map ?? null,
    bumpMap: options.bumpMap ?? null,
    bumpScale: 0.0035,
    emissive: options.emissive ? new THREE.Color(options.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: options.emissiveIntensity ?? 0,
    wireframe: options.wireframe,
  });

  const rimCol = new THREE.Color(options.rimColor);
  const rimPower = options.rimStrength ?? 0.42;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: rimCol };
    shader.uniforms.uRimStrength = { value: rimPower };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uRimColor;
        uniform float uRimStrength;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `
        vec3 rimViewDir = normalize(vViewPosition);
        float rimDot = 1.0 - max(dot(normalize(normal), rimViewDir), 0.0);
        float celRim = smoothstep(0.58, 0.70, rimDot) * uRimStrength;
        gl_FragColor.rgb += uRimColor * celRim;
        #include <dithering_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => `quincy-toon-rim-${rimPower.toFixed(2)}`;
  return mat;
}

/**
 * Custom Anime Pure-Reishi Energy ShaderMaterial (Uryu Ishida Kojaku / Letzt Stil aesthetic):
 * White-hot spiritual energy center + vibrant cel-stepped Fresnel glow edges + flowing Reishi energy ripples.
 */
function createPureReishiMaterial(options: {
  glowHex: string;
  coreHex: string;
  intensity: number;
  opacity: number;
  wireframe: boolean;
}): THREE.ShaderMaterial {
  const glowColor = new THREE.Color(options.glowHex);
  const coreColor = new THREE.Color(options.coreHex);

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uGlowColor: { value: glowColor },
      uCoreColor: { value: coreColor },
      uIntensity: { value: options.intensity },
      uOpacity: { value: options.opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      uniform float uTime;

      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      uniform float uTime;
      uniform vec3 uGlowColor;
      uniform vec3 uCoreColor;
      uniform float uIntensity;
      uniform float uOpacity;

      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewPos);
        float ndotv = abs(dot(n, v));

        // Crisp 3-band anime cel energy step: bright white-hot core -> vivid Reishi body -> luminous rim
        float rim = 1.0 - ndotv;
        float coreBand = smoothstep(0.56, 0.72, ndotv);
        float rimBand = smoothstep(0.42, 0.58, rim);

        // Subtle flowing spiritual particle wave along limb length
        float flow = 0.5 + 0.5 * sin(vUv.y * 22.0 - uTime * 4.5 + vUv.x * 6.2831);
        float shimmer = smoothstep(0.65, 0.85, flow) * 0.22;

        vec3 col = mix(uGlowColor, uCoreColor, coreBand * 0.82 + shimmer);
        col += uGlowColor * rimBand * 0.75 * uIntensity;
        col *= (0.95 + 0.22 * uIntensity);

        float alpha = clamp(uOpacity + rimBand * 0.22, 0.55, 0.98);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    wireframe: options.wireframe,
  });
}

/**
 * Outer additive glowing Reishi spirit aura shell around Pure Reishi limbs or Vollständig surge.
 */
function createReishiOuterHaloMaterial(glowHex: string, coreHex: string, intensity: number): THREE.ShaderMaterial {
  const glowColor = new THREE.Color(glowHex);
  const coreColor = new THREE.Color(coreHex);
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: glowColor },
      uCoreColor: { value: coreColor },
      uIntensity: { value: intensity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      uniform float uTime;

      void main() {
        vUv = uv;
        float pulse = 0.0065 + 0.0025 * sin(uv.y * 16.0 - uTime * 5.2);
        vec3 displaced = position + normalize(normal) * pulse;
        vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
        vViewPos = -mvPos.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uCoreColor;
      uniform float uIntensity;

      void main() {
        float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPos)));
        float edge = smoothstep(0.22, 0.78, rim);
        float ripple = 0.72 + 0.28 * sin(vUv.y * 26.0 - uTime * 6.5);
        vec3 col = mix(uColor, uCoreColor, edge * 0.45) * (0.9 + 0.35 * uIntensity);
        float alpha = edge * ripple * min(0.62, 0.36 * uIntensity);
        if (alpha < 0.04) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}

function createAnimeOutlineMesh(
  sourceGeo: THREE.BufferGeometry,
  thickness: number,
  outlineColor: number,
): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(outlineColor) },
    },
    vertexShader: `
      uniform float uThickness;
      void main() {
        vec3 displaced = position + normalize(normal) * uThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: true,
  });

  const outline = new THREE.Mesh(sourceGeo, mat);
  outline.name = 'ViewportAnimeOutline';
  outline.userData.excludeFromExport = true;
  outline.castShadow = false;
  outline.receiveShadow = false;
  return outline;
}

/**
 * Builds the complete procedural Quincy Spirit Bow Three.js assembly from ResolvedQuincyParams.
 * Strictly preserves bow grip center at local (0, 0, 0).
 * Returns the exact same BuiltZanpakuto contract so studioScene.ts & exportWeapon.ts share one pipeline.
 */
export function buildQuincyBowAssembly(
  params: ResolvedQuincyParams,
  options: {
    wireframe: boolean;
    darkBackdrop: boolean;
    maxAnisotropy: number;
  },
): BuiltZanpakuto {
  const root = new THREE.Group();
  root.name = `QuincyBow_${params.form}`;

  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableMaterials: THREE.Material[] = [];
  const disposableTextures: THREE.Texture[] = [];
  const wireframeMaterials: THREE.Material[] = [];
  const animatedShaders: THREE.ShaderMaterial[] = [];

  const trackGeo = (g: THREE.BufferGeometry) => {
    disposableGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T, isWireframeTarget = true): T => {
    disposableMaterials.push(m);
    if (isWireframeTarget) wireframeMaterials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposableTextures.push(t);
    return t;
  };

  const gradientMap = trackTex(createToonGradientMap(3));
  const outlineHex = options.darkBackdrop ? 0x07090e : 0x161922;

  const isPureReishi = params.riser.materialMode === 'pure_reishi';
  const isHybrid = params.riser.materialMode === 'hybrid';
  const isPhysical = params.riser.materialMode === 'physical';
  const reishiBoost = params.form === 'vollstandig' ? Math.max(1.15, params.modifiers.auraIntensity) : 1.0;

  // Shared materials
  const reishiLimbMat = trackMat(
    createPureReishiMaterial({
      glowHex: params.colors.reishiGlow,
      coreHex: params.colors.reishiCore,
      intensity: reishiBoost,
      opacity: isPureReishi ? 0.84 : 0.88,
      wireframe: options.wireframe,
    }),
  );
  animatedShaders.push(reishiLimbMat);

  const reishiAuraShellMat = trackMat(
    createReishiOuterHaloMaterial(params.colors.reishiGlow, params.colors.reishiCore, reishiBoost),
    false,
  );
  animatedShaders.push(reishiAuraShellMat);

  // Physical Wandenreich metal surface textures
  const surfaceTex = createQuincySurfaceTextures({
    pattern: params.riser.surfacePattern,
    frameColor: params.colors.frameMetal,
    accentColor: params.colors.accentMetal,
    reishiColor: params.colors.reishiGlow,
    maxAnisotropy: options.maxAnisotropy,
  });
  trackTex(surfaceTex.map);
  trackTex(surfaceTex.bumpMap);

  const frameMetalMat = trackMat(
    createPhysicalBowMaterial({
      color: '#ffffff',
      gradientMap,
      map: surfaceTex.map,
      bumpMap: surfaceTex.bumpMap,
      rimColor: params.colors.reishiGlow,
      rimStrength: isPhysical ? 0.42 : 0.55,
      emissive: params.riser.surfacePattern === 'cracked_reishi' || params.riser.surfacePattern === 'runic_seal'
        ? params.colors.reishiGlow
        : undefined,
      emissiveIntensity: 0.14,
      wireframe: options.wireframe,
    }),
  );

  const accentMetalMat = trackMat(
    createPhysicalBowMaterial({
      color: params.colors.accentMetal,
      gradientMap,
      rimColor: params.colors.reishiCore,
      rimStrength: 0.45,
      wireframe: options.wireframe,
    }),
  );

  const gripWrapTex = createHiltWrapTextures({
    wrapPattern: params.riser.gripStyle === 'gauntlet' ? 'cord_rings' : 'leather',
    hiltWrapColor:
      isPureReishi && params.riser.gripStyle === 'gauntlet'
        ? params.colors.frameMetal
        : params.colors.gripWrap,
    samegawaColor:
      isPureReishi && params.riser.gripStyle === 'gauntlet'
        ? params.colors.reishiGlow
        : params.colors.accentMetal,
    maxAnisotropy: options.maxAnisotropy,
  });
  trackTex(gripWrapTex.map);
  trackTex(gripWrapTex.bumpMap);

  const gripMat = isPureReishi && params.riser.gripStyle === 'crystal_core'
    ? reishiLimbMat
    : trackMat(
        createPhysicalBowMaterial({
          color: '#ffffff',
          gradientMap,
          map: gripWrapTex.map,
          bumpMap: gripWrapTex.bumpMap,
          rimColor: params.colors.reishiGlow,
          rimStrength: isPureReishi ? 0.55 : 0.3,
          wireframe: options.wireframe,
        }),
      );

  // Luminous spirit bowstring & arrow core material
  const spiritEnergyMat = trackMat(
    new THREE.MeshToonMaterial({
      color: new THREE.Color(params.colors.reishiCore),
      gradientMap,
      emissive: new THREE.Color(params.colors.reishiGlow),
      emissiveIntensity: params.form === 'vollstandig' ? 1.45 : 1.1,
      wireframe: options.wireframe,
    }),
  );

  // 1. Primary Bow Limbs
  const limbsData = buildBowLimbsMeshData(params);
  const limbsGeo = trackGeo(meshDataToBufferGeometry(limbsData));
  const limbsUseReishi = isPureReishi || isHybrid;
  const limbsMesh = new THREE.Mesh(limbsGeo, limbsUseReishi ? reishiLimbMat : frameMetalMat);
  limbsMesh.name = 'QuincyBowLimbs';
  limbsMesh.castShadow = !limbsUseReishi;
  limbsMesh.receiveShadow = !limbsUseReishi;
  if (limbsUseReishi) {
    limbsMesh.userData.isEnergyAura = true;
    limbsMesh.userData.edgeGlowColor = params.colors.reishiGlow;
  }
  root.add(limbsMesh);

  if (!options.wireframe) {
    if (limbsUseReishi) {
      // Glowing Reishi energy shell instead of heavy black ink on pure spirit energy
      const glowShell = new THREE.Mesh(limbsGeo, reishiAuraShellMat);
      glowShell.name = 'QuincyReishiLimbAura';
      glowShell.userData.isEnergyAura = true;
      glowShell.userData.edgeGlowColor = params.colors.reishiGlow;
      root.add(glowShell);
    } else {
      const outline = createAnimeOutlineMesh(limbsGeo, 0.0042, outlineHex);
      trackMat(outline.material as THREE.Material, false);
      root.add(outline);
      if (params.modifiers.reishiAura) {
        const surgeShell = new THREE.Mesh(limbsGeo, reishiAuraShellMat);
        surgeShell.name = 'QuincyVollstandigAura';
        surgeShell.userData.isEnergyAura = true;
        surgeShell.userData.edgeGlowColor = params.colors.reishiGlow;
        root.add(surgeShell);
      }
    }
  }

  // 2. Central Riser & Ergonomic Grip (strictly anchored at (0, 0, 0))
  const riserData = buildBowRiserMeshData(params);
  const gripGeo = trackGeo(meshDataToBufferGeometry(riserData.grip));
  const gripMesh = new THREE.Mesh(gripGeo, gripMat);
  gripMesh.name = 'QuincyGrip';
  gripMesh.castShadow = true;
  root.add(gripMesh);

  const frameGeo = trackGeo(meshDataToBufferGeometry(riserData.frame));
  const frameMat = isPureReishi ? reishiLimbMat : frameMetalMat;
  const frameMesh = new THREE.Mesh(frameGeo, frameMat);
  frameMesh.name = 'QuincyRiserFrame';
  frameMesh.castShadow = !isPureReishi;
  if (isPureReishi) {
    frameMesh.userData.isEnergyAura = true;
    frameMesh.userData.edgeGlowColor = params.colors.reishiGlow;
  }
  root.add(frameMesh);

  if (!options.wireframe && !isPureReishi) {
    const fOutline = createAnimeOutlineMesh(frameGeo, 0.0036, outlineHex);
    trackMat(fOutline.material as THREE.Material, false);
    root.add(fOutline);
  }

  // 3. Crisp Focal Quincy Cross / Star Emblem mounted cleanly without clipping the arrow line
  const crossRadius = 0.088 * params.bow.riserScale;
  const crossData = buildQuincyCrossMeshData(params.riser.crossStyle, crossRadius, 0.015);
  if (crossData) {
    const crossGeo = trackGeo(meshDataToBufferGeometry(crossData));
    const crossMat = isPureReishi ? spiritEnergyMat : accentMetalMat;

    if (params.archetype === 'crossbow') {
      // Flush twin Sternritter cheek medallions on left & right of the receiver (below the bolt rail!)
      for (const sx of [-1, 1]) {
        const cheekCross = new THREE.Mesh(crossGeo, crossMat);
        cheekCross.name = sx > 0 ? 'QuincyCrossRight' : 'QuincyCrossLeft';
        cheekCross.rotation.y = sx * Math.PI * 0.5;
        cheekCross.scale.setScalar(0.76);
        cheekCross.position.set(sx * 0.036 * params.bow.riserScale, 0.004, 0.08);
        root.add(cheekCross);
      }
    } else {
      // Clean twin flank emblems hugging the riser cheek symmetrically (reads razor-sharp from 3/4 & side views!)
      const flankX = (isPureReishi ? 0.026 : 0.032) * params.bow.riserScale;
      const flankZ = 0.062 * params.bow.riserScale;
      for (const sx of [-1, 1]) {
        const emblem = new THREE.Mesh(crossGeo, crossMat);
        emblem.name = sx > 0 ? 'QuincyCrossRight' : 'QuincyCrossLeft';
        emblem.rotation.y = sx * Math.PI * 0.5;
        emblem.position.set(sx * flankX, 0, flankZ);
        root.add(emblem);
      }
    }
  }

  // 4. Luminous Spirit Bowstring(s)
  const stringData = buildBowstringMeshData(params);
  const stringGeo = trackGeo(meshDataToBufferGeometry(stringData));
  const stringMesh = new THREE.Mesh(stringGeo, spiritEnergyMat);
  stringMesh.name = 'QuincyBowstring';
  stringMesh.userData.isEnergyAura = true;
  stringMesh.userData.edgeGlowColor = params.colors.reishiGlow;
  root.add(stringMesh);

  // 5. Nocked Heilig Pfeil Spirit Arrow(s) / Seele Schneider / Spirit Lance
  const arrowData = buildArrowMeshData(params);
  if (arrowData) {
    const arrowGeo = trackGeo(meshDataToBufferGeometry(arrowData));
    const arrowMesh = new THREE.Mesh(arrowGeo, spiritEnergyMat);
    arrowMesh.name = `QuincyArrow_${params.arrowStyle}`;
    arrowMesh.userData.isEnergyAura = true;
    arrowMesh.userData.edgeGlowColor = params.colors.reishiGlow;
    root.add(arrowMesh);

    if (!options.wireframe) {
      const arrowGlow = new THREE.Mesh(arrowGeo, reishiAuraShellMat);
      arrowGlow.name = 'QuincyArrowAura';
      arrowGlow.userData.isEnergyAura = true;
      arrowGlow.userData.edgeGlowColor = params.colors.reishiGlow;
      root.add(arrowGlow);
    }
  }

  // 6. Vollständig Upgrades: Heiligenschein Halo, Reishi Wings, and Orbiting Quincy Sigils!
  const orbitRings: BuiltZanpakuto['orbitRings'] = [];
  const { upper } = getBowNockTips(params);

  const haloData = buildVollstandigHaloMeshData(params);
  if (haloData) {
    const haloGroup = new THREE.Group();
    haloGroup.name = 'QuincyHeiligenscheinHalo';
    // Float the Heiligenschein Halo cleanly above the upper bow arc like an angelic Vollständig crown!
    const haloY =
      params.archetype === 'crossbow'
        ? 0.44
        : upper.y + params.modifiers.haloSize * 0.24 + 0.12;
    const haloZ = -Math.max(0.18, params.bow.arcDepth * 0.42);
    haloGroup.position.set(0, haloY, haloZ);

    const haloTilt = new THREE.Group();
    haloTilt.rotation.x = Math.PI * 0.38;

    const haloGeo = trackGeo(meshDataToBufferGeometry(haloData));
    const haloMesh = new THREE.Mesh(haloGeo, spiritEnergyMat);
    haloMesh.name = 'HeiligenscheinCore';
    haloMesh.userData.isEnergyAura = true;
    haloMesh.userData.edgeGlowColor = params.colors.reishiGlow;
    haloTilt.add(haloMesh);

    if (!options.wireframe) {
      const haloAura = new THREE.Mesh(haloGeo, reishiAuraShellMat);
      haloAura.userData.isEnergyAura = true;
      haloAura.userData.edgeGlowColor = params.colors.reishiGlow;
      haloTilt.add(haloAura);
    }

    haloGroup.add(haloTilt);
    root.add(haloGroup);
    orbitRings.push({
      group: haloGroup,
      anchorY: haloY,
      orbitSpeed: 0.55,
      phase: 0,
    });
  }

  const wingsData = buildVollstandigWingsMeshData(params);
  if (wingsData) {
    const wingsGeo = trackGeo(meshDataToBufferGeometry(wingsData));
    const wingsMesh = new THREE.Mesh(wingsGeo, reishiLimbMat);
    wingsMesh.name = 'QuincyVollstandigWings';
    wingsMesh.userData.isEnergyAura = true;
    wingsMesh.userData.edgeGlowColor = params.colors.reishiGlow;
    root.add(wingsMesh);

    if (!options.wireframe) {
      const wingsAura = new THREE.Mesh(wingsGeo, reishiAuraShellMat);
      wingsAura.name = 'QuincyWingsAura';
      wingsAura.userData.isEnergyAura = true;
      wingsAura.userData.edgeGlowColor = params.colors.reishiGlow;
      root.add(wingsAura);
    }
  }

  // Orbiting Floating Quincy Sigils (Vollständig)
  const sigilCount = params.modifiers.floatingSigils;
  if (sigilCount > 0) {
    const sigilCross = buildQuincyCrossMeshData(
      params.riser.crossStyle === 'none' ? 'classic_cross' : params.riser.crossStyle,
      0.068,
      0.012,
    );
    if (sigilCross) {
      const sigilGeo = trackGeo(meshDataToBufferGeometry(sigilCross));
      const ringGeo = trackGeo(new THREE.TorusGeometry(0.088, 0.006, 8, 24));
      const orbitR = Math.max(0.28, params.bow.arcDepth * 0.72);

      for (let i = 0; i < sigilCount; i++) {
        const g = new THREE.Group();
        g.name = `QuincySigil_${i + 1}`;
        const frac = sigilCount === 1 ? 0 : (i / (sigilCount - 1) - 0.5) * 1.1;
        const anchorY = params.archetype === 'crossbow' ? 0.14 : frac * params.bow.height * 0.42;
        g.position.set(0, anchorY, 0.04);

        const pivot = new THREE.Group();
        pivot.position.set(orbitR, 0, 0);
        const crossM = new THREE.Mesh(sigilGeo, spiritEnergyMat);
        crossM.userData.isEnergyAura = true;
        crossM.userData.edgeGlowColor = params.colors.reishiGlow;
        const ringM = new THREE.Mesh(ringGeo, spiritEnergyMat);
        ringM.userData.isEnergyAura = true;
        ringM.userData.edgeGlowColor = params.colors.reishiGlow;
        pivot.add(crossM, ringM);
        g.add(pivot);
        root.add(g);

        orbitRings.push({
          group: g,
          anchorY,
          orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.65 + i * 0.14),
          phase: (i / sigilCount) * Math.PI * 2,
        });
      }
    }
  }

  // Create a lightweight proxy ShaderMaterial uniform updater so studioScene's single auraMaterial.uniforms.uTime updates all Quincy energy shaders!
  const proxyAuraShader = animatedShaders[0] ?? null;
  if (proxyAuraShader && animatedShaders.length > 1) {
    const sharedTimeUniform = proxyAuraShader.uniforms.uTime;
    for (let i = 1; i < animatedShaders.length; i++) {
      animatedShaders[i].uniforms.uTime = sharedTimeUniform;
    }
  }

  const metrics = computeQuincyMetrics(params, [
    limbsData,
    riserData.grip,
    riserData.frame,
    crossData,
    stringData,
    arrowData,
    haloData,
    wingsData,
  ]);

  return {
    root,
    orbitRings,
    auraMaterial: proxyAuraShader,
    wireframeMaterials,
    metrics,
    dispose: () => {
      for (const g of disposableGeometries) g.dispose();
      for (const m of disposableMaterials) m.dispose();
      for (const t of disposableTextures) t.dispose();
    },
  };
}
