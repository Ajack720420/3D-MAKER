import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildQuincyBowAssembly } from '../quincy/buildQuincyBow';
import { ResolvedQuincyParams } from '../quincy/quincyTypes';
import {
  buildHumanScaleReference,
  buildZanpakutoAssembly,
  BuiltZanpakuto,
} from './buildZanpakuto';
import { getPommelAnchorY, WeaponMetrics } from './proceduralMath';
import { createContactShadowTexture } from './proceduralTextures';
import { ResolvedWeaponParams } from './types';

export type CameraViewId = 'full' | 'blade' | 'hilt' | 'scale';

export type ActiveWeaponSubject =
  | { faction: 'shinigami'; params: ResolvedWeaponParams }
  | { faction: 'quincy'; params: ResolvedQuincyParams };

export interface StudioSceneHandle {
  updateSubject: (subject: ActiveWeaponSubject) => WeaponMetrics;
  setDarkBackdrop: (dark: boolean) => void;
  setWireframe: (enabled: boolean) => void;
  setShowScaleRef: (visible: boolean) => void;
  setCameraView: (view: CameraViewId) => void;
  getWeaponRoot: () => THREE.Group | null;
  dispose: () => void;
}

const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

function subjectFrameKey(subject: ActiveWeaponSubject): string {
  if (subject.faction === 'quincy') {
    return `quincy:${subject.params.form}:${subject.params.archetype}:${subject.params.modifiers.wingStyle}:${subject.params.modifiers.heiligenscheinHalo}`;
  }
  return `shinigami:${subject.params.state}:${subject.params.archetype}:${subject.params.modifiers.dualWield}:${subject.params.hilt.hiltStyle}`;
}

export function createZanpakutoStudioScene(
  container: HTMLElement,
  initialSubject: ActiveWeaponSubject,
  initialOptions: {
    darkBackdrop: boolean;
    wireframe: boolean;
    showScaleRef: boolean;
  },
  onContextLost?: () => void,
): StudioSceneHandle {
  // Software WebGL guard (Three.js skill §2.1)
  const isSoftwareGl = (() => {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  })();

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 320);
  renderer.setSize(width, height);
  container.appendChild(renderer.domElement);

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    onContextLost?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

  const scene = new THREE.Scene();

  // Studio Environment Reflection (RoomEnvironment via PMREMGenerator)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 50);
  camera.position.set(1.55, 1.05, 1.65);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.35;
  controls.maxDistance = 8.5;
  controls.maxPolarAngle = Math.PI * 0.54;
  controls.target.set(0, 0.78, 0);
  controls.update();

  // 3-Point Anime Cel-Shading Lighting Rig (warm key + cool hemisphere fill + crisp rim backlight)
  const hemiLight = new THREE.HemisphereLight(0xc7d7f5, 0x262834, 0.85);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.25);
  keyLight.position.set(3.2, 4.6, 2.8);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 14;
  const d = 2.4;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.35);
  rimLight.position.set(-2.8, 2.2, -2.6);
  scene.add(rimLight);

  // Grounded Studio Floor & Scale Grid
  const floorGeo = new THREE.CircleGeometry(14, 48);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x151821,
    roughness: 0.92,
    metalness: 0.04,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  // Subtle concentric studio floor grid (offset by 0.004 to prevent Z-fighting)
  const gridHelper = new THREE.GridHelper(10, 20, 0x334155, 0x1e2532);
  gridHelper.position.y = 0.004;
  (gridHelper.material as THREE.Material).transparent = true;
  (gridHelper.material as THREE.Material).opacity = 0.42;
  scene.add(gridHelper);

  // Contact shadow disc beneath weapon
  const contactTex = createContactShadowTexture();
  const contactGeo = new THREE.PlaneGeometry(1.1, 1.1);
  const contactMat = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const contactMesh = new THREE.Mesh(contactGeo, contactMat);
  contactMesh.rotation.x = -Math.PI / 2;
  contactMesh.position.y = 0.008;
  scene.add(contactMesh);

  // Subtle Origin Pivot Axis Marker right at the grip center (visual aid in studio, separate from export root)
  const pivotMarker = new THREE.Group();
  const ringMarkerGeo = new THREE.RingGeometry(0.036, 0.041, 24);
  const ringMarkerMat = new THREE.MeshBasicMaterial({
    color: 0xdc2626,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.5,
  });
  const ringMarker = new THREE.Mesh(ringMarkerGeo, ringMarkerMat);
  ringMarker.rotation.x = Math.PI / 2;
  pivotMarker.add(ringMarker);

  // Weapon Display Mount (elevates the weapon cleanly above the floor while weaponRoot's local origin stays strictly at grip (0,0,0)!)
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, 0.65, 0);
  weaponMount.add(pivotMarker);
  scene.add(weaponMount);

  // 1.75m Human Scale Reference Silhouette (feet flush on floor y = 0, standing cleanly alongside weapon profile)
  const scaleRef = buildHumanScaleReference();
  scaleRef.position.set(0, 0, -0.68);
  scaleRef.visible = initialOptions.showScaleRef;
  scene.add(scaleRef);

  // Backdrop Theme State
  let darkBackdrop = initialOptions.darkBackdrop;
  let wireframe = initialOptions.wireframe;
  let currentSubject: ActiveWeaponSubject = initialSubject;
  let currentWeapon: BuiltZanpakuto | null = null;
  let cameraTransitionActive = false;
  let activeCameraView: CameraViewId = 'full';
  let lastStateKey = subjectFrameKey(initialSubject);

  const applyBackdropTheme = (dark: boolean) => {
    darkBackdrop = dark;
    const bgHex = dark ? 0x0e1015 : 0xe9ecf0;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.045);
    floorMat.color.setHex(dark ? 0x151821 : 0xdce1e8);
    hemiLight.intensity = dark ? 0.9 : 1.15;
    contactMat.opacity = dark ? 0.52 : 0.32;
    if (gridHelper.material instanceof THREE.Material) {
      gridHelper.material.opacity = dark ? 0.36 : 0.22;
    }
  };
  applyBackdropTheme(darkBackdrop);

  // Weapon mount height keeps lower limbs/pommels/chains cleanly clear of floor
  const positionWeaponMount = (subject: ActiveWeaponSubject) => {
    if (subject.faction === 'quincy') {
      const p = subject.params;
      ringMarkerMat.color.setHex(0x38bdf8);
      if (p.archetype === 'crossbow') {
        weaponMount.position.y = 1.08;
      } else {
        const lowerHalf = p.bow.height * 0.5 * (1 - p.bow.asymmetry * 0.45);
        weaponMount.position.y = Math.max(0.95, Math.min(1.55, lowerHalf + 0.24));
      }
      return;
    }

    ringMarkerMat.color.setHex(0xdc2626);
    const params = subject.params;
    const att = params.hilt.pommelAttachment;
    if (params.archetype === 'double_blade') {
      const lowerReach = params.hilt.length * 0.5 + params.blade.length * 0.54 + 0.16;
      weaponMount.position.y = Math.max(0.85, Math.min(1.45, lowerReach));
      return;
    }
    const chainDrop =
      att === 'chain' || att === 'ofuda_chain' || params.modifiers.chainAttachments
        ? Math.max(params.modifiers.chainLength, att === 'ofuda_chain' ? 0.56 : 0.38)
        : att === 'tassel' || att === 'double_tassel'
          ? 0.48
          : att === 'pommel_spike' || att === 'crescent_tail'
            ? 0.22
            : 0.1;
    const bottomReach = Math.abs(getPommelAnchorY(params));
    const minY = bottomReach + chainDrop + 0.14;
    const mountY = Math.max(0.58, Math.min(1.38, minY));
    weaponMount.position.y = mountY;
  };

  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const _bbox = new THREE.Box3();
  const _boxCenter = new THREE.Vector3();
  const _boxSize = new THREE.Vector3();

  const computeCameraTarget = (view: CameraViewId) => {
    const mountY = weaponMount.position.y;
    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    const halfTan = Math.tan(fovRad * 0.5);

    if (currentWeapon) {
      weaponMount.updateMatrixWorld(true);
      _bbox.setFromObject(currentWeapon.root);
    } else {
      _bbox.set(new THREE.Vector3(-0.2, 0.2, -0.2), new THREE.Vector3(0.2, 1.8, 0.2));
    }

    _bbox.getCenter(_boxCenter);
    _bbox.getSize(_boxSize);
    const spanX = Math.max(0.2, _boxSize.x);
    const spanY = Math.max(0.95, _boxSize.y);
    const spanZ = Math.max(0.2, _boxSize.z);
    const horizSpan = Math.max(spanZ, spanX);
    const fitHalfHeight = Math.max(spanY * 0.5, (horizSpan * 0.5) / Math.max(camera.aspect, 0.7));

    if (currentSubject.faction === 'quincy') {
      if (view === 'full') {
        const dist = (fitHalfHeight / halfTan) * 1.45;
        const isCrossbow = currentSubject.params.archetype === 'crossbow';
        _targetLookAt.set(_boxCenter.x * 0.35, _boxCenter.y, _boxCenter.z * 0.65);
        if (isCrossbow) {
          _targetCamPos.set(dist * 0.76, _boxCenter.y + dist * 0.44, _boxCenter.z * 0.65 + dist * 0.56);
        } else {
          _targetCamPos.set(dist * 0.88, _boxCenter.y + spanY * 0.05, _boxCenter.z * 0.65 + dist * 0.52);
        }
      } else if (view === 'blade') {
        // Focus on bow limbs, drawn bowstring & arrow silhouette
        const dist = Math.max(1.1, (fitHalfHeight / halfTan) * 1.15);
        _targetLookAt.set(0, mountY + 0.05, _boxCenter.z * 0.65);
        _targetCamPos.set(dist * 0.96, mountY + 0.1, _boxCenter.z * 0.65 + dist * 0.25);
      } else if (view === 'hilt') {
        // Close-up on central bow riser, grip & Quincy Cross emblem
        _targetLookAt.set(0, mountY, 0.06);
        _targetCamPos.set(0.58, mountY + 0.1, 0.44);
      } else {
        const combinedTop = Math.max(1.9, _bbox.max.y + 0.14);
        const combinedMidY = combinedTop * 0.5;
        const dist = ((combinedTop * 0.5) / halfTan) * 1.44;
        _targetLookAt.set(0, combinedMidY, -0.22);
        _targetCamPos.set(dist * 0.96, combinedMidY + 0.1, -0.22 + dist * 0.26);
      }
      return;
    }

    if (view === 'full') {
      const dist = (fitHalfHeight / halfTan) * 1.42;
      _targetLookAt.set(0, _boxCenter.y - spanY * 0.03, _boxCenter.z * 0.65);
      _targetCamPos.set(dist * 0.92, _boxCenter.y + spanY * 0.04, _boxCenter.z * 0.65 + dist * 0.42);
    } else if (view === 'blade') {
      const bladeCenterY = mountY + currentSubject.params.blade.length * 0.55;
      const dist = Math.max(0.88, (currentSubject.params.blade.length * 0.44) / halfTan);
      _targetLookAt.set(0, bladeCenterY, _boxCenter.z * 0.5);
      _targetCamPos.set(dist * 0.95, bladeCenterY + 0.05, _boxCenter.z * 0.5 + dist * 0.34);
    } else if (view === 'hilt') {
      _targetLookAt.set(0, mountY + 0.04, 0);
      _targetCamPos.set(0.68, mountY + 0.14, 0.42);
    } else if (view === 'scale') {
      const combinedTop = Math.max(1.85, _bbox.max.y + 0.12);
      const combinedMidY = combinedTop * 0.5;
      const dist = ((combinedTop * 0.5) / halfTan) * 1.38;
      _targetLookAt.set(0, combinedMidY, -0.28);
      _targetCamPos.set(dist * 0.98, combinedMidY + 0.08, -0.28 + dist * 0.22);
    }
  };

  const setCameraView = (view: CameraViewId) => {
    activeCameraView = view;
    computeCameraTarget(view);
    cameraTransitionActive = true;
    requestRender();
  };

  const rebuildSubject = (subject: ActiveWeaponSubject): WeaponMetrics => {
    currentSubject = subject;
    if (currentWeapon) {
      weaponMount.remove(currentWeapon.root);
      currentWeapon.dispose();
      currentWeapon = null;
    }

    positionWeaponMount(subject);
    currentWeapon =
      subject.faction === 'quincy'
        ? buildQuincyBowAssembly(subject.params, {
            wireframe,
            darkBackdrop,
            maxAnisotropy,
          })
        : buildZanpakutoAssembly(subject.params, {
            wireframe,
            darkBackdrop,
            maxAnisotropy,
          });
    weaponMount.add(currentWeapon.root);

    // Position scale figure cleanly clear of rear bowstrings/wings when in Quincy mode
    scaleRef.position.set(0, 0, subject.faction === 'quincy' ? -0.92 : -0.68);

    const nextStateKey = subjectFrameKey(subject);
    if (nextStateKey !== lastStateKey) {
      lastStateKey = nextStateKey;
      computeCameraTarget(activeCameraView);
      cameraTransitionActive = true;
    }

    requestRender();
    return currentWeapon.metrics;
  };

  // Frame loop management: On-demand when static, paced via afterDraw on software WebGL when animated
  let disposed = false;
  let frameId = 0;
  let renderBusy = false;
  let renderDirty = false;
  let lastTime = performance.now();
  let elapsed = 0;

  const hasContinuousAnimation = () => {
    if (!currentWeapon) return false;
    return currentWeapon.orbitRings.length > 0 || currentWeapon.auraMaterial !== null;
  };

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 85);
      }
    };
    frameId = window.setTimeout(poll, 6);
  }

  function stepScene(dt: number) {
    elapsed += dt;

    // Smooth camera preset transition
    if (cameraTransitionActive) {
      const alpha = isSoftwareGl ? 1.0 : 1 - Math.exp(-7.5 * dt);
      camera.position.lerp(_targetCamPos, alpha);
      controls.target.lerp(_targetLookAt, alpha);
      if (
        camera.position.distanceTo(_targetCamPos) < 0.01 &&
        controls.target.distanceTo(_targetLookAt) < 0.01
      ) {
        camera.position.copy(_targetCamPos);
        controls.target.copy(_targetLookAt);
        cameraTransitionActive = false;
      }
    }

    // Animate Bankai/Shikai floating rings & energy aura edge
    if (currentWeapon) {
      if (currentWeapon.auraMaterial) {
        currentWeapon.auraMaterial.uniforms.uTime.value = elapsed;
      }
      for (const ring of currentWeapon.orbitRings) {
        ring.group.rotation.y = ring.phase + elapsed * ring.orbitSpeed;
        ring.group.position.y = ring.anchorY + Math.sin(elapsed * 2.1 + ring.phase) * 0.022;
      }
    }

    controls.update();
  }

  function requestRender() {
    if (disposed) return;
    if (renderBusy) {
      renderDirty = true;
      return;
    }
    renderBusy = true;

    const doDraw = () => {
      if (disposed) return;
      renderDirty = false;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      stepScene(dt);
      renderer.render(scene, camera);

      const finish = () => {
        renderBusy = false;
        if (disposed) return;
        const keepRunning = cameraTransitionActive || hasContinuousAnimation();
        if (renderDirty || keepRunning) {
          requestRender();
        }
      };

      if (isSoftwareGl) {
        afterDraw(finish);
      } else {
        finish();
      }
    };

    frameId = requestAnimationFrame(doDraw);
  }

  // Cancel camera preset damping immediately when user drags manually
  const onControlStart = () => {
    cameraTransitionActive = false;
  };
  const onControlChange = () => {
    requestRender();
  };
  controls.addEventListener('start', onControlStart);
  controls.addEventListener('change', onControlChange);

  // Resize observer
  const resizeObserver = new ResizeObserver(() => {
    if (disposed) return;
    const w = Math.max(container.clientWidth, 240);
    const h = Math.max(container.clientHeight, 240);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    requestRender();
  });
  resizeObserver.observe(container);

  // Build initial weapon and frame it cleanly
  rebuildSubject(initialSubject);
  setCameraView('full');

  return {
    updateSubject: (subject) => rebuildSubject(subject),
    setDarkBackdrop: (dark) => {
      applyBackdropTheme(dark);
      // Rebuild so anime ink outline color harmonizes with backdrop
      rebuildSubject(currentSubject);
    },
    setWireframe: (enabled) => {
      wireframe = enabled;
      rebuildSubject(currentSubject);
    },
    setShowScaleRef: (visible) => {
      scaleRef.visible = visible;
      if (visible) {
        setCameraView('scale');
      } else {
        requestRender();
      }
    },
    setCameraView,
    getWeaponRoot: () => currentWeapon?.root ?? null,
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      if (currentWeapon) {
        currentWeapon.dispose();
      }
      floorGeo.dispose();
      floorMat.dispose();
      contactGeo.dispose();
      contactMat.dispose();
      contactTex.dispose();
      ringMarkerGeo.dispose();
      ringMarkerMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
