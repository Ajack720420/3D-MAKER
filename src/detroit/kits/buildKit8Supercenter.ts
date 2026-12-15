import * as THREE from 'three';
import {
  addPart,
  BuiltDetroitAsset,
  ExplodablePartSpec,
  HingedPartSpec,
} from '../assetBuildHelpers';
import { finalizeBuiltDetroitAsset } from '../detroitAnimations';
import { DetroitAssetId, DetroitStudioOptions } from '../detroitTypes';
import {
  createBeveledDecalCardGeometry,
  createChamferedBoxGeometry,
  createCurvedSpringClipGeometry,
  createExtrudedLBracketGeometry,
  createHollowBeveledFrameGeometry,
  createTubularHandleGeometry,
  finalizePbrGeometry,
} from '../pbrGeometry';
import { DetroitMaterials } from '../pbrMaterials';

function buildReceivingLabels(mats: DetroitMaterials, explodableParts: ExplodablePartSpec[]): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit8_41_Receiving_Labels';

  // 1. Beveled Aluminum Dock Receiving Manifest Clipboard + Contoured Spring Clamp & Wire Bail
  const clipboard = new THREE.Group();
  clipboard.name = 'Manifest_Clipboard_Slip';
  clipboard.position.set(-0.16, 0.15, 0);
  addPart(clipboard, createChamferedBoxGeometry(0.22, 0.3, 0.01, 0.006, 3), mats.scuffedStainless, 'Clipboard_Plate');
  addPart(clipboard, createCurvedSpringClipGeometry(0.11, 0.036), mats.chromeHardware, 'Clipboard_SpringClip', [0, 0.136, 0.004]);
  const bailGeo = createTubularHandleGeometry(0.042, 0.022, 0.0026);
  bailGeo.rotateX(-Math.PI * 0.5);
  addPart(clipboard, bailGeo, mats.chromeHardware, 'Clipboard_HangBail', [0, 0.15, 0.008]);
  addPart(clipboard, createBeveledDecalCardGeometry(0.195, 0.255, 0.002, 0.002), mats.receivingLabelMat, 'Manifest_Paper_Sheet', [0, -0.01, 0.006]);
  root.add(clipboard);

  // 2. Peel-Off Kraft Release Liner Sheet + Shipping & High-Value Security Stickers
  addPart(root, createChamferedBoxGeometry(0.42, 0.33, 0.004, 0.002, 1), mats.tapeTan, 'Sticker_Release_Sheet', [0.23, 0.165, -0.003]);
  const stickers: Array<{ name: string; mat: THREE.Material; w: number; h: number; pos: [number, number, number] }> = [
    { name: 'Sticker_Receiving_Dock4', mat: mats.receivingLabelMat, w: 0.2, h: 0.14, pos: [0.14, 0.24, 0] },
    { name: 'Sticker_HighValue_Electronics', mat: mats.highValueStickerMat, w: 0.2, h: 0.12, pos: [0.14, 0.09, 0] },
    { name: 'Sticker_Fragile_Handle', mat: mats.fragileHandleStickerMat, w: 0.14, h: 0.08, pos: [0.35, 0.23, 0] },
    { name: 'Sticker_Lithium_Warning', mat: mats.lithiumWarningStickerMat, w: 0.14, h: 0.09, pos: [0.35, 0.11, 0] },
  ];

  stickers.forEach((st, idx) => {
    const grp = new THREE.Group();
    grp.name = st.name;
    grp.position.set(...st.pos);
    addPart(grp, createChamferedBoxGeometry(st.w, st.h, 0.004, 0.001, 1), mats.whiteHdpe, `${st.name}_Backing`);
    addPart(grp, createBeveledDecalCardGeometry(st.w - 0.006, st.h - 0.006, 0.0015, 0.001), st.mat, `${st.name}_Art`, [0, 0, 0.0025]);
    root.add(grp);
    explodableParts.push({
      object: grp,
      restPos: grp.position.clone(),
      explodeOffset: new THREE.Vector3((idx - 1.5) * 0.04, 0.02, 0.06),
    });
  });

  explodableParts.push({
    object: clipboard,
    restPos: clipboard.position.clone(),
    explodeOffset: new THREE.Vector3(-0.08, 0.04, 0.04),
  });

  return root;
}

function buildPalletWrapAndStraps(
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
  explodableParts: ExplodablePartSpec[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Kit8_42_Pallet_Wrap_Straps';

  // Standard US GMA Pallet Footprint: 1.22m x 1.02m (48" x 40")
  const palletW = 1.22;
  const palletD = 1.02;
  const palletH = 0.145;
  const loadW = 1.14;
  const loadH = 1.14;
  const loadD = 0.94;
  const loadMidY = palletH + loadH * 0.5;

  // Optional Reference Context: Wooden GMA Pallet + Stacked Electronics Cartons (helps Unity team verify exact fit)
  if (options.showReferenceContext) {
    const refGroup = new THREE.Group();
    refGroup.name = 'Reference_Pallet_And_Electronics_Boxes';

    // 3 wooden stringers + top/bottom slats
    const stringerGeo = createChamferedBoxGeometry(0.055, palletH - 0.036, palletD, 0.003, 1);
    for (const sx of [-palletW * 0.45, 0, palletW * 0.45]) {
      addPart(refGroup, stringerGeo, mats.palletWood, `Pallet_Stringer_${sx.toFixed(2)}`, [sx, palletH * 0.5, 0]);
    }
    const slatGeo = createChamferedBoxGeometry(palletW, 0.02, 0.12, 0.002, 1);
    for (let i = 0; i < 6; i++) {
      const sz = -palletD * 0.42 + (i / 5) * palletD * 0.84;
      addPart(refGroup, slatGeo, mats.palletWood, `Pallet_TopSlat_${i}`, [0, palletH - 0.01, sz]);
    }
    for (const sz of [-palletD * 0.42, 0, palletD * 0.42]) {
      addPart(refGroup, slatGeo, mats.palletWood, `Pallet_BotSlat_${sz.toFixed(2)}`, [0, 0.01, sz]);
    }

    // 2x2x2 Stacked Electronics Cartons with High-Value Stickers
    const boxW = loadW * 0.485;
    const boxH = loadH * 0.485;
    const boxD = loadD * 0.485;
    const boxGeo = createChamferedBoxGeometry(boxW, boxH, boxD, 0.005, 2);
    for (let ix = 0; ix < 2; ix++) {
      for (let iy = 0; iy < 2; iy++) {
        for (let iz = 0; iz < 2; iz++) {
          const bx = (ix === 0 ? -1 : 1) * (boxW * 0.51);
          const by = palletH + boxH * 0.5 + iy * (boxH + 0.01);
          const bz = (iz === 0 ? -1 : 1) * (boxD * 0.51);
          addPart(refGroup, boxGeo, mats.cardboardCarton, `Ref_ElectronicsBox_${ix}_${iy}_${iz}`, [bx, by, bz]);
          if (iz === 1) {
            addPart(
              refGroup,
              createBeveledDecalCardGeometry(0.16, 0.11, 0.002, 0.002),
              mats.highValueStickerMat,
              `Ref_Box_Sticker_${ix}_${iy}`,
              [bx, by + 0.08, bz + boxD * 0.5 + 0.002],
            );
          }
        }
      }
    }
    root.add(refGroup);
  }

  // 1. Continuous Rounded 90° L-Angle Cardboard Edge/Corner Protectors (4 vertical corner guards)
  const guardsGroup = new THREE.Group();
  guardsGroup.name = 'Cardboard_Edge_Protectors';
  const cornerGuardGeo = createExtrudedLBracketGeometry(0.065, 0.065, 0.009, loadH, 0.014, 0.0018);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx * (loadW * 0.5 + 0.006);
      const cz = sz * (loadD * 0.5 + 0.006);
      const rotY = sx > 0 && sz < 0 ? 0 : sx > 0 && sz > 0 ? -Math.PI * 0.5 : sx < 0 && sz > 0 ? Math.PI : Math.PI * 0.5;
      addPart(
        guardsGroup,
        cornerGuardGeo,
        mats.cardboardCarton,
        `CornerGuard_${sx > 0 ? 'R' : 'L'}${sz > 0 ? 'F' : 'B'}`,
        [cx, loadMidY, cz],
        [0, rotY, 0],
      );
    }
  }
  root.add(guardsGroup);

  // 2. Semi-Transparent Stretch-Wrap Film Shroud (waisted tensioned film sleeve + ribbed overlap bands)
  const wrapGroup = new THREE.Group();
  wrapGroup.name = 'Stretch_Wrap_Film_Shroud';
  const shroudGeo = createHollowBeveledFrameGeometry(loadW + 0.026, loadD + 0.026, loadH - 0.06, 0.006, 0.002, 0.024);
  shroudGeo.rotateX(Math.PI * 0.5);
  // Subtle hourglass waist cinch from film wrap tension
  const sPos = shroudGeo.getAttribute('position');
  for (let i = 0; i < sPos.count; i++) {
    const y = sPos.getY(i);
    const waist = 1 - Math.cos((y / ((loadH - 0.06) * 0.5)) * Math.PI * 0.5) * 0.012;
    sPos.setX(i, sPos.getX(i) * waist);
    sPos.setZ(i, sPos.getZ(i) * waist);
  }
  sPos.needsUpdate = true;
  finalizePbrGeometry(shroudGeo, 1.8);
  addPart(wrapGroup, shroudGeo, mats.stretchWrapFilm, 'StretchWrap_MainSleeve', [0, loadMidY, 0], [0, 0, 0], false, false);

  // Subtle horizontal film overlap bands for realistic stretch-film layering
  const bandRingGeo = createHollowBeveledFrameGeometry(loadW + 0.032, loadD + 0.032, 0.16, 0.005, 0.0015, 0.026);
  bandRingGeo.rotateX(Math.PI * 0.5);
  for (const by of [palletH + 0.2, loadMidY, palletH + loadH - 0.18]) {
    addPart(wrapGroup, bandRingGeo, mats.stretchWrapFilm, `StretchWrap_Band_${by.toFixed(2)}`, [0, by, 0], [0, 0, 0], false, false);
  }
  root.add(wrapGroup);

  // 3. Heavy Yellow Polypropylene Tension Straps (Longitudinal + Cross)
  const strapsLong = new THREE.Group();
  strapsLong.name = 'Poly_Straps_Longitudinal';
  const longLoopGeo = createHollowBeveledFrameGeometry(loadD + 0.036, loadH + palletH * 0.62, 0.018, 0.006, 0.001, 0.008);
  longLoopGeo.rotateY(Math.PI * 0.5);
  for (const sx of [-0.36, 0.36]) {
    addPart(strapsLong, longLoopGeo, mats.yellowPolyStrap, `Long_Strap_${sx > 0 ? 'R' : 'L'}`, [sx, palletH * 0.44 + loadH * 0.5, 0]);
  }
  root.add(strapsLong);

  const strapsCross = new THREE.Group();
  strapsCross.name = 'Poly_Straps_Cross';
  const crossLoopGeo = createHollowBeveledFrameGeometry(loadW + 0.036, loadH + palletH * 0.62, 0.018, 0.006, 0.001, 0.008);
  for (const sz of [-0.28, 0.28]) {
    addPart(strapsCross, crossLoopGeo, mats.yellowPolyStrap, `Cross_Strap_${sz > 0 ? 'F' : 'B'}`, [0, palletH * 0.44 + loadH * 0.5, sz]);
  }
  root.add(strapsCross);

  // 4. Chrome Metal Tension Crimp Seals + Pallet Receiving Label
  const seals = new THREE.Group();
  seals.name = 'Metal_Crimp_Seals';
  const sealGeo = createChamferedBoxGeometry(0.024, 0.01, 0.032, 0.002, 1);
  for (const sx of [-0.36, 0.36]) {
    addPart(seals, sealGeo, mats.chromeHardware, `Crimp_Seal_Top_${sx > 0 ? 'R' : 'L'}`, [sx, palletH * 0.44 + loadH * 0.5 + (loadH + palletH * 0.62) * 0.5, 0.2]);
  }
  addPart(seals, createBeveledDecalCardGeometry(0.22, 0.15, 0.003, 0.002), mats.receivingLabelMat, 'Pallet_Receiving_Sticker', [0.28, loadMidY + 0.18, loadD * 0.5 + 0.018]);
  root.add(seals);

  explodableParts.push(
    { object: guardsGroup, restPos: guardsGroup.position.clone(), explodeOffset: new THREE.Vector3(0, 0.08, 0) },
    { object: wrapGroup, restPos: wrapGroup.position.clone(), explodeOffset: new THREE.Vector3(0, 0.24, 0) },
    { object: strapsLong, restPos: strapsLong.position.clone(), explodeOffset: new THREE.Vector3(0, 0.36, 0) },
    { object: strapsCross, restPos: strapsCross.position.clone(), explodeOffset: new THREE.Vector3(0, 0.44, 0) },
    { object: seals, restPos: seals.position.clone(), explodeOffset: new THREE.Vector3(0, 0.5, 0.14) },
  );

  return root;
}

export function buildKit8Asset(
  assetId: DetroitAssetId,
  mats: DetroitMaterials,
  options: DetroitStudioOptions,
): BuiltDetroitAsset {
  const hingedParts: HingedPartSpec[] = [];
  const explodableParts: ExplodablePartSpec[] = [];
  const hingedSet = new Set<THREE.Object3D>();

  const root =
    assetId === 'kit8_41_receiving_labels'
      ? buildReceivingLabels(mats, explodableParts)
      : buildPalletWrapAndStraps(mats, options, explodableParts);

  return finalizeBuiltDetroitAsset(assetId, root, hingedParts, explodableParts, hingedSet);
}
