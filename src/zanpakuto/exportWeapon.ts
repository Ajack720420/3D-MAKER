import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { WeaponConfig } from './types';
import { QuincyConfig } from '../quincy/quincyTypes';

function slugifyName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'zanpakuto';
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Clones the weapon root for Unity-ready GLB export:
 * - Strictly places hilt grip center at (0, 0, 0) with identity rotation & scale
 * - Strips viewport-only inverted-hull outlines (`userData.excludeFromExport`)
 * - Converts MeshToonMaterial & custom ShaderMaterial to standard GLTF-compatible MeshStandardMaterial
 *   while preserving procedural CanvasTextures and colors so Unity imports them cleanly.
 */
function buildExportableClone(weaponRoot: THREE.Group): {
  clone: THREE.Group;
  dispose: () => void;
} {
  const exportRoot = new THREE.Group();
  exportRoot.name = weaponRoot.name || 'Zanpakuto';
  exportRoot.position.set(0, 0, 0);
  exportRoot.rotation.set(0, 0, 0);
  exportRoot.scale.set(1, 1, 1);

  const createdMaterials: THREE.Material[] = [];

  const cloneNode = (source: THREE.Object3D, targetParent: THREE.Object3D) => {
    for (const child of source.children) {
      if (child.userData?.excludeFromExport) continue;

      if (child instanceof THREE.Mesh) {
        let exportMat: THREE.MeshStandardMaterial;
        const srcMat = child.material as THREE.Material;

        if (srcMat instanceof THREE.MeshToonMaterial) {
          exportMat = new THREE.MeshStandardMaterial({
            name: `${child.name}_Mat`,
            color: srcMat.color.clone(),
            map: srcMat.map ?? null,
            bumpMap: srcMat.bumpMap ?? null,
            bumpScale: srcMat.bumpScale,
            emissive: srcMat.emissive.clone(),
            emissiveIntensity: srcMat.emissiveIntensity,
            roughness: child.name.includes('Blade') || child.name.includes('Guard') ? 0.32 : 0.72,
            metalness: child.name.includes('Blade') || child.name.includes('Guard') ? 0.65 : 0.08,
            side: srcMat.side,
          });
        } else if (child.userData?.isEnergyAura) {
          const glowColor = new THREE.Color(child.userData.edgeGlowColor || '#38bdf8');
          exportMat = new THREE.MeshStandardMaterial({
            name: 'EnergyAura_Mat',
            color: glowColor,
            emissive: glowColor,
            emissiveIntensity: 1.5,
            transparent: true,
            opacity: 0.45,
            roughness: 0.2,
            metalness: 0.0,
            side: THREE.DoubleSide,
          });
        } else {
          exportMat = new THREE.MeshStandardMaterial({
            name: `${child.name}_Mat`,
            color: 0xcccccc,
            roughness: 0.45,
            metalness: 0.4,
          });
        }

        createdMaterials.push(exportMat);
        const clonedMesh = new THREE.Mesh(child.geometry, exportMat);
        clonedMesh.name = child.name;
        clonedMesh.position.copy(child.position);
        clonedMesh.rotation.copy(child.rotation);
        clonedMesh.scale.copy(child.scale);
        targetParent.add(clonedMesh);
      } else if (child instanceof THREE.Group) {
        const clonedGroup = new THREE.Group();
        clonedGroup.name = child.name;
        clonedGroup.position.copy(child.position);
        clonedGroup.rotation.copy(child.rotation);
        clonedGroup.scale.copy(child.scale);
        targetParent.add(clonedGroup);
        cloneNode(child, clonedGroup);
      }
    }
  };

  cloneNode(weaponRoot, exportRoot);
  exportRoot.updateMatrixWorld(true);

  return {
    clone: exportRoot,
    dispose: () => {
      for (const m of createdMaterials) m.dispose();
    },
  };
}

/**
 * Exports the active weapon (Zanpakuto or Quincy Bow) as a binary game-ready `.glb`
 * with pivot strictly at the grip origin (0, 0, 0).
 */
export async function exportWeaponGlb(
  weaponRoot: THREE.Group,
  exportMeta: { name: string; stateLabel: string },
): Promise<{ filename: string; bytes: number }> {
  const { clone, dispose } = buildExportableClone(weaponRoot);
  const exporter = new GLTFExporter();

  try {
    const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      exporter.parse(
        clone,
        (result) => {
          if (result instanceof ArrayBuffer) {
            resolve(result);
          } else {
            const jsonStr = JSON.stringify(result);
            resolve(new TextEncoder().encode(jsonStr).buffer);
          }
        },
        (err) => reject(err instanceof Error ? err : new Error('GLB export failed')),
        { binary: true, onlyVisible: true },
      );
    });

    const filename = `${slugifyName(exportMeta.name)}-${exportMeta.stateLabel}.glb`;
    const blob = new Blob([buffer], { type: 'model/gltf-binary' });
    triggerDownload(blob, filename);
    return { filename, bytes: buffer.byteLength };
  } finally {
    dispose();
  }
}

/**
 * Downloads the serializable weapon configuration JSON for version control or Unity C# script parsing.
 */
export function exportWeaponJson(
  config: WeaponConfig | QuincyConfig,
  suffix = 'weaponConfig',
): { filename: string; bytes: number } {
  const json = JSON.stringify(config, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const filename = `${slugifyName(config.name)}-${suffix}.json`;
  triggerDownload(blob, filename);
  return { filename, bytes: blob.size };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
