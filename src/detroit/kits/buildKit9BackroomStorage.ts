import * as THREE from 'three';
import { addPart, ExplodablePartSpec, HingedPartSpec } from '../assetBuildHelpers';
import { DetroitStudioOptions } from '../detroitTypes';
import {
  createBeveledDecalCardGeometry,
  createBeverageBottleGeometry,
  createChamferedBoxGeometry,
  createHollowBeveledFrameGeometry,
  createHollowLathedCylinder,
  createLathedBeveledCylinder,
  createShoulderedBottleGeometry,
  createSwivelCasterForkGeometry,
  createTaperedLeverHandleGeometry,
  createTaperedToteCrateGeometry,
  createTubularHandleGeometry,
  finalizePbrGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';

function addLabeledShippingBox(
  parent: THREE.Group,
  mats: DetroitMaterials,
  name: string,
  w: number,
  h: number,
  d: number,
  pos: [number, number, number],
  withStraps = false,
): THREE.Group {
  const box = new THREE.Group();
  box.name = name;
  box.position.set(...pos);
  addPart(box, createChamferedBoxGeometry(w, h, d, 0.006, 2), mats.cardboardCarton, `${name}_Body`);
  addPart(box, createChamferedBoxGeometry(w * 0.96, 0.005, 0.050, 0.001, 1), mats.tapeTan, `${name}_TopTape`, [0, h * 0.5 + 0.001, 0]);
  addPart(
    box,
    createBeveledDecalCardGeometry(w * 0.72, h * 0.62, 0.002, 0.001),
    mats.officeShippingBoxMat,
    `${name}_FrontStencil`,
    [0, 0, d * 0.5 + 0.002],
  );
  addPart(
    box,
    createBeveledDecalCardGeometry(Math.min(d * 0.42, 0.13), Math.min(h * 0.34, 0.085), 0.002, 0.001),
    mats.receivingLabelMat,
    `${name}_SideLabel`,
    [w * 0.5 + 0.002, h * 0.14, d * 0.14],
    [0, Math.PI * 0.5, 0],
  );
  if (withStraps) {
    for (const sx of [-w * 0.28, w * 0.28]) {
      addPart(box, createChamferedBoxGeometry(0.012, h + 0.008, d + 0.008, 0.001, 1), mats.yellowPolyStrap, `${name}_Strap_${sx}`, [sx, 0, 0]);
    }
  }
  parent.add(box);
  return box;
}

function addLabeledPaperCase(
  parent: THREE.Group,
  mats: DetroitMaterials,
  name: string,
  w: number,
  h: number,
  d: number,
  pos: [number, number, number],
): THREE.Group {
  const cs = new THREE.Group();
  cs.name = name;
  cs.position.set(...pos);
  addPart(cs, createChamferedBoxGeometry(w, h, d, 0.004, 1), mats.officePaperWhite, `${name}_Body`);
  addPart(
    cs,
    createBeveledDecalCardGeometry(w * 0.78, h * 0.66, 0.002, 0.001),
    mats.officePaperReamMat,
    `${name}_FrontLabel`,
    [0, 0, d * 0.5 + 0.002],
  );
  addPart(
    cs,
    createBeveledDecalCardGeometry(w * 0.72, d * 0.56, 0.002, 0.001),
    mats.officePaperReamMat,
    `${name}_TopLabel`,
    [0, h * 0.5 + 0.002, 0],
    [-Math.PI * 0.5, 0, 0],
  );
  for (const sx of [-w * 0.28, w * 0.28]) {
    addPart(cs, createChamferedBoxGeometry(0.010, h + 0.006, d + 0.006, 0.001, 1), mats.yellowPolyStrap, `${name}_Strap_${sx}`, [sx, 0, 0]);
  }
  parent.add(cs);
  return cs;
}

/**
 * #101 5-Tier Chrome Metro Wire Storage Rack (1.22 x 1.84 x 0.48m)
 */
export function buildHeavyWireShelvingRack(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_101_Chrome_WireRack';

  // 1. Four Tubular Steel Corner Posts with Leveling Feet (w=1.20, d=0.46, h=1.84)
  const posts = new THREE.Group();
  posts.name = 'WireRack_Corner_Posts';
  for (const px of [-0.58, 0.58]) {
    for (const pz of [-0.21, 0.21]) {
      addPart(posts, createLathedBeveledCylinder(0.020, 0.012, 0.002, 14), mats.polymerBlack, `Rack_Foot_${px}_${pz}`, [px, 0, pz]);
      addPart(posts, createLathedBeveledCylinder(0.014, 1.83, 0.002, 16), mats.chromeHardware, `Rack_Post_${px}_${pz}`, [px, 0.01, pz]);
    }
  }
  root.add(posts);

  // 2. Five Wire-Grid Chrome Shelves (y = 0.14, 0.54, 0.94, 1.34, 1.74)
  const shelves = new THREE.Group();
  shelves.name = 'Chrome_Wire_Shelves_1..5';
  const shelfHeights = [0.14, 0.54, 0.94, 1.34, 1.74];
  for (let s = 0; s < shelfHeights.length; s++) {
    const sy = shelfHeights[s];
    // Front & back perimeter wire trusses + side rails + cross grid wires
    for (const sz of [-0.21, 0.21]) {
      addPart(shelves, createChamferedBoxGeometry(1.18, 0.026, 0.012, 0.003, 1), mats.chromeHardware, `Shelf_${s}_RailZ_${sz}`, [0, sy, sz]);
    }
    for (const sx of [-0.58, 0.58]) {
      addPart(shelves, createChamferedBoxGeometry(0.012, 0.026, 0.44, 0.003, 1), mats.chromeHardware, `Shelf_${s}_RailX_${sx}`, [sx, sy, 0]);
    }
    for (const px of [-0.58, 0.58]) {
      for (const pz of [-0.21, 0.21]) {
        addPart(shelves, createLathedBeveledCylinder(0.019, 0.036, 0.002, 14), mats.polymerBlack, `Shelf_${s}_LockSleeve_${px}_${pz}`, [px, sy - 0.018, pz]);
      }
    }
    for (let w = 0; w < 9; w++) {
      const wx = -0.50 + w * 0.125;
      addPart(shelves, createChamferedBoxGeometry(0.005, 0.006, 0.42, 0.001, 1), mats.chromeHardware, `Shelf_${s}_Wire_${w}`, [wx, sy + 0.008, 0]);
    }
    addPart(shelves, createChamferedBoxGeometry(1.14, 0.004, 0.40, 0.001, 1), mats.temperedGlass, `Shelf_${s}_Liner`, [0, sy + 0.012, 0], [0, 0, 0], false, false);
  }
  root.add(shelves);

  // 3 & 4. Labeled Shipping Cartons, Copy Paper Cases, Cleaning Jugs & Lidded 5-Gal Pails
  if (options.showReferenceContext) {
    const cartons = new THREE.Group();
    cartons.name = 'Backroom_Cartons_Cases';
    // Tier 1 (y=0.154): Two large Detroit Supply shipping cartons with upright labels
    for (const bx of [-0.30, 0.28]) {
      addLabeledShippingBox(cartons, mats, `Stock_Carton_${bx}`, 0.46, 0.30, 0.36, [bx, 0.305, 0], bx > 0);
    }
    // Tier 3 (y=0.954): Sealed copy paper cases with crisp front/top ream labels & poly straps
    for (let c = 0; c < 3; c++) {
      addLabeledPaperCase(cartons, mats, `Paper_Case_${c}`, 0.24, 0.22, 0.32, [-0.36 + c * 0.27, 1.066, 0]);
    }
    // Tier 4 (y=1.354): Flat-packed spare cartons on left + sealed supply carton on right
    for (let f = 0; f < 3; f++) {
      addPart(cartons, createChamferedBoxGeometry(0.42, 0.022, 0.34, 0.003, 1), mats.cardboardCarton, `Flat_CartonStack_${f}`, [-0.24, 1.367 + f * 0.0215, 0], [0, f * 0.04, 0]);
    }
    addPart(cartons, createHollowLathedCylinder(0.085, 0.055, 0.042, 0.002, 20), mats.toolSafetyYellow, 'PolyStrap_Spool', [-0.24, 1.420, 0.02]);
    addLabeledShippingBox(cartons, mats, 'Top_Supply_Carton', 0.38, 0.26, 0.32, [0.30, 1.486, 0], true);
    root.add(cartons);

    const jugs = new THREE.Group();
    jugs.name = 'Cleaning_Jugs_Totes';
    // Tier 2 (y=0.554): Blue distribution tote packed with inventory boxes + 3 handled cleaner jugs
    addPart(jugs, createTaperedToteCrateGeometry(0.48, 0.36, 0.24, 0.014), mats.toteBluePolymer, 'Backroom_Stock_Tote', [-0.28, 0.556, 0]);
    addPart(jugs, createChamferedBoxGeometry(0.41, 0.012, 0.30, 0.002, 1), mats.toteBluePolymer, 'Stock_Tote_Floor', [-0.28, 0.562, 0]);
    addLabeledShippingBox(jugs, mats, 'Tote_InnerStock_Box', 0.22, 0.16, 0.24, [-0.34, 0.65, 0], false);
    addPart(jugs, createChamferedBoxGeometry(0.11, 0.14, 0.22, 0.004, 1), mats.officePaperWhite, 'Tote_SupplyPack', [-0.15, 0.64, 0.01]);
    const jugWrapGeo = finalizePbrGeometry(new THREE.CylinderGeometry(0.0648, 0.0648, 0.095, 20, 1, true, -0.62, 1.24));
    for (let j = 0; j < 3; j++) {
      const jx = 0.14 + j * 0.16;
      const jugMat = j === 1 ? mats.toolSafetyYellow : mats.whiteHdpe;
      addPart(jugs, createShoulderedBottleGeometry(0.064, 0.245, 0.012, 20), jugMat, `Cleaner_Jug_${j}`, [jx, 0.556, 0]);
      addPart(jugs, createLathedBeveledCylinder(0.038, 0.022, 0.003, 14), mats.pushButtonRed, `Jug_Cap_${j}`, [jx, 0.797, 0]);
      const jHandle = createTubularHandleGeometry(0.088, 0.026, 0.008);
      jHandle.rotateZ(Math.PI * 0.5);
      jHandle.rotateY(Math.PI * 0.5);
      addPart(jugs, jHandle, jugMat, `Jug_Handle_${j}`, [jx + 0.056, 0.68, 0]);
      addPart(jugs, jugWrapGeo, mats.officeCleanerLabelMat, `Jug_Label_${j}`, [jx, 0.65, 0]);
    }
    // Tier 5 top: two tall lidded 5-gallon industrial pails w/ chrome wire bail handles
    for (const [idx, bx] of [
      [0, -0.34],
      [1, 0.34],
    ] as const) {
      const pailMat = idx === 0 ? mats.whiteHdpe : mats.toteBluePolymer;
      const lidMat = idx === 0 ? mats.clinicalLightBlueTrim : mats.toolSafetyYellow;
      addPart(jugs, createLathedBeveledCylinder(0.132, 0.26, 0.008, 22), pailMat, `Top_Pail_${bx}`, [bx, 1.755, 0]);
      addPart(jugs, createLathedBeveledCylinder(0.140, 0.022, 0.003, 22), lidMat, `Top_PailLid_${bx}`, [bx, 2.008, 0]);
      addPart(jugs, createTubularHandleGeometry(0.278, 0.088, 0.003), mats.chromeHardware, `Top_PailBail_${bx}`, [bx, 1.985, 0], [1.22, 0, 0]);
    }
    root.add(jugs);

    explodableParts.push(
      { object: cartons, restPos: cartons.position.clone(), explodeOffset: new THREE.Vector3(0, 0.12, 0.18) },
      { object: jugs, restPos: jugs.position.clone(), explodeOffset: new THREE.Vector3(0, 0, 0.22) },
    );
  }

  return root;
}

/**
 * #102 Aluminum Hand-Truck Dolly & Stacked Boxes (0.54 x 1.32 x 0.56m)
 */
export function buildRollingWarehouseHandtruck(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_102_Warehouse_HandTruck';

  // 1. Pneumatic Wheels Seated Flush on y = 0 (radius = 0.125) w/ Chrome Axle Caps
  const wheels = new THREE.Group();
  wheels.name = 'Pneumatic_Wheel_Pair';
  const rW = 0.125;
  const axlePivot = new THREE.Group();
  axlePivot.name = 'HandTruck_Axle_SpinPivot';
  axlePivot.position.set(0, rW, -0.14);
  for (const wx of [-0.23, 0.23]) {
    const tire = createLathedBeveledCylinder(rW, 0.062, 0.008, 22);
    tire.translate(0, -0.031, 0);
    tire.rotateZ(Math.PI * 0.5);
    addPart(axlePivot, tire, mats.polymerBlack, `Dolly_Tire_${wx}`, [wx, 0, 0]);
    const hub = createLathedBeveledCylinder(0.056, 0.066, 0.003, 16);
    hub.translate(0, -0.033, 0);
    hub.rotateZ(Math.PI * 0.5);
    addPart(axlePivot, hub, mats.toolCrimsonRed, `Dolly_Hub_${wx}`, [wx, 0, 0]);
    const nut = createLathedBeveledCylinder(0.016, 0.074, 0.002, 10);
    nut.translate(0, -0.037, 0);
    nut.rotateZ(Math.PI * 0.5);
    addPart(axlePivot, nut, mats.chromeHardware, `Dolly_AxleNut_${wx}`, [wx, 0, 0]);
  }
  addPart(axlePivot, createChamferedBoxGeometry(0.50, 0.020, 0.020, 0.003, 1), mats.chromeHardware, 'Dolly_Axle', [0, 0, 0]);
  wheels.add(axlePivot);
  root.add(wheels);

  // 2. Steel Toe Plate Resting at Ground Level + Side Gusset Braces
  const toe = new THREE.Group();
  toe.name = 'Steel_Toe_Plate';
  addPart(toe, createChamferedBoxGeometry(0.46, 0.012, 0.26, 0.003, 1), mats.brushedAluminum, 'Toe_Lip', [0, 0.008, 0.08]);
  for (const gx of [-0.18, 0.18]) {
    addPart(toe, createChamferedBoxGeometry(0.014, 0.11, 0.08, 0.002, 1), mats.brushedAluminum, `Toe_Gusset_${gx}`, [gx, 0.065, -0.02]);
  }
  root.add(toe);

  // 3. Tilted Welded Aluminum Frame + Stair-Climber Rear Skids + P-Handle
  const frame = new THREE.Group();
  frame.name = 'HandTruck_Alum_Frame';
  frame.position.set(0, 0.08, -0.06);
  frame.rotation.x = -0.12;
  for (const fx of [-0.18, 0.18]) {
    addPart(frame, createChamferedBoxGeometry(0.032, 1.12, 0.034, 0.004, 1), mats.brushedAluminum, `Frame_Stile_${fx}`, [fx, 0.56, 0]);
    // Rear stair-climber glide skid
    addPart(frame, createChamferedBoxGeometry(0.016, 0.42, 0.020, 0.003, 1), mats.darkAnodizedMetal, `Stair_Skid_${fx}`, [fx, 0.24, -0.034], [-0.14, 0, 0]);
  }
  for (let r = 0; r < 5; r++) {
    addPart(frame, createChamferedBoxGeometry(0.36, 0.024, 0.018, 0.003, 1), mats.brushedAluminum, `Frame_Rung_${r}`, [0, 0.14 + r * 0.20, 0]);
  }
  const pHandle = createTubularHandleGeometry(0.36, 0.14, 0.014);
  pHandle.rotateY(Math.PI);
  pHandle.rotateX(0.30);
  addPart(frame, pHandle, mats.polymerBlack, 'P_Loop_Handle', [0, 1.12, 0]);
  root.add(frame);

  // 4. Three Labeled Shipping Cartons Stacked on Toe Plate + Bungee Retention Strap
  if (options.showReferenceContext) {
    const boxes = new THREE.Group();
    boxes.name = 'Stacked_Shipping_Boxes';
    boxes.position.set(0, 0.015, 0.09);
    boxes.rotation.x = -0.12;
    for (let b = 0; b < 3; b++) {
      const by = 0.14 + b * 0.275;
      const bw = 0.42 - b * 0.02;
      addLabeledShippingBox(boxes, mats, `Dolly_Box_${b}`, bw, 0.26, 0.34, [0, by, 0], b === 2);
    }
    // Black rubber bungee retention strap hugging middle box tightly
    addPart(boxes, createChamferedBoxGeometry(0.408, 0.014, 0.352, 0.003, 1), mats.rubberGasket, 'Dolly_BungeeStrap', [0, 0.415, -0.002]);
    for (const hx of [-0.195, 0.195]) {
      addPart(boxes, createChamferedBoxGeometry(0.012, 0.028, 0.016, 0.002, 1), mats.chromeHardware, `Dolly_BungeeHook_${hx}`, [hx, 0.415, -0.175]);
    }
    root.add(boxes);
    explodableParts.push({ object: boxes, restPos: boxes.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0.16) });
  }

  return root;
}

/**
 * #103 Janitorial Mop Bucket & Wet Floor Sign (0.84 x 0.98 x 0.48m)
 */
export function buildMopBucketWetfloorCart(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_103_MopBucket_WetSign';

  // 1. Yellow Mop Bucket on 4 Casters (left, x = -0.16)
  const bucket = new THREE.Group();
  bucket.name = 'MopBucket_Casters_Tub';
  bucket.position.set(-0.16, 0, 0);
  const bucketForkGeo = createSwivelCasterForkGeometry(0.020, 0.024, 0.018, 0.022);
  for (const cx of [-0.14, 0.14]) {
    for (const cz of [-0.16, 0.16]) {
      const bw = createLathedBeveledCylinder(0.018, 0.020, 0.002, 14);
      bw.translate(0, -0.010, 0);
      bw.rotateZ(Math.PI * 0.5);
      addPart(bucket, bw, mats.polymerBlack, `Bucket_Caster_${cx}_${cz}`, [cx, 0.018, cz]);
      addPart(bucket, bucketForkGeo, mats.darkAnodizedMetal, `Bucket_CasterFork_${cx}_${cz}`, [cx, 0.018, cz]);
      addPart(bucket, createLathedBeveledCylinder(0.009, 0.007, 0.001, 10), mats.chromeHardware, `Bucket_CasterStem_${cx}_${cz}`, [cx, 0.042, cz]);
    }
  }
  addPart(bucket, createTaperedToteCrateGeometry(0.38, 0.42, 0.34, 0.016), mats.toolSafetyYellow, 'MopBucket_Shell', [0, 0.048, 0]);
  addPart(bucket, createChamferedBoxGeometry(0.32, 0.016, 0.36, 0.002, 1), mats.toolSafetyYellow, 'MopBucket_Floor', [0, 0.056, 0]);
  addPart(bucket, createLathedBeveledCylinder(0.15, 0.012, 0.002, 18), mats.waterJugAqua, 'Mop_SoapyWater', [0, 0.24, 0], [0, 0, 0], false, false);
  addPart(bucket, createBeveledDecalCardGeometry(0.16, 0.14, 0.002, 0.001), mats.officeWetFloorMat, 'Bucket_CautionPlacard', [0, 0.22, 0.205], [-0.07, 0, 0]);
  addPart(bucket, createTubularHandleGeometry(0.392, 0.075, 0.004), mats.chromeHardware, 'Bucket_CarryBail', [0, 0.376, 0.145], [1.18, 0, 0]);
  root.add(bucket);

  // 2. Side-Press Wringer, Squeeze Rollers, Funnel Hopper Lip & Steel Lever Handle
  const wringer = new THREE.Group();
  wringer.name = 'SidePress_Wringer_Handle';
  wringer.position.set(-0.16, 0.46, -0.09);
  addPart(wringer, createChamferedBoxGeometry(0.24, 0.22, 0.20, 0.010, 2), mats.toolSafetyYellow, 'Wringer_Press_Box');
  addPart(wringer, createHollowBeveledFrameGeometry(0.256, 0.214, 0.024, 0.022, 0.004, 0.008), mats.toolSafetyYellow, 'Wringer_TopFunnelLip', [0, 0.112, 0], [Math.PI * 0.5, 0, 0]);
  addPart(wringer, createChamferedBoxGeometry(0.18, 0.14, 0.016, 0.002, 1), mats.darkAnodizedMetal, 'Wringer_FrontPlate', [0, 0.01, 0.096]);
  for (const rz of [-0.03, 0.03]) {
    const wRoll = createLathedBeveledCylinder(0.018, 0.18, 0.002, 14);
    wRoll.translate(0, -0.09, 0);
    wRoll.rotateZ(Math.PI * 0.5);
    addPart(wringer, wRoll, mats.polymerBlack, `Wringer_Roller_${rz}`, [0, 0.075, rz]);
  }
  const wringerLeverPivot = new THREE.Group();
  wringerLeverPivot.name = 'Wringer_Lever_Pivot';
  wringerLeverPivot.position.set(0.14, 0.12, 0);
  wringerLeverPivot.rotation.z = -0.26;
  addPart(wringerLeverPivot, createLathedBeveledCylinder(0.011, 0.30, 0.002, 12), mats.chromeHardware, 'Wringer_LeverArm', [0, 0, 0]);
  const wringerGripGeo = createTaperedLeverHandleGeometry(0.108, 0.026, 0.036, 0.026);
  wringerGripGeo.rotateZ(Math.PI * 0.5);
  addPart(wringerLeverPivot, wringerGripGeo, mats.polymerBlack, 'Wringer_Grip', [0, 0.295, 0]);
  wringer.add(wringerLeverPivot);
  root.add(wringer);

  // 3. Standing Commercial String Mop Inside Bucket (woven cloth collar + yarn rope tuft cluster)
  const mop = new THREE.Group();
  mop.name = 'Standing_String_Mop';
  mop.position.set(-0.16, 0.14, 0.09);
  addPart(mop, createLathedBeveledCylinder(0.048, 0.096, 0.010, 16), mats.whiteHdpe, 'Mop_Cotton_Head', [0, 0.0, 0]);
  for (let m = 0; m < 8; m++) {
    const ma = (m / 8) * Math.PI * 2;
    addPart(
      mop,
      createLathedBeveledCylinder(0.011, 0.098, 0.003, 8),
      mats.whiteHdpe,
      `Mop_YarnTuft_${m + 1}`,
      [Math.cos(ma) * 0.038, -0.004, Math.sin(ma) * 0.038],
      [Math.sin(ma) * 0.24, 0, -Math.cos(ma) * 0.24],
    );
  }
  const mopShaft = new THREE.Group();
  mopShaft.name = 'Mop_Shaft_Pivot';
  mopShaft.position.set(0, 0.08, 0);
  mopShaft.rotation.set(-0.08, 0, 0.04);
  addPart(mopShaft, createLathedBeveledCylinder(0.030, 0.034, 0.003, 14), mats.lockerTealBlue, 'Mop_HeadBand', [0, 0.008, 0]);
  addPart(mopShaft, createLathedBeveledCylinder(0.013, 1.05, 0.002, 14), mats.brushedAluminum, 'Mop_Pole', [0, 0, 0]);
  const mopGripGeo = createTaperedLeverHandleGeometry(0.110, 0.028, 0.034, 0.028);
  mopGripGeo.rotateZ(Math.PI * 0.5);
  addPart(mopShaft, mopGripGeo, mats.toolSafetyYellow, 'Mop_TopCap', [0, 1.045, 0]);
  addPart(mopShaft, createHollowLathedCylinder(0.014, 0.008, 0.010, 0.002, 14), mats.toolSafetyYellow, 'Mop_HangerEyelet', [0, 1.102, 0], [Math.PI * 0.5, 0, 0]);
  mop.add(mopShaft);
  root.add(mop);

  // 4. Folding A-Frame CAUTION WET FLOOR Sign (right, x = +0.26)
  if (options.showReferenceContext) {
    const sign = new THREE.Group();
    sign.name = 'AFrame_WetFloor_Sign';
    sign.position.set(0.26, 0, 0.02);
    sign.rotation.y = -0.20;
    addPart(sign, createChamferedBoxGeometry(0.28, 0.62, 0.014, 0.003, 1), mats.toolSafetyYellow, 'Sign_Panel_Front', [0, 0.30, 0.085], [-0.24, 0, 0]);
    addPart(sign, createChamferedBoxGeometry(0.28, 0.62, 0.014, 0.003, 1), mats.toolSafetyYellow, 'Sign_Panel_Back', [0, 0.30, -0.085], [0.24, 0, 0]);
    addPart(sign, createChamferedBoxGeometry(0.28, 0.022, 0.036, 0.005, 1), mats.toolSafetyYellow, 'Sign_Top_HingeCap', [0, 0.602, 0]);
    addPart(sign, createChamferedBoxGeometry(0.11, 0.022, 0.024, 0.003, 1), mats.darkAnodizedMetal, 'Sign_Handle_SlotTrim', [0, 0.56, 0.022]);
    for (const sx of [-0.144, 0.144]) {
      addPart(sign, createChamferedBoxGeometry(0.006, 0.016, 0.22, 0.002, 1), mats.polymerBlack, `Sign_SpreaderArm_${sx}`, [sx, 0.22, 0]);
    }
    addPart(sign, createBeveledDecalCardGeometry(0.23, 0.44, 0.002, 0.001), mats.officeWetFloorMat, 'Sign_Caution_Face', [0, 0.29, 0.094], [-0.24, 0, 0]);
    addPart(sign, createBeveledDecalCardGeometry(0.23, 0.44, 0.002, 0.001), mats.officeWetFloorMat, 'Sign_Caution_Back', [0, 0.292, -0.094], [0.24, Math.PI, 0]);
    root.add(sign);
    explodableParts.push({ object: sign, restPos: sign.position.clone(), explodeOffset: new THREE.Vector3(0.16, 0, 0) });
  }

  return root;
}

/**
 * #104 Dual Brushed-Steel Trash & Shred Station (0.64 x 0.78 x 0.36m)
 */
export function buildDualTrashRecyclingBin(
  mats: DetroitMaterials,
  hingedParts: HingedPartSpec[],
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_104_Dual_Trash_ShredBin';

  // 1. Hollow Dual-Compartment Brushed Steel Shell (w=0.64, h=0.72, d=0.36)
  const body = new THREE.Group();
  body.name = 'Bin_BrushedSteel_Body';
  addPart(body, createChamferedBoxGeometry(0.64, 0.032, 0.36, 0.004, 1), mats.polymerBlack, 'Bin_RubberBase', [0, 0.016, 0]);
  addPart(body, createChamferedBoxGeometry(0.62, 0.68, 0.016, 0.003, 1), mats.brushedAluminum, 'Bin_BackPanel', [0, 0.37, -0.168]);
  addPart(body, createChamferedBoxGeometry(0.62, 0.68, 0.016, 0.003, 1), mats.brushedAluminum, 'Bin_FrontPanel', [0, 0.37, 0.168]);
  addPart(body, createChamferedBoxGeometry(0.018, 0.64, 0.012, 0.002, 1), mats.darkAnodizedMetal, 'Bin_FrontCenterReveal', [0, 0.37, 0.174]);
  for (const bx of [-0.302, 0, 0.302]) {
    addPart(body, createChamferedBoxGeometry(0.016, 0.68, 0.34, 0.003, 1), mats.brushedAluminum, `Bin_Wall_${bx}`, [bx, 0.37, 0]);
  }
  // Framed front compartment emblem badges (left: Shred/Paper; right: Trash)
  addPart(body, createChamferedBoxGeometry(0.18, 0.078, 0.006, 0.002, 1), mats.lockerTealBlue, 'Tag_Shred_Paper', [-0.155, 0.56, 0.177]);
  addPart(body, createBeveledDecalCardGeometry(0.14, 0.048, 0.002, 0.001), mats.officeShredBinMat, 'Tag_Shred_Card', [-0.155, 0.56, 0.181]);
  addPart(body, createChamferedBoxGeometry(0.18, 0.078, 0.006, 0.002, 1), mats.polymerBlack, 'Tag_General_Trash', [0.155, 0.56, 0.177]);
  addPart(body, createBeveledDecalCardGeometry(0.14, 0.048, 0.002, 0.001), mats.officeTrashBinMat, 'Tag_Trash_Card', [0.155, 0.56, 0.181]);
  root.add(body);

  // 2. Hinged Dual-Stream Top Service Collar Lid w/ Hollow Open Disposal Chutes
  const lid = new THREE.Group();
  lid.name = 'Top_Shroud_Lid_Hinge';
  lid.position.set(0, 0.708, -0.17);
  addPart(lid, createHollowBeveledFrameGeometry(0.64, 0.36, 0.056, 0.044, 0.006), mats.officeSlateSteel, 'Lid_OuterCollar', [0, 0.028, 0.17], [Math.PI * 0.5, 0, 0]);
  addPart(lid, createChamferedBoxGeometry(0.036, 0.056, 0.30, 0.003, 1), mats.officeSlateSteel, 'Lid_CenterMullion', [0, 0.028, 0.17]);
  for (const hx of [-0.21, 0.21]) {
    addPart(lid, createChamferedBoxGeometry(0.032, 0.016, 0.020, 0.002, 1), mats.chromeHardware, `Lid_RearHinge_${hx}`, [hx, 0.004, -0.002]);
  }
  // Recessed dark interior pit floors below open throat collars
  addPart(lid, createChamferedBoxGeometry(0.24, 0.008, 0.25, 0.001, 1), mats.polymerBlack, 'Chute_Shred_ThroatWell', [-0.155, 0.012, 0.17]);
  addPart(lid, createChamferedBoxGeometry(0.24, 0.008, 0.25, 0.001, 1), mats.polymerBlack, 'Chute_Trash_ThroatWell', [0.155, 0.012, 0.17]);
  // Left: Teal hollow collar + narrow confidential paper-feed slot + protruding sheet
  addPart(lid, createHollowBeveledFrameGeometry(0.23, 0.23, 0.018, 0.042, 0.004), mats.lockerTealBlue, 'Chute_Shred_Rim', [-0.155, 0.056, 0.17], [Math.PI * 0.5, 0, 0]);
  addPart(lid, createChamferedBoxGeometry(0.15, 0.012, 0.065, 0.002, 1), mats.officeSlateSteel, 'Shred_SlotMask_Front', [-0.155, 0.052, 0.215]);
  addPart(lid, createChamferedBoxGeometry(0.15, 0.012, 0.065, 0.002, 1), mats.officeSlateSteel, 'Shred_SlotMask_Back', [-0.155, 0.052, 0.125]);
  addPart(lid, createChamferedBoxGeometry(0.12, 0.003, 0.055, 0.001, 1), mats.officePaperWhite, 'Shred_DropSheet', [-0.155, 0.068, 0.17], [1.18, 0, 0.08]);
  // Right: Black hollow collar framing wide open trash pit
  addPart(lid, createHollowBeveledFrameGeometry(0.23, 0.23, 0.018, 0.034, 0.004), mats.polymerBlack, 'Chute_Trash_Rim', [0.155, 0.056, 0.17], [Math.PI * 0.5, 0, 0]);
  root.add(lid);

  hingedParts.push({
    group: lid,
    axis: 'x',
    closedRad: 0,
    openRad: -1.15,
    closedPos: lid.position.clone(),
  });

  // 3. Inner Trash & Confidential Shred Liners
  const liners = new THREE.Group();
  liners.name = 'Trash_And_Shred_Liners';
  addPart(liners, createChamferedBoxGeometry(0.26, 0.58, 0.28, 0.010, 2), mats.officePaperWhite, 'Shred_Liner_Bag', [-0.155, 0.320, 0]);
  addPart(liners, createChamferedBoxGeometry(0.26, 0.58, 0.28, 0.010, 2), mats.polymerBlack, 'Trash_Liner_Bag', [0.155, 0.320, 0]);
  root.add(liners);

  explodableParts.push({ object: lid, restPos: lid.position.clone(), explodeOffset: new THREE.Vector3(0, 0.16, 0) });

  return root;
}

/**
 * #105 Rolling 3-Tier Steel Stock & Tool Cart (0.88 x 0.88 x 0.48m)
 */
export function buildBackroomUtilityCart(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit9_105_Backroom_UtilityCart';

  // 1. Swivel Casters & Corner Uprights
  const frame = new THREE.Group();
  frame.name = 'UtilityCart_Casters_Posts';
  const utilCartForkGeo = createSwivelCasterForkGeometry(0.024, 0.030, 0.022, 0.026);
  for (const cx of [-0.36, 0.36]) {
    for (const cz of [-0.19, 0.19]) {
      const cw = createLathedBeveledCylinder(0.022, 0.024, 0.003, 14);
      cw.translate(0, -0.012, 0);
      cw.rotateZ(Math.PI * 0.5);
      addPart(frame, cw, mats.polymerBlack, `Cart_Caster_${cx}_${cz}`, [cx, 0.022, cz]);
      addPart(frame, utilCartForkGeo, mats.darkAnodizedMetal, `Cart_CasterFork_${cx}_${cz}`, [cx, 0.022, cz]);
      addPart(frame, createLathedBeveledCylinder(0.011, 0.010, 0.001, 12), mats.chromeHardware, `Cart_CasterStem_${cx}_${cz}`, [cx, 0.052, cz]);
      addPart(frame, createChamferedBoxGeometry(0.028, 0.72, 0.028, 0.003, 1), mats.officeSlateSteel, `Cart_Post_${cx}_${cz}`, [cx, 0.42, cz]);
    }
  }
  root.add(frame);

  // 2. Three Deep-Lipped Steel Tray Shelves (y = 0.10, 0.44, 0.78)
  const trays = new THREE.Group();
  trays.name = 'Steel_Tray_Shelves_1..3';
  for (const [idx, ty] of [
    [1, 0.10],
    [2, 0.44],
    [3, 0.78],
  ] as const) {
    addPart(trays, createChamferedBoxGeometry(0.78, 0.048, 0.44, 0.004, 1), mats.officeSlateSteel, `Cart_Tray_${idx}`, [0, ty, 0]);
    addPart(trays, createChamferedBoxGeometry(0.74, 0.006, 0.40, 0.001, 1), mats.rubberGasket, `Cart_TrayMat_${idx}`, [0, ty + 0.025, 0]);
  }
  root.add(trays);

  // 3. Tubular Chrome Push Handle Rail on Steel Post Risers
  const pushH = new THREE.Group();
  pushH.name = 'Push_Handle_Rail';
  for (const cz of [-0.19, 0.19]) {
    addPart(pushH, createChamferedBoxGeometry(0.028, 0.095, 0.028, 0.003, 1), mats.officeSlateSteel, `Cart_HandleRiser_${cz}`, [0.36, 0.818, cz]);
  }
  const railGeo = createTubularHandleGeometry(0.38, 0.085, 0.012);
  railGeo.rotateY(Math.PI * 0.5);
  addPart(pushH, railGeo, mats.chromeHardware, 'Cart_PushBar', [0.372, 0.858, 0]);
  root.add(pushH);

  // 4. Red Steel Toolbox w/ Chrome Clasps, Stretch Wrap Roll w/ Core Handles, Clipboard/Knife & Stocked Blue Tote
  if (options.showReferenceContext) {
    const cargo = new THREE.Group();
    cargo.name = 'Cart_Tools_And_Tote';
    addPart(cargo, createChamferedBoxGeometry(0.38, 0.16, 0.19, 0.006, 2), mats.toolCrimsonRed, 'Red_Tool_Box', [-0.15, 0.885, 0]);
    addPart(cargo, createChamferedBoxGeometry(0.385, 0.008, 0.196, 0.002, 1), mats.darkAnodizedMetal, 'ToolBox_LidSeam', [-0.15, 0.905, 0]);
    for (const cx of [-0.25, -0.05]) {
      addPart(cargo, createChamferedBoxGeometry(0.024, 0.036, 0.010, 0.002, 1), mats.chromeHardware, `ToolBox_Clasp_${cx}`, [cx, 0.902, 0.098]);
    }
    const tbHandle = createTubularHandleGeometry(0.13, 0.028, 0.006);
    tbHandle.rotateX(-Math.PI * 0.5);
    addPart(cargo, tbHandle, mats.chromeHardware, 'ToolBox_Handle', [-0.15, 0.964, 0]);
    for (const hx of [-0.215, -0.085]) {
      addPart(cargo, createChamferedBoxGeometry(0.016, 0.008, 0.018, 0.002, 1), mats.darkAnodizedMetal, `ToolBox_HandleMount_${hx}`, [hx, 0.966, 0]);
    }

    // Clear stretch-wrap industrial roll resting cleanly INSIDE top tray with extended cardboard core handles
    const wrapGeo = createHollowLathedCylinder(0.050, 0.024, 0.24, 0.002, 20);
    wrapGeo.translate(0, -0.12, 0);
    wrapGeo.rotateZ(Math.PI * 0.5);
    addPart(cargo, wrapGeo, mats.stretchWrapFilm, 'StretchWrap_Roll', [0.185, 0.858, 0.01], [0, 0.12, 0], false, false);
    const wrapCoreGeo = createHollowLathedCylinder(0.024, 0.018, 0.31, 0.001, 18);
    wrapCoreGeo.translate(0, -0.155, 0);
    wrapCoreGeo.rotateZ(Math.PI * 0.5);
    addPart(cargo, wrapCoreGeo, mats.cardboardCarton, 'StretchWrap_CardboardCore', [0.185, 0.858, 0.01], [0, 0.12, 0]);

    // Mid tray clipboard w/ paper sheet, chrome clip, safety utility knife + upright labeled shipping box
    addPart(cargo, createChamferedBoxGeometry(0.22, 0.012, 0.30, 0.002, 1), mats.walnutWood, 'Stock_Clipboard', [-0.18, 0.472, 0.04], [0, 0.18, 0]);
    addPart(cargo, createChamferedBoxGeometry(0.19, 0.004, 0.25, 0.001, 1), mats.officePaperWhite, 'Clipboard_TallySheet', [-0.18, 0.479, 0.04], [0, 0.18, 0]);
    addPart(cargo, createChamferedBoxGeometry(0.075, 0.010, 0.024, 0.002, 1), mats.chromeHardware, 'Clipboard_SpringClip', [-0.20, 0.484, -0.09], [0, 0.18, 0]);
    addPart(cargo, createChamferedBoxGeometry(0.024, 0.014, 0.11, 0.003, 1), mats.toolSafetyYellow, 'Utility_BoxCutter', [-0.03, 0.476, 0.11], [0, -0.35, 0]);
    addPart(cargo, createChamferedBoxGeometry(0.014, 0.006, 0.024, 0.001, 1), mats.toolCrimsonRed, 'Utility_ThumbSlider', [-0.036, 0.484, 0.128], [0, -0.35, 0]);
    addPart(cargo, createChamferedBoxGeometry(0.016, 0.003, 0.022, 0.001, 1), mats.chromeHardware, 'Utility_BladeTip', [-0.05, 0.476, 0.165], [0, -0.35, 0]);
    addLabeledShippingBox(cargo, mats, 'Mid_Cart_Box', 0.32, 0.22, 0.30, [0.16, 0.576, 0], false);

    // Bottom tray blue tote crate packed with cleaner bottles & parcel carton
    addPart(cargo, createTaperedToteCrateGeometry(0.44, 0.34, 0.22, 0.014), mats.toteBluePolymer, 'Bottom_Tote', [0, 0.128, 0]);
    addPart(cargo, createChamferedBoxGeometry(0.38, 0.010, 0.28, 0.002, 1), mats.toteBluePolymer, 'Bottom_Tote_Floor', [0, 0.132, 0]);
    addLabeledShippingBox(cargo, mats, 'Bottom_Tote_Parcel', 0.20, 0.14, 0.22, [-0.08, 0.208, 0], false);
    addPart(cargo, createBeverageBottleGeometry(0.038, 0.16), mats.whiteHdpe, 'Bottom_Tote_BottleA', [0.10, 0.138, -0.05]);
    addPart(cargo, createLathedBeveledCylinder(0.015, 0.014, 0.002, 12), mats.pushButtonRed, 'Bottom_Tote_BottleACap', [0.10, 0.296, -0.05]);
    addPart(cargo, createBeverageBottleGeometry(0.036, 0.15), mats.beverageEnergyCyan, 'Bottom_Tote_BottleB', [0.10, 0.138, 0.05]);
    addPart(cargo, createLathedBeveledCylinder(0.014, 0.014, 0.002, 12), mats.polymerBlack, 'Bottom_Tote_BottleBCap', [0.10, 0.286, 0.05]);
    root.add(cargo);
    explodableParts.push({ object: cargo, restPos: cargo.position.clone(), explodeOffset: new THREE.Vector3(0, 0.14, 0) });
  }

  return root;
}
