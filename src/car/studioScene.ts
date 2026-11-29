import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { CAMERA_PRESETS, CameraPreset, DoorId } from './carDimensions';
import { createCarTextures } from './proceduralTextures';
import { createCarMaterials } from './materials';
import { buildChallengerVehicle } from './buildCarBody';
import { buildChargerVehicle } from './buildCharger';
import { buildDurangoVehicle } from './buildDurango';
import { buildMustangVehicle } from './buildMustang';
import { buildMustang06Vehicle } from './buildMustang06';
import { buildCherokeeVehicle } from './buildCherokee';
import { buildWranglerVehicle } from './buildWrangler';
import { buildFusion08Vehicle } from './buildFusion08';
import { buildMalibu06Vehicle } from './buildMalibu06';
import { buildMalibu18Vehicle } from './buildMalibu18';
import { buildDetroitSwatVehicle } from './buildDetroitSwat';
import { buildBrinksTruckVehicle } from './buildBrinksTruck';
import { buildKurokawaBikeVehicle } from './buildKurokawaBike';
import { buildHarleyCruiserVehicle } from './buildHarleyCruiser';
import { buildSportAtvVehicle } from './buildSportAtv';
import { BuiltVehicleAssembly, ExportPartId, VehicleId } from './vehicleTypes';
import {
  AssemblyStats,
  computeAssemblyStats,
  downloadAllEightPartsZip,
  downloadVehiclePartGlb,
} from './exportGlb';

export type DoorStateMap = Record<DoorId, boolean>;

export interface StudioSceneHandle {
  setVehicle: (vehicleId: VehicleId) => AssemblyStats;
  setCameraPreset: (presetId: CameraPreset['id']) => void;
  setDoorOpen: (doorId: DoorId, open: boolean) => void;
  setAllDoorsOpen: (open: boolean) => void;
  setHoodOpen: (open: boolean) => void;
  setBikeSteer: (steerDir: -1 | 0 | 1) => void;
  setBikeKickstand: (deployed: boolean) => void;
  setExplodeAmount: (amount: number) => void;
  setLightsEnabled: (enabled: boolean) => void;
  setNightMode: (isNight: boolean) => void;
  exportPartGlb: (partId: 'full' | ExportPartId) => Promise<{ filename: string; bytes: number }>;
  exportAllPartsZip: () => Promise<{ filename: string; bytes: number }>;
  getStats: () => AssemblyStats;
  dispose: () => void;
}

const EXPLODE_HOOD_Y = 0.44;
const EXPLODE_HEADLIGHTS_Z = 0.36;
const EXPLODE_TAILLIGHTS_Z = -0.36;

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

export function createStudioScene(
  container: HTMLDivElement,
  onContextLost?: () => void,
): StudioSceneHandle {
  const isSoftwareGl = detectSoftwareWebGL();

  // 1. Renderer Configuration (ACES Filmic + sRGB + Software WebGL Budget)
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.setAttribute('data-testid', 'car-3d-canvas');
  container.appendChild(canvas);

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    onContextLost?.();
  };
  canvas.addEventListener('webglcontextlost', handleContextLost);

  // 2. Scene & Day/Night Studio Cyclorama Environment
  const dayBgColor = new THREE.Color('#c3c6cb');
  const nightBgColor = new THREE.Color('#090c13');
  const scene = new THREE.Scene();
  scene.background = dayBgColor.clone();
  const studioFog = new THREE.Fog(dayBgColor.clone(), 14, 34);
  scene.fog = studioFog;

  // Studio Environment Reflections via RoomEnvironment (runs on GPU & Software WebGL)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 1.0;
  pmremGenerator.dispose();

  // 3. Camera & Orbit Controls
  const heroPreset = CAMERA_PRESETS[0];
  const camera = new THREE.PerspectiveCamera(
    heroPreset.fov,
    (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
    0.08,
    80,
  );
  camera.position.set(...heroPreset.position);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(...heroPreset.target);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.065;
  controls.maxPolarAngle = Math.PI * 0.492;
  controls.minPolarAngle = 0.12;
  controls.minDistance = 1.65;
  controls.maxDistance = 14.5;
  controls.enablePan = false;
  controls.update();

  // 4. Studio Lighting Rig (Dynamically shifts between Day Studio and Night Moonlight)
  const hemiLight = new THREE.HemisphereLight('#eef2f8', '#686d75', 1.1);
  hemiLight.position.set(0, 12, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#fff8f0', 2.3);
  keyLight.position.set(-5.5, 8.8, 6.0);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1.0;
  keyLight.shadow.camera.far = 22.0;
  keyLight.shadow.camera.left = -4.0;
  keyLight.shadow.camera.right = 4.0;
  keyLight.shadow.camera.top = 4.0;
  keyLight.shadow.camera.bottom = -4.0;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight('#dce6f8', 1.15);
  fillLight.position.set(6.5, 4.4, 2.0);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight('#f4f7ff', 1.45);
  rimLight.position.set(2.4, 5.2, -7.2);
  scene.add(rimLight);

  let overheadSoftbox: THREE.RectAreaLight | null = null;
  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    overheadSoftbox = new THREE.RectAreaLight('#ffffff', 4.2, 5.5, 2.4);
    overheadSoftbox.position.set(-0.8, 3.6, 0.3);
    overheadSoftbox.lookAt(0, 0.7, 0);
    scene.add(overheadSoftbox);
  }

  // 5. Seamless Studio Floor & Soft Radial Ground Contact Shadow
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures = createCarTextures(maxAniso);
  const materials = createCarMaterials(textures);

  const floorGeo = new THREE.CircleGeometry(36, 48);
  floorGeo.rotateX(-Math.PI * 0.5);
  const floorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9ea2a8'),
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.18,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = 0;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  const contactShadowGeo = new THREE.PlaneGeometry(2.75, 5.45);
  contactShadowGeo.rotateX(-Math.PI * 0.5);
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const contactShadowMesh = new THREE.Mesh(contactShadowGeo, contactShadowMat);
  contactShadowMesh.position.set(0, 0.004, 0.02);
  scene.add(contactShadowMesh);

  // 6. Build ALL 14 Modular 8-Part Vehicles Once (Instant Switching without WebGL Context Reset)
  const vehicles: Record<VehicleId, BuiltVehicleAssembly> = {
    challenger: buildChallengerVehicle(materials),
    charger: buildChargerVehicle(materials, 'widebody'),
    chargerPolice: buildChargerVehicle(materials, 'detroitPolice'),
    durango: buildDurangoVehicle(materials),
    mustang: buildMustangVehicle(materials),
    mustang06: buildMustang06Vehicle(materials),
    cherokee: buildCherokeeVehicle(materials, 'summit'),
    trackhawk: buildCherokeeVehicle(materials, 'trackhawk'),
    wrangler: buildWranglerVehicle(materials),
    fusion08: buildFusion08Vehicle(materials),
    malibu06: buildMalibu06Vehicle(materials),
    malibu18: buildMalibu18Vehicle(materials),
    detroitSwat: buildDetroitSwatVehicle(materials),
    brinksTruck: buildBrinksTruckVehicle(materials),
    kurokawaR1000: buildKurokawaBikeVehicle(materials),
    harleyCruiser: buildHarleyCruiserVehicle(materials),
    sportAtv: buildSportAtvVehicle(materials),
  };
  const statsByVehicle: Record<VehicleId, AssemblyStats> = {
    challenger: computeAssemblyStats(vehicles.challenger),
    charger: computeAssemblyStats(vehicles.charger),
    chargerPolice: computeAssemblyStats(vehicles.chargerPolice),
    durango: computeAssemblyStats(vehicles.durango),
    mustang: computeAssemblyStats(vehicles.mustang),
    mustang06: computeAssemblyStats(vehicles.mustang06),
    cherokee: computeAssemblyStats(vehicles.cherokee),
    trackhawk: computeAssemblyStats(vehicles.trackhawk),
    wrangler: computeAssemblyStats(vehicles.wrangler),
    fusion08: computeAssemblyStats(vehicles.fusion08),
    malibu06: computeAssemblyStats(vehicles.malibu06),
    malibu18: computeAssemblyStats(vehicles.malibu18),
    detroitSwat: computeAssemblyStats(vehicles.detroitSwat),
    brinksTruck: computeAssemblyStats(vehicles.brinksTruck),
    kurokawaR1000: computeAssemblyStats(vehicles.kurokawaR1000),
    harleyCruiser: computeAssemblyStats(vehicles.harleyCruiser),
    sportAtv: computeAssemblyStats(vehicles.sportAtv),
  };

  vehicles.challenger.root.visible = true;
  vehicles.charger.root.visible = false;
  vehicles.chargerPolice.root.visible = false;
  vehicles.durango.root.visible = false;
  vehicles.mustang.root.visible = false;
  vehicles.mustang06.root.visible = false;
  vehicles.cherokee.root.visible = false;
  vehicles.trackhawk.root.visible = false;
  vehicles.wrangler.root.visible = false;
  vehicles.fusion08.root.visible = false;
  vehicles.malibu06.root.visible = false;
  vehicles.malibu18.root.visible = false;
  vehicles.detroitSwat.root.visible = false;
  vehicles.brinksTruck.root.visible = false;
  vehicles.kurokawaR1000.root.visible = false;
  vehicles.harleyCruiser.root.visible = false;
  vehicles.sportAtv.root.visible = false;
  scene.add(vehicles.challenger.root);
  scene.add(vehicles.charger.root);
  scene.add(vehicles.chargerPolice.root);
  scene.add(vehicles.durango.root);
  scene.add(vehicles.mustang.root);
  scene.add(vehicles.mustang06.root);
  scene.add(vehicles.cherokee.root);
  scene.add(vehicles.trackhawk.root);
  scene.add(vehicles.wrangler.root);
  scene.add(vehicles.fusion08.root);
  scene.add(vehicles.malibu06.root);
  scene.add(vehicles.malibu18.root);
  scene.add(vehicles.detroitSwat.root);
  scene.add(vehicles.brinksTruck.root);
  scene.add(vehicles.kurokawaR1000.root);
  scene.add(vehicles.harleyCruiser.root);
  scene.add(vehicles.sportAtv.root);

  let activeVehicleId: VehicleId = 'challenger';
  let activePresetId: CameraPreset['id'] = 'hero';
  const getActiveVehicle = () => vehicles[activeVehicleId];

  // 7. Realistic Night Mode Light Projection Rig (Separate from Vehicle Root so GLB exports remain 100% clean)
  const nightLightRig = new THREE.Group();
  nightLightRig.name = 'Studio_Night_Light_Rig';
  nightLightRig.visible = false;
  scene.add(nightLightRig);

  // Twin Front Headlight Beam SpotLights (cast realistic bright white pools onto the dark night asphalt)
  const headlightSpots: Array<{ spot: THREE.SpotLight; target: THREE.Object3D }> = [];
  for (let i = 0; i < 2; i++) {
    const spot = new THREE.SpotLight('#eef6ff', 44, 22, 0.48, 0.78, 1.35);
    spot.castShadow = false;
    const target = new THREE.Object3D();
    nightLightRig.add(target);
    spot.target = target;
    nightLightRig.add(spot);
    headlightSpots.push({ spot, target });
  }

  // Tight close-range front bumper bounce PointLights (strictly ahead of front headlights)
  const frontBounceLights: THREE.PointLight[] = [];
  for (let i = 0; i < 2; i++) {
    const pt = new THREE.PointLight('#dceeff', 1.8, 1.9, 2.0);
    nightLightRig.add(pt);
    frontBounceLights.push(pt);
  }

  // Rear Crimson Taillight SpotLights aimed strictly REARWARD (-Z) so zero red light ever bleeds forward through the car!
  const rearGlowSpots: Array<{ spot: THREE.SpotLight; target: THREE.Object3D }> = [];
  for (let i = 0; i < 3; i++) {
    const spot = new THREE.SpotLight('#ff1410', 22, 5.2, 0.68, 0.86, 1.55);
    spot.castShadow = false;
    const target = new THREE.Object3D();
    nightLightRig.add(target);
    spot.target = target;
    nightLightRig.add(spot);
    rearGlowSpots.push({ spot, target });
  }

  // Soft Additive Bloom Halo Sprites for Night Headlights & Taillights
  const headlightHaloMat = new THREE.SpriteMaterial({
    map: materials.lightHaloMap,
    color: new THREE.Color('#e6f3ff'),
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false,
  });
  const taillightHaloMat = new THREE.SpriteMaterial({
    map: materials.lightHaloMap,
    color: new THREE.Color('#ff1814'),
    transparent: true,
    opacity: 0.66,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false,
  });

  const headlightHalos: THREE.Sprite[] = [];
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Sprite(headlightHaloMat);
    sp.scale.set(0.68, 0.52, 1);
    nightLightRig.add(sp);
    headlightHalos.push(sp);
  }

  const taillightHalos: THREE.Sprite[] = [];
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Sprite(taillightHaloMat);
    sp.scale.set(0.85, 0.44, 1);
    nightLightRig.add(sp);
    taillightHalos.push(sp);
  }

  // Soft elongated asphalt light-pool planes strictly ahead of front headlights & strictly behind rear taillights
  const frontPoolMat = new THREE.MeshBasicMaterial({
    map: materials.lightHaloMap,
    color: new THREE.Color('#d6ebff'),
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const frontPoolGeo = new THREE.PlaneGeometry(3.2, 5.0);
  frontPoolGeo.rotateX(-Math.PI * 0.5);
  const frontPoolMesh = new THREE.Mesh(frontPoolGeo, frontPoolMat);
  frontPoolMesh.position.set(0, 0.008, 4.95);
  nightLightRig.add(frontPoolMesh);

  const rearPoolMat = new THREE.MeshBasicMaterial({
    map: materials.lightHaloMap,
    color: new THREE.Color('#ff1612'),
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rearPoolGeo = new THREE.PlaneGeometry(2.5, 2.0);
  rearPoolGeo.rotateX(-Math.PI * 0.5);
  const rearPoolMesh = new THREE.Mesh(rearPoolGeo, rearPoolMat);
  rearPoolMesh.position.set(0, 0.008, -3.65);
  nightLightRig.add(rearPoolMesh);

  let isNightMode = false;
  let lightsEnabled = true;

  function syncNightLightRig(explodeFactor: number) {
    const vehicle = getActiveVehicle();
    const headZOffset = EXPLODE_HEADLIGHTS_Z * explodeFactor;
    const tailZOffset = EXPLODE_TAILLIGHTS_Z * explodeFactor;

    nightLightRig.visible = isNightMode && lightsEnabled;

    // Position twin headlight SpotLights & close front bounce lights
    vehicle.headlightBeamAnchors.forEach((anchor, i) => {
      if (i >= headlightSpots.length) return;
      const { spot, target } = headlightSpots[i];
      const [px, py, pz] = anchor.position;
      spot.position.set(px, py, pz + headZOffset);
      if (anchor.target) {
        target.position.set(anchor.target[0], anchor.target[1], anchor.target[2] + headZOffset);
      } else {
        target.position.set(px * 1.12, 0.04, pz + 6.5 + headZOffset);
      }
      target.updateMatrixWorld();

      if (i < frontBounceLights.length) {
        frontBounceLights[i].position.set(px * 0.94, py - 0.14, pz + 0.44 + headZOffset);
      }
    });

    // Position rear crimson SpotLights aimed strictly behind the rear bumper (-Z)
    rearGlowSpots.forEach(({ spot, target }, i) => {
      if (i < vehicle.taillightGlowAnchors.length) {
        const [tx, ty, tz] = vehicle.taillightGlowAnchors[i];
        spot.visible = true;
        spot.position.set(tx, ty, tz - 0.04 + tailZOffset);
        target.position.set(tx * 1.12, 0.02, tz - 3.4 + tailZOffset);
        target.updateMatrixWorld();
        spot.intensity = vehicle.taillightGlowAnchors.length === 3 ? 16 : 22;
      } else {
        spot.visible = false;
      }
    });

    // Position additive headlight halos
    headlightHalos.forEach((sp, i) => {
      if (i < vehicle.headlightHaloPositions.length) {
        const [hx, hy, hz] = vehicle.headlightHaloPositions[i];
        sp.visible = true;
        sp.position.set(hx, hy, hz + headZOffset);
        sp.scale.set(
          vehicle.headlightHaloPositions.length === 2 ? 0.88 : 0.62,
          vehicle.headlightHaloPositions.length === 2 ? 0.56 : 0.46,
          1,
        );
      } else {
        sp.visible = false;
      }
    });

    // Position additive taillight halos
    const [tailW, tailH] = vehicle.taillightHaloSize;
    taillightHalos.forEach((sp, i) => {
      if (i < vehicle.taillightHaloPositions.length) {
        const [rx, ry, rz] = vehicle.taillightHaloPositions[i];
        sp.visible = true;
        sp.position.set(rx, ry, rz + tailZOffset);
        sp.scale.set(tailW, tailH, 1);
      } else {
        sp.visible = false;
      }
    });

    // Position floor pools strictly ahead of nose and strictly behind rear bumper
    const isCompactPowersport = vehicle.meta.category === 'motorcycle' || vehicle.meta.category === 'atv';
    const noseZ = vehicle.headlightBeamAnchors[0]?.position[2] ?? 2.46;
    const tailZ = vehicle.taillightGlowAnchors[0]?.[2] ?? -2.46;
    frontPoolMesh.scale.set(isCompactPowersport ? 0.56 : 1.0, 1, isCompactPowersport ? 0.65 : 1.0);
    rearPoolMesh.scale.set(isCompactPowersport ? 0.52 : 1.0, 1, isCompactPowersport ? 0.58 : 1.0);
    frontPoolMesh.position.set(0, 0.008, noseZ + (isCompactPowersport ? 1.55 : 2.45) + headZOffset);
    rearPoolMesh.position.set(0, 0.008, tailZ - (isCompactPowersport ? 0.65 : 1.18) + tailZOffset);
  }

  function applyLightingMood() {
    if (isNightMode) {
      scene.background = nightBgColor;
      studioFog.color.copy(nightBgColor);
      studioFog.near = 13;
      studioFog.far = 36;
      scene.environmentIntensity = 0.24;
      renderer.toneMappingExposure = 1.02;

      // Rich dark satin night studio asphalt (no blown-out specular blobs!)
      floorMat.color.set('#0e121a');
      floorMat.roughness = 0.56;
      floorMat.metalness = 0.08;
      floorMat.envMapIntensity = 0.20;
      contactShadowMat.opacity = 0.65;

      // Cool subtle moonlight key + crisp silver-blue rim so metallic flanks stay sculpted in darkness
      hemiLight.color.set('#2c4068');
      hemiLight.groundColor.set('#070a10');
      hemiLight.intensity = 0.42;

      keyLight.color.set('#b4c9ec');
      keyLight.intensity = 0.48;

      fillLight.color.set('#6e8bb8');
      fillLight.intensity = 0.30;

      rimLight.color.set('#9ec2f8');
      rimLight.intensity = 1.05;

      if (overheadSoftbox) {
        overheadSoftbox.color.set('#8db2e8');
        overheadSoftbox.intensity = 0.55;
      }
    } else {
      scene.background = dayBgColor;
      studioFog.color.copy(dayBgColor);
      studioFog.near = 14;
      studioFog.far = 34;
      scene.environmentIntensity = 1.0;
      renderer.toneMappingExposure = 1.12;

      floorMat.color.set('#9ea2a8');
      floorMat.roughness = 0.92;
      floorMat.metalness = 0.0;
      floorMat.envMapIntensity = 0.18;
      contactShadowMat.opacity = 0.88;

      hemiLight.color.set('#eef2f8');
      hemiLight.groundColor.set('#686d75');
      hemiLight.intensity = 1.1;

      keyLight.color.set('#fff8f0');
      keyLight.intensity = 2.3;

      fillLight.color.set('#dce6f8');
      fillLight.intensity = 1.15;

      rimLight.color.set('#f4f7ff');
      rimLight.intensity = 1.45;

      if (overheadSoftbox) {
        overheadSoftbox.color.set('#ffffff');
        overheadSoftbox.intensity = 4.2;
      }
    }

    materials.setNightMode(isNightMode);
    syncNightLightRig(currentExplode);
  }

  // 8. Smooth Damped Animation & On-Demand Render Scheduler (Software-WebGL Safe!)
  const targetDoorOpen: Record<DoorId, number> = {
    frontLeft: 0,
    frontRight: 0,
    rearLeft: 0,
    rearRight: 0,
  };
  const currentDoorOpen: Record<DoorId, number> = {
    frontLeft: 0,
    frontRight: 0,
    rearLeft: 0,
    rearRight: 0,
  };
  let targetHoodOpen = 0;
  let currentHoodOpen = 0;
  let targetExplode = 0;
  let currentExplode = 0;
  let targetBikeSteer = 0;
  let currentBikeSteer = 0;
  let targetBikeKickstand = 0;
  let currentBikeKickstand = 0;

  let activeCamTransition: {
    pos: THREE.Vector3;
    target: THREE.Vector3;
    fov: number;
  } | null = null;

  let frameId = 0;
  let renderBusy = false;
  let renderDirty = false;
  let lastTime = performance.now();
  let disposed = false;

  const _tmpPos = new THREE.Vector3();
  const _tmpTarget = new THREE.Vector3();

  function applyVehicleArticulation(vehicle: BuiltVehicleAssembly) {
    for (const spec of vehicle.doorSpecs) {
      const id = spec.id;
      const g = vehicle.doorsMap[id];
      g.rotation.y = spec.maxOpenRad * currentDoorOpen[id];
      g.position.set(
        spec.hingeX + spec.explodeOffset[0] * currentExplode,
        spec.hingeY + spec.explodeOffset[1] * currentExplode,
        spec.hingeZ + spec.explodeOffset[2] * currentExplode,
      );
    }

    const isPowersport = vehicle.meta.category === 'motorcycle' || vehicle.meta.category === 'atv';
    const hoodExplodeY = isPowersport ? 0.24 : EXPLODE_HOOD_Y;
    const headExplodeZ = isPowersport ? 0.22 : EXPLODE_HEADLIGHTS_Z;
    const tailExplodeZ = isPowersport ? -0.22 : EXPLODE_TAILLIGHTS_Z;

    const [hx, hy, hz] = vehicle.hoodHinge;
    vehicle.hoodAssembly.rotation.x = vehicle.hoodMaxOpenRad * currentHoodOpen;
    vehicle.hoodAssembly.position.set(hx, hy + hoodExplodeY * currentExplode, hz);

    vehicle.headlightsAssembly.position.set(0, 0, headExplodeZ * currentExplode);
    vehicle.taillightsAssembly.position.set(0, 0, tailExplodeZ * currentExplode);

    // Motorcycle & ATV handlebar steering + ATV front wheel knuckles + Motorcycle kickstand lean!
    if (vehicle.steeringPivot) {
      vehicle.steeringPivot.rotation.y = currentBikeSteer * 0.42; // +/- 24 degrees authentic fork/bar lock
    }
    if (vehicle.atvFrontWheelPivots) {
      for (const wp of vehicle.atvFrontWheelPivots) {
        wp.rotation.y = currentBikeSteer * 0.42;
      }
    }
    if (vehicle.kickstandPivot) {
      vehicle.kickstandPivot.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.47, -0.20, currentBikeKickstand);
      vehicle.kickstandPivot.rotation.z = THREE.MathUtils.lerp(0.04, 0.34, currentBikeKickstand);
    }
    if (vehicle.leanGroup) {
      vehicle.leanGroup.rotation.z = -0.115 * currentBikeKickstand; // Natural ~6.6 deg lean onto left (+X) kickstand
    }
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
          frameId = window.setTimeout(cb, renderDirty ? 16 : 60);
        }
      };
      frameId = window.setTimeout(poll, 5);
    } else {
      frameId = window.setTimeout(cb, renderDirty ? 16 : 65);
    }
  }

  function stepAnimations(dt: number): boolean {
    let stillMoving = false;
    const dampSpeed = isSoftwareGl ? 18 : 7.5;

    currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, dampSpeed, dt);
    if (Math.abs(currentExplode - targetExplode) > 0.0015) {
      stillMoving = true;
    } else {
      currentExplode = targetExplode;
    }

    currentHoodOpen = THREE.MathUtils.damp(currentHoodOpen, targetHoodOpen, dampSpeed, dt);
    if (Math.abs(currentHoodOpen - targetHoodOpen) > 0.0015) {
      stillMoving = true;
    } else {
      currentHoodOpen = targetHoodOpen;
    }

    currentBikeSteer = THREE.MathUtils.damp(currentBikeSteer, targetBikeSteer, dampSpeed, dt);
    if (Math.abs(currentBikeSteer - targetBikeSteer) > 0.0015) {
      stillMoving = true;
    } else {
      currentBikeSteer = targetBikeSteer;
    }

    currentBikeKickstand = THREE.MathUtils.damp(currentBikeKickstand, targetBikeKickstand, dampSpeed, dt);
    if (Math.abs(currentBikeKickstand - targetBikeKickstand) > 0.0015) {
      stillMoving = true;
    } else {
      currentBikeKickstand = targetBikeKickstand;
    }

    const vehicle = getActiveVehicle();
    for (const spec of vehicle.doorSpecs) {
      const id = spec.id;
      currentDoorOpen[id] = THREE.MathUtils.damp(
        currentDoorOpen[id],
        targetDoorOpen[id],
        dampSpeed,
        dt,
      );
      if (Math.abs(currentDoorOpen[id] - targetDoorOpen[id]) > 0.0015) {
        stillMoving = true;
      } else {
        currentDoorOpen[id] = targetDoorOpen[id];
      }
    }

    applyVehicleArticulation(vehicle);
    if (isNightMode) {
      syncNightLightRig(currentExplode);
    }

    if (activeCamTransition) {
      const { pos, target, fov } = activeCamTransition;
      if (isSoftwareGl) {
        camera.position.copy(pos);
        controls.target.copy(target);
        camera.fov = fov;
        camera.updateProjectionMatrix();
        activeCamTransition = null;
      } else {
        const k = 1 - Math.exp(-7.5 * dt);
        camera.position.lerp(pos, k);
        controls.target.lerp(target, k);
        camera.fov = THREE.MathUtils.lerp(camera.fov, fov, k);
        camera.updateProjectionMatrix();

        if (
          camera.position.distanceTo(pos) < 0.01 &&
          controls.target.distanceTo(target) < 0.01 &&
          Math.abs(camera.fov - fov) < 0.05
        ) {
          camera.position.copy(pos);
          controls.target.copy(target);
          camera.fov = fov;
          camera.updateProjectionMatrix();
          activeCamTransition = null;
        } else {
          stillMoving = true;
        }
      }
    }

    return stillMoving;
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
      const controlsMoved = controls.update();
      renderer.render(scene, camera);

      const done = () => {
        renderBusy = false;
        if (animActive || controlsMoved || renderDirty) {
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
    activeCamTransition = null;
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

  // Sync initial rig & pre-compile on hardware GPU
  syncNightLightRig(0);
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }
  requestRender();

  function getCameraFramingClass(vId: VehicleId): 'coupe' | 'suv' | 'wrangler' | 'heavyTruck' | 'motorcycle' | 'atv' {
    if (vehicles[vId].meta.category === 'motorcycle') return 'motorcycle';
    if (vehicles[vId].meta.category === 'atv') return 'atv';
    if (vId === 'detroitSwat' || vId === 'brinksTruck') return 'heavyTruck';
    if (vId === 'wrangler') return 'wrangler';
    if (vId === 'durango' || vId === 'cherokee' || vId === 'trackhawk') return 'suv';
    return 'coupe';
  }

  function applyPresetForActiveVehicle(presetId: CameraPreset['id']) {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    activePresetId = presetId;
    const framing = getCameraFramingClass(activeVehicleId);

    if (framing === 'motorcycle') {
      const isCruiser = activeVehicleId === 'harleyCruiser';
      const distMul = isCruiser ? 1.12 : 1.0;
      const motoPresets: Record<CameraPreset['id'], { pos: [number, number, number]; target: [number, number, number]; fov: number }> = {
        hero: { pos: [-2.35 * distMul, 1.02, 2.25 * distMul], target: [0.0, 0.54, 0.02], fov: 34 },
        side: { pos: [3.22 * distMul, 0.66, 0.0], target: [0.0, 0.56, 0.0], fov: 32 },
        front: { pos: [0.0, 0.72, 2.95 * distMul], target: [0.0, 0.56, 0.04], fov: 34 },
        rear: { pos: [0.0, 0.72, -2.95 * distMul], target: [0.0, 0.56, -0.04], fov: 34 },
        wheel: { pos: [1.34, 0.44, 1.36], target: [0.0, 0.35, isCruiser ? 0.74 : 0.62], fov: 32 },
      };
      const mp = motoPresets[presetId];
      activeCamTransition = {
        pos: new THREE.Vector3(...mp.pos),
        target: new THREE.Vector3(...mp.target),
        fov: mp.fov,
      };
      requestRender();
      return;
    }

    if (framing === 'atv') {
      const atvPresets: Record<CameraPreset['id'], { pos: [number, number, number]; target: [number, number, number]; fov: number }> = {
        hero: { pos: [-3.12, 1.32, 3.02], target: [0.0, 0.56, 0.02], fov: 34 },
        side: { pos: [4.05, 0.78, 0.0], target: [0.0, 0.54, 0.0], fov: 32 },
        front: { pos: [0.0, 0.84, 3.68], target: [0.0, 0.54, 0.04], fov: 34 },
        rear: { pos: [0.0, 0.84, -3.68], target: [0.0, 0.54, -0.04], fov: 34 },
        wheel: { pos: [1.72, 0.52, 1.62], target: [0.34, 0.36, 0.62], fov: 33 },
      };
      const ap = atvPresets[presetId];
      activeCamTransition = {
        pos: new THREE.Vector3(...ap.pos),
        target: new THREE.Vector3(...ap.target),
        fov: ap.fov,
      };
      requestRender();
      return;
    }

    const yBoost =
      framing === 'heavyTruck'
        ? presetId === 'wheel'
          ? 0.16
          : presetId === 'front' || presetId === 'rear'
            ? 0.62
            : 0.58
        : framing === 'wrangler'
          ? presetId === 'wheel'
            ? 0.08
            : presetId === 'front' || presetId === 'rear'
              ? 0.17
              : 0.21
          : framing === 'suv'
            ? presetId === 'wheel'
              ? 0.05
              : 0.18
            : 0;
    const distScale =
      framing === 'heavyTruck'
        ? presetId === 'wheel'
          ? 1.24
          : presetId === 'front' || presetId === 'rear'
            ? 1.92
            : 1.54
        : framing === 'wrangler'
          ? presetId === 'wheel'
            ? 1.12
            : presetId === 'front' || presetId === 'rear'
              ? 1.44
              : 1.18
          : framing === 'suv'
            ? presetId === 'wheel'
              ? 1.06
              : presetId === 'front' || presetId === 'rear'
                ? 1.19
                : 1.09
            : 1.0;

    _tmpTarget.set(preset.target[0], preset.target[1] + yBoost, preset.target[2]);
    _tmpPos
      .set(preset.position[0], preset.position[1] + yBoost, preset.position[2])
      .sub(_tmpTarget)
      .multiplyScalar(distScale)
      .add(_tmpTarget);

    activeCamTransition = {
      pos: _tmpPos.clone(),
      target: _tmpTarget.clone(),
      fov: preset.fov,
    };
    requestRender();
  }

  // Public API handle
  return {
    setVehicle: (vehicleId) => {
      if (activeVehicleId !== vehicleId) {
        const prevClass = getCameraFramingClass(activeVehicleId);
        const nextClass = getCameraFramingClass(vehicleId);
        vehicles[activeVehicleId].root.visible = false;
        activeVehicleId = vehicleId;
        vehicles[activeVehicleId].root.visible = true;
        const isHeavy = nextClass === 'heavyTruck';
        const isMoto = nextClass === 'motorcycle';
        const isAtv = nextClass === 'atv';
        contactShadowMat.map = isMoto
          ? materials.motorcycleTextures.motoContactShadowTex
          : isAtv
            ? materials.motorcycleTextures.atvContactShadowTex
            : textures.contactShadowMap;
        contactShadowMat.needsUpdate = true;
        contactShadowMesh.scale.set(
          isMoto ? 0.44 : isAtv ? 0.64 : isHeavy ? 1.18 : 1.0,
          1,
          isMoto ? (vehicleId === 'harleyCruiser' ? 0.50 : 0.45) : isAtv ? 0.39 : isHeavy ? 1.16 : 1.0,
        );
        controls.minDistance = isMoto || isAtv ? 0.95 : 1.65;
        applyVehicleArticulation(vehicles[activeVehicleId]);
        syncNightLightRig(currentExplode);
        if (prevClass !== nextClass || isMoto) {
          applyPresetForActiveVehicle(activePresetId);
        }
        requestRender();
      }
      return statsByVehicle[activeVehicleId];
    },

    setCameraPreset: (presetId) => {
      applyPresetForActiveVehicle(presetId);
    },

    setDoorOpen: (doorId, open) => {
      targetDoorOpen[doorId] = open ? 1 : 0;
      if (isSoftwareGl) {
        currentDoorOpen[doorId] = targetDoorOpen[doorId];
      }
      requestRender();
    },

    setAllDoorsOpen: (open) => {
      const val = open ? 1 : 0;
      for (const spec of getActiveVehicle().doorSpecs) {
        targetDoorOpen[spec.id] = val;
        if (isSoftwareGl) {
          currentDoorOpen[spec.id] = val;
        }
      }
      requestRender();
    },

    setHoodOpen: (open) => {
      targetHoodOpen = open ? 1 : 0;
      if (isSoftwareGl) {
        currentHoodOpen = targetHoodOpen;
      }
      requestRender();
    },

    setBikeSteer: (steerDir) => {
      targetBikeSteer = steerDir;
      if (isSoftwareGl) {
        currentBikeSteer = targetBikeSteer;
      }
      requestRender();
    },

    setBikeKickstand: (deployed) => {
      targetBikeKickstand = deployed ? 1 : 0;
      if (isSoftwareGl) {
        currentBikeKickstand = targetBikeKickstand;
      }
      requestRender();
    },

    setExplodeAmount: (amount) => {
      targetExplode = THREE.MathUtils.clamp(amount, 0, 1);
      if (isSoftwareGl) {
        currentExplode = targetExplode;
      }
      requestRender();
    },

    setLightsEnabled: (enabled) => {
      lightsEnabled = enabled;
      materials.setLightsEnabled(enabled);
      syncNightLightRig(currentExplode);
      requestRender();
    },

    setNightMode: (night) => {
      isNightMode = night;
      applyLightingMood();
      requestRender();
    },

    exportPartGlb: (partId) => downloadVehiclePartGlb(getActiveVehicle(), partId),

    exportAllPartsZip: () => downloadAllEightPartsZip(getActiveVehicle()),

    getStats: () => statsByVehicle[activeVehicleId],

    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.geometry) {
          obj.geometry.dispose();
        }
      });
      headlightHaloMat.dispose();
      taillightHaloMat.dispose();
      frontPoolMat.dispose();
      rearPoolMat.dispose();
      floorMat.dispose();
      contactShadowMat.dispose();
      envTex.dispose();
      materials.dispose();
      textures.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    },
  };
}
