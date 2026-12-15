import * as THREE from 'three';
import {
  addPart,
  BuiltDetroitAsset,
  createBeveledGlassPanelGeometry,
  ExplodablePartSpec,
  HingedPartSpec,
} from '../assetBuildHelpers';
import { finalizeBuiltDetroitAsset } from '../detroitAnimations';
import { DetroitAssetId, DetroitStudioOptions } from '../detroitTypes';
import {
  createBeveledDecalCardGeometry,
  createChamferedBoxGeometry,
  createContouredTapeBandGeometry,
  createContrabandBrickGeometry,
  createHollowBeveledFrameGeometry,
  createLathedBeveledCylinder,
  createPinchedMylarPouchGeometry,
  createSealedBaggieGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';

function buildSingleContrabandBrick(
  mats: DetroitMaterials,
  name = 'Contraband_Brick',
  seed = 313,
  includeStamp = true,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const W = 0.22;
  const H = 0.068;
  const D = 0.13;

  // Contoured pillowed core wrapped in crinkled plastic wrap + contoured tan packing tape bands
  const coreGeo = createContrabandBrickGeometry(W, H, D, seed);
  addPart(g, coreGeo, seed % 2 === 0 ? mats.tapeTan : mats.plasticWrapWhite, `${name}_WrappedCore`, [0, H * 0.5, 0]);

  // Tensioned tan packing tape cross bands conforming tightly to the curved pillowed brick shoulders
  const bandXLeft = createContouredTapeBandGeometry(W, H, D, 0.042, 0.0013, 'x', seed, -0.052);
  addPart(g, bandXLeft, mats.tapeTan, `${name}_TapeBand_A`, [-0.052, H * 0.5, 0]);
  const bandXRight = createContouredTapeBandGeometry(W, H, D, 0.042, 0.0013, 'x', seed, 0.054);
  addPart(g, bandXRight, mats.tapeTan, `${name}_TapeBand_B`, [0.054, H * 0.5, 0]);

  const bandZ = createContouredTapeBandGeometry(W, H, D, 0.038, 0.0018, 'z', seed, 0);
  addPart(g, bandZ, mats.tapeTan, `${name}_TapeBand_Center`, [0, H * 0.5, 0]);

  if (includeStamp) {
    addPart(
      g,
      createBeveledDecalCardGeometry(0.068, 0.044, 0.002, 0.003),
      mats.stashStampMat,
      `${name}_StampDecal`,
      [0.004, H + 0.0085, 0],
      [-Math.PI * 0.5, 0, 0.12],
    );
  }

  return g;
}

function buildBrickStack(mats: DetroitMaterials, explodableParts: ExplodablePartSpec[]): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit7_37_Brick_Stack';

  const bottomRow = new THREE.Group();
  bottomRow.name = 'Brick_Bottom_Row';
  const offsets: Array<{ pos: [number, number, number]; rotY: number; seed: number }> = [
    { pos: [-0.068, 0, -0.072], rotY: 0.04, seed: 313 },
    { pos: [0.072, 0, -0.065], rotY: -0.06, seed: 314 },
    { pos: [-0.015, 0, 0.074], rotY: 0.11, seed: 315 },
  ];
  offsets.forEach((o, i) => {
    const b = buildSingleContrabandBrick(mats, `Bottom_Brick_${i + 1}`, o.seed, i === 2);
    b.position.set(...o.pos);
    b.rotation.y = o.rotY;
    bottomRow.add(b);
  });
  root.add(bottomRow);

  const topRow = new THREE.Group();
  topRow.name = 'Brick_Top_Row';
  const b4 = buildSingleContrabandBrick(mats, 'Top_Brick_1', 316, true);
  b4.position.set(-0.04, 0.066, 0.005);
  b4.rotation.set(0.02, -0.22, 0.03);
  topRow.add(b4);

  const b5 = buildSingleContrabandBrick(mats, 'Top_Brick_2', 317, true);
  b5.position.set(0.055, 0.128, -0.01);
  b5.rotation.set(-0.03, 0.35, -0.04);
  topRow.add(b5);
  root.add(topRow);

  // Strapping / tape harness binding stack
  const straps = new THREE.Group();
  straps.name = 'Bundle_Straps';
  addPart(straps, createHollowBeveledFrameGeometry(0.28, 0.145, 0.022, 0.005, 0.001, 0.008), mats.yellowPolyStrap, 'Stack_Bind_Strap_A', [0, 0.072, 0]);
  root.add(straps);

  explodableParts.push(
    { object: topRow, restPos: topRow.position.clone(), explodeOffset: new THREE.Vector3(0, 0.09, 0) },
    { object: straps, restPos: straps.position.clone(), explodeOffset: new THREE.Vector3(0, 0.04, 0.08) },
  );

  return root;
}

function buildSealedBaggiesSet(mats: DetroitMaterials, explodableParts: ExplodablePartSpec[]): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit7_38_Sealed_Baggies';

  const specs: Array<{
    name: string;
    variant: 'plump' | 'flat' | 'quarter' | 'vacuum';
    pos: [number, number, number];
    rotY: number;
    innerMat: THREE.Material;
    zipW: number;
    zipZ: number;
  }> = [
    { name: 'Baggie_Plump_Tie', variant: 'plump', pos: [-0.11, 0, -0.03], rotY: 0.25, innerMat: mats.whiteHdpe, zipW: 0.052, zipZ: 0.039 },
    { name: 'Baggie_Flat_Pack', variant: 'flat', pos: [-0.01, 0, 0.04], rotY: -0.18, innerMat: mats.whiteHdpe, zipW: 0.066, zipZ: 0.039 },
    { name: 'Baggie_Quarter_Pouch', variant: 'quarter', pos: [0.095, 0, -0.035], rotY: 0.42, innerMat: mats.cannabisBud, zipW: 0.086, zipZ: 0.049 },
    { name: 'Baggie_Vacuum_Seal', variant: 'vacuum', pos: [0.025, 0, -0.075], rotY: -0.45, innerMat: mats.cannabisBud, zipW: 0.104, zipZ: 0.068 },
  ];

  specs.forEach((s, idx) => {
    const grp = new THREE.Group();
    grp.name = s.name;
    grp.position.set(...s.pos);
    grp.rotation.y = s.rotY;

    // Inner filled product core
    const fillGeo = createSealedBaggieGeometry(s.variant, 701 + idx * 13);
    fillGeo.scale(0.88, 0.86, 0.84);
    addPart(grp, fillGeo, s.innerMat, `${s.name}_FillCore`, [0, 0.002, 0]);

    // Outer translucent plastic zip pouch shell
    const shellGeo = createSealedBaggieGeometry(s.variant, 701 + idx * 13);
    addPart(grp, shellGeo, mats.stretchWrapFilm, `${s.name}_FilmShell`, [0, 0, 0], [0, 0, 0], false, false);

    // Molded zip-lock track ridge along +Z seam
    const zipRidge = createChamferedBoxGeometry(s.zipW, 0.0032, 0.0045, 0.0008, 1);
    addPart(grp, zipRidge, mats.clinicalLightBlueTrim, `${s.name}_ZipTrack`, [0, 0.004, s.zipZ]);

    root.add(grp);
    explodableParts.push({
      object: grp,
      restPos: grp.position.clone(),
      explodeOffset: new THREE.Vector3((idx - 1.5) * 0.04, 0.02, 0),
    });
  });

  return root;
}

function buildDigitalScale(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
  hingedSet: Set<THREE.Object3D>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit7_39_Digital_Scale';

  const W = 0.095;
  const H = 0.022;
  const D = 0.135;

  // Beveled matte-black ABS pocket scale chassis + rubber feet + rear hinge knuckles
  const chassis = new THREE.Group();
  chassis.name = 'Scale_ABS_Chassis';
  addPart(chassis, createChamferedBoxGeometry(W, H, D, 0.006, 3), mats.polymerBlack, 'Chassis_Body', [0, H * 0.5 + 0.002, 0]);
  addPart(chassis, createHollowBeveledFrameGeometry(0.082, 0.08, 0.004, 0.0035, 0.001, 0.005), mats.darkAnodizedMetal, 'Platter_Pocket_Bezel', [0, H + 0.0025, -0.02], [Math.PI * 0.5, 0, 0]);
  for (const hx of [-0.03, 0.03]) {
    const hingeKnuckle = createLathedBeveledCylinder(0.0038, 0.018, 0.0008, 12);
    hingeKnuckle.rotateZ(Math.PI * 0.5);
    addPart(chassis, hingeKnuckle, mats.chromeHardware, `Scale_Hinge_Barrel_${hx}`, [hx + 0.009, H + 0.003, -D * 0.5 + 0.005]);
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(chassis, createLathedBeveledCylinder(0.007, 0.003, 0.001, 14), mats.rubberGasket, `Scale_Foot_${sx}_${sz}`, [sx * (W * 0.5 - 0.012), 0, sz * (D * 0.5 - 0.012)]);
    }
  }
  root.add(chassis);

  // Scuffed brushed stainless weighing platter
  const platter = addPart(
    root,
    createChamferedBoxGeometry(0.074, 0.005, 0.072, 0.0025, 3),
    mats.scuffedStainless,
    'Stainless_Weigh_Platter',
    [0, H + 0.0045, -0.02],
  );

  // Backlit blue LCD display (28.4g)
  const lcd = addPart(
    root,
    createBeveledDecalCardGeometry(0.056, 0.02, 0.003, 0.003),
    mats.scaleLcdMat,
    'LCD_Screen_Glass',
    [0, H + 0.0028, 0.032],
    [-Math.PI * 0.5, 0, 0],
  );

  // Tactile MODE / TARE / ON buttons
  const btns = new THREE.Group();
  btns.name = 'Tactile_Buttons';
  const btnGeo = createChamferedBoxGeometry(0.018, 0.004, 0.01, 0.0015, 2);
  for (let i = 0; i < 3; i++) {
    addPart(btns, btnGeo, mats.industrialSteelGray, `Scale_Btn_${i}`, [-0.026 + i * 0.026, H + 0.0026, 0.053]);
  }
  root.add(btns);

  // Hinged smoked-clear protective flip cover + contoured front thumb latch lip
  const lidHinge = new THREE.Group();
  lidHinge.name = 'Lid_Cover_Hinge';
  lidHinge.position.set(0, H + 0.004, -D * 0.5 + 0.005);
  addPart(lidHinge, createChamferedBoxGeometry(W - 0.003, 0.006, D - 0.006, 0.003, 3), mats.temperedGlass, 'Scale_Cover_Shell', [0, 0.004, D * 0.5 - 0.005], [0, 0, 0], false, false);
  addPart(lidHinge, createChamferedBoxGeometry(0.028, 0.005, 0.007, 0.002, 2), mats.polymerBlack, 'Scale_Cover_ClaspTab', [0, 0.001, D - 0.006]);
  root.add(lidHinge);

  hingedSet.add(lidHinge);
  hingedParts.push({
    group: lidHinge,
    axis: 'x',
    closedRad: 0,
    openRad: -1.78,
    closedPos: lidHinge.position.clone(),
  });
  if (options.doorOpen) {
    lidHinge.rotation.x = -1.78;
  }

  explodableParts.push(
    { object: lidHinge, restPos: lidHinge.position.clone(), explodeOffset: new THREE.Vector3(0, 0.05, -0.02) },
    { object: platter, restPos: platter.position.clone(), explodeOffset: new THREE.Vector3(0, 0.028, 0) },
    { object: lcd, restPos: lcd.position.clone(), explodeOffset: new THREE.Vector3(0, 0.022, 0.02) },
  );

  return root;
}

function buildStashPackagingVariants(
  mats: DetroitMaterials,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit7_40_Stash_Packaging_Variants';

  // 1. Gusseted Heat-Sealed 313 Black/Gold Mylar Pouch (plump bottom gusset, pinched top tear collar)
  const pouchA = new THREE.Group();
  pouchA.name = 'Mylar_Pouch_BlackGold';
  pouchA.position.set(-0.12, 0, -0.02);
  addPart(pouchA, createPinchedMylarPouchGeometry(0.114, 0.148, 0.034, 407), mats.mylarBlackGoldMat, 'MylarA_Body', [0, 0.003, 0], [-0.18, 0.15, 0]);
  root.add(pouchA);

  // 2. Gusseted Heat-Sealed Belle Isle Emerald Mylar Pouch
  const pouchB = new THREE.Group();
  pouchB.name = 'Mylar_Pouch_Emerald313';
  pouchB.position.set(0.01, 0, -0.04);
  addPart(pouchB, createPinchedMylarPouchGeometry(0.114, 0.148, 0.034, 419), mats.mylarEmeraldMat, 'MylarB_Body', [0, 0.003, 0], [-0.14, -0.1, 0]);
  root.add(pouchB);

  // 3. Stamped Kraft Stash Envelopes (softly pillowed stuffed envelopes)
  const kraft = new THREE.Group();
  kraft.name = 'Kraft_Stamped_Envelopes';
  kraft.position.set(0.14, 0, 0.03);
  for (let i = 0; i < 2; i++) {
    addPart(kraft, createContrabandBrickGeometry(0.132, 0.015, 0.098, 740 + i), mats.cardboardCarton, `Kraft_Pack_${i}`, [i * 0.008, 0.008 + i * 0.015, 0], [0, i * 0.16, 0]);
  }
  addPart(kraft, createBeveledDecalCardGeometry(0.068, 0.044, 0.0014, 0.002), mats.stashStampMat, 'Kraft_Stamp', [0.008, 0.037, 0], [-Math.PI * 0.5, 0, 0.16]);
  root.add(kraft);

  // 4. Pillowed Banded Street Packs (wrapped organic parcels + contoured colored tape bands)
  const packs = new THREE.Group();
  packs.name = 'Banded_Stash_Packs';
  packs.position.set(-0.04, 0, 0.09);
  for (let i = 0; i < 3; i++) {
    const px = (i - 1) * 0.062;
    addPart(packs, createContrabandBrickGeometry(0.054, 0.024, 0.08, 760 + i), mats.plasticWrapWhite, `Street_Pack_${i}`, [px, 0.012, 0]);
    addPart(packs, createContouredTapeBandGeometry(0.054, 0.024, 0.08, 0.017, 0.0018, 'z', 760 + i, 0), i === 1 ? mats.clinicalLightBlueTrim : mats.yellowPolyStrap, `Pack_Band_${i}`, [px, 0.012, 0]);
  }
  root.add(packs);

  explodableParts.push(
    { object: pouchA, restPos: pouchA.position.clone(), explodeOffset: new THREE.Vector3(-0.06, 0.04, 0) },
    { object: pouchB, restPos: pouchB.position.clone(), explodeOffset: new THREE.Vector3(0, 0.06, -0.04) },
    { object: kraft, restPos: kraft.position.clone(), explodeOffset: new THREE.Vector3(0.06, 0.04, 0) },
    { object: packs, restPos: packs.position.clone(), explodeOffset: new THREE.Vector3(0, 0.02, 0.06) },
  );

  return root;
}

export function buildKit7Asset(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
): BuiltDetroitAsset {
  const hingedParts: HingedPartSpec[] = [];
  const explodableParts: ExplodablePartSpec[] = [];
  const hingedSet = new Set<THREE.Object3D>();

  let root: THREE.Group;
  switch (assetId) {
    case 'kit7_36_contraband_brick': {
      root = buildSingleContrabandBrick(mats, 'Kit7_36_Contraband_Brick', 313, true);
      for (const c of root.children) {
        explodableParts.push({
          object: c,
          restPos: c.position.clone(),
          explodeOffset: new THREE.Vector3(0, c.name.includes('Decal') ? 0.04 : c.name.includes('Tape') ? 0.025 : 0, 0),
        });
      }
      break;
    }
    case 'kit7_37_brick_stack':
      root = buildBrickStack(mats, explodableParts);
      break;
    case 'kit7_38_sealed_baggies':
      root = buildSealedBaggiesSet(mats, explodableParts);
      break;
    case 'kit7_39_digital_scale':
      root = buildDigitalScale(mats, options, hingedParts, explodableParts, hingedSet);
      break;
    case 'kit7_40_stash_packaging_variants':
    default:
      root = buildStashPackagingVariants(mats, explodableParts);
      break;
  }

  return finalizeBuiltDetroitAsset(assetId, root, hingedParts, explodableParts, hingedSet);
}
