import * as THREE from 'three';
import { WheelSpec, WHEEL_SPECS } from './carDimensions';
import { CarMaterials } from './materials';

/**
 * Builds a single high-detail wide performance wheel + deep-dish concave 5-spoke matte black rim
 * + cross-drilled steel brake rotor + multi-piston caliper matching the reference inset.
 */
export type WheelSpokeStyle =
  | 'fiveSpoke'
  | 'splitFive'
  | 'bullittChrome'
  | 'machinedTen'
  | 'wranglerBeadlock'
  | 'policeSteelie'
  | 'swatTactical'
  | 'heavyCommercial';

export function buildSingleWheel(
  spec: WheelSpec,
  mats: CarMaterials,
  caliperMaterial?: THREE.Material,
  spokeStyle: WheelSpokeStyle = 'fiveSpoke',
  includeBrakes = true,
): THREE.Group {
  const wheelGroup = new THREE.Group();
  wheelGroup.name = spec.id;
  wheelGroup.position.set(spec.x, spec.y, spec.z);

  // Orient local +X outward from car center (side=+1 -> outward is +X; side=-1 -> rotate Y 180 deg)
  const orientGroup = new THREE.Group();
  orientGroup.name = `${spec.id}_Assembly`;
  if (spec.side === -1) {
    orientGroup.rotation.y = Math.PI;
  }
  wheelGroup.add(orientGroup);

  const R = spec.radius;
  const rRim = spec.rimRadius;
  const hw = spec.width * 0.5;
  const isBullitt = spokeStyle === 'bullittChrome';
  const isMachined = spokeStyle === 'machinedTen';
  const isBeadlock = spokeStyle === 'wranglerBeadlock';
  const isPoliceSteelie = spokeStyle === 'policeSteelie';
  const isSwatTactical = spokeStyle === 'swatTactical';
  const isHeavyCommercial = spokeStyle === 'heavyCommercial';
  const isStampedSteelWheel = isPoliceSteelie || isSwatTactical || isHeavyCommercial;

  // 1. Tire Tread (outer cylindrical band; slightly recessed carcass on Wrangler so 3D knobby lugs reach exact R!)
  const rCarcass = isBeadlock ? R - 0.015 : R;
  const treadProfile: THREE.Vector2[] = [
    new THREE.Vector2(rCarcass - 0.024, -hw * 0.98),
    new THREE.Vector2(rCarcass - 0.008, -hw * 0.88),
    new THREE.Vector2(rCarcass, -hw * 0.72),
    new THREE.Vector2(rCarcass + 0.002, 0),
    new THREE.Vector2(rCarcass, hw * 0.72),
    new THREE.Vector2(rCarcass - 0.008, hw * 0.88),
    new THREE.Vector2(rCarcass - 0.024, hw * 0.98),
  ];
  const treadGeo = new THREE.LatheGeometry(treadProfile, 48);
  treadGeo.rotateZ(-Math.PI * 0.5); // Axis along X
  treadGeo.computeVertexNormals();
  const treadMesh = new THREE.Mesh(treadGeo, mats.tireTread);
  treadMesh.name = `${spec.id}_TireTread`;
  treadMesh.castShadow = true;
  treadMesh.receiveShadow = true;
  orientGroup.add(treadMesh);

  // 1B. TRUE 3D KNOBBY ALL-TERRAIN OFF-ROAD TREAD BLOCKS & STAGGERED SIDEWALL BITE LUGS (Wrangler Rubicon!)
  if (isBeadlock) {
    const lugPositions: number[] = [];
    const lugNormals: number[] = [];
    const lugIndices: number[] = [];
    let vBase = 0;

    // Appends one oriented 3D trapezoidal tread/shoulder lug block in radial-tangential coordinates around X-axis
    const pushLug = (
      x0: number,
      x1: number,
      rInner: number,
      rOuter: number,
      angCenter: number,
      angHalfSpan: number,
      taperTop = 0.78,
    ) => {
      const a0 = angCenter - angHalfSpan;
      const a1 = angCenter + angHalfSpan;
      const aTop0 = angCenter - angHalfSpan * taperTop;
      const aTop1 = angCenter + angHalfSpan * taperTop;
      const xTop0 = x0 + (x1 - x0) * 0.10;
      const xTop1 = x1 - (x1 - x0) * 0.10;

      const corners: Array<[number, number, number]> = [
        [x0, Math.cos(a0) * rInner, Math.sin(a0) * rInner], // 0
        [x1, Math.cos(a0) * rInner, Math.sin(a0) * rInner], // 1
        [x1, Math.cos(a1) * rInner, Math.sin(a1) * rInner], // 2
        [x0, Math.cos(a1) * rInner, Math.sin(a1) * rInner], // 3
        [xTop0, Math.cos(aTop0) * rOuter, Math.sin(aTop0) * rOuter], // 4
        [xTop1, Math.cos(aTop0) * rOuter, Math.sin(aTop0) * rOuter], // 5
        [xTop1, Math.cos(aTop1) * rOuter, Math.sin(aTop1) * rOuter], // 6
        [xTop0, Math.cos(aTop1) * rOuter, Math.sin(aTop1) * rOuter], // 7
      ];

      // 5 visible faces (top + 4 sides; bottom buried inside tire carcass)
      const faces: Array<[number, number, number, number]> = [
        [4, 5, 6, 7], // outer tread top face
        [0, 1, 5, 4], // leading bevel face
        [2, 3, 7, 6], // trailing bevel face
        [1, 2, 6, 5], // +X side face
        [3, 0, 4, 7], // -X side face
      ];

      for (const [i0, i1, i2, i3] of faces) {
        const p0 = corners[i0];
        const p1 = corners[i1];
        const p2 = corners[i2];
        const p3 = corners[i3];
        const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
        const vx = p3[0] - p0[0], vy = p3[1] - p0[1], vz = p3[2] - p0[2];
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len; ny /= len; nz /= len;
        for (const p of [p0, p1, p2, p3]) {
          lugPositions.push(p[0], p[1], p[2]);
          lugNormals.push(nx, ny, nz);
        }
        lugIndices.push(vBase, vBase + 1, vBase + 2, vBase, vBase + 2, vBase + 3);
        vBase += 4;
      }
    };

    const lugCount = 26;
    const stepAng = (Math.PI * 2) / lugCount;
    for (let i = 0; i < lugCount; i++) {
      const aBase = i * stepAng;
      const isAlt = i % 2 === 0;
      const shoulderSpan = stepAng * (isAlt ? 0.36 : 0.28);

      // Left & Right aggressive staggered shoulder lugs wrapping onto upper tire sidewall!
      pushLug(hw * 0.42, hw * 0.99, rCarcass - 0.012, R, aBase, shoulderSpan, 0.78);
      pushLug(-hw * 0.99, -hw * 0.42, rCarcass - 0.012, R, aBase + stepAng * 0.5, shoulderSpan, 0.78);

      // Sidewall armor bite-blocks hugging outer sidewall shoulder (signature BFG KO2 Rubicon look!)
      const biteDepth = isAlt ? 0.056 : 0.040;
      pushLug(hw * 0.91, hw * 1.045, rCarcass - biteDepth, rCarcass - 0.004, aBase, shoulderSpan * 0.82, 0.72);
      pushLug(-hw * 1.045, -hw * 0.91, rCarcass - biteDepth, rCarcass - 0.004, aBase + stepAng * 0.5, shoulderSpan * 0.82, 0.72);

      // Twin staggered deep center mud-terrain chevron blocks
      pushLug(hw * 0.04, hw * 0.34, rCarcass - 0.006, R, aBase + stepAng * 0.22, stepAng * 0.30, 0.80);
      pushLug(-hw * 0.34, -hw * 0.04, rCarcass - 0.006, R, aBase + stepAng * 0.72, stepAng * 0.30, 0.80);
    }

    const knobbyGeo = new THREE.BufferGeometry();
    knobbyGeo.setAttribute('position', new THREE.Float32BufferAttribute(lugPositions, 3));
    knobbyGeo.setAttribute('normal', new THREE.Float32BufferAttribute(lugNormals, 3));
    knobbyGeo.setIndex(lugIndices);
    const knobbyMesh = new THREE.Mesh(knobbyGeo, mats.hardtopMatteBlack);
    knobbyMesh.name = `${spec.id}_AllTerrainLugs`;
    knobbyMesh.castShadow = true;
    knobbyMesh.receiveShadow = true;
    orientGroup.add(knobbyMesh);
  }

  // 2. Outer & Inner Tire Sidewalls (annular rounded discs with realistic profile)
  const buildSidewallRing = (xSign: 1 | -1) => {
    const rInner = rRim * 0.98;
    const rOuter = rCarcass - 0.018;
    const segs = 48;
    const rings = 5;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let ir = 0; ir <= rings; ir++) {
      const t = ir / rings;
      const rad = rInner + (rOuter - rInner) * t;
      // Realistic bulged tire sidewall profile (extra meaty sidewall on 33" off-road tires!)
      const bulge = Math.sin(t * Math.PI) * (isBeadlock ? 0.022 : 0.015);
      const xPos = xSign * (hw * 0.95 + bulge);
      for (let is = 0; is <= segs; is++) {
        const ang = (is / segs) * Math.PI * 2;
        const y = Math.cos(ang) * rad;
        const z = Math.sin(ang) * rad;
        positions.push(xPos, y, z);
        const uvRad = 0.37 + t * 0.13; // Maps onto sidewall texture's outer ring [190..256]/512
        uvs.push(0.5 + Math.cos(ang) * uvRad, 0.5 + Math.sin(ang) * uvRad);
      }
    }

    const cols = segs + 1;
    for (let ir = 0; ir < rings; ir++) {
      for (let is = 0; is < segs; is++) {
        const a = ir * cols + is;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        if (xSign === 1) {
          indices.push(a, c, b, b, c, d);
        } else {
          indices.push(a, b, c, b, d, c);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    // Wrangler 33" All-Terrain tires use rich matte vulcanized off-road rubber (no street-slick "SPORT CUP" print!)
    const mesh = new THREE.Mesh(geo, isBeadlock ? mats.hardtopMatteBlack : mats.tireSidewall);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  orientGroup.add(buildSidewallRing(1));
  orientGroup.add(buildSidewallRing(-1));

  // Subtle molded concentric off-road sidewall armor rings on Wrangler 33" tires
  if (isBeadlock) {
    for (const rRib of [rRim * 1.18, rCarcass - 0.072]) {
      const ribGeo = new THREE.TorusGeometry(rRib, 0.0045, 6, 40);
      ribGeo.rotateY(Math.PI * 0.5);
      const rib = new THREE.Mesh(ribGeo, mats.satinBlackTrim);
      rib.position.x = hw * 1.015;
      orientGroup.add(rib);
    }
  }

  // 3. Deep-Dish Forged Wheel Barrel & Stepped Outer Rim Lip
  const barrelProfile: THREE.Vector2[] = [
    new THREE.Vector2(rRim * 0.88, -hw * 0.88),
    new THREE.Vector2(rRim * 0.96, -hw * 0.86),
    new THREE.Vector2(rRim * 0.96, hw * 0.72),
    new THREE.Vector2(rRim * 0.92, hw * 0.78),
    new THREE.Vector2(rRim * 0.95, hw * 0.88),
    new THREE.Vector2(rRim * 1.00, hw * 0.94), // Crisp outer flange lip
    new THREE.Vector2(rRim * 0.985, hw * 0.98),
    new THREE.Vector2(rRim * 0.90, hw * 0.95),
    new THREE.Vector2(rRim * 0.85, hw * 0.62), // Deep-dish stepped drop!
    new THREE.Vector2(rRim * 0.85, -hw * 0.82),
  ];
  const barrelGeo = new THREE.LatheGeometry(barrelProfile, 48);
  barrelGeo.rotateZ(-Math.PI * 0.5);
  barrelGeo.computeVertexNormals();
  const barrelMesh = new THREE.Mesh(
    barrelGeo,
    isBullitt || isMachined || isBeadlock || isHeavyCommercial ? mats.chromeTrim : mats.wheelRimLip,
  );
  barrelMesh.name = `${spec.id}_Barrel`;
  barrelMesh.castShadow = true;
  barrelMesh.receiveShadow = true;
  orientGroup.add(barrelMesh);

  // Rugged Rubicon Xtreme Recon stepped beadlock beauty ring & 20 contrasting 3D hex perimeter bolts!
  if (isBeadlock) {
    const ringGeo = new THREE.TorusGeometry(rRim * 0.955, 0.015, 10, 40);
    ringGeo.rotateY(Math.PI * 0.5);
    const ringMesh = new THREE.Mesh(ringGeo, mats.chromeTrim);
    ringMesh.position.x = hw * 0.95;
    orientGroup.add(ringMesh);

    const innerLipGeo = new THREE.TorusGeometry(rRim * 0.88, 0.008, 8, 36);
    innerLipGeo.rotateY(Math.PI * 0.5);
    const innerLip = new THREE.Mesh(innerLipGeo, mats.satinWheelAlloy);
    innerLip.position.x = hw * 0.91;
    orientGroup.add(innerLip);

    const boltGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.014, 6);
    boltGeo.rotateZ(-Math.PI * 0.5);
    for (let b = 0; b < 20; b++) {
      const ba = (b / 20) * Math.PI * 2;
      const bolt = new THREE.Mesh(boltGeo, mats.glossBlackPanel);
      bolt.position.set(hw * 0.995, Math.cos(ba) * rRim * 0.955, Math.sin(ba) * rRim * 0.955);
      orientGroup.add(bolt);
    }
  }

  // 4. Deep Concave Star Center OR Authentic Heavy-Duty Stamped Steel / Armored Truck Wheel!
  const hubX = hw * (isMachined ? 0.28 : isBeadlock ? 0.22 : isStampedSteelWheel ? 0.54 : 0.14);
  const outerSpokeX = hw * 0.78;

  if (isSwatTactical || isHeavyCommercial) {
    // Heavy-duty commercial / tactical armored truck 8-lug or 10-lug deep steel wheel!
    const dishMat = isHeavyCommercial ? mats.chromeTrim : mats.satinWheelAlloy;
    const isRearDual = isHeavyCommercial && spec.isRear;
    const dishDepthX = isRearDual ? hubX - 0.085 : hubX + 0.032;

    const truckDishProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.06, dishDepthX + 0.015),
      new THREE.Vector2(rRim * 0.44, dishDepthX + 0.012),
      new THREE.Vector2(rRim * 0.62, dishDepthX - 0.010),
      new THREE.Vector2(rRim * 0.84, dishDepthX + 0.014),
      new THREE.Vector2(rRim * 0.90, hw * 0.80),
    ];
    const truckDishGeo = new THREE.LatheGeometry(truckDishProfile, 40);
    truckDishGeo.rotateZ(-Math.PI * 0.5);
    truckDishGeo.computeVertexNormals();
    const truckDish = new THREE.Mesh(truckDishGeo, dishMat);
    truckDish.castShadow = true;
    truckDish.receiveShadow = true;
    orientGroup.add(truckDish);

    // Commercial / tactical cooling hand-hole vents around the steel face
    const holeCount = isHeavyCommercial ? 8 : 6;
    const holeGeo = new THREE.CylinderGeometry(rRim * 0.105, rRim * 0.105, 0.024, 14);
    holeGeo.rotateZ(-Math.PI * 0.5);
    for (let i = 0; i < holeCount; i++) {
      const a = (i / holeCount) * Math.PI * 2;
      const hole = new THREE.Mesh(holeGeo, mats.exhaustInner);
      hole.position.set(dishDepthX + 0.008, Math.cos(a) * rRim * 0.68, Math.sin(a) * rRim * 0.68);
      orientGroup.add(hole);
    }

    // Heavy-duty protruding commercial axle hub nose (classic medium-duty Ford F-550 / International armored look!)
    const axleHubGeo = new THREE.CylinderGeometry(rRim * 0.24, rRim * 0.29, isRearDual ? 0.14 : 0.095, 22);
    axleHubGeo.rotateZ(-Math.PI * 0.5);
    const axleHub = new THREE.Mesh(axleHubGeo, isHeavyCommercial ? mats.satinBlackTrim : mats.glossBlackPanel);
    axleHub.position.x = dishDepthX + (isRearDual ? 0.070 : 0.044);
    orientGroup.add(axleHub);

    const endCapGeo = new THREE.CylinderGeometry(rRim * 0.17, rRim * 0.19, 0.028, 18);
    endCapGeo.rotateZ(-Math.PI * 0.5);
    const endCap = new THREE.Mesh(endCapGeo, mats.chromeTrim);
    endCap.position.x = dishDepthX + (isRearDual ? 0.142 : 0.092);
    orientGroup.add(endCap);

    // Heavy 8-lug (SWAT) or 10-lug (Brinks) exposed hex lug nuts!
    const lugCount = isHeavyCommercial ? 10 : 8;
    const lugGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.032, 6);
    lugGeo.rotateZ(-Math.PI * 0.5);
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, mats.chromeTrim);
      lug.position.set(dishDepthX + 0.022, Math.cos(a) * rRim * 0.42, Math.sin(a) * rRim * 0.42);
      orientGroup.add(lug);
    }
  } else if (isPoliceSteelie) {
    // Stamped heavy-duty satin-black Dodge Charger Pursuit steel wheel face plate
    const steelDishProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.06, hubX + 0.048),
      new THREE.Vector2(rRim * 0.42, hubX + 0.045),
      new THREE.Vector2(rRim * 0.58, hubX + 0.015),
      new THREE.Vector2(rRim * 0.84, hubX + 0.028),
      new THREE.Vector2(rRim * 0.90, hw * 0.78),
    ];
    const steelDishGeo = new THREE.LatheGeometry(steelDishProfile, 40);
    steelDishGeo.rotateZ(-Math.PI * 0.5);
    steelDishGeo.computeVertexNormals();
    const steelDish = new THREE.Mesh(steelDishGeo, mats.satinWheelAlloy);
    steelDish.castShadow = true;
    steelDish.receiveShadow = true;
    orientGroup.add(steelDish);

    // 12 recessed dark circular brake-cooling vent slots around the stamped steel wheel perimeter
    const ventGeo = new THREE.CylinderGeometry(0.020, 0.020, 0.020, 14);
    ventGeo.rotateZ(-Math.PI * 0.5);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const vent = new THREE.Mesh(ventGeo, mats.exhaustInner);
      vent.position.set(hubX + 0.024, Math.cos(a) * rRim * 0.70, Math.sin(a) * rRim * 0.70);
      orientGroup.add(vent);
    }

    // Iconic Dodge Charger Pursuit bright mirror-chrome center dome hubcap!
    const domeGeo = new THREE.SphereGeometry(rRim * 0.40, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
    domeGeo.rotateZ(-Math.PI * 0.5);
    domeGeo.scale(0.32, 1.0, 1.0);
    const dome = new THREE.Mesh(domeGeo, mats.chromeTrim);
    dome.position.x = hubX + 0.036;
    orientGroup.add(dome);

    const hubRingGeo = new THREE.TorusGeometry(rRim * 0.40, 0.006, 10, 32);
    hubRingGeo.rotateY(Math.PI * 0.5);
    const hubRing = new THREE.Mesh(hubRingGeo, mats.chromeTrim);
    hubRing.position.x = hubX + 0.044;
    orientGroup.add(hubRing);

    // 5 crisp chrome exposed lug nuts framing the pursuit center cap
    const lugGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.022, 6);
    lugGeo.rotateZ(-Math.PI * 0.5);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, mats.chromeTrim);
      lug.position.set(hubX + 0.048, Math.cos(a) * rRim * 0.46, Math.sin(a) * rRim * 0.46);
      orientGroup.add(lug);
    }
  } else {
    // Center Hub Bowl
    const hubGeo = new THREE.CylinderGeometry(0.068, 0.084, 0.068, 24);
    hubGeo.rotateZ(-Math.PI * 0.5);
    const hubMesh = new THREE.Mesh(
      hubGeo,
      isMachined ? mats.glossBlackPanel : isBullitt ? mats.wheelRimLip : mats.satinWheelAlloy,
    );
    hubMesh.position.x = hubX + 0.01;
    orientGroup.add(hubMesh);

    // Center Cap (clean circular recessed cap)
    const capGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.018, 24);
    capGeo.rotateZ(-Math.PI * 0.5);
    const capMesh = new THREE.Mesh(capGeo, isBullitt || isMachined ? mats.chromeTrim : mats.wheelRimLip);
    capMesh.position.x = hubX + 0.044;
    orientGroup.add(capMesh);

    // 5 Recessed Lug Nuts
    const lugGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.022, 6);
    lugGeo.rotateZ(-Math.PI * 0.5);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + Math.PI / 5;
      const lug = new THREE.Mesh(lugGeo, isMachined || isBeadlock ? mats.chromeTrim : mats.glossBlackPanel);
      lug.position.set(hubX + 0.038, Math.cos(a) * 0.052, Math.sin(a) * 0.052);
      orientGroup.add(lug);
    }
  }

  // Spoke layouts: 5-Spoke, Split-5 Y-Spoke, Rubicon Xtreme Recon Split-5 Beadlock, Bullitt Chrome-Lip, or Machined Split-10
  const spokeConfigs: Array<{ angle: number; zOffsetHub: number; zOffsetRim: number; wHub: number; wRim: number }> = [];
  if (isStampedSteelWheel) {
    // Stamped steel dish already constructed above — zero spokes!
  } else if (spokeStyle === 'splitFive' || spokeStyle === 'machinedTen' || isBeadlock) {
    for (let i = 0; i < 5; i++) {
      const baseAngle = (i / 5) * Math.PI * 2;
      const spread = isMachined ? 0.19 : isBeadlock ? 0.21 : 0.145;
      spokeConfigs.push(
        {
          angle: baseAngle - spread,
          zOffsetHub: isBeadlock ? 0.014 : 0.010,
          zOffsetRim: isBeadlock ? -0.016 : -0.022,
          wHub: isBeadlock ? 0.019 : isMachined ? 0.016 : 0.014,
          wRim: isBeadlock ? 0.016 : isMachined ? 0.014 : 0.011,
        },
        {
          angle: baseAngle + spread,
          zOffsetHub: isBeadlock ? -0.014 : -0.010,
          zOffsetRim: isBeadlock ? 0.016 : 0.022,
          wHub: isBeadlock ? 0.019 : isMachined ? 0.016 : 0.014,
          wRim: isBeadlock ? 0.016 : isMachined ? 0.014 : 0.011,
        },
      );
    }
  } else {
    for (let i = 0; i < 5; i++) {
      spokeConfigs.push({
        angle: (i / 5) * Math.PI * 2,
        zOffsetHub: 0,
        zOffsetRim: 0,
        wHub: 0.036,
        wRim: 0.025,
      });
    }
  }

  for (const cfg of spokeConfigs) {
    const spokeGroup = new THREE.Group();
    spokeGroup.rotation.x = cfg.angle;

    const rStart = 0.058;
    const rEnd = rRim * 0.90;
    const thick = spokeStyle === 'splitFive' ? 0.022 : isBeadlock ? 0.030 : 0.026;
    const segs = 6;

    const positions: number[] = [];
    const indices: number[] = [];

    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const r = rStart + (rEnd - rStart) * t;
      const dishX = hubX + 0.025 + (outerSpokeX - (hubX + 0.025)) * Math.pow(t, 0.82);
      const hwSpoke = cfg.wHub + (cfg.wRim - cfg.wHub) * t;
      const hwBack = hwSpoke * 0.78;
      const zCenter = cfg.zOffsetHub + (cfg.zOffsetRim - cfg.zOffsetHub) * Math.pow(t, 0.9);
      const d = thick * (1 - 0.18 * t);

      positions.push(
        dishX, r, zCenter - hwSpoke,
        dishX, r, zCenter + hwSpoke,
        dishX - d, r, zCenter + hwBack,
        dishX - d, r, zCenter - hwBack,
      );
    }

    for (let s = 0; s < segs; s++) {
      const base = s * 4;
      const next = (s + 1) * 4;
      for (let k = 0; k < 4; k++) {
        const k2 = (k + 1) % 4;
        const a = base + k;
        const b = base + k2;
        const c = next + k;
        const d = next + k2;
        indices.push(a, c, b, b, c, d);
      }
    }

    const spokeGeo = new THREE.BufferGeometry();
    spokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    spokeGeo.setIndex(indices);
    spokeGeo.computeVertexNormals();

    const spokeMesh = new THREE.Mesh(
      spokeGeo,
      isMachined ? mats.chromeTrim : isBullitt ? mats.wheelRimLip : mats.satinWheelAlloy,
    );
    spokeMesh.castShadow = true;
    spokeMesh.receiveShadow = true;
    spokeGroup.add(spokeMesh);

    orientGroup.add(spokeGroup);
  }

  if (includeBrakes) {
    // 5. Cross-Drilled Steel Brake Rotor behind spokes
    const rotorRadius = rRim * 0.74;
    const rotorGeo = new THREE.CylinderGeometry(rotorRadius, rotorRadius, 0.026, 36);
    rotorGeo.rotateZ(-Math.PI * 0.5);
    const rotorMesh = new THREE.Mesh(rotorGeo, mats.brakeRotor);
    rotorMesh.name = `${spec.id}_BrakeRotor`;
    rotorMesh.position.x = hubX - 0.048;
    orientGroup.add(rotorMesh);

    // 6. Multi-Piston Brake Caliper
    const caliperShape = new THREE.Shape();
    const cInner = rotorRadius * 0.56;
    const cOuter = rotorRadius * 1.07;
    const aSpan = 0.58;
    caliperShape.absarc(0, 0, cOuter, -aSpan, aSpan, false);
    caliperShape.absarc(0, 0, cInner, aSpan, -aSpan, true);
    caliperShape.closePath();

    const caliperGeo = new THREE.ExtrudeGeometry(caliperShape, {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    caliperGeo.rotateY(Math.PI * 0.5);
    caliperGeo.translate(-0.028, 0, 0);

    const caliperMesh = new THREE.Mesh(caliperGeo, caliperMaterial ?? mats.brakeCaliper);
    caliperMesh.name = `${spec.id}_BrakeCaliper`;
    caliperMesh.position.x = hubX - 0.046;
    // Front calipers sit toward rear of hub; rear calipers toward front
    caliperMesh.rotation.x = spec.isRear ? 0.15 : Math.PI - 0.15;
    orientGroup.add(caliperMesh);
  }

  return wheelGroup;
}

export function buildAllWheels(
  mats: CarMaterials,
  specs: ReadonlyArray<WheelSpec> = WHEEL_SPECS,
  caliperMaterial?: THREE.Material,
  spokeStyle: WheelSpokeStyle = 'fiveSpoke',
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Wheels_Assembly';
  for (const spec of specs) {
    group.add(buildSingleWheel(spec, mats, caliperMaterial, spokeStyle));
  }
  return group;
}
