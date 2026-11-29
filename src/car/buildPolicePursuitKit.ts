import * as THREE from 'three';
import { clamp01, smoothstep } from './carDimensions';
import {
  CHARGER_SPECS,
  evalChargerBodySidePoint,
  evalChargerFrontHorseshoe,
  evalChargerRearHorseshoe,
  evalChargerRoofCenterY,
  evalChargerRoofHalfWidth,
} from './chargerDimensions';
import { CarMaterials } from './materials';
import {
  DPD_LIGHTBAR_SPEC,
  DPD_PUSH_BUMPER_SPEC,
  evalLightbarMountY,
  evalSideDecalZ,
} from './policePursuitSpecs';
import { buildLoftedPatch, buildTrimTube } from './surfaceLoft';

const Z_FRONT_WRAP = CHARGER_SPECS.zFrontWrap;
const Z_REAR_WRAP = CHARGER_SPECS.zRearWrap;

/**
 * Helper: Creates a crisp, z-fighting-free automotive vinyl decal material from a procedural CanvasTexture.
 */
export function createPoliceDecalMaterial(map: THREE.CanvasTexture): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map,
    transparent: true,
    roughness: 0.44,
    metalness: 0.04,
    envMapIntensity: 0.42,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    depthWrite: false,
  });
}

/**
 * Builds a conformal, non-mirrored bodyside vinyl decal lofted directly over the Charger body skin.
 * Automatically handles both world-space fenders and hinge-local doors via optional `hingeOffset`.
 */
export function buildChargerSideDecalPatch(
  zFront: number,
  zRear: number,
  vBot: number,
  vTop: number,
  side: 1 | -1,
  map: THREE.CanvasTexture,
  hingeOffset: readonly [number, number, number] = [0, 0, 0],
  outwardOffset = 0.0045,
): THREE.Mesh {
  const [hx, hy, hz] = hingeOffset;
  const geo = buildLoftedPatch(
    24,
    14,
    (u, v) => {
      const z = evalSideDecalZ(u, zFront, zRear, side);
      const vv = vBot + (vTop - vBot) * v;
      const p = evalChargerBodySidePoint(z, vv);
      return [side * (p.x + outwardOffset) - hx, p.y - hy, z - hz];
    },
    { flipWinding: false, uvScale: [1, 1] },
  );
  const mesh = new THREE.Mesh(geo, createPoliceDecalMaterial(map));
  mesh.renderOrder = 2;
  return mesh;
}

/**
 * Builds the conformal "POLICE" + DPD Shield Crest hood decal in hood-local coordinates so it lifts with the hood.
 */
export function buildChargerHoodDecal(
  map: THREE.CanvasTexture,
  evalHoodSurfaceY: (z: number, absU: number, v: number) => number,
  zCowl: number,
): THREE.Mesh {
  const geo = buildLoftedPatch(
    22,
    14,
    (u, v) => {
      // Looking from front of car (+Z -> -Z), -X is screen-LEFT (u=0) and +X is screen-RIGHT (u=1)!
      // Map v=0 -> front nose (bottom of text), v=1 -> rear toward windshield (top of text)
      // du = (+1, 0, 0), dv = (0, 0, -1) => du × dv = (0, +1, 0) UPWARD with flipWinding: false!
      const sU = (2 * u - 1) * 0.44;
      const absU = Math.abs(sU);
      const vHood = 0.94 - v * 0.34; // spans vHood ∈ [0.60, 0.94] cleanly ahead of NACA scoop
      const cowlEdge = evalChargerBodySidePoint(zCowl, 1.0);
      const nosePt = evalChargerFrontHorseshoe(sU, 1.0, Z_FRONT_WRAP);
      const z = zCowl + (nosePt.z - zCowl) * vHood;
      const x = sU * cowlEdge.x + (nosePt.x - sU * cowlEdge.x) * vHood;
      const y = evalHoodSurfaceY(z, absU, vHood) + 0.0045;
      return [x, y, z];
    },
    { flipWinding: false, uvScale: [1, 1] },
  );
  const mesh = new THREE.Mesh(geo, createPoliceDecalMaterial(map));
  mesh.name = 'DPD_Hood_Decal';
  mesh.renderOrder = 2;
  return mesh;
}

/**
 * Builds the bold aerial roof unit ID ("313 / DETROIT POLICE") conformal patch on the white Charger roof.
 */
export function buildChargerRoofNumberDecal(map: THREE.CanvasTexture): THREE.Mesh {
  const geo = buildLoftedPatch(
    14,
    14,
    (u, v) => {
      // Readable from above facing rear -> front (+Z top of canvas): u=0 -> +X, u=1 -> -X, v=0 -> rear, v=1 -> front
      const sU = (1 - 2 * u) * 0.56;
      const absU = Math.abs(sU);
      const z = -0.96 + (-0.52 - -0.96) * v;
      const halfW = evalChargerRoofHalfWidth(z) - 0.010;
      const x = sU * halfW;
      const centerY = evalChargerRoofCenterY(z);
      const crownDrop = 0.026 * absU * absU + 0.018 * Math.pow(smoothstep(0.74, 1.0, absU), 1.8);
      return [x, centerY - crownDrop + 0.0045, z];
    },
    { flipWinding: false, uvScale: [1, 1] },
  );
  const mesh = new THREE.Mesh(geo, createPoliceDecalMaterial(map));
  mesh.name = 'DPD_Roof_Unit_Number';
  mesh.renderOrder = 2;
  return mesh;
}

/**
 * Builds the rear trunk "DETROIT POLICE" lettering, Michigan Municipal Police plate ("DPD 313"),
 * and high-visibility Navy/Gold roadside safety chevron strip along the lower rear bumper.
 */
export function buildChargerRearPoliceLivery(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'DPD_Rear_Livery';
  const pTex = mats.policeTextures;

  // 1. Bold "DETROIT POLICE" lettering across the white upper rear bumper right below the Racetrack taillight bar!
  const trunkDecalGeo = buildLoftedPatch(
    24,
    6,
    (u, v) => {
      // Viewing from behind (-Z looking toward +Z): -X is screen-LEFT (u=0), +X is screen-RIGHT (u=1)!
      // wait: camera at (0, 1, -5) looking at (0, 1, 0): F = (0, 0, +1), Up = (0, 1, 0) => R = F × Up = (-1, 0, 0)!
      // Therefore viewing from behind, +X is screen-LEFT (u=0) and -X is screen-RIGHT (u=1)!
      const t = (1 - 2 * u) * 0.42;
      const vv = 0.468 + 0.104 * v;
      const p = evalChargerRearHorseshoe(t, vv, Z_REAR_WRAP);
      return [p.x, p.y, p.z - 0.005];
    },
    { flipWinding: false, uvScale: [1, 1] },
  );
  const trunkDecal = new THREE.Mesh(trunkDecalGeo, createPoliceDecalMaterial(pTex.rearTrunkDecal));
  trunkDecal.renderOrder = 2;
  group.add(trunkDecal);

  // 2. High-visibility Navy & Gold Reflective Safety Chevron Strips flanking the rear license plate!
  //    u runs outer edge -> inner center on BOTH sides so diagonal '/' stripes form an authentic / / /  [DPD 313]  \ \ \ chevron!
  for (const side of [-1, 1] as const) {
    const chevGeo = buildLoftedPatch(
      12,
      4,
      (u, v) => {
        const a0 = 0.255;
        const a1 = 0.565;
        const absT = a1 - (a1 - a0) * u;
        const vv = 0.305 + 0.072 * v;
        const p = evalChargerRearHorseshoe(side * absT, vv, Z_REAR_WRAP);
        return [p.x, p.y, p.z - 0.0045];
      },
      { flipWinding: side === -1, uvScale: [1, 1] },
    );
    const chevMesh = new THREE.Mesh(chevGeo, createPoliceDecalMaterial(pTex.rearChevronStrip));
    chevMesh.renderOrder = 2;
    group.add(chevMesh);
  }

  // 3. Authentic Michigan Municipal Police License Plate ("DPD 313") nestled in the recessed rear plate pocket!
  const platePt = evalChargerRearHorseshoe(0, 0.375, Z_REAR_WRAP);
  const plateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.325, 0.165, 0.012), mats.satinBlackTrim);
  plateFrame.position.set(0, platePt.y, platePt.z + 0.016);
  group.add(plateFrame);

  const plateMat = new THREE.MeshStandardMaterial({
    map: pTex.michiganPlate,
    roughness: 0.30,
    metalness: 0.15,
  });
  const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(0.305, 0.148), plateMat);
  plateFace.rotation.y = Math.PI;
  plateFace.position.set(0, platePt.y, platePt.z + 0.009);
  group.add(plateFace);

  return group;
}

/**
 * Builds the heavy-duty Setina PB400 Wrap-Around Steel Police Push Bumper + Red/Blue LED Grille Strobes!
 */
export function buildPushBumperAndStrobes(mats: CarMaterials): {
  pushBumperGroup: THREE.Group;
  strobeGroup: THREE.Group;
} {
  const pushBumperGroup = new THREE.Group();
  pushBumperGroup.name = 'DPD_Setina_Push_Bumper';

  const strobeGroup = new THREE.Group();
  strobeGroup.name = 'DPD_Grille_Strobes';

  const { uprightHalfX, frontFaceZ, mountBackZ, yBottom, yMidBar, yTopBar, yTopTip } = DPD_PUSH_BUMPER_SPEC;

  // Heavy laser-cut steel side upright plate shape in YZ plane (tapered forward prow!)
  const uprightShape = new THREE.Shape();
  uprightShape.moveTo(mountBackZ, yBottom);
  uprightShape.lineTo(frontFaceZ - 0.025, yBottom);
  uprightShape.lineTo(frontFaceZ, yBottom + 0.055);
  uprightShape.lineTo(frontFaceZ, yTopBar);
  uprightShape.lineTo(frontFaceZ - 0.032, yTopTip);
  uprightShape.lineTo(mountBackZ + 0.04, yTopTip - 0.015);
  uprightShape.lineTo(mountBackZ + 0.04, yTopBar - 0.04);
  uprightShape.lineTo(mountBackZ, yBottom + 0.04);
  uprightShape.closePath();

  const uprightGeo = new THREE.ExtrudeGeometry(uprightShape, {
    depth: 0.038,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  // ExtrudeGeometry builds in XY with thickness along Z; rotate +90deg around Y so X->-Z? Better: rotateY(-PI/2) maps X->Z, Y->Y, Z->-X
  uprightGeo.rotateY(-Math.PI * 0.5);
  uprightGeo.translate(0.019, 0, 0);

  // Heavy rubber bumper push pad hugging the vertical front face of each upright
  const padGeo = new THREE.BoxGeometry(0.048, yTopBar - yBottom - 0.04, 0.030);

  for (const side of [-1, 1] as const) {
    const ux = side * uprightHalfX;
    const upright = new THREE.Mesh(uprightGeo, mats.satinBlackTrim);
    upright.position.x = ux;
    upright.castShadow = true;
    upright.receiveShadow = true;
    pushBumperGroup.add(upright);

    const pad = new THREE.Mesh(padGeo, mats.hardtopMatteBlack);
    pad.position.set(ux, 0.5 * (yBottom + yTopBar) + 0.01, frontFaceZ + 0.012);
    pad.castShadow = true;
    pushBumperGroup.add(pad);

    // Steel under-bumper mounting bracket tie-back
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.032, 0.22), mats.satinBlackTrim);
    bracket.position.set(ux, yBottom + 0.02, mountBackZ - 0.04);
    pushBumperGroup.add(bracket);

    // Setina Wrap-Around Tubular Steel Headlight Guard Wings protecting both Charger headlights!
    const upperWingPts = [
      new THREE.Vector3(ux, yTopBar, frontFaceZ - 0.02),
      new THREE.Vector3(side * 0.56, yTopBar + 0.012, frontFaceZ - 0.055),
      new THREE.Vector3(side * 0.74, yTopBar + 0.022, frontFaceZ - 0.16),
      new THREE.Vector3(side * 0.80, yTopBar + 0.010, frontFaceZ - 0.26),
      new THREE.Vector3(side * 0.80, yMidBar + 0.02, frontFaceZ - 0.26),
      new THREE.Vector3(side * 0.72, yMidBar - 0.01, frontFaceZ - 0.15),
      new THREE.Vector3(side * 0.54, yMidBar - 0.01, frontFaceZ - 0.05),
      new THREE.Vector3(ux, yMidBar, frontFaceZ - 0.02),
    ];
    const wingMesh = new THREE.Mesh(buildTrimTube(upperWingPts, 0.016, 44, 10, false), mats.satinBlackTrim);
    wingMesh.castShadow = true;
    pushBumperGroup.add(wingMesh);

    // Mid horizontal tie-rod across the headlight guard wing
    const midWingPts = [
      new THREE.Vector3(ux, 0.5 * (yTopBar + yMidBar), frontFaceZ - 0.02),
      new THREE.Vector3(side * 0.56, 0.5 * (yTopBar + yMidBar) + 0.008, frontFaceZ - 0.055),
      new THREE.Vector3(side * 0.76, 0.5 * (yTopBar + yMidBar) + 0.014, frontFaceZ - 0.18),
    ];
    pushBumperGroup.add(new THREE.Mesh(buildTrimTube(midWingPts, 0.012, 20, 8, false), mats.satinBlackTrim));

    // Emergency Flush LED Grille Strobe Module (Driver +X = Red, Passenger -X = Blue!)
    const strobe = new THREE.Group();
    strobe.position.set(side * 0.175, yTopBar + 0.036, frontFaceZ - 0.022);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.038, 0.038), mats.glossBlackPanel);
    strobe.add(housing);
    const ledMat = side === 1 ? mats.policeRedLed : mats.policeBlueLed;
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.022, 0.010), ledMat);
    lens.position.z = 0.018;
    strobe.add(lens);
    strobeGroup.add(strobe);
  }

  // Twin heavy-duty horizontal center push crossbars spanning between the uprights
  const barWidth = uprightHalfX * 2 + 0.02;
  for (const [barY, radius] of [
    [yTopBar, 0.023],
    [yMidBar, 0.021],
    [yBottom + 0.035, 0.015],
  ] as const) {
    const barGeo = new THREE.CylinderGeometry(radius, radius, barWidth, 16);
    barGeo.rotateZ(Math.PI * 0.5);
    const bar = new THREE.Mesh(barGeo, mats.satinBlackTrim);
    bar.position.set(0, barY, frontFaceZ - 0.022);
    bar.castShadow = true;
    pushBumperGroup.add(bar);
  }

  // Compact recessed Whelen SA315P louvered siren speaker tucked cleanly behind the lower push crossbar
  const sirenGroup = new THREE.Group();
  sirenGroup.position.set(0, yBottom + 0.115, frontFaceZ - 0.085);
  sirenGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.095, 0.055), mats.satinBlackTrim));
  for (let k = -2; k <= 2; k++) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.007, 0.012), mats.chromeTrim);
    louver.position.set(0, k * 0.016, 0.028);
    sirenGroup.add(louver);
  }
  pushBumperGroup.add(sirenGroup);

  return { pushBumperGroup, strobeGroup };
}

/**
 * Builds the iconic low-profile aerodynamic Whelen Liberty II Roof LED Emergency Lightbar
 * (Driver Left = Crimson Red, Center = Pure White Takedowns, Passenger Right = Cobalt Police Blue).
 */
export function buildAeroLightbar(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'DPD_Whelen_Roof_Lightbar';

  const { zCenter, lengthZ, halfWidth, height, footOffsetX } = DPD_LIGHTBAR_SPEC;
  const barY = evalLightbarMountY();

  // 1. Twin contoured steel gutter-mount feet anchored squarely to the white Charger roof crown!
  for (const side of [-1, 1] as const) {
    const fx = side * footOffsetX;
    const roofHalfW = evalChargerRoofHalfWidth(zCenter) - 0.010;
    const absU = clamp01(footOffsetX / roofHalfW);
    const roofYAtFoot =
      evalChargerRoofCenterY(zCenter) -
      (0.026 * absU * absU + 0.018 * Math.pow(smoothstep(0.74, 1.0, absU), 1.8));

    const legH = Math.max(0.02, barY - roofYAtFoot + 0.008);
    const footPad = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.014, 0.16), mats.hardtopMatteBlack);
    footPad.position.set(fx, roofYAtFoot + 0.004, zCenter);
    footPad.rotation.z = side * -0.10;
    group.add(footPad);

    const riser = new THREE.Mesh(new THREE.BoxGeometry(0.036, legH, 0.125), mats.satinBlackTrim);
    riser.position.set(fx, roofYAtFoot + legH * 0.5, zCenter);
    riser.castShadow = true;
    group.add(riser);

    // Side roof-rail gutter clamp strap
    const clampPts = [
      new THREE.Vector3(fx, roofYAtFoot + 0.012, zCenter),
      new THREE.Vector3(side * (roofHalfW - 0.005), roofYAtFoot - 0.018, zCenter),
    ];
    group.add(new THREE.Mesh(buildTrimTube(clampPts, 0.008, 6, 6), mats.satinBlackTrim));
  }

  // 2. Low-profile extruded matte-black aluminum lightbar chassis base + sleek top cap
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(halfWidth * 2, 0.018, lengthZ),
    mats.glossBlackPanel,
  );
  base.position.set(0, barY + 0.009, zCenter);
  base.castShadow = true;
  group.add(base);

  const topCap = new THREE.Mesh(
    new THREE.BoxGeometry(halfWidth * 1.92, 0.012, lengthZ * 0.72),
    mats.glossBlackPanel,
  );
  topCap.position.set(0, barY + height - 0.004, zCenter);
  topCap.castShadow = true;
  group.add(topCap);

  // Sleek tapered aluminum end caps
  for (const side of [-1, 1] as const) {
    const endCap = new THREE.Mesh(
      new THREE.CylinderGeometry(lengthZ * 0.48, lengthZ * 0.48, height * 0.92, 14),
      mats.glossBlackPanel,
    );
    endCap.scale.set(0.45, 1.0, 1.0);
    endCap.position.set(side * halfWidth, barY + height * 0.5, zCenter);
    group.add(endCap);

    // Side white alley floodlight LEDs
    const alley = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, height * 0.48, 0.068),
      mats.headlightLed,
    );
    alley.position.set(side * (halfWidth + 0.048), barY + height * 0.5, zCenter);
    group.add(alley);
  }

  // 3. Multi-Segment Glowing Emergency LED Modules (Left = Crimson Red, Center = White Takedown, Right = Cobalt Blue!)
  const ledY = barY + height * 0.5;
  const ledH = height * 0.54;
  const segments: Array<{ x: number; w: number; mat: THREE.Material }> = [
    // Driver side (+X): Intense Crimson Red LED modules
    { x: 0.43, w: 0.21, mat: mats.policeRedLed },
    { x: 0.22, w: 0.17, mat: mats.policeRedLed },
    // Center: Crisp Pure White LED Takedown Modules
    { x: 0.065, w: 0.095, mat: mats.headlightLed },
    { x: -0.065, w: 0.095, mat: mats.headlightLed },
    // Passenger side (-X): Intense Cobalt Police Blue LED modules
    { x: -0.22, w: 0.17, mat: mats.policeBlueLed },
    { x: -0.43, w: 0.21, mat: mats.policeBlueLed },
  ];

  for (const seg of segments) {
    // Front & rear directional optics facing +Z and -Z
    const moduleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(seg.w, ledH, lengthZ * 0.80),
      seg.mat,
    );
    moduleMesh.position.set(seg.x, ledY, zCenter);
    group.add(moduleMesh);
  }

  // 4. Crystal-Clear Low-Profile Polycarbonate Outer Lens Dome wrapping all LED pods
  const dome = new THREE.Mesh(
    new THREE.BoxGeometry(halfWidth * 2.02, height * 0.78, lengthZ * 1.03),
    mats.policeLightbarGlass,
  );
  dome.position.set(0, barY + height * 0.5, zCenter);
  dome.renderOrder = 4;
  group.add(dome);

  return group;
}

/**
 * Builds twin classic A-pillar Police Unity Spotlights (chrome bezel + matte-black teardrop shell + LED lens).
 */
export function buildAPillarSpotlights(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'DPD_APillar_Spotlights';

  const zSpot = 0.70;
  const yBase = evalChargerRoofCenterY(zSpot) - 0.045;
  const xBase = evalChargerRoofHalfWidth(zSpot);

  for (const side of [-1, 1] as const) {
    const spot = new THREE.Group();
    spot.name = `Unity_Spotlight_${side === 1 ? 'L' : 'R'}`;
    spot.position.set(side * (xBase + 0.012), yBase, zSpot);

    // A-pillar swivel bracket shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.11, 12), mats.chromeTrim);
    shaft.rotation.z = side * -0.92;
    shaft.position.set(side * 0.036, 0.025, 0.01);
    spot.add(shaft);

    // Classic teardrop black spotlight lamp shell
    const head = new THREE.Group();
    head.position.set(side * 0.088, 0.056, 0.032);
    head.rotation.y = side * -0.06;

    const shellGeo = new THREE.SphereGeometry(0.058, 18, 14);
    shellGeo.scale(1.0, 1.0, 1.15);
    const shell = new THREE.Mesh(shellGeo, mats.glossBlackPanel);
    shell.position.z = -0.022;
    shell.castShadow = true;
    head.add(shell);

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.0085, 10, 22), mats.chromeTrim);
    bezel.position.z = 0.044;
    head.add(bezel);

    const reflectorRing = new THREE.Mesh(new THREE.CircleGeometry(0.054, 20), mats.chromeTrim);
    reflectorRing.position.z = 0.046;
    head.add(reflectorRing);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.048, 20), mats.headlightLed);
    lens.position.z = 0.049;
    head.add(lens);

    spot.add(head);
    group.add(spot);
  }

  return group;
}

/**
 * Builds twin pursuit whip communications antennas + roof MDT/GPS puck antenna.
 */
export function buildPoliceAntennas(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'DPD_Police_Antennas';

  // Roof GPS / LTE low-profile puck behind the lightbar
  const puckZ = -0.68;
  const puckY = evalChargerRoofCenterY(puckZ);
  const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.026, 16), mats.glossBlackPanel);
  puck.position.set(0, puckY + 0.006, puckZ);
  group.add(puck);

  // Twin slender black whip radio antennas on rear roof/trunk corners
  const whipSpecs = [
    { x: 0.34, z: -0.92, y: evalChargerRoofCenterY(-0.92) - 0.008, h: 0.44 },
    { x: -0.34, z: -0.92, y: evalChargerRoofCenterY(-0.92) - 0.008, h: 0.32 },
  ];
  for (const w of whipSpecs) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.020, 0.022, 12), mats.satinBlackTrim);
    base.position.set(w.x, w.y + 0.008, w.z);
    group.add(base);

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0052, w.h, 8), mats.satinBlackTrim);
    rod.position.set(w.x, w.y + w.h * 0.5 + 0.015, w.z - 0.025);
    rod.rotation.x = -0.09;
    group.add(rod);
  }

  return group;
}

/**
 * Builds authentic interior Detroit Police Pursuit cabin equipment visible through glass & when doors open:
 * - Heavy-duty steel/polycarbonate Prisoner Partition Cage separating front & rear seats
 * - Center console Ruggedized Police MDT Laptop (illuminated DPD CAD dispatch screen!) + siren box
 * - Rear deck interior Red/Blue Traffic Advisor LED Lightbar!
 */
export function buildPoliceInteriorUpfit(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'DPD_Pursuit_Interior_Upfit';

  // 1. Heavy-duty Prisoner Partition Cage behind front seats (z = -0.36)
  const cageFrame = new THREE.Group();
  cageFrame.position.set(0, 0.72, -0.36);

  // Lower solid steel kick bulkhead
  const lowerPanel = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.46, 0.032), mats.satinBlackTrim);
  lowerPanel.position.y = -0.22;
  cageFrame.add(lowerPanel);

  // Upper horizontal steel header & center crossbar
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.036, 0.036), mats.satinBlackTrim);
  topBar.position.y = 0.46;
  cageFrame.add(topBar);

  // Vertical steel prisoner security bars across passenger half + polycarbonate driver shield
  for (let i = -5; i <= 5; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.46, 8), mats.satinBlackTrim);
    bar.position.set(i * 0.11, 0.23, 0);
    cageFrame.add(bar);
  }
  const polyShield = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.012), mats.clearHeadlampGlass);
  polyShield.position.set(0.32, 0.23, 0.016);
  cageFrame.add(polyShield);
  group.add(cageFrame);

  // 2. Center Console Police MDT Dispatch Laptop + Siren Controller Box
  const mdtGroup = new THREE.Group();
  mdtGroup.position.set(0.02, 0.72, 0.30);
  mdtGroup.rotation.y = 0.26; // Angled ergonomically toward driver (+X)!

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.24, 10), mats.satinBlackTrim);
  pedestal.position.y = -0.14;
  mdtGroup.add(pedestal);

  const kbBase = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.024, 0.22), mats.satinBlackTrim);
  mdtGroup.add(kbBase);

  const lid = new THREE.Group();
  lid.position.set(0, 0.012, 0.105);
  lid.rotation.x = -0.26;
  const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.21, 0.016), mats.glossBlackPanel);
  lidBack.position.y = 0.105;
  lid.add(lidBack);

  const screenMat = new THREE.MeshStandardMaterial({
    map: mats.policeTextures.mdtScreen,
    emissive: new THREE.Color('#38bdf8'),
    emissiveMap: mats.policeTextures.mdtScreen,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.05,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.175), screenMat);
  screen.rotation.y = Math.PI;
  screen.position.set(0, 0.105, -0.010);
  lid.add(screen);
  mdtGroup.add(lid);
  group.add(mdtGroup);

  // 3. Rear Deck Interior Red/Blue Traffic Advisor LED Bar right inside the rear window!
  const rearBar = new THREE.Group();
  rearBar.position.set(0, 0.99, -1.56);
  rearBar.add(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.036, 0.048), mats.glossBlackPanel));
  for (let i = 0; i < 6; i++) {
    const lx = -0.35 + i * 0.14;
    const ledMat = i < 3 ? mats.policeBlueLed : mats.policeRedLed;
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.022, 0.012), ledMat);
    pod.position.set(lx, 0, -0.024);
    rearBar.add(pod);
  }
  group.add(rearBar);

  return group;
}
