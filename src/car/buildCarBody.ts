import * as THREE from 'three';
import {
  CAR_SPECS,
  clamp01,
  DOOR_SPECS,
  evalBeltY,
  evalBodySidePoint,
  evalFrontHorseshoePoint,
  evalGreenhouseSidePoint,
  evalHoodCenterY,
  evalRearHorseshoePoint,
  evalRockerBottomY,
  evalRoofCenterY,
  evalRoofHalfWidth,
  evalTrunkCenterY,
  smoothstep,
  yToBodyV,
} from './carDimensions';
import { CarMaterials } from './materials';
import {
  buildLoftedPatch,
  buildRoundedRectRingGeometry,
  buildTrimTube,
  createRoundedRectShape,
} from './surfaceLoft';
import { buildAllWheels } from './buildWheels';
import { buildAllFourDoors } from './buildDoors';
import { BuiltVehicleAssembly, VEHICLE_CATALOG } from './vehicleTypes';

const Z_FRONT_WRAP = 2.12;
const Z_REAR_WRAP = -2.14;

/**
 * Computes the wheel-arch cutout bottom Y for a fender panel around an axle center,
 * with a gentle smooth corner fillet where the circular arch meets the rocker sill.
 */
function evalArchBottomY(z: number, axleZ: number, archCenterY: number, archRadius: number): number {
  const baseY = evalRockerBottomY(z);
  const dz = Math.abs(z - axleZ);
  if (dz < archRadius) {
    const archY = archCenterY + Math.sqrt(Math.max(0, archRadius * archRadius - dz * dz));
    return Math.max(baseY, archY);
  }
  // Tiny 2.2cm smooth shoulder fillet into rocker to prevent harsh triangular pinch
  const over = dz - archRadius;
  if (over < 0.022) {
    const t = 1 - over / 0.022;
    const cornerLift = (archCenterY - baseY) * 0.22 * t * t;
    return baseY + cornerLift;
  }
  return baseY;
}

/**
 * Builds one widebody fender flank (front or rear) with a smooth semicircular wheel-arch cutout,
 * a multi-segment rounded inward fender lip, and a 100% airtight matte-black wheelhouse tub
 * attached directly to the widebody inner flange so zero background or taillight glow can leak through.
 */
function buildWidebodyFender(
  zStart: number,
  zEnd: number,
  axleZ: number,
  archCenterY: number,
  archRadius: number,
  side: 1 | -1,
  mats: CarMaterials,
  name: string,
): THREE.Group {
  const group = new THREE.Group();
  group.name = name;

  const evalFenderPoint = (u: number, v: number): [number, number, number] => {
    const z = zStart + (zEnd - zStart) * u;
    const beltY = evalBeltY(z);
    const bottomY = evalArchBottomY(z, axleZ, archCenterY, archRadius);
    const yTarget = bottomY + (beltY - bottomY) * v;
    // Exact inverse v -> y mapping guarantees fender cutout meets arch lip at 0.000mm!
    const vOrig = yToBodyV(z, yTarget);
    const p = evalBodySidePoint(z, vOrig);

    // Subtle inward rounding right along the wheel-arch rim
    const inArch = Math.abs(z - axleZ) < archRadius + 0.01;
    const archEdgeRoll = inArch ? 0.010 * Math.pow(1 - smoothstep(0.0, 0.06, v), 1.6) : 0;

    return [side * (p.x - archEdgeRoll), yTarget, z];
  };

  // High-density outer painted fender surface (76x28 eliminates arch shading ripples!)
  const fenderGeo = buildLoftedPatch(76, 28, evalFenderPoint, {
    flipWinding: side === 1,
    uvScale: [Math.abs(zEnd - zStart) * 1.4, 1.2],
  });
  const fenderMesh = new THREE.Mesh(fenderGeo, mats.bodyPaint);
  fenderMesh.name = `${name}_Skin`;
  fenderMesh.castShadow = true;
  fenderMesh.receiveShadow = true;
  group.add(fenderMesh);

  // Smooth multi-segment rolled inward wheel-arch flange extending all the way down to rockerY
  const angStart = Math.PI + 0.44;
  const angEnd = -0.44;
  const lipGeo = buildLoftedPatch(
    52,
    6,
    (u, v) => {
      const ang = angStart + (angEnd - angStart) * u;
      const rEdge = archRadius;
      const z = axleZ + Math.cos(ang) * rEdge;
      const rockerY = evalRockerBottomY(z);
      const yBase = Math.max(rockerY, archCenterY + Math.sin(ang) * rEdge);
      const vOrig = yToBodyV(z, yBase);
      const p = evalBodySidePoint(z, vOrig);

      // Smooth 90-degree rounded lip roll inward 10cm into wheelwell
      const rollAng = v * Math.PI * 0.5;
      const inset = 0.008 + 0.100 * (1 - Math.cos(rollAng));
      const radialDrop = 0.012 * Math.sin(rollAng);
      const zLip = axleZ + Math.cos(ang) * (rEdge - radialDrop);
      const yLip = Math.max(rockerY - 0.004, archCenterY + Math.sin(ang) * (rEdge - radialDrop));
      return [side * (p.x - inset), yLip, zLip];
    },
    { flipWinding: side === -1 },
  );
  const lipMesh = new THREE.Mesh(lipGeo, mats.bodyPaint);
  lipMesh.name = `${name}_ArchLip`;
  group.add(lipMesh);

  // 100% Airtight deep matte-black wheelhouse liner tub stitched directly to the outer widebody lip!
  const linerGeo = buildLoftedPatch(
    48,
    3,
    (u, v) => {
      const ang = angStart + (angEnd - angStart) * u;
      const rLiner = archRadius - 0.006;
      const z = axleZ + Math.cos(ang) * rLiner;
      const rockerY = evalRockerBottomY(z);
      const y = Math.max(rockerY - 0.004, archCenterY + Math.sin(ang) * rLiner);
      const vOrig = yToBodyV(z, y);
      const p = evalBodySidePoint(z, vOrig);
      // Starts INSIDE the rolled widebody fender lip (p.x - 0.055) and sweeps all the way to inner chassis wall!
      const xOuter = p.x - 0.055;
      const xInner = 0.44;
      const x = xOuter + (xInner - xOuter) * v;
      return [side * x, y, z];
    },
    { flipWinding: side === -1 },
  );
  const linerMesh = new THREE.Mesh(linerGeo, mats.interiorDark);
  linerMesh.name = `${name}_WheelLiner`;
  group.add(linerMesh);

  // Full-coverage inner vertical wheelwell bulkhead wall (seals opposite wheel & taillight/chassis cavity completely)
  const wallGeo = new THREE.CircleGeometry(archRadius + 0.12, 32, -0.45, Math.PI + 0.9);
  wallGeo.rotateY(side === 1 ? Math.PI * 0.5 : -Math.PI * 0.5);
  const wallMesh = new THREE.Mesh(wallGeo, mats.interiorDark);
  wallMesh.position.set(side * 0.46, archCenterY, axleZ);
  group.add(wallMesh);

  // Strictly tucked lower wheelhouse splash shields (never protrude past the lower rocker!)
  for (const dir of [-1, 1] as const) {
    const shield = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.34),
      mats.interiorDark,
    );
    shield.position.set(side * 0.67, archCenterY + 0.04, axleZ + dir * (archRadius - 0.015));
    group.add(shield);
  }

  return group;
}

const HOOD_HINGE: [number, number, number] = [0, 0.912, 0.72];

/**
 * Builds the separate hinged Engine Roof / Hood (`Hood_Engine_Roof`) pivoted at the rear cowl hinge
 * so it can swing open cleanly and export as an independent `.glb` part!
 */
function buildHoodAndScoop(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Hood_Engine_Roof';
  group.position.set(...HOOD_HINGE);

  // Inner local offset container so all geometry is authored in world space and pivoted cleanly at HOOD_HINGE
  const localRoot = new THREE.Group();
  localRoot.name = 'Hood_Engine_Roof_Geometry';
  localRoot.position.set(-HOOD_HINGE[0], -HOOD_HINGE[1], -HOOD_HINGE[2]);
  group.add(localRoot);

  const zCowl = 0.72;

  // Watertight Hood + Upper Fender Top Surface
  // u: -1 (right) -> +1 (left), v: 0 (cowl z=0.72) -> 1 (rounded front horseshoe brow!)
  const hoodGeo = buildLoftedPatch(
    44,
    28,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);

      // Rear boundary point at cowl z = 0.72
      const cowlEdge = evalBodySidePoint(zCowl, 1.0);
      const xRear = sU * cowlEdge.x;
      const yRear =
        cowlEdge.y + (evalHoodCenterY(zCowl) - cowlEdge.y) * (1 - Math.pow(absU, 2.0));

      // Front boundary point along the exact rounded front horseshoe top edge!
      const nosePt = evalFrontHorseshoePoint(sU, 1.0, Z_FRONT_WRAP);
      const noseCenterY = evalHoodCenterY(CAR_SPECS.zFront) - 0.008;
      const yFront =
        nosePt.y + (noseCenterY - nosePt.y) * (1 - Math.pow(absU, 2.0));

      // Smooth interpolation along Z while keeping outer edges (|sU|=1) locked 100% to evalBodySidePoint(z, 1.0)!
      const z = zCowl + (nosePt.z - zCowl) * v;
      const sideAtZ = evalBodySidePoint(z, 1.0);
      const xLinear = xRear + (nosePt.x - xRear) * v;
      // Blend outer edge toward exact sideAtZ.x so there is zero gap along the fender shoulder!
      const edgeLock = Math.pow(absU, 3.0) * (1 - Math.pow(v, 3.0));
      const x = xLinear * (1 - edgeLock) + (sU < 0 ? -1 : 1) * sideAtZ.x * edgeLock;

      // Smooth muscular hood crown following evalHoodCenterY along centerline and sideAtZ.y along fender edges
      const centerAtZ = evalHoodCenterY(z);
      const yCrown = sideAtZ.y + (centerAtZ - sideAtZ.y) * (1 - Math.pow(absU, 2.0));
      const yBase = yCrown * (1 - Math.pow(v, 4.0)) + yFront * Math.pow(v, 4.0);
      // Soft bullnose downward roll at very leading hood edge so it flows organically into the front nose brow
      const frontRoll = -0.012 * Math.pow(smoothstep(0.86, 1.0, v), 1.8) * (1 - Math.pow(absU, 3.0));

      // Subtle Challenger hood side character lines
      const sideRidge =
        0.007 *
        Math.exp(-Math.pow((absU - 0.56) / 0.08, 2)) *
        smoothstep(0.06, 0.25, v) *
        (1 - smoothstep(0.78, 0.96, v));

      return [x, yBase + frontRoll + sideRidge, z];
    },
    { flipWinding: true, uvScale: [2.6, 2.4] },
  );
  const hoodMesh = new THREE.Mesh(hoodGeo, mats.bodyPaint);
  hoodMesh.name = 'Hood_Panel';
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  localRoot.add(hoodMesh);

  // Matte-black hood underside insulation liner so opening the engine roof looks solid from underneath
  const hoodUnderside = new THREE.Mesh(
    hoodGeo.clone().translate(0, -0.012, 0),
    mats.interiorDark,
  );
  hoodUnderside.name = 'Hood_Underside_Liner';
  localRoot.add(hoodUnderside);

  // Iconic Challenger Twin-Snorkel Dual-Nostril Hood Scoop with Full Rounded Bullnose Lip!
  const scoopGroup = new THREE.Group();
  scoopGroup.name = 'Twin_Snorkel_Hood_Scoop';

  const sZRear = 0.84;
  const sZFront = 1.90;

  // Build scoop as a closed smoothly rounded dome + bullnose front wrap (v ∈ [0, 1] wraps over top AND down front lip!)
  const scoopGeo = buildLoftedPatch(
    40,
    28,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);

      // Split v: [0, 0.82] = long sculpted scoop roof; [0.82, 1.0] = smooth rounded bullnose front return down to hood!
      let z: number;
      let profileH: number;
      let frontBulge = 0;

      if (v <= 0.82) {
        const vt = v / 0.82;
        z = sZRear + (sZFront - sZRear) * vt;
        // Organic S-curve ramp up from cowl to crest
        profileH = smoothstep(0.0, 0.52, vt);
        frontBulge = 0.036 * smoothstep(0.75, 1.0, vt);
      } else {
        const bt = (v - 0.82) / 0.18; // 0 (top lip) -> 1 (base of scoop at hood)
        const ang = bt * Math.PI * 0.5;
        z = sZFront;
        frontBulge = 0.036 * Math.cos(ang);
        profileH = Math.cos(ang);
      }

      const halfW = 0.45 - 0.03 * (1 - clamp01((z - sZRear) / (sZFront - sZRear)));
      const x = sU * halfW;

      const edge = evalBodySidePoint(z, 1.0);
      const hoodU = clamp01(Math.abs(x) / Math.max(0.1, edge.x));
      const baseY =
        edge.y + (evalHoodCenterY(z) - edge.y) * (1 - Math.pow(hoodU, 2.0)) - 0.008;

      // Smooth organic twin-snorkel transverse arch with rounded outer walls and sleek center valley
      const outerWall = Math.pow(1 - smoothstep(0.62, 1.0, absU), 1.15);
      const centerDip = 1 - 0.30 * Math.exp(-Math.pow(absU / 0.145, 2));
      const height = 0.106 * profileH * outerWall * centerDip;

      return [x, baseY + height, z + frontBulge * outerWall];
    },
    { flipWinding: true, uvScale: [1.4, 1.6] },
  );
  const scoopMesh = new THREE.Mesh(scoopGeo, mats.bodyPaint);
  scoopMesh.name = 'Hood_Scoop_Shell';
  scoopMesh.castShadow = true;
  scoopMesh.receiveShadow = true;
  scoopGroup.add(scoopMesh);

  // Twin smoothly beveled oval-rectangular recessed intake nostrils + honeycomb mesh
  for (const side of [-1, 1] as const) {
    const nostrilRing = new THREE.Mesh(
      buildRoundedRectRingGeometry(0.242, 0.056, 0.022, 0.011, 1.8),
      mats.glossBlackPanel,
    );
    nostrilRing.position.set(side * 0.165, 0.916, sZFront + 0.016);
    nostrilRing.rotation.x = 0.10;
    scoopGroup.add(nostrilRing);

    const meshPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.228, 0.048),
      mats.honeycombGrille,
    );
    meshPlane.position.set(side * 0.165, 0.916, sZFront + 0.010);
    meshPlane.rotation.x = 0.10;
    scoopGroup.add(meshPlane);
  }

  localRoot.add(scoopGroup);
  return group;
}

/**
 * Builds the seamless Class-A Continuous Horseshoe Front Clip & Challenger Fascia:
 * - Zero 90-degree front corner seams! Left fender, rounded corners, brow, and chin wrap continuously.
 * - Deeply recessed split horizontal-slat black grille with painted center vertical V-divider
 * - Brushed-chrome surround molding
 * - Quad rounded-square white LED DRL headlights with inner projectors
 * - Three cleanly recessed honeycomb lower valance intakes
 * - Front amber side markers
 */
function buildFrontFascia(mats: CarMaterials): {
  fasciaGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  beamAnchors: { position: [number, number, number]; target: [number, number, number] }[];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Front_Fascia';

  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';
  const beamAnchors: { position: [number, number, number]; target: [number, number, number] }[] = [];
  const haloPositions: [number, number, number][] = [];

  // Helper: Grille opening mask in horseshoe parameter space (|t| < 0.56, v ∈ [0.49, 0.85])
  // Instead of sharp vertical cuts, we build 4 watertight seamlessly stitched bands of the horseshoe wrap:
  //   1. Upper Rounded Nose Brow (t ∈ [-1, +1], v ∈ [0.835, 1.0])
  //   2. Lower Sculpted Chin Bumper (t ∈ [-1, +1], v ∈ [0.0, 0.505])
  //   3. Left & Right Rounded Corner Cheeks (|t| ∈ [0.555, 1.0], v ∈ [0.495, 0.845])
  //   4. Smooth Beveled Grille Tunnel Lining rolling inward from the opening perimeter into the recessed grille!

  // 1. Continuous Rounded Upper Front Nose Brow (wraps seamlessly from right fender -> nose -> left fender!)
  const upperBrowGeo = buildLoftedPatch(
    56,
    10,
    (u, v) => {
      const t = u * 2 - 1;
      const vv = 0.835 + v * (1.0 - 0.835);
      const pt = evalFrontHorseshoePoint(t, vv, Z_FRONT_WRAP);
      // Slight rounded bullnose roll right at the upper grille lip (v -> 0)
      const lipTuck = -0.014 * Math.pow(1 - smoothstep(0.0, 0.35, v), 1.6) * (1 - smoothstep(0.50, 0.62, Math.abs(t)));
      return [pt.x, pt.y, pt.z + lipTuck];
    },
    { flipWinding: false, uvScale: [3.2, 0.35] },
  );
  const upperBrow = new THREE.Mesh(upperBrowGeo, mats.bodyPaint);
  upperBrow.name = 'Front_Upper_Brow_Wrap';
  upperBrow.castShadow = true;
  upperBrow.receiveShadow = true;
  group.add(upperBrow);

  // 2. Continuous Rounded Lower Front Bumper & Chin Valance (wraps seamlessly from right fender -> chin -> left fender!)
  const lowerBumperGeo = buildLoftedPatch(
    64,
    18,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const vv = v * 0.505;
      const pt = evalFrontHorseshoePoint(t, vv, Z_FRONT_WRAP);

      // Smooth sculpted chin lip projection along the bottom
      const chinLip = 0.016 * Math.exp(-Math.pow((v - 0.12) / 0.14, 2)) * (1 - smoothstep(0.65, 0.92, absT));

      // Smooth rounded inward pocket recesses for Center Intake & Two Outer Brake Ducts
      const inVertBand = smoothstep(0.16, 0.25, v) * (1 - smoothstep(0.56, 0.66, v));
      const centerPocket = 1 - smoothstep(0.18, 0.24, absT);
      const sidePocket = smoothstep(0.28, 0.32, absT) * (1 - smoothstep(0.46, 0.51, absT));
      const recessDepth = 0.072 * inVertBand * Math.max(centerPocket, sidePocket);

      // Gentle lip roll into lower grille opening at top edge (v -> 1, |t| < 0.56)
      const topLipTuck = -0.014 * Math.pow(smoothstep(0.75, 1.0, v), 1.6) * (1 - smoothstep(0.50, 0.62, absT));

      return [pt.x, pt.y, pt.z + chinLip - recessDepth + topLipTuck];
    },
    { flipWinding: false, uvScale: [3.2, 0.75] },
  );
  const lowerBumper = new THREE.Mesh(lowerBumperGeo, mats.bodyPaint);
  lowerBumper.name = 'Front_Lower_Bumper_Wrap';
  lowerBumper.castShadow = true;
  lowerBumper.receiveShadow = true;
  group.add(lowerBumper);

  // 3. Continuous Rounded Outer Front Corner Cheeks (wrapping seamlessly around headlights to fenders!)
  for (const side of [-1, 1] as const) {
    const cheekGeo = buildLoftedPatch(
      24,
      12,
      (u, v) => {
        const absT = 0.555 + (1.0 - 0.555) * u;
        const t = side * absT;
        const vv = 0.498 + v * (0.840 - 0.498);
        const pt = evalFrontHorseshoePoint(t, vv, Z_FRONT_WRAP);
        // Smooth rounded edge roll into the recessed grille side opening (u -> 0)
        const edgeRoll = -0.022 * Math.pow(1 - smoothstep(0.0, 0.22, u), 1.8);
        return [pt.x, pt.y, pt.z + edgeRoll];
      },
      { flipWinding: side === -1, uvScale: [0.9, 0.55] },
    );
    const cheek = new THREE.Mesh(cheekGeo, mats.bodyPaint);
    cheek.name = `Front_Corner_Cheek_${side === 1 ? 'L' : 'R'}`;
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    group.add(cheek);
  }

  // 4. Deeply Recessed Gloss-Black Grille Cavity Backplate + Smooth Top/Bottom/Side Recess Walls
  const grilleRecess = 0.098;
  const cavityGeo = buildLoftedPatch(
    28,
    4,
    (u, v) => {
      const t = (u * 2 - 1) * 0.565;
      const vv = 0.502 + v * (0.838 - 0.502);
      const pt = evalFrontHorseshoePoint(t, vv, Z_FRONT_WRAP);
      return [pt.x, pt.y, pt.z - grilleRecess];
    },
    { flipWinding: false },
  );
  const cavityBack = new THREE.Mesh(cavityGeo, mats.glossBlackPanel);
  cavityBack.name = 'Front_Grille_Backplate';
  group.add(cavityBack);

  // Top & Bottom smooth curved tunnel walls inside the grille opening
  for (const [vv, flip] of [[0.838, false], [0.502, true]] as const) {
    const wallGeo = buildLoftedPatch(
      28,
      3,
      (u, v) => {
        const t = (u * 2 - 1) * 0.565;
        const pt = evalFrontHorseshoePoint(t, vv, Z_FRONT_WRAP);
        return [pt.x, pt.y, pt.z - 0.012 - v * (grilleRecess - 0.010)];
      },
      { flipWinding: flip },
    );
    group.add(new THREE.Mesh(wallGeo, mats.bodyPaint));
  }

  // Left & Right side tunnel walls closing the grille opening cleanly
  for (const side of [-1, 1] as const) {
    const sideWallGeo = buildLoftedPatch(
      3,
      8,
      (u, v) => {
        const vv = 0.502 + v * (0.838 - 0.502);
        const pt = evalFrontHorseshoePoint(side * 0.558, vv, Z_FRONT_WRAP);
        return [pt.x, pt.y, pt.z - 0.020 - u * (grilleRecess - 0.018)];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(sideWallGeo, mats.glossBlackPanel));
  }

  // 5. Sculpted Rounded Body-Colored Center Vertical Grille Divider (Signature Challenger Split Nose!)
  const centerDivGeo = buildLoftedPatch(
    10,
    10,
    (u, v) => {
      const sU = u * 2 - 1;
      const t = sU * 0.024;
      const vv = 0.498 + v * (0.842 - 0.498);
      const pt = evalFrontHorseshoePoint(t, vv, Z_FRONT_WRAP);
      // Rounded convex bullnose profile across width of center bar
      const roundBull = 0.010 * Math.cos(sU * Math.PI * 0.5);
      return [pt.x, pt.y, pt.z + roundBull];
    },
    { flipWinding: false },
  );
  const centerDiv = new THREE.Mesh(centerDivGeo, mats.bodyPaint);
  centerDiv.name = 'Front_Grille_CenterDivider';
  group.add(centerDiv);

  const centerCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.048, 0.185, 0.078),
    mats.bodyPaint,
  );
  centerCore.position.set(0, 0.605, CAR_SPECS.zFront - 0.066);
  group.add(centerCore);

  // 6. Brushed-Chrome Grille Surround Bezel Framing Left & Right Recessed Bays
  for (const side of [-1, 1] as const) {
    const tIn = 0.026;
    const tOut = 0.545;
    const vBot = 0.508;
    const vTop = 0.830;
    const pts: THREE.Vector3[] = [];
    const pushPt = (aT: number, vv: number) => {
      const p = evalFrontHorseshoePoint(side * aT, vv, Z_FRONT_WRAP);
      pts.push(new THREE.Vector3(p.x, p.y, p.z - 0.024));
    };
    pushPt(tIn, vBot);
    pushPt(tIn + (tOut - tIn) * 0.5, vBot);
    pushPt(tOut - 0.02, vBot + 0.015);
    pushPt(tOut, vBot + 0.05);
    pushPt(tOut, vTop - 0.05);
    pushPt(tOut - 0.02, vTop - 0.015);
    pushPt(tIn + (tOut - tIn) * 0.5, vTop);
    pushPt(tIn, vTop);

    const bezel = new THREE.Mesh(
      buildTrimTube(pts, 0.0072, 48, 8, true),
      mats.chromeTrim,
    );
    group.add(bezel);
  }

  // 7. Horizontal Satin-Black Grille Slats (6 crisp curved slats in left & right bays)
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 6; i++) {
      const vv = 0.542 + i * 0.051;
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 10; k++) {
        const aT = 0.028 + (0.315 - 0.028) * (k / 10);
        const p = evalFrontHorseshoePoint(side * aT, vv, Z_FRONT_WRAP);
        pts.push(new THREE.Vector3(p.x, p.y, p.z - 0.050));
      }
      const slat = new THREE.Mesh(
        buildTrimTube(pts, 0.0072, 18, 6, false),
        mats.satinBlackTrim,
      );
      group.add(slat);
    }
  }

  // 8. SEPARATE PART: Quad Rounded-Square White Glowing LED DRL Headlights (2 Left, 2 Right!)
  const headlightRingGeo = buildRoundedRectRingGeometry(0.122, 0.114, 0.022, 0.0092, 1.35);
  const projectorGeo = new THREE.CylinderGeometry(0.034, 0.040, 0.030, 20);
  projectorGeo.rotateX(Math.PI * 0.5);
  const housingBoxGeo = new THREE.BoxGeometry(0.132, 0.124, 0.050);

  const lampTValues = [0.348, 0.464];
  for (const side of [-1, 1] as const) {
    for (let idx = 0; idx < lampTValues.length; idx++) {
      const aT = lampTValues[idx];
      const p = evalFrontHorseshoePoint(side * aT, 0.67, Z_FRONT_WRAP);
      const pNext = evalFrontHorseshoePoint(side * (aT + 0.02), 0.67, Z_FRONT_WRAP);
      const tangentYaw = Math.atan2(pNext.z - p.z, Math.abs(pNext.x - p.x));

      const lampGroup = new THREE.Group();
      lampGroup.name = `Headlight_${side === 1 ? 'L' : 'R'}_${idx + 1}`;
      lampGroup.position.set(p.x, p.y, p.z - 0.060);
      lampGroup.rotation.y = side * tangentYaw * 0.85;

      const housing = new THREE.Mesh(housingBoxGeo, mats.glossBlackPanel);
      housing.position.z = -0.024;
      lampGroup.add(housing);

      const ledRing = new THREE.Mesh(headlightRingGeo, mats.headlightLed);
      ledRing.position.z = 0.005;
      lampGroup.add(ledRing);

      const projector = new THREE.Mesh(projectorGeo, mats.headlightLens);
      projector.position.z = -0.008;
      lampGroup.add(projector);

      headlightsGroup.add(lampGroup);
      haloPositions.push([p.x, p.y, p.z - 0.022]);
    }
    const pBeam = evalFrontHorseshoePoint(side * 0.41, 0.67, Z_FRONT_WRAP);
    beamAnchors.push({
      position: [pBeam.x, pBeam.y, pBeam.z + 0.02],
      target: [pBeam.x * 1.15, 0.02, pBeam.z + 7.2],
    });
  }

  // 9. Three Recessed Lower Front Valance Air Intakes (flush inside sculpted horseshoe pockets!)
  const addLowerIntake = (tCenter: number, width: number, height: number, yaw: number) => {
    const p = evalFrontHorseshoePoint(tCenter, 0.21, Z_FRONT_WRAP);
    const intakeGroup = new THREE.Group();
    intakeGroup.position.set(p.x, p.y, p.z - 0.044);
    intakeGroup.rotation.y = yaw;

    const bezelRing = new THREE.Mesh(
      buildRoundedRectRingGeometry(width, height, 0.020, 0.011, 2.0),
      mats.satinBlackTrim,
    );
    bezelRing.position.z = 0.014;
    intakeGroup.add(bezelRing);

    const meshPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(width - 0.012, height - 0.012),
      mats.honeycombGrille,
    );
    meshPlane.position.z = 0.002;
    intakeGroup.add(meshPlane);

    group.add(intakeGroup);
  };

  addLowerIntake(0, 0.62, 0.112, 0);
  addLowerIntake(0.39, 0.255, 0.106, -0.18);
  addLowerIntake(-0.39, 0.255, 0.106, 0.18);

  // Continuous Rounded Black Front Chin Spoiler Lip wrapping seamlessly around the front corners
  const chinPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const t = (i / 36) * 2 - 1;
    const p = evalFrontHorseshoePoint(t, 0.02, Z_FRONT_WRAP);
    chinPts.push(new THREE.Vector3(p.x * 0.99, p.y - 0.002, p.z + 0.008 * (1 - Math.abs(t))));
  }
  const chinLip = new THREE.Mesh(
    buildTrimTube(chinPts, 0.013, 44, 8),
    mats.satinBlackTrim,
  );
  group.add(chinLip);

  // 10. Front Amber Side-Marker Reflectors (attached to Headlights_Assembly so all front lights light up together!)
  for (const side of [-1, 1] as const) {
    const p = evalFrontHorseshoePoint(side * 0.90, 0.34, Z_FRONT_WRAP);
    const markerGroup = new THREE.Group();
    markerGroup.name = `Front_Amber_Marker_${side === 1 ? 'L' : 'R'}`;
    markerGroup.position.set(p.x + side * 0.004, p.y, p.z);
    markerGroup.rotation.y = side * -0.11;

    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.036, 0.116),
      mats.satinBlackTrim,
    );
    markerGroup.add(bezel);

    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.026, 0.102),
      mats.amberMarker,
    );
    lens.position.x = side * 0.002;
    markerGroup.add(lens);

    headlightsGroup.add(markerGroup);
  }

  return { fasciaGroup: group, headlightsGroup, beamAnchors, haloPositions };
}

/**
 * Builds the Smooth Rounded Fastback Greenhouse Structure:
 * - Crowned roof with smooth rounded transverse side-rail fillets (zero sharp edges or step tabs!)
 * - Raked curved tinted windshield & fastback rear glass with dark interior backing
 * - Sculpted organic A-pillars, B-pillars, and continuous sweeping fastback C-pillars
 * - Continuous brushed-chrome side window surround arc
 * - Solid dark silhouette cabin interior tub
 */
function buildGreenhouseAndInterior(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Greenhouse_And_Cabin';

  // 1. Crowned Roof Panel with Smooth Rounded Roof-Rail Edge Fillets (z ∈ [-0.94, +0.08])
  const roofGeo = buildLoftedPatch(
    32,
    20,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const z = -0.94 + (0.08 - -0.94) * v;
      const halfW = evalRoofHalfWidth(z);
      const x = sU * halfW;
      const centerY = evalRoofCenterY(z);
      // Smooth crowned roof center + gentle downward rolled fillet along outer roof rails
      const crownDrop = 0.026 * Math.pow(absU, 2.0) + 0.018 * Math.pow(smoothstep(0.75, 1.0, absU), 1.8);
      return [x, centerY - crownDrop, z];
    },
    { flipWinding: true, uvScale: [1.8, 1.6] },
  );
  const roofMesh = new THREE.Mesh(roofGeo, mats.bodyPaint);
  roofMesh.name = 'Roof_Panel';
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // 2. Front Raked Curved Tinted Windshield (z ∈ [+0.06, +0.74])
  const windshieldGeo = buildLoftedPatch(
    26,
    14,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const z = 0.06 + (0.74 - 0.06) * v;
      const halfW = evalRoofHalfWidth(z) - 0.014;
      const x = sU * halfW;
      const centerY = evalRoofCenterY(z) - 0.005;
      const zCurve = z - 0.055 * absU * absU;
      const y = centerY - 0.032 * absU * absU;
      return [x, y, zCurve];
    },
    { flipWinding: true },
  );
  const windshieldMesh = new THREE.Mesh(windshieldGeo, mats.tintedGlass);
  windshieldMesh.name = 'Windshield_Glass';
  windshieldMesh.renderOrder = 2;
  group.add(windshieldMesh);

  // 3. Fastback Raked Rear Glass (z ∈ [-1.77, -0.88]) with dark ceramic border backing underneath
  const rearGlassGeo = buildLoftedPatch(
    26,
    14,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const z = -1.77 + (-0.88 - -1.77) * v;
      const halfW = evalRoofHalfWidth(z) - 0.142 * (1 - v * 0.42);
      const x = sU * halfW;
      const centerY = evalRoofCenterY(z) - 0.008;
      const y = centerY - 0.028 * absU * absU;
      return [x, y, z];
    },
    { flipWinding: true },
  );
  const rearGlassMat = new THREE.MeshPhysicalMaterial({
    name: 'Rear_Fastback_Smoked_Glass',
    color: new THREE.Color('#090c11'),
    metalness: 0.06,
    roughness: 0.16,
    clearcoat: 0.28,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: 0.93,
    depthWrite: false,
    envMapIntensity: 0.42,
    side: THREE.DoubleSide,
  });
  const rearGlassMesh = new THREE.Mesh(rearGlassGeo, rearGlassMat);
  rearGlassMesh.name = 'Rear_Fastback_Glass';
  rearGlassMesh.renderOrder = 2;
  group.add(rearGlassMesh);

  // Dark rear window ceramic backing recessed 1.2cm below rear glass so rear view looks deep smoked, never white!
  const rearGlassDarker = new THREE.Mesh(
    rearGlassGeo.clone().translate(0, -0.012, 0.008),
    new THREE.MeshStandardMaterial({
      color: '#0a0c10',
      roughness: 0.85,
      metalness: 0.05,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    }),
  );
  rearGlassDarker.renderOrder = 1;
  group.add(rearGlassDarker);

  // Flush satin-black rubber perimeter gasket cleanly framing the fastback rear window!
  const rearGasketPts: THREE.Vector3[] = [];
  const pushRearEdge = (sU: number, v: number) => {
    const absU = Math.abs(sU);
    const z = -1.77 + (-0.88 - -1.77) * v;
    const halfW = evalRoofHalfWidth(z) - 0.142 * (1 - v * 0.42);
    const x = sU * halfW;
    const y = evalRoofCenterY(z) - 0.007 - 0.028 * absU * absU;
    rearGasketPts.push(new THREE.Vector3(x, y, z));
  };
  for (let i = 0; i <= 10; i++) pushRearEdge(-1 + (2 * i) / 10, 0);
  for (let i = 1; i <= 8; i++) pushRearEdge(1, i / 8);
  for (let i = 1; i <= 10; i++) pushRearEdge(1 - (2 * i) / 10, 1);
  for (let i = 1; i < 8; i++) pushRearEdge(-1, 1 - i / 8);
  const rearGasket = new THREE.Mesh(
    buildTrimTube(rearGasketPts, 0.011, 56, 8, true),
    mats.satinBlackTrim,
  );
  rearGasket.name = 'Rear_Glass_Gasket';
  group.add(rearGasket);

  // 4. Sweeping Rounded A-Pillars, Smooth Roof Side Rails, B-Pillars & Continuous Fastback C-Pillars
  for (const side of [-1, 1] as const) {
    // Sculpted A-pillar
    const aPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const z = 0.74 - (0.68 * i) / 12;
      const w = evalRoofHalfWidth(z);
      const y = evalRoofCenterY(z) - 0.042;
      aPts.push(new THREE.Vector3(side * w, y, z - 0.032 * (1 - i / 12)));
    }
    const aPillar = new THREE.Mesh(
      buildTrimTube(aPts, 0.024, 24, 10),
      mats.bodyPaint,
    );
    aPillar.castShadow = true;
    group.add(aPillar);

    // Smooth continuous upper roof rail blending seamlessly into C-pillar (stops cleanly at z = -0.92!)
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const z = 0.06 - (0.98 * i) / 16;
      const w = evalRoofHalfWidth(z);
      const y = evalRoofCenterY(z) - 0.042;
      railPts.push(new THREE.Vector3(side * w, y, z));
    }
    const roofRail = new THREE.Mesh(
      buildTrimTube(railPts, 0.021, 24, 10),
      mats.bodyPaint,
    );
    roofRail.castShadow = true;
    group.add(roofRail);

    // Continuous Brushed-Chrome Greenhouse Surround Molding sweeping smoothly down the rear quarter corner!
    const chromeArchPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const z = 0.68 - (1.56 * i) / 20;
      const topF =
        z > 0.06
          ? smoothstep(0.68, 0.06, z)
          : 1.0 - 0.14 * smoothstep(-0.56, -0.88, z);
      const p = evalGreenhouseSidePoint(z, Math.max(0.05, topF));
      chromeArchPts.push(new THREE.Vector3(side * (p.x + 0.004), p.y - 0.004, z));
    }
    // Smooth organic rounded teardrop return curving down to beltline (zero kink!)
    for (let i = 1; i <= 8; i++) {
      const t = i / 8;
      const z = -0.88 - Math.sin(t * Math.PI * 0.5) * 0.13;
      const vReturn = 0.86 * Math.cos(t * Math.PI * 0.5);
      const p = evalGreenhouseSidePoint(z, Math.max(0.02, vReturn));
      chromeArchPts.push(new THREE.Vector3(side * (p.x + 0.004), p.y, z));
    }
    const chromeArch = new THREE.Mesh(
      buildTrimTube(chromeArchPts, 0.008, 48, 8),
      mats.chromeTrim,
    );
    group.add(chromeArch);

    // Chrome front windshield side trim
    const wsTrimPts = aPts.map(
      (pt) => new THREE.Vector3(pt.x - side * 0.014, pt.y + 0.005, pt.z + 0.012),
    );
    group.add(new THREE.Mesh(buildTrimTube(wsTrimPts, 0.007, 18, 6), mats.chromeTrim));

    // Structural B-pillar post between Front & Rear Doors
    const bPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const p = evalGreenhouseSidePoint(CAR_SPECS.doorSplitZ, i / 8);
      bPts.push(new THREE.Vector3(side * (p.x - 0.030), p.y, CAR_SPECS.doorSplitZ));
    }
    group.add(new THREE.Mesh(buildTrimTube(bPts, 0.022, 12, 6), mats.interiorDark));

    const bLower = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.72, 0.065),
      mats.interiorDark,
    );
    bLower.position.set(side * 0.875, 0.52, CAR_SPECS.doorSplitZ);
    group.add(bLower);

    // Wide Continuous Rounded Fastback C-Pillar Buttress (z ∈ [-1.80, -0.90])
    // Seamlessly bridges the rounded roof rail directly into the rear quarter haunch & rear deck!
    const cPillarGeo = buildLoftedPatch(
      24,
      18,
      (u, v) => {
        const z = -1.80 + (-0.90 - -1.80) * u;
        const tFast = u;
        const glassEdgeX = evalRoofHalfWidth(z) - 0.142 * (1 - tFast * 0.42);
        const outerBelt = evalBodySidePoint(z, 1.0);
        const outerGh = evalGreenhouseSidePoint(z, smoothstep(-1.55, -0.92, z) * 0.84);

        const outerX = outerBelt.x * (1 - tFast * 0.46) + outerGh.x * (tFast * 0.46);
        const outerY = outerBelt.y * (1 - tFast * 0.62) + outerGh.y * (tFast * 0.62);

        const innerY = evalRoofCenterY(z) - 0.018;

        const x = side * (glassEdgeX + (outerX - glassEdgeX) * v);
        // Lush rounded convex buttress curvature (smooth highlight roll across the fastback haunch!)
        const y =
          innerY +
          (outerY - innerY) * Math.pow(v, 0.90) +
          0.020 * Math.sin(v * Math.PI);
        return [x, y, z];
      },
      { flipWinding: side === -1, uvScale: [1.3, 0.8] },
    );
    const cPillarMesh = new THREE.Mesh(cPillarGeo, mats.bodyPaint);
    cPillarMesh.name = `Fastback_CPillar_${side === 1 ? 'L' : 'R'}`;
    cPillarMesh.castShadow = true;
    cPillarMesh.receiveShadow = true;
    group.add(cPillarMesh);

    // Smooth blended lower C-pillar sail panel meeting the rounded rear fender shoulder seamlessly
    const sailGeo = buildLoftedPatch(
      18,
      10,
      (u, v) => {
        const z = -1.80 + (-0.96 - -1.80) * u;
        const tFast = clamp01((z - -1.80) / (-0.90 - -1.80));
        const outerBelt = evalBodySidePoint(z, 1.0);
        const outerGh = evalGreenhouseSidePoint(z, smoothstep(-1.55, -0.92, z) * 0.84);
        const topX = outerBelt.x * (1 - tFast * 0.46) + outerGh.x * (tFast * 0.46);
        const topY = outerBelt.y * (1 - tFast * 0.62) + outerGh.y * (tFast * 0.62);

        const x = side * (outerBelt.x + (topX - outerBelt.x) * v);
        const y = outerBelt.y + (topY - outerBelt.y) * v + 0.008 * Math.sin(v * Math.PI);
        return [x, y, z];
      },
      { flipWinding: side === 1, uvScale: [1.1, 0.6] },
    );
    const sailMesh = new THREE.Mesh(sailGeo, mats.bodyPaint);
    sailMesh.castShadow = true;
    sailMesh.receiveShadow = true;
    group.add(sailMesh);

    // Continuous Structural Rocker Sill below the 4 doors
    const sillGeo = buildLoftedPatch(
      20,
      8,
      (u, v) => {
        const z = -0.98 + (0.78 - -0.98) * u;
        const p = evalBodySidePoint(z, v * 0.095);
        return [side * p.x, p.y, z];
      },
      { flipWinding: side === 1, uvScale: [2.0, 0.25] },
    );
    const sillMesh = new THREE.Mesh(sillGeo, mats.bodyPaint);
    sillMesh.castShadow = true;
    sillMesh.receiveShadow = true;
    group.add(sillMesh);

    // Recessed Door Jamb Floor Step & Sill Cap
    const jambStep = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.075, 1.78),
      mats.interiorDark,
    );
    jambStep.position.set(side * 0.835, 0.195, -0.10);
    group.add(jambStep);

    for (const jambZ of [CAR_SPECS.doorFrontZStart + 0.005, CAR_SPECS.doorRearZEnd - 0.005]) {
      const jambPost = new THREE.Mesh(
        new THREE.BoxGeometry(0.085, 0.72, 0.045),
        mats.interiorDark,
      );
      jambPost.position.set(side * 0.885, 0.52, jambZ);
      group.add(jambPost);
    }
  }

  // Windshield top chrome header bar
  const wsTopPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const sU = (i / 14) * 2 - 1;
    const w = evalRoofHalfWidth(0.07);
    wsTopPts.push(new THREE.Vector3(sU * w, evalRoofCenterY(0.07) - 0.032 * sU * sU, 0.07));
  }
  group.add(new THREE.Mesh(buildTrimTube(wsTopPts, 0.008, 22, 6), mats.chromeTrim));

  // 5. Minimal Dark Silhouette Interior Tub & Underbody Floorpan
  const floorpan = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.055, 4.32),
    mats.interiorDark,
  );
  floorpan.position.set(0, 0.185, 0.0);
  group.add(floorpan);

  const frontBulkhead = new THREE.Mesh(
    new THREE.BoxGeometry(1.64, 0.70, 0.08),
    mats.interiorDark,
  );
  frontBulkhead.position.set(0, 0.54, 0.72);
  group.add(frontBulkhead);

  const rearBulkhead = new THREE.Mesh(
    new THREE.BoxGeometry(1.64, 0.68, 0.08),
    mats.interiorDark,
  );
  rearBulkhead.position.set(0, 0.54, -1.16);
  group.add(rearBulkhead);

  const dash = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.24, 0.42),
    mats.satinBlackTrim,
  );
  dash.position.set(0, 0.76, 0.50);
  group.add(dash);

  const consoleMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.26, 1.38),
    mats.satinBlackTrim,
  );
  consoleMesh.position.set(0, 0.34, -0.05);
  group.add(consoleMesh);

  const wheelRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.165, 0.018, 10, 24),
    mats.satinBlackTrim,
  );
  wheelRim.position.set(0.38, 0.80, 0.28);
  wheelRim.rotation.x = -0.35;
  group.add(wheelRim);

  for (const side of [-1, 1] as const) {
    const cushion = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.12, 0.48),
      mats.interiorDark,
    );
    cushion.position.set(side * 0.38, 0.34, 0.02);
    group.add(cushion);

    const backrest = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.60, 0.12),
      mats.interiorDark,
    );
    backrest.position.set(side * 0.38, 0.65, -0.22);
    backrest.rotation.x = -0.22;
    group.add(backrest);

    const headrest = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.18, 0.10),
      mats.satinBlackTrim,
    );
    headrest.position.set(side * 0.38, 0.99, -0.30);
    group.add(headrest);
  }

  const rearSeat = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.42, 0.44),
    mats.interiorDark,
  );
  rearSeat.position.set(0, 0.46, -0.84);
  group.add(rearSeat);

  const parcelShelf = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.07, 0.58),
    mats.interiorDark,
  );
  parcelShelf.position.set(0, 0.83, -1.42);
  group.add(parcelShelf);

  // Tucked cleanly inside the crowned roof dome with >4cm clearance so nothing ever pokes through!
  const headliner = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.024, 0.58),
    mats.interiorDark,
  );
  headliner.position.set(0, 1.205, -0.28);
  group.add(headliner);

  return group;
}

/**
 * Builds the seamless Class-A Continuous Horseshoe Rear Clip:
 * - Zero 90-degree rear corner cuts or protruding rectangular rear brow bars!
 * - Watertight Trunk Decklid smoothly meeting rear quarter shoulders & rounded rear horseshoe lip
 * - Recessed full-width gloss-black taillight panel housing 8 vivid crimson red LED halo rings (2x2 left + 2x2 right)
 * - Rounded sculpted rear bumper + matte-black rear diffuser with 4 strakes & dual wide rectangular chrome exhaust tips
 * - Rear ruby-red side-marker reflectors
 */
function buildRearClipAndFascia(mats: CarMaterials): {
  rearGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  glowAnchors: [number, number, number][];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Rear_Clip_And_Fascia';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';
  const glowAnchors: [number, number, number][] = [];
  const haloPositions: [number, number, number][] = [];

  const zGlassBase = -1.75;

  // 1. Watertight Crowned Trunk Decklid seamlessly stitched to Rear Quarter Shoulders & Rear Horseshoe Lip!
  const deckGeo = buildLoftedPatch(
    40,
    18,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);

      // Rear trailing boundary (v = 0): exact rounded rear horseshoe top edge!
      const tailPt = evalRearHorseshoePoint(sU, 1.0, Z_REAR_WRAP);
      const tailCenterY = evalTrunkCenterY(CAR_SPECS.zRear) + 0.012;
      const yRear =
        tailPt.y + (tailCenterY - tailPt.y) * (1 - Math.pow(absU, 2.0));

      // Forward boundary (v = 1): meets rear glass base at z = -1.75
      const fwdEdge = evalBodySidePoint(zGlassBase, 1.0);
      const xFwd = sU * fwdEdge.x;

      const z = tailPt.z + (zGlassBase - tailPt.z) * v;
      const sideAtZ = evalBodySidePoint(z, 1.0);
      const xLinear = tailPt.x + (xFwd - tailPt.x) * v;
      const edgeLock = Math.pow(absU, 3.0) * Math.pow(v, 1.5);
      const x = xLinear * (1 - edgeLock) + (sU < 0 ? -1 : 1) * sideAtZ.x * edgeLock;

      const centerAtZ = evalTrunkCenterY(z);
      const yCrown = sideAtZ.y + (centerAtZ - sideAtZ.y) * (1 - Math.pow(absU, 2.0));
      const y = yRear * Math.pow(1 - v, 3.0) + yCrown * (1 - Math.pow(1 - v, 3.0));

      // Crisp subtle ducktail lip rise at very trailing center edge
      const lipKick = 0.010 * Math.pow(1 - smoothstep(0.0, 0.25, v), 1.5) * (1 - smoothstep(0.65, 1.0, absU));

      return [x, y + lipKick, z];
    },
    { flipWinding: true, uvScale: [2.4, 1.1] },
  );
  const deckMesh = new THREE.Mesh(deckGeo, mats.bodyPaint);
  deckMesh.name = 'Trunk_Decklid';
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  // 2. Continuous Rounded Upper Rear Tail Lip Brow (wraps seamlessly from right quarter -> tail -> left quarter!)
  const rearUpperBrowGeo = buildLoftedPatch(
    52,
    8,
    (u, v) => {
      const t = u * 2 - 1;
      const vv = 0.855 + v * (1.0 - 0.855);
      const pt = evalRearHorseshoePoint(t, vv, Z_REAR_WRAP);
      const lipTuck = 0.014 * Math.pow(1 - smoothstep(0.0, 0.35, v), 1.6) * (1 - smoothstep(0.52, 0.64, Math.abs(t)));
      return [pt.x, pt.y, pt.z + lipTuck];
    },
    { flipWinding: true, uvScale: [3.0, 0.3] },
  );
  const rearUpperBrow = new THREE.Mesh(rearUpperBrowGeo, mats.bodyPaint);
  rearUpperBrow.name = 'Rear_Upper_Brow_Wrap';
  rearUpperBrow.castShadow = true;
  rearUpperBrow.receiveShadow = true;
  group.add(rearUpperBrow);

  // 3. Continuous Rounded Sculpted Rear Bumper (below taillight panel, v ∈ [0.27, 0.57])
  const rearBumperGeo = buildLoftedPatch(
    58,
    14,
    (u, v) => {
      const t = u * 2 - 1;
      const absT = Math.abs(t);
      const vv = 0.275 + v * (0.575 - 0.275);
      const pt = evalRearHorseshoePoint(t, vv, Z_REAR_WRAP);

      // Subtle smooth rounded license plate recess in center of rear bumper
      const plateRecess =
        0.026 *
        (1 - smoothstep(0.14, 0.24, absT)) *
        smoothstep(0.12, 0.34, v) *
        (1 - smoothstep(0.72, 0.94, v));

      // Gentle lip roll into lower taillight recess
      const topLipTuck = 0.012 * Math.pow(smoothstep(0.76, 1.0, v), 1.6) * (1 - smoothstep(0.52, 0.64, absT));

      return [pt.x, pt.y, pt.z + plateRecess + topLipTuck];
    },
    { flipWinding: true, uvScale: [3.0, 0.6] },
  );
  const rearBumper = new THREE.Mesh(rearBumperGeo, mats.bodyPaint);
  rearBumper.name = 'Rear_Bumper_Wrap';
  rearBumper.castShadow = true;
  rearBumper.receiveShadow = true;
  group.add(rearBumper);

  // 4. Continuous Rounded Outer Rear Corner Cheeks (wrapping seamlessly around taillight ends to rear quarters!)
  for (const side of [-1, 1] as const) {
    const cornerGeo = buildLoftedPatch(
      24,
      12,
      (u, v) => {
        const absT = 0.565 + (1.0 - 0.565) * u;
        const t = side * absT;
        const vv = 0.568 + v * (0.860 - 0.568);
        const pt = evalRearHorseshoePoint(t, vv, Z_REAR_WRAP);
        const edgeRoll = 0.020 * Math.pow(1 - smoothstep(0.0, 0.22, u), 1.8);
        return [pt.x, pt.y, pt.z + edgeRoll];
      },
      { flipWinding: side === 1, uvScale: [0.9, 0.55] },
    );
    const cheek = new THREE.Mesh(cornerGeo, mats.bodyPaint);
    cheek.name = `Rear_Corner_Cheek_${side === 1 ? 'L' : 'R'}`;
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    group.add(cheek);
  }

  // 5. Recessed Gloss-Black Taillight Panel (inside Taillights_Assembly!) + Curved Perimeter Recess Walls (on body)
  const tailRecess = 0.056;
  const tailPanelGeo = buildLoftedPatch(
    32,
    4,
    (u, v) => {
      const t = (u * 2 - 1) * 0.575;
      const vv = 0.572 + v * (0.858 - 0.572);
      const pt = evalRearHorseshoePoint(t, vv, Z_REAR_WRAP);
      return [pt.x, pt.y, pt.z + tailRecess];
    },
    { flipWinding: true },
  );
  const tailPanel = new THREE.Mesh(tailPanelGeo, mats.glossBlackPanel);
  tailPanel.name = 'Rear_Taillight_Panel';
  taillightsGroup.add(tailPanel);

  // Top & bottom inner recess bevel walls framing the rear taillight panel
  for (const [vv, flip] of [[0.858, true], [0.572, false]] as const) {
    const wallGeo = buildLoftedPatch(
      28,
      2,
      (u, v) => {
        const t = (u * 2 - 1) * 0.575;
        const pt = evalRearHorseshoePoint(t, vv, Z_REAR_WRAP);
        return [pt.x, pt.y, pt.z + 0.012 + v * (tailRecess - 0.010)];
      },
      { flipWinding: flip },
    );
    group.add(new THREE.Mesh(wallGeo, mats.bodyPaint));
  }

  // Sleek brushed-chrome top hairline trim framing the recessed black rear tail panel
  const tailSurroundPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = ((i / 20) * 2 - 1) * 0.56;
    const pt = evalRearHorseshoePoint(t, 0.852, Z_REAR_WRAP);
    tailSurroundPts.push(new THREE.Vector3(pt.x, pt.y, pt.z + 0.022));
  }
  group.add(new THREE.Mesh(buildTrimTube(tailSurroundPts, 0.0055, 28, 6), mats.chromeTrim));

  // 6. SEPARATE PART: 8-Element Stacked Quad Crimson Red LED Taillight Halo Rings (2x2 Left + 2x2 Right!)
  const tailLedRingGeo = buildRoundedRectRingGeometry(0.172, 0.064, 0.016, 0.0088, 1.35);
  const colTValues = [0.305, 0.455];
  const rowVValues = [0.768, 0.655];

  for (const side of [-1, 1] as const) {
    for (let c = 0; c < colTValues.length; c++) {
      for (let r = 0; r < rowVValues.length; r++) {
        const aT = colTValues[c];
        const vv = rowVValues[r];
        const p = evalRearHorseshoePoint(side * aT, vv, Z_REAR_WRAP);
        const pNext = evalRearHorseshoePoint(side * (aT + 0.02), vv, Z_REAR_WRAP);
        const tangentYaw = Math.atan2(pNext.z - p.z, Math.abs(pNext.x - p.x));

        const ringMesh = new THREE.Mesh(tailLedRingGeo, mats.taillightLed);
        ringMesh.name = `Taillight_LED_${side === 1 ? 'L' : 'R'}_${c}_${r}`;
        ringMesh.position.set(p.x, p.y, p.z + 0.044);
        ringMesh.rotation.y = side * -tangentYaw * 0.5;
        taillightsGroup.add(ringMesh);
      }
    }
    const pGlow = evalRearHorseshoePoint(side * 0.38, 0.71, Z_REAR_WRAP);
    glowAnchors.push([pGlow.x, pGlow.y, pGlow.z - 0.14]);
    haloPositions.push([pGlow.x, pGlow.y, pGlow.z + 0.015]);
  }

  // 7. Continuous Rounded Matte-Black Lower Rear Diffuser (wrapping cleanly below the rear bumper!)
  const diffuserGeo = buildLoftedPatch(
    48,
    8,
    (u, v) => {
      const t = u * 2 - 1;
      const vv = 0.02 + v * (0.285 - 0.02);
      const pt = evalRearHorseshoePoint(t, vv, Z_REAR_WRAP);
      return [pt.x * 0.985, pt.y, pt.z + 0.018 * (1 - Math.abs(t) * 0.6)];
    },
    { flipWinding: true },
  );
  const diffuserMesh = new THREE.Mesh(diffuserGeo, mats.satinBlackTrim);
  diffuserMesh.name = 'Rear_Diffuser';
  group.add(diffuserMesh);

  // 4 Sculpted Vertical Diffuser Aero Strakes
  for (const fx of [-0.25, -0.085, 0.085, 0.25]) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.145, 0.085),
      mats.satinBlackTrim,
    );
    fin.position.set(fx, 0.275, CAR_SPECS.zRear + 0.085);
    group.add(fin);
  }

  // 8. Dual Wide Rounded-Rectangular Polished-Chrome Exhaust Tips
  const exhaustRingGeo = buildRoundedRectRingGeometry(0.222, 0.082, 0.024, 0.013, 3.4);
  const exhaustBoreShape = createRoundedRectShape(0.198, 0.062, 0.018);
  const exhaustBoreGeo = new THREE.ShapeGeometry(exhaustBoreShape, 12);

  for (const side of [-1, 1] as const) {
    const exGroup = new THREE.Group();
    exGroup.name = `Exhaust_Tip_${side === 1 ? 'L' : 'R'}`;
    const p = evalRearHorseshoePoint(side * 0.365, 0.16, Z_REAR_WRAP);
    exGroup.position.set(p.x, 0.285, p.z + 0.014);
    exGroup.rotation.y = side * 0.10;

    const tip = new THREE.Mesh(exhaustRingGeo, mats.exhaustChrome);
    exGroup.add(tip);

    const bore = new THREE.Mesh(exhaustBoreGeo, mats.exhaustInner);
    bore.position.z = 0.018;
    bore.rotation.y = Math.PI;
    exGroup.add(bore);

    group.add(exGroup);
  }

  // 9. Rear Ruby-Red Side-Marker Reflectors (attached to Taillights_Assembly so all rear lights light up together!)
  for (const side of [-1, 1] as const) {
    const p = evalRearHorseshoePoint(side * 0.89, 0.36, Z_REAR_WRAP);
    const markerGroup = new THREE.Group();
    markerGroup.name = `Rear_Red_Marker_${side === 1 ? 'L' : 'R'}`;
    markerGroup.position.set(p.x + side * 0.004, p.y, p.z);
    markerGroup.rotation.y = side * 0.11;

    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.032, 0.110),
      mats.satinBlackTrim,
    );
    markerGroup.add(bezel);

    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.022, 0.096),
      mats.redMarker,
    );
    lens.position.x = side * 0.002;
    markerGroup.add(lens);

    taillightsGroup.add(markerGroup);
  }

  return { rearGroup: group, taillightsGroup, glowAnchors, haloPositions };
}

/**
 * Clean matte-black under-hood engine bay tub & core support so opening the separate
 * Hood_Engine_Roof reveals a finished dark recessed bay rather than a hollow void.
 */
function buildUnderHoodBaySeal(mats: CarMaterials): THREE.Group {
  const bay = new THREE.Group();
  bay.name = 'Under_Hood_Bay_Seal';

  // Lower dark engine bay floor pan (well below sloping hood crown)
  const pan = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 1.36), mats.interiorDark);
  pan.position.set(0, 0.54, 1.44);
  bay.add(pan);

  // Subtle dark engine cover silhouette sitting cleanly recessed inside the bay
  const engineCover = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.12, 0.74), mats.satinBlackTrim);
  engineCover.position.set(0, 0.65, 1.46);
  bay.add(engineCover);

  // Recessed front radiator core support safely below the downward-sloping front nose brow
  const coreSupport = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.14, 0.12), mats.satinBlackTrim);
  coreSupport.position.set(0, 0.60, 2.08);
  bay.add(coreSupport);

  // Inner fender aprons tucked cleanly inside the hood seam
  for (const side of [-1, 1] as const) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 1.30), mats.satinBlackTrim);
    rail.position.set(side * 0.70, 0.66, 1.42);
    bay.add(rail);
  }

  return bay;
}

/**
 * Builds the complete 8-Part Challenger Widebody Assembly:
 *   1. Car_Body_Main (body shell, fenders, grille, greenhouse, interior silhouette, diffuser, exhausts, 4 wheels)
 *   2. Hood_Engine_Roof (hinged hood + twin-snorkel scoop)
 *   3. Headlights_Assembly (quad LED DRL headlights + amber markers)
 *   4. Taillights_Assembly (rear panel + 8 crimson LED taillight rings + red markers)
 *   5-8. Door_Front_Left, Door_Front_Right, Door_Rear_Left, Door_Rear_Right
 */
export function buildChallengerVehicle(mats: CarMaterials): BuiltVehicleAssembly {
  const root = new THREE.Group();
  root.name = 'Apex_Challenger_Widebody_8Parts';

  const bodyMain = new THREE.Group();
  bodyMain.name = 'Car_Body_Main';

  // Front Widebody Fenders
  for (const side of [-1, 1] as const) {
    bodyMain.add(
      buildWidebodyFender(
        CAR_SPECS.doorFrontZStart + CAR_SPECS.doorGap * 0.5,
        Z_FRONT_WRAP,
        CAR_SPECS.frontAxleZ,
        CAR_SPECS.frontWheelRadius,
        CAR_SPECS.frontArchRadius,
        side,
        mats,
        `Front_Fender_${side === 1 ? 'Left' : 'Right'}`,
      ),
    );
  }

  // Rear Widebody Quarter Fenders
  for (const side of [-1, 1] as const) {
    bodyMain.add(
      buildWidebodyFender(
        Z_REAR_WRAP,
        CAR_SPECS.doorRearZEnd - CAR_SPECS.doorGap * 0.5,
        CAR_SPECS.rearAxleZ,
        CAR_SPECS.rearWheelRadius,
        CAR_SPECS.rearArchRadius,
        side,
        mats,
        `Rear_Quarter_Fender_${side === 1 ? 'Left' : 'Right'}`,
      ),
    );
  }

  // Sealed matte-black engine bay recess under the separate hood
  bodyMain.add(buildUnderHoodBaySeal(mats));

  // Front Fascia (on bodyMain) + Separate Headlights_Assembly
  const front = buildFrontFascia(mats);
  bodyMain.add(front.fasciaGroup);

  // Fastback Roof, C-Pillars, Glass & Dark Interior Cabin Tub
  bodyMain.add(buildGreenhouseAndInterior(mats));

  // Rear Clip (on bodyMain) + Separate Taillights_Assembly
  const rear = buildRearClipAndFascia(mats);
  bodyMain.add(rear.rearGroup);

  // All 4 Deep-Dish Concave 5-Spoke Wheels, Tires & Cross-Drilled Brakes
  bodyMain.add(buildAllWheels(mats));

  // Separate Hinged Engine Roof / Hood
  const hoodAssembly = buildHoodAndScoop(mats);

  // 4 Separate Hinged Doors
  const { doorsMap, doorsList } = buildAllFourDoors(mats);

  root.add(bodyMain);
  root.add(hoodAssembly);
  root.add(front.headlightsGroup);
  root.add(rear.taillightsGroup);
  for (const door of doorsList) {
    root.add(door);
  }

  return {
    id: 'challenger',
    meta: VEHICLE_CATALOG.challenger,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly: front.headlightsGroup,
    taillightsAssembly: rear.taillightsGroup,
    doorsMap,
    doorsList,
    doorSpecs: DOOR_SPECS,
    hoodHinge: HOOD_HINGE,
    hoodMaxOpenRad: -0.68,
    headlightBeamAnchors: front.beamAnchors,
    headlightHaloPositions: front.haloPositions,
    taillightGlowAnchors: rear.glowAnchors,
    taillightHaloPositions: rear.haloPositions,
    taillightHaloSize: [0.68, 0.34],
  };
}
