import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import JSZip from 'jszip';
import { BuiltDetroitAsset, HingedPartSpec, isLoopingClipName } from './assetBuildHelpers';
import {
  DETROIT_ASSETS,
  DETROIT_KITS,
  DetroitAssetDefinition,
  DetroitAssetId,
  DetroitStudioOptions,
  getAssetById,
  getAssetsByKit,
  getKitById,
  KitId,
} from './detroitTypes';

export type StandalonePropId =
  | 'deli_jar_kush'
  | 'deli_jar_gelato'
  | 'deli_jar_runtz'
  | 'pistol_tactical'
  | 'body_armor'
  | 'frag_grenade'
  | 'flashbang_grenade'
  | 'alarm_exterior_siren'
  | 'alarm_interior_piezo_siren'
  | 'alarm_red_strobe_beacon'
  | 'alarm_cobalt_strobe_beacon'
  | 'alarm_wall_horn_strobe'
  | 'alarm_control_hub'
  | 'ram_ddr5_stick'
  | 'ram_ddr5_box';

/**
 * Sanitizes an object/material name into a strict ASCII Unity-safe identifier
 * (no whitespace, brackets, or slashes so Transform.Find and Prefab unpacking work reliably).
 */
export function sanitizeUnityNodeName(raw: string, fallback = 'Part'): string {
  const cleaned = raw
    .trim()
    .replace(/[^A-Za-z0-9_.-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned.length > 0 ? cleaned : fallback;
}

export interface PreparedUnityExport {
  root: THREE.Group;
  animations: THREE.AnimationClip[];
}

/**
 * Clones and normalizes a Three.js hierarchy (plus its AnimationClips) for Unity 6 glTFast / GLTF import:
 *  - Resets hinged parts to rest pose when supplied so exported animations always start from rest
 *  - Ensures strictly unique sibling node names (prevents Unity auto-renaming "Mesh (1)")
 *  - Rewrites GLTF 2.0 TRS AnimationClip track targets to match unique sanitized node names
 *  - Converts transmission glass into standard glTF BLEND alpha glass so Unity URP/HDRP
 *    renders glass transparent out of the box without requiring OpaqueTexture passes
 *  - Ensures root scale (1,1,1) and refreshed world matrices
 */
export function prepareObjectForUnityExport(
  sourceRoot: THREE.Object3D,
  sourceClips: THREE.AnimationClip[] = [],
  hingedParts: HingedPartSpec[] = [],
): PreparedUnityExport {
  const cloned = sourceRoot.clone(true) as THREE.Group;
  cloned.scale.set(1, 1, 1);

  const clonedMatCache = new Map<THREE.Material, THREE.Material>();
  const hingedByOrig = new Map<THREE.Object3D, HingedPartSpec>(hingedParts.map((h) => [h.group, h]));
  const rawNameToUnique = new Map<string, string>();
  const validCloneNames = new Set<string>();

  const normalizeMaterial = (mat: THREE.Material): THREE.Material => {
    const cached = clonedMatCache.get(mat);
    if (cached) return cached;

    let out = mat;
    if (mat instanceof THREE.MeshPhysicalMaterial && mat.transmission > 0) {
      const m = mat.clone();
      m.transmission = 0;
      m.transparent = true;
      m.opacity = Math.max(0.24, mat.opacity);
      m.depthWrite = false;
      out = m;
    } else if (mat instanceof THREE.MeshStandardMaterial) {
      out = mat.clone();
    }

    out.name = sanitizeUnityNodeName(out.name || 'Material', 'PBR_Material');
    clonedMatCache.set(mat, out);
    return out;
  };

  const normalizeHierarchy = (origParent: THREE.Object3D, cloneParent: THREE.Object3D) => {
    const seen = new Map<string, number>();
    const countLen = Math.min(origParent.children.length, cloneParent.children.length);
    for (let i = 0; i < countLen; i++) {
      const origChild = origParent.children[i];
      const cloneChild = cloneParent.children[i];
      const rawName = origChild.name || 'Part';
      const base = sanitizeUnityNodeName(rawName);
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      const uniqueName = count === 0 ? base : `${base}_${count + 1}`;
      cloneChild.name = uniqueName;
      validCloneNames.add(uniqueName);
      if (origChild.name && !rawNameToUnique.has(origChild.name)) {
        rawNameToUnique.set(origChild.name, uniqueName);
      }

      const hSpec = hingedByOrig.get(origChild);
      if (hSpec) {
        cloneChild.rotation[hSpec.axis] = hSpec.closedRad;
        if (hSpec.openSlideOffset) {
          cloneChild.position.copy(hSpec.closedPos);
        }
      }

      if (cloneChild instanceof THREE.Mesh) {
        if (Array.isArray(cloneChild.material)) {
          cloneChild.material = cloneChild.material.map(normalizeMaterial);
        } else if (cloneChild.material) {
          cloneChild.material = normalizeMaterial(cloneChild.material);
        }
      }
      if (cloneChild.children.length > 0) {
        normalizeHierarchy(origChild, cloneChild);
      }
    }
  };

  cloned.name = sanitizeUnityNodeName(cloned.name || 'Detroit_Robbery_Asset');
  validCloneNames.add(cloned.name);
  if (sourceRoot.name) {
    rawNameToUnique.set(sourceRoot.name, cloned.name);
  }
  normalizeHierarchy(sourceRoot, cloned);
  cloned.updateMatrixWorld(true);

  const normalizedClips: THREE.AnimationClip[] = [];
  for (const clip of sourceClips) {
    const tracks: THREE.KeyframeTrack[] = [];
    for (const track of clip.tracks) {
      const dotIdx = track.name.lastIndexOf('.');
      if (dotIdx <= 0) continue;
      const rawNode = track.name.slice(0, dotIdx);
      const prop = track.name.slice(dotIdx + 1);
      if (prop !== 'position' && prop !== 'quaternion' && prop !== 'scale') continue;

      const mappedNode = rawNameToUnique.get(rawNode) ?? sanitizeUnityNodeName(rawNode);
      if (!validCloneNames.has(mappedNode)) continue;

      const clonedTrack = track.clone();
      clonedTrack.name = `${mappedNode}.${prop}`;
      tracks.push(clonedTrack);
    }
    if (tracks.length > 0) {
      normalizedClips.push(new THREE.AnimationClip(clip.name, clip.duration, tracks));
    }
  }

  return { root: cloned, animations: normalizedClips };
}

/**
 * Validates that a serialized binary GLB buffer has valid glTF 2.0 magic, version, and total length.
 */
export function validateGlbBuffer(buffer: ArrayBuffer): void {
  if (buffer.byteLength < 20) {
    throw new Error('Generated GLB buffer is unexpectedly empty.');
  }
  const view = new DataView(buffer);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const length = view.getUint32(8, true);
  const jsonMagic = view.getUint32(16, true);
  if (magic !== 0x46546c67 || version !== 2) {
    throw new Error('Invalid GLB 2.0 binary header generated.');
  }
  if (length !== buffer.byteLength || jsonMagic !== 0x4e4f534a) {
    throw new Error('Corrupted GLB chunk layout detected.');
  }
}

export function serializeObjectToGlbBuffer(
  object: THREE.Object3D,
  animations: THREE.AnimationClip[] = [],
  hingedParts: HingedPartSpec[] = [],
): Promise<ArrayBuffer> {
  const { root: prepared, animations: preparedAnimations } = prepareObjectForUnityExport(
    object,
    animations,
    hingedParts,
  );
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      prepared,
      (result) => {
        // Dispose any temporary cloned materials created during normalization
        const disposedMats = new Set<THREE.Material>();
        prepared.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m && !disposedMats.has(m)) {
                disposedMats.add(m);
                m.dispose();
              }
            }
          }
        });

        if (result instanceof ArrayBuffer) {
          try {
            validateGlbBuffer(result);
            resolve(result);
          } catch (err) {
            reject(err instanceof Error ? err : new Error(String(err)));
          }
        } else {
          reject(new Error('Expected binary GLB ArrayBuffer output'));
        }
      },
      (err) => reject(err instanceof Error ? err : new Error(String(err))),
      {
        binary: true,
        onlyVisible: true,
        includeCustomExtensions: false,
        animations: preparedAnimations,
      },
    );
  });
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function resolveUnityMetadata(def: DetroitAssetDefinition) {
  const variants: string[] = [];
  if (def.id === 'kit1_03_display_inserts') {
    variants.push('cannabis', 'tactical', 'pistols', 'jewelry', 'electronics', 'luxury');
  } else if (def.id === 'kit1_04_pawn_case_states') {
    variants.push('intact', 'open', 'smashed');
  } else if (def.id === 'kit6_35_broken_storefront_window') {
    variants.push('intact', 'smashed');
  } else if (def.id === 'kit6_27_pharmacy_counter_kit') {
    variants.push('straight', 'corner');
  }

  return {
    variants,
    hasPivotHinge: Boolean(def.capabilities.hasHingeDoor),
    hingeLabel: def.capabilities.hingeLabel ?? null,
    recommendedUnityCollider: def.nominalMeters.every((v) => v < 0.25) ? 'BoxCollider' : 'MeshCollider_Hierarchy',
    lootableSubObjects: def.separateParts.filter(
      (p) =>
        p.includes('Jar') ||
        p.includes('Armor') ||
        p.includes('Grenade') ||
        p.includes('Tray') ||
        p.includes('Brick') ||
        p.includes('Bag') ||
        p.includes('Vial') ||
        p.includes('Bottle') ||
        p.includes('Syrup') ||
        p.includes('Narcotic') ||
        p.includes('Stock') ||
        p.includes('Blister') ||
        p.includes('Carton') ||
        p.includes('Watch') ||
        p.includes('Ring') ||
        p.includes('Pistol') ||
        p.includes('Rifle') ||
        p.includes('Shotgun') ||
        p.includes('Sniper') ||
        p.includes('Helmet') ||
        p.includes('Lootable') ||
        p.includes('Console') ||
        p.includes('Controller') ||
        p.includes('GPU') ||
        p.includes('DSLR') ||
        p.includes('Tablet') ||
        p.includes('Laptop') ||
        p.includes('Lens') ||
        p.includes('Tools') ||
        p.includes('Guitar') ||
        p.includes('MPC') ||
        p.includes('Impact') ||
        p.includes('Capsule') ||
        p.includes('Chains') ||
        p.includes('Cash') ||
        p.includes('Monitor') ||
        p.includes('Workstation') ||
        p.includes('Coffee') ||
        p.includes('Vault') ||
        p.includes('Gold') ||
        p.includes('Bullion') ||
        p.includes('Deposit') ||
        p.includes('Cassette') ||
        p.includes('Safe') ||
        p.includes('CoinBag') ||
        p.includes('CoinSorter') ||
        p.includes('Pneumatic_Pod') ||
        p.includes('Escrow') ||
        p.includes('Dolly_CoinBags') ||
        p.includes('CIT_Courier') ||
        p.includes('DossierDrawer') ||
        p.includes('DealLoot') ||
        p.includes('RAM') ||
        p.includes('DDR5') ||
        p.includes('Vitrine_Hardware') ||
        p.includes('Gondola_Stock') ||
        p.includes('Bench_Radiator') ||
        p.includes('OpenAir_TestChassis') ||
        p.includes('Internal_Loot') ||
        p.includes('Peripherals'),
    ),
    breakableSubObjects: def.separateParts.filter(
      (p) =>
        p.includes('Glass') ||
        p.includes('Shard') ||
        p.includes('Door') ||
        p.includes('Lock') ||
        p.includes('Shutter') ||
        p.includes('Lid') ||
        p.includes('Camera') ||
        p.includes('Dome') ||
        p.includes('Keypad') ||
        p.includes('BanditGlass') ||
        p.includes('Siren') ||
        p.includes('Strobe') ||
        p.includes('ControlHub') ||
        p.includes('DayGate') ||
        p.includes('Mantrap') ||
        p.includes('Tubes') ||
        p.includes('GateWing') ||
        p.includes('VaultGate') ||
        p.includes('Barrier_Span') ||
        p.includes('BiometricPedestal') ||
        p.includes('Shield') ||
        p.includes('ExitGate_Arm') ||
        p.includes('EAS_Beacon'),
    ),
  };
}

/**
 * Pure helper generating structured Unity 6 asset manifest JSON for a kit or full catalog.
 */
export function buildKitManifestPayload(kitId?: KitId) {
  const kits = kitId ? [getKitById(kitId)] : DETROIT_ASSETS.map((a) => getKitById(a.kitId));
  const assets: DetroitAssetDefinition[] = kitId ? getAssetsByKit(kitId) : DETROIT_ASSETS;
  return {
    gameTitle: 'The Tales of a YN',
    targetEngine: 'Unity 6 (URP / HDRP)',
    gltfImporter: 'com.unity.cloud.gltfast / Unity 6 built-in glTF',
    animationSupport: 'GLTF 2.0 TRS AnimationClips (Generic Rig)',
    units: '1 unit = 1 meter, Y-up, ground-center pivot (0, 0, 0)',
    exportedAt: new Date().toISOString(),
    kitCount: new Set(kits.map((k) => k.id)).size,
    assetCount: assets.length,
    assets: assets.map((a) => ({
      itemNumber: a.itemNumber,
      kitId: a.kitId,
      unityFileName: `${a.unityFileName}.glb`,
      name: a.name,
      locations: a.locationTags,
      nominalMeters: a.nominalMeters,
      separateParts: a.separateParts,
      unitySetup: resolveUnityMetadata(a),
    })),
  };
}

/**
 * Generates an Editor script for Unity 6 that automates prefab creation, colliders,
 * Read/Write mesh flags (for robbery shattering/looting), and URP glass setup on imported GLBs.
 */
export function buildUnity6EditorScript(): string {
  return `// Drop into Assets/Editor/DetroitRobberyUnityImporter.cs in Unity 6
#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEngine;

namespace TalesOfAYN.DetroitRobbery.Editor
{
    public static class DetroitRobberyUnityImporter
    {
        private const string ArtRoot = "Assets/Art/DetroitRobbery";
        private const string PrefabRoot = "Assets/Prefabs/DetroitRobbery";

        [MenuItem("Tools/Tales of a YN/Setup Imported Robbery GLBs")]
        public static void SetupAllImportedGlbs()
        {
            if (!AssetDatabase.IsValidFolder(ArtRoot))
            {
                Debug.LogWarning($"[DetroitRobbery] Folder not found: {ArtRoot}. Copy Kit GLBs there first.");
                return;
            }

            EnsureFolder(PrefabRoot);
            string[] guids = AssetDatabase.FindAssets("t:Model", new[] { ArtRoot });
            int count = 0;

            foreach (string guid in guids)
            {
                string assetPath = AssetDatabase.GUIDToAssetPath(guid);
                if (!assetPath.EndsWith(".glb", System.StringComparison.OrdinalIgnoreCase)) continue;

                ModelImporter importer = AssetImporter.GetAtPath(assetPath) as ModelImporter;
                if (importer != null)
                {
                    bool dirty = false;
                    if (!importer.isReadable)
                    {
                        importer.isReadable = true;
                        dirty = true;
                    }
                    if (!importer.importAnimation)
                    {
                        importer.importAnimation = true;
                        dirty = true;
                    }
                    if (importer.animationType != ModelImporterAnimationType.Generic)
                    {
                        importer.animationType = ModelImporterAnimationType.Generic;
                        dirty = true;
                    }

                    ModelImporterClipAnimation[] sourceClips = importer.clipAnimations != null && importer.clipAnimations.Length > 0
                        ? importer.clipAnimations
                        : importer.defaultClipAnimations;
                    if (sourceClips != null && sourceClips.Length > 0)
                    {
                        foreach (ModelImporterClipAnimation clip in sourceClips)
                        {
                            bool shouldLoop = IsLoopingClipName(clip.name);
                            if (clip.loopTime != shouldLoop)
                            {
                                clip.loopTime = shouldLoop;
                                dirty = true;
                            }
                            WrapMode targetWrap = shouldLoop ? WrapMode.Loop : WrapMode.ClampForever;
                            if (clip.wrapMode != targetWrap)
                            {
                                clip.wrapMode = targetWrap;
                                dirty = true;
                            }
                        }
                        importer.clipAnimations = sourceClips;
                    }

                    if (dirty)
                    {
                        importer.SaveAndReimport();
                    }
                }

                GameObject modelAsset = AssetDatabase.LoadAssetAtPath<GameObject>(assetPath);
                if (modelAsset == null) continue;

                GameObject instance = (GameObject)PrefabUtility.InstantiatePrefab(modelAsset);
                try
                {
                    ConfigureHierarchyCollidersAndGlass(instance);
                    string fileName = Path.GetFileNameWithoutExtension(assetPath);
                    string prefabPath = $"{PrefabRoot}/{fileName}.prefab";
                    PrefabUtility.SaveAsPrefabAsset(instance, prefabPath);
                    count++;
                }
                finally
                {
                    Object.DestroyImmediate(instance);
                }
            }

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            Debug.Log($"[DetroitRobbery] Configured and saved {count} Unity 6 robbery prefabs into {PrefabRoot}.");
        }

        private static void ConfigureHierarchyCollidersAndGlass(GameObject root)
        {
            foreach (MeshRenderer mr in root.GetComponentsInChildren<MeshRenderer>(true))
            {
                string n = mr.gameObject.name;
                bool isShard = n.Contains("Shard") || n.Contains("Glass");
                bool isLootProp = n.Contains("Deli_Weed_Jar") || n.Contains("Pistol")
                    || n.Contains("Rifle") || n.Contains("Shotgun") || n.Contains("Sniper")
                    || n.Contains("Body_Armor") || n.Contains("Helmet") || n.Contains("Grenade")
                    || n.Contains("Syrup_Pint_Bottle") || n.Contains("WillCall_RxBag")
                    || n.Contains("Ring") || n.Contains("Watch") || n.Contains("Brick")
                    || n.Contains("CashBundle") || n.Contains("Deposit_Bag")
                    || n.Contains("Bullion") || n.Contains("BondBox")
                    || n.Contains("VaultBoxTray") || n.Contains("PersonalBox")
                    || n.Contains("Strobe_Beacon") || n.Contains("Siren")
                    || n.Contains("DDR5") || n.Contains("RAM_Stick") || n.Contains("RAMBox")
                    || n.Contains("FlagshipGPU") || n.Contains("SSDBox") || n.Contains("MoboBox");

                if (mr.gameObject.GetComponent<Collider>() == null)
                {
                    MeshCollider mc = mr.gameObject.AddComponent<MeshCollider>();
                    mc.convex = isShard || isLootProp;
                }

                // Ensure URP Lit transparent blend on glass materials
                foreach (Material mat in mr.sharedMaterials)
                {
                    if (mat != null && (mat.name.Contains("Glass") || mat.name.Contains("Crystal") || mat.name.Contains("Wrap")))
                    {
                        if (mat.HasProperty("_Surface")) mat.SetFloat("_Surface", 1f);
                        if (mat.HasProperty("_ZWrite")) mat.SetFloat("_ZWrite", 0f);
                        mat.renderQueue = 3000;
                    }
                }
            }
        }

        private static bool IsLoopingClipName(string clipName)
        {
            if (string.IsNullOrEmpty(clipName)) return false;
            return clipName.EndsWith("_Loop", System.StringComparison.OrdinalIgnoreCase)
                || clipName.Contains("_Spin")
                || clipName.Contains("_Patrol")
                || clipName.Contains("_Fan")
                || clipName.Contains("_Sweep")
                || clipName.Contains("_Pulse")
                || clipName.Contains("_Carousel");
        }

        private static void EnsureFolder(string path)
        {
            string[] parts = path.Split('/');
            string cur = parts[0];
            for (int i = 1; i < parts.Length; i++)
            {
                string next = $"{cur}/{parts[i]}";
                if (!AssetDatabase.IsValidFolder(next))
                {
                    AssetDatabase.CreateFolder(cur, parts[i]);
                }
                cur = next;
            }
        }
    }
}
#endif
`;
}

/**
 * Exports the currently previewed Detroit PBR asset as a single Unity 6-ready .GLB
 * (clean non-exploded state, sanitized sibling names, URP/HDRP-ready glass & PBR textures).
 */
export async function exportDetroitAssetGlb(
  built: BuiltDetroitAsset,
  options: DetroitStudioOptions,
): Promise<{ filename: string; bytes: number }> {
  const def = getAssetById(options.selectedAsset);
  const stateSuffix = def.capabilities.hasBreakableStates
    ? `_${options.caseState}`
    : def.capabilities.hasCounterLayout
      ? `_${options.counterVariant}`
      : def.capabilities.hasDisplayInserts && def.id === 'kit1_03_display_inserts'
        ? `_${options.insertType}`
        : '';

  const filename = `${def.unityFileName}${stateSuffix}.glb`;
  const buffer = await serializeObjectToGlbBuffer(built.root, built.animations, built.hingedParts);
  triggerDownload(new Blob([buffer], { type: 'model/gltf-binary' }), filename);
  return { filename, bytes: buffer.byteLength };
}

async function packKitIntoFolder(
  folder: JSZip,
  kitId: KitId,
  buildAssetForExport: (
    assetId: DetroitAssetId,
    overrideOpts?: Partial<DetroitStudioOptions>,
  ) => BuiltDetroitAsset,
  buildPropForExport?: (propId: StandalonePropId) => BuiltDetroitAsset,
): Promise<number> {
  const kit = getKitById(kitId);
  const assets = getAssetsByKit(kitId);
  let fileCount = 0;

  for (const def of assets) {
    if (def.id === 'kit1_03_display_inserts') {
      for (const insertType of ['cannabis', 'tactical', 'pistols', 'jewelry', 'electronics', 'luxury'] as const) {
        const built = buildAssetForExport(def.id, { insertType, explodeAmount: 0 });
        try {
          const buf = await serializeObjectToGlbBuffer(built.root, built.animations, built.hingedParts);
          folder.file(`${def.unityFileName}_${insertType}.glb`, buf);
          fileCount++;
        } finally {
          built.dispose();
        }
      }
    } else if (def.id === 'kit1_04_pawn_case_states' || def.id === 'kit6_35_broken_storefront_window') {
      const states =
        def.id === 'kit1_04_pawn_case_states'
          ? (['intact', 'open', 'smashed'] as const)
          : (['open', 'smashed'] as const);
      for (const caseState of states) {
        const built = buildAssetForExport(def.id, {
          caseState,
          doorOpen: caseState === 'open',
          explodeAmount: 0,
        });
        try {
          const label = def.id === 'kit6_35_broken_storefront_window' && caseState === 'open' ? 'intact' : caseState;
          const buf = await serializeObjectToGlbBuffer(built.root, built.animations, built.hingedParts);
          folder.file(`${def.unityFileName}_${label}.glb`, buf);
          fileCount++;
        } finally {
          built.dispose();
        }
      }
    } else if (def.id === 'kit6_27_pharmacy_counter_kit') {
      for (const counterVariant of ['straight', 'corner'] as const) {
        const built = buildAssetForExport(def.id, { counterVariant, explodeAmount: 0 });
        try {
          const buf = await serializeObjectToGlbBuffer(built.root, built.animations, built.hingedParts);
          folder.file(`${def.unityFileName}_${counterVariant}.glb`, buf);
          fileCount++;
        } finally {
          built.dispose();
        }
      }
    } else {
      const built = buildAssetForExport(def.id, { doorOpen: false, explodeAmount: 0 });
      try {
        const buf = await serializeObjectToGlbBuffer(built.root, built.animations, built.hingedParts);
        folder.file(`${def.unityFileName}.glb`, buf);
        fileCount++;
      } finally {
        built.dispose();
      }
    }
  }

  // Standalone lootable Kit 1 props so deli jars & pistols can be spawned/picked up individually in Unity
  if (kitId === 'kit1' && buildPropForExport) {
    const propsFolder = folder.folder('Props_Lootable')!;
    const propFiles: Array<{ id: StandalonePropId; filename: string }> = [
      { id: 'deli_jar_kush', filename: 'Kit1_Prop_DeliWeedJar_WoodwardKush.glb' },
      { id: 'deli_jar_gelato', filename: 'Kit1_Prop_DeliWeedJar_EastsideGelato.glb' },
      { id: 'deli_jar_runtz', filename: 'Kit1_Prop_DeliWeedJar_8MileRuntz.glb' },
      { id: 'pistol_tactical', filename: 'Kit1_Prop_CompactPistol_Tactical.glb' },
      { id: 'body_armor', filename: 'Kit1_Prop_BodyArmor_Carrier.glb' },
      { id: 'frag_grenade', filename: 'Kit1_Prop_FragGrenade_M67.glb' },
      { id: 'flashbang_grenade', filename: 'Kit1_Prop_Flashbang_M84.glb' },
    ];
    for (const p of propFiles) {
      const built = buildPropForExport(p.id);
      try {
        const buf = await serializeObjectToGlbBuffer(built.root, built.animations, built.hingedParts);
        propsFolder.file(p.filename, buf);
        fileCount++;
      } finally {
        built.dispose();
      }
    }
  }

  // Standalone individual alarm siren, strobe beacon & hub props for Kit 10 Chase Bank placement
  if (kitId === 'kit10' && buildPropForExport) {
    const alarmFolder = folder.folder('Props_Alarm_System')!;
    const alarmProps: Array<{ id: StandalonePropId; filename: string }> = [
      { id: 'alarm_exterior_siren', filename: 'Kit10_Prop_Exterior_Armored_Siren.glb' },
      { id: 'alarm_interior_piezo_siren', filename: 'Kit10_Prop_Interior_Piezo_Siren.glb' },
      { id: 'alarm_red_strobe_beacon', filename: 'Kit10_Prop_Red_Strobe_Beacon.glb' },
      { id: 'alarm_cobalt_strobe_beacon', filename: 'Kit10_Prop_Cobalt_Strobe_Beacon.glb' },
      { id: 'alarm_wall_horn_strobe', filename: 'Kit10_Prop_Wall_HornStrobe_Combo.glb' },
      { id: 'alarm_control_hub', filename: 'Kit10_Prop_Armored_Alarm_ControlHub.glb' },
    ];
    for (const p of alarmProps) {
      const built = buildPropForExport(p.id);
      try {
        const buf = await serializeObjectToGlbBuffer(built.root, built.animations, built.hingedParts);
        alarmFolder.file(p.filename, buf);
        fileCount++;
      } finally {
        built.dispose();
      }
    }
  }

  // Standalone DDR5 RAM stick & retail pack props for Kit 13 Microcenter RAM heist looting
  if (kitId === 'kit13' && buildPropForExport) {
    const ramFolder = folder.folder('Props_RAM_Heist')!;
    const ramProps: Array<{ id: StandalonePropId; filename: string }> = [
      { id: 'ram_ddr5_stick', filename: 'Kit13_Prop_DDR5_8000_RGB_Stick.glb' },
      { id: 'ram_ddr5_box', filename: 'Kit13_Prop_DDR5_8000_RetailBox.glb' },
    ];
    for (const p of ramProps) {
      const built = buildPropForExport(p.id);
      try {
        const buf = await serializeObjectToGlbBuffer(built.root, built.animations, built.hingedParts);
        ramFolder.file(p.filename, buf);
        fileCount++;
      } finally {
        built.dispose();
      }
    }
  }

  const manifest = buildKitManifestPayload(kitId);
  folder.file('manifest.json', JSON.stringify(manifest, null, 2));

  const guide = [
    `The Tales of a YN — ${kit.numberLabel}: ${kit.title}`,
    '====================================================================',
    '',
    'Unity 6 Import Checklist:',
    '  1. Copy this kit folder into Assets/Art/DetroitRobbery/ in Unity 6.',
    '  2. Optionally copy Editor/DetroitRobberyUnityImporter.cs into Assets/Editor/',
    '     and click Tools -> Tales of a YN -> Setup Imported Robbery GLBs.',
    '  3. Scale Factor = 1.0 (1 unit = 1 meter, Y-up, ground-center pivot (0, 0, 0)).',
    '  4. Nodes named *_Hinge or *_Pivot sit directly on the hinge axis for localRotation.',
    '  5. Embedded GLTF 2.0 AnimationClips use Generic Rig TRS tracks (*_Loop = LoopTime, Open/Close = ClampForever).',
    '  6. Glass panels, LEDs, deli weed jars, trays & gun cradles are separate unique nodes',
    '     for robbery break-glass swaps and individual item looting.',
    '  7. PBR textures (Base Color sRGB, Roughness/Metalness, Normal) are embedded inside .glb.',
  ].join('\n');

  folder.file('UNITY6_IMPORT_GUIDE.txt', guide);
  return fileCount;
}

/**
 * Exports an entire Kit folder organized for Unity 6 (all variants, standalone lootable props,
 * manifest.json, Editor importer script & setup guide).
 */
export async function exportDetroitKitZip(
  kitId: KitId,
  buildAssetForExport: (
    assetId: DetroitAssetId,
    overrideOpts?: Partial<DetroitStudioOptions>,
  ) => BuiltDetroitAsset,
  buildPropForExport?: (propId: StandalonePropId) => BuiltDetroitAsset,
): Promise<{ filename: string; bytes: number; fileCount: number }> {
  const kit = getKitById(kitId);
  const zip = new JSZip();
  const folder = zip.folder(kit.folderName)!;
  const fileCount = await packKitIntoFolder(folder, kitId, buildAssetForExport, buildPropForExport);
  zip.folder('Editor')!.file('DetroitRobberyUnityImporter.cs', buildUnity6EditorScript());

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const filename = `${kit.folderName}_Unity6_GLB.zip`;
  triggerDownload(blob, filename);
  return { filename, bytes: blob.size, fileCount };
}

/**
 * Exports ALL robbery kits in one master Unity 6 package ZIP (organized by kit folders,
 * complete catalog manifest.json, standalone lootable props, and Unity 6 Editor setup script).
 */
export async function exportAllDetroitKitsZip(
  buildAssetForExport: (
    assetId: DetroitAssetId,
    overrideOpts?: Partial<DetroitStudioOptions>,
  ) => BuiltDetroitAsset,
  buildPropForExport?: (propId: StandalonePropId) => BuiltDetroitAsset,
): Promise<{ filename: string; bytes: number; fileCount: number }> {
  const zip = new JSZip();
  const rootFolder = zip.folder('DetroitRobbery_Unity6')!;
  let totalFiles = 0;

  for (const kit of DETROIT_KITS) {
    const kitFolder = rootFolder.folder(kit.folderName)!;
    totalFiles += await packKitIntoFolder(kitFolder, kit.id, buildAssetForExport, buildPropForExport);
  }

  rootFolder.file('manifest.json', JSON.stringify(buildKitManifestPayload(), null, 2));
  zip.folder('Editor')!.file('DetroitRobberyUnityImporter.cs', buildUnity6EditorScript());

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const filename = 'TheTalesOfAYN_AllKits_Unity6_GLB.zip';
  triggerDownload(blob, filename);
  return { filename, bytes: blob.size, fileCount: totalFiles };
}

export function exportDetroitManifestJson(kitId?: KitId): { filename: string; bytes: number } {
  const payload = buildKitManifestPayload(kitId);
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const filename = kitId ? `${getKitById(kitId).folderName}_manifest.json` : 'DetroitRobbery_Catalog_manifest.json';
  triggerDownload(blob, filename);
  return { filename, bytes: blob.size };
}
