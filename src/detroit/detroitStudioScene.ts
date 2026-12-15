import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  buildBodyArmorProp,
  buildCannabisJarProp,
  buildCompactPistolProp,
  buildGrenadeProp,
  BuiltDetroitAsset,
  HingedPartSpec,
  isLoopingClipName,
} from './assetBuildHelpers';
import { buildDetroitAsset } from './buildDetroitAsset';
import { finalizeBuiltDetroitAsset } from './detroitAnimations';
import {
  createDefaultDetroitOptions,
  DetroitAssetId,
  DetroitAssetMetrics,
  DetroitStudioOptions,
  getAssetById,
} from './detroitTypes';
import { StandalonePropId } from './exportDetroitAssets';
import {
  buildArmoredAlarmControlHubProp,
  buildCobaltStrobeBeaconProp,
  buildExteriorArmoredSirenProp,
  buildInteriorPiezoSirenProp,
  buildRedStrobeBeaconProp,
  buildWallHornStrobeComboProp,
} from './kits/buildKit10AlarmSystem';
import { buildDdr5RamStickProp, buildDdr5RetailBoxProp } from './kits/buildKit13Microcenter';
import { createDetroitMaterials } from './pbrMaterials';
import { createDetroitTextures } from './pbrTextures';

export type DetroitCameraViewId = 'hero' | 'front' | 'side' | 'closeup' | 'scale';

export interface DetroitStudioHandle {
  updateAsset: (options: DetroitStudioOptions) => DetroitAssetMetrics;
  setCameraView: (view: DetroitCameraViewId) => void;
  setDarkBackdrop: (dark: boolean) => void;
  setWireframe: (enabled: boolean) => void;
  setShowScaleRef: (visible: boolean) => void;
  setAnimationClip: (clipName: string | null) => void;
  setAnimationPlaying: (playing: boolean) => void;
  resetAnimationPose: () => void;
  getAssetRoot: () => THREE.Group | null;
  getActiveBuiltAsset: () => BuiltDetroitAsset | null;
  buildAssetForExport: (assetId: DetroitAssetId, overrideOpts?: Partial<DetroitStudioOptions>) => BuiltDetroitAsset;
  buildPropForExport: (propId: StandalonePropId) => BuiltDetroitAsset;
  dispose: () => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Builds a clean 1.75m human silhouette reference figure seated on Y = 0 for Unity scale checks.
 */
function buildScaleSilhouette(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Scale_Reference_175cm';
  const mat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.72,
    metalness: 0.08,
    transparent: true,
    opacity: 0.48,
  });

  const addSeg = (geo: THREE.BufferGeometry, x: number, y: number, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    g.add(m);
  };

  // Legs
  addSeg(new THREE.CapsuleGeometry(0.068, 0.72, 6, 12), -0.1, 0.43);
  addSeg(new THREE.CapsuleGeometry(0.068, 0.72, 6, 12), 0.1, 0.43);
  // Torso + chest
  addSeg(new THREE.CapsuleGeometry(0.16, 0.44, 6, 14), 0, 1.12);
  // Arms
  addSeg(new THREE.CapsuleGeometry(0.052, 0.52, 5, 10), -0.25, 1.08);
  addSeg(new THREE.CapsuleGeometry(0.052, 0.52, 5, 10), 0.25, 1.08);
  // Head (crown right around 1.75m)
  addSeg(new THREE.SphereGeometry(0.115, 16, 12), 0, 1.635);

  return g;
}

export function createDetroitStudioScene(
  container: HTMLDivElement,
  initialOptions: DetroitStudioOptions,
  visualPrefs: { darkBackdrop: boolean; wireframe: boolean; showScaleRef: boolean },
  onContextLost?: () => void,
  onAnimationStateChange?: (state: { clipName: string | null; playing: boolean }) => void,
): DetroitStudioHandle {
  const isSoftwareGl = detectSoftwareWebGL();

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(
    container.clientWidth || window.innerWidth,
    container.clientHeight || window.innerHeight,
  );

  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.setAttribute('data-testid', 'detroit-3d-canvas');
  container.appendChild(canvas);

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    onContextLost?.();
  };
  canvas.addEventListener('webglcontextlost', handleContextLost);

  const darkBg = new THREE.Color('#0c0f15');
  const lightBg = new THREE.Color('#dde2e8');

  const scene = new THREE.Scene();
  scene.background = (visualPrefs.darkBackdrop ? darkBg : lightBg).clone();
  const fog = new THREE.Fog(scene.background.clone(), 10, 32);
  scene.fog = fog;

  // Studio IBL Reflections via RoomEnvironment (runs on GPU & Software WebGL)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = visualPrefs.darkBackdrop ? 1.05 : 1.05;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(
    36,
    (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
    0.004,
    60,
  );

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minPolarAngle = 0.08;
  controls.minDistance = 0.04;
  controls.maxDistance = 14;
  controls.enablePan = true;

  // Studio Three-Point PBR Lighting Rig
  const hemiLight = new THREE.HemisphereLight('#f2f6fc', '#464d59', 1.05);
  hemiLight.position.set(0, 8, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#fff6eb', 2.45);
  keyLight.position.set(3.4, 5.2, 4.2);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.2;
  keyLight.shadow.camera.far = 16;
  keyLight.shadow.camera.left = -2.6;
  keyLight.shadow.camera.right = 2.6;
  keyLight.shadow.camera.top = 2.6;
  keyLight.shadow.camera.bottom = -2.6;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.015;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight('#d3e3f8', 1.25);
  fillLight.position.set(-4.2, 3.0, 2.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight('#eef4ff', 1.5);
  rimLight.position.set(-1.5, 4.0, -4.5);
  scene.add(rimLight);

  let overheadSoftbox: THREE.RectAreaLight | null = null;
  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    overheadSoftbox = new THREE.RectAreaLight('#ffffff', 3.4, 3.6, 2.0);
    overheadSoftbox.position.set(0, 3.4, 0.8);
    overheadSoftbox.lookAt(0, 0.4, 0);
    scene.add(overheadSoftbox);
  }

  // Ground Plane, Fine Studio Grid, and Soft Radial Contact Shadow
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  let currentWear = initialOptions.wearLevel;
  let texSet = createDetroitTextures(maxAniso, currentWear);
  let materials = createDetroitMaterials(texSet, isSoftwareGl);

  const floorGeo = new THREE.CircleGeometry(24, 48);
  floorGeo.rotateX(-Math.PI * 0.5);
  const floorMat = new THREE.MeshStandardMaterial({
    color: visualPrefs.darkBackdrop ? 0x10141c : 0xcbd2da,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.14,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  const gridHelper = new THREE.GridHelper(10, 20, 0x3b4454, 0x262d3a);
  gridHelper.position.y = 0.001;
  const gridMats = Array.isArray(gridHelper.material) ? gridHelper.material : [gridHelper.material];
  for (const gm of gridMats) {
    gm.transparent = true;
    gm.opacity = 0.24;
  }
  scene.add(gridHelper);

  const shadowGeo = new THREE.PlaneGeometry(1, 1);
  shadowGeo.rotateX(-Math.PI * 0.5);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: texSet.contactShadowMap,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const contactShadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadowMesh.position.y = 0.002;
  scene.add(contactShadowMesh);

  const scaleRef = buildScaleSilhouette();
  scaleRef.visible = visualPrefs.showScaleRef;
  scene.add(scaleRef);

  const assetHolder = new THREE.Group();
  assetHolder.name = 'Detroit_Asset_Holder';
  scene.add(assetHolder);

  let currentOptions: DetroitStudioOptions = { ...initialOptions };
  let activeBuilt: BuiltDetroitAsset | null = null;
  let activeView: DetroitCameraViewId = 'hero';
  let currentWireframe = visualPrefs.wireframe;
  let currentDark = visualPrefs.darkBackdrop;

  let currentDoorFactor = initialOptions.doorOpen ? 1 : 0;
  let targetDoorFactor = currentDoorFactor;
  let currentExplodeFactor = initialOptions.explodeAmount;
  let targetExplodeFactor = currentExplodeFactor;

  let mixer: THREE.AnimationMixer | null = null;
  let activeAction: THREE.AnimationAction | null = null;
  let activeClipName: string | null = null;
  let clipPlaying = false;
  let cameraPatrolPhase = 0;
  const restTransforms = new Map<
    THREE.Object3D,
    { p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3 }
  >();

  let camTransition: { pos: THREE.Vector3; target: THREE.Vector3; fov: number } | null = null;
  let disposed = false;
  let frameId = 0;
  let renderBusy = false;
  let renderDirty = false;
  let lastTime = performance.now();

  function captureRestTransforms(root: THREE.Object3D) {
    restTransforms.clear();
    root.traverse((obj) => {
      restTransforms.set(obj, {
        p: obj.position.clone(),
        q: obj.quaternion.clone(),
        s: obj.scale.clone(),
      });
    });
  }

  function restoreRestTransforms(built: BuiltDetroitAsset) {
    for (const [obj, tr] of restTransforms.entries()) {
      obj.position.copy(tr.p);
      obj.quaternion.copy(tr.q);
      obj.scale.copy(tr.s);
    }
    // Re-sync hinged parts to their true rest pose (regardless of options.doorOpen build offset)
    for (const h of built.hingedParts) {
      h.group.rotation[h.axis] = h.closedRad;
      if (h.openSlideOffset) {
        h.group.position.copy(h.closedPos);
      }
    }
    for (const e of built.explodableParts) {
      e.object.position.copy(e.restPos);
    }
  }

  function clearActiveMixer() {
    if (mixer) {
      mixer.stopAllAction();
      mixer.uncacheRoot(mixer.getRoot());
      mixer = null;
    }
    activeAction = null;
    activeClipName = null;
    clipPlaying = false;
  }

  function updateAssetShadowsAndContact(built: BuiltDetroitAsset) {
    built.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(built.root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    if (!box.isEmpty()) {
      box.getSize(size);
      box.getCenter(center);
    } else {
      size.set(0.5, 0.5, 0.5);
    }

    const sx = Math.max(0.06, size.x * 1.45);
    const sz = Math.max(0.06, size.z * 1.45);
    contactShadowMesh.scale.set(sx, 1, sz);
    contactShadowMesh.position.set(center.x, 0.002, center.z);

    scaleRef.position.set(box.max.x + 0.55, 0, 0);

    // Adjust directional shadow frustum tightly around small or large props
    const span = Math.max(0.4, size.length());
    if (keyLight.castShadow) {
      const r = Math.min(4.0, Math.max(0.45, span * 1.1));
      keyLight.shadow.camera.left = -r;
      keyLight.shadow.camera.right = r;
      keyLight.shadow.camera.top = r;
      keyLight.shadow.camera.bottom = -r;
      keyLight.shadow.camera.updateProjectionMatrix();
    }
  }

  function applyArticulation(built: BuiltDetroitAsset) {
    for (const h of built.hingedParts) {
      const ang = THREE.MathUtils.lerp(h.closedRad, h.openRad, currentDoorFactor);
      h.group.rotation[h.axis] = ang;
      if (h.openSlideOffset) {
        h.group.position.set(
          h.closedPos.x + h.openSlideOffset.x * currentDoorFactor,
          h.closedPos.y + h.openSlideOffset.y * currentDoorFactor,
          h.closedPos.z + h.openSlideOffset.z * currentDoorFactor,
        );
      }
    }

    for (const e of built.explodableParts) {
      // Preserve slide offset if also hinged
      const hingedMatch = built.hingedParts.find((h) => h.group === e.object);
      const baseX =
        hingedMatch?.openSlideOffset
          ? hingedMatch.closedPos.x + hingedMatch.openSlideOffset.x * currentDoorFactor
          : e.restPos.x;
      const baseY =
        hingedMatch?.openSlideOffset
          ? hingedMatch.closedPos.y + hingedMatch.openSlideOffset.y * currentDoorFactor
          : e.restPos.y;
      const baseZ =
        hingedMatch?.openSlideOffset
          ? hingedMatch.closedPos.z + hingedMatch.openSlideOffset.z * currentDoorFactor
          : e.restPos.z;

      e.object.position.set(
        baseX + e.explodeOffset.x * currentExplodeFactor,
        baseY + e.explodeOffset.y * currentExplodeFactor,
        baseZ + e.explodeOffset.z * currentExplodeFactor,
      );
    }
  }

  function frameCameraForView(view: DetroitCameraViewId, instant = false) {
    activeView = view;
    if (!activeBuilt) return;

    activeBuilt.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(activeBuilt.root);
    const size = new THREE.Vector3(0.5, 0.5, 0.5);
    const center = new THREE.Vector3(0, 0.25, 0);
    if (!box.isEmpty()) {
      box.getSize(size);
      box.getCenter(center);
    }

    const radius = Math.max(0.025, size.length() * 0.5);
    const fov = view === 'closeup' ? 30 : 35;
    const halfFovRad = THREE.MathUtils.degToRad(fov * 0.5);
    const fitDist = (radius / Math.sin(halfFovRad)) * 1.15;

    controls.minDistance = Math.max(0.03, radius * 0.45);
    controls.maxDistance = Math.max(4.5, radius * 9.0);

    let pos: THREE.Vector3;
    let target = center.clone();

    if (view === 'scale') {
      scaleRef.visible = true;
      const totalBox = box.clone().expandByObject(scaleRef);
      const tSize = new THREE.Vector3();
      const tCenter = new THREE.Vector3();
      totalBox.getSize(tSize);
      totalBox.getCenter(tCenter);
      const tRad = Math.max(0.9, tSize.length() * 0.52);
      const tDist = (tRad / Math.sin(halfFovRad)) * 1.15;
      target = tCenter;
      pos = target.clone().add(new THREE.Vector3(tDist * 0.45, tDist * 0.22, tDist * 0.88));
    } else if (view === 'front') {
      pos = target.clone().add(new THREE.Vector3(0, size.y * 0.12, fitDist));
    } else if (view === 'side') {
      pos = target.clone().add(new THREE.Vector3(fitDist, size.y * 0.14, 0.02));
    } else if (view === 'closeup') {
      const def = getAssetById(currentOptions.selectedAsset);
      if (def.closeUpTargetOffset) {
        target.set(
          def.closeUpTargetOffset[0],
          def.closeUpTargetOffset[1],
          def.closeUpTargetOffset[2],
        );
      }
      const closeDist = Math.max(0.055, fitDist * 0.54);
      pos = target.clone().add(new THREE.Vector3(closeDist * 0.52, closeDist * 0.34, closeDist * 0.78));
    } else {
      // 'hero' 3/4 view
      pos = target.clone().add(new THREE.Vector3(fitDist * 0.62, fitDist * 0.36, fitDist * 0.74));
    }

    if (instant || isSoftwareGl) {
      camera.position.copy(pos);
      controls.target.copy(target);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      controls.update();
      camTransition = null;
    } else {
      camTransition = { pos, target, fov };
    }
    requestRender();
  }

  function rebuildActiveAsset(options: DetroitStudioOptions, refitCamera: boolean): DetroitAssetMetrics {
    if (Math.abs(options.wearLevel - currentWear) > 0.08) {
      currentWear = options.wearLevel;
      const oldTex = texSet;
      const oldMats = materials;
      texSet = createDetroitTextures(maxAniso, currentWear);
      materials = createDetroitMaterials(texSet, isSoftwareGl);
      materials.setWireframe(currentWireframe);
      shadowMat.map = texSet.contactShadowMap;
      shadowMat.needsUpdate = true;
      oldMats.dispose();
      oldTex.dispose();
    }

    clearActiveMixer();

    if (activeBuilt) {
      assetHolder.remove(activeBuilt.root);
      activeBuilt.dispose();
      activeBuilt = null;
    }

    currentOptions = { ...options };
    if (refitCamera) {
      cameraPatrolPhase = 0;
    }
    const built = buildDetroitAsset(options.selectedAsset, materials, options);
    activeBuilt = built;
    assetHolder.add(built.root);
    captureRestTransforms(built.root);

    const newMixer = new THREE.AnimationMixer(built.root);
    newMixer.addEventListener('finished', () => {
      clipPlaying = false;
      onAnimationStateChange?.({ clipName: activeClipName, playing: false });
      requestRender();
    });
    mixer = newMixer;
    onAnimationStateChange?.({ clipName: null, playing: false });

    // Sync target articulation immediately if state requires
    targetDoorFactor = options.doorOpen || options.caseState === 'open' ? 1 : 0;
    targetExplodeFactor = options.explodeAmount;
    if (isSoftwareGl || refitCamera) {
      currentDoorFactor = targetDoorFactor;
      currentExplodeFactor = targetExplodeFactor;
    }

    applyArticulation(built);
    updateAssetShadowsAndContact(built);

    if (refitCamera) {
      frameCameraForView(activeView, true);
    } else {
      requestRender();
    }

    return built.metrics;
  }

  function applyBackdropMood(dark: boolean) {
    currentDark = dark;
    const bg = dark ? darkBg : lightBg;
    scene.background = bg.clone();
    fog.color.copy(bg);
    scene.environmentIntensity = dark ? 0.92 : 1.05;
    floorMat.color.set(dark ? 0x1b2029 : 0xcbd2da);
    gridHelper.visible = true;
    shadowMat.opacity = dark ? 0.72 : 0.48;
  }

  function afterDraw(cb: () => void) {
    if (disposed) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, renderDirty ? 4 : 24);
        }
      };
      frameId = window.setTimeout(poll, 4);
    } else {
      frameId = window.setTimeout(cb, renderDirty ? 4 : 28);
    }
  }

  function stepAnimations(dt: number): boolean {
    let moving = false;
    const speed = isSoftwareGl ? 24 : 9.0;

    if (activeAction && mixer && clipPlaying) {
      mixer.update(dt);
      moving = true;
    } else if (!activeAction) {
      currentDoorFactor = THREE.MathUtils.damp(currentDoorFactor, targetDoorFactor, speed, dt);
      if (Math.abs(currentDoorFactor - targetDoorFactor) > 0.002) {
        moving = true;
      } else {
        currentDoorFactor = targetDoorFactor;
      }

      currentExplodeFactor = THREE.MathUtils.damp(currentExplodeFactor, targetExplodeFactor, speed, dt);
      if (Math.abs(currentExplodeFactor - targetExplodeFactor) > 0.002) {
        moving = true;
      } else {
        currentExplodeFactor = targetExplodeFactor;
      }

      if (activeBuilt) {
        applyArticulation(activeBuilt);

        if (
          currentOptions.selectedAsset === 'kit12_142_metro_security_camera' &&
          currentOptions.switchesActive &&
          currentOptions.cameraRotate
        ) {
          const panPivot = activeBuilt.root.getObjectByName('MT_Camera_PanYaw_Pivot');
          const tiltPivot = activeBuilt.root.getObjectByName('MT_Camera_TiltOptics_Pivot');
          if (panPivot && tiltPivot) {
            cameraPatrolPhase += dt * 1.45;
            panPivot.rotation.y = Math.sin(cameraPatrolPhase) * 0.78;
            tiltPivot.rotation.x = 0.42 + Math.cos(cameraPatrolPhase * 2) * 0.08;
            moving = true;
          }
        }
      }
    }

    if (camTransition) {
      const k = 1 - Math.exp(-8.5 * dt);
      camera.position.lerp(camTransition.pos, k);
      controls.target.lerp(camTransition.target, k);
      camera.fov = THREE.MathUtils.lerp(camera.fov, camTransition.fov, k);
      camera.updateProjectionMatrix();
      if (
        camera.position.distanceTo(camTransition.pos) < 0.004 &&
        controls.target.distanceTo(camTransition.target) < 0.004 &&
        Math.abs(camera.fov - camTransition.fov) < 0.05
      ) {
        camera.position.copy(camTransition.pos);
        controls.target.copy(camTransition.target);
        camera.fov = camTransition.fov;
        camera.updateProjectionMatrix();
        camTransition = null;
      } else {
        moving = true;
      }
    }

    return moving;
  }

  function requestRender() {
    if (disposed) return;
    if (renderBusy) {
      renderDirty = true;
      return;
    }
    renderBusy = true;
    frameId = requestAnimationFrame(() => {
      if (disposed) return;
      renderDirty = false;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const animActive = stepAnimations(dt);
      const ctrlMoved = controls.update();
      renderer.render(scene, camera);
      canvas.setAttribute('data-rendered-asset', currentOptions.selectedAsset);
      canvas.setAttribute('data-rendered-insert', currentOptions.insertType);
      canvas.setAttribute('data-rendered-door', currentDoorFactor > 0.5 ? 'open' : 'closed');
      canvas.setAttribute('data-rendered-anim', activeClipName ?? 'none');
      canvas.setAttribute('data-rendered-anim-playing', clipPlaying ? 'true' : 'false');
      canvas.setAttribute(
        'data-rendered-switches',
        currentOptions.switchesActive ? 'active' : 'disabled',
      );
      canvas.setAttribute(
        'data-rendered-camera-rotate',
        currentOptions.switchesActive && currentOptions.cameraRotate ? 'rotating' : 'stopped',
      );
      const panNode = activeBuilt?.root.getObjectByName('MT_Camera_PanYaw_Pivot');
      canvas.setAttribute(
        'data-rendered-camera-yaw',
        panNode ? panNode.rotation.y.toFixed(3) : 'none',
      );

      const done = () => {
        renderBusy = false;
        if (animActive || ctrlMoved || renderDirty) {
          requestRender();
        }
      };

      if (isSoftwareGl) {
        afterDraw(done);
      } else {
        done();
      }
    });
  }

  const onControlStart = () => {
    camTransition = null;
  };
  const onControlChange = () => {
    requestRender();
  };
  controls.addEventListener('start', onControlStart);
  controls.addEventListener('change', onControlChange);

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    requestRender();
  };
  window.addEventListener('resize', onResize);

  // Initial asset mount & frame
  applyBackdropMood(visualPrefs.darkBackdrop);
  materials.setWireframe(visualPrefs.wireframe);
  rebuildActiveAsset(initialOptions, true);
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }
  requestRender();

  return {
    updateAsset: (nextOptions) => {
      const assetChanged =
        nextOptions.selectedAsset !== currentOptions.selectedAsset ||
        nextOptions.counterVariant !== currentOptions.counterVariant;
      const structuralChanged =
        assetChanged ||
        nextOptions.caseState !== currentOptions.caseState ||
        nextOptions.insertType !== currentOptions.insertType ||
        nextOptions.switchesActive !== currentOptions.switchesActive ||
        nextOptions.showReferenceContext !== currentOptions.showReferenceContext ||
        Math.abs(nextOptions.wearLevel - currentWear) > 0.08;

      if (structuralChanged) {
        return rebuildActiveAsset(nextOptions, assetChanged);
      }

      if (activeAction) {
        mixer?.stopAllAction();
        activeAction = null;
        activeClipName = null;
        clipPlaying = false;
        if (activeBuilt) restoreRestTransforms(activeBuilt);
        onAnimationStateChange?.({ clipName: null, playing: false });
      }
      currentOptions = { ...nextOptions };
      targetDoorFactor = nextOptions.doorOpen || nextOptions.caseState === 'open' ? 1 : 0;
      targetExplodeFactor = nextOptions.explodeAmount;
      if (isSoftwareGl) {
        currentDoorFactor = targetDoorFactor;
        currentExplodeFactor = targetExplodeFactor;
        if (activeBuilt) {
          applyArticulation(activeBuilt);
        }
      }
      requestRender();
      return (
        activeBuilt?.metrics ?? {
          triangleCount: 0,
          vertexCount: 0,
          partCount: 0,
          dimensionsMeters: [0, 0, 0],
          nodes: [],
        }
      );
    },

    setCameraView: (view) => {
      frameCameraForView(view, false);
    },

    setDarkBackdrop: (dark) => {
      applyBackdropMood(dark);
      requestRender();
    },

    setWireframe: (enabled) => {
      currentWireframe = enabled;
      materials.setWireframe(enabled);
      requestRender();
    },

    setShowScaleRef: (visible) => {
      scaleRef.visible = visible;
      if (visible) {
        frameCameraForView('scale', false);
      } else {
        requestRender();
      }
    },

    setAnimationClip: (clipName) => {
      if (!activeBuilt || !mixer) return;
      mixer.stopAllAction();
      restoreRestTransforms(activeBuilt);

      if (!clipName) {
        activeAction = null;
        activeClipName = null;
        clipPlaying = false;
        applyArticulation(activeBuilt);
        onAnimationStateChange?.({ clipName: null, playing: false });
        requestRender();
        return;
      }

      const clip = activeBuilt.animations.find((c) => c.name === clipName);
      if (!clip) {
        activeAction = null;
        activeClipName = null;
        clipPlaying = false;
        applyArticulation(activeBuilt);
        onAnimationStateChange?.({ clipName: null, playing: false });
        requestRender();
        return;
      }

      const loop = isLoopingClipName(clip.name);
      const action = mixer.clipAction(clip);
      action.reset();
      action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
      action.clampWhenFinished = !loop;
      action.paused = false;
      action.play();
      activeAction = action;
      activeClipName = clip.name;
      clipPlaying = true;
      onAnimationStateChange?.({ clipName: clip.name, playing: true });
      requestRender();
    },

    setAnimationPlaying: (playing) => {
      if (!activeBuilt || !mixer) return;
      if (!activeAction && playing && activeBuilt.animations.length > 0) {
        const clip = activeBuilt.animations[0];
        const loop = isLoopingClipName(clip.name);
        const action = mixer.clipAction(clip);
        restoreRestTransforms(activeBuilt);
        action.reset();
        action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
        action.clampWhenFinished = !loop;
        action.paused = false;
        action.play();
        activeAction = action;
        activeClipName = clip.name;
        clipPlaying = true;
        onAnimationStateChange?.({ clipName: clip.name, playing: true });
        requestRender();
        return;
      }
      if (!activeAction) return;

      if (playing && !clipPlaying) {
        const clip = activeAction.getClip();
        if (!isLoopingClipName(clip.name) && activeAction.time >= clip.duration - 1e-4) {
          restoreRestTransforms(activeBuilt);
          activeAction.reset();
          activeAction.play();
        }
      }
      activeAction.paused = !playing;
      clipPlaying = playing;
      onAnimationStateChange?.({ clipName: activeClipName, playing: clipPlaying });
      requestRender();
    },

    resetAnimationPose: () => {
      if (mixer) {
        mixer.stopAllAction();
      }
      activeAction = null;
      activeClipName = null;
      clipPlaying = false;
      if (activeBuilt) {
        restoreRestTransforms(activeBuilt);
        applyArticulation(activeBuilt);
      }
      onAnimationStateChange?.({ clipName: null, playing: false });
      requestRender();
    },

    getAssetRoot: () => activeBuilt?.root ?? null,

    getActiveBuiltAsset: () => activeBuilt,

    buildAssetForExport: (assetId, overrideOpts) => {
      return buildDetroitAsset(assetId, materials, {
        ...currentOptions,
        ...overrideOpts,
        selectedAsset: assetId,
      });
    },

    buildPropForExport: (propId) => {
      const root = new THREE.Group();
      const hingedParts: HingedPartSpec[] = [];
      const hingedSet = new Set<THREE.Object3D>();
      const propOpts = { ...createDefaultDetroitOptions(), ...currentOptions, doorOpen: false, explodeAmount: 0 };
      if (propId === 'deli_jar_kush' || propId === 'deli_jar_gelato' || propId === 'deli_jar_runtz') {
        const strainIdx = propId === 'deli_jar_kush' ? 0 : propId === 'deli_jar_gelato' ? 1 : 2;
        root.name = `Kit1_Prop_DeliWeedJar_${strainIdx + 1}`;
        root.add(buildCannabisJarProp(materials, 'Deli_Weed_Jar', 0.165, 0.052, strainIdx));
      } else if (propId === 'body_armor') {
        root.name = 'Kit1_Prop_BodyArmor_Carrier';
        root.add(buildBodyArmorProp(materials, 'Body_Armor_Carrier', 1.0));
      } else if (propId === 'frag_grenade') {
        root.name = 'Kit1_Prop_FragGrenade_M67';
        root.add(buildGrenadeProp(materials, 'Tactical_Grenade_Frag_M67', 'frag'));
      } else if (propId === 'flashbang_grenade') {
        root.name = 'Kit1_Prop_Flashbang_M84';
        root.add(buildGrenadeProp(materials, 'Tactical_Grenade_Flashbang_M84', 'flashbang'));
      } else if (propId === 'alarm_exterior_siren') {
        root.name = 'Kit10_Prop_Exterior_Armored_Siren';
        root.add(buildExteriorArmoredSirenProp(materials, propOpts, hingedParts, hingedSet));
      } else if (propId === 'alarm_interior_piezo_siren') {
        root.name = 'Kit10_Prop_Interior_Piezo_Siren';
        root.add(buildInteriorPiezoSirenProp(materials, propOpts));
      } else if (propId === 'alarm_red_strobe_beacon') {
        root.name = 'Kit10_Prop_Red_Strobe_Beacon';
        root.add(buildRedStrobeBeaconProp(materials, propOpts));
      } else if (propId === 'alarm_cobalt_strobe_beacon') {
        root.name = 'Kit10_Prop_Cobalt_Strobe_Beacon';
        root.add(buildCobaltStrobeBeaconProp(materials, propOpts));
      } else if (propId === 'alarm_wall_horn_strobe') {
        root.name = 'Kit10_Prop_Wall_HornStrobe_Combo';
        root.add(buildWallHornStrobeComboProp(materials, propOpts));
      } else if (propId === 'alarm_control_hub') {
        root.name = 'Kit10_Prop_Armored_Alarm_ControlHub';
        root.add(buildArmoredAlarmControlHubProp(materials, propOpts, hingedParts, hingedSet));
      } else if (propId === 'ram_ddr5_stick') {
        root.name = 'Kit13_Prop_DDR5_8000_RGB_Stick';
        root.add(buildDdr5RamStickProp(materials, 'DDR5_8000_RGB_Stick', 'cyan', propOpts.switchesActive));
      } else if (propId === 'ram_ddr5_box') {
        root.name = 'Kit13_Prop_DDR5_8000_RetailBox';
        root.add(buildDdr5RetailBoxProp(materials, 'DDR5_8000_Retail_Box', 'ddr5_8000', propOpts.switchesActive, true));
      } else {
        root.name = 'Kit1_Prop_CompactPistol_Tactical';
        root.add(buildCompactPistolProp(materials, 'Compact_Pistol', 'tactical'));
      }
      return finalizeBuiltDetroitAsset(propId, root, hingedParts, [], hingedSet);
    },

    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();

      clearActiveMixer();
      if (activeBuilt) {
        activeBuilt.dispose();
        activeBuilt = null;
      }
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.geometry) {
          obj.geometry.dispose();
        }
      });
      floorMat.dispose();
      shadowMat.dispose();
      scaleRef.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          (obj.material as THREE.Material).dispose();
        }
      });
      envTex.dispose();
      materials.dispose();
      texSet.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    },
  };
}
