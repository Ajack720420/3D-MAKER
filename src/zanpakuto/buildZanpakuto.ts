import * as THREE from 'three';
import {
  buildBladeBandagesMeshData,
  buildBladeMeshData,
  buildDualConnectingChainMeshData,
  buildEnergyAuraMeshData,
  buildFloatingRingsData,
  buildGuardMeshData,
  buildHabakiMeshData,
  buildHiltFittingsMeshData,
  buildHiltMeshData,
  buildPommelAttachmentMeshData,
  computeWeaponMetrics,
  getPommelAnchorY,
  MeshData,
  resolveEffectiveHiltStyle,
  WeaponMetrics,
} from './proceduralMath';
import {
  createBladeTextures,
  createHiltWrapTextures,
  createOfudaTexture,
  createToonGradientMap,
} from './proceduralTextures';
import { ResolvedWeaponParams } from './types';

export interface BuiltZanpakuto {
  /** Root group positioned with hilt grip center strictly at local (0, 0, 0) */
  root: THREE.Group;
  /** Animated orbiting rings (Bankai / Shikai) */
  orbitRings: Array<{
    group: THREE.Group;
    anchorY: number;
    orbitSpeed: number;
    phase: number;
  }>;
  /** Animated energy aura shader material (if active) */
  auraMaterial: THREE.ShaderMaterial | null;
  /** Wireframe-toggleable core materials */
  wireframeMaterials: THREE.Material[];
  /** Metrics for HUD readout */
  metrics: WeaponMetrics;
  /** Disposes all GPU geometries, materials, and textures created for this build */
  dispose: () => void;
}

export function meshDataToBufferGeometry(data: MeshData): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(data.indices, 1));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Enhances Three.js MeshToonMaterial with a crisp anime Fresnel rim-light highlight.
 */
function createCelToonMaterial(options: {
  color: string | number;
  gradientMap: THREE.DataTexture;
  map?: THREE.Texture;
  bumpMap?: THREE.Texture;
  bumpScale?: number;
  emissive?: string | number;
  emissiveIntensity?: number;
  rimColor?: string | number;
  rimStrength?: number;
  side?: THREE.Side;
  wireframe?: boolean;
}): THREE.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color: new THREE.Color(options.color),
    gradientMap: options.gradientMap,
    map: options.map ?? null,
    bumpMap: options.bumpMap ?? null,
    bumpScale: options.bumpScale ?? 0.003,
    emissive: options.emissive !== undefined ? new THREE.Color(options.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: options.emissiveIntensity ?? 0,
    side: options.side ?? THREE.FrontSide,
    wireframe: options.wireframe ?? false,
  });

  const rimCol = new THREE.Color(options.rimColor ?? '#ffffff');
  const rimPower = options.rimStrength ?? 0.35;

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
        float celRim = smoothstep(0.62, 0.72, rimDot) * uRimStrength;
        gl_FragColor.rgb += uRimColor * celRim;
        #include <dithering_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => `zan-toon-rim-${rimPower.toFixed(2)}`;

  return mat;
}

/**
 * Creates a crisp inverted-hull anime ink outline mesh (excluded from Unity GLB export).
 */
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
 * Stylized Bleach reiatsu energy aura edge shader for Shikai / Bankai states.
 */
function createEnergyAuraMaterial(edgeGlowHex: string, intensity: number): THREE.ShaderMaterial {
  const glowColor = new THREE.Color(edgeGlowHex);
  const coreColor = glowColor.clone().lerp(new THREE.Color('#ffffff'), 0.55);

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
        vec3 pos = position;
        float wave = sin(uv.y * 18.0 - uTime * 5.0) * 0.004 + cos(uv.y * 31.0 - uTime * 8.0) * 0.0025;
        float edgeMask = smoothstep(0.65, 0.0, uv.x);
        pos += normalize(normal) * (0.003 + wave * edgeMask);
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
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

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float edgeZone = smoothstep(0.75, 0.0, vUv.x);
        float tipBoost = smoothstep(0.65, 1.0, vUv.y) * 0.45;
        float n1 = noise(vec2(vUv.x * 7.0, vUv.y * 16.0 - uTime * 3.4));
        float n2 = noise(vec2(vUv.x * 14.0 + 3.1, vUv.y * 28.0 - uTime * 6.0));
        float energy = (edgeZone + tipBoost) * (0.65 + 0.55 * n1 + 0.3 * n2);

        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPos))), 1.5);
        energy += fresnel * 0.45;

        float alphaBand = smoothstep(0.46, 0.54, energy);
        float coreBand = smoothstep(0.82, 0.9, energy);

        if (alphaBand < 0.05) discard;

        vec3 finalCol = mix(uColor, uCoreColor, coreBand) * (0.9 + 0.35 * uIntensity);
        gl_FragColor = vec4(finalCol, alphaBand * min(0.86, 0.48 * uIntensity));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Builds the complete procedural Zanpakuto Three.js assembly from ResolvedWeaponParams.
 * Strictly preserves hilt grip center at local (0, 0, 0). Supports single & paired Dual-Wield builds.
 */
export function buildZanpakutoAssembly(
  params: ResolvedWeaponParams,
  options: {
    wireframe: boolean;
    darkBackdrop: boolean;
    maxAnisotropy: number;
  },
): BuiltZanpakuto {
  const root = new THREE.Group();
  root.name = `Zanpakuto_${params.state}`;

  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableMaterials: THREE.Material[] = [];
  const disposableTextures: THREE.Texture[] = [];
  const wireframeMaterials: THREE.Material[] = [];

  const trackGeo = (g: THREE.BufferGeometry) => {
    disposableGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T, wireable = true): T => {
    disposableMaterials.push(m);
    if (wireable) wireframeMaterials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposableTextures.push(t);
    return t;
  };

  const grad3 = trackTex(createToonGradientMap(3));
  const grad4 = trackTex(createToonGradientMap(4));

  const bladeTextures = createBladeTextures({
    steelColor: params.colors.bladeSteel,
    edgeGlowColor: params.colors.edgeGlow,
    hamonPattern: params.surface.hamonPattern,
    bladePattern: params.surface.bladePattern,
    battleScratches: params.surface.battleScratches,
    energyEdgeActive: params.modifiers.energyAuraEdge,
    isTwoToneDefault:
      params.archetype === 'cleaver' ||
      params.archetype === 'twin_scythe' ||
      params.archetype === 'scimitar',
    maxAnisotropy: options.maxAnisotropy,
  });
  trackTex(bladeTextures.map);
  trackTex(bladeTextures.bumpMap);

  const hiltTextures = createHiltWrapTextures({
    wrapPattern: params.hilt.wrapPattern,
    hiltWrapColor: params.colors.hiltWrap,
    samegawaColor: params.colors.samegawa,
    maxAnisotropy: options.maxAnisotropy,
  });
  trackTex(hiltTextures.map);
  trackTex(hiltTextures.bumpMap);

  const ofudaTexture = trackTex(
    createOfudaTexture(params.colors.hiltWrap, options.maxAnisotropy),
  );

  const outlineColor = options.darkBackdrop ? 0x050608 : 0x111318;
  const outlineScale = params.state === 'bankai' ? 0.0025 : 0.002;

  // Shared Cel-Shaded Materials
  const bladeMat = trackMat(
    createCelToonMaterial({
      color: '#ffffff',
      gradientMap: grad4,
      map: bladeTextures.map,
      bumpMap: bladeTextures.bumpMap,
      bumpScale: 0.0035,
      emissive: params.modifiers.energyAuraEdge ? params.colors.edgeGlow : '#000000',
      emissiveIntensity: params.modifiers.energyAuraEdge ? 0.14 * params.modifiers.auraIntensity : 0,
      rimColor: params.modifiers.energyAuraEdge ? params.colors.edgeGlow : '#e2e8f0',
      rimStrength: params.modifiers.energyAuraEdge ? 0.55 : 0.36,
      wireframe: options.wireframe,
    }),
  );

  const guardMat = trackMat(
    createCelToonMaterial({
      color: params.colors.guardMetal,
      gradientMap: grad3,
      rimColor: '#cbd5e1',
      rimStrength: 0.32,
      wireframe: options.wireframe,
    }),
  );

  const habakiMat = trackMat(
    createCelToonMaterial({
      color: params.colors.guardMetal,
      gradientMap: grad3,
      emissive: params.colors.guardMetal,
      emissiveIntensity: 0.08,
      rimColor: '#f8fafc',
      rimStrength: 0.4,
      wireframe: options.wireframe,
    }),
  );

  const hiltMat = trackMat(
    createCelToonMaterial({
      color: '#ffffff',
      gradientMap: grad3,
      map: hiltTextures.map,
      bumpMap: hiltTextures.bumpMap,
      bumpScale: 0.0045,
      rimColor: '#e2e8f0',
      rimStrength: 0.18,
      wireframe: options.wireframe,
    }),
  );

  const clothMat = trackMat(
    createCelToonMaterial({
      color: params.colors.hiltWrap,
      gradientMap: grad3,
      rimColor: '#ffffff',
      rimStrength: 0.16,
      side: THREE.DoubleSide,
      wireframe: options.wireframe,
    }),
  );

  const ofudaMat = trackMat(
    createCelToonMaterial({
      color: '#ffffff',
      gradientMap: grad3,
      map: ofudaTexture,
      rimColor: '#fef3c7',
      rimStrength: 0.2,
      wireframe: options.wireframe,
    }),
  );

  const glowOrbMat = trackMat(
    createCelToonMaterial({
      color: params.colors.edgeGlow,
      gradientMap: grad3,
      emissive: params.colors.edgeGlow,
      emissiveIntensity: 0.65,
      rimColor: '#ffffff',
      rimStrength: 0.78,
      wireframe: options.wireframe,
    }),
  );

  const ringMat = trackMat(
    createCelToonMaterial({
      color: params.colors.guardMetal,
      gradientMap: grad3,
      emissive: params.colors.edgeGlow,
      emissiveIntensity: 0.42,
      rimColor: params.colors.edgeGlow,
      rimStrength: 0.72,
      wireframe: options.wireframe,
    }),
  );

  const bandageTextures = createHiltWrapTextures({
    wrapPattern: 'bandages',
    hiltWrapColor: params.colors.hiltWrap,
    samegawaColor: params.colors.samegawa,
    maxAnisotropy: options.maxAnisotropy,
  });
  trackTex(bandageTextures.map);
  trackTex(bandageTextures.bumpMap);
  const bandageMat = trackMat(
    createCelToonMaterial({
      color: '#ffffff',
      gradientMap: grad3,
      map: bandageTextures.map,
      bumpMap: bandageTextures.bumpMap,
      bumpScale: 0.003,
      rimColor: '#ffffff',
      rimStrength: 0.2,
      side: THREE.DoubleSide,
      wireframe: options.wireframe,
    }),
  );

  const allMeshesForMetrics: MeshData[] = [];

  const addPart = (
    name: string,
    data: MeshData,
    material: THREE.Material,
    outlineWidth = outlineScale,
    parent: THREE.Object3D = root,
    recordForMetrics = true,
  ): THREE.Mesh | null => {
    if (data.positions.length === 0 || data.indices.length === 0) return null;
    if (recordForMetrics) allMeshesForMetrics.push(data);
    const geo = trackGeo(meshDataToBufferGeometry(data));
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    if (outlineWidth > 0 && !options.wireframe) {
      const outline = createAnimeOutlineMesh(geo, outlineWidth, outlineColor);
      disposableMaterials.push(outline.material as THREE.Material);
      mesh.add(outline);
    }

    return mesh;
  };

  // Pre-build reusable geometry data once (shared across primary & secondary twin when Dual-Wield is active!)
  const isDual = params.modifiers.dualWield;
  const hasConnectingChain =
    isDual &&
    params.archetype !== 'double_blade' &&
    (params.hilt.pommelAttachment === 'chain' ||
      params.hilt.pommelAttachment === 'ofuda_chain' ||
      params.modifiers.chainAttachments);

  const bladeData = buildBladeMeshData(params);
  const habakiData = buildHabakiMeshData(params);
  const guardData = buildGuardMeshData(params);
  const hiltData = buildHiltMeshData(params);
  const fittingsData = buildHiltFittingsMeshData(params);
  const pommelData = buildPommelAttachmentMeshData(params, {
    suppressDanglingChain: hasConnectingChain,
  });
  const bandageData = buildBladeBandagesMeshData(params);

  let auraMaterial: THREE.ShaderMaterial | null = null;
  let auraData: MeshData | null = null;
  if (params.modifiers.energyAuraEdge) {
    auraData = buildEnergyAuraMeshData(params);
    if (auraData.positions.length > 0) {
      auraMaterial = trackMat(
        createEnergyAuraMaterial(params.colors.edgeGlow, params.modifiers.auraIntensity),
        false,
      );
      auraMaterial.wireframe = options.wireframe;
      wireframeMaterials.push(auraMaterial);
    }
  }

  const populateSingleWeapon = (parent: THREE.Object3D, suffix: string, recordMetrics: boolean) => {
    addPart(`Blade${suffix}`, bladeData, bladeMat, outlineScale * 0.95, parent, recordMetrics);
    addPart(`Habaki${suffix}`, habakiData, habakiMat, outlineScale * 0.7, parent, recordMetrics);
    addPart(`Tsuba_Guard${suffix}`, guardData, guardMat, outlineScale * 0.85, parent, recordMetrics);
    addPart(`Tsuka_Hilt${suffix}`, hiltData, hiltMat, outlineScale * 0.75, parent, recordMetrics);
    addPart(`Kashira_Fittings${suffix}`, fittingsData, guardMat, outlineScale * 0.75, parent, recordMetrics);

    addPart(`Pommel_Metal${suffix}`, pommelData.metalMesh, guardMat, outlineScale * 0.65, parent, recordMetrics);
    addPart(`Pommel_Cloth${suffix}`, pommelData.clothMesh, clothMat, 0, parent, recordMetrics);
    addPart(`Pommel_Ofuda${suffix}`, pommelData.ofudaMesh, ofudaMat, outlineScale * 0.45, parent, recordMetrics);
    addPart(`Pommel_Orb${suffix}`, pommelData.glowOrbMesh, glowOrbMat, outlineScale * 0.5, parent, recordMetrics);

    addPart(`Blade_Bandages${suffix}`, bandageData, bandageMat, 0, parent, recordMetrics);

    if (auraData && auraMaterial && auraData.positions.length > 0) {
      if (recordMetrics) allMeshesForMetrics.push(auraData);
      const auraGeo = trackGeo(meshDataToBufferGeometry(auraData));
      const auraMesh = new THREE.Mesh(auraGeo, auraMaterial);
      auraMesh.name = `Energy_Aura_Edge${suffix}`;
      auraMesh.userData.isEnergyAura = true;
      auraMesh.userData.edgeGlowColor = params.colors.edgeGlow;
      auraMesh.renderOrder = 4;
      parent.add(auraMesh);
    }
  };

  if (!isDual) {
    populateSingleWeapon(root, '', true);
  } else {
    // Paired Dual-Wield showcase pose centered cleanly around root (0,0,0)!
    const primaryGroup = new THREE.Group();
    primaryGroup.name = 'Weapon_Primary';
    primaryGroup.rotation.order = 'YXZ';

    const secondaryGroup = new THREE.Group();
    secondaryGroup.name = 'Weapon_Secondary';
    secondaryGroup.rotation.order = 'YXZ';

    const isWidePole = params.archetype === 'twin_scythe' || params.archetype === 'scythe';
    if (isWidePole) {
      // Fan twin scythes gracefully apart (Hisagi Kazeshini stance) so crescent blades never clip
      primaryGroup.position.set(0.05, 0, 0.42);
      primaryGroup.rotation.set(0.24, 0, 0);

      secondaryGroup.position.set(-0.05, 0, -0.42);
      secondaryGroup.rotation.set(0.24, Math.PI, 0);
    } else {
      // Iconic crossed-X twin sword showcase (Katen Kyokotsu & Sogyo no Kotowari manga silhouette!)
      primaryGroup.position.set(0.036, 0, 0.3);
      primaryGroup.rotation.set(-0.34, 0, 0);

      secondaryGroup.position.set(-0.036, 0, -0.3);
      secondaryGroup.rotation.set(-0.34, Math.PI, 0);
    }

    populateSingleWeapon(primaryGroup, '_L', true);
    populateSingleWeapon(secondaryGroup, '_R', false);
    root.add(primaryGroup);
    root.add(secondaryGroup);

    // Connect the two pommels with a draped catenary link chain (and Ofuda talismans if ofuda_chain!)
    if (hasConnectingChain) {
      primaryGroup.updateMatrix();
      secondaryGroup.updateMatrix();
      const hiltStyle = resolveEffectiveHiltStyle(params);
      const localPommel = new THREE.Vector3(
        0,
        getPommelAnchorY(params),
        hiltStyle === 'katana_tsuka' ? -params.hilt.curve : 0,
      );
      const pStart = localPommel.clone().applyMatrix4(primaryGroup.matrix);
      const pEnd = localPommel.clone().applyMatrix4(secondaryGroup.matrix);
      const sag = Math.max(0.24, params.modifiers.chainLength * 0.48);

      const bridge = buildDualConnectingChainMeshData(
        { x: pStart.x, y: pStart.y, z: pStart.z },
        { x: pEnd.x, y: pEnd.y, z: pEnd.z },
        sag,
        params.hilt.pommelAttachment === 'ofuda_chain',
      );
      addPart('Dual_Connecting_Chain', bridge.metalMesh, guardMat, outlineScale * 0.6, root, true);
      addPart('Dual_Connecting_Ofuda', bridge.ofudaMesh, ofudaMat, outlineScale * 0.45, root, true);
    }
  }

  // Floating Orbiting Rings (Shikai / Bankai modifier)
  const orbitRings: BuiltZanpakuto['orbitRings'] = [];
  const ringDescs = buildFloatingRingsData(params);
  for (let i = 0; i < ringDescs.length; i++) {
    const desc = ringDescs[i];
    const ringGroup = new THREE.Group();
    ringGroup.name = `Floating_Ring_${i + 1}`;
    ringGroup.position.set(0, desc.anchorY, 0);
    ringGroup.rotation.set(desc.tiltX, desc.phase, desc.tiltZ);
    root.add(ringGroup);

    addPart(`Ring_Mesh_${i + 1}`, desc.mesh, ringMat, outlineScale * 0.6, ringGroup, true);
    orbitRings.push({
      group: ringGroup,
      anchorY: desc.anchorY,
      orbitSpeed: desc.orbitSpeed,
      phase: desc.phase,
    });
  }

  const metrics = computeWeaponMetrics(params, allMeshesForMetrics, isDual ? 2 : 1);

  return {
    root,
    orbitRings,
    auraMaterial,
    wireframeMaterials,
    metrics,
    dispose: () => {
      for (const g of disposableGeometries) g.dispose();
      for (const m of disposableMaterials) m.dispose();
      for (const t of disposableTextures) t.dispose();
    },
  };
}

/**
 * Builds a stylized 1.75m Shinigami / anime human scale reference silhouette standing on the floor (y = 0..1.75m),
 * facing +X so it stands naturally beside the sword's full side profile.
 */
export function buildHumanScaleReference(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'ScaleReference_175cm';

  const bodyMat = new THREE.MeshToonMaterial({
    color: 0x7c8aa0,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });

  const addPart = (
    geo: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number,
    rx = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) => {
    const m = new THREE.Mesh(geo, bodyMat);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    m.scale.set(sx, sy, sz);
    group.add(m);
  };

  addPart(new THREE.SphereGeometry(0.105, 18, 14), 0, 1.635, 0, 0, 0, 0.92, 1.08, 0.92);
  addPart(new THREE.CylinderGeometry(0.044, 0.052, 0.1, 12), 0, 1.5, 0);
  addPart(new THREE.CylinderGeometry(0.165, 0.125, 0.44, 16), 0, 1.25, 0, 0, 0, 0.68, 1, 1.05);
  addPart(new THREE.SphereGeometry(0.068, 12, 10), 0, 1.43, -0.175);
  addPart(new THREE.SphereGeometry(0.068, 12, 10), 0, 1.43, 0.175);
  addPart(new THREE.CapsuleGeometry(0.042, 0.48, 6, 10), 0.01, 1.15, -0.21, 0.09, 0);
  addPart(new THREE.CapsuleGeometry(0.042, 0.48, 6, 10), 0.01, 1.15, 0.21, -0.09, 0);
  addPart(new THREE.CylinderGeometry(0.135, 0.21, 0.34, 16), 0, 0.87, 0, 0, 0, 0.72, 1, 1.08);
  addPart(new THREE.CapsuleGeometry(0.062, 0.64, 6, 12), 0, 0.39, -0.095);
  addPart(new THREE.CapsuleGeometry(0.062, 0.64, 6, 12), 0, 0.39, 0.095);
  addPart(new THREE.BoxGeometry(0.21, 0.045, 0.085), 0.04, 0.0225, -0.095);
  addPart(new THREE.BoxGeometry(0.21, 0.045, 0.085), 0.04, 0.0225, 0.095);

  const tickPoints: THREE.Vector3[] = [
    new THREE.Vector3(0, 0, -0.34),
    new THREE.Vector3(0, 1.75, -0.34),
  ];
  for (let h = 0; h <= 1.75 + 0.001; h += 0.25) {
    const isMajor = Math.abs(h % 0.5) < 0.01 || Math.abs(h - 1.75) < 0.01;
    const tickW = isMajor ? 0.09 : 0.045;
    tickPoints.push(new THREE.Vector3(0, h, -0.34), new THREE.Vector3(0, h, -0.34 + tickW));
  }
  tickPoints.push(new THREE.Vector3(0, 1.75, -0.34), new THREE.Vector3(0, 1.75, 0.78));

  const rulerGeo = new THREE.BufferGeometry().setFromPoints(tickPoints);
  const rulerMat = new THREE.LineBasicMaterial({
    color: 0x94a3b8,
    transparent: true,
    opacity: 0.65,
  });
  group.add(new THREE.LineSegments(rulerGeo, rulerMat));

  return group;
}
