import * as THREE from 'three';
import {
  DoorId,
  DoorSpec,
  DOOR_SPECS,
  evalBodySidePoint,
  evalGreenhouseSidePoint,
  smoothstep,
} from './carDimensions';
import { CarMaterials } from './materials';
import { buildLoftedPatch, buildTrimTube, createRoundedRectShape } from './surfaceLoft';

/**
 * Computes the upper window profile height factor (0 = beltline, 1 = roof rail)
 * along longitudinal Z so front doors follow the raked A-pillar and rear doors follow
 * the sleek fastback C-pillar curve seamlessly.
 */
function evalDoorWindowTopFactor(z: number, isFront: boolean): number {
  if (isFront) {
    // Raked A-pillar glass edge climbing from z=+0.66 up to header z=+0.06
    return smoothstep(0.69, 0.06, z);
  }
  // Rear door window follows roof rail cleanly back to z=-0.95, tucking smoothly near rear corner
  return 1.0 - 0.16 * smoothstep(-0.62, -0.95, z);
}

/**
 * Builds one complete, independent, hinge-pivoted car door THREE.Group.
 * All local vertices are stored relative to (hingeX, hingeY, hingeZ), so placing
 * the group at (hingeX, hingeY, hingeZ) renders it 100% flush with Car_Body_Main
 * and rotating `door.rotation.y` swings it cleanly open on its true hinge axis.
 */
function buildSingleDoor(spec: DoorSpec, mats: CarMaterials): THREE.Group {
  const doorGroup = new THREE.Group();
  doorGroup.name = spec.nodeName;
  doorGroup.position.set(spec.hingeX, spec.hingeY, spec.hingeZ);

  const s = spec.side; // +1 = Left (+X), -1 = Right (-X)
  const z0 = spec.zRear;
  const z1 = spec.zFront;
  const hx = spec.hingeX;
  const hy = spec.hingeY;
  const hz = spec.hingeZ;

  // Helper converting world (x, y, z) to door-local coordinates relative to hinge pivot
  const toLocal = (wx: number, wy: number, wz: number): [number, number, number] => [
    wx - hx,
    wy - hy,
    wz - hz,
  ];

  // Lower door edge sits cleanly above the continuous structural rocker sill
  const vMin = 0.085;
  const vMax = 1.0;

  // 1. Outer Sculpted Painted Door Skin (exact shared Class-A rounded shoulder contour with Car_Body_Main)
  const outerSkinGeo = buildLoftedPatch(
    28,
    24,
    (u, v) => {
      const z = z0 + (z1 - z0) * u;
      const vv = vMin + (vMax - vMin) * v;
      const p = evalBodySidePoint(z, vv);
      // Micro 3mm smooth edge hem roll at perimeter so door shutlines catch soft studio reflections
      const edgeT =
        Math.min(u, 1 - u) < 0.045
          ? 1 - smoothstep(0.0, 0.045, Math.min(u, 1 - u))
          : 0;
      const edgeV =
        Math.min(v, 1 - v) < 0.035
          ? 1 - smoothstep(0.0, 0.035, Math.min(v, 1 - v))
          : 0;
      const hemInset = 0.004 * Math.max(edgeT, edgeV);
      return toLocal(s * (p.x - hemInset), p.y, z);
    },
    {
      flipWinding: s === 1,
      uvScale: [(z1 - z0) * 1.4, 1.2],
    },
  );
  const outerSkinMesh = new THREE.Mesh(outerSkinGeo, mats.bodyPaint);
  outerSkinMesh.name = `${spec.nodeName}_OuterSkin`;
  outerSkinMesh.castShadow = true;
  outerSkinMesh.receiveShadow = true;
  doorGroup.add(outerSkinMesh);

  // 2. Inner Door Thickness Backing & Charcoal Interior Door Card (solid thickness ~48mm)
  const doorThickness = 0.048;
  const innerSkinGeo = buildLoftedPatch(
    14,
    12,
    (u, v) => {
      const z = z0 + 0.008 + (z1 - z0 - 0.016) * u;
      const vv = vMin + 0.02 + (vMax - vMin - 0.04) * v;
      const p = evalBodySidePoint(z, vv);
      return toLocal(s * (p.x - doorThickness), p.y, z);
    },
    { flipWinding: s === -1 },
  );
  const innerSkinMesh = new THREE.Mesh(innerSkinGeo, mats.interiorDark);
  innerSkinMesh.name = `${spec.nodeName}_InnerPanel`;
  doorGroup.add(innerSkinMesh);

  // 3. Closed Perimeter Door Jamb Flanges (front hinge face, rear latch face, top beltline cap, bottom cap)
  const buildEdgeStrip = (
    steps: number,
    evalOuter: (t: number) => [number, number, number],
    evalInner: (t: number) => [number, number, number],
    flip: boolean,
  ) => {
    const geo = buildLoftedPatch(
      steps,
      1,
      (u, v) => (v < 0.5 ? evalOuter(u) : evalInner(u)),
      { flipWinding: flip },
    );
    return new THREE.Mesh(geo, mats.bodyPaint);
  };

  // Front edge flange (hinge side z1, normal +Z)
  doorGroup.add(
    buildEdgeStrip(
      14,
      (t) => {
        const p = evalBodySidePoint(z1, vMin + (vMax - vMin) * t);
        return toLocal(s * (p.x - 0.004), p.y, z1);
      },
      (t) => {
        const p = evalBodySidePoint(z1 - 0.008, vMin + 0.02 + (vMax - vMin - 0.04) * t);
        return toLocal(s * (p.x - doorThickness), p.y, z1 - 0.008);
      },
      s === -1,
    ),
  );

  // Rear edge flange (latch side z0, normal -Z)
  doorGroup.add(
    buildEdgeStrip(
      14,
      (t) => {
        const p = evalBodySidePoint(z0, vMin + (vMax - vMin) * t);
        return toLocal(s * (p.x - 0.004), p.y, z0);
      },
      (t) => {
        const p = evalBodySidePoint(z0 + 0.008, vMin + 0.02 + (vMax - vMin - 0.04) * t);
        return toLocal(s * (p.x - doorThickness), p.y, z0 + 0.008);
      },
      s === 1,
    ),
  );

  // Top beltline sill cap (normal +Y)
  doorGroup.add(
    buildEdgeStrip(
      16,
      (t) => {
        const z = z0 + (z1 - z0) * t;
        const p = evalBodySidePoint(z, vMax);
        return toLocal(s * (p.x - 0.004), p.y, z);
      },
      (t) => {
        const z = z0 + 0.008 + (z1 - z0 - 0.016) * t;
        const p = evalBodySidePoint(z, vMax - 0.02);
        return toLocal(s * (p.x - doorThickness), p.y, z);
      },
      s === -1,
    ),
  );

  // Bottom door edge cap (normal -Y)
  doorGroup.add(
    buildEdgeStrip(
      16,
      (t) => {
        const z = z0 + (z1 - z0) * t;
        const p = evalBodySidePoint(z, vMin);
        return toLocal(s * (p.x - 0.004), p.y, z);
      },
      (t) => {
        const z = z0 + 0.008 + (z1 - z0 - 0.016) * t;
        const p = evalBodySidePoint(z, vMin + 0.02);
        return toLocal(s * (p.x - doorThickness), p.y, z);
      },
      s === 1,
    ),
  );

  // 4. Door Window Glass + Brushed Chrome Upper Frame Molding
  const zWinStart = spec.isFront ? z0 + 0.012 : z0 + 0.015;
  const zWinEnd = spec.isFront ? z1 - 0.085 : z1 - 0.012;

  const glassGeo = buildLoftedPatch(
    18,
    8,
    (u, v) => {
      const z = zWinStart + (zWinEnd - zWinStart) * u;
      const topF = evalDoorWindowTopFactor(z, spec.isFront);
      const ghV = v * Math.max(0.05, topF * 0.94);
      const p = evalGreenhouseSidePoint(z, ghV);
      return toLocal(s * (p.x - 0.008), p.y, z);
    },
    { flipWinding: s === 1 },
  );
  const glassMesh = new THREE.Mesh(glassGeo, mats.tintedGlass);
  glassMesh.name = `${spec.nodeName}_WindowGlass`;
  glassMesh.renderOrder = 2;
  doorGroup.add(glassMesh);

  // Chrome beltline window scraper molding
  const beltTrimPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const z = zWinStart + ((zWinEnd - zWinStart) * i) / 16;
    const p = evalGreenhouseSidePoint(z, 0.01);
    const [lx, ly, lz] = toLocal(s * (p.x - 0.002), p.y + 0.004, z);
    beltTrimPts.push(new THREE.Vector3(lx, ly, lz));
  }
  const beltTrimMesh = new THREE.Mesh(
    buildTrimTube(beltTrimPts, 0.0065, 24, 6),
    mats.chromeTrim,
  );
  beltTrimMesh.name = `${spec.nodeName}_BeltlineTrim`;
  doorGroup.add(beltTrimMesh);

  // Gloss-black slim B-pillar sash cap on the trailing edge of front door / leading edge of rear door
  const sashZ = spec.isFront ? z0 + 0.014 : z1 - 0.014;
  const sashPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const p = evalGreenhouseSidePoint(sashZ, t * 0.96);
    const [lx, ly, lz] = toLocal(s * (p.x - 0.004), p.y, sashZ);
    sashPts.push(new THREE.Vector3(lx, ly, lz));
  }
  const sashMesh = new THREE.Mesh(
    buildTrimTube(sashPts, 0.010, 14, 6),
    mats.glossBlackPanel,
  );
  sashMesh.name = `${spec.nodeName}_PillarSash`;
  doorGroup.add(sashMesh);

  // 5. Recessed Flush Door Handle (seated cleanly below the rounded shoulder fillet!)
  const handleZ = spec.isFront ? 0.02 : -0.82;
  const handleV = spec.isFront ? 0.80 : 0.805;
  const hp = evalBodySidePoint(handleZ, handleV);
  const handleGroup = new THREE.Group();
  handleGroup.name = `${spec.nodeName}_Handle`;
  const [hlx, hly, hlz] = toLocal(s * (hp.x + 0.002), hp.y, handleZ);
  handleGroup.position.set(hlx, hly, hlz);

  const pocketGeo = new THREE.BoxGeometry(0.014, 0.034, 0.132);
  const pocketMesh = new THREE.Mesh(pocketGeo, mats.glossBlackPanel);
  handleGroup.add(pocketMesh);

  const barGeo = new THREE.BoxGeometry(0.012, 0.018, 0.102);
  const barMesh = new THREE.Mesh(barGeo, mats.satinBlackTrim);
  barMesh.position.x = s * 0.005;
  handleGroup.add(barMesh);
  doorGroup.add(handleGroup);

  // 6. Front Doors Only: Sculpted Aerodynamic Side Mirror (matching the teardrop gunmetal mirror in photo!)
  if (spec.isFront) {
    const mirrorZ = 0.54;
    const mp = evalBodySidePoint(mirrorZ, 0.985);
    const mirrorGroup = new THREE.Group();
    mirrorGroup.name = `${spec.nodeName}_SideMirror`;
    const [mlx, mly, mlz] = toLocal(s * (mp.x - 0.01), mp.y + 0.012, mirrorZ);
    mirrorGroup.position.set(mlx, mly, mlz);

    // Swept satin-black mounting stalk
    const stalkPts = [
      new THREE.Vector3(0, -0.012, 0.02),
      new THREE.Vector3(s * 0.048, 0.032, -0.005),
      new THREE.Vector3(s * 0.088, 0.056, -0.015),
    ];
    const stalkMesh = new THREE.Mesh(
      buildTrimTube(stalkPts, 0.015, 14, 8),
      mats.satinBlackTrim,
    );
    mirrorGroup.add(stalkMesh);

    // Sculpted aerodynamic teardrop gunmetal mirror housing
    const capGeo = new THREE.SphereGeometry(0.068, 22, 16);
    capGeo.scale(1.28, 0.72, 0.88);
    const capMesh = new THREE.Mesh(capGeo, mats.bodyPaint);
    capMesh.position.set(s * 0.125, 0.066, -0.018);
    capMesh.rotation.y = s * -0.14;
    capMesh.castShadow = true;
    mirrorGroup.add(capMesh);

    // Reflective mirror glass facing rearward (-Z)
    const mirrorGlassShape = createRoundedRectShape(0.135, 0.072, 0.026);
    const mirrorGlassGeo = new THREE.ShapeGeometry(mirrorGlassShape, 12);
    const mirrorGlassMesh = new THREE.Mesh(mirrorGlassGeo, mats.chromeTrim);
    mirrorGlassMesh.position.set(s * 0.128, 0.066, -0.072);
    mirrorGlassMesh.rotation.y = Math.PI + s * -0.14;
    mirrorGroup.add(mirrorGlassMesh);

    doorGroup.add(mirrorGroup);
  }

  // 7. Rear Doors Only: Iconic Fastback Quarter-Window Angled Black Louver Slats!
  if (!spec.isFront) {
    const louverGroup = new THREE.Group();
    louverGroup.name = `${spec.nodeName}_QuarterLouvers`;

    // 4 crisp angled louver slats nested across the rear quarter portion of the rear door glass
    const louverCount = 4;
    for (let i = 0; i < louverCount; i++) {
      const zCenter = -0.66 - i * 0.072;
      const pBot = evalGreenhouseSidePoint(zCenter + 0.025, 0.06);
      const pTop = evalGreenhouseSidePoint(zCenter - 0.052, 0.82 - i * 0.07);

      const vBot = new THREE.Vector3(...toLocal(s * (pBot.x - 0.004), pBot.y, zCenter + 0.025));
      const vTop = new THREE.Vector3(...toLocal(s * (pTop.x - 0.004), pTop.y, zCenter - 0.052));
      const mid = vBot.clone().add(vTop).multiplyScalar(0.5);
      const len = vBot.distanceTo(vTop);

      const slatGeo = new THREE.BoxGeometry(0.016, len, 0.026);
      const slatMesh = new THREE.Mesh(slatGeo, mats.satinBlackTrim);
      slatMesh.position.copy(mid);
      // Align slat along vBot -> vTop vector
      const dir = vTop.clone().sub(vBot).normalize();
      slatMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      slatMesh.rotateY(s * 0.22); // Subtle outward louvered scoop angle!
      louverGroup.add(slatMesh);
    }
    doorGroup.add(louverGroup);
  }

  return doorGroup;
}

export interface DoorsBuildResult {
  doorsMap: Record<DoorId, THREE.Group>;
  doorsList: THREE.Group[];
}

export function buildAllFourDoors(mats: CarMaterials): DoorsBuildResult {
  const doorsMap = {} as Record<DoorId, THREE.Group>;
  const doorsList: THREE.Group[] = [];

  for (const spec of DOOR_SPECS) {
    const door = buildSingleDoor(spec, mats);
    doorsMap[spec.id] = door;
    doorsList.push(door);
  }

  return { doorsMap, doorsList };
}
